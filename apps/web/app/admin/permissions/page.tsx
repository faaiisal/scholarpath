"use client"

import { useEffect, useState } from "react"
import Link from "next/link"

import AdminWrapper from "@/components/admin/AdminWrapper"

export const dynamic = "force-dynamic";

interface PermissionAssignment {
  userId: string
  permission: string
  grantedAt: string
  revokedAt: string | null
}

export default function PermissionsPage() {
  const [targetUserId, setTargetUserId] = useState("")
  const [permission, setPermission] = useState("")
  const [reason, setReason] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [assignments, setAssignments] = useState<PermissionAssignment[]>([])
  const [assignmentsLoading, setAssignmentsLoading] = useState(false)

  const assignablePermissions = [
    "applicants.read",
    "applicants.manage",
    "applications.read",
    "documents.review",
    "scholarships.manage",
    "universities.manage",
    "programmes.manage",
    "accounts.suspend",
    "sessions.revoke",
    "audit_logs.read",
  ]

  useEffect(() => {
    if (targetUserId) {
      loadAssignments()
    }
  }, [targetUserId])

  async function loadAssignments() {
    setAssignmentsLoading(true)
    try {
      const res = await fetch(
        `/api/admin/permissions/${encodeURIComponent(targetUserId)}`,
        { credentials: "include" }
      )
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        setError(body.message || "Failed to load assignments.")
        return
      }
      const body = await res.json()
      setAssignments(body.assignments ?? [])
    } catch {
      setError("We could not reach the server.")
    } finally {
      setAssignmentsLoading(false)
    }
  }

  async function handleGrant() {
    if (!targetUserId.trim()) {
      setError("Please enter a user ID.")
      return
    }
    if (!permission.trim()) {
      setError("Please select a permission.")
      return
    }
    if (!reason.trim()) {
      setError("A reason is required.")
      return
    }

    setLoading(true)
    setError(null)

    try {
      const res = await fetch("/api/admin/permissions/grant", {
        method: "POST",
        headers: { "content-type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          targetUserId: targetUserId.trim(),
          permission: permission.trim(),
          reason: reason.trim(),
        }),
      })

      const body = await res.json()

      if (!res.ok) {
        setError(body.message || "Grant failed.")
        return
      }

      setSuccess(`Granted ${permission} to ${targetUserId}.`)
      setPermission("")
      setReason("")
      await loadAssignments()
    } catch {
      setError("We could not reach the server.")
    } finally {
      setLoading(false)
    }
  }

  async function handleRevoke(permissionToRevoke: string) {
    if (!targetUserId.trim()) {
      setError("Please enter a user ID.")
      return
    }

    setLoading(true)
    setError(null)

    try {
      const res = await fetch("/api/admin/permissions/revoke", {
        method: "POST",
        headers: { "content-type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          targetUserId: targetUserId.trim(),
          permission: permissionToRevoke,
          reason: "Revoked by admin action",
        }),
      })

      const body = await res.json()

      if (!res.ok) {
        setError(body.message || "Revoke failed.")
        return
      }

      setSuccess(`Revoked ${permissionToRevoke} from ${targetUserId}.`)
      await loadAssignments()
    } catch {
      setError("We could not reach the server.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <AdminWrapper>
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Permission Management</h1>
          <p className="mt-2 text-[#6b6a63]">
            Grant and revoke admin permissions for existing admin accounts.
          </p>
        </div>

        <div className="rounded-xl border border-surface-container-high bg-white p-6 shadow-sm space-y-4">
          <div className="space-y-2">
            <label htmlFor="targetUserId" className="font-body-sm text-body-sm font-semibold text-on-surface block">
              Target User ID
            </label>
            <input
              id="targetUserId"
              type="text"
              value={targetUserId}
              onChange={(e) => setTargetUserId(e.target.value)}
              placeholder="user_abc123"
              className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
              disabled={loading}
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="permission" className="font-body-sm text-body-sm font-semibold text-on-surface block">
              Permission
            </label>
            <select
              id="permission"
              value={permission}
              onChange={(e) => setPermission(e.target.value)}
              className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
              disabled={loading}
            >
              <option value="">Select a permission</option>
              {assignablePermissions.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label htmlFor="reason" className="font-body-sm text-body-sm font-semibold text-on-surface block">
              Reason
            </label>
            <input
              id="reason"
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Why is this permission being granted?"
              className="w-full rounded-lg border border-[#dcdad4] bg-white px-3.5 py-2.5 font-body-md text-body-md text-on-surface focus:border-[#c9b400] focus:outline-none focus:ring-2 focus:ring-[#f5d90a]/35"
              disabled={loading}
            />
          </div>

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

          <button
            type="button"
            onClick={handleGrant}
            disabled={loading || !targetUserId || !permission || !reason}
            className="w-full rounded-lg bg-primary-container px-6 py-3 font-title-md text-title-md font-bold text-on-surface transition-all hover:bg-[#e8ce09] disabled:opacity-60"
          >
            {loading ? "Granting…" : "Grant Permission"}
          </button>
        </div>

        <div className="rounded-xl border border-surface-container-high bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-title-md text-title-md font-bold">
              Current Assignments
            </h2>
            {targetUserId && (
              <button
                onClick={loadAssignments}
                disabled={assignmentsLoading}
                className="text-[10px] font-bold uppercase text-[#6c5e00] hover:text-[#8a5a00]"
              >
                Refresh
              </button>
            )}
          </div>

          {assignmentsLoading ? (
            <p className="text-[#6b6a63]">Loading assignments…</p>
          ) : assignments.length === 0 ? (
            <p className="text-[#6b6a63]">
              No active assignments. Enter a user ID above to view their
              permissions.
            </p>
          ) : (
            <table className="w-full text-left border-collapse mt-4">
              <thead>
                <tr className="border-b border-surface-container-high">
                  <th className="py-3 px-4 font-label-sm text-label-sm text-on-surface-variant uppercase">
                    Permission
                  </th>
                  <th className="py-3 px-4 font-label-sm text-label-sm text-on-surface-variant uppercase">
                    Granted At
                  </th>
                  <th className="py-3 px-4 font-label-sm text-label-sm text-on-surface-variant uppercase">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {assignments.map((a) => (
                  <tr
                    key={`${a.userId}-${a.permission}`}
                    className="border-b border-surface-container-high"
                  >
                    <td className="py-3 px-4 font-body-md text-body-md font-mono text-sm">
                      {a.permission}
                    </td>
                    <td className="py-3 px-4 font-body-md text-body-md text-[#6b6a63]">
                      {a.grantedAt}
                    </td>
                    <td className="py-3 px-4">
                      <button
                        onClick={() => handleRevoke(a.permission)}
                        className="text-[10px] font-bold uppercase text-[#b85e00] hover:text-[#8a5a00]"
                      >
                        Revoke
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="flex gap-3">
          <Link
            href="/admin/dashboard"
            className="rounded-lg border border-[#dcdad4] bg-white px-6 py-3 font-title-md text-title-md font-bold text-on-surface transition-all hover:bg-surface-container-low"
          >
            Admin Dashboard
          </Link>
          <Link
            href="/admin/applicants"
            className="rounded-lg border border-[#dcdad4] bg-white px-6 py-3 font-title-md text-title-md font-bold text-on-surface transition-all hover:bg-surface-container-low"
          >
            Applicants
          </Link>
        </div>
      </div>
    </AdminWrapper>
  )
}
