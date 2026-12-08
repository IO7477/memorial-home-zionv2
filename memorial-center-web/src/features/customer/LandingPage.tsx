import { useQuery } from '@tanstack/react-query'
import { animate, stagger } from 'animejs'
import {
  ArrowRight,
  Check,
  Clock,
  Compass,
  MapPin,
  Phone,
  RefreshCw,
  Sparkles,
} from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { servicePackageService } from '../../services/servicePackageService'
import { prefersReducedMotion } from '../../utils/motion'
import { formatPhp } from '../map/mapConfig'

export function LandingPage() {
  const heroRef = useRef<HTMLElement | null>(null)
  const packagesGridRef = useRef<HTMLDivElement | null>(null)

  const {
    data: packages = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['servicePackages'],
    queryFn: () => servicePackageService.getAll(),
  })

  useEffect(() => {
    const hero = heroRef.current
    if (!hero || prefersReducedMotion()) return

    const targets = hero.querySelectorAll('[data-hero-reveal]')
    if (targets.length === 0) return

    const anim = animate(targets, {
      opacity: [0, 1],
      translateY: [14, 0],
      duration: 550,
      delay: stagger(80),
      ease: 'outCubic',
    })

    return () => {
      anim.revert()
    }
  }, [])

  useEffect(() => {
    const grid = packagesGridRef.current
    if (!grid || packages.length === 0 || prefersReducedMotion()) return

    const cards = grid.querySelectorAll('[data-package-card]')
    if (cards.length === 0) return

    const anim = animate(cards, {
      opacity: [0, 1],
      translateY: [16, 0],
      duration: 500,
      delay: stagger(70),
      ease: 'outCubic',
    })

    return () => {
      anim.revert()
    }
  }, [packages.length])

  return (
    <div className="space-y-12 pb-8">
      {/* Hero Section */}
      <section
        ref={heroRef}
        className="relative overflow-hidden rounded-2xl border px-6 py-12 sm:px-10 sm:py-16"
        style={{
          backgroundColor: 'var(--color-surface-card)',
          borderColor: 'var(--color-border-subtle)',
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full opacity-55"
          style={{ backgroundColor: 'var(--color-surface-subtle)' }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 right-16 h-44 w-44 rounded-full opacity-45"
          style={{ backgroundColor: 'var(--color-brand-accent-soft)' }}
        />

        <div className="relative max-w-2xl space-y-5">
          <div
            data-hero-reveal
            className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium"
            style={{
              backgroundColor: 'var(--color-brand-accent-soft)',
              borderColor: 'var(--color-brand-accent)',
              color: 'var(--color-ink-primary)',
            }}
          >
            <Sparkles className="h-3.5 w-3.5" style={{ color: 'var(--color-brand-accent)' }} />
            <span>Botanical Memorial Sanctuary & Grounds</span>
          </div>

          <h1
            data-hero-reveal
            className="text-3xl sm:text-5xl font-medium tracking-tight leading-[1.12]"
            style={{
              fontFamily: 'var(--font-display)',
              color: 'var(--color-brand-primary)',
            }}
          >
            A quiet place of remembrance, dignity, and enduring peace.
          </h1>

          <p
            data-hero-reveal
            className="text-base sm:text-lg leading-relaxed"
            style={{ color: 'var(--color-ink-secondary)' }}
          >
            Memorial Home Zion offers thoughtfully landscaped lawn plots, private garden estates,
            and serene columbarium spaces—paired with transparent guidance for families planning
            ahead or visiting a loved one.
          </p>

          <div data-hero-reveal className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              to="/map"
              className="inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white shadow-xs transition-colors"
              style={{ backgroundColor: 'var(--color-brand-primary)' }}
            >
              <span>Explore Available Lots</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>

            <Link
              to="/locator"
              className="inline-flex items-center gap-2 rounded-xl border px-5 py-3 text-sm font-semibold transition-colors"
              style={{
                backgroundColor: 'var(--color-surface-card)',
                borderColor: 'var(--color-brand-accent)',
                color: 'var(--color-ink-primary)',
              }}
            >
              <Compass
                className="h-4 w-4"
                style={{ color: 'var(--color-brand-accent)' }}
                aria-hidden="true"
              />
              <span>Locate a Loved One</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Services & Memorial Packages */}
      <section aria-labelledby="services-heading" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span
              className="text-xs font-medium uppercase tracking-[0.14em]"
              style={{ color: 'var(--color-brand-primary)' }}
            >
              Memorial Plans & Care
            </span>
            <h2
              id="services-heading"
              className="mt-1 text-2xl sm:text-3xl font-medium"
              style={{
                fontFamily: 'var(--font-display)',
                color: 'var(--color-ink-primary)',
              }}
            >
              Services & Memorial Packages
            </h2>
          </div>

          <Link
            to="/map"
            className="inline-flex items-center gap-1.5 text-sm font-medium hover:underline"
            style={{ color: 'var(--color-brand-primary)' }}
          >
            <span>View live lot map</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {isLoading && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-72 animate-pulse rounded-2xl border p-6"
                style={{
                  backgroundColor: 'var(--color-surface-card)',
                  borderColor: 'var(--color-border-subtle)',
                }}
              >
                <div className="h-5 w-24 rounded-full bg-slate-200" />
                <div className="mt-4 h-6 w-3/4 rounded bg-slate-200" />
                <div className="mt-3 h-7 w-1/3 rounded bg-slate-200" />
                <div className="mt-4 space-y-2">
                  <div className="h-3.5 w-full rounded bg-slate-100" />
                  <div className="h-3.5 w-5/6 rounded bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        )}

        {isError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-4 rounded-xl border p-5"
            style={{
              backgroundColor: '#FBECEB',
              borderColor: '#E9B9B5',
              color: 'var(--color-status-maintenance)',
            }}
          >
            <div>
              <p className="text-sm font-semibold">Unable to load memorial packages right now.</p>
              <p className="text-xs opacity-90">Please try again or explore the interactive map.</p>
            </div>
            <button
              type="button"
              onClick={() => void refetch()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-xs font-semibold border cursor-pointer"
              style={{
                borderColor: '#E9B9B5',
                color: 'var(--color-status-maintenance)',
              }}
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {!isLoading && !isError && (
          <div ref={packagesGridRef} className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {packages.map((pkg) => (
              <article
                key={pkg.id}
                data-package-card
                className="flex flex-col justify-between rounded-2xl border p-6 shadow-xs transition-shadow hover:shadow-md"
                style={{
                  backgroundColor: 'var(--color-surface-card)',
                  borderColor: 'var(--color-border-subtle)',
                }}
              >
                <div>
                  <span
                    className="inline-block rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider"
                    style={{
                      backgroundColor: 'var(--color-brand-accent-soft)',
                      color: 'var(--color-ink-primary)',
                    }}
                  >
                    {pkg.category}
                  </span>

                  <h3
                    className="mt-3 text-xl font-medium"
                    style={{
                      fontFamily: 'var(--font-display)',
                      color: 'var(--color-ink-primary)',
                    }}
                  >
                    {pkg.name}
                  </h3>

                  <p
                    className="mt-1.5 text-2xl font-semibold"
                    style={{
                      fontFamily: 'var(--font-mono)',
                      color: 'var(--color-brand-primary)',
                    }}
                  >
                    {formatPhp(pkg.price)}
                  </p>

                  <p
                    className="mt-3 text-sm leading-relaxed"
                    style={{ color: 'var(--color-ink-secondary)' }}
                  >
                    {pkg.description}
                  </p>

                  <ul className="mt-4 space-y-2 border-t pt-4" style={{ borderColor: 'var(--color-border-subtle)' }}>
                    {pkg.inclusions.map((item) => (
                      <li key={item} className="flex items-start gap-2 text-xs leading-relaxed">
                        <Check
                          className="mt-0.5 h-3.5 w-3.5 shrink-0"
                          style={{ color: 'var(--color-status-available)' }}
                          aria-hidden="true"
                        />
                        <span style={{ color: 'var(--color-ink-primary)' }}>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 pt-2">
                  <Link
                    to="/map"
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border px-4 py-2.5 text-xs font-semibold transition-colors"
                    style={{
                      backgroundColor: 'var(--color-surface-subtle)',
                      borderColor: 'var(--color-border-subtle)',
                      color: 'var(--color-brand-primary)',
                    }}
                  >
                    <span>Inspect Plots on Map</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Park Information Footer/Section */}
      <footer
        className="rounded-2xl border p-6 sm:p-8"
        style={{
          backgroundColor: 'var(--color-surface-subtle)',
          borderColor: 'var(--color-border-subtle)',
        }}
      >
        <div className="grid gap-6 sm:grid-cols-3">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-brand-primary)' }}>
              <Clock className="h-4 w-4" aria-hidden="true" />
              <span>Visiting Hours</span>
            </div>
            <p className="text-sm font-medium" style={{ color: 'var(--color-ink-primary)' }}>
              Daily, 6:00 AM – 6:00 PM
            </p>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--color-ink-secondary)' }}>
              Extended chapel vigil hours available for scheduled memorial services.
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-brand-primary)' }}>
              <Phone className="h-4 w-4" aria-hidden="true" />
              <span>Chapel & Administration</span>
            </div>
            <p className="text-sm font-medium" style={{ color: 'var(--color-ink-primary)' }}>
              (02) 8555-0194 · care@memorialzion.ph
            </p>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--color-ink-secondary)' }}>
              Administration & Family Concierge open Monday–Saturday, 8:00 AM – 5:00 PM.
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--color-brand-primary)' }}>
              <MapPin className="h-4 w-4" aria-hidden="true" />
              <span>Park Grounds</span>
            </div>
            <p className="text-sm font-medium" style={{ color: 'var(--color-ink-primary)' }}>
              Zion Heritage Ridge, Antipolo City
            </p>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--color-ink-secondary)' }}>
              Featuring Lawn A (Garden of Peace), Lawn B (Cypress Grove), and St. Jude Reflection Chapel.
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}
