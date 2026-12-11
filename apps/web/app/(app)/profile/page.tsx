"use client";

import { useCallback, useEffect, useState } from "react";

import ProfileOverview from "@/components/profile/profile-overview";
import type { ProfileFormData } from "@/components/onboarding/profile-form";
import {
  getProfile,
  listAchievements,
  listEducation,
  listExperience,
  listLanguages,
  listReferences,
  upsertProfile,
  type ApplicantProfileDTO,
  type AchievementRecordDTO,
  type EducationRecordDTO,
  type ExperienceRecordDTO,
  type LanguageRecordDTO,
  type ReferenceRecordDTO,
} from "@/lib/applicant-client";
import { getAuthenticatedAccount } from "@/lib/auth-state";
import { buildConsentPayload } from "@/lib/consent-state";
import { getProfileCompletion, type ProfileCounts } from "@/lib/profile-completion";

export default function ProfilePage() {
  const [profile, setProfile] = useState<ApplicantProfileDTO | null>(null);
  const [education, setEducation] = useState<EducationRecordDTO[]>([]);
  const [languages, setLanguages] = useState<LanguageRecordDTO[]>([]);
  const [experience, setExperience] = useState<ExperienceRecordDTO[]>([]);
  const [achievements, setAchievements] = useState<AchievementRecordDTO[]>([]);
  const [references, setReferences] = useState<ReferenceRecordDTO[]>([]);
  const [accountEmail, setAccountEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const retry = useCallback(() => setReloadKey((value) => value + 1), []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const [p, ed, lang, exp, ach, ref, account] = await Promise.all([
          getProfile(),
          listEducation(),
          listLanguages(),
          listExperience(),
          listAchievements(),
          listReferences(),
          getAuthenticatedAccount(),
        ]);
        if (cancelled) return;
        setProfile(p);
        setEducation(ed);
        setLanguages(lang);
        setExperience(exp);
        setAchievements(ach);
        setReferences(ref);
        setAccountEmail(account?.email ?? null);
      } catch (err: unknown) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load profile data.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="rounded-2xl bg-surface-container-lowest p-8 text-center shadow-sm">
          <span className="material-symbols-outlined text-2xl text-on-surface-variant" aria-hidden="true">hourglass_empty</span>
          <p className="mt-2 font-body-md text-body-md text-on-surface">Loading your profile…</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div role="alert" className="rounded-2xl bg-surface-container-lowest p-8 text-center shadow-sm">
          <span className="material-symbols-outlined text-2xl text-on-error-container" aria-hidden="true">error</span>
          <h1 className="mt-2 font-headline-md text-headline-md font-bold text-on-surface">Could not load your profile</h1>
          <p className="mt-1 font-body-sm text-body-sm text-secondary">{error}</p>
          <button
            type="button"
            onClick={retry}
            className="mt-4 rounded-full bg-primary-container px-5 py-2 font-label-md text-label-md font-bold text-on-primary-container"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  const counts: ProfileCounts = {
    education: education.length,
    languages: languages.length,
    experience: experience.length,
    achievements: achievements.length,
    references: references.length,
  };
  const completion = getProfileCompletion(profile, counts);

  // Map form state to the strict API contract: never send empty strings for
  // optional date fields or an empty consent timestamp.
  const saveProfile = async (data: ProfileFormData): Promise<void> => {
    const sensitive = {
      passportNumber: data.sensitive.passportNumber.trim() || undefined,
      passportIssueDate: data.sensitive.passportIssueDate || undefined,
      passportExpiryDate: data.sensitive.passportExpiryDate || undefined,
      passportCountry: data.sensitive.passportCountry.trim() || undefined,
    };
    const hasSensitive = Object.values(sensitive).some((value) => Boolean(value));

    const updated = await upsertProfile({
      profileStatus: data.profileStatus,
      fullLegalName: data.fullLegalName.trim() || undefined,
      dateOfBirth: data.dateOfBirth || undefined,
      nationality: data.nationality.length > 0 ? data.nationality : undefined,
      countryOfResidence: data.countryOfResidence.trim() || undefined,
      phone: data.phone.trim() || undefined,
      address: data.address.trim() || undefined,
      intendedStudyLevel: data.intendedStudyLevel.trim() || undefined,
      intendedFieldOfStudy: data.intendedFieldOfStudy.trim() || undefined,
      sensitive: hasSensitive ? sensitive : undefined,
      consents: buildConsentPayload(data.consents, profile?.consents),
    });
    setProfile(updated);
  };

  return (
    <ProfileOverview
      profile={profile}
      completion={completion}
      accountEmail={accountEmail}
      onSave={saveProfile}
    />
  );
}
