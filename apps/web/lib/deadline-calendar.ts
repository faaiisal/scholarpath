// Deadline calendar aggregation.
//
// Events are always derived fresh from existing application + programme
// records — there is no separate deadline store to drift out of sync.
// Rules:
// - Official programme deadlines come from the public catalogue record and
//   keep the programme's timezone; they are labelled with the record's
//   verification status and are never presented as independently confirmed.
// - Personal deadline overrides are the applicant's own dates (local zone)
//   and are shown distinctly; they never overwrite the official deadline.
// - Withdrawn/expired applications suppress upcoming deadline events;
//   rejected/accepted keep historical submission/activity events only.
// - Missing or invalid dates are skipped (counted in `skipped`), never
//   guessed or shifted.

import type { ApplicationDTO, ApplicationEventDTO } from "./applicant-client";
import { realCountries, verificationLabel } from "./programme-filters";
import type { PublicProgramme } from "./public-programme";

export type CalendarEventType =
  | "programme_deadline"
  | "personal_deadline"
  | "submitted"
  | "activity";

export const EVENT_TYPE_LABELS: Record<CalendarEventType, string> = {
  programme_deadline: "Official programme deadline",
  personal_deadline: "Personal deadline",
  submitted: "Submitted",
  activity: "Application activity",
};

export interface CalendarEvent {
  /** Stable dedupe key: type + application + source + day. */
  id: string;
  type: CalendarEventType;
  title: string;
  /** Day the event is placed on in its own timezone (YYYY-MM-DD). */
  dayKey: string;
  /** ISO instant of the underlying date. */
  instant: string;
  timeZone: string;
  applicationId: string;
  programmeId?: string;
  programmeName?: string;
  /** Where this event came from, shown verbatim in the UI. */
  source: string;
  verificationLabel?: string;
  lastCheckedAt?: string | null;
}

export interface CalendarAggregation {
  events: CalendarEvent[];
  skipped: number;
}

const SUPPRESSED_FOR_TERMINAL = new Set(["withdrawn", "expired"]);
const ACTIVITY_TYPES = new Set(["status_changed", "submission_recorded"]);

export function dayKeyInTimeZone(instant: Date, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(instant);
  } catch {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "UTC",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(instant);
  }
}

function parseInstant(value?: string | Date): Date | null {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  const time = Date.parse(value);
  return Number.isNaN(time) ? null : new Date(time);
}

export function buildCalendarEvents(input: {
  applications: readonly ApplicationDTO[];
  programmes: readonly PublicProgramme[];
  eventsByApplication?: Record<string, readonly ApplicationEventDTO[]>;
  /** Applicant-local zone for personal/submitted/activity dates. */
  localTimeZone?: string;
}): CalendarAggregation {
  const localTimeZone =
    input.localTimeZone ??
    Intl.DateTimeFormat().resolvedOptions().timeZone ??
    "UTC";
  const programmeById = new Map(input.programmes.map((p) => [p.id, p]));
  const byId = new Map<string, CalendarEvent>();
  let skipped = 0;

  const add = (event: CalendarEvent) => {
    if (!byId.has(event.id)) byId.set(event.id, event);
  };

  for (const application of input.applications) {
    if (application.deletedAt) continue;
    const programme = application.programmeId
      ? programmeById.get(application.programmeId)
      : undefined;
    const isTerminal = SUPPRESSED_FOR_TERMINAL.has(application.applicationStatus);
    const programmeLabel = programme
      ? `${programme.acronym} — ${programme.name}`
      : (application.programmeId ?? application.schemeId);

    // Official programme deadline (programme timezone).
    if (!isTerminal && programme) {
      const deadline = parseInstant(programme.applicationDeadline);
      if (programme.applicationDeadline && !deadline) {
        skipped += 1;
      } else if (deadline) {
        const timeZone = programme.deadlineTimezone || "UTC";
        const dayKey = dayKeyInTimeZone(deadline, timeZone);
        add({
          id: `programme_deadline:${application.id}:${programme.id}:${dayKey}`,
          type: "programme_deadline",
          title: `${programme.acronym} application deadline`,
          dayKey,
          instant: deadline.toISOString(),
          timeZone,
          applicationId: application.id,
          programmeId: programme.id,
          programmeName: programmeLabel,
          source: `Catalogue record · ${verificationLabel(programme.verificationStatus)}`,
          verificationLabel: verificationLabel(programme.verificationStatus),
          lastCheckedAt: programme.lastCheckedAt ?? null,
        });
      }
    } else if (!isTerminal && application.programmeId && !programme) {
      skipped += 1;
    }

    // Applicant's personal deadline override (local zone).
    if (!isTerminal && application.personalDeadlineOverride) {
      const personal = parseInstant(application.personalDeadlineOverride);
      if (!personal) {
        skipped += 1;
      } else {
        const dayKey = dayKeyInTimeZone(personal, localTimeZone);
        add({
          id: `personal_deadline:${application.id}:${dayKey}`,
          type: "personal_deadline",
          title: `Your deadline — ${programme?.acronym ?? application.schemeId}`,
          dayKey,
          instant: personal.toISOString(),
          timeZone: localTimeZone,
          applicationId: application.id,
          programmeId: application.programmeId,
          programmeName: programmeLabel,
          source: "Your personal deadline override",
        });
      }
    }

    // Recorded external submission date (local zone).
    if (application.submission?.submittedAt) {
      const submitted = parseInstant(application.submission.submittedAt);
      if (!submitted) {
        skipped += 1;
      } else {
        const dayKey = dayKeyInTimeZone(submitted, localTimeZone);
        add({
          id: `submitted:${application.id}:${dayKey}`,
          type: "submitted",
          title: `Application submitted — ${programme?.acronym ?? application.schemeId}`,
          dayKey,
          instant: submitted.toISOString(),
          timeZone: localTimeZone,
          applicationId: application.id,
          programmeId: application.programmeId,
          programmeName: programmeLabel,
          source: "Recorded externally by you",
        });
      }
    }

    // Status/activity events that carry a real timestamp (e.g. interview invite recorded).
    for (const event of input.eventsByApplication?.[application.id] ?? []) {
      if (!ACTIVITY_TYPES.has(event.type)) continue;
      const at = parseInstant(event.createdAt);
      if (!at) {
        skipped += 1;
        continue;
      }
      const label =
        event.type === "submission_recorded"
          ? `Submission recorded — ${programme?.acronym ?? application.schemeId}`
          : event.toStatus === "interview"
            ? `Interview stage recorded — ${programme?.acronym ?? application.schemeId}`
            : `Status: ${event.toStatus ?? event.type}`;
      const dayKey = dayKeyInTimeZone(at, localTimeZone);
      add({
        id: `activity:${event.id}`,
        type: event.type === "submission_recorded" ? "submitted" : "activity",
        title: label,
        dayKey,
        instant: at.toISOString(),
        timeZone: localTimeZone,
        applicationId: application.id,
        programmeId: application.programmeId,
        programmeName: programmeLabel,
        source: "Application activity history",
      });
    }
  }

  const events = [...byId.values()].sort(
    (a, b) => a.dayKey.localeCompare(b.dayKey) || a.instant.localeCompare(b.instant)
  );
  return { events, skipped };
}

export function eventsOnDay(
  events: readonly CalendarEvent[],
  dayKey: string
): CalendarEvent[] {
  return events.filter((event) => event.dayKey === dayKey);
}

export function upcomingEvents(
  events: readonly CalendarEvent[],
  fromDayKey: string,
  limit = 10
): CalendarEvent[] {
  return events.filter((event) => event.dayKey >= fromDayKey).slice(0, limit);
}

export function formatEventInstant(event: CalendarEvent): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: "full",
      timeStyle: "short",
      timeZone: event.timeZone,
    }).format(new Date(event.instant));
  } catch {
    return `${event.instant} (${event.timeZone})`;
  }
}

export function programmeCountriesLabel(programme: PublicProgramme): string {
  const countries = realCountries(programme);
  return countries.length ? countries.join(", ") : "Countries not available";
}
