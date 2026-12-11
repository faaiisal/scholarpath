---
name: security-and-hardening
description: Hardens code against vulnerabilities. Use when auditing an input handler for vulnerabilities, when handling user input, authentication, data storage, or external integrations, or when checking a login flow is safe against the OWASP Top Ten. Use when building any feature that accepts untrusted data, manages user sessions or session cookies, or interacts with third-party services. Use when auditing dependencies for known vulnerabilities, triaging package-manager audit findings, or assessing supply-chain risk in a new package. Use when personal data or privacy compliance (GDPR, CCPA) is involved.
---

# Security and Hardening

## Overview

Treat every external input as hostile, every secret as sacred, and every authorization check as mandatory. Security has no later phase — it is a constraint on every line touching user data, auth, or external systems.

## Process: Threat Model First

Before hardening: map trust boundaries (HTTP requests, forms, uploads, third-party APIs, LLM output, filenames/paths from anywhere); name the assets; run STRIDE (Spoofing, Tampering, Repudiation, Information disclosure, Denial of service, Elevation of privilege) per boundary; write abuse cases next to use cases and make them your first tests.

## Always Do

- Validate all external input at the boundary (schema, allowlist, lengths, enums)
- Parameterize all database queries
- Encode output (framework auto-escaping); HTTPS everywhere
- Hash passwords (bcrypt/scrypt/argon2); secrets from environment only
- Security headers (CSP, HSTS, X-Frame-Options, X-Content-Type-Options)
- httpOnly, secure, sameSite session cookies with bounded maxAge
- Authorization (not just authentication) on every request — owner/permission per resource (IDOR)
- Run the package manager's native audit against the committed lockfile before releases; triage by reachability; never `audit fix --force`

## Ask First (human approval)

New/changed auth flows, new sensitive-data categories, new external integrations, CORS changes, new upload handlers, rate-limit changes, elevated permissions.

## Never Do

- Never commit secrets; never log sensitive data; never trust client-side validation; never disable security headers for convenience; never `eval`/`innerHTML` with user data; never store auth tokens in client-accessible storage; never expose stack traces/internal errors; never expose permanent public URLs for private files.

## Key Areas

- **Injection/XSS/access control:** parameterized queries, encoded output, per-resource authorization.
- **Uploads:** allowlist MIME, cap size, verify content when it matters (extension proves nothing).
- **SSRF:** any user-influenced URL fetched server-side must allowlist scheme+host, reject private/reserved addresses, forbid redirects.
- **Destructive ops on derived paths:** resolved target must sit under an allowlisted root, below depth 1, with ownership evidence read before acting.
- **Rate limiting:** auth strictly; shared store once >1 instance (in-memory silently multiplies).
- **Privacy:** classify fields (non-personal/PII/sensitive), collect only for a stated purpose, retention + working deletion/export, consent gates third-party/LLM sharing and is auditable.
- **AI/LLM (OWASP LLM 2025):** model output is untrusted input — validate against schema, never into eval/SQL/shell/DOM; prompts can be hijacked by untrusted context; keep secrets/other tenants' data/full system prompts out of context; cap tokens/rate/recursion; confirm destructive actions.

## Verification

- [ ] No unmitigated reachable critical/high audit findings
- [ ] No secrets in source or history
- [ ] All input validated at boundaries
- [ ] AuthZ checked on every protected endpoint
- [ ] Security headers present; errors generic externally
- [ ] Rate limiting active (shared store if multi-instance)
- [ ] SSRF allowlists in place
- [ ] LLM output validated/encoded before use
- [ ] Personal data classified, minimized, retention-bound, deletable/exportable

> Installed (condensed) from upstream addyosmani/agent-skills for ScholarPath. Project rule: never commit/push unless the user explicitly asks.
