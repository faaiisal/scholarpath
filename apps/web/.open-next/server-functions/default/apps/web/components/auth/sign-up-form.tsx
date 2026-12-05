"use client"

import { useState, type FormEvent, type ReactNode } from "react"
import { useRouter } from "next/navigation"

import { authClient } from "@/lib/auth-client"
import { frontendCallbackURL } from "@/lib/auth-callback"

// Client wrapper for the sign-up form.
//
// The page stays a Server Component (it exports `metadata`) and passes the
// server-rendered fields in as `children`; this component only owns the submit
// handler, validation and status. It calls Better Auth on the API server
// (apps/server), which persists the user in MongoDB.
export function SignUpForm({
  className,
  children,
}: {
  className?: string
  children: ReactNode
}) {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (loading) {
      return
    }

    const form = new FormData(event.currentTarget)
    const name = String(form.get("full_name") ?? "").trim()
    const email = String(form.get("email_address") ?? "").trim()
    const password = String(form.get("password") ?? "")
    const confirmPassword = String(form.get("confirm_password") ?? "")
    const acceptedTerms = form.get("terms_agree") === "on"
    const fieldOfStudy = String(form.get("field_of_study") ?? "").trim()
    const deadlineAlerts = form.get("deadline_alerts") === "on"

    if (!name) {
      setError("Please enter your full legal name.")
      return
    }
    if (!emailPattern.test(email)) {
      setError("Please enter a valid email address.")
      return
    }
    if (password.length < 8) {
      setError("Your password must be at least 8 characters long.")
      return
    }
    if (password !== confirmPassword) {
      setError("The two passwords do not match.")
      return
    }
    if (!acceptedTerms) {
      setError("Please accept the Terms of Service and Privacy Policy to continue.")
      return
    }

    setError(null)
    setLoading(true)
    try {
      const { error: signUpError } = await authClient.signUp.email({
        name,
        email,
        password,
        fieldOfStudy: fieldOfStudy || undefined,
        deadlineAlerts,
        // Better Auth redirects to this URL verbatim after verification. It
        // must be absolute so the browser lands on the web app, not the API.
        callbackURL: frontendCallbackURL("/verify-email?verified=1"),
      })

      if (signUpError) {
        setError(signUpError.message ?? "We could not create your account. Please try again.")
        return
      }

      // Public registration creates a pending-verification applicant. The
      // verification page explains the required next step.
      router.push("/verify-email")
      router.refresh()
    } catch {
      setError("We could not reach the server. Please check your connection and try again.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <form className={className} onSubmit={handleSubmit} noValidate aria-busy={loading}>
      {error ? (
        <p
          role="alert"
          className="rounded-lg bg-error-container px-3 py-2 font-body-sm text-body-sm text-on-error-container"
        >
          {error}
        </p>
      ) : null}
      {loading ? (
        <p className="font-body-sm text-body-sm text-[#5f5e5e]" aria-live="polite">
          Creating your account…
        </p>
      ) : null}
      {children}
    </form>
  )
}
