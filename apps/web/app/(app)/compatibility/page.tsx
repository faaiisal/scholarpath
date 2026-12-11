"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

import {
  STATUS_LABELS,
  type CompatibilityReport,
  type CompatibilityStatus,
} from "@/lib/compatibility";
import type { PublicProgramme } from "@/lib/public-programme";

const statusStyles: Record<CompatibilityStatus, string> = {
  meets_recorded_requirement: "bg-success-container text-on-success-container",
  does_not_meet_recorded_requirement: "bg-error-container text-on-error-container",
  needs_manual_review: "bg-primary-container/30 text-on-primary-container",
  insufficient_programme_data: "bg-surface-container-high text-secondary",
  applicant_information_missing: "bg-surface-container-high text-secondary",
};

const statusIcons: Record<CompatibilityStatus, string> = {
  meets_recorded_requirement: "check_circle",
  does_not_meet_recorded_requirement: "cancel",
  needs_manual_review: "fact_check",
  insufficient_programme_data: "database_off",
  applicant_information_missing: "person_off",
};

export default function CompatibilityPage() {
  const [programmes, setProgrammes] = useState<PublicProgramme[]>([]);
  const [catalogueLoading, setCatalogueLoading] = useState(true);
  const [catalogueError, setCatalogueError] = useState<string | null>(null);

  const [programmeId, setProgrammeId] = useState("");
  const [report, setReport] = useState<CompatibilityReport | null>(null);
  const [loadingReport, setLoadingReport] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const [reportKey, setReportKey] = useState(0);
  const [hydrated, setHydrated] = useState(false);

  // Restore programme selection from the URL (refresh / sharing / back-forward).
  useEffect(() => {
    const applyFromUrl = () => {
      const params = new URLSearchParams(window.location.search);
      setProgrammeId(params.get("programmeId") ?? "");
    };
    applyFromUrl();
    setHydrated(true);
    window.addEventListener("popstate", applyFromUrl);
    return () => window.removeEventListener("popstate", applyFromUrl);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const params = new URLSearchParams();
    if (programmeId) params.set("programmeId", programmeId);
    const next = params.toString();
    const current = window.location.search.replace(/^\?/, "");
    if (next !== current) {
      window.history.pushState(null, "", `${window.location.pathname}${next ? `?${next}` : ""}`);
    }
  }, [hydrated, programmeId]);

  // Catalogue for the selector (public records only).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setCatalogueLoading(true);
        setCatalogueError(null);
        const res = await fetch("/api/programmes", { credentials: "include" });
        if (!res.ok) throw new Error(`Programme catalogue request failed (${res.status}).`);
        const data = (await res.json()) as PublicProgramme[];
        if (!cancelled) setProgrammes(Array.isArray(data) ? data : []);
      } catch (err: unknown) {
        if (!cancelled) {
          setCatalogueError(err instanceof Error ? err.message : "Failed to load programmes.");
        }
      } finally {
        if (!cancelled) setCatalogueLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Diagnostic report, computed server-side from the applicant's own records.
  useEffect(() => {
    if (!programmeId) {
      setReport(null);
      setReportError(null);
      setLoadingReport(false);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        setLoadingReport(true);
        setReportError(null);
        const res = await fetch(
          `/api/compatibility?programmeId=${encodeURIComponent(programmeId)}`,
          { credentials: "include", cache: "no-store" }
        );
        const body = (await res.json().catch(() => null)) as {
          success?: boolean;
          report?: CompatibilityReport;
          message?: string;
        } | null;
        if (!res.ok || !body?.success || !body.report) {
          throw new Error(body?.message ?? `Diagnostic request failed (${res.status}).`);
        }
        if (!cancelled) setReport(body.report);
      } catch (err: unknown) {
        if (!cancelled) {
          setReport(null);
          setReportError(err instanceof Error ? err.message : "Could not build the diagnostic report.");
        }
      } finally {
        if (!cancelled) setLoadingReport(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [programmeId, reportKey]);

  const retryReport = useCallback(() => setReportKey((value) => value + 1), []);

  return (
    <div className="space-y-space-lg">
      <div className="space-y-space-xs">
        <p className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">
          Academic Compatibility
        </p>
        <h1 className="font-headline-xl text-headline-xl tracking-tight text-on-surface">
          Compatibility Diagnostic Report
        </h1>
        <p className="max-w-3xl font-body-md text-body-md text-secondary">
          Compares explicit, structured requirements recorded for a programme against the
          education, language and experience records saved on your profile. Missing data is
          shown as missing — never as a failure — and no eligibility score is calculated.
        </p>
      </div>

      <section className="space-y-space-sm rounded-2xl bg-surface-container-lowest p-space-md shadow-sm" aria-labelledby="programme-select-heading">
        <h2 id="programme-select-heading" className="font-title-md text-title-md font-bold text-on-surface">
          Choose a programme
        </h2>
        {catalogueLoading ? (
          <p role="status" className="font-body-sm text-body-sm text-secondary">
            Loading catalogue…
          </p>
        ) : catalogueError ? (
          <div role="alert" className="space-y-2">
            <p className="font-body-sm text-body-sm text-on-error-container">{catalogueError}</p>
            <Link href="/programmes" className="font-label-md text-label-md font-semibold text-on-surface hover:text-primary">
              Browse programmes
            </Link>
          </div>
        ) : programmes.length === 0 ? (
          <p className="font-body-sm text-body-sm text-secondary">
            No programmes are available in the catalogue yet.
          </p>
        ) : (
          <label className="block max-w-xl space-y-1.5">
            <span className="font-label-sm text-label-sm font-semibold text-on-surface">Programme</span>
            <select
              value={programmeId}
              onChange={(event) => setProgrammeId(event.target.value)}
              className="w-full rounded-lg border border-surface-container-high bg-surface-container-lowest px-3 py-2.5 font-body-sm text-body-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              aria-describedby="programme-select-help"
            >
              <option value="">Select a programme…</option>
              {programmes.map((programme) => (
                <option key={programme.id} value={programme.id}>
                  {programme.acronym} — {programme.name}
                </option>
              ))}
            </select>
            <span id="programme-select-help" className="block font-label-sm text-label-sm text-secondary">
              Only programmes in the current catalogue can be checked. The catalogue is limited and requirements may be incomplete.
            </span>
          </label>
        )}
      </section>

      {!programmeId && !loadingReport && (
        <p className="rounded-2xl bg-surface-container-lowest p-space-md font-body-md text-body-md text-secondary shadow-sm">
          Select a programme above to see a requirement-by-requirement comparison with your
          saved profile information.
        </p>
      )}

      {loadingReport && (
        <div role="status" className="flex items-center justify-center rounded-2xl bg-surface-container-lowest p-8 shadow-sm">
          <span className="material-symbols-outlined text-2xl text-on-surface-variant" aria-hidden="true">hourglass_empty</span>
          <p className="ml-2 font-body-md text-body-md text-on-surface">Building your diagnostic report…</p>
        </div>
      )}

      {reportError && !loadingReport && (
        <div role="alert" className="space-y-space-sm rounded-2xl bg-surface-container-lowest p-space-md text-center shadow-sm">
          <span className="material-symbols-outlined text-2xl text-on-error-container" aria-hidden="true">error</span>
          <p className="font-body-md text-body-md text-on-surface">Could not build the diagnostic report</p>
          <p className="font-body-sm text-body-sm text-secondary">{reportError}</p>
          <button
            type="button"
            onClick={retryReport}
            className="rounded-full bg-primary-container px-5 py-2 font-label-md text-label-md font-bold text-on-primary-container"
          >
            Try again
          </button>
        </div>
      )}

      {report && !loadingReport && (
        <>
          <section className="space-y-space-sm rounded-2xl bg-surface-container-lowest p-space-md shadow-sm" aria-labelledby="report-overview-heading">
            <div className="flex flex-wrap items-start justify-between gap-space-sm">
              <div>
                <h2 id="report-overview-heading" className="font-headline-md text-headline-md tracking-tight text-on-surface">
                  {report.programme.acronym} — {report.programme.name}
                </h2>
                <p className="font-body-sm text-body-sm text-secondary">
                  {report.programme.verificationLabel}
                  {report.programme.lastCheckedAt ? ` · Last checked ${report.programme.lastCheckedAt}` : " · Last checked date not recorded"}
                </p>
              </div>
              <Link
                href={`/programmes/${encodeURIComponent(report.programme.id)}`}
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary-container px-space-md py-2 font-label-md text-label-md font-bold text-on-primary-container"
              >
                View programme details
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_forward</span>
              </Link>
            </div>

            <div className="flex flex-wrap gap-2" aria-label="Result summary">
              {(Object.keys(STATUS_LABELS) as CompatibilityStatus[])
                .filter((status) => report.statusCounts[status] > 0)
                .map((status) => (
                  <span
                    key={status}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-label-sm text-label-sm font-semibold ${statusStyles[status]}`}
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">{statusIcons[status]}</span>
                    {STATUS_LABELS[status]}: {report.statusCounts[status]}
                  </span>
                ))}
            </div>

            <p className="rounded-xl bg-surface-container-low p-3 font-body-sm text-body-sm text-secondary">
              {report.disclaimer}
            </p>

            {report.programme.sources.length > 0 && (
              <div className="space-y-1">
                <h3 className="font-label-sm text-label-sm font-semibold uppercase tracking-wider text-secondary">
                  Recorded sources
                </h3>
                <ul className="space-y-1">
                  {report.programme.sources.map((source, index) => (
                    <li key={`${source.url}-${index}`} className="font-body-sm text-body-sm">
                      <a href={source.url} target="_blank" rel="noreferrer" className="font-semibold text-primary hover:underline">
                        {source.title}
                      </a>{" "}
                      <span className="text-secondary">
                        ({source.origin}, checked {source.checkedAt})
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <section className="space-y-space-md" aria-labelledby="checks-heading">
            <h2 id="checks-heading" className="font-headline-md text-headline-md tracking-tight text-on-surface">
              Requirement-by-requirement breakdown
            </h2>
            <div className="space-y-space-md">
              {report.checks.map((check, index) => (
                <article
                  key={`${check.kind}-${index}`}
                  className="space-y-space-sm rounded-2xl bg-surface-container-lowest p-space-md shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-label-sm text-label-sm font-semibold ${statusStyles[check.status]}`}>
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">{statusIcons[check.status]}</span>
                      {STATUS_LABELS[check.status]}
                    </span>
                    <span className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">
                      {check.kind === "academic_result" ? "Academic result"
                        : check.kind === "english" ? "English proficiency"
                        : check.kind === "experience" ? "Experience"
                        : "Recorded requirement"}
                    </span>
                  </div>
                  <blockquote className="font-body-md text-body-md font-semibold text-on-surface">
                    “{check.requirement}”
                  </blockquote>
                  <p className="font-body-sm text-body-sm text-secondary">{check.explanation}</p>
                  {check.evidence.length > 0 && (
                    <div className="rounded-xl bg-surface-container-low p-3">
                      <p className="font-label-sm text-label-sm font-semibold uppercase tracking-wider text-secondary">
                        Your saved evidence
                      </p>
                      <ul className="mt-1 list-inside list-disc space-y-0.5 font-body-sm text-body-sm text-on-surface">
                        {check.evidence.map((item, itemIndex) => (
                          <li key={`${item}-${itemIndex}`}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {check.missingInfoHref && (
                    <Link
                      href={check.missingInfoHref}
                      className="inline-flex items-center gap-1 font-label-md text-label-md font-semibold text-on-surface hover:text-primary focus-visible:underline"
                    >
                      Add the missing information
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_forward</span>
                    </Link>
                  )}
                </article>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
