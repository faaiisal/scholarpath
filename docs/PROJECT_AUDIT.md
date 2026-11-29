# ScholarPath: Phase 0 Audit

**The app works as a single-user prototype. It is not ready for real applicants' data.** No login, no database, and two data-loss bugs stand between it and a multi-user product.

Audit date: 2026-11-30. Read-only. No source, config, dependency, or data files were changed. Items marked **Needs Verification** were not confirmed at runtime.

## 1. Executive summary

ScholarPath is a Next.js 16 App Router app in a Turborepo. It stores everything in local JSON files under `apps/web/data/`. The Express server, Better Auth, and MongoDB from the intended stack are not built. `ScholarPath-Server/` is an empty placeholder.

Three findings matter most:

1. **Nothing is protected.** Every API route works without a login. `GET /api/export` returns the full profile, document list, and audit log. `POST /api/seed` and `POST /api/import` overwrite all data. `APP_ACCESS_TOKEN` is declared in `.env.example` and never read.
2. **Two data-loss bugs.** The seed route generates programme IDs twice, so applications point at programmes that no longer exist. And if a JSON file is corrupt, the app silently replaces it with seed data.
3. **The approved design is not implemented.** The app uses a neutral grey shadcn theme and Geist font. It does not use `#F5D90A` or Inter.

The Next.js-based structure can host ScholarPath. The backend boundary needs to change before accounts, uploads, or MongoDB are added. See sections 12 and 13.

## 2. Actual repository structure

The repo root is `All-ScholarShipPath/`. It contains two sibling folders:

- `ScholarPath/`: the git repo (one commit, `feat: initial commit`). Most application code is uncommitted.
- `ScholarPath-Server/`: a README only.

Inside `ScholarPath/`:

- `apps/web/`: the Next.js app. Pages, API routes, `lib/`, `tests/`, and runtime `data/`.
- `packages/ui/`: shared shadcn package with `globals.css`, one `Button`, and `cn` utils.
- `packages/eslint-config/`, `packages/typescript-config/`: shared configs.
- `turbo.json` and root `package.json` (workspaces `apps/*`, `packages/*`).
- `docs/`: did not exist before this audit.

Git-ignored folders that matter: `apps/web/data/` (runtime JSON), `apps/web/app/images/` (personal scans), and `apps/web/app/ScholarPath-Local/` (HTML mockups and a copy of `DESIGN.md`). `.next/` and `.turbo/` are build output and were ignored.

## 3. Technology and dependency inventory

Versions come from `package.json` files:

- Next `16.4.6` (exact pin), React and React DOM `19.3.1` (exact pin), TypeScript `^5`.
- Zod `^4.6.7`, Mongoose `^9.13.1`, Vitest `^5.1.2`.
- Tailwind `^4` via `@tailwindcss/postcss`, shadcn `^4.23.1`, `@base-ui/react` `^1.9.0`.
- lucide-react `^1.82.0`, next-themes `^0.4.6`, date-fns `^4.4.0`, date-fns-tz `^3.2.0`.
- Turbo `^2.11.11`. Node `>=20.9.0`. npm `11.6.2`.

Not present: Express, Better Auth, any MongoDB driver usage.

Dependency problems:

- `mongoose` is declared but never imported.
- `vitest`, `jsdom`, and `@vitejs/plugin-react` sit in `dependencies`, so test tools ship as runtime deps.
- `shadcn` (the CLI) is a runtime dependency of `packages/ui`.
- `jsdom` is unused because the Vitest config sets `environment: "node"`.
- **Needs Verification:** whether `lucide-react` and `tw-animate-css` are used beyond the root layout.

Do not upgrade anything yet. Move the test and CLI packages to dev dependencies only in an approved phase.

## 4. Frontend audit

**Routing.** App Router. Pages: `/` (dashboard), `/programmes`, `/programmes/[id]`, `/profile`, `/checklist`, `/sources`. The root layout loads Geist fonts, a theme provider, a nav bar, and a `max-w-6xl` main column.

**Components.** Only `nav.tsx` and `theme-provider.tsx`. Pages are client components that call `fetch()` in `useEffect`. There is no data layer, no shared form components, and an empty `hooks/` folder.

**shadcn/ui.** Installed in `packages/ui`, with one component (`button.tsx`). No app page imports it. Pages write raw Tailwind classes such as `rounded border px-3 py-1.5`. The shadcn setup works but does nothing yet.

**Design tokens.** `globals.css` holds the shadcn neutral OKLCH palette. Primary is near-black. Radius is `0.625rem` (10px), not 8px. `#F5D90A`, `#FBF9F9`, and Inter do not appear anywhere in code. The nav's active state uses the black primary.

**Can the design be kept without rebuilding?** Yes. Pages are small (33 to 76 lines), so changing tokens in `globals.css`, swapping the font in `layout.tsx`, and promoting shared components is a contained job.

**Forms and validation.** Inputs use placeholders with no `<label>`. The programme filter `<select>` has no label. There is no client-side validation. Server-side Zod errors come back as flattened objects that the client ignores. Saving the profile gives no success message.

**States.** Loading is a plain "Loading..." on the profile page only. Empty states exist for programmes and sources. The programmes empty state tells users to "Seed first via POST /api/seed", which is developer text in a user-facing UI. There are no error states. A failed `fetch` will render bad data or throw.

**Responsive.** Nav uses `flex-wrap`, and the main column has `px-4`. Dashboard grid behavior: **Needs Verification** (I did not read `app/page.tsx` in full).

**Accessibility.** Missing labels and placeholder-only fields are the main gaps. Nav has no `aria-current`. Contrast of `muted-foreground` and `amber-600` text on white: **Needs Verification** with a contrast tool.

**Duplication.** The fetch-then-PUT pattern is repeated across three pages. Input markup is repeated four times on the profile page.

## 5. Backend audit

**What the backend is.** Next.js route handlers under `apps/web/app/api/`:

- `profile`, `programmes`, `programmes/[id]`, `applications`, `documents`, `audit`, `export`, `import`, `seed`.

The root `README.md` lists a `courses` API. It does not exist. `repo.ts` has an `upsertCourse()` with no route. Docs and code have drifted.

**Express.** Not present. The documented plan is Express plus MongoDB, but the code's real backend is Next.js route handlers doing file I/O. That is a conflict, and it must be decided, not drifted into.

**Validation.** Zod covers `POST /api/programmes` and `PUT /api/profile`. It does not cover:

- `PUT /api/programmes/[id]`: spreads any body into the record.
- `PUT /api/applications`: spreads any body, so any field can be overwritten.
- `POST /api/import`: accepts anything and replaces all data.
- `CourseSchema`: defined but unused.

**Error handling.** No central handling. Bad JSON throws a 500. Some routes return `{ error }` with a status, and others return 200 on failure.

**Response consistency.** Raw objects or arrays on success, and mixed error shapes. Acceptable for a prototype, not for a public API.

**Middleware and security config.** There is no `middleware.ts`, no CORS config, and no security headers in `next.config.ts`. The API is same-origin only because Next serves it.

**Destructive endpoints.** `POST /api/seed` overwrites profile, programmes, applications, and documents with no confirmation. It also uses `require()` inside an ES module. `POST /api/import` overwrites everything.

**Side effects on read.** `getProfile()`, `getProgrammes()`, and `getDocuments()` write seed files when the file is missing. A `GET` can write to disk.

**Audit log.** Only `PUT /api/programmes/[id]` writes an audit entry. Applications, profile, and checklist changes are not logged. The log is capped at 500 entries.

**Matching logic.** `lib/match.ts` uses keyword lists to tag courses as AI, math, programming, and so on. It returns labels like "moderate" or "weak" subject fit. This is heuristic, not an academic rule. It should be labelled provisional in the UI.

**Connection management.** None. `MONGODB_URI` is documented and unused.

## 6. Authentication audit

- **Better Auth:** not installed. No `package.json` lists it.
- **Express auth:** no Express, so nothing to audit.
- **Session checks on protected routes:** there are no protected routes, so nothing checks sessions.
- **Cookies and CORS:** no session or cookie code, and no CORS config.
- **Role-based authorization:** none. There is no owner field on any record, because the app assumes a single user.
- **`APP_ACCESS_TOKEN`:** declared in `.env.example` with the comment "do not expose publicly without auth". Nothing reads it, so the comment describes a guard that does not exist.

Conclusion: there is no authentication to fix. The first real auth work is a single Better Auth setup on the server side, with no second implementation.

## 7. Database audit

**Storage.** Six JSON files in `apps/web/data/`: `profile`, `programmes`, `assessments`, `applications`, `documents`, `audit`. `storage.ts` writes to a temp file and renames it, which is atomic per write. There is no locking, so concurrent read-modify-write requests can lose updates. For a single user this is low risk.

**Bug: seed IDs don't match (confirmed by code reading).** `seed/route.ts` calls `seedProgrammes()` twice. Each call uses `newId()`, which is random. The first set is saved as programmes, and the second set is used for applications. Every application's `programmeId` points at a programme that does not exist. Runtime check: **Needs Verification** (`POST /api/seed`, then compare the IDs from `/api/programmes` and `/api/applications`).

**Bug: corrupt files get overwritten.** `readJson()` returns the fallback when parsing fails. The getters treat a null fallback as "missing" and write seed data over the file. A hand-edited or half-written file is silently replaced, and nothing is backed up.

**Two sources of truth for status.** `applications[].status` is copied from the programme's status when the record is created. The checklist route updates the application status, but changing a programme's status does not update the application. The two can disagree.

**Ownership and access control.** No record has an owner. This blocks multi-user use.

**IDs.** `newId()` combines a timestamp and six random characters. Fine for one user. The existing test checks only that 100 IDs are unique.

**Indexes.** None (no database).

**Dates.** Deadlines are strings. `deadlineTimezone` exists, and `date-fns-tz` is installed. How deadlines are parsed and displayed: **Needs Verification**.

**Model coverage against the brief.** Built status is in brackets.

- Users: [missing]
- Applicant profile: [partial], one object, no owner
- Academic qualifications: [partial], `degrees` inside the profile
- Transcripts: [partial], document metadata only, no grades table
- Courses: [partial], inside the profile, `CourseSchema` unused
- English proficiency: [missing], only a free-text `englishPolicy` on programmes
- Documents: [partial], metadata list, read-only API
- Scholarships: [missing], programmes is the nearest model and covers one programme family
- Universities: [missing], only consortium strings
- Master's programmes: [partial], `Programme`
- Eligibility assessments: [partial], heuristic `Assessment`
- Shortlists: [missing], only a status field
- Applications: [partial], loose schema, duplicated status
- Deadlines: [partial], strings with timezone, no reminders

Per the brief, none of these models are created in this phase.

## 8. Security audit

**Personal scans in the source tree.** `apps/web/app/images/` holds a passport scan, national ID, disability ID cards, police clearance, transcripts, reference letters, and certificates. It is git-ignored, but it sits inside the Next.js app directory. If someone later moves these into `public/` or adds a static route, they become public URLs.

**`seed.ts` is untracked and not ignored.** It contains personal academic history: degree dates, employers, and discrepancy notes. The next `git add` will commit it. Fix this before any commit.

**Document metadata.** `GET /api/documents` returns `storageKey` values like `local:apps/web/app/images/...`, which expose local paths. No file-serving route exists yet, so no public file URL is reachable today. Verified by reading the routes.

**Unauthenticated endpoints.** `export`, `import`, `seed`, `profile`, `applications`, and `audit` have no checks.

**Logs.** No `console` calls found in app code. Full secret scan of the repo: **Needs Verification**.

**Secrets.** No hard-coded secrets in the source files I read. `.env*` is git-ignored, except `.env.example`.

**Data at rest.** Plaintext JSON on disk. Acceptable for one person on one machine. Not acceptable for hosted multi-user data.

**Uploads.** None yet. Before building upload, define file type and size limits.

**Recommended private file storage.** Store files outside the repo, in a directory set by env var or in a private bucket. Keep only metadata in MongoDB: owner, kind, SHA-256, size, MIME type, random storage key, verification state, timestamps. Serve files only through an authenticated route that checks ownership. Restrict MIME types and file size. Never log file contents. Decide whether passport and transcript files need encryption at rest.

## 9. Design system audit

**Two copies of `DESIGN.md` exist**, both in the git-ignored `ScholarPath-Local/` folder. They are not in version control. They disagree on radius: one uses `rounded-lg` (1rem) cards and pill buttons, the other sets an 8px base radius. Both use Inter and `#F5D90A`. Pick one as the source of truth.

The second copy also claims WCAG 2.1 AA compliance, ECTS/Bologna-compliant data models, and tamper-evident checksums. None of these are implemented. Treat them as goals.

| Spec item | Status |
| --- | --- |
| Inter font | Not implemented (Geist) |
| Primary `#F5D90A` | Not implemented |
| Background `#FBF9F9` | Not implemented (white) |
| White cards | Partial: default white, bordered boxes |
| Charcoal text | Needs Verification (near-black OKLCH) |
| 8px radius | Not implemented (10px) |
| Reusable components | Not implemented (one unused `Button`) |
| Responsive | Needs Verification |
| Accessible contrast | Needs Verification |

## 10. Existing functionality

Built, judged by reading the code. Runtime behavior is not verified.

- Dashboard with programme cards and assessment lookup.
- Programme list with search and status filter.
- Programme detail with heuristic assessment.
- Programme create (`POST`) and update (`PUT`, with audit entry).
- Profile view and edit for name, nationality, residence, and email.
- Degrees and courses display.
- Checklist per application, with status changes.
- Sources and audit page.
- Export, import, seed endpoints.
- Matching heuristic in `lib/match.ts`.
- Seven unit tests in three files: validation (2), ID uniqueness (1), time helpers (4).

**Tests did not run in this sandbox.** Vitest fails to load `rolldown`'s native binding for Linux. The installed `node_modules` appears to come from macOS. Run `npm test -w scholarpath-web` on your Mac before trusting the test status. Result: **Needs Verification**.

## 11. Missing functionality

Authentication and users. Roles and ownership. Any database. File upload and private storage. Document review workflow. Real eligibility rules (only a heuristic exists). Shortlists. Deadline reminders (fields exist, nothing runs). English test records. Universities and scholarships as separate records. Scholarships beyond one programme family. Error and loading states in the UI. API tests. Backup and restore beyond the JSON export. Design tokens and shared components.

## 12. Architecture risks

1. **Personal data with no authentication.** Highest risk. Fix before any hosting or sharing.
2. **Data-loss bugs.** Seed ID mismatch and silent overwrite of corrupt files. Fix in Phase 1.
3. **Two owners of the backend.** Next.js route handlers do the work today, but the plan says Express. Pick one before building.
4. **Single-object profile.** Does not model multiple applicants. Rework when multi-user arrives.
5. **Heuristic matching shown as fit.** "Moderate" and "weak" look authoritative. Label them provisional.
6. **Deadlines as strings.** Parsing and timezone handling are unverified.
7. **Duplicate status.** Application status and programme status can disagree.
8. **Docs drift.** `README.md` lists a courses API, and the README and `ScholarPath-Server/README.md` describe an Express plan that the code doesn't match.
9. **Git state.** One commit. Most app code is uncommitted. Commit a baseline before any change so you can roll back. This is your call; I have not committed anything.
10. **Personal files in the source tree.** See section 8.

## 13. Recommended application architecture

Decision needed: keep Next.js route handlers as the backend, or move the API into `ScholarPath-Server` as the stack plan says.

I recommend the Express route. Next.js stays the UI. Express owns the API, MongoDB via Mongoose, and Better Auth. Next.js proxies `/api` to Express so the browser sees one origin, which keeps cookies first-party. Zod schemas move to a shared package so both sides validate the same way. Files go to private storage, and only metadata goes in MongoDB. JSON stays as an import and export format, not as the primary store.

The simpler alternative is Next.js route handlers with Better Auth and Mongoose in `lib/`. It is fewer moving parts and fine for one deployment, but it keeps the API tied to the UI framework. The cookie proxy setup and Better Auth's Express integration should be checked against the versions you install: **Needs Verification**.

## 14. Phased implementation roadmap

Summary only. Full detail and acceptance criteria are in `IMPLEMENTATION_ROADMAP.md`.

- **Phase 1:** Fix the seed bug and the silent overwrite. Add tests.
- **Phase 2:** Decide the backend boundary. Create the Express skeleton.
- **Phase 3:** Better Auth and MongoDB. Ownership on every query.
- **Phase 4:** Data models (after approval).
- **Phase 5:** Private document storage and verification workflow.
- **Phase 6:** Design tokens, shared components, accessibility, and responsive pass.
- **Phase 7:** Eligibility rules and deadline reminders, with verified data.
- **Phase 8:** Test coverage, CI, and backup.

## 15. Recommended first implementation task

Phase 1, narrowly scoped:

1. Make `POST /api/seed` generate the programme set once and reuse its IDs.
2. Make `readJson` return an error when a file is corrupt, and back the file up before any overwrite.
3. Add tests: seed produces matching programme and application IDs, and a corrupt file is not replaced.

Files touched: `apps/web/lib/repo.ts`, `apps/web/lib/storage.ts`, `apps/web/app/api/seed/route.ts`, `apps/web/tests/`. No auth, no schema, no design changes.

Before starting, commit a baseline so the change is reviewable. Then, separately and only with your approval, gate `seed` and `import` behind `APP_ACCESS_TOKEN`. That touches auth, so it needs your sign-off.
