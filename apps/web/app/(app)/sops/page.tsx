"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";

import { apiBaseUrl, ApiError } from "@/lib/api-client";
import {
  createSop,
  deleteSop,
  listDocuments,
  listSops,
  restoreSopVersion,
  scoreSop,
  updateSop,
  type ApplicantDocumentDTO,
  type SopDraftDTO,
} from "@/lib/applicant-client";
import type { PublicProgramme } from "@/lib/public-programme";
import {
  countWords,
  CRITERION_LABELS,
  type RubricCriterionKey,
  type RubricResult,
} from "@/lib/sop";

type SaveStatus = "idle" | "saving" | "saved" | "error" | "dirty";

export default function SopEditorPage() {
  const [drafts, setDrafts] = useState<SopDraftDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const retry = useCallback(() => setReloadKey((v) => v + 1), []);

  const [programmes, setProgrammes] = useState<PublicProgramme[]>([]);
  const [vaultSops, setVaultSops] = useState<ApplicantDocumentDTO[]>([]);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [programmeId, setProgrammeId] = useState("");
  const [content, setContent] = useState("");
  const [versions, setVersions] = useState<SopDraftDTO["versions"]>([]);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [feedback, setFeedback] = useState<string | null>(null);

  const savedSnapshotRef = useRef("");
  const autosaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dirtyRef = useRef(false);

  const [rubric, setRubric] = useState<RubricResult | null>(null);
  const [scoring, setScoring] = useState(false);
  const [scoreError, setScoreError] = useState<string | null>(null);
  const [aiUnavailable, setAiUnavailable] = useState(false);
  const [consentToSend, setConsentToSend] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [restoreVersion, setRestoreVersion] = useState<number | null>(null);

  const applyDraft = useCallback((draft: SopDraftDTO) => {
    setSelectedId(draft.id);
    setTitle(draft.title);
    setProgrammeId(draft.programmeId ?? "");
    setContent(draft.content);
    setVersions(draft.versions);
    savedSnapshotRef.current = JSON.stringify({
      title: draft.title,
      programmeId: draft.programmeId ?? "",
      content: draft.content,
    });
    dirtyRef.current = false;
    setSaveStatus("idle");
    setConfirmDelete(false);
    setRestoreVersion(null);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const [sops, progRes, vault] = await Promise.all([
          listSops(),
          fetch("/api/programmes", { credentials: "include" }).catch(() => null),
          listDocuments({ category: "sop" }).catch(() => [] as ApplicantDocumentDTO[]),
        ]);
        if (cancelled) return;
        setDrafts(sops);
        setVaultSops(vault);
        if (progRes?.ok) {
          const data = (await progRes.json()) as PublicProgramme[];
          setProgrammes(Array.isArray(data) ? data : []);
        }
        if (sops[0]) applyDraft(sops[0]);
      } catch (err: unknown) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load SOP drafts.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reloadKey, applyDraft]);

  const isDirty = () =>
    JSON.stringify({ title, programmeId, content }) !== savedSnapshotRef.current;

  // Unsaved-change warning.
  useEffect(() => {
    const handler = (event: BeforeUnloadEvent) => {
      if (dirtyRef.current) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, []);

  const save = useCallback(
    async (snapshot: boolean) => {
      if (!selectedId) return false;
      setSaveStatus("saving");
      try {
        const updated = await updateSop(selectedId, {
          title: title.trim() || "Untitled SOP",
          programmeId: programmeId || undefined,
          content,
          snapshot,
        });
        savedSnapshotRef.current = JSON.stringify({
          title: updated.title,
          programmeId: updated.programmeId ?? "",
          content: updated.content,
        });
        dirtyRef.current = false;
        setVersions(updated.versions);
        setDrafts((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
        setSaveStatus("saved");
        return true;
      } catch (err: unknown) {
        setSaveStatus("error");
        setFeedback(err instanceof Error ? err.message : "Save failed. Your text is still here — retry saving.");
        return false;
      }
    },
    [selectedId, title, programmeId, content]
  );

  // Autosave (debounced) whenever the working copy diverges from the saved one.
  useEffect(() => {
    if (!selectedId) return;
    const dirty =
      JSON.stringify({ title, programmeId, content }) !== savedSnapshotRef.current;
    dirtyRef.current = dirty;
    if (!dirty) {
      setSaveStatus((prev) => (prev === "dirty" ? "idle" : prev));
      return;
    }
    setSaveStatus("dirty");
    if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    autosaveTimer.current = setTimeout(() => {
      void save(false);
    }, 1500);
    return () => {
      if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    };
  }, [selectedId, title, programmeId, content, save]);

  async function handleNewDraft() {
    setFeedback(null);
    try {
      const created = await createSop({
        title: "Untitled SOP",
        content: "",
        ...(programmeId ? { programmeId } : {}),
      });
      setDrafts((prev) => [created, ...prev]);
      applyDraft(created);
      setRubric(null);
    } catch (err: unknown) {
      setFeedback(err instanceof Error ? err.message : "Could not create a draft.");
    }
  }

  async function handleDelete() {
    if (!selectedId) return;
    try {
      await deleteSop(selectedId);
      const remaining = drafts.filter((d) => d.id !== selectedId);
      setDrafts(remaining);
      if (remaining[0]) applyDraft(remaining[0]);
      else {
        setSelectedId(null);
        setTitle("");
        setProgrammeId("");
        setContent("");
        setVersions([]);
      }
      setConfirmDelete(false);
      setRubric(null);
    } catch (err: unknown) {
      setFeedback(err instanceof Error ? err.message : "Delete failed.");
    }
  }

  async function handleRestore(version: number) {
    if (!selectedId) return;
    try {
      const restored = await restoreSopVersion(selectedId, version);
      applyDraft(restored);
      setDrafts((prev) => prev.map((d) => (d.id === restored.id ? restored : d)));
      setFeedback(`Restored version ${version}. The restore itself was saved as a new version — nothing was overwritten.`);
    } catch (err: unknown) {
      setFeedback(err instanceof Error ? err.message : "Restore failed.");
    }
  }

  async function handleScore() {
    if (!selectedId || !consentToSend) return;
    setScoring(true);
    setScoreError(null);
    setAiUnavailable(false);
    try {
      // Save first so scoring always runs on the visible draft.
      const saved = await save(false);
      if (!saved) {
        setScoreError("Save your draft first, then score it.");
        return;
      }
      const result = await scoreSop(selectedId);
      setRubric(result);
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 501) {
        setAiUnavailable(true);
      } else {
        setScoreError(err instanceof Error ? err.message : "Scoring failed. Your draft is unchanged.");
      }
    } finally {
      setScoring(false);
    }
  }

  async function handleExport() {
    if (!selectedId) return;
    try {
      const res = await fetch(`${apiBaseUrl()}/applicant/sops/${encodeURIComponent(selectedId)}/export`, {
        credentials: "include",
      });
      if (!res.ok) throw new Error(`Export failed (${res.status}).`);
      const text = await res.text();
      const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${title.trim() || "sop"}.txt`;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (err: unknown) {
      setFeedback(err instanceof Error ? err.message : "Export failed.");
    }
  }

  const words = countWords(content);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div role="status" className="rounded-2xl bg-surface-container-lowest p-8 text-center shadow-sm">
          <span className="material-symbols-outlined text-2xl text-on-surface-variant" aria-hidden="true">hourglass_empty</span>
          <p className="mt-2 font-body-md text-body-md text-on-surface">Loading your SOP drafts…</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div role="alert" className="rounded-2xl bg-surface-container-lowest p-8 text-center shadow-sm">
          <span className="material-symbols-outlined text-2xl text-on-error-container" aria-hidden="true">error</span>
          <h1 className="mt-2 font-headline-md text-headline-md font-bold text-on-surface">Could not load SOP drafts</h1>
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
        <p className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">Documents · SOP</p>
        <h1 className="font-headline-xl text-headline-xl tracking-tight text-on-surface">SOP Editor</h1>
        <p className="max-w-3xl font-body-md text-body-md text-secondary">
          Write and revise your Statement of Purpose. Drafts autosave privately to your account;
          version snapshots keep earlier wording safe.
        </p>
      </div>

      {feedback && (
        <p role="status" className="rounded-xl bg-surface-container-high px-3 py-2 font-body-sm text-body-sm text-on-surface">
          {feedback}
        </p>
      )}

      <div className="grid grid-cols-1 items-start gap-gutter-desktop lg:grid-cols-12">
        {/* Draft list */}
        <aside className="space-y-space-sm lg:col-span-3" aria-label="Your SOP drafts">
          <div className="rounded-2xl bg-surface-container-lowest p-space-md shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-title-md text-title-md font-bold text-on-surface">Drafts</h2>
              <button
                type="button"
                onClick={() => void handleNewDraft()}
                className="inline-flex items-center gap-1 rounded-full bg-primary-container px-3 py-1.5 font-label-sm text-label-sm font-bold text-on-primary-container"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">add</span>
                New
              </button>
            </div>
            {drafts.length === 0 ? (
              <p className="mt-2 font-body-sm text-body-sm text-secondary">
                No drafts yet. Create one to start writing.
              </p>
            ) : (
              <ul className="mt-2 space-y-1">
                {drafts.map((draft) => (
                  <li key={draft.id}>
                    <button
                      type="button"
                      onClick={() => {
                        applyDraft(draft);
                        setRubric(null);
                      }}
                      aria-current={draft.id === selectedId ? "true" : undefined}
                      className={`w-full rounded-xl px-3 py-2 text-left font-body-sm text-body-sm ${draft.id === selectedId ? "bg-primary-container/30 font-semibold text-on-surface" : "text-secondary hover:bg-surface-container-low hover:text-on-surface"}`}
                    >
                      <span className="block truncate">{draft.title}</span>
                      <span className="block font-label-sm text-label-sm">
                        {draft.wordCount} words · v{draft.currentVersion}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-2xl bg-surface-container-lowest p-space-md shadow-sm">
            <h2 className="font-title-md text-title-md font-bold text-on-surface">In your vault</h2>
            {vaultSops.length === 0 ? (
              <p className="mt-1 font-body-sm text-body-sm text-secondary">
                No SOP files in the{" "}
                <Link href="/documents" className="font-semibold text-on-surface hover:text-primary">
                  Document Vault
                </Link>{" "}
                yet. You can store exported drafts there.
              </p>
            ) : (
              <ul className="mt-1 space-y-1 font-body-sm text-body-sm text-secondary">
                {vaultSops.slice(0, 5).map((doc) => (
                  <li key={doc.id} className="truncate">
                    {doc.title} · {doc.current?.fileName ?? "pending upload"}
                  </li>
                ))}
              </ul>
            )}
            <Link href="/documents" className="mt-2 inline-block font-label-md text-label-md font-semibold text-on-surface hover:text-primary">
              Open Document Vault
            </Link>
          </div>
        </aside>

        {/* Editor */}
        <section className="space-y-space-md rounded-2xl bg-surface-container-lowest p-space-md shadow-sm lg:col-span-6" aria-labelledby="editor-heading">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="editor-heading" className="font-title-lg text-title-lg font-bold text-on-surface">
              {selectedId ? "Edit draft" : "No draft selected"}
            </h2>
            <span role="status" className="font-label-sm text-label-sm text-secondary">
              {saveStatus === "saving" && "Saving…"}
              {saveStatus === "saved" && "All changes saved"}
              {saveStatus === "dirty" && "Unsaved changes — autosave pending"}
              {saveStatus === "error" && "Save failed — text kept, retry below"}
              {saveStatus === "idle" && "Autosave on"}
            </span>
          </div>

          {!selectedId ? (
            <p className="font-body-md text-body-md text-secondary">
              Create a new draft to begin writing your Statement of Purpose.
            </p>
          ) : (
            <>
              <label className="block space-y-1.5">
                <span className="font-label-sm text-label-sm font-semibold text-on-surface">Draft title</span>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-lg border border-surface-container-high bg-white px-3 py-2.5 font-body-sm text-body-sm"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="font-label-sm text-label-sm font-semibold text-on-surface">
                  Programme <span className="font-normal text-secondary">(optional)</span>
                </span>
                <select
                  value={programmeId}
                  onChange={(e) => setProgrammeId(e.target.value)}
                  className="w-full rounded-lg border border-surface-container-high bg-white px-3 py-2.5 font-body-sm text-body-sm"
                >
                  <option value="">General SOP (no programme)</option>
                  {programmes.map((p) => (
                    <option key={p.id} value={p.id}>{p.acronym} — {p.name}</option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1.5">
                <span className="font-label-sm text-label-sm font-semibold text-on-surface">Statement of Purpose</span>
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  rows={18}
                  maxLength={50000}
                  placeholder="Write your draft here. Autosave keeps it private to your account."
                  className="w-full resize-y rounded-lg border border-surface-container-high bg-white px-3 py-2.5 font-body-md text-body-md leading-relaxed"
                />
              </label>
              <p className="font-label-sm text-label-sm text-secondary" aria-live="polite">
                {words} words · {content.length} characters
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={saveStatus === "saving"}
                  onClick={() => void save(false)}
                  className="rounded-full bg-primary-container px-4 py-2 font-label-md text-label-md font-bold text-on-primary-container disabled:opacity-60"
                >
                  Save draft
                </button>
                <button
                  type="button"
                  disabled={saveStatus === "saving"}
                  onClick={() => void save(true)}
                  className="rounded-full bg-surface-container-high px-4 py-2 font-label-md text-label-md font-semibold text-on-surface disabled:opacity-60"
                >
                  Save version snapshot
                </button>
                <button
                  type="button"
                  onClick={() => void handleExport()}
                  className="inline-flex items-center gap-1 rounded-full bg-surface-container-high px-4 py-2 font-label-md text-label-md font-semibold text-on-surface"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">download</span>
                  Export .txt
                </button>
                {confirmDelete ? (
                  <span className="inline-flex items-center gap-2">
                    <button type="button" onClick={() => void handleDelete()} className="rounded-full bg-error-container px-4 py-2 font-label-md text-label-md font-bold text-on-error-container">
                      Confirm delete
                    </button>
                    <button type="button" onClick={() => setConfirmDelete(false)} className="font-label-sm text-label-sm font-semibold text-secondary">
                      Cancel
                    </button>
                  </span>
                ) : (
                  <button type="button" onClick={() => setConfirmDelete(true)} className="font-label-sm text-label-sm font-semibold text-error">
                    Delete draft
                  </button>
                )}
              </div>

              <div className="space-y-2 border-t border-surface-container-high pt-space-sm">
                <h3 className="font-title-md text-title-md font-bold text-on-surface">Version history</h3>
                {versions.length === 0 ? (
                  <p className="font-body-sm text-body-sm text-secondary">No snapshots yet. Use “Save version snapshot” to preserve this wording.</p>
                ) : (
                  <ul className="space-y-1">
                    {[...versions].reverse().map((version) => (
                      <li key={version.version} className="flex items-center justify-between gap-2 rounded-lg bg-surface-container-low px-3 py-1.5">
                        <span className="font-body-sm text-body-sm text-on-surface">
                          v{version.version} · {version.wordCount} words · {new Date(version.createdAt).toLocaleString()}
                        </span>
                        {restoreVersion === version.version ? (
                          <span className="inline-flex items-center gap-2">
                            <button type="button" onClick={() => void handleRestore(version.version)} className="rounded-full bg-primary-container px-3 py-1 font-label-sm text-label-sm font-bold text-on-primary-container">
                              Confirm restore
                            </button>
                            <button type="button" onClick={() => setRestoreVersion(null)} className="font-label-sm text-label-sm font-semibold text-secondary">
                              Cancel
                            </button>
                          </span>
                        ) : (
                          <button type="button" onClick={() => setRestoreVersion(version.version)} className="font-label-sm text-label-sm font-semibold text-on-surface hover:text-primary">
                            Restore
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}
        </section>

        {/* Rubric panel */}
        <aside className="space-y-space-md lg:col-span-3" aria-labelledby="rubric-heading">
          <section className="rounded-2xl bg-surface-container-lowest p-space-md shadow-sm">
            <h2 id="rubric-heading" className="font-title-md text-title-md font-bold text-on-surface">
              Rubric feedback
            </h2>
            <p className="mt-1 font-body-sm text-body-sm text-secondary">
              Advisory writing feedback only — not an admission or scholarship probability.
              AI feedback can be inaccurate; your judgment and official requirements come first.
            </p>

            <label className="mt-space-sm flex cursor-pointer items-start gap-2.5">
              <input
                type="checkbox"
                checked={consentToSend}
                onChange={(e) => setConsentToSend(e.target.checked)}
                className="mt-0.5 size-4 shrink-0 accent-[#6c5e00]"
              />
              <span className="font-body-sm text-body-sm text-secondary">
                I understand scoring sends this draft&apos;s text to the configured AI provider
                for advisory feedback. Nothing is sent until I press the button.
              </span>
            </label>

            <button
              type="button"
              disabled={!selectedId || !consentToSend || scoring || !content.trim()}
              onClick={() => void handleScore()}
              className="mt-space-sm inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary-container px-4 py-2.5 font-label-md text-label-md font-bold text-on-primary-container disabled:opacity-60"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">auto_awesome</span>
              {scoring ? "Scoring…" : "Score my draft"}
            </button>

            {aiUnavailable && (
              <div role="alert" className="mt-space-sm rounded-xl bg-surface-container-high p-3">
                <p className="font-body-sm text-body-sm font-semibold text-on-surface">AI scoring is unavailable</p>
                <p className="mt-1 font-body-sm text-body-sm text-secondary">
                  No AI provider is configured on this deployment, so nothing was sent and no
                  score was produced. Your draft is saved as-is. An administrator can enable
                  scoring by configuring a provider on the server.
                </p>
              </div>
            )}
            {scoreError && (
              <p role="alert" className="mt-space-sm font-body-sm text-body-sm text-on-error-container">
                {scoreError}
              </p>
            )}

            {rubric && (
              <div className="mt-space-md space-y-space-md">
                <p className="rounded-xl bg-surface-container-low p-3 font-body-sm text-body-sm text-on-surface">
                  {rubric.overallFeedback}
                </p>
                {rubric.criteria.map((criterion) => (
                  <article key={criterion.criterion} className="space-y-1 rounded-xl bg-surface-container-low p-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-title-md text-title-md font-bold text-on-surface">
                        {CRITERION_LABELS[criterion.criterion as RubricCriterionKey] ?? criterion.criterion}
                      </h3>
                      <span aria-label={`Score ${criterion.score} out of 5`} className="rounded-full bg-primary-container px-2 py-0.5 font-label-sm text-label-sm font-bold text-on-primary-container">
                        {criterion.score}/5
                      </span>
                    </div>
                    <p className="font-body-sm text-body-sm text-secondary">{criterion.assessment}</p>
                    {criterion.strengths.length > 0 && (
                      <div>
                        <p className="font-label-sm text-label-sm font-semibold uppercase tracking-wider text-tertiary">Strengths</p>
                        <ul className="list-inside list-disc font-body-sm text-body-sm text-on-surface">
                          {criterion.strengths.map((s, i) => <li key={i}>{s}</li>)}
                        </ul>
                      </div>
                    )}
                    {criterion.improvements.length > 0 && (
                      <div>
                        <p className="font-label-sm text-label-sm font-semibold uppercase tracking-wider text-secondary">Areas to improve</p>
                        <ul className="list-inside list-disc font-body-sm text-body-sm text-on-surface">
                          {criterion.improvements.map((s, i) => <li key={i}>{s}</li>)}
                        </ul>
                      </div>
                    )}
                    {criterion.suggestions.length > 0 && (
                      <div>
                        <p className="font-label-sm text-label-sm font-semibold uppercase tracking-wider text-secondary">Suggestions</p>
                        <ul className="list-inside list-disc font-body-sm text-body-sm text-on-surface">
                          {criterion.suggestions.map((s, i) => <li key={i}>{s}</li>)}
                        </ul>
                      </div>
                    )}
                  </article>
                ))}
                <p className="font-label-sm text-label-sm text-secondary">
                  Advisory feedback from {rubric.model} · {new Date(rubric.generatedAt).toLocaleString()}. Scores assess this draft&apos;s writing only.
                </p>
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
