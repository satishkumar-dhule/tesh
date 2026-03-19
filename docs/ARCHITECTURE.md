# DevPrep Technical Architecture Report

**Date**: 2026-03-19  
**Architect**: Tech Architecture Agent  
**Status**: Complete

---

## Executive Summary

This document describes the final database architecture for DevPrep, a static GitHub Pages deployment for interview preparation. After evaluating PostgreSQL/Drizzle vs SQLite, **SQLite is the production database** with client-side localStorage for the frontend.

---

## Database Architecture Decision (BUG-012)

### Current State (RESOLVED)

| Component | Technology | Location | Status |
|-----------|------------|----------|--------|
| `lib/db` | Drizzle ORM + PostgreSQL | `lib/db/` | **DEPRECATED** |
| `artifacts/api-server` | SQLite (better-sqlite3) | `artifacts/api-server/src/db/` | **ACTIVE** |

### Resolution: SQLite Standardization

**Decision**: SQLite is the production database for DevPrep.

**Rationale**:
1. SQLite requires no database server (simpler deployment)
2. The API server already uses SQLite effectively
3. GitHub Pages deployment cannot run a database server
4. Content is generated locally and committed to git
5. PostgreSQL via `lib/db` is a future migration target, not current need

### Documentation

- `lib/db/DEPRECATED.md` - Explains deprecation status
- `docs/database/README.md` - Complete database documentation
- `docs/database/CLIENT_STORAGE.md` - Frontend storage patterns

---

## Database Schema

### Location
`artifacts/api-server/src/db/sqlite.ts`

### Tables

#### `generated_content`
AI-generated interview prep content.

| Column | Type | Description |
|--------|------|-------------|
| `id` | TEXT (PK) | Unique content ID |
| `channel_id` | TEXT | Study channel |
| `content_type` | TEXT | Type: question, flashcard, exam, voice, coding |
| `data` | TEXT | JSON content blob |
| `created_at` | INTEGER | Unix timestamp |

**Indexes**: `idx_type`, `idx_channel`, `idx_type_channel`, `idx_created_at`

#### `user_progress`
User study progress tracking.

| Column | Type | Description |
|--------|------|-------------|
| `id` | TEXT (PK) | Progress record ID |
| `user_id` | TEXT | User identifier |
| `progress_type` | TEXT | Type: flashcard, coding, exam, voice, qa |
| `data` | TEXT | JSON progress data |
| `created_at` | INTEGER | Creation timestamp |
| `updated_at` | INTEGER | Last update timestamp |

**Indexes**: `idx_progress_user`, `idx_progress_type`, `idx_progress_updated`

### TTL Policy

| Content Type | Retention |
|--------------|-----------|
| generated_content | 90 days |
| user_progress | 180 days |

Cleanup: `scripts/cleanup-db.ts`

---

## Data Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                     GitHub Repository                           │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────────┐     ┌──────────────┐     ┌──────────────┐    │
│  │ opencode-ai  │────▶│ generate-    │────▶│   SQLite     │    │
│  │ prompts      │     │ content.mjs  │     │ devprep.db  │    │
│  └──────────────┘     └──────────────┘     └──────────────┘    │
│                                                     │           │
│  ┌─────────────────────────────────────────────┐    │           │
│  │ GitHub Actions (workflows/generate-content) │────┘           │
│  └─────────────────────────────────────────────┘              │
│                              │                                 │
│                              ▼                                 │
│  ┌─────────────────────────────────────────────┐              │
│  │ GitHub Pages (Static Site)                  │              │
│  │ artifacts/devprep/src                       │              │
│  └─────────────────────────────────────────────┘              │
└─────────────────────────────────────────────────────────────────┘
```

---

## Client-Side Storage (localStorage)

For the static GitHub Pages frontend:

| Key | Type | TTL | Purpose |
|-----|------|-----|---------|
| `devprep:generated-content` | JSON | 2 min | API response cache |
| `devprep:progress` | JSON | Permanent | User study progress |
| `devprep:channelId` | String | Permanent | Active channel |
| `devprep:selectedIds` | JSON | Permanent | Onboarding selection |
| `devprep:theme` | String | Permanent | UI theme |
| `devprep:userId` | String | Permanent | Anonymous user ID |

See: `docs/database/CLIENT_STORAGE.md`

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/content` | List all content grouped by type |
| GET | `/api/content/:type` | List content by type |
| GET | `/api/content/stats` | Get content statistics |
| POST | `/api/progress` | Save user progress |
| GET | `/api/progress/:userId` | Get user progress |
| GET | `/api/healthz` | Health check |

---

## Migration System

For schema updates, use the migration script:

```bash
# Apply pending migrations
pnpm --filter @workspace/scripts db:migrate

# Check current status
pnpm --filter @workspace/scripts db:status

# Cleanup old records
pnpm --filter @workspace/scripts db:cleanup
```

Location: `scripts/migrate.ts`

---

## GitHub Actions

| Workflow | Schedule | Purpose |
|----------|----------|---------|
| `generate-content.yml` | Weekly (manual) | Generate new AI content |
| `cleanup` | Monthly | Remove old records |

Location: `.github/workflows/generate-content.yml`

---

## Future Considerations

### PostgreSQL Migration (When Needed)

If DevPrep scales beyond single-server:

1. Migrate `lib/db` from deprecated to active
2. Update `drizzle.config.ts` dialect to postgresql
3. Use `drizzle-kit push` for schema sync
4. Update API server to use `@workspace/db` instead of raw SQLite

### IndexedDB (Offline Support)

For PWA offline capability:

- Move content cache from localStorage to IndexedDB
- Enable background sync
- Store larger datasets (50MB+ vs 5MB localStorage limit)

---

## Summary of Changes

| Area | Change |
|------|--------|
| `lib/db` | Marked as DEPRECATED, added DEPRECATED.md |
| `artifacts/api-server/src/db/sqlite.ts` | Enhanced with TTL/cleanup, documented schema |
| `scripts/migrate.ts` | Created migration system |
| `scripts/cleanup-db.ts` | Created cleanup script |
| `docs/database/` | Created comprehensive documentation |
| `.github/workflows/generate-content.yml` | Created CI/CD workflow |

---

## Related Documentation

- [Database README](./database/README.md)
- [Client Storage](./database/CLIENT_STORAGE.md)
- [lib/db Deprecation](./lib/db/DEPRECATED.md)
