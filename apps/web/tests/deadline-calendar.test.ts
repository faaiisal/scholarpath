import { describe, expect, it } from "vitest";

import type { ApplicationDTO, ApplicationEventDTO } from "@/lib/applicant-client";
import {
  buildCalendarEvents,
  dayKeyInTimeZone,
  eventsOnDay,
  upcomingEvents,
} from "@/lib/deadline-calendar";
import type { PublicProgramme } from "@/lib/public-programme";

function programme(overrides: Partial<PublicProgramme> = {}): PublicProgramme {
  return {
    id: "prog_1",
    acronym: "TEST",
    name: "Test Programme",
    countries: ["Finland"],
    consortium: [],
    urls: { official: "https://example.test" },
    intakeYear: 2027,
    applicationDeadline: "2027-01-15T14:00:00Z",
    deadlineTimezone: "Europe/Helsinki",
    courseStart: undefined,
    courseEnd: undefined,
    requirements: [],
    englishPolicy: "",
    funding: "",
    documents: [],
    selectionCriteria: [],
    contact: undefined,
    sources: [{ url: "https://example.test/src", title: "Src", checkedAt: "2026-11-01", origin: "user_supplied" }],
    verificationStatus: "verified_official_2027_call",
    lastCheckedAt: "2026-11-30",
    ...overrides,
  };
}

function application(overrides: Partial<ApplicationDTO> = {}): ApplicationDTO {
  return {
    id: "app_1",
    ownerId: "owner-a",
    schemeId: "prog_1",
    programmeId: "prog_1",
    targetKey: "prog_1:prog_1",
    applicationStatus: "preparing",
    submissionMethod: "external_portal",
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-02-01T00:00:00Z"),
    deletedAt: null,
    ...overrides,
  } as ApplicationDTO;
}

describe("timezone day placement", () => {
  it("places an instant on its calendar day in the event timezone", () => {
    const instant = new Date("2027-01-01T01:30:00+09:00"); // Tokyo Jan 1, UTC Dec 31
    expect(dayKeyInTimeZone(instant, "Asia/Tokyo")).toBe("2027-01-01");
    expect(dayKeyInTimeZone(instant, "UTC")).toBe("2026-12-31");
    expect(dayKeyInTimeZone(instant, "America/New_York")).toBe("2026-12-31");
  });

  it("falls back to UTC for an invalid timezone instead of crashing", () => {
    const instant = new Date("2027-03-05T12:00:00Z");
    expect(() => dayKeyInTimeZone(instant, "Not/AZone")).not.toThrow();
    expect(dayKeyInTimeZone(instant, "Not/AZone")).toBe("2027-03-05");
  });
});

describe("event aggregation", () => {
  it("derives official, personal and submitted events with sources", () => {
    const { events, skipped } = buildCalendarEvents({
      applications: [
        application({
          personalDeadlineOverride: "2027-01-10",
          submission: { submittedAt: "2026-12-20T10:00:00Z" },
        }),
      ],
      programmes: [programme()],
      localTimeZone: "Europe/Helsinki",
    });
    expect(skipped).toBe(0);
    const types = events.map((e) => e.type);
    expect(types).toContain("programme_deadline");
    expect(types).toContain("personal_deadline");
    expect(types).toContain("submitted");
    const official = events.find((e) => e.type === "programme_deadline");
    expect(official?.timeZone).toBe("Europe/Helsinki");
    expect(official?.dayKey).toBe("2027-01-15");
    expect(official?.verificationLabel).toBe("Recorded: official 2027 call");
    expect(official?.lastCheckedAt).toBe("2026-11-30");
    const personal = events.find((e) => e.type === "personal_deadline");
    expect(personal?.source).toMatch(/personal deadline override/i);
  });

  it("marks demo programme deadlines as demo, never confirmed", () => {
    const { events } = buildCalendarEvents({
      applications: [application()],
      programmes: [programme({ verificationStatus: "demo", applicationDeadline: "2027-02-01T12:00:00Z" })],
      localTimeZone: "UTC",
    });
    expect(events[0]?.verificationLabel).toBe("Demo record");
  });

  it("suppresses upcoming deadlines for withdrawn applications but keeps history", () => {
    const { events } = buildCalendarEvents({
      applications: [
        application({
          applicationStatus: "withdrawn",
          personalDeadlineOverride: "2027-01-10",
          submission: { submittedAt: "2026-12-20T10:00:00Z" },
        }),
      ],
      programmes: [programme()],
      localTimeZone: "UTC",
    });
    expect(events.map((e) => e.type)).toEqual(["submitted"]);
  });

  it("skips missing and invalid dates without inventing events", () => {
    const { events, skipped } = buildCalendarEvents({
      applications: [
        application({ personalDeadlineOverride: "not-a-date" }),
        application({ id: "app_2", programmeId: "missing-prog" }),
        application({ id: "app_3", programmeId: "prog_2", deletedAt: new Date() }),
      ],
      programmes: [programme({ applicationDeadline: "garbage-date" }), programme({ id: "prog_2" })],
      localTimeZone: "UTC",
    });
    expect(events).toEqual([]);
    expect(skipped).toBeGreaterThanOrEqual(2);
  });

  it("deduplicates repeated derivations of the same event", () => {
    const input = {
      applications: [application()],
      programmes: [programme()],
      localTimeZone: "UTC",
    };
    const once = buildCalendarEvents(input);
    const twice = buildCalendarEvents({ ...input, applications: [...input.applications, ...input.applications] });
    expect(twice.events).toHaveLength(once.events.length);
  });

  it("places interview recordings from application activity", () => {
    const event = {
      id: "ev_1",
      ownerId: "owner-a",
      applicationId: "app_1",
      type: "status_changed",
      actor: "admin",
      fromStatus: "under_review",
      toStatus: "interview",
      createdAt: "2026-12-01T09:00:00Z",
    } as unknown as ApplicationEventDTO;
    const { events } = buildCalendarEvents({
      applications: [application({ applicationStatus: "interview" })],
      programmes: [programme()],
      eventsByApplication: { app_1: [event] },
      localTimeZone: "UTC",
    });
    const interview = events.find((e) => e.type === "activity");
    expect(interview?.title).toMatch(/Interview stage recorded/);
    expect(interview?.dayKey).toBe("2026-12-01");
  });

  it("reflects personal overrides without hiding the official deadline", () => {
    const { events } = buildCalendarEvents({
      applications: [application({ personalDeadlineOverride: "2027-01-05" })],
      programmes: [programme()],
      localTimeZone: "UTC",
    });
    const dayKeys = events.map((e) => `${e.type}:${e.dayKey}`);
    expect(dayKeys).toContain("programme_deadline:2027-01-15");
    expect(dayKeys).toContain("personal_deadline:2027-01-05");
  });
});

describe("queries", () => {
  it("filters by day and lists upcoming in order", () => {
    const { events } = buildCalendarEvents({
      applications: [
        application({ id: "a1", personalDeadlineOverride: "2026-12-05" }),
        application({ id: "a2", programmeId: "prog_1", personalDeadlineOverride: "2026-12-20" }),
      ],
      programmes: [programme()],
      localTimeZone: "UTC",
    });
    expect(eventsOnDay(events, "2026-12-05")).toHaveLength(1);
    expect(upcomingEvents(events, "2026-12-01", 2).map((e) => e.dayKey)).toEqual([
      "2026-12-05",
      "2026-12-20",
    ]);
  });
});
