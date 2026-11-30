# ScholarPath Web (`scholarpath-web`)

Next.js App Router frontend for ScholarPath. Owns the UI and the existing `app/api/*` routes that serve local JSON data.

## Setup

```bash
# from the repo root
npm install
cp apps/web/.env.example apps/web/.env.local
npm run dev --workspace=scholarpath-web
```

Open http://localhost:3000.

## Scripts

- `npm run dev`: development server
- `npm run build`: production build
- `npm run start`: serve the production build
- `npm run lint`: ESLint
- `npm run typecheck`: TypeScript (`tsc --noEmit`)
- `npm test`: Vitest

## Environment

Set in `apps/web/.env.local`. Only `NEXT_PUBLIC_*` values are bundled into the browser, so never put secrets here.

- `NEXT_PUBLIC_API_URL`: base URL of the Express API, including `/api`. Development: `http://localhost:4000/api`. If unset, the client uses the same-origin `/api` path.

Database and auth settings belong to the backend. See `apps/server/.env.example`. `MONGODB_URI`, `MONGODB_DB` and `APP_ACCESS_TOKEN` are not read by this app.

## API client

`lib/api-client.ts` is the only place the browser builds API URLs. It exposes `apiRequest` for typed requests, `ApiError` for consistent failures, and `getHealth()`. Pages should use it rather than hard-coding URLs.

Existing pages still call `/api/*` directly. They keep working because the Next.js routes remain in place.

## App map

- `/`: Dashboard
- `/programmes`, `/programmes/[id]`: programme list and detail
- `/profile`: profile, degrees, courses
- `/checklist`: application checklist
- `/sources`: sources and audit trail
- `app/api/*`: local JSON routes (`profile`, `programmes`, `applications`, `documents`, `audit`, `seed`, `import`, `export`)

## Data

- `lib/`: `seed.ts` (public, generic seed data), `seeding.ts` (non-destructive seeding and explicit reset), `repo.ts`, `storage.ts`, `schemas.ts`, `match.ts`, `time.ts`, `types.ts`
- `data/`: local JSON store, git-ignored
- `app/images/`: personal documents, git-ignored, never commit
