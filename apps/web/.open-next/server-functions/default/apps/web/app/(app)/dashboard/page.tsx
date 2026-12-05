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
import { getAuthenticatedAccount } from "@/lib/auth-state";

interface SectionStatus {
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
    <div className="flex min-h-[148px] flex-col justify-between rounded-2xl bg-surface-container-lowest p-space-md shadow-sm transition-all hover:shadow-md">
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
    </div>
  );
}

function AdminDashboardView({
  name,
  role,
  accountStatus,
  email,
}: {
  name: string;
  role: string;
  accountStatus: string;
  email: string;
}) {
  const displayName = name.split(" ")[0] ?? "Admin";
  const initials = name.trim().charAt(0).toUpperCase();

  return (
    <div className="space-y-space-lg">
      {/* Admin welcome card */}
      <section className="rounded-2xl bg-surface-container-lowest p-space-lg shadow-sm">
        <div className="flex flex-col gap-space-md lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-space-xs">
            <div className="inline-flex items-center gap-2 rounded-full bg-surface-container-high px-3 py-1 font-label-sm text-label-sm text-on-surface">
              <span className="font-semibold text-secondary uppercase tracking-wider">
                {role.charAt(0).toUpperCase() + role.slice(1)}
              </span>
            </div>
            <h1 className="font-headline-xl text-headline-xl tracking-tight text-on-surface">
              Welcome back, {displayName}!
            </h1>
            <p className="font-body-lg text-body-lg text-secondary">
              Manage ScholarPath accounts, permissions, and audit logs from the admin sidebar.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative flex size-12 shrink-0 items-center justify-center">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-[#6c5e00] font-title-md text-title-md text-on-primary">
                {initials}
              </span>
            </div>
            <div>
              <p className="font-label-sm text-label-sm text-secondary uppercase tracking-wider">
                Account
              </p>
              <p className={`font-body-md text-body-md font-bold text-on-surface ${
                accountStatus === "active" ? "text-[#6c5e00]" : "text-on-error-container"
              }`}>
                {accountStatus.replace(/_/g, " ")}
              </p>
              <p className="font-label-sm text-label-sm text-secondary">{email}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Admin quick links */}
      <section className="space-y-space-md">
        <h2 className="font-headline-lg text-headline-lg tracking-tight text-on-surface">
          Administration
        </h2>
        <p className="font-body-sm text-body-sm text-secondary">
          Role-based actions are enforced by the backend. Use the sidebar navigation to manage applicants,
          review audit logs, grant or revoke permissions, and promote administrators.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter">
          <Link
            href="/admin/dashboard"
            className="rounded-xl bg-surface-container-low p-space-md shadow-sm flex flex-col gap-space-sm"
          >
            <span className="material-symbols-outlined text-[20px] text-secondary">dashboard</span>
            <p className="font-title-md text-title-md text-on-surface font-bold">Overview</p>
            <p className="font-label-sm text-label-sm text-secondary">Admin dashboard home</p>
          </Link>
          <Link
            href="/admin/applicants"
            className="rounded-xl bg-surface-container-low p-space-md shadow-sm flex flex-col gap-space-sm"
          >
            <span className="material-symbols-outlined text-[20px] text-secondary">people</span>
            <p className="font-title-md text-title-md text-on-surface font-bold">Applicants</p>
            <p className="font-label-sm text-label-sm text-secondary">View and manage applicant accounts</p>
          </Link>
          <Link
            href="/admin/permissions"
            className="rounded-xl bg-surface-container-low p-space-md shadow-sm flex flex-col gap-space-sm"
          >
            <span className="material-symbols-outlined text-[20px] text-secondary">admin_panel_settings</span>
            <p className="font-title-md text-title-md text-on-surface font-bold">Permissions</p>
            <p className="font-label-sm text-label-sm text-secondary">Grant or revoke permissions</p>
          </Link>
          {role === "super_admin" && (
            <Link
              href="/admin/promote"
              className="rounded-xl bg-surface-container-low p-space-md shadow-sm flex flex-col gap-space-sm"
            >
              <span className="material-symbols-outlined text-[20px] text-secondary">person_add</span>
              <p className="font-title-md text-title-md text-on-surface font-bold">Promote to Admin</p>
              <p className="font-label-sm text-label-sm text-secondary">Super Admin only</p>
            </Link>
          )}
        </div>
      </section>
    </div>
  );
}

export default function DashboardPage() {
  const [account, setAccount] = useState<{
    role: string;
    name: string;
    email: string;
    accountStatus: string;
  } | null>(null);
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
        const [a, p, e, l, ex, ach, ref, saved, apps] = await Promise.all([
          getAuthenticatedAccount(),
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
        if (a) {
          setAccount({
            role: a.role,
            name: a.name,
            email: a.email,
            accountStatus: a.accountStatus,
          });
        }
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
              .sort((x, y) => new Date(y.createdAt).getTime() - new Date(x.createdAt).getTime())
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

  const retry = useCallback(() => setReloadKey((value) => value + 1), []);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="rounded-2xl bg-surface-container-lowest p-8 text-center shadow-sm">
          <span className="material-symbols-outlined text-2xl text-on-surface-variant" aria-hidden="true">
            hourglass_empty
          </span>
          <p className="mt-2 font-body-md text-body-md text-on-surface">Loading your dashboard…</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div role="alert" className="rounded-2xl bg-surface-container-lowest p-8 text-center shadow-sm">
          <span className="material-symbols-outlined text-2xl text-on-error-container" aria-hidden="true">
            error
          </span>
          <h1 className="mt-2 font-headline-md text-headline-md font-bold text-on-surface">
            Could not load your dashboard
          </h1>
          <p className="mt-1 font-body-sm text-body-sm text-secondary">{error}</p>
          <button type="button" onClick={retry} className="mt-4 rounded-full bg-primary-container px-5 py-2 font-label-md text-label-md font-bold text-on-primary-container">
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (!account) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="rounded-2xl bg-surface-container-lowest p-8 text-center shadow-sm">
          <span className="material-symbols-outlined text-2xl text-on-surface-variant" aria-hidden="true">
            error
          </span>
          <p className="mt-2 font-body-md text-body-md text-on-surface">Unable to identify your account. Please sign in again.</p>
        </div>
      </div>
    );
  }

  const isApplicant = account?.role === "applicant";

  // Admin / Super Admin see a role-specific dashboard without applicant metrics.
  if (!isApplicant) {
    return (
      <AdminDashboardView
        name={account.name}
        role={account.role}
        accountStatus={account.accountStatus}
        email={account.email}
      />
    );
  }

  // ---- Applicant dashboard (Google Stitch layout, real data only) ----

  const profileComplete =
    profile?.profileStatus === "completed" ||
    Boolean(profile?.fullLegalName && profile?.countryOfResidence && profile?.intendedFieldOfStudy);

  const sections: SectionStatus[] = [
    { key: "profile", label: "Personal information", href: "/profile", status: profileComplete ? "completed" : profile ? "in_progress" : "not_started" },
    { key: "education", label: "Education", href: "/education", status: education.length > 0 ? "completed" : "not_started" },
    { key: "languages", label: "Languages", href: "/languages", status: languages.length > 0 ? "completed" : "not_started" },
    { key: "experience", label: "Experience", href: "/experience", status: experience.length > 0 ? "completed" : "not_started" },
    { key: "achievements", label: "Achievements", href: "/achievements", status: achievements.length > 0 ? "completed" : "not_started" },
    { key: "references", label: "References", href: "/references", status: references.length > 0 ? "completed" : "not_started" },
  ];

  const completedCount = sections.filter((section) => section.status === "completed").length;
  const profilePercent = Math.round((completedCount / sections.length) * 100);
  const imminentDeadlines = applications.filter((application) => {
    const days = daysUntil(application.personalDeadlineOverride);
    return days !== null && days >= 0 && days <= 30;
  }).length;
  const displayName = profile?.fullLegalName?.split(" ")[0] ?? account?.name?.split(" ")[0] ?? "Applicant";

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

      {/* Metric summary — real applicant data only */}
      <section className="grid grid-cols-1 gap-gutter sm:grid-cols-2 lg:grid-cols-4" aria-label="Applicant summary">
        <StatCard icon="bookmark" value={String(shortlist.length)} title="Saved Scholarships" caption="Programmes you bookmarked" tone="primary" />
        <StatCard icon="verified_user" value="—" title="Scholarships Found" caption="Verified catalogue not loaded yet" tone="tertiary" />
        <StatCard icon="pending_actions" value={String(applications.length)} title="In Application Pipeline" caption="Your saved application records" />
        <StatCard icon="alarm" value={String(imminentDeadlines)} title="Imminent Deadlines" caption="Within the next 30 days" tone="error" />
      </section>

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
            <div className="space-y-space-md">
              {shortlist.length === 0 ? (
                <div className="rounded-2xl bg-surface-container-lowest p-space-md shadow-sm">
                  <p className="font-body-md text-body-md text-on-surface">No saved scholarships yet.</p>
                  <p className="mt-1 font-body-sm text-body-sm text-secondary">Explore the programme catalogue and bookmark a programme to see it here.</p>
                  <Link href="/programmes" className="mt-3 inline-flex rounded-full bg-primary-container px-4 py-2 font-label-md text-label-md font-bold text-on-primary-container">Explore programmes</Link>
                </div>
              ) : (
                shortlist.map((item) => (
                  <article key={item.id} className="rounded-2xl bg-surface-container-lowest p-space-md shadow-sm">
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
                ))
              )}
            </div>
          </section>

          {/* Application pipeline */}
          <section className="space-y-space-md">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-headline-lg text-headline-lg tracking-tight text-on-surface">Application Pipeline & Progress</h2>
                <p className="font-body-sm text-body-sm text-secondary">Track document preparation stages, deadlines, and consortium review statuses</p>
              </div>
              <Link href="/applications" className="inline-flex items-center gap-1 font-label-md text-label-md font-semibold text-on-surface hover:text-primary">
                <span>Manage All Applications</span>
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">chevron_right</span>
              </Link>
            </div>
            <div className="bg-surface-container-lowest rounded-2xl p-space-md shadow-sm space-y-space-md">
              {applications.length === 0 ? (
                <p className="font-body-md text-body-md text-on-surface">No applications recorded yet.</p>
              ) : (
                applications.map((application) => {
                  const total = application.requirementsSnapshot?.length ?? 0;
                  const satisfied = application.requirementsSnapshot?.filter((item) => item.satisfiedDocumentId).length ?? 0;
                  const percent = total > 0 ? Math.round((satisfied / total) * 100) : 0;
                  const deadline = daysUntil(application.personalDeadlineOverride);
                  return (
                    <div key={application.id} className="p-space-md rounded-xl bg-surface-container-low flex flex-col md:flex-row md:items-center justify-between gap-space-md hover:bg-surface-container transition-colors">
                      <div className="space-y-1 min-w-0 md:max-w-xs lg:max-w-sm">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-primary-container" />
                          <p className="font-title-md text-title-md text-on-surface font-bold truncate">{application.schemeId}</p>
                        </div>
                        <p className="font-body-sm text-body-sm text-secondary truncate">{application.programmeId ?? "No programme linked"}</p>
                        <div className="flex items-center gap-2 pt-1">
                          <span className="px-2 py-0.5 rounded-full bg-surface-container-high text-on-surface font-label-sm text-label-sm font-semibold">{application.applicationStatus}</span>
                          {deadline !== null && <span className="font-label-sm text-label-sm text-secondary">Deadline in {deadline} days</span>}
                        </div>
                      </div>
                      <div className="flex-1 max-w-xs space-y-1.5">
                        <div className="flex justify-between font-label-sm text-label-sm">
                          <span className="text-secondary">Dossier Completion</span>
                          <span className="text-on-surface font-bold">{satisfied} of {total} Docs ({percent}%)</span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-surface-container-high overflow-hidden">
                          <div className="h-full rounded-full bg-tertiary" style={{ width: `${percent}%` }} />
                        </div>
                      </div>
                      <div className="flex items-center justify-end gap-2 shrink-0">
                        <Link href={`/applications/${application.id}`} className="px-4 py-2 rounded-full bg-surface-container-highest hover:bg-surface-container text-on-surface font-label-md text-label-md font-semibold transition-colors">
                          Resume
                        </Link>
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
              <span className="font-label-sm text-label-sm text-tertiary font-bold bg-tertiary-container/30 px-2 py-0.5 rounded-full">Evaluated</span>
            </div>
            <div className="p-3 bg-surface-container-low rounded-xl space-y-2">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-title-md text-title-md text-on-surface font-bold">{profile?.fullLegalName ?? account?.name ?? "Your profile"}</p>
                  <p className="font-label-sm text-label-sm text-secondary">International Master's Candidate</p>
                </div>
                <span className="material-symbols-outlined text-secondary text-[18px]">badge</span>
              </div>
              <div className="text-body-sm space-y-1 text-on-surface">
                <div className="flex items-center justify-between text-body-sm">
                  <span className="text-secondary">BSc in CSE (BUBT):</span>
                  <span className="font-semibold">CGPA 2.66</span>
                </div>
                <div className="flex items-center justify-between text-body-sm">
                  <span className="text-secondary">PMSCS (Jahangirnagar):</span>
                  <span className="font-semibold text-tertiary">CGPA 3.38</span>
                </div>
              </div>
            </div>
            <div className="space-y-2.5">
              <p className="font-label-sm text-label-sm text-secondary uppercase tracking-wider font-semibold">Prerequisite Verification</p>
              {[
                { label: "Personal information", ok: profileComplete, href: "/profile", icon: "person" },
                { label: "Education", ok: education.length > 0, href: "/education", icon: "school" },
                { label: "Languages", ok: languages.length > 0, href: "/languages", icon: "language" },
                { label: "Experience", ok: experience.length > 0, href: "/experience", icon: "work" },
                { label: "Achievements", ok: achievements.length > 0, href: "/achievements", icon: "emoji_events" },
                { label: "References", ok: references.length > 0, href: "/references", icon: "contact_page" },
              ].map((item) => (
                <div key={item.label} className="flex items-start gap-2.5 p-2 rounded-lg bg-surface-container-low">
                  <span className={`material-symbols-outlined text-[18px] shrink-0 mt-0.5 ${item.ok ? "text-tertiary" : "text-secondary"}`} style={{ fontVariationSettings: "'FILL' 1" }}>{item.ok ? "check_circle" : "radio_button_unchecked"}</span>
                  <div className="min-w-0">
                    <p className="font-body-sm text-body-sm text-on-surface font-medium">{item.label}</p>
                    <p className="font-label-sm text-label-sm text-secondary">{item.ok ? "Completed" : "Not started"}</p>
                  </div>
                </div>
              ))}
              <p className="font-label-sm text-label-sm text-secondary italic bg-surface-container-low p-2 rounded-lg">
                Academic compatibility is illustrative and based on official prerequisite mappings; not an admission guarantee.
              </p>
            </div>
          </section>

          {/* Deadlines */}
          <section className="space-y-space-md rounded-2xl bg-surface-container-lowest p-space-md shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px] text-error" aria-hidden="true">event</span>
                <h3 className="font-title-lg text-title-lg font-bold text-on-surface">Upcoming Deadlines</h3>
              </div>
            </div>
            {applications.filter((app) => daysUntil(app.personalDeadlineOverride) !== null).length === 0 ? (
              <p className="font-body-sm text-body-sm text-secondary">No application deadlines saved yet.</p>
            ) : (
              <div className="space-y-space-sm">
                {applications
                  .filter((app) => daysUntil(app.personalDeadlineOverride) !== null)
                  .map((app) => {
                    const days = daysUntil(app.personalDeadlineOverride) ?? 0;
                    return (
                      <div
                        key={app.id}
                        className={`flex items-start gap-3 p-2.5 rounded-xl ${days !== null && days >= 0 && days <= 30 ? "bg-error-container/20" : "bg-surface-container-low"}`}
                      >
                        <div
                          className={`p-2 rounded-lg ${days !== null && days >= 0 && days <= 30 ? "bg-error-container text-on-error-container" : "bg-surface-container-high text-on-surface"} text-center shrink-0 min-w-[50px]`}>
                          <span className="block font-headline-md text-headline-md font-bold leading-none">{days}</span>
                          <span className="font-label-sm text-label-sm uppercase tracking-tight font-semibold">Days</span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-body-sm text-body-sm font-bold text-on-surface">{app.schemeId}</p>
                          <p className="font-label-sm text-label-sm text-secondary">{app.programmeId ?? "Application record"}</p>
                          {days !== null && days >= 0 && days <= 30 && (
                            <p className="font-label-sm text-label-sm text-error font-semibold mt-0.5">
                              Confirmed cutoff: {new Date(app.personalDeadlineOverride ?? "").toLocaleDateString()}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
            <Link href="/checklist" className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-surface-container-high text-on-surface font-label-md text-label-md font-semibold hover:bg-surface-container-highest transition-colors">
              <span>Open Full Deadlines Calendar</span>
              <span className="material-symbols-outlined text-[16px]">calendar_month</span>
            </Link>
          </section>

          {/* Recent activity */}
          <section className="space-y-space-md rounded-2xl bg-surface-container-lowest p-space-md shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px] text-on-surface" aria-hidden="true">history</span>
                <h3 className="font-title-lg text-title-lg font-bold text-on-surface">Recent Activity</h3>
              </div>
              <Link href="/applications" className="font-label-sm text-label-sm text-secondary hover:text-on-surface font-semibold">
                Vault →
              </Link>
            </div>
            {events.length === 0 ? (
              <p className="font-body-sm text-body-sm text-secondary">No application activity yet.</p>
            ) : (
              <ul className="space-y-3">
                {events.map((event) => (
                  <li key={event.id} className="flex items-start gap-3">
                    <span className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                      event.type === "status_changed" ? "bg-tertiary-container/40 text-on-tertiary-container" : "bg-primary-container text-on-primary-container"
                    }`}>
                      <span className="material-symbols-outlined text-[16px]">{event.type === "status_changed" ? "change_circle" : "history"}</span>
                    </span>
                    <div className="min-w-0">
                      <p className="font-body-sm text-body-sm text-on-surface font-medium leading-snug">
                        {event.type === "status_changed" ? `${event.fromStatus ?? "saved"} → ${event.toStatus ?? ""}` : event.type.replace(/_/g, " ")}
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
