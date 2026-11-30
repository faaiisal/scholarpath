"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Menu, UserRound, X } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import logo from "@/app/assets/scholarpath-Logo.png"

const navLinks = [
  { href: "/", label: "Home" },
  { href: "#scholarships", label: "Scholarships" },
  { href: "#universities", label: "Universities" },
  { href: "#how-it-works", label: "How It Works" },
  { href: "#about", label: "About" },
]

export function Navbar() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-surface-container-high bg-surface-container-lowest/90 shadow-[0_1px_8px_rgba(0,0,0,0.04)] backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-space-md px-margin">
        <div className="flex items-center gap-space-xl">
          <Link href="/" className="flex items-center rounded-lg focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
            <Image src={logo} alt="ScholarPath" priority className="h-9 w-auto" />
          </Link>

          <nav className="hidden items-center gap-space-sm md:flex" aria-label="Main">
            {navLinks.map((link) => {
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
          <Link
            href="#sign-in"
            className="whitespace-nowrap px-space-md py-space-xs font-title-md text-title-md text-on-surface-variant transition-colors hover:text-on-surface"
          >
            Sign In
          </Link>
          <Button
            render={<Link href="#get-started" />}
            nativeButton={false}
            className="h-auto rounded-full bg-primary-container px-space-lg py-space-sm font-title-md text-title-md text-on-primary-fixed shadow-sm transition-transform hover:bg-primary-fixed active:scale-[0.98]"
          >
            Get Started
          </Button>
          <div className="flex size-8 items-center justify-center rounded-full bg-[#6c5e00]">
            <UserRound className="size-[18px] text-on-primary" aria-hidden="true" />
          </div>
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
          {navLinks.map((link) => {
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
            <Link
              href="#sign-in"
              onClick={() => setOpen(false)}
              className="rounded-full px-space-md py-space-sm font-title-md text-title-md text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
            >
              Sign In
            </Link>
            <Button
              render={<Link href="#get-started" onClick={() => setOpen(false)} />}
              nativeButton={false}
              className="h-auto w-full rounded-full bg-primary-container px-space-lg py-space-sm font-title-md text-title-md text-on-primary-fixed shadow-sm hover:bg-primary-fixed"
            >
              Get Started
            </Button>
          </div>
        </nav>
      </div>
    </header>
  )
}