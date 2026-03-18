/**
 * DevPrep Content Generator
 *
 * Scans data files, finds channels with low item counts, and uses
 * a free LLM (via OpenAI-compatible API / opencode-ai) to generate
 * new rich content items — then appends them directly to the .ts source files.
 *
 * Usage:
 *   CONTENT_TYPE=auto node generate-content.mjs
 *   TARGET_CHANNEL=javascript CONTENT_TYPE=question node generate-content.mjs
 *
 * Supports free model endpoints via OPENAI_API_KEY + OPENAI_BASE_URL.
 * Defaults to openrouter.ai free tier if no OPENAI_BASE_URL is set.
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import OpenAI from "openai";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, "../artifacts/devprep/src/data");

// ── Config ──────────────────────────────────────────────────────────────────
const TARGET_CHANNEL = process.env.TARGET_CHANNEL || "";
const CONTENT_TYPE = process.env.CONTENT_TYPE || "auto";
const COUNT = parseInt(process.env.COUNT || "1", 10);
const LOW_THRESHOLD = 5; // generate if channel has fewer than this many items

// Free model: uses openrouter.ai free tier if no OPENAI_BASE_URL is set.
// Set OPENAI_BASE_URL=https://openrouter.ai/api/v1 (or any OpenAI-compat endpoint)
const BASE_URL = process.env.OPENAI_BASE_URL || "https://openrouter.ai/api/v1";
const MODEL = process.env.MODEL || "meta-llama/llama-3.3-70b-instruct:free";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || "sk-placeholder",
  baseURL: BASE_URL,
  defaultHeaders: {
    "HTTP-Referer": "https://github.com/devprep-app",
    "X-Title": "DevPrep Content Generator",
  },
});

// ── Channel definitions (mirrors channels.ts) ────────────────────────────────
const CHANNELS = [
  { id: "javascript", name: "JavaScript", tags: ["javascript", "async", "closures", "prototype", "types", "generators"] },
  { id: "react", name: "React", tags: ["react", "hooks", "state", "performance"] },
  { id: "algorithms", name: "Algorithms", tags: ["algorithms", "sorting", "big-o", "dynamic-programming", "trees", "graphs"] },
  { id: "devops", name: "DevOps", tags: ["devops", "docker", "ci-cd", "linux"] },
  { id: "kubernetes", name: "Kubernetes", tags: ["kubernetes", "k8s", "containers", "orchestration"] },
  { id: "networking", name: "Networking", tags: ["networking", "http", "rest", "dns"] },
  { id: "system-design", name: "System Design", tags: ["cs", "distributed", "concurrency", "memory", "oop", "data-structures"] },
  { id: "aws-saa", name: "AWS Solutions Architect", tags: ["aws", "cloud"] },
  { id: "aws-dev", name: "AWS Developer", tags: ["aws", "cloud", "serverless"] },
  { id: "cka", name: "Certified Kubernetes Admin", tags: ["kubernetes", "k8s"] },
  { id: "terraform", name: "HashiCorp Terraform", tags: ["terraform", "iac", "devops"] },
];

// ── Count existing items per channel ─────────────────────────────────────────
function countItems(filePath, channelField = "channelId") {
  try {
    const src = fs.readFileSync(filePath, "utf8");
    const counts = {};
    for (const ch of CHANNELS) {
      const pattern = new RegExp(`${channelField}:\\s*["']${ch.id}["']`, "g");
      const tagPattern = ch.tags.map(t => `["']${t}["']`).join("|");
      const tagRe = new RegExp(`tags:\\s*\\[([^\\]]+)\\]`, "g");
      let m;
      let tagCount = 0;
      while ((m = tagRe.exec(src)) !== null) {
        if (new RegExp(tagPattern).test(m[1])) tagCount++;
      }
      const chCount = (src.match(pattern) || []).length;
      counts[ch.id] = Math.max(chCount, tagCount);
    }
    return counts;
  } catch {
    return {};
  }
}

function findLowChannels(typeKey) {
  const filePaths = {
    question: path.join(DATA_DIR, "questions.ts"),
    flashcard: path.join(DATA_DIR, "flashcards.ts"),
    exam: path.join(DATA_DIR, "exam.ts"),
    voice: path.join(DATA_DIR, "voicePractice.ts"),
    coding: path.join(DATA_DIR, "coding.ts"),
  };

  const channelField = typeKey === "exam" || typeKey === "voice" || typeKey === "coding"
    ? "channelId" : "tags";

  const counts = countItems(filePaths[typeKey], channelField);
  const low = [];
  for (const ch of CHANNELS) {
    const count = counts[ch.id] || 0;
    if (count < LOW_THRESHOLD) {
      low.push({ channel: ch, count });
    }
  }
  return low.sort((a, b) => a.count - b.count);
}

// ── Unique ID generator ──────────────────────────────────────────────────────
function makeId(prefix) {
  return `${prefix}-gen-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

// ── LLM call ─────────────────────────────────────────────────────────────────
async function llmGenerate(systemPrompt, userPrompt) {
  console.log(`\n🤖 Calling ${MODEL}...`);
  const res = await client.chat.completions.create({
    model: MODEL,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    temperature: 0.7,
    max_tokens: 3000,
  });
  return res.choices[0]?.message?.content || "";
}

// ── Prompts ───────────────────────────────────────────────────────────────────
const SYSTEM_PROMPT = `You are a senior software engineer and educator specializing in technical interview preparation.
You generate high-quality, accurate, and well-structured study content.
Always return ONLY valid TypeScript object literals — no prose, no markdown fences, no variable declarations.
The content you produce should match or exceed the quality of existing professional study materials.`;

function questionPrompt(channel) {
  return `Generate ONE Question object for the "${channel.name}" channel.
Return ONLY the object literal (no variable declaration, no export).

The object must exactly match this TypeScript type:
{
  id: string,                    // use "${makeId('q')}"
  number: number,                // use a 4-digit number like 1001+
  title: string,                 // clear question title
  tags: string[],                // from: ${JSON.stringify(channel.tags)}
  difficulty: "beginner" | "intermediate" | "advanced",
  votes: number,
  views: string,
  askedBy: string,
  askedAt: string,               // YYYY-MM-DD
  sections: AnswerSection[]
}

AnswerSection types:
- { type: "short", content: string }              // markdown with **bold** and \`code\`
- { type: "code", language: string, content: string, filename?: string }
- { type: "diagram", title: string, description: string, svgContent: string }   // full inline SVG, dark-theme colors: bg #0d1117, text #c9d1d9, accent #388bfd, green #56d364, orange #ffa657, yellow #e3b341, purple #d2a8ff
- { type: "eli5", content: string }               // simple analogy explanation
- { type: "related", topics: { title: string, description: string, tag: string }[] }

REQUIRED sections: short, code, diagram (with real SVG showing architecture/flow), eli5
The diagram SVG must be detailed and illustrative — similar quality to diagrams like TCP handshake or Event Loop architecture.
Topic should be relevant to ${channel.name} and not duplicate common basics.`;
}

function flashcardPrompt(channel) {
  return `Generate ONE Flashcard object for the "${channel.name}" channel.
Return ONLY the object literal.

Type:
{
  id: "${makeId('fc')}",
  front: string,          // concise question
  back: string,           // clear answer, may use bullet lists with \\n
  hint?: string,
  tags: string[],         // from: ${JSON.stringify(channel.tags)}
  difficulty: "beginner" | "intermediate" | "advanced",
  category: string,       // e.g. "JavaScript", "React", "Algorithms"
  codeExample?: { language: string, code: string }  // optional but encouraged
}

Topic: pick a ${channel.name} concept not already covered by basics. Be specific and educational.`;
}

function examPrompt(channel) {
  return `Generate ONE ExamQuestion object for the "${channel.name}" certification/channel.
Return ONLY the object literal.

Type:
{
  id: "${makeId('ex')}",
  channelId: "${channel.id}",
  domain: string,         // e.g. "High Availability", "Networking", "Security"
  question: string,       // scenario-based, professional exam style
  choices: [
    { id: "A", text: string },
    { id: "B", text: string },
    { id: "C", text: string },
    { id: "D", text: string }
  ],
  correct: "A" | "B" | "C" | "D",
  explanation: string,    // 2-3 sentences explaining WHY the correct answer is right
  difficulty: "easy" | "medium" | "hard"
}

Write a realistic, scenario-based question as found in the actual ${channel.name} exam.
Distractors should be plausible (not obviously wrong).`;
}

function voicePrompt(channel) {
  return `Generate ONE VoicePrompt object for the "${channel.name}" channel.
Return ONLY the object literal.

Type:
{
  id: "${makeId('vp')}",
  channelId: "${channel.id}",
  prompt: string,         // interview question or "explain X" prompt, 1-2 sentences
  type: "technical" | "behavioral" | "scenario" | "explain",
  timeLimit: number,      // seconds, 60-300
  difficulty: "beginner" | "intermediate" | "advanced",
  domain: string,
  keyPoints: string[],    // 4-6 key points the answer should cover
  followUp?: string       // optional follow-up question
}`;
}

function codingPrompt(channel) {
  return `Generate ONE CodingChallenge object for the "${channel.name}" channel.
Return ONLY the object literal.

Type:
{
  id: "${makeId('cc')}",
  channelId: "${channel.id}",
  title: string,
  slug: string,           // kebab-case
  difficulty: "easy" | "medium" | "hard",
  tags: string[],         // from: ${JSON.stringify(channel.tags)}
  category: string,
  timeEstimate: number,   // minutes
  description: string,    // markdown, 2-4 sentences + context
  constraints: string[],  // 2-4 constraints
  examples: { input: string, output: string, explanation?: string }[],  // 2-3 examples
  starterCode: {
    javascript: string,   // with JSDoc comment + test call
    typescript: string,
    python: string
  },
  solution: {
    javascript: string,   // clean optimal solution with comments
    typescript: string,
    python: string
  },
  hints: string[],        // 3 progressive hints
  testCases: { input: string, expected: string, description: string }[],  // 3-4 test cases
  eli5: string,           // simple analogy
  approach: string,       // markdown step-by-step approach
  complexity: { time: string, space: string, explanation: string },
  relatedConcepts: string[]
}

Pick a non-trivial, educational problem. Solution must be optimal. Code must be syntactically correct.`;
}

const PROMPTS = {
  question: questionPrompt,
  flashcard: flashcardPrompt,
  exam: examPrompt,
  voice: voicePrompt,
  coding: codingPrompt,
};

// ── File appender ─────────────────────────────────────────────────────────────
const ARRAY_VARS = {
  question: "questions",
  flashcard: "flashcards",
  exam: "examQuestions",
  voice: "voicePrompts",
  coding: "codingChallenges",
};

const FILE_NAMES = {
  question: "questions.ts",
  flashcard: "flashcards.ts",
  exam: "exam.ts",
  voice: "voicePractice.ts",
  coding: "coding.ts",
};

function appendToDataFile(typeKey, objectLiteral) {
  const filePath = path.join(DATA_DIR, FILE_NAMES[typeKey]);
  const arrayVar = ARRAY_VARS[typeKey];

  let src = fs.readFileSync(filePath, "utf8");

  // Find the closing bracket of the export array and insert before it
  // Pattern: last occurrence of ]; that closes the main export array
  const closingPattern = /\n\];\s*$/;
  const match = closingPattern.exec(src);

  if (!match) {
    console.error(`❌ Could not find closing ]; in ${FILE_NAMES[typeKey]}`);
    return false;
  }

  const insertPos = match.index;
  const newEntry = `,\n  ${objectLiteral.trim()}`;
  src = src.slice(0, insertPos) + newEntry + src.slice(insertPos);

  fs.writeFileSync(filePath, src, "utf8");
  console.log(`✅ Appended to ${FILE_NAMES[typeKey]}`);
  return true;
}

// ── Sanitize LLM output ───────────────────────────────────────────────────────
function extractObjectLiteral(raw) {
  // Strip markdown fences if present
  let cleaned = raw.trim();
  cleaned = cleaned.replace(/^```[\w]*\n?/gm, "").replace(/```\s*$/gm, "").trim();
  // Remove leading variable declaration
  cleaned = cleaned.replace(/^(?:export\s+)?(?:const|let|var)\s+\w+\s*(?::\s*\w+)?\s*=\s*/, "");
  // Remove trailing semicolons
  cleaned = cleaned.replace(/;\s*$/, "");
  return cleaned.trim();
}

// ── Main ──────────────────────────────────────────────────────────────────────
async function main() {
  console.log("🚀 DevPrep Content Generator");
  console.log(`   Model: ${MODEL}`);
  console.log(`   Base URL: ${BASE_URL}`);
  console.log(`   Content type: ${CONTENT_TYPE}`);
  console.log(`   Target channel: ${TARGET_CHANNEL || "auto-detect (lowest count)"}`);
  console.log(`   Count: ${COUNT}`);

  const typeKeys = CONTENT_TYPE === "auto"
    ? ["question", "flashcard", "exam", "voice", "coding"]
    : [CONTENT_TYPE];

  let generated = 0;

  for (const typeKey of typeKeys) {
    if (generated >= COUNT) break;

    const promptFn = PROMPTS[typeKey];
    if (!promptFn) { console.warn(`Unknown type: ${typeKey}`); continue; }

    // Find which channel to target
    let targetChannel;
    if (TARGET_CHANNEL) {
      targetChannel = CHANNELS.find(c => c.id === TARGET_CHANNEL);
      if (!targetChannel) { console.error(`Unknown channel: ${TARGET_CHANNEL}`); process.exit(1); }
    } else {
      const low = findLowChannels(typeKey);
      if (low.length === 0) { console.log(`✓ All channels have enough ${typeKey} items`); continue; }
      targetChannel = low[0].channel;
      console.log(`\n📊 Lowest ${typeKey} count: ${targetChannel.name} (${low[0].count} items)`);
    }

    console.log(`\n📝 Generating ${typeKey} for: ${targetChannel.name}`);

    try {
      const raw = await llmGenerate(SYSTEM_PROMPT, promptFn(targetChannel));
      const cleaned = extractObjectLiteral(raw);

      if (!cleaned || cleaned.length < 50) {
        console.error("❌ LLM returned empty or invalid response");
        console.error("Raw:", raw.slice(0, 200));
        continue;
      }

      const success = appendToDataFile(typeKey, cleaned);
      if (success) {
        generated++;
        console.log(`   Generated ${generated}/${COUNT} items`);
      }
    } catch (err) {
      console.error(`❌ Error generating ${typeKey} for ${targetChannel.name}:`, err.message);
      if (err.status === 401) {
        console.error("   → Check your OPENAI_API_KEY secret in GitHub repository settings");
      } else if (err.status === 429) {
        console.error("   → Rate limited. Try again later or use a different free model.");
      }
    }
  }

  if (generated > 0) {
    console.log(`\n✅ Done! Generated ${generated} item(s). Run TypeScript check before committing.`);
  } else {
    console.log("\n⚠️  No items generated — all channels may already have sufficient content.");
  }
}

main().catch(err => {
  console.error("Fatal:", err);
  process.exit(1);
});
