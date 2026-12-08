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

export default async function SignUpPage() {
  const session = await getPageSession()

  if (session?.user) {
    // Already authenticated: send them to their dashboard instead of showing the sign-up form.
    redirect(
      session.user.role === "admin" || session.user.role === "super_admin"
        ? "/admin/dashboard"
        : "/dashboard"
    )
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
