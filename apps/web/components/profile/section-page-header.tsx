"use client";

import Link from "next/link";

export default function SectionPageHeader({
  label,
  description,
}: {
  label: string;
  description: string;
}) {
  return (
    <div className="space-y-1">
      <Link
        href="/profile"
        className="inline-flex items-center gap-1 font-label-sm text-label-sm font-semibold text-secondary hover:text-on-surface focus-visible:underline"
      >
        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_back</span>
        Profile overview
      </Link>
      <p className="font-body-sm text-body-sm text-secondary">{description}</p>
      <span className="sr-only">Current section: {label}</span>
    </div>
  );
}
