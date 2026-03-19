# DevPrep Technical Architecture Report

**Date**: 2026-03-19  
**Architect**: Tech Architecture Agent  
**Status**: Complete

---

## BUG-012: Database Schema Mismatch (PostgreSQL vs SQLite)

### Current State

| Component              | Technology                           | Location                       |
| ---------------------- | ------------------------------------ | ------------------------------ |
| `lib/db`               | Drizzle ORM + PostgreSQL (pg driver) | `lib/db/src/`                  |
| `artifacts/api-server` | Raw SQLite (better-sqlite3)          | `artifacts/api-server/src/db/` |

**Details:**

- `lib/db/src/index.ts` imports `drizzle-orm/node-postgres` and `pg`, expects `DATABASE_URL`
- `lib/db/drizzle.config.ts` sets `dialect: "postgresql"` and requires `DATABASE_URL`
- `lib/db/src/schema/index.ts` is empty (template comments only)
- `artifacts/api-server/src/db/sqlite.ts` uses `better-sqlite3` with raw SQL
- The `generated_content` table in SQLite stores JSON blobs with indexes on `content_type` and `channel_id`

### Root Cause

The `lib/db` package was scaffolded for PostgreSQL but the API server was implemented with SQLite for simplicity. The two are not connected.

### Recommended Solution: **Standardize on SQLite for Local Development, Document Migration Path**

**Rationale:**

1. SQLite is simpler for local development (no database server needed)
2. The current API server already uses SQLite effectively
3. For production scaling, PostgreSQL via `lib/db` is the right choice
4. Migrating the API server to use `lib/db` (PostgreSQL) is non-trivial and not urgent

**Decision:** Keep SQLite in `artifacts/api-server`, complete `lib/db` schema as a **future migration target**, and add documentation.

### Implementation Steps

1. **Document the dual-database architecture** in `ARCHITECTURE.md`:

   ```
   - Local development: SQLite via `artifacts/api-server/src/db/sqlite.ts`
   - Production: PostgreSQL via `lib/db` (TODO: migrate when scaling)
   ```

2. **Complete `lib/db/src/schema/index.ts`** as the target schema (not active):

   ```typescript
   // lib/db/src/schema/index.ts
   import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";

   export const generatedContentTable = sqliteTable(
     "generated_content",
     {
       id: text("id").primaryKey(),
       channelId: text("channel_id").notNull(),
       contentType: text("content_type").notNull(),
       data: text("data").notNull(), // JSON string
       createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
     },
     (table) => ({
       typeIdx: index("idx_type").on(table.contentType),
       channelIdx: index("idx_channel").on(table.channelId),
       typeChannelIdx: index("idx_type_channel").on(
         table.contentType,
         table.channelId,
       ),
     }),
   );

   export type GeneratedContent = typeof generatedContentTable.$inferSelect;
   export type InsertGeneratedContent =
     typeof generatedContentTable.$inferInsert;
   ```

3. **Add SQLite schema to `lib/db`** for Drizzle-to-SQLite development:

   ```typescript
   // lib/db/src/schema/sqlite.ts
   import { defineTable } from "drizzle-orm/sqlite-driver";
   // Same schema as above but using drizzle-orm/sqlite-core
   ```

4. **Add a `DATABASE_URL` check** in `artifacts/api-server` to support PostgreSQL when ready:
   ```typescript
   // artifacts/api-server/src/db/index.ts
   const USE_SQLITE = !process.env.DATABASE_URL;
   // If DATABASE_URL present, use @workspace/db (PostgreSQL)
   // Otherwise fallback to SQLite
   ```

---

## BUG-013: API Spec Missing (Orval Can't Generate)

### Current State

- `lib/api-spec/openapi.yaml` exists but is **incomplete**
- Only documents `/healthz` endpoint
- **Missing endpoints** (from `artifacts/api-server/src/routes/content.ts`):
  - `GET /content` - List all content
  - `GET /content/:type` - List content by type (optional `channelId` query param)
  - `GET /content/stats` - Get content statistics

### Recommended Solution: **Complete the OpenAPI Spec**

The Orval config and Zod generation are correctly set up. Only the spec needs completion.

### Implementation Steps

1. **Update `lib/api-spec/openapi.yaml`** with all endpoints:

```yaml
openapi: 3.1.0
info:
  title: Api
  version: 0.1.0
  description: DevPrep API specification
servers:
  - url: /api
    description: Base API path
tags:
  - name: health
    description: Health operations
  - name: content
    description: Generated content operations

paths:
  /healthz:
    get:
      operationId: healthCheck
      tags: [health]
      summary: Health check
      responses:
        "200":
          description: Healthy
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/HealthStatus"

  /content:
    get:
      operationId: getContent
      tags: [content]
      summary: List all generated content
      description: Returns all generated content grouped by type
      responses:
        "200":
          description: Success
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/ContentListResponse"
        "500":
          description: Server error
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/ErrorResponse"

  /content/{type}:
    get:
      operationId: getContentByType
      tags: [content]
      summary: List content by type
      parameters:
        - name: type
          in: path
          required: true
          schema:
            type: string
          description: Content type (e.g., "flashcards", "quiz")
        - name: channelId
          in: query
          required: false
          schema:
            type: string
          description: Filter by channel ID
      responses:
        "200":
          description: Success
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/ContentByTypeResponse"
        "500":
          description: Server error
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/ErrorResponse"

  /content/stats:
    get:
      operationId: getContentStats
      tags: [content]
      summary: Get content statistics
      responses:
        "200":
          description: Success
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/StatsResponse"
        "500":
          description: Server error
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/ErrorResponse"

components:
  schemas:
    HealthStatus:
      type: object
      properties:
        status:
          type: string
      required: [status]

    ContentListResponse:
      type: object
      properties:
        ok:
          type: boolean
        data:
          type: object
          additionalProperties:
            type: array
            items: {}
        total:
          type: integer
      required: [ok, data, total]

    ContentByTypeResponse:
      type: object
      properties:
        ok:
          type: boolean
        data:
          type: array
          items: {}
        total:
          type: integer
      required: [ok, data, total]

    StatsResponse:
      type: object
      properties:
        ok:
          type: boolean
        stats:
          type: array
          items:
            type: object
            properties:
              content_type:
                type: string
              channel_id:
                type: string
              count:
                type: integer
      required: [ok, stats]

    ErrorResponse:
      type: object
      properties:
        ok:
          type: boolean
        error:
          type: string
      required: [ok, error]
```

2. **Regenerate the API client**:

   ```bash
   cd lib/api-spec && npx orval --config orval.config.ts
   ```

3. **Update `lib/api-zod/src/generated/types/index.ts`** to export new types.

---

## BUG-018: No Offline Support / PWA

### Current State

- No `manifest.json` exists
- No service worker registered
- No PWA tooling configured (no `vite-plugin-pwa`)

### Recommended Solution: **Implement Minimal PWA with Workbox**

**Strategy:**

- Use `vite-plugin-pwa` for easy PWA integration
- Cache-first strategy for static assets
- Network-first for API calls (with fallback to cached data)
- App shell architecture for offline UI

### Implementation Plan

#### Step 1: Install Dependencies

```bash
npm install -D vite-plugin-pwa workbox-window
```

#### Step 2: Create `public/manifest.json`

```json
{
  "name": "DevPrep",
  "short_name": "DevPrep",
  "description": "Tech Interview Preparation App",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#ffffff",
  "theme_color": "#2563eb",
  "icons": [
    {
      "src": "/icon-192.png",
      "sizes": "192x192",
      "type": "image/png"
    },
    {
      "src": "/icon-512.png",
      "sizes": "512x512",
      "type": "image/png"
    }
  ]
}
```

#### Step 3: Update `vite.config.ts`

```typescript
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "prompt",
      includeAssets: ["favicon.ico", "icon-192.png", "icon-512.png"],
      manifest: false, // Use our custom manifest.json in public/
      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: "CacheFirst",
            options: {
              cacheName: "google-fonts-cache",
              expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: /\/api\/.*/i,
            handler: "NetworkFirst",
            options: {
              cacheName: "api-cache",
              expiration: { maxEntries: 50, maxAgeSeconds: 60 * 60 * 24 },
              networkTimeoutSeconds: 10,
            },
          },
        ],
      },
    }),
  ],
});
```

#### Step 4: Create Offline Fallback Component

```tsx
// src/components/OfflineBanner.tsx
import { useRegisterSW } from "virtual:pwa-register";

export function OfflineBanner() {
  const { offlineReady, needRefresh, updateServiceWorker } = useRegisterSW();

  if (!offlineReady && !needRefresh) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 bg-yellow-100 border border-yellow-400 p-4 rounded shadow-lg">
      <p className="font-medium">
        {offlineReady ? "App ready for offline use" : "New version available"}
      </p>
      <div className="mt-2 flex gap-2">
        {needRefresh && (
          <button onClick={() => updateServiceWorker()} className="btn-primary">
            Reload
          </button>
        )}
      </div>
    </div>
  );
}
```

#### Step 5: Add Icon Placeholders

Create placeholder icons in `public/`:

- `icon-192.png` (192x192)
- `icon-512.png` (512x512)

#### Step 6: Update `index.html`

```html
<link rel="manifest" href="/manifest.json" />
<meta name="theme-color" content="#2563eb" />
```

### Caching Strategy Summary

| Resource Type           | Strategy                | Rationale                               |
| ----------------------- | ----------------------- | --------------------------------------- |
| Static assets (JS, CSS) | CacheFirst              | Rarely change, fast reload              |
| HTML pages              | NetworkFirst            | Always get latest shell                 |
| API calls               | NetworkFirst + fallback | Keep data fresh, show cached on failure |
| Fonts                   | CacheFirst + long TTL   | External resource, cache aggressively   |

### Optional Enhancements (Future)

1. Background sync for content generation
2. IndexedDB for offline content storage
3. Push notifications for study reminders

---

## Summary

| Bug     | Status      | Action Required                              |
| ------- | ----------- | -------------------------------------------- |
| BUG-012 | Documented  | Update BUG_TRACKER.md, add architecture docs |
| BUG-013 | Can Fix Now | Complete openapi.yaml, run Orval             |
| BUG-018 | Planned     | Implement PWA per steps above                |

---

## Files to Create/Modify

### New Files

- `docs/ARCHITECTURE.md` - Database architecture decision
- `public/manifest.json` - PWA manifest
- `public/icon-192.png` - PWA icon
- `public/icon-512.png` - PWA icon
- `src/components/OfflineBanner.tsx` - Offline UI

### Files to Modify

- `lib/api-spec/openapi.yaml` - Add content endpoints
- `lib/db/src/schema/index.ts` - Complete schema
- `vite.config.ts` - Add PWA plugin
- `index.html` - Add manifest link
- `BUG_TRACKER.md` - Update with decisions
