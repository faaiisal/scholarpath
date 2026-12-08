import { describe, expect, it } from "vitest";

import type { PublicProgramme } from "@/lib/public-programme";
import {
  closingWindow,
  facetOptions,
  filterProgrammes,
  paginate,
  realCountries,
  searchProgrammes,
  sortProgrammes,
  verificationLabel,
} from "@/lib/programme-filters";

function programme(overrides: Partial<PublicProgramme> = {}): PublicProgramme {
  return {
    id: "p1",
    acronym: "TEST",
    name: "Test Programme",
    countries: ["Finland"],
    consortium: ["Univ. A"],
    urls: {},
    intakeYear: 2027,
    applicationDeadline: "2027-02-01T12:00:00Z",
    deadlineTimezone: "UTC",
    courseStart: undefined,
    courseEnd: undefined,
    requirements: [],
    englishPolicy: "",
    funding: "",
    documents: [],
    selectionCriteria: [],
    contact: undefined,
    sources: [],
    verificationStatus: "verified_official_2027_call",
    lastCheckedAt: "2026-11-27",
    ...overrides,
  };
}

describe("verification labels", () => {
  it("maps demo and user-supplied records without claiming independent verification", () => {
    expect(verificationLabel("demo")).toBe("Demo record");
    expect(verificationLabel("user_supplied")).toBe("User-supplied (not independently verified)");
  });

  it("maps the recorded official-call status honestly", () => {
    expect(verificationLabel("verified_official_2027_call")).toBe("Recorded: official 2027 call");
  });

  it("maps partial, unverified and unknown values", () => {
    expect(verificationLabel("partially_verified")).toBe("Partially verified (recorded)");
    expect(verificationLabel("unverified")).toBe("Unverified");
    expect(verificationLabel("some_new_status")).toBe("Recorded status (unrecognised)");
    expect(verificationLabel(undefined)).toBe("Status unavailable");
    expect(verificationLabel("   ")).toBe("Status unavailable");
  });

  it("handles case, whitespace and other verified-prefixed values", () => {
    expect(verificationLabel("  DEMO ")).toBe("Demo record");
    expect(verificationLabel("Verified_Official_2028_Call")).toBe("Recorded: official 2028 call");
  });
});

describe("placeholder handling", () => {
  it("never treats 'verify' or 'Demo' as real countries", () => {
    expect(realCountries(programme({ countries: ["verify"] }))).toEqual([]);
    expect(realCountries(programme({ countries: ["Demo"] }))).toEqual([]);
    expect(realCountries(programme({ countries: ["  VERIFY ", "Finland"] }))).toEqual(["Finland"]);
  });

  it("does not search placeholder country values", () => {
    expect(searchProgrammes(programme({ countries: ["verify"] }), "verify")).toBe(false);
    expect(searchProgrammes(programme({ countries: ["verify"] }), "Test")).toBe(true);
  });
});

describe("search", () => {
  it("matches genuine fields", () => {
    const p = programme();
    expect(searchProgrammes(p, "TEST")).toBe(true);
    expect(searchProgrammes(p, "test programme")).toBe(true);
    expect(searchProgrammes(p, "Finland")).toBe(true);
    expect(searchProgrammes(p, "Univ. A")).toBe(true);
    expect(searchProgrammes(p, "nothing")).toBe(false);
  });
});

describe("filters", () => {
  const items = [
    programme({ id: "1", countries: ["Finland"], verificationStatus: "verified_official_2027_call" }),
    programme({ id: "2", countries: ["Germany"], verificationStatus: "demo", name: "Demo Programme" }),
    programme({ id: "3", countries: ["verify"], applicationDeadline: undefined }),
  ];

  it("filters by real country and verification", () => {
    expect(filterProgrammes(items, { countries: ["Finland"] }).map((p) => p.id)).toEqual(["1"]);
    expect(filterProgrammes(items, { verification: ["demo"] }).map((p) => p.id)).toEqual(["2"]);
  });

  it("does not match placeholder countries", () => {
    expect(filterProgrammes(items, { countries: ["verify"] })).toEqual([]);
  });

  it("does not mutate source records", () => {
    const before = JSON.stringify(items);
    filterProgrammes(items, { q: "test", sort: "name" });
    expect(JSON.stringify(items)).toBe(before);
  });

  it("returns empty results for impossible filters", () => {
    expect(filterProgrammes(items, { q: "nonexistent" })).toEqual([]);
  });
});

describe("sorting", () => {
  it("puts missing/invalid deadlines last", () => {
    const valid = programme({ id: "valid", applicationDeadline: "2027-02-01T12:00:00Z" });
    const invalid = programme({ id: "invalid", applicationDeadline: "not-a-date" });
    const missing = programme({ id: "missing", applicationDeadline: undefined });
    const sorted = sortProgrammes([missing, invalid, valid], "deadline");
    expect(sorted[0]?.id).toBe("valid");
    expect(sorted.slice(1).map((p) => p.id).sort()).toEqual(["invalid", "missing"]);
  });

  it("sorts by name and intake without mutation", () => {
    const items = [programme({ id: "b", name: "Beta", intakeYear: 2026 }), programme({ id: "a", name: "Alpha", intakeYear: 2027 })];
    expect(sortProgrammes(items, "name").map((p) => p.id)).toEqual(["a", "b"]);
    expect(sortProgrammes(items, "intake").map((p) => p.id)).toEqual(["a", "b"]);
    expect(items[0]?.id).toBe("b");
  });

  it("sorts by lastCheckedAt when available, missing last", () => {
    const items = [
      programme({ id: "none", lastCheckedAt: undefined }),
      programme({ id: "old", lastCheckedAt: "2026-01-01" }),
      programme({ id: "new", lastCheckedAt: "2026-12-01" }),
    ];
    expect(sortProgrammes(items, "updated").map((p) => p.id)).toEqual(["new", "old", "none"]);
  });
});

describe("closing window", () => {
  it("returns null for missing and invalid dates", () => {
    expect(closingWindow(undefined)).toBeNull();
    expect(closingWindow("bad")).toBeNull();
  });
});

describe("pagination", () => {
  it("clamps page numbers and returns correct slice", () => {
    const items = [1, 2, 3, 4, 5];
    expect(paginate(items, 2, 2)).toEqual({ page: 2, pageCount: 3, items: [3, 4] });
    expect(paginate(items, 99, 2).page).toBe(3);
    expect(paginate(items, -1, 2).page).toBe(1);
    expect(paginate([], 1, 6)).toEqual({ page: 1, pageCount: 1, items: [] });
  });
});

describe("pagination after filtering", () => {
  const items = [
    programme({ id: "1", name: "Alpha" }),
    programme({ id: "2", name: "Beta" }),
    programme({ id: "3", name: "Gamma", countries: ["Germany"] }),
  ];

  it("clamps an out-of-range page to the last valid page after filtering", () => {
    const filtered = filterProgrammes(items, { countries: ["Finland"] });
    expect(filtered.map((p) => p.id)).toEqual(["1", "2"]);
    const result = paginate(filtered, 99, 1);
    expect(result.page).toBe(2);
    expect(result.pageCount).toBe(2);
    expect(result.items.map((p) => p.id)).toEqual(["2"]);
  });

  it("returns page 1 with no items for an empty result set", () => {
    const filtered = filterProgrammes(items, { q: "does-not-exist" });
    expect(paginate(filtered, 5, 6)).toEqual({ page: 1, pageCount: 1, items: [] });
  });

  it("applies sorting before pagination", () => {
    const sorted = sortProgrammes(items, "name");
    expect(paginate(sorted, 1, 2).items.map((p) => p.id)).toEqual(["1", "2"]);
  });
});

describe("facets", () => {
  it("derives options only from real values", () => {
    const options = facetOptions([
      programme({ countries: ["verify"], verificationStatus: "demo" }),
      programme({ countries: ["Finland", "verify"] }),
    ]);
    expect(options.countries).toEqual(["Finland"]);
    expect(options.verification).toEqual(["demo", "verified_official_2027_call"]);
  });
});
