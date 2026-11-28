// Maia-3 (CSSLab, maiachess.com): a network trained on human games that predicts which move a
// player of a given rating would play. The input/output encoding follows maia-platform-frontend.
import { Chess } from 'chess.js';

export interface MoveProb {
  uci: string;
  p: number;
}

/** Ratings the network was trained for. */
export const MAIA_MIN_ELO = 600;
export const MAIA_MAX_ELO = 2600;

const PIECES = 'PNBRQKpnbrqk';
const squareIndex = (sq: string) => (Number(sq[1]) - 1) * 8 + (sq.charCodeAt(0) - 97);
const mirrorSquare = (sq: string) => sq[0] + String(9 - Number(sq[1]));

/** Index of a move (from the mover's point of view, i.e. moving up the board) in the 4352 outputs. */
export function moveIndex(uci: string): number {
  if (uci.length === 4) return squareIndex(uci.slice(0, 2)) * 64 + squareIndex(uci.slice(2, 4));
  return 4096 + ((uci.charCodeAt(0) - 97) * 8 + (uci.charCodeAt(2) - 97)) * 4 + 'qrbn'.indexOf(uci[4]);
}

/** Flips the board and swaps colours, so the side to move is always White. */
export function mirrorFen(fen: string): string {
  const [pos, turn, castling, ep, half, full] = fen.split(' ');
  const swap = (s: string) => s.replace(/[a-zA-Z]/g, (c) => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase()));
  const rights = castling === '-' ? '-' : ['K', 'Q', 'k', 'q'].filter((r) => swap(castling).includes(r)).join('');
  return [pos.split('/').reverse().map(swap).join('/'), turn === 'w' ? 'b' : 'w', rights || '-', ep === '-' ? '-' : mirrorSquare(ep), half, full].join(' ');
}

export interface MaiaInput {
  /** 64 squares x 12 piece channels. */
  tokens: Float32Array;
  /** Legal moves as played on the real board, with their output index. */
  moves: { uci: string; index: number }[];
}

export function encodePosition(fen: string): MaiaInput {
  const black = fen.split(' ')[1] === 'b';
  const view = black ? mirrorFen(fen) : fen;
  const tokens = new Float32Array(64 * 12);
  view
    .split(' ')[0]
    .split('/')
    .forEach((row, i) => {
      let file = 0;
      for (const ch of row) {
        if (ch >= '1' && ch <= '8') file += Number(ch);
        else tokens[((7 - i) * 8 + file++) * 12 + PIECES.indexOf(ch)] = 1;
      }
    });
  const moves = new Chess(view).moves({ verbose: true }).map((m) => {
    const promo = m.promotion ?? '';
    return {
      uci: black ? mirrorSquare(m.from) + mirrorSquare(m.to) + promo : m.from + m.to + promo,
      index: moveIndex(m.from + m.to + promo),
    };
  });
  return { tokens, moves };
}

export function policyFromLogits(input: MaiaInput, logits: Float32Array): MoveProb[] {
  const max = Math.max(...input.moves.map((m) => logits[m.index]));
  const exps = input.moves.map((m) => Math.exp(logits[m.index] - max));
  const sum = exps.reduce((a, b) => a + b, 0);
  return input.moves.map((m, i) => ({ uci: m.uci, p: exps[i] / sum })).sort((a, b) => b.p - a.p);
}

export type MaiaStatus = 'loading' | 'ready' | 'error';

export class Maia {
  status: MaiaStatus = 'loading';
  error = '';
  readonly ready: Promise<boolean>;
  private worker: Worker;
  private nextId = 0;
  private pending = new Map<number, { resolve: (l: Float32Array) => void; reject: (e: Error) => void }>();

  constructor() {
    this.worker = new Worker('/engine/maia-worker.js');
    this.ready = new Promise((resolve) => {
      const fail = (message: string) => {
        this.status = 'error';
        this.error = message;
        resolve(false);
        for (const p of this.pending.values()) p.reject(new Error(message));
        this.pending.clear();
      };
      this.worker.onerror = (e) => fail(e.message || 'Maia worker lỗi');
      this.worker.onmessage = (e) => {
        const msg = e.data;
        if (msg.type === 'ready') {
          this.status = 'ready';
          resolve(true);
        } else if (msg.type === 'result') {
          this.pending.get(msg.id)?.resolve(new Float32Array(msg.logits));
          this.pending.delete(msg.id);
        } else if (msg.type === 'error') {
          if (msg.id === undefined) fail(msg.message);
          else {
            this.pending.get(msg.id)?.reject(new Error(msg.message));
            this.pending.delete(msg.id);
          }
        }
      };
    });
    this.worker.postMessage({ type: 'init', modelUrl: '/engine/maia3_simplified.onnx' });
  }

  /** Probability of each legal move for a player rated `eloSelf` facing `eloOppo`, most likely first. */
  async policy(fen: string, eloSelf: number, eloOppo = eloSelf): Promise<MoveProb[]> {
    if (!(await this.ready)) throw new Error(this.error || 'Maia không khả dụng');
    const clamp = (e: number) => Math.max(MAIA_MIN_ELO, Math.min(MAIA_MAX_ELO, e));
    const input = encodePosition(fen);
    if (input.moves.length === 0) return [];
    const id = this.nextId++;
    const logits = await new Promise<Float32Array>((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.worker.postMessage({ type: 'run', id, tokens: input.tokens.buffer, eloSelf: clamp(eloSelf), eloOppo: clamp(eloOppo) }, [input.tokens.buffer]);
    });
    return policyFromLogits(input, logits);
  }
}

/** One Maia for the lifetime of the page (kept on window so hot reloads reuse it). */
export function sharedMaia(): Maia {
  const store = window as unknown as { __maia?: Maia };
  store.__maia ??= new Maia();
  return store.__maia;
}
