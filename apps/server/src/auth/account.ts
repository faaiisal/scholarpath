// Server-only account identity types. Roles and account status are stored on the
// Better Auth `user` document, but they are separate concepts:
//
//   role          -> what kind of identity the account is (applicant/admin/super_admin)
//   accountStatus -> whether the account may use protected resources
//
// Nothing here reads request input. These helpers only validate values that the
// server already loaded from Better Auth / MongoDB.

export const ROLES = ["applicant", "admin", "super_admin"] as const;
export type Role = (typeof ROLES)[number];

export const ACCOUNT_STATUSES = [
  "pending_verification",
  "active",
  "suspended",
  "deactivated",
] as const;
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

export interface Account {
  id: string;
  email: string;
  name: string;
  emailVerified: boolean;
  role: Role;
  accountStatus: AccountStatus;
}

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}

export function isAccountStatus(value: unknown): value is AccountStatus {
  return typeof value === "string" && (ACCOUNT_STATUSES as readonly string[]).includes(value);
}

// Converts a Better Auth session user into a validated account. Missing or
// invalid role/accountStatus values fail closed (return null) so a legacy or
// malformed record can never be treated as an active applicant.
export function parseAccount(user: unknown): Account | null {
  if (!user || typeof user !== "object") return null;

  const record = user as Record<string, unknown>;
  const id = record.id;
  const role = record.role;
  const accountStatus = record.accountStatus;

  if (typeof id !== "string" || id.length === 0) return null;
  if (!isRole(role)) return null;
  if (!isAccountStatus(accountStatus)) return null;

  return {
    id,
    email: typeof record.email === "string" ? record.email : "",
    name: typeof record.name === "string" ? record.name : "",
    emailVerified: record.emailVerified === true,
    role,
    accountStatus,
  };
}

export function isActiveAccount(account: Account): boolean {
  return account.accountStatus === "active";
}
