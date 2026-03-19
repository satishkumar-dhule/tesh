# DevPrep Observability Implementation

## Overview

This document describes the comprehensive logging and monitoring implementation for the DevPrep application, designed for GitHub Pages static hosting context with a separate API server.

## Architecture

```
┌────────────────────────────────────────────────────────────────────────┐
│                           DevPrep Frontend                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌─────────────┐  │
│  │ ErrorBoundary│  │useMonitoring │  │useAnalytics  │  │ErrorReporter│  │
│  │  (React)     │  │(Core Web     │  │(User行为)    │  │(Sentry)     │  │
│  │              │  │ Vitals)      │  │              │  │             │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  └─────────────┘  │
└────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                          DevPrep API Server                            │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │                     Express Middleware Stack                      │  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐               │  │
│  │  │CorrelationId│  │RequestLogger│  │ErrorTracker │               │  │
│  │  │Middleware   │  │Middleware   │  │Middleware    │               │  │
│  │  └─────────────┘  └─────────────┘  └─────────────┘               │  │
│  └──────────────────────────────────────────────────────────────────┘  │
│                                    │                                    │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐                  │
│  │MetricsCollector│ │HealthCheck   │  │Database      │                  │
│  │              │  │Enhanced      │  │Logger        │                  │
│  └──────────────┘  └──────────────┘  └──────────────┘                  │
└────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                         Monitoring Stack                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐                  │
│  │ Prometheus  │  │  Grafana     │  │ Alertmanager  │                  │
│  │ (Scrape)     │  │ (Dashboard)  │  │ (Notifications)│                  │
│  └──────────────┘  └──────────────┘  └──────────────┘                  │
└────────────────────────────────────────────────────────────────────────┘
```

## Components

### 1. Structured Logging (`lib/shared/src/logger.ts`)

**Features:**
- Multiple log levels (DEBUG, INFO, WARN, ERROR)
- Correlation ID tracking for request tracing
- Structured JSON output for production
- Human-readable output for development
- Performance tracking helpers
- Log history buffer

**Usage:**
```typescript
import { createLogger, correlatedLogger, logSlowOperation } from "@workspace/shared";

// Create a logger for a specific module
const logger = createLogger("myModule");

// Basic logging
logger.debug("Debug message", { key: "value" });
logger.info("Info message", { userId: "123" });
logger.warn("Warning message");
logger.error("Error occurred", { error: err }, err);

// Performance tracking
const result = logger.trackDuration("expensiveOperation", () => {
  return computeExpensiveResult();
});

// Async performance tracking
const data = await logger.trackDurationAsync("databaseQuery", async () => {
  return await db.query();
});

// Correlation tracking
const correlationId = correlatedLogger.createCorrelationId();
correlatedLogger.infoWithCorrelation("Request processed", correlationId, { userId: "123" });
```

### 2. API Server Observability (`artifacts/api-server/src/middleware/observability.ts`)

**Middleware Components:**
- **Correlation ID Middleware**: Adds unique ID to each request
- **Request Logging Middleware**: Logs all requests with timing
- **Error Tracking Middleware**: Captures and logs unhandled errors
- **Slow Query Logging**: Detects and logs slow operations

**Metrics Collected:**
- Request count and rate
- Response latency (avg, p50, p95, p99)
- Error count and rate
- Memory usage
- CPU usage
- Endpoint-specific metrics

**Usage:**
```typescript
import {
  correlationIdMiddleware,
  requestLoggingMiddleware,
  createMetricsRouter,
  getHealthCheckResult,
} from "./middleware";

// Add to Express app
app.use(correlationIdMiddleware);
app.use(requestLoggingMiddleware);
app.use("/api", createMetricsRouter());

// Enhanced health check
app.get("/api/health", (req, res) => {
  const health = getHealthCheckResult();
  res.json(health);
});
```

### 3. Frontend Monitoring (`artifacts/devprep/src/hooks/useMonitoring.ts`)

**Features:**
- Console error interception
- Unhandled promise rejection tracking
- Core Web Vitals tracking (LCP, FID, CLS)
- Navigation tracking
- API failure tracking with retry
- Feature flag usage tracking

**Usage:**
```typescript
import { useMonitoring } from "@/hooks/useMonitoring";

function MyComponent() {
  const {
    errors,
    metrics,
    navigationEvents,
    apiFailures,
    trackFeatureFlag,
    withRetry,
  } = useMonitoring({
    enableErrorTracking: true,
    enablePerformanceMetrics: true,
    enableNavigationTracking: true,
  });

  // Track feature flag usage
  useEffect(() => {
    trackFeatureFlag("new_feature", isEnabled, "experiment");
  }, [isEnabled]);

  // Retry-enabled API call
  const fetchData = async () => {
    return withRetry(
      () => fetch("/api/data").then(r => r.json()),
      { maxRetries: 3, url: "/api/data", method: "GET" }
    );
  };

  return <div>{/* ... */}</div>;
}
```

### 4. Error Boundary (`artifacts/devprep/src/components/ErrorBoundary.tsx`)

**Features:**
- Catches React render errors
- User-friendly error messages
- Error ID generation for support
- Custom error handling callback
- Error tracking integration

**Usage:**
```typescript
import { ErrorBoundary, withErrorBoundary } from "@/components/ErrorBoundary";

// Wrap component
<ErrorBoundary
  componentName="MyComponent"
  onError={(error, info) => {
    console.error("Error in MyComponent:", error);
  }}
>
  <MyComponent />
</ErrorBoundary>

// HOC wrapper
const SafeMyComponent = withErrorBoundary(MyComponent, {
  componentName: "MyComponent",
  onError: (error, info) => {/* ... */}
});
```

### 5. Client-Side Error Reporting (`artifacts/devprep/src/hooks/useErrorReporting.ts`)

**Features:**
- Integration with Sentry (optional)
- User context tracking
- Custom tags and metadata
- Error deduplication
- Development-friendly console output

**Usage:**
```typescript
import { useErrorReporting } from "@/hooks/useErrorReporting";

// In your app initialization
function App() {
  const { reportError, setUser, addTag } = useErrorReporting({
    sentryDsn: import.meta.env.VITE_SENTRY_DSN,
    release: "1.0.0",
    environment: import.meta.env.MODE,
  });

  // Set user when authenticated
  useEffect(() => {
    if (user) {
      setUser(user.id, user.email);
      addTag("tier", user.tier);
    }
  }, [user]);

  return <ErrorBoundary>{/* ... */}</ErrorBoundary>;
}
```

## API Endpoints

### Health Checks
| Endpoint | Description |
|----------|-------------|
| `GET /health` | Basic health check (for load balancers) |
| `GET /api/health` | Comprehensive health with metrics |
| `GET /api/livez` | Kubernetes liveness probe |
| `GET /api/readyz` | Kubernetes readiness probe |

### Metrics
| Endpoint | Description |
|----------|-------------|
| `GET /api/metrics` | Prometheus-compatible metrics |
| `GET /api/metrics/json` | JSON metrics for debugging |
| `GET /api/metrics/errors` | Recent error list |

### Example Responses

**Health Check:**
```json
{
  "status": "ok",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "version": "1.0.0",
  "uptime": 86400,
  "checks": {
    "memory": {
      "status": "ok",
      "used": 50,
      "total": 128,
      "percentage": 39
    },
    "dependencies": [
      { "name": "database", "status": "ok", "latency": 2 }
    ]
  },
  "metrics": {
    "totalRequests": 10000,
    "totalErrors": 5,
    "errorRate": 0.05,
    "avgResponseTime": 45,
    "requestsPerMinute": 120
  }
}
```

**Prometheus Metrics:**
```
# HELP devprep_http_requests_total Total number of HTTP requests
# TYPE devprep_http_requests_total counter
devprep_http_requests_total 10000

# HELP devprep_http_errors_total Total number of HTTP errors
# TYPE devprep_http_errors_total counter
devprep_http_errors_total 5

# HELP devprep_http_request_duration_seconds_avg Average HTTP request duration
# TYPE devprep_http_request_duration_seconds_avg gauge
devprep_http_request_duration_seconds_avg 0.045
```

## Grafana Dashboard

Import `.config/monitoring/grafana-dashboard.json` into Grafana.

**Dashboard Panels:**
1. **Request Rate** - Requests per second over time
2. **Response Latency** - p50, p95, p99 latency
3. **Error Rate** - Percentage of errors
4. **Memory Usage** - Heap used/total/RSS
5. **Server Uptime** - Current uptime
6. **Requests by Endpoint** - Pie chart
7. **Errors by Endpoint** - Error rate per endpoint

## Prometheus Alerts

Import `.config/monitoring/prometheus-alerts.yaml` into Prometheus.

**Alert Rules:**
| Alert | Condition | Severity |
|-------|-----------|----------|
| `DevPrepHighErrorRate` | >5% errors for 5m | warning |
| `DevPrepCriticalErrorRate` | >20% errors for 2m | critical |
| `DevPrepSlowResponseTime` | p95 >2s for 5m | warning |
| `DevPrepVerySlowResponseTime` | p99 >5s for 3m | critical |
| `DevPrepHighMemoryUsage` | >85% heap for 10m | warning |
| `DevPrepCriticalMemoryUsage` | >95% heap for 5m | critical |
| `DevPrepAPIDown` | 0 requests for 5m | critical |
| `DevPrepLatencySpike` | p95 3x average for 5m | warning |

## SLOs

| SLO | Target | Alert Threshold |
|-----|--------|-----------------|
| Availability | 99.9% | >0.1% error rate |
| Latency (p95) | <500ms | >500ms |
| Latency (p99) | <1s | >1s |
| Error Rate | <1% | >1% |

## Setup Instructions

### 1. Local Development
```bash
# Start API server
cd artifacts/api-server
pnpm dev

# Metrics available at
curl http://localhost:3000/api/metrics
curl http://localhost:3000/api/health
```

### 2. Docker Compose
Add monitoring services to `docker-compose.yml`:
```yaml
prometheus:
  image: prom/prometheus:latest
  volumes:
    - ./.config/monitoring:/etc/prometheus
  ports:
    - "9090:9090"

grafana:
  image: grafana/grafana:latest
  ports:
    - "3001:3000"
  environment:
    - GF_SECURITY_ADMIN_PASSWORD=admin
```

### 3. Kubernetes
Use the monitoring configuration with Kubernetes pod annotations:
```yaml
annotations:
  prometheus.io/scrape: "true"
  prometheus.io/port: "3000"
  prometheus.io/path: "/api/metrics"
```

## External Services (Optional)

For GitHub Pages deployment without self-hosted monitoring:

### Sentry (Error Tracking)
```bash
npm install @sentry/browser
```
Set `VITE_SENTRY_DSN` environment variable.

### LogRocket (Session Replay)
```bash
npm install logrocket
```
Set `VITE_LOGROCKET_ID` environment variable.

### Plausible (Analytics)
Add to HTML head:
```html
<script defer data-domain="your-domain.com" src="https://plausible.io/js/script.js"></script>
```

## Troubleshooting

### Common Issues

1. **No metrics in Prometheus**
   - Check `/api/metrics` is accessible
   - Verify Prometheus target status
   - Check firewall rules

2. **High memory alerts**
   - Review `/api/metrics/json` for details
   - Check for memory leaks in code
   - Consider horizontal scaling

3. **Latency spikes**
   - Check database query times
   - Review slow query logs
   - Add caching where appropriate

4. **Frontend errors not tracked**
   - Verify Sentry/LogRocket DSN
   - Check browser console for errors
   - Verify ErrorBoundary is wrapping app

## Log Format

**Development (Human-readable):**
```
[2024-01-01T00:00:00.000Z] [INFO] [api] [correlation-id] Request completed (+125ms)
```

**Production (JSON):**
```json
{
  "timestamp": "2024-01-01T00:00:00.000Z",
  "level": "INFO",
  "levelValue": 1,
  "message": "Request completed",
  "source": "api",
  "correlationId": "abc-123",
  "durationMs": 125,
  "context": {
    "method": "GET",
    "path": "/api/health",
    "statusCode": 200
  }
}
```

## Performance Considerations

- Log level filtering prevents unnecessary I/O
- Metrics use efficient data structures
- Error reporting is async and non-blocking
- Correlation IDs enable log aggregation without parsing

## Security Notes

- Remove stack traces in production responses
- Sanitize user data before logging
- Use correlation IDs, not user IDs, in public logs
- Rotate sensitive context in memory after use
