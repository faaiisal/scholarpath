# ScholarPath Implementation Roadmap

**Fix data loss first, then decide the backend, then add login. Don't build features on top of unprotected data.**

Each phase needs your approval before it starts. Acceptance means the phase is done.

## Phase 1: Stop data loss

Fix the seed route so programme IDs match applications. Make `readJson` fail on corrupt files and back them up before overwriting. Add tests for both.

Files: `apps/web/lib/repo.ts`, `apps/web/lib/storage.ts`, `apps/web/app/api/seed/route.ts`, `apps/web/tests/`.

Done when: seed then GET shows every application's `programmeId` exists in programmes; a corrupt file is not replaced; tests pass on your machine.

Before starting: commit a baseline.

## Phase 2: Decide the backend and create the server skeleton

Choose Express (recommended) or Next route handlers. If Express, create `ScholarPath-Server` with TypeScript config, env loading, a health route, and error handling. Add a Next rewrite for `/api`.

Done when: health route responds; Next reaches it through the rewrite; no data routes moved yet.

## Phase 3: Authentication and ownership

Add Better Auth and MongoDB. Add an owner to every record. Add route guards. Gate `seed` and `import` behind auth or remove them from production.

Done when: unauthenticated requests get 401 on every data route; a user cannot read another user's records; tests cover both.

## Phase 4: Data models

Create the models listed as partial or missing in the audit, after you approve each one. Include indexes and validation.

Done when: each model has a schema, indexes, and tests; existing JSON data imports cleanly.

## Phase 5: Private document storage

Add upload with type and size limits, metadata in MongoDB, files outside the repo, and an authenticated download route. Add a verification workflow.

Done when: uploads are rejected for wrong types and sizes; downloads fail for other users; no file is reachable by URL.

## Phase 6: Design system and UI quality

Set design tokens from `DESIGN.md` (decide the radius conflict first). Load Inter. Promote shared components. Add labels, error states, and a responsive pass.

Done when: the checklist in `DEVELOPMENT_PROGRESS.md` for the design system is green; keyboard and screen-reader pass on the main flows.

## Phase 7: Eligibility and deadlines

Replace the heuristic with rules you have verified against official sources. Store deadlines as real dates with timezone. Add reminders.

Done when: every rule has a source; no unverified academic conversion is shown as fact.

## Phase 8: Quality and operations

Add API tests, CI, backup and restore, and error logging that never includes personal data.

Done when: CI runs lint, typecheck, and tests; a restore from backup works on a clean machine.
