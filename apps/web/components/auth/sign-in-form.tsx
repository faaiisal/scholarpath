"use client"

import { useState, type FormEvent, type ReactNode } from "react"
import { useRouter } from "next/navigation"

import { authClient } from "@/lib/auth-client"
import { frontendCallbackURL } from "@/lib/auth-callback"
import { getAuthenticatedAccount } from "@/lib/auth-state"

// Client wrapper for the sign-in form.
//
// The page stays a Server Component (it exports `metadata`) and passes the
// server-rendered fields in as `children`; this component only owns the submit
// handler, validation and status. It authenticates against Better Auth on the
// API server (apps/server), then redirects to the home page.
export function SignInForm({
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
    const email = String(form.get("email") ?? "").trim()
    const password = String(form.get("password") ?? "")
    const rememberMe = form.get("remember_me") === "on"

    if (!emailPattern.test(email)) {
      setError("Please enter a valid email address.")
      return
    }
    if (!password) {
      setError("Please enter your password.")
      return
    }

    setError(null)
    setLoading(true)
    try {
      const { error: signInError } = await authClient.signIn.email({
        email,
        password,
        rememberMe,
        callbackURL: frontendCallbackURL("/"),
      })

      if (signInError) {
        const code = signInError.code?.toLowerCase() ?? ""
        if (code.includes("email") && code.includes("verif")) {
          setError("Please verify your email address before signing in.")
        } else {
          setError("Invalid email or password.")
        }
        return
      }

      const account = await getAuthenticatedAccount()
      if (!account) {
        setError("We could not verify your account state. Please sign in again.")
        return
      }
      if (account.accountStatus === "pending_verification") {
        router.push("/verify-email")
      } else if (
        account.accountStatus === "suspended" ||
        account.accountStatus === "deactivated"
      ) {
        router.push("/account-status")
      } else if (
        account.role === "admin" ||
        account.role === "super_admin"
      ) {
        router.push("/admin/dashboard")
      } else {
        router.push("/dashboard")
      }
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
          Signing you in…
        </p>
      ) : null}
      {children}
    </form>
  )
}
