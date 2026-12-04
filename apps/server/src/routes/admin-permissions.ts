import { Router, type NextFunction, type Request, type Response } from "express";
import { z } from "zod";

import type { Auth } from "../auth/auth.js";
import { authorize, requireSuperAdmin } from "../middleware/require-permission.js";
import type { PermissionService } from "../permissions/service.js";
import { PermissionServiceError } from "../permissions/service.js";

const managementSchema = z
  .object({
    targetUserId: z.string().trim().min(1).max(200),
    permission: z.string().trim().min(1).max(100),
    reason: z.string().trim().min(3).max(500),
  })
  .strict();

const targetParamSchema = z.string().trim().min(1).max(200);

function requestMetadata(req: Request) {
  return {
    ip: req.ip,
    userAgent: req.get("user-agent"),
  };
}

function sendServiceError(
  err: unknown,
  res: Response,
  next: NextFunction
): void {
  if (err instanceof PermissionServiceError) {
    res.status(err.status).json({
      success: false,
      error: err.code,
      message: err.message,
    });
    return;
  }
  next(err);
}

// Mounted at /api/admin/permissions. Every route is Super Admin only and
// never touches applicant data, documents, or ownership.
export function createAdminPermissionsRouter(
  auth: Auth,
  service: PermissionService
): Router {
  const router = Router();

  const managementGuard = [
    ...authorize(auth, service, "permissions.manage"),
    requireSuperAdmin,
  ];

  router.post(
    "/grant",
    ...managementGuard,
    async (req: Request, res: Response, next: NextFunction) => {
      const parsed = managementSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          success: false,
          error: "invalid_request",
          message: "Invalid request body.",
        });
        return;
      }
      if (!req.account) {
        res.status(401).json({
          success: false,
          error: "unauthenticated",
          message: "Authentication required.",
        });
        return;
      }
      try {
        const result = await service.grant(req.account, {
          ...parsed.data,
          ...requestMetadata(req),
        });
        res.json({
          success: true,
          alreadyActive: result.alreadyActive,
          assignment: result.assignment,
        });
      } catch (err) {
        sendServiceError(err, res, next);
      }
    }
  );

  router.post(
    "/revoke",
    ...managementGuard,
    async (req: Request, res: Response, next: NextFunction) => {
      const parsed = managementSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          success: false,
          error: "invalid_request",
          message: "Invalid request body.",
        });
        return;
      }
      if (!req.account) {
        res.status(401).json({
          success: false,
          error: "unauthenticated",
          message: "Authentication required.",
        });
        return;
      }
      try {
        const result = await service.revoke(req.account, {
          ...parsed.data,
          ...requestMetadata(req),
        });
        res.json({ success: true, assignment: result.assignment });
      } catch (err) {
        sendServiceError(err, res, next);
      }
    }
  );

  router.get(
    "/:userId",
    ...managementGuard,
    async (req: Request, res: Response, next: NextFunction) => {
      const parsed = targetParamSchema.safeParse(req.params.userId);
      if (!parsed.success) {
        res.status(400).json({
          success: false,
          error: "invalid_request",
          message: "Invalid target user id.",
        });
        return;
      }
      if (!req.account) {
        res.status(401).json({
          success: false,
          error: "unauthenticated",
          message: "Authentication required.",
        });
        return;
      }
      try {
        const assignments = await service.listActive(req.account, parsed.data);
        res.json({ success: true, assignments });
      } catch (err) {
        sendServiceError(err, res, next);
      }
    }
  );

  return router;
}
