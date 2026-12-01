# ScholarPath — Scholarship & Application Workflow

Status: **Phase 1 design (not implemented).** Defines the domain entities, the difference
between internal and external submission, eligibility handling, and application tracking.

Related: [Roles & permissions](USER_ROLES_AND_PERMISSIONS.md) ·
[Applicant onboarding](APPLICANT_ONBOARDING_SPEC.md) ·
[Document management](DOCUMENT_MANAGEMENT_SPEC.md) ·
[User data model](USER_DATA_MODEL.md) · [Roadmap](IMPLEMENTATION_ROADMAP.md)

---

## 1. The entity separation (non-negotiable)

Six different things are routinely blurred together. ScholarPath keeps them distinct:

| Entity | What it is | Example |
| --- | --- | --- |
| **Scholarship provider** | The body that funds/awards | Chevening (FCDO), DAAD, European Commission |
| **Scholarship scheme** | A specific funding call/programme of a provider | Chevening Scholarships 2027/28; DAAD EPOS |
| **University** | An institution, or a **consortium** of institutions | University of Oxford; an EMJM consortium |
| **Master's programme** | A specific degree course at a university/consortium | MSc Data Engineering (HPI Potsdam) |
| **Eligibility criteria** | The rules a scheme/programme applies | "Bachelor's degree", "≥2 years work experience", "IELTS ≥ 6.5" |
| **Application** | One applicant's pursuit of one scheme/programme | Faisal → Chevening 2027/28 |

**Why this matters:** a provider can run many schemes; a scheme can apply across many
programmes (or one); an EMJM programme *is* a consortium of universities; requirements live
at both scheme and programme level; and an application is a per-applicant instance. Collapsing
these (as the legacy JSON model does) makes eligibility, deadlines and documents wrong.

**Verified current state:** the legacy model has a flat `Programme` (in
`apps/web/lib/types.ts` / `programmes.json`) with `countries`, `consortium`, `urls`,
`requirements`, `documents`, `verificationStatus` and a `deadlineTimezone`, plus a separate
`Application`. There is **no** provider entity and **no** separate scheme/university/
requirements entities. The server has no scholarship routes at all.

---

## 2. Scheme / programme fields

For each scheme and programme, capture:

- Country/countries.
- University or consortium.
- Degree level.
- **Eligible nationalities** and eligible academic backgrounds.
- Minimum academic requirements (with the raw scale, never a silent conversion).
- Language requirements (with accepted tests and minimum scores).
- Work-experience requirements (Chevening explicitly has these).
- **Required documents** (by document `type`, mandatory/optional).
- Funding coverage.
- Application opening date and **deadline** (real date + timezone).
- **Official application URL** and **official source URL**.
- **Last verified date**.
- **Submission method** (`internal` | `external`), see §4.

### 2.1 Deadline modelling
- Store deadlines as real timestamps **with a timezone**, plus the provider's stated
  timezone. Never store a bare date string (the legacy model stores strings).
- Display in the applicant's timezone but always show the provider's deadline basis.

### 2.2 Verification labels
Carry a `verificationStatus` per record (as the legacy model already does):
`verified_official`, `official_page_found_unconfirmed`, `user_supplied`, `needs_review`,
`demo`. Only show "verified" when an official source was checked, with its date.

---

## 3. Eligibility assessment

- ScholarPath runs a **pre-check** comparing the applicant's profile to the scheme/
  programme criteria and returns `eligible` | `likely_eligible` | `ineligible` | `unknown`
  plus a **list of missing requirements** (missing document types, unmet language score,
  insufficient work experience, unclear nationality rule, etc.).
- **It is advisory only.** The UI must state that the official eligibility decision belongs
  to the provider. An AI/rule-based assessment must **never** be presented as an admission
  or award decision.
- Where a rule is ambiguous or unverifiable, the result is `unknown`, not a guess.
- Every rule shown must reference its source; unverified rules are labelled.

---

## 4. Internal vs external submission

ScholarPath must support both without overclaiming.

### 4.1 External submission (the default for MVP)
Most providers (Chevening, DAAD portal, Erasmus Mundus consortia) require submission on
**their own** system.

Flow: applicant discovers → checks eligibility → prepares documents/SOP/references →
clicks **"Open official application"** (the official URL) → completes the real application
on the provider's site → returns to ScholarPath and **records**:
- submission date,
- a confirmation reference (optional),
- notes,
- status.

ScholarPath **tracks**; it does **not** submit, approve, or represent the provider.

### 4.2 Internal submission (only when genuinely supported)
Some flows may eventually be handled inside ScholarPath (e.g. a provider partners with us).
This is **not built** and must not be implied. If and when built, it requires a provider
agreement, a defined submission record, and an explicit label. Until then every scheme is
`external`.

### 4.3 The submission-method field
`submissionMethod` on the scheme/programme:
`external_portal` | `external_direct_to_institution` | `internal` (reserved). The legacy
`urls.application` field maps to the external URL.

---

## 5. Application lifecycle (per applicant)

**Application status** is independent of account status and document status.

| `applicationStatus` | Meaning |
| --- | --- |
| `saved` | Shortlisted/considered; not started. |
| `preparing` | Gathering materials. |
| `ready_to_submit` | Materials complete; submission pending. |
| `submitted_external` | Applicant recorded submission on the provider's portal. |
| `submitted_internal` | Submitted inside ScholarPath (only if §4.2 exists). |
| `under_review` | Provider review in progress (mirrored/recorded). |
| `interview` | Applicant invited to interview (e.g. Chevening). |
| `offer` | Offer received (mirrored; not decided by us). |
| `accepted` | Applicant accepted the offer. |
| `rejected` | Outcome negative (mirrored/recorded). |
| `withdrawn` | Applicant withdrew. |
| `expired` | Deadline passed without submission. |

Each status change can carry an optional note and timestamp; the full **timeline** is kept
(append-only events) so the applicant and (scoped) support staff can see history.

### 5.1 Relationship to documents
An application references requirement **snapshots** (which document types are needed, and
which stored document/version satisfies each). Completing a document elsewhere does not
silently flip an application to `ready_to_submit`; readiness is recomputed from the
snapshot.

### 5.2 Relationship to deadlines
Deadline reminders are derived from the programme/scheme deadline and the application's
state. A reminder never fabricates urgency for an unverified deadline.

---

## 6. Applicant-facing workflow (summary)

```
Discover ─► Shortlist (saved) ─► Eligibility pre-check ─► Missing requirements
   ─► Prepare documents/SOP/references ─► Ready ─► Submit (external, recorded)
   ─► Track status timeline + deadline reminders ─► Record outcome
```

- Discovery and shortlisting require **no** document upload.
- Eligibility and missing-requirements views are the core value: they tell an applicant
  what is absent *before* they reach the provider portal.
- Comparison of schemes (already sketched in the Stitch designs) is a read-only view over
  the same entities.

---

## 7. What ScholarPath must never claim

- That it **submits** applications unless `internal` submission is built and authorised.
- That it **verifies** degrees or documents with the issuing body (`verified` = our review).
- That it **decides** eligibility, admission or awards (advisory only).
- That a deadline/requirement is current without a source and last-verified date.

---

## 8. Unresolved decisions

1. Whether one scheme can map to many programmes (recommended: yes, via a
   scheme→programme link with optional per-programme overrides).
2. Whether to model consortia as a `University` with `type: consortium` and membership
   links, or a separate `Consortium` entity (recommended: `University` + `members[]` for
   MVP; promote later if needed).
3. How much of the legacy `Programme` shape to preserve when migrating JSON → MongoDB.
4. Whether applicant comparisons and shortlists are saved server-side (recommended: yes,
   owned by the applicant) or client-only.