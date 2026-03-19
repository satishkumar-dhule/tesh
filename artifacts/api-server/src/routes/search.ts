import { Router } from "express";
import { getDb } from "../db/sqlite.js";

const router = Router();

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

    if (!q) {
      res
        .status(400)
        .json({ ok: false, error: "Search query 'q' is required" });
      return;
    }

    const searchTerm = `%${q}%`;
    const searchLimit = Math.min(parseInt(limit) || 20, 100).toString();
    const searchOffset = (parseInt(offset) || 0).toString();

    const db = getDb();

    let rows: any[];
    if (type) {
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
