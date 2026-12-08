"use client"

import { useEffect, useState } from "react"
import Link from "next/link"

import { authClient, authOrigin } from "@/lib/auth-client"
import { frontendCallbackURL } from "@/lib/auth-callback"
import { getAuthenticatedAccount } from "@/lib/auth-state"
import {
  classifyVerificationError,
  hasVerificationToken,
  isVerifiedAccount,
  type VerificationStatus,
} from "@/lib/verification-state"

export default function VerifyEmailPage() {
  const [email, setEmail] = useState("")
  const [role, setRole] = useState<string>("applicant")
  const [status, setStatus] = useState<VerificationStatus>("checking")
  const [sending, setSending] = useState(false)

  useEffect(() => {
    let cancelled = false
    const params = new URLSearchParams(window.location.search)
    const token = params.get("token")
    const error = params.get("error")
    
    // `?token=` is NOT trusted or decoded. Hand it back to Better Auth's own
    // /api/auth/verify-email endpoint; it verifies the token server-side and
    // redirects back. No token is logged.
    if (hasVerificationToken(token)) {
      try {
        const url = new URL(`${authOrigin()}/api/auth/verify-email`)
        url.searchParams.set("token", token ?? "")
        url.searchParams.set("callbackURL", frontendCallbackURL("/verify-email?verified=1"))
        window.location.assign(url.toString())
      } catch {
        setStatus("failed")
      }
      return () => { cancelled = true }
    }

    // Better Auth on error appends `?error=...`; classify safely.
    const verificationError = classifyVerificationError(error)

    void (async () => {
      // Authoritative account state from /api/me (server-validated). Never show
      // success just because `?verified=1` is present, nor when API is down.
      let account = null as Awaited<ReturnType<typeof getAuthenticatedAccount>>
      try {
        account = await getAuthenticatedAccount()
      } catch {
        account = null
      }
      if (cancelled) return
      if (account) {
        setEmail(account.email)
        setRole(account.role)
      }

      if (verificationError) {
        setStatus(verificationError)
        return
      }
      // `?verified=1` still requires authoritative verified state.
      if (isVerifiedAccount(account)) {
        setStatus("success")
        return
      }
      // No params -> check current account; otherwise pending (no false success).
      setStatus("pending")
    })()

    return () => { cancelled = true }
  }, [])

  async function resend() {
    if (!email || sending) return
    setSending(true)
    try {
      await authClient.sendVerificationEmail({
        email,
        callbackURL: frontendCallbackURL("/verify-email?verified=1"),
      })
    } catch {
      // intentionally generic
    } finally {
      setSending(false)
    }
    // generic response regardless of account existence (no email enumeration)
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-xl items-center px-4">
      <section className="w-full rounded-2xl border border-surface-container-high bg-white p-8 text-center">
        <h1 className="text-2xl font-bold">Email verification</h1>
        {status === "success" ? (
          <>
            <p className="mt-3 text-[#6b6a63]">Your email address has been verified and your account is active.</p>
            <Link href={role === "admin" || role === "super_admin" ? "/admin/dashboard" : "/dashboard"} className="mt-6 inline-block rounded-lg bg-primary-container px-6 py-3 font-bold">Continue</Link>
          </>
        ) : status === "expired" ? (
          <>
            <p className="mt-3 text-[#6b6a63]">The verification link has expired. Request a new email below.</p>
            <button type="button" onClick={resend} disabled={!email || sending} className="mt-6 rounded-lg bg-primary-container px-6 py-3 font-bold disabled:opacity-60">
              {sending ? "Sending…" : "Send a new verification email"}
            </button>
          </>
        ) : status === "failed" ? (
          <>
            <p className="mt-3 text-[#6b6a63]">We could not verify this email. Request a new link or try signing in.</p>
            <button type="button" onClick={resend} disabled={!email || sending} className="mt-6 rounded-lg bg-primary-container px-6 py-3 font-bold disabled:opacity-60">
              {sending ? "Sending…" : "Resend verification email"}
            </button>
          </>
        ) : (
          <>
            <p className="mt-3 text-[#6b6a63]">
              Check your inbox for the verification link. If it expired or did not arrive, you can request another email.
            </p>
            <button type="button" onClick={resend} disabled={!email || sending} className="mt-6 rounded-lg bg-primary-container px-6 py-3 font-bold disabled:opacity-60">
              {sending ? "Sending…" : "Resend verification email"}
            </button>
          </>
        )}
        <p className="mt-4">
          <Link href="/sign-in" className="underline">Back to sign in</Link>
        </p>
      </section>
    </main>
  )
}
