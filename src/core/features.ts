// Position Analyzer: deterministic facts about a position and a move, computed from the board.
// The coach explains these facts; it never has to work them out from a FEN.
import { Chess } from 'chess.js';
import type { Square } from 'chess.js';
import type { Color, MoveFacts, PawnStructure, PositionFeatures, SideFeatures } from './types.ts';

interface Piece {
  type: string;
  color: Color;
}
type Board = Map<string, Piece>;

const FILES = 'abcdefgh';
export const PIECE_VALUE: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
export const PIECE_NAME_VI: Record<string, string> = {
  p: 'Tốt',
  n: 'Mã',
  b: 'Tượng',
  r: 'Xe',
  q: 'Hậu',
  k: 'Vua',
};
const CENTER = ['d4', 'e4', 'd5', 'e5'];
const MINOR_HOME: Record<Color, Record<string, string>> = {
  w: { b1: 'n', g1: 'n', c1: 'b', f1: 'b' },
  b: { b8: 'n', g8: 'n', c8: 'b', f8: 'b' },
};

const other = (c: Color): Color => (c === 'w' ? 'b' : 'w');
const sq = (file: number, rank: number): string => FILES[file] + String(rank);
const fileOf = (s: string): number => FILES.indexOf(s[0]);
const rankOf = (s: string): number => Number(s[1]);
const onBoard = (f: number, r: number): boolean => f >= 0 && f < 8 && r >= 1 && r <= 8;
/** "Mã c3" */
const viPiece = (type: string, square: string): string => `${PIECE_NAME_VI[type]} ${square}`;
/** "Nc3", pawns as "Pc3" so the label is never a bare square. */
const sanLabel = (type: string, square: string): string => type.toUpperCase() + square;
const sideName = (c: Color): string => (c === 'w' ? 'Trắng' : 'Đen');

function readBoard(chess: Chess): Board {
  const board: Board = new Map();
  for (const row of chess.board()) {
    for (const cell of row) {
      if (cell) board.set(cell.square, { type: cell.type, color: cell.color });
    }
  }
  return board;
}

function attackersOf(chess: Chess, square: string, by: Color): string[] {
  return chess.attackers(square as Square, by);
}

/** Attacked and either undefended or attacked by a cheaper piece. Kings never hang. */
function isHangingAt(chess: Chess, board: Board, square: string): boolean {
  const piece = board.get(square);
  if (!piece || piece.type === 'k') return false;
  const attackers = attackersOf(chess, square, other(piece.color));
  if (attackers.length === 0) return false;
  const defenders = attackersOf(chess, square, piece.color);
  if (defenders.length === 0) return true;
  const cheapest = Math.min(...attackers.map((a) => PIECE_VALUE[board.get(a)?.type ?? 'k']));
  return cheapest < PIECE_VALUE[piece.type];
}

function pawnStructure(board: Board, color: Color): PawnStructure {
  const mine: string[] = [];
  const theirs: string[] = [];
  for (const [square, p] of board) {
    if (p.type !== 'p') continue;
    (p.color === color ? mine : theirs).push(square);
  }
  const isolated: string[] = [];
  const doubled: string[] = [];
  const passed: string[] = [];
  for (const square of mine) {
    const f = fileOf(square);
    const r = rankOf(square);
    if (!mine.some((o) => Math.abs(fileOf(o) - f) === 1)) isolated.push(square);
    if (mine.some((o) => o !== square && fileOf(o) === f)) doubled.push(square);
    const blocked = theirs.some((o) => {
      if (Math.abs(fileOf(o) - f) > 1) return false;
      return color === 'w' ? rankOf(o) > r : rankOf(o) < r;
    });
    if (!blocked) passed.push(square);
  }
  return { isolated: isolated.sort(), doubled: doubled.sort(), passed: passed.sort() };
}

/** Own pieces absolutely pinned to the king, with the pinning piece. */
function pinnedPieces(board: Board, color: Color, kingSquare: string): string[] {
  const out: string[] = [];
  if (!kingSquare) return out;
  const kf = fileOf(kingSquare);
  const kr = rankOf(kingSquare);
  const dirs = [
    [1, 0], [-1, 0], [0, 1], [0, -1],
    [1, 1], [1, -1], [-1, 1], [-1, -1],
  ];
  for (const [df, dr] of dirs) {
    const sliders = df === 0 || dr === 0 ? 'rq' : 'bq';
    let candidate: string | null = null;
    let f = kf + df;
    let r = kr + dr;
    while (onBoard(f, r)) {
      const s = sq(f, r);
      const p = board.get(s);
      if (p) {
        if (p.color === color) {
          if (candidate) break;
          candidate = s;
        } else {
          if (candidate && sliders.includes(p.type)) {
            const mine = board.get(candidate)!;
            out.push(`${sanLabel(mine.type, candidate)} (bị ${sanLabel(p.type, s)} ghim)`);
          }
          break;
        }
      }
      f += df;
      r += dr;
    }
  }
  return out;
}

/** Legal moves `color` would have if it were to move; null when that position is illegal. */
function mobilityOf(chess: Chess, color: Color): number | null {
  if (chess.turn() === color) return chess.moves().length;
  // The side to move is in check: handing the move over would leave an illegal position.
  if (chess.isCheck()) return null;
  const parts = chess.fen().split(' ');
  parts[1] = color;
  parts[3] = '-';
  try {
    return new Chess(parts.join(' ')).moves().length;
  } catch {
    return null;
  }
}

function openFilesOf(board: Board): string[] {
  const withPawn = new Set<number>();
  for (const [square, p] of board) if (p.type === 'p') withPawn.add(fileOf(square));
  return [...FILES].filter((_, i) => !withPawn.has(i));
}

function sideFeatures(chess: Chess, board: Board, color: Color, openFiles: string[]): SideFeatures {
  const pieces: Record<string, number> = { p: 0, n: 0, b: 0, r: 0, q: 0 };
  let material = 0;
  let kingSquare = '';
  const mine: [string, Piece][] = [];
  for (const [square, p] of board) {
    if (p.color !== color) continue;
    mine.push([square, p]);
    if (p.type === 'k') kingSquare = square;
    else {
      pieces[p.type]++;
      material += PIECE_VALUE[p.type];
    }
  }

  const home = MINOR_HOME[color];
  const undevelopedMinors = Object.keys(home)
    .filter((s) => {
      const p = board.get(s);
      return p !== undefined && p.color === color && p.type === home[s];
    })
    .sort();

  const rights = chess.getCastlingRights(color);
  const canCastle = rights.k || rights.q;
  const backRank = color === 'w' ? 1 : 8;
  const kf = kingSquare ? fileOf(kingSquare) : 4;
  const kr = kingSquare ? rankOf(kingSquare) : backRank;
  // Heuristic: king tucked on the wing of its back rank with no castling right left.
  const castled = !canCastle && kr === backRank && (kf >= 6 || kf <= 2);

  let kingShield = 0;
  const shieldRank = kr + (color === 'w' ? 1 : -1);
  for (const df of [-1, 0, 1]) {
    if (!onBoard(kf + df, shieldRank)) continue;
    const p = board.get(sq(kf + df, shieldRank));
    if (p && p.color === color && p.type === 'p') kingShield++;
  }

  const attackersNearKing = new Set<string>();
  if (kingSquare) {
    for (let df = -1; df <= 1; df++) {
      for (let dr = -1; dr <= 1; dr++) {
        if (df === 0 && dr === 0) continue;
        if (!onBoard(kf + df, kr + dr)) continue;
        for (const a of attackersOf(chess, sq(kf + df, kr + dr), other(color))) {
          if (board.get(a)?.type !== 'k') attackersNearKing.add(a);
        }
      }
    }
  }

  const hanging = mine
    .map(([square]) => square)
    .filter((square) => isHangingAt(chess, board, square))
    .sort();

  let centerControl = 0;
  for (const c of CENTER) {
    if (attackersOf(chess, c, color).length > 0) centerControl++;
    const p = board.get(c);
    if (p && p.color === color && p.type === 'p') centerControl++;
  }

  const rooksOnOpenFiles = mine
    .filter(([square, p]) => p.type === 'r' && openFiles.includes(square[0]))
    .map(([square]) => square)
    .sort();

  return {
    material,
    pieces,
    pawns: pawnStructure(board, color),
    undevelopedMinors,
    kingSquare,
    castled,
    canCastle,
    kingShield,
    kingAttackers: attackersNearKing.size,
    bishopPair: pieces.b >= 2,
    hanging,
    pinned: pinnedPieces(board, color, kingSquare),
    mobility: mobilityOf(chess, color),
    centerControl,
    rooksOnOpenFiles,
  };
}

function phaseOf(chess: Chess, white: SideFeatures, black: SideFeatures): PositionFeatures['phase'] {
  const nonPawn = (s: SideFeatures): number => s.material - s.pieces.p;
  const noQueens = white.pieces.q + black.pieces.q === 0;
  const total = nonPawn(white) + nonPawn(black);
  if (total <= 16 || (noQueens && total <= 26)) return 'endgame';
  const undeveloped = white.undevelopedMinors.length + black.undevelopedMinors.length;
  if (chess.moveNumber() <= 12 && undeveloped >= 3) return 'opening';
  return 'middlegame';
}

export function analyzePosition(fen: string): PositionFeatures {
  const chess = new Chess(fen);
  const board = readBoard(chess);
  const openFiles = openFilesOf(board);
  const white = sideFeatures(chess, board, 'w', openFiles);
  const black = sideFeatures(chess, board, 'b', openFiles);
  return {
    fen,
    phase: phaseOf(chess, white, black),
    sideToMove: chess.turn(),
    inCheck: chess.isCheck(),
    materialBalance: white.material - black.material,
    openFiles,
    white,
    black,
  };
}

function parseUci(uci: string): { from: string; to: string; promotion?: string } {
  return { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci.length > 4 ? uci[4] : undefined };
}

/** Enemy non-pawn pieces attacked from `square`, and whether two of them are real targets. */
function attacksFrom(chess: Chess, board: Board, square: string): { labels: string[]; isFork: boolean } {
  const me = board.get(square);
  if (!me) return { labels: [], isFork: false };
  const labels: string[] = [];
  let targets = 0;
  for (const [s, p] of board) {
    if (p.color === me.color || p.type === 'p') continue;
    if (!attackersOf(chess, s, me.color).includes(square as Square)) continue;
    labels.push(sanLabel(p.type, s));
    const undefended = attackersOf(chess, s, p.color).length === 0;
    if (p.type === 'k' || undefended || PIECE_VALUE[p.type] > PIECE_VALUE[me.type]) targets++;
  }
  labels.sort();
  return { labels, isFork: targets >= 2 };
}

const added = (before: string[], after: string[]): string[] => after.filter((x) => !before.includes(x));

function describeChanges(
  before: PositionFeatures,
  after: PositionFeatures,
  boardAfter: Board,
  mover: Color,
  isCastle: boolean,
  to: string,
): string[] {
  const out: string[] = [];
  const side = (f: PositionFeatures, c: Color): SideFeatures => (c === 'w' ? f.white : f.black);
  const piecesAt = (squares: string[]): string =>
    squares.map((s) => viPiece(boardAfter.get(s)?.type ?? 'p', s)).join(', ');

  for (const c of [mover, other(mover)]) {
    const b = side(before, c);
    const a = side(after, c);
    const who = sideName(c);

    const nowHanging = added(b.hanging, a.hanging);
    if (nowHanging.length) out.push(`${who}: ${piecesAt(nowHanging)} đang bị treo (có thể bị ăn lời quân)`);
    const savedPieces = b.hanging.filter((s) => !a.hanging.includes(s) && boardAfter.get(s)?.color === c);
    if (savedPieces.length) out.push(`${who}: ${piecesAt(savedPieces)} không còn bị treo`);

    const nowPinned = added(b.pinned, a.pinned);
    for (const p of nowPinned) out.push(`${who}: ${p}`);

    const newPassed = added(b.pawns.passed, a.pawns.passed);
    if (newPassed.length) out.push(`${who} có Tốt thông mới: ${newPassed.join(', ')}`);
    const newIsolated = added(b.pawns.isolated, a.pawns.isolated);
    if (newIsolated.length) out.push(`${who} có Tốt cô lập mới: ${newIsolated.join(', ')}`);
    const newDoubled = added(b.pawns.doubled, a.pawns.doubled);
    if (newDoubled.length) out.push(`${who} có Tốt chồng mới: ${newDoubled.join(', ')}`);

    if (b.canCastle && !a.canCastle && !(c === mover && isCastle)) out.push(`${who} mất quyền nhập thành`);
    if (b.kingSquare === a.kingSquare && a.kingShield < b.kingShield) {
      out.push(`Lá chắn Tốt trước Vua ${who} yếu đi (${b.kingShield} → ${a.kingShield})`);
    }
    if (a.kingAttackers > b.kingAttackers && a.kingAttackers >= 2) {
      out.push(`Vua ${who} bị thêm quân nhòm ngó (${a.kingAttackers} quân tấn công các ô cạnh Vua)`);
    }
    const newRookFiles = added(b.rooksOnOpenFiles, a.rooksOnOpenFiles);
    if (newRookFiles.length) out.push(`${who} có Xe trên cột mở: ${newRookFiles.join(', ')}`);
    if (b.bishopPair && !a.bishopPair) out.push(`${who} mất cặp Tượng`);
  }

  const opened = added(before.openFiles, after.openFiles);
  if (opened.length) out.push(`Cột ${opened.join(', ')} trở thành cột mở`);

  const balanceForMover = (f: PositionFeatures): number => (mover === 'w' ? f.materialBalance : -f.materialBalance);
  const swing = balanceForMover(after) - balanceForMover(before);
  if (swing !== 0) {
    const total = balanceForMover(after);
    const state = total === 0 ? 'cân bằng quân' : `${sideName(total > 0 ? mover : other(mover))} hơn ${Math.abs(total)} điểm quân`;
    out.push(`Sau nước này: ${state}`);
  }

  const moverCenter = side(after, mover).centerControl - side(before, mover).centerControl;
  if (moverCenter >= 2) out.push(`${sideName(mover)} tăng kiểm soát trung tâm`);
  if (CENTER.includes(to) && boardAfter.get(to)?.type === 'p') out.push(`Tốt chiếm ô trung tâm ${to}`);
  return out;
}

export function analyzeMove(fenBefore: string, uci: string, plyIndex: number): MoveFacts {
  const chess = new Chess(fenBefore);
  const mover = chess.turn();
  const boardBefore = readBoard(chess);
  const before = analyzePosition(fenBefore);
  const move = chess.move(parseUci(uci));
  const boardAfter = readBoard(chess);
  const after = analyzePosition(chess.fen());

  const isCastle = move.isKingsideCastle() || move.isQueensideCastle();
  const { labels, isFork } = attacksFrom(chess, boardAfter, move.to);
  const moveNumber = Math.floor(plyIndex / 2) + 1;
  const moverBefore = mover === 'w' ? before.white : before.black;

  const home = MINOR_HOME[mover];
  const developsPiece = home[move.from] === move.piece;
  const isMinorOrQueen = move.piece === 'n' || move.piece === 'b' || move.piece === 'q';
  const leftHomeAlready =
    move.piece === 'q' ? move.from !== (mover === 'w' ? 'd1' : 'd8') : home[move.from] !== move.piece;
  const movesPieceTwiceInOpening =
    before.phase === 'opening' &&
    isMinorOrQueen &&
    leftHomeAlready &&
    !move.captured &&
    moverBefore.undevelopedMinors.length >= 2 &&
    !moverBefore.hanging.includes(move.from);
  const earlyQueen = move.piece === 'q' && move.from === (mover === 'w' ? 'd1' : 'd8') && moveNumber <= 6;

  void boardBefore;
  return {
    san: move.san,
    uci,
    piece: move.piece,
    from: move.from,
    to: move.to,
    captured: move.captured ?? null,
    isCheck: chess.isCheck(),
    isMate: chess.isCheckmate(),
    isCastle,
    promotion: move.promotion ?? null,
    movedPieceHanging: isHangingAt(chess, boardAfter, move.to),
    attacks: labels,
    isFork,
    developsPiece,
    movesPieceTwiceInOpening,
    earlyQueen,
    changes: describeChanges(before, after, boardAfter, mover, isCastle, move.to),
  };
}

/** The moved piece (worth 3+) is left hanging, or it takes a cheaper piece that is defended. */
export function isSacrifice(fenBefore: string, uci: string): boolean {
  const chess = new Chess(fenBefore);
  let move;
  try {
    move = chess.move(parseUci(uci));
  } catch {
    return false;
  }
  if (chess.isCheckmate()) return false;
  const value = PIECE_VALUE[move.promotion ?? move.piece];
  if (move.piece === 'k' || value < 3) return false;
  const board = readBoard(chess);
  const capturedValue = move.captured ? PIECE_VALUE[move.captured] : 0;
  const attackers = attackersOf(chess, move.to, other(move.color));
  if (attackers.length === 0) return false;
  if (capturedValue >= value) return false;
  if (isHangingAt(chess, board, move.to)) return true;
  return capturedValue > 0 && capturedValue < value;
}

/** Short Vietnamese facts about a candidate move, for BriefLine.facts. */
/** The same position with `color` to move (no en passant), or null when that is illegal (e.g. the other king is in check). */
function sameSideToMove(fen: string, color: Color): Chess | null {
  const parts = fen.split(' ');
  parts[1] = color;
  parts[3] = '-';
  try {
    return new Chess(parts.join(' '));
  } catch {
    return null;
  }
}

export function describeLineFacts(fen: string, uci: string): string[] {
  const chess = new Chess(fen);
  const boardBefore = readBoard(chess);
  let move;
  try {
    move = chess.move(parseUci(uci));
  } catch {
    return [];
  }
  const board = readBoard(chess);
  const out: string[] = [];
  const mover = move.color;

  if (chess.isCheckmate()) out.push('chiếu hết');
  else if (chess.isCheck()) out.push('chiếu Vua');
  if (move.isKingsideCastle()) out.push('nhập thành cánh Vua, đưa Vua vào chỗ an toàn');
  if (move.isQueensideCastle()) out.push('nhập thành cánh Hậu');
  if (move.captured) {
    const capSquare = move.isEnPassant() ? move.to[0] + move.from[1] : move.to;
    const defended = attackersOf(chess, move.to, other(mover)).length > 0;
    out.push(`ăn ${viPiece(move.captured, capSquare)}${defended ? ' (bên kia ăn lại được)' : ' (không bị ăn lại)'}`);
  }
  if (move.promotion) out.push(`phong cấp thành ${PIECE_NAME_VI[move.promotion]}`);
  if (MINOR_HOME[mover][move.from] === move.piece) out.push(`phát triển ${PIECE_NAME_VI[move.piece]} ra ${move.to}`);

  const { labels, isFork } = attacksFrom(chess, board, move.to);
  const targets = labels.filter((l) => l[0] !== 'K');
  if (isFork) out.push(`đòn đôi: cùng lúc tấn công ${labels.join(', ')}`);
  else if (targets.length) out.push(`tấn công ${targets.join(', ')}`);

  // An even or winning trade: "đối thủ ăn lại được" already says it, no second warning.
  const fairTrade = move.captured !== undefined && PIECE_VALUE[move.captured] >= PIECE_VALUE[move.piece] && attackersOf(chess, move.to, other(mover)).length > 0;
  if (!fairTrade && isHangingAt(chess, board, move.to)) out.push(`${viPiece(move.promotion ?? move.piece, move.to)} có thể bị ăn`);
  if (isHangingAt(new Chess(fen), boardBefore, move.from)) out.push(`rút ${PIECE_NAME_VI[move.piece]} khỏi ô đang bị tấn công`);
  if (move.piece === 'p' && CENTER.includes(move.to)) out.push(`Tốt chiếm trung tâm ${move.to}`);
  if (move.piece === 'r' && openFilesOf(board).includes(move.to[0]) && move.from[0] !== move.to[0]) {
    out.push(`đưa Xe vào cột mở ${move.to[0]}`);
  }

  // Pawns are left out of `attacksFrom`; a loose pawn the moved piece now hits is still worth saying.
  const loosePawns: string[] = [];
  for (const [square, piece] of board) {
    if (piece.color === mover || piece.type !== 'p') continue;
    if (attackersOf(chess, square, mover).includes(move.to) && isHangingAt(chess, board, square)) loosePawns.push(viPiece('p', square));
  }
  if (loosePawns.length && !isFork) out.push(`tấn công ${loosePawns.slice(0, 2).join(', ')} chưa được bảo vệ`);

  // Quiet purposes: pieces that were loose before and are guarded now, and lines the move opened.
  const before = new Chess(fen);
  const saved: string[] = [];
  const opened: string[] = [];
  const afterAsMover = sameSideToMove(chess.fen(), mover);
  for (const [square, piece] of boardBefore) {
    if (piece.color !== mover || square === move.from || piece.type === 'k') continue;
    if (!board.has(square)) continue;
    if (isHangingAt(before, boardBefore, square) && !isHangingAt(chess, board, square)) saved.push(viPiece(piece.type, square));
    if ((piece.type === 'b' || piece.type === 'q' || piece.type === 'r') && afterAsMover) {
      const was = before.moves({ square: square as never, verbose: true }).length;
      const now = afterAsMover.moves({ square: square as never, verbose: true }).length;
      if (was === 0 && now > 0 && piece.type !== 'r') opened.push(viPiece(piece.type, square));
    }
  }
  if (saved.length) out.push(`bảo vệ ${saved.slice(0, 2).join(', ')}`);
  if (opened.length && !move.isKingsideCastle() && !move.isQueensideCastle()) out.push(`mở đường cho ${opened.slice(0, 2).join(', ')}`);
  return out;
}
