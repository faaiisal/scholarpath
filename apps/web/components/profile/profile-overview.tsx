"use client";

import Link from "next/link";

import { ProfileForm, type ProfileFormData } from "@/components/onboarding/profile-form";
import type { ApplicantProfileDTO } from "@/lib/applicant-client";
import type { ProfileCompletion, ProfileSection } from "@/lib/profile-completion";

const sectionIcons: Record<string, string> = {
  profile: "person",
  education: "workspace_premium",
  languages: "record_voice_over",
  experience: "work_history",
  achievements: "military_tech",
  references: "groups",
};

const statusStyles: Record<string, string> = {
  completed: "bg-success-container text-on-success-container",
  in_progress: "bg-primary-container/30 text-on-primary-container",
  not_started: "bg-surface-container-high text-secondary",
};

const statusLabels: Record<string, string> = {
  completed: "Completed",
  in_progress: "In progress",
  not_started: "Not started",
};

function CompletionRing({ percent }: { percent: number }) {
  return (
    <div
      role="img"
      aria-label={`Profile completion ${percent} percent`}
      className="relative flex size-24 shrink-0 items-center justify-center"
    >
      <svg className="size-24 -rotate-90" viewBox="0 0 36 36" aria-hidden="true">
        <path
          className="stroke-surface-container-highest"
          d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
          fill="none"
          strokeWidth="3.5"
        />
        <path
          className="stroke-primary"
          d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
          fill="none"
          strokeDasharray={`${percent}, 100`}
          strokeLinecap="round"
          strokeWidth="3.5"
        />
      </svg>
      <span className="absolute font-headline-lg text-headline-lg font-bold text-on-surface">{percent}%</span>
    </div>
  );
}

function SectionCard({ section }: { section: ProfileSection }) {
  return (
    <article className="flex flex-col justify-between gap-space-sm rounded-2xl bg-surface-container-lowest p-space-md shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <span className="flex size-9 items-center justify-center rounded-xl bg-primary-container/20 text-on-primary-container">
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            {sectionIcons[section.key] ?? "description"}
          </span>
        </span>
        <span className={`rounded-full px-2 py-0.5 font-label-sm text-label-sm font-semibold ${statusStyles[section.status] ?? statusStyles.not_started}`}>
          {statusLabels[section.status] ?? "Not started"}
        </span>
      </div>
      <div className="space-y-1">
        <h3 className="font-title-md text-title-md font-bold text-on-surface">{section.label}</h3>
        <p className="font-body-sm text-body-sm text-secondary">
          {section.status === "completed"
            ? "Saved information is available. You can still edit it at any time."
            : section.missing[0] ?? "Add information to complete this section."}
        </p>
      </div>
      <Link
        href={section.href}
        className="inline-flex items-center gap-1 self-start font-label-md text-label-md font-semibold text-on-surface hover:text-primary focus-visible:underline"
      >
        {section.status === "not_started" ? "Start section" : "Edit section"}
        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_forward</span>
      </Link>
    </article>
  );
}

export default function ProfileOverview({
  profile,
  completion,
  accountEmail,
  onSave,
}: {
  profile: ApplicantProfileDTO | null;
  completion: ProfileCompletion;
  accountEmail: string | null;
  onSave: (data: ProfileFormData) => Promise<void>;
}) {
  const lastSaved = profile?.updatedAt
    ? new Date(profile.updatedAt).toLocaleString()
    : "Not saved yet";

  return (
    <div className="space-y-space-lg">
      <section className="relative overflow-hidden rounded-2xl bg-surface-container-lowest p-space-lg shadow-sm">
        <div className="pointer-events-none absolute -right-16 -top-16 size-72 rounded-full bg-primary-container/20 blur-3xl" />
        <div className="relative z-10 flex flex-col gap-space-md sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-2xl space-y-space-xs">
            <p className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">
              My Academic Profile · Profile &amp; Credentials
            </p>
            <h1 className="font-headline-xl text-headline-xl tracking-tight text-on-surface">
              Complete Your Applicant Profile
            </h1>
            <p className="font-body-md text-body-md text-secondary">
              Add personal details, academic history, language results, experience and
              references. Each section saves independently — progress is based on saved
              information, not on opening a page.
            </p>
            <div className="flex flex-wrap items-center gap-x-space-md gap-y-1 font-label-sm text-label-sm text-secondary">
              {accountEmail && <span>Account: {accountEmail}</span>}
              <span>Last saved: {lastSaved}</span>
            </div>
          </div>
          <div className="flex items-center gap-space-md">
            <CompletionRing percent={completion.percent} />
            <div>
              <p className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">Overall</p>
              <p className="font-title-lg text-title-lg font-bold text-on-surface">
                {completion.completedCount} of {completion.total} sections
              </p>
              <p className="font-body-sm text-body-sm text-secondary">Dossier health</p>
            </div>
          </div>
        </div>
      </section>

      <nav aria-label="Profile setup sections" className="flex flex-wrap gap-2">
        {completion.sections.map((section) => (
          <Link
            key={section.key}
            href={section.href}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-label-sm text-label-sm font-semibold ${statusStyles[section.status] ?? statusStyles.not_started}`}
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              {section.status === "completed" ? "check_circle" : "radio_button_unchecked"}
            </span>
            {section.label}
          </Link>
        ))}
      </nav>

      <section className="space-y-space-md" aria-labelledby="profile-sections-heading">
        <div>
          <h2 id="profile-sections-heading" className="font-headline-md text-headline-md tracking-tight text-on-surface">
            Profile sections
          </h2>
          <p className="font-body-sm text-body-sm text-secondary">
            Missing information is shown for sections that need attention. Nothing is marked
            complete until information is saved.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-gutter sm:grid-cols-2 xl:grid-cols-3">
          {completion.sections.map((section) => (
            <SectionCard key={section.key} section={section} />
          ))}
        </div>
      </section>

      <section className="space-y-space-md" aria-labelledby="personal-info-heading">
        <div>
          <h2 id="personal-info-heading" className="font-headline-md text-headline-md tracking-tight text-on-surface">
            Personal Information &amp; Passport Details
          </h2>
          <p className="font-body-sm text-body-sm text-secondary">
            Use your legal name exactly as it appears on your official documents. Passport
            details are optional and only stored on your own applicant record.
          </p>
        </div>
        <ProfileForm initialData={profile} onSave={onSave} />
      </section>
    </div>
  );
}
