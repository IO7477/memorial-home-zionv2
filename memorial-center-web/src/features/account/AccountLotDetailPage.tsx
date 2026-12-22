import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, ArrowRight, Download, FileText, MapPin } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { StatusBadge } from '../../components/StatusBadge'
import { Button } from '../../components/ui/Button'
import { DataState } from '../../components/ui/DataState'
import { useToast } from '../../components/ui/toastContext'
import { accountService } from '../../services/accountService'
import { useAuth } from '../auth/authContext'
import { formatDateLong, formatPhp } from './accountFormat'

function downloadTextFile(filename: string, contents: string) {
  const blob = new Blob([contents], { type: 'text/plain;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export function AccountLotDetailPage() {
  const { lotId = '' } = useParams()
  const { user } = useAuth()
  const { toast } = useToast()

  const detailQuery = useQuery({
    queryKey: ['account', 'lot', user?.id, lotId],
    queryFn: () => accountService.getOwnedLotById(lotId),
    enabled: user?.role === 'Customer' && Boolean(lotId),
  })

  if (detailQuery.isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-64 animate-pulse rounded-[var(--radius-md)] bg-[var(--color-surface-subtle)]" />
        <div className="h-64 animate-pulse rounded-[var(--radius-xl)] bg-[var(--color-surface-subtle)]/50" />
      </div>
    )
  }

  if (detailQuery.isError) {
    return (
      <DataState
        kind="error"
        title="Unable to load lot details."
        onAction={() => void detailQuery.refetch()}
      />
    )
  }

  const lot = detailQuery.data?.lot ?? null
  const plan = detailQuery.data?.plan ?? null
  const totals = detailQuery.data?.totals ?? null

  if (!lot) {
    return (
      <DataState
        kind="empty"
        title="Lot not found in your account"
        description="Return to My lots to view all lots registered in your name."
        actionSlot={
          <Link to="/account/lots">
            <Button>Back to My lots</Button>
          </Link>
        }
      />
    )
  }

  const mapHref = `/home?slide=map&section=${encodeURIComponent(lot.sectionId)}&block=${encodeURIComponent(lot.blockCode)}&lot=${encodeURIComponent(lot.lotId)}`

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-3">
            <h1
              className="text-display-l font-semibold"
              style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-ink-primary)' }}
            >
              {lot.lotCode}
            </h1>
            <StatusBadge status={lot.status} />
          </div>
          <p className="text-body-s" style={{ color: 'var(--color-ink-secondary)' }}>
            {lot.sectionName} · Block {lot.blockCode} · {lot.lotType} · Bought{' '}
            {formatDateLong(lot.purchasedAt)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link to="/account/lots">
            <Button
              kind="secondary"
              leftIcon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
            >
              My lots
            </Button>
          </Link>
          <Link to={mapHref}>
            <Button
              kind="primary"
              leftIcon={<MapPin className="h-4 w-4" aria-hidden="true" />}
            >
              See it on the park map
            </Button>
          </Link>
        </div>
      </header>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Location + Facts */}
        <div className="space-y-5 lg:col-span-2">
          <section
            className="rounded-[var(--radius-xl)] border p-6 space-y-3"
            style={{
              backgroundColor: 'var(--color-surface-card)',
              borderColor: 'var(--color-border-subtle)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <h2 className="text-heading-m" style={{ color: 'var(--color-ink-primary)' }}>
              Location
            </h2>
            <p className="text-body-s" style={{ color: 'var(--color-ink-secondary)' }}>
              {lot.directions}
            </p>
            <div
              className="flex items-center gap-2 rounded-[var(--radius-md)] border px-3.5 py-2.5 text-caption font-medium"
              style={{
                backgroundColor: 'var(--color-brand-accent-soft)',
                borderColor: 'var(--color-brand-accent)',
                color: 'var(--color-brand-accent-ink)',
              }}
            >
              <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Your lot is highlighted with a gold outline on the interactive map.</span>
            </div>
          </section>

          <section
            className="rounded-[var(--radius-xl)] border p-6 space-y-4"
            style={{
              backgroundColor: 'var(--color-surface-card)',
              borderColor: 'var(--color-border-subtle)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <h2 className="text-heading-m" style={{ color: 'var(--color-ink-primary)' }}>
              Lot facts
            </h2>
            <dl
              className="divide-y text-body-s"
              style={{ borderColor: 'var(--color-border-subtle)' }}
            >
              {[
                { label: 'Lot code', value: lot.lotCode, mono: true },
                { label: 'Section', value: lot.sectionName },
                { label: 'Type', value: `${lot.lotType} · ${lot.tier}` },
                { label: 'Size', value: lot.dimensions },
                { label: 'Includes', value: lot.careSummary },
                {
                  label: 'Status',
                  value: plan ? `${lot.status} · on installment` : lot.status,
                },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-4 py-3">
                  <dt style={{ color: 'var(--color-ink-secondary)' }}>{row.label}</dt>
                  <dd className={row.mono ? 'text-mono-s font-semibold' : 'font-medium text-right'}>
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        </div>

        {/* Payment Plan & Documents */}
        <div className="space-y-5">
          {plan && totals && (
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
                  Payment plan
                </h2>
                <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                  {plan.termMonths}-month installment
                </p>
              </div>

              <div>
                <p
                  className="text-[26px] leading-8 font-medium tabular-nums"
                  style={{
                    fontFamily: 'var(--font-display)',
                    color: 'var(--color-brand-primary)',
                  }}
                >
                  {formatPhp(totals.balance)}
                </p>
                <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                  Balance remaining · {formatPhp(totals.paidAmount)} paid of{' '}
                  {formatPhp(plan.totalPrice)}
                </p>
              </div>

              <dl className="space-y-2 border-t pt-3 text-body-s" style={{ borderColor: 'var(--color-border-subtle)' }}>
                <div className="flex justify-between gap-2">
                  <dt style={{ color: 'var(--color-ink-secondary)' }}>Down payment</dt>
                  <dd className="font-medium">{formatPhp(plan.downPayment)} · paid</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt style={{ color: 'var(--color-ink-secondary)' }}>Monthly</dt>
                  <dd className="font-medium">{formatPhp(plan.monthlyAmount)}</dd>
                </div>
                {totals.nextInstallment && (
                  <div className="flex justify-between gap-2">
                    <dt style={{ color: 'var(--color-ink-secondary)' }}>Next due</dt>
                    <dd className="font-medium">
                      {formatDateLong(totals.nextInstallment.dueDate)}
                    </dd>
                  </div>
                )}
                {totals.finalDueDate && (
                  <div className="flex justify-between gap-2">
                    <dt style={{ color: 'var(--color-ink-secondary)' }}>Final payment</dt>
                    <dd className="font-medium">{formatDateLong(totals.finalDueDate)}</dd>
                  </div>
                )}
              </dl>

              <Link
                to="/account/payments"
                className="inline-flex items-center gap-1 text-label-s font-semibold hover:underline"
                style={{ color: 'var(--color-brand-primary)' }}
              >
                <span>Full schedule</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </section>
          )}

          <section
            className="rounded-[var(--radius-xl)] border p-6 space-y-3"
            style={{
              backgroundColor: 'var(--color-surface-card)',
              borderColor: 'var(--color-border-subtle)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <h2 className="text-heading-m" style={{ color: 'var(--color-ink-primary)' }}>
              Documents
            </h2>

            <ul className="space-y-2.5">
              <li
                className="flex items-center justify-between gap-2 rounded-[var(--radius-md)] border p-3"
                style={{ borderColor: 'var(--color-border-subtle)' }}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileText className="h-4 w-4 shrink-0" style={{ color: 'var(--color-brand-primary)' }} />
                  <div className="min-w-0">
                    <p className="truncate text-label-s font-semibold">Contract to Sell</p>
                    <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                      Signed {formatDateLong(lot.purchasedAt)}
                    </p>
                  </div>
                </div>
                <Button
                  kind="secondary"
                  size="sm"
                  leftIcon={<Download className="h-3.5 w-3.5" aria-hidden="true" />}
                  onClick={() => {
                    downloadTextFile(
                      `contract-${lot.lotCode}.txt`,
                      `Mt. Zion Memorial Park — Contract Summary\nLot: ${lot.lotCode}\nSection: ${lot.sectionName}\nPurchased: ${lot.purchasedAt}\n`,
                    )
                    toast({ type: 'success', title: 'Document downloaded' })
                  }}
                >
                  Download
                </Button>
              </li>

              <li
                className="flex items-center justify-between gap-2 rounded-[var(--radius-md)] border p-3"
                style={{ borderColor: 'var(--color-border-subtle)' }}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileText className="h-4 w-4 shrink-0" style={{ color: 'var(--color-brand-primary)' }} />
                  <div className="min-w-0">
                    <p className="truncate text-label-s font-semibold">Official receipts</p>
                    <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                      {totals ? `${totals.paidCount} receipts` : 'Available at office'}
                    </p>
                  </div>
                </div>
                <Link to="/account/payments">
                  <Button kind="secondary" size="sm">
                    View
                  </Button>
                </Link>
              </li>

              <li
                className="rounded-[var(--radius-md)] border p-3"
                style={{
                  borderColor: 'var(--color-border-subtle)',
                  backgroundColor: 'var(--color-surface-canvas)',
                }}
              >
                <p className="text-label-s font-semibold">Certificate of Ownership</p>
                <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                  {totals && totals.balance > 0
                    ? 'Issued once fully paid'
                    : 'Ready for pickup at the Admin Office'}
                </p>
              </li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  )
}
