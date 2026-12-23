import { ArrowRight, MapPin } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { DataState } from '../../components/ui/DataState'
import { StatusPill } from '../../components/ui/StatusPill'
import type { ComputedPlanTotals } from '../../services/accountService'
import type { CustomerOwnedLot, InstallmentPlan } from '../../types/schemas'
import { firstNameOf, formatDateLong, formatPhp } from './accountFormat'
import { dueCountdownLabel, greetingFor, OFFICE_PHONE, upcomingDates, type LocatorMark } from './accountInsights'
import { lotMapHref } from './accountNavItems'
import { useAccountOverview, useSitePlanData, type SitePlanData } from './accountQueries'
import {
  AccountCard,
  AccountHero,
  DatesCard,
  HoldTrackerCard,
  OfficeTiles,
  PlanProgress,
  RingProgress,
} from './AccountVisuals'
import { LotsMapPanel, type LotPlan } from './LotsMapPanel'
import { useNow } from './useNow'

function CardLink({ to, children, className = '' }: { to: string; children: ReactNode; className?: string }) {
  return (
    <Link
      to={to}
      className={`inline-flex items-center gap-1 text-label-s font-semibold hover:underline ${className}`}
      style={{ color: 'var(--color-brand-primary)' }}
    >
      <span>{children}</span>
      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
    </Link>
  )
}

function NextPaymentCard({
  plan,
  totals,
  now,
  className = '',
}: {
  plan: InstallmentPlan | null
  totals: ComputedPlanTotals | null
  now: Date
  className?: string
}) {
  if (!plan || !totals) {
    return (
      <AccountCard className={`space-y-2 ${className}`}>
        <h2 className="text-heading-m" style={{ color: 'var(--color-ink-primary)' }}>
          Payments
        </h2>
        <p className="text-body-s" style={{ color: 'var(--color-ink-secondary)' }}>
          No installment plan. A lot bought on installment shows its schedule here.
        </p>
      </AccountCard>
    )
  }

  const next = totals.nextInstallment
  const overdue = totals.overdueInstallments

  return (
    <AccountCard className={`flex flex-col gap-4 ${className}`}>
      <h2 className="text-heading-m" style={{ color: 'var(--color-ink-primary)' }}>
        {next ? 'Next payment' : 'Payments'}
      </h2>

      <div className="flex flex-wrap items-center gap-5">
        <RingProgress value={totals.percentPaid / 100} label={`${totals.percentPaid}% of ${formatPhp(plan.totalPrice)} paid`}>
          <span className="text-display-m tabular-nums leading-none" style={{ color: 'var(--color-brand-primary)' }}>
            {totals.percentPaid}%
          </span>
          <span className="mt-1 text-[11px] leading-none" style={{ color: 'var(--color-ink-secondary)' }}>
            paid
          </span>
        </RingProgress>

        {next ? (
          <div className="min-w-0 space-y-1.5">
            <p
              className="text-display-l tabular-nums"
              style={{ color: overdue.length > 0 ? 'var(--color-status-error)' : 'var(--color-ink-primary)' }}
            >
              {formatPhp(overdue.length > 0 ? totals.overdueTotal : next.amount)}
            </p>
            <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
              {overdue.length > 0
                ? `${overdue.length} installment${overdue.length === 1 ? '' : 's'} overdue since ${formatDateLong(overdue[0].dueDate)}`
                : `Installment ${next.number} · ${formatDateLong(next.dueDate)}`}
            </p>
            {overdue.length > 0 ? (
              <StatusPill tone="danger">Overdue</StatusPill>
            ) : (
              <StatusPill tone="accent">{dueCountdownLabel(next.dueDate, now)}</StatusPill>
            )}
          </div>
        ) : (
          <p className="text-body-s" style={{ color: 'var(--color-ink-secondary)' }}>
            <span className="text-mono-s">{plan.lotCode}</span> is paid in full.
          </p>
        )}
      </div>

      <PlanProgress plan={plan} totals={totals} />

      <CardLink to="/account/payments" className="mt-auto">
        Payment schedule
      </CardLink>
    </AccountCard>
  )
}

function MyLotsCard({
  lots,
  plansByLotId,
  sitePlan,
  className = '',
}: {
  lots: CustomerOwnedLot[]
  plansByLotId: Map<string, LotPlan>
  sitePlan: SitePlanData | undefined
  className?: string
}) {
  return (
    <AccountCard className={`flex flex-col gap-4 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-heading-m" style={{ color: 'var(--color-ink-primary)' }}>
          My lots{lots.length > 0 ? <span style={{ color: 'var(--color-ink-secondary)' }}> · {lots.length}</span> : null}
        </h2>
        <CardLink to="/account/lots">See all</CardLink>
      </div>
      {lots.length > 0 ? (
        <LotsMapPanel lots={lots} plansByLotId={plansByLotId} sitePlan={sitePlan} size="compact" className="flex-1" />
      ) : (
        <p className="text-body-s" style={{ color: 'var(--color-ink-secondary)' }}>
          No lots in your name yet. Once your hold is paid, the lot shows here.
        </p>
      )}
    </AccountCard>
  )
}

export function AccountOverviewPage() {
  const now = useNow()
  const overviewQuery = useAccountOverview()
  const sitePlan = useSitePlanData()

  if (overviewQuery.isLoading) {
    return (
      <div className="space-y-5" role="status" aria-label="Loading account overview">
        <div className="h-32 animate-pulse rounded-[var(--radius-xl)] bg-[var(--color-surface-subtle)]" />
        <div className="grid gap-5 xl:grid-cols-12">
          <div className="h-56 animate-pulse rounded-[var(--radius-xl)] bg-[var(--color-surface-subtle)]/60 xl:col-span-8" />
          <div className="h-56 animate-pulse rounded-[var(--radius-xl)] bg-[var(--color-surface-subtle)]/50 xl:col-span-4" />
        </div>
      </div>
    )
  }

  if (overviewQuery.isError || !overviewQuery.data) {
    return (
      <AccountCard padded={false}>
        <DataState
          kind="error"
          title="We couldn’t load your account overview."
          description={`Try again in a moment, or call the office at ${OFFICE_PHONE.label}.`}
          actionLabel="Retry"
          onAction={() => void overviewQuery.refetch()}
        />
      </AccountCard>
    )
  }

  const { profile, ownedLots, primaryPlan, primaryPlanTotals, activeHold } = overviewQuery.data
  const firstName = firstNameOf(profile.fullName)
  const isNewAccount = ownedLots.length === 0 && !activeHold

  const plansByLotId = new Map<string, LotPlan>()
  if (primaryPlan && primaryPlanTotals) plansByLotId.set(primaryPlan.lotId, { plan: primaryPlan, totals: primaryPlanTotals })

  const ownedMarks: LocatorMark[] = []
  for (const owned of ownedLots) {
    const lot = sitePlan?.lotsById.get(owned.lotId)
    if (lot) ownedMarks.push({ lot, kind: 'owned' })
  }

  const reminders = upcomingDates({ hold: activeHold, plan: primaryPlan, lots: ownedLots }, now)

  return (
    <div className="space-y-5">
      <AccountHero
        title={isNewAccount ? `Welcome, ${firstName}` : `${greetingFor(now)}, ${firstName}`}
        subtitle={
          isNewAccount
            ? 'Lots you buy or hold will show up here.'
            : `Owner since ${profile.ownerSince} · Account ${profile.accountNumber}`
        }
        sitePlan={sitePlan}
        ownedMarks={ownedMarks}
      />

      {isNewAccount ? (
        <AccountCard className="space-y-4 p-8 text-center">
          <h2 className="text-display-m" style={{ color: 'var(--color-ink-primary)' }}>
            You don’t own a lot yet
          </h2>
          <p className="mx-auto max-w-md text-body-s" style={{ color: 'var(--color-ink-secondary)' }}>
            Find a lot on the park map or compare packages.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <Link to="/home?slide=packages">
              <Button kind="secondary">Compare packages</Button>
            </Link>
            <Link to="/home?slide=map&tab=browse">
              <Button kind="primary">Open the park map</Button>
            </Link>
          </div>
        </AccountCard>
      ) : (
        // Phones and tablets stack in reading order; wide screens put the hold and the lots
        // on the left, the payment and the dates on the right.
        <div className="grid gap-5 md:grid-cols-2 md:grid-flow-row-dense xl:grid-cols-12">
          {activeHold && (
            <HoldTrackerCard
              hold={activeHold}
              now={now}
              className="md:col-span-2 xl:col-span-8 xl:col-start-1 xl:row-start-1"
              actions={
                <>
                  <Link to={lotMapHref(activeHold)}>
                    <Button kind="secondary" size="sm" leftIcon={<MapPin className="h-3.5 w-3.5" aria-hidden="true" />}>
                      Show on map
                    </Button>
                  </Link>
                  <Link to="/account/holds">
                    <Button kind="ghost" size="sm">
                      View hold
                    </Button>
                  </Link>
                </>
              }
            />
          )}

          <NextPaymentCard
            plan={primaryPlan}
            totals={primaryPlanTotals}
            now={now}
            className="xl:col-span-4 xl:col-start-9 xl:row-start-1"
          />

          <MyLotsCard
            lots={ownedLots}
            plansByLotId={plansByLotId}
            sitePlan={sitePlan}
            className={`md:col-span-2 xl:col-span-8 xl:col-start-1 ${activeHold ? 'xl:row-start-2' : 'xl:row-start-1 xl:row-span-2'}`}
          />

          <DatesCard reminders={reminders} now={now} className="xl:col-span-4 xl:col-start-9 xl:row-start-2" />
        </div>
      )}

      <OfficeTiles now={now} />
    </div>
  )
}
