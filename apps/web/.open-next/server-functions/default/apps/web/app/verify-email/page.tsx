"use client"

import { Suspense, useEffect, useState, type FormEvent } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"

import { authClient, authOrigin } from "@/lib/auth-client"
import { frontendCallbackURL } from "@/lib/auth-callback"
import { getAuthenticatedAccount, type AuthenticatedAccount } from "@/lib/auth-state"

type Status = "checking" | "pending" | "success" | "expired" | "failed"

function VerificationContent() {
  const searchParams = useSearchParams()
  const token = searchParams.get("token")
  const error = searchParams.get("error")
  const verified = searchParams.get("verified")

  const [status, setStatus] = useState<Status>("checking")
  const [account, setAccount] = useState<AuthenticatedAccount | null>(null)
  const [email, setEmail] = useState("")
  const [sending, setSending] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  // A token on the web page is handed back to Better Auth with a full browser
  // navigation. Its /api/auth/verify-email endpoint remains the only code that
  // verifies tokens; this page never sets emailVerified or accountStatus.
  useEffect(() => {
    if (!token) return
    try {
      const url = new URL(`${authOrigin()}/api/auth/verify-email`)
      url.searchParams.set("token", token)
      url.searchParams.set("callbackURL", frontendCallbackURL("/verify-email?verified=1"))
      window.location.assign(url.toString())
    } catch {
      setStatus("failed")
    }
  }, [token])

  useEffect(() => {
    if (token) return
    if (error) {
      setStatus(error.toUpperCase().includes("EXPIRED") ? "expired" : "failed")
      return
    }

    let cancelled = false
    void getAuthenticatedAccount()
      .then((value) => {
        if (cancelled) return
        setAccount(value)
        if (value) setEmail(value.email)
        // A missing browser session does NOT mean verification failed: the
        // server verifies the link independently of this page.
        if (verified === "1" || (value?.emailVerified && value.accountStatus === "active")) {
          setStatus("success")
        } else {
          setStatus("pending")
        }
      })
      .catch(() => {
        if (!cancelled) setStatus("pending")
      })
    return () => {
      cancelled = true
    }
  }, [token, error, verified])

  async function resend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (sending) return
    const target = email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)) {
      setNotice("Enter a valid email address.")
      return
    }

    setSending(true)
    setNotice(null)
    try {
      const { error: sendError } = await authClient.sendVerificationEmail({
        email: target,
        callbackURL: frontendCallbackURL("/verify-email?verified=1"),
      })
      if (sendError) {
        setNotice("We couldn't send the email right now. Please try again in a moment.")
        return
      }
      // Deliberately generic: Better Auth applies the same response whether or
      // not the address exists or is already verified.
      setNotice("If that address has an unverified account, a new link is on its way. Check your inbox.")
    } catch {
      setNotice("We couldn't reach the server. Check your connection and try again.")
    } finally {
      setSending(false)
    }
  }

  const continueHref = account?.accountStatus === "active" ? "/dashboard" : "/sign-in"

  return (
    <main className="mx-auto flex min-h-screen max-w-xl items-center px-4">
      <section className="w-full rounded-2xl border border-surface-container-high bg-white p-8 text-center">
        <h1 className="text-2xl font-bold">Email verification</h1>

        {status === "checking" || status === "pending" ? (
          <>
            <p className="mt-3 text-[#6b6a63]">
              {status === "checking"
                ? "Checking your verification status…"
                : "Check your inbox for the verification link. If it expired or did not arrive, you can request another email."}
            </p>
            {!account && status === "pending" ? (
              <p className="mt-2 text-sm text-[#6b6a63]">
                A verification link works even if you are not signed in on this device.
              </p>
            ) : null}
          </>
        ) : null}

        {status === "success" ? (
          <>
            <p className="mt-3 text-[#6b6a63]">
              Your email address has been verified and your account is active.
            </p>
            <Link
              href={continueHref}
              className="mt-6 inline-block rounded-lg bg-primary-container px-6 py-3 font-bold"
            >
              {continueHref === "/dashboard" ? "Go to dashboard" : "Sign in to continue"}
            </Link>
          </>
        ) : null}

        {status === "expired" ? (
          <p className="mt-3 text-[#6b6a63]">
            That verification link has expired. Request a new one below.
          </p>
        ) : null}

        {status === "failed" ? (
          <p className="mt-3 text-[#6b6a63]">
            That verification link is invalid. Request a new one below.
          </p>
        ) : null}

        {status !== "success" && status !== "checking" ? (
          <form onSubmit={resend} className="mt-6 space-y-3 text-left" noValidate>
            <label htmlFor="verify-email-address" className="block font-body-sm text-body-sm font-semibold text-on-surface">
              Email address
            </label>
            <input
              id="verify-email-address"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              readOnly={Boolean(account)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md outline-none"
            />
            <button
              type="submit"
              disabled={sending}
              className="w-full rounded-lg bg-primary-container px-6 py-3 font-bold disabled:opacity-60"
            >
              {sending ? "Sending…" : "Resend verification email"}
            </button>
            {notice ? (
              <p role="status" className="font-body-sm text-body-sm text-on-surface">
                {notice}
              </p>
            ) : null}
          </form>
        ) : null}

        <p className="mt-4">
          <Link href="/sign-in" className="underline">Back to sign in</Link>
        </p>
      </section>
    </main>
  )
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<main className="mx-auto flex min-h-screen max-w-xl items-center px-4"><p className="text-[#6b6a63]">Loading…</p></main>}>
      <VerificationContent />
    </Suspense>
  )
}
