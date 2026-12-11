"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

import {
  listApplicationEvents,
  listApplications,
  type ApplicationDTO,
  type ApplicationEventDTO,
} from "@/lib/applicant-client";
import {
  buildCalendarEvents,
  dayKeyInTimeZone,
  EVENT_TYPE_LABELS,
  eventsOnDay,
  formatEventInstant,
  upcomingEvents,
  type CalendarEvent,
  type CalendarEventType,
} from "@/lib/deadline-calendar";
import type { PublicProgramme } from "@/lib/public-programme";

const TYPE_STYLES: Record<CalendarEventType, string> = {
  programme_deadline: "bg-error-container text-on-error-container",
  personal_deadline: "bg-primary-container text-on-primary-container",
  submitted: "bg-success-container text-on-success-container",
  activity: "bg-surface-container-high text-secondary",
};

const TYPE_ICONS: Record<CalendarEventType, string> = {
  programme_deadline: "event",
  personal_deadline: "person",
  submitted: "send",
  activity: "history",
};

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function monthKey(year: number, month: number): string {
  return `${year}-${pad(month + 1)}`;
}

function todayDayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

interface DayCell {
  dayKey: string;
  label: number;
  inMonth: boolean;
}

function buildMonthGrid(year: number, month: number): DayCell[] {
  const first = new Date(year, month, 1);
  const startOffset = (first.getDay() + 6) % 7; // Monday-first
  const start = new Date(year, month, 1 - startOffset);
  const cells: DayCell[] = [];
  for (let i = 0; i < 42; i++) {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    cells.push({
      dayKey: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
      label: date.getDate(),
      inMonth: date.getMonth() === month,
    });
  }
  return cells;
}

export default function CalendarPage() {
  const [applications, setApplications] = useState<ApplicationDTO[]>([]);
  const [programmes, setProgrammes] = useState<PublicProgramme[]>([]);
  const [eventsByApplication, setEventsByApplication] = useState<Record<string, ApplicationEventDTO[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const retry = useCallback(() => setReloadKey((v) => v + 1), []);

  const today = todayDayKey();
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [view, setView] = useState<"month" | "agenda">("month");
  const [typeFilter, setTypeFilter] = useState<Record<CalendarEventType, boolean>>({
    programme_deadline: true,
    personal_deadline: true,
    submitted: true,
    activity: true,
  });
  const [programmeFilter, setProgrammeFilter] = useState<string>("all");
  const [selected, setSelected] = useState<CalendarEvent | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const [apps, progRes] = await Promise.all([
          listApplications(),
          fetch("/api/programmes", { credentials: "include" }).catch(() => null),
        ]);
        if (cancelled) return;
        setApplications(apps);
        if (progRes?.ok) {
          const data = (await progRes.json()) as PublicProgramme[];
          setProgrammes(Array.isArray(data) ? data : []);
        }
        const lists = await Promise.all(
          apps.map((a) => listApplicationEvents(a.id).catch(() => [] as ApplicationEventDTO[]))
        );
        if (cancelled) return;
        const byApplication: Record<string, ApplicationEventDTO[]> = {};
        apps.forEach((a, i) => {
          byApplication[a.id] = lists[i] ?? [];
        });
        setEventsByApplication(byApplication);
      } catch (err: unknown) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load calendar data.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const localTimeZone = useMemo(
    () => Intl.DateTimeFormat().resolvedOptions().timeZone ?? "UTC",
    []
  );

  const aggregation = useMemo(
    () =>
      buildCalendarEvents({
        applications,
        programmes,
        eventsByApplication,
        localTimeZone,
      }),
    [applications, programmes, eventsByApplication, localTimeZone]
  );

  const filtered = useMemo(
    () =>
      aggregation.events.filter(
        (event) =>
          typeFilter[event.type] &&
          (programmeFilter === "all" || event.programmeId === programmeFilter || event.applicationId === programmeFilter)
      ),
    [aggregation.events, typeFilter, programmeFilter]
  );

  const upcoming = useMemo(() => upcomingEvents(filtered, today, 10), [filtered, today]);
  const grid = useMemo(() => buildMonthGrid(cursor.year, cursor.month), [cursor]);
  const monthLabel = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" }).format(
    new Date(cursor.year, cursor.month, 1)
  );

  const moveMonth = (delta: number) => {
    setCursor((prev) => {
      const next = new Date(prev.year, prev.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  };

  const jumpToToday = () => {
    const now = new Date();
    setCursor({ year: now.getFullYear(), month: now.getMonth() });
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div role="status" className="rounded-2xl bg-surface-container-lowest p-8 text-center shadow-sm">
          <span className="material-symbols-outlined text-2xl text-on-surface-variant" aria-hidden="true">hourglass_empty</span>
          <p className="mt-2 font-body-md text-body-md text-on-surface">Loading your calendar…</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div role="alert" className="rounded-2xl bg-surface-container-lowest p-8 text-center shadow-sm">
          <span className="material-symbols-outlined text-2xl text-on-error-container" aria-hidden="true">error</span>
          <h1 className="mt-2 font-headline-md text-headline-md font-bold text-on-surface">Could not load your calendar</h1>
          <p className="mt-1 font-body-sm text-body-sm text-secondary">{error}</p>
          <button type="button" onClick={retry} className="mt-4 rounded-full bg-primary-container px-5 py-2 font-label-md text-label-md font-bold text-on-primary-container">
            Try again
          </button>
        </div>
      </div>
    );
  }

  const renderEventButton = (event: CalendarEvent) => (
    <button
      key={event.id}
      type="button"
      onClick={() => setSelected(event)}
      className={`flex w-full items-center gap-1 rounded-md px-1.5 py-0.5 text-left font-label-sm text-label-sm ${TYPE_STYLES[event.type]}`}
    >
      <span className="material-symbols-outlined shrink-0 text-[14px]" aria-hidden="true">{TYPE_ICONS[event.type]}</span>
      <span className="truncate">{event.title}</span>
    </button>
  );

  return (
    <div className="space-y-space-lg">
      <div className="space-y-space-xs">
        <p className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">Deadlines &amp; Calendar</p>
        <h1 className="font-headline-xl text-headline-xl tracking-tight text-on-surface">Deadline Calendar</h1>
        <p className="max-w-3xl font-body-md text-body-md text-secondary">
          Derived live from your applications and programme records — nothing is stored twice.
          Official programme deadlines keep the programme&apos;s timezone; your personal deadlines
          are shown separately. Dates are shown with their recorded source and verification label.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Event type filters">
        {(Object.keys(EVENT_TYPE_LABELS) as CalendarEventType[]).map((type) => (
          <button
            key={type}
            type="button"
            aria-pressed={typeFilter[type]}
            onClick={() => setTypeFilter((prev) => ({ ...prev, [type]: !prev[type] }))}
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 font-label-sm text-label-sm font-semibold ${typeFilter[type] ? TYPE_STYLES[type] : "bg-surface-container-high text-secondary"}`}
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">{TYPE_ICONS[type]}</span>
            {EVENT_TYPE_LABELS[type]}
          </button>
        ))}
        <label className="ml-auto flex items-center gap-2 font-label-sm text-label-sm text-secondary">
          Programme
          <select
            value={programmeFilter}
            onChange={(e) => setProgrammeFilter(e.target.value)}
            className="rounded-lg border border-surface-container-high bg-white px-2 py-1.5 font-body-sm text-body-sm text-on-surface"
            aria-label="Filter by programme or application"
          >
            <option value="all">All programmes</option>
            {programmes.map((p) => (
              <option key={p.id} value={p.id}>{p.acronym} — {p.name}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => moveMonth(-1)} aria-label="Previous month" className="inline-flex size-9 items-center justify-center rounded-lg bg-surface-container-high text-on-surface">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">chevron_left</span>
          </button>
          <h2 className="font-headline-md text-headline-md tracking-tight text-on-surface">{monthLabel}</h2>
          <button type="button" onClick={() => moveMonth(1)} aria-label="Next month" className="inline-flex size-9 items-center justify-center rounded-lg bg-surface-container-high text-on-surface">
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">chevron_right</span>
          </button>
          <button type="button" onClick={jumpToToday} className="rounded-full bg-surface-container-high px-3 py-1.5 font-label-sm text-label-sm font-semibold text-on-surface">
            Today
          </button>
        </div>
        <div className="flex items-center gap-1" role="group" aria-label="Calendar view">
          <button type="button" aria-pressed={view === "month"} onClick={() => setView("month")} className={`inline-flex size-9 items-center justify-center rounded-lg ${view === "month" ? "bg-primary-container text-on-primary-container" : "bg-surface-container-high text-on-surface"}`}>
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">calendar_month</span>
            <span className="sr-only">Month view</span>
          </button>
          <button type="button" aria-pressed={view === "agenda"} onClick={() => setView("agenda")} className={`inline-flex size-9 items-center justify-center rounded-lg ${view === "agenda" ? "bg-primary-container text-on-primary-container" : "bg-surface-container-high text-on-surface"}`}>
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">list</span>
            <span className="sr-only">Agenda view</span>
          </button>
        </div>
      </div>

      {aggregation.skipped > 0 && (
        <p role="status" className="font-body-sm text-body-sm text-secondary">
          {aggregation.skipped} date record(s) could not be placed because their dates were missing or invalid — they are omitted rather than guessed.
        </p>
      )}

      <div className="grid grid-cols-1 items-start gap-gutter-desktop lg:grid-cols-12">
        <div className="lg:col-span-8">
          {view === "month" ? (
            <section aria-label={`Calendar for ${monthLabel}`} className="overflow-hidden rounded-2xl bg-surface-container-lowest shadow-sm">
              <div className="grid grid-cols-7 border-b border-surface-container-high">
                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
                  <div key={day} className="p-2 text-center font-label-sm text-label-sm font-semibold uppercase tracking-wider text-secondary">{day}</div>
                ))}
              </div>
              <div className="grid grid-cols-7">
                {grid.map((cell) => {
                  const dayEvents = eventsOnDay(filtered, cell.dayKey);
                  const isToday = cell.dayKey === today;
                  return (
                    <div
                      key={cell.dayKey}
                      className={`min-h-[96px] space-y-1 border-b border-r border-surface-container-high p-1.5 ${cell.inMonth ? "" : "opacity-40"} ${isToday ? "bg-primary-container/20" : ""}`}
                    >
                      <span className={`inline-flex size-6 items-center justify-center rounded-full font-label-sm text-label-sm font-semibold ${isToday ? "bg-primary-container text-on-primary-container" : "text-on-surface"}`}>
                        {cell.label}
                      </span>
                      {dayEvents.slice(0, 3).map(renderEventButton)}
                      {dayEvents.length > 3 && (
                        <button
                          type="button"
                          onClick={() => setView("agenda")}
                          className="font-label-sm text-label-sm font-semibold text-secondary hover:text-on-surface"
                        >
                          +{dayEvents.length - 3} more
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ) : (
            <section aria-label="Agenda" className="space-y-space-md">
              {filtered.length === 0 ? (
                <div className="rounded-2xl bg-surface-container-lowest p-space-lg text-center shadow-sm">
                  <span className="material-symbols-outlined text-3xl text-secondary" aria-hidden="true">event_busy</span>
                  <p className="mt-2 font-body-md text-body-md text-on-surface">No events match these filters.</p>
                  <p className="mt-1 font-body-sm text-body-sm text-secondary">Deadlines appear here once applications are created from programmes with recorded dates.</p>
                </div>
              ) : (
                filtered.map((event) => (
                  <div key={event.id} className="flex items-start gap-3 rounded-2xl bg-surface-container-lowest p-space-md shadow-sm">
                    <span className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${TYPE_STYLES[event.type]}`}>
                      <span className="material-symbols-outlined text-[20px]" aria-hidden="true">{TYPE_ICONS[event.type]}</span>
                    </span>
                    <button type="button" onClick={() => setSelected(event)} className="min-w-0 flex-1 text-left focus-visible:underline">
                      <span className="block truncate font-title-md text-title-md font-bold text-on-surface">{event.title}</span>
                      <span className="block font-body-sm text-body-sm text-secondary">{formatEventInstant(event)}</span>
                    </button>
                  </div>
                ))
              )}
            </section>
          )}
        </div>

        <aside className="space-y-space-md lg:col-span-4" aria-label="Upcoming deadlines and event details">
          <section className="space-y-space-sm rounded-2xl bg-surface-container-lowest p-space-md shadow-sm" aria-labelledby="upcoming-heading">
            <h2 id="upcoming-heading" className="font-title-md text-title-md font-bold text-on-surface">Upcoming deadlines</h2>
            {upcoming.length === 0 ? (
              <p className="font-body-sm text-body-sm text-secondary">Nothing upcoming matches your filters.</p>
            ) : (
              <ul className="space-y-2">
                {upcoming.map((event) => (
                  <li key={event.id}>
                    <button type="button" onClick={() => setSelected(event)} className="flex w-full items-center gap-3 rounded-xl bg-surface-container-low p-2.5 text-left hover:bg-surface-container-high focus-visible:ring-2 focus-visible:ring-primary">
                      <span className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${TYPE_STYLES[event.type]}`}>
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">{TYPE_ICONS[event.type]}</span>
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate font-body-sm text-body-sm font-semibold text-on-surface">{event.title}</span>
                        <span className="block font-label-sm text-label-sm text-secondary">{event.dayKey} · {event.timeZone}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {selected ? (
            <section className="space-y-space-sm rounded-2xl bg-surface-container-lowest p-space-md shadow-sm" aria-labelledby="event-detail-heading" role="region">
              <div className="flex items-start justify-between gap-2">
                <h2 id="event-detail-heading" className="font-title-md text-title-md font-bold text-on-surface">{selected.title}</h2>
                <button type="button" onClick={() => setSelected(null)} aria-label="Close event details" className="text-secondary hover:text-on-surface">
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
                </button>
              </div>
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-label-sm text-label-sm font-semibold ${TYPE_STYLES[selected.type]}`}>
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">{TYPE_ICONS[selected.type]}</span>
                {EVENT_TYPE_LABELS[selected.type]}
              </span>
              <dl className="space-y-1.5 font-body-sm text-body-sm">
                <div><dt className="font-semibold text-on-surface">When</dt><dd className="text-secondary">{formatEventInstant(selected)} ({selected.timeZone})</dd></div>
                <div><dt className="font-semibold text-on-surface">Source</dt><dd className="text-secondary">{selected.source}</dd></div>
                {selected.verificationLabel && (
                  <div><dt className="font-semibold text-on-surface">Record verification</dt><dd className="text-secondary">{selected.verificationLabel}{selected.lastCheckedAt ? ` · last checked ${selected.lastCheckedAt}` : ""}</dd></div>
                )}
                {selected.programmeName && (
                  <div><dt className="font-semibold text-on-surface">Programme</dt><dd className="text-secondary">{selected.programmeName}</dd></div>
                )}
              </dl>
              <div className="flex flex-wrap gap-2">
                <Link href={`/applications/${selected.applicationId}`} className="rounded-full bg-primary-container px-4 py-2 font-label-md text-label-md font-bold text-on-primary-container">
                  Open application
                </Link>
                {selected.programmeId && (
                  <Link href={`/programmes/${encodeURIComponent(selected.programmeId)}`} className="rounded-full bg-surface-container-high px-4 py-2 font-label-md text-label-md font-semibold text-on-surface">
                    View programme
                  </Link>
                )}
              </div>
              <p className="font-label-sm text-label-sm text-secondary">
                Official deadlines come from the catalogue record — confirm on the programme&apos;s official site before applying. Your timezone: {localTimeZone}.
              </p>
            </section>
          ) : (
            <section className="rounded-2xl bg-surface-container-lowest p-space-md shadow-sm">
              <p className="font-body-sm text-body-sm text-secondary">
                Select any event to see its source, timezone, and links. Reminders are not delivered
                by ScholarPath yet — this calendar reflects your dates only. External calendar sync
                (Google Calendar etc.) is not connected.
              </p>
            </section>
          )}
        </aside>
      </div>

      <p className="sr-only">Current month {monthKey(cursor.year, cursor.month)}; today is {dayKeyInTimeZone(new Date(), localTimeZone)} in {localTimeZone}.</p>
    </div>
  );
}
