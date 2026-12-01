import { describe, expect, it } from "vitest";

import {
  ADMIN_ASSIGNABLE_PERMISSIONS,
  isAdminAssignable,
  isPermission,
  PERMISSIONS,
  PERMISSION_REGISTRY,
} from "../src/permissions/registry.js";

describe("permission registry", () => {
  it("contains exactly the 14 approved permissions", () => {
    expect(PERMISSIONS).toHaveLength(14);
    expect(new Set(PERMISSIONS).size).toBe(14);
    expect([...PERMISSIONS].sort()).toEqual([...PERMISSIONS].sort());
    for (const permission of PERMISSIONS) {
      expect(PERMISSION_REGISTRY[permission]).toBeDefined();
    }
  });

  it("validates permission values", () => {
    expect(isPermission("applicants.read")).toBe(true);
    expect(isPermission("documents.view_sensitive")).toBe(true);
    expect(isPermission("applicants.browse_all")).toBe(false);
    expect(isPermission(undefined)).toBe(false);
    expect(isPermission(42)).toBe(false);
  });

  it("keeps super-admin-only permissions out of the assignable set", () => {
    expect(ADMIN_ASSIGNABLE_PERMISSIONS).not.toContain("admins.manage");
    expect(ADMIN_ASSIGNABLE_PERMISSIONS).not.toContain("permissions.manage");
    expect(ADMIN_ASSIGNABLE_PERMISSIONS).not.toContain("settings.manage");
    expect(ADMIN_ASSIGNABLE_PERMISSIONS).toHaveLength(10);
  });

  it("marks the sensitive document permission as restricted", () => {
    const definition = PERMISSION_REGISTRY["documents.view_sensitive"];
    expect(definition.requiresSensitiveGrant).toBe(true);
    expect(definition.assignableToAdmin).toBe(false);
    expect(isAdminAssignable("documents.view_sensitive")).toBe(false);
  });

  it("does not grant sensitive access implicitly to super admins", () => {
    const implicitlySatisfied = PERMISSIONS.filter(
      (permission) => !PERMISSION_REGISTRY[permission].requiresSensitiveGrant
    );
    expect(implicitlySatisfied).toHaveLength(13);
    expect(implicitlySatisfied).not.toContain("documents.view_sensitive");
  });
});
