"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { authClient } from "@/lib/auth-client";
import { getAuthenticatedAccount } from "@/lib/auth-state";
import logo from "@/app/assets/scholarpath-Logo.png";

export type DashboardRole = "applicant" | "admin" | "super_admin";

interface NavItem {
  href: string;
  label: string;
  icon: string;
  badge?: string;
}

interface NavSection {
  label: string;
  items: NavItem[];
}

const applicantSections: NavSection[] = [
  {
    label: "MAIN",
    items: [
      { href: "/dashboard", label: "Overview", icon: "dashboard" },
      { href: "/programmes", label: "Explore Scholarships", icon: "explore" },
      { href: "/shortlist", label: "My Shortlist", icon: "bookmark" },
      { href: "/applications", label: "My Applications", icon: "description" },
      { href: "/checklist", label: "Deadlines", icon: "event" },
    ],
  },
  {
    label: "SCHOLARSHIP PROGRAMMES",
    items: [
      { href: "/programmes?q=erasmus", label: "Erasmus Mundus", icon: "public" },
      { href: "/programmes?q=daad", label: "DAAD", icon: "school" },
      { href: "/programmes?q=commonwealth", label: "Commonwealth", icon: "public" },
      { href: "/programmes?q=hungarian", label: "Sponsorship Hungarian", icon: "public" },
      { href: "/programmes?q=australia", label: "Australia Awards", icon: "public" },
      { href: "/programmes?q=global korea", label: "Global Korea (GKS)", icon: "public" },
      { href: "/programmes?q=mext", label: "NEXT Japan", icon: "public" },
      { href: "/programmes?q=chevening", label: "Chevening", icon: "public" },
      { href: "/programmes?q=chinese", label: "Chinese Govt (CSC)", icon: "public" },
      { href: "/programmes", label: "Other Scholarships", icon: "public" },
    ],
  },
  {
    label: "MY ACADEMIC PROFILE",
    items: [
      { href: "/profile", label: "Personal Information", icon: "person" },
      { href: "/education", label: "Degrees & Qualifications", icon: "school" },
      { href: "/education", label: "Transcript & Courses", icon: "receipt_long" },
      { href: "/profile", label: "Profile Match (AI)", icon: "auto_awesome" },
      { href: "/languages", label: "English Proficiency", icon: "language" },
    ],
  },
  {
    label: "DOCUMENTS",
    items: [
      { href: "/sources", label: "All Documents", icon: "folder" },
      { href: "/sources", label: "Transcripts & Degrees", icon: "description" },
      { href: "/sources", label: "CV & SOP Vault", icon: "folder_shared" },
    ],
  },
  {
    label: "ACCOUNT",
    items: [{ href: "/profile", label: "Settings", icon: "settings" }],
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
  {
    label: "PERMISSIONS",
    items: [
      { href: "/admin/permissions", label: "Permission Management", icon: "admin_panel_settings" },
      { href: "/admin/promote", label: "Promote to Admin", icon: "person_add" },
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
}: {
  role: DashboardRole;
  name: string;
  email: string;
}) {
  const pathname = usePathname();
  const sections =
    role === "super_admin"
      ? superAdminSections
      : role === "admin"
        ? staffSections
        : applicantSections;

  return (
    <div className="flex h-full flex-col bg-surface-container-low">
      <Link href="/" className="flex items-center gap-2 px-4 py-4">
        <Image src={logo} alt="ScholarPath" className="h-8 w-auto object-contain" />
      </Link>
      <nav className="flex-1 overflow-y-auto px-3 pb-3" aria-label="Dashboard navigation">
        {sections.map((section) => (
          <div key={section.label} className="mb-4">
            <p className="px-2 pb-1.5 font-label-sm text-label-sm font-semibold uppercase tracking-wider text-[#8a887f]">
              {section.label}
            </p>
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={`${item.label}-${item.href}`}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-2.5 rounded-lg px-2 py-2 font-body-sm text-body-sm transition-colors ${
                      active
                        ? "bg-[#1b1c1c] text-white"
                        : "text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
                    }`}
                  >
                    <span className="material-symbols-outlined shrink-0 text-[18px]" aria-hidden="true">
                      {item.icon}
                    </span>
                    <span className="min-w-0 flex-1 truncate">{item.label}</span>
                    {item.badge && (
                      <span className="shrink-0 rounded-full bg-primary-container px-1.5 py-0.5 text-[10px] font-bold text-on-primary-container">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
      <div className="flex items-center gap-2 border-t border-surface-container-high px-4 py-3">
        <span className="flex size-8 items-center justify-center rounded-full bg-[#6c5e00] font-title-md text-title-md text-on-primary">
          {(name || email || "?").trim().charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-body-sm text-body-sm font-semibold text-on-surface">{name}</p>
          <p className="truncate font-label-sm text-label-sm text-[#6b6a63]">
            Master&apos;s Applicant {role === "super_admin" ? "· Super Admin" : role === "admin" ? "· Admin" : "2027–28"}
          </p>
        </div>
        <span className="material-symbols-outlined text-[18px] text-[#6b6a63]" aria-hidden="true">
          logout
        </span>
      </div>
    </div>
  );
}

interface ProfileMenuProps {
  name: string;
  email: string;
  onSignOut: () => void;
}

function ProfileMenu({
  name,
  email,
  onSignOut,
}: ProfileMenuProps) {
  const [open, setOpen] = useState(false);
  const [account, setAccount] = useState<{
    emailVerified: boolean;
    accountStatus: string;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    getAuthenticatedAccount().then((a) => {
      if (!cancelled && a) {
        setAccount({ emailVerified: a.emailVerified, accountStatus: a.accountStatus });
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSignOut = async () => {
    setOpen(false);
    await onSignOut();
  };

  return (
    <div className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-3 rounded-full bg-[#6c5e00] p-1 text-on-primary hover:bg-[#6c5e00]/90 focus:outline-none"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#6c5e00] font-title-md text-title-md text-on-primary">
          {(name || email || "?").trim().charAt(0).toUpperCase()}
        </span>
        <div className="hidden sm:flex flex-col min-w-0">
          <p className="truncate font-body-sm text-body-sm font-semibold text-on-surface">{name}</p>
          <p className="truncate font-label-sm text-label-sm text-[#6b6a63]">{email}</p>
        </div>
        <span className="material-symbols-outlined text-[16px] text-on-surface" aria-hidden="true">
          arrow_drop_down
        </span>
      </button>

      {open && (
        <div
          className="absolute right-0 mt-2 w-56 rounded-xl border border-surface-container-high bg-surface-container-low shadow-lg z-50"
        >
          <div className="p-4 space-y-4">
            <div className="flex items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#6c5e00] font-title-md text-title-md text-on-primary">
                {(name || "?").trim().charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="font-title-md text-title-md font-bold text-on-surface truncate">{name}</p>
                <p className="font-label-sm text-label-sm text-secondary truncate">{email}</p>
                {account && account.emailVerified ? (
                  <div className="mt-1 flex items-center gap-1.5">
                    <span className="size-1.5 rounded-full bg-[#6c5e00]" />
                    <span className="font-label-sm text-label-sm text-[#6c5e00]">Verified</span>
                  </div>
                ) : null}
                {account && account.accountStatus !== "active" ? (
                  <p className="mt-1 font-label-sm text-label-sm text-on-error-container">
                    Status: {account.accountStatus.replace(/_/g, " ")}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="border-t border-surface-container-high pt-2 space-y-1">
              <Link
                href="/profile"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 rounded-lg px-3 py-2.5 font-body-sm text-body-sm text-on-surface hover:bg-surface-container-high"
              >
                <span className="material-symbols-outlined shrink-0 text-[18px]" aria-hidden="true">
                  person
                </span>
                <span>My Profile</span>
              </Link>

              <button
                type="button"
                onClick={handleSignOut}
                className="flex items-center gap-2 rounded-lg px-3 py-2.5 font-body-sm text-body-sm text-on-surface hover:bg-surface-container-high"
              >
                <span className="material-symbols-outlined shrink-0 text-[18px]" aria-hidden="true">
                  logout
                </span>
                <span>Sign out</span>
              </button>
            </div>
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
  const router = useRouter();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleSignOut() {
    await authClient.signOut();
    router.push("/sign-in");
    router.refresh();
  }

  const isDashboard = pathname === "/dashboard" || pathname.startsWith("/admin/");

  return (
    <div className="min-h-screen bg-surface-container-low font-body-md text-body-md text-on-surface">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[236px] border-r border-surface-container-high lg:block">
        <Sidebar role={role} name={name} email={email} />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            className="absolute inset-0 bg-black/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 w-[260px] border-r border-surface-container-high bg-surface-container-low">
            <Sidebar role={role} name={name} email={email} />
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
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              menu
            </span>
          </button>
          <span className="font-title-md text-title-md font-bold text-on-surface">
            {isDashboard ? "Dashboard Overview" : "ScholarPath Workspace"}
          </span>
          <span className="hidden rounded-full bg-primary-container px-2.5 py-1 font-label-sm text-label-sm font-bold text-on-primary-container sm:inline-flex">
            Intake 2027–2028
          </span>
          <form
            className="ml-auto hidden max-w-xs flex-1 items-center gap-2 rounded-full border border-surface-container-high bg-surface-container-low px-3 py-1.5 md:flex"
            onSubmit={(event) => {
              event.preventDefault();
              const data = new FormData(event.currentTarget);
              const q = String(data.get("q") ?? "").trim();
              router.push(q ? `/programmes?q=${encodeURIComponent(q)}` : "/programmes");
            }}
          >
            <span className="material-symbols-outlined text-[18px] text-[#8a887f]" aria-hidden="true">
              search
            </span>
            <input
              name="q"
              aria-label="Search scholarships"
              placeholder="Search scholarships, programmes"
              className="min-w-0 flex-1 bg-transparent font-body-sm text-body-sm outline-none placeholder:text-[#8a887f]"
            />
          </form>
          <ProfileMenu name={name} email={email} onSignOut={handleSignOut} />
        </header>

        <main className="px-4 pb-10 pt-20 sm:px-6 lg:px-8">{children}</main>

        <footer className="border-t border-surface-container-high px-4 py-4 text-center font-body-sm text-body-sm text-[#8a887f] lg:px-8">
          ScholarPath · Independent scholarship discovery and preparation platform. Compatibility guidance is advisory, not an admission decision.
        </footer>
      </div>
    </div>
  );
}
