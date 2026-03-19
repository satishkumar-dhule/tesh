/**
 * API Server Middleware Index
 * 
 * Exports all middleware for the API server including:
 * - Observability middleware
 * - Security middleware
 * - Performance middleware
 */

export {
  metricsCollector,
  correlationIdMiddleware,
  requestLoggingMiddleware,
  errorTrackingMiddleware,
  slowQueryLoggingMiddleware,
  logAuthEvent,
  getHealthCheckResult,
  createMetricsRouter,
  type RequestMetrics,
  type SlowQueryThreshold,
  type HealthCheckResult,
} from "./observability";
