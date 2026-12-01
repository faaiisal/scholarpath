# ScholarPath — User Roles & Permissions

Status: **Phase 1 design (not implemented).** This document defines who can do what. It
describes the model ScholarPath should enforce. Nothing here is live yet — see
"Verified current state" for what actually exists today.

Related documents:
[Applicant onboarding](APPLICANT_ONBOARDING_SPEC.md) ·
[Document management](DOCUMENT_MANAGEMENT_SPEC.md) ·
[Admin workflow](ADMIN_WORKFLOW_SPEC.md) ·
[User data model](USER_DATA_MODEL.md) ·
[Scholarship & application workflow](SCHOLARSHIP_APPLICATION_WORKFLOW.md) ·
[Implementation roadmap](IMPLEMENTATION_ROADMAP.md)

---

## 1. Why this document exists

ScholarPath currently has **one kind of user**. Anyone who signs up is identical, and
every data endpoint is open (see §2). That is fine for a prototype and unacceptable for a
product that will hold passports, transcripts and recommendation letters.

This document separates four ideas that are commonly and dangerously conflated:

| Concept | Question it answers | Owner |
| --- | --- | --- |
| **Authentication** | Who is the signed-in user? | Better Auth (already implemented) |
| **Authorization** | What may that user read or change? | Server-enforced roles + permissions + ownership |
| **Account status** | Is the account usable right now? | Account lifecycle (this doc) |
| **Profile / document / application status** | How far along is a record? | Domain state (other docs) |

A signed-in applicant may be *active* (account), *incomplete* (profile), with one
*verified* document and another *rejected*, and three applications in different stages —
all at once. None of those states implies another. Keeping them independent is a
correctness requirement, not a nicety.

---

## 2. Verified current state (read-only audit, 2026-12-01)

Checked directly against the working tree on branch `feat/authentication` (`1bed546`).

**Authentication — works.**

- `apps/server/src/auth/auth.ts` configures Better Auth with `emailAndPassword.enabled`.
- Session cookie attributes: `httpOnly`, `sameSite: "lax"`, `secure` in production.
- Better Auth "additional fields" on the user document: `fieldOfStudy` (string) and
  `deadlineAlerts` (boolean). Both are `input: true`, i.e. the **client can set them at
  sign-up**. There is **no `role` field** and no field that a client is forbidden to set.
- Better Auth persists `user`, `account`, `session`, `verification` collections in MongoDB.

**Authorization — does not exist.**

- `apps/server/src/routes/index.ts` mounts only `healthRouter`. The only server route is
  `GET /api/health`, which is public by design. No product route exists yet, so there is
  no permission check to inspect.
- `apps/web/app/api/*` route handlers (`profile`, `programmes`, `applications`,
  `documents`, `audit`, `export`, `import`, `seed`) are **legacy Next.js handlers**. They
  read and write JSON files under `apps/web/data/` and perform **no authentication or
  ownership check**. `GET /api/export` returns the whole dataset; `POST /api/seed` and
  `POST /api/import` overwrite everything. (Confirmed by `docs/PROJECT_AUDIT.md` and by
  reading the handlers.)
- Nothing in the codebase references a `role`, `permission` or `owner` concept for
  authorization.

**Consequence.** Any authorization claim about ScholarPath today would be false. The
model below is the target, and §9 lists the exact gaps between it and the code.

---

## 3. Authorization principles

We adopt:

- **Deny by default.** A request with no matching rule is rejected. Routes are closed
  until a rule opens them.
- **Least privilege.** A user gets the smallest capability that does the job, for the
  shortest time.
- **Server-side enforcement only.** Frontend visibility is presentation, never security.
  Hiding a button is not authorization.
- **Ownership is a first-class check.** For applicant data, the resource must belong to
  the caller, not merely "the caller is an applicant".
- **Explicit separation of duties.** The person who reviews a document is never the person
  who uploaded it. Privileged actions are logged.
- **No client-assigned privilege.** Roles and permissions are set by trusted server
  processes, never by request bodies or query strings.

References: [OWASP Authorization Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html),
[OWASP Access Control Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Access_Control_Cheat_Sheet.html),
[NIST Role-Based Access Control](https://csrc.nist.gov/projects/role-based-access-control)
(NIST RBAC model: users → roles → permissions; least privilege; separation of duties).

---

## 4. Roles

Three roles ship in the first release.

### 4.1 `applicant`

The default role. **The only role obtainable through public registration.** Owns their
own account, profile, education/language/experience/achievement records, documents,
shortlist, and application tracking. Can never see another applicant's private data.

### 4.2 `admin`

A staff member who operates **only within explicitly assigned permission groups** (§5).
An admin with no assignments can do essentially nothing beyond viewing their own account.
Admins are created by a super admin; there is no admin self-registration.

### 4.3 `super_admin`

The platform owner role. Can create/manage admin accounts, assign and revoke permissions,
manage role assignments, read administrative audit logs, change platform settings and
perform sensitive security operations (session revocation, account suspension). This role
is created only by a trusted provisioning process (see §7), never through the UI of a
lesser role, and its actions are always audited.

---

## 5. Admin permission groups

Roles are coarse. Admin capability is expressed as **permission groups** granted
individually via `adminPermissionAssignment` records (see [USER_DATA_MODEL.md](USER_DATA_MODEL.md)).
An admin holds a set of these; a super admin implicitly holds all.

| Group key | Grants (scope) | Notes |
| --- | --- | --- |
| `applicant_accounts` | View/assist applicant accounts (status, support notes, password-reset help). Not documents. | Can suspend only if also granted the security action; see §6. |
| `applicant_profiles` | View applicant profile sections for support/review. Read-only by default. | Never implies document access. |
| `documents_review` | Review documents **within an assigned queue/scope**, approve/reject/request resubmission. | Scoped: cannot browse all documents. See §6 rule 4. |
| `scholarships_manage` | Create/edit scholarship schemes and their requirements. | Content authorship. |
| `universities_manage` | Create/edit universities and consortia. | |
| `programmes_manage` | Create/edit Master's programmes and their requirements. | |
| `applications_support` | View/support applicant application tracking. | Not a decision authority. |
| `content_manage` | Manage public content (landing copy, guides, notices). | |
| `audit_read` | Read administrative audit logs. | Typically super admin; grantable read-only. |
| `platform_settings` | Change platform-level settings. | Super admin only by default. |
| `admins_manage` | Create/manage admin accounts. | Super admin only. |
| `permissions_manage` | Grant/revoke permission groups and roles. | Super admin only. |

Additionally, a small set of **named security actions** exist that are never bundled into
a content group and must be granted deliberately: `account_suspend`, `account_deactivate`,
`session_revoke`.

**Rule:** granting `documents_review` does **not** grant `applicant_profiles` or
`applicant_accounts`, and vice versa. Groups are independent.

---

## 6. Mandatory security rules

1. **Applicants access only their own private resources.** Every applicant-facing
   controller filters by the session user's id (`ownerId`). A request for another
   applicant's resource returns `404` (not `403`) to avoid confirming existence.
2. **No client-side role assignment.** `role` and all permission fields are server-only.
   In Better Auth terms they are declared `input: false` and are never read from the
   request body. A client that sends `role: "admin"` must have it ignored.
3. **Admins cannot escalate themselves.** An admin cannot grant a permission group to
   themselves or to another admin unless they hold `permissions_manage` (super admin).
4. **Document-review permission must not imply unrestricted document access.**
   `documents_review` grants access to a *review queue scoped to assigned work*, not a
   site-wide document browser. Access to a specific applicant's documents requires either
   (a) that document being in the admin's assigned queue, or (b) an explicit, logged,
   time-boxed elevated grant.
5. **Super admin privilege is restricted.** Default is one super admin. Creating a second
   requires an explicit, audited action. Sensitive operations (suspend, deactivate, revoke
   sessions, change another admin's permissions) always write an audit record.
6. **Every protected backend request enforces authorization server-side**, derived from the
   session — not from headers, query strings, hidden route knowledge or the frontend.
7. **Frontend navigation visibility is not authorization.** Greying out a link changes
   nothing about what the API will allow.
8. **Ownership records are immutable by the client.** `ownerId`/`userId` are set from the
   session on create and can never be reassigned by a request body.
9. **Separation of duties.** An admin who reviews documents cannot review documents they
   uploaded, and cannot both approve a document and alter its file bytes.

---

## 7. Role assignment rules

| Transition | Who may perform it | How | Audited |
| --- | --- | --- | --- |
| → `applicant` | the applicant | Public sign-up; server forces `role = applicant` | No (routine) |
| → `admin` | super admin | Provisioning script or super-admin console | Yes |
| admin → applicant (demote) | super admin | Super-admin console | Yes |
| → `super_admin` | trusted provisioning only (server operator) | Seed/migration script run by an operator with DB access; **no UI path** | Yes |
| grant/revoke admin permission group | super admin | Super-admin console | Yes |

**The first super admin is created out of band.** There is no public path and no
self-service path. Options (decision required — see §10): a one-time CLI script
(`apps/server` script with DB credentials) or a manually inserted document.

---

## 8. Permission matrix

Legend: **RW** = read+write · **R** = read-only · **own** = only the caller's own
resources · **(own)** = applicant's own · **—** = no access.
"Permission required" names the group that must be held (empty = base role is enough).
"Log" = must write an audit record.

### 8.1 Applicant-owned resources

| Action | Applicant | Admin | Super admin | Permission required | Access | Log |
| --- | --- | --- | --- | --- | --- | --- |
| Register (create account) | RW own | — | — | — | own | No |
| Verify own email | RW own | — | — | — | own | No |
| Read/update own account | RW own | R (support) | RW | `applicant_accounts` (admin) | own / scoped | Admin view: Yes |
| Delete/deactivate own account | RW own | — | RW | `account_deactivate` (super) | own / any | Yes |
| Manage own profile (personal) | RW own | R | RW | `applicant_profiles` (admin R) | own / scoped | Admin view: Yes |
| Education records (CRUD) | RW own | R | RW | `applicant_profiles` (admin R) | own / scoped | Admin view: Yes |
| Language records (CRUD) | RW own | R | RW | `applicant_profiles` (admin R) | own / scoped | Admin view: Yes |
| Experience records (CRUD) | RW own | R | RW | `applicant_profiles` (admin R) | own / scoped | Admin view: Yes |
| Achievements (CRUD) | RW own | R | RW | `applicant_profiles` (admin R) | own / scoped | Admin view: Yes |
| Upload own document | RW own | — | — | — | own | No |
| View own document / download | R own | scoped R | R | `documents_review` (admin, scoped) | own / assigned | Download: Yes |
| Replace/delete own document | RW own | — | RW | `documents_review` (super only) | own | Delete: Yes |
| Review a document | — | RW scoped | RW | `documents_review` | assigned queue | Yes |
| Shortlist scholarship | RW own | — | — | — | own | No |
| Run eligibility assessment | RW own | — | — | — | own | No |
| Track own application | RW own | R (support) | RW | `applications_support` | own / scoped | Admin view: Yes |

### 8.2 Platform content

| Action | Applicant | Admin | Super admin | Permission required | Access | Log |
| --- | --- | --- | --- | --- | --- | --- |
| View published scholarships/programmes | R | R | R | — | public | No |
| Create/edit scholarship scheme | — | RW | RW | `scholarships_manage` | all | Yes |
| Create/edit university / consortium | — | RW | RW | `universities_manage` | all | Yes |
| Create/edit Master's programme | — | RW | RW | `programmes_manage` | all | Yes |
| Edit eligibility requirements | — | RW | RW | `scholarships_manage` or `programmes_manage` | all | Yes |
| Manage public content | — | RW | RW | `content_manage` | all | Yes |

### 8.3 Administration & security

| Action | Applicant | Admin | Super admin | Permission required | Access | Log |
| --- | --- | --- | --- | --- | --- | --- |
| View applicant account list | — | R scoped | R | `applicant_accounts` | scoped | Yes |
| Suspend / reactivate account | — | RW | RW | `account_suspend` | any | Yes |
| Deactivate account | — | — | RW | `account_deactivate` | any | Yes |
| Revoke sessions | — | RW | RW | `session_revoke` | any | Yes |
| Create/manage admin accounts | — | — | RW | `admins_manage` | all | Yes |
| Grant/revoke permission groups | — | — | RW | `permissions_manage` | all | Yes |
| Read audit logs | — | R | R | `audit_read` | scoped/all | No (reads are not re-logged) |
| Change platform settings | — | — | RW | `platform_settings` | all | Yes |
| Export personal data (applicant self) | RW own | — | RW | — (own) / `platform_settings` | own | Yes |
| Export personal data (others) | — | — | RW | `platform_settings` | any | Yes |

**Reads that touch another person's private data are logged** because they are sensitive
(applicant support viewing a profile, admin downloading a document). Routine reads of
public content are not logged.

---

## 9. Enforcing this in the current codebase (target, not done)

| Requirement | Current reality | Target mechanism |
| --- | --- | --- |
| `role` on users | Field absent | Better Auth `user.additionalFields.role`, `input: false`, default `"applicant"` |
| Server-side check | No product routes exist | Express middleware `requireAuth` → `requireRole`/`requirePermission` |
| Ownership check | Legacy routes ignore identity | Repositories filter by `ownerId = session.user.id` |
| Client cannot set role | n/a | `input: false`; controller ignores unknown fields |
| Audit trail | `apps/web` audit JSON, capped 500 | Server `auditLog` collection, all privileged writes |
| Frontend gating | None meaningful | Hide/disable controls for UX only; **never** as the security boundary |
| Legacy `/api/*` JSON routes | Unauthenticated, data-loss capable | Move data routes to Express and guard them; remove `seed`/`import`/`export` from production |

The migration of the legacy JSON routes is the single largest authorization gap and is
tracked in [IMPLEMENTATION_ROADMAP.md](IMPLEMENTATION_ROADMAP.md).

---

## 10. Future roles (evaluated, NOT built in release 1)

| Candidate | Recommendation | Reasoning |
| --- | --- | --- |
| **University Partner** | Permission group on `admin` + data scoping (a `universityId` scope), not a new role, initially. | Partner actions (manage their programmes, view applications to their programmes) are a *scoped subset* of admin capability. Promote to a distinct role only when partners need a self-service console with their own identity/organisation model. |
| **Scholarship Provider** | Same as University Partner: scope first, separate role later. | Mirrors `scholarships_manage` restricted to one provider. |
| **Academic Mentor** | Permission group (`mentor` scope) on `admin` reading an assigned applicant's profile, or a relationship-based grant. | Mentor access is per-applicant and revocable; a global role would over-grant. |
| **Support Agent** | A permission group (`applicant_accounts` + `applicant_profiles`, read-only), not a role. | It is already expressible; a separate role adds no security. |

**Principle:** prefer a *scoped permission group* until a population needs (a) its own
authentication identity separate from staff, (b) self-service, and (c) an organisation it
belongs to. When two of those become true, promote to a role.

---

## 11. Unresolved decisions (need approval)

1. **First super admin provisioning:** CLI script vs manual DB insert. (Recommendation: a
   small `apps/server` script, run by the operator, that is idempotent and audited.)
2. **Where `role` lives:** a Better Auth `user` field vs a separate `userRole` collection.
   (Recommendation: `user.role` for the single enum, `adminPermissionAssignment` for the
   granular grants. Rationale: one role per user, many permissions.)
3. **Ownership model for documents shared across applications:** copy vs reference. See
   [DOCUMENT_MANAGEMENT_SPEC.md](DOCUMENT_MANAGEMENT_SPEC.md).
4. **Whether `audit_read` is ever granted to a non-super-admin.** (Recommendation: yes,
   read-only, for a dedicated compliance admin, but it is a separate explicit grant.)
