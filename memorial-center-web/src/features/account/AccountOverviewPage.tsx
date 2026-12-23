import { ArrowRight, ChevronRight, MapPin } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { PaymentStatusBadge } from '../../components/PaymentStatusBadge'
import { Button } from '../../components/ui/Button'
import { DataState } from '../../components/ui/DataState'
import type { ComputedPlanTotals } from '../../services/accountService'
import type { CustomerHoldItem, CustomerOwnedLot, InstallmentPlan } from '../../types/schemas'
import { firstNameOf, formatDateLong, formatPhp } from './accountFormat'
import { greetingFor, OFFICE_PHONE, type LocatorMark } from './accountInsights'
import { lotMapHref } from './accountNavItems'
import { useAccountOverview, useSitePlanData, type SitePlanData } from './accountQueries'
import {
  AccountCard,
  HoldTrackerCard,
  LocatorLegend,
  OfficeStrip,
  ParkLocatorMap,
  PlanProgress,
} from './AccountVisuals'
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
}: {
  plan: InstallmentPlan | null
  totals: ComputedPlanTotals | null
}) {
  if (!plan || !totals) {
    return (
      <AccountCard className="space-y-2">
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
    <AccountCard className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-heading-m" style={{ color: 'var(--color-ink-primary)' }}>
          {next ? 'Next payment' : 'Payments'}
        </h2>
        {next && <PaymentStatusBadge status={next.status} size="sm" />}
      </div>

      {next ? (
        <div>
          <p
            className="text-display-l tabular-nums"
            style={{ color: overdue.length > 0 ? 'var(--color-status-error)' : 'var(--color-brand-primary)' }}
          >
            {formatPhp(overdue.length > 0 ? totals.overdueTotal : next.amount)}
          </p>
          <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
            {overdue.length > 0
              ? `${overdue.length} installment${overdue.length === 1 ? '' : 's'} overdue since ${formatDateLong(overdue[0].dueDate)}`
              : `Due ${formatDateLong(next.dueDate)}`}
          </p>
        </div>
      ) : (
        <p className="text-body-s" style={{ color: 'var(--color-ink-secondary)' }}>
          <span className="text-mono-s">{plan.lotCode}</span> is paid in full.
        </p>
      )}

      <div className="pt-1">
        <PlanProgress plan={plan} totals={totals} />
      </div>

      <CardLink to="/account/payments" className="mt-auto">
        Payment schedule
      </CardLink>
    </AccountCard>
  )
}

function lotSummary(
  lot: CustomerOwnedLot,
  plan: InstallmentPlan | null,
  totals: ComputedPlanTotals | null,
): string {
  if (lot.restingPlace) return lot.restingPlace.fullName
  if (plan && totals && plan.lotId === lot.lotId) {
    return totals.nextInstallment ? `Paying · ${totals.percentPaid}%` : 'Paid in full'
  }
  return 'Paid in full'
}

function MyLotsCard({
  lots,
  plan,
  totals,
  hold,
  sitePlan,
}: {
  lots: CustomerOwnedLot[]
  plan: InstallmentPlan | null
  totals: ComputedPlanTotals | null
  hold: CustomerHoldItem | null
  sitePlan: SitePlanData | undefined
}) {
  const marks: LocatorMark[] = []
  for (const owned of lots) {
    const lot = sitePlan?.lotsById.get(owned.lotId)
    if (lot) marks.push({ lot, kind: 'owned' })
  }
  const holdLot = hold ? sitePlan?.lotsById.get(hold.lotId) : undefined
  if (holdLot) marks.push({ lot: holdLot, kind: 'hold' })

  const sectionNames = [...new Set(lots.map((l) => l.sectionName))].join(' and ')
  const mapLabel =
    lots.length > 0
      ? `Park map: your ${lots.length === 1 ? 'lot is' : `${lots.length} lots are`} in ${sectionNames}${hold ? `; your hold is in ${hold.sectionName}` : ''}.`
      : `Park map: your hold is in ${hold?.sectionName ?? 'the park'}.`

  return (
    <AccountCard className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-heading-m" style={{ color: 'var(--color-ink-primary)' }}>
          My lots{lots.length > 0 ? <span style={{ color: 'var(--color-ink-secondary)' }}> · {lots.length}</span> : null}
        </h2>
        <CardLink to="/account/lots">See all</CardLink>
      </div>

      <div className="grid gap-4 lg:grid-cols-2 lg:items-center">
        {(lots.length > 0 || hold) && (
          <div className="space-y-1.5">
            <ParkLocatorMap sitePlan={sitePlan} marks={marks} focus="park" label={mapLabel} className="h-[150px] w-full" />
            <LocatorLegend showHold={Boolean(hold)} />
          </div>
        )}

        {lots.length > 0 ? (
          <ul className="divide-y" style={{ borderColor: 'var(--color-border-subtle)' }}>
            {lots.map((lot) => (
              <li key={lot.lotId}>
                <Link
                  to={`/account/lots/${encodeURIComponent(lot.lotId)}`}
                  className="flex items-center justify-between gap-3 py-2.5 text-body-s hover:underline"
                >
                  <span className="text-mono-s font-semibold" style={{ color: 'var(--color-ink-primary)' }}>
                    {lot.lotCode}
                  </span>
                  <span className="flex min-w-0 items-center gap-1" style={{ color: 'var(--color-ink-secondary)' }}>
                    <span className="truncate">{lotSummary(lot, plan, totals)}</span>
                    <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-body-s" style={{ color: 'var(--color-ink-secondary)' }}>
            No lots in your name yet. Once your hold is paid, the lot shows here.
          </p>
        )}
      </div>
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
        <div className="h-12 w-72 animate-pulse rounded-[var(--radius-md)] bg-[var(--color-surface-subtle)]" />
        <div className="h-36 animate-pulse rounded-[var(--radius-xl)] bg-[var(--color-surface-subtle)]/60" />
        <div className="grid gap-5 md:grid-cols-2">
          {[1, 2].map((idx) => (
            <div key={idx} className="h-64 animate-pulse rounded-[var(--radius-xl)] bg-[var(--color-surface-subtle)]/50" />
          ))}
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

  return (
    <div className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-display-l" style={{ color: 'var(--color-ink-primary)' }}>
          {isNewAccount ? `Welcome, ${firstName}` : `${greetingFor(now)}, ${firstName}`}
        </h1>
        <p className="text-body-s" style={{ color: 'var(--color-ink-secondary)' }}>
          {isNewAccount
            ? 'Lots you buy or hold will show up here.'
            : `Owner since ${profile.ownerSince} · ${profile.accountNumber}`}
        </p>
      </header>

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
        <>
          {activeHold && (
            <HoldTrackerCard
              hold={activeHold}
              now={now}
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

          <div className="grid gap-5 md:grid-cols-2">
            <NextPaymentCard plan={primaryPlan} totals={primaryPlanTotals} />
            <MyLotsCard
              lots={ownedLots}
              plan={primaryPlan}
              totals={primaryPlanTotals}
              hold={activeHold}
              sitePlan={sitePlan}
            />
          </div>
        </>
      )}

      <OfficeStrip now={now} />
    </div>
  )
}
