import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.resolve(__dirname, "../../../../data/devprep.db");

let _db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (_db) return _db;
  _db = new Database(DB_PATH);
  _db.pragma("journal_mode = WAL");
  _db.pragma("foreign_keys = ON");
  initSchema(_db);
  return _db;
}

function initSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS generated_content (
      id TEXT PRIMARY KEY,
      channel_id TEXT NOT NULL,
      content_type TEXT NOT NULL,
      data TEXT NOT NULL,
      created_at INTEGER DEFAULT (strftime('%s', 'now'))
    );
    CREATE INDEX IF NOT EXISTS idx_type ON generated_content(content_type);
    CREATE INDEX IF NOT EXISTS idx_channel ON generated_content(channel_id);
    CREATE INDEX IF NOT EXISTS idx_type_channel ON generated_content(content_type, channel_id);

    CREATE TABLE IF NOT EXISTS user_progress (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      progress_type TEXT NOT NULL,
      data TEXT NOT NULL,
      created_at INTEGER DEFAULT (strftime('%s', 'now')),
      updated_at INTEGER DEFAULT (strftime('%s', 'now'))
    );
    CREATE INDEX IF NOT EXISTS idx_progress_user ON user_progress(user_id);
    CREATE INDEX IF NOT EXISTS idx_progress_type ON user_progress(progress_type);
  `);
}

export type ContentRow = {
  id: string;
  channel_id: string;
  content_type: string;
  data: string;
  created_at: number;
};

export type ProgressRow = {
  id: string;
  user_id: string;
  progress_type: string;
  data: string;
  created_at: number;
  updated_at: number;
};

export function saveUserProgress(
  userId: string,
  progressType: string,
  data: Record<string, unknown>,
): void {
  const db = getDb();
  const id = crypto.randomUUID();
  const dataJson = JSON.stringify(data);
  const now = Math.floor(Date.now() / 1000);

  db.prepare(
    `
    INSERT INTO user_progress (id, user_id, progress_type, data, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      data = excluded.data,
      updated_at = excluded.updated_at
  `,
  ).run(id, userId, progressType, dataJson, now, now);
}

export function getUserProgress(
  userId: string,
  progressType?: string,
): ProgressRow[] {
  const db = getDb();
  if (progressType) {
    return db
      .prepare(
        "SELECT * FROM user_progress WHERE user_id = ? AND progress_type = ? ORDER BY updated_at DESC",
      )
      .all(userId, progressType) as ProgressRow[];
  }
  return db
    .prepare(
      "SELECT * FROM user_progress WHERE user_id = ? ORDER BY updated_at DESC",
    )
    .all(userId) as ProgressRow[];
}
