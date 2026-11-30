import Image from "next/image"
import Link from "next/link"

import logo from "@/app/assets/scholarpath-Logo.png"

const columns = [
  {
    title: "Product",
    links: [
      { label: "Discover scholarships", href: "/#scholarships" },
      { label: "How it works", href: "/#how-it-works" },
      { label: "Top universities", href: "/#universities" },
      { label: "Get started", href: "/#get-started" },
    ],
  },
  {
    title: "Scholarships",
    links: [
      { label: "Erasmus Mundus", href: "/#scholarships" },
      { label: "DAAD fellowships", href: "/#scholarships" },
      { label: "Chevening awards", href: "/#scholarships" },
      { label: "Commonwealth", href: "/#scholarships" },
    ],
  },
  {
    title: "Academic tools",
    links: [
      { label: "Transcript matcher", href: "/#scholarships" },
      { label: "Eligibility check", href: "/#features" },
      { label: "Document vault", href: "/#features" },
      { label: "Deadline tracker", href: "/#features" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About", href: "/#about" },
      { label: "Testimonials", href: "/#testimonials" },
      { label: "Contact", href: "/#about" },
    ],
  },
]

export function Footer() {
  return (
    <footer id="about" className="w-full border-t border-surface-container-high bg-surface-container-lowest pb-space-lg pt-space-xl text-on-surface">
      <div className="mx-auto max-w-7xl px-margin md:px-margin-desktop">
        <div className="mb-space-xl grid grid-cols-2 gap-space-lg md:grid-cols-6">
          <div className="col-span-2 pr-space-lg">
            <div className="mb-space-md flex items-center gap-space-sm">
              <Image src={logo} alt="ScholarPath" className="h-9 w-auto" />
            </div>
            <p className="mb-space-md max-w-sm font-body-sm text-body-sm text-on-surface-variant">
              Global academic scholarship discovery, matching intelligence and application management for students and
              research advisors worldwide.
            </p>
            <div className="flex items-center gap-space-xs font-label-sm text-label-sm text-on-surface-variant">
              <span className="inline-block size-2 rounded-full bg-tertiary" />
              Currently in development
            </div>
          </div>

          {columns.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h2 className="mb-space-md font-label-md text-label-md font-semibold uppercase tracking-wider text-on-surface">
                {col.title}
              </h2>
              <ul className="space-y-space-sm">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="font-body-sm text-body-sm text-on-surface-variant transition-colors hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="flex flex-col items-center justify-between gap-space-sm border-t border-surface-container-high pt-space-md sm:flex-row">
          <p className="font-body-sm text-body-sm text-on-surface-variant">
            © {new Date().getFullYear()} ScholarPath. All rights reserved.
          </p>
          <div className="flex items-center gap-space-md">
            <Link href="#about" className="font-label-sm text-label-sm text-on-surface-variant transition-colors hover:text-on-surface">
              Terms
            </Link>
            <Link href="#about" className="font-label-sm text-label-sm text-on-surface-variant transition-colors hover:text-on-surface">
              Privacy
            </Link>
            <Link href="#about" className="font-label-sm text-label-sm text-on-surface-variant transition-colors hover:text-on-surface">
              Security
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}