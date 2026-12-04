import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { redirect } from "next/navigation"

import { Button } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"

import { PasswordInput } from "@/components/auth/password-input"
import { SignInForm } from "@/components/auth/sign-in-form"
import logo from "@/app/assets/scholarpath-Logo.png"
import { Navbar } from "@/components/landing/Navbar"
import { Footer } from "@/components/landing/Footer"
import { getPageSession } from "@/lib/page-session"

export const metadata: Metadata = {
  title: "Sign in to ScholarPath",
  description:
    "Access your scholarship applications, transcript evaluations, and verified deadlines in your ScholarPath applicant workspace.",
}

// Screenshot 1 input style: plain white field, thin neutral border, no leading
// icon. Focus uses the brand yellow so the form still feels like ScholarPath.
const inputClass =
  "w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface transition-colors placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"

const labelClass = "font-body-sm text-body-sm font-semibold text-on-surface"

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

export default async function SignInPage() {
  const session = await getPageSession()

  if (session?.user) {
    // Already authenticated: send them home instead of showing the sign-in form.
    redirect("/")
  }

  return (
    <div className="flex min-h-screen flex-col bg-surface-container-low font-body-md text-body-md text-on-surface [color-scheme:light]">
      <Navbar />

      {/* pt-16 offsets the fixed header; the inner py-12 keeps the 48px gap
          above and below the card on both auth pages. */}
      <main className="flex flex-1 justify-center px-4 pt-16">
        <div className="w-full max-w-[480px] py-12">
          <Card className="gap-0 rounded-2xl border border-[#e7e5e0] bg-white p-0 shadow-[0_1px_3px_rgba(0,0,0,0.05)] ring-0">
            <div className="p-6 sm:p-8">
              {/* Brand + heading */}
              <div className="mb-7 flex flex-col items-center text-center">
                <Link
                  href="/"
                  className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5d90a]"
                >
                  <Image src={logo} alt="ScholarPath" priority className="h-8 w-auto" />
                </Link>
                <h1 className="mt-5 text-[28px] font-bold leading-tight tracking-tight text-on-surface">
                  Welcome back
                </h1>
                <p className="mt-1.5 font-body-md text-body-md text-[#6b6a63]">
                  Sign in to your ScholarPath workspace.
                </p>
              </div>

              {/* Federated sign-in */}
              <div className="mb-5 flex flex-col gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 w-full justify-center gap-2.5 rounded-lg border border-[#e3e1dc] bg-white font-body-sm text-body-sm font-semibold text-on-surface hover:bg-surface-container-low hover:text-on-surface dark:border-[#e3e1dc] dark:bg-white dark:hover:bg-surface-container-low dark:hover:text-on-surface"
                >
                  <GoogleIcon />
                  <span>Continue with Google</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 w-full justify-center gap-2.5 rounded-lg border border-[#e3e1dc] bg-white font-body-sm text-body-sm font-semibold text-on-surface hover:bg-surface-container-low hover:text-on-surface dark:border-[#e3e1dc] dark:bg-white dark:hover:bg-surface-container-low dark:hover:text-on-surface"
                >
                  <MicrosoftIcon />
                  <span>Continue with Microsoft</span>
                </Button>
              </div>

              {/* Divider */}
              <div className="relative mb-5 flex items-center justify-center">
                <div className="h-px w-full bg-surface-container" />
                <span className="absolute bg-white px-3 font-label-sm text-[11px] font-medium uppercase tracking-[0.08em] text-[#8a887f]">
                  Or continue with email
                </span>
              </div>

              {/* Credentials: same fields, names and handler as before */}
              <SignInForm className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="email" className={labelClass}>
                    Email address
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="m@example.com"
                    className={inputClass}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-3">
                    <label htmlFor="password" className={labelClass}>
                      Password
                    </label>
                    <Link
                      href="#"
                      className="font-body-sm text-body-sm font-medium text-[#6c5e00] underline underline-offset-2 transition-colors hover:text-on-surface"
                    >
                      Forgot password?
                    </Link>
                  </div>
                  <div className="relative">
                    <PasswordInput
                      id="password"
                      name="password"
                      autoComplete="current-password"
                      placeholder="••••••••••••"
                      inputClassName={`${inputClass} pr-10`}
                      iconClassName="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[18px] opacity-0"
                      toggleClassName="absolute right-3 top-1/2 -translate-y-1/2 text-[#8a887f] transition-colors hover:text-on-surface"
                      toggleIconClassName="text-[18px]"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <label className="group flex cursor-pointer select-none items-center gap-2.5">
                    <input
                      type="checkbox"
                      name="remember_me"
                      defaultChecked
                      className="size-4 cursor-pointer rounded accent-[#6c5e00]"
                    />
                    <span className="font-body-sm text-body-sm text-[#6b6a63] transition-colors group-hover:text-on-surface">
                      Remember this device for 30 days
                    </span>
                  </label>
                  <div className="group relative inline-flex cursor-pointer items-center">
                    <span
                      className="material-symbols-outlined text-[18px] text-[#8a887f] hover:text-on-surface"
                      aria-hidden="true"
                    >
                      help_outline
                    </span>
                    <div className="pointer-events-none absolute bottom-full right-0 z-20 mb-2 w-56 rounded-lg bg-inverse-surface p-2.5 font-body-sm text-body-sm font-normal text-inverse-on-surface opacity-0 shadow-xl transition-opacity duration-200 group-hover:opacity-100">
                      Tokens expire automatically if hardware signature or geographical IP changes abruptly.
                    </div>
                  </div>
                </div>

                {/* Primary action: brand yellow from the current palette */}
                <Button
                  type="submit"
                  className="mt-2 h-11 w-full gap-2 rounded-lg bg-primary-container font-body-sm text-body-sm font-bold text-on-surface shadow-sm hover:bg-[#e8ce09] focus-visible:border-[#b8a400] focus-visible:ring-[#f5d90a]/40"
                >
                  <span>Sign in</span>
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    arrow_forward
                  </span>
                </Button>

                {/* Switch to sign up */}
                <div className="pb-1 pt-1 text-center">
                  <p className="font-body-md text-body-md text-[#6b6a63]">
                    Don&apos;t have an account?{" "}
                    <Link
                      href="/sign-up"
                      className="font-body-md text-body-md font-semibold text-on-surface underline underline-offset-2 hover:text-[#6c5e00]"
                    >
                      Sign up
                    </Link>
                  </p>
                </div>
              </SignInForm>
            </div>
          </Card>
        </div>
      </main>

      <Footer />
    </div>
  )
}
