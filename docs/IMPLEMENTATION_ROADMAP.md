# ScholarPath Implementation Roadmap

**This roadmap was rewritten after the Phase 1 product-architecture audit (2026-12-01).**
It replaces the previous phase plan, which assumed the app was still a single-user JSON
prototype. Authentication and the Express skeleton now exist, so the phases below start
from the real state.

Each phase needs your approval before it starts. "Done" is defined by the acceptance test in
each phase, not by the presence of code.

Companion documents:
[Roles & permissions](USER_ROLES_AND_PERMISSIONS.md) ·
[Applicant onboarding](APPLICANT_ONBOARDING_SPEC.md) ·
[Document management](DOCUMENT_MANAGEMENT_SPEC.md) ·
[Admin workflow](ADMIN_WORKFLOW_SPEC.md) ·
[User data model](USER_DATA_MODEL.md) ·
[Scholarship & application workflow](SCHOLARSHIP_APPLICATION_WORKFLOW.md)

---

## 1. Product decision summary

These are the decisions this architecture makes. Each is explained in its document; this
list is the index.

| # | Decision | Document |
| --- | --- | --- |
| D1 | Three roles: `applicant`, `admin`, `super_admin`. Only applicants self-register. | Roles §4, §7 |
| D2 | Admin power is granular **permission groups**, not an "is admin" superuser. | Roles §5, §6 |
| D3 | Roles/permissions are `input: false` server-side; clients can never set them. | Roles §6 |
| D4 | Authentication, authorization, account status, profile status, document status and application status are **independent**. | Roles §1; this doc §4 |
| D5 | Registration stays short; academic/profile data is progressive and resumable. | Onboarding §4, §5 |
| D6 | Documents are a private reusable library; files in private object storage, metadata in MongoDB. | Documents §1, §11 |
| D7 | Document **review** ≠ official **verification**; "verified" means ScholarPath reviewed it. | Documents §5, §7 |
| D8 | Scholarship **provider / scheme / university / programme / requirement / application** are separate entities. | Scholarship §1 |
| D9 | External submission is the default; ScholarPath tracks, it does not submit (unless a future internal route is built and authorised). | Scholarship §4, §7 |
| D10 | Eligibility output is **advisory only**; never an admission/award decision. | Scholarship §3 |
| D11 | Deny-by-default, least privilege, server-enforced ownership; frontend visibility is never security. | Roles §3, §6 |
| D12 | Every privileged/sensitive action is audited immutably. | Admin §5 |
| D13 | Future roles (university partner, provider, mentor, support) start as **scoped permission groups**, promoted to roles only when they need their own identity/organisation. | Roles §10 |
| D14 | Do not replace Better Auth collections; extend `user` with a small number of server-managed fields. | Data model §3.1 |

---

## 2. Verified current state (baseline, 2026-12-01)

Checked directly, not taken from prior reports.

| Area | State |
| --- | --- |
| Branch | `feat/authentication` at `1bed546`; `master` identical. `feat/authentication` is the working branch. |
| Working tree | Modified: `apps/server/tests/health.test.ts` (approved test fix). Untracked: `apps/web/app/(dashboard)/page.tsx` (user-created placeholder). |
| Web | Next.js App Router. Public landing + sign-in/sign-up. Legacy `(app)` pages call unauthenticated `apps/web/app/api/*` JSON routes. |
| API | Express on `:4000`; Better Auth mounted at `/api/auth/*`; only `/api/health` product route. |
| Auth | Email/password enabled; sessions in MongoDB; additional fields `fieldOfStudy`, `deadlineAlerts`; **no role**. |
| DB | MongoDB Atlas; `user`, `account`, `session`, `verification` exist. Legacy data is JSON files, not Mongo. |
| Tests | `apps/web`: 4 files / 24 tests pass. `apps/server`: 1 file / 3 tests pass (health stub fixed). Unhandled-rejection errors gone. |
| Tooling | `npm run typecheck` 4/4, `npm run lint` 4/4, `npm test` 2/2 tasks green. |
| Docs | `PROJECT_AUDIT.md`, `ARCHITECTURE.md`, `DEVELOPMENT_PROGRESS.md`, this roadmap; new Phase 1 docs. |

### Known issues found during the audit (report only — not fixed in Phase 1)

1. **Route-group conflict:** `apps/web/app/(landing)/page.tsx` and
   `apps/web/app/(dashboard)/page.tsx` both resolve to `/`. This is a Next.js "two parallel
   pages resolve to the same path" error and will break a production build/dev route.
2. **Personal scans committed and public:** `apps/web/app/images/` contains a real
   individual's passport, national ID, transcripts and recommendation letters, served as
   static assets and tracked in git. Highest-priority data-protection remediation.
3. **Unauthenticated legacy API:** `/api/export`, `/api/import`, `/api/seed` can read or
   overwrite all data. Must be removed/guarded before any real user data exists.
4. **No ownership anywhere:** legacy JSON is single-user.
5. **Deadlines stored as strings:** `programmes.json` / `ProgrammeSchema` use strings, no
   timestamp/timezone enforcement.

---

## 3. Target architecture

```
Browser (Next.js App Router, apps/web)
  ├─ Public pages (landing, auth)
  └─ Authenticated app (dashboard, profile, documents, scholarships, applications)
        │  fetch with credentials → /api on the API origin
        ▼
Express API (apps/server)
  ├─ Better Auth  /api/auth/*        (sessions, credentials, verification)
  ├─ requireAuth → requireRole/Permission → ownership check   (NEW)
  ├─ Domain routers: profiles, documents, scholarships, applications, admin (NEW)
  └─ Repositories → MongoDB (metadata) + private object storage (files)
```

The browser talks to Express directly (CORS allow-list). In production the API sits on a
shared parent domain so the Better Auth cookie is first-party (see §6 risk).

---

## 4. Status model (independent axes)

Never collapse these:

```
Account.status        pending_verification | active | suspended | deactivated
Profile.profileStatus not_started | in_progress | completed
Document.status       missing | uploading | uploaded | under_review | verified | rejected | expired | replaced
Document.reviewStatus not_reviewed | queued | in_review | approved | rejected | needs_resubmission
Application.status    saved | preparing | ready_to_submit | submitted_external | submitted_internal |
                      under_review | interview | offer | accepted | rejected | withdrawn | expired
```

An active applicant can simultaneously have an incomplete profile, one verified and one
rejected document, and applications in several different states.

---

## 5. Implementation phases (new sequence)

### Phase 1 — Product architecture & documentation (this phase)
- Deliverables: the six documents above + this roadmap.
- **Done when:** docs are internally consistent, match the code audit, and are approved.
- **No source code changed.** ✅ (this phase)

### Phase 2 — Security remediation & route cleanup (before any real data)
- Delete the committed personal scans from `apps/web/app/images/` and from git history;
  keep only clearly-labelled placeholders.
- Resolve the `(landing)` vs `(dashboard)` `/` route conflict (keep one).
- Fix/disable legacy `seed`/`import`/`export`; never expose them unauthenticated to real data.
- **Done when:** no real personal documents are in the repo or reachable by URL; a
  production build succeeds with a single `/` page.
- Why first: these are active leaks/data-loss vectors independent of new features.

### Phase 3 — Roles, permissions, account status (server foundation)
- Add `role` (`input: false`, default `applicant`) and `accountStatus` to the Better Auth user.
- Implement `requireAuth`, `requireRole`, `requirePermission`, and an ownership helper in
  Express middleware.
- Add `adminPermissionAssignment` and `auditLog` collections + indexes.
- Provision the first super admin out of band.
- **Done when:** a test proves an applicant cannot read another applicant's record, a
  client cannot set `role`, an admin without a group is denied, and every role/permission
  change is audited.

### Phase 4 — Applicant profile domain
- Create `applicantProfile`, `educationRecord`, `languageRecord`, `experienceRecord`,
  `achievementRecord`, `reference` collections + ownership + validation + indexes.
- Build the progressive onboarding APIs and dashboard "completeness/next step".
- **Done when:** an applicant can complete a multi-record profile; cross-user access returns
  404; profile status is independent of account status; validation rejects bad input.

### Phase 5 — Private document storage & review
- Private object storage; upload with MIME/size validation, checksum, scanning; metadata in
  `document`; signed/short-lived downloads.
- Document versioning, expiry, `missing` indicators.
- `documentReview` queue, scoped reviewer access, separation of duties, audit.
- **Done when:** wrong types/sizes rejected; another applicant's file is unreachable;
  reviewers see only assigned items; every download is audited; `verified` wording is
  honest.

### Phase 6 — Scholarship content & discovery
- Create `scholarshipProvider`, `scholarshipScheme`, `university`, `programme`,
  `requirement` with source URL, last-verified date and verification labels.
- Discovery, filters, shortlist (`shortlistItem`).
- **Done when:** every published item has a source + verified date; no invented data;
  shortlist is owner-scoped.

### Phase 7 — Eligibility & application tracking
- Rule-based, advisory eligibility pre-check with a **missing-requirements** list.
- `application` + `applicationEvent`; external submission recording; deadline reminders.
- **Done when:** every rule cites a source; ambiguous rules return `unknown`; no AI output
  is presented as a provider decision; an unverified deadline never triggers a reminder as
  if confirmed.

### Phase 8 — Admin console (scoped)
- Admin surfaces for the permission groups, document review queue, content authoring,
  applicant support, audit reading.
- **Done when:** no capability grants blanket document/profile access; destructive actions
  require confirmation + reason; viewer cannot review own uploads.

### Phase 9 — Migration, quality & operations
- Migrate legacy JSON → multi-user Mongo with `ownerId` and correct entity mapping; convert
  string deadlines to timestamps.
- API tests, CI (lint + typecheck + tests), backup/restore, log redaction.
- **Done when:** migration assigns ownership correctly; CI is green; a restore works on a
  clean machine; logs contain no personal data.

---

## 6. MVP vs future

**MVP (phases 2–8):** roles + permissions + account status; applicant profile (all record
types); private document library + review; scholarship entities + discovery + shortlist;
advisory eligibility + missing requirements; application tracking (external submission);
scoped admin; audit log; security remediation.

**Future (not in MVP):** internal submission; provider/university self-service roles;
mentor relationships; messaging/notifications beyond email; document translation workflow;
OCR/academic-document parsing; payment/commission; analytics; AI ranking; mobile apps.

---

## 7. Assumptions

1. MVP applicants are international Master's applicants (initially Bangladesh), but the
   model is nationality-agnostic.
2. Most scholarships are **external submission** for the foreseeable future.
3. Email is the identity anchor; social login is a later convenience.
4. MongoDB Atlas remains the primary store; object storage is S3-compatible.
5. One role per user; many permission groups per admin.
6. MongoDB is not used to store file bytes.

---

## 8. Unresolved decisions requiring approval

Consolidated from the companion documents:

1. First super admin provisioning: CLI script vs manual DB insert (roles §11).
2. `role` on `user` vs a separate role collection (roles §11) — recommendation: on `user`.
3. Storage provider and virus-scanning approach (documents §12).
4. Application-level encryption for passport/ID documents (documents §12).
5. Retention durations for deleted documents/accounts — needs legal input (documents §12).
6. `applicationEvent` as collection vs embedded array for MVP (data model §11).
7. Consortia as `university.type` vs a first-class entity (data model §11).
8. Onboarding completeness: checklist vs weighted score (onboarding §7).
9. Whether passport/DOB are collected proactively or only when a scheme requires them
   (onboarding §7).
10. Notification channel for review decisions (admin §8).

---

## 9. Security checklist (must hold before launch)

- [ ] No real personal documents in the repo or reachable by URL.
- [ ] Every product API route requires a session; deny by default.
- [ ] Every applicant resource enforces `ownerId`.
- [ ] `role`/permissions are `input: false`; clients cannot escalate.
- [ ] Admin permissions are granular; document review is scoped.
- [ ] Suspension/deactivation revokes sessions server-side.
- [ ] Uploads: allow-list, size limits, signature sniffing, scanning, private storage.
- [ ] Downloads: short-lived signed access, `attachment` disposition, audited.
- [ ] Privileged actions write immutable audit records.
- [ ] Logs never contain personal data or secrets.
- [ ] Deadlines stored as timestamps with timezone.
- [ ] `verified` wording states it is ScholarPath review, not official authentication.