// Games and mistakes in one SQLite file (data/chess-learn.db), via Node's built-in node:sqlite.
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import type { Profile, SavedGame } from '../src/core/types.ts';

const DB_PATH = process.env.CHESS_LEARN_DB ?? join(dirname(fileURLToPath(import.meta.url)), '..', 'data', 'chess-learn.db');

let db: DatabaseSync | null = null;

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
  return db;
}

/** Inserts the game, or replaces it (and its mistakes) when the id is already stored. */
export function saveGame(g: SavedGame): void {
  const d = open();
  d.exec('BEGIN');
  try {
    d.prepare('DELETE FROM mistakes WHERE game_id = ?').run(g.id);
    d.prepare(
      `INSERT INTO games (id, started_at, ended_at, player_color, bot_level, bot_elo, result, accuracy, estimated_elo, counts, pgn)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         started_at = excluded.started_at, ended_at = excluded.ended_at, player_color = excluded.player_color,
         bot_level = excluded.bot_level, bot_elo = excluded.bot_elo, result = excluded.result,
         accuracy = excluded.accuracy, estimated_elo = excluded.estimated_elo, counts = excluded.counts, pgn = excluded.pgn`,
    ).run(
      g.id, g.startedAt, g.endedAt, g.playerColor, g.botLevel, g.botElo, g.result, g.accuracy, g.estimatedElo,
      JSON.stringify(g.counts ?? {}), g.pgn,
    );
    const ins = d.prepare('INSERT INTO mistakes (game_id, ply, san, fen, grade, win_drop, concepts) VALUES (?, ?, ?, ?, ?, ?, ?)');
    for (const m of g.mistakes ?? []) {
      ins.run(g.id, m.ply, m.san, m.fen, m.grade, m.winDrop, JSON.stringify(m.concepts ?? []));
    }
    d.exec('COMMIT');
  } catch (err) {
    d.exec('ROLLBACK');
    throw err;
  }
}

export function getProfile(): Profile {
  const d = open();
  const games = Number((d.prepare('SELECT COUNT(*) AS n FROM games').get() as { n: number }).n);

  // Most recent first. The newest of the last 10 finished games weighs 10, the oldest 1.
  const finished = d
    .prepare(`SELECT accuracy, estimated_elo FROM games WHERE result != 'unfinished' ORDER BY ended_at DESC LIMIT 10`)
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
  for (const r of rows) {
    let ids: unknown;
    try {
      ids = JSON.parse(r.concepts);
    } catch {
      continue;
    }
    if (!Array.isArray(ids)) continue;
    for (const id of ids) if (typeof id === 'string') tally.set(id, (tally.get(id) ?? 0) + 1);
  }
  const weaknesses = [...tally.entries()]
    .map(([conceptId, count]) => ({ conceptId, count }))
    .sort((a, b) => b.count - a.count || a.conceptId.localeCompare(b.conceptId))
    .slice(0, 8);

  return { games, estimatedElo, averageAccuracy, recent, weaknesses };
}

export function closeDb(): void {
  db?.close();
  db = null;
}
