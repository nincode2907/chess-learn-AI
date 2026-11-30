// Personal assessment of an exam game: six scores worked out from the Stockfish grades already saved
// with each move, plus the comparison with earlier exam games. No AI is involved in any number here.
import { Chess } from 'chess.js';
import { moveAccuracy } from './grade.ts';
import type { Assessment, AssessmentCriterion, AssessmentHistoryItem, SavedMove } from './types.ts';

export const CRITERIA: { id: AssessmentCriterion; label: string; hint: string }[] = [
  { id: 'accuracy', label: 'Độ chính xác', hint: 'Chất lượng chung của mọi nước đi' },
  { id: 'opening', label: 'Khai cuộc', hint: '10 nước đầu: có mất thế sớm không' },
  { id: 'tactics', label: 'Chiến thuật', hint: 'Có để quân bị đòn không, có tận dụng khi bot đi sai không' },
  { id: 'conversion', label: 'Giữ thế thắng', hint: 'Khi đang hơn rõ rệt, có giữ và biến thành thắng không' },
  { id: 'resilience', label: 'Chống chịu', hint: 'Khi kém thế, có chống cự và gỡ lại được không' },
  { id: 'endgame', label: 'Tàn cuộc', hint: 'Chất lượng nước đi khi bàn cờ còn ít quân' },
];

const clamp = (x: number, lo = 0, hi = 100): number => Math.min(hi, Math.max(lo, x));
const mean = (xs: number[]): number => xs.reduce((a, b) => a + b, 0) / xs.length;
/** Accuracy of a move that lost `drop` winning chances. */
const acc = (drop: number): number => moveAccuracy(drop, 0);
const round = (x: number): number => Math.round(x);

interface PlayerStep {
  /** Player's winning chances before and after the move. */
  before: number;
  after: number;
  drop: number;
  /** Pieces (kings and pawns included) on the board before the move. */
  pieces: number;
  /** Index among the player's own moves, 0-based. */
  n: number;
  /** The move right before this one, when it was the bot's. */
  botDrop: number | null;
}

function pieceCount(chess: Chess): number {
  let n = 0;
  for (const row of chess.board()) for (const sq of row) if (sq) n++;
  return n;
}

/** Walks the game once, giving each graded player move its context. */
function steps(moves: SavedMove[], startFen?: string): PlayerStep[] {
  const chess = startFen ? new Chess(startFen) : new Chess();
  const out: PlayerStep[] = [];
  let n = 0;
  for (let i = 0; i < moves.length; i++) {
    const m = moves[i];
    const pieces = pieceCount(chess);
    try {
      chess.move({ from: m.uci.slice(0, 2), to: m.uci.slice(2, 4), promotion: m.uci[4] });
    } catch {
      break;
    }
    if (!m.isPlayer) continue;
    const prev = i > 0 ? moves[i - 1] : null;
    const before = prev?.playerWin ?? (i === 0 ? 50 : null);
    if (m.playerWin === null || before === null || m.winDrop === null) continue;
    out.push({
      before,
      after: m.playerWin,
      drop: m.winDrop,
      pieces,
      n: n++,
      botDrop: prev && !prev.isPlayer ? prev.winDrop : null,
    });
  }
  return out;
}

/** Scores below this many samples are left out: a number from two moves would only mislead. */
const MIN_SAMPLES = 3;

export function assess(args: { moves: SavedMove[]; accuracy: number; result: 'win' | 'loss' | 'draw' | 'unfinished' }): Assessment {
  const st = steps(args.moves);
  const scores: Record<AssessmentCriterion, number | null> = {
    accuracy: round(clamp(args.accuracy)),
    opening: null,
    tactics: null,
    conversion: null,
    resilience: null,
    endgame: null,
  };
  const detail: Record<AssessmentCriterion, string> = { accuracy: '', opening: '', tactics: '', conversion: '', resilience: '', endgame: '' };
  const total = st.length;
  detail.accuracy = `${total} nước của bạn`;

  // Opening: the first ten of the player's moves; an early slip costs extra.
  const open = st.filter((s) => s.n < 10);
  if (open.length >= MIN_SAMPLES) {
    const firstBad = open.find((s) => s.drop >= 5);
    const penalty = firstBad ? (10 - firstBad.n) * 1.5 : 0;
    scores.opening = round(clamp(mean(open.map((s) => acc(s.drop))) - penalty));
    detail.opening = firstBad ? `nước thiếu chính xác đầu tiên: nước ${firstBad.n + 1}` : 'không có nước nào mất thế';
  }

  // Tactics: big swings the player caused, and chances the bot handed over that were not taken.
  if (total >= MIN_SAMPLES) {
    const bad = st.filter((s) => s.drop >= 10).length;
    const missed = st.filter((s) => s.botDrop !== null && s.botDrop >= 12 && s.drop >= 8).length;
    const taken = st.filter((s) => s.botDrop !== null && s.botDrop >= 12 && s.drop < 8).length;
    // Smooth decay: one blunder in twenty moves costs about 18 points, and a bad game never hits a hard zero.
    scores.tactics = round(clamp(100 * Math.exp(-((12 * bad + 8 * missed) * (20 / total)) / 60)));
    const parts = [`${bad} lần mất thế nặng`];
    if (missed + taken > 0) parts.push(`tận dụng ${taken}/${missed + taken} lần bot đi sai`);
    detail.tactics = parts.join(', ');
  }

  // Conversion: moves played from a clearly better position.
  const ahead = st.filter((s) => s.before >= 70);
  if (ahead.length >= MIN_SAMPLES) {
    const thrown = ahead.filter((s) => s.after < 50).length;
    const peak = Math.max(...st.map((s) => s.before));
    const failed = peak >= 85 && args.result !== 'win' && args.result !== 'unfinished';
    scores.conversion = round(clamp(mean(ahead.map((s) => acc(s.drop))) - 15 * thrown - (failed ? 10 : 0)));
    detail.conversion = `${ahead.length} nước khi đang hơn${thrown ? `, ${thrown} lần tụt xuống dưới thế ngang` : ''}${failed ? ', không thắng dù từng hơn rõ' : ''}`;
  }

  // Resilience: moves played from a clearly worse position; getting back into the game earns a bonus.
  const behind = st.filter((s) => s.before <= 30);
  if (behind.length >= MIN_SAMPLES) {
    const recovered = st.some((s) => s.after >= 45 && st.some((p) => p.n < s.n && p.before <= 30));
    scores.resilience = round(clamp(mean(behind.map((s) => acc(s.drop))) + (recovered ? 10 : 0)));
    detail.resilience = `${behind.length} nước khi kém thế${recovered ? ', đã gỡ lại được' : ''}`;
  }

  // Endgame: moves made with twelve pieces or fewer on the board.
  const end = st.filter((s) => s.pieces <= 12);
  if (end.length >= MIN_SAMPLES) {
    scores.endgame = round(clamp(mean(end.map((s) => acc(s.drop)))));
    detail.endgame = `${end.length} nước khi còn ≤ 12 quân`;
  }

  return { version: 1, scores, detail };
}

/** Average of the criteria that exist in each item, per criterion. */
export function averageScores(items: Pick<AssessmentHistoryItem, 'assessment'>[]): Record<AssessmentCriterion, number | null> {
  const out = {} as Record<AssessmentCriterion, number | null>;
  for (const c of CRITERIA) {
    const xs = items.map((i) => i.assessment.scores[c.id]).filter((v): v is number => typeof v === 'number');
    out[c.id] = xs.length ? round(mean(xs)) : null;
  }
  return out;
}

export interface AssessmentComparison {
  /** The game before this one, if any. */
  previous: AssessmentHistoryItem | null;
  /** Mean of up to the last five earlier exam games. */
  average: Record<AssessmentCriterion, number | null> | null;
  averageOf: number;
  /** True when the previous game was against a bot of another strength. */
  differentBot: boolean;
  best: AssessmentCriterion | null;
  worst: AssessmentCriterion | null;
}

/** `history` is most recent first and must not contain the current game. */
export function compare(current: Assessment, botElo: number, history: AssessmentHistoryItem[]): AssessmentComparison {
  const recent = history.slice(0, 5);
  const average = recent.length ? averageScores(recent) : null;
  let best: AssessmentCriterion | null = null;
  let worst: AssessmentCriterion | null = null;
  if (average) {
    let hi = 0;
    let lo = 0;
    for (const c of CRITERIA) {
      const now = current.scores[c.id];
      const avg = average[c.id];
      if (now === null || avg === null) continue;
      const d = now - avg;
      if (d > hi) (hi = d), (best = c.id);
      if (d < lo) (lo = d), (worst = c.id);
    }
  }
  return {
    previous: history[0] ?? null,
    average,
    averageOf: recent.length,
    differentBot: history[0] ? history[0].botElo !== botElo : false,
    best: best && hi5(current, average, best) ? best : null,
    worst: worst && lo5(current, average, worst) ? worst : null,
  };
}

// A difference under five points is noise, not a trend.
function hi5(cur: Assessment, avg: Record<AssessmentCriterion, number | null> | null, c: AssessmentCriterion): boolean {
  return avg !== null && (cur.scores[c] ?? 0) - (avg[c] ?? 0) >= 5;
}
function lo5(cur: Assessment, avg: Record<AssessmentCriterion, number | null> | null, c: AssessmentCriterion): boolean {
  return avg !== null && (avg[c] ?? 0) - (cur.scores[c] ?? 0) >= 5;
}
