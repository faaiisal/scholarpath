import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { cn } from "@workspace/ui/lib/utils"

import { features } from "@/lib/landing-data"

const accentBox = {
  primary: "bg-primary-container/30",
  tertiary: "bg-tertiary-container/40",
  neutral: "bg-surface-container-high",
} as const

const accentText = {
  primary: "text-[#6c5e00]",
  tertiary: "text-tertiary",
  neutral: "text-on-surface",
} as const

export function Features() {
  return (
    <section id="features" aria-labelledby="features-title" className="w-full bg-surface-container-low py-20">
      <div className="mx-auto max-w-7xl px-margin md:px-margin-desktop">
        <div className="mx-auto mb-14 max-w-2xl text-center">
          <span className="font-label-md text-label-md font-bold uppercase tracking-wider text-[#6c5e00]">
            Why Choose ScholarPath
          </span>
          <h2
            id="features-title"
            className="mt-1 font-display text-3xl font-extrabold tracking-tight text-on-surface md:text-4xl"
          >
            Built for International Master&apos;s Success
          </h2>
          <p className="mt-2 font-body-lg text-body-lg text-on-surface-variant">
            Everything you need to navigate overseas funding with complete transparency and algorithmic precision.
          </p>
        </div>

        <ul className="grid grid-cols-1 gap-space-lg md:grid-cols-2 lg:grid-cols-4">
          {features.map((f) => (
            <li key={f.title} className="flex">
              <Card className="group h-full w-full justify-between gap-0 rounded-2xl border border-surface-container-high bg-surface-container-lowest px-space-lg py-0 ring-0 shadow-sm transition-all hover:shadow-xl has-data-[slot=card-footer]:pb-0 [--card-spacing:1.5rem]">
                <CardHeader className="flex flex-col gap-0 px-0 pt-space-lg">
                  <div
                    className={cn(
                      "mb-6 flex size-14 items-center justify-center rounded-2xl transition-transform group-hover:scale-105",
                      accentBox[f.accent]
                    )}
                  >
                    <span className={cn("material-symbols-outlined text-[32px]", accentText[f.accent])} aria-hidden="true">
                      {f.icon}
                    </span>
                  </div>
                  <CardTitle
                    role="heading"
                    aria-level={3}
                    className="mb-2 font-title-lg text-title-lg font-bold text-on-surface transition-colors group-hover:text-[#6c5e00]"
                  >
                    {f.title}
                  </CardTitle>
                  <CardDescription className="font-body-sm text-body-sm leading-relaxed text-on-surface-variant">
                    {f.description}
                  </CardDescription>
                </CardHeader>
                <CardFooter className="mt-4 border-t border-surface-container-low bg-transparent px-0">
                  <span
                    className={cn(
                      "flex items-center gap-1 font-label-sm text-label-sm font-semibold",
                      accentText[f.accent]
                    )}
                  >
                    {f.footer}
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      chevron_right
                    </span>
                  </span>
                </CardFooter>
              </Card>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
