"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"

import { authClient } from "@/lib/auth-client"
import { PasswordInput } from "./password-input"

export function ResetPasswordForm({
  token,
  className,
}: {
  token?: string
  className?: string
}) {
  const router = useRouter()
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!token) {
      setError("This reset link is invalid or has expired.")
      return
    }
    if (password.length < 8) {
      setError("Your password must be at least 8 characters long.")
      return
    }
    if (password !== confirm) {
      setError("The two passwords do not match.")
      return
    }
    setError(null)
    setLoading(true)
    try {
      const { error: resetError } = await authClient.resetPassword({
        newPassword: password,
        token,
      })
      if (resetError) {
        setError("We could not reset your password. The link may have expired.")
        return
      }
      router.push("/sign-in?reset=success")
      router.refresh()
    } catch {
      setError("We could not reach the server. Please try again later.")
    } finally {
      setLoading(false)
    }
  }

  const inputClass =
    "w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"

  return (
    <form className={className} onSubmit={handleSubmit} noValidate aria-busy={loading}>
      {error ? (
        <p role="alert" className="rounded-lg bg-error-container px-3 py-2 font-body-sm text-body-sm text-on-error-container">
          {error}
        </p>
      ) : null}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="new-password" className="font-body-sm text-body-sm font-semibold text-on-surface">
          New password
        </label>
        <div className="relative">
          <PasswordInput
            id="new-password"
            name="new-password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={password}
            onChange={setPassword}
            inputClassName={`${inputClass} pr-10`}
            iconClassName="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[18px] opacity-0"
            toggleClassName="absolute right-3 top-1/2 -translate-y-1/2 text-[#8a887f] hover:text-on-surface"
            toggleIconClassName="text-[18px]"
          />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="confirm-password" className="font-body-sm text-body-sm font-semibold text-on-surface">
          Confirm new password
        </label>
        <input
          id="confirm-password"
          name="confirm-password"
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
          className={inputClass}
        />
      </div>
      <button
        type="submit"
        disabled={loading || !token}
        className="w-full rounded-lg bg-primary-container px-6 py-3 font-title-md text-title-md font-bold text-on-surface transition-all hover:bg-[#e8ce09] disabled:opacity-60"
      >
        {loading ? "Resetting…" : "Reset password"}
      </button>
    </form>
  )
}
