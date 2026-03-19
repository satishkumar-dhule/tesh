import { Router } from "express";
import { z } from "zod";
import { getDb, saveUserProgress, getUserProgress } from "../db/sqlite.js";

const router = Router();

// =============================================================================
// INPUT VALIDATION SCHEMAS (Zod)
// =============================================================================

// Schema for saving user progress
const saveProgressSchema = z.object({
  userId: z.string().min(1).max(100),
  progressType: z.string().min(1).max(50),
  data: z.record(z.unknown()),
});

// Schema for getting user progress
const getProgressSchema = z.object({
  type: z.string().max(50).optional(),
});

// Maximum sizes to prevent abuse
const MAX_USER_ID_LENGTH = 100;
const MAX_PROGRESS_TYPE_LENGTH = 50;
const MAX_DATA_SIZE = 10000; // 10KB for the data object

// =============================================================================
// VALIDATION HELPER
// =============================================================================

function validateRequest<T>(
  schema: z.ZodSchema<T>,
  data: unknown,
): { success: true; data: T } | { success: false; error: string } {
  try {
    const result = schema.safeParse(data);
    if (result.success) {
      return { success: true, data: result.data };
    }
    return {
      success: false,
      error: result.error.errors.map((e) => e.message).join(", "),
    };
  } catch {
    return { success: false, error: "Invalid request data" };
  }
}

// =============================================================================
// GET ROUTES
// =============================================================================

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

    // Validate type parameter
    if (!type || type.length > MAX_PROGRESS_TYPE_LENGTH) {
      res.status(400).json({
        ok: false,
        error: "Invalid content type parameter",
      });
      return;
    }

    const db = getDb();

    let rows: any[];
    if (channelId) {
      // Validate channelId length
      if (channelId.length > MAX_USER_ID_LENGTH) {
        res.status(400).json({
          ok: false,
          error: "Invalid channelId parameter",
        });
        return;
      }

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

// =============================================================================
// POST ROUTES WITH ZOD VALIDATION
// =============================================================================

router.post("/progress", (req, res) => {
  try {
    const body = req.body;

    // Check if body is empty
    if (!body || Object.keys(body).length === 0) {
      res.status(400).json({ ok: false, error: "Request body is required" });
      return;
    }

    // Validate payload size
    const bodySize = JSON.stringify(body).length;
    if (bodySize > MAX_DATA_SIZE) {
      res.status(400).json({
        ok: false,
        error: `Request payload too large (max ${MAX_DATA_SIZE} bytes)`,
      });
      return;
    }

    // Validate using Zod schema
    const validation = validateRequest(saveProgressSchema, body);
    if (!validation.success) {
      res.status(400).json({ ok: false, error: validation.error });
      return;
    }

    const { userId, progressType, data } = validation.data;

    // Additional length validation
    if (userId.length > MAX_USER_ID_LENGTH) {
      res.status(400).json({
        ok: false,
        error: `userId exceeds maximum length of ${MAX_USER_ID_LENGTH}`,
      });
      return;
    }

    if (progressType.length > MAX_PROGRESS_TYPE_LENGTH) {
      res.status(400).json({
        ok: false,
        error: `progressType exceeds maximum length of ${MAX_PROGRESS_TYPE_LENGTH}`,
      });
      return;
    }

    // Validate data object size
    const dataSize = JSON.stringify(data).length;
    if (dataSize > MAX_DATA_SIZE) {
      res.status(400).json({
        ok: false,
        error: `Progress data exceeds maximum size of ${MAX_DATA_SIZE} bytes`,
      });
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

    // Validate userId parameter
    if (!userId || userId.length > MAX_USER_ID_LENGTH) {
      res.status(400).json({
        ok: false,
        error: "Invalid userId parameter",
      });
      return;
    }

    const { type } = req.query as { type?: string };

    // Validate type if provided
    if (type && type.length > MAX_PROGRESS_TYPE_LENGTH) {
      res.status(400).json({
        ok: false,
        error: "Invalid type parameter",
      });
      return;
    }

    const validation = validateRequest(getProgressSchema, { type });
    if (!validation.success) {
      res.status(400).json({ ok: false, error: validation.error });
      return;
    }

    const rows = getUserProgress(userId, validation.data.type);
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
