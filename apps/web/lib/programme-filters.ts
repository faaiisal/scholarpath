// Pure, testable helpers for the Explore Scholarships page.
//
// Only genuine catalogue fields are searched or filtered. Placeholder values
// such as "verify" / "Demo" in `countries` are treated as missing, never as
// real countries. No fabricated funding/subject classifications are created.

import type { PublicProgramme } from "./public-programme";

export type SortKey = "deadline" | "name" | "intake" | "updated";

export interface ProgrammeFilters {
  q?: string;
  countries?: string[];
  verification?: string[];
  intakeYears?: string[];
  closingWindows?: string[];
  sort?: SortKey;
}

// Stored verification values are internal provenance markers, not independent
// verification claims. Surface a clear, honest label for applicants.
export function verificationLabel(status?: string): string {
  const value = (status ?? "").trim().toLowerCase();
  if (!value) return "Status unavailable";
  if (value === "demo") return "Demo record";
  if (value === "user_supplied") return "User-supplied (not independently verified)";
  if (value === "verified_official_2027_call") return "Recorded: official 2027 call";
  if (value.includes("partial")) return "Partially verified (recorded)";
  if (value.includes("unverified")) return "Unverified";
  if (value.startsWith("verified")) {
    return `Recorded: ${value.replace(/^verified[_-]?/, "").replace(/_/g, " ")}`;
  }
  return "Recorded status (unrecognised)";
}

const PLACEHOLDER_COUNTRIES = new Set(["verify", "demo", "unknown", "n/a", ""]);

export function realCountries(p: PublicProgramme): string[] {
  return (p.countries ?? []).filter(
    (c) => !PLACEHOLDER_COUNTRIES.has(c.trim().toLowerCase())
  );
}

export function daysUntil(value?: string): number | null {
  if (!value) return null;
  const target = new Date(value).getTime();
  if (Number.isNaN(target)) return null;
  return Math.ceil((target - Date.now()) / 86_400_000);
}

export function closingWindow(value?: string): string | null {
  const days = daysUntil(value);
  if (days === null) return null;
  if (days < 0) return "Closed";
  if (days <= 30) return "Closing in 30 Days";
  if (days <= 60) return "Closing in 60 Days";
  return "Closing in 90+ Days";
}

export function searchProgrammes(
  p: PublicProgramme,
  term: string
): boolean {
  const t = term.trim().toLowerCase();
  if (!t) return true;
  // Only genuine fields; no placeholder country values.
  const text = [
    p.acronym,
    p.name,
    realCountries(p).join(" "),
    (p.consortium ?? []).join(" "),
  ]
    .join(" ")
    .toLowerCase();
  return text.includes(t);
}

export function filterProgrammes(
  items: readonly PublicProgramme[],
  filters: ProgrammeFilters
): PublicProgramme[] {
  return items.filter((p) => {
    if (!searchProgrammes(p, filters.q ?? "")) return false;

    if (filters.countries?.length) {
      const values = realCountries(p);
      if (!filters.countries.some((c) => values.includes(c))) return false;
    }
    if (filters.verification?.length) {
      if (!filters.verification.includes(p.verificationStatus)) return false;
    }
    if (filters.intakeYears?.length) {
      if (!filters.intakeYears.includes(String(p.intakeYear))) return false;
    }
    if (filters.closingWindows?.length) {
      const window = closingWindow(p.applicationDeadline);
      if (!window || !filters.closingWindows.includes(window)) return false;
    }
    return true;
  });
}

export function sortProgrammes(
  items: readonly PublicProgramme[],
  sort: SortKey = "deadline"
): PublicProgramme[] {
  // Never mutate the source records.
  return [...items].sort((a, b) => {
    if (sort === "name") return a.name.localeCompare(b.name);
    if (sort === "intake") return b.intakeYear - a.intakeYear;
    if (sort === "updated") {
      const at = a.lastCheckedAt ? Date.parse(a.lastCheckedAt) : Number.NaN;
      const bt = b.lastCheckedAt ? Date.parse(b.lastCheckedAt) : Number.NaN;
      const av = Number.isNaN(at) ? Number.NEGATIVE_INFINITY : at;
      const bv = Number.isNaN(bt) ? Number.NEGATIVE_INFINITY : bt;
      return bv - av;
    }
    // Deadline: valid deadlines first, missing/invalid always last.
    const ad = daysUntil(a.applicationDeadline);
    const bd = daysUntil(b.applicationDeadline);
    if (ad === null && bd === null) return a.name.localeCompare(b.name);
    if (ad === null) return 1;
    if (bd === null) return -1;
    return ad - bd;
  });
}

export function paginate<T>(items: readonly T[], page: number, perPage: number) {
  const safePage = Math.max(1, Number.isFinite(page) ? Math.floor(page) : 1);
  const safePerPage = Math.max(1, Number.isFinite(perPage) ? Math.floor(perPage) : 1);
  const pageCount = Math.max(1, Math.ceil(items.length / safePerPage));
  const current = Math.min(safePage, pageCount);
  return {
    page: current,
    pageCount,
    items: items.slice((current - 1) * safePerPage, current * safePerPage),
  };
}

export function facetOptions(items: readonly PublicProgramme[]) {
  const unique = (values: (string | null | undefined)[]) =>
    Array.from(new Set(values.filter((v): v is string => Boolean(v)))).sort();
  return {
    countries: unique(items.flatMap(realCountries)),
    verification: unique(items.map((p) => p.verificationStatus)),
    intakeYears: unique(items.map((p) => String(p.intakeYear))),
    closingWindows: unique(items.map((p) => closingWindow(p.applicationDeadline))),
  };
}
