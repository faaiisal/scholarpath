# ScholarPath Development Progress

**Nothing is production-ready. The UI pages work, and everything under them is unprotected.** Statuses come from the Phase 0 audit.

Statuses: Complete, Partially Complete, Not Started, Needs Refactoring, Needs Verification.

| Module | Status | Existing | Missing | Risk | Next step |
| --- | --- | --- | --- | --- | --- |
| Dashboard | Needs Verification | Programme cards, assessment lookup | Error states, responsive check | Heuristic shown as fit | Read `app/page.tsx` fully |
| Programmes list and detail | Partially Complete | Search, filter, detail, create, update | Validation on update, delete, labels | Unvalidated `PUT` | Add schema to `PUT` (Phase 1 or later) |
| Profile and match | Needs Refactoring | View and edit basics, degrees, courses | Validation feedback, owner, English, multi-applicant | Single-object model | Model in Phase 4 |
| Checklist | Partially Complete | Per-application checklist and status | Status sync with programme, errors | Duplicate status | Single source of truth in Phase 4 |
| Sources and audit | Partially Complete | Audit list, document metadata | Audit on most writes, pagination | Audit cap of 500 | Log all writes in Phase 3 |
| Documents | Partially Complete | Metadata list | Upload, storage, download, verification | Personal scans in source tree | Phase 5 |
| Seed | Needs Refactoring | Seeds all files | Idempotent IDs, guard | Programme ID mismatch, unguarded | Phase 1 |
| Export and import | Needs Refactoring | Full JSON export and import | Auth, validation | Unauthenticated overwrite | Phase 3 |
| Matching | Needs Refactoring | Keyword heuristic | Verified rules | False confidence | Phase 7 |
| Persistence (JSON) | Needs Refactoring | Atomic write | Corrupt-file safety, locking | Silent overwrite | Phase 1 |
| Authentication | Not Started | Nothing | Better Auth, sessions, roles | Personal data unprotected | Phase 3 |
| Database (MongoDB) | Not Started | Config name only | Connection, models, indexes | None until used | Phase 3–4 |
| Express server | Not Started | Empty folder | Everything | Two backends | Phase 2 |
| Design system | Needs Refactoring | shadcn installed, neutral tokens | Brand tokens, Inter, shared components | Visual mismatch | Phase 6 |
| Accessibility | Needs Verification | None checked | Labels, states, contrast | Unknown | Phase 6 |
| Tests | Needs Verification | 7 unit tests in 3 files | API tests, runner fails on this sandbox | Unknown pass state | Run on Mac |
| Docs | Partially Complete | `README`, `CLAUDE.md`, `AGENTS.md` | Matches code (courses API, Express plan) | Drift | Update in Phase 2 |

## Design system checklist

- [ ] Inter loaded
- [ ] `#F5D90A` primary applied
- [ ] `#FBF9F9` background applied
- [ ] Radius decided and applied (two conflicting specs)
- [ ] Shared Button, Card, Input, Badge used by pages
- [ ] Focus states and contrast verified
- [ ] Responsive checked at mobile, tablet, desktop

## Open questions for you

Which `DESIGN.md` radius is correct, 8px or the pill style? Express or Next route handlers for the API? Should the seed data stay in git or move out?
