import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { redirect } from "next/navigation"

import { PasswordInput } from "@/components/auth/password-input"
import { SignUpForm } from "@/components/auth/sign-up-form"
import logo from "@/app/assets/scholarpath-Logo.png"
import { Navbar } from "@/components/landing/Navbar"
import { Footer } from "@/components/landing/Footer"
import { getPageSession } from "@/lib/page-session"

export const metadata: Metadata = {
  title: "Create your ScholarPath account",
  description:
    "Join 45,000+ international Master's applicants discovering verified fully funded scholarships and evaluating coursework compatibility.",
}

const disciplines = [
  "Computer Science, Artificial Intelligence & Data",
  "Mechanical, Mechatronics & Renewable Engineering",
  "International Relations, Public Policy & Economics",
  "Biomedical Engineering, Public Health & Genetics",
  "Climate Science, Ecology & Sustainable Resources",
  "Digital Humanities, Linguistics & Cultural Heritage",
]

const strengthRules = ["8+ characters", "Number", "Special symbol"]

// Screenshot 1 input style: plain white field, thin neutral border, no leading
// icon. Focus uses the brand yellow so the form still feels like ScholarPath.
const inputClass =
  "w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface transition-colors placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"

const labelClass = "font-body-sm text-body-sm font-semibold text-on-surface"
const hintClass = "font-body-sm text-body-sm font-normal text-[#8a887f]"

function GoogleIcon() {
  return (
    <svg className="size-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
      />
    </svg>
  )
}

function MicrosoftIcon() {
  return (
    <svg className="size-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#F25022" d="M2 2h9.5v9.5H2z" />
      <path fill="#7FBA00" d="M12.5 2H22v9.5h-9.5z" />
      <path fill="#00A4EF" d="M2 12.5h9.5V22H2z" />
      <path fill="#FFB900" d="M12.5 12.5H22V22h-9.5z" />
    </svg>
  )
}

export default async function SignUpPage() {
  const session = await getPageSession()

  if (session?.user) {
    // Already authenticated: send them home instead of showing the sign-up form.
    redirect("/")
  }

  return (
    <div className="flex min-h-screen flex-col bg-surface-container-low font-body-md text-body-md text-on-surface [color-scheme:light]">
      <Navbar />
      <main className="flex flex-1 justify-center px-4 pt-16">
        <div className="w-full max-w-[480px] py-12">
          <div className="rounded-2xl border border-surface-container-high bg-surface-container-lowest p-6 shadow-[0_1px_3px_rgba(0,0,0,0.05)] sm:p-8">
            {/* Brand + heading (screenshot 1) */}
            <div className="mb-7 flex flex-col items-center text-center">
              <Link
                href="/"
                className="rounded-lg focus-visible:ring-2 focus-visible:ring-[#f5d90a] focus-visible:outline-none"
              >
                <Image
                  src={logo}
                  alt="ScholarPath"
                  priority
                  className="h-8 w-auto"
                />
              </Link>
              <h1 className="mt-5 text-[28px] leading-tight font-bold tracking-tight text-on-surface">
                Create an account
              </h1>
              <p className="mt-1.5 font-body-md text-body-md text-[#6b6a63]">
                Start discovering verified fully funded scholarships and
                evaluating your coursework compatibility.
              </p>
            </div>

            {/* Account role (display only: public sign-up always creates applicants).
                Admin / Super Admin are assigned by ScholarPath, so they are not
                selectable here and no role value is sent to the API. */}
            <div className="mb-5">
              <div className="mb-2 flex items-center justify-between gap-3">
                <span className="font-label-sm text-[11px] font-semibold tracking-[0.08em] text-[#5f5e5e] uppercase">
                  Select account role
                </span>
                <span className="font-body-sm text-body-sm text-[#8a887f]">
                  Selected: Applicant
                </span>
              </div>
              <div
                role="radiogroup"
                aria-label="Account role"
                className="grid grid-cols-3 gap-2.5"
              >
                <label className="flex cursor-pointer flex-col rounded-lg border-2 border-on-surface bg-white p-3 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#b8a400]">
                  <span className="flex items-start justify-between">
                    <span
                      className="material-symbols-outlined text-[22px] text-on-surface"
                      aria-hidden="true"
                    >
                      school
                    </span>
                    <span
                      className="material-symbols-outlined text-[18px] text-on-surface"
                      aria-hidden="true"
                    >
                      radio_button_checked
                    </span>
                  </span>
                  <span className="mt-2 font-body-sm text-body-sm font-semibold text-on-surface">
                    Applicant
                  </span>
                  <input
                    type="radio"
                    name="account_role"
                    value="applicant"
                    defaultChecked
                    className="sr-only"
                  />
                </label>

                <label
                  aria-disabled="true"
                  title="Admin accounts are assigned by ScholarPath."
                  className="flex cursor-not-allowed flex-col rounded-lg border border-[#e3e1dc] bg-white p-3"
                >
                  <span className="flex items-start justify-between">
                    <span
                      className="material-symbols-outlined text-[22px] text-on-surface-variant"
                      aria-hidden="true"
                    >
                      apartment
                    </span>
                    <span
                      className="material-symbols-outlined text-[18px] text-[#b8b4a8]"
                      aria-hidden="true"
                    >
                      radio_button_unchecked
                    </span>
                  </span>
                  <span className="mt-2 font-body-sm text-body-sm font-semibold text-on-surface">
                    Admin
                  </span>
                  <input
                    type="radio"
                    name="account_role"
                    value="admin"
                    disabled
                    className="sr-only"
                  />
                </label>

                <label
                  aria-disabled="true"
                  title="Super Admin accounts are assigned by ScholarPath."
                  className="flex cursor-not-allowed flex-col rounded-lg border border-[#e3e1dc] bg-white p-3"
                >
                  <span className="flex items-start justify-between">
                    <span
                      className="material-symbols-outlined text-[22px] text-on-surface-variant"
                      aria-hidden="true"
                    >
                      admin_panel_settings
                    </span>
                    <span
                      className="material-symbols-outlined text-[18px] text-[#b8b4a8]"
                      aria-hidden="true"
                    >
                      radio_button_unchecked
                    </span>
                  </span>
                  <span className="mt-2 font-body-sm text-body-sm font-semibold text-on-surface">
                    Super-Admin
                  </span>
                  <input
                    type="radio"
                    name="account_role"
                    value="super_admin"
                    disabled
                    className="sr-only"
                  />
                </label>
              </div>
              <p className="mt-2 font-body-sm text-body-sm text-[#8a887f]">
                Admin and Super Admin roles are assigned by ScholarPath. Public
                sign-up creates an applicant account.
              </p>
            </div>

            {/* Federated sign-up */}
            <div className="mb-5 flex flex-col gap-2.5">
              <button
                type="button"
                className="flex w-full items-center justify-center gap-2.5 rounded-lg border border-[#e3e1dc] bg-white px-4 py-2.5 font-body-sm text-body-sm font-semibold text-on-surface transition-colors hover:bg-surface-container-low active:scale-[0.99]"
              >
                <GoogleIcon />
                <span>Continue with Google</span>
              </button>
              <button
                type="button"
                className="flex w-full items-center justify-center gap-2.5 rounded-lg border border-[#e3e1dc] bg-white px-4 py-2.5 font-body-sm text-body-sm font-semibold text-on-surface transition-colors hover:bg-surface-container-low active:scale-[0.99]"
              >
                <MicrosoftIcon />
                <span>Continue with Microsoft</span>
              </button>
            </div>

            {/* Divider */}
            <div className="relative mb-5 flex items-center justify-center">
              <div className="h-px w-full bg-surface-container" />
              <span className="absolute bg-surface-container-lowest px-3 font-label-sm text-[11px] font-medium tracking-[0.08em] text-[#8a887f] uppercase">
                Or continue with email
              </span>
            </div>

            {/* Registration form: same fields, same names, same handler */}
            <SignUpForm className="flex flex-col gap-4">
              {/* Full name */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="full_name"
                  className="flex items-center justify-between gap-3"
                >
                  <span className={labelClass}>Full Legal Name</span>
                  <span className={hintClass}>
                    Matching passport/transcripts
                  </span>
                </label>
                <input
                  id="full_name"
                  name="full_name"
                  type="text"
                  autoComplete="name"
                  placeholder="e.g. Faisal Ahmed"
                  className={inputClass}
                />
              </div>

              {/* Email */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="email_address"
                  className="flex items-center justify-between gap-3"
                >
                  <span className={labelClass}>Email Address</span>
                  <span className={hintClass}>
                    Verification token will be dispatched
                  </span>
                </label>
                <input
                  id="email_address"
                  name="email_address"
                  type="email"
                  autoComplete="email"
                  placeholder="e.g. faisal.ahmed@example.com"
                  className={inputClass}
                />
              </div>

              {/* Field of study */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="field_of_study"
                  className="flex items-center justify-between gap-3"
                >
                  <span className={labelClass}>Intended Field of Study</span>
                  <span className="font-body-sm text-body-sm font-semibold text-tertiary">
                    Powers AI eligibility filters
                  </span>
                </label>
                <div className="relative">
                  <select
                    id="field_of_study"
                    name="field_of_study"
                    defaultValue=""
                    className={`${inputClass} cursor-pointer appearance-none pr-10`}
                  >
                    <option value="" disabled>
                      Select your discipline...
                    </option>
                    {disciplines.map((discipline) => (
                      <option key={discipline} value={discipline}>
                        {discipline}
                      </option>
                    ))}
                  </select>
                  <span
                    className="material-symbols-outlined pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-[18px] text-[#8a887f]"
                    aria-hidden="true"
                  >
                    expand_more
                  </span>
                </div>
              </div>

              {/* Passwords */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="password_field" className={labelClass}>
                    Password
                  </label>
                  <div className="relative">
                    <PasswordInput
                      id="password_field"
                      name="password"
                      autoComplete="new-password"
                      placeholder="Create password"
                      iconClassName="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[18px] opacity-0"
                      inputClassName={`${inputClass} pr-10`}
                      toggleClassName="absolute right-3 top-1/2 -translate-y-1/2 text-[#8a887f] transition-colors hover:text-on-surface"
                      toggleIconClassName="text-[18px]"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="confirm_password_field"
                    className={labelClass}
                  >
                    Confirm Password
                  </label>
                  <input
                    id="confirm_password_field"
                    name="confirm_password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Repeat password"
                    className={inputClass}
                  />
                </div>
              </div>

              <p className="font-body-sm text-body-sm text-[#8a887f]">
                Must be at least 8 characters
              </p>

              {/* Password security rating (static preview, unchanged) */}
              <div className="flex flex-col gap-2.5 rounded-lg bg-surface-container-low p-3.5">
                <div className="flex items-center justify-between font-label-sm text-label-sm">
                  <span className="text-[#6b6a63]">
                    Password Security Rating:
                  </span>
                  <span className="font-bold text-outline">
                    Moderate requirement
                  </span>
                </div>
                <div className="grid h-1.5 w-full grid-cols-3 gap-1.5 overflow-hidden rounded-full bg-surface-container">
                  <div className="h-full bg-[#b8a400]" />
                  <div className="h-full bg-surface-dim" />
                  <div className="h-full bg-surface-dim" />
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 font-label-sm text-label-sm">
                  {strengthRules.map((rule) => (
                    <span
                      key={rule}
                      className="inline-flex items-center gap-1 text-[#8a887f]"
                    >
                      <span
                        className="material-symbols-outlined text-[14px]"
                        aria-hidden="true"
                      >
                        circle
                      </span>
                      {rule}
                    </span>
                  ))}
                </div>
              </div>

              {/* Terms agreement */}
              <div className="mt-1 flex items-start gap-3">
                <input
                  id="terms_agree"
                  name="terms_agree"
                  type="checkbox"
                  className="mt-1 size-4 shrink-0 cursor-pointer rounded accent-[#6c5e00]"
                />
                <label
                  htmlFor="terms_agree"
                  className="font-body-sm text-body-sm leading-relaxed text-[#6b6a63] select-none"
                >
                  I agree to the{" "}
                  <Link
                    href="#"
                    className="font-medium text-on-surface underline hover:text-[#6c5e00]"
                  >
                    Terms of Service
                  </Link>{" "}
                  and{" "}
                  <Link
                    href="#"
                    className="font-medium text-on-surface underline hover:text-[#6c5e00]"
                  >
                    Privacy Policy
                  </Link>
                  , and understand that academic compatibility assessments are
                  advisory and not official admission guarantees.
                </label>
              </div>

              {/* Deadline alerts */}
              <div className="flex items-start gap-3">
                <input
                  id="deadline_alerts"
                  name="deadline_alerts"
                  type="checkbox"
                  defaultChecked
                  className="mt-1 size-4 shrink-0 cursor-pointer rounded accent-[#6c5e00]"
                />
                <label
                  htmlFor="deadline_alerts"
                  className="font-body-sm text-body-sm leading-relaxed text-[#6b6a63] select-none"
                >
                  Send me verified deadline alerts for my matched scholarship
                  consortia (recommended so call windows are never missed).
                </label>
              </div>

              {/* Primary action: brand yellow from the current palette */}
              <button
                type="submit"
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-primary-container px-6 py-3 font-title-md text-title-md font-bold text-on-surface shadow-sm transition-all hover:bg-[#e8ce09] focus-visible:ring-2 focus-visible:ring-[#b8a400] focus-visible:ring-offset-2 focus-visible:ring-offset-white focus-visible:outline-none active:scale-[0.99]"
              >
                <span>Create Account</span>
                <span
                  className="material-symbols-outlined text-[20px]"
                  aria-hidden="true"
                >
                  arrow_forward
                </span>
              </button>

              {/* Switch to sign in */}
              <div className="pt-1 pb-1 text-center">
                <p className="font-body-md text-body-md text-[#6b6a63]">
                  Already have an account?{" "}
                  <Link
                    href="/sign-in"
                    className="font-body-md text-body-md font-semibold text-on-surface underline underline-offset-2 hover:text-[#6c5e00]"
                  >
                    Sign in
                  </Link>
                </p>
              </div>
            </SignUpForm>
          </div>

          {/* Footer microcopy (screenshot 1) */}
          <p className="mx-auto mt-6 max-w-[420px] text-center font-body-sm text-body-sm leading-relaxed text-[#8a887f]">
            By creating an account, you agree to our{" "}
            <Link
              href="#"
              className="underline underline-offset-2 hover:text-on-surface"
            >
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link
              href="#"
              className="underline underline-offset-2 hover:text-on-surface"
            >
              Privacy Policy
            </Link>
            .
          </p>
        </div>
      </main>
      <Footer />
    </div>
  )
}
