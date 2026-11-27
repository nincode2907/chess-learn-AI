// Resolves moves and squares mentioned in the coach's text to something the board can show.
import { Chess } from 'chess.js';
import type { MoveBrief } from './types.ts';

export interface MoveRef {
  from: string;
  to: string;
  /** Position the move is played from. */
  fen: string;
}

export interface TextRefs {
  /** SAN (with and without + / #) → where that move goes. */
  moves: Map<string, MoveRef>;
  /** Positions to try a SAN against when it is not in `moves`. */
  fens: string[];
  /** Position a bare square name refers to. */
  squareFen: string | null;
}

export type Resolved =
  | { kind: 'move'; ref: MoveRef }
  | { kind: 'square'; square: string; fen: string | null };

const bare = (san: string) => san.replace(/[+#]+$/, '');

function addLine(moves: Map<string, MoveRef>, fen: string, sans: string[], from = 0, to = Infinity): void {
  let board: Chess;
  try {
    board = new Chess(fen);
  } catch {
    return;
  }
  for (let i = 0; i < sans.length && i < to; i++) {
    const before = board.fen();
    let mv;
    try {
      mv = board.move(sans[i]);
    } catch {
      return;
    }
    if (i < from) continue;
    const ref = { from: mv.from, to: mv.to, fen: before };
    if (!moves.has(mv.san)) moves.set(mv.san, ref);
    if (!moves.has(bare(mv.san))) moves.set(bare(mv.san), ref);
  }
}

export function refsFromBrief(b: MoveBrief): TextRefs {
  const moves = new Map<string, MoveRef>();
  // First moves win over moves deeper in a line when the same SAN shows up twice.
  addLine(moves, b.fenBefore, [b.move.san]);
  if (b.best) addLine(moves, b.fenBefore, b.best.pv.length ? b.best.pv : [b.best.san], 0, 1);
  for (const r of b.replies) addLine(moves, b.fenAfter, r.pv.length ? r.pv : [r.san], 0, 1);
  if (b.best) addLine(moves, b.fenBefore, b.best.pv, 1);
  for (const r of b.replies) addLine(moves, b.fenAfter, r.pv, 1);
  return { moves, fens: [b.fenAfter, b.fenBefore], squareFen: b.fenAfter };
}

export function refsFromFen(fen: string, lines: string[][] = []): TextRefs {
  const moves = new Map<string, MoveRef>();
  for (const pv of lines) addLine(moves, fen, pv, 0, 1);
  for (const pv of lines) addLine(moves, fen, pv, 1);
  return { moves, fens: [fen], squareFen: fen };
}

/** `token` is a SAN move or a square name as it appears in the text. */
export function resolveToken(token: string, refs: TextRefs): Resolved | null {
  const known = refs.moves.get(token) ?? refs.moves.get(bare(token));
  if (known) return { kind: 'move', ref: known };
  const t = bare(token);
  if (/^[a-h][1-8]$/.test(t)) return { kind: 'square', square: t, fen: refs.squareFen };
  for (const fen of refs.fens) {
    try {
      const board = new Chess(fen);
      const mv = board.move(t);
      return { kind: 'move', ref: { from: mv.from, to: mv.to, fen } };
    } catch {
      // not legal here, try the next position
    }
  }
  const sq = /([a-h][1-8])(?:=[QRBN])?$/.exec(t)?.[1];
  return sq ? { kind: 'square', square: sq, fen: refs.squareFen } : null;
}
