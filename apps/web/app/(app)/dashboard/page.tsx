"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  getProfile,
  listEducation,
  listLanguages,
  listExperience,
  listAchievements,
  listReferences,
  listShortlist,
  listApplications,
  listApplicationEvents,
  type ApplicantProfileDTO,
  type EducationRecordDTO,
  type LanguageRecordDTO,
  type ExperienceRecordDTO,
  type AchievementRecordDTO,
  type ReferenceRecordDTO,
  type ShortlistItemDTO,
  type ApplicationDTO,
  type ApplicationEventDTO,
} from "@/lib/applicant-client";

interface SectionProgress {
  key: string;
  label: string;
  href: string;
  status: "not_started" | "in_progress" | "completed";
}

function daysUntil(value?: string): number | null {
  if (!value) return null;
  const target = new Date(value).getTime();
  if (Number.isNaN(target)) return null;
  return Math.ceil((target - Date.now()) / 86_400_000);
}

function StatCard({
  icon,
  value,
  title,
  caption,
  tone = "default",
}: {
  icon: string;
  value: string;
  title: string;
  caption: string;
  tone?: "default" | "primary" | "tertiary" | "error";
}) {
  const iconTone =
    tone === "primary"
      ? "bg-primary-container/30 text-on-primary-container"
      : tone === "tertiary"
        ? "bg-tertiary-container/30 text-on-tertiary-container"
        : tone === "error"
          ? "bg-error-container text-on-error-container"
          : "bg-surface-container-high text-on-surface";

  return (
    <section className="flex min-h-[148px] flex-col justify-between rounded-2xl bg-surface-container-lowest p-space-md shadow-sm transition-all hover:shadow-md">
      <div className="mb-space-sm flex items-center justify-between">
        <div className={`flex size-10 items-center justify-center rounded-xl ${iconTone}`}>
          <span className="material-symbols-outlined text-[22px]" aria-hidden="true">{icon}</span>
        </div>
      </div>
      <div>
        <p className="font-headline-xl text-headline-xl font-bold tracking-tight text-on-surface">{value}</p>
        <p className="mt-0.5 font-title-md text-title-md text-on-surface">{title}</p>
        <p className="mt-1 font-body-sm text-body-sm text-secondary">{caption}</p>
      </div>
    </section>
  );
}

export default function DashboardPage() {
  const [profile, setProfile] = useState<ApplicantProfileDTO | null>(null);
  const [education, setEducation] = useState<EducationRecordDTO[]>([]);
  const [languages, setLanguages] = useState<LanguageRecordDTO[]>([]);
  const [experience, setExperience] = useState<ExperienceRecordDTO[]>([]);
  const [achievements, setAchievements] = useState<AchievementRecordDTO[]>([]);
  const [references, setReferences] = useState<ReferenceRecordDTO[]>([]);
  const [shortlist, setShortlist] = useState<ShortlistItemDTO[]>([]);
  const [applications, setApplications] = useState<ApplicationDTO[]>([]);
  const [events, setEvents] = useState<ApplicationEventDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const [p, e, l, ex, ach, ref, saved, apps] = await Promise.all([
          getProfile(),
          listEducation(),
          listLanguages(),
          listExperience(),
          listAchievements(),
          listReferences(),
          listShortlist(),
          listApplications(),
        ]);
        if (cancelled) return;
        setProfile(p);
        setEducation(e);
        setLanguages(l);
        setExperience(ex);
        setAchievements(ach);
        setReferences(ref);
        setShortlist(saved);
        setApplications(apps);

        const eventLists = await Promise.all(
          apps.slice(0, 8).map((application) => listApplicationEvents(application.id))
        );
        if (!cancelled) {
          setEvents(
            eventLists
              .flat()
              .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
              .slice(0, 6)
          );
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load dashboard data.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const retry = useCallback(() => setReloadKey((v) => v + 1), []);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="rounded-2xl bg-surface-container-lowest p-8 text-center shadow-sm">
          <span className="material-symbols-outlined text-2xl text-on-surface-variant" aria-hidden="true">hourglass_empty</span>
          <p className="mt-2 font-body-md text-body-md text-on-surface">Loading your dashboard…</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div role="alert" className="rounded-2xl bg-surface-container-lowest p-8 text-center shadow-sm">
          <span className="material-symbols-outlined text-2xl text-on-error-container" aria-hidden="true">error</span>
          <h1 className="mt-2 font-headline-md text-headline-md font-bold text-on-surface">Could not load your dashboard</h1>
          <p className="mt-1 font-body-sm text-body-sm text-secondary">{error}</p>
          <button type="button" onClick={retry} className="mt-4 rounded-full bg-primary-container px-5 py-2 font-label-md text-label-md font-bold text-on-primary-container">
            Try again
          </button>
        </div>
      </div>
    );
  }

  // Same six-section calculation as before — do not change.
  const profileComplete =
    profile?.profileStatus === "completed" ||
    Boolean(profile?.fullLegalName && profile?.countryOfResidence && profile?.intendedFieldOfStudy);

  const sections: SectionProgress[] = [
    { key: "profile", label: "Personal information", href: "/profile", status: profileComplete ? "completed" : profile ? "in_progress" : "not_started" },
    { key: "education", label: "Education", href: "/education", status: education.length > 0 ? "completed" : "not_started" },
    { key: "languages", label: "Languages", href: "/languages", status: languages.length > 0 ? "completed" : "not_started" },
    { key: "experience", label: "Experience", href: "/experience", status: experience.length > 0 ? "completed" : "not_started" },
    { key: "achievements", label: "Achievements", href: "/achievements", status: achievements.length > 0 ? "completed" : "not_started" },
    { key: "references", label: "References", href: "/references", status: references.length > 0 ? "completed" : "not_started" },
  ];

  const completedCount = sections.filter((s) => s.status === "completed").length;
  const profilePercent = Math.round((completedCount / sections.length) * 100);
  const displayName = profile?.fullLegalName?.split(" ")[0] ?? "Applicant";
  const imminentDeadlines = applications.filter((app) => {
    const days = daysUntil(app.personalDeadlineOverride);
    return days !== null && days >= 0 && days <= 30;
  }).length;

  const deadlineList = applications
    .filter((app) => daysUntil(app.personalDeadlineOverride) !== null)
    .sort((a, b) =>
      (daysUntil(a.personalDeadlineOverride) ?? 0) - (daysUntil(b.personalDeadlineOverride) ?? 0)
    );

  return (
    <div className="space-y-space-lg">
      {/* Welcome + dossier card */}
      <section className="relative overflow-hidden rounded-2xl bg-surface-container-lowest p-space-lg shadow-sm">
        <div className="pointer-events-none absolute -right-16 -top-16 size-80 rounded-full bg-primary-container/20 blur-3xl" />
        <div className="relative z-10 flex flex-col gap-space-md lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-space-xs">
            <div className="inline-flex items-center gap-2 rounded-full bg-surface-container-high px-3 py-1 font-label-sm text-label-sm text-on-surface">
              <span>Target Intake: 2027–2028 Scholarship Cycle</span>
              <span className="size-1.5 rounded-full bg-tertiary" />
              <span className="font-semibold text-tertiary">Active Planning</span>
            </div>
            <h1 className="font-headline-xl text-headline-xl tracking-tight text-on-surface">
              Welcome back, {displayName}!
            </h1>
            <p className="font-body-lg text-body-lg text-secondary">
              Continue building your applicant profile. Your saved information is used for scholarship preparation — no compatibility decisions are made here.
            </p>
          </div>
          <div className="flex flex-col gap-space-md rounded-xl bg-surface-container-low p-space-md sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <div className="relative flex size-12 shrink-0 items-center justify-center">
                <svg className="-rotate-90 size-12" viewBox="0 0 36 36" aria-hidden="true">
                  <path className="stroke-surface-container-highest" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" strokeWidth="3.5" />
                  <path className="stroke-tertiary" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" strokeDasharray={`${profilePercent}, 100`} strokeLinecap="round" strokeWidth="3.5" />
                </svg>
                <span className="absolute font-label-md text-label-md font-bold text-on-surface">{profilePercent}%</span>
              </div>
              <div>
                <p className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">Profile Match</p>
                <Link href="/languages" className="inline-flex items-center gap-1 font-title-md text-title-md text-on-surface hover:text-primary">
                  <span>Complete English Proficiency</span>
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_forward</span>
                </Link>
              </div>
            </div>
            <Link href="/profile" className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-inverse-surface px-space-md py-2.5 font-label-md text-label-md text-inverse-on-surface shadow-sm hover:bg-black sm:w-auto">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">download</span>
              <span>Export Dossier</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Bento metric summary — all values from real APIs */}
      <section className="grid grid-cols-1 gap-gutter sm:grid-cols-2 lg:grid-cols-4" aria-label="Applicant summary">
        <StatCard icon="bookmark" value={String(shortlist.length)} title="Saved Scholarships" caption="Programmes you bookmarked" tone="primary" />
        <StatCard icon="verified_user" value="—" title="Scholarships Found" caption="Verified catalogue not loaded yet" tone="tertiary" />
        <StatCard icon="pending_actions" value={String(applications.length)} title="In Application Pipeline" caption="Your saved application records" />
        <StatCard icon="alarm" value={String(imminentDeadlines)} title="Imminent Deadlines" caption="Within the next 30 days" tone="error" />
      </section>

      {/* Two-column workspace */}
      <div className="grid grid-cols-1 items-start gap-gutter-desktop lg:grid-cols-12">
        <div className="space-y-space-lg lg:col-span-8">
          {/* Saved scholarships */}
          <section className="space-y-space-md">
            <div className="flex flex-col gap-space-sm sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-headline-lg text-headline-lg tracking-tight text-on-surface">Saved Scholarships</h2>
                <p className="font-body-sm text-body-sm text-secondary">Programmes you added to your shortlist.</p>
              </div>
              <Link href="/shortlist" className="inline-flex shrink-0 items-center gap-1 font-label-md text-label-md font-semibold text-on-surface hover:text-primary">
                <span>Manage shortlist</span>
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_forward</span>
              </Link>
            </div>
            {shortlist.length === 0 ? (
              <div className="rounded-2xl bg-surface-container-lowest p-space-md shadow-sm">
                <p className="font-body-md text-body-md text-on-surface">No saved scholarships yet.</p>
                <p className="mt-1 font-body-sm text-body-sm text-secondary">Explore the programme catalogue and bookmark a programme to see it here.</p>
                <Link href="/programmes" className="mt-3 inline-flex rounded-full bg-primary-container px-4 py-2 font-label-md text-label-md font-bold text-on-primary-container">Explore programmes</Link>
              </div>
            ) : (
              <div className="space-y-space-md">
                {shortlist.map((item) => (
                  <article key={item.id} className="rounded-2xl bg-surface-container-lowest p-space-md shadow-sm transition-all hover:shadow-md">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div className="space-y-1">
                        <span className="inline-flex items-center gap-1 rounded-full bg-surface-container-high px-2 py-0.5 font-label-sm text-label-sm text-secondary">
                          <span className="material-symbols-outlined text-[14px]" aria-hidden="true">bookmark</span>
                          {item.targetType === "programme" ? "Programme" : "Scheme"}
                        </span>
                        <h3 className="font-headline-md text-headline-md font-bold text-on-surface">{item.targetId}</h3>
                        <p className="font-body-sm text-body-sm text-secondary">Saved {new Date(item.createdAt).toLocaleDateString()}</p>
                      </div>
                      {item.targetType === "programme" && (
                        <Link href={`/programmes/${encodeURIComponent(item.targetId)}`} className="inline-flex items-center gap-1.5 self-start rounded-full bg-primary-container px-space-md py-2 font-label-md text-label-md font-bold text-on-primary-container">
                          <span>View details</span>
                          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_forward</span>
                        </Link>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Application pipeline */}
          <section className="space-y-space-md">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-headline-lg text-headline-lg tracking-tight text-on-surface">Application Pipeline &amp; Progress</h2>
                <p className="font-body-sm text-body-sm text-secondary">Track document preparation stages, deadlines, and consortium review statuses.</p>
              </div>
              <Link href="/applications" className="inline-flex items-center gap-1 font-label-md text-label-md font-semibold text-on-surface hover:text-primary">
                <span>Manage all</span>
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">chevron_right</span>
              </Link>
            </div>
            <div className="space-y-space-md rounded-2xl bg-surface-container-lowest p-space-md shadow-sm">
              {applications.length === 0 ? (
                <p className="font-body-md text-body-md text-on-surface">No applications recorded yet.</p>
              ) : (
                applications.map((application) => {
                  const total = application.requirementsSnapshot?.length ?? 0;
                  const satisfied = application.requirementsSnapshot?.filter((r) => r.satisfiedDocumentId).length ?? 0;
                  const percent = total > 0 ? Math.round((satisfied / total) * 100) : 0;
                  return (
                    <div key={application.id} className="flex flex-col gap-space-md rounded-xl bg-surface-container-low p-space-md md:flex-row md:items-center md:justify-between">
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="size-2.5 shrink-0 rounded-full bg-primary-container" />
                          <p className="truncate font-title-md text-title-md font-bold text-on-surface">{application.schemeId}</p>
                        </div>
                        <p className="truncate font-body-sm text-body-sm text-secondary">{application.programmeId ?? "No programme linked"}</p>
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <span className="rounded-full bg-surface-container-high px-2 py-0.5 font-label-sm text-label-sm font-semibold text-on-surface">{application.applicationStatus}</span>
                          {daysUntil(application.personalDeadlineOverride) !== null && (
                            <span className="font-label-sm text-label-sm text-secondary">Deadline in {daysUntil(application.personalDeadlineOverride)} days</span>
                          )}
                        </div>
                      </div>
                      <div className="w-full max-w-xs space-y-1.5">
                        <div className="flex justify-between font-label-sm text-label-sm">
                          <span className="text-secondary">Dossier Completion</span>
                          <span className="font-bold text-on-surface">{satisfied} of {total} ({percent}%)</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-surface-container-high">
                          <div className="h-full rounded-full bg-tertiary" style={{ width: `${percent}%` }} />
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </div>

        <div className="space-y-space-md lg:col-span-4">
          {/* Academic readiness */}
          <section className="space-y-space-md rounded-2xl bg-surface-container-lowest p-space-md shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px] text-tertiary" aria-hidden="true">psychology</span>
                <h3 className="font-title-lg text-title-lg font-bold text-on-surface">Academic Readiness</h3>
              </div>
              <span className="rounded-full bg-tertiary-container/30 px-2 py-0.5 font-label-sm text-label-sm font-bold text-tertiary">Saved</span>
            </div>
            <div className="space-y-2 rounded-xl bg-surface-container-low p-3">
              <p className="font-title-md text-title-md font-bold text-on-surface">{profile?.fullLegalName ?? "Your profile"}</p>
              <p className="font-label-sm text-label-sm text-secondary">International Master&apos;s Candidate</p>
              {education.length === 0 ? (
                <p className="font-body-sm text-body-sm text-secondary">No qualifications saved yet.</p>
              ) : (
                education.map((item) => (
                  <div key={item.id} className="flex items-center justify-between font-body-sm text-body-sm">
                    <span className="truncate text-secondary">{item.degreeTitle} · {item.institution}</span>
                    <span className="shrink-0 font-semibold text-on-surface">{item.result ? `${item.result.value}/${item.result.scale}` : "No result"}</span>
                  </div>
                ))
              )}
            </div>
            <div className="space-y-2.5">
              <p className="font-label-sm text-label-sm font-semibold uppercase tracking-wider text-secondary">Prerequisite Verification</p>
              {sections.map((section) => (
                <Link key={section.key} href={section.href} className="flex items-start gap-2.5 rounded-lg bg-surface-container-low p-2">
                  <span className={`material-symbols-outlined shrink-0 text-[18px] ${section.status === "completed" ? "text-tertiary" : "text-[#8a887f]"}`} aria-hidden="true">
                    {section.status === "completed" ? "check_circle" : "radio_button_unchecked"}
                  </span>
                  <span className="font-body-sm text-body-sm text-on-surface">{section.label}</span>
                </Link>
              ))}
            </div>
            <p className="font-label-sm text-label-sm text-secondary italic bg-surface-container-low p-2 rounded-lg">
              Academic compatibility is illustrative and based on saved records; not an admission guarantee.
            </p>
          </section>

          {/* Upcoming deadlines */}
          <section className="space-y-space-md rounded-2xl bg-surface-container-lowest p-space-md shadow-sm">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px] text-error" aria-hidden="true">event</span>
              <h3 className="font-title-lg text-title-lg font-bold text-on-surface">Upcoming Deadlines</h3>
            </div>
            {deadlineList.length === 0 ? (
              <p className="font-body-sm text-body-sm text-secondary">No application deadlines saved yet.</p>
            ) : (
              <div className="space-y-space-sm">
                {deadlineList.map((app) => {
                  const days = daysUntil(app.personalDeadlineOverride) ?? 0;
                  const urgent = days >= 0 && days <= 30;
                  return (
                    <div key={app.id} className={`flex items-start gap-3 rounded-xl p-2.5 ${urgent ? "bg-error-container/20" : "bg-surface-container-low"}`}>
                      <div className={`min-w-[50px] shrink-0 rounded-lg p-2 text-center ${urgent ? "bg-error-container text-on-error-container" : "bg-surface-container-high text-on-surface"}`}>
                        <span className="block font-headline-md text-headline-md font-bold leading-none">{days}</span>
                        <span className="font-label-sm text-label-sm uppercase tracking-tight font-semibold">Days</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-body-sm text-body-sm font-bold text-on-surface">{app.schemeId}</p>
                        <p className="font-label-sm text-label-sm text-secondary">{app.programmeId ?? "Application record"}</p>
                        <p className="font-label-sm text-label-sm text-secondary font-medium mt-0.5">
                          Personal deadline: {new Date(app.personalDeadlineOverride ?? "").toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            <Link href="/checklist" className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-surface-container-high py-2 font-label-md text-label-md font-semibold text-on-surface hover:bg-surface-container-highest">
              <span>Open Full Deadlines Calendar</span>
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">calendar_month</span>
            </Link>
          </section>

          {/* Recent activity */}
          <section className="space-y-space-md rounded-2xl bg-surface-container-lowest p-space-md shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px] text-on-surface" aria-hidden="true">history</span>
                <h3 className="font-title-lg text-title-lg font-bold text-on-surface">Recent Activity</h3>
              </div>
              <Link href="/applications" className="font-label-sm text-label-sm font-semibold text-secondary hover:text-on-surface">Applications →</Link>
            </div>
            {events.length === 0 ? (
              <p className="font-body-sm text-body-sm text-secondary">No application activity yet.</p>
            ) : (
              <ul className="space-y-3">
                {events.map((event) => (
                  <li key={event.id} className="flex items-start gap-3">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary-container text-on-primary-container">
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        {event.type === "status_changed" ? "change_circle" : "history"}
                      </span>
                    </span>
                    <div className="min-w-0">
                      <p className="font-body-sm text-body-sm font-medium leading-snug text-on-surface">
                        {event.type === "status_changed"
                          ? `${event.fromStatus ?? "saved"} → ${event.toStatus ?? ""}`
                          : event.type.replace(/_/g, " ")}
                      </p>
                      <span className="font-label-sm text-label-sm text-secondary">
                        {new Date(event.createdAt).toLocaleString()} · {event.actor}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}