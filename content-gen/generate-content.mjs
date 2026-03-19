/**
 * DevPrep Content Generator — powered by opencode-ai
 *
 * Uses `opencode-ai` CLI to generate realistic, structured DevPrep content
 * (questions, flashcards, exams, voice prompts, coding challenges), then
 * saves each item as a JSON row in a local SQLite database.
 *
 * The api-server reads from this SQLite DB and exposes it at /api/content.
 * The DevPrep frontend merges static + dynamic data at runtime.
 *
 * Usage:
 *   node generate-content.mjs
 *   TARGET_CHANNEL=javascript CONTENT_TYPE=question node generate-content.mjs
 */

import { spawn } from "child_process";
import { createRequire } from "module";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.resolve(__dirname, "../data/devprep.db");
const require = createRequire(import.meta.url);

// ── Config ───────────────────────────────────────────────────────────────────
const TARGET_CHANNEL = process.env.TARGET_CHANNEL || "";
const CONTENT_TYPE = process.env.CONTENT_TYPE || "auto";
const COUNT = parseInt(process.env.COUNT || "1", 10);
const LOW_THRESHOLD = 5;

// ── Load better-sqlite3 ───────────────────────────────────────────────────────
const Database = require("better-sqlite3");

function openDb() {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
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
  `);
  return db;
}

// ── Channel definitions ───────────────────────────────────────────────────────
const CHANNELS = [
  { id: "javascript", name: "JavaScript", tags: ["javascript", "async", "closures", "prototype"] },
  { id: "react", name: "React", tags: ["react", "hooks", "state", "performance"] },
  { id: "algorithms", name: "Algorithms", tags: ["algorithms", "sorting", "big-o", "dynamic-programming"] },
  { id: "devops", name: "DevOps", tags: ["devops", "docker", "ci-cd", "linux"] },
  { id: "kubernetes", name: "Kubernetes", tags: ["kubernetes", "k8s", "containers"] },
  { id: "networking", name: "Networking", tags: ["networking", "http", "rest", "dns"] },
  { id: "system-design", name: "System Design", tags: ["cs", "distributed", "concurrency", "oop"] },
  { id: "aws-saa", name: "AWS Solutions Architect", tags: ["aws", "cloud"] },
  { id: "aws-dev", name: "AWS Developer", tags: ["aws", "serverless"] },
  { id: "cka", name: "Certified Kubernetes Admin", tags: ["kubernetes", "k8s"] },
  { id: "terraform", name: "HashiCorp Terraform", tags: ["terraform", "iac"] },
];

// ── Count existing generated items per channel ────────────────────────────────
function countGenerated(db, type) {
  const rows = db
    .prepare("SELECT channel_id, COUNT(*) as n FROM generated_content WHERE content_type = ? GROUP BY channel_id")
    .all(type);
  const map = {};
  for (const r of rows) map[r.channel_id] = r.n;
  return map;
}

function findLowChannels(db, type) {
  const counts = countGenerated(db, type);
  return CHANNELS
    .map((ch) => ({ channel: ch, count: counts[ch.id] || 0 }))
    .filter((x) => x.count < LOW_THRESHOLD)
    .sort((a, b) => a.count - b.count);
}

// ── Unique ID generator ───────────────────────────────────────────────────────
function makeId(prefix) {
  return `${prefix}-gen-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

// ── Run opencode CLI ──────────────────────────────────────────────────────────
function runOpencode(prompt) {
  return new Promise((resolve, reject) => {
    // opencode-ai installs the `opencode` binary
    // Use `opencode run "<prompt>"` for non-interactive generation
    const opencodebin = path.resolve(__dirname, "node_modules/.bin/opencode");
    const bin = fs.existsSync(opencodebin) ? opencodebin : "opencode";

    console.log(`\n🤖 Running opencode...`);

    const child = spawn(bin, ["run", prompt], {
      env: {
        ...process.env,
        // opencode uses its own model configuration; ensure a free model fallback
        OPENCODE_MODEL: process.env.OPENCODE_MODEL || "anthropic/claude-3-5-haiku",
      },
      stdio: ["ignore", "pipe", "pipe"],
    });

    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (d) => (stdout += d.toString()));
    child.stderr.on("data", (d) => (stderr += d.toString()));

    child.on("close", (code) => {
      if (code !== 0) {
        console.error("opencode stderr:", stderr.slice(0, 500));
        reject(new Error(`opencode exited with code ${code}:\n${stderr.slice(0, 300)}`));
      } else {
        resolve(stdout);
      }
    });

    child.on("error", (err) => {
      reject(new Error(`Failed to start opencode: ${err.message}\nMake sure 'npm install' was run in content-gen/`));
    });
  });
}

// ── Extract JSON from opencode output ────────────────────────────────────────
function extractJson(raw) {
  // Try to find a JSON object in the output
  // opencode may wrap it in markdown code fences or prose
  const fenceMatch = raw.match(/```(?:json|typescript|ts|js|javascript)?\s*\n?([\s\S]*?)\n?```/);
  if (fenceMatch) {
    return fenceMatch[1].trim();
  }
  // Try to find a bare { ... } block (greedy, largest)
  const braceMatch = raw.match(/(\{[\s\S]*\})/);
  if (braceMatch) {
    return braceMatch[1].trim();
  }
  return raw.trim();
}

// ── Prompts ───────────────────────────────────────────────────────────────────
const PROMPTS = {
  question: (ch, id) => `
You are a senior software engineer creating interview prep content.
Generate exactly ONE Question object as a JSON object literal for the topic: ${ch.name}.

Return ONLY the JSON object, no prose, no variable declarations, no markdown prose outside the object.
Wrap the JSON in a json code fence.

Required structure:
{
  "id": "${id}",
  "number": ${1000 + Math.floor(Math.random() * 9000)},
  "title": "<clear interview question about ${ch.name}>",
  "tags": ${JSON.stringify(ch.tags.slice(0, 3))},
  "difficulty": "intermediate",
  "votes": ${Math.floor(Math.random() * 500) + 50},
  "views": "${Math.floor(Math.random() * 10) + 1}k",
  "askedBy": "devprep-ai",
  "askedAt": "2026-03-19",
  "sections": [
    { "type": "short", "content": "<markdown answer with **bold** and \`code\`>" },
    { "type": "code", "language": "javascript", "content": "<working code example>", "filename": "example.js" },
    { "type": "eli5", "content": "<simple analogy explanation for a beginner>" }
  ]
}

Topic: Pick a non-trivial, specific ${ch.name} concept. Make the answer detailed and educational.
`,

  flashcard: (ch, id) => `
Generate exactly ONE Flashcard JSON object for ${ch.name}.
Return ONLY the JSON object in a json code fence.

{
  "id": "${id}",
  "front": "<concise question>",
  "back": "<clear answer, use bullet points with \\n if needed>",
  "hint": "<optional hint>",
  "tags": ${JSON.stringify(ch.tags.slice(0, 2))},
  "difficulty": "intermediate",
  "category": "${ch.name}",
  "codeExample": { "language": "javascript", "code": "<short relevant code>" }
}

Pick a specific, educational ${ch.name} concept. The answer should be concise but complete.
`,

  exam: (ch, id) => `
Generate exactly ONE ExamQuestion JSON object for the ${ch.name} exam.
Return ONLY the JSON in a json code fence.

{
  "id": "${id}",
  "channelId": "${ch.id}",
  "domain": "<exam domain e.g. 'Security', 'Networking', 'Storage'>",
  "question": "<realistic scenario-based exam question>",
  "choices": [
    { "id": "A", "text": "<plausible option>" },
    { "id": "B", "text": "<plausible option>" },
    { "id": "C", "text": "<plausible option>" },
    { "id": "D", "text": "<plausible option>" }
  ],
  "correct": "B",
  "explanation": "<2-3 sentences explaining why the correct answer is right and why others are wrong>",
  "difficulty": "medium"
}

Make the question scenario-based and the distractors plausible. This should feel like a real ${ch.name} exam question.
`,

  voice: (ch, id) => `
Generate exactly ONE VoicePrompt JSON object for ${ch.name} interview practice.
Return ONLY the JSON in a json code fence.

{
  "id": "${id}",
  "channelId": "${ch.id}",
  "prompt": "<interview question or 'explain X' prompt, 1-2 sentences>",
  "type": "technical",
  "timeLimit": 120,
  "difficulty": "intermediate",
  "domain": "${ch.name}",
  "keyPoints": ["<point 1>", "<point 2>", "<point 3>", "<point 4>"],
  "followUp": "<optional follow-up question>"
}
`,

  coding: (ch, id) => `
Generate exactly ONE CodingChallenge JSON object for ${ch.name}.
Return ONLY the JSON in a json code fence.

{
  "id": "${id}",
  "channelId": "${ch.id}",
  "title": "<challenge title>",
  "slug": "<kebab-case-slug>",
  "difficulty": "medium",
  "tags": ${JSON.stringify(ch.tags.slice(0, 3))},
  "category": "${ch.name}",
  "timeEstimate": 20,
  "description": "<markdown description, 2-4 sentences>",
  "constraints": ["<constraint 1>", "<constraint 2>"],
  "examples": [
    { "input": "<input>", "output": "<output>", "explanation": "<why>" },
    { "input": "<input>", "output": "<output>" }
  ],
  "starterCode": {
    "javascript": "// <title>\\nfunction solution(input) {\\n  // your code here\\n}\\n\\nconsole.log(solution(<example input>));",
    "typescript": "function solution(input: any): any {\\n  // your code here\\n}",
    "python": "def solution(input):\\n    # your code here\\n    pass"
  },
  "solution": {
    "javascript": "<clean optimal JS solution with comments>",
    "typescript": "<clean optimal TS solution>",
    "python": "<clean optimal Python solution>"
  },
  "hints": ["<hint 1 - general approach>", "<hint 2 - data structure>", "<hint 3 - near solution>"],
  "testCases": [
    { "input": "<input>", "expected": "<output>", "description": "<what this tests>" },
    { "input": "<edge case>", "expected": "<output>", "description": "edge case" }
  ],
  "eli5": "<simple real-world analogy>",
  "approach": "<step-by-step markdown approach>",
  "complexity": { "time": "O(n)", "space": "O(1)", "explanation": "<why>" },
  "relatedConcepts": ["<concept 1>", "<concept 2>"]
}

Make the code syntactically correct and the solution truly optimal.
`,
};

// ── Save to SQLite ────────────────────────────────────────────────────────────
function saveToDb(db, id, channelId, type, dataObj) {
  db.prepare(`
    INSERT OR REPLACE INTO generated_content (id, channel_id, content_type, data, created_at)
    VALUES (?, ?, ?, ?, strftime('%s', 'now'))
  `).run(id, channelId, type, JSON.stringify(dataObj));
  console.log(`✅ Saved ${type} [${id}] for ${channelId} to SQLite`);
}

// ── Main ──────────────────────────────────────────────────────────────────────
async function main() {
  console.log("🚀 DevPrep Content Generator — powered by opencode-ai");
  console.log(`   DB: ${DB_PATH}`);
  console.log(`   Content type: ${CONTENT_TYPE}`);
  console.log(`   Target channel: ${TARGET_CHANNEL || "auto-detect"}`);
  console.log(`   Count: ${COUNT}`);

  const db = openDb();

  const typeKeys =
    CONTENT_TYPE === "auto"
      ? ["question", "flashcard", "exam", "voice", "coding"]
      : [CONTENT_TYPE];

  let generated = 0;

  for (const typeKey of typeKeys) {
    if (generated >= COUNT) break;

    const promptFn = PROMPTS[typeKey];
    if (!promptFn) {
      console.warn(`⚠️  Unknown content type: ${typeKey}`);
      continue;
    }

    let targetChannel;
    if (TARGET_CHANNEL) {
      targetChannel = CHANNELS.find((c) => c.id === TARGET_CHANNEL);
      if (!targetChannel) {
        console.error(`❌ Unknown channel: ${TARGET_CHANNEL}`);
        process.exit(1);
      }
    } else {
      const low = findLowChannels(db, typeKey);
      if (low.length === 0) {
        console.log(`✓ All channels have enough ${typeKey} content`);
        continue;
      }
      targetChannel = low[0].channel;
      console.log(`\n📊 Lowest ${typeKey} count: ${targetChannel.name} (${low[0].count} items)`);
    }

    console.log(`\n📝 Generating ${typeKey} for: ${targetChannel.name}`);

    const id = makeId(typeKey.slice(0, 2));
    const prompt = promptFn(targetChannel, id);

    try {
      const raw = await runOpencode(prompt);
      console.log(`   Raw output length: ${raw.length} chars`);

      const jsonStr = extractJson(raw);

      let parsed;
      try {
        parsed = JSON.parse(jsonStr);
      } catch (e) {
        console.error("❌ Failed to parse JSON from opencode output");
        console.error("   Extracted:", jsonStr.slice(0, 300));
        continue;
      }

      if (!parsed || typeof parsed !== "object") {
        console.error("❌ Parsed value is not an object");
        continue;
      }

      // Ensure required fields
      parsed.id = parsed.id || id;
      if (typeKey === "question" || typeKey === "flashcard") {
        parsed.tags = parsed.tags || targetChannel.tags.slice(0, 2);
      } else {
        parsed.channelId = parsed.channelId || targetChannel.id;
      }

      saveToDb(db, parsed.id, targetChannel.id, typeKey, parsed);
      generated++;
      console.log(`   Progress: ${generated}/${COUNT}`);
    } catch (err) {
      console.error(`❌ Error generating ${typeKey} for ${targetChannel.name}:`, err.message);
      if (err.message.includes("opencode")) {
        console.error("   → Make sure opencode-ai is installed: npm install in content-gen/");
        console.error("   → Make sure opencode is configured (run `opencode` interactively first)");
      }
    }
  }

  db.close();

  if (generated > 0) {
    console.log(`\n✅ Done! Generated ${generated} item(s) saved to ${DB_PATH}`);
    console.log("   The DevPrep frontend will load this content from the API server automatically.");
  } else {
    console.log("\n⚠️  No items were generated.");
  }
}

main().catch((err) => {
  console.error("Fatal:", err);
  process.exit(1);
});
