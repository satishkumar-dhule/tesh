/**
 * DevPrep SQLite Database
 *
 * This is the ACTUAL database for DevPrep. The lib/db package is deprecated.
 *
 * Schema Version: 1.0.0
 *
 * Tables:
 *   - generated_content: AI-generated interview prep content
 *   - user_progress: User study progress tracking
 *
 * Indexes:
 *   - Content queries: idx_type, idx_channel, idx_type_channel, idx_created_at
 *   - Progress queries: idx_progress_user, idx_progress_type, idx_progress_updated
 */

import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH =
  process.env.DB_PATH || path.resolve(__dirname, "../../../../data/devprep.db");

let _db: Database.Database | null = null;

// ─────────────────────────────────────────────────────────────────
// Connection Management
// ─────────────────────────────────────────────────────────────────

export function getDb(): Database.Database {
  if (_db) return _db;

  _db = new Database(DB_PATH);
  _db.pragma("journal_mode = WAL");
  _db.pragma("foreign_keys = ON");
  _db.pragma("synchronous = NORMAL");
  _db.pragma("cache_size = -64000"); // 64MB cache

  initSchema(_db);
  return _db;
}

export function closeDb(): void {
  if (_db) {
    _db.close();
    _db = null;
  }
}

// ─────────────────────────────────────────────────────────────────
// Schema Initialization
// ─────────────────────────────────────────────────────────────────

const SCHEMA_VERSION = "1.1.0"; // Updated for FTS support

function initSchema(db: Database.Database): void {
  // Create version tracking table
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_version (
      version TEXT PRIMARY KEY,
      applied_at INTEGER DEFAULT (strftime('%s', 'now'))
    );
  `);

  // Get current version
  const versionRow = db
    .prepare("SELECT version FROM schema_version LIMIT 1")
    .get() as { version: string } | undefined;
  const currentVersion = versionRow?.version;

  if (currentVersion !== SCHEMA_VERSION) {
    // Apply migrations
    migrateSchema(db, currentVersion, SCHEMA_VERSION);
  }

  // ── Table: generated_content ─────────────────────────────────────
  // AI-generated interview preparation content
  db.exec(`
    CREATE TABLE IF NOT EXISTS generated_content (
      id TEXT PRIMARY KEY,
      channel_id TEXT NOT NULL,
      content_type TEXT NOT NULL,
      data TEXT NOT NULL,
      created_at INTEGER DEFAULT (strftime('%s', 'now'))
    );

    -- Index: Filter by content type (flashcards, questions, etc.)
    CREATE INDEX IF NOT EXISTS idx_type ON generated_content(content_type);
    
    -- Index: Filter by study channel
    CREATE INDEX IF NOT EXISTS idx_channel ON generated_content(channel_id);
    
    -- Index: Compound query (content type + channel)
    CREATE INDEX IF NOT EXISTS idx_type_channel ON generated_content(content_type, channel_id);
    
    -- Index: TTL cleanup and chronological sorting
    CREATE INDEX IF NOT EXISTS idx_created_at ON generated_content(created_at);
  `);

  // ── FTS5 Virtual Table: Full-Text Search ──────────────────────────
  // Faster search using inverted index instead of LIKE queries
  db.exec(`
    CREATE VIRTUAL TABLE IF NOT EXISTS content_fts USING fts5(
      id UNINDEXED,
      content,
      content_rowid='rowid',
      tokenize='porter unicode61'
    );
  `);

  // Populate FTS table if empty (after schema changes)
  const ftsCount = (
    db.prepare("SELECT COUNT(*) as c FROM content_fts").get() as { c: number }
  ).c;
  if (ftsCount === 0) {
    db.exec(`
      INSERT INTO content_fts(id, content)
      SELECT id, data FROM generated_content;
    `);
  }

  // ── Table: user_progress ─────────────────────────────────────────
  // Tracks user study progress and results
  db.exec(`
    CREATE TABLE IF NOT EXISTS user_progress (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      progress_type TEXT NOT NULL,
      data TEXT NOT NULL,
      created_at INTEGER DEFAULT (strftime('%s', 'now')),
      updated_at INTEGER DEFAULT (strftime('%s', 'now'))
    );

    -- Index: Get all progress for a user
    CREATE INDEX IF NOT EXISTS idx_progress_user ON user_progress(user_id);
    
    -- Index: Get all records of a specific type
    CREATE INDEX IF NOT EXISTS idx_progress_type ON user_progress(progress_type);
    
    -- Index: Get recent progress (for dashboard)
    CREATE INDEX IF NOT EXISTS idx_progress_updated ON user_progress(updated_at DESC);
  `);
}

function migrateSchema(
  db: Database.Database,
  from: string | undefined,
  to: string,
): void {
  // Future migrations go here
  // Example:
  // if (!from || compareVersions(from, '1.1.0') < 0) {
  //   db.exec(`ALTER TABLE generated_content ADD COLUMN tags TEXT;`);
  // }

  // Record migration
  db.prepare("INSERT OR REPLACE INTO schema_version (version) VALUES (?)").run(
    to,
  );
}

// ─────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────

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

// ─────────────────────────────────────────────────────────────────
// Content Operations
// ─────────────────────────────────────────────────────────────────

export function getAllContent(): ContentRow[] {
  const db = getDb();
  return db
    .prepare("SELECT * FROM generated_content ORDER BY created_at DESC")
    .all() as ContentRow[];
}

export function getContentByType(
  type: string,
  channelId?: string,
): ContentRow[] {
  const db = getDb();
  if (channelId) {
    return db
      .prepare(
        "SELECT * FROM generated_content WHERE content_type = ? AND channel_id = ? ORDER BY created_at DESC",
      )
      .all(type, channelId) as ContentRow[];
  }
  return db
    .prepare(
      "SELECT * FROM generated_content WHERE content_type = ? ORDER BY created_at DESC",
    )
    .all(type) as ContentRow[];
}

export function getContentStats(): {
  content_type: string;
  channel_id: string;
  count: number;
}[] {
  const db = getDb();
  return db
    .prepare(
      "SELECT content_type, channel_id, COUNT(*) as count FROM generated_content GROUP BY content_type, channel_id",
    )
    .all() as { content_type: string; channel_id: string; count: number }[];
}

export function saveContent(
  id: string,
  channelId: string,
  contentType: string,
  data: Record<string, unknown>,
): void {
  const db = getDb();
  const dataJson = JSON.stringify(data);
  const now = Math.floor(Date.now() / 1000);

  db.prepare(
    `
    INSERT OR REPLACE INTO generated_content (id, channel_id, content_type, data, created_at)
    VALUES (?, ?, ?, ?, COALESCE((SELECT created_at FROM generated_content WHERE id = ?), ?))
  `,
  ).run(id, channelId, contentType, dataJson, id, now);
}

// ─────────────────────────────────────────────────────────────────
// User Progress Operations
// ─────────────────────────────────────────────────────────────────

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

// ─────────────────────────────────────────────────────────────────
// TTL / Cleanup Operations
// ─────────────────────────────────────────────────────────────────

export interface CleanupOptions {
  /** Maximum age for content in milliseconds (default: 90 days) */
  contentMaxAge?: number;
  /** Maximum age for progress in milliseconds (default: 180 days) */
  progressMaxAge?: number;
}

export interface CleanupResult {
  deletedContent: number;
  deletedProgress: number;
}

export function cleanupOldRecords(options: CleanupOptions = {}): CleanupResult {
  const db = getDb();
  const now = Math.floor(Date.now() / 1000);

  // Default: 90 days for content, 180 days for progress
  const contentMaxAge = options.contentMaxAge ?? 90 * 24 * 60 * 60;
  const progressMaxAge = options.progressMaxAge ?? 180 * 24 * 60 * 60;

  const contentThreshold = now - contentMaxAge;
  const progressThreshold = now - progressMaxAge;

  const contentResult = db
    .prepare(
      `
    DELETE FROM generated_content WHERE created_at < ?
  `,
    )
    .run(contentThreshold);

  const progressResult = db
    .prepare(
      `
    DELETE FROM user_progress WHERE updated_at < ?
  `,
    )
    .run(progressThreshold);

  return {
    deletedContent: contentResult.changes,
    deletedProgress: progressResult.changes,
  };
}

export function vacuumDatabase(): void {
  const db = getDb();
  db.exec("VACUUM");
}

export function getDatabaseStats(): {
  contentCount: number;
  progressCount: number;
  dbSizeBytes: number;
} {
  const db = getDb();
  
  const contentCount = (db.prepare("SELECT COUNT(*) as c FROM generated_content").get() as { c: number }).c;
  const progressCount = (db.prepare("SELECT COUNT(*) as c FROM user_progress").get() as { c: number }).c;
  
  // Get file size
  const fs = require("fs");
  const stats = fs.statSync(DB_PATH);
  
  return {
    contentCount,
    progressCount,
    dbSizeBytes: stats.size,
  };
}

// ─────────────────────────────────────────────────────────────────
// Full-Text Search Operations
// ─────────────────────────────────────────────────────────────────

export interface SearchOptions {
  query: string;
  type?: string;
  limit?: number;
  offset?: number;
}

export interface SearchResult {
  id: string;
  channel_id: string;
  content_type: string;
  data: string;
  created_at: number;
  rank: number;
}

export interface SearchResults {
  results: SearchResult[];
  total: number;
}

export function searchContent(options: SearchOptions): SearchResults {
  const db = getDb();
  const { query, type, limit = 20, offset = 0 } = options;
  
  // Sanitize FTS query - escape special characters and prepare for FTS5
  const ftsQuery = query
    .replace(/['"]/g, '') // Remove quotes
    .trim()
    .split(/\s+/)
    .filter(term => term.length > 0)
    .map(term => `${term}*`) // Prefix matching
    .join(' ');

  if (!ftsQuery) {
    return { results: [], total: 0 };
  }

  let baseQuery: string;
  let countQuery: string;
  const params: (string | number)[] = [];
  
  if (type) {
    baseQuery = `
      SELECT gc.*, fts.rank
      FROM content_fts fts
      JOIN generated_content gc ON gc.id = fts.id
      WHERE content_fts MATCH ? AND gc.content_type = ?
      ORDER BY rank
      LIMIT ? OFFSET ?
    `;
    countQuery = `
      SELECT COUNT(*) as total
      FROM content_fts fts
      JOIN generated_content gc ON gc.id = fts.id
      WHERE content_fts MATCH ? AND gc.content_type = ?
    `;
    params.push(ftsQuery, type, limit, offset);
  } else {
    baseQuery = `
      SELECT gc.*, fts.rank
      FROM content_fts fts
      JOIN generated_content gc ON gc.id = fts.id
      WHERE content_fts MATCH ?
      ORDER BY rank
      LIMIT ? OFFSET ?
    `;
    countQuery = `
      SELECT COUNT(*) as total
      FROM content_fts fts
      JOIN generated_content gc ON gc.id = fts.id
      WHERE content_fts MATCH ?
    `;
    params.push(ftsQuery, limit, offset);
  }

  const countParams = type ? [ftsQuery, type] : [ftsQuery];
  const total = (db.prepare(countQuery).get(...countParams) as { total: number }).total;
  const results = db.prepare(baseQuery).all(...params) as SearchResult[];

  return { results, total };
}

export function updateFtsIndex(id: string, data: string): void {
  const db = getDb();
  db.prepare("INSERT OR REPLACE INTO content_fts(id, content) VALUES (?, ?)").run(id, data);
}

export function removeFromFtsIndex(id: string): void {
  const db = getDb();
  db.prepare("DELETE FROM content_fts WHERE id = ?").run(id);
}

export function rebuildFtsIndex(): void {
  const db = getDb();
  db.exec(`
    DELETE FROM content_fts;
    INSERT INTO content_fts(id, content) SELECT id, data FROM generated_content;
  `);
}
    dbSizeBytes: stats.size,
  };
}
