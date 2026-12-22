import { useQuery } from '@tanstack/react-query'
import { createColumnHelper } from '@tanstack/react-table'
import { CreditCard, Download, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { DataTable } from '../../components/DataTable'
import type { StaffTableFeatures } from '../../components/dataTableConfig'
import { Button } from '../../components/ui/Button'
import { DataState } from '../../components/ui/DataState'
import { FilterSelect } from '../../components/ui/FilterSelect'
import { useToast } from '../../components/ui/toastContext'
import { inquiryService } from '../../services/inquiryService'
import { lotService } from '../../services/lotService'
import { paymentService } from '../../services/paymentService'
import {
  PAYMENT_METHODS,
  type Inquiry,
  type Lot,
  type PaymentMethod,
  type PaymentRecord,
} from '../../types/schemas'
import { useAuth } from '../auth/authContext'
import { RecordPaymentDialog } from './payments/RecordPaymentDialog'
import { nextReceiptNumber } from './payments/receipts'
import { formatPhp } from '../map/mapConfig'

const columnHelper = createColumnHelper<StaffTableFeatures, PaymentRecord>()
const EMPTY_INQUIRIES: Inquiry[] = []
const EMPTY_LOTS: Lot[] = []
const EMPTY_PAYMENTS: PaymentRecord[] = []

function exportPaymentsCsv(rows: PaymentRecord[]) {
  const header = ['Date', 'Receipt #', 'Lot Code', 'Amount (PHP)', 'Method', 'Recorded By']
  const dataRows = rows.map((p) => [
    p.createdAt,
    p.receiptNumber,
    p.lotCode,
    p.amount.toFixed(2),
    p.method,
    p.recordedBy,
  ])
  const csv = [header, ...dataRows]
    .map((line) => line.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(','))
    .join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'mt-zion-payments.csv'
  link.click()
  URL.revokeObjectURL(url)
}

export function PaymentsPage() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [selectedInquiry, setSelectedInquiry] = useState<Inquiry | null>(null)
  const [methodFilter, setMethodFilter] = useState<'All' | PaymentMethod>('All')
  const [periodFilter, setPeriodFilter] = useState<'All' | 'Month'>('Month')
  const [referenceDate] = useState(() => new Date())

  const inquiriesQuery = useQuery({
    queryKey: ['inquiries'],
    queryFn: () => inquiryService.getAll(),
  })

  const lotsQuery = useQuery({
    queryKey: ['lots'],
    queryFn: () => lotService.getAll(),
  })

  const paymentsQuery = useQuery({
    queryKey: ['payments'],
    queryFn: () => paymentService.getAll(),
  })

  const inquiries = inquiriesQuery.data ?? EMPTY_INQUIRIES
  const lots = lotsQuery.data ?? EMPTY_LOTS
  const payments = paymentsQuery.data ?? EMPTY_PAYMENTS

  const lotsById = useMemo(() => {
    const map = new Map<string, Lot>()
    for (const lot of lots) map.set(lot.id, lot)
    return map
  }, [lots])

  const awaitingPayment = useMemo(
    () =>
      inquiries
        .filter((inq) => inq.status === 'Approved - Awaiting Payment')
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [inquiries],
  )

  const filteredPayments = useMemo(() => {
    const now = referenceDate
    return [...payments]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .filter((p) => methodFilter === 'All' || p.method === methodFilter)
      .filter((p) => {
        if (periodFilter === 'All') return true
        const d = new Date(p.createdAt)
        return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()
      })
  }, [payments, methodFilter, periodFilter, referenceDate])

  const receiptNumber = useMemo(() => nextReceiptNumber(payments), [payments])

  const columns = useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor('createdAt', {
          header: 'Date',
          cell: (info) => (
            <span className="text-caption whitespace-nowrap" style={{ color: 'var(--color-ink-secondary)' }}>
              {new Date(info.getValue()).toLocaleDateString('en-PH', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
            </span>
          ),
        }),
        columnHelper.accessor((row) => `${row.customerName ?? ''} ${row.receiptNumber}`, {
          id: 'customer',
          header: 'Customer',
          cell: (info) => {
            const row = info.row.original
            return (
              <div className="min-w-0">
                <p className="text-body-s font-medium" style={{ color: 'var(--color-ink-primary)' }}>
                  {row.customerName ?? 'Walk-in payer'}
                </p>
                <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                  <span className="text-mono-s">{row.receiptNumber}</span>
                  {row.purpose ? ` · ${row.purpose}` : ''}
                </p>
              </div>
            )
          },
        }),
        columnHelper.accessor('lotCode', {
          header: 'Lot Code',
          cell: (info) => (
            <span className="text-mono-s font-semibold" style={{ color: 'var(--color-brand-primary)' }}>
              {info.getValue()}
            </span>
          ),
        }),
        columnHelper.accessor('amount', {
          header: 'Amount',
          cell: (info) => (
            <span className="text-body-s font-semibold tabular-nums">
              {formatPhp(info.getValue())}
            </span>
          ),
        }),
        columnHelper.accessor('method', {
          header: 'Method',
          cell: (info) => <span className="text-body-s">{info.getValue()}</span>,
        }),
        columnHelper.accessor('recordedBy', {
          header: 'Recorded By',
          cell: (info) => <span className="text-body-s">{info.getValue()}</span>,
        }),
      ]),
    [],
  )

  const hasError = inquiriesQuery.isError || lotsQuery.isError || paymentsQuery.isError

  function handleRetryAll() {
    void inquiriesQuery.refetch()
    void lotsQuery.refetch()
    void paymentsQuery.refetch()
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-display-l" style={{ color: 'var(--color-ink-primary)' }}>
            Payments
          </h1>
          <p className="text-body-s" style={{ color: 'var(--color-ink-secondary)' }}>
            Official receipts recorded at the park office
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            kind="secondary"
            disabled={filteredPayments.length === 0}
            leftIcon={<Download className="h-4 w-4" aria-hidden="true" />}
            onClick={() => {
              exportPaymentsCsv(filteredPayments)
              toast({ type: 'success', title: 'Exported mt-zion-payments.csv' })
            }}
          >
            Export
          </Button>

          <Button
            kind="primary"
            leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
            onClick={() => {
              if (awaitingPayment.length > 0) {
                setSelectedInquiry(awaitingPayment[0])
              } else {
                toast({
                  type: 'info',
                  title: 'No approved holds waiting',
                  description: 'Approve a hold in Inquiry Queue before recording a payment.',
                })
              }
            }}
          >
            Record Payment
          </Button>
        </div>
      </header>

      {hasError && (
        <div
          className="rounded-[var(--radius-xl)] border"
          style={{
            backgroundColor: 'var(--color-surface-card)',
            borderColor: 'var(--color-border-subtle)',
          }}
        >
          <DataState
            kind="error"
            title="Unable to load payment records."
            description="Check your connection, then try again."
            actionLabel="Retry"
            onAction={handleRetryAll}
          />
        </div>
      )}

      {/* Awaiting Payment */}
      {!hasError && (
        <section aria-labelledby="awaiting-payment-heading" className="space-y-3">
          <h2
            id="awaiting-payment-heading"
            className="text-heading-m"
            style={{ color: 'var(--color-ink-primary)' }}
          >
            Awaiting Payment ({awaitingPayment.length})
          </h2>

          {inquiriesQuery.isLoading ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2].map((idx) => (
                <div
                  key={idx}
                  className="h-28 animate-pulse rounded-[var(--radius-xl)] border bg-[var(--color-surface-subtle)]/50"
                  style={{ borderColor: 'var(--color-border-subtle)' }}
                />
              ))}
            </div>
          ) : awaitingPayment.length === 0 ? (
            <div
              className="rounded-[var(--radius-xl)] border p-6 text-center text-body-s"
              style={{
                backgroundColor: 'var(--color-surface-card)',
                borderColor: 'var(--color-border-subtle)',
                color: 'var(--color-ink-secondary)',
              }}
            >
              No approved holds are currently awaiting payment.
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {awaitingPayment.map((inq) => {
                const linkedLot = lotsById.get(inq.lotId)
                const price = linkedLot?.price ?? 95000

                return (
                  <div
                    key={inq.id}
                    className="flex flex-col justify-between gap-4 rounded-[var(--radius-xl)] border p-4"
                    style={{
                      backgroundColor: 'var(--color-surface-card)',
                      borderColor: 'var(--color-border-subtle)',
                      boxShadow: 'var(--shadow-card)',
                    }}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="rounded-[var(--radius-sm)] px-2 py-0.5 text-mono-s font-semibold"
                          style={{
                            backgroundColor: 'var(--color-surface-subtle)',
                            color: 'var(--color-brand-primary)',
                          }}
                        >
                          {inq.lotCode}
                        </span>
                        <span className="text-label-m font-semibold tabular-nums">
                          {formatPhp(price)}
                        </span>
                      </div>
                      <p className="mt-2.5 text-label-m font-semibold">{inq.customerName}</p>
                      <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                        {inq.customerEmail} · {inq.customerPhone}
                      </p>
                    </div>

                    <Button
                      fullWidth
                      size="sm"
                      leftIcon={<CreditCard className="h-3.5 w-3.5" aria-hidden="true" />}
                      onClick={() => setSelectedInquiry(inq)}
                    >
                      Record Payment
                    </Button>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      )}

      {/* Recorded Payments History */}
      {!hasError && (
        <section aria-labelledby="payment-history-heading" className="space-y-3">
          <h2
            id="payment-history-heading"
            className="text-heading-m"
            style={{ color: 'var(--color-ink-primary)' }}
          >
            Recorded Payments History
          </h2>

          <DataTable
            mobileTitleColumn="customer"
            data={filteredPayments}
            columns={columns}
            isLoading={paymentsQuery.isLoading}
            searchPlaceholder="Search customer, lot or OR no."
            emptyMessage="Payments you record from approved holds and installments will appear here."
            hasExternalFilters={methodFilter !== 'All' || periodFilter !== 'All'}
            onClearFilters={() => {
              setMethodFilter('All')
              setPeriodFilter('All')
            }}
            filterSlot={
              <>
              <FilterSelect
                aria-label="Filter payments by method"
                value={methodFilter}
                isActive={methodFilter !== 'All'}
                onChange={(e) => setMethodFilter(e.target.value as 'All' | PaymentMethod)}
                options={[
                  { value: 'All', label: 'All Methods' },
                  ...PAYMENT_METHODS.map((m) => ({ value: m, label: m })),
                ]}
              />
              <FilterSelect
                aria-label="Filter payments by period"
                value={periodFilter}
                isActive={periodFilter !== 'All'}
                onChange={(e) => setPeriodFilter(e.target.value as 'All' | 'Month')}
                options={[
                  { value: 'Month', label: 'This month' },
                  { value: 'All', label: 'All time' },
                ]}
              />
              </>
            }
          />
        </section>
      )}

      <RecordPaymentDialog
        target={
          selectedInquiry
            ? {
                kind: 'hold',
                inquiryId: selectedInquiry.id,
                lotId: selectedInquiry.lotId,
                lotCode: selectedInquiry.lotCode,
                customerName: selectedInquiry.customerName,
                lotPrice: lotsById.get(selectedInquiry.lotId)?.price ?? 95000,
              }
            : null
        }
        defaultReceiptNumber={receiptNumber}
        recordedBy={user?.name ?? 'Cashier'}
        onClose={() => setSelectedInquiry(null)}
      />
    </div>
  )
}
