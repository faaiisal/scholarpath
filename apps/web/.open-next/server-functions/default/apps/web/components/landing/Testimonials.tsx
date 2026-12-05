import { Quote, Star } from "lucide-react"

import { testimonial } from "@/lib/landing-data"

export function Testimonials() {
  return (
    <section id="testimonials" aria-labelledby="testimonials-title" className="w-full bg-surface-container-low py-20">
      <div className="mx-auto max-w-5xl px-margin md:px-margin-desktop">
        <h2 id="testimonials-title" className="sr-only">
          Testimonials
        </h2>
        <figure className="relative overflow-hidden rounded-3xl border border-surface-container-high bg-surface-container-lowest p-8 shadow-xl sm:p-12">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-primary-container/20 px-3 py-1 font-label-sm text-label-sm font-semibold text-on-surface">
            <Quote className="size-4 text-tertiary" aria-hidden="true" />
            Sample testimonial — placeholder content
          </div>

          <div className="flex flex-col items-center gap-8 md:flex-row">
            <div className="flex shrink-0 flex-col items-center text-center">
              <div className="mb-3 flex size-20 items-center justify-center rounded-full bg-primary-container font-display text-2xl font-bold text-on-primary-fixed shadow-md">
                {testimonial.initials}
              </div>
              <figcaption>
                <span className="block font-title-md text-title-md font-bold text-on-surface">{testimonial.name}</span>
                <span className="block font-label-sm text-label-sm text-on-surface-variant">{testimonial.role}</span>
              </figcaption>
              <div className="mt-2 flex items-center gap-1 text-[#6c5e00]" aria-label="Five out of five stars (sample)">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="size-[18px] fill-current" aria-hidden="true" />
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <blockquote className="font-display text-xl font-semibold leading-relaxed text-on-surface md:text-[22px]">
                “{testimonial.quote}”
              </blockquote>
              <div className="flex flex-wrap items-center gap-6 pt-2 font-body-sm text-secondary">
                <span>
                  Illustrative only: <strong className="text-on-surface">no real applicant is represented</strong>
                </span>
              </div>
            </div>
          </div>
        </figure>
      </div>
    </section>
  )
}