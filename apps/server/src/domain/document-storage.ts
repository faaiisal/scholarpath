import { createHash, createHmac } from "node:crypto";

import { DomainError } from "./errors.js";

// Private document object storage.
//
// Supports any S3-compatible provider (AWS S3, Cloudflare R2, MinIO) via
// SigV4 presigned URLs generated server-side. Objects are never given public
// URLs: uploads and downloads use short-lived presigned URLs only.
//
// Configuration (server env only, never NEXT_PUBLIC_):
//   DOCUMENT_STORAGE_PROVIDER=s3
//   DOCUMENT_STORAGE_BUCKET=<bucket>
//   DOCUMENT_STORAGE_REGION=<region, "auto" for R2>
//   DOCUMENT_STORAGE_ENDPOINT=<https://account.r2.cloudflarestorage.com> (R2/MinIO)
//   DOCUMENT_STORAGE_ACCESS_KEY_ID=<key>
//   DOCUMENT_STORAGE_SECRET_ACCESS_KEY=<secret>
//
// When unconfigured, every operation fails closed with 501
// "storage_not_configured" — uploads are never silently faked.

export interface SignedUrl {
  url: string;
  expiresAt: Date;
  method: "PUT" | "GET";
  headers: Record<string, string>;
}

export interface DocumentStorage {
  readonly isConfigured: boolean;
  createUploadUrl(key: string, mimeType: string, now?: Date): Promise<SignedUrl>;
  createDownloadUrl(key: string, now?: Date): Promise<SignedUrl>;
  headObject(key: string): Promise<boolean>;
  deleteObject(key: string): Promise<void>;
}

export interface DocumentStorageConfig {
  bucket: string;
  region: string;
  endpoint?: string;
  accessKeyId: string;
  secretAccessKey: string;
}

export function storageNotConfigured(): DomainError {
  return new DomainError(
    "storage_not_configured",
    501,
    "Secure document storage is not configured on this deployment. Uploads are unavailable until a private storage provider is configured."
  );
}

export function documentStorageConfigFromEnv(
  env: Record<string, string | undefined> = process.env
): DocumentStorageConfig | null {
  if (env.DOCUMENT_STORAGE_PROVIDER?.trim().toLowerCase() !== "s3") return null;
  const bucket = env.DOCUMENT_STORAGE_BUCKET?.trim();
  const region = env.DOCUMENT_STORAGE_REGION?.trim() || "auto";
  const accessKeyId = env.DOCUMENT_STORAGE_ACCESS_KEY_ID?.trim();
  const secretAccessKey = env.DOCUMENT_STORAGE_SECRET_ACCESS_KEY?.trim();
  const endpoint = env.DOCUMENT_STORAGE_ENDPOINT?.trim() || undefined;
  if (!bucket || !accessKeyId || !secretAccessKey) return null;
  return { bucket, region, endpoint, accessKeyId, secretAccessKey };
}

function sha256Hex(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

function hmac(key: Buffer | string, value: string): Buffer {
  return createHmac("sha256", key).update(value, "utf8").digest();
}

function signingKey(secret: string, dateStamp: string, region: string): Buffer {
  const kDate = hmac(`AWS4${secret}`, dateStamp);
  const kRegion = hmac(kDate, region);
  const kService = hmac(kRegion, "s3");
  return hmac(kService, "aws4_request");
}

function encodeKey(key: string): string {
  return key.split("/").map(encodeURIComponent).join("/");
}

function amzDate(date: Date): { dateTime: string; dateStamp: string } {
  const iso = date.toISOString().replace(/[:-]|\.\d{3}/g, "");
  return { dateTime: iso, dateStamp: iso.slice(0, 8) };
}

export class NullDocumentStorage implements DocumentStorage {
  readonly isConfigured = false;
  async createUploadUrl(): Promise<SignedUrl> { throw storageNotConfigured(); }
  async createDownloadUrl(): Promise<SignedUrl> { throw storageNotConfigured(); }
  async headObject(): Promise<boolean> { throw storageNotConfigured(); }
  async deleteObject(): Promise<void> { throw storageNotConfigured(); }
}

export class S3DocumentStorage implements DocumentStorage {
  readonly isConfigured = true;

  constructor(
    private readonly config: DocumentStorageConfig,
    private readonly fetchFn: typeof fetch = fetch
  ) {}

  private hostAndPath(key: string): { host: string; canonicalUri: string; urlBase: string } {
    const { bucket, region, endpoint } = this.config;
    if (endpoint) {
      const host = new URL(endpoint).host;
      const path = `/${bucket}/${encodeKey(key)}`;
      return { host, canonicalUri: encodeURI(path), urlBase: `${endpoint.replace(/\/+$/, "")}${path}` };
    }
    const host = `${bucket}.s3.${region}.amazonaws.com`;
    const path = `/${encodeKey(key)}`;
    return { host, canonicalUri: encodeURI(path), urlBase: `https://${host}${path}` };
  }

  private presign(method: "PUT" | "GET", key: string, expiresSeconds: number, mimeType?: string, now = new Date()): SignedUrl {
    const { host, canonicalUri, urlBase } = this.hostAndPath(key);
    const { dateTime, dateStamp } = amzDate(now);
    const scope = `${dateStamp}/${this.config.region}/s3/aws4_request`;
    const headers: Record<string, string> = mimeType ? { "content-type": mimeType } : {};
    const signedHeaders = mimeType ? "content-type;host" : "host";

    const query = new Map<string, string>([
      ["X-Amz-Algorithm", "AWS4-HMAC-SHA256"],
      ["X-Amz-Credential", `${this.config.accessKeyId}/${scope}`],
      ["X-Amz-Date", dateTime],
      ["X-Amz-Expires", String(expiresSeconds)],
      ["X-Amz-SignedHeaders", signedHeaders],
    ]);
    const canonicalQuery = [...query.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
      .join("&");

    const canonicalHeaders = mimeType ? `content-type:${mimeType}\nhost:${host}\n` : `host:${host}\n`;
    const canonicalRequest = [method, canonicalUri, canonicalQuery, canonicalHeaders, signedHeaders, "UNSIGNED-PAYLOAD"].join("\n");
    const stringToSign = ["AWS4-HMAC-SHA256", dateTime, scope, sha256Hex(canonicalRequest)].join("\n");
    const signature = createHmac("sha256", signingKey(this.config.secretAccessKey, dateStamp, this.config.region))
      .update(stringToSign, "utf8")
      .digest("hex");

    return {
      url: `${urlBase}?${canonicalQuery}&X-Amz-Signature=${signature}`,
      expiresAt: new Date(now.getTime() + expiresSeconds * 1000),
      method,
      headers,
    };
  }

  async createUploadUrl(key: string, mimeType: string, now = new Date()): Promise<SignedUrl> {
    return this.presign("PUT", key, 900, mimeType, now);
  }

  async createDownloadUrl(key: string, now = new Date()): Promise<SignedUrl> {
    return this.presign("GET", key, 300, undefined, now);
  }

  private async signedRequest(method: "HEAD" | "DELETE", key: string): Promise<Response> {
    const { host, canonicalUri, urlBase } = this.hostAndPath(key);
    const now = new Date();
    const { dateTime, dateStamp } = amzDate(now);
    const scope = `${dateStamp}/${this.config.region}/s3/aws4_request`;
    const payloadHash = sha256Hex("");
    const canonicalHeaders = `host:${host}\nx-amz-content-sha256:${payloadHash}\nx-amz-date:${dateTime}\n`;
    const signedHeaders = "host;x-amz-content-sha256;x-amz-date";
    const canonicalRequest = [method, canonicalUri, "", canonicalHeaders, signedHeaders, payloadHash].join("\n");
    const stringToSign = ["AWS4-HMAC-SHA256", dateTime, scope, sha256Hex(canonicalRequest)].join("\n");
    const signature = createHmac("sha256", signingKey(this.config.secretAccessKey, dateStamp, this.config.region))
      .update(stringToSign, "utf8")
      .digest("hex");
    return this.fetchFn(urlBase, {
      method,
      headers: {
        host,
        "x-amz-content-sha256": payloadHash,
        "x-amz-date": dateTime,
        authorization: `AWS4-HMAC-SHA256 Credential=${this.config.accessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
      },
    });
  }

  async headObject(key: string): Promise<boolean> {
    const res = await this.signedRequest("HEAD", key);
    return res.ok;
  }

  async deleteObject(key: string): Promise<void> {
    const res = await this.signedRequest("DELETE", key);
    if (!res.ok && res.status !== 404) {
      throw new DomainError("storage_error", 502, "Could not delete the stored object.");
    }
  }
}

export function createDocumentStorage(
  env: Record<string, string | undefined> = process.env
): DocumentStorage {
  const config = documentStorageConfigFromEnv(env);
  return config ? new S3DocumentStorage(config) : new NullDocumentStorage();
}
