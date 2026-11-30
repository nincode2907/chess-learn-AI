// Games, mistakes and their spaced-repetition state in one SQLite file (data/chess-learn.db),
// via Node's built-in node:sqlite.
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import type {
  Assessment,
  AssessmentHistoryItem,
  Drill,
  DrillQueue,
  DrillResult,
  GameListItem,
  Grade,
  Profile,
  SavedGame,
  SavedMove,
} from '../src/core/types.ts';

const DB_PATH = process.env.CHESS_LEARN_DB ?? join(dirname(fileURLToPath(import.meta.url)), '..', 'data', 'chess-learn.db');

/** Days until the next review after the Nth correct answer in a row (6 and beyond: 90). */
const INTERVAL_DAYS = [1, 3, 7, 16, 35, 90];
const RETRY_MINUTES = 10;
const DAY_MS = 24 * 60 * 60 * 1000;
/** Only these grades are worth solving again; inaccuracies are stored but not drilled. */
const DRILL_GRADES = `('mistake', 'blunder')`;

let db: DatabaseSync | null = null;

/** Adds a column unless the table already has it, so opening an older database is safe to repeat. */
function addColumn(d: DatabaseSync, table: string, column: string, definition: string): void {
  const cols = d.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
  if (!cols.some((c) => c.name === column)) d.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
}

function open(): DatabaseSync {
  if (db) return db;
  mkdirSync(dirname(DB_PATH), { recursive: true });
  db = new DatabaseSync(DB_PATH);
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS games (
      id TEXT PRIMARY KEY,
      started_at TEXT NOT NULL,
      ended_at TEXT NOT NULL,
      player_color TEXT NOT NULL,
      bot_level INTEGER NOT NULL,
      bot_elo INTEGER NOT NULL,
      result TEXT NOT NULL,
      accuracy REAL NOT NULL,
      estimated_elo REAL NOT NULL,
      counts TEXT NOT NULL,
      pgn TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS mistakes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      game_id TEXT NOT NULL REFERENCES games(id) ON DELETE CASCADE,
      ply INTEGER NOT NULL,
      san TEXT NOT NULL,
      fen TEXT NOT NULL,
      grade TEXT NOT NULL,
      win_drop REAL NOT NULL,
      concepts TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS mistakes_game ON mistakes(game_id);
  `);
  // Columns added after the first version. Rows written before them keep working: a game without
  // `moves` simply has no review, and an old mistake is due straight away with no repetitions.
  addColumn(db, 'games', 'moves', 'TEXT');
  addColumn(db, 'games', 'rated', 'INTEGER NOT NULL DEFAULT 1');
  addColumn(db, 'games', 'mode', "TEXT NOT NULL DEFAULT 'learn'");
  addColumn(db, 'games', 'assessment', 'TEXT');
  addColumn(db, 'mistakes', 'best_san', 'TEXT');
  addColumn(db, 'mistakes', 'best_uci', 'TEXT');
  addColumn(db, 'mistakes', 'reps', 'INTEGER NOT NULL DEFAULT 0');
  addColumn(db, 'mistakes', 'due_at', 'TEXT');
  addColumn(db, 'mistakes', 'last_reviewed_at', 'TEXT');
  db.exec(`
    UPDATE mistakes SET due_at = (SELECT ended_at FROM games WHERE games.id = mistakes.game_id) WHERE due_at IS NULL;
    CREATE INDEX IF NOT EXISTS mistakes_due ON mistakes(due_at);
  `);
  return db;
}

function parseJson<T>(text: string | null, fallback: T): T {
  if (!text) return fallback;
  try {
    return JSON.parse(text) as T;
  } catch {
    return fallback;
  }
}

function conceptList(text: string | null): string[] {
  const ids = parseJson<unknown>(text, []);
  return Array.isArray(ids) ? ids.filter((x): x is string => typeof x === 'string') : [];
}

/**
 * Inserts the game, or replaces it when the id is already stored. A mistake that was already
 * stored for the same ply keeps its repetition state; new ones are due at once.
 */
export function saveGame(g: SavedGame): void {
  const d = open();
  d.exec('BEGIN');
  try {
    d.prepare(
      `INSERT INTO games (id, started_at, ended_at, player_color, bot_level, bot_elo, result, accuracy, estimated_elo, counts, pgn, moves, rated, mode, assessment)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         started_at = excluded.started_at, ended_at = excluded.ended_at, player_color = excluded.player_color,
         bot_level = excluded.bot_level, bot_elo = excluded.bot_elo, result = excluded.result,
         accuracy = excluded.accuracy, estimated_elo = excluded.estimated_elo, counts = excluded.counts, pgn = excluded.pgn,
         moves = excluded.moves, rated = excluded.rated, mode = excluded.mode, assessment = excluded.assessment`,
    ).run(
      g.id, g.startedAt, g.endedAt, g.playerColor, g.botLevel, g.botElo, g.result, g.accuracy, g.estimatedElo,
      JSON.stringify(g.counts ?? {}), g.pgn,
      Array.isArray(g.moves) ? JSON.stringify(g.moves) : null,
      g.rated === false ? 0 : 1,
      g.mode === 'exam' ? 'exam' : 'learn',
      g.assessment ? JSON.stringify(g.assessment) : null,
    );

    const existing = new Map<number, number>();
    for (const r of d.prepare('SELECT id, ply FROM mistakes WHERE game_id = ? ORDER BY id').all(g.id) as { id: number; ply: number }[]) {
      if (existing.has(r.ply)) d.prepare('DELETE FROM mistakes WHERE id = ?').run(r.id);
      else existing.set(r.ply, r.id);
    }
    const ins = d.prepare(
      `INSERT INTO mistakes (game_id, ply, san, fen, grade, win_drop, concepts, best_san, best_uci, reps, due_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`,
    );
    const upd = d.prepare(
      'UPDATE mistakes SET san = ?, fen = ?, grade = ?, win_drop = ?, concepts = ?, best_san = ?, best_uci = ? WHERE id = ?',
    );
    const kept = new Set<number>();
    for (const m of g.mistakes ?? []) {
      const concepts = JSON.stringify(m.concepts ?? []);
      const bestSan = m.bestSan ?? null;
      const bestUci = m.bestUci ?? null;
      const id = kept.has(m.ply) ? undefined : existing.get(m.ply);
      if (id !== undefined) upd.run(m.san, m.fen, m.grade, m.winDrop, concepts, bestSan, bestUci, id);
      else ins.run(g.id, m.ply, m.san, m.fen, m.grade, m.winDrop, concepts, bestSan, bestUci, g.endedAt);
      kept.add(m.ply);
    }
    for (const [ply, id] of existing) if (!kept.has(ply)) d.prepare('DELETE FROM mistakes WHERE id = ?').run(id);
    d.exec('COMMIT');
  } catch (err) {
    d.exec('ROLLBACK');
    throw err;
  }
}

interface GameRow {
  id: string;
  started_at: string;
  ended_at: string;
  player_color: string;
  bot_level: number;
  bot_elo: number;
  result: string;
  accuracy: number;
  estimated_elo: number;
  counts: string;
  pgn: string;
  moves: string | null;
  rated: number;
  mode: string;
  assessment: string | null;
}

export function listGames(limit: number): GameListItem[] {
  const d = open();
  const rows = d.prepare('SELECT * FROM games ORDER BY ended_at DESC LIMIT ?').all(limit) as unknown as GameRow[];
  return rows.map((r) => {
    const moves = parseJson<unknown>(r.moves, null);
    const moveCount = Array.isArray(moves) ? moves.length : 0;
    return {
      id: r.id,
      endedAt: r.ended_at,
      playerColor: r.player_color as GameListItem['playerColor'],
      botLevel: r.bot_level,
      botElo: r.bot_elo,
      result: r.result as SavedGame['result'],
      accuracy: r.accuracy,
      estimatedElo: r.estimated_elo,
      rated: r.rated !== 0,
      moveCount,
      hasMoves: moveCount > 0,
    };
  });
}

/** Finished exam games that have an assessment, most recent first. */
export function getAssessments(limit: number): AssessmentHistoryItem[] {
  const d = open();
  const rows = d
    .prepare(`SELECT id, ended_at, bot_level, bot_elo, result, assessment FROM games WHERE mode = 'exam' AND assessment IS NOT NULL AND result != 'unfinished' ORDER BY ended_at DESC LIMIT ?`)
    .all(limit) as unknown as { id: string; ended_at: string; bot_level: number; bot_elo: number; result: string; assessment: string }[];
  const out: AssessmentHistoryItem[] = [];
  for (const r of rows) {
    const assessment = parseJson<Assessment | null>(r.assessment, null);
    if (!assessment?.scores) continue;
    out.push({ id: r.id, endedAt: r.ended_at, botLevel: r.bot_level, botElo: r.bot_elo, result: r.result as SavedGame['result'], assessment });
  }
  return out;
}

export function getGame(id: string): SavedGame | null {
  const d = open();
  const r = d.prepare('SELECT * FROM games WHERE id = ?').get(id) as unknown as GameRow | undefined;
  if (!r) return null;
  const mistakes = (
    d.prepare('SELECT ply, san, fen, grade, win_drop, concepts, best_san, best_uci FROM mistakes WHERE game_id = ? ORDER BY ply').all(id) as {
      ply: number; san: string; fen: string; grade: string; win_drop: number; concepts: string; best_san: string | null; best_uci: string | null;
    }[]
  ).map((m) => ({
    ply: m.ply,
    san: m.san,
    fen: m.fen,
    grade: m.grade as Grade,
    winDrop: m.win_drop,
    concepts: conceptList(m.concepts),
    bestSan: m.best_san,
    bestUci: m.best_uci,
  }));
  const moves = parseJson<SavedMove[] | null>(r.moves, null);
  const game: SavedGame = {
    id: r.id,
    startedAt: r.started_at,
    endedAt: r.ended_at,
    playerColor: r.player_color as SavedGame['playerColor'],
    botLevel: r.bot_level,
    botElo: r.bot_elo,
    result: r.result as SavedGame['result'],
    accuracy: r.accuracy,
    estimatedElo: r.estimated_elo,
    counts: parseJson<SavedGame['counts']>(r.counts, {} as SavedGame['counts']),
    pgn: r.pgn,
    mistakes,
    rated: r.rated !== 0,
    mode: r.mode === 'exam' ? 'exam' : 'learn',
  };
  const assessment = parseJson<Assessment | null>(r.assessment, null);
  if (assessment) game.assessment = assessment;
  if (Array.isArray(moves)) game.moves = moves;
  return game;
}

interface DrillRow {
  id: number;
  game_id: string;
  fen: string;
  san: string;
  best_san: string | null;
  best_uci: string | null;
  grade: string;
  win_drop: number;
  concepts: string;
  reps: number;
  due_at: string;
}

export function getDrills(limit: number): DrillQueue {
  const d = open();
  const now = new Date().toISOString();
  const due = (
    d
      .prepare(
        `SELECT id, game_id, fen, san, best_san, best_uci, grade, win_drop, concepts, reps, due_at
         FROM mistakes WHERE grade IN ${DRILL_GRADES} AND due_at <= ? ORDER BY due_at ASC, id ASC LIMIT ?`,
      )
      .all(now, limit) as unknown as DrillRow[]
  ).map(
    (r): Drill => ({
      id: r.id,
      gameId: r.game_id,
      fen: r.fen,
      playedSan: r.san,
      bestSan: r.best_san,
      bestUci: r.best_uci,
      grade: r.grade as Grade,
      winDrop: r.win_drop,
      concepts: conceptList(r.concepts),
      reps: r.reps,
      dueAt: r.due_at,
    }),
  );
  const count = (sql: string, ...args: string[]) => Number((d.prepare(sql).get(...args) as { n: number }).n);
  const dueCount = count(`SELECT COUNT(*) AS n FROM mistakes WHERE grade IN ${DRILL_GRADES} AND due_at <= ?`, now);
  const total = count(`SELECT COUNT(*) AS n FROM mistakes WHERE grade IN ${DRILL_GRADES}`);
  let nextDueAt: string | null = null;
  if (dueCount === 0) {
    const next = d.prepare(`SELECT MIN(due_at) AS t FROM mistakes WHERE grade IN ${DRILL_GRADES} AND due_at > ?`).get(now) as { t: string | null };
    nextDueAt = next.t ?? null;
  }
  return { due, dueCount, total, nextDueAt };
}

/** Records one attempt at a drill. Returns null when the drill does not exist. */
export function recordDrillResult(id: number, correct: boolean): DrillResult | null {
  const d = open();
  const row = d.prepare(`SELECT reps FROM mistakes WHERE id = ? AND grade IN ${DRILL_GRADES}`).get(id) as { reps: number } | undefined;
  if (!row) return null;
  const now = Date.now();
  const reps = correct ? row.reps + 1 : 0;
  const wait = correct ? INTERVAL_DAYS[Math.min(reps, INTERVAL_DAYS.length) - 1] * DAY_MS : RETRY_MINUTES * 60 * 1000;
  const dueAt = new Date(now + wait).toISOString();
  d.prepare('UPDATE mistakes SET reps = ?, due_at = ?, last_reviewed_at = ? WHERE id = ?').run(reps, dueAt, new Date(now).toISOString(), id);
  return { reps, dueAt };
}

export function getProfile(): Profile {
  const d = open();
  const games = Number((d.prepare('SELECT COUNT(*) AS n FROM games WHERE rated != 0').get() as { n: number }).n);

  // Most recent first. The newest of the last 10 rated, finished games weighs 10, the oldest 1.
  const finished = d
    .prepare(`SELECT accuracy, estimated_elo FROM games WHERE rated != 0 AND result != 'unfinished' ORDER BY ended_at DESC LIMIT 10`)
    .all() as { accuracy: number; estimated_elo: number }[];
  let estimatedElo: number | null = null;
  let averageAccuracy: number | null = null;
  if (finished.length > 0) {
    let sum = 0;
    let weights = 0;
    let acc = 0;
    finished.forEach((g, i) => {
      const w = 10 - i;
      sum += g.estimated_elo * w;
      weights += w;
      acc += g.accuracy;
    });
    estimatedElo = Math.round(sum / weights);
    averageAccuracy = Math.round((acc / finished.length) * 10) / 10;
  }

  const recent = (
    d.prepare('SELECT id, ended_at, bot_elo, result, accuracy, estimated_elo FROM games ORDER BY ended_at DESC LIMIT 10').all() as {
      id: string; ended_at: string; bot_elo: number; result: string; accuracy: number; estimated_elo: number;
    }[]
  ).map((r) => ({
    id: r.id,
    endedAt: r.ended_at,
    botElo: r.bot_elo,
    result: r.result as SavedGame['result'],
    accuracy: r.accuracy,
    estimatedElo: r.estimated_elo,
  }));

  const rows = d
    .prepare(
      `SELECT concepts FROM mistakes WHERE game_id IN (SELECT id FROM games ORDER BY ended_at DESC LIMIT 30)`,
    )
    .all() as { concepts: string }[];
  const tally = new Map<string, number>();
  for (const r of rows) for (const id of conceptList(r.concepts)) tally.set(id, (tally.get(id) ?? 0) + 1);
  const weaknesses = [...tally.entries()]
    .map(([conceptId, count]) => ({ conceptId, count }))
    .sort((a, b) => b.count - a.count || a.conceptId.localeCompare(b.conceptId))
    .slice(0, 8);

  const byBot = (
    d
      .prepare(
        `SELECT bot_elo,
                SUM(result = 'win') AS wins, SUM(result = 'loss') AS losses, SUM(result = 'draw') AS draws
         FROM games WHERE result != 'unfinished' GROUP BY bot_elo`,
      )
      .all() as { bot_elo: number; wins: number; losses: number; draws: number }[]
  ).map((r) => ({ botElo: r.bot_elo, wins: Number(r.wins), losses: Number(r.losses), draws: Number(r.draws) }));

  return { games, estimatedElo, averageAccuracy, recent, byBot, weaknesses };
}

export function closeDb(): void {
  db?.close();
  db = null;
}
