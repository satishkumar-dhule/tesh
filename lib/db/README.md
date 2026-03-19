# @workspace/db - DEPRECATED

**This package is DEPRECATED and should not be used in new code.**

## Why This Package Exists

This package was originally created to provide database utilities using PostgreSQL with Drizzle ORM. It contains:

- PostgreSQL connection pooling via `pg` (node-postgres)
- Drizzle schema for `generated_content` table
- Database URL configuration via environment variables

## Current State

The main API server (`artifacts/api-server`) does NOT use this package. Instead, it uses:

- **better-sqlite3** for SQLite database
- Raw SQL queries (no ORM)
- Database located at `data/devprep.db`

The schema is duplicated between this package and the api-server's `sqlite.ts` file:

| Package | Database | ORM | Schema |
|---------|----------|-----|--------|
| `lib/db` | PostgreSQL | Drizzle | PostgreSQL |
| `api-server/src/db/sqlite.ts` | SQLite | None | better-sqlite3 |

## Why This is a Problem

1. **Schema Duplication**: The same `generated_content` table is defined twice with slightly different implementations
2. **Unused Code**: `lib/db` is listed as a dependency of `api-server` but is never imported
3. **Configuration Complexity**: `drizzle.config.ts` requires `DATABASE_URL` environment variable that isn't used

## Migration Path

For static GitHub Pages hosting, the SQLite approach is preferred because:

1. **Single-file database**: No server provisioning required
2. **Embedded storage**: Data lives alongside the app
3. **Simpler deployment**: Just copy the database file

If you need to consolidate:

1. Remove `lib/db` from the workspace
2. Update `artifacts/api-server/package.json` to remove the `@workspace/db` dependency
3. Keep the schema in `artifacts/api-server/src/db/sqlite.ts`

## Deprecated Files

- `src/index.ts` - PostgreSQL/Drizzle setup (unused)
- `src/schema/index.ts` - Drizzle schema (duplicated in api-server)
- `drizzle.config.ts` - Requires DATABASE_URL (unused)

## Status

This package is kept for historical reference only. Do not add new dependencies on this package.
