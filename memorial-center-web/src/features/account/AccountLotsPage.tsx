import { useQuery } from '@tanstack/react-query'
import { Flower2, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import { StatusBadge } from '../../components/StatusBadge'
import { Button } from '../../components/ui/Button'
import { DataState } from '../../components/ui/DataState'
import { accountService, computePlanTotals } from '../../services/accountService'
import { useAuth } from '../auth/authContext'
import { formatDateLong, formatPhp } from './accountFormat'

export function AccountLotsPage() {
  const { user } = useAuth()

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
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-display-l" style={{ color: 'var(--color-ink-primary)' }}>
            My lots
          </h1>
          <p className="text-body-s" style={{ color: 'var(--color-ink-secondary)' }}>
            {lots.length} lot{lots.length === 1 ? '' : 's'} in your name at Mt. Zion
            Memorial Park
          </p>
        </div>

        <Link to="/home?slide=map&tab=browse">
          <Button>Explore lots</Button>
        </Link>
      </header>

      {isLoading ? (
        <div className="grid gap-5 md:grid-cols-2">
          {[1, 2].map((idx) => (
            <div
              key={idx}
              className="h-72 animate-pulse rounded-[var(--radius-xl)] border bg-[var(--color-surface-subtle)]/50"
              style={{ borderColor: 'var(--color-border-subtle)' }}
            />
          ))}
        </div>
      ) : isError ? (
        <div
          className="rounded-[var(--radius-xl)] border"
          style={{
            backgroundColor: 'var(--color-surface-card)',
            borderColor: 'var(--color-border-subtle)',
          }}
        >
          <DataState
            kind="error"
            title="Unable to load your lots right now."
            onAction={() => {
              void lotsQuery.refetch()
              void plansQuery.refetch()
            }}
          />
        </div>
      ) : lots.length === 0 ? (
        <div
          className="rounded-[var(--radius-xl)] border"
          style={{
            backgroundColor: 'var(--color-surface-card)',
            borderColor: 'var(--color-border-subtle)',
          }}
        >
          <DataState
            kind="empty"
            title="You don’t own a lot yet"
            description="Browse the park map or compare packages to find a plot."
            actionSlot={
              <Link to="/home?slide=map&tab=browse">
                <Button>Open the park map</Button>
              </Link>
            }
          />
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {lots.map((lot) => {
            const plan = plansByLotId.get(lot.lotId)
            const totals = plan ? computePlanTotals(plan) : null
            const mapHref = `/home?slide=map&section=${encodeURIComponent(lot.sectionId)}&block=${encodeURIComponent(lot.blockCode)}&lot=${encodeURIComponent(lot.lotId)}`

            return (
              <article
                key={lot.lotId}
                className="flex flex-col overflow-hidden rounded-[var(--radius-xl)] border"
                style={{
                  backgroundColor: 'var(--color-surface-card)',
                  borderColor: 'var(--color-border-subtle)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                {/* Botanical mini-location banner */}
                <div
                  className="flex h-32 items-center justify-between px-6 border-b"
                  style={{
                    backgroundColor: 'var(--color-surface-subtle)',
                    borderColor: 'var(--color-border-subtle)',
                  }}
                >
                  <div className="space-y-1">
                    <span
                      className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-mono-s font-semibold"
                      style={{
                        backgroundColor: 'var(--color-ink-primary)',
                        borderColor: 'var(--color-brand-accent)',
                        color: 'var(--color-ink-inverse)',
                      }}
                    >
                      <MapPin
                        className="h-3.5 w-3.5"
                        style={{ color: 'var(--color-brand-accent)' }}
                        aria-hidden="true"
                      />
                      {lot.lotCode}
                    </span>
                    <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                      {lot.sectionName} · Block {lot.blockCode}
                    </p>
                  </div>
                  <StatusBadge status={lot.status} />
                </div>

                <div className="flex flex-1 flex-col justify-between gap-5 p-6">
                  <div className="space-y-4">
                    <div>
                      <h2
                        className="text-2xl font-semibold"
                        style={{
                          fontFamily: 'var(--font-mono)',
                          color: 'var(--color-ink-primary)',
                        }}
                      >
                        {lot.lotCode}
                      </h2>
                      <p className="mt-0.5 text-body-s" style={{ color: 'var(--color-ink-secondary)' }}>
                        {lot.sectionName} · Block {lot.blockCode} · {lot.lotType}
                      </p>
                    </div>

                    {lot.restingPlace && (
                      <div
                        className="rounded-[var(--radius-lg)] border p-4 space-y-1"
                        style={{
                          backgroundColor: 'var(--color-surface-canvas)',
                          borderColor: 'var(--color-border-subtle)',
                        }}
                      >
                        <p
                          className="flex items-center gap-1.5 text-overline"
                          style={{ color: 'var(--color-brand-primary)' }}
                        >
                          <Flower2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Resting Place</span>
                        </p>
                        <p className="text-display-s" style={{ color: 'var(--color-ink-primary)' }}>
                          {lot.restingPlace.fullName}
                        </p>
                        <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                          {lot.restingPlace.birthDate.slice(0, 4)} –{' '}
                          {lot.restingPlace.deathDate.slice(0, 4)} · Interred{' '}
                          {formatDateLong(lot.restingPlace.intermentDate)}
                        </p>
                      </div>
                    )}

                    {plan && totals ? (
                      <div className="space-y-2.5 text-body-s">
                        <div className="flex items-center justify-between gap-2">
                          <span style={{ color: 'var(--color-ink-secondary)' }}>Plan</span>
                          <span className="font-medium">
                            {plan.termMonths} months ·{' '}
                            {totals.nextInstallment
                              ? `${totals.nextInstallment.number} of ${plan.termMonths} next`
                              : 'Paid in full'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span style={{ color: 'var(--color-ink-secondary)' }}>Balance</span>
                          <span className="font-semibold tabular-nums">
                            {formatPhp(totals.balance)}
                          </span>
                        </div>
                        <div className="space-y-1">
                          <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--color-surface-subtle)]">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${totals.percentPaid}%`,
                                backgroundColor: 'var(--color-brand-primary)',
                              }}
                            />
                          </div>
                          <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                            {totals.percentPaid}% paid
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between text-body-s">
                        <span style={{ color: 'var(--color-ink-secondary)' }}>Plan</span>
                        <span className="font-medium">Paid in full</span>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    {plan ? (
                      <Link to="/account/payments">
                        <Button kind="secondary" fullWidth>
                          Payment schedule
                        </Button>
                      </Link>
                    ) : (
                      <Link to={mapHref}>
                        <Button kind="secondary" fullWidth>
                          Directions to lot
                        </Button>
                      </Link>
                    )}

                    <Link to={`/account/lots/${encodeURIComponent(lot.lotId)}`}>
                      <Button kind="primary" fullWidth>
                        Lot details
                      </Button>
                    </Link>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
