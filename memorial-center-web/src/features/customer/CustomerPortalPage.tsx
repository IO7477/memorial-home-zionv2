import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { LotType } from '../../types/schemas'
import { prefersReducedMotion } from '../../utils/motion'
import { DEFAULT_MAP_FILTERS, type MapFilters } from '../map/mapConfig'
import { SlideHomeHero } from './slides/SlideHomeHero'
import { SlideInteractiveMap } from './slides/SlideInteractiveMap'
import { SlideMemorialPackages } from './slides/SlideMemorialPackages'
import { SlideVisitFooter } from './slides/SlideVisitFooter'

export type CustomerSlideKey = 'home' | 'map' | 'packages' | 'visit'

const SLIDES: ReadonlyArray<{ key: CustomerSlideKey; label: string }> = [
  { key: 'home', label: '01 Home' },
  { key: 'map', label: '02 Map' },
  { key: 'packages', label: '03 Packages' },
  { key: 'visit', label: '04 Visit Us' },
]

function parseSlide(raw: string | null): CustomerSlideKey {
  if (raw === 'map' || raw === 'packages' || raw === 'visit') return raw
  return 'home'
}

function parseTab(raw: string | null): 'locator' | 'browse' {
  return raw === 'browse' ? 'browse' : 'locator'
}

function urlTypeToLotType(raw: string | null): 'All' | LotType {
  if (!raw) return 'All'
  const norm = raw.trim().toLowerCase()
  if (norm === 'lawn' || norm === 'lawn lot') return 'Lawn Lot'
  if (norm === 'garden' || norm === 'garden lot') return 'Garden Lot'
  if (norm === 'family estate') return 'Family Estate'
  if (norm === 'columbarium' || norm === 'columbarium niche') return 'Columbarium Niche'
  return 'All'
}

function lotTypeToUrlParam(lotType: 'All' | LotType): string | null {
  switch (lotType) {
    case 'Lawn Lot':
      return 'Lawn'
    case 'Garden Lot':
      return 'Garden'
    case 'Family Estate':
      return 'Family Estate'
    case 'Columbarium Niche':
      return 'Columbarium'
    default:
      return null
  }
}

export function CustomerPortalPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [focusSearchNonce, setFocusSearchNonce] = useState(0)
  const [quickLocatorQuery, setQuickLocatorQuery] = useState<{
    query: string
    nonce: number
  }>({ query: '', nonce: 0 })
  const [localFilters, setLocalFilters] = useState<Omit<MapFilters, 'type'>>({
    search: DEFAULT_MAP_FILTERS.search,
    status: DEFAULT_MAP_FILTERS.status,
    priceRange: DEFAULT_MAP_FILTERS.priceRange,
    tier: DEFAULT_MAP_FILTERS.tier,
    withTreesOnly: DEFAULT_MAP_FILTERS.withTreesOnly,
  })

  const activeSlide = parseSlide(searchParams.get('slide'))
  const activeTab = parseTab(searchParams.get('tab'))
  const activeSectionId = searchParams.get('section')
  const focusedBlockCode = searchParams.get('block')
  const highlightedLotId = searchParams.get('lot')
  const typeFilter = urlTypeToLotType(searchParams.get('type'))

  const activeIndex = SLIDES.findIndex((s) => s.key === activeSlide)

  const filters: MapFilters = useMemo(
    () => ({
      ...localFilters,
      type: typeFilter,
    }),
    [localFilters, typeFilter],
  )

  const updateParams = useCallback(
    (mutate: (next: URLSearchParams) => void) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev)
        mutate(next)
        return next
      })
    },
    [setSearchParams],
  )

  const goToSlide = useCallback(
    (slide: CustomerSlideKey, extra?: (next: URLSearchParams) => void) => {
      updateParams((next) => {
        next.set('slide', slide)
        extra?.(next)
      })
    },
    [updateParams],
  )

  const handleFiltersChange = useCallback(
    (nextFilters: MapFilters) => {
      setLocalFilters({
        search: nextFilters.search,
        status: nextFilters.status,
        priceRange: nextFilters.priceRange,
        tier: nextFilters.tier,
        withTreesOnly: nextFilters.withTreesOnly,
      })
      updateParams((next) => {
        const param = lotTypeToUrlParam(nextFilters.type)
        if (param) {
          next.set('type', param)
        } else {
          next.delete('type')
        }
      })
    },
    [updateParams],
  )

  const handleResetFilters = useCallback(() => {
    setLocalFilters({
      search: DEFAULT_MAP_FILTERS.search,
      status: DEFAULT_MAP_FILTERS.status,
      priceRange: DEFAULT_MAP_FILTERS.priceRange,
      tier: DEFAULT_MAP_FILTERS.tier,
      withTreesOnly: DEFAULT_MAP_FILTERS.withTreesOnly,
    })
    updateParams((next) => {
      next.delete('type')
    })
  }, [updateParams])

  const reducedMotion = prefersReducedMotion()

  return (
    <div className="relative h-[calc(100vh-60px)] md:h-[calc(100vh-72px)] min-h-[540px] w-full overflow-hidden">
      {/* Horizontal 4-Slide Viewport Track (no wheel/drag swipe bindings so MapLibre pan/zoom stays isolated) */}
      <div
        className={`flex h-full w-[400vw] ${
          reducedMotion ? '' : 'transition-transform duration-500 ease-out'
        }`}
        style={{
          transform: `translateX(-${activeIndex * 100}vw)`,
        }}
      >
        {/* Slide 1: 01 Home (Hero Only) */}
        <div className="h-full w-screen shrink-0">
          <SlideHomeHero
            isActive={activeSlide === 'home'}
            onExploreMap={() =>
              goToSlide('map', (next) => {
                next.set('tab', 'browse')
              })
            }
            onLocateLovedOne={(initialQuery) => {
              if (initialQuery && initialQuery.trim()) {
                setQuickLocatorQuery((prev) => ({
                  query: initialQuery.trim(),
                  nonce: prev.nonce + 1,
                }))
              }
              setFocusSearchNonce((n) => n + 1)
              goToSlide('map', (next) => {
                next.set('tab', 'locator')
              })
            }}
          />
        </div>

        {/* Slide 2: 02 Interactive Map */}
        <div className="h-full w-screen shrink-0">
          <SlideInteractiveMap
            isActive={activeSlide === 'map'}
            activeTab={activeTab}
            activeSectionId={activeSectionId}
            focusedBlockCode={focusedBlockCode}
            highlightedLotId={highlightedLotId}
            filters={filters}
            focusSearchNonce={focusSearchNonce}
            quickLocatorQuery={quickLocatorQuery}
            onChangeTab={(tab) =>
              updateParams((next) => {
                next.set('slide', 'map')
                next.set('tab', tab)
              })
            }
            onSelectSection={(sectionId) =>
              updateParams((next) => {
                next.set('slide', 'map')
                if (sectionId) {
                  next.set('section', sectionId)
                } else {
                  next.delete('section')
                }
                next.delete('block')
                next.delete('lot')
              })
            }
            onFocusBlock={(blockCode) =>
              updateParams((next) => {
                next.set('slide', 'map')
                if (blockCode) {
                  next.set('block', blockCode)
                } else {
                  next.delete('block')
                }
              })
            }
            onZoomToPlot={({ sectionId, blockCode, lotId }) =>
              updateParams((next) => {
                next.set('slide', 'map')
                next.set('tab', 'locator')
                if (sectionId) {
                  next.set('section', sectionId)
                } else {
                  next.delete('section')
                }
                if (blockCode) {
                  next.set('block', blockCode)
                } else {
                  next.delete('block')
                }
                next.set('lot', lotId)
              })
            }
            onGoToPackages={() => goToSlide('packages')}
            onFiltersChange={handleFiltersChange}
            onResetFilters={handleResetFilters}
          />
        </div>

        {/* Slide 3: 03 Memorial Packages */}
        <div className="h-full w-screen shrink-0">
          <SlideMemorialPackages
            onViewOnMap={(lotType) =>
              goToSlide('map', (next) => {
                next.set('tab', 'browse')
                const param = lotTypeToUrlParam(lotType)
                if (param) {
                  next.set('type', param)
                } else {
                  next.delete('type')
                }
              })
            }
          />
        </div>

        {/* Slide 4: 04 Visit Us & Footer */}
        <div className="h-full w-screen shrink-0">
          <SlideVisitFooter
            onScheduleVisit={() =>
              goToSlide('map', (next) => {
                next.set('tab', 'browse')
              })
            }
          />
        </div>
      </div>

      {/* Floating Left/Right Carousel Chevrons */}
      <button
        type="button"
        disabled={activeIndex === 0}
        onClick={() => activeIndex > 0 && goToSlide(SLIDES[activeIndex - 1].key)}
        aria-label="Previous slide"
        className="hidden lg:flex absolute left-4 top-1/2 -translate-y-1/2 z-[430] h-10 w-10 items-center justify-center rounded-full border backdrop-blur-sm transition-opacity disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
        style={{
          backgroundColor: 'var(--color-surface-card)',
          borderColor: 'var(--color-border-subtle)',
          color: 'var(--color-ink-primary)',
          boxShadow: 'var(--shadow-popover)',
        }}
      >
        <ChevronLeft className="h-5 w-5" aria-hidden="true" />
      </button>

      <button
        type="button"
        disabled={activeIndex === SLIDES.length - 1}
        onClick={() =>
          activeIndex < SLIDES.length - 1 && goToSlide(SLIDES[activeIndex + 1].key)
        }
        aria-label="Next slide"
        className="hidden lg:flex absolute right-4 top-1/2 -translate-y-1/2 z-[430] h-10 w-10 items-center justify-center rounded-full border backdrop-blur-sm transition-opacity disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
        style={{
          backgroundColor: 'var(--color-surface-card)',
          borderColor: 'var(--color-border-subtle)',
          color: 'var(--color-ink-primary)',
          boxShadow: 'var(--shadow-popover)',
        }}
      >
        <ChevronRight className="h-5 w-5" aria-hidden="true" />
      </button>

      {/* Bottom Pagination Rail (lifts cleanly above Footer on Slide 4) */}
      <nav
        aria-label="Customer portal slide pagination"
        className={`absolute left-1/2 -translate-x-1/2 z-[430] flex items-center gap-1 sm:gap-1.5 rounded-full border px-2 py-1.5 backdrop-blur-sm transition-all ${
          activeSlide === 'visit'
            ? 'bottom-[152px] sm:bottom-[140px]'
            : activeSlide === 'map'
              ? 'bottom-3 hidden sm:flex'
              : 'bottom-3 sm:bottom-4'
        }`}
        style={{
          backgroundColor: 'var(--color-surface-card)',
          borderColor: 'var(--color-border-subtle)',
          boxShadow: 'var(--shadow-popover)',
        }}
      >
        {SLIDES.map((s) => {
          const isCurrent = s.key === activeSlide
          return (
            <button
              key={s.key}
              type="button"
              onClick={() => goToSlide(s.key)}
              aria-current={isCurrent ? 'step' : undefined}
              className="rounded-full px-2.5 sm:px-3 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer"
              style={{
                backgroundColor: isCurrent ? 'var(--color-brand-primary)' : 'transparent',
                color: isCurrent ? 'var(--color-ink-inverse)' : 'var(--color-ink-secondary)',
              }}
            >
              {s.label}
            </button>
          )
        })}
      </nav>
    </div>
  )
}
