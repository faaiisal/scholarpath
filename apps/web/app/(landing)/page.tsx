import type { Metadata } from "next"

import { CTA } from "@/components/landing/CTA"
import { Features } from "@/components/landing/Features"
import { Hero } from "@/components/landing/Hero"
import { HowItWorks } from "@/components/landing/HowItWorks"
import { Programmes } from "@/components/landing/Programmes"
import { Stats } from "@/components/landing/Stats"
import { Testimonials } from "@/components/landing/Testimonials"
import { Universities } from "@/components/landing/Universities"

export const metadata: Metadata = {
  title: "Find Your Perfect Master's Scholarship Abroad",
  description:
    "Discover fully funded Master's scholarships, compare eligibility, manage documents and track every application deadline in one place. Explore Erasmus Mundus, DAAD, Chevening, Commonwealth and more.",
  keywords: [
    "Master's scholarships",
    "fully funded scholarships",
    "Erasmus Mundus",
    "DAAD",
    "Chevening",
    "Commonwealth Scholarship",
    "study abroad funding",
  ],
  openGraph: {
    title: "ScholarPath — Find Your Perfect Master's Scholarship Abroad",
    description:
      "Fully funded Master's scholarships, eligibility checks, document management and application tracking in one place.",
    type: "website",
  },
}

export default function Page() {
  return (
    <>
      <Hero />
      <Stats />
      <Features />
      <HowItWorks />
      <Programmes />
      <Universities />
      <Testimonials />
      <CTA />
    </>
  )
}
