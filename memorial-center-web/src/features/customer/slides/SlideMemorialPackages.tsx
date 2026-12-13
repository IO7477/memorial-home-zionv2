import { useQuery } from '@tanstack/react-query'
import { ArrowRight, Check, RefreshCw } from 'lucide-react'
import { useMemo } from 'react'
import { servicePackageService } from '../../../services/servicePackageService'
import type { LotType, ServicePackage } from '../../../types/schemas'

interface PackageDisplaySpec {
  packageId: string
  lotType: LotType
  title: string
  tierBadge: string
  stripColor: string
  badgeBg: string
  badgeText: string
  borderColor?: string
  metaLine: string
  fallbackPrice: number
  fallbackInclusions: string[]
  featured?: boolean
}

const PACKAGE_DISPLAY_SPECS: readonly PackageDisplaySpec[] = [
  {
    packageId: 'pkg-lawn-lot',
    lotType: 'Lawn Lot',
    title: 'Lawn Lot',
    tierBadge: 'Regular / Premium',
    stripColor: '#3A7D5C',
    badgeBg: '#E6EFEA',
    badgeText: '#265940',
    metaLine: '1.0 × 2.5 m · Cash or 36 months',
    fallbackPrice: 95000,
    fallbackInclusions: [
      'Perpetual care & grounds maintenance',
      'Standard granite marker allowance',
      'Transferable ownership certificate',
    ],
  },
  {
    packageId: 'pkg-garden-lot',
    lotType: 'Garden Lot',
    title: 'Garden Lot',
    tierBadge: 'Deep Botanical Teal',
    stripColor: '#2B6E75',
    badgeBg: '#E3F0F1',
    badgeText: '#1D4F54',
    metaLine: '2.5 × 2.5 m · Cash or 48 months',
    fallbackPrice: 185000,
    fallbackInclusions: [
      'Two-plot landscaped garden frontage',
      'Perpetual botanical care & pruning',
      'Family marker & floral vase setup',
    ],
  },
  {
    packageId: 'pkg-family-estate',
    lotType: 'Family Estate',
    title: 'Family Estate',
    tierBadge: 'Cypress · Special Gold',
    stripColor: '#4D6B3C',
    badgeBg: '#F6EFE0',
    badgeText: '#8F7032',
    borderColor: '#C5A059',
    metaLine: '5.0 × 5.0 m · Cash or 60 months',
    fallbackPrice: 420000,
    fallbackInclusions: [
      'Private multi-plot estate parcel',
      'Custom pavilion or mausoleum build',
      'Perpetual estate security & upkeep',
    ],
    featured: true,
  },
  {
    packageId: 'pkg-columbarium-niche',
    lotType: 'Columbarium Niche',
    title: 'Columbarium Niche',
    tierBadge: 'Warm Bronze Sanctuary',
    stripColor: '#A67C52',
    badgeBg: '#F4ECE3',
    badgeText: '#7D5734',
    metaLine: 'Indoor sanctuary · Flexible terms',
    fallbackPrice: 68000,
    fallbackInclusions: [
      'Double-urn granite-faced vault',
      'Engraved bronze inscription plate',
      'Climate-sheltered gallery access',
    ],
  },
]

interface SlideMemorialPackagesProps {
  onViewOnMap: (lotType: LotType) => void
}

export function SlideMemorialPackages({ onViewOnMap }: SlideMemorialPackagesProps) {
  const {
    data: packages = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['service-packages'],
    queryFn: () => servicePackageService.getAll(),
  })

  const packageById = useMemo(() => {
    const map = new Map<string, ServicePackage>()
    for (const pkg of packages) map.set(pkg.id, pkg)
    return map
  }, [packages])

  return (
    <section
      aria-label="Memorial Lots and Packages"
      className="h-full w-full overflow-y-auto"
    >
      <div className="mx-auto flex min-h-full max-w-[1440px] flex-col justify-center px-5 py-8 sm:px-10 lg:px-20 lg:py-8">
        {/* Centered Header */}
        <header className="mx-auto max-w-2xl text-center space-y-2">
          <p
            className="text-[11px] font-semibold uppercase tracking-[0.14em]"
            style={{ color: '#8F7032' }}
          >
            Memorial Packages
          </p>
          <h2
            className="text-2xl sm:text-3xl lg:text-[34px] font-medium leading-tight"
            style={{
              fontFamily: 'var(--font-display)',
              color: 'var(--color-ink-primary)',
            }}
          >
            Memorial Lots &amp; Packages
          </h2>
          <p className="text-xs sm:text-sm" style={{ color: 'var(--color-ink-secondary)' }}>
            Transparent pricing across all 12 park sections. Select any lot type to filter the
            interactive map.
          </p>
        </header>

        {/* Loading Skeletons */}
        {isLoading && (
          <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className="h-72 animate-pulse rounded-2xl border p-6"
                style={{
                  backgroundColor: 'var(--color-surface-card)',
                  borderColor: 'var(--color-border-subtle)',
                }}
              />
            ))}
          </div>
        )}

        {/* Error Banner */}
        {isError && (
          <div
            role="alert"
            className="mt-7 flex flex-wrap items-center justify-between gap-4 rounded-xl border p-5"
            style={{
              backgroundColor: '#FBECEB',
              borderColor: '#E9B9B5',
              color: 'var(--color-status-maintenance)',
            }}
          >
            <p className="text-sm font-medium">
              Unable to load memorial package pricing right now.
            </p>
            <button
              type="button"
              onClick={() => void refetch()}
              className="inline-flex items-center gap-1.5 rounded-lg border bg-white px-3.5 py-2 text-xs font-semibold cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* 4-Column Color-Coded Package Grid */}
        {!isLoading && !isError && (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {PACKAGE_DISPLAY_SPECS.map((spec) => {
              const pkg = packageById.get(spec.packageId)
              const price = pkg?.price ?? spec.fallbackPrice
              const inclusions = (pkg?.inclusions ?? spec.fallbackInclusions).slice(0, 3)

              return (
                <article
                  key={spec.packageId}
                  className="flex flex-col justify-between overflow-hidden rounded-2xl border shadow-xs transition-shadow hover:shadow-md"
                  style={{
                    backgroundColor: 'var(--color-surface-card)',
                    borderColor: spec.borderColor ?? 'var(--color-border-subtle)',
                    borderWidth: spec.featured ? 1.5 : 1,
                  }}
                >
                  <div>
                    <div
                      className="h-1.5 w-full"
                      style={{ backgroundColor: spec.stripColor }}
                      aria-hidden="true"
                    />
                    <div className="p-5 space-y-3">
                      <span
                        className="inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold"
                        style={{
                          backgroundColor: spec.badgeBg,
                          borderColor: spec.featured ? '#E5D3AE' : 'transparent',
                          color: spec.badgeText,
                        }}
                      >
                        {spec.tierBadge}
                      </span>

                      <div className="space-y-0.5">
                        <h3
                          className="text-xl font-medium"
                          style={{
                            fontFamily: 'var(--font-display)',
                            color: 'var(--color-ink-primary)',
                          }}
                        >
                          {spec.title}
                        </h3>
                        <p
                          className="text-2xl font-semibold tabular-nums"
                          style={{
                            fontFamily: 'var(--font-display)',
                            color: 'var(--color-brand-primary)',
                          }}
                        >
                          ₱ {price.toLocaleString()}
                        </p>
                        <p className="text-xs" style={{ color: 'var(--color-ink-secondary)' }}>
                          {spec.metaLine}
                        </p>
                      </div>

                      <div
                        className="h-px w-full"
                        style={{ backgroundColor: 'var(--color-border-subtle)' }}
                      />

                      <ul className="space-y-2 text-xs" style={{ color: 'var(--color-ink-secondary)' }}>
                        {inclusions.map((item) => (
                          <li key={item} className="flex items-start gap-2">
                            <Check
                              className="mt-0.5 h-3.5 w-3.5 shrink-0"
                              style={{ color: spec.featured ? '#C5A059' : spec.stripColor }}
                              aria-hidden="true"
                            />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="px-5 pb-5">
                    <button
                      type="button"
                      onClick={() => onViewOnMap(spec.lotType)}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-opacity hover:opacity-90 cursor-pointer"
                      style={{
                        backgroundColor: spec.featured
                          ? 'var(--color-brand-accent-soft)'
                          : 'var(--color-surface-subtle)',
                        color: spec.featured ? '#8F7032' : 'var(--color-brand-primary)',
                      }}
                    >
                      <span>View Available on Map</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        )}

        {/* Compact 1-Row 3-Step Map Guide */}
        <div
          className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-5 py-3.5"
          style={{
            backgroundColor: 'var(--color-surface-subtle)',
            borderColor: 'var(--color-border-subtle)',
          }}
        >
          <span
            className="text-[11px] font-semibold uppercase tracking-[0.12em]"
            style={{ color: '#8F7032' }}
          >
            How it works
          </span>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs font-semibold">
            <span
              className="rounded-full border bg-white px-3 py-1"
              style={{
                borderColor: 'var(--color-border-subtle)',
                color: 'var(--color-brand-primary)',
              }}
            >
              1. Zoom into Lawn
            </span>
            <span style={{ color: 'var(--color-brand-accent)' }} aria-hidden="true">
              →
            </span>
            <span
              className="rounded-full border bg-white px-3 py-1"
              style={{
                borderColor: 'var(--color-border-subtle)',
                color: 'var(--color-brand-primary)',
              }}
            >
              2. Inspect Plot
            </span>
            <span style={{ color: 'var(--color-brand-accent)' }} aria-hidden="true">
              →
            </span>
            <span
              className="rounded-full border bg-white px-3 py-1"
              style={{
                borderColor: 'var(--color-border-subtle)',
                color: 'var(--color-brand-primary)',
              }}
            >
              3. Request Hold
            </span>
          </div>

          <span className="text-xs" style={{ color: 'var(--color-ink-secondary)' }}>
            Online inquiry or 7-day hold
          </span>
        </div>
      </div>
    </section>
  )
}
