"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";

import {
  createApplicationEvent,
  deleteApplication,
  listApplications,
  listApplicationEvents,
  listDocuments,
  listSops,
  updateApplication,
  type ApplicationDTO,
  type ApplicationEventDTO,
  type ApplicantDocumentDTO,
  type SopDraftDTO,
} from "@/lib/applicant-client";
import { allowedNextStatuses, labelForStatus } from "@/lib/application-pipeline";
import type { PublicProgramme } from "@/lib/public-programme";

export default function ApplicationDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [application, setApplication] = useState<ApplicationDTO | null>(null);
  const [events, setEvents] = useState<ApplicationEventDTO[]>([]);
  const [documents, setDocuments] = useState<ApplicantDocumentDTO[]>([]);
  const [sops, setSops] = useState<SopDraftDTO[]>([]);
  const [programme, setProgramme] = useState<PublicProgramme | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const retry = useCallback(() => setReloadKey((v) => v + 1), []);

  const [notes, setNotes] = useState("");
  const [deadlineOverride, setDeadlineOverride] = useState("");
  const [submittedAt, setSubmittedAt] = useState("");
  const [submissionRef, setSubmissionRef] = useState("");
  const [statusNote, setStatusNote] = useState("");
  const [taskText, setTaskText] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const [apps, allEvents, docs, sopList, progRes] = await Promise.all([
          listApplications(),
          listApplicationEvents(id).catch(() => [] as ApplicationEventDTO[]),
          listDocuments().catch(() => [] as ApplicantDocumentDTO[]),
          listSops().catch(() => [] as SopDraftDTO[]),
          fetch("/api/programmes", { credentials: "include" }).catch(() => null),
        ]);
        if (cancelled) return;
        const found = apps.find((a) => a.id === id) ?? null;
        if (!found) {
          setError("Application not found. It may have been deleted or belongs to another account.");
          return;
        }
        setApplication(found);
        setEvents(allEvents);
        setDocuments(
          docs.filter(
            (d) => d.applicationId === found.id || (found.programmeId && d.programmeId === found.programmeId)
          )
        );
        setSops(sopList.filter((s) => !found.programmeId || s.programmeId === found.programmeId));
        setNotes(found.notes ?? "");
        setDeadlineOverride(found.personalDeadlineOverride ?? "");
        setSubmittedAt(found.submission?.submittedAt ?? "");
        setSubmissionRef(found.submission?.reference ?? "");
        if (progRes?.ok && found.programmeId) {
          const list = (await progRes.json()) as PublicProgramme[];
          setProgramme(list.find((p) => p.id === found.programmeId) ?? null);
        }
      } catch (err: unknown) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load application.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, reloadKey]);

  async function refreshEvents() {
    try {
      setEvents(await listApplicationEvents(id));
    } catch {
      // keep existing timeline visible
    }
  }

  async function handleStatusChange(toStatus: string) {
    if (!application || !toStatus) return;
    setBusy(true);
    setFeedback(null);
    try {
      await createApplicationEvent(application.id, {
        type: "status_changed",
        toStatus,
        ...(statusNote.trim() ? { note: statusNote.trim() } : {}),
      });
      const updated = (await listApplications()).find((a) => a.id === application.id);
      if (updated) setApplication(updated);
      setStatusNote("");
      await refreshEvents();
    } catch (err: unknown) {
      setFeedback(err instanceof Error ? err.message : "Status change failed.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveDetails() {
    if (!application) return;
    setBusy(true);
    setFeedback(null);
    try {
      const updated = await updateApplication(application.id, {
        notes: notes.trim() || undefined,
        personalDeadlineOverride: deadlineOverride || undefined,
        submission: {
          ...(submittedAt ? { submittedAt } : {}),
          ...(submissionRef.trim() ? { reference: submissionRef.trim() } : {}),
        },
      });
      setApplication(updated);
      setFeedback("Application details saved.");
    } catch (err: unknown) {
      setFeedback(err instanceof Error ? err.message : "Save failed. Please retry.");
    } finally {
      setBusy(false);
    }
  }

  async function handleAddTask(event: React.FormEvent) {
    event.preventDefault();
    if (!application || !taskText.trim()) return;
    setBusy(true);
    try {
      await createApplicationEvent(application.id, {
        type: "note",
        note: `Task: ${taskText.trim()}`,
      });
      setTaskText("");
      await refreshEvents();
    } catch (err: unknown) {
      setFeedback(err instanceof Error ? err.message : "Could not add the task.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!application) return;
    setBusy(true);
    try {
      await deleteApplication(application.id);
      window.location.href = "/applications";
    } catch (err: unknown) {
      setFeedback(err instanceof Error ? err.message : "Delete failed.");
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div role="status" className="rounded-2xl bg-surface-container-lowest p-8 text-center shadow-sm">
          <span className="material-symbols-outlined text-2xl text-on-surface-variant" aria-hidden="true">hourglass_empty</span>
          <p className="mt-2 font-body-md text-body-md text-on-surface">Loading application…</p>
        </div>
      </div>
    );
  }

  if (error || !application) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div role="alert" className="rounded-2xl bg-surface-container-lowest p-8 text-center shadow-sm">
          <span className="material-symbols-outlined text-2xl text-on-error-container" aria-hidden="true">error</span>
          <h1 className="mt-2 font-headline-md text-headline-md font-bold text-on-surface">Application unavailable</h1>
          <p className="mt-1 font-body-sm text-body-sm text-secondary">{error}</p>
          <div className="mt-4 flex items-center justify-center gap-2">
            <button type="button" onClick={retry} className="rounded-full bg-primary-container px-5 py-2 font-label-md text-label-md font-bold text-on-primary-container">
              Try again
            </button>
            <Link href="/applications" className="font-label-md text-label-md font-semibold text-on-surface hover:text-primary">
              Back to tracker
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const nextStatuses = allowedNextStatuses(application.applicationStatus);
  const snapshot = application.requirementsSnapshot ?? [];
  const satisfied = snapshot.filter((r) => r.satisfiedDocumentId).length;
  const tasks = events.filter((e) => e.type === "note" && e.note?.startsWith("Task:"));

  return (
    <div className="space-y-space-lg">
      <div className="space-y-space-xs">
        <Link href="/applications" className="inline-flex items-center gap-1 font-label-sm text-label-sm font-semibold text-secondary hover:text-on-surface">
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_back</span>
          Back to Application Tracker
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-primary-container/30 px-2.5 py-1 font-label-sm text-label-sm font-semibold text-on-primary-container">
            {labelForStatus(application.applicationStatus)}
          </span>
          {programme && (
            <span className="rounded-full bg-surface-container-high px-2.5 py-1 font-label-sm text-label-sm font-semibold text-on-surface">
              Intake {programme.intakeYear}
            </span>
          )}
        </div>
        <h1 className="font-headline-xl text-headline-xl tracking-tight text-on-surface">
          {programme ? `${programme.acronym} — ${programme.name}` : application.programmeId ?? application.schemeId}
        </h1>
        <p className="font-body-sm text-body-sm text-secondary">
          Last updated {new Date(application.updatedAt).toLocaleString()}
          {programme?.applicationDeadline
            ? ` · Programme deadline ${new Date(programme.applicationDeadline).toLocaleDateString()} (${programme.deadlineTimezone})`
            : ""}
        </p>
      </div>

      {feedback && (
        <p role="status" className="rounded-xl bg-surface-container-high px-3 py-2 font-body-sm text-body-sm text-on-surface">
          {feedback}
        </p>
      )}

      <div className="grid grid-cols-1 items-start gap-gutter-desktop lg:grid-cols-12">
        <div className="space-y-space-lg lg:col-span-8">
          <section className="space-y-space-md rounded-2xl bg-surface-container-lowest p-space-md shadow-sm" aria-labelledby="status-heading">
            <h2 id="status-heading" className="font-title-lg text-title-lg font-bold text-on-surface">Status &amp; submission</h2>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
              <label className="flex-1 space-y-1.5">
                <span className="font-label-sm text-label-sm font-semibold text-on-surface">Move to status</span>
                <select
                  id="status-move"
                  defaultValue=""
                  disabled={busy || nextStatuses.length === 0}
                  onChange={(e) => {
                    if (e.target.value) void handleStatusChange(e.target.value);
                  }}
                  className="w-full rounded-lg border border-surface-container-high bg-white px-3 py-2.5 font-body-sm text-body-sm disabled:opacity-60"
                >
                  <option value="">
                    {nextStatuses.length ? "Choose next status…" : "No applicant moves available from this stage"}
                  </option>
                  {nextStatuses.map((status) => (
                    <option key={status} value={status}>{labelForStatus(status)}</option>
                  ))}
                </select>
              </label>
              <label className="flex-1 space-y-1.5">
                <span className="font-label-sm text-label-sm font-semibold text-on-surface">Note with the move (optional)</span>
                <input
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  placeholder="Why is the status changing?"
                  className="w-full rounded-lg border border-surface-container-high bg-white px-3 py-2.5 font-body-sm text-body-sm"
                />
              </label>
            </div>
            <p className="font-body-sm text-body-sm text-secondary">
              Provider stages (Under Review, Interview, Offered, Rejected) are recorded by the
              scholarship provider — applicants cannot set them here.
            </p>

            <div className="grid grid-cols-1 gap-space-md border-t border-surface-container-high pt-space-md sm:grid-cols-2">
              <label className="space-y-1.5">
                <span className="font-label-sm text-label-sm font-semibold text-on-surface">Submission date (external portal)</span>
                <input type="date" value={submittedAt} onChange={(e) => setSubmittedAt(e.target.value)} className="w-full rounded-lg border border-surface-container-high bg-white px-3 py-2.5 font-body-sm text-body-sm" />
              </label>
              <label className="space-y-1.5">
                <span className="font-label-sm text-label-sm font-semibold text-on-surface">Submission reference (optional)</span>
                <input value={submissionRef} onChange={(e) => setSubmissionRef(e.target.value)} placeholder="Portal reference number" className="w-full rounded-lg border border-surface-container-high bg-white px-3 py-2.5 font-body-sm text-body-sm" />
              </label>
              <label className="space-y-1.5">
                <span className="font-label-sm text-label-sm font-semibold text-on-surface">Your personal deadline (optional)</span>
                <input type="date" value={deadlineOverride} onChange={(e) => setDeadlineOverride(e.target.value)} className="w-full rounded-lg border border-surface-container-high bg-white px-3 py-2.5 font-body-sm text-body-sm" />
              </label>
              <div className="space-y-1.5">
                <span className="font-label-sm text-label-sm font-semibold text-on-surface">Personal notes</span>
                <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} maxLength={2000} className="w-full rounded-lg border border-surface-container-high bg-white px-3 py-2.5 font-body-sm text-body-sm" />
              </div>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleSaveDetails()}
              className="rounded-full bg-primary-container px-5 py-2 font-label-md text-label-md font-bold text-on-primary-container disabled:opacity-60"
            >
              Save details
            </button>
            {programme && (
              <Link href={`/programmes/${encodeURIComponent(programme.id)}`} className="ml-2 font-label-md text-label-md font-semibold text-on-surface hover:text-primary">
                View programme details
              </Link>
            )}
          </section>

          <section className="space-y-space-md rounded-2xl bg-surface-container-lowest p-space-md shadow-sm" aria-labelledby="checklist-heading">
            <div className="flex items-center justify-between">
              <h2 id="checklist-heading" className="font-title-lg text-title-lg font-bold text-on-surface">Preparation checklist</h2>
              <span className="font-label-sm text-label-sm text-secondary">{satisfied} of {snapshot.length} requirements satisfied</span>
            </div>
            {snapshot.length === 0 ? (
              <p className="font-body-sm text-body-sm text-secondary">
                No requirement snapshot is recorded for this application yet. Use the tasks below and the programme&apos;s official requirements.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {snapshot.map((item) => (
                  <li key={item.requirementId} className="flex items-center gap-2 rounded-lg bg-surface-container-low px-3 py-2">
                    <span className={`material-symbols-outlined text-[18px] ${item.satisfiedDocumentId ? "text-tertiary" : "text-secondary"}`} aria-hidden="true">
                      {item.satisfiedDocumentId ? "check_circle" : "radio_button_unchecked"}
                    </span>
                    <span className="flex-1 font-body-sm text-body-sm text-on-surface">{item.type} {item.mandatory ? "(required)" : ""}</span>
                    <span className="font-label-sm text-label-sm text-secondary">{item.status}</span>
                  </li>
                ))}
              </ul>
            )}
            <form onSubmit={handleAddTask} className="flex gap-2">
              <label className="sr-only" htmlFor="new-task">New task</label>
              <input
                id="new-task"
                value={taskText}
                onChange={(e) => setTaskText(e.target.value)}
                placeholder="Add a preparation task, e.g. Ask referee for stamped LOR"
                className="min-w-0 flex-1 rounded-lg border border-surface-container-high bg-white px-3 py-2 font-body-sm text-body-sm"
              />
              <button type="submit" disabled={busy || !taskText.trim()} className="shrink-0 rounded-full bg-primary-container px-4 py-2 font-label-md text-label-md font-bold text-on-primary-container disabled:opacity-60">
                Add task
              </button>
            </form>
            {tasks.length > 0 && (
              <ul className="list-inside list-disc font-body-sm text-body-sm text-secondary">
                {tasks.map((task) => (
                  <li key={task.id}>{task.note?.replace(/^Task:\s*/, "")}</li>
                ))}
              </ul>
            )}
          </section>

          <section className="space-y-space-md rounded-2xl bg-surface-container-lowest p-space-md shadow-sm" aria-labelledby="activity-heading">
            <h2 id="activity-heading" className="font-title-lg text-title-lg font-bold text-on-surface">Activity history</h2>
            {events.length === 0 ? (
              <p className="font-body-sm text-body-sm text-secondary">No activity recorded yet.</p>
            ) : (
              <ul className="space-y-3">
                {events.map((event) => (
                  <li key={event.id} className="flex items-start gap-3">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary-container text-on-primary-container">
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        {event.type === "status_changed" ? "change_circle" : event.type === "submission_recorded" ? "send" : "history"}
                      </span>
                    </span>
                    <div className="min-w-0">
                      <p className="font-body-sm text-body-sm font-medium text-on-surface">
                        {event.type === "status_changed"
                          ? `${labelForStatus(event.fromStatus ?? "")} → ${labelForStatus(event.toStatus ?? "")}`
                          : event.type.replace(/_/g, " ")}
                        {event.note ? ` — ${event.note}` : ""}
                      </p>
                      <span className="font-label-sm text-label-sm text-secondary">
                        {new Date(event.createdAt).toLocaleString()} · {event.actor}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="space-y-space-md lg:col-span-4">
          <section className="space-y-space-md rounded-2xl bg-surface-container-lowest p-space-md shadow-sm" aria-labelledby="docs-heading">
            <h2 id="docs-heading" className="font-title-lg text-title-lg font-bold text-on-surface">Linked documents</h2>
            {documents.length === 0 ? (
              <p className="font-body-sm text-body-sm text-secondary">
                No documents linked to this application or programme yet.{" "}
                <Link href="/documents" className="font-semibold text-on-surface hover:text-primary">Open Document Vault</Link>
              </p>
            ) : (
              <ul className="space-y-1.5">
                {documents.map((doc) => (
                  <li key={doc.id} className="flex items-center justify-between gap-2 rounded-lg bg-surface-container-low px-3 py-2">
                    <span className="min-w-0">
                      <span className="block truncate font-body-sm text-body-sm font-semibold text-on-surface">{doc.title}</span>
                      <span className="block font-label-sm text-label-sm text-secondary">{doc.category} · v{doc.currentVersion} · {doc.status}</span>
                    </span>
                    <Link href="/documents" className="shrink-0 font-label-sm text-label-sm font-semibold text-on-surface hover:text-primary">Vault</Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="space-y-space-md rounded-2xl bg-surface-container-lowest p-space-md shadow-sm" aria-labelledby="sop-heading">
            <h2 id="sop-heading" className="font-title-lg text-title-lg font-bold text-on-surface">SOP drafts</h2>
            {sops.length === 0 ? (
              <p className="font-body-sm text-body-sm text-secondary">
                No SOP draft linked to this programme yet.{" "}
                <Link href="/sops" className="font-semibold text-on-surface hover:text-primary">Open SOP Editor</Link>
              </p>
            ) : (
              <ul className="space-y-1.5">
                {sops.map((sop) => (
                  <li key={sop.id} className="flex items-center justify-between gap-2 rounded-lg bg-surface-container-low px-3 py-2">
                    <span className="min-w-0">
                      <span className="block truncate font-body-sm text-body-sm font-semibold text-on-surface">{sop.title}</span>
                      <span className="block font-label-sm text-label-sm text-secondary">{sop.wordCount} words · v{sop.currentVersion}</span>
                    </span>
                    <Link href="/sops" className="shrink-0 font-label-sm text-label-sm font-semibold text-on-surface hover:text-primary">Edit</Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="space-y-space-md rounded-2xl bg-surface-container-lowest p-space-md shadow-sm" aria-labelledby="danger-heading">
            <h2 id="danger-heading" className="font-title-md text-title-md font-bold text-on-surface">Archive &amp; delete</h2>
            <p className="font-body-sm text-body-sm text-secondary">
              Archiving moves the application to Withdrawn. Deleting removes it from your
              tracker (soft-delete); submitted records on provider portals are unaffected.
            </p>
            <div className="flex flex-wrap gap-2">
              {canArchive(application.applicationStatus) && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleStatusChange("withdrawn")}
                  className="rounded-full bg-surface-container-high px-4 py-2 font-label-md text-label-md font-semibold text-on-surface disabled:opacity-60"
                >
                  Archive (withdraw)
                </button>
              )}
              {confirmDelete ? (
                <span className="inline-flex items-center gap-2">
                  <button type="button" disabled={busy} onClick={() => void handleDelete()} className="rounded-full bg-error-container px-4 py-2 font-label-md text-label-md font-bold text-on-error-container disabled:opacity-60">
                    Confirm delete
                  </button>
                  <button type="button" onClick={() => setConfirmDelete(false)} className="font-label-sm text-label-sm font-semibold text-secondary">
                    Cancel
                  </button>
                </span>
              ) : (
                <button type="button" onClick={() => setConfirmDelete(true)} className="font-label-sm text-label-sm font-semibold text-error">
                  Delete application
                </button>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function canArchive(status: string): boolean {
  return allowedNextStatuses(status).includes("withdrawn");
}
