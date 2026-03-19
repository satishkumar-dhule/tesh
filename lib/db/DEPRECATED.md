# @workspace/db - DEPRECATED

## Status: Deprecated (March 2026)

This package was originally scaffolded for PostgreSQL/Drizzle ORM but has been **superseded by SQLite** in `artifacts/api-server/src/db/sqlite.ts`.

### Why Deprecated?

| Aspect | @workspace/db | artifacts/api-server/db |
|--------|---------------|-------------------------|
| Engine | PostgreSQL | SQLite (better-sqlite3) |
| Setup | Requires DATABASE_URL | File-based, zero-config |
| Use | Never integrated | Active production use |
| Migration | Ready (Drizzle Kit) | Simple schema versioning |

### Future Migration Path

If DevPrep scales beyond single-server deployment, consider migrating back to `@workspace/db`:

1. The schema in `src/schema/index.ts` matches the SQLite schema
2. Update `drizzle.config.ts` to use SQLite for development parity
3. Use `drizzle-kit push` to sync schema changes
4. Swap connection in `src/index.ts` from pg Pool to Turso/libSQL

### Current Architecture

```
Static Site Deployment (GitHub Pages)
    └── Frontend (artifacts/devprep)
            └── Client-side localStorage
                    └── API Server (artifacts/api-server)
                            └── SQLite (data/devprep.db)
```

### Actions Required

- [ ] Remove `@workspace/db` from `pnpm-workspace.yaml` when PostgreSQL is needed
- [ ] Keep schema definition as reference for future migration
- [ ] Archive or delete when migration is complete

### References

- SQLite Database: `/home/runner/workspace/artifacts/api-server/src/db/sqlite.ts`
- Content Generation: `/home/runner/workspace/content-gen/generate-content.mjs`
- Database Documentation: `/home/runner/workspace/docs/database/`
