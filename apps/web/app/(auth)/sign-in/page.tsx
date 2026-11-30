import type { Metadata } from "next"
import Link from "next/link"

import { Navbar } from "@/components/landing/Navbar"
import { Footer } from "@/components/landing/Footer"

export const metadata: Metadata = {
  title: "Sign in to ScholarPath",
  description:
    "Access your scholarship applications, transcript evaluations, and verified deadlines in your ScholarPath applicant workspace.",
}

const spotlight = [
  {
    icon: "verified",
    iconBg: "bg-primary-container",
    iconFg: "text-on-primary-container",
    title: "100% Curated Consortia Grants",
    body: "Direct institutional feeds with zero third-party speculation or phantom listings.",
  },
  {
    icon: "auto_read_pause",
    iconBg: "bg-tertiary-container",
    iconFg: "text-on-tertiary-container",
    title: "Instant Transcript Pre-Audit",
    body: "Automated ECTS & GPA standardization matching Erasmus Mundus, Fulbright, and DAAD protocols.",
  },
  {
    icon: "lock_clock",
    iconBg: "bg-surface-container-highest",
    iconFg: "text-on-surface",
    title: "Zero-Knowledge Student Vault",
    body: "Recommendation letters and transcripts secured with military-grade client-side encryption.",
  },
]

const consortiumAvatars = [
  { label: "EU", className: "bg-primary-container text-on-primary-container" },
  { label: "DA", className: "bg-tertiary text-on-tertiary" },
  { label: "OX", className: "bg-surface-container-highest text-on-surface" },
  { label: "+8", className: "bg-inverse-primary text-on-primary-fixed-variant" },
]

function GoogleIcon() {
  return (
    <svg className="size-4" viewBox="0 0 24 24" aria-hidden="true">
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
    <svg className="size-4" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#F25022" d="M2 2h9.5v9.5H2z" />
      <path fill="#7FBA00" d="M12.5 2H22v9.5h-9.5z" />
      <path fill="#00A4EF" d="M2 12.5h9.5V22H2z" />
      <path fill="#FFB900" d="M12.5 12.5H22V22h-9.5z" />
    </svg>
  )
}

export default function SignInPage() {
  return (
    <div className="flex min-h-screen flex-col bg-surface font-body-md text-body-md text-on-surface [color-scheme:light]">
      <Navbar />

      <main className="w-full flex-1 bg-surface pt-16">
        <div className="mx-auto w-full max-w-7xl px-6 py-8 lg:px-12 lg:py-12">
          <div className="grid grid-cols-1 items-stretch gap-8 md:grid-cols-12 lg:gap-12">
            {/* Left panel: spotlight & trust (hidden below 768px) */}
            <div className="relative hidden flex-col justify-between overflow-hidden rounded-xl bg-inverse-surface p-8 text-inverse-on-surface shadow-xl md:col-span-5 md:flex lg:p-10">
              <div className="pointer-events-none absolute -right-24 -top-24 size-80 rounded-full bg-primary-container/10 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-20 -left-20 size-64 rounded-full bg-tertiary-container/10 blur-2xl" />

              <div className="relative z-10 flex flex-col">
                <div className="mb-8 inline-flex items-center gap-space-xs self-start rounded-full bg-surface-container-lowest/10 px-3 py-1.5 backdrop-blur-md">
                  <span className="size-2 animate-pulse rounded-full bg-primary-container" />
                  <span className="font-label-sm text-label-sm uppercase tracking-wider text-primary-fixed">
                    Intake 2027&ndash;2028 Window Active
                  </span>
                </div>

                <h2 className="mb-4 font-headline-xl text-headline-xl-mobile tracking-tight text-surface-container-lowest lg:text-headline-xl">
                  Accelerate your verified scholarship pathway.
                </h2>
                <p className="mb-8 font-body-lg text-body-lg text-surface-dim">
                  Manage your credentials, AI-matched transcript prerequisites, and deadlines across 450+ global
                  academic consortia in a singular, auditable vault.
                </p>

                <div className="mb-8 space-y-4">
                  {spotlight.map((item) => (
                    <div
                      key={item.title}
                      className="flex items-start gap-space-md rounded-lg bg-surface-container-lowest/5 p-4 backdrop-blur-sm"
                    >
                      <span
                        className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${item.iconBg} ${item.iconFg}`}
                      >
                        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                          {item.icon}
                        </span>
                      </span>
                      <div className="min-w-0">
                        <h4 className="font-title-md text-title-md text-surface-container-lowest">{item.title}</h4>
                        <p className="mt-0.5 font-body-sm text-body-sm text-surface-dim">{item.body}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="relative z-10 mt-4 rounded-lg bg-surface-container-lowest/5 p-4 pt-6">
                <div className="mb-3 flex items-center justify-between">
                  <span className="font-label-sm text-label-sm uppercase tracking-wider text-surface-dim">
                    Active Consortium Activity
                  </span>
                  <span className="font-label-sm text-label-sm font-bold text-tertiary-fixed">Live Sync</span>
                </div>
                <div className="mb-3 flex items-center gap-space-sm">
                  <div className="flex -space-x-2">
                    {consortiumAvatars.map((avatar) => (
                      <span
                        key={avatar.label}
                        className={`flex size-7 items-center justify-center rounded-full font-label-md text-label-md shadow-sm ${avatar.className}`}
                      >
                        {avatar.label}
                      </span>
                    ))}
                  </div>
                  <span className="truncate font-body-sm text-body-sm text-surface-dim">
                    1,420 grants verified this morning
                  </span>
                </div>
                <div className="flex h-8 w-full items-center">
                  <svg
                    className="h-full w-full overflow-visible text-primary-container"
                    fill="none"
                    preserveAspectRatio="none"
                    viewBox="0 0 200 30"
                    aria-hidden="true"
                  >
                    <path
                      d="M0 24 C 20 22, 40 28, 60 18 C 80 8, 100 20, 120 14 C 140 8, 160 12, 180 4 L 200 7"
                      stroke="currentColor"
                      strokeLinecap="round"
                      strokeWidth={2.5}
                    />
                    <path
                      className="text-primary-container/10"
                      d="M0 24 C 20 22, 40 28, 60 18 C 80 8, 100 20, 120 14 C 140 8, 160 12, 180 4 L 200 7 L 200 30 L 0 30 Z"
                      fill="currentColor"
                    />
                  </svg>
                </div>
              </div>
            </div>

            {/* Right panel: sign-in form */}
            <div className="flex flex-col justify-center md:col-span-7">
              <div className="rounded-xl bg-surface-container-lowest p-8 shadow-sm lg:p-12">
                <div className="mb-6 flex flex-col justify-between gap-space-sm sm:flex-row sm:items-center">
                  <div>
                    <span className="font-label-md text-label-md uppercase tracking-wider text-[#5f5e5e]">
                      Applicant Workspace
                    </span>
                    <h1 className="mt-0.5 font-headline-lg text-headline-lg-mobile tracking-tight text-on-surface lg:text-headline-lg">
                      Sign in to ScholarPath
                    </h1>
                  </div>
                  <div className="self-start rounded-full bg-secondary-container px-3 py-1 font-label-sm text-label-sm font-semibold text-on-secondary-container sm:self-center">
                    Cycle: 2027&ndash;2028 Academic Intake
                  </div>
                </div>

                <p className="mb-8 font-body-md text-body-md text-[#5f5e5e]">
                  Access your applications, transcript evaluations, and verified deadlines.
                </p>

                {/* Federated sign-in */}
                <div className="mb-6 grid grid-cols-1 gap-space-sm sm:grid-cols-2">
                  <button
                    type="button"
                    className="flex items-center justify-center gap-space-sm rounded-lg bg-surface-container-low px-4 py-3 transition-all hover:bg-surface-container"
                  >
                    <GoogleIcon />
                    <span className="font-title-md text-title-md text-on-surface">Continue with Google</span>
                  </button>
                  <button
                    type="button"
                    className="flex items-center justify-center gap-space-sm rounded-lg bg-surface-container-low px-4 py-3 transition-all hover:bg-surface-container"
                  >
                    <MicrosoftIcon />
                    <span className="font-title-md text-title-md text-on-surface">Continue With Microsoft</span>
                  </button>
                </div>

                {/* Divider */}
                <div className="mb-6 flex items-center gap-3">
                  <div className="h-px flex-1 bg-surface-container-high" />
                  <span className="whitespace-nowrap text-center font-body-sm text-body-sm text-[#5f5e5e]">
                    Or continue with institutional or personal email
                  </span>
                  <div className="h-px flex-1 bg-surface-container-high" />
                </div>

                {/* Credentials */}
                <div className="space-y-5">
                  <div>
                    <label htmlFor="email" className="mb-1.5 block font-title-md text-title-md text-on-surface">
                      Email address
                    </label>
                    <div className="relative flex items-center">
                      <span
                        className="material-symbols-outlined pointer-events-none absolute left-3.5 text-[20px] text-[#5f5e5e]"
                        aria-hidden="true"
                      >
                        mail
                      </span>
                      <input
                        id="email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        placeholder="e.g. faisal.ahmed@example.com"
                        className="w-full rounded-lg bg-surface-container-low py-3 pl-11 pr-4 font-body-md text-body-md text-on-surface outline-none transition-all placeholder:text-[#5f5e5e] focus:bg-surface-container-lowest focus:ring-2 focus:ring-on-surface"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label htmlFor="password" className="font-title-md text-title-md text-on-surface">
                        Password
                      </label>
                      <Link
                        href="#"
                        className="font-body-sm text-body-sm font-medium text-[#6c5e00] transition-colors hover:underline"
                      >
                        Forgot password?
                      </Link>
                    </div>
                    <div className="relative flex items-center">
                      <span
                        className="material-symbols-outlined pointer-events-none absolute left-3.5 text-[20px] text-[#5f5e5e]"
                        aria-hidden="true"
                      >
                        lock
                      </span>
                      <input
                        id="password"
                        name="password"
                        type="password"
                        autoComplete="current-password"
                        placeholder="••••••••••••"
                        className="w-full rounded-lg bg-surface-container-low py-3 pl-11 pr-11 font-body-md text-body-md text-on-surface outline-none transition-all placeholder:text-[#5f5e5e] focus:bg-surface-container-lowest focus:ring-2 focus:ring-on-surface"
                      />
                      <button
                        type="button"
                        aria-label="Toggle password visibility"
                        className="absolute right-3.5 p-1 text-[#5f5e5e] transition-colors hover:text-on-surface"
                      >
                        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                          visibility
                        </span>
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <label className="group flex cursor-pointer select-none items-center gap-space-sm">
                      <input
                        type="checkbox"
                        defaultChecked
                        className="size-4 cursor-pointer rounded accent-[#6c5e00]"
                      />
                      <span className="font-body-sm text-body-sm text-on-surface-variant transition-colors group-hover:text-on-surface">
                        Remember this device for 30 days
                      </span>
                    </label>
                    <div className="group relative inline-flex cursor-pointer items-center">
                      <span
                        className="material-symbols-outlined text-[18px] text-[#5f5e5e] hover:text-on-surface"
                        aria-hidden="true"
                      >
                        help_outline
                      </span>
                      <div className="pointer-events-none absolute bottom-full right-0 z-20 mb-2 w-56 rounded-lg bg-inverse-surface p-2.5 font-body-sm text-body-sm font-normal text-inverse-on-surface opacity-0 shadow-xl transition-opacity duration-200 group-hover:opacity-100">
                        Tokens expire automatically if hardware signature or geographical IP changes abruptly.
                      </div>
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="button"
                      className="flex w-full items-center justify-center gap-space-sm rounded-full bg-primary-container px-6 py-3.5 font-title-lg text-title-lg font-bold text-on-surface shadow-sm transition-all hover:brightness-95 active:scale-[0.98]"
                    >
                      <span>Sign In to Workspace</span>
                      <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                        arrow_forward
                      </span>
                    </button>
                  </div>
                </div>

                <div className="pt-6 text-center">
                  <span className="font-body-md text-body-md text-[#5f5e5e]">
                    Don&apos;t have a ScholarPath account?{" "}
                  </span>
                  <Link
                    href="/sign-up"
                    className="ml-1 font-title-md text-title-md font-bold text-on-surface hover:underline"
                  >
                    Create free account
                  </Link>
                </div>

                <div className="mt-8 flex flex-col items-start gap-space-md rounded-xl bg-surface-container-low p-4 sm:flex-row sm:items-center">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-tertiary-container text-on-tertiary-container">
                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                      security
                    </span>
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      <span className="font-title-md text-title-md font-semibold text-on-surface">
                        Private &amp; Confidential Vault
                      </span>
                      <span className="rounded bg-tertiary px-2 py-0.5 font-label-sm text-label-sm font-semibold text-on-tertiary">
                        FERPA Aligned
                      </span>
                      <span className="rounded bg-surface-container-high px-2 py-0.5 font-label-sm text-label-sm font-semibold text-on-surface-variant">
                        GDPR Verified
                      </span>
                    </div>
                    <p className="font-body-sm text-body-sm text-[#5f5e5e]">
                      Your uploaded transcripts, statements, and identity documents are stored in client-side isolated
                      vaults. We never monetize or distribute student data.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}
