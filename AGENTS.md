<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

---

# Agent Skills (OpenCode)

This project uses selected skills installed under `.opencode/skills/` (from upstream `addyosmani/agent-skills`). They are workflow guides for the agent only — not app dependencies. Note: the installed copies are condensed from upstream; re-run `npx skills add addyosmani/agent-skills --skill <name>` on a networked machine to replace them with exact upstream files.

## Core Rules

- If a task matches an installed skill, load it with the `skill` tool before acting and follow its workflow.
- **Never commit, push, merge, or deploy unless the user explicitly asks** — this overrides any skill default that assumes commit-per-slice.
- Preserve the existing Next.js rules above; this section appends to them, never replaces them.

## Intent → Skill Mapping (installed set only)

- Framework/library-specific work (this project is Next.js 16.4.6 + React 19) → `source-driven-development` (verify in `node_modules/next/dist/docs/`)
- UI/pages/components → `frontend-ui-engineering`
- API endpoints, DTOs, module contracts → `api-and-interface-design`
- Auth, ownership, documents, secrets, user input, AI output → `security-and-hardening`
- Test/build failures, unexpected behaviour → `debugging-and-error-recovery`
- Review before merge → `code-review-and-quality`
- Session start / unsure which skill applies → `using-agent-skills`

Only these 7 skills are activated initially. Add more patterns here explicitly when a skill is installed.
