/**
 * API Server Observability Middleware
 *
 * Features:
 * - Request/response logging with correlation IDs
 * - Request latency tracking
 * - Error rate monitoring
 * - Slow query detection
 * - Health check enhancements
 */

import { randomUUID } from "crypto";
import {
  Router,
  type IRouter,
  type Request,
  type Response,
  type NextFunction,
} from "express";
import os from "os";

// =============================================================================
// TYPES
// =============================================================================

export interface RequestMetrics {
  method: string;
  path: string;
  statusCode: number;
  durationMs: number;
  timestamp: string;
  correlationId: string;
  userAgent?: string;
  ip?: string;
  userId?: string;
}

export interface SlowQueryThreshold {
  threshold: number;
  includeStack?: boolean;
}

// =============================================================================
// LOGGER (Local implementation for API server)
// =============================================================================

enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
}

const LOG_LEVEL_NAMES: Record<LogLevel, string> = {
  [LogLevel.DEBUG]: "DEBUG",
  [LogLevel.INFO]: "INFO",
  [LogLevel.WARN]: "WARN",
  [LogLevel.ERROR]: "ERROR",
};

class ApiLogger {
  private source: string;
  private minLevel: LogLevel;

  constructor(source: string = "api", minLevel: LogLevel = LogLevel.INFO) {
    this.source = source;
    this.minLevel = minLevel;
  }

  private shouldLog(level: LogLevel): boolean {
    return level >= this.minLevel;
  }

  private log(
    level: LogLevel,
    message: string,
    context?: Record<string, unknown>,
    correlationId?: string,
  ): void {
    if (!this.shouldLog(level)) return;

    const timestamp = new Date().toISOString();
    const parts = [
      `[${timestamp}]`,
      `[${LOG_LEVEL_NAMES[level]}]`,
      `[${this.source}]`,
    ];

    if (correlationId) {
      parts.push(`[${correlationId}]`);
    }

    parts.push(message);

    const output = parts.join(" ");
    const logFn =
      level >= LogLevel.ERROR
        ? console.error.bind(console)
        : level >= LogLevel.WARN
          ? console.warn.bind(console)
          : level >= LogLevel.INFO
            ? console.info.bind(console)
            : console.debug.bind(console);

    logFn(output, context || "");
  }

  debug(message: string, context?: Record<string, unknown>): void {
    this.log(LogLevel.DEBUG, message, context);
  }

  info(message: string, context?: Record<string, unknown>): void {
    this.log(LogLevel.INFO, message, context);
  }

  warn(message: string, context?: Record<string, unknown>): void {
    this.log(LogLevel.WARN, message, context);
  }

  error(
    message: string,
    context?: Record<string, unknown>,
    error?: Error,
  ): void {
    if (error) {
      this.log(LogLevel.ERROR, `${message}: ${error.message}`, {
        ...context,
        stack: error.stack,
      });
    } else {
      this.log(LogLevel.ERROR, message, context);
    }
  }
}

const apiLogger = new ApiLogger("api");
const dbLogger = new ApiLogger("database");
const correlatedLogger = new ApiLogger("api");

// =============================================================================
// LOG SLOW OPERATION
// =============================================================================

function logSlowOperation(
  operation: string,
  thresholdMs: number,
  actualMs: number,
  context?: Record<string, unknown>,
): void {
  dbLogger.warn(`Slow operation detected: ${operation}`, {
    ...context,
    thresholdMs,
    actualMs,
    slowdownMs: actualMs - thresholdMs,
    slowdownPercent: Math.round((actualMs / thresholdMs - 1) * 100),
  });
}

// =============================================================================
// METRICS COLLECTOR
// =============================================================================

class MetricsCollector {
  private requestMetrics: RequestMetrics[] = [];
  private errorMetrics: Array<{
    timestamp: string;
    correlationId: string;
    path: string;
    error: string;
    stack?: string;
  }> = [];
  private readonly maxMetricsHistory = 10000;
  private readonly maxErrorHistory = 1000;

  // Server start time for uptime calculation
  private readonly startTime = Date.now();

  // Track metrics by endpoint pattern (e.g., "/api/content/:type")
  private endpointMetrics = new Map<
    string,
    {
      count: number;
      totalDuration: number;
      errors: number;
      lastAccessed: string;
    }
  >();

  addRequestMetric(metric: RequestMetrics): void {
    this.requestMetrics.push(metric);
    if (this.requestMetrics.length > this.maxMetricsHistory) {
      this.requestMetrics.shift();
    }

    // Update endpoint metrics
    const pattern = this.normalizePath(metric.path);
    const existing = this.endpointMetrics.get(pattern) || {
      count: 0,
      totalDuration: 0,
      errors: 0,
      lastAccessed: "",
    };
    existing.count++;
    existing.totalDuration += metric.durationMs;
    if (metric.statusCode >= 400) {
      existing.errors++;
    }
    existing.lastAccessed = metric.timestamp;
    this.endpointMetrics.set(pattern, existing);
  }

  addErrorMetric(correlationId: string, path: string, error: Error): void {
    this.errorMetrics.push({
      timestamp: new Date().toISOString(),
      correlationId,
      path,
      error: error.message,
      stack: error.stack,
    });
    if (this.errorMetrics.length > this.maxErrorHistory) {
      this.errorMetrics.shift();
    }
  }

  getRequestMetrics(count: number = 100): RequestMetrics[] {
    return this.requestMetrics.slice(-count);
  }

  getErrorMetrics(count: number = 100): typeof this.errorMetrics {
    return this.errorMetrics.slice(-count);
  }

  getEndpointMetrics(): Record<
    string,
    {
      count: number;
      totalDuration: number;
      errors: number;
      lastAccessed: string;
      avgDuration: number;
    }
  > {
    const result: Record<
      string,
      {
        count: number;
        totalDuration: number;
        errors: number;
        lastAccessed: string;
        avgDuration: number;
      }
    > = {};
    for (const [path, metrics] of this.endpointMetrics) {
      result[path] = {
        ...metrics,
        avgDuration:
          metrics.count > 0
            ? Math.round((metrics.totalDuration / metrics.count) * 100) / 100
            : 0,
      };
    }
    return result;
  }

  getAggregatedMetrics(): {
    totalRequests: number;
    totalErrors: number;
    errorRate: number;
    avgResponseTime: number;
    requestsPerMinute: number;
    uptime: number;
  } {
    const now = Date.now();
    const uptimeSeconds = (now - this.startTime) / 1000;
    const uptimeMinutes = uptimeSeconds / 60;

    const totalRequests = this.requestMetrics.length;
    const totalErrors = this.errorMetrics.length;
    const totalDuration = this.requestMetrics.reduce(
      (sum, m) => sum + m.durationMs,
      0,
    );

    // Calculate requests per minute over the last minute
    const oneMinuteAgo = new Date(now - 60000).toISOString();
    const recentRequests = this.requestMetrics.filter(
      (m) => m.timestamp > oneMinuteAgo,
    );

    return {
      totalRequests,
      totalErrors,
      errorRate:
        totalRequests > 0
          ? Math.round((totalErrors / totalRequests) * 10000) / 100
          : 0,
      avgResponseTime:
        totalRequests > 0
          ? Math.round((totalDuration / totalRequests) * 100) / 100
          : 0,
      requestsPerMinute:
        uptimeMinutes > 0
          ? Math.round((recentRequests.length / uptimeMinutes) * 10) / 10
          : recentRequests.length,
      uptime: Math.round(uptimeSeconds),
    };
  }

  private normalizePath(path: string): string {
    // Replace UUIDs and numeric IDs with placeholders
    return path
      .replace(
        /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi,
        ":id",
      )
      .replace(/\/\d+/g, "/:id");
  }

  reset(): void {
    this.requestMetrics.length = 0;
    this.errorMetrics.length = 0;
    this.endpointMetrics.clear();
  }
}

// Singleton metrics collector
export const metricsCollector = new MetricsCollector();

// =============================================================================
// CORRELATION ID MIDDLEWARE
// =============================================================================

export function correlationIdMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  // Get or create correlation ID
  const correlationId =
    (req.headers["x-correlation-id"] as string) ||
    (req.headers["x-request-id"] as string) ||
    randomUUID();

  // Attach to request and response
  (req as Request & { correlationId: string }).correlationId = correlationId;
  res.setHeader("X-Correlation-Id", correlationId);
  res.setHeader("X-Request-Id", correlationId);

  next();
}

// =============================================================================
// REQUEST LOGGING MIDDLEWARE
// =============================================================================

export function requestLoggingMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const startTime = process.hrtime.bigint();
  const correlationId =
    (req as Request & { correlationId?: string }).correlationId || randomUUID();

  // Capture request body size (without reading it)
  const requestSize = parseInt(req.headers["content-length"] || "0", 10);

  // Store original end function
  const originalEnd = res.end;

  // Override end to capture response
  res.end = function (
    chunk?: unknown,
    encoding?: BufferEncoding | (() => void),
    callback?: () => void,
  ): Response {
    const durationMs = Number(process.hrtime.bigint() - startTime) / 1_000_000;

    // Log the request
    const logData = {
      method: req.method,
      path: req.originalUrl || req.url,
      statusCode: res.statusCode,
      durationMs,
      correlationId,
      userAgent: req.headers["user-agent"],
      ip: req.ip || req.socket.remoteAddress,
      requestSize,
    };

    // Check for slow requests (threshold: 1 second)
    if (durationMs > 1000) {
      logSlowOperation(
        `${req.method} ${req.originalUrl || req.url}`,
        1000,
        durationMs,
        { correlationId },
      );
    }

    // Log the request
    const logMessage = `${req.method} ${req.originalUrl || req.url} ${res.statusCode}`;
    const logFn =
      res.statusCode >= 500
        ? apiLogger.error.bind(apiLogger)
        : res.statusCode >= 400
          ? apiLogger.warn.bind(apiLogger)
          : apiLogger.info.bind(apiLogger);
    logFn(logMessage, {
      durationMs: Math.round(durationMs * 100) / 100,
      correlationId,
      ip: logData.ip,
    });

    // Record metrics
    metricsCollector.addRequestMetric({
      method: req.method,
      path: req.originalUrl || req.url,
      statusCode: res.statusCode,
      durationMs,
      timestamp: new Date().toISOString(),
      correlationId,
      userAgent: req.headers["user-agent"],
      ip: req.ip,
    });

    // Call original end
    if (typeof encoding === "function") {
      return originalEnd.call(this, chunk, encoding);
    }
    return originalEnd.call(this, chunk, encoding, callback);
  } as typeof res.end;

  next();
}

// =============================================================================
// ERROR TRACKING MIDDLEWARE
// =============================================================================

export function errorTrackingMiddleware(
  err: Error,
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  const correlationId =
    (req as Request & { correlationId?: string }).correlationId || "unknown";

  // Log the error with full details
  apiLogger.error(
    `Unhandled error in ${req.method} ${req.path}`,
    {
      errorName: err.name,
      errorMessage: err.message,
      stack: err.stack,
      query: req.query,
      params: req.params,
    },
    err,
  );

  // Record error metric
  metricsCollector.addErrorMetric(correlationId, req.path, err);

  // Don't call next with error - pass to error handler
  next(err);
}

// =============================================================================
// SLOW QUERY LOGGING MIDDLEWARE
// =============================================================================

export function slowQueryLoggingMiddleware(
  threshold: SlowQueryThreshold = { threshold: 100 },
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const startTime = process.hrtime.bigint();

    // Store original json function
    const originalJson = res.json.bind(res);

    res.json = function (body: unknown): Response {
      const durationMs =
        Number(process.hrtime.bigint() - startTime) / 1_000_000;

      if (durationMs > threshold.threshold) {
        logSlowOperation(
          `Response to ${req.method} ${req.path}`,
          threshold.threshold,
          durationMs,
          {
            correlationId: (req as Request & { correlationId?: string })
              .correlationId,
            responseSize: JSON.stringify(body).length,
          },
        );
      }

      return originalJson(body);
    };

    next();
  };
}

// =============================================================================
// AUTHENTICATION EVENT LOGGING
// =============================================================================

export function logAuthEvent(
  event:
    | "login"
    | "logout"
    | "failed_login"
    | "token_refresh"
    | "session_expired",
  userId?: string,
  details?: Record<string, unknown>,
): void {
  const logFn =
    event.includes("failed") || event === "session_expired"
      ? apiLogger.warn.bind(apiLogger)
      : apiLogger.info.bind(apiLogger);

  logFn(`Authentication event: ${event}`, {
    event,
    userId: userId || "anonymous",
    timestamp: new Date().toISOString(),
    ...details,
  });
}

// =============================================================================
// HEALTH CHECK ENHANCEMENTS
// =============================================================================

export interface HealthCheckResult {
  status: "ok" | "degraded" | "error";
  timestamp: string;
  version: string;
  uptime: number;
  checks: {
    memory: {
      status: "ok" | "degraded" | "error";
      used: number;
      total: number;
      percentage: number;
    };
    database?: {
      status: "ok" | "error";
      latency?: number;
      error?: string;
    };
    dependencies: Array<{
      name: string;
      status: "ok" | "degraded" | "error";
      latency?: number;
      message?: string;
    }>;
  };
  metrics?: {
    totalRequests: number;
    totalErrors: number;
    errorRate: number;
    avgResponseTime: number;
    requestsPerMinute: number;
  };
}

export function getHealthCheckResult(
  additionalChecks: Array<{
    name: string;
    status: "ok" | "degraded" | "error";
    latency?: number;
    message?: string;
  }> = [],
): HealthCheckResult {
  const memUsage = process.memoryUsage();
  const totalMem = memUsage.heapTotal;
  const usedMem = memUsage.heapUsed;
  const memPercentage = Math.round((usedMem / totalMem) * 100);

  // Determine memory status
  let memStatus: HealthCheckResult["checks"]["memory"]["status"] = "ok";
  if (memPercentage > 90) {
    memStatus = "error";
  } else if (memPercentage > 75) {
    memStatus = "degraded";
  }

  const aggregatedMetrics = metricsCollector.getAggregatedMetrics();

  return {
    status: memStatus === "error" ? "error" : "ok",
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version || "1.0.0",
    uptime: aggregatedMetrics.uptime,
    checks: {
      memory: {
        status: memStatus,
        used: Math.round(usedMem / 1024 / 1024), // MB
        total: Math.round(totalMem / 1024 / 1024), // MB
        percentage: memPercentage,
      },
      dependencies: additionalChecks,
    },
    metrics: aggregatedMetrics,
  };
}

// =============================================================================
// METRICS ROUTES
// =============================================================================

export function createMetricsRouter(): IRouter {
  const router = Router();

  // GET /api/metrics - Prometheus-compatible metrics
  router.get("/metrics", (_req, res) => {
    const aggregated = metricsCollector.getAggregatedMetrics();
    const endpointMetrics = metricsCollector.getEndpointMetrics();

    // Format as Prometheus text exposition format
    const lines: string[] = [
      `# HELP devprep_http_requests_total Total number of HTTP requests`,
      `# TYPE devprep_http_requests_total counter`,
      `devprep_http_requests_total ${aggregated.totalRequests}`,
      ``,
      `# HELP devprep_http_errors_total Total number of HTTP errors`,
      `# TYPE devprep_http_errors_total counter`,
      `devprep_http_errors_total ${aggregated.totalErrors}`,
      ``,
      `# HELP devprep_http_request_duration_seconds_avg Average HTTP request duration in seconds`,
      `# TYPE devprep_http_request_duration_seconds_avg gauge`,
      `devprep_http_request_duration_seconds_avg ${aggregated.avgResponseTime / 1000}`,
      ``,
      `# HELP devprep_uptime_seconds Server uptime in seconds`,
      `# TYPE devprep_uptime_seconds counter`,
      `devprep_uptime_seconds ${aggregated.uptime}`,
    ];

    // Add per-endpoint metrics
    for (const [path, metrics] of Object.entries(endpointMetrics)) {
      const pathLabel = path.replace(/[.:]/g, "_");
      lines.push(
        `# HELP devprep_endpoint_requests_total Requests per endpoint`,
        `# TYPE devprep_endpoint_requests_total counter`,
        `devprep_endpoint_requests_total{path="${pathLabel}"} ${metrics.count}`,
        ``,
        `# HELP devprep_endpoint_errors_total Errors per endpoint`,
        `# TYPE devprep_endpoint_errors_total counter`,
        `devprep_endpoint_errors_total{path="${pathLabel}"} ${metrics.errors}`,
        ``,
        `# HELP devprep_endpoint_duration_seconds_avg Average duration per endpoint`,
        `# TYPE devprep_endpoint_duration_seconds_avg gauge`,
        `devprep_endpoint_duration_seconds_avg{path="${pathLabel}"} ${metrics.avgDuration / 1000}`,
      );
    }

    // Memory metrics
    const memUsage = process.memoryUsage();
    lines.push(
      ``,
      `# HELP process_memory_heap_used_bytes Process heap memory used`,
      `# TYPE process_memory_heap_used_bytes gauge`,
      `process_memory_heap_used_bytes ${memUsage.heapUsed}`,
      ``,
      `# HELP process_memory_heap_total_bytes Process heap memory total`,
      `# TYPE process_memory_heap_total_bytes gauge`,
      `process_memory_heap_total_bytes ${memUsage.heapTotal}`,
      ``,
      `# HELP process_memory_rss_bytes Process resident set size`,
      `# TYPE process_memory_rss_bytes gauge`,
      `process_memory_rss_bytes ${memUsage.rss}`,
    );

    // System metrics
    const cpuUsage = os.cpus();
    lines.push(
      ``,
      `# HELP system_cpu_cores Number of CPU cores`,
      `# TYPE system_cpu_cores gauge`,
      `system_cpu_cores ${cpuUsage.length}`,
    );

    res.set("Content-Type", "text/plain; charset=utf-8");
    res.send(lines.join("\n"));
  });

  // GET /api/metrics/json - JSON metrics for debugging
  router.get("/metrics/json", (_req, res) => {
    const aggregated = metricsCollector.getAggregatedMetrics();
    const endpointMetrics = metricsCollector.getEndpointMetrics();
    const recentErrors = metricsCollector.getErrorMetrics(50);

    const memUsage = process.memoryUsage();

    res.json({
      timestamp: new Date().toISOString(),
      server: {
        uptime: aggregated.uptime,
        uptimeHuman: formatUptime(aggregated.uptime),
        version: process.env.npm_package_version || "1.0.0",
        nodeVersion: process.version,
      },
      requests: {
        total: aggregated.totalRequests,
        perMinute: aggregated.requestsPerMinute,
        avgDuration: aggregated.avgResponseTime,
      },
      errors: {
        total: aggregated.totalErrors,
        rate: aggregated.errorRate,
        recent: recentErrors,
      },
      endpoints: endpointMetrics,
      memory: {
        heapUsed: memUsage.heapUsed,
        heapTotal: memUsage.heapTotal,
        rss: memUsage.rss,
        external: memUsage.external,
      },
      system: {
        cpuCores: os.cpus().length,
        loadAverage: os.loadavg(),
        freeMemory: os.freemem(),
        totalMemory: os.totalmem(),
      },
    });
  });

  // GET /api/metrics/errors - Recent errors for debugging
  router.get("/metrics/errors", (_req, res) => {
    const count = parseInt((_req.query.count as string) || "100", 10);
    const errors = metricsCollector.getErrorMetrics(count);
    res.json({ errors });
  });

  return router;
}

// Helper to format uptime
function formatUptime(seconds: number): string {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  const parts: string[] = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);
  parts.push(`${secs}s`);

  return parts.join(" ");
}

// =============================================================================
// EXPORTS (already exported inline above)
// =============================================================================
