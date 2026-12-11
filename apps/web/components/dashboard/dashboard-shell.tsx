"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { authClient } from "@/lib/auth-client";
import { listApplications, listShortlist } from "@/lib/applicant-client";
import { getAuthenticatedAccount } from "@/lib/auth-state";
import logo from "@/app/assets/scholarpath-Logo.png";

export type DashboardRole = "applicant" | "admin" | "super_admin";

interface NavItem {
  href: string;
  label: string;
  icon: string;
  badge?: number | string;
}

interface NavSection {
  label: string;
  items: NavItem[];
}

function daysUntil(value?: string): number | null {
  if (!value) return null;
  const target = new Date(value).getTime();
  if (Number.isNaN(target)) return null;
  return Math.ceil((target - Date.now()) / 86_400_000);
}

const applicantSections: NavSection[] = [
  {
    label: "MAIN",
    items: [
      { href: "/dashboard", label: "Overview", icon: "space_dashboard" },
      { href: "/programmes", label: "Explore Scholarships", icon: "travel_explore" },
      { href: "/shortlist", label: "My Shortlist", icon: "bookmark", badge: "shortlist" },
      { href: "/applications", label: "My Applications", icon: "assignment_turned_in", badge: "applications" },
      { href: "/calendar", label: "Deadlines & Calendar", icon: "calendar_month", badge: "deadlines" },
    ],
  },
  {
    label: "SCHOLARSHIP PROGRAMMES",
    items: [
      { href: "/programmes?q=erasmus", label: "Erasmus Mundus", icon: "public", badge: "EMJMD" },
      { href: "/programmes?q=daad", label: "DAAD", icon: "school" },
      { href: "/programmes?q=commonwealth", label: "Commonwealth", icon: "flag" },
      { href: "/programmes?q=hungarian", label: "Stipendium Hungaricum", icon: "account_balance" },
      { href: "/programmes?q=australia", label: "Australia Awards", icon: "award_star" },
      { href: "/programmes?q=global korea", label: "Global Korea (GKS)", icon: "language" },
      { href: "/programmes?q=mext", label: "MEXT Japan", icon: "stars" },
      { href: "/programmes?q=chevening", label: "Chevening", icon: "military_tech" },
      { href: "/programmes?q=chinese", label: "Chinese Govt (CSC)", icon: "local_library" },
      { href: "/programmes", label: "Other Scholarships", icon: "grid_view" },
    ],
  },
  {
    label: "MY ACADEMIC PROFILE",
    items: [
      { href: "/profile", label: "Personal Information", icon: "person" },
      { href: "/education", label: "Degrees & Qualifications", icon: "workspace_premium" },
      { href: "/education", label: "Transcript & Courses", icon: "receipt_long" },
      { href: "/compatibility", label: "Compatibility Report", icon: "psychology" },
      { href: "/languages", label: "English Proficiency", icon: "record_voice_over" },
    ],
  },
  {
    label: "DOCUMENTS",
    items: [
      { href: "/documents", label: "Document Vault", icon: "folder_open" },
      { href: "/sources", label: "Transcripts & Degrees", icon: "history_edu" },
      { href: "/sops", label: "SOP Editor", icon: "description" },
    ],
  },
  {
    label: "ACCOUNT",
    items: [
      { href: "/profile", label: "Settings", icon: "settings" },
      { href: "/help-and-support", label: "Help & Support", icon: "help_center" },
    ],
  },
];

const staffSections: NavSection[] = [
  {
    label: "ADMINISTRATION",
    items: [
      { href: "/admin/dashboard", label: "Overview", icon: "dashboard" },
      { href: "/admin/applicants", label: "Applicants", icon: "people" },
      { href: "/admin/audit", label: "Audit Logs", icon: "history" },
    ],
  },
];

const superAdminSections: NavSection[] = [
  {
    label: "PLATFORM",
    items: [
      { href: "/admin/dashboard", label: "Overview", icon: "dashboard" },
      { href: "/admin/applicants", label: "Applicant Management", icon: "people" },
      { href: "/admin/promote", label: "Admin Management", icon: "person_add" },
      { href: "/admin/permissions", label: "Permission Management", icon: "admin_panel_settings" },
      { href: "/admin/audit", label: "Audit Logs", icon: "history" },
    ],
  },
];

function Sidebar({
  role,
  name,
  email,
  counts,
}: {
  role: DashboardRole;
  name: string;
  email: string;
  counts: { shortlist: number; applications: number; deadlines: number };
}) {
  const pathname = usePathname();
  const sections =
    role === "super_admin"
      ? superAdminSections
      : role === "admin"
        ? staffSections
        : applicantSections;

  function badgeValue(badge: number | string | undefined): number | string | null {
    if (badge === undefined) return null;
    if (typeof badge === "string" && badge !== "shortlist" && badge !== "applications" && badge !== "deadlines") {
      return badge; // design label such as EMJMD, not a statistic
    }
    if (badge === "shortlist") return counts.shortlist;
    if (badge === "applications") return counts.applications;
    if (badge === "deadlines") return counts.deadlines;
    return badge;
  }

  return (
    <div className="flex h-full flex-col justify-between bg-surface-container-lowest z-50 shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
      {/* Sidebar header — logo only, no "ScholarPath" text */}
      <div className="h-16 px-space-sm flex items-center gap-space-sm">
        <Image src={logo} alt="ScholarPath" className="h-8 w-auto object-contain" />
      </div>

      {/* Navigation groups */}
      <nav className="flex-1 overflow-y-auto px-space-sm py-space-xs space-y-space-md" aria-label="Dashboard navigation">
        {sections.map((section) => (
          <div key={section.label} className="space-y-space-xs">
            <p className="px-space-sm py-space-xs font-label-sm text-label-sm uppercase tracking-wider text-secondary">
              {section.label}
            </p>
            <div className="flex flex-col gap-space-xs" data-active-classes="bg-inverse-surface text-inverse-on-surface font-semibold rounded-lg">
              {section.items.map((item) => {
                const active = pathname === item.href;
                const value = badgeValue(item.badge);
                return (
                  <Link
                    key={`${item.label}-${item.href}`}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center justify-between px-space-sm py-space-xs rounded-lg transition-all ${
                      active
                        ? "bg-inverse-surface text-inverse-on-surface font-semibold"
                        : "text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
                    }`}
                  >
                    <div className="flex items-center gap-space-sm min-w-0">
                      <span className="material-symbols-outlined shrink-0 text-[18px]" aria-hidden="true">{item.icon}</span>
                      <span className="font-body-sm text-body-sm truncate">{item.label}</span>
                    </div>
                    {value !== null && (
                      <span className={`shrink-0 font-label-sm text-label-sm px-1.5 py-0.5 rounded-full font-semibold ${
                        value === "EMJMD"
                          ? "bg-surface-container-high text-on-surface"
                          : "bg-primary-container text-on-primary-container"
                      }`}>
                        {value}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Profile footer */}
      <div className="p-space-sm bg-surface-container-low shadow-[0_1px_8px_rgba(0,0,0,0.04)] m-space-xs rounded-xl flex items-center justify-between">
        <div className="flex items-center gap-space-sm overflow-hidden">
          <div className="w-8 h-8 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center shrink-0 font-bold text-sm">
            {(name || email || "?").trim().charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="font-title-md text-title-md truncate text-on-surface leading-tight">{name}</p>
            <p className="font-label-sm text-label-sm text-secondary truncate">Master&apos;s Applicant (2027–2028)</p>
          </div>
        </div>
        <button
          type="button"
          aria-label="Sign out"
          onClick={() => void authClient.signOut()}
          className="text-secondary hover:text-on-surface transition-colors p-1"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">logout</span>
        </button>
      </div>
    </div>
  );
}

function ProfileDropdown({
  name,
  email,
  account,
}: {
  name: string;
  email: string;
  account: { emailVerified: boolean; accountStatus: string } | null;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Open profile menu"
        onClick={() => setOpen((v) => !v)}
        className="flex size-8 items-center justify-center rounded-full bg-primary-container font-bold text-sm text-on-primary-container"
      >
        {(name || email || "?").trim().charAt(0).toUpperCase()}
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-50 mt-2 w-64 rounded-xl border border-surface-container-high bg-surface-container-lowest p-4 shadow-lg">
          <div className="min-w-0">
            <p className="font-title-md text-title-md truncate text-on-surface">{name}</p>
            <p className="font-label-sm text-label-sm truncate text-secondary">{email}</p>
            <p className="mt-1 font-label-sm text-label-sm text-tertiary">
              {account?.emailVerified ? "Verified" : "Unverified"}
              {account && account.accountStatus !== "active" ? ` · ${account.accountStatus.replace(/_/g, " ")}` : ""}
            </p>
          </div>
          <div className="mt-3 border-t border-surface-container-high pt-2">
            <Link
              href="/profile"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-lg px-2 py-2 font-body-sm text-body-sm text-on-surface hover:bg-surface-container-low"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">person</span>
              My Profile
            </Link>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                void authClient.signOut();
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2 py-2 font-body-sm text-body-sm text-on-surface hover:bg-surface-container-low"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">logout</span>
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function DashboardShell({
  role,
  name,
  email,
  children,
}: {
  role: DashboardRole;
  name: string;
  email: string;
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [account, setAccount] = useState<{ emailVerified: boolean; accountStatus: string } | null>(null);
  const [counts, setCounts] = useState({ shortlist: 0, applications: 0, deadlines: 0 });

  useEffect(() => {
    let cancelled = false;
    getAuthenticatedAccount().then((a) => {
      if (!cancelled && a) {
        setAccount({ emailVerified: a.emailVerified, accountStatus: a.accountStatus });
      }
    });
    if (role === "applicant") {
      Promise.all([listShortlist(), listApplications()])
        .then(([saved, apps]) => {
          if (cancelled) return;
          const deadlines = apps.filter((app) => {
            const d = daysUntil(app.personalDeadlineOverride);
            return d !== null && d >= 0 && d <= 30;
          }).length;
          setCounts({ shortlist: saved.length, applications: apps.length, deadlines });
        })
        .catch(() => {
          // counts stay at zero — no invented numbers
        });
    }
    return () => {
      cancelled = true;
    };
  }, [role]);

  return (
    <div className="min-h-screen bg-surface font-body-md text-body-md text-on-surface">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[236px] border-r border-surface-container-high lg:block">
        <Sidebar role={role} name={name} email={email} counts={counts} />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button type="button" aria-label="Close navigation" className="absolute inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-[260px] border-r border-surface-container-high bg-surface-container-lowest">
            <Sidebar role={role} name={name} email={email} counts={counts} />
          </aside>
        </div>
      )}

      <div className="lg:pl-[236px]">
        <header className="fixed inset-x-0 top-0 z-30 flex h-16 items-center gap-3 border-b border-surface-container-high bg-surface-container-lowest px-4 lg:left-[236px] lg:px-6">
          <button
            type="button"
            aria-label="Open navigation"
            onClick={() => setMobileOpen(true)}
            className="rounded-lg p-2 text-on-surface hover:bg-surface-container-low lg:hidden"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">menu</span>
          </button>
          <div className="flex items-center gap-space-md">
            <span className="font-title-lg text-title-lg text-on-surface">Dashboard Overview</span>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full font-label-sm text-label-sm bg-primary-container text-on-primary-container font-semibold">Intake 2027–2028</span>
          </div>
          <div className="ml-auto hidden max-w-xl flex-1 items-center gap-space-xl md:flex">
            <div className="relative flex items-center w-full">
              <span className="material-symbols-outlined absolute left-3 text-secondary text-[20px]" aria-hidden="true">search</span>
              <input
                type="search"
                aria-label="Search scholarships"
                placeholder="Search 1,200+ scholarships, Erasmus programmes, universities..."
                className="w-full bg-surface-container-low text-on-surface placeholder:text-secondary rounded-xl pl-10 pr-12 py-2 font-body-sm text-body-sm outline-none focus:ring-1 focus:ring-inverse-surface"
              />
              <div className="absolute right-3 px-1.5 py-0.5 rounded bg-surface-container-high text-secondary font-label-sm text-label-sm">⌘K</div>
            </div>
          </div>
          <div className="ml-auto flex items-center gap-space-md md:ml-0">
            <button
              type="button"
              aria-label="Notifications"
              className="relative p-1.5 text-secondary hover:text-on-surface transition-colors rounded-full"
            >
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">notifications</span>
            </button>
            {account && (
              <div
                className={`hidden items-center gap-1 rounded-full px-2.5 py-1 font-label-sm text-label-sm font-semibold sm:inline-flex ${
                  account.emailVerified
                    ? "bg-tertiary-container/30 text-on-tertiary-container"
                    : "bg-surface-container-high text-secondary"
                }`}
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  {account.emailVerified ? "verified" : "mark_email_unread"}
                </span>
                <span>{account.emailVerified ? "Verified" : "Unverified"}</span>
              </div>
            )}
            <ProfileDropdown name={name} email={email} account={account} />
          </div>
        </header>

        <main className="px-4 pb-10 pt-20 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}