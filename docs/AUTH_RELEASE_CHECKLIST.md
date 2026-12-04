# Authentication Release Checklist

## Environment variables

Required names (never commit secret values):

| Variable | Purpose |
|---|---|
| `NODE_ENV` | `development`, `test`, or `production` |
| `PORT` | API server port (default 4000) |
| `LOG_LEVEL` | `debug`, `info`, `warn`, or `error` |
| `MONGODB_URI` | MongoDB connection string (secret) |
| `MONGODB_DB` | Database name |
| `BETTER_AUTH_SECRET` | Better Auth signing secret (secret) |
| `BETTER_AUTH_URL` | Public API base URL |
| `FRONTEND_URL` | Frontend origin for CORS |
| `CORS_ORIGINS` | Optional comma-separated CORS origin override |
| `RESEND_API_KEY` | Resend HTTP API key (secret) |
| `EMAIL_FROM` | Verified sender address |
| `NEXT_PUBLIC_API_URL` | Frontend-facing API origin |

## Email delivery (Resend)

1. Verify a sender domain with Resend.
2. Set `EMAIL_FROM` to a verified address (e.g. `no-reply@example.test`).
3. Set `RESEND_API_KEY` to a Resend API key with send permission.
4. Set `FRONTEND_URL` to the frontend origin (e.g. `http://localhost:3000`).
5. Set `BETTER_AUTH_URL` to the API origin (e.g. `http://localhost:4000`).

Email verification and password reset use Resend's HTTP API through native
`fetch`. No email SDK is installed.

## Authentication flows

### Public signup
- Creates `applicant` / `pending_verification` accounts only.
- Role and account status are server-controlled; clients cannot set them.
- Email verification activates eligible pending accounts (`pending_verification → active` only).
- Suspended and deactivated accounts are never reactivated by verification.

### Sign in
- Better Auth email/password.
- Pending users can sign in but are blocked from protected resources.
- Suspended/deactivated users have their sessions revoked.

### Email verification
- `POST /api/auth/send-verification-email` — resend (same safe response whether or not the email exists).
- `GET /api/auth/verify-email?token=...` — activates pending accounts.
- Frontend: `/verify-email` page with resend support.

### Password reset
- `POST /api/auth/request-password-reset` — sends reset link (same safe response for all emails).
- `GET /api/auth/reset-password?token=...` — displays token.
- `POST /api/auth/reset-password` — sets new password and revokes existing sessions.
- Frontend: `/forgot-password` and `/reset-password` pages.

### Sign out
- `POST /api/auth/sign-out` via `authClient.signOut()`.
- Frontend clears session and redirects to `/sign-in`.

## Account status

| Status | Can sign in | Can access protected resources | Reactivated by verification |
|---|---|---|---|
| `pending_verification` | Yes | No | Yes (`→ active`) |
| `active` | Yes | Yes | N/A |
| `suspended` | No | No | No |
| `deactivated` | No | No | No |

Suspension/deactivation revokes server-side sessions immediately.

## Role-based permissions

- `applicant` — no administrative permissions.
- `admin` — only explicitly assigned permissions.
- `super_admin` — implicit non-sensitive permissions; `documents.view_sensitive` is never automatic.

Permission checks are fresh on every request (no session caching).

## Super Admin provisioning

Use the one-time CLI (see docs/SUPER_ADMIN_PROVISIONING.md). There is no public
bootstrap endpoint and no public Super Admin signup.

## Testing

```bash
# Server tests (SQLite harness, no Mongo required)
npm test --workspace=scholarpath-api

# Full monorepo tests
npm test

# Typecheck
npm run typecheck

# Lint
npm run lint

# Production build
npm run build
```

MongoDB integration tests are gated behind `TEST_MONGODB_URI` and
`TEST_MONGODB_DB`. They are skipped when those variables are not set.

## Production release

- [ ] `BETTER_AUTH_SECRET` is a long random string (32+ characters).
- [ ] `RESEND_API_KEY` and `EMAIL_FROM` are configured with a verified sender.
- [ ] `FRONTEND_URL` and `BETTER_AUTH_URL` match the deployment origins.
- [ ] First Super Admin has been provisioned via the CLI.
- [ ] Email verification and password reset have been tested end-to-end.
- [ ] All tests pass, typecheck is clean, lint passes, build succeeds.
- [ ] No secret values are committed to version control.
