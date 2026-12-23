import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { DataState } from '../../components/ui/DataState'
import { accountService, computePlanTotals } from '../../services/accountService'
import { useAuth } from '../auth/authContext'
import { useSitePlanData } from './accountQueries'
import { AccountCard } from './AccountVisuals'
import { LotsMapPanel, type LotPlan } from './LotsMapPanel'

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
  const plansByLotId = new Map<string, LotPlan>(
    (plansQuery.data ?? []).map((plan) => [plan.lotId, { plan, totals: computePlanTotals(plan) }]),
  )
  const sectionNames = [...new Set(lots.map((l) => l.sectionName))].join(' · ')

  return (
    <div className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-display-l" style={{ color: 'var(--color-ink-primary)' }}>
          My lots
        </h1>
        <p className="text-body-s" style={{ color: 'var(--color-ink-secondary)' }}>
          {isLoading
            ? 'Loading your lots…'
            : `${lots.length} lot${lots.length === 1 ? '' : 's'} in your name${sectionNames ? ` · ${sectionNames}` : ''}`}
        </p>
      </header>

      {isLoading ? (
        <div className="grid gap-5 xl:grid-cols-12">
          <div className="h-[440px] animate-pulse rounded-[var(--radius-xl)] bg-[var(--color-surface-subtle)]/60 xl:col-span-7" />
          <div className="h-[440px] animate-pulse rounded-[var(--radius-xl)] bg-[var(--color-surface-subtle)]/40 xl:col-span-5" />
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
        <LotsMapPanel lots={lots} plansByLotId={plansByLotId} sitePlan={sitePlan} size="full" />
      )}
    </div>
  )
}
