# ScholarPath — Applicant Onboarding Spec

Status: **Phase 1 design (not implemented).** Defines how a visitor becomes an applicant
with a usable profile. No UI or schema exists yet.

Related: [Roles & permissions](USER_ROLES_AND_PERMISSIONS.md) ·
[Document management](DOCUMENT_MANAGEMENT_SPEC.md) ·
[Scholarship workflow](SCHOLARSHIP_APPLICATION_WORKFLOW.md) ·
[User data model](USER_DATA_MODEL.md) · [Roadmap](IMPLEMENTATION_ROADMAP.md)

---

## 1. Why onboarding is designed this way

Scholarship applications fail for boring, fixable reasons: a missing transcript, a
reference letter requested too late, a deadline missed while waiting for a document. The
job of onboarding is to get an applicant to a *reusable, complete-enough profile* early,
without demanding passports and transcripts at sign-up.

Two rules drive the whole design, and both come from how real scholarship providers work:

1. **Collect identity and academics progressively, never all at once.** Providers do not
   ask for transcripts to *create an account* (see §3). We shouldn't either.
2. **Documents are requested late and specifically.** Chevening, for example, asks for
   photo ID, degree certificates and reference letters only *after* an applicant is
   shortlisted for interview — not at application. ScholarPath should mirror that reality
   instead of front-loading a document wall.

---

## 2. Verified research from comparable platforms

Sources are official unless marked. This section separates **verified facts** (what the
provider's own site says) from **ScholarPath product recommendations** (our choices).

### 2.1 Chevening Scholarships (UK) — `chevening.org`

**Verified facts**

- Applicants apply through the provider's **own online application system**, reached from
  their country/territory page. Applications open in **August** and close in **October**
  (per-country deadline; the system closes at a stated UTC time).
- After the deadline, applications are **sifted against eligibility criteria**, then
  assessed by **independent reading committees** (roughly mid-October to January).
- Applicants are **shortlisted for interview** around mid-February; **interviews** run
  March–April at British embassies/high commissions.
- Candidates invited to interview **must upload documentation at least seven working days
  before the interview**: photo ID, undergraduate education certificate/diploma, and
  **reference letters**. Documents are *not* required at first submission.
- Results are announced from mid-June; successful candidates must submit an unconditional
  UK university offer by a July deadline; study begins September/October.
- Eligibility includes **work-experience requirements**; there is **no upper age limit**;
  personal attributes (gender, religion, etc.) are explicitly not disqualifying.

**Product recommendation for ScholarPath**

- Model Chevening as an **external-submission** scholarship (the applicant submits on
  Chevening's portal; ScholarPath prepares and tracks).
- Treat **references** as a first-class, trackable asset with their own lifecycle
  (requested → received → attached), because the provider asks for them late but they take
  real-world time to obtain.
- Model the **eligibility sift** as an automated pre-check and the **reading
  committee/interview** as a *provider-side* review we only mirror in status, never decide.
- Because Chevening's document demand is a **later, interview-gated step**, support
  "required documents" that only appear once an application reaches a given status.

### 2.2 DAAD Scholarship Database (Germany) — `daad.de`

**Verified facts**

- DAAD provides a **scholarship database** with filters: country you are applying from,
  target group (e.g. graduates), **scholarship purpose**, **subject**, and programme title.
- Each programme entry states its **purpose, funding, requirements and deadline**.
- **Submission route varies:** most programmes are submitted through the **DAAD portal**,
  but programme-specific awards (e.g. Development-Related Postgraduate Courses / EPOS) must
  be submitted **directly to the course or university**. DAAD states it does **not forward**
  applications sent to it.
- DAAD disclaims the accuracy of third-party offers and tells applicants to **confirm the
  current terms** with the named contact before applying.

**Product recommendation for ScholarPath**

- Model the **submission method as a property of each scheme** (`internal` vs `external`,
  with an official URL and contact), not a global assumption.
- Store an explicit **"information for applicants" / source URL and last-verified date**
  per scheme so we can honestly show how fresh the data is.

### 2.3 Erasmus Mundus Joint Masters (EU) — `erasmus-plus.ec.europa.eu`

**Verified facts**

- Students **apply directly to the institution running the chosen programme**; there is no
  single EU application. The official **course catalogue** (EACEA) is the discovery surface.
- EMJMs are delivered by a **consortium of at least three institutions in three countries**.
- Scholarships cover **participation costs and contribute to travel, visa and a living
  allowance**.
- Duration is **1–2 academic years (60/90/120 ECTS)**; the award is a **joint degree or
  multiple degrees**.
- Applications are typically submitted **between October and January** for the following
  academic year.
- Minimum requirement: a **bachelor's degree** (or being in the final year, graduating
  before the programme starts), or an officially recognised equivalent.

**Product recommendation for ScholarPath**

- The primary entity is the **programme (consortium + universities)**, with the scheme as
  a scholarship attached to it — matching the catalogue-first structure.
- Model **consortium membership** and **per-institution requirements** explicitly.
- Represent **ECTS** as a property of a programme, and do **not** invent conversions from
  local credits (see §6.2).

### 2.4 Cross-provider synthesis

| Question | What real providers do | ScholarPath implication |
| --- | --- | --- |
| Registration | Provider's own account/app; no data wall | Keep sign-up minimal (§4) |
| Email verification | Providers verify identity later; account creation is light | Verify email, but never block account *activation* on documents |
| When academic info is collected | During the application, not at sign-up | Progressive onboarding (§5) |
| Eligibility check | Automated sift by the provider after submission | We offer a *pre-check* and label it non-authoritative |
| When documents are requested | Late and specifically (Chevening: at interview) | Request documents only when required; support late-stage requirements |
| References | Applicant supplies referees; letters requested | First-class reference tracking |
| Progress tracking | Provider tells the applicant at milestones | We mirror provider status; applicant can also self-record |
| Submission | Mix of provider portal and direct-to-institution | Per-scheme submission method |
| Review vs verification | Review = merit assessment; verification = document authenticity | Two separate concepts in our model |

**Boundary statement (repeated in every doc):** ScholarPath is an **independent discovery,
preparation and tracking platform**. It is **not** an awarding body. Where a provider
requires its own portal, the applicant submits there. We must never claim ScholarPath
submits an application, verifies a degree, or decides eligibility unless that capability
has actually been built and the provider has authorised it.

---

## 3. Applicant journey

```
                         ┌───────────────────────────────────────────────┐
  Public visitor ───────►│  Stage 1  Public registration (short)          │
  (landing / discovery)  │  name · email · password · intended study      │
                         │  nationality · residence · field of study      │
                         └───────────────┬───────────────────────────────┘
                                         │  account created, session issued
                                         ▼
                         ┌───────────────────────────────────────────────┐
                         │  Email verification                            │
                         │  account is usable; unverified shows a banner  │
                         └───────────────┬───────────────────────────────┘
                                         ▼
                         ┌───────────────────────────────────────────────┐
                         │  Stage 2  Applicant dashboard                  │
                         │  "profile completeness" prompt + next action   │
                         └───────────────┬───────────────────────────────┘
                                         ▼
   ┌───────────────────────────────────────────────────────────────────────────┐
   │  Stage 3  Guided onboarding (progressive, savable at every step)           │
   │   3a Personal    3b Education (many)   3c Language (many)                  │
   │   3d Experience  3e Achievements       3f References                       │
   └───────────────────────────────┬───────────────────────────────────────────┘
                                   ▼
                         ┌───────────────────────────────────────────────┐
                         │  Stage 4  Document repository                  │
                         │  upload only what is needed; reuse everywhere  │
                         └───────────────┬───────────────────────────────┘
                                         ▼
                         ┌───────────────────────────────────────────────┐
                         │  Stage 5  Scholarship discovery & shortlist     │
                         └───────────────┬───────────────────────────────┘
                                         ▼
                         ┌───────────────────────────────────────────────┐
                         │  Stage 6  Eligibility assessment               │
                         │  eligible / likely / ineligible / unknown      │
                         │  + missing requirements list                   │
                         └───────────────┬───────────────────────────────┘
                                         ▼
                         ┌───────────────────────────────────────────────┐
                         │  Stage 7  Application preparation              │
                         │  assemble docs, SOP, references per scheme     │
                         └───────────────┬───────────────────────────────┘
                                         ▼
              ┌──────────────────────────┴──────────────────────────┐
              ▼                                                       ▼
   ┌────────────────────────┐                          ┌────────────────────────┐
   │ External submission     │                          │ Internal submission     │
   │ open provider portal,   │                          │ (only if a provider     │
   │ we record submission    │                          │  and route are built)   │
   └───────────┬────────────┘                          └───────────┬────────────┘
               └──────────────────────┬──────────────────────────────┘
                                      ▼
                         ┌───────────────────────────────────────────────┐
                         │  Stage 8  Application tracking                 │
                         │  status timeline · deadlines · reminders        │
                         │  provider outcomes mirrored, not decided        │
                         └───────────────────────────────────────────────┘
```

**Adjustment vs the suggested baseline:** the suggested flow put documents *before*
discovery. Real providers request documents **late and specifically** (§2.1), so this
journey makes the repository available in Stage 4 but only *requires* a document when a
specific scholarship demands it (Stage 6 → 7). Discovery can therefore happen before any
document exists.

---

## 4. Stage 1 — Public registration

Keep it short. The only hard requirements are an identity and a login.

| Field | Required? | Notes |
| --- | --- | --- |
| Full name | **Required** | Display name now; full legal name is captured later (§5). |
| Email | **Required** | Unique. Used for verification and sign-in. |
| Password | **Required** | Enforced min length; never logged. |
| Nationality | Optional at sign-up | Used for eligibility pre-checks; can be completed in onboarding. |
| Country of residence | Optional at sign-up | Same. |
| Intended study level | Optional | e.g. Master's (default for MVP). |
| Intended field of study | Optional | Already collected today as `fieldOfStudy`. |
| `deadlineAlerts` opt-in | Optional | Already collected today; default on. |
| Terms + privacy acceptance | **Required** | Must be explicit, not pre-checked. |

**Never at registration:** passport scan, transcripts, CV, recommendation letters,
degree certificates, or any payment. **Never** require manual admin approval to activate an
ordinary applicant account.

Already implemented and to be preserved: unique email, min-length password, confirm
password, terms acceptance, and the two additional fields (§2 of the roles doc).

---

## 5. Stage 2/3 — Guided onboarding

Progressive and skippable. Every section saves independently; the applicant always knows
"what's missing and what's next".

### 5.1 Personal information

| Item | When collected | Why |
| --- | --- | --- |
| Full legal name | Onboarding (essential) | Required on nearly every application and on passports. |
| Date of birth | Onboarding (recommended), required when a scheme needs it | Some schemes have age/eligibility rules; not needed to browse. |
| Nationality / citizenship | Onboarding (essential) | Core eligibility dimension; may be dual. |
| Country of residence | Onboarding (essential) | Many schemes distinguish nationality from residence. |
| Contact info (phone, address) | When required | Only some schemes ask; keep optional. |
| Passport number / issue / expiry | **Only when required** | Highly sensitive; collect at the moment a scheme or a visa step needs it, never for browsing. |
| Other scheme-specific personal data | When required | e.g. disability status for accessibility support — only if relevant and with clear explanation. |

### 5.2 Education history (many records)

For each record: institution, degree title, field of study, country, start and completion
dates, study status (ongoing/completed/incomplete), result (CGPA/percentage/grade class),
maximum scale, **grading-scale explanation**, and optional credits/course information.

Rules carried over from the audit's concerns and the research:

- **Do not assume a single grading system.** Store the raw result, the scale, and a
  free-text explanation. Never coerce into a global scale silently.
- **Do not auto-convert local credits to ECTS.** ECTS belongs to Erasmus Mundus-style
  programmes as a program property; a conversion requires an authoritative national/EU
  basis we do not have. If we ever display a conversion it must be labelled as an estimate
  with its source.

### 5.3 Language proficiency (many records)

IELTS, TOEFL, other recognised tests, and **Medium-of-Instruction** certificates. Per
record: test type, overall score, sub-scores, test date, and **expiry date where the test
expires**. Language records are frequently time-limited, so expiry is modelled explicitly.

### 5.4 Professional experience

Employment history, internships, volunteering, research experience, professional
training. Common fields: organisation, role, location, start/end, current flag,
description, and optionally a link/attachment.

### 5.5 Extracurricular activities & achievements

Leadership, volunteering, competitions, awards, publications, conferences, community
involvement. Publications and conferences carry extra fields (title, venue, year, DOI/URL,
authors) because they are frequently required verbatim.

### 5.6 References

Referees are tracked because providers (Chevening explicitly) demand letters late but the
letters take time to obtain. Per reference: referee name, relationship, institution,
email, optional phone, the application(s) they support, and a status
(`not_requested → requested → agreed → received → attached`). Sensitive: a referee's
contact details are personal data for *that* person and are handled under the same privacy
rules as applicant data.

### 5.7 Profile completion ("profile status") — separate from account status

| `profileStatus` | Meaning |
| --- | --- |
| `not_started` | Nothing filled. |
| `in_progress` | At least one section started; not all essential fields done. |
| `completed` | All sections flagged *essential for MVP* are filled. |

"Completed" is **guidance, not a gate.** An applicant with an incomplete profile can still
discover scholarships and track applications. Completing the profile must never be
confused with the **account** being active (see roles doc §1).

Essential-for-MVP fields (recommendation): full legal name, nationality, country of
residence, at least one education record, and intended field. Everything else is optional
and scored toward completeness.

---

## 6. Data-quality and honesty rules

1. **No invented data.** Deadlines, universities, programmes and testimonials come from
   sources or are clearly labelled placeholders.
2. **No unverified conversion shown as fact.** Grade/credit conversions are labelled with
   their basis or omitted.
3. **Partial saves are first-class.** Onboarding is resumable; the dashboard always shows
   the next missing item.

---

## 7. Unresolved decisions

1. **Date of birth:** collect in onboarding, or only when a scheme requires it?
   (Recommendation: collect but mark optional; never required to browse.)
2. **Passport data:** dedicated encrypted field vs ordinary field with stricter access.
   (Recommendation: ordinary collection but access-gated and never displayed in lists; see
   the data model doc.)
3. **Completeness scoring:** simple checklist vs weighted score. (Recommendation:
   checklist first; weighting is a later refinement.)
4. **Where intended study level/field live:** Better Auth additional fields (as today) vs
   the applicant profile document. (Recommendation: keep the two existing sign-up fields
   for continuity, mirror the intended field into the profile so it is editable.)
