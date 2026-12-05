"use client"

import { useState, Suspense } from "react"
import { useSearchParams } from "next/navigation"
import Link from "next/link"

import AdminWrapper from "@/components/admin/AdminWrapper"

export const dynamic = "force-dynamic";

function PromoteForm() {
  const searchParams = useSearchParams()
  const targetUserId = searchParams.get("userId") || ""

  const [email, setEmail] = useState(targetUserId || "")
  const [reason, setReason] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!email.trim()) {
      setError("Please enter an email address.")
      return
    }
    if (!reason.trim()) {
      setError("A reason is required.")
      return
    }
    if (reason.trim().length < 3 || reason.trim().length > 500) {
      setError("Reason must be between 3 and 500 characters.")
      return
    }

    setLoading(true)
    setError(null)
    setSuccess(null)

    try {
      const res = await fetch(
        `/api/admin/applicants/${encodeURIComponent(email)}/promote`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ reason: reason.trim() }),
        }
      )

      const body = await res.json()

      if (!res.ok) {
        setError(body.message || "Promotion failed.")
        return
      }

      setSuccess(
        `Successfully promoted ${body.result.userId} from ${body.result.previousRole} to ${body.result.newRole}.`
      )
      setEmail("")
      setReason("")
    } catch {
      setError("We could not reach the server. Please try again later.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-xl border border-surface-container-high bg-white p-6 shadow-sm space-y-4">
      {error && (
        <p role="alert" className="rounded-lg bg-error-container px-3 py-2 font-body-sm text-body-sm text-on-error-container">
          {error}
        </p>
      )}
      {success && (
        <p role="status" className="rounded-lg bg-success-container px-3 py-2 font-body-sm text-body-sm text-on-success-container">
          {success}
        </p>
      )}

      <div className="space-y-2">
        <label htmlFor="email" className="font-body-sm text-body-sm font-semibold text-on-surface block">
          Email Address
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="applicant@example.test"
          className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
          disabled={loading}
        />
      </div>

      <div className="space-y-2">
        <label htmlFor="reason" className="font-body-sm text-body-sm font-semibold text-on-surface block">
          Reason for Promotion
        </label>
        <textarea
          id="reason"
          name="reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={3}
          placeholder="Explain why this applicant should be promoted to admin."
          className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-[#a3a19a] focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
          disabled={loading}
        />
        <p className="font-label-sm text-label-sm text-[#6b6a63]">
          Between 3 and 500 characters. This reason is recorded in the audit log.
        </p>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-lg bg-primary-container px-6 py-3 font-title-md text-title-md font-bold text-on-surface transition-all hover:bg-[#e8ce09] disabled:opacity-60"
      >
        {loading ? "Promoting…" : "Promote to Admin"}
      </button>
    </form>
  )
}

export default function PromotePage() {
  return (
    <AdminWrapper>
      <div className="max-w-2xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Promote to Admin</h1>
          <p className="mt-2 text-[#6b6a63]">
            Promote an existing active, verified applicant account to admin.
            This action is audited and cannot be undone by the promoter.
          </p>
        </div>

        <Suspense fallback={<div className="rounded-xl border border-surface-container-high bg-white p-6 shadow-sm">Loading…</div>}>
          <PromoteForm />
        </Suspense>

        <div className="flex gap-3">
          <Link
            href="/admin/applicants"
            className="rounded-lg border border-[#dcdad4] bg-white px-6 py-3 font-title-md text-title-md font-bold text-on-surface transition-all hover:bg-surface-container-low"
          >
            Back to Applicants
          </Link>
          <Link
            href="/admin/dashboard"
            className="rounded-lg border border-[#dcdad4] bg-white px-6 py-3 font-title-md text-title-md font-bold text-on-surface transition-all hover:bg-surface-container-low"
          >
            Admin Dashboard
          </Link>
        </div>
      </div>
    </AdminWrapper>
  )
}
