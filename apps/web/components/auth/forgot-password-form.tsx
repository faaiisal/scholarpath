"use client"

import { useState, type FormEvent } from "react"

import { authClient } from "@/lib/auth-client"

export function ForgotPasswordForm({ className }: { className?: string }) {
  const [email, setEmail] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (loading || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.")
      return
    }
    setLoading(true)
    setError(null)
    try {
      const { error: requestError } = await authClient.requestPasswordReset({
        email: email.trim(),
        redirectTo: `${window.location.origin}/reset-password`,
      })
      if (requestError) {
        setError("We could not send reset instructions. Please try again later.")
        return
      }
      setSent(true)
    } catch {
      setError("We could not reach the server. Please try again later.")
    } finally {
      setLoading(false)
    }
  }

  if (sent) {
    return (
      <div className={className} role="status">
        <p className="font-body-md text-body-md text-on-surface">
          If that email address has a ScholarPath account, reset instructions are on their way.
        </p>
        <p className="mt-2 font-body-sm text-body-sm text-[#6b6a63]">
          Check your inbox and spam folder. The link expires shortly.
        </p>
      </div>
    )
  }

  return (
    <form className={className} onSubmit={handleSubmit} noValidate aria-busy={loading}>
      {error ? (
        <p role="alert" className="rounded-lg bg-error-container px-3 py-2 font-body-sm text-body-sm text-on-error-container">
          {error}
        </p>
      ) : null}
      <label htmlFor="email" className="font-body-sm text-body-sm font-semibold text-on-surface">
        Email address
      </label>
      <input
        id="email"
        name="email"
        type="email"
        autoComplete="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
        placeholder="m@example.com"
      />
      <button
        type="submit"
        disabled={loading}
        className="mt-2 w-full rounded-lg bg-primary-container px-6 py-3 font-title-md text-title-md font-bold text-on-surface transition-all hover:bg-[#e8ce09] disabled:opacity-60"
      >
        {loading ? "Sending…" : "Send reset link"}
      </button>
    </form>
  )
}
