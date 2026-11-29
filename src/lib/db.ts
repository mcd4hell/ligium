import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { seedDemo } from "./seed";
import { publicDemo } from "./public-demo";

const SCHEMA = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS leagues (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  short TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT '',
  founded INTEGER,
  description TEXT NOT NULL DEFAULT '',
  organizer TEXT NOT NULL DEFAULT '',
  color TEXT NOT NULL DEFAULT '#17603F',
  published INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS venues (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  league_id INTEGER NOT NULL REFERENCES leagues(id) ON DELETE CASCADE,
  name TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS teams (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  league_id INTEGER NOT NULL REFERENCES leagues(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  short TEXT NOT NULL,
  color1 TEXT NOT NULL DEFAULT '#17603F',
  color2 TEXT NOT NULL DEFAULT '#FFFFFF',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (league_id, slug)
);

CREATE TABLE IF NOT EXISTS players (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  league_id INTEGER NOT NULL REFERENCES leagues(id) ON DELETE CASCADE,
  team_id INTEGER REFERENCES teams(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  number INTEGER,
  position TEXT NOT NULL DEFAULT 'MF',
  birth_year INTEGER,
  photo TEXT
);

CREATE TABLE IF NOT EXISTS transfers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  from_team_id INTEGER REFERENCES teams(id) ON DELETE SET NULL,
  to_team_id INTEGER REFERENCES teams(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS tournaments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  league_id INTEGER NOT NULL REFERENCES leagues(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  format TEXT NOT NULL,               -- league | knockout | groups
  team_size TEXT NOT NULL DEFAULT '7x7',
  legs INTEGER NOT NULL DEFAULT 1,    -- round robin: 1 or 2
  points_win INTEGER NOT NULL DEFAULT 3,
  points_draw INTEGER NOT NULL DEFAULT 1,
  points_loss INTEGER NOT NULL DEFAULT 0,
  group_count INTEGER NOT NULL DEFAULT 2,
  advance_per_group INTEGER NOT NULL DEFAULT 2,
  start_date TEXT NOT NULL,
  kickoff_time TEXT NOT NULL DEFAULT '20:00',
  status TEXT NOT NULL DEFAULT 'draft', -- draft | published | finished
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (league_id, slug)
);

CREATE TABLE IF NOT EXISTS tournament_teams (
  tournament_id INTEGER NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  team_id INTEGER NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  group_label TEXT,
  seed INTEGER,
  PRIMARY KEY (tournament_id, team_id)
);

CREATE TABLE IF NOT EXISTS matches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tournament_id INTEGER NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  stage TEXT NOT NULL,                -- league | group | ko
  round INTEGER NOT NULL DEFAULT 1,   -- league/group: matchday. ko: 1 = first ko round
  group_label TEXT,
  ko_size INTEGER,                    -- teams left in that ko round (16, 8, 4, 2)
  ko_slot INTEGER,                    -- position inside ko round
  home_team_id INTEGER REFERENCES teams(id) ON DELETE SET NULL,
  away_team_id INTEGER REFERENCES teams(id) ON DELETE SET NULL,
  home_score INTEGER,
  away_score INTEGER,
  home_pen INTEGER,
  away_pen INTEGER,
  kickoff TEXT,                       -- 'YYYY-MM-DDTHH:MM'
  venue_id INTEGER REFERENCES venues(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'scheduled', -- scheduled | finished
  notes TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS match_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  match_id INTEGER NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  team_id INTEGER REFERENCES teams(id) ON DELETE SET NULL,
  player_id INTEGER REFERENCES players(id) ON DELETE SET NULL,
  assist_id INTEGER REFERENCES players(id) ON DELETE SET NULL,
  type TEXT NOT NULL,                 -- goal | own_goal | penalty_goal | yellow | red
  minute INTEGER
);

CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  topic TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_matches_t ON matches(tournament_id);
CREATE INDEX IF NOT EXISTS idx_events_m ON match_events(match_id);
CREATE INDEX IF NOT EXISTS idx_players_team ON players(team_id);
CREATE INDEX IF NOT EXISTS idx_teams_league ON teams(league_id);
`;

type G = typeof globalThis & { __ligiumDb?: DatabaseSync };

export function dataDir() {
  return process.env.DATA_DIR ?? path.join(process.cwd(), "data");
}

export function db(): DatabaseSync {
  const g = globalThis as G;
  if (g.__ligiumDb) return g.__ligiumDb;
  const dir = dataDir();
  if (!publicDemo) fs.mkdirSync(dir, { recursive: true });
  const conn = new DatabaseSync(publicDemo ? ":memory:" : path.join(dir, "ligium.db"));
  conn.exec(SCHEMA);
  g.__ligiumDb = conn;
  const count = conn.prepare("SELECT COUNT(*) AS c FROM users").get() as { c: number };
  if (count.c === 0 && (publicDemo || process.env.SEED_DEMO !== "false")) {
    seedDemo(conn);
  }
  if (publicDemo) conn.exec("PRAGMA query_only = ON");
  return conn;
}

let txDepth = 0;
/** Re-entrant transaction helper: nested calls join the outer transaction. */
export function tx<T>(fn: () => T): T {
  const c = db();
  if (txDepth > 0 || c.isTransaction) {
    txDepth++;
    try {
      return fn();
    } finally {
      txDepth--;
    }
  }
  c.exec("BEGIN");
  txDepth++;
  try {
    const r = fn();
    c.exec("COMMIT");
    return r;
  } catch (e) {
    c.exec("ROLLBACK");
    throw e;
  } finally {
    txDepth--;
  }
}

export function all<T>(sql: string, ...params: (string | number | null)[]): T[] {
  // node:sqlite returns null-prototype rows; spread into plain objects so they can cross the RSC boundary.
  return db().prepare(sql).all(...params).map((r) => ({ ...r })) as T[];
}

export function get<T>(sql: string, ...params: (string | number | null)[]): T | undefined {
  const r = db().prepare(sql).get(...params);
  return (r ? { ...r } : undefined) as T | undefined;
}

export function run(sql: string, ...params: (string | number | null)[]) {
  const r = db().prepare(sql).run(...params);
  return { id: Number(r.lastInsertRowid), changes: Number(r.changes) };
}
