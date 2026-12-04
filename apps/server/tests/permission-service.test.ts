import { beforeEach, describe, expect, it } from "vitest";

import { createPermissionService, PermissionServiceError } from "../src/permissions/service.js";
import {
  fakeAccount,
  FakeUpdateUserRole,
  MemoryAccountLookup,
  MemoryAssignmentRepository,
  MemoryAuditRepository,
  TestTransactionRunner,
} from "./support/permission-fakes.js";

function setup() {
  const assignments = new MemoryAssignmentRepository();
  const audit = new MemoryAuditRepository();
  const transactions = new TestTransactionRunner(assignments, audit);
  const accounts = new MemoryAccountLookup();
  const updateUserRole = new FakeUpdateUserRole();
  const service = createPermissionService({
    assignments,
    audit,
    transactions,
    accounts,
    transactionalAccounts: accounts,
    updateUserRole: updateUserRole.update.bind(updateUserRole),
  });

  const superAdmin = fakeAccount("super-1", "super_admin");
  const admin = fakeAccount("admin-1", "admin");
  accounts.set(superAdmin);
  accounts.set(admin);

  return {
    service,
    assignments,
    audit,
    transactions,
    accounts,
    superAdmin,
    admin,
    input: {
      targetUserId: admin.id,
      permission: "applicants.read",
      reason: "Support access for term 1",
    },
  };
}

async function expectServiceError(
  promise: Promise<unknown>,
  code: string,
  status: number
): Promise<void> {
  try {
    await promise;
    throw new Error(`Expected PermissionServiceError ${code}`);
  } catch (err) {
    expect(err).toBeInstanceOf(PermissionServiceError);
    const serviceError = err as PermissionServiceError;
    expect(serviceError.code).toBe(code);
    expect(serviceError.status).toBe(status);
  }
}

describe("permission service", () => {
  let ctx: ReturnType<typeof setup>;

  beforeEach(() => {
    ctx = setup();
    ctx.accounts.clearTransactionPatches();
  });

  describe("grant", () => {
    it("grants an assignable permission and writes one audit record atomically", async () => {
      const result = await ctx.service.grant(ctx.superAdmin, ctx.input);

      expect(result.alreadyActive).toBe(false);
      expect(result.assignment.permission).toBe("applicants.read");
      expect(result.assignment.userId).toBe(ctx.admin.id);
      expect(result.assignment.revokedAt).toBeNull();
      expect(await ctx.service.hasActiveAssignment(ctx.admin.id, "applicants.read")).toBe(true);

      expect(ctx.audit.entries).toHaveLength(1);
      expect(ctx.audit.entries[0]).toMatchObject({
        action: "permission.grant",
        outcome: "success",
        actorId: ctx.superAdmin.id,
        actorRole: "super_admin",
        targetId: ctx.admin.id,
        permission: "applicants.read",
      });
      expect(JSON.stringify(ctx.audit.entries[0])).not.toMatch(/password|token/i);
    });

    it("is idempotent for a duplicate active grant but still audits the request", async () => {
      await ctx.service.grant(ctx.superAdmin, ctx.input);
      const second = await ctx.service.grant(ctx.superAdmin, ctx.input);

      expect(second.alreadyActive).toBe(true);
      expect(await ctx.assignments.listActiveByUser(ctx.admin.id)).toHaveLength(1);
      expect(ctx.audit.entries).toHaveLength(2);
    });

    it("reactivates a revoked assignment without creating a duplicate row", async () => {
      await ctx.service.grant(ctx.superAdmin, ctx.input);
      await ctx.service.revoke(ctx.superAdmin, ctx.input);
      const again = await ctx.service.grant(ctx.superAdmin, ctx.input);

      expect(again.alreadyActive).toBe(false);
      expect(again.assignment.revokedAt).toBeNull();
      expect(await ctx.assignments.listActiveByUser(ctx.admin.id)).toHaveLength(1);
      expect(ctx.audit.entries.map((entry) => entry.action)).toEqual([
        "permission.grant",
        "permission.revoke",
        "permission.grant",
      ]);
    });

    it("rejects an unknown permission", async () => {
      await expectServiceError(
        ctx.service.grant(ctx.superAdmin, { ...ctx.input, permission: "not.a.permission" }),
        "invalid_permission",
        400
      );
      expect(ctx.audit.entries).toHaveLength(0);
    });

    it("rejects super-admin-only permissions for an admin target", async () => {
      for (const permission of ["permissions.manage", "admins.manage", "settings.manage"]) {
        await expectServiceError(
          ctx.service.grant(ctx.superAdmin, { ...ctx.input, permission }),
          "permission_not_assignable",
          400
        );
      }
      expect(await ctx.assignments.listActiveByUser(ctx.admin.id)).toHaveLength(0);
    });

    it("rejects the sensitive document permission", async () => {
      await expectServiceError(
        ctx.service.grant(ctx.superAdmin, {
          ...ctx.input,
          permission: "documents.view_sensitive",
        }),
        "permission_not_assignable",
        400
      );
      expect(await ctx.assignments.listActiveByUser(ctx.admin.id)).toHaveLength(0);
    });

    it("rejects an admin actor", async () => {
      await expectServiceError(
        ctx.service.grant(ctx.admin, ctx.input),
        "actor_not_super_admin",
        403
      );
    });

    it("rejects self-grant", async () => {
      await expectServiceError(
        ctx.service.grant(ctx.superAdmin, {
          ...ctx.input,
          targetUserId: ctx.superAdmin.id,
        }),
        "self_management_forbidden",
        403
      );
    });

    it("rejects a missing target", async () => {
      await expectServiceError(
        ctx.service.grant(ctx.superAdmin, { ...ctx.input, targetUserId: "missing" }),
        "account_not_found",
        404
      );
    });

    it("rejects an applicant target", async () => {
      ctx.accounts.set(fakeAccount("applicant-1", "applicant"));
      await expectServiceError(
        ctx.service.grant(ctx.superAdmin, { ...ctx.input, targetUserId: "applicant-1" }),
        "target_not_admin",
        400
      );
    });

    it("rejects a super-admin target", async () => {
      ctx.accounts.set(fakeAccount("super-2", "super_admin"));
      await expectServiceError(
        ctx.service.grant(ctx.superAdmin, { ...ctx.input, targetUserId: "super-2" }),
        "target_not_admin",
        400
      );
    });

    it("rejects an inactive admin target", async () => {
      ctx.accounts.set(fakeAccount("admin-suspended", "admin", "suspended"));
      await expectServiceError(
        ctx.service.grant(ctx.superAdmin, {
          ...ctx.input,
          targetUserId: "admin-suspended",
        }),
        "target_not_active",
        409
      );
    });

    it("revalidates and aborts when the target is suspended inside the transaction", async () => {
      ctx.accounts.setTransactionPatch(ctx.admin.id, {
        accountStatus: "suspended",
      });

      await expectServiceError(
        ctx.service.grant(ctx.superAdmin, ctx.input),
        "target_not_active",
        409
      );

      expect(await ctx.assignments.listActiveByUser(ctx.admin.id)).toHaveLength(0);
      expect(ctx.audit.entries).toHaveLength(0);
    });

    it("revalidates and aborts when the target is deactivated inside the transaction", async () => {
      ctx.accounts.setTransactionPatch(ctx.admin.id, {
        accountStatus: "deactivated",
      });

      await expectServiceError(
        ctx.service.grant(ctx.superAdmin, ctx.input),
        "target_not_active",
        409
      );

      expect(await ctx.assignments.listActiveByUser(ctx.admin.id)).toHaveLength(0);
      expect(ctx.audit.entries).toHaveLength(0);
    });

    it("revalidates and aborts when the target role changed inside the transaction", async () => {
      ctx.accounts.setTransactionPatch(ctx.admin.id, { role: "applicant" });

      await expectServiceError(
        ctx.service.grant(ctx.superAdmin, ctx.input),
        "target_not_admin",
        400
      );

      expect(await ctx.assignments.listActiveByUser(ctx.admin.id)).toHaveLength(0);
      expect(ctx.audit.entries).toHaveLength(0);
    });

    it("fails closed when audit insertion fails", async () => {
      ctx.audit.failNextAppend = true;

      await expectServiceError(
        ctx.service.grant(ctx.superAdmin, ctx.input),
        "audit_write_failed",
        500
      );

      expect(await ctx.assignments.listActiveByUser(ctx.admin.id)).toHaveLength(0);
      expect(ctx.audit.entries).toHaveLength(0);
    });

    it("fails closed when transactions are unavailable", async () => {
      ctx.transactions.mode = "fail-before";

      await expectServiceError(
        ctx.service.grant(ctx.superAdmin, ctx.input),
        "transaction_failed",
        500
      );

      expect(await ctx.assignments.listActiveByUser(ctx.admin.id)).toHaveLength(0);
      expect(ctx.audit.entries).toHaveLength(0);
    });

    it("fails closed when the transaction commit fails", async () => {
      ctx.transactions.mode = "fail-commit";

      await expectServiceError(
        ctx.service.grant(ctx.superAdmin, ctx.input),
        "transaction_failed",
        500
      );

      expect(await ctx.assignments.listActiveByUser(ctx.admin.id)).toHaveLength(0);
      expect(ctx.audit.entries).toHaveLength(0);
    });
  });

  describe("revoke", () => {
    it("revokes an active assignment and writes one audit record", async () => {
      await ctx.service.grant(ctx.superAdmin, ctx.input);
      const result = await ctx.service.revoke(ctx.superAdmin, ctx.input);

      expect(result.assignment.revokedAt).toBeInstanceOf(Date);
      expect(await ctx.service.hasActiveAssignment(ctx.admin.id, "applicants.read")).toBe(false);
      expect(ctx.audit.entries.map((entry) => entry.action)).toEqual([
        "permission.grant",
        "permission.revoke",
      ]);
    });

    it("rejects revoking a missing assignment", async () => {
      await expectServiceError(
        ctx.service.revoke(ctx.superAdmin, ctx.input),
        "assignment_not_found",
        404
      );
      expect(ctx.audit.entries).toHaveLength(0);
    });

    it("rejects an admin actor", async () => {
      await expectServiceError(
        ctx.service.revoke(ctx.admin, ctx.input),
        "actor_not_super_admin",
        403
      );
    });

    it("rejects self-revoke", async () => {
      await expectServiceError(
        ctx.service.revoke(ctx.superAdmin, {
          ...ctx.input,
          targetUserId: ctx.superAdmin.id,
        }),
        "self_management_forbidden",
        403
      );
    });

    it("aborts revoke when the target is suspended inside the transaction", async () => {
      await ctx.service.grant(ctx.superAdmin, ctx.input);
      ctx.accounts.setTransactionPatch(ctx.admin.id, {
        accountStatus: "suspended",
      });

      await expectServiceError(
        ctx.service.revoke(ctx.superAdmin, ctx.input),
        "target_not_active",
        409
      );

      expect(await ctx.service.hasActiveAssignment(ctx.admin.id, "applicants.read")).toBe(true);
      expect(ctx.audit.entries.map((entry) => entry.action)).toEqual([
        "permission.grant",
      ]);
    });

    it("aborts revoke when the target role changed inside the transaction", async () => {
      await ctx.service.grant(ctx.superAdmin, ctx.input);
      ctx.accounts.setTransactionPatch(ctx.admin.id, { role: "applicant" });

      await expectServiceError(
        ctx.service.revoke(ctx.superAdmin, ctx.input),
        "target_not_admin",
        400
      );

      expect(await ctx.service.hasActiveAssignment(ctx.admin.id, "applicants.read")).toBe(true);
      expect(ctx.audit.entries.map((entry) => entry.action)).toEqual([
        "permission.grant",
      ]);
    });

    it("fails closed when audit insertion fails during revoke", async () => {
      await ctx.service.grant(ctx.superAdmin, ctx.input);
      ctx.audit.failNextAppend = true;

      await expectServiceError(
        ctx.service.revoke(ctx.superAdmin, ctx.input),
        "audit_write_failed",
        500
      );

      expect(await ctx.service.hasActiveAssignment(ctx.admin.id, "applicants.read")).toBe(true);
    });
  });

  describe("fresh checks and listing", () => {
    it("reflects revocation immediately with no cache", async () => {
      expect(await ctx.service.hasActiveAssignment(ctx.admin.id, "applicants.read")).toBe(false);
      await ctx.service.grant(ctx.superAdmin, ctx.input);
      expect(await ctx.service.hasActiveAssignment(ctx.admin.id, "applicants.read")).toBe(true);
      await ctx.service.revoke(ctx.superAdmin, ctx.input);
      expect(await ctx.service.hasActiveAssignment(ctx.admin.id, "applicants.read")).toBe(false);
    });

    it("lists only active assignments for one admin", async () => {
      await ctx.service.grant(ctx.superAdmin, ctx.input);
      await ctx.service.grant(ctx.superAdmin, {
        ...ctx.input,
        permission: "applications.read",
      });
      await ctx.service.grant(ctx.superAdmin, {
        ...ctx.input,
        permission: "documents.review",
      });
      await ctx.service.revoke(ctx.superAdmin, {
        ...ctx.input,
        permission: "documents.review",
      });

      const list = await ctx.service.listActive(ctx.superAdmin, ctx.admin.id);
      expect(list.map((row) => row.permission)).toEqual([
        "applicants.read",
        "applications.read",
      ]);
    });
  });
});
