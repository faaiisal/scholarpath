import Link from "next/link"
import { ArrowRight } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

export function CTA() {
  return (
    <section id="get-started" aria-labelledby="cta-title" className="w-full bg-surface py-16">
      <div className="mx-auto max-w-7xl px-margin md:px-margin-desktop">
        <div className="relative overflow-hidden rounded-3xl bg-inverse-surface p-8 text-center text-inverse-on-surface shadow-2xl sm:p-14">
          <div className="pointer-events-none absolute -top-32 left-1/2 size-96 -translate-x-1/2 rounded-full bg-primary-container/20 blur-3xl" />
          <div className="relative z-10 mx-auto max-w-2xl space-y-4">
            <span className="inline-block rounded-full bg-white/10 px-3.5 py-1 font-label-md text-label-md font-semibold text-primary-container">
              ✦ 2027–2028 scholarship window is live
            </span>
            <h2 id="cta-title" className="font-display text-3xl font-extrabold leading-tight tracking-tight md:text-[44px]">
              Ready to start your scholarship journey?
            </h2>
            <p className="font-body-lg text-body-lg leading-relaxed text-secondary-fixed">
              Create a free account to build your academic profile, explore verified programmes and track every deadline
              in one place.
            </p>
            <div className="flex flex-col items-center justify-center gap-4 pt-4 sm:flex-row">
              <Button
                render={<Link href="#get-started" />}
                nativeButton={false}
                className="h-auto w-full rounded-full bg-primary-container px-8 py-3.5 font-title-md text-title-md font-bold text-on-primary-fixed shadow-lg transition-transform hover:bg-primary-fixed active:scale-[0.98] sm:w-auto"
              >
                Get started for free
                <ArrowRight className="size-[18px]" aria-hidden="true" />
              </Button>
              <Button
                render={<Link href="#scholarships" />}
                nativeButton={false}
                className="h-auto w-full rounded-full bg-white/10 px-8 py-3.5 font-title-md text-title-md font-medium text-inverse-on-surface transition-colors hover:bg-white/20 sm:w-auto"
              >
                Explore scholarships
              </Button>
            </div>
            <p className="pt-2 font-label-sm text-label-sm text-secondary-fixed">
              No credit card required · Free for applicants
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}