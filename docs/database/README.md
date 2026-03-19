# DevPrep Database Architecture

**Last Updated**: 2026-03-19  
**Status**: Single SQLite Database (Production Ready)

---

## Overview

DevPrep uses a **single SQLite database** for content storage, deployed as part of the API server. For static GitHub Pages deployment, the frontend uses client-side localStorage for user preferences and caching.

```
┌─────────────────────────────────────────────────────────────────┐
│                        GitHub Pages                             │
│                   (Static Site: devprep.app)                   │
├─────────────────────────────────────────────────────────────────┤
│  Frontend (artifacts/devprep)                                   │
│  ├── Bundled static assets                                       │
│  ├── Client-side localStorage (preferences, progress)           │
│  └── Fetches content from API server                             │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                  API Server (artifacts/api-server)              │
│  ├── Express.js REST API                                         │
│  ├── better-sqlite3 driver                                       │
│  └── data/devprep.db (SQLite)                                   │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                     Content Generation                          │
│              (content-gen/generate-content.mjs)                 │
│  └── Populates SQLite via opencode-ai                           │
└─────────────────────────────────────────────────────────────────┘
```

---

## Database Location

| Environment | Path |
|-------------|------|
| Development | `data/devprep.db` |
| Production  | `/var/data/devprep.db` (configurable via `DB_PATH` env) |

---

## Schema

### Table: `generated_content`

Stores AI-generated interview preparation content.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | TEXT | PRIMARY KEY | Unique content ID (UUID) |
| `channel_id` | TEXT | NOT NULL | Study channel (e.g., "javascript", "react") |
| `content_type` | TEXT | NOT NULL | Type: "question", "flashcard", "exam", "voice", "coding" |
| `data` | TEXT | NOT NULL | JSON blob with content structure |
| `created_at` | INTEGER | DEFAULT (strftime) | Unix timestamp |

### Indexes

| Index Name | Columns | Purpose |
|------------|---------|---------|
| `idx_type` | `content_type` | Filter by content type |
| `idx_channel` | `channel_id` | Filter by channel |
| `idx_type_channel` | `content_type, channel_id` | Compound queries |
| `idx_created_at` | `created_at` | TTL cleanup, sorting |

### Table: `user_progress`

Tracks user study progress and results.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | TEXT | PRIMARY KEY | Progress record ID (UUID) |
| `user_id` | TEXT | NOT NULL | User identifier |
| `progress_type` | TEXT | NOT NULL | Type: "flashcard", "coding", "exam", "voice", "qa" |
| `data` | TEXT | NOT NULL | JSON with progress details |
| `created_at` | INTEGER | DEFAULT (strftime) | Creation timestamp |
| `updated_at` | INTEGER | DEFAULT (strftime) | Last update timestamp |

### Indexes

| Index Name | Columns | Purpose |
|------------|---------|---------|
| `idx_progress_user` | `user_id` | Get user's all progress |
| `idx_progress_type` | `progress_type` | Get all records of a type |
| `idx_progress_updated` | `updated_at` | TTL cleanup |

---

## TTL / Cleanup Strategy

Old records are automatically cleaned up based on `created_at` timestamps.

### Retention Policy

| Content Type | Retention | Rationale |
|--------------|-----------|-----------|
| `generated_content` | 90 days | Keep study content fresh |
| `user_progress` | 180 days | Track long-term learning |

### Cleanup Implementation

Located in `scripts/cleanup-db.ts`:

```typescript
// Runs via cron or CI/CD
import { cleanupOldRecords } from './scripts/cleanup-db';

cleanupOldRecords({
  contentMaxAge: 90 * 24 * 60 * 60 * 1000, // 90 days
  progressMaxAge: 180 * 24 * 60 * 60 * 1000, // 180 days
});
```

---

## Migrations

Since this is a simple SQLite app, we use **schema versioning** instead of full migration frameworks.

### Version File Location

`data/schema_version` stores current schema version.

### Running Migrations

```bash
# Apply any pending migrations
pnpm db:migrate

# Reset database (WARNING: destroys all data)
pnpm db:reset

# Generate new migration
pnpm db:generate "add_user_tags_table"
```

### Migration Script Location

`scripts/migrate.ts` handles version tracking and schema updates.

---

## Client-Side Storage

The frontend uses `localStorage` for:

| Key | Type | TTL | Purpose |
|-----|------|-----|---------|
| `devprep:generated-content` | JSON | 2 minutes | API response cache |
| `devprep:progress` | JSON | Permanent | User study progress |
| `devprep:channelId` | String | Permanent | Selected study channel |
| `devprep:selectedIds` | JSON | Permanent | Onboarding selections |
| `devprep:theme` | String | Permanent | UI theme preference |
| `devprep:userId` | String | Permanent | Anonymous user ID |

### Size Limits

| Storage | Limit | Strategy |
|---------|-------|----------|
| Total localStorage | 5MB | Monitor via `navigator.storage.estimate()` |
| Content cache | 500KB | LRU eviction when exceeded |
| Progress data | 100KB | Periodic cleanup of old entries |

### Cleanup Strategy

```typescript
// Run on app initialization
function cleanupLocalStorage() {
  const MAX_SIZE = 4 * 1024 * 1024; // 4MB (80% of 5MB)
  
  // Remove expired content cache
  const contentRaw = localStorage.getItem('devprep:generated-content');
  if (contentRaw) {
    const { ts, data } = JSON.parse(contentRaw);
    if (Date.now() - ts > 2 * 60 * 1000) {
      localStorage.removeItem('devprep:generated-content');
    }
  }
  
  // Check total size
  let totalSize = 0;
  for (const key in localStorage) {
    if (localStorage.hasOwnProperty(key)) {
      totalSize += localStorage[key].length * 2; // UTF-16
    }
  }
  
  if (totalSize > MAX_SIZE) {
    // Remove oldest non-essential items
    localStorage.removeItem('devprep:generated-content');
  }
}
```

---

## GitHub Actions Integration

The database is tracked in Git and updated via:

1. **Content Generation Workflow** (`.github/workflows/generate-content.yml`)
   - Runs on schedule or manual trigger
   - Generates new content via opencode-ai
   - Updates `data/devprep.db`
   - Commits changes to repo

2. **Database Tracking**
   ```yaml
   - name: Commit database changes
     run: |
       git add data/devprep.db
       git diff --cached --stat
       git commit -m "chore: update content database"
   ```

### Git LFS Recommendation

For large databases, track the SQLite file with Git LFS:

```bash
git lfs install
git lfs track "*.db"
```

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/content` | List all content grouped by type |
| GET | `/api/content/:type` | List content by type (optional `?channelId=`) |
| GET | `/api/content/stats` | Get content statistics |
| POST | `/api/progress` | Save user progress |
| GET | `/api/progress/:userId` | Get user's progress |
| GET | `/api/healthz` | Health check |

---

## Troubleshooting

### Database Locked Error

SQLite uses WAL mode. If you see "database is locked":

1. Check for unclosed database connections
2. Ensure no long-running transactions
3. Restart the API server

### Schema Mismatch

If you see unexpected errors after schema changes:

```bash
# Verify schema version
cat data/schema_version

# Reset to clean state
rm data/devprep.db
pnpm db:migrate
```

### Content Not Appearing

1. Verify database has data: `sqlite3 data/devprep.db "SELECT COUNT(*) FROM generated_content;"`
2. Check API server is running
3. Clear localStorage cache: `localStorage.removeItem('devprep:generated-content')`

---

## Related Documentation

- [Architecture Overview](../ARCHITECTURE.md)
- [Content Generation](../content-gen/README.md)
- [API Server](../artifacts/api-server/README.md)
- [Frontend Storage](./CLIENT_STORAGE.md)
