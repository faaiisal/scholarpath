# ScholarPath-Server (placeholder)

Reserved for a future standalone ScholarPath backend (e.g. Express + MongoDB).

The ScholarPath web app (`../ScholarPath/apps/web`) currently runs standalone:

- Local JSON storage in `apps/web/data/` (default)
- Optional MongoDB via `MONGODB_URI` / `MONGODB_DB=scholarpath`

This folder is intentionally empty so git tracks the intended service boundary.
Add the API here when the shared backend is built; keep web-only code in `ScholarPath/`.
