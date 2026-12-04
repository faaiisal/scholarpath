# Super Admin Provisioning

One-time CLI process for creating the first Super Admin account. There is no
public Super Admin signup and no public bootstrap endpoint.

## Prerequisites

1. An account must already exist through public signup (`/sign-up`).
2. The account's email must be verified through the email verification flow.
3. The account's status must be `active`.

## Environment variables

The following must be set in `apps/server/.env`:

- `MONGODB_URI` — MongoDB connection string.
- `MONGODB_DB` — Database name.
- `BETTER_AUTH_SECRET` — Better Auth secret.
- `NODE_ENV` — `development`, `test`, or `production`.

## Usage

Preview (dry run — no changes):

```bash
cd apps/server
npx tsx src/cli/promote-super-admin.ts --email operator@example.test --dry-run
```

Promote (requires explicit `--confirm`):

```bash
cd apps/server
npx tsx src/cli/promote-super-admin.ts --email operator@example.test --confirm
```

## Security properties

- The target account must already exist, be email-verified, and be active.
- A Super Admin can only be created once. A second attempt is rejected.
- A singleton MongoDB lock prevents concurrent bootstrap attempts.
- The role change and audit entry run in one MongoDB transaction.
- If the audit write fails, the role change is rolled back — no partial state.
- No credentials, tokens, or secret values are logged.
- No public endpoint exists for Super Admin creation.

## Idempotency

Running the CLI multiple times with `--confirm` after a successful promotion
returns an error ("A Super Admin already exists"). It never silently replaces
an existing Super Admin.

## Audit

Every bootstrap attempt is recorded in the `auditLog` collection with action
`super_admin.bootstrap`, including the actor (`cli:super-admin-bootstrap`),
target user id, previous role, and outcome.
