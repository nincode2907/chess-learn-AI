// Builds the brief: everything the coach is allowed to know about one move.
import { Chess } from 'chess.js';
import type { BriefLine, Color, EngineLine, MoveBrief, PositionEval } from './types.ts';
import { analyzeMove, analyzePosition, describeLineFacts, isSacrifice } from './features.ts';
import { gradeMove } from './grade.ts';
import { suggestConcepts } from './concepts.ts';

const round1 = (x: number): number => Math.round(x * 10) / 10;

/** `fen` is the position the line starts from (the side to move plays line.uci). */
export function toBriefLine(fen: string, line: EngineLine): BriefLine {
  return { san: line.san, win: round1(line.win), pv: line.pv.slice(0, 6), facts: describeLineFacts(fen, line.uci) };
}

export function buildMoveBrief(args: {
  kind: 'player-move' | 'bot-move';
  playerColor: Color;
  fenBefore: string;
  uci: string;
  plyIndex: number;
  evalBefore: PositionEval;
  evalAfter: PositionEval;
  gameOver: string | null;
}): MoveBrief {
  const { kind, playerColor, fenBefore, uci, plyIndex, evalBefore, evalAfter, gameOver } = args;
  const chess = new Chess(fenBefore);
  const mover: Color = chess.turn();
  chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci.length > 4 ? uci[4] : undefined });
  const fenAfter = chess.fen();

  const bestLine: EngineLine | undefined = evalBefore.lines[0];
  let winAfter: number;
  if (chess.isCheckmate()) winAfter = 100;
  else if (chess.isGameOver() || evalAfter.lines.length === 0) winAfter = 50;
  else winAfter = 100 - evalAfter.lines[0].win;
  // The two searches differ in depth by one ply, so the played move can look better than "best".
  const winBefore = Math.max(bestLine ? bestLine.win : winAfter, winAfter);
  const isBest = (bestLine !== undefined && bestLine.uci === uci) || winBefore - winAfter <= 0.5;

  const move = analyzeMove(fenBefore, uci, plyIndex);
  const grade = gradeMove({
    winBefore: round1(winBefore),
    winAfter: round1(winAfter),
    isBest,
    isSacrifice: isSacrifice(fenBefore, uci),
  });
  const featuresBefore = analyzePosition(fenBefore);
  const featuresAfter = analyzePosition(fenAfter);

  return {
    kind,
    moveNumber: Math.floor(plyIndex / 2) + 1,
    playerColor,
    mover,
    fenBefore,
    fenAfter,
    move,
    grade,
    best: isBest || !bestLine ? null : toBriefLine(fenBefore, bestLine),
    replies: evalAfter.lines.slice(0, 3).map((l) => toBriefLine(fenAfter, l)),
    featuresAfter,
    playerWin: round1(mover === playerColor ? winAfter : 100 - winAfter),
    conceptHints: suggestConcepts(move, grade, featuresBefore, featuresAfter, mover),
    gameOver,
  };
}

/** Every SAN the coach may mention for this brief, with and without the check/mate suffix. */
export function allowedSans(brief: MoveBrief): Set<string> {
  const out = new Set<string>();
  const add = (san: string): void => {
    out.add(san);
    out.add(san.replace(/[+#]+$/, ''));
  };
  add(brief.move.san);
  for (const line of [...(brief.best ? [brief.best] : []), ...brief.replies]) {
    add(line.san);
    line.pv.forEach(add);
  }
  return out;
}
