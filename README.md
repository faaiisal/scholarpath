# ScholarPath

All scholarships in one place — starting with Erasmus Mundus 2027. And After All selected scholarships and guideline are follow. 

ScholarPath is a Turborepo monorepo (Next.js App Router + TypeScript + shadcn/ui) for tracking
scholarship programmes, deadlines, documents, eligibility and applications as a single applicant desk.

## Repos / folders

- `ScholarPath/` — this monorepo (web app + shared packages). Root package name: `scholarpath`.
  - `apps/web` (`scholarpath-web`) — the Next.js app: Dashboard, Programmes, Profile & Match,
    Checklist, Sources & Audit. Local JSON storage in `apps/web/data/` with REST APIs under
    `app/api/` (`profile`, `programmes`, `applications`, `documents`, `courses`, `audit`, `seed`, `import`, `export`).
  - `packages/ui` — shared shadcn/ui components.
  - `packages/eslint-config`, `packages/typescript-config` — shared configs.
- `ScholarPath-Server/` (sibling folder) — reserved for a future standalone backend
  (e.g. Express + MongoDB). Currently a placeholder; the web app runs standalone with local
  JSON files (MongoDB optional via `MONGODB_URI`). See `ScholarPath-Server/README.md`.

## Quick start

```bash
cd ScholarPath
npm install
cp apps/web/.env.example apps/web/.env.local
npm run dev
```

Open http://localhost:3000. Seed data is created automatically on first load (or `POST /api/seed`).

## Scripts (run from repo root)

- `npm run dev` — dev all workspaces (turbo)
- `npm run build` — build all
- `npm run lint` — lint all
- `npm run typecheck` — `tsc --noEmit` all
- `npm run test --workspace=scholarpath-web` — vitest (or `npm test -w apps/web`)

Web-only (from `apps/web`):

- `npm run dev`, `npm run build`, `npm run start`, `npm run lint`, `npm run typecheck`, `npm test`

## Branding notes

- User-facing app name: **ScholarPath**. Tagline: “All scholarships in one place”.
- The dashboard subtitle keeps the current focus: “Erasmus Mundus 2027 Application Desk”.
- Real programme names containing “Erasmus Mundus Joint Master” (e.g. CyberSure, IMLEX, IPCVai
  in `apps/web/lib/seed.ts`) are official programme titles and are intentionally kept.
- DB name in `.env.example` is `scholarpath`. Old names (`MundusPath`, `erasmus_desk`,
  `Erasmu-Mundus-EP-Project/MundusPath` build paths) are retired — if you see them in
  `.next/` output, delete `.next/` + `.turbo/` and rebuild.

## Notes

- Single-user local mode. Data lives in git-ignored `apps/web/data/*.json`. Personal PDFs in
  `apps/web/app/images/` are git-ignored — do not commit them.
- Programme deadlines are user-supplied and must be verified against official pages.
- 162 local credits are not automatically ECTS.
- Do not expose publicly without authentication.
