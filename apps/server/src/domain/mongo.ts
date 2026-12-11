import {
  ObjectId,
  type ClientSession,
  type Collection,
  type Db,
  type Document,
} from "mongodb";

import type { Logger } from "../utils/logger.js";
import { toIdString, toObjectId } from "./ids.js";
import type {
  ApplicationEventRepository,
  ListResult,
  OwnerScopedRepository,
} from "./repositories.js";
import type { Pagination } from "./schemas.js";
import type {
  AchievementRecord,
  ApplicationEventActor,
  ApplicationEventRecord,
  ApplicationEventType,
  ApplicantDocument,
  SopDraft,
  ApplicationRecord,
  ApplicantProfile,
  EducationCourse,
  EducationRecord,
  ExperienceRecord,
  LanguageRecord,
  OwnedEntity,
  ReferenceRecord,
  ShortlistItem,
} from "./types.js";

export const COLLECTIONS = {
  profile: "applicantProfile",
  education: "educationRecord",
  course: "educationCourse",
  language: "languageRecord",
  experience: "experienceRecord",
  achievement: "achievementRecord",
  reference: "reference",
  shortlist: "shortlistItem",
  application: "application",
  applicationEvent: "applicationEvent",
  document: "applicantDocument",
  sopDraft: "sopDraft",
} as const;

type BaseFields = Pick<
  OwnedEntity,
  "id" | "ownerId" | "createdAt" | "updatedAt" | "deletedAt"
>;

function base(doc: Document): BaseFields {
  return {
    id: toIdString(doc._id as ObjectId | string),
    ownerId: String(doc.ownerId),
    createdAt: doc.createdAt as Date,
    updatedAt: doc.updatedAt as Date,
    deletedAt: (doc.deletedAt ?? null) as Date | null,
  };
}

function entityFromDoc<T extends OwnedEntity>(doc: Document): T {
  const { _id: _ignoredId, ...fields } = doc;
  return { ...base(doc), ...fields } as unknown as T;
}

function withoutReserved(input: Document): Document {
  const {
    ownerId: _ownerId,
    _id: _id,
    createdAt: _createdAt,
    updatedAt: _updatedAt,
    deletedAt: _deletedAt,
    ...safe
  } = input;
  return safe;
}

export class MongoOwnerScopedRepository<
  T extends OwnedEntity,
  C extends Document,
  U extends Document,
> implements OwnerScopedRepository<T, C, U>
{
  constructor(
    protected readonly collection: Collection<Document>,
    protected readonly mapDocument: (doc: Document) => T
  ) {}

  async findById(
    ownerId: string,
    id: string,
    session?: ClientSession
  ): Promise<T | null> {
    const doc = await this.collection.findOne(
      { _id: toObjectId(id), ownerId, deletedAt: null },
      { session }
    );
    return doc ? this.mapDocument(doc) : null;
  }

  async findOne(
    ownerId: string,
    filter: Document,
    session?: ClientSession
  ): Promise<T | null> {
    const doc = await this.collection.findOne({ ...filter, ownerId }, { session });
    return doc ? this.mapDocument(doc) : null;
  }

  async list(
    ownerId: string,
    pagination: Pagination,
    sort: Document = { createdAt: -1, _id: -1 },
    session?: ClientSession
  ): Promise<ListResult<T>> {
    return this.listWhere(
      ownerId,
      { deletedAt: null },
      pagination,
      sort,
      session
    );
  }

  async listWhere(
    ownerId: string,
    filter: Document,
    pagination: Pagination,
    sort: Document = { createdAt: -1, _id: -1 },
    session?: ClientSession
  ): Promise<ListResult<T>> {
    const fullFilter = { ...filter, ownerId };
    const total = await this.collection.countDocuments(fullFilter, { session });
    const docs = await this.collection
      .find(fullFilter, { session })
      .sort(sort)
      .skip((pagination.page - 1) * pagination.limit)
      .limit(pagination.limit)
      .toArray();
    return { items: docs.map(this.mapDocument), total };
  }

  async create(ownerId: string, input: C, session?: ClientSession): Promise<T> {
    const now = new Date();
    const doc: Document = {
      ...withoutReserved(input),
      ownerId,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };
    const result = await this.collection.insertOne(doc, { session });
    return this.mapDocument({ ...doc, _id: result.insertedId });
  }

  async updateById(
    ownerId: string,
    id: string,
    input: U,
    session?: ClientSession
  ): Promise<T | null> {
    const doc = await this.collection.findOneAndUpdate(
      { _id: toObjectId(id), ownerId, deletedAt: null },
      { $set: { ...withoutReserved(input), updatedAt: new Date() } },
      { returnDocument: "after", session }
    );
    return doc ? this.mapDocument(doc) : null;
  }

  async softDeleteById(
    ownerId: string,
    id: string,
    session?: ClientSession
  ): Promise<boolean> {
    const now = new Date();
    const result = await this.collection.updateOne(
      { _id: toObjectId(id), ownerId, deletedAt: null },
      { $set: { deletedAt: now, updatedAt: now } },
      { session }
    );
    return result.modifiedCount === 1;
  }
}

export class MongoApplicationEventRepository
  implements ApplicationEventRepository
{
  constructor(private readonly collection: Collection<Document>) {}

  async append(input: {
    ownerId: string;
    applicationId: string;
    type: ApplicationEventType;
    actor: ApplicationEventActor;
    fromStatus?: string;
    toStatus?: string;
    note?: string;
    createdAt?: Date;
  }, session?: ClientSession): Promise<ApplicationEventRecord> {
    const doc: Document = {
      _id: new ObjectId(),
      ownerId: input.ownerId,
      applicationId: input.applicationId,
      type: input.type,
      actor: input.actor,
      ...(input.fromStatus !== undefined ? { fromStatus: input.fromStatus } : {}),
      ...(input.toStatus !== undefined ? { toStatus: input.toStatus } : {}),
      ...(input.note !== undefined ? { note: input.note } : {}),
      createdAt: input.createdAt ?? new Date(),
    };
    await this.collection.insertOne(doc, { session });
    return {
      id: toIdString(doc._id as ObjectId),
      ownerId: doc.ownerId as string,
      applicationId: doc.applicationId as string,
      type: doc.type as ApplicationEventType,
      actor: doc.actor as ApplicationEventActor,
      fromStatus: doc.fromStatus as string | undefined,
      toStatus: doc.toStatus as string | undefined,
      note: doc.note as string | undefined,
      createdAt: doc.createdAt as Date,
    };
  }

  async listByApplication(
    ownerId: string,
    applicationId: string,
    pagination: Pagination,
    session?: ClientSession
  ): Promise<ListResult<ApplicationEventRecord>> {
    const filter = { ownerId, applicationId };
    const total = await this.collection.countDocuments(filter, { session });
    const docs = await this.collection
      .find(filter, { session })
      .sort({ createdAt: 1, _id: 1 })
      .skip((pagination.page - 1) * pagination.limit)
      .limit(pagination.limit)
      .toArray();
    return {
      items: docs.map((doc) => ({
        id: toIdString(doc._id as ObjectId),
        ownerId: String(doc.ownerId),
        applicationId: String(doc.applicationId),
        type: doc.type as ApplicationEventType,
        actor: doc.actor as ApplicationEventActor,
        fromStatus: doc.fromStatus as string | undefined,
        toStatus: doc.toStatus as string | undefined,
        note: doc.note as string | undefined,
        createdAt: doc.createdAt as Date,
      })),
      total,
    };
  }
}

type Repo<T extends OwnedEntity, C extends Document, U extends Document> =
  OwnerScopedRepository<T, C, U>;

export interface ApplicantRepositories {
  profile: Repo<ApplicantProfile, Document, Document>;
  education: Repo<EducationRecord, Document, Document>;
  course: Repo<EducationCourse, Document, Document>;
  language: Repo<LanguageRecord, Document, Document>;
  experience: Repo<ExperienceRecord, Document, Document>;
  achievement: Repo<AchievementRecord, Document, Document>;
  reference: Repo<ReferenceRecord, Document, Document>;
  shortlist: Repo<ShortlistItem, Document, Document>;
  application: Repo<ApplicationRecord, Document, Document>;
  document: Repo<ApplicantDocument, Document, Document>;
  sopDraft: Repo<SopDraft, Document, Document>;
  applicationEvent: ApplicationEventRepository;
}

export function createApplicantRepositories(db: Db): ApplicantRepositories {
  const profile = new MongoOwnerScopedRepository<ApplicantProfile, Document, Document>(
    db.collection(COLLECTIONS.profile),
    (doc) => entityFromDoc<ApplicantProfile>(doc)
  );
  const education = new MongoOwnerScopedRepository<EducationRecord, Document, Document>(
    db.collection(COLLECTIONS.education),
    (doc) => entityFromDoc<EducationRecord>(doc)
  );
  const course = new MongoOwnerScopedRepository<EducationCourse, Document, Document>(
    db.collection(COLLECTIONS.course),
    (doc) => entityFromDoc<EducationCourse>(doc)
  );
  const language = new MongoOwnerScopedRepository<LanguageRecord, Document, Document>(
    db.collection(COLLECTIONS.language),
    (doc) => entityFromDoc<LanguageRecord>(doc)
  );
  const experience = new MongoOwnerScopedRepository<ExperienceRecord, Document, Document>(
    db.collection(COLLECTIONS.experience),
    (doc) => entityFromDoc<ExperienceRecord>(doc)
  );
  const achievement = new MongoOwnerScopedRepository<AchievementRecord, Document, Document>(
    db.collection(COLLECTIONS.achievement),
    (doc) => entityFromDoc<AchievementRecord>(doc)
  );
  const reference = new MongoOwnerScopedRepository<ReferenceRecord, Document, Document>(
    db.collection(COLLECTIONS.reference),
    (doc) => entityFromDoc<ReferenceRecord>(doc)
  );
  const shortlist = new MongoOwnerScopedRepository<ShortlistItem, Document, Document>(
    db.collection(COLLECTIONS.shortlist),
    (doc) => entityFromDoc<ShortlistItem>(doc)
  );
  const application = new MongoOwnerScopedRepository<ApplicationRecord, Document, Document>(
    db.collection(COLLECTIONS.application),
    (doc) => entityFromDoc<ApplicationRecord>(doc)
  );
  const document = new MongoOwnerScopedRepository<ApplicantDocument, Document, Document>(
    db.collection(COLLECTIONS.document),
    (doc) => entityFromDoc<ApplicantDocument>(doc)
  );
  const sopDraft = new MongoOwnerScopedRepository<SopDraft, Document, Document>(
    db.collection(COLLECTIONS.sopDraft),
    (doc) => entityFromDoc<SopDraft>(doc)
  );

  return {
    profile,
    education,
    course,
    language,
    experience,
    achievement,
    reference,
    shortlist,
    application,
    document,
    sopDraft,
    applicationEvent: new MongoApplicationEventRepository(
      db.collection(COLLECTIONS.applicationEvent)
    ),
  };
}

export async function ensureApplicantIndexes(
  db: Db,
  logger: Logger
): Promise<void> {
  const profile = db.collection(COLLECTIONS.profile);
  await profile.createIndex({ ownerId: 1 }, { unique: true, name: "uniq_profile_owner" });

  const education = db.collection(COLLECTIONS.education);
  await education.createIndex({ ownerId: 1, createdAt: -1, _id: -1 }, { name: "education_owner_recent" });
  await education.createIndex({ ownerId: 1, endDate: -1 }, { name: "education_owner_end" });
  await education.createIndex({ ownerId: 1, studyStatus: 1 }, { name: "education_owner_status" });

  const course = db.collection(COLLECTIONS.course);
  await course.createIndex({ ownerId: 1, createdAt: -1, _id: -1 }, { name: "course_owner_recent" });
  await course.createIndex({ ownerId: 1, educationRecordId: 1 }, { name: "course_owner_education" });

  const language = db.collection(COLLECTIONS.language);
  await language.createIndex({ ownerId: 1, createdAt: -1, _id: -1 }, { name: "language_owner_recent" });
  await language.createIndex({ ownerId: 1, testType: 1 }, { name: "language_owner_test" });

  const experience = db.collection(COLLECTIONS.experience);
  await experience.createIndex({ ownerId: 1, createdAt: -1, _id: -1 }, { name: "experience_owner_recent" });
  await experience.createIndex({ ownerId: 1, type: 1 }, { name: "experience_owner_type" });

  const achievement = db.collection(COLLECTIONS.achievement);
  await achievement.createIndex({ ownerId: 1, createdAt: -1, _id: -1 }, { name: "achievement_owner_recent" });
  await achievement.createIndex({ ownerId: 1, type: 1 }, { name: "achievement_owner_type" });

  const reference = db.collection(COLLECTIONS.reference);
  await reference.createIndex({ ownerId: 1, createdAt: -1, _id: -1 }, { name: "reference_owner_recent" });
  await reference.createIndex({ ownerId: 1, status: 1 }, { name: "reference_owner_status" });

  const shortlist = db.collection(COLLECTIONS.shortlist);
  await shortlist.createIndex(
    { ownerId: 1, targetType: 1, targetId: 1 },
    { unique: true, partialFilterExpression: { deletedAt: null }, name: "uniq_active_shortlist_target" }
  );
  await shortlist.createIndex({ ownerId: 1, createdAt: -1, _id: -1 }, { name: "shortlist_owner_recent" });

  const application = db.collection(COLLECTIONS.application);
  await application.createIndex(
    { ownerId: 1, targetKey: 1 },
    { unique: true, partialFilterExpression: { deletedAt: null }, name: "uniq_active_application_target" }
  );
  await application.createIndex({ ownerId: 1, applicationStatus: 1 }, { name: "application_owner_status" });
  const applicantDocument = db.collection(COLLECTIONS.document);
  const sopDraft = db.collection(COLLECTIONS.sopDraft);
  await sopDraft.createIndex(
    { ownerId: 1, updatedAt: -1 },
    { name: "sop_owner_recent" }
  );
  await applicantDocument.createIndex(
    { ownerId: 1, category: 1, createdAt: -1 },
    { name: "document_owner_category_recent" }
  );
  await applicantDocument.createIndex(
    { ownerId: 1, programmeId: 1 },
    { name: "document_owner_programme" }
  );
  await application.createIndex({ ownerId: 1, updatedAt: -1 }, { name: "application_owner_updated" });

  const applicationEvent = db.collection(COLLECTIONS.applicationEvent);
  await applicationEvent.createIndex({ applicationId: 1, createdAt: 1, _id: 1 }, { name: "event_application_timeline" });
  await applicationEvent.createIndex({ ownerId: 1, createdAt: -1 }, { name: "event_owner_recent" });

  logger.info("applicant_indexes_ready");
}
