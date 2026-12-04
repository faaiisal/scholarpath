"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  getProfile,
  listEducation,
  listLanguages,
  listExperience,
  listAchievements,
  listReferences,
  type ApplicantProfileDTO,
  type EducationRecordDTO,
  type LanguageRecordDTO,
  type ExperienceRecordDTO,
  type AchievementRecordDTO,
  type ReferenceRecordDTO,
} from "@/lib/applicant-client";

interface SectionProgress {
  key: string;
  label: string;
  href: string;
  status: "not_started" | "in_progress" | "completed";
}

export default function DashboardPage() {
  const [profile, setProfile] = useState<ApplicantProfileDTO | null>(null);
  const [education, setEducation] = useState<EducationRecordDTO[]>([]);
  const [languages, setLanguages] = useState<LanguageRecordDTO[]>([]);
  const [experience, setExperience] = useState<ExperienceRecordDTO[]>([]);
  const [achievements, setAchievements] = useState<AchievementRecordDTO[]>([]);
  const [references, setReferences] = useState<ReferenceRecordDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [p, e, l, ex, a, ref] = await Promise.all([
          getProfile(),
          listEducation(),
          listLanguages(),
          listExperience(),
          listAchievements(),
          listReferences(),
        ]);
        if (cancelled) return;
        setProfile(p);
        setEducation(e);
        setLanguages(l);
        setExperience(ex);
        setAchievements(a);
        setReferences(ref);
      } catch (err: unknown) {
        if (!cancelled)
          setError(
            err instanceof Error ? err.message : "Failed to load dashboard data."
          );
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col bg-surface-container-low text-on-surface">
        <div className="flex-1 flex items-center justify-center">
          <div className="rounded-lg border border-surface-container-high bg-white p-8 shadow-sm sm:p-8 text-center">
            <span className="material-symbols-outlined text-2xl text-on-surface-variant">hourglass_empty</span>
            <p className="mt-2 font-body-md text-body-sm text-on-surface">Loading dashboard…</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen flex-col bg-surface-container-low text-on-surface">
        <div className="flex-1 flex items-center justify-center">
          <div className="rounded-lg border border-surface-container-high bg-white p-8 shadow-sm sm:p-8 text-center">
            <span className="material-symbols-outlined text-2xl text-on-error-container">error</span>
            <h1 className="mt-2 font-title-md text-title-md font-bold text-on-surface">Failed to load dashboard</h1>
            <p className="mt-1 font-body-sm text-body-sm text-[#6b6a63]">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  const profileComplete =
    profile?.profileStatus === "completed" ||
    Boolean(
      profile?.fullLegalName &&
        profile?.countryOfResidence &&
        profile?.intendedFieldOfStudy
    );

  const sections: SectionProgress[] = [
    {
      key: "profile",
      label: "Personal information",
      href: "/profile",
      status: profileComplete ? "completed" : profile ? "in_progress" : "not_started",
    },
    {
      key: "education",
      label: "Education",
      href: "/education",
      status: education.length > 0 ? "completed" : "not_started",
    },
    {
      key: "languages",
      label: "Languages",
      href: "/languages",
      status: languages.length > 0 ? "completed" : "not_started",
    },
    {
      key: "experience",
      label: "Experience",
      href: "/experience",
      status: experience.length > 0 ? "completed" : "not_started",
    },
    {
      key: "achievements",
      label: "Achievements",
      href: "/achievements",
      status: achievements.length > 0 ? "completed" : "not_started",
    },
    {
      key: "references",
      label: "References",
      href: "/references",
      status: references.length > 0 ? "completed" : "not_started",
    },
  ];

  const completedCount = sections.filter((s) => s.status === "completed").length;
  const overallPercent = Math.round((completedCount / sections.length) * 100);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Applicant dashboard</h1>
        <p className="text-[#6b6a63]">
          Track your onboarding progress and manage your academic profile.
        </p>
      </div>

      <div className="rounded-xl border border-surface-container-high bg-white p-6 shadow-sm">
        <div className="flex flex-col space-y-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-title-sm text-title-sm font-semibold text-on-surface">
              Onboarding progress
            </h3>
            <span className="font-body-sm text-body-sm text-on-surface">
              {overallPercent}%
            </span>
          </div>
          <div className="w-full bg-surface-container-low rounded-full h-2">
            <div
              className="h-2 rounded-full bg-primary-container transition-all duration-300"
              style={{ width: `${overallPercent}%` }}
            ></div>
          </div>
          <div className="space-y-2">
            {sections.map((section) => (
              <div key={section.key} className="flex items-center gap-3">
                <Link
                  href={section.href}
                  className="flex items-center gap-2 px-2 py-1 rounded-md transition-colors hover:bg-surface-container-low"
                >
                  <span
                    className={`material-symbols-outlined text-xs rounded-full px-1 ${
                      section.status === "completed"
                        ? "bg-primary-container text-on-surface"
                        : "bg-surface-container-low text-on-surface-variant"
                    }`}
                  >
                    {section.status === "completed"
                      ? "check_circle"
                      : section.status === "in_progress"
                        ? "radio_button_checked"
                        : "radio_button_unchecked"}
                  </span>
                  <span
                    className={`text-sm ${section.status === "completed" ? "font-bold text-on-surface" : "font-body-sm text-on-surface-variant"}`}
                  >
                    {section.label}
                  </span>
                  {section.status === "completed" && (
                    <span className="ml-auto text-[10px] font-bold uppercase text-[#1a7e00]">
                      Done
                    </span>
                  )}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
