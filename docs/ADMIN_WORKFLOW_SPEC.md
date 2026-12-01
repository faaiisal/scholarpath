# ScholarPath — Admin Workflow Spec

Status: **Phase 1 design (not implemented).** Defines how staff operate: how admins are
created, what they may do, how review queues work, and what is logged. No admin UI exists.

Related: [Roles & permissions](USER_ROLES_AND_PERMISSIONS.md) ·
[Document management](DOCUMENT_MANAGEMENT_SPEC.md) ·
[Scholarship workflow](SCHOLARSHIP_APPLICATION_WORKFLOW.md) ·
[User data model](USER_DATA_MODEL.md) · [Roadmap](IMPLEMENTATION_ROADMAP.md)

---

## 1. Purpose

Admins support applicants and curate content. The design goal is **a narrow, auditable set
of capabilities instead of an unrestricted "admin panel"**. There is no single "is admin"
switch that unlocks everything; capability comes from explicit permission groups
([roles doc §5](USER_ROLES_AND_PERMISSIONS.md)).

**Verified current state:** no admin concept, no role field, no admin routes, no admin UI,
and no audit-log collection exist. The legacy JSON `audit` route is a capped in-file log,
unrelated to staff actions.

---

## 2. Admin lifecycle

### 2.1 Creation
- Admins are **created by a super admin**, never by public registration.
- Creating an admin creates a user with `role = admin` and **zero permission groups by
  default** (deny-by-default).
- The super admin then grants specific groups.

### 2.2 The first super admin
- Created **out of band** by the platform operator via a provisioning script or manual DB
  insert (decision pending — roles doc §11).
- No UI path exists to create the first super admin.

### 2.3 Removal / demotion
- Super admin can demote `admin → applicant` or revoke individual groups.
- Removing a role or group **revokes the affected sessions** so the change takes effect
  immediately (Better Auth sessions are server-held; see §6).
- All of these actions are audited.

---

## 3. Admin capability map

Each capability is gated by the permission group named in the roles doc §8. Summary of the
staff-facing surfaces:

| Surface | Minimum capability | Default access |
| --- | --- | --- |
| Applicant account support | `applicant_accounts` | Scoped read; support actions logged |
| Applicant profile review | `applicant_profiles` | Read-only unless a group also grants write |
| Document review queue | `documents_review` | Only **assigned** items, not all documents |
| Scholarship content | `scholarships_manage` | Author/edit schemes |
| University content | `universities_manage` | Author/edit universities |
| Programme content | `programmes_manage` | Author/edit Master's programmes |
| Application support | `applications_support` | View/support; no decision authority |
| Public content | `content_manage` | Landing copy, guides |
| Audit reading | `audit_read` | Read-only; typically super admin |
| Platform settings | `platform_settings` | Super admin only by default |
| Admin/permission management | `admins_manage` / `permissions_manage` | Super admin only |

**No capability grants blanket document or personal-data access.** Support read of
sensitive data is scoped and logged.

---

## 4. Core workflows

### 4.1 Document review queue

```
document.status = uploaded/under_review
        │
        ▼
  Queued by requirement type  ──►  Assigned to a reviewer with documents_review
        │                                    │
        │                                    ▼
        │                         Reviewer opens via signed, expiring URL
        │                                    │
        │              ┌─────────────────────┼───────────────────────┐
        │              ▼                     ▼                        ▼
        │         approved             rejected            needs_resubmission
        │        (doc → verified)   (comment required)     (comment required)
        │              │                     │                        │
        └──────────────┴─────────────────────┴────────────┴──► audit entry + applicant notified
```

- Reviewers see **only assigned items**. There is no "browse all applicant documents" view.
- A decision requires a reason; `rejected` and `needs_resubmission` also require a comment
  that the applicant can read.
- **Separation of duties:** you cannot review your own upload, and you cannot both change a
  file's bytes and approve it.

### 4.2 Applicant support

- Search applicant by email; view account status, profile summary and support notes
  (`applicant_accounts`).
- Support actions (e.g. trigger a verification email, add a support note) are logged.
- **Suspension/deactivation** requires the dedicated `account_suspend`/`account_deactivate`
  security actions and is always audited with a reason.

### 4.3 Content authoring (scholarships / universities / programmes)

```
Draft → Source-checked → Published → (re-verify on a schedule) → Possibly Superseded/Closed
```

Rules:
- Every scheme/programme/programme requirement must record an **official source URL** and a
  **last-verified date** ([scholarship workflow doc](SCHOLARSHIP_APPLICATION_WORKFLOW.md)).
- Nothing is published as "verified" without a source; unverified content is labelled
  `needs_review` or `demo` and shown as such to applicants.
- Editing a published item is audited; changing requirements does **not** retroactively
  rewrite existing applications' requirement snapshots.

### 4.4 Application support

- View an applicant's application tracking to help them (`applications_support`), read-only.
- Admins **never** change an application's outcome. Outcomes are either recorded by the
  applicant (their own submission) or mirrored from a provider. ScholarPath does not decide
  admissions or awards.

---

## 5. Audit logging

Every privileged or sensitive action writes an **immutable** audit record
(`auditLog` collection; see data model doc):

- actor (`userId`, role, permission groups at time of action),
- action, target type and id,
- outcome,
- scope/reason where relevant,
- timestamp and request metadata (ip/ua hashed or truncated as appropriate).

Mandatory-to-log (non-exhaustive): admin/permission changes, role changes, account
suspend/deactivate/reactivate, session revocation, document view/download by staff,
document review decisions, content publish/edit/delete, settings changes, exports of
personal data.

**Routine public reads are not logged.** Reads of other people's private data are.

---

## 6. Sessions, suspension, deactivation

Account status (roles doc) interacts with Better Auth sessions as follows:

| Account status | Sessions | Effect |
| --- | --- | --- |
| `pending_verification` | allowed | Usable; unverified banner shown. |
| `active` | allowed | Normal. |
| `suspended` | **revoked** | All sessions invalidated; sign-in blocked with a reason. |
| `deactivated` | **revoked** | Sign-in blocked; data retained per retention policy. |

Because Better Auth stores sessions **server-side** (the `session` collection), status
changes delete the user's session records so the change is immediate — not merely a flag
checked later. This is a security requirement, not an optimisation.

---

## 7. Admin UI boundaries (design constraints for the future build)

- Admin surfaces live behind server-enforced checks; the UI hides what a role cannot do for
  clarity only.
- No admin screen exposes a raw document browser or a raw database browser.
- Destructive operations require an explicit confirmation and a reason.
- Sensitive values (passport numbers, full document contents) are never shown in list
  views; they require an intentional, logged open.

---

## 8. Unresolved decisions

1. First super admin provisioning mechanism (shared with roles doc).
2. Whether an admin may hold multiple permission groups simultaneously (recommended: yes)
   and whether any groups are mutually exclusive (recommended: `documents_review` is
   exclusive with content authorship on the *same* document, by separation of duties).
3. Notification channel for applicants on review decisions (in-app only, or email too).
4. Whether a super admin can act as a reviewer (recommended: yes, but their reviews are
   logged under the super-admin role).
