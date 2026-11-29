# ScholarPath

All scholarships in one place, starting with Erasmus Mundus 2027.

ScholarPath is a Turborepo monorepo for tracking scholarship programmes, deadlines, documents, eligibility and applications as a single applicant desk.

## Structure

- `apps/web` (`scholarpath-web`): Next.js App Router frontend. Owns pages, UI, and the existing `app/api/*` routes that still serve local JSON data.
- `apps/server` (`scholarpath-api`): Express backend. Owns the health endpoint now, and MongoDB connection lifecycle. Business routes move here in later phases.
- `packages/ui`: shared shadcn/ui components and global styles.
- `packages/contracts`: shared Zod schemas and API types. No business logic.
- `packages/eslint-config`, `packages/typescript-config`: shared lint and TypeScript config.
- `docs/`: architecture, roadmap, audit and progress notes.

## Quick start

```bash
npm install
cp apps/web/.env.example apps/web/.env.local
cp apps/server/.env.example apps/server/.env
# edit apps/server/.env and set MONGODB_URI
npm run dev
```

- Frontend: http://localhost:3000
- API health: http://localhost:4000/api/health

## Scripts (from the repo root)

- `npm run dev`: starts both apps through Turborepo
- `npm run build`: builds both apps
- `npm run lint`: lints every workspace
- `npm run typecheck`: type-checks every workspace
- `npm run test`: runs every workspace's tests

Run one workspace only:

- `npm run dev --workspace=scholarpath-web`
- `npm run dev --workspace=scholarpath-api`
- `npm test --workspace=scholarpath-api`

## Environment

Each app has its own env file. Never put secrets in the frontend.

- Frontend, `apps/web/.env.local`: see `apps/web/.env.example`. Only `NEXT_PUBLIC_*` values reach the browser.
- Backend, `apps/server/.env`: see `apps/server/.env.example`. Holds the database URI and auth secret.

Real `.env` and `.env.local` files are git-ignored. The `.env.example` files are tracked.

## Data

Local JSON files in `apps/web/data/` are the current source of truth for the existing app. They are git-ignored. Personal documents in `apps/web/app/images/` are git-ignored and must never be committed.

## Notes

- Programme deadlines are user-supplied and must be verified against official pages.
- 162 local credits are not automatically ECTS.
- Do not expose the app publicly without authentication. Authentication is not implemented yet.
