"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { ShortlistItemDTO } from "@/lib/applicant-client";

// Load the applicant client only in the browser, at call time. This avoids a
// module-load dependency on NEXT_PUBLIC_API_URL during server rendering/tests.
async function client() {
  return import("@/lib/applicant-client");
}

export default function ShortlistButton({ programmeId }: { programmeId: string }) {
  const [item, setItem] = useState<ShortlistItemDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadFailed(false);
    setError(null);
    try {
      const api = await client();
      const items = await api.listShortlist();
      if (!mounted.current) return;
      setItem(items.find((i) => i.targetType === "programme" && i.targetId === programmeId) ?? null);
    } catch {
      if (!mounted.current) return;
      setLoadFailed(true);
      setError("Could not check your saved programmes. Please retry.");
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, [programmeId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function toggle() {
    // Unknown saved state or an in-flight write must never trigger another request.
    if (loading || loadFailed || pending) return;
    setPending(true);
    setError(null);
    try {
      const api = await client();
      if (item) {
        await api.deleteShortlistItem(item.id);
        if (mounted.current) setItem(null);
      } else {
        const created = await api.createShortlistItem({ targetType: "programme", targetId: programmeId });
        if (mounted.current) setItem(created);
      }
    } catch {
      if (mounted.current) setError("Could not update your shortlist. Please try again.");
    } finally {
      if (mounted.current) setPending(false);
    }
  }

  const known = !loading && !loadFailed;
  const label = loading
    ? "Checking shortlist…"
    : loadFailed
      ? "Shortlist status unavailable"
      : item
        ? "Saved to shortlist"
        : "Save to shortlist";

  return (
    <div>
      <button
        type="button"
        onClick={() => void toggle()}
        disabled={loading || loadFailed || pending}
        aria-pressed={known ? Boolean(item) : undefined}
        className="inline-flex items-center gap-2 rounded-full bg-primary-container px-space-md py-2.5 font-label-md text-label-md font-bold text-on-primary-container disabled:opacity-60"
      >
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
          {loading ? "progress_activity" : item ? "bookmark" : "bookmark_border"}
        </span>
        {label}
      </button>
      {error && (
        <div role="alert" className="mt-1 space-y-1">
          <p className="font-label-sm text-label-sm text-on-error-container">{error}</p>
          {loadFailed && (
            <button
              type="button"
              onClick={() => void load()}
              disabled={loading}
              className="rounded-full bg-surface-container-high px-3 py-1 font-label-sm text-label-sm font-semibold text-on-surface disabled:opacity-60"
            >
              Retry checking shortlist
            </button>
          )}
        </div>
      )}
    </div>
  );
}
