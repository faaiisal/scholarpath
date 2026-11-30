import { CheckCircle2 } from "lucide-react"

import { steps } from "@/lib/landing-data"

export function HowItWorks() {
  return (
    <section id="how-it-works" aria-labelledby="how-title" className="w-full bg-surface py-20">
      <div className="mx-auto max-w-7xl px-margin md:px-margin-desktop">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="relative lg:col-span-5">
            <div className="rounded-3xl border border-surface-container bg-gradient-to-tr from-primary-container/30 to-tertiary-container/20 p-6 shadow-xl sm:p-8">
              <div className="space-y-4 rounded-2xl border border-surface-container-high bg-surface-container-lowest p-6 shadow-md">
                <div className="flex items-center justify-between">
                  <span className="font-label-md text-label-md font-bold text-on-surface">Applicant readiness</span>
                  <span className="rounded-full bg-tertiary-container px-2.5 py-0.5 text-[12px] font-bold text-on-tertiary-container">
                    2027 ready
                  </span>
                </div>
                <div className="space-y-3">
                  {[
                    { label: "Degree prerequisite match", value: "100%", width: "w-full", tone: "bg-tertiary", text: "text-tertiary" },
                    { label: "Credit alignment", value: "94%", width: "w-[94%]", tone: "bg-primary-container", text: "text-[#6c5e00]" },
                    { label: "Language / MOI acceptance", value: "Verified", width: "w-full", tone: "bg-tertiary", text: "text-tertiary" },
                  ].map((row) => (
                    <div key={row.label}>
                      <div className="mb-1 flex justify-between font-body-sm">
                        <span>{row.label}</span>
                        <span className={`font-bold ${row.text}`}>{row.value}</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-surface-container-high">
                        <div className={`h-2 rounded-full ${row.tone} ${row.width}`} />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex items-center gap-3 rounded-xl border border-surface-container bg-surface-container-low p-3.5 font-body-sm text-on-surface-variant">
                  <CheckCircle2 className="size-6 text-[#6c5e00]" aria-hidden="true" />
                  <div>
                    <p className="text-[13px] font-semibold text-on-surface">Sample consortium preview</p>
                    <p className="text-[11px] text-secondary">Illustrative readiness scores only</p>
                  </div>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between px-2 font-body-sm text-on-surface-variant">
                <span>Based on published requirements</span>
                <span>Illustrative</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-6 lg:col-span-7">
            <div>
              <span className="font-label-md text-label-md font-bold uppercase tracking-wider text-[#6c5e00]">
                A clear four-step process
              </span>
              <h2 id="how-title" className="mt-1 font-display text-3xl font-extrabold tracking-tight text-on-surface md:text-4xl">
                How ScholarPath guides your application
              </h2>
              <p className="mt-2 font-body-lg text-body-lg text-on-surface-variant">
                From academic profiling to submission, here is how the workflow keeps your application focused.
              </p>
            </div>

            <ol className="space-y-4">
              {steps.map((step) => (
                <li
                  key={step.number}
                  className="flex items-start gap-4 rounded-2xl border border-surface-container-high bg-surface-container-lowest p-4 shadow-sm"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-inverse-surface font-title-md text-title-md font-bold text-inverse-on-surface">
                    {step.number}
                  </span>
                  <div>
                    <h3 className="font-title-md text-title-md font-bold text-on-surface">{step.title}</h3>
                    <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">{step.description}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  )
}