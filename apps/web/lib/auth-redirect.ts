// Presentation-only redirect mapping. The server still authorizes every
// protected route; this helper only decides where a browser should land after
// a successful sign-in. It is deliberately a pure function so the full
// account-state matrix can be unit tested without a router.
export interface RedirectAccount {
  role?: string | null;
  accountStatus?: string | null;
}

export function redirectPathForAccount(
  account: RedirectAccount | null | undefined
): string | null {
  if (!account) return null;

  // Status takes precedence: a pending or restricted staff account must not
  // reach a protected dashboard before its account state allows it.
  switch (account.accountStatus) {
    case "pending_verification":
      return "/verify-email";
    case "suspended":
    case "deactivated":
      return "/account-status";
    case "active":
      return account.role === "admin" || account.role === "super_admin"
        ? "/admin/dashboard"
        : "/dashboard";
    default:
      return null;
  }
}
