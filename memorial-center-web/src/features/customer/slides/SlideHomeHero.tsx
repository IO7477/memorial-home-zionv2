import { useQuery } from '@tanstack/react-query'
import { animate, stagger } from 'animejs'
import { ArrowRight, Compass, Map as MapIcon } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Button } from '../../../components/ui/Button'
import { SearchField } from '../../../components/ui/SearchField'
import { lotService } from '../../../services/lotService'
import { sectionService } from '../../../services/sectionService'
import { prefersReducedMotion } from '../../../utils/motion'
import { MapSpotlightSvg } from './MapSpotlightSvg'

interface SlideHomeHeroProps {
  isActive: boolean
  onExploreMap: () => void
  onLocateLovedOne: (initialQuery?: string) => void
}

export function SlideHomeHero({
  isActive,
  onExploreMap,
  onLocateLovedOne,
}: SlideHomeHeroProps) {
  const rootRef = useRef<HTMLDivElement | null>(null)
  const hasAnimatedRef = useRef(false)
  const [mobileQuery, setMobileQuery] = useState('')

  const lotsQuery = useQuery({
    queryKey: ['lots'],
    queryFn: () => lotService.getAll(),
  })

  const sectionsQuery = useQuery({
    queryKey: ['sections'],
    queryFn: () => sectionService.getAll(),
  })

  const availableCount = useMemo(() => {
    if (!lotsQuery.data) return null
    return lotsQuery.data.filter((lot) => lot.status === 'Available').length
  }, [lotsQuery.data])

  const sectionCount = sectionsQuery.data?.length ?? 17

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

  function handleMobileSearch(e: React.FormEvent) {
    e.preventDefault()
    onLocateLovedOne(mobileQuery)
  }

  return (
    <section
      aria-label="Welcome to Memorial Home Zion"
      className="h-full w-full overflow-y-auto"
    >
      <div
        ref={rootRef}
        className="mx-auto flex min-h-full max-w-[1440px] flex-col justify-center px-5 py-8 sm:px-10 lg:px-20 lg:py-10 pb-16 sm:pb-12"
      >
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-11">
          {/* Left Editorial Column (5 cols on 12) */}
          <div className="space-y-5 lg:col-span-5">
            <div data-hero-enter>
              <span
                className="inline-flex items-center rounded-full border px-3 py-1 text-[11px] font-semibold tracking-wide"
                style={{
                  backgroundColor: 'var(--color-brand-accent-soft)',
                  borderColor: 'var(--color-lot-reserved-border)',
                  color: 'var(--color-brand-accent-ink)',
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
              Explore available memorial plots in real time across {sectionCount}{' '}
              landscaped sections, or locate a loved one&apos;s resting place with clear
              map guidance before you visit.
            </p>

            <div data-hero-enter className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-1">
              <Button
                onClick={onExploreMap}
                leftIcon={<MapIcon className="h-4 w-4" aria-hidden="true" />}
                className="h-11 rounded-[var(--radius-lg)] px-5 font-semibold"
              >
                Explore Interactive Map
              </Button>

              <Button
                kind="secondary"
                onClick={() => onLocateLovedOne()}
                leftIcon={<Compass className="h-4 w-4" aria-hidden="true" />}
                className="h-11 rounded-[var(--radius-lg)] px-5 font-semibold border-[var(--color-brand-accent)] text-[var(--color-brand-primary)] hover:bg-[var(--color-brand-accent-soft)]/50"
              >
                Locate a Loved One
              </Button>
            </div>

            <div
              data-hero-enter
              className="flex flex-wrap items-center gap-2.5 pt-1 text-caption"
              style={{ color: 'var(--color-ink-secondary)' }}
            >
              <span>{sectionCount} Park Sections</span>
              <span
                className="h-1 w-1 rounded-full"
                style={{ backgroundColor: 'var(--color-brand-accent)' }}
                aria-hidden="true"
              />
              <span>Open Daily 7 AM – 6 PM</span>
            </div>
          </div>

          {/* Right Map Spotlight Card (7 cols on 12) */}
          <div data-hero-enter className="lg:col-span-7 space-y-4">
            <div
              className="rounded-2xl border p-3 sm:p-4"
              style={{
                backgroundColor: 'var(--color-surface-card)',
                borderColor: 'var(--color-border-subtle)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div
                className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border"
                style={{
                  backgroundColor: 'var(--color-surface-subtle)',
                  borderColor: 'var(--color-border-subtle)',
                }}
              >
                <MapSpotlightSvg />

                {/* Top-Left Live Available Lots Pill */}
                <div
                  className="absolute left-3 top-3 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-caption font-semibold backdrop-blur-sm"
                  style={{
                    backgroundColor: 'var(--color-surface-card)',
                    borderColor: 'var(--color-border-subtle)',
                    color: 'var(--color-lot-available)',
                    boxShadow: 'var(--shadow-card)',
                  }}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: 'var(--color-lot-available)' }}
                    aria-hidden="true"
                  />
                  {availableCount === null ? (
                    <span className="h-3.5 w-24 animate-pulse rounded bg-[var(--color-surface-subtle)]" />
                  ) : (
                    <span className="tabular-nums">
                      {availableCount.toLocaleString('en-PH')} Available Plots
                    </span>
                  )}
                </div>

                {/* Top-Right Mini Zoom Indicator */}
                <div
                  className="hidden sm:inline-flex absolute right-3 top-3 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium backdrop-blur-sm"
                  style={{
                    backgroundColor: 'var(--color-surface-card)',
                    borderColor: 'var(--color-border-subtle)',
                    color: 'var(--color-ink-primary)',
                    boxShadow: 'var(--shadow-card)',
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
                  className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-caption font-semibold transition-opacity hover:opacity-95 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--color-brand-primary)',
                    color: 'var(--color-ink-inverse)',
                    boxShadow: 'var(--shadow-popover)',
                  }}
                >
                  <span>Open Fullscreen Map</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Mobile Quick Deceased Locator Card (matches Phone frame 120:395) */}
            <form
              onSubmit={handleMobileSearch}
              className="md:hidden rounded-[var(--radius-xl)] border p-4 space-y-3"
              style={{
                backgroundColor: 'var(--color-surface-card)',
                borderColor: 'var(--color-border-subtle)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <p className="text-display-s" style={{ color: 'var(--color-ink-primary)' }}>
                Find a Loved One
              </p>
              <SearchField
                value={mobileQuery}
                onChange={(e) => setMobileQuery(e.target.value)}
                onClear={() => setMobileQuery('')}
                placeholder="Name, section, or lot code..."
              />
              <Button type="submit" fullWidth>
                Locate on Map
              </Button>
              <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                Displays public resting-place location only.
              </p>
            </form>
          </div>
        </div>
      </div>
    </section>
  )
}
