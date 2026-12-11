"use client";

import { useCallback, useEffect, useState } from "react";
import { listEducation, type EducationRecordDTO } from "@/lib/applicant-client";
import SectionPageHeader from "@/components/profile/section-page-header";
import { EducationManager } from "@/components/onboarding/education-manager";

export default function EducationPage() {
  const [items, setItems] = useState<EducationRecordDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const retry = useCallback(() => setReloadKey((value) => value + 1), []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setError(null);
        const data = await listEducation();
        if (!cancelled) setItems(data);
      } catch (err: unknown) {
        if (!cancelled)
          setError(
            err instanceof Error ? err.message : "Failed to load education records."
          );
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col bg-surface-container-low text-on-surface">
        <div className="flex-1 flex items-center justify-center">
          <div className="rounded-lg border border-surface-container-high bg-white p-8 shadow-sm sm:p-8 text-center">
            <span className="material-symbols-outlined text-2xl text-on-surface-variant">hourglass_empty</span>
            <p className="mt-2 font-body-md text-body-sm text-on-surface">Loading education records…</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen flex-col bg-surface-container-low text-on-surface">
        <div className="flex-1 flex items-center justify-center">
          <div className="rounded-lg border border-surface-container-high bg-white p-8 shadow-sm sm:p-8 text-center">
            <span className="material-symbols-outlined text-2xl text-on-error-container">error</span>
            <h1 className="mt-2 font-title-md text-title-md font-bold text-on-surface">Failed to load education</h1>
            <p className="mt-1 font-body-sm text-body-sm text-[#6b6a63]">{error}</p>
            <button
              type="button"
              onClick={retry}
              className="mt-4 rounded-full bg-primary-container px-5 py-2 font-label-md text-label-md font-bold text-on-primary-container"
            >
              Try again
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-space-md">
      <SectionPageHeader label="Education records" description="Add degrees and qualifications. Local credits and ECTS are stored separately — no conversion is performed." />
      <EducationManager initialData={items} onSave={() => Promise.resolve()} />
    </div>
  );
}
