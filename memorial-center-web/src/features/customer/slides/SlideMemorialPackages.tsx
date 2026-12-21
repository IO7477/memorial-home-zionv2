import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { DataState } from '../../../components/ui/DataState'
import { sectionService } from '../../../services/sectionService'
import { servicePackageService } from '../../../services/servicePackageService'
import type { LotType, ServicePackage } from '../../../types/schemas'
import { PackageCard } from '../PackageCard'

interface PackageDisplaySpec {
  packageId: string
  lotType: LotType
  eyebrow: string
  metaLine: string
  fallbackPrice: number
  fallbackInclusions: string[]
}

const PACKAGE_DISPLAY_SPECS: readonly PackageDisplaySpec[] = [
  {
    packageId: 'pkg-lawn-lot',
    lotType: 'Lawn Lot',
    eyebrow: 'Regular / Premium',
    metaLine: '1.0 × 2.5 m · Cash or 36 months',
    fallbackPrice: 95000,
    fallbackInclusions: [
      'Flush granite marker & turf care',
      'Perpetual grounds maintenance',
      'Transferable & pre-need eligible',
    ],
  },
  {
    packageId: 'pkg-garden-lot',
    lotType: 'Garden Lot',
    eyebrow: 'Deep Botanical Teal',
    metaLine: '2.5 × 2.5 m · Cash or 48 months',
    fallbackPrice: 185000,
    fallbackInclusions: [
      'Elevated marble monument ready',
      'Pathwalk & shade-tree frontage',
      'Perpetual botanical care & pruning',
    ],
  },
  {
    packageId: 'pkg-family-estate',
    lotType: 'Family Estate',
    eyebrow: 'Cypress · Special Gold',
    metaLine: '5.0 × 5.0 m · Cash or 60 months',
    fallbackPrice: 420000,
    fallbackInclusions: [
      'Private multi-plot family enclave',
      'Custom mausoleum build allowed',
      'Dedicated drive & priority care',
    ],
  },
  {
    packageId: 'pkg-columbarium-niche',
    lotType: 'Columbarium Niche',
    eyebrow: 'Warm Bronze Sanctuary',
    metaLine: 'Indoor sanctuary · Flexible terms',
    fallbackPrice: 68000,
    fallbackInclusions: [
      'Climate-sheltered chapel vault',
      'Engraved stone & bronze plate',
      'Quiet indoor prayer alcove',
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

  const sectionsQuery = useQuery({
    queryKey: ['sections'],
    queryFn: () => sectionService.getAll(),
  })

  const sectionCount = sectionsQuery.data?.length ?? 17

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
      <div className="mx-auto flex min-h-full max-w-[1440px] flex-col justify-center px-5 py-8 pb-16 sm:px-10 lg:px-20 lg:py-8 lg:pb-12">
        {/* Centered Header */}
        <header className="mx-auto max-w-2xl text-center space-y-2">
          <p className="text-overline" style={{ color: 'var(--color-brand-accent-ink)' }}>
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
          <p className="text-body-s" style={{ color: 'var(--color-ink-secondary)' }}>
            Transparent pricing across all {sectionCount} park sections. Select any lot
            type to filter the interactive map.
          </p>
        </header>

        {/* Loading Skeletons */}
        {isLoading && (
          <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className="h-72 animate-pulse rounded-[var(--radius-xl)] border p-6"
                style={{
                  backgroundColor: 'var(--color-surface-card)',
                  borderColor: 'var(--color-border-subtle)',
                }}
              />
            ))}
          </div>
        )}

        {/* Error State */}
        {isError && (
          <div
            className="mt-7 rounded-[var(--radius-xl)] border"
            style={{
              backgroundColor: 'var(--color-surface-card)',
              borderColor: 'var(--color-border-subtle)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <DataState
              kind="error"
              title="Unable to load memorial packages right now."
              description="Please try again or explore the interactive map."
              actionLabel="Retry"
              onAction={() => void refetch()}
            />
          </div>
        )}

        {/* 4-Column PackageCard Grid */}
        {!isLoading && !isError && (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {PACKAGE_DISPLAY_SPECS.map((spec) => {
              const pkg = packageById.get(spec.packageId)
              const price = pkg?.price ?? spec.fallbackPrice
              const inclusions = (pkg?.inclusions ?? spec.fallbackInclusions).slice(0, 3)

              return (
                <PackageCard
                  key={spec.packageId}
                  type={spec.lotType}
                  eyebrow={spec.eyebrow}
                  priceLabel={`₱ ${price.toLocaleString('en-PH')}`}
                  dimensionsAndTerms={spec.metaLine}
                  inclusions={inclusions}
                  ctaLabel="View Available on Map"
                  onSelect={() => onViewOnMap(spec.lotType)}
                />
              )
            })}
          </div>
        )}

        {/* Compact 1-Row 3-Step Map Guide */}
        <div
          className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-xl)] border px-5 py-3.5"
          style={{
            backgroundColor: 'var(--color-surface-subtle)',
            borderColor: 'var(--color-border-subtle)',
          }}
        >
          <span className="text-overline" style={{ color: 'var(--color-brand-accent-ink)' }}>
            How it works
          </span>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-caption font-semibold">
            {['1. Zoom into Lawn', '2. Inspect Plot', '3. Request Hold'].map(
              (step, idx) => (
                <span key={step} className="inline-flex items-center gap-2 sm:gap-3">
                  {idx > 0 && (
                    <span
                      style={{ color: 'var(--color-brand-accent)' }}
                      aria-hidden="true"
                    >
                      →
                    </span>
                  )}
                  <span
                    className="rounded-full border px-3 py-1"
                    style={{
                      backgroundColor: 'var(--color-surface-card)',
                      borderColor: 'var(--color-border-subtle)',
                      color: 'var(--color-brand-primary)',
                    }}
                  >
                    {step}
                  </span>
                </span>
              ),
            )}
          </div>

          <span className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
            Online inquiry or 7-day hold
          </span>
        </div>
      </div>
    </section>
  )
}
