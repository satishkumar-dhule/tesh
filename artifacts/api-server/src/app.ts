import express, { type Express, type Request, type Response, type NextFunction } from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import router from "./routes";
import {
  correlationIdMiddleware,
  requestLoggingMiddleware,
  createMetricsRouter,
  getHealthCheckResult,
} from "./middleware";

// Environment-based configuration
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);
const ENVIRONMENT = process.env.NODE_ENV || "development";

// Custom error class for API errors
export class ApiError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public code?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

// =============================================================================
// SECURITY MIDDLEWARE
// =============================================================================

// 1. Helmet - Set security-related HTTP headers
const helmetMiddleware = helmet({
  frameguard: { action: "deny" },
  noSniff: true,
  hsts: ENVIRONMENT === "production" ? {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true,
  } : false,
  xssFilter: true,
  ieNoOpen: true,
  dnsPrefetchControl: { allow: false },
  hidePoweredBy: true,
});

// 2. CORS - Whitelist allowed origins from environment variable
const corsOptions: cors.CorsOptions = {
  origin: ALLOWED_ORIGINS.length > 0
    ? (origin, callback) => {
        if (!origin) {
          return callback(null, true);
        }
        if (ALLOWED_ORIGINS.includes(origin)) {
          return callback(null, true);
        }
        if (ENVIRONMENT === "development") {
          console.warn(`[Security] Blocked CORS request from origin: ${origin}`);
        }
        return callback(new Error("Not allowed by CORS"));
      }
    : false,
  methods: ["GET", "POST", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Correlation-Id", "X-Request-Id"],
  credentials: true,
  maxAge: 86400,
};

// 3. Rate Limiting - Protect against brute force and DoS attacks
const globalRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, error: "Too many requests, please try again later." },
  skip: (req: Request) => ENVIRONMENT === "development" && req.path === "/health",
});

const apiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, error: "API rate limit exceeded, please try again later." },
});

// 4. Payload size limits
const PAYLOAD_SIZE_LIMIT = "100kb";

// =============================================================================
// ERROR HANDLING
// =============================================================================

// Global error handler middleware
function globalErrorHandler(
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  console.error(`[ERROR] ${req.method} ${req.path}:`, err);

  if (err instanceof ApiError) {
    res.status(err.statusCode).json({
      ok: false,
      error: err.message,
      code: err.code,
    });
    return;
  }

  // Handle JSON parsing errors
  if (err instanceof SyntaxError && "body" in err) {
    res.status(400).json({
      ok: false,
      error: "Invalid JSON in request body",
      code: "INVALID_JSON",
    });
    return;
  }

  // Default to 500 for unknown errors
  res.status(500).json({
    ok: false,
    error: "Internal server error",
    code: "INTERNAL_ERROR",
  });
}

// Not found handler
function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    ok: false,
    error: `Route ${req.method} ${req.path} not found`,
    code: "NOT_FOUND",
  });
}

// =============================================================================
// EXPRESS APP SETUP
// =============================================================================

const app: Express = express();

// Apply security middleware in order
app.use(helmetMiddleware);
app.use(cors(corsOptions));
app.use(globalRateLimiter);

// Parse JSON with size limit
app.use(express.json({ limit: PAYLOAD_SIZE_LIMIT }));
app.use(express.urlencoded({ extended: true, limit: PAYLOAD_SIZE_LIMIT }));

// Apply rate limiting to all /api routes
app.use("/api", apiRateLimiter);

// =============================================================================
// OBSERVABILITY MIDDLEWARE
// =============================================================================

// Add correlation ID tracking (must be early in the chain)
app.use(correlationIdMiddleware);

// Request logging with timing
app.use(requestLoggingMiddleware);

// =============================================================================
// HEALTH ENDPOINTS
// =============================================================================

// Basic health check (unprotected for load balancers)
app.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: Date.now() });
});

// Detailed health check
app.get("/api/health", (_req, res) => {
  const health = getHealthCheckResult();
  const statusCode = health.status === "error" ? 503 : health.status === "degraded" ? 200 : 200;
  res.status(statusCode).json(health);
});

// Mount routes
app.use("/api", router);

// Mount metrics routes
app.use("/api", createMetricsRouter());

// =============================================================================
// ERROR HANDLING (after routes)
// =============================================================================

app.use(notFoundHandler);
app.use(globalErrorHandler);

export default app;
