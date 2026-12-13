import { useQuery } from '@tanstack/react-query'
import { animate, stagger } from 'animejs'
import { ArrowRight, Compass, Map as MapIcon } from 'lucide-react'
import { useEffect, useMemo, useRef } from 'react'
import { lotService } from '../../../services/lotService'
import { prefersReducedMotion } from '../../../utils/motion'
import { MapSpotlightSvg } from './MapSpotlightSvg'

interface SlideHomeHeroProps {
  isActive: boolean
  onExploreMap: () => void
  onLocateLovedOne: () => void
}

export function SlideHomeHero({
  isActive,
  onExploreMap,
  onLocateLovedOne,
}: SlideHomeHeroProps) {
  const rootRef = useRef<HTMLDivElement | null>(null)
  const hasAnimatedRef = useRef(false)

  const lotsQuery = useQuery({
    queryKey: ['lots'],
    queryFn: () => lotService.getAll(),
  })

  const availableCount = useMemo(() => {
    if (!lotsQuery.data) return null
    return lotsQuery.data.filter((lot) => lot.status === 'Available').length
  }, [lotsQuery.data])

  useEffect(() => {
    if (!isActive || hasAnimatedRef.current || prefersReducedMotion()) return
    const root = rootRef.current
    if (!root) return
    hasAnimatedRef.current = true
    const targets = root.querySelectorAll('[data-hero-enter]')
    if (targets.length === 0) return

    const anim = animate(targets, {
      opacity: [0, 1],
      translateY: [14, 0],
      delay: stagger(75),
      duration: 500,
      ease: 'outCubic',
    })
    return () => {
      anim.revert()
    }
  }, [isActive])

  return (
    <section
      aria-label="Welcome to Memorial Home Zion"
      className="h-full w-full overflow-y-auto"
    >
      <div
        ref={rootRef}
        className="mx-auto flex min-h-full max-w-[1440px] flex-col justify-center px-5 py-8 sm:px-10 lg:px-20 lg:py-10"
      >
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-11">
          {/* Left Editorial Column (5 cols on 12) */}
          <div className="space-y-5 lg:col-span-5">
            <div data-hero-enter>
              <span
                className="inline-flex items-center rounded-full border px-3 py-1 text-[11px] font-semibold tracking-wide"
                style={{
                  backgroundColor: 'var(--color-brand-accent-soft)',
                  borderColor: '#E5D3AE',
                  color: '#8F7032',
                }}
              >
                Rosales, Pangasinan · Interactive Park Guide
              </span>
            </div>

            <h1
              data-hero-enter
              className="text-3xl sm:text-4xl lg:text-[46px] font-medium leading-[1.12] tracking-tight"
              style={{
                fontFamily: 'var(--font-display)',
                color: 'var(--color-ink-primary)',
              }}
            >
              A Peaceful Resting Place, Easy to Navigate
            </h1>

            <p
              data-hero-enter
              className="max-w-lg text-sm sm:text-[15.5px] leading-relaxed"
              style={{ color: 'var(--color-ink-secondary)' }}
            >
              Explore available memorial plots in real time across 12 landscaped
              sections, or locate a loved one&apos;s resting place with clear map
              guidance before you visit.
            </p>

            <div data-hero-enter className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onExploreMap}
                className="inline-flex items-center gap-2 rounded-[10px] px-5 py-3 text-sm font-semibold text-white shadow-xs transition-opacity hover:opacity-95 cursor-pointer"
                style={{ backgroundColor: 'var(--color-brand-primary)' }}
              >
                <MapIcon className="h-4 w-4" aria-hidden="true" />
                <span>Explore Interactive Map</span>
              </button>

              <button
                type="button"
                onClick={onLocateLovedOne}
                className="inline-flex items-center gap-2 rounded-[10px] border-[1.5px] px-5 py-3 text-sm font-semibold transition-colors hover:bg-[#F6EFE0]/50 cursor-pointer"
                style={{
                  backgroundColor: 'var(--color-surface-card)',
                  borderColor: 'var(--color-brand-accent)',
                  color: 'var(--color-brand-primary)',
                }}
              >
                <Compass className="h-4 w-4" aria-hidden="true" />
                <span>Locate a Loved One</span>
              </button>
            </div>

            <div
              data-hero-enter
              className="flex flex-wrap items-center gap-2.5 pt-1 text-xs"
              style={{ color: 'var(--color-ink-secondary)' }}
            >
              <span>12 Park Sections</span>
              <span
                className="h-1 w-1 rounded-full"
                style={{ backgroundColor: 'var(--color-brand-accent)' }}
                aria-hidden="true"
              />
              <span>Open Daily 7 AM – 6 PM</span>
            </div>
          </div>

          {/* Right Map Spotlight Card (7 cols on 12) */}
          <div data-hero-enter className="lg:col-span-7">
            <div
              className="rounded-2xl border p-3 sm:p-4 shadow-sm"
              style={{
                backgroundColor: 'var(--color-surface-card)',
                borderColor: 'var(--color-border-subtle)',
              }}
            >
              <div
                className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border"
                style={{
                  backgroundColor: '#F3F6F4',
                  borderColor: 'var(--color-border-subtle)',
                }}
              >
                <MapSpotlightSvg />

                {/* Top-Left Live Available Lots Pill */}
                <div
                  className="absolute left-3 top-3 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold shadow-xs backdrop-blur-sm"
                  style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.96)',
                    borderColor: 'var(--color-border-subtle)',
                    color: 'var(--color-status-available)',
                  }}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: 'var(--color-status-available)' }}
                    aria-hidden="true"
                  />
                  {availableCount === null ? (
                    <span className="h-3.5 w-24 animate-pulse rounded bg-emerald-100" />
                  ) : (
                    <span className="tabular-nums">
                      {availableCount.toLocaleString()} Available Plots
                    </span>
                  )}
                </div>

                {/* Top-Right Mini Zoom Indicator */}
                <div
                  className="hidden sm:inline-flex absolute right-3 top-3 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium shadow-xs backdrop-blur-sm"
                  style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.96)',
                    borderColor: 'var(--color-border-subtle)',
                    color: 'var(--color-ink-primary)',
                  }}
                >
                  <span>Overview</span>
                  <span style={{ color: 'var(--color-ink-secondary)' }}>→</span>
                  <span>Lawn</span>
                  <span style={{ color: 'var(--color-ink-secondary)' }}>→</span>
                  <span>Plot</span>
                </div>

                {/* Bottom-Right Open Fullscreen Map CTA */}
                <button
                  type="button"
                  onClick={onExploreMap}
                  className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition-opacity hover:opacity-95 cursor-pointer"
                  style={{ backgroundColor: 'var(--color-brand-primary)' }}
                >
                  <span>Open Fullscreen Map</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
