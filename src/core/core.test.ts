import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import type { EngineLine, PositionEval, SavedMove } from './types.ts';
import { assess, compare } from './assessment.ts';
import { cpToWin, estimateElo, gameAccuracy, gradeMove, lineWin, mateToCp, moveAccuracy } from './grade.ts';
import { analyzeMove, analyzePosition, describeLineFacts, isSacrifice } from './features.ts';
import { CONCEPTS, conceptById } from './concepts.ts';
import { allowedSans, buildMoveBrief } from './brief.ts';
import { encodePosition, mirrorFen, moveIndex, policyFromLogits } from './maia.ts';
import { sampleHumanMove } from './bot.ts';
import { quickNote, wantsAutoCoach } from './quick.ts';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

function line(fen: string, uci: string, cp: number, pvUci: string[] = [uci]): EngineLine {
  const chess = new Chess(fen);
  const pv = pvUci.map((u) => chess.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san);
  return { uci, san: pv[0], cp, mate: null, win: cpToWin(cp), pv };
}
const evalOf = (fen: string, lines: EngineLine[]): PositionEval => ({ fen, depth: 12, lines });

describe('grade', () => {
  it('maps centipawns to winning chances', () => {
    expect(cpToWin(0)).toBe(50);
    expect(cpToWin(100)).toBeCloseTo(59.1, 1);
    expect(cpToWin(-100)).toBeCloseTo(40.9, 1);
    expect(cpToWin(100000)).toBe(100);
    expect(mateToCp(3)).toBe(99997);
    expect(mateToCp(-2)).toBe(-99998);
    expect(lineWin(0, 2)).toBe(100);
    expect(lineWin(0, -2)).toBe(0);
  });

  it('computes Lichess accuracy', () => {
    expect(moveAccuracy(50, 50)).toBeCloseTo(100, 2);
    expect(moveAccuracy(59.1, 40.9)).toBeCloseTo(43.5, 0);
    expect(moveAccuracy(40, 60)).toBeCloseTo(100, 2);
  });

  it('grades by winning-chances drop', () => {
    const g = (drop: number, isBest = false, isSacrifice = false) =>
      gradeMove({ winBefore: 60, winAfter: 60 - drop, isBest, isSacrifice }).grade;
    expect(g(0, true)).toBe('best');
    expect(g(0.4)).toBe('best');
    expect(g(1)).toBe('excellent');
    expect(g(4)).toBe('good');
    expect(g(7)).toBe('inaccuracy');
    expect(g(12)).toBe('mistake');
    expect(g(15)).toBe('blunder');
    expect(g(0, true, true)).toBe('brilliant');
    expect(gradeMove({ winBefore: 30, winAfter: 30, isBest: true, isSacrifice: true }).grade).toBe('best');
    expect(gradeMove({ winBefore: 40, winAfter: 45, isBest: false, isSacrifice: false }).winDrop).toBe(0);
  });

  it('summarises a game', () => {
    expect(gameAccuracy([])).toBe(0);
    expect(gameAccuracy([90, 90])).toBeCloseTo(90);
    expect(gameAccuracy([100, 20])).toBeLessThan(60);
    const strong = estimateElo({ accuracy: 92, botElo: 2000, result: 'win', moves: 40 });
    const weak = estimateElo({ accuracy: 50, botElo: 500, result: 'loss', moves: 40 });
    expect(strong).toBeGreaterThan(weak);
    expect(strong % 10).toBe(0);
    expect(estimateElo({ accuracy: 72, botElo: 3000, result: 'unfinished', moves: 10 })).toBe(1200);
    expect(estimateElo({ accuracy: 0, botElo: 100, result: 'loss', moves: 5 })).toBe(100);
  });
});

describe('analyzePosition', () => {
  it('reads the start position', () => {
    const f = analyzePosition(START);
    expect(f.phase).toBe('opening');
    expect(f.sideToMove).toBe('w');
    expect(f.inCheck).toBe(false);
    expect(f.materialBalance).toBe(0);
    expect(f.openFiles).toEqual([]);
    expect(f.white.material).toBe(39);
    expect(f.white.pieces).toEqual({ p: 8, n: 2, b: 2, r: 2, q: 1 });
    expect(f.white.undevelopedMinors).toEqual(['b1', 'c1', 'f1', 'g1']);
    expect(f.white.kingSquare).toBe('e1');
    expect(f.white.castled).toBe(false);
    expect(f.white.canCastle).toBe(true);
    expect(f.white.kingShield).toBe(3);
    expect(f.white.hanging).toEqual([]);
    expect(f.white.pawns).toEqual({ isolated: [], doubled: [], passed: [] });
    expect(f.white.mobility).toBe(20);
    expect(f.black.mobility).toBe(20);
    expect(f.white.bishopPair).toBe(true);
  });

  it('finds isolated, doubled and passed pawns', () => {
    const f = analyzePosition('4k3/pp4p1/8/3P4/8/2P5/2P3PP/4K3 w - - 0 1');
    expect(f.white.pawns.doubled).toEqual(['c2', 'c3']);
    expect(f.white.pawns.passed).toEqual(['d5']);
    expect(f.white.pawns.isolated).toEqual([]);
    expect(f.black.pawns.isolated).toEqual(['g7']);
    expect(f.black.pawns.passed).toEqual(['a7']);
    expect(f.phase).toBe('endgame');
    expect(f.openFiles).toEqual(['e', 'f']);
  });

  it('finds a hanging piece', () => {
    // Black knight on e4 attacked by the d3 pawn, white bishop on g5 attacked by the queen and undefended.
    const f = analyzePosition('rnbqkb1r/pppp1ppp/8/4p1B1/4n3/3P4/PPP1PPPP/RN1QKBNR w KQkq - 0 4');
    expect(f.black.hanging).toContain('e4');
    expect(f.white.hanging).toEqual(['g5']);
  });

  it('finds an absolute pin', () => {
    const f = analyzePosition('rnbqk1nr/pppp1ppp/8/4p3/1b1PP3/2N5/PPP2PPP/R1BQKBNR w KQkq - 2 4');
    expect(f.white.pinned).toEqual(['Nc3 (bị Bb4 ghim)']);
    expect(f.black.pinned).toEqual([]);
  });

  it('knows castling state, open files and check', () => {
    const f = analyzePosition('r4rk1/ppp2ppp/8/8/8/8/PPP2PPP/3RR1K1 w - - 0 20');
    expect(f.white.castled).toBe(true);
    expect(f.black.castled).toBe(true);
    expect(f.openFiles).toEqual(['d', 'e']);
    expect(f.white.rooksOnOpenFiles).toEqual(['d1', 'e1']);
    const check = analyzePosition('4k3/8/8/8/8/8/4R3/4K3 b - - 0 1');
    expect(check.inCheck).toBe(true);
    expect(check.white.mobility).toBeNull();
  });
});

describe('analyzeMove', () => {
  it('spots a knight fork', () => {
    const facts = analyzeMove('r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', 'b5c7', 40);
    expect(facts.san).toBe('Nc7+');
    expect(facts.isCheck).toBe(true);
    expect(facts.isFork).toBe(true);
    expect(facts.attacks).toEqual(['Ke8', 'Ra8']);
    expect(facts.movedPieceHanging).toBe(false);
  });

  it('describes opening moves', () => {
    const dev = analyzeMove('rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', 'g1f3', 2);
    expect(dev.developsPiece).toBe(true);
    expect(dev.attacks).toEqual([]);
    const queen = analyzeMove('rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', 'd1h5', 2);
    expect(queen.earlyQueen).toBe(true);
    const twice = analyzeMove('r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3', 'f3g1', 4);
    expect(twice.movesPieceTwiceInOpening).toBe(true);
    const castle = analyzeMove('r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', 'e1g1', 6);
    expect(castle.isCastle).toBe(true);
    expect(castle.changes.join('|')).not.toContain('mất quyền nhập thành');
  });

  it('reports a piece left hanging', () => {
    // Bishop goes to g5 where the black queen takes it for free.
    const facts = analyzeMove('rnbqkbnr/pppp1ppp/8/4p3/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 0 2', 'c1g5', 2);
    expect(facts.movedPieceHanging).toBe(true);
    expect(facts.changes.some((c) => c.includes('Tượng g5') && c.includes('treo'))).toBe(true);
    expect(isSacrifice('rnbqkbnr/pppp1ppp/8/4p3/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 0 2', 'c1g5')).toBe(true);
    expect(isSacrifice(START, 'g1f3')).toBe(false);
  });

  it('describes candidate lines', () => {
    const facts = describeLineFacts('rnbqkbnr/pppp1ppp/8/4p3/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 0 2', 'd4e5');
    expect(facts.some((f) => f.includes('ăn Tốt e5'))).toBe(true);
    expect(describeLineFacts('6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1', 'a1a8')).toContain('chiếu hết');
    expect(describeLineFacts(START, 'e2e9')).toEqual([]);
  });
});

describe('concepts', () => {
  it('has unique kebab-case ids', () => {
    expect(CONCEPTS.length).toBeGreaterThanOrEqual(35);
    expect(new Set(CONCEPTS.map((c) => c.id)).size).toBe(CONCEPTS.length);
    for (const c of CONCEPTS) expect(c.id).toMatch(/^[a-z]+(-[a-z]+)*$/);
    expect(conceptById('fork')?.name).toBe('Đòn đôi');
    expect(conceptById('nope')).toBeUndefined();
  });
});

describe('buildMoveBrief', () => {
  const fenBefore = 'rnbqkbnr/pppp1ppp/8/4p3/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 0 2';
  const fenAfter = 'rnbqkbnr/pppp1ppp/8/4p1B1/3P4/8/PPP2PPP/RN1QKBNR b KQkq - 1 2'.replace('PPP2PPP', 'PPP1PPPP');

  it('grades a blunder and lists the replies', () => {
    const brief = buildMoveBrief({
      kind: 'player-move',
      playerColor: 'w',
      fenBefore,
      uci: 'c1g5',
      plyIndex: 2,
      evalBefore: evalOf(fenBefore, [line(fenBefore, 'd4e5', 80, ['d4e5', 'b8c6']), line(fenBefore, 'g1f3', 30)]),
      evalAfter: evalOf(fenAfter, [line(fenAfter, 'd8g5', 350, ['d8g5', 'g1f3']), line(fenAfter, 'f7f6', 20)]),
      gameOver: null,
    });
    expect(brief.mover).toBe('w');
    expect(brief.moveNumber).toBe(2);
    expect(brief.fenAfter).toBe(fenAfter);
    expect(brief.move.san).toBe('Bg5');
    expect(brief.grade.grade).toBe('blunder');
    expect(brief.grade.winBefore).toBeCloseTo(cpToWin(80), 1);
    expect(brief.grade.winAfter).toBeCloseTo(100 - cpToWin(350), 1);
    expect(brief.best?.san).toBe('dxe5');
    expect(brief.best?.pv).toEqual(['dxe5', 'Nc6']);
    expect(brief.replies.map((r) => r.san)).toEqual(['Qxg5', 'f6']);
    expect(brief.replies[0].facts.some((f) => f.includes('ăn Tượng g5'))).toBe(true);
    expect(brief.playerWin).toBeCloseTo(100 - cpToWin(350), 1);
    expect(brief.conceptHints).toContain('count-attackers-defenders');
    expect(brief.conceptHints.length).toBeLessThanOrEqual(3);
    const sans = allowedSans(brief);
    for (const s of ['Bg5', 'dxe5', 'Nc6', 'Qxg5', 'Nf3', 'f6']) expect(sans.has(s)).toBe(true);
    expect(sans.has('Qh5')).toBe(false);
  });

  it('marks the engine move as best, from the player perspective on a bot move', () => {
    const after = new Chess(fenBefore);
    after.move('dxe5');
    const brief = buildMoveBrief({
      kind: 'bot-move',
      playerColor: 'b',
      fenBefore,
      uci: 'd4e5',
      plyIndex: 2,
      evalBefore: evalOf(fenBefore, [line(fenBefore, 'd4e5', 80)]),
      evalAfter: evalOf(after.fen(), [line(after.fen(), 'b8c6', -75)]),
      gameOver: null,
    });
    expect(brief.grade.grade).toBe('best');
    expect(brief.best).toBeNull();
    expect(brief.playerWin).toBeCloseTo(cpToWin(-75), 1);
  });

  it('handles checkmate with no reply lines', () => {
    const fen = '6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1';
    const brief = buildMoveBrief({
      kind: 'player-move',
      playerColor: 'w',
      fenBefore: fen,
      uci: 'a1a8',
      plyIndex: 60,
      evalBefore: evalOf(fen, [{ ...line(fen, 'a1a8', mateScore()), mate: 1, win: 100 }]),
      evalAfter: evalOf('R5k1/5ppp/8/8/8/8/8/4K3 b - - 1 1', []),
      gameOver: 'checkmate',
    });
    expect(brief.move.isMate).toBe(true);
    expect(brief.grade.winAfter).toBe(100);
    expect(brief.grade.grade).toBe('best');
    expect(brief.replies).toEqual([]);
    expect(brief.playerWin).toBe(100);
    expect(allowedSans(brief).has('Ra8')).toBe(true);
  });
});

function mateScore(): number {
  return 99999;
}

describe('maia', () => {
  it('indexes moves like the model outputs', () => {
    expect(moveIndex('a1a1')).toBe(0);
    expect(moveIndex('a1a2')).toBe(8);
    expect(moveIndex('e2e4')).toBe(12 * 64 + 28);
    expect(moveIndex('a7a8q')).toBe(4096);
    expect(moveIndex('a7b8n')).toBe(4096 + 7);
    expect(moveIndex('h7h8n')).toBe(4351);
  });

  it('mirrors a position so the side to move is White', () => {
    expect(mirrorFen('rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQK2R b Kq e3 0 2')).toBe(
      'rnbqk2r/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w Qk e6 0 2',
    );
  });

  it('encodes Black to move from the mover\'s side and keeps real-board moves', () => {
    const black = encodePosition('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1');
    expect(black.moves).toHaveLength(20);
    // e7e5 on the real board is e2e4 from Black's side
    expect(black.moves.find((m) => m.uci === 'e7e5')?.index).toBe(moveIndex('e2e4'));
    // the mover's king sits on e1 (square 4, channel K = 5); the enemy pawn on e4 is seen on e5
    expect(black.tokens[4 * 12 + 5]).toBe(1);
    expect(black.tokens[36 * 12 + 6]).toBe(1);
    expect(black.tokens.reduce((a, b) => a + b, 0)).toBe(32);
  });

  it('turns logits into probabilities over legal moves only', () => {
    const input = encodePosition(START);
    const logits = new Float32Array(4352).fill(50);
    for (const m of input.moves) logits[m.index] = 0;
    logits[moveIndex('e2e4')] = Math.log(3);
    const policy = policyFromLogits(input, logits);
    expect(policy[0].uci).toBe('e2e4');
    expect(policy.reduce((a, m) => a + m.p, 0)).toBeCloseTo(1);
    expect(policy[0].p).toBeCloseTo(3 / 22);
  });

  it('never samples moves under the floor and flattens with temperature', () => {
    const policy = [
      { uci: 'a', p: 0.9 },
      { uci: 'b', p: 0.09 },
      { uci: 'c', p: 0.01 },
    ];
    expect(sampleHumanMove(policy, 1, 0.02, () => 0.999)).toBe('b');
    expect(sampleHumanMove(policy, 1, 0.02, () => 0.9)).toBe('a');
    // sqrt weights: a 0.949, b 0.3 -> a holds 76% instead of 91%
    expect(sampleHumanMove(policy, 2, 0.02, () => 0.8)).toBe('b');
    expect(sampleHumanMove([{ uci: 'only', p: 0.001 }], 1)).toBe('only');
  });
});

describe('quickNote', () => {
  const brief = (uci: string, fenBefore: string, cpBefore: number, bestUci: string, cpAfter: number, replyUci: string, kind: 'player-move' | 'bot-move' = 'player-move') => {
    const c = new Chess(fenBefore);
    c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4) });
    return buildMoveBrief({
      kind,
      playerColor: kind === 'player-move' ? 'w' : 'b',
      fenBefore,
      uci,
      plyIndex: 0,
      evalBefore: evalOf(fenBefore, [line(fenBefore, bestUci, cpBefore, [bestUci])]),
      evalAfter: evalOf(c.fen(), [line(c.fen(), replyUci, cpAfter, [replyUci])]),
      gameOver: null,
    });
  };

  it('praises a best move and says what it does, with no AI needed', () => {
    const b = brief('e2e4', START, 30, 'e2e4', -30, 'e7e5');
    const note = quickNote(b);
    expect(b.grade.grade).toBe('best');
    expect(note).toContain('trung tâm');
    expect(note).not.toContain('Tốt hơn');
    expect(wantsAutoCoach(b)).toBe(false);
  });

  it('explains a blunder with the loss, the punishing reply and the better move', () => {
    // 1.e4 e5 2.Qh5 Nc6 3.Qxe5+?? loses the queen to Nxe5
    const fen = 'r1bqkbnr/pppp1ppp/2n5/4p2Q/4P3/8/PPPP1PPP/RNB1KBNR w KQkq - 2 3';
    const b = brief('h5e5', fen, 20, 'g1f3', 700, 'c6e5');
    const note = quickNote(b);
    expect(b.grade.grade).toBe('blunder');
    expect(note).toMatch(/Sai lầm nghiêm trọng: mất khoảng \*\*\d+%\*\*/);
    expect(note).toContain('**Nxe5**');
    expect(note).toContain('**Tốt hơn:** Nf3');
    expect(wantsAutoCoach(b)).toBe(true);
  });

  it('describes a bot error without giving away the punishing move', () => {
    const fen = 'r1bqkbnr/pppp1ppp/2n5/4p2Q/4P3/8/PPPP1PPP/RNB1KBNR w KQkq - 2 3';
    const b = brief('h5e5', fen, 20, 'g1f3', 700, 'c6e5', 'bot-move');
    const note = quickNote(b);
    expect(note).toContain('Hãy tìm nước trừng phạt');
    expect(note).not.toContain('Nxe5');
    expect(wantsAutoCoach(b)).toBe(false);
  });
});

describe('assessment', () => {
  const mk = (list: [string, boolean, number | null, number | null][]): SavedMove[] =>
    list.map(([uci, isPlayer, playerWin, winDrop], ply) => ({
      ply, san: uci, uci, isPlayer, playerWin, grade: winDrop === null ? null : 'good', winDrop, bestSan: null, bestUci: null, coachText: '', concepts: [],
    }));
  // 1.e4 e5 2.Nf3 Nc6 3.Bb5 a6 4.Ba4 Nf6 5.O-O Be7 (white = player)
  const game = mk([
    ['e2e4', true, 52, 0], ['e7e5', false, 51, 1], ['g1f3', true, 52, 0], ['b8c6', false, 52, 0],
    ['f1b5', true, 53, 0], ['a7a6', false, 55, 2], ['b5a4', true, 54, 1], ['g8f6', false, 53, 1],
    ['e1g1', true, 54, 0], ['f8e7', false, 53, 0],
  ]);

  it('scores a clean game high and leaves criteria without samples empty', () => {
    const a = assess({ moves: game, accuracy: 96, result: 'draw' });
    expect(a.scores.accuracy).toBe(96);
    expect(a.scores.opening).toBeGreaterThanOrEqual(95);
    expect(a.scores.tactics).toBe(100);
    expect(a.scores.conversion).toBeNull();
    expect(a.scores.resilience).toBeNull();
    expect(a.scores.endgame).toBeNull();
  });

  it('counts a blunder against tactics and an ignored bot error as a missed chance', () => {
    const bad = mk([
      ['e2e4', true, 52, 0], ['e7e5', false, 51, 1], ['g1f3', true, 52, 0], ['b8c6', false, 52, 0],
      ['f1c4', true, 51, 1], ['f8c5', false, 50, 1], ['b1c3', true, 49, 1], ['g8f6', false, 49, 0],
      ['d2d3', true, 30, 19], ['h7h6', false, 55, 20], ['c1e3', true, 46, 9],
    ]);
    const a = assess({ moves: bad, accuracy: 70, result: 'loss' });
    expect(a.scores.tactics!).toBeLessThan(75);
    expect(a.detail.tactics).toContain('1 lần mất thế nặng, tận dụng 0/1');
  });

  it('compares with earlier exam games and ignores differences under five points', () => {
    const cur = assess({ moves: game, accuracy: 90, result: 'draw' });
    const old = (acc: number, botElo: number) => ({
      id: 'x', endedAt: '', botLevel: 1, botElo, result: 'draw' as const,
      assessment: { ...cur, scores: { ...cur.scores, accuracy: acc, tactics: 60 } },
    });
    const c = compare(cur, 800, [old(88, 800), old(70, 1100)]);
    expect(c.previous?.assessment.scores.accuracy).toBe(88);
    expect(c.average?.accuracy).toBe(79);
    expect(c.best).toBe('tactics');
    expect(c.differentBot).toBe(false);
    expect(compare(cur, 800, []).average).toBeNull();
  });
});
