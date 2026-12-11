"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";

import { ApiError } from "@/lib/api-client";
import {
  confirmDocumentUpload,
  createDocumentReplaceIntent,
  createDocumentUploadIntent,
  deleteDocument,
  getDocumentDownloadUrl,
  listDocuments,
  updateDocument,
  type ApplicantDocumentDTO,
  type DocumentCategory,
  type SignedUploadDTO,
} from "@/lib/applicant-client";
import type { PublicProgramme } from "@/lib/public-programme";

const CATEGORIES: Array<{ key: DocumentCategory; label: string }> = [
  { key: "passport", label: "Passport / Identity" },
  { key: "transcript", label: "Transcripts" },
  { key: "degree_certificate", label: "Degree Certificates" },
  { key: "grading_scale", label: "Grading Scale" },
  { key: "medium_of_instruction", label: "Medium of Instruction" },
  { key: "language_certificate", label: "Language Certificates" },
  { key: "cv", label: "CV / Résumé" },
  { key: "recommendation_letter", label: "Recommendation Letters" },
  { key: "employment_certificate", label: "Employment Certificates" },
  { key: "course_description", label: "Course Descriptions" },
  { key: "research", label: "Research Documents" },
  { key: "sop", label: "SOP / Motivation Letters" },
  { key: "other", label: "Other" },
];

const MAX_SIZE = 10 * 1024 * 1024;
const ALLOWED_MIME: Record<string, string[]> = {
  pdf: ["application/pdf"],
  doc: ["application/msword"],
  docx: ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
  jpg: ["image/jpeg"],
  jpeg: ["image/jpeg"],
  png: ["image/png"],
  txt: ["text/plain"],
};

function categoryLabel(key: DocumentCategory): string {
  return CATEGORIES.find((c) => c.key === key)?.label ?? key;
}

function formatSize(bytes?: number): string {
  if (!bytes) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function clientValidateFile(file: File): string | null {
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  const allowed = ALLOWED_MIME[extension];
  if (!allowed) return "Unsupported file type. Use PDF, DOC, DOCX, JPG, PNG, or TXT.";
  if (file.type && !allowed.includes(file.type)) return "File type does not match its extension.";
  if (file.size < 1 || file.size > MAX_SIZE) return "File must be between 1 byte and 10 MB.";
  return null;
}

/** PUT a file directly to private storage with progress (never via our server). */
function putFileWithProgress(
  upload: SignedUploadDTO,
  file: File,
  onProgress: (percent: number) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(upload.method, upload.url, true);
    for (const [name, value] of Object.entries(upload.headers ?? {})) {
      xhr.setRequestHeader(name, value);
    }
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300
        ? resolve()
        : reject(new Error(`Storage upload failed (${xhr.status}). Please retry.`));
    xhr.onerror = () => reject(new Error("Storage upload failed. Check your connection and retry."));
    xhr.send(file);
  });
}

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<ApplicantDocumentDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [storageUnavailable, setStorageUnavailable] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const [categoryFilter, setCategoryFilter] = useState<DocumentCategory | "all">("all");
  const [programmes, setProgrammes] = useState<PublicProgramme[]>([]);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<DocumentCategory>("transcript");
  const [programmeId, setProgrammeId] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);

  const replaceRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");

  const retry = useCallback(() => setReloadKey((value) => value + 1), []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const [docs, res] = await Promise.all([
          listDocuments(),
          fetch("/api/programmes", { credentials: "include" }).catch(() => null),
        ]);
        if (cancelled) return;
        setDocuments(docs);
        if (res?.ok) {
          const data = (await res.json()) as PublicProgramme[];
          setProgrammes(Array.isArray(data) ? data : []);
        }
      } catch (err: unknown) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load documents.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const counts = useMemo(() => {
    const out = new Map<DocumentCategory, number>();
    for (const doc of documents) out.set(doc.category, (out.get(doc.category) ?? 0) + 1);
    return out;
  }, [documents]);

  const visible = useMemo(
    () => (categoryFilter === "all" ? documents : documents.filter((d) => d.category === categoryFilter)),
    [documents, categoryFilter]
  );

  const programmeName = useCallback(
    (id?: string) => programmes.find((p) => p.id === id)?.acronym ?? id,
    [programmes]
  );

  async function handleUpload(event: React.FormEvent) {
    event.preventDefault();
    if (!file) {
      setFeedback("Choose a file to upload.");
      return;
    }
    const validationError = clientValidateFile(file);
    if (validationError) {
      setFeedback(validationError);
      return;
    }
    setUploading(true);
    setProgress(0);
    setFeedback(null);
    setStorageUnavailable(false);
    try {
      const { document, upload } = await createDocumentUploadIntent({
        title: title.trim() || file.name,
        category,
        fileName: file.name,
        mimeType: file.type || "application/octet-stream",
        sizeBytes: file.size,
        ...(programmeId ? { programmeId } : {}),
      });
      await putFileWithProgress(upload, file, setProgress);
      const confirmed = await confirmDocumentUpload(document.id);
      setDocuments((prev) => [confirmed, ...prev.filter((d) => d.id !== document.id)]);
      setTitle("");
      setFile(null);
      setFeedback("Document uploaded privately to your vault.");
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 501) {
        setStorageUnavailable(true);
        setFeedback("Secure storage is not configured on this deployment yet, so uploads are disabled. No file was uploaded.");
      } else {
        setFeedback(err instanceof Error ? err.message : "Upload failed. Please retry.");
      }
    } finally {
      setUploading(false);
      setProgress(0);
    }
  }

  async function handleReplace(id: string, replacement: File) {
    const validationError = clientValidateFile(replacement);
    if (validationError) {
      setFeedback(validationError);
      return;
    }
    setBusyId(id);
    setFeedback(null);
    try {
      const doc = documents.find((d) => d.id === id);
      const { upload } = await createDocumentReplaceIntent(id, {
        title: doc?.title ?? replacement.name,
        category: doc?.category ?? "other",
        fileName: replacement.name,
        mimeType: replacement.type || "application/octet-stream",
        sizeBytes: replacement.size,
      });
      await putFileWithProgress(upload, replacement, () => undefined);
      const confirmed = await confirmDocumentUpload(id);
      setDocuments((prev) => prev.map((d) => (d.id === id ? confirmed : d)));
      setFeedback("Document replaced with a new version.");
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 501) setStorageUnavailable(true);
      setFeedback(err instanceof Error ? err.message : "Replacement failed. Please retry.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDownload(id: string) {
    setBusyId(id);
    setFeedback(null);
    try {
      const { url } = await getDocumentDownloadUrl(id);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (err: unknown) {
      setFeedback(err instanceof Error ? err.message : "Download link could not be created.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id: string) {
    setBusyId(id);
    try {
      await deleteDocument(id);
      setDocuments((prev) => prev.filter((d) => d.id !== id));
      setConfirmDeleteId(null);
      setFeedback("Document deleted from your vault.");
    } catch (err: unknown) {
      setFeedback(err instanceof Error ? err.message : "Delete failed. Please retry.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleRename(id: string) {
    if (!editTitle.trim()) return;
    setBusyId(id);
    try {
      const updated = await updateDocument(id, { title: editTitle.trim() });
      setDocuments((prev) => prev.map((d) => (d.id === id ? updated : d)));
      setEditingId(null);
    } catch (err: unknown) {
      setFeedback(err instanceof Error ? err.message : "Rename failed. Please retry.");
    } finally {
      setBusyId(null);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div role="status" className="rounded-2xl bg-surface-container-lowest p-8 text-center shadow-sm">
          <span className="material-symbols-outlined text-2xl text-on-surface-variant" aria-hidden="true">hourglass_empty</span>
          <p className="mt-2 font-body-md text-body-md text-on-surface">Loading your document vault…</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div role="alert" className="rounded-2xl bg-surface-container-lowest p-8 text-center shadow-sm">
          <span className="material-symbols-outlined text-2xl text-on-error-container" aria-hidden="true">error</span>
          <h1 className="mt-2 font-headline-md text-headline-md font-bold text-on-surface">Could not load your documents</h1>
          <p className="mt-1 font-body-sm text-body-sm text-secondary">{error}</p>
          <button type="button" onClick={retry} className="mt-4 rounded-full bg-primary-container px-5 py-2 font-label-md text-label-md font-bold text-on-primary-container">
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-space-lg">
      <div className="space-y-space-xs">
        <p className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">Documents</p>
        <h1 className="font-headline-xl text-headline-xl tracking-tight text-on-surface">Document &amp; SOP Vault</h1>
        <p className="max-w-3xl font-body-md text-body-md text-secondary">
          Your private document library. Files are stored privately under your account only —
          never at public links — and downloads use short-lived secure links.
        </p>
      </div>

      <div className="flex items-start gap-2 rounded-2xl bg-surface-container-lowest p-space-md shadow-sm">
        <span className="material-symbols-outlined text-[20px] text-tertiary" aria-hidden="true">lock</span>
        <p className="font-body-sm text-body-sm text-secondary">
          Privacy: only you can see your documents. Nothing here is shared with other applicants
          or published. Deleting a document removes it from your vault.
        </p>
      </div>

      {storageUnavailable && (
        <div role="alert" className="rounded-2xl bg-error-container/40 p-space-md shadow-sm">
          <p className="font-title-md text-title-md font-bold text-on-surface">Uploads are not configured yet</p>
          <p className="mt-1 font-body-sm text-body-sm text-secondary">
            Secure private storage has not been configured on this deployment, so file uploads
            are safely disabled. You can still browse, rename, or delete existing metadata.
            An administrator must configure a private storage provider (see deployment settings)
            before uploads can be enabled — no file was uploaded just now.
          </p>
        </div>
      )}

      {feedback && (
        <p role="status" className="rounded-xl bg-surface-container-high px-3 py-2 font-body-sm text-body-sm text-on-surface">
          {feedback}
        </p>
      )}

      <section className="space-y-space-md rounded-2xl bg-surface-container-lowest p-space-md shadow-sm" aria-labelledby="upload-heading">
        <h2 id="upload-heading" className="font-title-lg text-title-lg font-bold text-on-surface">Upload a document</h2>
        <form onSubmit={handleUpload} className="grid grid-cols-1 gap-space-md sm:grid-cols-2">
          <label className="space-y-1.5">
            <span className="font-label-sm text-label-sm font-semibold text-on-surface">Title</span>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Bachelor's transcript"
              className="w-full rounded-lg border border-surface-container-high bg-white px-3 py-2.5 font-body-sm text-body-sm"
            />
          </label>
          <label className="space-y-1.5">
            <span className="font-label-sm text-label-sm font-semibold text-on-surface">Category</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as DocumentCategory)}
              className="w-full rounded-lg border border-surface-container-high bg-white px-3 py-2.5 font-body-sm text-body-sm"
            >
              {CATEGORIES.map((c) => (
                <option key={c.key} value={c.key}>{c.label}</option>
              ))}
            </select>
          </label>
          <label className="space-y-1.5">
            <span className="font-label-sm text-label-sm font-semibold text-on-surface">
              Associated programme <span className="font-normal text-secondary">(optional, for SOPs)</span>
            </span>
            <select
              value={programmeId}
              onChange={(e) => setProgrammeId(e.target.value)}
              className="w-full rounded-lg border border-surface-container-high bg-white px-3 py-2.5 font-body-sm text-body-sm"
            >
              <option value="">Not linked</option>
              {programmes.map((p) => (
                <option key={p.id} value={p.id}>{p.acronym} — {p.name}</option>
              ))}
            </select>
          </label>
          <label className="space-y-1.5">
            <span className="font-label-sm text-label-sm font-semibold text-on-surface">File (PDF, DOC, DOCX, JPG, PNG, TXT — max 10 MB)</span>
            <input
              type="file"
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.txt"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="w-full rounded-lg border border-surface-container-high bg-white px-3 py-2 font-body-sm text-body-sm"
            />
          </label>
          <div className="space-y-2 sm:col-span-2">
            {uploading && (
              <div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-surface-container-high" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Upload progress">
                  <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progress}%` }} />
                </div>
                <p className="mt-1 font-label-sm text-label-sm text-secondary">Uploading… {progress}%</p>
              </div>
            )}
            <button
              type="submit"
              disabled={uploading || !file}
              className="inline-flex items-center gap-2 rounded-full bg-primary-container px-space-md py-2.5 font-label-md text-label-md font-bold text-on-primary-container disabled:opacity-60"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">cloud_upload</span>
              {uploading ? "Uploading…" : "Upload document"}
            </button>
          </div>
        </form>
      </section>

      <nav aria-label="Document categories" className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setCategoryFilter("all")}
          aria-pressed={categoryFilter === "all"}
          className={`rounded-full px-3 py-1.5 font-label-sm text-label-sm font-semibold ${categoryFilter === "all" ? "bg-primary-container text-on-primary-container" : "bg-surface-container-high text-on-surface"}`}
        >
          All ({documents.length})
        </button>
        {CATEGORIES.map((c) => (
          <button
            key={c.key}
            type="button"
            onClick={() => setCategoryFilter(c.key)}
            aria-pressed={categoryFilter === c.key}
            className={`rounded-full px-3 py-1.5 font-label-sm text-label-sm font-semibold ${categoryFilter === c.key ? "bg-primary-container text-on-primary-container" : "bg-surface-container-high text-on-surface"}`}
          >
            {c.label} ({counts.get(c.key) ?? 0})
          </button>
        ))}
      </nav>

      {visible.length === 0 ? (
        <div className="rounded-2xl bg-surface-container-lowest p-space-lg text-center shadow-sm">
          <span className="material-symbols-outlined text-3xl text-secondary" aria-hidden="true">folder_off</span>
          <p className="mt-2 font-body-md text-body-md text-on-surface">
            {documents.length === 0 ? "No documents yet." : "No documents in this category."}
          </p>
          <p className="mt-1 font-body-sm text-body-sm text-secondary">
            Upload transcripts, certificates, language results, your CV, or an SOP draft above.
            Required documents vary by programme — check each programme&apos;s official requirements.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-gutter md:grid-cols-2 xl:grid-cols-3">
          {visible.map((doc) => (
            <article key={doc.id} className="flex flex-col justify-between gap-space-sm rounded-2xl bg-surface-container-lowest p-space-md shadow-sm">
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-surface-container-high px-2 py-0.5 font-label-sm text-label-sm font-semibold text-on-surface">
                    {categoryLabel(doc.category)}
                  </span>
                  <span className={`rounded-full px-2 py-0.5 font-label-sm text-label-sm font-semibold ${doc.status === "ready" ? "bg-success-container text-on-success-container" : "bg-primary-container/30 text-on-primary-container"}`}>
                    {doc.status === "ready" ? "Uploaded" : "Pending upload"}
                  </span>
                </div>
                {editingId === doc.id ? (
                  <form
                    className="flex items-center gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void handleRename(doc.id);
                    }}
                  >
                    <label className="sr-only" htmlFor={`rename-${doc.id}`}>New title</label>
                    <input
                      id={`rename-${doc.id}`}
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="min-w-0 flex-1 rounded-lg border border-surface-container-high bg-white px-2 py-1.5 font-body-sm text-body-sm"
                    />
                    <button type="submit" disabled={busyId === doc.id} className="rounded-full bg-primary-container px-3 py-1.5 font-label-sm text-label-sm font-bold text-on-primary-container disabled:opacity-60">
                      Save
                    </button>
                    <button type="button" onClick={() => setEditingId(null)} className="font-label-sm text-label-sm font-semibold text-secondary">
                      Cancel
                    </button>
                  </form>
                ) : (
                  <h3 className="font-title-md text-title-md font-bold text-on-surface">{doc.title}</h3>
                )}
                <p className="truncate font-body-sm text-body-sm text-secondary">
                  {doc.current?.fileName ?? "No file uploaded yet"} · {formatSize(doc.current?.sizeBytes)}
                </p>
                <p className="font-label-sm text-label-sm text-secondary">
                  v{doc.currentVersion} · {doc.current ? new Date(doc.current.uploadedAt).toLocaleDateString() : "—"}
                  {doc.programmeId ? ` · ${programmeName(doc.programmeId)}` : ""}
                </p>
                {doc.status === "pending_upload" && (
                  <p className="font-label-sm text-label-sm text-secondary">
                    Upload not confirmed — replace the file to finish uploading this document.
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={busyId === doc.id || doc.status !== "ready"}
                  onClick={() => void handleDownload(doc.id)}
                  className="inline-flex items-center gap-1 rounded-full bg-primary-container px-3 py-1.5 font-label-sm text-label-sm font-bold text-on-primary-container disabled:opacity-60"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">download</span>
                  Download
                </button>
                <button
                  type="button"
                  disabled={busyId === doc.id}
                  onClick={() => replaceRefs.current[doc.id]?.click()}
                  className="inline-flex items-center gap-1 rounded-full bg-surface-container-high px-3 py-1.5 font-label-sm text-label-sm font-semibold text-on-surface disabled:opacity-60"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">swap_horiz</span>
                  Replace
                </button>
                <input
                  ref={(el) => {
                    replaceRefs.current[doc.id] = el;
                  }}
                  type="file"
                  accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.txt"
                  className="sr-only"
                  aria-label={`Replace ${doc.title}`}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleReplace(doc.id, f);
                    e.target.value = "";
                  }}
                />
                <button
                  type="button"
                  disabled={busyId === doc.id}
                  onClick={() => {
                    setEditingId(doc.id);
                    setEditTitle(doc.title);
                  }}
                  className="font-label-sm text-label-sm font-semibold text-secondary hover:text-on-surface disabled:opacity-60"
                >
                  Rename
                </button>
                {confirmDeleteId === doc.id ? (
                  <span className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busyId === doc.id}
                      onClick={() => void handleDelete(doc.id)}
                      className="rounded-full bg-error-container px-3 py-1.5 font-label-sm text-label-sm font-bold text-on-error-container disabled:opacity-60"
                    >
                      Confirm delete
                    </button>
                    <button type="button" onClick={() => setConfirmDeleteId(null)} className="font-label-sm text-label-sm font-semibold text-secondary">
                      Cancel
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={busyId === doc.id}
                    onClick={() => setConfirmDeleteId(doc.id)}
                    className="font-label-sm text-label-sm font-semibold text-error disabled:opacity-60"
                  >
                    Delete
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      <p className="font-label-sm text-label-sm text-secondary">
        Looking for a programme&apos;s required documents?{" "}
        <Link href="/programmes" className="font-semibold text-on-surface hover:text-primary">
          Browse programmes
        </Link>{" "}
        and check each programme&apos;s official requirements — required documents vary by scholarship.
      </p>
    </div>
  );
}
