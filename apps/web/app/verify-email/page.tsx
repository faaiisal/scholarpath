"use client"

import { useEffect, useState } from "react"
import Link from "next/link"

import { authClient } from "@/lib/auth-client"
import { getAuthenticatedAccount } from "@/lib/auth-state"

export default function VerifyEmailPage() {
  const [email, setEmail] = useState("")
  const [status, setStatus] = useState<"pending" | "success" | "expired" | "failed">("pending")
  const [sending, setSending] = useState(false)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get("error") === "expired") setStatus("expired")
    if (params.get("error") && params.get("error") !== "expired") setStatus("failed")
    void getAuthenticatedAccount().then((account) => {
      if (!account) return
      setEmail(account.email)
      if (account.emailVerified && account.accountStatus === "active") {
        setStatus("success")
      }
    })
  }, [])

  async function resend() {
    if (!email || sending) return
    setSending(true)
    try {
      await authClient.sendVerificationEmail({
        email,
        callbackURL: "/verify-email",
      })
    } finally {
      setSending(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-xl items-center px-4">
      <section className="w-full rounded-2xl border border-surface-container-high bg-white p-8 text-center">
        <h1 className="text-2xl font-bold">Email verification</h1>
        {status === "success" ? (
          <>
            <p className="mt-3 text-[#6b6a63]">Your email address has been verified and your account is active.</p>
            <Link href="/" className="mt-6 inline-block rounded-lg bg-primary-container px-6 py-3 font-bold">Continue</Link>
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
