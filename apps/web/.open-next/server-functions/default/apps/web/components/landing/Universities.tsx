import Link from "next/link"
import { ArrowRight, MapPin } from "lucide-react"

import { universities } from "@/lib/landing-data"

export function Universities() {
  return (
    <section id="universities" aria-labelledby="universities-title" className="w-full bg-surface py-20">
      <div className="mx-auto max-w-7xl px-margin md:px-margin-desktop">
        <div className="mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="font-label-md text-label-md font-bold uppercase tracking-wider text-[#6c5e00]">
              Partner universities
            </span>
            <h2 id="universities-title" className="mt-1 font-display text-3xl font-extrabold tracking-tight text-on-surface md:text-4xl">
              Top-ranked universities
            </h2>
            <p className="mt-1 font-body-lg text-body-lg text-on-surface-variant">
              Sample university cards. Live partner records will replace these once verified.
            </p>
          </div>
          <Link
            href="#scholarships"
            className="inline-flex items-center gap-2 font-title-md text-title-md font-bold text-on-surface transition-colors hover:text-[#6c5e00]"
          >
            Explore scholarships
            <ArrowRight className="size-5" aria-hidden="true" />
          </Link>
        </div>

        <ul className="grid grid-cols-1 gap-space-lg sm:grid-cols-2 lg:grid-cols-4">
          {universities.map((u) => (
            <li
              key={u.name}
              className="flex flex-col justify-between rounded-2xl border border-surface-container-high bg-surface-container-lowest p-5 shadow-sm transition-all hover:shadow-xl"
            >
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <span className="flex size-12 items-center justify-center rounded-xl bg-surface-container-high font-title-md text-title-md font-bold text-on-surface">
                    {u.mark}
                  </span>
                  <span className="rounded-full bg-surface-container px-2 py-0.5 font-label-sm text-[11px] font-semibold text-secondary">
                    {u.note}
                  </span>
                </div>
                <h3 className="mb-1 font-title-lg text-title-lg font-bold text-on-surface">{u.name}</h3>
                <p className="mb-3 flex items-center gap-1 font-label-sm text-label-sm text-secondary">
                  <MapPin className="size-3.5" aria-hidden="true" />
                  {u.country}
                </p>
                <div className="mb-4 rounded-xl bg-surface-container-low p-3 font-label-sm text-label-sm text-on-surface-variant">
                  {u.focus}
                </div>
              </div>
              <Link
                href="#scholarships"
                className="flex w-full items-center justify-center gap-1 rounded-xl bg-surface-container py-2.5 font-title-md text-body-sm font-semibold text-on-surface transition-colors hover:bg-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                View programmes
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  chevron_right
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}