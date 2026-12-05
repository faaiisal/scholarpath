"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { listApplications, type ApplicationDTO } from "@/lib/applicant-client";

export default function ApplicationsPage() {
  const [items, setItems] = useState<ApplicationDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await listApplications();
        if (!cancelled) setItems(data);
      } catch (err: unknown) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load applications.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) return <p className="font-body-md text-body-md text-secondary">Loading applications…</p>;
  if (error) return <p role="alert" className="font-body-md text-body-md text-on-error-container">{error}</p>;

  return (
    <div className="space-y-space-lg">
      <div>
        <h1 className="font-headline-lg text-headline-lg font-bold text-on-surface">My Applications</h1>
        <p className="font-body-sm text-body-sm text-secondary">Your saved application records.</p>
      </div>
      {items.length === 0 ? (
        <div className="rounded-2xl bg-surface-container-lowest p-space-md shadow-sm">
          <p className="font-body-md text-body-md text-on-surface">No applications recorded yet.</p>
          <p className="mt-1 font-body-sm text-body-sm text-secondary">Applications are created when you start tracking a scholarship.</p>
          <Link href="/programmes" className="mt-3 inline-flex rounded-full bg-primary-container px-4 py-2 font-label-md text-label-md font-bold text-on-primary-container">Explore programmes</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div key={item.id} className="rounded-xl bg-surface-container-lowest p-4 shadow-sm">
              <p className="font-title-md text-title-md font-bold text-on-surface">{item.schemeId}</p>
              <p className="font-body-sm text-body-sm text-secondary">{item.programmeId ?? "No programme linked"}</p>
              <p className="mt-1 font-label-sm text-label-sm text-tertiary">{item.applicationStatus}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
