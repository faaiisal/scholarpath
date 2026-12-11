import { randomUUID } from "node:crypto";
import type { Document } from "mongodb";

import { conflict, invalidRequest, notFound } from "./errors.js";
import { storageNotConfigured, type DocumentStorage, type SignedUrl } from "./document-storage.js";
import type { ListResult, OwnerScopedRepository } from "./repositories.js";
import type { Pagination } from "./schemas.js";
import type {
  ApplicantDocument,
  DocumentCategory,
  DocumentVersion,
} from "./types.js";

// Owner-scoped document metadata service. Files themselves live in private
// S3-compatible storage; this service owns validation, server-generated
// storage keys, versioning, and signed-URL issuance. Storage keys and owner
// ids are never accepted from clients.

export const MAX_DOCUMENT_SIZE_BYTES = 10 * 1024 * 1024;
export const UPLOAD_URL_EXPIRES_SECONDS = 900;
export const DOWNLOAD_URL_EXPIRES_SECONDS = 300;

const MIME_BY_EXTENSION: Record<string, string[]> = {
  pdf: ["application/pdf"],
  doc: ["application/msword"],
  docx: ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
  jpg: ["image/jpeg"],
  jpeg: ["image/jpeg"],
  png: ["image/png"],
  txt: ["text/plain"],
};

export interface UploadIntentInput {
  title: string;
  category: DocumentCategory;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  programmeId?: string;
  applicationId?: string;
}

export interface DocumentMetadataUpdate {
  title?: string;
  category?: DocumentCategory;
  programmeId?: string;
  applicationId?: string;
}

export interface DocumentDtoVersion {
  version: number;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  status: DocumentVersion["status"];
  uploadedAt: Date;
}

export interface DocumentDto {
  id: string;
  ownerId: string;
  title: string;
  category: DocumentCategory;
  programmeId?: string;
  applicationId?: string;
  status: "pending_upload" | "ready";
  currentVersion: number;
  current: DocumentDtoVersion | null;
  versions: DocumentDtoVersion[];
  createdAt: Date;
  updatedAt: Date;
}

export interface DocumentService {
  list(
    ownerId: string,
    filters: { category?: DocumentCategory; programmeId?: string },
    pagination: Pagination
  ): Promise<ListResult<DocumentDto>>;
  get(ownerId: string, id: string): Promise<DocumentDto>;
  createUploadIntent(
    ownerId: string,
    input: UploadIntentInput
  ): Promise<{ document: DocumentDto; upload: SignedUrl }>;
  confirmUpload(ownerId: string, id: string): Promise<DocumentDto>;
  createReplaceIntent(
    ownerId: string,
    id: string,
    input: UploadIntentInput
  ): Promise<{ document: DocumentDto; upload: SignedUrl }>;
  updateMetadata(ownerId: string, id: string, input: DocumentMetadataUpdate): Promise<DocumentDto>;
  createDownloadUrl(ownerId: string, id: string): Promise<SignedUrl>;
  remove(ownerId: string, id: string): Promise<void>;
}

type DocumentRepo = OwnerScopedRepository<ApplicantDocument, Document, Document>;

export function validateUploadFile(input: {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}): { extension: string; safeFileName: string } {
  const raw = input.fileName.trim();
  // Reject path traversal and separators outright; never trust client paths.
  if (!raw || raw.includes("/") || raw.includes("\\") || raw.includes("..") || raw.includes("\0")) {
    throw invalidRequest("Invalid file name.");
  }
  const dot = raw.lastIndexOf(".");
  if (dot <= 0 || dot === raw.length - 1) throw invalidRequest("File extension is required.");
  const extension = raw.slice(dot + 1).toLowerCase();
  const allowedMime = MIME_BY_EXTENSION[extension];
  if (!allowedMime) throw invalidRequest("Unsupported file type.");
  if (!allowedMime.includes(input.mimeType.trim().toLowerCase())) {
    throw invalidRequest("File type does not match its extension.");
  }
  if (!Number.isInteger(input.sizeBytes) || input.sizeBytes < 1 || input.sizeBytes > MAX_DOCUMENT_SIZE_BYTES) {
    throw invalidRequest(`File must be between 1 byte and ${MAX_DOCUMENT_SIZE_BYTES} bytes.`);
  }
  const safeFileName = raw.replace(/[^\w.\- ]+/g, "_").slice(0, 255);
  return { extension, safeFileName };
}

function generateStorageKey(ownerId: string, version: number, safeFileName: string): string {
  return `documents/${ownerId}/${randomUUID()}/v${version}/${safeFileName}`;
}

function toDocumentDto(doc: ApplicantDocument): DocumentDto {
  const versions: DocumentDtoVersion[] = [...(doc.versions ?? [])]
    .sort((a, b) => a.version - b.version)
    .map((version) => ({
      version: version.version,
      fileName: version.fileName,
      mimeType: version.mimeType,
      sizeBytes: version.sizeBytes,
      status: version.status,
      uploadedAt: version.uploadedAt,
    }));
  const current =
    versions.find((version) => version.version === doc.currentVersion) ?? null;
  return {
    id: doc.id,
    ownerId: doc.ownerId,
    title: doc.title,
    category: doc.category,
    ...(doc.programmeId ? { programmeId: doc.programmeId } : {}),
    ...(doc.applicationId ? { applicationId: doc.applicationId } : {}),
    status: current ? "ready" : "pending_upload",
    currentVersion: doc.currentVersion,
    current,
    versions,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export function createDocumentService(
  repo: DocumentRepo,
  storage: DocumentStorage
): DocumentService {
  async function requireDocument(ownerId: string, id: string): Promise<ApplicantDocument> {
    const doc = await repo.findById(ownerId, id);
    if (!doc || doc.deletedAt) throw notFound();
    return doc;
  }

  return {
    async list(ownerId, filters, pagination) {
      const filter: Document = { deletedAt: null };
      if (filters.category) filter.category = filters.category;
      if (filters.programmeId) filter.programmeId = filters.programmeId;
      const result = await repo.listWhere(ownerId, filter, pagination);
      return { items: result.items.map(toDocumentDto), total: result.total };
    },

    async get(ownerId, id) {
      return toDocumentDto(await requireDocument(ownerId, id));
    },

    async createUploadIntent(ownerId, input) {
      const { safeFileName } = validateUploadFile(input);
      // Fail closed before writing metadata when no private provider is
      // configured — no orphaned records, no fake uploads.
      if (!storage.isConfigured) throw storageNotConfigured();

      const key = generateStorageKey(ownerId, 1, safeFileName);
      const version: DocumentVersion = {
        version: 1,
        storageKey: key,
        fileName: safeFileName,
        mimeType: input.mimeType.trim().toLowerCase(),
        sizeBytes: input.sizeBytes,
        status: "pending_upload",
        uploadedAt: new Date(),
      };
      const doc = await repo.create(ownerId, {
        title: input.title.trim(),
        category: input.category,
        ...(input.programmeId ? { programmeId: input.programmeId } : {}),
        ...(input.applicationId ? { applicationId: input.applicationId } : {}),
        currentVersion: 0,
        versions: [version],
      });
      const upload = await storage.createUploadUrl(key, input.mimeType);
      return { document: toDocumentDto(doc), upload };
    },

    async confirmUpload(ownerId, id) {
      const doc = await requireDocument(ownerId, id);
      const versions = [...(doc.versions ?? [])].sort((a, b) => a.version - b.version);
      const latest = versions[versions.length - 1];
      if (!latest) throw notFound();
      if (latest.status === "ready") return toDocumentDto(doc);

      const exists = await storage.headObject(latest.storageKey);
      if (!exists) {
        throw conflict("Uploaded file was not received by storage yet. Please retry the upload.");
      }
      const updatedVersions = versions.map((version) =>
        version.version === latest.version ? { ...version, status: "ready" as const } : version
      );
      const updated = await repo.updateById(ownerId, id, {
        versions: updatedVersions as unknown as Document,
        currentVersion: latest.version,
      });
      if (!updated) throw notFound();
      return toDocumentDto(updated);
    },

    async createReplaceIntent(ownerId, id, input) {
      const doc = await requireDocument(ownerId, id);
      const { safeFileName } = validateUploadFile(input);
      if (!storage.isConfigured) throw storageNotConfigured();
      const nextVersion = (doc.versions ?? []).reduce((max, v) => Math.max(max, v.version), 0) + 1;
      const key = generateStorageKey(ownerId, nextVersion, safeFileName);
      const version: DocumentVersion = {
        version: nextVersion,
        storageKey: key,
        fileName: safeFileName,
        mimeType: input.mimeType.trim().toLowerCase(),
        sizeBytes: input.sizeBytes,
        status: "pending_upload",
        uploadedAt: new Date(),
      };
      const updated = await repo.updateById(ownerId, id, {
        title: input.title.trim(),
        category: input.category,
        versions: [...(doc.versions ?? []), version] as unknown as Document,
      });
      if (!updated) throw notFound();
      const upload = await storage.createUploadUrl(key, input.mimeType);
      return { document: toDocumentDto(updated), upload };
    },

    async updateMetadata(ownerId, id, input) {
      await requireDocument(ownerId, id);
      const updated = await repo.updateById(ownerId, id, input as unknown as Document);
      if (!updated) throw notFound();
      return toDocumentDto(updated);
    },

    async createDownloadUrl(ownerId, id) {
      const doc = await requireDocument(ownerId, id);
      const current = (doc.versions ?? []).find((version) => version.version === doc.currentVersion);
      if (!current || current.status !== "ready") {
        throw conflict("This document has no uploaded file yet.");
      }
      return storage.createDownloadUrl(current.storageKey);
    },

    async remove(ownerId, id) {
      const doc = await requireDocument(ownerId, id);
      const deleted = await repo.softDeleteById(ownerId, id);
      if (!deleted) throw notFound();
      // Best-effort object cleanup: metadata is already inaccessible, but a
      // failed delete must not resurrect access. Orphaned objects (if any)
      // remain private in the bucket for operator cleanup.
      if (storage.isConfigured) {
        for (const version of doc.versions ?? []) {
          await storage.deleteObject(version.storageKey).catch(() => undefined);
        }
      }
    },
  };
}
