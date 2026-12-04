import {
  Router,
  type NextFunction,
  type Request,
  type RequestHandler,
  type Response,
} from "express";
import { z, type ZodTypeAny } from "zod";

import type { Auth } from "../auth/auth.js";
import { requireActiveAccount, requireAuth } from "../middleware/require-auth.js";
import { requireApplicantRole } from "../middleware/require-role.js";
import { authorize, requireSuperAdmin } from "../middleware/require-permission.js";
import type { PermissionService } from "../permissions/service.js";
import type { Permission } from "../permissions/registry.js";
import { DomainError, invalidRequest } from "./errors.js";
import {
  AchievementCreateSchema,
  AchievementUpdateSchema,
  ApplicationEventCreateSchema,
  ApplicationCreateSchema,
  ApplicationUpdateSchema,
  EducationCourseCreateSchema,
  EducationCourseUpdateSchema,
  EducationCreateSchema,
  EducationUpdateSchema,
  ExperienceCreateSchema,
  ExperienceUpdateSchema,
  IdParamSchema,
  LanguageCreateSchema,
  LanguageUpdateSchema,
  PaginationSchema,
  ProfileCreateSchema,
  ProfileUpdateSchema,
  ReferenceCreateSchema,
  ReferenceUpdateSchema,
  ShortlistCreateSchema,
  type Pagination,
} from "./schemas.js";

const PromoteAdminSchema = z.object({
  reason: z.string().trim().min(3).max(500),
}).strict();
import type { AdminRequest, ApplicantServices, CrudService } from "./services.js";
import type { OwnedEntity } from "./types.js";

export function applicantGuard(auth: Auth): RequestHandler[] {
  return [requireAuth(auth), requireActiveAccount, requireApplicantRole];
}

function paginationFrom(req: Request): Pagination {
  const parsed = PaginationSchema.safeParse(req.query);
  if (!parsed.success) throw invalidRequest("Invalid pagination parameters.");
  return parsed.data;
}

function idFrom(req: Request, key = "id"): string {
  const parsed = IdParamSchema.safeParse(req.params[key]);
  if (!parsed.success) {
    throw new DomainError("invalid_id", 400, "Invalid record id.");
  }
  return parsed.data;
}

function reasonFrom(req: Request): string {
  const parsed = req.query.reason;
  if (
    typeof parsed !== "string" ||
    parsed.trim().length < 3 ||
    parsed.trim().length > 500
  ) {
    throw invalidRequest("A reason between 3 and 500 characters is required.");
  }
  return parsed.trim();
}

function sendError(err: unknown, res: Response, next: NextFunction): void {
  if (res.headersSent) return;
  if (err instanceof DomainError) {
    res.status(err.status).json({
      success: false,
      error: err.code,
      message: err.message,
    });
    return;
  }
  next(err);
}

function owner(req: Request): string {
  if (!req.account) {
    throw new DomainError("unauthenticated", 401, "Authentication required.");
  }
  return req.account.id;
}

const OwnerIdParamSchema = z.string().trim().min(1).max(200);

function adminRequest(req: Request, permission: Permission): AdminRequest {
  if (!req.account) {
    throw new DomainError("unauthenticated", 401, "Authentication required.");
  }
  const ownerIdParam = OwnerIdParamSchema.safeParse(req.params.userId);
  if (!ownerIdParam.success) throw invalidRequest("Invalid owner id.");
  return {
    actor: req.account,
    ownerId: ownerIdParam.data,
    reason: reasonFrom(req),
    permission,
    ip: req.ip,
    userAgent: req.get("user-agent"),
  };
}

function sendList<T>(
  res: Response,
  result: { items: T[]; total: number },
  pagination: Pagination
): void {
  res.json({
    success: true,
    items: result.items,
    page: pagination.page,
    limit: pagination.limit,
    total: result.total,
  });
}

interface CrudRouteOptions<T extends OwnedEntity, C, U> {
  path: string;
  service: CrudService<T, C, U>;
  createSchema: ZodTypeAny;
  updateSchema: ZodTypeAny;
  guards: RequestHandler[];
}

function registerCrudRoutes<T extends OwnedEntity, C, U>(
  router: Router,
  { path, service, createSchema, updateSchema, guards }: CrudRouteOptions<T, C, U>
): void {
  router.get(path, ...guards, async (req, res, next) => {
    try {
      const pagination = paginationFrom(req);
      sendList(res, await service.list(owner(req), pagination), pagination);
    } catch (err) {
      sendError(err, res, next);
    }
  });

  router.post(path, ...guards, async (req, res, next) => {
    try {
      const parsed = createSchema.safeParse(req.body);
      if (!parsed.success) throw invalidRequest("Invalid request body.");
      res
        .status(201)
        .json({ success: true, item: await service.create(owner(req), parsed.data as C) });
    } catch (err) {
      sendError(err, res, next);
    }
  });

  router.get(`${path}/:id`, ...guards, async (req, res, next) => {
    try {
      res.json({ success: true, item: await service.get(owner(req), idFrom(req)) });
    } catch (err) {
      sendError(err, res, next);
    }
  });

  router.patch(`${path}/:id`, ...guards, async (req, res, next) => {
    try {
      const parsed = updateSchema.safeParse(req.body);
      if (!parsed.success) throw invalidRequest("Invalid request body.");
      res.json({
        success: true,
        item: await service.update(owner(req), idFrom(req), parsed.data as U),
      });
    } catch (err) {
      sendError(err, res, next);
    }
  });

  router.delete(`${path}/:id`, ...guards, async (req, res, next) => {
    try {
      await service.remove(owner(req), idFrom(req));
      res.json({ success: true });
    } catch (err) {
      sendError(err, res, next);
    }
  });
}

export function createApplicantRouter(
  auth: Auth,
  services: ApplicantServices
): Router {
  const router = Router();
  const guards = applicantGuard(auth);

  router.get("/profile", ...guards, async (req, res, next) => {
    try {
      res.json({ success: true, profile: await services.profile.get(owner(req)) });
    } catch (err) {
      sendError(err, res, next);
    }
  });

  router.put("/profile", ...guards, async (req, res, next) => {
    try {
      const parsed = ProfileCreateSchema.safeParse(req.body);
      if (!parsed.success) throw invalidRequest("Invalid request body.");
      res.json({
        success: true,
        profile: await services.profile.upsert(owner(req), parsed.data),
      });
    } catch (err) {
      sendError(err, res, next);
    }
  });

  registerCrudRoutes(router, {
    path: "/education",
    service: services.education,
    createSchema: EducationCreateSchema,
    updateSchema: EducationUpdateSchema,
    guards,
  });

  router.get("/education/:educationId/courses", ...guards, async (req, res, next) => {
    try {
      const pagination = paginationFrom(req);
      const result = await services.courses.listForEducation(
        owner(req),
        idFrom(req, "educationId"),
        pagination
      );
      sendList(res, result, pagination);
    } catch (err) {
      sendError(err, res, next);
    }
  });

  router.post("/education/:educationId/courses", ...guards, async (req, res, next) => {
    try {
      const parsed = EducationCourseCreateSchema.safeParse({
        ...req.body,
        educationRecordId: req.params.educationId,
      });
      if (!parsed.success) throw invalidRequest("Invalid request body.");
      res.status(201).json({
        success: true,
        item: await services.courses.create(owner(req), parsed.data),
      });
    } catch (err) {
      sendError(err, res, next);
    }
  });

  router.get("/education/:educationId/courses/:id", ...guards, async (req, res, next) => {
    try {
      const item = await services.courses.get(owner(req), idFrom(req));
      if (item.educationRecordId !== req.params.educationId) throw new DomainError("not_found", 404, "Record not found.");
      res.json({ success: true, item });
    } catch (err) {
      sendError(err, res, next);
    }
  });

  router.patch("/education/:educationId/courses/:id", ...guards, async (req, res, next) => {
    try {
      const parsed = EducationCourseUpdateSchema.safeParse(req.body);
      if (!parsed.success) throw invalidRequest("Invalid request body.");
      const item = await services.courses.update(owner(req), idFrom(req), parsed.data);
      if (item.educationRecordId !== req.params.educationId) throw new DomainError("not_found", 404, "Record not found.");
      res.json({ success: true, item });
    } catch (err) {
      sendError(err, res, next);
    }
  });

  router.delete("/education/:educationId/courses/:id", ...guards, async (req, res, next) => {
    try {
      const item = await services.courses.get(owner(req), idFrom(req));
      if (item.educationRecordId !== req.params.educationId) throw new DomainError("not_found", 404, "Record not found.");
      await services.courses.remove(owner(req), item.id);
      res.json({ success: true });
    } catch (err) {
      sendError(err, res, next);
    }
  });

  registerCrudRoutes(router, {
    path: "/languages",
    service: services.languages,
    createSchema: LanguageCreateSchema,
    updateSchema: LanguageUpdateSchema,
    guards,
  });
  registerCrudRoutes(router, {
    path: "/experience",
    service: services.experience,
    createSchema: ExperienceCreateSchema,
    updateSchema: ExperienceUpdateSchema,
    guards,
  });
  registerCrudRoutes(router, {
    path: "/achievements",
    service: services.achievements,
    createSchema: AchievementCreateSchema,
    updateSchema: AchievementUpdateSchema,
    guards,
  });
  registerCrudRoutes(router, {
    path: "/references",
    service: services.references,
    createSchema: ReferenceCreateSchema,
    updateSchema: ReferenceUpdateSchema,
    guards,
  });
  registerCrudRoutes(router, {
    path: "/shortlist",
    service: services.shortlist,
    createSchema: ShortlistCreateSchema,
    updateSchema: ShortlistCreateSchema.partial().strict(),
    guards,
  });
  registerCrudRoutes(router, {
    path: "/applications",
    service: services.applications,
    createSchema: ApplicationCreateSchema,
    updateSchema: ApplicationUpdateSchema,
    guards,
  });

  router.get("/applications/:id/events", ...guards, async (req, res, next) => {
    try {
      const pagination = paginationFrom(req);
      const result = await services.applications.events(
        owner(req),
        idFrom(req),
        pagination
      );
      res.json({
        success: true,
        events: result.items,
        page: pagination.page,
        limit: pagination.limit,
        total: result.total,
      });
    } catch (err) {
      sendError(err, res, next);
    }
  });

  router.post("/applications/:id/events", ...guards, async (req, res, next) => {
    try {
      const parsed = ApplicationEventCreateSchema.safeParse(req.body);
      if (!parsed.success) throw invalidRequest("Invalid request body.");
      res.status(201).json({
        success: true,
        event: await services.applications.appendEvent(
          owner(req),
          idFrom(req),
          "applicant",
          parsed.data
        ),
      });
    } catch (err) {
      sendError(err, res, next);
    }
  });

  return router;
}

export function createAdminApplicantRouter(
  auth: Auth,
  permissionService: PermissionService,
  services: ApplicantServices
): Router {
  const router = Router();
  const readApplicant = authorize(auth, permissionService, "applicants.read");
  const writeApplicant = authorize(auth, permissionService, "applicants.manage");
  const readApplications = authorize(auth, permissionService, "applications.read");

  router.get("/applicants/:userId/profile", ...readApplicant, async (req, res, next) => {
    try {
      res.json({
        success: true,
        profile: await services.admin.getProfile(adminRequest(req, "applicants.read")),
      });
    } catch (err) {
      sendError(err, res, next);
    }
  });

  router.patch("/applicants/:userId/profile", ...writeApplicant, async (req, res, next) => {
    try {
      const parsed = ProfileUpdateSchema.safeParse(req.body);
      if (!parsed.success) throw invalidRequest("Invalid request body.");
      res.json({
        success: true,
        profile: await services.admin.updateProfile(
          adminRequest(req, "applicants.manage"),
          parsed.data
        ),
      });
    } catch (err) {
      sendError(err, res, next);
    }
  });

  const resources: Array<{
    path: string;
    resource: Parameters<ApplicantServices["admin"]["list"]>[1];
    permission: Permission;
    guard: RequestHandler[];
  }> = [
    { path: "education", resource: "education", permission: "applicants.read", guard: readApplicant },
    { path: "courses", resource: "courses", permission: "applicants.read", guard: readApplicant },
    { path: "languages", resource: "languages", permission: "applicants.read", guard: readApplicant },
    { path: "experience", resource: "experience", permission: "applicants.read", guard: readApplicant },
    { path: "achievements", resource: "achievements", permission: "applicants.read", guard: readApplicant },
    { path: "references", resource: "references", permission: "applicants.read", guard: readApplicant },
    { path: "shortlist", resource: "shortlist", permission: "applications.read", guard: readApplications },
    { path: "applications", resource: "applications", permission: "applications.read", guard: readApplications },
  ];

  for (const entry of resources) {
    router.get(`/applicants/:userId/${entry.path}`, ...entry.guard, async (req, res, next) => {
      try {
        const pagination = paginationFrom(req);
        sendList(
          res,
          await services.admin.list(adminRequest(req, entry.permission), entry.resource, pagination),
          pagination
        );
      } catch (err) {
        sendError(err, res, next);
      }
    });
  }

  router.post(
    "/applicants/:userId/applications/:id/events",
    ...writeApplicant,
    async (req, res, next) => {
      try {
        const parsed = ApplicationEventCreateSchema.safeParse(req.body);
        if (!parsed.success) throw invalidRequest("Invalid request body.");
        res.status(201).json({
          success: true,
          event: await services.admin.appendEvent(
            adminRequest(req, "applicants.manage"),
            idFrom(req),
            parsed.data
          ),
        });
      } catch (err) {
        sendError(err, res, next);
      }
    }
  );

  // Promote an existing active, verified applicant to admin. Super Admin only.
  router.post(
    "/applicants/:userId/promote",
    ...writeApplicant,
    requireSuperAdmin,
    async (req, res, next) => {
      try {
        const parsed = PromoteAdminSchema.safeParse(req.body);
        if (!parsed.success) throw invalidRequest("Invalid request body.");
        const request = adminRequest(req, "applicants.manage");
        const result = await services.admin.promoteAdmin(
          request,
          idFrom(req),
          parsed.data.reason
        );
        res.status(200).json({
          success: true,
          result,
        });
      } catch (err) {
        sendError(err, res, next);
      }
    }
  );

  return router;
}
