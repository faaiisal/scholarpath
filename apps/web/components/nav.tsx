"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Dashboard" },
  { href: "/programmes", label: "Programmes" },
  { href: "/profile", label: "Profile & Match" },
  { href: "/checklist", label: "Checklist" },
  { href: "/sources", label: "Sources & Audit" },
];

export function Nav() {
  const pathname = usePathname();
  return (
    <nav className="border-b bg-background">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-3">
        <Link href="/" className="mr-2 text-sm font-bold tracking-tight">
          ScholarPath
        </Link>
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={`rounded-md px-3 py-1.5 text-sm ${pathname === l.href ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}
          >
            {l.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}