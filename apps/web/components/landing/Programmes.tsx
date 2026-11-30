import Link from "next/link"
import { ArrowRight, ChevronRight, Info } from "lucide-react"

import { programmes } from "@/lib/landing-data"

const toneClass = {
  tertiary: "text-tertiary",
  strong: "text-on-surface font-semibold",
} as const

export function Programmes() {
  return (
    <section id="scholarships" aria-labelledby="programmes-title" className="w-full bg-surface-container-low py-20">
      <div className="mx-auto max-w-7xl px-margin md:px-margin-desktop">
        <div className="mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="font-label-md text-label-md font-bold uppercase tracking-wider text-[#6c5e00]">
              Top Ranked Consortia
            </span>
            <h2
              id="programmes-title"
              className="mt-1 font-display text-3xl font-extrabold tracking-tight text-on-surface md:text-4xl"
            >
              Flagship Fully Funded Master&apos;s Programmes
            </h2>
            <p className="mt-1 font-body-lg text-body-lg text-on-surface-variant">
              Official cohort opportunities covering full tuition waivers, monthly living subsidies, and international
              travel.
            </p>
          </div>
          <Link
            href="#scholarships"
            className="inline-flex items-center gap-2 font-title-md text-title-md font-bold text-on-surface transition-colors hover:text-[#6c5e00]"
          >
            Explore all scholarships
            <ArrowRight className="size-5" aria-hidden="true" />
          </Link>
        </div>

        <ul className="grid grid-cols-1 gap-space-lg md:grid-cols-2 lg:grid-cols-4">
          {programmes.map((p) => (
            <li
              key={p.name}
              className="group flex flex-col justify-between rounded-2xl border border-surface-container-high bg-surface-container-lowest p-5 shadow-sm transition-all hover:shadow-xl"
            >
              <div>
                <div className="mb-3.5 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className="flex size-9 items-center justify-center rounded-xl bg-surface-container-high text-[20px] shadow-sm"
                      aria-hidden="true"
                    >
                      {p.flag}
                    </span>
                    <span className="rounded-full bg-surface-container px-2 py-0.5 text-[11px] font-bold text-on-surface-variant">
                      {p.badge}
                    </span>
                  </div>
                  <span className="rounded-full bg-tertiary-container px-2 py-0.5 text-[11px] font-bold text-on-tertiary-container">
                    {p.funded}
                  </span>
                </div>

                <h3 className="mb-1 font-title-lg text-title-lg font-bold text-on-surface transition-colors group-hover:text-[#6c5e00]">
                  {p.name}
                </h3>
                <p className="mb-3 font-label-sm text-label-sm text-secondary">{p.location}</p>

                <dl className="mb-4 space-y-1.5 rounded-xl border border-surface-container bg-surface-container-low p-3 font-label-sm text-label-sm">
                  {p.rows.map((row, i) => (
                    <div
                      key={row.label}
                      className={
                        "flex items-center justify-between" +
                        (i === p.rows.length - 1 ? " border-t border-surface-container pt-1" : "")
                      }
                    >
                      <dt className="text-secondary">{row.label}</dt>
                      <dd className={toneClass[row.tone ?? "strong"]}>{row.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div>
                <div className="mb-3 flex items-center justify-between text-[12px] text-secondary">
                  <span>Deadline: {p.deadline}</span>
                  <span className="flex items-center gap-0.5 font-bold text-secondary">
                    <Info className="size-3.5" aria-hidden="true" />
                    Sample
                  </span>
                </div>
                <Link
                  href="#scholarships"
                  className="flex w-full items-center justify-center gap-1 rounded-xl bg-inverse-surface py-2.5 font-title-md text-body-sm font-semibold text-inverse-on-surface shadow-sm transition-all hover:bg-black hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                  View programme details
                  <ChevronRight className="size-4" aria-hidden="true" />
                </Link>
              </div>
            </li>
          ))}
        </ul>

        <p className="mt-6 text-center font-label-sm text-label-sm text-secondary">
          Sample data shown for layout only — always confirm deadlines and amounts on the official programme portal.
        </p>
      </div>
    </section>
  )
}
