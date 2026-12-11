import { describe, expect, it } from "vitest";

import {
  APPLICATION_COLUMNS,
  allowedNextStatuses,
  canMoveToColumn,
  canMoveToStatus,
  columnForStatus,
  filterApplications,
  groupByColumn,
  sortApplications,
  type PipelineApplication,
} from "@/lib/application-pipeline";

function app(overrides: Partial<PipelineApplication> = {}): PipelineApplication {
  return {
    id: "a1",
    schemeId: "prog_1",
    programmeId: "prog_1",
    applicationStatus: "saved",
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-02-01T00:00:00Z",
    ...overrides,
  };
}

describe("column mapping", () => {
  it("maps every server status to exactly one column", () => {
    const statuses = [
      "saved", "preparing", "ready_to_submit", "submitted_external",
      "submitted_internal", "under_review", "interview", "offer",
      "accepted", "rejected", "withdrawn", "expired",
    ];
    for (const status of statuses) {
      expect(columnForStatus(status), status).toBeTruthy();
    }
    const flattened = APPLICATION_COLUMNS.flatMap((c) => c.statuses);
    expect(new Set(flattened).size).toBe(statuses.length);
  });

  it("groups submitted variants and offer outcomes together", () => {
    expect(columnForStatus("submitted_internal")?.key).toBe("submitted");
    expect(columnForStatus("accepted")?.key).toBe("offered");
    expect(columnForStatus("expired")?.key).toBe("withdrawn");
  });
});

describe("applicant transitions (mirror of server graph)", () => {
  it("allows the applicant preparation flow", () => {
    expect(canMoveToStatus("saved", "preparing")).toBe(true);
    expect(canMoveToStatus("preparing", "ready_to_submit")).toBe(true);
    expect(canMoveToStatus("ready_to_submit", "submitted_external")).toBe(true);
    expect(canMoveToStatus("saved", "withdrawn")).toBe(true);
  });

  it("blocks skipping stages and provider-only milestones", () => {
    expect(canMoveToStatus("saved", "submitted_external")).toBe(false);
    expect(canMoveToStatus("preparing", "submitted_external")).toBe(false);
    expect(canMoveToStatus("saved", "under_review")).toBe(false);
    expect(canMoveToStatus("submitted_external", "under_review")).toBe(false);
    expect(canMoveToStatus("under_review", "offer")).toBe(false);
    expect(canMoveToStatus("withdrawn", "preparing")).toBe(false);
  });

  it("dragging to a column uses its target status", () => {
    expect(canMoveToColumn("saved", "preparing")).toBe(true);
    expect(canMoveToColumn("ready_to_submit", "submitted")).toBe(true);
    expect(canMoveToColumn("saved", "submitted")).toBe(false);
    expect(canMoveToColumn("saved", "offered")).toBe(false);
    expect(canMoveToColumn("saved", "interested")).toBe(false); // same column
  });

  it("exposes no moves for terminal/provider stages", () => {
    expect(allowedNextStatuses("withdrawn")).toEqual([]);
    expect(allowedNextStatuses("submitted_internal")).toEqual([]);
    expect(allowedNextStatuses("under_review")).toEqual([]);
  });
});

describe("filtering, sorting and grouping", () => {
  const items = [
    app({ id: "1", programmeId: "p1", updatedAt: "2026-03-01T00:00:00Z", personalDeadlineOverride: "2026-06-01" }),
    app({ id: "2", programmeId: "p2", applicationStatus: "submitted_external", updatedAt: "2026-04-01T00:00:00Z" }),
    app({ id: "3", schemeId: "data-eng", programmeId: undefined, applicationStatus: "preparing", updatedAt: "2026-05-01T00:00:00Z", personalDeadlineOverride: "2026-05-15" }),
  ];

  it("searches scheme, programme id and catalogue name", () => {
    expect(filterApplications(items, { query: "data-eng" }).map((a) => a.id)).toEqual(["3"]);
    expect(
      filterApplications(items, { query: "alpha", programmeNames: { p1: "Alpha Programme" } }).map((a) => a.id)
    ).toEqual(["1"]);
    expect(filterApplications(items, { query: "missing" })).toEqual([]);
    expect(filterApplications(items, {})).toHaveLength(3);
  });

  it("sorts by deadline with missing deadlines last, and by recency", () => {
    expect(sortApplications(items, "deadline_asc").map((a) => a.id)).toEqual(["3", "1", "2"]);
    expect(sortApplications(items, "updated_desc").map((a) => a.id)).toEqual(["3", "2", "1"]);
    expect(sortApplications(items, "created_desc").map((a) => a.id)).toEqual(["1", "2", "3"]);
  });

  it("groups by column with counts and does not mutate input", () => {
    const before = JSON.stringify(items);
    const groups = groupByColumn(items);
    expect(groups.interested?.map((a) => a.id)).toEqual(["1"]);
    expect(groups.submitted?.map((a) => a.id)).toEqual(["2"]);
    expect(groups.preparing?.map((a) => a.id)).toEqual(["3"]);
    expect(groups.offered).toEqual([]);
    expect(JSON.stringify(items)).toBe(before);
  });
});
