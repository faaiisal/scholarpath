import { describe, expect, it } from "vitest";

import {
  createDocumentService,
  validateUploadFile,
  MAX_DOCUMENT_SIZE_BYTES,
} from "../src/domain/document-service.js";
import {
  NullDocumentStorage,
  S3DocumentStorage,
  documentStorageConfigFromEnv,
  type DocumentStorage,
  type SignedUrl,
} from "../src/domain/document-storage.js";
import { MemoryOwnerScopedRepository } from "./support/domain-fakes.js";

class FakeStorage implements DocumentStorage {
  readonly isConfigured = true;
  objects = new Set<string>();
  deleted: string[] = [];

  async createUploadUrl(key: string, _mimeType: string): Promise<SignedUrl> {
    return {
      url: `https://storage.test/put/${key}?sig=put`,
      expiresAt: new Date(Date.now() + 900_000),
      method: "PUT",
      headers: {},
    };
  }
  async createDownloadUrl(key: string): Promise<SignedUrl> {
    return {
      url: `https://storage.test/get/${key}?sig=get`,
      expiresAt: new Date(Date.now() + 300_000),
      method: "GET",
      headers: {},
    };
  }
  async headObject(key: string): Promise<boolean> {
    return this.objects.has(key);
  }
  async deleteObject(key: string): Promise<void> {
    this.deleted.push(key);
    this.objects.delete(key);
  }
}

function setup(storage: DocumentStorage = new FakeStorage()) {
  const repo = new MemoryOwnerScopedRepository();
  const service = createDocumentService(repo as never, storage);
  return { repo, storage, service };
}

const intent = {
  title: "Passport",
  category: "passport" as const,
  fileName: "passport.pdf",
  mimeType: "application/pdf",
  sizeBytes: 1234,
};

describe("upload validation", () => {
  it("accepts allowed types and rejects traversal names", () => {
    expect(validateUploadFile(intent).extension).toBe("pdf");
    expect(() => validateUploadFile({ ...intent, fileName: "../secret.pdf" })).toThrow();
    expect(() => validateUploadFile({ ...intent, fileName: "a/b.pdf" })).toThrow();
    expect(() => validateUploadFile({ ...intent, fileName: "noext" })).toThrow();
  });

  it("rejects unsupported types, MIME mismatches and oversize files", () => {
    expect(() => validateUploadFile({ ...intent, fileName: "x.exe", mimeType: "application/x-msdownload" })).toThrow(/Unsupported/);
    expect(() => validateUploadFile({ ...intent, mimeType: "image/png" })).toThrow(/does not match/);
    expect(() => validateUploadFile({ ...intent, sizeBytes: MAX_DOCUMENT_SIZE_BYTES + 1 })).toThrow();
    expect(() => validateUploadFile({ ...intent, sizeBytes: 0 })).toThrow();
  });
});

describe("document lifecycle with configured storage", () => {
  function storedKey(repo: unknown, documentId: string, version: number): string {
    const rows = (repo as { rows: Map<string, { versions: Array<{ storageKey: string; version: number }> }> }).rows;
    for (const row of rows.values()) {
      void documentId;
      const found = row.versions.find((v) => v.version === version);
      if (found) return found.storageKey;
    }
    throw new Error("version key not found");
  }

  it("creates a pending upload with a server-generated key, then confirms", async () => {
    const fake = new FakeStorage();
    const { service, repo } = setup(fake);
    const { document, upload } = await service.createUploadIntent("owner-a", intent);
    expect(document.status).toBe("pending_upload");
    expect(document.currentVersion).toBe(0);
    expect(upload.url).toContain("sig=put");
    expect(JSON.stringify(document)).not.toMatch(/storageKey|documents\/owner-a/);

    await expect(service.confirmUpload("owner-a", document.id)).rejects.toMatchObject({ status: 409 });

    fake.objects.add(storedKey(repo, document.id, 1));
    const confirmed = await service.confirmUpload("owner-a", document.id);
    expect(confirmed.status).toBe("ready");
    expect(confirmed.currentVersion).toBe(1);
    expect(confirmed.current?.fileName).toBe("passport.pdf");
  });

  it("downloads only the ready version, replaces as a new version, then deletes", async () => {
    const fake = new FakeStorage();
    const { service, repo } = setup(fake);
    const { document } = await service.createUploadIntent("owner-a", intent);
    const key1 = storedKey(repo, document.id, 1);
    fake.objects.add(key1);
    await service.confirmUpload("owner-a", document.id);

    const download = await service.createDownloadUrl("owner-a", document.id);
    expect(download.url).toContain("sig=get");
    expect(download.method).toBe("GET");

    const replacement = await service.createReplaceIntent("owner-a", document.id, {
      ...intent,
      fileName: "passport-renewed.pdf",
    });
    expect(replacement.document.versions).toHaveLength(2);
    expect(replacement.document.currentVersion).toBe(1); // old version still active
    fake.objects.add(storedKey(repo, document.id, 2));
    const afterReplace = await service.confirmUpload("owner-a", document.id);
    expect(afterReplace.currentVersion).toBe(2);
    expect(afterReplace.current?.fileName).toBe("passport-renewed.pdf");
    expect(afterReplace.versions).toHaveLength(2);

    await service.remove("owner-a", document.id);
    expect(fake.deleted).toContain(key1);
    await expect(service.get("owner-a", document.id)).rejects.toMatchObject({ status: 404 });
  });

  it("enforces ownership on every operation", async () => {
    const { service } = setup();
    const { document } = await service.createUploadIntent("owner-a", intent);
    await expect(service.get("owner-b", document.id)).rejects.toMatchObject({ status: 404 });
    await expect(service.remove("owner-b", document.id)).rejects.toMatchObject({ status: 404 });
    await expect(service.createDownloadUrl("owner-b", document.id)).rejects.toMatchObject({ status: 404 });
    await expect(service.updateMetadata("owner-b", document.id, { title: "Hacked" })).rejects.toMatchObject({ status: 404 });
  });

  it("renames and recategorises metadata without touching versions", async () => {
    const { service } = setup();
    const { document } = await service.createUploadIntent("owner-a", intent);
    const updated = await service.updateMetadata("owner-a", document.id, {
      title: "Passport scan",
      category: "other",
      programmeId: "prog_1",
    });
    expect(updated.title).toBe("Passport scan");
    expect(updated.category).toBe("other");
    expect(updated.programmeId).toBe("prog_1");
    expect(updated.versions).toHaveLength(1);
  });

  it("fails closed with 501 and writes nothing when storage is unconfigured", async () => {
    const { service, repo } = setup(new NullDocumentStorage());
    await expect(service.createUploadIntent("owner-a", intent)).rejects.toMatchObject({
      status: 501,
      code: "storage_not_configured",
    });
    const rows = (repo as unknown as { rows: Map<string, unknown> }).rows;
    expect(rows.size).toBe(0);
  });
});

describe("S3-compatible presigning", () => {
  it("reads config only when the provider and credentials are complete", () => {
    expect(documentStorageConfigFromEnv({})).toBeNull();
    expect(
      documentStorageConfigFromEnv({ DOCUMENT_STORAGE_PROVIDER: "s3", DOCUMENT_STORAGE_BUCKET: "b" })
    ).toBeNull();
    const config = documentStorageConfigFromEnv({
      DOCUMENT_STORAGE_PROVIDER: "s3",
      DOCUMENT_STORAGE_BUCKET: "docs",
      DOCUMENT_STORAGE_REGION: "auto",
      DOCUMENT_STORAGE_ENDPOINT: "https://acct.r2.cloudflarestorage.com",
      DOCUMENT_STORAGE_ACCESS_KEY_ID: "AKID",
      DOCUMENT_STORAGE_SECRET_ACCESS_KEY: "secret",
    });
    expect(config?.bucket).toBe("docs");
  });

  it("generates expiring PUT and GET presigned URLs scoped to the key", async () => {
    const storage = new S3DocumentStorage(
      {
        bucket: "private-docs",
        region: "auto",
        endpoint: "https://acct.r2.cloudflarestorage.com",
        accessKeyId: "AKID",
        secretAccessKey: "secret",
      },
      (async () => new Response(null, { status: 200 })) as typeof fetch
    );
    const now = new Date("2026-12-10T12:00:00.000Z");
    const put = await storage.createUploadUrl("documents/o1/k/v1/a.pdf", "application/pdf", now);
    const get = await storage.createDownloadUrl("documents/o1/k/v1/a.pdf", now);
    expect(put.method).toBe("PUT");
    expect(put.url).toContain("X-Amz-Expires=900");
    expect(put.url).toContain("X-Amz-Signature=");
    expect(put.url).toContain("/private-docs/documents/o1/k/v1/a.pdf");
    expect(get.url).toContain("X-Amz-Expires=300");
    expect(get.url).not.toBe(put.url);
    expect(put.expiresAt.getTime() - now.getTime()).toBe(900_000);
  });
});
