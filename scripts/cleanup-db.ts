#!/usr/bin/env node
/**
 * DevPrep Database Cleanup Script
 * 
 * Removes old records based on TTL policy.
 * 
 * Usage:
 *   pnpm db:cleanup              # Run with defaults
 *   pnpm db:cleanup --dry-run    # Preview what would be deleted
 */

import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ─────────────────────────────────────────────────────────────────
// Configuration
// ─────────────────────────────────────────────────────────────────

const DB_PATH = process.env.DB_PATH || path.resolve(__dirname, "../data/devprep.db");

// TTL settings (in days)
const CONTENT_TTL_DAYS = 90;
const PROGRESS_TTL_DAYS = 180;

// ─────────────────────────────────────────────────────────────────
// Main
// ─────────────────────────────────────────────────────────────────

function main() {
  const dryRun = process.argv.includes("--dry-run");
  
  if (!fs.existsSync(DB_PATH)) {
    console.log("Database not found. Nothing to clean.");
    return;
  }

  const db = new Database(DB_PATH);
  const now = Math.floor(Date.now() / 1000);
  
  const contentThreshold = now - (CONTENT_TTL_DAYS * 24 * 60 * 60);
  const progressThreshold = now - (PROGRESS_TTL_DAYS * 24 * 60 * 60);

  console.log(`DevPrep Database Cleanup`);
  console.log(`========================`);
  console.log(`Database: ${DB_PATH}`);
  console.log(`Dry run:  ${dryRun ? "yes" : "no"}`);
  console.log(``);
  console.log(`Retention policies:`);
  console.log(`  Content:  ${CONTENT_TTL_DAYS} days (before ${new Date(contentThreshold * 1000).toISOString()})`);
  console.log(`  Progress: ${PROGRESS_TTL_DAYS} days (before ${new Date(progressThreshold * 1000).toISOString()})`);
  console.log(``);

  // Count current records
  const contentBefore = (db.prepare("SELECT COUNT(*) as c FROM generated_content").get() as { c: number }).c;
  const progressBefore = (db.prepare("SELECT COUNT(*) as c FROM user_progress").get() as { c: number }).c;

  if (dryRun) {
    const contentToDelete = (db.prepare("SELECT COUNT(*) as c FROM generated_content WHERE created_at < ?").get(contentThreshold) as { c: number }).c;
    const progressToDelete = (db.prepare("SELECT COUNT(*) as c FROM user_progress WHERE updated_at < ?").get(progressThreshold) as { c: number }).c;

    console.log(`Current records:`);
    console.log(`  Content:  ${contentBefore}`);
    console.log(`  Progress: ${progressBefore}`);
    console.log(``);
    console.log(`Would delete:`);
    console.log(`  Content:  ${contentToDelete}`);
    console.log(`  Progress: ${progressToDelete}`);
    console.log(``);
    console.log(`Run without --dry-run to actually delete.`);
  } else {
    const contentResult = db.prepare("DELETE FROM generated_content WHERE created_at < ?").run(contentThreshold);
    const progressResult = db.prepare("DELETE FROM user_progress WHERE updated_at < ?").run(progressThreshold);

    console.log(`Records deleted:`);
    console.log(`  Content:  ${contentResult.changes} (was ${contentBefore})`);
    console.log(`  Progress: ${progressResult.changes} (was ${progressBefore})`);

    // Vacuum to reclaim space
    console.log(``);
    console.log(`Vacuuming database...`);
    db.exec("VACUUM");
    console.log(`✓ Cleanup complete`);

    // Show final stats
    const stats = fs.statSync(DB_PATH);
    console.log(``);
    console.log(`Database size: ${(stats.size / 1024).toFixed(1)} KB`);
  }

  db.close();
}

main();
