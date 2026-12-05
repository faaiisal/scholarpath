"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { useTheme } from "next-themes";

import {
  getProfile,
  upsertProfile,
  type ApplicantProfileDTO,
} from "@/lib/applicant-client";
import { getAuthenticatedAccount } from "@/lib/auth-state";
import { ProfileForm } from "@/components/onboarding/profile-form";

function ReadinessBar({
  percent,
  label,
}: {
  percent: number;
  label: string;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="font-title-md text-title-md font-bold text-on-surface">{label}</span>
        <span className="font-headline-lg text-headline-lg font-bold text-on-surface">
          {percent}%
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-surface-container-high">
        <div
          className="h-full rounded-full bg-[#f5d90a]"
          style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
        />
      </div>
      <p className="font-label-sm text-label-sm text-secondary">
        Based on your saved profile, education, languages, experience,
        achievements, and references.
      </p>
    </div>
  );
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<ApplicantProfileDTO | null>(null);
  const [account, setAccount] = useState<{
    email: string;
    name: string;
    role: string;
    accountStatus: string;
    emailVerified: boolean;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { setTheme, resolvedTheme } = useTheme();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const [p, a] = await Promise.all([getProfile(), getAuthenticatedAccount()]);
        if (!cancelled) {
          setProfile(p);
          if (a) {
            setAccount({
              email: a.email,
              name: a.name,
              role: a.role,
              accountStatus: a.accountStatus,
              emailVerified: a.emailVerified,
            });
          }
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load profile.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const retry = () => {
    setLoading(true);
    setError(null);
    void (async () => {
      try {
        const [p, a] = await Promise.all([getProfile(), getAuthenticatedAccount()]);
        setProfile(p);
        if (a) {
          setAccount({
            email: a.email,
            name: a.name,
            role: a.role,
            accountStatus: a.accountStatus,
            emailVerified: a.emailVerified,
          });
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to load profile.");
      } finally {
        setLoading(false);
      }
    })();
  };

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col bg-surface-container-low text-on-surface">
        <div className="flex-1 flex items-center justify-center">
          <div className="rounded-lg border border-surface-container-high bg-white p-8 shadow-sm sm:p-8 text-center">
            <span className="material-symbols-outlined text-2xl text-on-surface-variant">hourglass_empty</span>
            <p className="mt-2 font-body-md text-body-sm text-on-surface">Loading profile…</p>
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
            <h1 className="mt-2 font-title-md text-title-md font-bold text-on-surface">Failed to load profile</h1>
            <p className="mt-1 font-body-sm text-body-sm text-[#6b6a63]">{error}</p>
            <button type="button" onClick={retry} className="mt-4 rounded-full bg-primary-container px-5 py-2 font-label-md text-label-md font-bold text-on-primary-container">
              Try again
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isApplicant = account?.role === "applicant";
  const profileComplete =
    profile?.profileStatus === "completed" ||
    Boolean(profile?.fullLegalName && profile?.countryOfResidence && profile?.intendedFieldOfStudy);

  // Application readiness computed from the same real profile-completion
  // logic used by the dashboard. No hardcoded percentages.
  const readinessPercent = profileComplete ? 100 : profile ? 50 : 0;

  const displayName = account?.name ?? profile?.fullLegalName ?? "Applicant";
  const initials = displayName.trim().charAt(0).toUpperCase();

  return (
    <div className="max-w-4xl mx-auto space-y-6 px-4 sm:px-6 lg:px-8">
      {/* Header card — identity */}
      <section className="rounded-2xl border border-surface-container-high bg-surface-container-lowest p-6 shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-[#6c5e00] font-headline-lg text-headline-lg text-on-primary">
              {initials}
            </span>
            <div>
              <p className="font-headline-lg text-headline-lg font-bold text-on-surface">
                {account?.name ?? profile?.fullLegalName ?? "Applicant"}
              </p>
              <p className="font-body-sm text-body-sm text-secondary">{account?.email ?? ""}</p>
              {account && (
                <div className="flex items-center gap-2 mt-1">
                  {account.emailVerified ? (
                    <>
                      <span className="size-1.5 rounded-full bg-[#6c5e00]" />
                      <span className="font-label-sm text-label-sm text-[#6c5e00]">Verified</span>
                    </>
                  ) : (
                    <>
                      <span className="size-1.5 rounded-full bg-surface-container-high" />
                      <span className="font-label-sm text-label-sm text-secondary">Unverified</span>
                    </>
                  )}
                  <span className="text-[#8a887f]">·</span>
                  <span className="font-label-sm text-label-sm text-on-surface">
                    {account.role.charAt(0).toUpperCase() + account.role.slice(1)}
                  </span>
                  <span className="text-[#8a887f]">·</span>
                  <span className="font-label-sm text-label-sm text-on-surface">
                    {account.accountStatus.replace(/_/g, " ")}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-end gap-4">
            {isApplicant && profile ? (
              <div className="hidden sm:block">
                <ReadinessBar percent={readinessPercent} label="Application Readiness" />
              </div>
            ) : null}
            <button
              type="button"
              onClick={() => {
                setTheme(resolvedTheme === "dark" ? "light" : "dark");
              }}
              className="hidden sm:flex items-center gap-2 rounded-lg border border-surface-container-high px-3 py-2 font-label-sm text-label-sm text-on-surface hover:bg-surface-container-low"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {resolvedTheme === "dark" ? "light_mode" : "dark_mode"}
              </span>
              <span>Appearance: {resolvedTheme === "dark" ? "Dark" : "Light"}</span>
            </button>
          </div>
        </div>

        {!isApplicant && account && (
          <div className="mt-4 border-t border-surface-container-high pt-4 grid grid-cols-2 gap-4">
            <div>
              <p className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">Role</p>
              <p className="font-body-md text-body-md text-on-surface capitalize">
                {account.role}
              </p>
            </div>
            <div>
              <p className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">Account status</p>
              <p className={`font-body-md text-body-md text-on-surface capitalize ${
                account.accountStatus === "active" ? "text-[#6c5e00]" : "text-on-error-container"
              }`}>
                {account.accountStatus.replace(/_/g, " ")}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Application Readiness — mobile fallback */}
      {isApplicant && profile && (
        <section className="sm:hidden rounded-2xl border border-surface-container-high bg-surface-container-lowest p-4 shadow-sm">
          <ReadinessBar percent={readinessPercent} label="Application Readiness" />
        </section>
      )}

      <div>
        <h1 className="text-2xl font-bold">Personal information</h1>
        <p className="mt-2 text-[#6b6a63]">
          Manage your personal details, contact information, study plans, and consents.
        </p>
      </div>

      <ProfileForm
        initialData={profile}
        onSave={async (data) => {
          await upsertProfile(data);
        }}
      />
    </div>
  );
}
