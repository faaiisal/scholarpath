import type { ClientSession, Document } from "mongodb";

import type { Account } from "../auth/account.js";
import type {
  AuditLogRepository,
  TransactionRunner,
} from "../permissions/assignment.js";
import type { PermissionService } from "../permissions/service.js";
import type { Permission } from "../permissions/registry.js";
import {
  isAllowedTransition,
  isApplicantEventType,
  isApplicationEventType,
  isApplicationStatus,
} from "./application-status.js";
import { toProfileDto, toReferenceDto } from "./dto.js";
import { createDocumentService, type DocumentService } from "./document-service.js";
import { NullDocumentStorage, type DocumentStorage } from "./document-storage.js";
import { UnconfiguredAiScorer, type AiScorer } from "./ai-scorer.js";
import { createSopService, type SopService } from "./sop-service.js";
import { conflict, DomainError, invalidRequest, notFound } from "./errors.js";
import type { ApplicantRepositories } from "./mongo.js";
import type { ListResult, OwnerScopedRepository } from "./repositories.js";
import type { Pagination } from "./schemas.js";
import type {
  ApplicationEventActor,
  ApplicationEventRecord,
  ApplicationEventType,
  ApplicationRecord,
  ApplicantProfile,
  EducationCourse,
  EducationRecord,
  OwnedEntity,
} from "./types.js";

export interface CrudService<T, C, U> {
  list(ownerId: string, pagination: Pagination): Promise<ListResult<T>>;
  get(ownerId: string, id: string): Promise<T>;
  create(ownerId: string, input: C): Promise<T>;
  update(ownerId: string, id: string, input: U): Promise<T>;
  remove(ownerId: string, id: string): Promise<void>;
}

export interface ApplicationEventInput {
  type: ApplicationEventType;
  toStatus?: string;
  note?: string;
}

export interface AdminRequest {
  actor: Account;
  ownerId: string;
  reason: string;
  permission: Permission;
  ip?: string;
  userAgent?: string;
}

export interface PromoteAdminResult {
  userId: string;
  previousRole: "applicant";
  newRole: "admin";
}

export interface ApplicantServices {
  profile: {
    get(ownerId: string): Promise<ApplicantProfile | null>;
    upsert(ownerId: string, input: Document): Promise<ApplicantProfile>;
  };
  education: CrudService<EducationRecord, Document, Document>;
  courses: CrudService<EducationCourse, Document, Document> & {
    listForEducation(
      ownerId: string,
      educationRecordId: string,
      pagination: Pagination
    ): Promise<ListResult<EducationCourse>>;
  };
  languages: CrudService<OwnedEntity, Document, Document>;
  experience: CrudService<OwnedEntity, Document, Document>;
  achievements: CrudService<OwnedEntity, Document, Document>;
  references: CrudService<OwnedEntity, Document, Document>;
  shortlist: CrudService<OwnedEntity, Document, Document>;
  documents: DocumentService;
  sops: SopService;
  applications: CrudService<ApplicationRecord, Document, Document> & {
    appendEvent(
      ownerId: string,
      applicationId: string,
      actor: ApplicationEventActor,
      input: ApplicationEventInput,
      audit?: AdminRequest
    ): Promise<ApplicationEventRecord>;
    events(
      ownerId: string,
      applicationId: string,
      pagination: Pagination
    ): Promise<ListResult<ApplicationEventRecord>>;
  };
  admin: {
    getProfile(request: AdminRequest): Promise<Record<string, unknown> | null>;
    list(
      request: AdminRequest,
      resource: AdminResource,
      pagination: Pagination
    ): Promise<ListResult<Record<string, unknown>>>;
    updateProfile(
      request: AdminRequest,
      input: Document
    ): Promise<Record<string, unknown>>;
    appendEvent(
      request: AdminRequest,
      applicationId: string,
      input: ApplicationEventInput
    ): Promise<ApplicationEventRecord>;
    promoteAdmin(
      request: AdminRequest,
      targetUserId: string,
      reason: string
    ): Promise<PromoteAdminResult>;
  };
}

export type AdminResource =
  | "education"
  | "courses"
  | "languages"
  | "experience"
  | "achievements"
  | "references"
  | "shortlist"
  | "applications";

function createCrud<T extends OwnedEntity, C extends Document, U extends Document>(
  repo: OwnerScopedRepository<T, C, U>
): CrudService<T, C, U> {
  return {
    list: (ownerId, pagination) => repo.list(ownerId, pagination),
    async get(ownerId, id) {
      const item = await repo.findById(ownerId, id);
      if (!item) throw notFound();
      return item;
    },
    create: (ownerId, input) => repo.create(ownerId, input),
    async update(ownerId, id, input) {
      const item = await repo.updateById(ownerId, id, input);
      if (!item) throw notFound();
      return item;
    },
    async remove(ownerId, id) {
      const removed = await repo.softDeleteById(ownerId, id);
      if (!removed) throw notFound();
    },
  };
}

function targetKey(input: Document): string {
  const schemeId = String(input.schemeId ?? "");
  const programmeId = typeof input.programmeId === "string" ? input.programmeId : "";
  return `${schemeId}:${programmeId}`;
}

interface ApplicantServiceDeps {
  repos: ApplicantRepositories;
  transactions: TransactionRunner;
  audit: AuditLogRepository;
  permissionService: PermissionService;
  /** Private document storage; fails closed (501) when unconfigured. */
  documentStorage?: DocumentStorage;
  /** AI rubric scorer; fails closed (501) when unconfigured. */
  aiScorer?: AiScorer;
}

export function createApplicantServices({
  repos,
  transactions,
  audit,
  permissionService,
  documentStorage,
  aiScorer,
}: ApplicantServiceDeps): ApplicantServices {
  async function requireOwnedEducation(ownerId: string, id: string): Promise<void> {
    const record = await repos.education.findById(ownerId, id);
    if (!record) throw notFound();
  }

  async function writeAudit(
    request: AdminRequest,
    action: "applicant_data.read" | "applicant_data.update",
    targetId: string,
    metadata: Record<string, unknown>,
    session?: ClientSession
  ): Promise<void> {
    await audit.append({
      actorId: request.actor.id,
      actorRole: request.actor.role,
      actorPermissions: [request.permission],
      action,
      targetType: "applicant_record",
      targetId,
      outcome: "success",
      reason: request.reason,
      metadata,
      ip: request.ip,
      userAgent: request.userAgent,
      createdAt: new Date(),
    }, session);
  }

  const education = createCrud(repos.education);
  const courseCrud = createCrud(repos.course);

  const courses: ApplicantServices["courses"] = {
    ...courseCrud,
    async create(ownerId, input) {
      await requireOwnedEducation(ownerId, String(input.educationRecordId ?? ""));
      return courseCrud.create(ownerId, input);
    },
    async update(ownerId, id, input) {
      if (input.educationRecordId !== undefined) {
        await requireOwnedEducation(ownerId, String(input.educationRecordId));
      }
      return courseCrud.update(ownerId, id, input);
    },
    listForEducation(ownerId, educationRecordId, pagination) {
      return repos.course.listWhere(
        ownerId,
        { educationRecordId, deletedAt: null },
        pagination
      );
    },
  };

  const languages = createCrud(repos.language);
  const experience = createCrud(repos.experience);
  const achievements = createCrud(repos.achievement);
  const references = createCrud(repos.reference);

  const shortlistCrud = createCrud(repos.shortlist);
  const shortlist: ApplicantServices["shortlist"] = {
    ...shortlistCrud,
    async create(ownerId, input) {
      const existing = await repos.shortlist.findOne(ownerId, {
        targetType: input.targetType,
        targetId: input.targetId,
        deletedAt: null,
      });
      if (existing) throw conflict("This target is already shortlisted.");
      return shortlistCrud.create(ownerId, input);
    },
  };

  const applicationCrud = createCrud(repos.application);

  async function appendEvent(
    ownerId: string,
    applicationId: string,
    actor: ApplicationEventActor,
    input: ApplicationEventInput,
    auditRequest?: AdminRequest
  ): Promise<ApplicationEventRecord> {
    if (!isApplicationEventType(input.type)) {
      throw invalidRequest("Unknown application event type.");
    }
    if (actor === "applicant" && !isApplicantEventType(input.type)) {
      throw invalidRequest("Applicants cannot create this event type.");
    }

    const application = await repos.application.findById(ownerId, applicationId);
    if (!application) throw notFound();
    if (!isApplicationStatus(application.applicationStatus)) {
      throw invalidRequest("Stored application status is invalid.");
    }

    const fromStatus = application.applicationStatus;
    let toStatus: string | undefined;
    if (input.type === "status_changed") {
      if (!input.toStatus || !isApplicationStatus(input.toStatus)) {
        throw invalidRequest("A valid toStatus is required.");
      }
      if (!isAllowedTransition(actor, fromStatus, input.toStatus)) {
        throw invalidRequest("Status transition is not allowed.");
      }
      toStatus = input.toStatus;
    }

    try {
      return await transactions.run(async (session) => {
        if (toStatus !== undefined) {
          const updated = await repos.application.updateById(
            ownerId,
            applicationId,
            { applicationStatus: toStatus },
            session
          );
          if (!updated) throw notFound();
        }

        const event = await repos.applicationEvent.append(
          {
            ownerId,
            applicationId,
            type: input.type,
            actor,
            fromStatus,
            toStatus,
            note: input.note,
          },
          session
        );

        if (auditRequest) {
          await writeAudit(
            auditRequest,
            "applicant_data.update",
            ownerId,
            {
              resource: "application",
              applicationId,
              eventId: event.id,
              fromStatus,
              toStatus,
            },
            session
          );
        }
        return event;
      });
    } catch (err) {
      if (err instanceof DomainError) throw err;
      throw new DomainError(
        "transaction_failed",
        500,
        "The application event could not be recorded."
      );
    }
  }

  const applications: ApplicantServices["applications"] = {
    ...applicationCrud,
    async create(ownerId, input) {
      const key = targetKey(input);
      const existing = await repos.application.findOne(ownerId, {
        targetKey: key,
        deletedAt: null,
      });
      if (existing) throw conflict("An application for this target already exists.");

      return transactions.run(async (session) => {
        const application = await repos.application.create(
          ownerId,
          { ...input, targetKey: key, applicationStatus: "saved" },
          session
        );
        await repos.applicationEvent.append(
          {
            ownerId,
            applicationId: application.id,
            type: "created",
            actor: "applicant",
            toStatus: "saved",
          },
          session
        );
        return application;
      });
    },
    appendEvent,
    events: (ownerId, applicationId, pagination) =>
      repos.applicationEvent.listByApplication(ownerId, applicationId, pagination),
  };

  const adminResources: Record<
    AdminResource,
    (ownerId: string, pagination: Pagination) => Promise<ListResult<Record<string, unknown>>>
  > = {
    education: (ownerId, pagination) =>
      education.list(ownerId, pagination) as unknown as Promise<ListResult<Record<string, unknown>>>,
    courses: (ownerId, pagination) =>
      courses.list(ownerId, pagination) as unknown as Promise<ListResult<Record<string, unknown>>>,
    languages: (ownerId, pagination) =>
      languages.list(ownerId, pagination) as unknown as Promise<ListResult<Record<string, unknown>>>,
    experience: (ownerId, pagination) =>
      experience.list(ownerId, pagination) as unknown as Promise<ListResult<Record<string, unknown>>>,
    achievements: (ownerId, pagination) =>
      achievements.list(ownerId, pagination) as unknown as Promise<ListResult<Record<string, unknown>>>,
    references: async (ownerId, pagination) => {
      const result = await references.list(ownerId, pagination);
      return {
        items: result.items.map((item) => toReferenceDto(item as never, "admin")),
        total: result.total,
      };
    },
    shortlist: (ownerId, pagination) =>
      shortlist.list(ownerId, pagination) as unknown as Promise<ListResult<Record<string, unknown>>>,
    applications: (ownerId, pagination) =>
      applications.list(ownerId, pagination) as unknown as Promise<ListResult<Record<string, unknown>>>,
  };

  return {
    profile: {
      async get(ownerId) {
        return repos.profile.findOne(ownerId, { deletedAt: null });
      },
      async upsert(ownerId, input) {
        if (
          input.profileStatus === "completed" &&
          !(input.consents as { dataProcessing?: boolean } | undefined)?.dataProcessing
        ) {
          throw invalidRequest("Data processing consent is required to complete a profile.");
        }
        const existing = await repos.profile.findOne(ownerId, { deletedAt: null });
        if (existing) {
          const updated = await repos.profile.updateById(ownerId, existing.id, input);
          if (!updated) throw notFound();
          return updated;
        }
        return repos.profile.create(ownerId, input);
      },
    },
    education,
    courses,
    languages,
    experience,
    achievements,
    references,
    shortlist,
    documents: createDocumentService(repos.document, documentStorage ?? new NullDocumentStorage()),
    sops: createSopService(repos.sopDraft, aiScorer ?? new UnconfiguredAiScorer()),
    applications,
    admin: {
      async getProfile(request) {
        const profile = await repos.profile.findOne(request.ownerId, { deletedAt: null });
        await writeAudit(request, "applicant_data.read", request.ownerId, {
          resource: "profile",
        });
        return profile ? toProfileDto(profile, "admin") : null;
      },
      async list(request, resource, pagination) {
        const result = await adminResources[resource](request.ownerId, pagination);
        await writeAudit(request, "applicant_data.read", request.ownerId, {
          resource,
        });
        return result;
      },
      async updateProfile(request, input) {
        const existing = await repos.profile.findOne(request.ownerId, { deletedAt: null });
        if (!existing) throw notFound();
        const updated = await repos.profile.updateById(request.ownerId, existing.id, input);
        if (!updated) throw notFound();
        await writeAudit(request, "applicant_data.update", request.ownerId, {
          resource: "profile",
          profileId: updated.id,
        });
        return toProfileDto(updated, "admin");
      },
      appendEvent(request, applicationId, input) {
        return appendEvent(
          request.ownerId,
          applicationId,
          "staff",
          input,
          request
        );
      },
      async promoteAdmin(request, targetUserId, reason) {
        return permissionService.promoteAdmin(request.actor, {
          targetUserId,
          reason,
          ip: request.ip,
          userAgent: request.userAgent,
        });
      },
    },
  };
}
