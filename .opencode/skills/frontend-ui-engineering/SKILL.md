---
name: frontend-ui-engineering
description: Builds production-quality, accessible, responsive user-facing UIs. Use when building or modifying interfaces and pages, creating components, implementing layouts, meeting WCAG accessibility requirements, managing state, or when the output needs to look and feel production-quality rather than AI-generated.
---

# Frontend UI Engineering

## Overview

Build production-quality, accessible, responsive UIs that look built by a design-aware engineer — not AI templates. Use the project's actual design system.

## When to Use

Building/modifying UI components or pages, layouts, responsive design, interactivity/state, fixing visual/UX issues.

## Verify With What the Project Has

Run the project's own test/type-check/lint commands. Don't install toolchains just to check your work; say what you could not run.

## Component Architecture

- Colocate component + tests; prefer **composition over configuration**.
- Keep components focused (one thing each).
- Separate data fetching (container) from presentation.
- File structure per component folder; avoid >200-line components — split them.

## State Management (simplest first)

Local `useState` → lifted state (2–3 siblings) → context (theme/auth/locale) → URL state (filters/pagination) → server state (React Query/SWR) → global store only when truly app-wide. Avoid prop drilling beyond 3 levels.

## Design System Adherence

- Use references/supplied designs as evidence (hierarchy, density, states, responsive rules), rebuild in the product's own tokens — never copy branding or exact layouts.
- **Avoid the AI aesthetic:** no purple-gradient everything, excessive gradients, rounded-everything, generic heroes, lorem ipsum, oversized uniform padding, stock card grids, shadow-heavy design.
- Consistent spacing scale; respect type hierarchy (one `h1`, don't skip levels); semantic color tokens, not raw hex; 4.5:1 text contrast; never color alone for state.

## Accessibility (WCAG 2.1 AA)

- Keyboard-accessible interactive elements (prefer real `<button>`s); label icon-only controls (`aria-label`); label every input.
- Follow WAI-ARIA APG patterns for menus/dialogs/tabs.
- Meaningful loading (skeletons/`aria-busy`), empty, error, and permission states — never blank screens.
- Responsive: mobile-first; test 320/768/1024/1440px.

## Verification

- [ ] Renders without console errors
- [ ] All interactive elements keyboard accessible
- [ ] Screen-reader structure is meaningful
- [ ] Works at 320/768/1024/1440px
- [ ] Loading/empty/error/success states handled
- [ ] Follows project design system
- [ ] No accessibility warnings in dev tools/axe where available

> Installed (condensed) from upstream addyosmani/agent-skills for ScholarPath. Project rule: never commit/push unless the user explicitly asks.
