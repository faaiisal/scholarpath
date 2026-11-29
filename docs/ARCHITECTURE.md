# ScholarPath Architecture

**Today the app is one Next.js process that reads and writes JSON files. The target is a Next.js UI, an Express API, MongoDB, and Better Auth.** This document shows both and the boundary between them.

## Current

```
Browser
  └─ Next.js 16 (App Router, React 19)
       ├─ Pages (client components, fetch)
       ├─ Route handlers  /api/*   ← the backend today
       └─ lib/repo.ts → lib/storage.ts → apps/web/data/*.json
```

No authentication, no database, no session. Personal scans sit in `apps/web/app/images/`.

## Target

```
Browser
  └─ Next.js (UI only)
       └─ rewrites /api/* → ScholarPath-Server
ScholarPath-Server (Express, TypeScript)
  ├─ Better Auth      (sessions, cookies)
  ├─ Routes → Controllers → Services
  ├─ Zod validation   (shared schemas package)
  ├─ Mongoose         → MongoDB
  └─ Private file storage (outside repo) ← metadata in MongoDB
```

Next.js proxies `/api` so the browser sees one origin and cookies stay first-party. Shared Zod schemas live in a workspace package used by both sides.

## Responsibility split

Next.js: rendering, routing, layout, client state.
Express: all data access, authorization, validation, file access, audit logging.
MongoDB: records and file metadata.
Private storage: the file bytes, never served directly.

## Decision needed

Keep the API in Next.js route handlers (simpler, one deploy), or move it to `ScholarPath-Server` (matches the stated stack, more to run). This audit recommends Express. The choice changes Phase 2 in the roadmap.

## Open items to verify

Better Auth's Express integration against the installed version. The `/api` rewrite and cookie domain setup for the chosen deploy target. Both: **Needs Verification**.
