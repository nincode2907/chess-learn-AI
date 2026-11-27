// The nine bot levels. Levels 1-5 are below Stockfish's own strength limiter (UCI_Elo starts at
// 1320), so they pick from the engine's scored moves with a temperature plus outright random
// moves. Their Elo labels are estimates, not measurements.
import { Chess } from 'chess.js';
import type { Engine } from './engine.ts';

export interface BotLevel {
  level: number;
  elo: number;
  name: string;
  /** Levels 1-5: chance of a uniformly random legal move. */
  random?: number;
  /** Levels 1-5: softmax temperature in centipawns. */
  temperature?: number;
  /** Levels 1-5: search depth for scoring the moves. */
  depth?: number;
  /** Levels 6-8: Stockfish UCI_Elo. */
  uciElo?: number;
  movetime?: number;
}

export const LEVELS: BotLevel[] = [
  { level: 1, elo: 100, name: 'Mới biết luật', random: 0.55, temperature: 500, depth: 4 },
  { level: 2, elo: 300, name: 'Mới chơi', random: 0.32, temperature: 320, depth: 5 },
  { level: 3, elo: 500, name: 'Tập sự', random: 0.16, temperature: 200, depth: 6 },
  { level: 4, elo: 800, name: 'Nghiệp dư', random: 0.07, temperature: 120, depth: 7 },
  { level: 5, elo: 1000, name: 'Nghiệp dư khá', random: 0.03, temperature: 75, depth: 8 },
  { level: 6, elo: 1400, name: 'Câu lạc bộ', uciElo: 1400, movetime: 400 },
  { level: 7, elo: 2000, name: 'Chuyên gia', uciElo: 2000, movetime: 600 },
  { level: 8, elo: 2500, name: 'Đại kiện tướng', uciElo: 2500, movetime: 800 },
  { level: 9, elo: 3000, name: 'Stockfish tối đa', movetime: 1500 },
];

export function levelByNumber(n: number): BotLevel {
  return LEVELS.find((l) => l.level === n) ?? LEVELS[2];
}

/** Returns the bot's move in UCI. */
export async function chooseBotMove(engine: Engine, fen: string, level: BotLevel): Promise<string> {
  const board = new Chess(fen);
  const legal = board.moves({ verbose: true });
  if (legal.length === 0) throw new Error('Không còn nước đi hợp lệ');
  const toUci = (m: { from: string; to: string; promotion?: string }) => m.from + m.to + (m.promotion ?? '');
  if (legal.length === 1) return toUci(legal[0]);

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
