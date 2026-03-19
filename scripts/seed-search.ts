#!/usr/bin/env node
/**
 * DevPrep Search Test Data Seeder
 *
 * Inserts test data for search functionality testing.
 */

import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";
import crypto from "crypto";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const DB_PATH =
  process.env.DB_PATH || path.resolve(__dirname, "../../data/devprep.db");

const testData = [
  {
    id: "q1",
    channel_id: "javascript",
    content_type: "question",
    data: JSON.stringify({
      id: "q1",
      title: "What is JavaScript?",
      question: "Explain JavaScript fundamentals and core concepts",
      tags: ["javascript", "basics"],
    }),
  },
  {
    id: "q2",
    channel_id: "javascript",
    content_type: "question",
    data: JSON.stringify({
      id: "q2",
      title: "React Hooks",
      question: "How do useState and useEffect work?",
      tags: ["react", "hooks"],
    }),
  },
  {
    id: "f1",
    channel_id: "javascript",
    content_type: "flashcard",
    data: JSON.stringify({
      id: "f1",
      front: "What is TypeScript?",
      back: "A typed superset of JavaScript that compiles to plain JavaScript",
      tags: ["typescript"],
    }),
  },
  {
    id: "c1",
    channel_id: "javascript",
    content_type: "coding",
    data: JSON.stringify({
      id: "c1",
      title: "Array Map",
      description: "Implement a map function that transforms array elements",
      tags: ["javascript", "arrays"],
    }),
  },
  {
    id: "v1",
    channel_id: "javascript",
    content_type: "voice",
    data: JSON.stringify({
      id: "v1",
      prompt: "Explain async/await in JavaScript",
      tags: ["javascript", "async"],
    }),
  },
  {
    id: "e1",
    channel_id: "javascript",
    content_type: "exam",
    data: JSON.stringify({
      id: "e1",
      question: "What is a closure in JavaScript?",
      tags: ["javascript"],
    }),
  },
];

function main() {
  console.log("DevPrep Search Test Data Seeder");
  console.log("================================\n");

  const db = new Database(DB_PATH);
  const now = Math.floor(Date.now() / 1000);

  // Check if table exists
  const tableCheck = db
    .prepare(
      "SELECT name FROM sqlite_master WHERE type='table' AND name='generated_content'",
    )
    .get();
  if (!tableCheck) {
    console.error("ERROR: generated_content table does not exist!");
    console.error(
      "Please run the API server first to create the database schema.",
    );
    db.close();
    process.exit(1);
  }

  // Clear existing test data
  console.log("Clearing existing test data...");
  db.prepare(
    "DELETE FROM generated_content WHERE channel_id = 'javascript'",
  ).run();

  // Insert test data
  console.log("Inserting test data...\n");
  const insertStmt = db.prepare(`
    INSERT INTO generated_content (id, channel_id, content_type, data, created_at)
    VALUES (?, ?, ?, ?, ?)
  `);

  for (const item of testData) {
    insertStmt.run(item.id, item.channel_id, item.content_type, item.data, now);
    console.log(`  Inserted: ${item.content_type} - ${item.id}`);
  }

  // Verify
  const count = (
    db
      .prepare(
        "SELECT COUNT(*) as c FROM generated_content WHERE channel_id = 'javascript'",
      )
      .get() as { c: number }
  ).c;
  console.log(`\nTotal records: ${count}`);

  db.close();
  console.log("\n✓ Seed data inserted successfully!");
}

main();
