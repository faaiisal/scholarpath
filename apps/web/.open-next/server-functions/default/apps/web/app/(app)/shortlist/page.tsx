"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { listShortlist, deleteShortlistItem, type ShortlistItemDTO } from "@/lib/applicant-client";

export default function ShortlistPage() {
  const [items, setItems] = useState<ShortlistItemDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await listShortlist();
        if (!cancelled) setItems(data);
      } catch (err: unknown) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load shortlist.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const remove = async (id: string) => {
    await deleteShortlistItem(id);
    setItems((current) => current.filter((item) => item.id !== id));
  };

  if (loading) return <p className="font-body-md text-body-md text-secondary">Loading shortlist…</p>;
  if (error) return <p role="alert" className="font-body-md text-body-md text-on-error-container">{error}</p>;

  return (
    <div className="space-y-space-lg">
      <div>
        <h1 className="font-headline-lg text-headline-lg font-bold text-on-surface">My Shortlist</h1>
        <p className="font-body-sm text-body-sm text-secondary">Scholarships and programmes you saved.</p>
      </div>
      {items.length === 0 ? (
        <div className="rounded-2xl bg-surface-container-lowest p-space-md shadow-sm">
          <p className="font-body-md text-body-md text-on-surface">No saved scholarships yet.</p>
          <Link href="/programmes" className="mt-3 inline-flex rounded-full bg-primary-container px-4 py-2 font-label-md text-label-md font-bold text-on-primary-container">Explore programmes</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div key={item.id} className="flex items-center justify-between rounded-xl bg-surface-container-lowest p-4 shadow-sm">
              <div>
                <p className="font-title-md text-title-md font-bold text-on-surface">{item.targetId}</p>
                <p className="font-label-sm text-label-sm text-secondary">{item.targetType} · saved {new Date(item.createdAt).toLocaleDateString()}</p>
              </div>
              <div className="flex gap-3">
                {item.targetType === "programme" && (
                  <Link href={`/programmes/${encodeURIComponent(item.targetId)}`} className="text-[10px] font-bold uppercase text-primary">View</Link>
                )}
                <button type="button" onClick={() => remove(item.id)} className="text-[10px] font-bold uppercase text-[#b85e00]">Remove</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
