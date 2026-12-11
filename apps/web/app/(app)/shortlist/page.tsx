"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  createApplication,
  deleteShortlistItem,
  listShortlist,
  type ShortlistItemDTO,
} from "@/lib/applicant-client";
import type { PublicProgramme } from "@/lib/public-programme";

export default function ShortlistPage() {
  const router = useRouter();
  const [items, setItems] = useState<ShortlistItemDTO[]>([]);
  const [programmes, setProgrammes] = useState<PublicProgramme[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const retry = useCallback(() => setReloadKey((v) => v + 1), []);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const [saved, res] = await Promise.all([
          listShortlist(),
          fetch("/api/programmes", { credentials: "include" }).catch(() => null),
        ]);
        if (cancelled) return;
        setItems(saved);
        if (res?.ok) {
          const data = (await res.json()) as PublicProgramme[];
          setProgrammes(Array.isArray(data) ? data : []);
        }
      } catch (err: unknown) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load shortlist.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const programmeFor = (item: ShortlistItemDTO) =>
    programmes.find((p) => p.id === item.targetId);

  async function handleStartApplication(item: ShortlistItemDTO) {
    setBusyId(item.id);
    setFeedback(null);
    try {
      await createApplication(
        item.targetType === "programme"
          ? { schemeId: item.targetId, programmeId: item.targetId }
          : { schemeId: item.targetId }
      );
      router.push("/applications");
    } catch (err: unknown) {
      // Duplicate prevention is server-side; send the applicant to the tracker.
      const message = err instanceof Error ? err.message : "";
      if (/already exists/i.test(message)) {
        router.push("/applications");
        return;
      }
      setFeedback(message || "Could not start the application.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleRemove(id: string) {
    setBusyId(id);
    try {
      await deleteShortlistItem(id);
      setItems((prev) => prev.filter((i) => i.id !== id));
    } catch (err: unknown) {
      setFeedback(err instanceof Error ? err.message : "Could not remove from shortlist.");
    } finally {
      setBusyId(null);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div role="status" className="rounded-2xl bg-surface-container-lowest p-8 text-center shadow-sm">
          <span className="material-symbols-outlined text-2xl text-on-surface-variant" aria-hidden="true">hourglass_empty</span>
          <p className="mt-2 font-body-md text-body-md text-on-surface">Loading your shortlist…</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div role="alert" className="rounded-2xl bg-surface-container-lowest p-8 text-center shadow-sm">
          <span className="material-symbols-outlined text-2xl text-on-error-container" aria-hidden="true">error</span>
          <h1 className="mt-2 font-headline-md text-headline-md font-bold text-on-surface">Could not load shortlist</h1>
          <p className="mt-1 font-body-sm text-body-sm text-secondary">{error}</p>
          <button type="button" onClick={retry} className="mt-4 rounded-full bg-primary-container px-5 py-2 font-label-md text-label-md font-bold text-on-primary-container">
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-space-lg">
      <div className="space-y-space-xs">
        <p className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">My Shortlist</p>
        <h1 className="font-headline-xl text-headline-xl tracking-tight text-on-surface">Saved Programmes</h1>
        <p className="max-w-3xl font-body-md text-body-md text-secondary">
          Programmes you bookmarked while exploring. Starting an application is a separate,
          deliberate step — shortlisting alone never creates one.
        </p>
      </div>

      {feedback && (
        <p role="status" className="rounded-xl bg-surface-container-high px-3 py-2 font-body-sm text-body-sm text-on-surface">
          {feedback}
        </p>
      )}

      {items.length === 0 ? (
        <div className="rounded-2xl bg-surface-container-lowest p-space-lg text-center shadow-sm">
          <span className="material-symbols-outlined text-3xl text-secondary" aria-hidden="true">bookmark_border</span>
          <p className="mt-2 font-body-md text-body-md text-on-surface">No saved programmes yet.</p>
          <p className="mt-1 font-body-sm text-body-sm text-secondary">
            Use the bookmark on any programme card in Explore to save it here.
          </p>
          <Link href="/programmes" className="mt-3 inline-flex rounded-full bg-primary-container px-4 py-2 font-label-md text-label-md font-bold text-on-primary-container">
            Explore programmes
          </Link>
        </div>
      ) : (
        <div className="space-y-space-md">
          {items.map((item) => {
            const programme = programmeFor(item);
            return (
              <article key={item.id} className="rounded-2xl bg-surface-container-lowest p-space-md shadow-sm">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1">
                    <span className="inline-flex items-center gap-1 rounded-full bg-surface-container-high px-2 py-0.5 font-label-sm text-label-sm text-secondary">
                      <span className="material-symbols-outlined text-[14px]" aria-hidden="true">bookmark</span>
                      {item.targetType === "programme" ? "Programme" : "Scheme"}
                      {programme ? ` · ${programme.acronym}` : ""}
                    </span>
                    <h2 className="font-headline-md text-headline-md font-bold text-on-surface">
                      {programme?.name ?? item.targetId}
                    </h2>
                    <p className="font-body-sm text-body-sm text-secondary">
                      Saved {new Date(item.createdAt).toLocaleDateString()}
                      {programme ? ` · Intake ${programme.intakeYear}` : ""}
                      {programme?.applicationDeadline
                        ? ` · Deadline ${new Date(programme.applicationDeadline).toLocaleDateString()}`
                        : ""}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {item.targetType === "programme" && (
                      <Link
                        href={`/programmes/${encodeURIComponent(item.targetId)}`}
                        className="rounded-full bg-surface-container-high px-4 py-2 font-label-md text-label-md font-semibold text-on-surface"
                      >
                        View details
                      </Link>
                    )}
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => void handleStartApplication(item)}
                      className="rounded-full bg-primary-container px-4 py-2 font-label-md text-label-md font-bold text-on-primary-container disabled:opacity-60"
                    >
                      {busyId === item.id ? "Starting…" : "Start application"}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => void handleRemove(item.id)}
                      aria-label={`Remove ${programme?.name ?? item.targetId} from shortlist`}
                      className="font-label-md text-label-md font-semibold text-error disabled:opacity-60"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
