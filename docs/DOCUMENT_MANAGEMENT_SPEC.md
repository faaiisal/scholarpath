# ScholarPath — Document Management Spec

Status: **Phase 1 design (not implemented).** Defines the applicant document library, its
metadata, its lifecycle and its access rules. No upload or storage exists yet.

Related: [Roles & permissions](USER_ROLES_AND_PERMISSIONS.md) ·
[Applicant onboarding](APPLICANT_ONBOARDING_SPEC.md) ·
[Scholarship workflow](SCHOLARSHIP_APPLICATION_WORKFLOW.md) ·
[User data model](USER_DATA_MODEL.md) · [Roadmap](IMPLEMENTATION_ROADMAP.md)

---

## 1. Purpose and the one-line principle

The document repository is a **private, reusable library that belongs to one applicant**.
A document uploaded once can satisfy many scholarships. The library exists so an applicant
never scans their transcript twice and never discovers a missing document the night before
a deadline.

**Principle:** *the file lives in private storage; MongoDB holds only metadata and a
reference. A document's review status is independent of the applicant's account status and
of any application's status.*

---

## 2. Verified current state (read-only audit, 2026-12-01)

- `apps/web/data/documents.json` holds **metadata only** (a small JSON list).
- Real scanned files sit in the **source tree** under `apps/web/app/images/` — including
  passports, national IDs, transcripts and recommendation letters belonging to a real
  individual. These are **publicly reachable as static assets** and are committed to git.
  This is the single most serious data-protection problem in the repo.
- The legacy `apps/web/app/api/documents/route.ts` handler performs **no authentication**
  and **no ownership check**.
- There is **no object storage**, no upload path, no virus scanning, no signed URLs, and no
  review workflow.

Everything below is the target that replaces this.

---

## 3. Document categories

Categories are a fixed taxonomy so discovery, checklists and matching can reason about
documents. A document belongs to exactly one category.

### 3.1 Identity
Passport · Nationality/citizenship certificate · National ID (where appropriate) · Proof
of residence (when required).

### 3.2 Academic
Bachelor's degree certificate · Bachelor's transcript · Master's degree certificate (if
applicable) · Master's transcript · Other education certificates · Grading-scale
explanation · Course descriptions · Academic syllabi · Academic awards.

### 3.3 Language
IELTS · TOEFL · Other accepted language test certificates · Medium-of-Instruction
certificate.

### 3.4 Professional
CV / résumé · Employment letters · Experience certificates · Internship certificates ·
Professional training certificates · Portfolio.

### 3.5 Extracurricular
Volunteer certificates · Leadership certificates · Competition certificates · Awards ·
Research publications · Conference participation.

### 3.6 Scholarship-specific
Statement of Purpose · Motivation letter · Recommendation letters · Research proposal ·
Scholarship-specific forms · Translations · Notarised documents · Portfolio/video.

Categories 3.1–3.5 are **reusable across many applications**. 3.6 documents are usually
applicant-authored or scheme-specific and are typically produced *for* an application.

---

## 4. Document metadata

Each document record carries (see [USER_DATA_MODEL.md](USER_DATA_MODEL.md) for types):

| Field | Purpose |
| --- | --- |
| `_id` | Surrogate id. |
| `ownerId` | The applicant. Set from session; never client-assigned. |
| `category` | One of §3. |
| `type` | Specific type within category (e.g. `passport`, `bachelor_transcript`). |
| `title` | Human label. |
| `storageKey` | Opaque key in private object storage. **Never a public URL.** |
| `originalFilename` | As uploaded, sanitised for display only. |
| `mimeType` | Validated against an allow-list; not trusted from the client alone. |
| `sizeBytes` | Validated against a limit. |
| `checksum` | Content hash (e.g. SHA-256) for integrity and de-duplication. |
| `language` | Document language; drives the "needs translation" flag. |
| `issueDate` / `expiryDate` | Where applicable (passports and language tests expire). |
| `issuingOrganisation` | University, test body, employer, etc. |
| `version` | Monotonic integer per logical document (§6). |
| `supersedesId` | The prior version this replaces. |
| `status` | Lifecycle state (§5). |
| `reviewStatus` | Review state (§7) — separate from `status`. |
| `currentReviewId` | Pointer to the latest review record. |
| `isReusable` | Whether it can be attached to multiple applications. |
| `createdAt` / `updatedAt` / `deletedAt` | Timestamps; `deletedAt` for soft delete. |

---

## 5. Document status (upload/lifecycle)

| `status` | Meaning |
| --- | --- |
| `missing` | Required by an application but not yet uploaded (a *requirement snapshot*, not a stored file). |
| `uploading` | Upload initiated, not finalised. |
| `uploaded` | Stored and available; not yet submitted for review. |
| `under_review` | Queued/held for review. |
| `verified` | Passed ScholarPath's review process. |
| `rejected` | Failed review; a reason and reviewer comment are attached. |
| `expired` | Past its `expiryDate`. |
| `replaced` | Superseded by a newer version; retained for history. |

### The meaning of `verified` (must be stated in the UI)

> **Verified** means the document passed **ScholarPath's** defined review process. It does
> **not** mean the issuing university, government or organisation authenticated it.

We must never imply official authentication. This wording appears wherever `verified` is
shown.

---

## 6. Upload, replacement and versioning

- **Upload:** client requests an upload target; the server validates declared type/size,
  computes a checksum, stores the bytes in private object storage, then writes metadata.
  The client never chooses the storage path.
- **Replacement behaviour:** uploading a new file for the same logical document creates a
  **new version** and marks the previous one `replaced`. History is retained (applications
  that already referenced the old version keep their reference).
- **Deletion:** soft delete (`deletedAt`, `status` retained) with a retention window before
  hard delete; hard delete also removes the object. Deletion is always logged.
- **De-duplication (optional, later):** identical `checksum` under the same owner can be
  linked rather than re-stored.

### 6.1 File validation and scanning (requirements)

Following the [OWASP File Upload Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html):

1. **Allow-list** MIME types and extensions (PDF, common image types; add DOCX only if
   needed). Reject by default.
2. **Validate size** with a documented per-type limit.
3. **Never trust the client's `Content-Type`.** Sniff the actual file signature server-side.
4. **Store outside the web root**, with a generated, non-guessable key — never the original
   filename.
5. **Scan for malware** before a file becomes downloadable (a scanning step is required
   before any "verified/available" state is exposed to reviewers).
6. **Serve via short-lived, signed URLs** or an authenticated streaming route; never a
   permanent public URL.
7. **Set `Content-Disposition: attachment`** and a strict `Content-Type` on download to
   avoid inline execution.
8. **Never execute** user files; no server-side rendering of uploaded HTML/SVG.

---

## 7. Review model

Review is a **separate concept from upload**. A document can be `uploaded` but not yet
reviewed, or `rejected` while the account remains perfectly active.

| `reviewStatus` | Meaning |
| --- | --- |
| `not_reviewed` | No review requested/required. |
| `queued` | Waiting for a reviewer. |
| `in_review` | A reviewer is looking at it. |
| `approved` | Meets the requirement (this is what drives `status = verified`). |
| `rejected` | Does not meet the requirement; comment required. |
| `needs_resubmission` | Usable in principle but must be replaced (e.g. illegible, expired). |

**Review record** (`documentReview`) fields: `documentId` (and version), `reviewerId`,
`decision`, `reason` (enum), `comment` (free text), `createdAt`, plus an immutable audit
entry. A document may have many review records over its life; the latest governs.

**Separation of duties** (from the roles doc): a reviewer cannot review a document they
uploaded, and document review permission is **scoped to an assigned queue**, not a global
browser of everyone's files.

**Review vs verification, defined:**

- *Review* = "does this meet the stated requirement?" (a checklist/quality judgement).
- *Verification* = "did the issuing body authenticate this?" — which ScholarPath does
  **not** do. We therefore use `verified` to mean *reviewed and accepted by us*, and we say
  so plainly.

---

## 8. Reusability and scholarship-specific requirements

- Reusable documents (3.1–3.5) are uploaded once and **attached by reference** to any
  number of applications.
- A **scholarship/programme requirement** names a document `type` (or category) and whether
  it is mandatory. Requirements are data on the scheme/programme, not hard-coded.
- An **application** holds requirement *snapshots*: the set of required documents, each
  linked to either a satisfied document (with version) or marked `missing`.
- Changing a scheme's requirements later must not silently rewrite an existing
  application's snapshot.

### Missing-document indicators

- The library shows `missing` rows for any document required by a *shortlisted/shortlisted+
  application* that has no satisfying document.
- A dashboard badge counts missing documents across active applications.
- A missing indicator is derived (requirement minus satisfied document), never a stored
  file.

---

## 9. Secure access

- **Applicants:** may read/download only their own documents (ownership check on every
  request).
- **Reviewers:** only documents in their assigned queue, via short-lived signed access, and
  every download is audited.
- **Admins/super admin:** no blanket bypass; elevated access is explicit, time-boxed and
  logged (roles doc §6 rule 4).
- **Direct object access:** object storage is private; no bucket is public; keys are
  unguessable; signed URLs expire quickly.

---

## 10. Retention, deletion and privacy

*(Product recommendations; not a legal-compliance claim.)*

- **Soft delete + window:** deleted documents are recoverable for a defined window, then
  hard-deleted (metadata + object).
- **Account deletion:** triggers deletion of the applicant's documents and objects, subject
  to any legal retention we are advised to keep. (Legal review required — see §12.)
- **Expiry awareness:** expired passports/language tests are flagged, not silently used.
- **Consent:** uploading a document is an explicit action with a plain-language notice of
  what it is used for and who can see it.
- **No public files:** the committed personal scans under `apps/web/app/images/` must be
  removed from the repository and from history as a **priority remediation** (tracked in
  the roadmap; not performed in this documentation phase).

---

## 11. Storage recommendation (provider not yet selected)

- **Recommendation:** private object storage (S3-compatible) for the file bytes; MongoDB
  for metadata and the storage key. Files **outside the repo**, outside the web root.
- **Not decided:** which provider. This document deliberately does not assume one.
- **Fallback for local dev:** a private local directory served only through the
  authenticated route — never `apps/web/app/images/`.

---

## 12. Unresolved decisions

1. **Storage provider** (S3-compatible managed vs other).
2. **Virus-scanning engine** and whether scanning is synchronous (blocks availability) or
   asynchronous (file `pending_scan` until clean).
3. **Encryption at rest of sensitive identity documents:** storage-level only, or
   application-level field/object encryption with a separate key? (Recommendation:
   storage-level encryption plus strict access first; app-level for passport/ID later.)
4. **Retention duration** for deleted documents/accounts — needs legal input; do not
   invent a number.
5. **Which requirements ScholarPath labels as "verified"** in its own review process, and
   the review checklist per document type (to be written with the admin workflow doc).
