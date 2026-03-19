# @workspace/api-client-react

**This package is INCOMPLETE and not currently used by the application.**

## Current State

This package provides React Query hooks generated from the OpenAPI spec using Orval. Currently, it only includes:

- `useHealthCheck()` / `healthCheck()` - Health check endpoint only

## Why It's Not Used

The main application (`artifacts/devprep`) uses direct `fetch()` calls to the API instead of this generated client because:

1. **Incomplete API Coverage**: The generated client only has the health check endpoint. The content and search endpoints that the app uses are not generated yet.

2. **Direct API URLs**: The app uses hardcoded paths like `/api/content` and `/api/search` directly with fetch.

## Available Generated Code

```typescript
// src/generated/api.ts
export const healthCheck = async (): Promise<HealthStatus> => { ... }
export const useHealthCheck = (): UseQueryResult<HealthStatus> => { ... }
```

## What's Missing

To fully utilize this package, the following endpoints need to be added to the OpenAPI spec (`lib/api-spec/openapi.yaml`):

1. `GET /api/content` - Fetch generated content
2. `GET /api/search` - Search content
3. `POST /api/progress` - Save user progress
4. `GET /api/progress` - Load user progress

## Migration Path

Once the OpenAPI spec includes all endpoints, regenerate the client:

```bash
cd lib/api-spec
npx orval --config orval.config.ts
```

Then replace direct fetch calls in the app with the generated hooks:

```typescript
// Before (current)
const response = await fetch('/api/content');
const data = await response.json();

// After (when complete)
const { data } = useContent(); // React Query hook
```

## Alternative

For static GitHub Pages hosting without a backend, consider:

1. Bundling static content with the app
2. Using a headless CMS or CDN for dynamic content
3. Client-side only with no server dependency
