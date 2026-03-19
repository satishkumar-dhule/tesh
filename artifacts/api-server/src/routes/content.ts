import { Router } from "express";
import { getDb, saveUserProgress, getUserProgress } from "../db/sqlite.js";

const router = Router();

router.get("/content", (_req, res) => {
  try {
    const db = getDb();
    const rows = db
      .prepare("SELECT * FROM generated_content ORDER BY created_at DESC")
      .all() as any[];
    const grouped: Record<string, any[]> = {};
    for (const row of rows) {
      if (!grouped[row.content_type]) grouped[row.content_type] = [];
      try {
        grouped[row.content_type].push(JSON.parse(row.data));
      } catch {
        // skip malformed rows
      }
    }
    res.json({ ok: true, data: grouped, total: rows.length });
  } catch (err: any) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

router.get("/content/:type", (req, res) => {
  try {
    const { type } = req.params;
    const { channelId } = req.query as { channelId?: string };
    const db = getDb();

    let rows: any[];
    if (channelId) {
      rows = db
        .prepare(
          "SELECT * FROM generated_content WHERE content_type = ? AND channel_id = ? ORDER BY created_at DESC",
        )
        .all(type, channelId) as any[];
    } else {
      rows = db
        .prepare(
          "SELECT * FROM generated_content WHERE content_type = ? ORDER BY created_at DESC",
        )
        .all(type) as any[];
    }

    const items = rows.flatMap((row) => {
      try {
        return [JSON.parse(row.data)];
      } catch {
        return [];
      }
    });

    res.json({ ok: true, data: items, total: items.length });
  } catch (err: any) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

router.get("/content/stats", (_req, res) => {
  try {
    const db = getDb();
    const rows = db
      .prepare(
        "SELECT content_type, channel_id, COUNT(*) as count FROM generated_content GROUP BY content_type, channel_id",
      )
      .all() as any[];
    res.json({ ok: true, stats: rows });
  } catch (err: any) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

router.post("/progress", (req, res) => {
  try {
    const { userId, progressType, data } = req.body;
    if (!userId || !progressType || !data) {
      res.status(400).json({ ok: false, error: "Missing required fields" });
      return;
    }
    saveUserProgress(userId, progressType, data);
    res.json({ ok: true });
  } catch (err: any) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

router.get("/progress/:userId", (req, res) => {
  try {
    const { userId } = req.params;
    const { type } = req.query as { type?: string };
    const rows = getUserProgress(userId, type);
    const items = rows.map((row) => ({
      id: row.id,
      progressType: row.progress_type,
      data: JSON.parse(row.data),
      updatedAt: row.updated_at,
    }));
    res.json({ ok: true, data: items });
  } catch (err: any) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

export default router;
