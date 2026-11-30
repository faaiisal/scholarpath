"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { ArrowRight, ChevronDown, Search, Sparkles, X } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { quickFilters } from "@/lib/landing-data"

const suggestions = [
  {
    title: "Erasmus Mundus: Data Engineering & AI",
    meta: "Multiple EU countries · Fully funded · Deadline Jan 15",
    tag: "Sample",
  },
  {
    title: "DAAD Helmut-Schmidt: Public Policy & Governance",
    meta: "Germany · Tuition-free · English-taught",
    tag: "Sample",
  },
  {
    title: "Commonwealth Master's Scholarships",
    meta: "United Kingdom · Full tuition + stipend",
    tag: "Sample",
  },
]

const countries = [
  "All countries (50+)",
  "Germany (DAAD / TU9)",
  "United Kingdom (Chevening)",
  "European Consortia (EMJM)",
  "Nordics & Scandinavia",
  "Japan (MEXT) & Korea (GKS)",
]

const disciplines = [
  "All disciplines",
  "Engineering & Computer Science",
  "Economics & Public Policy",
  "Biomedical & Health",
  "Climate & Environmental Sciences",
]

const coverage = [
  "100% Fully Funded + Monthly Stipend",
  "100% Tuition Fee Waiver Only",
  "Living Grant & Research Allowance",
]

function SelectField({ label, options }: { label: string; options: string[] }) {
  return (
    <label className="relative flex cursor-pointer flex-col rounded-xl border border-surface-container bg-surface-container-low px-3.5 py-2 transition-colors hover:border-outline-variant hover:bg-surface-container">
      <span className="pointer-events-none font-label-sm text-[10px] font-bold uppercase tracking-wider text-secondary">
        {label}
      </span>
      <select className="mt-0.5 cursor-pointer appearance-none bg-transparent pr-6 font-title-md text-body-sm text-on-surface focus:outline-none">
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute bottom-2.5 right-3 size-4 text-secondary" aria-hidden="true" />
    </label>
  )
}

export function Hero() {
  const [query, setQuery] = useState("")
  const [open, setOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const filtered = useMemo(() => {
    if (!query.trim()) return suggestions
    const q = query.toLowerCase()
    return suggestions.filter((s) => s.title.toLowerCase().includes(q))
  }, [query])

  const showDropdown = open

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        inputRef.current?.focus()
        setOpen(true)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  return (
    <section id="hero" className="relative w-full overflow-hidden bg-surface py-20">
      <div className="pointer-events-none absolute -top-32 left-1/2 -z-10 h-[350px] w-[700px] -translate-x-1/2 rounded-full bg-gradient-to-tr from-primary-container/20 to-tertiary-container/20 blur-3xl" />

      <div className="mx-auto flex max-w-7xl flex-col items-center px-margin text-center md:px-margin-desktop">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-surface-container-high bg-surface-container-lowest px-4 py-1.5 shadow-sm">
          <span className="size-2 animate-pulse rounded-full bg-tertiary" />
          <span className="font-label-md text-label-md font-semibold text-on-surface">
            500+ Partner Universities &amp; 100% Fully Funded Consortia
          </span>
          <span className="text-[12px] text-secondary">|</span>
          <span className="font-label-sm text-label-sm font-bold text-[#6c5e00]">2027–2028 Cohort</span>
        </div>

        <h1 className="mb-4 max-w-4xl font-display text-[44px] font-extrabold leading-[52px] tracking-tight text-on-surface md:text-[52px] md:leading-[60px]">
          Find Your Perfect Master&apos;s Scholarship Abroad
        </h1>

        <p className="mx-auto mb-10 max-w-2xl font-body-lg text-body-lg leading-relaxed text-on-surface-variant">
          Guided by your academic background, matched to verified global consortia. Explore tuition-free
          programmes, living stipends, and transcript prerequisite checks in minutes.
        </p>

        <div className="mb-6 flex w-full max-w-4xl flex-col gap-3.5 rounded-2xl border border-surface-container-high bg-surface-container-lowest p-space-md text-left shadow-2xl">
          <div className="relative flex items-center gap-space-sm rounded-xl border border-surface-container bg-surface-container-low px-space-md py-3 shadow-sm transition-all focus-within:border-[#6c5e00] focus-within:bg-surface-container-lowest hover:border-outline-variant">
            <Search className="size-5 shrink-0 text-[#6c5e00]" aria-hidden="true" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setOpen(true)
              }}
              onFocus={() => setOpen(true)}
              onBlur={() => window.setTimeout(() => setOpen(false), 150)}
              placeholder="Search degree, field, or destination (e.g. Computer Science, Erasmus Mundus, Germany...)"
              aria-label="Search scholarships"
              aria-expanded={showDropdown}
              aria-controls="hero-autocomplete"
              className="w-full bg-transparent font-body-md text-body-md text-on-surface placeholder:text-secondary focus:outline-none"
            />
            {query ? (
              <button
                type="button"
                onClick={() => {
                  setQuery("")
                  inputRef.current?.focus()
                }}
                aria-label="Clear search"
                className="rounded p-1 text-secondary hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                <X className="size-4" />
              </button>
            ) : (
              <kbd className="hidden rounded bg-surface-container px-2.5 py-1 font-label-sm text-label-sm font-medium text-secondary md:inline-block">
                ⌘K
              </kbd>
            )}

            {showDropdown && (
              <div
                id="hero-autocomplete"
                className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-surface-container-high bg-surface-container-lowest text-left shadow-2xl"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-surface-container-low bg-surface-container-low/50 p-4">
                  <span className="font-label-sm text-[11px] font-bold uppercase tracking-wider text-secondary">
                    Suggested matches
                  </span>
                  <span className="rounded bg-surface-container px-2 py-0.5 text-[11px] font-medium text-secondary">
                    Sample data
                  </span>
                </div>
                <div className="space-y-1.5 p-3">
                  <div className="flex items-center gap-3 rounded-xl border border-tertiary-container/40 bg-tertiary-container/20 p-3">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-tertiary text-on-tertiary">
                      <Sparkles className="size-[18px]" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-title-md text-title-md font-bold text-on-surface">Match insight</span>
                        <span className="rounded-full border border-tertiary/20 bg-surface-container-lowest px-2 py-0.5 font-label-sm text-[11px] font-bold text-tertiary">
                          Preview
                        </span>
                      </div>
                      <p className="mt-0.5 font-body-sm text-body-sm text-on-surface-variant">
                        Add your profile to see how your degree and credits line up with each consortium.
                      </p>
                    </div>
                  </div>

                  {filtered.length > 0 ? (
                    filtered.map((s) => (
                      <Link
                        key={s.title}
                        href="#scholarships"
                        className="group flex items-center justify-between rounded-xl border border-transparent p-3 transition-colors hover:border-surface-container hover:bg-surface-container-low"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-title-md text-body-md font-bold text-on-surface group-hover:text-[#6c5e00]">
                              {s.title}
                            </span>
                            <span className="rounded-full bg-surface-container px-1.5 py-0.5 font-label-sm text-[10px] font-bold text-secondary">
                              {s.tag}
                            </span>
                          </div>
                          <p className="mt-0.5 font-body-sm text-[12px] text-secondary">{s.meta}</p>
                        </div>
                        <ArrowRight className="size-5 text-secondary transition-colors group-hover:text-[#6c5e00]" aria-hidden="true" />
                      </Link>
                    ))
                  ) : (
                    <p className="px-3 py-4 text-center font-body-sm text-body-sm text-secondary">
                      No sample suggestions match “{query}”.
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-space-sm pt-0.5 sm:grid-cols-4">
            <SelectField label="Target country" options={countries} />
            <SelectField label="Degree / Specialization" options={disciplines} />
            <SelectField label="Coverage level" options={coverage} />
            <Button
              render={<Link href="#scholarships" />}
              nativeButton={false}
              className="h-auto rounded-xl bg-primary-container px-space-md py-2.5 font-title-md text-title-md font-bold text-on-primary-fixed shadow-md transition-all hover:bg-primary-fixed hover:shadow-lg active:scale-[0.98]"
            >
              Search &amp; Match
              <ArrowRight className="size-5" aria-hidden="true" />
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 border-t border-surface-container pt-2">
            <span className="mr-1 font-label-sm text-[11px] font-semibold uppercase tracking-wider text-secondary">
              Quick filters:
            </span>
            {quickFilters.map((f) => (
              <button
                key={f.label}
                type="button"
                className="inline-flex items-center gap-1 rounded-full bg-surface-container px-2.5 py-1 font-label-sm text-[11px] font-medium text-on-surface-variant transition-colors hover:bg-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                <span className="material-symbols-outlined text-[14px] text-secondary" aria-hidden="true">
                  {f.icon}
                </span>
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 font-label-sm text-label-sm text-on-surface-variant">
          <span className="font-medium text-secondary">Popular searches:</span>
          {["Erasmus Mundus AI", "DAAD Helmut-Schmidt", "Chevening UK", "Tuition-free Germany", "KAUST Fellowships"].map(
            (label) => (
              <Link
                key={label}
                href="#scholarships"
                className="rounded-full bg-surface-container px-3 py-1 transition-colors hover:bg-surface-container-high"
              >
                {label}
              </Link>
            )
          )}
        </div>
      </div>
    </section>
  )
}