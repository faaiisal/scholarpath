"use client";

import { useEffect, useState } from "react";

interface FormCardProps {
  children: React.ReactNode;
  loading?: boolean;
  error?: string | null;
  success?: string | null;
}

export function FormCard({
  children,
  loading = false,
  error = null,
  success = null,
}: FormCardProps) {
  const [dismissedError, setDismissedError] = useState(false);
  const [dismissedSuccess, setDismissedSuccess] = useState(false);

  // A new message must be visible even if a previous one was dismissed.
  useEffect(() => {
    setDismissedError(false);
  }, [error]);
  useEffect(() => {
    setDismissedSuccess(false);
  }, [success]);

  return (
    <section className="rounded-xl border border-surface-container-high bg-white p-6 shadow-sm space-y-4">
      {error && !dismissedError && (
        <div
          role="alert"
          className="rounded-lg bg-error-container px-3 py-2 font-body-sm text-body-sm text-on-error-container flex items-center gap-2"
        >
          <span className="material-symbols-outlined text-xs">error</span>
          {error}
          <button
            type="button"
            className="ml-auto text-[10px] text-on-error-container hover:opacity-80"
            onClick={() => setDismissedError(true)}
          >
            Dismiss
          </button>
        </div>
      )}
      {success && !dismissedSuccess && (
        <div
          role="status"
          className="rounded-lg bg-success-container px-3 py-2 font-body-sm text-body-sm text-on-success-container flex items-center gap-2"
        >
          <span className="material-symbols-outlined text-xs">check_circle</span>
          {success}
          <button
            type="button"
            className="ml-auto text-[10px] text-on-success-container hover:opacity-80"
            onClick={() => setDismissedSuccess(true)}
          >
            Dismiss
          </button>
        </div>
      )}
      {loading && (
        <div className="flex justify-center py-4">
          <button
            type="button"
            disabled
            className="rounded-lg bg-primary-container px-6 py-3 font-title-md text-title-md font-bold text-on-surface opacity-60 cursor-not-allowed"
          >
            Saving…
          </button>
        </div>
      )}
      {children}
    </section>
  );
}
