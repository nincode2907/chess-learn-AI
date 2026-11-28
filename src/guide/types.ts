// Content model of the handbook ("Cẩm nang"). All text is Vietnamese.
// Every position and move here is checked by `node scripts/verify-guide.mjs`.

/**
 * Something drawn on the board:
 *   "e2e4"      arrow (green)        "e2e4:red"   arrow in red | blue | yellow | green
 *   "e4"        circle on a square   "e4:red"     circle in a colour
 * Use green for the idea, red for danger / what is attacked, blue for a second idea, yellow to highlight.
 */
export type Draw = string;

export interface GuideStep {
  /** The move in SAN, legal in the position reached so far. */
  san: string;
  /** One or two short sentences shown when this move is on the board. */
  note?: string;
  draw?: Draw[];
}

export interface GuideExample {
  title: string;
  fen: string;
  /** Side at the bottom of the board. Default: the side to move in `fen`. */
  orientation?: 'w' | 'b';
  /** Shown before any move is played: what to look at. */
  note: string;
  draw?: Draw[];
  /** The line to step through. Omit for a static diagram. */
  moves?: GuideStep[];
  /**
   * Checked by Stockfish at the end of the line (or in `fen` when there are no moves):
   * `side` must be at least `pawns` ahead in the engine's eval (a forced mate counts as 100).
   * Give it for every example that claims a tactic wins something.
   */
  claim?: { side: 'w' | 'b'; pawns: number };
}

export interface GuideQuiz {
  fen: string;
  orientation?: 'w' | 'b';
  /** e.g. "Trắng đi. Tìm nước thắng quân." */
  prompt: string;
  /** Accepted moves in SAN; the first is the main solution. */
  answers: string[];
  hint: string;
  /** Shown after the right move: why it works. */
  explain: string;
  /** Drawn after the right move. */
  draw?: Draw[];
  /**
   * By default Stockfish must agree that answers[0] is the best move (or within half a pawn of it).
   * Set false only for quiet "principle" questions where several moves are fine.
   */
  engineCheck?: boolean;
}

export interface GuideLesson {
  /** kebab-case, unique in the whole handbook. */
  id: string;
  title: string;
  /** The rule in ONE sentence the reader can repeat from memory. */
  rule: string;
  /** Why it is true: 2-4 short paragraphs separated by a blank line. `**bold**` and "- " lists are allowed. */
  why: string;
  examples: GuideExample[];
  /** Typical mistakes, one short sentence each. */
  mistakes: string[];
  /** Questions to ask yourself during a game, one short sentence each. */
  ask: string[];
  quiz?: GuideQuiz[];
  /** Ids from src/core/concepts.ts that this lesson explains. */
  concepts?: string[];
}

export interface GuidePart {
  id: string;
  title: string;
  /** One sentence: what this part gives the reader. */
  intro: string;
  lessons: GuideLesson[];
}
