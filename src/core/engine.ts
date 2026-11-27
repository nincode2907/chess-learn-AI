// Thin UCI wrapper around the Stockfish WASM worker. One instance = one engine process.
import { Chess } from 'chess.js';
import type { EngineLine, PositionEval } from './types.ts';
import { cpToWin, mateToCp } from './grade.ts';

const ENGINE_URL = '/engine/stockfish-19-lite-single.js';

export interface GoOptions {
  multipv?: number;
  depth?: number;
  movetime?: number;
}

interface RawLine {
  depth: number;
  cp: number;
  mate: number | null;
  pv: string[];
}

interface GoResult {
  bestmove: string;
  depth: number;
  lines: RawLine[];
}

export class Engine {
  private worker: Worker;
  private listeners = new Set<(line: string) => void>();
  private queue: Promise<unknown> = Promise.resolve();
  private options = new Map<string, string>();
  readonly ready: Promise<void>;

  constructor() {
    this.worker = new Worker(ENGINE_URL);
    this.worker.onmessage = (e: MessageEvent) => {
      const text = typeof e.data === 'string' ? e.data : String(e.data);
      for (const line of text.split('\n')) for (const l of [...this.listeners]) l(line);
    };
    this.ready = this.waitFor('uciok', () => this.send('uci')).then(() =>
      this.waitFor('readyok', () => this.send('isready')),
    );
  }

  private send(cmd: string): void {
    this.worker.postMessage(cmd);
  }

  private waitFor(token: string, start: () => void): Promise<void> {
    return new Promise((resolve) => {
      const l = (line: string) => {
        if (line.startsWith(token)) {
          this.listeners.delete(l);
          resolve();
        }
      };
      this.listeners.add(l);
      start();
    });
  }

  private setOption(name: string, value: string | number | boolean): void {
    const v = String(value);
    if (this.options.get(name) === v) return;
    this.options.set(name, v);
    this.send(`setoption name ${name} value ${v}`);
  }

  /** Runs after everything queued before it; searches never overlap. */
  private enqueue<T>(job: () => Promise<T>): Promise<T> {
    const run = this.queue.then(job, job);
    this.queue = run.catch(() => undefined);
    return run;
  }

  private go(fen: string, opts: GoOptions, uciOptions: Record<string, string | number | boolean>): Promise<GoResult> {
    return this.enqueue(async () => {
      await this.ready;
      for (const [k, v] of Object.entries(uciOptions)) this.setOption(k, v);
      this.setOption('MultiPV', opts.multipv ?? 1);
      return new Promise<GoResult>((resolve) => {
        const byPv = new Map<number, RawLine>();
        const l = (line: string) => {
          if (line.startsWith('info ') && line.includes(' pv ')) {
            if (line.includes('upperbound') || line.includes('lowerbound')) return;
            const depth = Number(/ depth (\d+)/.exec(line)?.[1] ?? 0);
            const idx = Number(/ multipv (\d+)/.exec(line)?.[1] ?? 1);
            const cpM = / score cp (-?\d+)/.exec(line);
            const mateM = / score mate (-?\d+)/.exec(line);
            const pv = line.slice(line.indexOf(' pv ') + 4).trim().split(/\s+/);
            const mate = mateM ? Number(mateM[1]) : null;
            const cp = mate !== null ? mateToCp(mate) : Number(cpM?.[1] ?? 0);
            byPv.set(idx, { depth, cp, mate, pv });
          } else if (line.startsWith('bestmove')) {
            this.listeners.delete(l);
            const lines = [...byPv.entries()].sort((a, b) => a[0] - b[0]).map(([, v]) => v);
            resolve({
              bestmove: line.split(/\s+/)[1] ?? '',
              depth: lines[0]?.depth ?? 0,
              lines,
            });
          }
        };
        this.listeners.add(l);
        this.send(`position fen ${fen}`);
        const parts = ['go'];
        if (opts.depth) parts.push(`depth ${opts.depth}`);
        if (opts.movetime) parts.push(`movetime ${opts.movetime}`);
        if (!opts.depth && !opts.movetime) parts.push('depth 12');
        this.send(parts.join(' '));
      });
    });
  }

  /** Full-strength evaluation with the best `multipv` lines, SAN included. */
  async analyze(fen: string, opts: GoOptions = {}): Promise<PositionEval> {
    const board = new Chess(fen);
    if (board.isGameOver()) return { fen, depth: 0, lines: [] };
    const res = await this.go(fen, { multipv: 3, depth: 16, movetime: 900, ...opts }, { UCI_LimitStrength: false });
    const lines: EngineLine[] = [];
    for (const raw of res.lines) {
      const pv = uciLineToSan(fen, raw.pv);
      if (!pv.length) continue;
      lines.push({
        uci: raw.pv[0],
        san: pv[0],
        cp: raw.cp,
        mate: raw.mate,
        win: raw.mate !== null ? (raw.mate > 0 ? 100 : 0) : cpToWin(raw.cp),
        pv: pv.slice(0, 8),
      });
    }
    return { fen, depth: res.depth, lines };
  }

  /** The engine's own choice under the given UCI options (used for strength-limited play). */
  async bestMove(fen: string, opts: GoOptions, uciOptions: Record<string, string | number | boolean>): Promise<string> {
    const res = await this.go(fen, { multipv: 1, ...opts }, uciOptions);
    return res.bestmove;
  }

  /** Raw scored moves, weakest search settings allowed (used by the low-level bots). */
  async scoredMoves(fen: string, opts: GoOptions): Promise<{ uci: string; cp: number }[]> {
    const res = await this.go(fen, opts, { UCI_LimitStrength: false });
    return res.lines.map((l) => ({ uci: l.pv[0], cp: l.cp }));
  }

  stop(): void {
    this.send('stop');
  }

  newGame(): void {
    this.send('ucinewgame');
  }

  terminate(): void {
    this.worker.terminate();
  }
}

export function uciLineToSan(fen: string, uciMoves: string[]): string[] {
  const board = new Chess(fen);
  const out: string[] = [];
  for (const uci of uciMoves) {
    try {
      const m = board.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
      out.push(m.san);
    } catch {
      break;
    }
  }
  return out;
}

/** One engine per role for the lifetime of the page (kept on window so hot reloads reuse it). */
export function sharedEngine(role: 'analysis' | 'bot'): Engine {
  const store = window as unknown as { __chessEngines?: Record<string, Engine> };
  store.__chessEngines ??= {};
  store.__chessEngines[role] ??= new Engine();
  return store.__chessEngines[role];
}
