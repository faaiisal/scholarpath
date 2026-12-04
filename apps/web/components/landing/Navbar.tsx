"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { ChevronDown, LogOut, Menu, UserRound, X } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import { authClient } from "@/lib/auth-client"
import { getAuthenticatedAccount } from "@/lib/auth-state"
import logo from "@/app/assets/scholarpath-Logo.png"

const publicLinks = [
  { href: "/", label: "Home" },
  { href: "/#scholarships", label: "Scholarships" },
  { href: "/#universities", label: "Universities" },
  { href: "/#how-it-works", label: "How It Works" },
  { href: "/#about", label: "About" },
]

const applicantLinks = [
  { href: "/dashboard", label: "Applicant Dashboard" },
  { href: "/profile", label: "My Profile" },
  { href: "/education", label: "Education" },
  { href: "/applications", label: "My Applications" },
  { href: "/documents", label: "My Documents" },
]

const adminLinks = [
  { href: "/admin/dashboard", label: "Admin Dashboard" },
  { href: "/admin/applicants", label: "Applicants" },
  { href: "/admin/applications", label: "Applications" },
  { href: "/admin/documents", label: "Document Review" },
]

const superAdminLinks = [
  { href: "/admin/dashboard", label: "Admin Dashboard" },
  { href: "/admin/applicants", label: "Applicant Management" },
  { href: "/admin/admins", label: "Admin Management" },
  { href: "/admin/permissions", label: "Permission Management" },
  { href: "/admin/audit", label: "Audit Logs" },
  { href: "/admin/settings", label: "Platform Settings" },
]

export function Navbar() {
  const pathname = usePathname()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  const { data: session } = authClient.useSession()
  const user = session?.user
  const [permissions, setPermissions] = useState<string[]>([])
  const [permissionsLoaded, setPermissionsLoaded] = useState(false)

  // Fetch effective permissions for permission-based navigation.
  // Falls back to role-based navigation if the call fails.
  useEffect(() => {
    if (!user) return
    fetch(`${typeof window !== "undefined" ? window.location.origin : ""}/api/me/permissions`, {
      credentials: "include",
      cache: "no-store",
    })
      .then(async (res) => {
        if (!res.ok) return []
        const body = await res.json()
        return body.permissions ?? []
      })
      .then((perms) => {
        setPermissions(perms)
        setPermissionsLoaded(true)
      })
      .catch(() => {
        setPermissionsLoaded(true)
      })
  }, [user])

  useEffect(() => {
    if (!menuOpen) return
    function onPointerDown(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener("mousedown", onPointerDown)
    return () => document.removeEventListener("mousedown", onPointerDown)
  }, [menuOpen])

  async function handleSignOut() {
    setMenuOpen(false)
    setOpen(false)
    await authClient.signOut()
    router.push("/sign-in")
    router.refresh()
  }

  const initial = (user?.name ?? user?.email ?? "?").trim().charAt(0).toUpperCase()

  const isApplicant = user?.role === "applicant"
  const isAdmin = user?.role === "admin"
  const isSuperAdmin = user?.role === "super_admin"

  const roleLinks = isSuperAdmin
    ? superAdminLinks
    : isAdmin
      ? adminLinks.filter((l) => {
          // Permission-gated admin links
          if (l.label === "Applicants") return permissions.includes("applicants.read")
          if (l.label === "Applications")
            return permissions.includes("applications.read")
          if (l.label === "Document Review")
            return permissions.includes("documents.review")
          return true
        })
      : isApplicant
        ? applicantLinks
        : []

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-surface-container-high bg-surface-container-lowest/90 shadow-[0_1px_8px_rgba(0,0,0,0.04)] backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-space-md px-margin">
        <div className="flex items-center gap-space-xl">
          <Link href="/" className="flex items-center rounded-lg focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
            <Image src={logo} alt="ScholarPath" priority className="h-9 w-auto" />
          </Link>

          <nav className="hidden items-center gap-space-sm md:flex" aria-label="Main">
            {publicLinks.map((link) => {
              const active = link.href === pathname
              return (
                <Link
                  key={link.label}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "whitespace-nowrap rounded-full px-space-md py-space-xs transition-colors",
                    active
                      ? "bg-surface-container-low font-title-md text-title-md text-on-surface"
                      : "font-body-md text-body-md text-on-surface-variant hover:text-on-surface"
                  )}
                >
                  {link.label}
                </Link>
              )
            })}
            {roleLinks.map((link) => {
              const active = link.href === pathname
              return (
                <Link
                  key={link.label}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "whitespace-nowrap rounded-full px-space-md py-space-xs transition-colors",
                    active
                      ? "bg-surface-container-low font-title-md text-title-md text-on-surface"
                      : "font-body-md text-body-md text-on-surface-variant hover:text-on-surface"
                  )}
                >
                  {link.label}
                </Link>
              )
            })}
          </nav>
        </div>

        <div className="hidden items-center gap-space-md md:flex">
          {user ? (
            <div ref={menuRef} className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((value) => !value)}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                className="flex items-center gap-space-sm rounded-full py-1 pl-1 pr-2 transition-colors hover:bg-surface-container-low"
              >
                <span className="flex size-8 items-center justify-center rounded-full bg-[#6c5e00] font-title-md text-title-md text-on-primary">
                  {initial}
                </span>
                <span className="max-w-[9rem] truncate font-title-md text-title-md text-on-surface">
                  {user.name}
                </span>
                <span className="ml-1 truncate font-body-sm text-body-sm text-[#6c5e00]">
                  ({user.role})
                </span>
                <ChevronDown
                  className={cn("size-4 text-on-surface-variant transition-transform", menuOpen && "rotate-180")}
                  aria-hidden="true"
                />
              </button>

              {menuOpen ? (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-64 overflow-hidden rounded-xl border border-surface-container-high bg-surface-container-lowest shadow-xl"
                >
                  <div className="border-b border-surface-container-high px-4 py-3">
                    <p className="truncate font-title-md text-title-md text-on-surface">{user.name}</p>
                    <p className="truncate font-body-sm text-body-sm text-[#5f5e5e]">{user.email}</p>
                    <p className="mt-1 truncate font-label-sm text-label-sm text-[#5f5e5e]">
                      Role: {user.role}
                    </p>
                    {user.accountStatus && user.accountStatus !== "active" && (
                      <p className="mt-1 truncate font-label-sm text-label-sm text-[#b85e00]">
                        Status: {user.accountStatus}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleSignOut}
                    className="flex w-full items-center gap-2 px-4 py-3 text-left font-title-md text-title-md text-on-surface transition-colors hover:bg-surface-container-low"
                  >
                    <LogOut className="size-4" aria-hidden="true" />
                    Sign out
                  </button>
                </div>
              ) : null}
            </div>
          ) : (
            <>
              <Link
                href="sign-in"
                className="whitespace-nowrap px-space-md py-space-xs font-title-md text-title-md text-on-surface-variant transition-colors hover:text-on-surface"
              >
                Sign In
              </Link>
              <Button
                render={<Link href="sign-up" />}
                nativeButton={false}
                className="h-auto rounded-full bg-primary-container px-space-lg py-space-sm font-title-md text-title-md text-on-primary-fixed shadow-sm transition-transform hover:bg-primary-fixed active:scale-[0.98]"
              >
                Get Started
              </Button>
              <div className="flex size-8 items-center justify-center rounded-full bg-[#6c5e00]">
                <UserRound className="size-[18px] text-on-primary" aria-hidden="true" />
              </div>
            </>
          )}
        </div>

        <Button
          variant="ghost"
          size="icon"
          className="text-on-surface hover:bg-surface-container-low hover:text-on-surface aria-expanded:bg-surface-container-low dark:hover:bg-surface-container-low md:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="mobile-nav"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </Button>
      </div>

      <div
        id="mobile-nav"
        className={cn(
          "overflow-hidden border-t border-surface-container-high bg-surface-container-lowest md:hidden",
          open ? "block" : "hidden"
        )}
      >
        <nav className="flex flex-col gap-space-xs px-margin py-space-md" aria-label="Mobile">
          {publicLinks.map((link) => {
            const active = link.href === pathname
            return (
              <Link
                key={link.label}
                href={link.href}
                aria-current={active ? "page" : undefined}
                onClick={() => setOpen(false)}
                className={cn(
                  "rounded-full px-space-md py-space-sm font-body-md text-body-md whitespace-nowrap transition-colors",
                  active
                    ? "bg-surface-container-low text-on-surface"
                    : "text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
                )}
              >
                {link.label}
              </Link>
            )
          })}
          {roleLinks.map((link) => {
            const active = link.href === pathname
            return (
              <Link
                key={link.label}
                href={link.href}
                aria-current={active ? "page" : undefined}
                onClick={() => setOpen(false)}
                className={cn(
                  "rounded-full px-space-md py-space-sm font-body-md text-body-md whitespace-nowrap transition-colors",
                  active
                    ? "bg-surface-container-low text-on-surface"
                    : "text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
                )}
              >
                {link.label}
              </Link>
            )
          })}
          <div className="mt-space-sm flex flex-col gap-space-sm border-t border-surface-container-high pt-space-md">
            {user ? (
              <>
                <div className="flex items-center gap-space-sm px-space-md py-space-sm">
                  <span className="flex size-9 items-center justify-center rounded-full bg-[#6c5e00] font-title-md text-title-md text-on-primary">
                    {initial}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-title-md text-title-md text-on-surface">{user.name}</p>
                    <p className="truncate font-body-sm text-body-sm text-[#5f5e5e]">{user.email}</p>
                    <p className="mt-1 truncate font-label-sm text-label-sm text-[#6c5e00]">
                      Role: {user.role}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="flex items-center gap-space-sm rounded-full px-space-md py-space-sm font-title-md text-title-md text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
                >
                  <LogOut className="size-4" aria-hidden="true" />
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link
                  href="sign-in"
                  onClick={() => setOpen(false)}
                  className="rounded-full px-space-md py-space-sm font-title-md text-title-md text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
                >
                  Sign In
                </Link>
                <Button
                  render={<Link href="sign-up" onClick={() => setOpen(false)} />}
                  nativeButton={false}
                  className="h-auto w-full rounded-full bg-primary-container px-space-lg py-space-sm font-title-md text-title-md text-on-primary-fixed shadow-sm hover:bg-primary-fixed"
                >
                  Get Started
                </Button>
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  )
}
