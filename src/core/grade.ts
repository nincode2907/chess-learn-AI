// Move grading: winning chances, accuracy, grade thresholds and the rough Elo estimate.
import type { Grade, MoveGrade } from './types.ts';

const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x));

/** Lichess: centipawns (side to move) -> winning chances 0..100. */
export function cpToWin(cp: number): number {
  return clamp(50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1), 0, 100);
}

/** Mate in N (negative: getting mated) -> a huge centipawn score that still orders by distance. */
export function mateToCp(mate: number): number {
  const sign = mate < 0 ? -1 : 1;
  return sign * (100000 - Math.abs(mate));
}

/** Winning chances of a line given its cp and mate score. */
export function lineWin(cp: number, mate: number | null): number {
  if (mate !== null) return mate > 0 ? 100 : mate < 0 ? 0 : 100;
  return cpToWin(cp);
}

/** Lichess accuracy of one move from the mover's winning chances before and after. */
export function moveAccuracy(winBefore: number, winAfter: number): number {
  const drop = Math.max(0, winBefore - winAfter);
  return clamp(103.1668 * Math.exp(-0.04354 * drop) - 3.1669, 0, 100);
}

export function gradeMove(args: {
  winBefore: number;
  winAfter: number;
  isBest: boolean;
  isSacrifice: boolean;
}): MoveGrade {
  const { winBefore, winAfter, isBest, isSacrifice } = args;
  const winDrop = Math.max(0, winBefore - winAfter);
  let grade: Grade;
  if (isBest || winDrop <= 0.5) {
    grade = isBest && isSacrifice && winAfter >= 50 ? 'brilliant' : 'best';
  } else if (winDrop < 2) grade = 'excellent';
  else if (winDrop < 5) grade = 'good';
  else if (winDrop < 10) grade = 'inaccuracy';
  else if (winDrop < 15) grade = 'mistake';
  else grade = 'blunder';
  return { grade, winBefore, winAfter, winDrop, accuracy: moveAccuracy(winBefore, winAfter) };
}

export const GRADE_INFO: Record<Grade, { label: string; symbol: string; color: string }> = {
  brilliant: { label: 'Thiên tài', symbol: '!!', color: '#1baca6' },
  best: { label: 'Tốt nhất', symbol: '★', color: '#5b8c2a' },
  excellent: { label: 'Xuất sắc', symbol: '!', color: '#7fb13d' },
  good: { label: 'Tốt', symbol: '✓', color: '#8a9a6b' },
  inaccuracy: { label: 'Thiếu chính xác', symbol: '?!', color: '#e6b422' },
  mistake: { label: 'Sai lầm', symbol: '?', color: '#e58f2a' },
  blunder: { label: 'Sai lầm nghiêm trọng', symbol: '??', color: '#ca3431' },
};

/** Mean of the arithmetic and harmonic means, so one disaster weighs more than in a plain average. */
export function gameAccuracy(accuracies: number[]): number {
  if (accuracies.length === 0) return 0;
  const arithmetic = accuracies.reduce((a, b) => a + b, 0) / accuracies.length;
  const harmonic = accuracies.length / accuracies.reduce((a, b) => a + 1 / Math.max(b, 1), 0);
  return (arithmetic + harmonic) / 2;
}

const ACCURACY_TO_ELO: [number, number][] = [
  [0, 100],
  [40, 300],
  [55, 600],
  [65, 900],
  [72, 1200],
  [80, 1600],
  [87, 2000],
  [92, 2400],
  [96, 2800],
  [100, 3200],
];

function accuracyToElo(accuracy: number): number {
  const a = clamp(accuracy, 0, 100);
  for (let i = 1; i < ACCURACY_TO_ELO.length; i++) {
    const [x0, y0] = ACCURACY_TO_ELO[i - 1];
    const [x1, y1] = ACCURACY_TO_ELO[i];
    if (a <= x1) return y0 + ((a - x0) / (x1 - x0)) * (y1 - y0);
  }
  return 3200;
}

/** Rough single-game Elo estimate: move quality blended with the result against the bot. */
export function estimateElo(args: {
  accuracy: number;
  botElo: number;
  result: 'win' | 'loss' | 'draw' | 'unfinished';
  moves: number;
}): number {
  const fromAccuracy = accuracyToElo(args.accuracy);
  let elo = fromAccuracy;
  if (args.result !== 'unfinished') {
    const performance = args.botElo + (args.result === 'win' ? 350 : args.result === 'loss' ? -350 : 0);
    elo = 0.65 * fromAccuracy + 0.35 * performance;
  }
  return Math.round(clamp(elo, 100, 3200) / 10) * 10;
}

export function emptyCounts(): Record<Grade, number> {
  return { brilliant: 0, best: 0, excellent: 0, good: 0, inaccuracy: 0, mistake: 0, blunder: 0 };
}
