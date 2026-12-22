import { useQuery } from '@tanstack/react-query'
import { ArrowRight, Info, MapPin, Phone } from 'lucide-react'
import { Link } from 'react-router-dom'
import { InquiryStatusBadge } from '../../components/InquiryStatusBadge'
import { PaymentStatusBadge } from '../../components/PaymentStatusBadge'
import { StatusBadge } from '../../components/StatusBadge'
import { Button } from '../../components/ui/Button'
import { DataState } from '../../components/ui/DataState'
import { accountService } from '../../services/accountService'
import { useAuth } from '../auth/authContext'
import { formatDateLong, formatMonthYear, formatPhp } from './accountFormat'

export function AccountOverviewPage() {
  const { user } = useAuth()

  const overviewQuery = useQuery({
    queryKey: ['account', 'overview', user?.id],
    queryFn: () => accountService.getOverview(),
    enabled: user?.role === 'Customer',
  })

  if (overviewQuery.isLoading) {
    return (
      <div className="space-y-5" role="status" aria-label="Loading account overview">
        <div className="h-12 w-72 animate-pulse rounded-[var(--radius-md)] bg-[var(--color-surface-subtle)]" />
        <div className="grid gap-5 md:grid-cols-3">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-56 animate-pulse rounded-[var(--radius-xl)] border bg-[var(--color-surface-subtle)]/50"
              style={{ borderColor: 'var(--color-border-subtle)' }}
            />
          ))}
        </div>
      </div>
    )
  }

  if (overviewQuery.isError || !overviewQuery.data) {
    return (
      <div
        className="rounded-[var(--radius-xl)] border"
        style={{
          backgroundColor: 'var(--color-surface-card)',
          borderColor: 'var(--color-border-subtle)',
        }}
      >
        <DataState
          kind="error"
          title="We couldn’t load your account overview."
          description="Try again in a moment, or call the office at (075) 582-4190."
          actionLabel="Retry"
          onAction={() => void overviewQuery.refetch()}
        />
      </div>
    )
  }

  const { profile, ownedLots, primaryPlan, primaryPlanTotals, activeHold } =
    overviewQuery.data
  const firstName = profile.fullName.trim().split(/\s+/)[0] || profile.fullName
  const primaryLot = ownedLots[0] ?? null
  const isNewAccount = ownedLots.length === 0 && !activeHold

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-display-l" style={{ color: 'var(--color-ink-primary)' }}>
            {isNewAccount ? `Welcome, ${firstName}` : `Good afternoon, ${firstName}`}
          </h1>
          <p className="text-body-s" style={{ color: 'var(--color-ink-secondary)' }}>
            {isNewAccount
              ? 'Your account is ready. Lots you buy or hold will show up here.'
              : `Owner since ${profile.ownerSince} · Account ${profile.accountNumber}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isNewAccount && (
            <a href="tel:0755824190">
              <Button
                kind="secondary"
                leftIcon={<Phone className="h-4 w-4" aria-hidden="true" />}
              >
                Call the office
              </Button>
            </a>
          )}
          <Link to="/home?slide=map&tab=browse">
            <Button kind="primary">Explore lots</Button>
          </Link>
        </div>
      </header>

      {isNewAccount ? (
        <div className="grid gap-5 lg:grid-cols-3">
          <section
            className="lg:col-span-2 rounded-[var(--radius-xl)] border p-8 text-center space-y-4"
            style={{
              backgroundColor: 'var(--color-surface-card)',
              borderColor: 'var(--color-border-subtle)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <h2 className="text-display-m" style={{ color: 'var(--color-ink-primary)' }}>
              You don’t own a lot yet
            </h2>
            <p className="mx-auto max-w-md text-body-s" style={{ color: 'var(--color-ink-secondary)' }}>
              Browse available lots on the park map or compare memorial packages. Holds
              and payments will appear here.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <Link to="/home?slide=packages">
                <Button kind="secondary">Compare packages</Button>
              </Link>
              <Link to="/home?slide=map&tab=browse">
                <Button kind="primary">Open the park map</Button>
              </Link>
            </div>
          </section>

          <VisitingOfficeCard />
        </div>
      ) : (
        <>
          {activeHold && (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-xl)] border px-4 py-3"
              style={{
                backgroundColor: 'var(--color-status-info-soft)',
                borderColor: 'var(--color-lot-sold-border)',
                color: 'var(--color-ink-primary)',
              }}
            >
              <div className="flex items-center gap-2.5 text-body-s">
                <Info
                  className="h-4 w-4 shrink-0"
                  style={{ color: 'var(--color-lot-sold)' }}
                  aria-hidden="true"
                />
                <span>
                  Your hold on <strong className="text-mono-s">{activeHold.lotCode}</strong>{' '}
                  is {activeHold.status === 'Approved - Awaiting Payment' ? 'approved' : 'pending review'}.
                  {activeHold.expiresAt
                    ? ` Pay the down payment at the park office by ${formatDateLong(activeHold.expiresAt)} to keep it.`
                    : ''}
                </span>
              </div>
              <Link to="/account/holds">
                <Button kind="secondary" size="sm">
                  View hold
                </Button>
              </Link>
            </div>
          )}

          {/* 3-Card Summary Row */}
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {/* Next Payment Card */}
            <section
              className="flex flex-col justify-between gap-4 rounded-[var(--radius-xl)] border p-6"
              style={{
                backgroundColor: 'var(--color-surface-card)',
                borderColor: 'var(--color-border-subtle)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div className="space-y-3">
                <div>
                  <h2 className="text-heading-m" style={{ color: 'var(--color-ink-primary)' }}>
                    Next payment
                  </h2>
                  <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                    {primaryPlan
                      ? `Installment plan · ${primaryPlan.lotCode}`
                      : 'No active installment plan'}
                  </p>
                </div>

                {primaryPlan && primaryPlanTotals && primaryPlanTotals.nextInstallment ? (
                  <>
                    <div className="space-y-1">
                      <p
                        className="text-[28px] leading-8 font-medium tabular-nums"
                        style={{
                          fontFamily: 'var(--font-display)',
                          color: 'var(--color-brand-primary)',
                        }}
                      >
                        {formatPhp(primaryPlanTotals.nextInstallment.amount)}
                      </p>
                      <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                        Due {formatDateLong(primaryPlanTotals.nextInstallment.dueDate)} · Installment{' '}
                        {primaryPlanTotals.nextInstallment.number} of {primaryPlanTotals.totalCount}
                      </p>
                    </div>

                    <PaymentStatusBadge
                      status={primaryPlanTotals.nextInstallment.status}
                      size="sm"
                    />

                    <div className="space-y-1.5 pt-1">
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--color-surface-subtle)]">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${primaryPlanTotals.percentPaid}%`,
                            backgroundColor: 'var(--color-brand-primary)',
                          }}
                        />
                      </div>
                      <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                        {formatPhp(primaryPlanTotals.paidAmount)} paid of{' '}
                        {formatPhp(primaryPlan.totalPrice)} · {primaryPlanTotals.paidCount} of{' '}
                        {primaryPlanTotals.totalCount} installments
                      </p>
                    </div>
                  </>
                ) : (
                  <p className="text-body-s" style={{ color: 'var(--color-ink-secondary)' }}>
                    All active plans are settled in full.
                  </p>
                )}
              </div>

              <Link
                to="/account/payments"
                className="inline-flex items-center gap-1 text-label-s font-semibold hover:underline"
                style={{ color: 'var(--color-brand-primary)' }}
              >
                <span>View payment schedule</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </section>

            {/* Primary Lot Card */}
            <section
              className="flex flex-col justify-between gap-4 rounded-[var(--radius-xl)] border p-6"
              style={{
                backgroundColor: 'var(--color-surface-card)',
                borderColor: 'var(--color-border-subtle)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div className="space-y-3">
                <div>
                  <h2 className="text-heading-m" style={{ color: 'var(--color-ink-primary)' }}>
                    My lot
                  </h2>
                  <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                    {primaryLot ? `Bought ${formatMonthYear(primaryLot.purchasedAt)}` : 'No lots yet'}
                  </p>
                </div>

                {primaryLot ? (
                  <>
                    <div className="space-y-1">
                      <p
                        className="text-2xl font-semibold"
                        style={{
                          fontFamily: 'var(--font-mono)',
                          color: 'var(--color-ink-primary)',
                        }}
                      >
                        {primaryLot.lotCode}
                      </p>
                      <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                        {primaryLot.sectionName} · Block {primaryLot.blockCode} · {primaryLot.lotType}
                      </p>
                    </div>
                    <StatusBadge status={primaryLot.status} size="sm" />
                    <dl
                      className="space-y-2 border-t pt-3 text-body-s"
                      style={{ borderColor: 'var(--color-border-subtle)' }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <dt style={{ color: 'var(--color-ink-secondary)' }}>Size</dt>
                        <dd className="font-medium">{primaryLot.dimensions}</dd>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <dt style={{ color: 'var(--color-ink-secondary)' }}>Care</dt>
                        <dd className="font-medium text-right">Perpetual care included</dd>
                      </div>
                    </dl>
                  </>
                ) : (
                  <p className="text-body-s" style={{ color: 'var(--color-ink-secondary)' }}>
                    Explore available lots on the park map to reserve one.
                  </p>
                )}
              </div>

              {primaryLot && (
                <Link
                  to={`/home?slide=map&section=${encodeURIComponent(primaryLot.sectionId)}&block=${encodeURIComponent(primaryLot.blockCode)}&lot=${encodeURIComponent(primaryLot.lotId)}`}
                  className="inline-flex items-center gap-1 text-label-s font-semibold hover:underline"
                  style={{ color: 'var(--color-brand-primary)' }}
                >
                  <span>See it on the park map</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              )}
            </section>

            {/* Active Hold Request Card */}
            <section
              className="flex flex-col justify-between gap-4 rounded-[var(--radius-xl)] border p-6 md:col-span-2 lg:col-span-1"
              style={{
                backgroundColor: 'var(--color-surface-card)',
                borderColor: 'var(--color-border-subtle)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div className="space-y-3">
                <div>
                  <h2 className="text-heading-m" style={{ color: 'var(--color-ink-primary)' }}>
                    Hold request
                  </h2>
                  <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                    {activeHold
                      ? `Submitted ${formatDateLong(activeHold.submittedAt)}`
                      : 'No active holds'}
                  </p>
                </div>

                {activeHold ? (
                  <>
                    <p
                      className="text-mono-s font-semibold"
                      style={{ color: 'var(--color-ink-primary)' }}
                    >
                      {activeHold.id}
                    </p>
                    <InquiryStatusBadge status={activeHold.status} size="sm" />
                    <dl
                      className="space-y-2 border-t pt-3 text-body-s"
                      style={{ borderColor: 'var(--color-border-subtle)' }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <dt style={{ color: 'var(--color-ink-secondary)' }}>Lot</dt>
                        <dd className="text-mono-s font-medium">
                          {activeHold.lotCode} · {activeHold.sectionName}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <dt style={{ color: 'var(--color-ink-secondary)' }}>Price</dt>
                        <dd className="font-medium tabular-nums">{formatPhp(activeHold.price)}</dd>
                      </div>
                      {activeHold.expiresAt && (
                        <div className="flex items-center justify-between gap-2">
                          <dt style={{ color: 'var(--color-ink-secondary)' }}>Hold expires</dt>
                          <dd className="font-medium">{formatDateLong(activeHold.expiresAt)}</dd>
                        </div>
                      )}
                    </dl>
                  </>
                ) : (
                  <p className="text-body-s" style={{ color: 'var(--color-ink-secondary)' }}>
                    Active 7-day lot holds and inquiries will show up here.
                  </p>
                )}
              </div>

              <Link
                to="/account/holds"
                className="inline-flex items-center gap-1 text-label-s font-semibold hover:underline"
                style={{ color: 'var(--color-brand-primary)' }}
              >
                <span>View hold details</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </section>
          </div>

          {/* Bottom Row: Recent Receipts + Visiting Hours */}
          <div className="grid gap-5 lg:grid-cols-3">
            <section
              className="lg:col-span-2 rounded-[var(--radius-xl)] border p-6 space-y-4"
              style={{
                backgroundColor: 'var(--color-surface-card)',
                borderColor: 'var(--color-border-subtle)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div>
                <h2 className="text-heading-m" style={{ color: 'var(--color-ink-primary)' }}>
                  Recent receipts
                </h2>
                <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                  Official receipts for your installment payments
                </p>
              </div>

              {primaryPlanTotals && primaryPlanTotals.recentReceipts.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr
                        className="border-b text-overline"
                        style={{
                          borderColor: 'var(--color-border-subtle)',
                          color: 'var(--color-ink-secondary)',
                        }}
                      >
                        <th className="py-2 pr-4">OR No.</th>
                        <th className="py-2 pr-4">Date</th>
                        <th className="py-2 pr-4">Method</th>
                        <th className="py-2 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y" style={{ borderColor: 'var(--color-border-subtle)' }}>
                      {primaryPlanTotals.recentReceipts.slice(0, 3).map((rec) => (
                        <tr key={rec.number} className="text-body-s">
                          <td className="py-3 pr-4 text-mono-s font-semibold">
                            {rec.receiptNumber}
                          </td>
                          <td className="py-3 pr-4" style={{ color: 'var(--color-ink-secondary)' }}>
                            {formatDateLong(rec.paidAt ?? rec.dueDate)}
                          </td>
                          <td className="py-3 pr-4">{rec.method ?? 'Cash'}</td>
                          <td className="py-3 text-right font-semibold tabular-nums">
                            {formatPhp(rec.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <DataState
                  kind="empty"
                  title="No receipts yet"
                  description="Official receipts appear here once payments are recorded by the cashier."
                  className="py-4"
                />
              )}

              <Link
                to="/account/payments"
                className="inline-flex items-center gap-1 text-label-s font-semibold hover:underline"
                style={{ color: 'var(--color-brand-primary)' }}
              >
                <span>All receipts</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </section>

            <VisitingOfficeCard />
          </div>
        </>
      )}
    </div>
  )
}

function VisitingOfficeCard() {
  return (
    <section
      className="rounded-[var(--radius-xl)] border p-6 space-y-4"
      style={{
        backgroundColor: 'var(--color-surface-card)',
        borderColor: 'var(--color-border-subtle)',
        boxShadow: 'var(--shadow-card)',
      }}
    >
      <div>
        <h2 className="text-heading-m" style={{ color: 'var(--color-ink-primary)' }}>
          Visiting &amp; office hours
        </h2>
        <p className="flex items-center gap-1 mt-0.5 text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Brgy. Palakipak, Rosales, Pangasinan</span>
        </p>
      </div>

      <dl className="space-y-2.5 text-body-s">
        {[
          { label: 'Daily visiting', value: '7:00 AM – 6:00 PM' },
          { label: 'Admin office', value: 'Mon–Sat, 8:00 AM – 5:00 PM' },
          { label: 'Phone', value: '(075) 582-4190' },
          { label: 'Mobile', value: '+63 917 842 1904' },
          { label: 'Email', value: 'care@memorialhomezion.ph' },
        ].map((row) => (
          <div key={row.label} className="flex items-center justify-between gap-2">
            <dt style={{ color: 'var(--color-ink-secondary)' }}>{row.label}</dt>
            <dd className="font-medium text-right">{row.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
