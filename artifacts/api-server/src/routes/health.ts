import { Router, type IRouter } from "express";
import { getDb } from "../db/sqlite.js";
import { getHealthCheckResult } from "../middleware";

const router: IRouter = Router();

interface HealthCheckResponse {
  status: "ok" | "degraded" | "error";
  timestamp: string;
  version: string;
  checks?: {
    database?: {
      status: "ok" | "error";
      latency?: number;
      error?: string;
    };
  };
}

/**
 * Health check endpoint with database connectivity verification.
 * GET /api/healthz
 * 
 * DEPRECATED: Use /api/health for comprehensive health checks
 */
router.get("/healthz", (_req, res) => {
  const response: HealthCheckResponse = {
    status: "ok",
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version || "1.0.0",
    checks: {},
  };

  // Check database connectivity
  const dbCheckStart = Date.now();
  try {
    const db = getDb();
    // Perform a simple query to verify database is accessible
    db.prepare("SELECT 1").get();
    
    response.checks!.database = {
      status: "ok",
      latency: Date.now() - dbCheckStart,
    };
  } catch (error) {
    response.status = "degraded";
    response.checks!.database = {
      status: "error",
      error: error instanceof Error ? error.message : "Unknown database error",
    };
  }

  // Return appropriate status code based on health
  const statusCode = response.status === "error" ? 503 : 200;
  res.status(statusCode).json(response);
});

/**
 * Liveness probe - just checks if server is running
 * GET /api/livez
 * 
 * Kubernetes uses this to determine if the pod should be restarted.
 */
router.get("/livez", (_req, res) => {
  res.json({ 
    status: "ok", 
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

/**
 * Readiness probe - checks if server is ready to accept traffic
 * GET /api/readyz
 * 
 * Kubernetes uses this to determine if the pod should receive traffic.
 */
router.get("/readyz", (_req, res) => {
  try {
    const db = getDb();
    db.prepare("SELECT 1").get();
    res.json({ 
      status: "ready", 
      timestamp: new Date().toISOString(),
      checks: {
        database: "ok",
      },
    });
  } catch {
    res.status(503).json({ 
      status: "not_ready", 
      timestamp: new Date().toISOString(),
      reason: "Database not available",
      checks: {
        database: "error",
      },
    });
  }
});

/**
 * Comprehensive health check with all dependency checks
 * GET /api/health
 * 
 * Returns detailed health information including:
 * - Memory usage
 * - Uptime
 * - Request metrics
 * - Error rates
 */
router.get("/health", (_req, res) => {
  const dbCheckStart = Date.now();
  let dbStatus: "ok" | "error" = "ok";
  let dbError: string | undefined;

  try {
    const db = getDb();
    db.prepare("SELECT 1").get();
  } catch (error) {
    dbStatus = "error";
    dbError = error instanceof Error ? error.message : "Unknown database error";
  }

  const additionalChecks = [
    {
      name: "database",
      status: dbStatus,
      latency: Date.now() - dbCheckStart,
      message: dbError,
    },
  ];

  const health = getHealthCheckResult(additionalChecks);
  const statusCode = health.status === "error" ? 503 : 200;
  res.status(statusCode).json(health);
});

export default router;
