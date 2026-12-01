# ScholarPath — User Data Model

Status: **Phase 1 design (not implemented).** Proposes the MongoDB collections, their
relationships, ownership and indexes. **No collections are created in this phase** and
Better Auth's existing collections are not replaced.

Related: [Roles & permissions](USER_ROLES_AND_PERMISSIONS.md) ·
[Applicant onboarding](APPLICANT_ONBOARDING_SPEC.md) ·
[Document management](DOCUMENT_MANAGEMENT_SPEC.md) ·
[Scholarship workflow](SCHOLARSHIP_APPLICATION_WORKFLOW.md) ·
[Admin workflow](ADMIN_WORKFLOW_SPEC.md) · [Roadmap](IMPLEMENTATION_ROADMAP.md)

---

## 1. Verified existing database state (read-only audit, 2026-12-01)

**Better Auth collections already exist in MongoDB** and are owned by the adapter:

| Collection | Created by | Key contents |
| --- | --- | --- |
| `user` | Better Auth | `_id` (ObjectId), `name`, `email` (unique), `emailVerified`, `createdAt`, `updatedAt`, plus additional fields `fieldOfStudy`, `deadlineAlerts` |
| `account` | Better Auth | provider `credential` or social; hashed password for credential accounts; `userId` (ObjectId) |
| `session` | Better Auth | session tokens; `userId` (ObjectId); server-held, revocable |
| `verification` | Better Auth | email-verification / token records |

Notes verified in source/DB:
- `account.userId` and `session.userId` are stored as **ObjectId**, not strings (query with
  `user._id`).
- There is **no `role` field** on `user`.
- The legacy **file-based** data (`apps/web/data/*.json`) is **not** in MongoDB: `profile.json`,
  `programmes.json`, `applications.json`, `documents.json`, `courses_import.json`. It is a
  single-user prototype and is not modelled for ownership.

**Rule:** do not duplicate Better Auth collections. Extend `user` via additional fields for
a *small* number of stable, security-relevant flags (notably `role`), and put everything
else in applicant-owned domain collections keyed by the user id.

---

## 2. Design principles

1. **One owner, many records.** An applicant's education, language, experience,
   achievements, documents and applications are **separate collections**, not one giant
   document. Each record has `ownerId`.
2. **Reference unbounded/growing lists; embed small, always-read-together sub-objects.**
   (§4 explains every decision.)
3. **Ownership is data, enforced by the server.** `ownerId` is set from the session.
4. **Statuses are separate fields on separate entities** (account vs profile vs document
   vs application).
5. **Requirements are versioned snapshots on applications**, so editing a scheme later does
   not rewrite history.
6. **Sensitive identity data is isolated** so it can be access-gated and never listed.

---

## 3. Collection catalogue (existing vs proposed)

Legend: **MVP** = needed for the first release; **Future** = explicitly later.

### 3.1 Existing — Better Auth (extended, not replaced)

| Collection | Purpose | Ownership | MVP |
| --- | --- | --- | --- |
| `user` | Identity + login + role flag | self | Existing |
| `account` | Credentials/social links | self | Existing |
| `session` | Sessions (revocable) | self | Existing |
| `verification` | Email verification tokens | self | Existing |

**Proposed additions to `user`** (via `additionalFields`, `input: false` unless noted):
- `role`: enum `applicant|admin|super_admin`, default `applicant`, **`input: false`**.
- `accountStatus`: enum `pending_verification|active|suspended|deactivated`, default
  `pending_verification` (or `active` given the current flow), server-managed.
- (already present) `fieldOfStudy`, `deadlineAlerts` — `input: true` as today.

Keep `emailVerified` as Better Auth's own field; `accountStatus` is the broader lifecycle
state and is what suspension uses.

### 3.2 Applicant-owned domain (proposed)

| Collection | Purpose | Ownership | MVP |
| --- | --- | --- | --- |
| `applicantProfile` | Personal details + profile status (1:1 with user) | `ownerId` | MVP |
| `educationRecord` | Many education entries | `ownerId` | MVP |
| `languageRecord` | Many language tests / MOI | `ownerId` | MVP |
| `experienceRecord` | Employment/internship/volunteer/research/training | `ownerId` | MVP |
| `achievementRecord` | Awards, leadership, publications, competitions, etc. | `ownerId` | MVP |
| `reference` | Referees and their letter status | `ownerId` | MVP |
| `document` | Document metadata + storage key | `ownerId` | MVP |
| `documentReview` | Immutable review decisions | reviewer + document | MVP |
| `shortlistItem` | Saved scholarships/programmes | `ownerId` | MVP |
| `application` | One applicant's pursuit of a scheme/programme | `ownerId` | MVP |
| `applicationEvent` | Append-only timeline per application | `ownerId` | MVP |

### 3.3 Platform content (proposed)

| Collection | Purpose | Ownership | MVP |
| --- | --- | --- | --- |
| `scholarshipProvider` | Funding body (Chevening, DAAD, EU) | staff-managed | MVP |
| `scholarshipScheme` | A specific call/programme of a provider | staff-managed | MVP |
| `university` | Institution or consortium | staff-managed | MVP |
| `programme` | Master's degree course | staff-managed | MVP |
| `requirement` | Eligibility + document requirements, scoped | staff-managed | MVP |

### 3.4 Administration & security (proposed)

| Collection | Purpose | Ownership | MVP |
| --- | --- | --- | --- |
| `adminPermissionAssignment` | Granular admin capability grants | staff-managed | MVP |
| `auditLog` | Immutable record of privileged/sensitive actions | system | MVP |

---

## 4. Embed vs reference decisions

| Data | Decision | Why |
| --- | --- | --- |
| Education, language, experience, achievements | **Reference** (separate collections) | Unbounded count; independently queried/updated; reused in matching and applications. |
| Grading-scale explanation | **Embed** inside `educationRecord` | Small, always read with the record, never queried alone. |
| Document metadata vs file bytes | **Split**: metadata in `document`, bytes in object storage | MongoDB is not a file store; private storage + reference is the recommended pattern. |
| Application requirement **snapshot** | **Embed** a small array in `application` | Must be frozen at application time; small and read with the application. |
| Application timeline | **Separate `applicationEvent`** | Append-only, grows over time, queried/sorted independently, auditable. (MVP alternative: capped embedded array.) |
| Eligibility/document requirements | **Separate `requirement`** with `scopeType`/`scopeId` | Edited independently, versioned, referenced by the matching engine and by snapshots. Avoids duplicating rules per scheme and per programme. |
| Shortlist | **Separate `shortlistItem`** | Different lifecycle from applications; unique per (owner, target). |
| Consortia | `university` with `type: consortium` + `members[]` (ids) | Matches Erasmus Mundus structure without a new entity for MVP. |
| Applicant personal data | **One `applicantProfile`** per user | 1:1, cohesive, avoids scattering personal fields. Sensitive fields isolated in a `sensitive` sub-document (see §5). |

---

## 5. Field sketches (indicative, not final schemas)

Types abbreviated. `ownerId` is always `ObjectId` referencing `user._id` (consistent with
Better Auth's ObjectId user ids).

```
applicantProfile {
  _id, ownerId,                  // 1:1
  fullLegalName, dateOfBirth?, nationality[], countryOfResidence,
  phone?, address?,
  intendedStudyLevel, intendedFieldOfStudy,
  profileStatus: not_started | in_progress | completed,
  sensitive: { passportNumber?, passportIssueDate?, passportExpiryDate?, passportCountry? },
  consents: { dataProcessing: bool, marketingDeadlineAlerts: bool, version, acceptedAt },
  createdAt, updatedAt
}

educationRecord {
  _id, ownerId, institution, degreeTitle, fieldOfStudy, country,
  startDate, endDate?, studyStatus: ongoing|completed|incomplete,
  result: { value, scale, gradeClass? }, gradingScaleExplanation?,
  credits?: { localCredits?, ectsEquivalent? /* only with a documented basis */ },
  courses?: [ { code?, name, credits?, grade? } ],   // small, embedded
  createdAt, updatedAt
}

languageRecord {
  _id, ownerId, testType: ielts|toefl|other|moi,
  overallScore?, subscores?, testDate?, expiryDate?, certificateDocumentId?,
  createdAt, updatedAt
}

experienceRecord {
  _id, ownerId, type: employment|internship|volunteer|research|training,
  organisation, role, location?, startDate, endDate?, isCurrent,
  description?, documentId?,
  createdAt, updatedAt
}

achievementRecord {
  _id, ownerId,
  type: leadership|volunteering|competition|award|publication|conference|community|other,
  title, organisation?, date?, description?, url?, authors?, venue?, documentId?,
  createdAt, updatedAt
}

reference {
  _id, ownerId,
  refereeName, relationship, institution?, email, phone?,
  status: not_requested|requested|agreed|received|attached,
  documentId?, applicationIds?[],
  createdAt, updatedAt
}

document {
  _id, ownerId, category, type, title,
  storageKey, originalFilename, mimeType, sizeBytes, checksum, language?,
  issueDate?, expiryDate?, issuingOrganisation?,
  version: int, supersedesId?,
  status: missing|uploading|uploaded|under_review|verified|rejected|expired|replaced,
  reviewStatus: not_reviewed|queued|in_review|approved|rejected|needs_resubmission,
  currentReviewId?, isReusable: bool,
  createdAt, updatedAt, deletedAt?
}

documentReview {
  _id, documentId, documentVersion, reviewerId,
  decision: approved|rejected|needs_resubmission,
  reason, comment, createdAt
}

shortlistItem {
  _id, ownerId, targetType: scheme|programme, targetId,
  createdAt
}

application {
  _id, ownerId, schemeId, programmeId?,
  applicationStatus: saved|preparing|ready_to_submit|submitted_external|
                     submitted_internal|under_review|interview|offer|accepted|rejected|withdrawn|expired,
  submissionMethod: external_portal|external_direct_to_institution|internal,
  submission: { submittedAt?, reference?, notes? },
  requirementsSnapshot: [ { requirementId, type, mandatory, satisfiedDocumentId?, satisfiedVersion?, status } ],
  eligibilitySnapshot?: { result, reasons[], assessedAt },
  createdAt, updatedAt
}

applicationEvent {
  _id, applicationId, ownerId, type, fromStatus?, toStatus?, note?, createdAt
}

scholarshipProvider {
  _id, name, type: government|university|foundation|consortium|other,
  country?, website?, description?, verificationStatus, sourceUrl?, lastVerifiedAt?
}

scholarshipScheme {
  _id, providerId, name, intakeYear,
  countries[], degreeLevels[],
  applicationOpenDate?, deadline: { at, timezone },
  funding: { coverage, amount?, currency?, stipend? },
  submissionMethod, officialApplicationUrl, officialSourceUrl, lastVerifiedAt?,
  verificationStatus,
  programmeIds?[]        // scheme → programmes
}

university {
  _id, name, country, type: university|consortium, members?[],
  website?, verificationStatus, sourceUrl?, lastVerifiedAt?
}

programme {
  _id, universityId, name, degreeLevel, fieldOfStudy, country?,
  ectsCredits?, durationMonths?,
  officialUrl?, officialSourceUrl?, lastVerifiedAt?, verificationStatus
}

requirement {
  _id, scopeType: scheme|programme, scopeId,
  kind: nationality|academic|language|work_experience|document|other,
  label, detail?,
  documentType?, mandatory: bool,
  rule?: { ... structured criterion for the matching engine ... },
  sourceUrl?, lastVerifiedAt?, verificationStatus
}

adminPermissionAssignment {
  _id, userId, permission,      // one of the group keys in the roles doc
  grantedBy, grantedAt, revokedAt?
}

auditLog {
  _id, actorId?, actorRole?, permissions[]?,
  action, targetType, targetId?,
  outcome, reason?, metadata?,
  createdAt
}
```

---

## 6. Relationships (ER diagram)

```mermaid
erDiagram
  USER ||--o| APPLICANT_PROFILE : has
  USER ||--o{ EDUCATION_RECORD : owns
  USER ||--o{ LANGUAGE_RECORD : owns
  USER ||--o{ EXPERIENCE_RECORD : owns
  USER ||--o{ ACHIEVEMENT_RECORD : owns
  USER ||--o{ REFERENCE : owns
  USER ||--o{ DOCUMENT : owns
  USER ||--o{ SHORTLIST_ITEM : owns
  USER ||--o{ APPLICATION : owns
  USER ||--o{ ADMIN_PERMISSION_ASSIGNMENT : granted
  USER ||--o{ AUDIT_LOG : acts

  DOCUMENT ||--o{ DOCUMENT_REVIEW : receives
  APPLICATION ||--o{ APPLICATION_EVENT : logs
  APPLICATION }o--|| SCHOLARSHIP_SCHEME : targets
  APPLICATION }o--o| PROGRAMME : targets
  APPLICATION }o--o{ DOCUMENT : satisfies

  SCHOLARSHIP_PROVIDER ||--o{ SCHOLARSHIP_SCHEME : funds
  SCHOLARSHIP_SCHEME }o--o{ PROGRAMME : covers
  UNIVERSITY ||--o{ PROGRAMME : offers
  REQUIREMENT }o--|| SCHOLARSHIP_SCHEME : scopes
  REQUIREMENT }o--|| PROGRAMME : scopes
```

MongoDB has no enforced foreign keys; the diagram expresses **logical** relationships
validated in the service layer.

---

## 7. Ownership and access rules per collection

| Collection | Applicant | Admin/super | Rule |
| --- | --- | --- | --- |
| `applicantProfile`, `educationRecord`, `languageRecord`, `experienceRecord`, `achievementRecord`, `reference`, `document`, `shortlistItem`, `application`, `applicationEvent` | RW **own only** | scoped read via permission groups | Every query filters `ownerId = session.user.id`; cross-owner access returns 404. |
| `documentReview` | read own document's reviews | RW assigned queue | Reviewer must be in the document's assigned queue; separation of duties. |
| `scholarshipProvider`, `scholarshipScheme`, `university`, `programme`, `requirement` | read published | RW with the matching `*_manage` group | Content authorship; edits audited. |
| `adminPermissionAssignment` | — | super admin only | Created/revoked by super admin; audited. |
| `auditLog` | — | read with `audit_read`; writes system-only | Append-only; never updated/deleted by users. |
| `user`, `account`, `session`, `verification` | own account/session | `applicant_accounts` / `session_revoke` scoped | Via Better Auth + server endpoints; never direct client DB access. |

---

## 8. Index recommendations

| Collection | Index | Reason |
| --- | --- | --- |
| `user` | `{ email: 1 }` unique (Better Auth already creates) | Login. |
| `user` | `{ role: 1 }` | Admin listing. |
| `educationRecord` | `{ ownerId: 1, endDate: -1 }` | Profile/eligibility reads. |
| `languageRecord` | `{ ownerId: 1, testType: 1 }` | Eligibility matching. |
| `experienceRecord` | `{ ownerId: 1, type: 1 }` | Work-experience checks. |
| `achievementRecord` | `{ ownerId: 1, type: 1 }` | Profile grouping. |
| `reference` | `{ ownerId: 1, status: 1 }` | Pending-letter tracking. |
| `document` | `{ ownerId: 1, category: 1, type: 1 }` | Library views. |
| `document` | `{ ownerId: 1, status: 1 }` | Missing/expired views. |
| `document` | `{ checksum: 1 }` | De-duplication (optional). |
| `documentReview` | `{ documentId: 1, createdAt: -1 }` | Latest review. |
| `documentReview` | `{ reviewerId: 1, createdAt: -1 }` | Reviewer history. |
| `application` | `{ ownerId: 1, applicationStatus: 1 }` | Dashboard. |
| `application` | `{ ownerId: 1, schemeId: 1, programmeId: 1 }` unique | One application per target per applicant. |
| `applicationEvent` | `{ applicationId: 1, createdAt: 1 }` | Timeline. |
| `scholarshipScheme` | `{ deadline.at: 1 }` | Deadline feeds. |
| `scholarshipScheme` | `{ countries: 1 }` | Discovery filters. |
| `programme` | `{ universityId: 1 }`, `{ fieldOfStudy: 1 }` | Browsing. |
| `requirement` | `{ scopeType: 1, scopeId: 1 }` | Load a target's requirements. |
| `adminPermissionAssignment` | `{ userId: 1 }`, `{ userId: 1, permission: 1 }` unique (active) | Authorization checks. |
| `auditLog` | `{ createdAt: -1 }`, `{ actorId: 1, createdAt: -1 }`, `{ targetType: 1, targetId: 1 }` | Audit queries. |

---

## 9. MVP vs future (data)

**MVP collections:** `user` (extended), Better Auth collections, `applicantProfile`,
`educationRecord`, `languageRecord`, `experienceRecord`, `achievementRecord`, `reference`,
`document`, `documentReview`, `shortlistItem`, `application`, `applicationEvent`,
`scholarshipProvider`, `scholarshipScheme`, `university`, `programme`, `requirement`,
`adminPermissionAssignment`, `auditLog`.

**Future (not now):** organisation/partner entities, mentor relationships, messaging,
notifications queue, analytics/event streams, payment/commission records, document
translation workflow, AI eligibility model metadata.

---

## 10. Migration note (legacy JSON → MongoDB)

The existing single-user JSON data must not be imported as-is into multi-user collections.
The migration must: assign every record an `ownerId`, map the flat `Programme` to
provider/scheme/university/programme/requirement, convert string deadlines to real
timestamps with timezones, and never import the personal scans in `apps/web/app/images/`.
Migration is **out of scope for Phase 1** and tracked in the roadmap.

---

## 11. Unresolved decisions

1. ObjectId vs string ids for domain collections (recommendation: ObjectId for Mongo-native
   consistency, exposed as strings in the API).
2. Whether `applicationEvent` is a collection or a capped embedded array in MVP.
3. Where `accountStatus` lives: `user` additional field vs `applicantProfile`. (Recommendation:
   `user`, because it must be readable at authentication time before a profile exists.)
4. Whether consortia become a first-class entity.
5. Retention durations (needs legal input).