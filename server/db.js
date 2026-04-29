import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';
dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'sahasanchay.db');

const db = new Database(DB_PATH);

// Performance & integrity PRAGMAs
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('synchronous = NORMAL');
db.pragma('cache_size = -32000'); // 32MB cache

// ── Schema ─────────────────────────────────────────────────────────────────
db.exec(`
  CREATE TABLE IF NOT EXISTS admins (
    id            TEXT PRIMARY KEY,
    username      TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role          TEXT DEFAULT 'admin' CHECK(role IN ('admin','organiser')),
    created_at    TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS households (
    id         TEXT PRIMARY KEY,
    code       TEXT UNIQUE NOT NULL,
    name       TEXT NOT NULL,
    area       TEXT NOT NULL,
    language   TEXT DEFAULT 'en',
    phone      TEXT,
    analog     INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS reports (
    id            TEXT PRIMARY KEY,
    household_id  TEXT NOT NULL,
    resource_type TEXT NOT NULL CHECK(resource_type IN ('water','electricity','waste')),
    quantity      REAL NOT NULL,
    unit          TEXT NOT NULL,
    channel       TEXT DEFAULT 'manual' CHECK(channel IN ('manual','ivr','sms','voice','analog')),
    notes         TEXT,
    reported_at   TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (household_id) REFERENCES households(id)
  );

  CREATE TABLE IF NOT EXISTS nudges (
    id         TEXT PRIMARY KEY,
    type       TEXT DEFAULT 'tip' CHECK(type IN ('alert','tip','praise')),
    area       TEXT,
    message    TEXT NOT NULL,
    resource   TEXT,
    icon       TEXT,
    action     TEXT,
    reward_pts INTEGER DEFAULT 0,
    language   TEXT DEFAULT 'en',
    created_at TEXT DEFAULT (datetime('now')),
    delivered  INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS rewards (
    id           TEXT PRIMARY KEY,
    household_id TEXT NOT NULL UNIQUE,
    points       INTEGER DEFAULT 0,
    streak       INTEGER DEFAULT 0,
    trust_score  INTEGER DEFAULT 80,
    last_report  TEXT,
    FOREIGN KEY (household_id) REFERENCES households(id)
  );

  CREATE TABLE IF NOT EXISTS ghost_flags (
    id               TEXT PRIMARY KEY,
    household_id     TEXT NOT NULL UNIQUE,
    consecutive_days INTEGER DEFAULT 1,
    first_missed     TEXT,
    resolved         INTEGER DEFAULT 0,
    FOREIGN KEY (household_id) REFERENCES households(id)
  );

  CREATE TABLE IF NOT EXISTS ripple_events (
    id                      TEXT PRIMARY KEY,
    source_household_id     TEXT NOT NULL,
    influenced_household_id TEXT NOT NULL,
    resource_type           TEXT,
    source_reduction        REAL,
    influenced_reduction    REAL,
    days_lag                INTEGER,
    recorded_at             TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (source_household_id)     REFERENCES households(id),
    FOREIGN KEY (influenced_household_id) REFERENCES households(id)
  );

  CREATE TABLE IF NOT EXISTS seasonal_notes (
    id            TEXT PRIMARY KEY,
    month         INTEGER NOT NULL,
    resource_type TEXT NOT NULL,
    risk_level    INTEGER DEFAULT 1 CHECK(risk_level BETWEEN 1 AND 5),
    note          TEXT,
    year          INTEGER
  );

  CREATE INDEX IF NOT EXISTS idx_reports_household ON reports(household_id);
  CREATE INDEX IF NOT EXISTS idx_reports_date      ON reports(reported_at);
  CREATE INDEX IF NOT EXISTS idx_reports_resource  ON reports(resource_type);
  CREATE INDEX IF NOT EXISTS idx_rewards_household ON rewards(household_id);
`);

// ── Seed default admin if not present ──────────────────────────────────────
const existing = db.prepare('SELECT id FROM admins WHERE username = ?').get('admin');
if (!existing) {
  const { default: bcryptDefault } = await import('bcrypt');
  const hash = await bcryptDefault.hash(process.env.ADMIN_PASSWORD || 'admin123', 10);
  const { v4: uuidv4 } = await import('uuid');
  db.prepare('INSERT INTO admins (id, username, password_hash, role) VALUES (?, ?, ?, ?)').run(
    uuidv4(), 'admin', hash, 'admin'
  );
  console.log('✅ Default admin created — username: admin, password: admin123 (change via ADMIN_PASSWORD env)');
}

export default db;
