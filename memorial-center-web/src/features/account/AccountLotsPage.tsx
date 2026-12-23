import { useQuery } from '@tanstack/react-query'
import { Flower2, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import { StatusBadge } from '../../components/StatusBadge'
import { Button } from '../../components/ui/Button'
import { DataState } from '../../components/ui/DataState'
import { accountService, computePlanTotals } from '../../services/accountService'
import type { CustomerOwnedLot } from '../../types/schemas'
import { useAuth } from '../auth/authContext'
import { formatDateLong } from './accountFormat'
import type { LocatorMark } from './accountInsights'
import { lotMapHref } from './accountNavItems'
import { useSitePlanData, type SitePlanData } from './accountQueries'
import { AccountCard, ParkLocatorMap, PlanProgress } from './AccountVisuals'

/** This lot pinned in its section; your other lots in the same section shown faintly. */
function marksFor(lot: CustomerOwnedLot, all: CustomerOwnedLot[], sitePlan: SitePlanData | undefined): LocatorMark[] {
  const marks: LocatorMark[] = []
  for (const other of all) {
    if (other.lotId === lot.lotId || other.sectionId !== lot.sectionId) continue
    const geometry = sitePlan?.lotsById.get(other.lotId)
    if (geometry) marks.push({ lot: geometry, kind: 'context' })
  }
  const own = sitePlan?.lotsById.get(lot.lotId)
  if (own) marks.push({ lot: own, kind: 'owned' })
  return marks
}

export function AccountLotsPage() {
  const { user } = useAuth()
  const sitePlan = useSitePlanData()

  const lotsQuery = useQuery({
    queryKey: ['account', 'lots', user?.id],
    queryFn: () => accountService.getOwnedLots(),
    enabled: user?.role === 'Customer',
  })

  const plansQuery = useQuery({
    queryKey: ['account', 'plans', user?.id],
    queryFn: () => accountService.getInstallmentPlans(),
    enabled: user?.role === 'Customer',
  })

  const isLoading = lotsQuery.isLoading || plansQuery.isLoading
  const isError = lotsQuery.isError || plansQuery.isError
  const lots = lotsQuery.data ?? []
  const plans = plansQuery.data ?? []
  const plansByLotId = new Map(plans.map((p) => [p.lotId, p]))

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-display-l" style={{ color: 'var(--color-ink-primary)' }}>
          My lots
        </h1>
        <p className="text-body-s" style={{ color: 'var(--color-ink-secondary)' }}>
          {isLoading ? 'Loading your lots…' : `${lots.length} lot${lots.length === 1 ? '' : 's'} in your name`}
        </p>
      </header>

      {isLoading ? (
        <div className="grid gap-5 md:grid-cols-2">
          {[1, 2].map((idx) => (
            <div key={idx} className="h-80 animate-pulse rounded-[var(--radius-xl)] bg-[var(--color-surface-subtle)]/50" />
          ))}
        </div>
      ) : isError ? (
        <AccountCard padded={false}>
          <DataState
            kind="error"
            title="Unable to load your lots right now."
            onAction={() => {
              void lotsQuery.refetch()
              void plansQuery.refetch()
            }}
          />
        </AccountCard>
      ) : lots.length === 0 ? (
        <AccountCard padded={false}>
          <DataState
            kind="empty"
            title="You don’t own a lot yet"
            description="Find a lot on the park map or compare packages."
            actionSlot={
              <Link to="/home?slide=map&tab=browse">
                <Button>Open the park map</Button>
              </Link>
            }
          />
        </AccountCard>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {lots.map((lot) => {
            const plan = plansByLotId.get(lot.lotId)
            const totals = plan ? computePlanTotals(plan) : null
            const paying = Boolean(plan && totals?.nextInstallment)

            return (
              <AccountCard key={lot.lotId} padded={false} className="flex flex-col">
                <div
                  className="border-b"
                  style={{ backgroundColor: 'var(--color-surface-canvas)', borderColor: 'var(--color-border-subtle)' }}
                >
                  <ParkLocatorMap
                    sitePlan={sitePlan}
                    marks={marksFor(lot, lots, sitePlan)}
                    focus="section"
                    label={`${lot.lotCode} marked in ${lot.sectionName}`}
                    className="h-[140px] w-full"
                  />
                </div>

                <div className="flex flex-1 flex-col gap-4 p-5">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-3">
                      <h2
                        className="text-display-m font-semibold"
                        style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-ink-primary)' }}
                      >
                        {lot.lotCode}
                      </h2>
                      <StatusBadge status={lot.status} size="sm" />
                    </div>
                    <p className="text-body-s" style={{ color: 'var(--color-ink-secondary)' }}>
                      {lot.sectionName} · Block {lot.blockCode} · {lot.lotType} · {lot.dimensions}
                      {paying ? '' : ' · Paid in full'}
                    </p>
                  </div>

                  {lot.restingPlace && (
                    <div className="flex items-start gap-2.5">
                      <Flower2
                        className="mt-0.5 h-4 w-4 shrink-0"
                        style={{ color: 'var(--color-brand-primary)' }}
                        aria-hidden="true"
                      />
                      <div>
                        <p className="text-label-m font-semibold" style={{ color: 'var(--color-ink-primary)' }}>
                          {lot.restingPlace.fullName}
                          <span className="font-normal" style={{ color: 'var(--color-ink-secondary)' }}>
                            {' '}
                            · {lot.restingPlace.birthDate.slice(0, 4)}–{lot.restingPlace.deathDate.slice(0, 4)}
                          </span>
                        </p>
                        <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                          Interred {formatDateLong(lot.restingPlace.intermentDate)}
                        </p>
                      </div>
                    </div>
                  )}

                  {plan && totals && paying && <PlanProgress plan={plan} totals={totals} />}

                  <div className="mt-auto grid grid-cols-2 gap-2.5">
                    <Link to={lotMapHref(lot)}>
                      <Button
                        kind="secondary"
                        fullWidth
                        leftIcon={<MapPin className="h-4 w-4" aria-hidden="true" />}
                      >
                        Show on map
                      </Button>
                    </Link>
                    <Link to={`/account/lots/${encodeURIComponent(lot.lotId)}`}>
                      <Button kind="primary" fullWidth>
                        Lot details
                      </Button>
                    </Link>
                  </div>
                </div>
              </AccountCard>
            )
          })}
        </div>
      )}
    </div>
  )
}
