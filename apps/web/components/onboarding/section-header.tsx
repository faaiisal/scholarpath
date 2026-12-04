"use client";

import Link from "next/link";

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  status?: "not_started" | "in_progress" | "completed";
  href?: string;
  actionLabel?: string;
}

const statusConfig: Record<string, { label: string; color: string }> = {
  not_started: { label: "Not started", color: "text-[#6b6a63]" },
  in_progress: { label: "In progress", color: "text-[#6c5e00]" },
  completed: { label: "Completed", color: "text-[#1a7e00]" },
};

export function SectionHeader({
  title,
  subtitle,
  status,
  href,
  actionLabel = "Edit",
}: SectionHeaderProps) {
  const statusConfigItem = status ? statusConfig[status] : undefined;

  return (
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
      <div>
        <h2 className="font-title-md text-title-md font-bold">{title}</h2>
        {subtitle && <p className="font-body-sm text-body-sm text-[#6b6a63]">{subtitle}</p>}
        {status && statusConfigItem && (
          <span className={`mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${statusConfigItem.color} bg-surface-container-low`}>
            {statusConfigItem.label}
          </span>
        )}
      </div>
      {href && actionLabel && (
        <Link
          href={href}
          className="rounded-lg bg-primary-container px-3 py-1.5 text-[10px] font-bold text-on-surface transition-all hover:bg-[#e8ce09]"
        >
          {actionLabel}
        </Link>
      )}
    </div>
  );
}
