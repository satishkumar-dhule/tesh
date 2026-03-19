import { Router } from "express";
import { getDb } from "../db/sqlite.js";

const router = Router();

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

router.post("/seed", (_req, res) => {
  try {
    const db = getDb();
    const now = Math.floor(Date.now() / 1000);

    db.prepare(
      "DELETE FROM generated_content WHERE channel_id = 'javascript'",
    ).run();

    const insertStmt = db.prepare(`
      INSERT INTO generated_content (id, channel_id, content_type, data, created_at)
      VALUES (?, ?, ?, ?, ?)
    `);

    for (const item of testData) {
      insertStmt.run(
        item.id,
        item.channel_id,
        item.content_type,
        item.data,
        now,
      );
    }

    res.json({
      ok: true,
      message: "Test data seeded successfully",
      count: testData.length,
    });
  } catch (err: any) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Security: Query length limits to prevent DoS and SQL injection via large inputs
const MAX_QUERY_LENGTH = 200; // Maximum characters for search query
const MAX_LIMIT = 100; // Maximum results per page
const MAX_OFFSET = 10000; // Maximum offset to prevent resource exhaustion

router.get("/search", (req, res) => {
  try {
    const {
      q,
      type,
      limit = "20",
      offset = "0",
    } = req.query as {
      q?: string;
      type?: string;
      limit?: string;
      offset?: string;
    };

    // Validate search query is provided
    if (!q) {
      res
        .status(400)
        .json({ ok: false, error: "Search query 'q' is required" });
      return;
    }

    // Security: Enforce query length limit
    if (q.length > MAX_QUERY_LENGTH) {
      res.status(400).json({
        ok: false,
        error: `Search query exceeds maximum length of ${MAX_QUERY_LENGTH} characters`,
      });
      return;
    }

    // Security: Validate query contains only allowed characters (basic XSS/injection prevention)
    // Allow alphanumeric, spaces, and common punctuation for search terms
    const sanitizedQuery = q.slice(0, MAX_QUERY_LENGTH);
    if (
      !/^[\w\s\-.,!?@]+$/u.test(sanitizedQuery) &&
      !/[\u00C0-\u024F\u1E00-\u1EFF]/.test(sanitizedQuery)
    ) {
      // Additional check for non-ASCII characters (international support)
      const safePattern = /^[\x20-\x7E\s]+$/;
      if (!safePattern.test(sanitizedQuery)) {
        res.status(400).json({
          ok: false,
          error: "Search query contains invalid characters",
        });
        return;
      }
    }

    // Parse and validate pagination parameters
    const parsedLimit = parseInt(limit) || 20;
    const parsedOffset = parseInt(offset) || 0;

    // Security: Enforce maximum limits
    if (parsedLimit > MAX_LIMIT) {
      res.status(400).json({
        ok: false,
        error: `Limit cannot exceed ${MAX_LIMIT}`,
      });
      return;
    }

    if (parsedOffset > MAX_OFFSET) {
      res.status(400).json({
        ok: false,
        error: `Offset cannot exceed ${MAX_OFFSET}`,
      });
      return;
    }

    if (parsedOffset < 0 || parsedLimit < 1) {
      res.status(400).json({
        ok: false,
        error: "Invalid pagination parameters",
      });
      return;
    }

    const searchTerm = `%${sanitizedQuery}%`;
    const searchLimit = parsedLimit.toString();
    const searchOffset = parsedOffset.toString();

    const db = getDb();

    let rows: any[];
    if (type) {
      // Parameterized query prevents SQL injection
      rows = db
        .prepare(
          `SELECT * FROM generated_content 
           WHERE content_type = ? AND data LIKE ? 
           ORDER BY created_at DESC 
           LIMIT ? OFFSET ?`,
        )
        .all(type, searchTerm, searchLimit, searchOffset) as any[];
    } else {
      rows = db
        .prepare(
          `SELECT * FROM generated_content 
           WHERE data LIKE ? 
           ORDER BY created_at DESC 
           LIMIT ? OFFSET ?`,
        )
        .all(searchTerm, searchLimit, searchOffset) as any[];
    }

    const results = rows
      .map((row) => {
        try {
          const parsed = JSON.parse(row.data);
          return {
            id: parsed.id || row.id,
            type: row.content_type,
            title: parsed.title || parsed.question || parsed.name || "",
            preview: parsed.front || parsed.back || parsed.description || "",
          };
        } catch {
          return null;
        }
      })
      .filter(
        (
          r,
        ): r is { id: string; type: string; title: string; preview: string } =>
          r !== null,
      );

    res.json({ ok: true, data: results, total: results.length });
  } catch (err: any) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

export default router;
