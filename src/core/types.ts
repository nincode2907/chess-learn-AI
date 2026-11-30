// Shared contracts between the browser (engine, analyzer, UI) and the server (coach).
// Erasable TypeScript only (no enums, no parameter properties): the server runs this with
// Node's built-in type stripping.

export type Color = 'w' | 'b';

/** One engine line. Scores are always from the point of view of the side to move in `fen`. */
export interface EngineLine {
  /** First move of the line, UCI (e2e4, e7e8q). */
  uci: string;
  /** First move of the line, SAN. */
  san: string;
  /** Centipawns for the side to move; mate scores are mapped to +/-(100000 - plies). */
  cp: number;
  /** Mate in N for the side to move (negative: getting mated), or null. */
  mate: number | null;
  /** Winning chances (0..100) of the side to move. */
  win: number;
  /** Principal variation in SAN, first move included. */
  pv: string[];
}

export interface PositionEval {
  fen: string;
  depth: number;
  /** Best first. Empty when the game is over in this position. */
  lines: EngineLine[];
}

export type Grade =
  | 'brilliant'
  | 'best'
  | 'excellent'
  | 'good'
  | 'inaccuracy'
  | 'mistake'
  | 'blunder';

export interface MoveGrade {
  grade: Grade;
  /** Mover's winning chances before the move (if they had played the best move), 0..100. */
  winBefore: number;
  /** Mover's winning chances after the move actually played, 0..100. */
  winAfter: number;
  /** winBefore - winAfter, never below 0. */
  winDrop: number;
  /** Lichess-style accuracy of this move, 0..100. */
  accuracy: number;
}

export interface PawnStructure {
  isolated: string[];
  doubled: string[];
  passed: string[];
}

export interface SideFeatures {
  /** Material in pawn units (P1 N3 B3 R5 Q9), king excluded. */
  material: number;
  /** e.g. { p: 8, n: 2, b: 2, r: 2, q: 1 } */
  pieces: Record<string, number>;
  pawns: PawnStructure;
  /** Squares of knights/bishops still on their starting squares. */
  undevelopedMinors: string[];
  kingSquare: string;
  castled: boolean;
  canCastle: boolean;
  /** Friendly pawns directly shielding the king (0..3). */
  kingShield: number;
  /** Enemy pieces attacking squares next to the king. */
  kingAttackers: number;
  bishopPair: boolean;
  /** Squares of own pieces that are attacked and either undefended or attacked by a cheaper piece. */
  hanging: string[];
  /** Own pieces absolutely pinned to the king, e.g. "Nc3 (bị Bb4 ghim)". */
  pinned: string[];
  /** Number of legal moves this side would have if it were to move (null when unknowable). */
  mobility: number | null;
  /** How many of d4,e4,d5,e5 this side attacks, plus pawns standing there. */
  centerControl: number;
  rooksOnOpenFiles: string[];
}

export interface PositionFeatures {
  fen: string;
  phase: 'opening' | 'middlegame' | 'endgame';
  sideToMove: Color;
  inCheck: boolean;
  /** white material minus black material, pawn units. */
  materialBalance: number;
  openFiles: string[];
  white: SideFeatures;
  black: SideFeatures;
}

/** Deterministic facts about one move, computed from the board. */
export interface MoveFacts {
  san: string;
  uci: string;
  piece: string; // p n b r q k
  from: string;
  to: string;
  captured: string | null;
  isCheck: boolean;
  isMate: boolean;
  isCastle: boolean;
  promotion: string | null;
  /** The moved piece can be taken for free or by a cheaper piece on its new square. */
  movedPieceHanging: boolean;
  /** Enemy pieces (not pawns) the moved piece now attacks, e.g. ["Qd8", "Ra8"]. */
  attacks: string[];
  /** True when `attacks` holds two or more targets that are undefended or worth more. */
  isFork: boolean;
  /** First time this minor piece leaves its starting square. */
  developsPiece: boolean;
  /** Same piece moved again during the opening while other minors are undeveloped. */
  movesPieceTwiceInOpening: boolean;
  /** Queen leaves home in the first 6 moves. */
  earlyQueen: boolean;
  /** Human-readable Vietnamese facts about what changed, e.g. "Mã c3 không còn được bảo vệ". */
  changes: string[];
}

export interface Concept {
  id: string;
  name: string;
  phase: 'opening' | 'middlegame' | 'endgame' | 'all';
  /** One or two sentences, Vietnamese. */
  principle: string;
}

/** A candidate reply as shown to the coach. */
export interface BriefLine {
  san: string;
  /** Winning chances of the side that plays this move, after it. */
  win: number;
  pv: string[];
  facts: string[];
}

/** Everything the coach is allowed to know about one move. */
export interface MoveBrief {
  kind: 'player-move' | 'bot-move';
  moveNumber: number;
  playerColor: Color;
  /** Who made the move. */
  mover: Color;
  fenBefore: string;
  fenAfter: string;
  move: MoveFacts;
  grade: MoveGrade;
  /** Best move in the position before, with its line. Null when the played move was best. */
  best: BriefLine | null;
  /** Engine's top replies for the side to move after this move (the opponent of the mover). */
  replies: BriefLine[];
  featuresAfter: PositionFeatures;
  /** Player's winning chances after the move, 0..100. */
  playerWin: number;
  /** Concept ids the analyzer thinks apply (may be empty). */
  conceptHints: string[];
  gameOver: string | null;
}

export interface GameSummaryInput {
  playerColor: Color;
  botElo: number;
  result: 'win' | 'loss' | 'draw' | 'unfinished';
  accuracy: number;
  estimatedElo: number;
  counts: Record<Grade, number>;
  /** The worst few moves of the game. */
  keyMoments: { moveNumber: number; san: string; grade: Grade; winDrop: number; bestSan: string | null; concepts: string[] }[];
  pgn: string;
  /** How the game ended, in Vietnamese (e.g. "Bạn xin thua"). */
  endReason?: string;
}

/** One recent move as the coach sees it when answering a question. */
export interface RecentMove {
  moveNumber: number;
  byPlayer: boolean;
  san: string;
  grade: Grade | null;
  /** What the move did, from the board analyzer. */
  facts: string[];
  /** The engine's better move, when the played one was not best. */
  best: BriefLine | null;
}

export type ProviderId = 'claude' | 'codex';

/** Body of POST /api/coach. The response is an SSE stream of CoachEvent. */
export type CoachRequest = {
  /** One id per game: the server keeps one coach conversation per session. */
  sessionId: string;
  provider: ProviderId;
  /** Provider-specific model name, e.g. "sonnet", "opus", "haiku" for claude. Empty = default. */
  model: string;
} & (
  /** `short`: one or two sentences instead of the full template ("Sơ lược" mode). */
  | { type: 'move'; brief: MoveBrief; short?: boolean }
  | { type: 'hint'; fen: string; playerColor: Color; best: BriefLine; features: PositionFeatures }
  | {
      type: 'ask';
      question: string;
      fen: string;
      playerColor: Color;
      lines: BriefLine[];
      features: PositionFeatures;
      /** The last few moves, oldest first, so questions like "why did I take that pawn?" can be answered. */
      recent?: RecentMove[];
    }
  | { type: 'explain-more'; brief: MoveBrief }
  | { type: 'summary'; summary: GameSummaryInput }
  /** A short written comment on the numbers of an exam game's assessment. */
  | { type: 'assessment'; assessment: AssessmentInput }
  /** A question from the handbook: about a passage the reader selected, or about the lesson in general. */
  | { type: 'guide'; question: string; selection?: string; lesson: { title: string; rule: string; why: string } }
);

export interface AssessmentInput {
  botElo: number;
  result: SavedGame['result'];
  scores: Record<AssessmentCriterion, number | null>;
  detail: Record<AssessmentCriterion, string>;
  /** Scores of the previous exam game and the mean of up to five earlier ones; null when there are none. */
  previous: Record<AssessmentCriterion, number | null> | null;
  average: Record<AssessmentCriterion, number | null> | null;
  averageOf: number;
  differentBot: boolean;
}

/** SSE `data:` payloads from POST /api/coach. */
export type CoachEvent =
  | { type: 'delta'; text: string }
  | { type: 'done'; text: string; concepts: string[] }
  | { type: 'error'; message: string };

/** Body of POST /api/games. */
export interface SavedGame {
  id: string;
  startedAt: string;
  endedAt: string;
  playerColor: Color;
  botLevel: number;
  botElo: number;
  result: 'win' | 'loss' | 'draw' | 'unfinished';
  accuracy: number;
  estimatedElo: number;
  counts: Record<Grade, number>;
  pgn: string;
  mistakes: { ply: number; san: string; fen: string; grade: Grade; winDrop: number; concepts: string[]; bestSan?: string | null; bestUci?: string | null }[];
  /** Every move of the game, for the review screen. Absent on games saved before reviews existed. */
  moves?: SavedMove[];
  /** False when the game was too short to count towards the Elo estimate and averages. Default true. */
  rated?: boolean;
  /** How the game was played. Games saved before this existed count as 'learn'. */
  mode?: 'learn' | 'exam';
  /** Personal assessment; only exam games of enough length have one. */
  assessment?: Assessment;
}

export type AssessmentCriterion = 'accuracy' | 'opening' | 'tactics' | 'conversion' | 'resilience' | 'endgame';

/** Six scores 0..100 from the engine's grades. A null score means the game gave too little to judge it. */
export interface Assessment {
  version: 1;
  scores: Record<AssessmentCriterion, number | null>;
  /** One line of evidence per criterion, in Vietnamese. */
  detail: Record<AssessmentCriterion, string>;
}

/** Row of GET /api/assessments: an exam game with its assessment, most recent first. */
export interface AssessmentHistoryItem {
  id: string;
  endedAt: string;
  botLevel: number;
  botElo: number;
  result: SavedGame['result'];
  assessment: Assessment;
}

/** One move of a saved game, with what the engine and the coach said about it. */
export interface SavedMove {
  ply: number;
  san: string;
  uci: string;
  isPlayer: boolean;
  /** The player's winning chances after this move, 0..100; null if it was never evaluated. */
  playerWin: number | null;
  grade: Grade | null;
  winDrop: number | null;
  bestSan: string | null;
  bestUci: string | null;
  coachText: string;
  concepts: string[];
}

/** Row of GET /api/games. */
export interface GameListItem {
  id: string;
  endedAt: string;
  playerColor: Color;
  botLevel: number;
  botElo: number;
  result: SavedGame['result'];
  accuracy: number;
  estimatedElo: number;
  rated: boolean;
  moveCount: number;
  /** Whether GET /api/games/:id will return `moves`. */
  hasMoves: boolean;
}

/** A position where the player went wrong, to be solved again later. */
export interface Drill {
  id: number;
  gameId: string;
  /** Position before the mistake; the player is to move. */
  fen: string;
  playedSan: string;
  bestSan: string | null;
  bestUci: string | null;
  grade: Grade;
  winDrop: number;
  concepts: string[];
  /** Consecutive correct answers so far. */
  reps: number;
  dueAt: string;
}

/** Response of GET /api/drills. */
export interface DrillQueue {
  /** Drills due now, most overdue first. */
  due: Drill[];
  dueCount: number;
  total: number;
  /** When the next drill becomes due, if none are due now. */
  nextDueAt: string | null;
}

/** Response of POST /api/drills/:id/result. */
export interface DrillResult {
  reps: number;
  dueAt: string;
}

/** Response of GET /api/profile. */
export interface Profile {
  games: number;
  /** Weighted over the most recent games; null before the first finished game. */
  estimatedElo: number | null;
  averageAccuracy: number | null;
  recent: Pick<SavedGame, 'id' | 'endedAt' | 'botElo' | 'result' | 'accuracy' | 'estimatedElo'>[];
  /** Results against each bot, keyed by the bot's Elo, finished games only. */
  byBot: { botElo: number; wins: number; losses: number; draws: number }[];
  /** Most frequent mistake concepts, most frequent first. */
  weaknesses: { conceptId: string; count: number }[];
}

/** Response of GET /api/providers. */
export interface ProviderStatus {
  id: ProviderId;
  available: boolean;
  models: { id: string; label: string }[];
}
