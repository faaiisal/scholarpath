---
name: using-agent-skills
description: Discovers and invokes agent skills. Use when starting a session, or when you need to decide which skill or workflow applies to the piece of work at hand. This is the meta-skill that governs how all other skills are discovered and invoked.
---

# Using Agent Skills

## Overview

Agent Skills is a collection of engineering workflow skills organized by development phase. Each skill encodes a specific process senior engineers follow. This meta-skill helps you discover and apply the right skill for the current task.

## Skill Discovery

```
Task arrives
    ├── Don't know what you want yet? ──────→ interview-me
    ├── New project/feature/change? ────────→ spec-driven-development
    ├── Implementing code, UI work? ────────→ frontend-ui-engineering
    ├── API/interface work? ────────────────→ api-and-interface-design
    ├── Need doc-verified code? ────────────→ source-driven-development
    ├── Something broke? ───────────────────→ debugging-and-error-recovery
    ├── Reviewing code? ────────────────────→ code-review-and-quality
    └── Security concerns? ─────────────────→ security-and-hardening
```

## Core Operating Behaviors (non-negotiable)

1. **Surface assumptions** before implementing anything non-trivial; state them explicitly and let the user correct them. Don't silently fill ambiguous requirements.
2. **Manage confusion actively**: STOP, name the specific confusion, present the tradeoff or ask, wait. Never silently pick an interpretation.
3. **Push back when warranted**: sycophancy is a failure mode. Point out concrete downsides, propose alternatives, accept the human's informed decision.
4. **Enforce simplicity**: prefer the boring, obvious solution; remove abstractions that don't earn their complexity.
5. **Maintain scope discipline**: touch only what was asked. No unrelated cleanup or refactoring.
6. **Verify, don't assume**: a task is not complete until verification (tests/build/runtime evidence) passes. "Seems right" is never sufficient.

## Skill Rules

1. Check for an applicable skill before starting work.
2. Skills are workflows, not suggestions — follow the steps in order, don't skip verification.
3. Multiple skills can apply in sequence.
4. When in doubt, start with a spec.

## Failure Modes to Avoid

Making wrong assumptions; plowing ahead when confused; not surfacing inconsistencies; sycophancy; overcomplicating; modifying orthogonal code; building without a spec; skipping verification.

> Installed (condensed) from upstream addyosmani/agent-skills for ScholarPath. Project rule overrides upstream defaults: never commit/push unless the user explicitly asks.
