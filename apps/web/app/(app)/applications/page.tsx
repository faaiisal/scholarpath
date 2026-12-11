"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

import {
  createApplication,
  createApplicationEvent,
  listApplications,
  type ApplicationDTO,
} from "@/lib/applicant-client";
import {
  APPLICATION_COLUMNS,
  allowedNextStatuses,
  canMoveToColumn,
  filterApplications,
  groupByColumn,
  labelForStatus,
  sortApplications,
  type ApplicationSort,
} from "@/lib/application-pipeline";
import type { PublicProgramme } from "@/lib/public-programme";

type ViewMode = "board" | "list";

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<ApplicationDTO[]>([]);
  const [programmes, setProgrammes] = useState<PublicProgramme[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const retry = useCallback(() => setReloadKey((v) => v + 1), []);

  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<ApplicationSort>("updated_desc");
  const [view, setView] = useState<ViewMode>("board");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<string | null>(null);
  const [movingId, setMovingId] = useState<string | null>(null);

  const [newProgrammeId, setNewProgrammeId] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const [apps, res] = await Promise.all([
          listApplications(),
          fetch("/api/programmes", { credentials: "include" }).catch(() => null),
        ]);
        if (cancelled) return;
        setApplications(apps);
        if (res?.ok) {
          const data = (await res.json()) as PublicProgramme[];
          setProgrammes(Array.isArray(data) ? data : []);
        }
      } catch (err: unknown) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load applications.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const programmeById = useMemo(() => {
    const map: Record<string, PublicProgramme> = {};
    for (const p of programmes) map[p.id] = p;
    return map;
  }, [programmes]);

  const programmeName = useCallback(
    (id?: string) => (id ? programmeById[id]?.name ?? id : undefined),
    [programmeById]
  );

  const visible = useMemo(() => {
    const names: Record<string, string> = {};
    for (const p of programmes) names[p.id] = `${p.acronym} ${p.name}`;
    return sortApplications(
      filterApplications(applications, { query, programmeNames: names }),
      sort
    );
  }, [applications, query, sort, programmes]);

  const groups = useMemo(() => groupByColumn(visible), [visible]);

  async function moveApplication(application: ApplicationDTO, toStatus: string) {
    if (movingId) return;
    const previous = application.applicationStatus;
    setMovingId(application.id);
    setFeedback(null);
    // Optimistic update with rollback on server rejection.
    setApplications((prev) =>
      prev.map((a) => (a.id === application.id ? { ...a, applicationStatus: toStatus } : a))
    );
    try {
      await createApplicationEvent(application.id, { type: "status_changed", toStatus });
    } catch (err: unknown) {
      setApplications((prev) =>
        prev.map((a) => (a.id === application.id ? { ...a, applicationStatus: previous } : a))
      );
      setFeedback(
        err instanceof Error
          ? `${err.message} The card was moved back.`
          : "Status change failed. The card was moved back."
      );
    } finally {
      setMovingId(null);
    }
  }

  async function handleCreate(event: React.FormEvent) {
    event.preventDefault();
    if (!newProgrammeId || creating) return;
    setCreating(true);
    setFeedback(null);
    try {
      const created = await createApplication({
        schemeId: newProgrammeId,
        programmeId: newProgrammeId,
      });
      setApplications((prev) => [created, ...prev]);
      setNewProgrammeId("");
      setFeedback("Application created. It starts in Interested (saved) — shortlisting alone never creates an application.");
    } catch (err: unknown) {
      setFeedback(err instanceof Error ? err.message : "Could not create the application (it may already exist).");
    } finally {
      setCreating(false);
    }
  }

  function handleDrop(columnKey: string, event: React.DragEvent) {
    event.preventDefault();
    setDragOverColumn(null);
    const id = event.dataTransfer.getData("text/plain");
    const application = applications.find((a) => a.id === id);
    if (!application) return;
    const column = APPLICATION_COLUMNS.find((c) => c.key === columnKey);
    if (!column) return;
    if (!canMoveToColumn(application.applicationStatus, column.key)) {
      setFeedback(
        `You cannot move this application directly to “${column.label}” from “${labelForStatus(application.applicationStatus)}”. Some stages are recorded by the provider, not by applicants.`
      );
      return;
    }
    void moveApplication(application, column.targetStatus);
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div role="status" className="rounded-2xl bg-surface-container-lowest p-8 text-center shadow-sm">
          <span className="material-symbols-outlined text-2xl text-on-surface-variant" aria-hidden="true">hourglass_empty</span>
          <p className="mt-2 font-body-md text-body-md text-on-surface">Loading your applications…</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div role="alert" className="rounded-2xl bg-surface-container-lowest p-8 text-center shadow-sm">
          <span className="material-symbols-outlined text-2xl text-on-error-container" aria-hidden="true">error</span>
          <h1 className="mt-2 font-headline-md text-headline-md font-bold text-on-surface">Could not load applications</h1>
          <p className="mt-1 font-body-sm text-body-sm text-secondary">{error}</p>
          <button type="button" onClick={retry} className="mt-4 rounded-full bg-primary-container px-5 py-2 font-label-md text-label-md font-bold text-on-primary-container">
            Try again
          </button>
        </div>
      </div>
    );
  }

  const renderCard = (application: ApplicationDTO) => {
    const programme = application.programmeId ? programmeById[application.programmeId] : undefined;
    const nextStatuses = allowedNextStatuses(application.applicationStatus);
    return (
      <article
        key={application.id}
        draggable={movingId !== application.id}
        onDragStart={(e) => {
          e.dataTransfer.setData("text/plain", application.id);
          e.dataTransfer.effectAllowed = "move";
        }}
        className="cursor-grab rounded-xl bg-surface-container-low p-3 shadow-sm transition-shadow hover:shadow-md active:cursor-grabbing"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-label-sm text-label-sm font-semibold uppercase tracking-wider text-secondary">
              {programme?.acronym ?? application.schemeId}
            </p>
            <h3 className="truncate font-title-md text-title-md font-bold text-on-surface">
              <Link href={`/applications/${application.id}`} className="hover:text-primary focus-visible:underline">
                {programme?.name ?? application.programmeId ?? application.schemeId}
              </Link>
            </h3>
          </div>
          <span className="material-symbols-outlined shrink-0 text-[18px] text-secondary" aria-hidden="true">drag_indicator</span>
        </div>
        <p className="mt-1 font-body-sm text-body-sm text-secondary">
          {programme ? `Intake ${programme.intakeYear} · ` : ""}
          {labelForStatus(application.applicationStatus)}
        </p>
        <p className="font-label-sm text-label-sm text-secondary">
          {application.submission?.submittedAt
            ? `Submitted ${new Date(application.submission.submittedAt).toLocaleDateString()}`
            : programme?.applicationDeadline
              ? `Deadline ${new Date(programme.applicationDeadline).toLocaleDateString()} (${programme.deadlineTimezone})`
              : "No deadline recorded"}
        </p>
        {application.personalDeadlineOverride && (
          <p className="font-label-sm text-label-sm text-secondary">
            Your deadline: {new Date(application.personalDeadlineOverride).toLocaleDateString()}
          </p>
        )}
        <p className="font-label-sm text-label-sm text-secondary">
          Updated {new Date(application.updatedAt).toLocaleDateString()}
        </p>
        <div className="mt-2 flex items-center justify-between gap-2">
          <label className="sr-only" htmlFor={`status-${application.id}`}>
            Change status for {programme?.name ?? application.schemeId}
          </label>
          <select
            id={`status-${application.id}`}
            disabled={movingId === application.id || nextStatuses.length === 0}
            value=""
            onChange={(e) => {
              const target = e.target.value;
              if (target) void moveApplication(application, target);
            }}
            className="min-w-0 flex-1 rounded-lg border border-surface-container-high bg-white px-2 py-1.5 font-body-sm text-body-sm disabled:opacity-60"
          >
            <option value="">{nextStatuses.length ? "Move status…" : "No moves available"}</option>
            {nextStatuses.map((status) => (
              <option key={status} value={status}>{labelForStatus(status)}</option>
            ))}
          </select>
          <Link
            href={`/applications/${application.id}`}
            className="shrink-0 rounded-full bg-primary-container px-3 py-1.5 font-label-sm text-label-sm font-bold text-on-primary-container"
          >
            Open
          </Link>
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-space-lg">
      <div className="space-y-space-xs">
        <p className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">My Applications</p>
        <h1 className="font-headline-xl text-headline-xl tracking-tight text-on-surface">Application Tracker</h1>
        <p className="max-w-3xl font-body-md text-body-md text-secondary">
          Track each application from interested to outcome. Drag a card, or use its status
          menu (keyboard accessible). Provider stages such as Under Review, Interview, and
          Offered are recorded by the scholarship provider and cannot be set by applicants.
        </p>
      </div>

      {feedback && (
        <p role="status" className="rounded-xl bg-surface-container-high px-3 py-2 font-body-sm text-body-sm text-on-surface">
          {feedback}
        </p>
      )}

      <section className="rounded-2xl bg-surface-container-lowest p-space-md shadow-sm" aria-labelledby="new-app-heading">
        <h2 id="new-app-heading" className="font-title-md text-title-md font-bold text-on-surface">Start a new application</h2>
        <form onSubmit={handleCreate} className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-end">
          <label className="flex-1 space-y-1.5">
            <span className="font-label-sm text-label-sm font-semibold text-on-surface">Programme</span>
            <select
              value={newProgrammeId}
              onChange={(e) => setNewProgrammeId(e.target.value)}
              className="w-full rounded-lg border border-surface-container-high bg-white px-3 py-2.5 font-body-sm text-body-sm"
            >
              <option value="">Select a programme…</option>
              {programmes.map((p) => (
                <option key={p.id} value={p.id}>{p.acronym} — {p.name}</option>
              ))}
            </select>
          </label>
          <button
            type="submit"
            disabled={!newProgrammeId || creating}
            className="rounded-full bg-primary-container px-5 py-2.5 font-label-md text-label-md font-bold text-on-primary-container disabled:opacity-60"
          >
            {creating ? "Creating…" : "Create application"}
          </button>
        </form>
        <p className="mt-1 font-body-sm text-body-sm text-secondary">
          One application per programme. Shortlisted programmes can also be started from{" "}
          <Link href="/shortlist" className="font-semibold text-on-surface hover:text-primary">My Shortlist</Link>.
        </p>
      </section>

      <div className="flex flex-col gap-space-sm sm:flex-row sm:items-end sm:justify-between">
        <label className="relative flex-1 sm:max-w-md">
          <span className="sr-only">Search applications</span>
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[20px] text-secondary" aria-hidden="true">search</span>
          <input
            type="search"
            aria-label="Search applications"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by programme name or code…"
            className="w-full rounded-xl bg-surface-container-low py-2.5 pl-10 pr-4 font-body-sm text-body-sm outline-none focus:ring-1 focus:ring-inverse-surface"
          />
        </label>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2 font-label-sm text-label-sm text-secondary">
            Sort
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as ApplicationSort)}
              className="rounded-lg border border-surface-container-high bg-white px-2 py-1.5 font-body-sm text-body-sm text-on-surface"
            >
              <option value="updated_desc">Recently updated</option>
              <option value="deadline_asc">My deadline (soonest)</option>
              <option value="created_desc">Recently created</option>
            </select>
          </label>
          <div className="flex items-center gap-1" role="group" aria-label="View mode">
            <button
              type="button"
              aria-pressed={view === "board"}
              onClick={() => setView("board")}
              className={`inline-flex size-9 items-center justify-center rounded-lg ${view === "board" ? "bg-primary-container text-on-primary-container" : "bg-surface-container-high text-on-surface"}`}
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">view_kanban</span>
              <span className="sr-only">Board view</span>
            </button>
            <button
              type="button"
              aria-pressed={view === "list"}
              onClick={() => setView("list")}
              className={`inline-flex size-9 items-center justify-center rounded-lg ${view === "list" ? "bg-primary-container text-on-primary-container" : "bg-surface-container-high text-on-surface"}`}
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">list</span>
              <span className="sr-only">List view</span>
            </button>
          </div>
        </div>
      </div>

      <p className="font-label-sm text-label-sm text-secondary" aria-live="polite">
        Showing {visible.length} of {applications.length} applications
      </p>

      {visible.length === 0 ? (
        <div className="rounded-2xl bg-surface-container-lowest p-space-lg text-center shadow-sm">
          <span className="material-symbols-outlined text-3xl text-secondary" aria-hidden="true">assignment_turned_in</span>
          <p className="mt-2 font-body-md text-body-md text-on-surface">
            {applications.length === 0 ? "No applications yet." : "No applications match your search."}
          </p>
          <p className="mt-1 font-body-sm text-body-sm text-secondary">
            {applications.length === 0
              ? "Create one above from the catalogue, or browse programmes and shortlist first."
              : "Try a broader search term."}
          </p>
          {applications.length === 0 && (
            <Link href="/programmes" className="mt-3 inline-flex rounded-full bg-primary-container px-4 py-2 font-label-md text-label-md font-bold text-on-primary-container">
              Explore programmes
            </Link>
          )}
        </div>
      ) : view === "board" ? (
        <section aria-label="Application pipeline board" className="flex gap-gutter overflow-x-auto pb-2">
          {APPLICATION_COLUMNS.map((column) => (
            <div
              key={column.key}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverColumn(column.key);
              }}
              onDragLeave={() => setDragOverColumn(null)}
              onDrop={(e) => handleDrop(column.key, e)}
              className={`flex w-[300px] shrink-0 flex-col gap-2 rounded-2xl p-3 ${dragOverColumn === column.key ? "bg-primary-container/30" : "bg-surface-container-lowest shadow-sm"}`}
            >
              <div className="flex items-center justify-between">
                <h2 className="font-title-md text-title-md font-bold text-on-surface">{column.label}</h2>
                <span className="rounded-full bg-surface-container-high px-2 py-0.5 font-label-sm text-label-sm font-semibold text-on-surface">
                  {(groups[column.key] ?? []).length}
                </span>
              </div>
              {(groups[column.key] ?? []).length === 0 ? (
                <p className="rounded-xl border border-dashed border-surface-container-high p-3 text-center font-body-sm text-body-sm text-secondary">
                  No applications here
                </p>
              ) : (
                (groups[column.key] ?? []).map(renderCard)
              )}
            </div>
          ))}
        </section>
      ) : (
        <section aria-label="Application list" className="space-y-2">
          {visible.map((application) => (
            <div key={application.id} className="max-w-md">
              {renderCard(application)}
            </div>
          ))}
        </section>
      )}

      <p className="font-label-sm text-label-sm text-secondary">
        Programme name shown: {programmeName(visible[0]?.programmeId) ?? "—"} · Submitted stages are
        recorded by you for external portals; provider decisions appear only when recorded by staff.
      </p>
    </div>
  );
}
