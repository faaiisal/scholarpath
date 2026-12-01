// Centralized permission registry. This is the single source of truth for
// administrative capabilities. It deliberately contains no applicant-owned
// data rules: ownership stays a data-scope concern for a later phase.

export const PERMISSIONS = [
  "applicants.read",
  "applicants.manage",
  "applications.read",
  "documents.review",
  "documents.view_sensitive",
  "scholarships.manage",
  "universities.manage",
  "programmes.manage",
  "admins.manage",
  "permissions.manage",
  "accounts.suspend",
  "sessions.revoke",
  "audit_logs.read",
  "settings.manage",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

export interface PermissionDefinition {
  readonly description: string;
  // An admin may receive this permission through the management API.
  readonly assignableToAdmin: boolean;
  // Only a super admin may exercise this permission; it cannot be assigned.
  readonly superAdminOnly: boolean;
  // The permission is necessary but never sufficient on its own. A separate,
  // time-limited, purpose-recorded grant must be implemented in the document
  // security phase before any sensitive content route is opened.
  readonly requiresSensitiveGrant: boolean;
  // Reads of another person's private data must be audited by the route that
  // implements the permission.
  readonly auditsPrivateReads: boolean;
}

export const PERMISSION_REGISTRY: Record<Permission, PermissionDefinition> = {
  "applicants.read": {
    description:
      "Read applicant accounts and profiles within an approved support scope. Never a global applicant browser.",
    assignableToAdmin: true,
    superAdminOnly: false,
    requiresSensitiveGrant: false,
    auditsPrivateReads: true,
  },
  "applicants.manage": {
    description:
      "Modify applicant account or profile support data within an approved scope.",
    assignableToAdmin: true,
    superAdminOnly: false,
    requiresSensitiveGrant: false,
    auditsPrivateReads: false,
  },
  "applications.read": {
    description:
      "Read applicant application tracking within an approved support scope. Never all applications.",
    assignableToAdmin: true,
    superAdminOnly: false,
    requiresSensitiveGrant: false,
    auditsPrivateReads: true,
  },
  "documents.review": {
    description:
      "Review documents in an assigned review queue. Never authorize unrestricted document browsing.",
    assignableToAdmin: true,
    superAdminOnly: false,
    requiresSensitiveGrant: false,
    auditsPrivateReads: false,
  },
  "documents.view_sensitive": {
    description:
      "Restricted marker for sensitive document content. Never a permanent unrestricted grant and never implicit for a super admin.",
    assignableToAdmin: false,
    superAdminOnly: false,
    requiresSensitiveGrant: true,
    auditsPrivateReads: false,
  },
  "scholarships.manage": {
    description: "Create and edit scholarship content.",
    assignableToAdmin: true,
    superAdminOnly: false,
    requiresSensitiveGrant: false,
    auditsPrivateReads: false,
  },
  "universities.manage": {
    description: "Create and edit university and consortium content.",
    assignableToAdmin: true,
    superAdminOnly: false,
    requiresSensitiveGrant: false,
    auditsPrivateReads: false,
  },
  "programmes.manage": {
    description: "Create and edit programme content.",
    assignableToAdmin: true,
    superAdminOnly: false,
    requiresSensitiveGrant: false,
    auditsPrivateReads: false,
  },
  "admins.manage": {
    description: "Create and manage admin accounts. Super-admin-only.",
    assignableToAdmin: false,
    superAdminOnly: true,
    requiresSensitiveGrant: false,
    auditsPrivateReads: false,
  },
  "permissions.manage": {
    description: "Grant and revoke admin permissions. Super-admin-only.",
    assignableToAdmin: false,
    superAdminOnly: true,
    requiresSensitiveGrant: false,
    auditsPrivateReads: false,
  },
  "accounts.suspend": {
    description: "Suspend or reactivate applicant and admin accounts.",
    assignableToAdmin: true,
    superAdminOnly: false,
    requiresSensitiveGrant: false,
    auditsPrivateReads: false,
  },
  "sessions.revoke": {
    description: "Revoke another account's sessions.",
    assignableToAdmin: true,
    superAdminOnly: false,
    requiresSensitiveGrant: false,
    auditsPrivateReads: false,
  },
  "audit_logs.read": {
    description: "Read administrative audit logs.",
    assignableToAdmin: true,
    superAdminOnly: false,
    requiresSensitiveGrant: false,
    auditsPrivateReads: false,
  },
  "settings.manage": {
    description: "Change platform-level settings. Super-admin-only.",
    assignableToAdmin: false,
    superAdminOnly: true,
    requiresSensitiveGrant: false,
    auditsPrivateReads: false,
  },
};

export function isPermission(value: unknown): value is Permission {
  return (
    typeof value === "string" &&
    (PERMISSIONS as readonly string[]).includes(value)
  );
}

export function permissionDefinition(permission: Permission): PermissionDefinition {
  return PERMISSION_REGISTRY[permission];
}

// The only permissions an admin may receive through the management API. This
// excludes super-admin-only capabilities and the sensitive-content marker.
export const ADMIN_ASSIGNABLE_PERMISSIONS: readonly Permission[] = PERMISSIONS.filter(
  (permission) => PERMISSION_REGISTRY[permission].assignableToAdmin
);

export function isAdminAssignable(permission: Permission): boolean {
  return PERMISSION_REGISTRY[permission].assignableToAdmin;
}
