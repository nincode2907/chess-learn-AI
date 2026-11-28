// The nine bot levels, 800 to 3200 in steps of 300.
// Levels 1-4 (800-1700) play like people: Maia-3 gives the probability that a human of that
// rating plays each move and the bot samples from it. If Maia cannot load they fall back to
// Stockfish: scored moves with a temperature (levels 1-2) or its strength limiter (levels 3-4).
// Levels 5-8 (2000-2900) are Stockfish with UCI_Elo; level 9 is Stockfish at full strength.
import { Chess } from 'chess.js';
import type { Engine } from './engine.ts';
import type { Maia, MoveProb } from './maia.ts';

export interface BotLevel {
  level: number;
  elo: number;
  name: string;
  /** Levels 1-4: rating given to Maia. */
  maiaElo?: number;
  /** Above 1 flattens Maia's distribution, making the bot weaker than `maiaElo`. */
  maiaTemp?: number;
  /** Moves Maia gives less than this are never played (default 0.02). */
  maiaFloor?: number;
  /** Fallback for levels 1-2: chance of a uniformly random legal move. */
  random?: number;
  /** Fallback for levels 1-2: softmax temperature in centipawns. */
  temperature?: number;
  /** Fallback for levels 1-2: search depth for scoring the moves. */
  depth?: number;
  /** Levels 5-8 (and the fallback for 3-4): Stockfish UCI_Elo. */
  uciElo?: number;
  movetime?: number;
}

export const LEVELS: BotLevel[] = [
  { level: 1, elo: 800, name: 'Mới chơi', maiaElo: 800, random: 0.07, temperature: 120, depth: 7 },
  { level: 2, elo: 1100, name: 'Nghiệp dư', maiaElo: 1100, random: 0.03, temperature: 75, depth: 8 },
  { level: 3, elo: 1400, name: 'Câu lạc bộ', maiaElo: 1400, uciElo: 1400, movetime: 400 },
  { level: 4, elo: 1700, name: 'Câu lạc bộ mạnh', maiaElo: 1700, uciElo: 1700, movetime: 500 },
  { level: 5, elo: 2000, name: 'Chuyên gia', uciElo: 2000, movetime: 600 },
  { level: 6, elo: 2300, name: 'Kiện tướng', uciElo: 2300, movetime: 700 },
  { level: 7, elo: 2600, name: 'Đại kiện tướng', uciElo: 2600, movetime: 800 },
  { level: 8, elo: 2900, name: 'Siêu đại kiện tướng', uciElo: 2900, movetime: 1000 },
  { level: 9, elo: 3200, name: 'Stockfish tối đa', movetime: 1500 },
];

export function levelByNumber(n: number): BotLevel {
  return LEVELS.find((l) => l.level === n) ?? LEVELS[0];
}

/**
 * Samples a move from Maia's probabilities. `policy` is sorted, most likely first. Moves under
 * `floor` are never played: they are the ones a human would not even consider.
 * Measured on 63 middlegame positions (average winning chances lost per move): Maia 1400 3.7,
 * 1000 4.7, 800 5.6, 600 6.5.
 */
export function sampleHumanMove(policy: MoveProb[], temperature: number, floor = 0.02, rand: () => number = Math.random): string {
  const pool = policy.filter((m, i) => i === 0 || m.p >= floor);
  const weights = pool.map((m) => Math.pow(m.p, 1 / temperature));
  let r = rand() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) {
    r -= weights[i];
    if (r <= 0) return pool[i].uci;
  }
  return pool[0].uci;
}

/** Returns the bot's move in UCI. `maia` may be omitted or broken; the bot then uses Stockfish. */
export async function chooseBotMove(engine: Engine, fen: string, level: BotLevel, maia?: Maia): Promise<string> {
  const board = new Chess(fen);
  const legal = board.moves({ verbose: true });
  if (legal.length === 0) throw new Error('Không còn nước đi hợp lệ');
  const toUci = (m: { from: string; to: string; promotion?: string }) => m.from + m.to + (m.promotion ?? '');
  if (legal.length === 1) return toUci(legal[0]);

  if (maia && level.maiaElo !== undefined && maia.status !== 'error') {
    try {
      const policy = await maia.policy(fen, level.maiaElo);
      if (policy.length > 0) return sampleHumanMove(policy, level.maiaTemp ?? 1, level.maiaFloor);
    } catch {
      // fall through to Stockfish
    }
  }

  if (level.temperature !== undefined) {
    if (Math.random() < (level.random ?? 0)) {
      return toUci(legal[Math.floor(Math.random() * legal.length)]);
    }
    const scored = await engine.scoredMoves(fen, { multipv: Math.min(legal.length, 24), depth: level.depth ?? 6 });
    if (scored.length === 0) return toUci(legal[0]);
    const cap = (cp: number) => Math.max(-1500, Math.min(1500, cp));
    const best = cap(scored[0].cp);
    const weights = scored.map((s) => Math.exp(-(best - cap(s.cp)) / level.temperature!));
    let r = Math.random() * weights.reduce((a, b) => a + b, 0);
    for (let i = 0; i < scored.length; i++) {
      r -= weights[i];
      if (r <= 0) return scored[i].uci;
    }
    return scored[0].uci;
  }

  if (level.uciElo !== undefined) {
    return engine.bestMove(fen, { movetime: level.movetime }, { UCI_LimitStrength: true, UCI_Elo: level.uciElo });
  }
  return engine.bestMove(fen, { movetime: level.movetime }, { UCI_LimitStrength: false });
}
