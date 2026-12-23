import { ArrowRight, Flower2, MapPin, Route, ShieldCheck } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { StatusBadge } from '../../components/StatusBadge'
import { Button } from '../../components/ui/Button'
import type { ComputedPlanTotals } from '../../services/accountService'
import type { CustomerOwnedLot, InstallmentPlan } from '../../types/schemas'
import { formatDateLong } from './accountFormat'
import { buildLotCloseup, type LocatorMark } from './accountInsights'
import { lotMapHref } from './accountNavItems'
import type { SitePlanData } from './accountQueries'
import { PlanProgress } from './AccountVisuals'
import { LotCloseupMap, ParkLocatorMap } from './SitePlanMaps'

export interface LotPlan {
  plan: InstallmentPlan
  totals: ComputedPlanTotals
}

function LotInfoCard({
  lot,
  index,
  lotPlan,
  active,
  onActivate,
  onDeactivate,
  size,
}: {
  lot: CustomerOwnedLot
  index: number
  lotPlan: LotPlan | undefined
  active: boolean
  onActivate: () => void
  onDeactivate: () => void
  size: 'compact' | 'full'
}) {
  const paying = Boolean(lotPlan?.totals.nextInstallment)
  const detailHref = `/account/lots/${encodeURIComponent(lot.lotId)}`

  return (
    <li
      onMouseEnter={onActivate}
      onMouseLeave={onDeactivate}
      onFocus={onActivate}
      onBlur={onDeactivate}
      className="rounded-[var(--radius-xl)] border p-4 transition-colors"
      style={{
        borderColor: active ? 'var(--color-brand-accent)' : 'var(--color-border-subtle)',
        backgroundColor: active ? 'var(--color-brand-accent-soft)' : 'var(--color-surface-card)',
        boxShadow: size === 'full' ? 'var(--shadow-card)' : undefined,
      }}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-label-s font-semibold"
          style={{ backgroundColor: 'var(--color-brand-accent)', color: 'var(--color-ink-inverse)' }}
          aria-hidden="true"
        >
          {index}
        </span>
        <h3 className="text-display-s font-semibold" style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-ink-primary)' }}>
          <span className="sr-only">{index} on the map: </span>
          {lot.lotCode}
        </h3>
        <StatusBadge status={lot.status} size="sm" />
        {size === 'compact' && (
          <Link
            to={detailHref}
            className="ml-auto inline-flex items-center gap-1 text-label-s font-semibold hover:underline"
            style={{ color: 'var(--color-brand-primary)' }}
          >
            Details
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        )}
      </div>

      <p className="mt-1.5 text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
        {lot.sectionName} · Block {lot.blockCode} · {lot.lotType} · {lot.dimensions}
        {paying ? '' : ' · Paid in full'}
      </p>

      {lotPlan && paying && (
        <div className="mt-3">
          <PlanProgress plan={lotPlan.plan} totals={lotPlan.totals} />
        </div>
      )}

      {lot.restingPlace && (
        <div className="mt-3 flex items-start gap-2.5">
          <Flower2 className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--color-brand-primary)' }} aria-hidden="true" />
          <p className="text-body-s" style={{ color: 'var(--color-ink-primary)' }}>
            <span className="font-semibold">{lot.restingPlace.fullName}</span>
            <span style={{ color: 'var(--color-ink-secondary)' }}>
              {' '}
              · {lot.restingPlace.birthDate.slice(0, 4)}–{lot.restingPlace.deathDate.slice(0, 4)} · interred{' '}
              {formatDateLong(lot.restingPlace.intermentDate)}
            </span>
          </p>
        </div>
      )}

      {size === 'full' && (
        <>
          <div className="mt-3 space-y-1.5 border-t pt-3 text-caption" style={{ borderColor: 'var(--color-border-subtle)', color: 'var(--color-ink-secondary)' }}>
            <p className="flex items-start gap-2">
              <Route className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{lot.directions}</span>
            </p>
            <p className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{lot.careSummary}</span>
            </p>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <Link to={lotMapHref(lot)}>
              <Button kind="secondary" fullWidth leftIcon={<MapPin className="h-4 w-4" aria-hidden="true" />}>
                Park map
              </Button>
            </Link>
            <Link to={detailHref}>
              <Button kind="primary" fullWidth>
                Lot details
              </Button>
            </Link>
          </div>
        </>
      )}
    </li>
  )
}

/**
 * All of the customer's lots on one map, numbered, with each lot's own details beside it.
 * Hovering or focusing a lot's card lights up its pin.
 */
export function LotsMapPanel({
  lots,
  plansByLotId,
  sitePlan,
  size,
  className = '',
}: {
  lots: CustomerOwnedLot[]
  plansByLotId: Map<string, LotPlan>
  sitePlan: SitePlanData | undefined
  size: 'compact' | 'full'
  className?: string
}) {
  const [activeLotId, setActiveLotId] = useState<string | null>(null)

  const marks: LocatorMark[] = []
  for (const owned of lots) {
    const lot = sitePlan?.lotsById.get(owned.lotId)
    if (lot) marks.push({ lot, kind: 'owned' })
  }
  // Hovering a card re-renders the panel; the close-up only changes with the data or the lots.
  const ownedKey = lots.map((l) => l.lotId).join('|')
  const closeup = useMemo(
    () => (sitePlan ? buildLotCloseup(sitePlan.sections, sitePlan.lots, { owned: ownedKey.split('|') }) : null),
    [sitePlan, ownedKey],
  )
  const numbers = Object.fromEntries(lots.map((lot, idx) => [lot.lotId, String(idx + 1)]))
  const sectionNames = [...new Set(lots.map((l) => l.sectionName))].join(' · ')
  const numbered = lots.map((l, idx) => `${idx + 1} is ${l.lotCode}`).join(', ')
  // The map fills its box; side by side with the cards, the box grows with the row (and with
  // the card around it when that card is taller than its content).
  const mapClass = 'absolute inset-0 h-full w-full'
  const boxSize =
    size === 'full'
      ? 'h-[300px] md:h-[440px] xl:col-span-7 xl:h-auto xl:min-h-[440px]'
      : 'h-[260px] lg:h-auto lg:min-h-[260px]'

  return (
    <div
      className={`${size === 'full' ? 'grid gap-5 xl:grid-cols-12' : 'grid gap-4 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]'} ${className}`}
    >
      <div
        className={`relative overflow-hidden rounded-[var(--radius-xl)] border ${boxSize}`}
        style={{ backgroundColor: 'var(--color-surface-canvas)', borderColor: 'var(--color-border-subtle)' }}
      >
        {closeup ? (
          <LotCloseupMap
            view={closeup}
            labels={numbers}
            activeLotId={activeLotId}
            label={`Close-up of ${sectionNames}, your lots numbered: ${numbered}.`}
            className={mapClass}
          />
        ) : (
          <ParkLocatorMap
            sitePlan={sitePlan}
            marks={marks}
            focus="section"
            pinLabels={numbers}
            label={`Map of ${sectionNames}, your lots numbered: ${numbered}.`}
            className={mapClass}
          />
        )}
        <span
          className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-caption font-semibold"
          style={{ backgroundColor: 'var(--color-surface-card)', color: 'var(--color-brand-primary)', boxShadow: 'var(--shadow-card)' }}
        >
          <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
          {sectionNames}
        </span>
        {closeup && (
          <div
            className={`absolute bottom-3 right-3 overflow-hidden rounded-[var(--radius-md)] border ${size === 'full' ? 'h-[76px] w-[104px] sm:h-[92px] sm:w-[128px]' : 'h-[64px] w-[88px]'}`}
            style={{ backgroundColor: 'var(--color-surface-card)', borderColor: 'var(--color-border-subtle)', boxShadow: 'var(--shadow-card)' }}
          >
            <ParkLocatorMap
              sitePlan={sitePlan}
              marks={marks}
              focus="park"
              label={`Where ${sectionNames} is in the park`}
              className="h-full w-full p-1"
            />
          </div>
        )}
      </div>

      <ul className={`space-y-3 ${size === 'full' ? 'xl:col-span-5' : ''}`}>
        {lots.map((lot, idx) => (
          <LotInfoCard
            key={lot.lotId}
            lot={lot}
            index={idx + 1}
            lotPlan={plansByLotId.get(lot.lotId)}
            active={activeLotId === lot.lotId}
            onActivate={() => setActiveLotId(lot.lotId)}
            onDeactivate={() => setActiveLotId((current) => (current === lot.lotId ? null : current))}
            size={size}
          />
        ))}
      </ul>
    </div>
  )
}
