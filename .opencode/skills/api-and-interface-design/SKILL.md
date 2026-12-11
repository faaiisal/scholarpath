---
name: api-and-interface-design
description: Guides stable API and interface design. Use when designing APIs, module boundaries, or any public interface. Use when creating REST or GraphQL endpoints, defining type contracts between modules, or establishing boundaries between frontend and backend.
---

# API and Interface Design

## Overview

Design stable, well-documented interfaces that are hard to misuse: make the right thing easy and the wrong thing hard.

## Core Principles

- **Hyrum's Law:** every observable behaviour (even undocumented quirks) becomes a depended-upon contract. Be intentional about what you expose; don't leak implementation details; plan deprecation at design time.
- **One-Version Rule:** avoid forcing consumers to choose versions; extend rather than fork.
- **Contract first:** define typed input/output contracts before implementing.
- **Consistent error semantics:** one strategy everywhere (e.g. HTTP status + structured `{code, message, details}` body). 400 invalid data, 401 unauthenticated, 403 unauthorized, 404 not found, 409 conflict, 422 validation, 500 server (never expose internals).
- **Validate at boundaries only** (route handlers, form handlers, external responses — always treat third-party responses as untrusted). Trust validated internal code.
- **Prefer addition over modification:** new fields optional; never change/remove existing field types.
- **Predictable naming:** plural-noun REST resources, camelCase params/fields, `is/has/can` booleans.
- **Idempotency:** if you accept an `Idempotency-Key`, honour it — derive it from intent (client-generated per intent, stable across retries), claim atomically (unique constraint, not check-then-act), fail loudly on key reuse with a different payload, decide the in-flight-duplicate response deliberately (409/wait/202), and retain keys beyond the longest retry chain.

## REST Patterns

- `GET/POST /api/tasks`, `GET/PATCH/DELETE /api/tasks/:id`, sub-resources for nested data.
- Paginate list endpoints from the start (`page/pageSize/sortBy`, response includes totals).
- Filter via query params; PATCH = partial update (only provided fields change).

## TypeScript Patterns

- Discriminated unions for variants (explicit state shapes, type narrowing).
- Separate input vs output types (outputs include server-generated fields).
- Branded types for IDs to prevent cross-use mistakes.

## Red Flags

- Inconsistent error formats; validation scattered internally; breaking field changes; verb-based URLs; unpaginated lists; accepting idempotency keys you don't enforce; third-party responses used unvalidated.

## Verification

- [ ] Typed input/output schemas on every endpoint
- [ ] Single consistent error format
- [ ] Validation at boundaries only
- [ ] Pagination on lists
- [ ] New fields additive/optional
- [ ] Naming conventions consistent
- [ ] State-changing endpoints retry-safe or documented unsafe

> Installed (condensed) from upstream addyosmani/agent-skills for ScholarPath. Project rule: never commit/push unless the user explicitly asks.
