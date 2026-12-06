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

export default async function SignInPage() {
  const session = await getPageSession()

  if (session?.user) {
    // Already authenticated: send them to their dashboard instead of showing the sign-in form.
    redirect(
      session.user.role === "admin" || session.user.role === "super_admin"
        ? "/admin/dashboard"
        : "/dashboard"
    )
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
                      href="/forgot-password"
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
