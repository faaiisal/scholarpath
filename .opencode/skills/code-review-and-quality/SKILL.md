---
name: code-review-and-quality
description: Conducts multi-axis code review. Use before merging any change. Use when reviewing code written by yourself, another agent, or a human. Use when you need to assess code quality across multiple dimensions before it enters the main branch. Use when asked to review a diff or a pull request, even when the diff is pasted inline and the review looks quick to do from reading it.
---

# Code Review and Quality

## Overview

Multi-dimensional review before merge — no exceptions. Five axes: correctness, readability, architecture, security, performance. **Approval standard:** approve when the change definitely improves overall code health, even if imperfect. Don't block for style preference when conventions are followed.

## The Five Axes

1. **Correctness:** matches spec; edge cases (null/empty/boundary); error paths; tests actually test behaviour; off-by-ones/races/state issues.
2. **Readability & simplicity:** descriptive names; straightforward flow; fewer lines if possible; abstractions earning complexity; no dead code; no conditionals bolted onto unrelated flows (missing model/dispatcher signal).
3. **Architecture:** follows existing patterns (justify new ones); clean boundaries; no duplication; dependencies flow one way; refactors reduce concepts held, not just relocate complexity; feature logic stays in its owning layer; explicit type boundaries over gratuitous `any`/silent fallbacks.
4. **Security:** input validated/sanitized; no secrets in code/logs; authZ checked; queries parameterized; output encoded; external data treated as untrusted at boundaries.
5. **Performance:** no N+1; no unbounded loops/fetches; async where needed; no needless re-renders; pagination on lists.

## Structural Remedies

When flagging structure, propose the move: replace conditional chains with a typed model/dispatcher; collapse duplicate branches; separate orchestration from business logic; move feature logic to its owner; reuse the canonical helper; make type boundaries explicit; delete pass-through wrappers; extract helpers/split large files.

## Change Sizing

~100 changed lines good; ~300 acceptable single-logical-change; ~1000 too large — split (stack / by file group / horizontal / vertical). Watch total file size (~1000 lines is an inspection signal). Separate refactoring from feature work. Descriptions: imperative first line + body explaining what/why/decisions. Anti-patterns: "Fix bug", "Phase 1".

## Review Process

1. **Context first:** intent, expected behaviour change.
2. **Tests first:** exist? behaviour-not-implementation? edge cases? Would they catch regression? (Invert a condition and run — a mutation staying green is a finding.)
3. **Implementation** per file across the five axes.
4. **Categorize findings** by severity — no prefix = required; **Critical:** blocks merge; **Nit:** minor/optional; **Optional/Consider:** suggestion; **FYI:** informational. Lead with correctness/security. Drop findings ruled out by callers/guards/tests; label pre-existing defects separately. Zero findings is valid — don't invent any.
5. **Verify the verification:** tests run? build? manual/runtime evidence? Confirm checkout/ref before trusting evidence from a dirty tree.

## Dependency Discipline

Before adding: does existing stack solve it? size? maintenance? vulnerabilities (`npm audit`)? licence? Prefer stdlib/existing utils. Upgrades: read changelog/migrations, one dependency per change, green suite before+after, review lockfile diff, never hand-edit lockfile.

## Red Flags

Merges without review; test-pass-only reviews; "LGTM" without evidence; security changes unreviewed; huge PRs; no regression tests for fixes; unlabelled severity; accepted "clean up later"; complexity relocated not reduced; growth past file-size boundary; silent fallbacks hiding invariants; bulk version bumps without changelogs.

## Verification

- [ ] Critical/Required resolved or explicitly deferred with reason
- [ ] Tests pass; build succeeds
- [ ] Verification story documented
- [ ] Dependency upgrades changelog-reviewed, isolated, green-suite verified

> Installed (condensed) from upstream addyosmani/agent-skills for ScholarPath. Project rule: never commit/push unless the user explicitly asks.
