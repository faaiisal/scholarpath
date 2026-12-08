"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

import { Button } from "@workspace/ui/components/button";
import { Card } from "@workspace/ui/components/card";

import { type PublicProgramme } from "@/lib/public-programme";
import {
  createShortlistItem,
  deleteShortlistItem,
  listShortlist,
  type ShortlistItemDTO,
} from "@/lib/applicant-client";
import {
  daysUntil,
  closingWindow as deadlineWindow,
  filterProgrammes,
  paginate,
  realCountries,
  searchProgrammes,
  sortProgrammes,
  verificationLabel,
  type SortKey,
} from "@/lib/programme-filters";

type ViewMode = "grid" | "list";

function formatDeadline(p: PublicProgramme): string {
  if (!p.applicationDeadline) return "No deadline provided";
  const date = new Date(p.applicationDeadline);
  if (Number.isNaN(date.getTime())) return p.applicationDeadline;
  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: p.deadlineTimezone || "UTC",
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(date);
  }
}

interface FacetGroup {
  key: string;
  label: string;
  options: string[];
  values: (p: PublicProgramme) => string[];
  labelFor?: (value: string) => string;
}

function facetGroups(items: PublicProgramme[]): FacetGroup[] {
  const unique = (values: string[]) => Array.from(new Set(values)).sort();
  return [
    {
      key: "verification",
      label: "Verification",
      options: unique(items.map((p) => p.verificationStatus).filter(Boolean)),
      values: (p) => [p.verificationStatus].filter(Boolean),
      labelFor: verificationLabel,
    },
    {
      key: "intake",
      label: "Intake Year",
      options: unique(items.map((p) => String(p.intakeYear)).filter(Boolean)),
      values: (p) => [String(p.intakeYear)],
    },
    {
      key: "country",
      label: "Target Country",
      options: unique(items.flatMap(realCountries)),
      values: (p) => realCountries(p),
    },
    {
      key: "window",
      label: "Closing Window",
      options: unique(items.map((p) => deadlineWindow(p.applicationDeadline)).filter((v): v is string => Boolean(v))),
      values: (p) => {
        const window = deadlineWindow(p.applicationDeadline);
        return window ? [window] : [];
      },
    },
    {
      key: "language",
      label: "Language Prerequisite",
      options: unique(
        items.flatMap((p) =>
          /ielts|toefl/i.test(p.englishPolicy ?? "") ? ["English test required"] : []
        )
      ),
      values: (p) => (/ielts|toefl/i.test(p.englishPolicy ?? "") ? ["English test required"] : []),
    },
  ];
}

function FilterGroup({
  legend,
  options,
  counts,
  selected,
  onToggle,
  labelFor,
}: {
  legend: string;
  options: string[];
  counts: Record<string, number>;
  selected: string[];
  onToggle: (option: string) => void;
  labelFor?: (value: string) => string;
}) {
  if (options.length === 0) {
    return (
      <fieldset className="space-y-2">
        <legend className="font-label-sm text-label-sm font-semibold uppercase tracking-wider text-secondary">
          {legend}
        </legend>
        <p className="font-body-sm text-body-sm text-secondary">Not available in catalogue data.</p>
      </fieldset>
    );
  }
  return (
    <fieldset className="space-y-2">
      <legend className="font-label-sm text-label-sm font-semibold uppercase tracking-wider text-secondary">
        {legend}
      </legend>
      <div className="space-y-1.5">
        {options.map((option) => (
          <label key={option} className="flex items-center gap-2 rounded-md px-1 py-0.5 font-body-sm text-body-sm text-on-surface hover:bg-surface-container-low">
            <input
              type="checkbox"
              checked={selected.includes(option)}
              onChange={() => onToggle(option)}
              className="size-4 accent-[#6c5e00]"
            />
            <span className="min-w-0 flex-1 truncate">{labelFor ? labelFor(option) : option}</span>
            <span className="shrink-0 font-label-sm text-label-sm text-secondary">{counts[option] ?? 0}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default function ProgrammesPage() {
  const [items, setItems] = useState<PublicProgramme[]>([]);
  const [shortlist, setShortlist] = useState<ShortlistItemDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<Record<string, string[]>>({});
  const [sort, setSort] = useState<SortKey>("deadline");
  const [view, setView] = useState<ViewMode>("grid");
  const [compare, setCompare] = useState<string[]>([]);
  const [showCompare, setShowCompare] = useState(false);
  const [page, setPage] = useState(1);
  const [hydrated, setHydrated] = useState(false);
  const [shortlistError, setShortlistError] = useState<string | null>(null);
  const perPage = 6;

  // URL state: read on mount and on browser back/forward.
  useEffect(() => {
    function applyFromUrl() {
      const params = new URLSearchParams(window.location.search);
      setQ(params.get("q") ?? "");
      const next: Record<string, string[]> = {};
      for (const key of ["country", "verification", "intake", "window", "language"]) {
        const values = params.getAll(key).filter(Boolean);
        if (values.length) next[key] = values;
      }
      setSelected(next);
      const sortParam = params.get("sort");
      setSort(sortParam === "name" || sortParam === "intake" || sortParam === "updated" || sortParam === "deadline" ? sortParam : "deadline");
      setView(params.get("view") === "list" ? "list" : "grid");
      const pageParam = Number(params.get("page"));
      setPage(Number.isFinite(pageParam) && pageParam >= 1 ? Math.floor(pageParam) : 1);
    }
    applyFromUrl();
    setHydrated(true);
    window.addEventListener("popstate", applyFromUrl);
    return () => window.removeEventListener("popstate", applyFromUrl);
  }, []);


  // Drop unsupported values restored from a shared/stale URL once the real
  // catalogue has loaded, so only genuine facet values remain in the URL.
  useEffect(() => {
    if (items.length === 0) return;
    const allowed: Record<string, Set<string>> = {};
    for (const group of facetGroups(items)) {
      allowed[group.key] = new Set(group.options);
    }
    setSelected((prev) => {
      let changed = false;
      const next: Record<string, string[]> = {};
      for (const [key, values] of Object.entries(prev)) {
        const valid = (allowed[key] ?? new Set<string>());
        const kept = values.filter((v) => valid.has(v));
        if (kept.length !== values.length) changed = true;
        if (kept.length) next[key] = kept;
      }
      return changed ? next : prev;
    });
  }, [items]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const [res, saved] = await Promise.all([
          fetch("/api/programmes", { credentials: "include" }),
          listShortlist().catch(() => [] as ShortlistItemDTO[]),
        ]);
        if (!res.ok) throw new Error(`Programme catalogue request failed (${res.status}).`);
        const data = (await res.json()) as PublicProgramme[];
        if (!cancelled) {
          setItems(Array.isArray(data) ? data : []);
          setShortlist(saved);
        }
      } catch (err: unknown) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load programmes.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const retry = useCallback(() => setReloadKey((v) => v + 1), []);

  const groups = useMemo(() => facetGroups(items), [items]);

  const filtered = useMemo(() => {
    const result = filterProgrammes(items, {
      q,
      countries: selected.country,
      verification: selected.verification,
      intakeYears: selected.intake,
      closingWindows: selected.window,
    });
    // Language facet is derived from englishPolicy text; keep it explicit.
    const withLanguage = selected.language?.length
      ? result.filter((p) =>
          (selected.language ?? []).some(
            (v) => v === "English test required" && /ielts|toefl/i.test(p.englishPolicy ?? "")
          )
        )
      : result;
    return sortProgrammes(withLanguage, sort);
  }, [items, q, selected, sort]);

  const { page: safePage, pageCount, items: visible } = paginate(filtered, page, perPage);

  // Keep React state inside the valid range shared by a URL or changed by
  // filtering. `safePage` already clamps, so this converges immediately.
  useEffect(() => {
    if (page !== safePage) setPage(safePage);
  }, [page, safePage]);

  // Reflect state in the URL. Filter/sort/view/page changes create history
  // entries (back/forward works); typing in search replaces the current entry
  // so it does not flood history. A popstate-driven update already matches the
  // URL, so no write occurs and no loop is created.
  useEffect(() => {
    if (!hydrated) return;
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    for (const [key, values] of Object.entries(selected)) {
      for (const value of values) params.append(key, value);
    }
    if (sort !== "deadline") params.set("sort", sort);
    if (view !== "grid") params.set("view", view);
    if (safePage > 1) params.set("page", String(safePage));
    const next = params.toString();
    const current = window.location.search.replace(/^\?/, "");
    if (next === current) return;
    const withoutSearch = (value: string) =>
      new URLSearchParams(value).toString().replace(/(^|&)q=[^&]*/, "").replace(/^&/, "");
    const searchOnly = withoutSearch(next) === withoutSearch(current);
    const method = searchOnly ? "replaceState" : "pushState";
    window.history[method](null, "", `${window.location.pathname}${next ? `?${next}` : ""}`);
  }, [hydrated, q, selected, sort, view, safePage]);

  const countsByGroup = useMemo(() => {
    const out: Record<string, Record<string, number>> = {};
    for (const group of groups) {
      const counts: Record<string, number> = {};
      for (const p of items) {
        for (const value of group.values(p)) counts[value] = (counts[value] ?? 0) + 1;
      }
      out[group.key] = counts;
    }
    return out;
  }, [groups, items]);

  function toggleFilter(key: string, option: string) {
    setPage(1);
    setSelected((current) => {
      const values = current[key] ?? [];
      return {
        ...current,
        [key]: values.includes(option) ? values.filter((v) => v !== option) : [...values, option],
      };
    });
  }

  function clearAll() {
    setSelected({});
    setQ("");
    setPage(1);
  }

  function isSaved(id: string): boolean {
    return shortlist.some((s) => s.targetType === "programme" && s.targetId === id);
  }

  async function toggleSaved(p: PublicProgramme) {
    const existing = shortlist.find((s) => s.targetType === "programme" && s.targetId === p.id);
    setShortlistError(null);
    try {
      if (existing) {
        await deleteShortlistItem(existing.id);
        setShortlist((list) => list.filter((s) => s.id !== existing.id));
      } else {
        const created = await createShortlistItem({ targetType: "programme", targetId: p.id });
        setShortlist((list) => [...list, created]);
      }
    } catch {
      setShortlistError("Could not update your shortlist. Please try again.");
      // keep current state; the button remains available for retry
    }
  }

  function toggleCompare(id: string) {
    setCompare((current) =>
      current.includes(id) ? current.filter((v) => v !== id) : [...current, id]
    );
  }

  const compared = items.filter((p) => compare.includes(p.id));

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="rounded-2xl bg-surface-container-lowest p-8 text-center shadow-sm">
          <span className="material-symbols-outlined text-2xl text-on-surface-variant" aria-hidden="true">hourglass_empty</span>
          <p className="mt-2 font-body-md text-body-md text-on-surface">Loading scholarships…</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div role="alert" className="rounded-2xl bg-surface-container-lowest p-8 text-center shadow-sm">
          <span className="material-symbols-outlined text-2xl text-on-error-container" aria-hidden="true">error</span>
          <h1 className="mt-2 font-headline-md text-headline-md font-bold text-on-surface">Could not load scholarships</h1>
          <p className="mt-1 font-body-sm text-body-sm text-secondary">{error}</p>
          <Button type="button" onClick={retry} className="mt-4 rounded-full bg-primary-container text-on-primary-container">
            Try again
          </Button>
        </div>
      </div>
    );
  }

  const activeChips = groups.flatMap((group) =>
    (selected[group.key] ?? []).map((option) => ({ key: group.key, option }))
  );

  return (
    <div className="space-y-space-lg">
      {/* Header */}
      <div className="flex flex-col gap-space-md sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-space-xs">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-headline-lg text-headline-lg tracking-tight text-on-surface">
              Explore Scholarships
            </h1>
            <span className="inline-flex items-center rounded-full bg-primary-container px-2 py-0.5 font-label-sm text-label-sm font-semibold text-on-primary-container">
              Intake 2027–2028 Window Active
            </span>
          </div>
          <p className="font-body-sm text-body-sm text-secondary">
            Browse the current limited catalogue of {items.length} programmes. This is not a comprehensive database. Filter by available fields and track the programmes you save.
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="relative flex items-center w-full">
        <span className="material-symbols-outlined absolute left-3 text-secondary text-[20px]" aria-hidden="true">search</span>
        <input
          type="search"
          aria-label="Search scholarships"
          value={q}
          onChange={(event) => {
            setQ(event.target.value);
            setPage(1);
          }}
          placeholder="Search by scholarship name, programme, country, or university…"
          className="w-full bg-surface-container-low text-on-surface placeholder:text-secondary rounded-xl pl-10 pr-4 py-3 font-body-sm text-body-sm outline-none focus:ring-1 focus:ring-inverse-surface"
        />
      </div>

      {/* Active criteria + result count */}
      <div className="flex flex-col gap-space-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {activeChips.length === 0 && q.trim() === "" ? (
            <span className="font-label-sm text-label-sm text-secondary">No filters applied.</span>
          ) : (
            <>
              {q.trim() !== "" && (
                <button
                  type="button"
                  onClick={() => setQ("")}
                  className="rounded-full bg-surface-container-high px-3 py-1.5 font-label-sm text-label-sm font-semibold text-on-surface"
                >
                  Search: {q} ✕
                </button>
              )}
              {activeChips.map((chip) => (
                <button
                  key={`${chip.key}-${chip.option}`}
                  type="button"
                  onClick={() => toggleFilter(chip.key, chip.option)}
                  className="rounded-full bg-primary-container/30 px-3 py-1.5 font-label-sm text-label-sm font-semibold text-on-primary-container"
                >
                  {chip.key === "verification" ? verificationLabel(chip.option) : chip.option} ✕
                </button>
              ))}
              <Button type="button" variant="ghost" onClick={clearAll} className="font-label-sm text-label-sm">
                Clear all filters
              </Button>
            </>
          )}
        </div>
        <div className="text-right">
          <p className="font-label-sm text-label-sm text-secondary">
            Showing {filtered.length} of {items.length} catalogue programmes
          </p>
          {shortlistError && (
            <p role="alert" className="font-label-sm text-label-sm text-on-error-container">{shortlistError}</p>
          )}
        </div>
      </div>

      {/* Filters + results */}
      <div className="grid grid-cols-1 items-start gap-gutter-desktop lg:grid-cols-12">
        <aside className="lg:col-span-3" aria-label="Programme filters">
          <Card className="space-y-space-md p-space-md">
            <div className="flex items-center justify-between">
              <h2 className="font-title-md text-title-md font-bold text-on-surface">Filters</h2>
              <Button type="button" variant="ghost" size="sm" onClick={clearAll} className="font-label-sm text-label-sm">
                Reset all
              </Button>
            </div>
            <div className="space-y-space-md">
              {groups.map((group) => (
                <FilterGroup
                  key={group.key}
                  legend={group.label}
                  options={group.options}
                  counts={countsByGroup[group.key] ?? {}}
                  selected={selected[group.key] ?? []}
                  onToggle={(option) => toggleFilter(group.key, option)}
                  labelFor={group.labelFor}
                />
              ))}
            </div>
            <p className="font-label-sm text-label-sm text-secondary italic">
              Funding amounts, compatibility scores and admission decisions are not available in the catalogue data.
            </p>
          </Card>
        </aside>

        <div className="space-y-space-md lg:col-span-9">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-space-sm">
            <label className="flex items-center gap-2 font-label-sm text-label-sm text-secondary">
              Sort by
              <select
                value={sort}
                onChange={(event) => {
                  setSort(event.target.value as SortKey);
                  setPage(1);
                }}
                className="rounded-lg border border-surface-container-high bg-surface-container-lowest px-2 py-1.5 font-body-sm text-body-sm text-on-surface"
              >
                <option value="deadline">Deadline (soonest first)</option>
                <option value="name">Name (A–Z)</option>
                <option value="intake">Intake year (newest first)</option>
                {items.some((p) => Boolean(p.lastCheckedAt)) && (
                  <option value="updated">Recently checked</option>
                )}
              </select>
            </label>
            <div className="flex items-center gap-1" role="group" aria-label="View mode">
              <Button
                type="button"
                variant={view === "grid" ? "default" : "outline"}
                size="icon-sm"
                aria-label="Grid view"
                aria-pressed={view === "grid"}
                onClick={() => setView("grid")}
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">grid_view</span>
              </Button>
              <Button
                type="button"
                variant={view === "list" ? "default" : "outline"}
                size="icon-sm"
                aria-label="List view"
                aria-pressed={view === "list"}
                onClick={() => setView("list")}
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">list</span>
              </Button>
            </div>
          </div>

          {/* Results */}
          {visible.length === 0 ? (
            <Card className="p-space-lg text-center">
              <span className="material-symbols-outlined text-2xl text-secondary" aria-hidden="true">search_off</span>
              <p className="mt-2 font-body-md text-body-md text-on-surface">No programmes match these filters.</p>
              <p className="mt-1 font-body-sm text-body-sm text-secondary">Try clearing filters or a broader search term.</p>
              <Button type="button" onClick={clearAll} className="mt-4">Clear filters</Button>
            </Card>
          ) : (
            <div className={view === "grid" ? "grid grid-cols-1 gap-gutter md:grid-cols-2 xl:grid-cols-3" : "space-y-space-md"}>
              {visible.map((p) => {
                const days = daysUntil(p.applicationDeadline);
                const saved = isSaved(p.id);
                return (
                  <article key={p.id} className="rounded-2xl bg-surface-container-lowest p-space-md shadow-sm transition-all hover:shadow-md">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="inline-flex rounded-full bg-surface-container-high px-2 py-0.5 font-label-sm text-label-sm font-semibold text-on-surface">
                          {p.acronym}
                        </span>
                        <h3 className="mt-2 font-headline-md text-headline-md font-bold tracking-tight text-on-surface">
                          <Link href={`/programmes/${encodeURIComponent(p.id)}`} className="hover:text-primary focus-visible:underline">
                            {p.name}
                          </Link>
                        </h3>
                      </div>
                      <button
                        type="button"
                        aria-label={saved ? "Remove from shortlist" : "Save to shortlist"}
                        aria-pressed={saved}
                        onClick={() => void toggleSaved(p)}
                        className={`rounded-full p-2 transition-colors ${saved ? "bg-primary-container text-on-primary-container" : "bg-surface-container-low text-secondary hover:text-on-surface"}`}
                      >
                        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                          {saved ? "bookmark" : "bookmark_border"}
                        </span>
                      </button>
                    </div>

                    <div className="mt-3 space-y-1.5 font-body-sm text-body-sm text-secondary">
                      <p className="truncate">
                        <span className="material-symbols-outlined mr-1 text-[16px]" aria-hidden="true">public</span>
                        {realCountries(p).length > 0 ? realCountries(p).join(", ") : "Country not available"}
                      </p>
                      <p className="truncate">
                        <span className="material-symbols-outlined mr-1 text-[16px]" aria-hidden="true">calendar_month</span>
                        Intake {p.intakeYear || "not available"}
                      </p>
                      <p className="truncate">
                        <span className="material-symbols-outlined mr-1 text-[16px]" aria-hidden="true">payments</span>
                        {p.funding?.trim() || "Funding details not provided"}
                      </p>
                      <p className="truncate">
                        <span className="material-symbols-outlined mr-1 text-[16px]" aria-hidden="true">event</span>
                        {formatDeadline(p)} · {p.deadlineTimezone || "timezone not provided"}
                      </p>
                      <p className="truncate">
                        <span className="material-symbols-outlined mr-1 text-[16px]" aria-hidden="true">verified_user</span>
                        {verificationLabel(p.verificationStatus)}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2">
                      <label className="flex items-center gap-2 font-body-sm text-body-sm text-on-surface">
                        <input
                          type="checkbox"
                          checked={compare.includes(p.id)}
                          onChange={() => toggleCompare(p.id)}
                          className="size-4 accent-[#6c5e00]"
                        />
                        Compare
                      </label>
                      <Link
                        href={`/programmes/${encodeURIComponent(p.id)}`}
                        className="inline-flex items-center justify-center rounded-lg bg-primary-container px-3 py-1.5 font-body-sm text-body-sm font-bold text-on-primary-container hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        View Details
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {filtered.length > perPage && (
            <nav className="flex items-center justify-center gap-2" aria-label="Programme pages">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={safePage <= 1}
                onClick={() => setPage(Math.max(1, safePage - 1))}
              >
                Previous
              </Button>
              <span className="font-body-sm text-body-sm text-secondary">Page {safePage} of {pageCount}</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={safePage >= pageCount}
                onClick={() => setPage(Math.min(pageCount, safePage + 1))}
              >
                Next
              </Button>
            </nav>
          )}

          <Card className="p-space-md">
            <h2 className="font-title-md text-title-md font-bold text-on-surface">Official Governance &amp; Compatibility Notice</h2>
            <p className="mt-1 font-body-sm text-body-sm text-secondary">
              Catalogue records are shown with their real verification status. Compatibility scores, funding guarantees and admission decisions are not asserted by ScholarPath.
            </p>
          </Card>
        </div>
      </div>

      {/* Compare bar */}
      {compare.length > 0 && (
        <div className="fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-full bg-inverse-surface px-space-md py-2.5 text-inverse-on-surface shadow-lg">
          <span className="font-label-sm text-label-sm">Comparing {compare.length} selected</span>
          <Button type="button" variant="secondary" size="sm" onClick={() => setShowCompare((v) => !v)}>
            {showCompare ? "Hide comparison" : "Open side-by-side"}
          </Button>
        </div>
      )}

      {showCompare && compared.length > 0 && (
        <section className="rounded-2xl bg-surface-container-lowest p-space-md shadow-sm" aria-label="Programme comparison">
          <h2 className="font-headline-md text-headline-md font-bold text-on-surface">Side-by-side comparison</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left font-body-sm text-body-sm">
              <thead>
                <tr className="border-b border-surface-container-high">
                  <th className="p-2 font-label-sm text-label-sm text-secondary">Programme</th>
                  <th className="p-2 font-label-sm text-label-sm text-secondary">Country</th>
                  <th className="p-2 font-label-sm text-label-sm text-secondary">Funding</th>
                  <th className="p-2 font-label-sm text-label-sm text-secondary">Deadline</th>
                  <th className="p-2 font-label-sm text-label-sm text-secondary">Verification</th>
                </tr>
              </thead>
              <tbody>
                {compared.map((p) => (
                  <tr key={p.id} className="border-b border-surface-container-low">
                    <td className="p-2 font-semibold text-on-surface">{p.acronym} — {p.name}</td>
                    <td className="p-2 text-secondary">{realCountries(p).join(", ") || "Not available"}</td>
                    <td className="p-2 text-secondary">{p.funding?.trim() || "Not provided"}</td>
                    <td className="p-2 text-secondary">{formatDeadline(p)}</td>
                    <td className="p-2 text-secondary">{verificationLabel(p.verificationStatus)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}