"use client"

import { useEffect, useRef, useState } from "react"

import { stats, type Stat } from "@/lib/landing-data"

function useCountUp(target: number, active: boolean, duration = 1600) {
  const [value, setValue] = useState(0)

  useEffect(() => {
    if (!active) return
    const prefersReduced =
      typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (prefersReduced) {
      setValue(target)
      return
    }

    let frame = 0
    const start = performance.now()
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - progress, 3)
      setValue(Math.round(target * eased))
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [active, target, duration])

  return value
}

function StatItem({ stat, active }: { stat: Stat; active: boolean }) {
  const value = useCountUp(stat.value, active)
  const final = `${stat.value.toLocaleString("en-US")}${stat.suffix}`

  return (
    <div className="flex flex-col items-center pt-2 md:pt-0">
      <span className="font-display text-[36px] font-bold leading-none text-primary-container" aria-hidden="true">
        {value.toLocaleString("en-US")}
        {stat.suffix}
      </span>
      <span className="sr-only">{final}</span>
      <span className="mt-1 font-label-md text-label-md text-secondary-fixed">{stat.label}</span>
    </div>
  )
}

export function Stats() {
  const ref = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === "undefined") {
      setActive(true)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActive(true)
            observer.disconnect()
          }
        }
      },
      { threshold: 0.3 }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <section
      id="stats"
      aria-label="ScholarPath by the numbers"
      className="w-full border-y border-surface-container-high bg-inverse-surface py-8 text-inverse-on-surface"
    >
      <div
        ref={ref}
        className="mx-auto grid max-w-7xl grid-cols-2 gap-6 divide-y divide-surface-container/20 px-margin text-center md:grid-cols-4 md:divide-x md:divide-y-0 md:px-margin-desktop"
      >
        {stats.map((stat) => (
          <StatItem key={stat.label} stat={stat} active={active} />
        ))}
      </div>
    </section>
  )
}
