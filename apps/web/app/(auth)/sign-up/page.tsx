import type { Metadata } from "next"
import Link from "next/link"

import { Navbar } from "@/components/landing/Navbar"
import { Footer } from "@/components/landing/Footer"

export const metadata: Metadata = {
  title: "Create your ScholarPath account",
  description:
    "Join 45,000+ international Master's applicants discovering verified fully funded scholarships and evaluating coursework compatibility.",
}

const spotlight = [
  {
    icon: "document_scanner",
    iconBg: "bg-primary-container",
    iconFg: "text-on-primary-container",
    title: "OCR Transcript Prerequisite Matching",
    body: "Detects syllabus credits and ECTS gaps instantly across Erasmus, German, and UK degree specifications.",
  },
  {
    icon: "verified",
    iconBg: "bg-tertiary-fixed",
    iconFg: "text-on-tertiary-fixed",
    title: "1,200+ Verified Consortia Grants",
    body: "Curated deadlines with no expired links: Erasmus Mundus Joint Masters, DAAD, Commonwealth, and Stipendium Hungaricum.",
  },
  {
    icon: "inventory_2",
    iconBg: "bg-surface-container-highest",
    iconFg: "text-on-surface",
    title: "Private Document Vault",
    body: "Centralized encrypted repository for your SOP drafts, CV variants, and certified English language test scores.",
  },
]

const metrics = [
  { value: "€42.8M+", tone: "text-primary-fixed", label: "Funding Mapped" },
  { value: "94.2%", tone: "text-on-primary", label: "Coursework Match" },
  { value: "134", tone: "text-tertiary-fixed", label: "Countries Represented" },
]

const disciplines = [
  "Computer Science, Artificial Intelligence & Data",
  "Mechanical, Mechatronics & Renewable Engineering",
  "International Relations, Public Policy & Economics",
  "Biomedical Engineering, Public Health & Genetics",
  "Climate Science, Ecology & Sustainable Resources",
  "Digital Humanities, Linguistics & Cultural Heritage",
]

const strengthRules = ["8+ characters", "Number", "Special symbol"]

const inputClass =
  "w-full rounded-xl bg-surface py-3 pl-10 pr-4 font-body-md text-body-md text-on-surface shadow-[inset_0_2px_4px_rgba(0,0,0,0.05)] transition-colors placeholder:text-outline focus:bg-surface-container-lowest focus:outline-none"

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

export default function SignUpPage() {
  return (
    <div className="flex min-h-screen flex-col bg-surface font-body-md text-body-md text-on-surface [color-scheme:light]">
      <Navbar />

      <main className="w-full flex-1 bg-surface pt-16">
        <div className="mx-auto w-full max-w-7xl px-6 py-8 lg:px-12 lg:py-12">
          {/* Top cohort notification pill (desktop/tablet) */}
          <div className="mb-8 hidden flex-wrap items-center justify-between gap-4 md:flex">
            <div className="inline-flex items-center gap-2 rounded-full bg-primary-container/30 px-3.5 py-1.5 font-label-md text-label-md text-on-primary-fixed">
              <span className="inline-block size-2 animate-pulse rounded-full bg-primary-container" />
              <span>Admissions Season Active</span>
              <span className="text-outline">&bull;</span>
              <span className="font-title-md">&#10022; Registering for 2027&ndash;2028 Scholarship Intake</span>
            </div>
            <div className="flex items-center gap-2 font-label-md text-label-md text-[#5f5e5e]">
              <span className="material-symbols-outlined text-[16px] text-tertiary" aria-hidden="true">
                lock
              </span>
              <span>256-bit SSL Vault Architecture</span>
              <span className="text-outline">&bull;</span>
              <span>Free Tier Unlimited Access</span>
            </div>
          </div>

          {/* Master split panel */}
          <div className="grid grid-cols-1 items-start gap-8 md:grid-cols-12 lg:gap-12">
            {/* Left column — hidden below 768px */}
            <section className="hidden flex-col gap-6 md:col-span-5 md:flex">
              <div className="relative overflow-hidden rounded-2xl bg-inverse-surface p-8 text-inverse-on-surface shadow-xl">
                <div className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-primary-container/15 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-12 -left-12 size-48 rounded-full bg-tertiary-container/10 blur-2xl" />

                <div className="relative z-10 flex flex-col">
                  <span className="mb-3 font-label-sm text-label-sm uppercase tracking-widest text-primary-fixed">
                    Academic Discovery Infrastructure
                  </span>
                  <h2 className="mb-4 font-headline-xl text-headline-xl font-bold leading-tight tracking-tight text-on-primary">
                    Join 45,000+ international Master&rsquo;s applicants targeting 2027&ndash;2028 cohorts.
                  </h2>
                  <p className="mb-8 font-body-md text-body-md text-surface-dim">
                    ScholarPath bridges the gap between fragmented university requirements and competitive funded
                    opportunities across the EU, UK, and global consortia.
                  </p>

                  <div className="flex flex-col gap-3">
                    {spotlight.map((item) => (
                      <div
                        key={item.title}
                        className="group flex items-start gap-3.5 rounded-xl bg-inverse-surface/60 p-4 shadow-sm backdrop-blur-sm transition-colors hover:bg-inverse-surface/90"
                      >
                        <span
                          className={`flex size-9 shrink-0 items-center justify-center rounded-lg shadow-sm ${item.iconBg} ${item.iconFg}`}
                        >
                          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                            {item.icon}
                          </span>
                        </span>
                        <div>
                          <h3 className="font-title-md text-title-md text-on-primary">{item.title}</h3>
                          <p className="mt-0.5 font-body-sm text-body-sm text-surface-dim">{item.body}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-6 grid grid-cols-3 gap-3 pt-6">
                    {metrics.map((metric) => (
                      <div key={metric.label} className="flex flex-col">
                        <span className={`font-headline-md text-headline-md tracking-tight ${metric.tone}`}>
                          {metric.value}
                        </span>
                        <span className="font-label-sm text-label-sm text-surface-dim">{metric.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Verified scholar testimonial */}
              <div className="relative flex flex-col gap-4 rounded-2xl bg-surface-container-lowest p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="flex size-11 items-center justify-center rounded-full bg-primary-container font-display text-sm font-bold text-on-primary-fixed shadow-inner">
                      ER
                    </span>
                    <div>
                      <p className="font-title-md text-title-md text-on-surface">Elena Rostova</p>
                      <p className="font-body-sm text-body-sm text-[#5f5e5e]">
                        Erasmus Mundus Scholar &bull; Cohort 2024&ndash;2026
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-tertiary-container/30 px-2.5 py-1 font-label-sm text-label-sm text-tertiary">
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                      check_circle
                    </span>
                    Verified Winner
                  </span>
                </div>
                <p className="font-body-md text-body-md italic text-on-surface">
                  &ldquo;ScholarPath picked up an ECTS credit gap in my Statistics coursework that three previous
                  counselors had completely missed. I made up the difference in time and won the 100% tuition
                  grant.&rdquo;
                </p>
                <div className="flex items-center justify-between font-label-sm text-label-sm text-[#5f5e5e]">
                  <span>M.Sc. Intelligent Field Robotics (FIR)</span>
                  <span>University of Girona &amp; NTNU</span>
                </div>
              </div>

              {/* System architecture seal */}
              <div className="flex items-center gap-3 rounded-xl bg-surface-container-low p-4 font-body-sm text-body-sm text-[#5f5e5e]">
                <span className="material-symbols-outlined shrink-0 text-[22px] text-tertiary" aria-hidden="true">
                  shield_with_heart
                </span>
                <span>Endorsed by international alumni networks across 28 European and Commonwealth universities.</span>
              </div>
            </section>

            {/* Right column — registration form */}
            <section className="md:col-span-7">
              <div className="flex flex-col rounded-2xl bg-surface-container-lowest p-8 shadow-sm lg:p-10">
                <div className="mb-6">
                  <span className="font-label-md text-label-md uppercase tracking-wider text-[#5f5e5e]">
                    Candidate Onboarding
                  </span>
                  <h1 className="mb-2 mt-1 font-headline-xl text-headline-xl-mobile tracking-tight text-on-surface md:text-headline-xl">
                    Create your ScholarPath account
                  </h1>
                  <p className="font-body-md text-body-md text-on-surface-variant">
                    Start discovering verified fully funded scholarships and evaluating your coursework compatibility.
                  </p>
                </div>

                {/* Federated sign-up */}
                <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-surface-container-low px-4 py-3 font-title-md text-title-md text-on-surface transition-all hover:bg-surface-container active:scale-[0.99]"
                  >
                    <GoogleIcon />
                    <span>Sign up with Google</span>
                  </button>
                  <button
                    type="button"
                    className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-surface-container-low px-4 py-3 font-title-md text-title-md text-on-surface transition-all hover:bg-surface-container active:scale-[0.99]"
                  >
                    <MicrosoftIcon />
                    <span>Sign Up with Microsoft</span>
                  </button>
                </div>

                {/* Divider */}
                <div className="relative mb-6 flex items-center justify-center">
                  <div className="h-px w-full bg-surface-container" />
                  <span className="absolute bg-surface-container-lowest px-4 font-label-sm text-label-sm uppercase tracking-wider text-[#5f5e5e]">
                    Or register with email
                  </span>
                </div>

                {/* Registration form (UI only) */}
                <div className="flex flex-col gap-4">
                  {/* Full name */}
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="full_name"
                      className="flex items-center justify-between font-title-md text-title-md text-on-surface"
                    >
                      <span>Full Legal Name</span>
                      <span className="font-label-sm text-label-sm text-[#5f5e5e]">
                        Matching your passport/transcripts
                      </span>
                    </label>
                    <div className="relative">
                      <span
                        className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[18px] text-[#5f5e5e]"
                        aria-hidden="true"
                      >
                        badge
                      </span>
                      <input
                        id="full_name"
                        name="full_name"
                        type="text"
                        autoComplete="name"
                        placeholder="e.g. Faisal Ahmed"
                        className={inputClass}
                      />
                    </div>
                  </div>

                  {/* Email */}
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="email_address"
                      className="flex items-center justify-between font-title-md text-title-md text-on-surface"
                    >
                      <span>Email Address</span>
                      <span className="font-label-sm text-label-sm text-[#5f5e5e]">
                        Verification token will be dispatched
                      </span>
                    </label>
                    <div className="relative">
                      <span
                        className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[18px] text-[#5f5e5e]"
                        aria-hidden="true"
                      >
                        alternate_email
                      </span>
                      <input
                        id="email_address"
                        name="email_address"
                        type="email"
                        autoComplete="email"
                        placeholder="e.g. faisal.ahmed@example.com"
                        className={inputClass}
                      />
                    </div>
                  </div>

                  {/* Field of study */}
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="field_of_study"
                      className="flex items-center justify-between font-title-md text-title-md text-on-surface"
                    >
                      <span>Intended Field of Study</span>
                      <span className="font-label-sm text-label-sm font-semibold text-tertiary">
                        Powers AI eligibility filters
                      </span>
                    </label>
                    <div className="relative">
                      <span
                        className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[18px] text-[#5f5e5e]"
                        aria-hidden="true"
                      >
                        category
                      </span>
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
                        className="material-symbols-outlined pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[18px] text-[#5f5e5e]"
                        aria-hidden="true"
                      >
                        expand_more
                      </span>
                    </div>
                  </div>

                  {/* Passwords */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="password_field" className="font-title-md text-title-md text-on-surface">
                        Password
                      </label>
                      <div className="relative">
                        <span
                          className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[18px] text-[#5f5e5e]"
                          aria-hidden="true"
                        >
                          lock
                        </span>
                        <input
                          id="password_field"
                          name="password"
                          type="password"
                          autoComplete="new-password"
                          placeholder="Create secure password"
                          className={`${inputClass} pr-10`}
                        />
                        <button
                          type="button"
                          aria-label="Toggle password visibility"
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5f5e5e] hover:text-on-surface"
                        >
                          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                            visibility
                          </span>
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="confirm_password_field" className="font-title-md text-title-md text-on-surface">
                        Confirm Password
                      </label>
                      <div className="relative">
                        <span
                          className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[18px] text-[#5f5e5e]"
                          aria-hidden="true"
                        >
                          check_circle
                        </span>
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
                  </div>

                  {/* Password security rating (static preview) */}
                  <div className="flex flex-col gap-2.5 rounded-xl bg-surface-container-low p-3.5">
                    <div className="flex items-center justify-between font-label-sm text-label-sm">
                      <span className="text-[#5f5e5e]">Password Security Rating:</span>
                      <span className="font-bold text-outline">Moderate requirement</span>
                    </div>
                    <div className="grid h-1.5 w-full grid-cols-3 gap-1.5 overflow-hidden rounded-full bg-surface-container">
                      <div className="h-full bg-surface-dim" />
                      <div className="h-full bg-surface-dim" />
                      <div className="h-full bg-surface-dim" />
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 font-label-sm text-label-sm">
                      {strengthRules.map((rule) => (
                        <span key={rule} className="inline-flex items-center gap-1 text-[#5f5e5e]">
                          <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                            circle
                          </span>
                          {rule}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Terms agreement */}
                  <div className="mt-2 flex items-start gap-3">
                    <input
                      id="terms_agree"
                      name="terms_agree"
                      type="checkbox"
                      className="mt-1 size-4 shrink-0 cursor-pointer rounded accent-[#6c5e00]"
                    />
                    <label
                      htmlFor="terms_agree"
                      className="select-none font-body-sm text-body-sm leading-relaxed text-[#5f5e5e]"
                    >
                      I agree to the{" "}
                      <Link href="#" className="font-medium text-on-surface underline hover:text-[#6c5e00]">
                        Terms of Service
                      </Link>{" "}
                      and{" "}
                      <Link href="#" className="font-medium text-on-surface underline hover:text-[#6c5e00]">
                        Privacy Policy
                      </Link>
                      , and understand that academic compatibility assessments are advisory and not official admission
                      guarantees.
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
                      className="select-none font-body-sm text-body-sm leading-relaxed text-[#5f5e5e]"
                    >
                      Send me verified deadline alerts for my matched scholarship consortia (recommended so call windows
                      are never missed).
                    </label>
                  </div>

                  {/* Primary action */}
                  <button
                    type="button"
                    className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-primary-container px-6 py-3.5 font-title-lg text-title-lg font-bold text-on-surface shadow-md transition-all hover:scale-[0.99] hover:bg-primary-fixed active:scale-[0.97]"
                  >
                    <span>Create Free Applicant Account</span>
                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                      arrow_forward
                    </span>
                  </button>

                  {/* Switch to sign in */}
                  <div className="pb-1 pt-2 text-center">
                    <p className="font-body-md text-body-md text-[#5f5e5e]">
                      Already have an account?{" "}
                      <Link
                        href="/sign-in"
                        className="ml-1 font-title-md text-title-md font-bold text-on-surface hover:underline"
                      >
                        Sign in &rarr;
                      </Link>
                    </p>
                  </div>
                </div>

                {/* Reassurance notice */}
                <div className="mt-6 flex items-start gap-3 rounded-xl bg-surface-container-low p-4">
                  <span
                    className="material-symbols-outlined mt-0.5 shrink-0 text-[20px] text-tertiary"
                    aria-hidden="true"
                  >
                    verified_user
                  </span>
                  <div className="flex flex-col gap-0.5">
                    <span className="font-label-md text-label-md font-bold text-on-surface">
                      Zero Speculation &amp; Absolute Data Privacy
                    </span>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">
                      Your transcripts and personal records remain strictly confidential and encrypted under GDPR
                      standards. We never sell profile data to unregulated third-party recruiters.
                    </p>
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Bottom institutional recognition bar (desktop/tablet) */}
          <div className="mt-12 hidden flex-col items-center justify-between gap-6 pt-8 font-body-sm text-body-sm text-[#5f5e5e] md:flex md:flex-row">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-label-sm text-label-sm font-semibold uppercase tracking-wider text-outline">
                Evaluated Against Program Frameworks:
              </span>
              <div className="flex items-center gap-4 font-title-md text-title-md text-on-surface">
                <span>Erasmus+ EMJM</span>
                <span className="text-outline">&bull;</span>
                <span>DAAD EPOS</span>
                <span className="text-outline">&bull;</span>
                <span>Chevening UK</span>
                <span className="text-outline">&bull;</span>
                <span>Eiffel France</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-block size-2 rounded-full bg-tertiary" />
              <span>Advisory Engine Version 4.8.2 Active</span>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}
