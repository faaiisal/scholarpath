# ScholarPath Web (`scholarpath-web`)

ScholarPath web app — all scholarships in one place, starting with Erasmus Mundus 2027.

Next.js App Router + TypeScript single-applicant desk: programmes, deadlines (Asia/Dhaka +
official timezone), documents, profile/match, checklist, sources/audit.

## Setup

```bash
npm install          # from repo root, or from apps/web
cp .env.example .env.local
npm run dev          # from apps/web, or npm run dev from root
```

Open http://localhost:3000. Data is stored locally in `data/` (JSON, git-ignored).
Seed is created automatically on first load; or `POST /api/seed`.

## Scripts

- `npm run dev` — dev server
- `npm run build` — production build
- `npm run start` — serve production build
- `npm run lint` — eslint
- `npm run typecheck` — TypeScript (`tsc --noEmit`)
- `npm test` — vitest (`vitest run`)

## App map

- `/` — Dashboard (`app/page.tsx`): profile summary, document/programme counts, nearest deadlines
- `/programmes`, `/programmes/[id]` — programme leads, deadlines, official links
- `/profile` — degrees, courses, match/eligibility/scholarship-competitiveness
- `/checklist` — application checklist
- `/sources` — sources & audit trail
- `/api/*` — `profile`, `programmes`, `applications`, `documents`, `courses`, `audit`,
  `seed`, `import`, `export`
- `lib/` — `seed.ts` (initial Erasmus Mundus 2027 programmes), `repo.ts`, `storage.ts`,
  `schemas.ts` (zod), `match.ts`, `time.ts`, `types.ts`
- `data/` — local JSON store (`profile.json`, `programmes.json`, `applications.json`,
  `documents.json`, `courses_import.json`) — ignored by git
- `app/images/` — personal PDFs/images — ignored by git, never commit

## Env

See `.env.example`:

- `MONGODB_URI=` — optional; app falls back to local `data/` JSON if unset
  (models not wired in MVP; local storage is source of truth)
- `MONGODB_DB=scholarpath`
- `APP_ACCESS_TOKEN=` — single-user local mode; do not expose publicly without auth

## Notes

- Programme deadlines are user-supplied and must be verified against official pages.
- 162 local credits are not automatically ECTS.
- If you renamed folders (`MundusPath` → `ScholarPath`), delete stale build output:
  `rm -rf .next .turbo` in `apps/web` (and root `.turbo`), then rebuild.
