#!/usr/bin/env node
/**
 * DevPrep Database Migration Script
 * 
 * Simple schema versioning for SQLite.
 * 
 * Usage:
 *   pnpm db:migrate      # Apply pending migrations
 *   pnpm db:generate     # Generate a new migration stub
 *   pnpm db:status       # Show current schema version
 *   pnpm db:reset        # Reset database (WARNING: destroys data)
 *   pnpm db:vacuum       # Optimize database file
 */

import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Database path - can be overridden via DB_PATH env
const DB_PATH = process.env.DB_PATH || join(__dirname, "../data/devprep.db");

// Schema version file
const SCHEMA_VERSION_FILE = join(__dirname, "../data/schema_version");

// Current schema version
const CURRENT_VERSION = "1.0.0";

// ─────────────────────────────────────────────────────────────────
// Migration Registry
// ─────────────────────────────────────────────────────────────────

interface Migration {
  version: string;
  description: string;
  up: (db: Database.Database) => void;
  down?: (db: Database.Database) => void;
}

const migrations: Migration[] = [
  {
    version: "1.0.0",
    description: "Initial schema with generated_content and user_progress tables",
    up: (db) => {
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
        CREATE INDEX IF NOT EXISTS idx_created_at ON generated_content(created_at);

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
        CREATE INDEX IF NOT EXISTS idx_progress_updated ON user_progress(updated_at);

        CREATE TABLE IF NOT EXISTS schema_version (
          version TEXT PRIMARY KEY,
          applied_at INTEGER DEFAULT (strftime('%s', 'now'))
        );
      `);
    },
  },
];

// ─────────────────────────────────────────────────────────────────
// Database Operations
// ─────────────────────────────────────────────────────────────────

function openDb(): Database.Database {
  // Ensure data directory exists
  const dataDir = path.dirname(DB_PATH);
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  const db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  return db;
}

function getCurrentVersion(db: Database.Database): string | null {
  try {
    const row = db.prepare("SELECT version FROM schema_version LIMIT 1").get() as { version: string } | undefined;
    return row?.version ?? null;
  } catch {
    return null;
  }
}

function setVersion(db: Database.Database, version: string): void {
  db.prepare("INSERT OR REPLACE INTO schema_version (version) VALUES (?)").run(version);
}

// ─────────────────────────────────────────────────────────────────
// CLI Commands
// ─────────────────────────────────────────────────────────────────

function status(): void {
  const db = openDb();
  const current = getCurrentVersion(db);
  db.close();

  console.log(`Current version: ${current ?? "(none)"}`);
  console.log(`Latest version:  ${CURRENT_VERSION}`);
  console.log(`Pending:          ${current === CURRENT_VERSION ? "none" : "yes"}`);
}

function migrate(): void {
  const db = openDb();
  const current = getCurrentVersion(db);

  if (current === CURRENT_VERSION) {
    console.log("✓ Database is up to date");
    db.close();
    return;
  }

  console.log(`Migrating from ${current ?? "none"} to ${CURRENT_VERSION}...`);

  // Find migrations to apply
  const pending = migrations.filter(
    (m) => !current || compareVersions(current, m.version) < 0
  );

  for (const migration of pending) {
    console.log(`  → Applying ${migration.version}: ${migration.description}`);
    migration.up(db);
    setVersion(db, migration.version);
    console.log(`  ✓ ${migration.version} applied`);
  }

  db.close();
  console.log("✓ Migration complete");
}

function reset(): void {
  if (!process.env.FORCE_RESET) {
    console.error("⚠️  This will DELETE ALL DATA. Set FORCE_RESET=1 to confirm.");
    console.error("   Example: FORCE_RESET=1 pnpm db:reset");
    process.exit(1);
  }

  console.log("⚠️  Resetting database...");
  
  if (fs.existsSync(DB_PATH)) {
    fs.unlinkSync(DB_PATH);
    // Also remove WAL files
    if (fs.existsSync(`${DB_PATH}-shm`)) fs.unlinkSync(`${DB_PATH}-shm`);
    if (fs.existsSync(`${DB_PATH}-wal`)) fs.unlinkSync(`${DB_PATH}-wal`);
  }

  const db = openDb();
  const initialMigration = migrations.find((m) => m.version === CURRENT_VERSION);
  if (initialMigration) {
    initialMigration.up(db);
    setVersion(db, CURRENT_VERSION);
  }
  db.close();

  console.log("✓ Database reset complete");
}

function vacuum(): void {
  const db = openDb();
  console.log("Optimizing database...");
  db.exec("VACUUM");
  db.close();
  console.log("✓ Database optimized");
}

function generate(name: string): void {
  const version = (Date.now() / 1000).toFixed(0);
  const filename = `migrate_${version}_${name}.ts`;
  const filepath = join(__dirname, "migrations", filename);

  // Create migrations directory if needed
  const migrationsDir = join(__dirname, "migrations");
  if (!fs.existsSync(migrationsDir)) {
    fs.mkdirSync(migrationsDir, { recursive: true });
  }

  const template = `import type { Migration } from './types';

export const ${version}_${name.replace(/-/g, "_")}: Migration = {
  version: "${version}",
  description: "${name}",
  up: (db) => {
    // Add your migration SQL here
    db.exec(\`
      
    \`);
  },
  down: (db) => {
    // Add rollback SQL here
    db.exec(\`
      
    \`);
  },
};
`;

  fs.writeFileSync(filepath, template);
  console.log(`✓ Created migration: ${filename}`);
}

// ─────────────────────────────────────────────────────────────────
// Version Comparison
// ─────────────────────────────────────────────────────────────────

function compareVersions(a: string, b: string): number {
  const partsA = a.split(".").map(Number);
  const partsB = b.split(".").map(Number);
  
  for (let i = 0; i < Math.max(partsA.length, partsB.length); i++) {
    const numA = partsA[i] ?? 0;
    const numB = partsB[i] ?? 0;
    if (numA < numB) return -1;
    if (numA > numB) return 1;
  }
  return 0;
}

// ─────────────────────────────────────────────────────────────────
// CLI Entry Point
// ─────────────────────────────────────────────────────────────────

const command = process.argv[2] ?? "migrate";

switch (command) {
  case "status":
    status();
    break;
  case "migrate":
  case "up":
    migrate();
    break;
  case "reset":
    reset();
    break;
  case "vacuum":
    vacuum();
    break;
  case "generate":
    const name = process.argv[3] ?? "new_migration";
    generate(name);
    break;
  default:
    console.error(`Unknown command: ${command}`);
    console.error("Usage: pnpm db:migrate|status|reset|vacuum|generate [name]");
    process.exit(1);
}
