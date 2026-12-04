"use client";

import { useEffect, useState } from "react";
import { listAchievements, type AchievementRecordDTO } from "@/lib/applicant-client";
import { AchievementManager } from "@/components/onboarding/achievement-manager";

export default function AchievementsPage() {
  const [items, setItems] = useState<AchievementRecordDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await listAchievements();
        if (!cancelled) setItems(data);
      } catch (err: unknown) {
        if (!cancelled)
          setError(
            err instanceof Error ? err.message : "Failed to load achievement records."
          );
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col bg-surface-container-low text-on-surface">
        <div className="flex-1 flex items-center justify-center">
          <div className="rounded-lg border border-surface-container-high bg-white p-8 shadow-sm sm:p-8 text-center">
            <span className="material-symbols-outlined text-2xl text-on-surface-variant">hourglass_empty</span>
            <p className="mt-2 font-body-md text-body-sm text-on-surface">Loading achievements…</p>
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
            <h1 className="mt-2 font-title-md text-title-md font-bold text-on-surface">Failed to load achievements</h1>
            <p className="mt-1 font-body-sm text-body-sm text-[#6b6a63]">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  return <AchievementManager initialData={items} onSave={() => Promise.resolve()} />;
}
