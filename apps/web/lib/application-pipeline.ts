// Kanban pipeline mapping over the existing application status model.
//
// Columns are a presentation grouping of the server enum (no new statuses):
// submitted_external/submitted_internal share "Submitted", offer/accepted
// share "Offered", and expired is grouped under "Withdrawn / Expired".
// Applicant-reachable transitions mirror APPLICANT_TRANSITIONS in
// apps/server/src/domain/application-status.ts — the server re-validates
// every change; this mirror only drives the UI.

export interface KanbanColumn {
  key: string;
  label: string;
  statuses: string[];
  /** Status a drag/drop or quick-move into this column requests. */
  targetStatus: string;
}

export const APPLICATION_COLUMNS: KanbanColumn[] = [
  { key: "interested", label: "Interested", statuses: ["saved"], targetStatus: "saved" },
  { key: "preparing", label: "Preparing", statuses: ["preparing"], targetStatus: "preparing" },
  { key: "documents_ready", label: "Documents Ready", statuses: ["ready_to_submit"], targetStatus: "ready_to_submit" },
  { key: "submitted", label: "Submitted", statuses: ["submitted_external", "submitted_internal"], targetStatus: "submitted_external" },
  { key: "under_review", label: "Under Review", statuses: ["under_review"], targetStatus: "under_review" },
  { key: "interview", label: "Interview", statuses: ["interview"], targetStatus: "interview" },
  { key: "offered", label: "Offered", statuses: ["offer", "accepted"], targetStatus: "offer" },
  { key: "rejected", label: "Rejected", statuses: ["rejected"], targetStatus: "rejected" },
  { key: "withdrawn", label: "Withdrawn / Expired", statuses: ["withdrawn", "expired"], targetStatus: "withdrawn" },
];

/** Mirror of the server-side applicant transition graph. */
export const APPLICANT_NEXT_STATUSES: Record<string, string[]> = {
  saved: ["preparing", "ready_to_submit", "withdrawn"],
  preparing: ["saved", "ready_to_submit", "withdrawn"],
  ready_to_submit: ["submitted_external", "withdrawn"],
  submitted_external: ["withdrawn"],
  submitted_internal: [],
  under_review: [],
  interview: [],
  offer: [],
  accepted: [],
  rejected: [],
  withdrawn: [],
  expired: [],
};

export const STATUS_LABELS: Record<string, string> = {
  saved: "Interested",
  preparing: "Preparing",
  ready_to_submit: "Documents Ready",
  submitted_external: "Submitted (external)",
  submitted_internal: "Submitted (internal)",
  under_review: "Under Review",
  interview: "Interview",
  offer: "Offered",
  accepted: "Accepted",
  rejected: "Rejected",
  withdrawn: "Withdrawn",
  expired: "Expired",
};

export function columnForStatus(status: string): KanbanColumn | undefined {
  return APPLICATION_COLUMNS.find((column) => column.statuses.includes(status));
}

export function labelForStatus(status: string): string {
  return STATUS_LABELS[status] ?? status;
}

export function allowedNextStatuses(status: string): string[] {
  return [...(APPLICANT_NEXT_STATUSES[status] ?? [])];
}

export function canMoveToStatus(from: string, to: string): boolean {
  return allowedNextStatuses(from).includes(to);
}

/** Dragging onto a column requests its target status, validated server-side. */
export function canMoveToColumn(fromStatus: string, columnKey: string): boolean {
  const column = APPLICATION_COLUMNS.find((c) => c.key === columnKey);
  if (!column) return false;
  if (column.statuses.includes(fromStatus)) return false;
  return canMoveToStatus(fromStatus, column.targetStatus);
}

export interface PipelineApplication {
  id: string;
  schemeId: string;
  programmeId?: string;
  applicationStatus: string;
  personalDeadlineOverride?: string;
  updatedAt: string | Date;
  createdAt: string | Date;
}

export function searchTextFor(
  application: PipelineApplication,
  programmeName?: string
): string {
  return [application.schemeId, application.programmeId ?? "", programmeName ?? ""]
    .join(" ")
    .toLowerCase();
}

export function filterApplications<T extends PipelineApplication>(
  applications: readonly T[],
  options: { query?: string; programmeNames?: Record<string, string> }
): T[] {
  const q = (options.query ?? "").trim().toLowerCase();
  if (!q) return [...applications];
  return applications.filter((application) =>
    searchTextFor(application, application.programmeId ? options.programmeNames?.[application.programmeId] : undefined).includes(q)
  );
}

export type ApplicationSort = "updated_desc" | "deadline_asc" | "created_desc";

function timeOf(value: string | Date): number {
  const time = value instanceof Date ? value.getTime() : Date.parse(value);
  return Number.isNaN(time) ? 0 : time;
}

export function sortApplications<T extends PipelineApplication>(
  applications: readonly T[],
  sort: ApplicationSort
): T[] {
  return [...applications].sort((a, b) => {
    if (sort === "deadline_asc") {
      const ad = a.personalDeadlineOverride ? Date.parse(a.personalDeadlineOverride) : Number.NaN;
      const bd = b.personalDeadlineOverride ? Date.parse(b.personalDeadlineOverride) : Number.NaN;
      const av = Number.isNaN(ad) ? Number.POSITIVE_INFINITY : ad;
      const bv = Number.isNaN(bd) ? Number.POSITIVE_INFINITY : bd;
      if (av !== bv) return av - bv;
    }
    if (sort === "created_desc") return timeOf(b.createdAt) - timeOf(a.createdAt);
    return timeOf(b.updatedAt) - timeOf(a.updatedAt);
  });
}

export function groupByColumn<T extends PipelineApplication>(
  applications: readonly T[]
): Record<string, T[]> {
  const groups: Record<string, T[]> = {};
  for (const column of APPLICATION_COLUMNS) groups[column.key] = [];
  for (const application of applications) {
    const column = columnForStatus(application.applicationStatus);
    // Unknown statuses surface in the first column rather than vanishing.
    (groups[column?.key ?? APPLICATION_COLUMNS[0]!.key] ??= []).push(application);
  }
  return groups;
}
