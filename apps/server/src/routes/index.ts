import { Router } from "express";
import type { Auth } from "../auth/auth.js";
import {
  createAdminApplicantRouter,
  createApplicantRouter,
} from "../domain/routes.js";
import type { ApplicantServices } from "../domain/services.js";
import type { PermissionService } from "../permissions/service.js";
import { createAdminPermissionsRouter } from "./admin-permissions.js";
import { healthRouter } from "./health.js";
import { createMeRouter } from "./me.js";

// All API routes mount under /api. Feature routers are added here in later phases.
export function createApiRouter(
  auth: Auth,
  permissionService?: PermissionService,
  applicantServices?: ApplicantServices
): Router {
  const router = Router();
  router.use(healthRouter);
  router.use(createMeRouter(auth, permissionService));
  if (permissionService) {
    router.use(
      "/admin/permissions",
      createAdminPermissionsRouter(auth, permissionService)
    );
  }
  if (applicantServices) {
    router.use("/applicant", createApplicantRouter(auth, applicantServices));
    if (permissionService) {
      router.use(
        "/admin",
        createAdminApplicantRouter(auth, permissionService, applicantServices)
      );
    }
  }
  return router;
}
