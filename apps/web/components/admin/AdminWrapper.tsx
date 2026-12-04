"use client"

import { Navbar } from "@/components/landing/Navbar"
import { Footer } from "@/components/landing/Footer"
import { getAuthenticatedAccount } from "@/lib/auth-state"
import { useEffect, useState } from "react"

export default function AdminWrapper({
  children,
}: {
  children: React.ReactNode
}) {
  const [authorized, setAuthorized] = useState<boolean | null>(null)

  useEffect(() => {
    let cancelled = false
    getAuthenticatedAccount()
      .then((account) => {
        if (!cancelled) {
          setAuthorized(
            !!account &&
              (account.role === "admin" || account.role === "super_admin")
          )
        }
      })
      .catch(() => {
        if (!cancelled) {
          // If we cannot reach the API (e.g. during build time), default to
          // unauthorized so the page does not crash during prerendering.
          setAuthorized(false)
        }
      })
    return () => {
      cancelled = true
    }
  }, [])

  if (authorized === null) {
    return null
  }

  if (!authorized) {
    return (
      <div className="flex min-h-screen flex-col bg-surface-container-low text-on-surface">
        <Navbar />
        <main className="flex-1 flex items-center justify-center px-4">
          <div className="rounded-xl border border-surface-container-high bg-white p-8 shadow-sm sm:p-8 text-center">
            <h1 className="text-2xl font-bold">Access Denied</h1>
            <p className="mt-2 text-[#6b6a63]">
              Admin privileges are required to view this page.
            </p>
          </div>
        </main>
        <Footer />
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col bg-surface-container-low text-on-surface">
      <Navbar />
      <main className="flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {children}
      </main>
      <Footer />
    </div>
  )
}
