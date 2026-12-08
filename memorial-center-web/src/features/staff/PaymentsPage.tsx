import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createColumnHelper } from '@tanstack/react-table'
import { CreditCard, Loader2, Receipt, RefreshCw } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { DataTable } from '../../components/DataTable'
import type { StaffTableFeatures } from '../../components/dataTableConfig'
import { StaffModal } from '../../components/StaffModal'
import { StaffToastBanner } from '../../components/StaffToastBanner'
import { inquiryService } from '../../services/inquiryService'
import { lotService } from '../../services/lotService'
import { paymentService } from '../../services/paymentService'
import {
  PAYMENT_METHODS,
  RecordPaymentFormSchema,
  type Inquiry,
  type Lot,
  type PaymentRecord,
  type RecordPaymentFormValues,
} from '../../types/schemas'
import { useAuth } from '../auth/authContext'
import { formatPhp } from '../map/mapConfig'

const columnHelper = createColumnHelper<StaffTableFeatures, PaymentRecord>()
const EMPTY_INQUIRIES: Inquiry[] = []
const EMPTY_LOTS: Lot[] = []
const EMPTY_PAYMENTS: PaymentRecord[] = []

interface RecordPaymentModalFormProps {
  inquiry: Inquiry
  lotPrice: number
  defaultReceiptNumber: string
  recordedBy: string
  onRecorded: (payment: PaymentRecord) => void
  onCancel: () => void
}

function RecordPaymentModalForm({
  inquiry,
  lotPrice,
  defaultReceiptNumber,
  recordedBy,
  onRecorded,
  onCancel,
}: RecordPaymentModalFormProps) {
  const queryClient = useQueryClient()

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RecordPaymentFormValues>({
    resolver: zodResolver(RecordPaymentFormSchema),
    defaultValues: {
      amount: lotPrice,
      method: 'Cash',
      receiptNumber: defaultReceiptNumber,
    },
  })

  const recordMutation = useMutation({
    mutationFn: (values: RecordPaymentFormValues) =>
      paymentService.recordPayment({
        inquiryId: inquiry.id,
        lotId: inquiry.lotId,
        lotCode: inquiry.lotCode,
        amount: values.amount,
        method: values.method,
        receiptNumber: values.receiptNumber,
        recordedBy,
      }),
    onSuccess: async (created) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['payments'] }),
        queryClient.invalidateQueries({ queryKey: ['inquiries'] }),
        queryClient.invalidateQueries({ queryKey: ['lots'] }),
      ])
      onRecorded(created)
    },
  })

  return (
    <form
      onSubmit={(e) => void handleSubmit((values) => recordMutation.mutate(values))(e)}
      className="space-y-4"
      noValidate
    >
      <div
        className="rounded-xl border p-3.5 text-xs space-y-1"
        style={{
          backgroundColor: 'var(--color-surface-subtle)',
          borderColor: 'var(--color-border-subtle)',
        }}
      >
        <div className="flex items-center justify-between">
          <span style={{ color: 'var(--color-ink-secondary)' }}>Customer</span>
          <span className="font-semibold">{inquiry.customerName}</span>
        </div>
        <div className="flex items-center justify-between">
          <span style={{ color: 'var(--color-ink-secondary)' }}>Lot Code</span>
          <span className="font-semibold" style={{ fontFamily: 'var(--font-mono)' }}>
            {inquiry.lotCode}
          </span>
        </div>
      </div>

      <div>
        <label
          htmlFor="pay-amount"
          className="block text-xs font-medium mb-1"
          style={{ color: 'var(--color-ink-primary)' }}
        >
          Amount (PHP)
        </label>
        <input
          id="pay-amount"
          type="number"
          step={100}
          min={1}
          {...register('amount', { valueAsNumber: true })}
          className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
          style={{
            fontFamily: 'var(--font-mono)',
            backgroundColor: 'var(--color-surface-canvas)',
            borderColor: errors.amount
              ? 'var(--color-status-maintenance)'
              : 'var(--color-border-subtle)',
          }}
        />
        {errors.amount && (
          <p className="mt-1 text-xs" style={{ color: 'var(--color-status-maintenance)' }}>
            {errors.amount.message}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="pay-method"
            className="block text-xs font-medium mb-1"
            style={{ color: 'var(--color-ink-primary)' }}
          >
            Payment Method
          </label>
          <select
            id="pay-method"
            {...register('method')}
            className="w-full rounded-lg border px-3 py-2 text-sm outline-none cursor-pointer"
            style={{
              backgroundColor: 'var(--color-surface-canvas)',
              borderColor: 'var(--color-border-subtle)',
            }}
          >
            {PAYMENT_METHODS.map((method) => (
              <option key={method} value={method}>
                {method}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="pay-receipt"
            className="block text-xs font-medium mb-1"
            style={{ color: 'var(--color-ink-primary)' }}
          >
            Receipt Number
          </label>
          <input
            id="pay-receipt"
            type="text"
            {...register('receiptNumber')}
            className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
            style={{
              fontFamily: 'var(--font-mono)',
              backgroundColor: 'var(--color-surface-canvas)',
              borderColor: errors.receiptNumber
                ? 'var(--color-status-maintenance)'
                : 'var(--color-border-subtle)',
            }}
          />
          {errors.receiptNumber && (
            <p className="mt-1 text-xs" style={{ color: 'var(--color-status-maintenance)' }}>
              {errors.receiptNumber.message}
            </p>
          )}
        </div>
      </div>

      {recordMutation.isError && (
        <p
          role="alert"
          className="rounded-lg border px-3 py-2 text-xs"
          style={{
            backgroundColor: '#FBECEB',
            borderColor: '#E9B9B5',
            color: 'var(--color-status-maintenance)',
          }}
        >
          Failed to record payment. Please try again.
        </p>
      )}

      <div className="flex items-center justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl border px-4 py-2 text-xs font-semibold cursor-pointer"
          style={{
            backgroundColor: 'var(--color-surface-card)',
            borderColor: 'var(--color-border-subtle)',
            color: 'var(--color-ink-secondary)',
          }}
        >
          Cancel
        </button>

        <button
          type="submit"
          disabled={recordMutation.isPending}
          className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
          style={{ backgroundColor: 'var(--color-brand-primary)' }}
        >
          {recordMutation.isPending ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              <span>Recording…</span>
            </>
          ) : (
            <>
              <Receipt className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Confirm Payment</span>
            </>
          )}
        </button>
      </div>
    </form>
  )
}

export function PaymentsPage() {
  const { user } = useAuth()
  const [selectedInquiry, setSelectedInquiry] = useState<Inquiry | null>(null)
  const [toastMessage, setToastMessage] = useState<string | null>(null)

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
    for (const lot of lots) {
      map.set(lot.id, lot)
    }
    return map
  }, [lots])

  const awaitingPayment = useMemo(
    () =>
      inquiries
        .filter((inq) => inq.status === 'Approved - Awaiting Payment')
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [inquiries],
  )

  const sortedPayments = useMemo(
    () => [...payments].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [payments],
  )

  const nextReceiptNumber = `MHZ-2026-${String(payments.length + 1).padStart(4, '0')}`

  const columns = useMemo(
    () =>
      columnHelper.columns([
      columnHelper.accessor('receiptNumber', {
        header: 'Receipt #',
        cell: (info) => (
          <span
            className="rounded px-2 py-0.5 text-xs font-semibold"
            style={{
              fontFamily: 'var(--font-mono)',
              backgroundColor: 'var(--color-brand-accent-soft)',
              color: 'var(--color-ink-primary)',
            }}
          >
            {info.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor('lotCode', {
        header: 'Lot Code',
        cell: (info) => (
          <span
            className="text-xs font-semibold"
            style={{
              fontFamily: 'var(--font-mono)',
              color: 'var(--color-brand-primary)',
            }}
          >
            {info.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor('amount', {
        header: 'Amount',
        cell: (info) => (
          <span className="font-semibold tabular-nums" style={{ fontFamily: 'var(--font-mono)' }}>
            {formatPhp(info.getValue())}
          </span>
        ),
      }),
      columnHelper.accessor('method', {
        header: 'Method',
        cell: (info) => <span className="text-xs">{info.getValue()}</span>,
      }),
      columnHelper.accessor('recordedBy', {
        header: 'Recorded By',
        cell: (info) => <span className="text-xs">{info.getValue()}</span>,
      }),
      columnHelper.accessor('createdAt', {
        header: 'Date',
        cell: (info) => (
          <span className="text-xs whitespace-nowrap" style={{ color: 'var(--color-ink-secondary)' }}>
            {new Date(info.getValue()).toLocaleDateString('en-PH')}
          </span>
        ),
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
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span
            className="text-xs font-medium uppercase tracking-[0.14em]"
            style={{ color: 'var(--color-brand-primary)' }}
          >
            Cashier & Billing
          </span>
          <h1
            className="mt-1 text-2xl font-medium"
            style={{
              fontFamily: 'var(--font-display)',
              color: 'var(--color-ink-primary)',
            }}
          >
            Payments & Receipts
          </h1>
          <p className="mt-0.5 text-sm" style={{ color: 'var(--color-ink-secondary)' }}>
            Settle approved lot holds to mark lots as Sold and review recorded payment receipts.
          </p>
        </div>

        <StaffToastBanner message={toastMessage} onDismiss={() => setToastMessage(null)} />
      </header>

      {hasError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4"
          style={{
            backgroundColor: '#FBECEB',
            borderColor: '#E9B9B5',
            color: 'var(--color-status-maintenance)',
          }}
        >
          <span className="text-sm font-medium">Unable to load payment records.</span>
          <button
            type="button"
            onClick={handleRetryAll}
            className="inline-flex items-center gap-1.5 rounded-lg border bg-white px-3 py-1.5 text-xs font-semibold cursor-pointer"
            style={{
              borderColor: '#E9B9B5',
              color: 'var(--color-status-maintenance)',
            }}
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Awaiting Payment */}
      <section aria-labelledby="awaiting-payment-heading" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2
            id="awaiting-payment-heading"
            className="text-base font-semibold"
            style={{ color: 'var(--color-ink-primary)' }}
          >
            Awaiting Payment ({awaitingPayment.length})
          </h2>
        </div>

        {inquiriesQuery.isLoading ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2].map((idx) => (
              <div
                key={idx}
                className="h-28 animate-pulse rounded-xl border p-4"
                style={{
                  backgroundColor: 'var(--color-surface-card)',
                  borderColor: 'var(--color-border-subtle)',
                }}
              />
            ))}
          </div>
        ) : awaitingPayment.length === 0 ? (
          <div
            className="rounded-xl border p-6 text-center text-xs sm:text-sm"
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
                  className="flex flex-col justify-between rounded-xl border p-4 shadow-xs"
                  style={{
                    backgroundColor: 'var(--color-surface-card)',
                    borderColor: 'var(--color-border-subtle)',
                  }}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="rounded px-2 py-0.5 text-xs font-semibold"
                        style={{
                          fontFamily: 'var(--font-mono)',
                          backgroundColor: 'var(--color-surface-subtle)',
                          color: 'var(--color-brand-primary)',
                        }}
                      >
                        {inq.lotCode}
                      </span>
                      <span
                        className="text-sm font-semibold tabular-nums"
                        style={{ fontFamily: 'var(--font-mono)' }}
                      >
                        {formatPhp(price)}
                      </span>
                    </div>

                    <p className="mt-2.5 text-sm font-semibold">{inq.customerName}</p>
                    <p className="text-xs" style={{ color: 'var(--color-ink-secondary)' }}>
                      {inq.customerEmail} · {inq.customerPhone}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedInquiry(inq)}
                    className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
                    style={{ backgroundColor: 'var(--color-brand-primary)' }}
                  >
                    <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Record Payment</span>
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* Recorded Payments History */}
      <section aria-labelledby="payment-history-heading" className="space-y-3">
        <h2
          id="payment-history-heading"
          className="text-base font-semibold"
          style={{ color: 'var(--color-ink-primary)' }}
        >
          Recorded Payments History
        </h2>

        <DataTable
          data={sortedPayments}
          columns={columns}
          isLoading={paymentsQuery.isLoading}
          searchPlaceholder="Search receipt #, lot code, or cashier…"
          emptyMessage="No payments have been recorded yet."
        />
      </section>

      <StaffModal
        open={Boolean(selectedInquiry)}
        title="Record Lot Payment"
        subtitle="Logs receipt, marks inquiry Completed, and updates lot status to Sold."
        onClose={() => setSelectedInquiry(null)}
      >
        {selectedInquiry && (
          <RecordPaymentModalForm
            key={selectedInquiry.id}
            inquiry={selectedInquiry}
            lotPrice={lotsById.get(selectedInquiry.lotId)?.price ?? 95000}
            defaultReceiptNumber={nextReceiptNumber}
            recordedBy={user?.name ?? 'Cashier'}
            onCancel={() => setSelectedInquiry(null)}
            onRecorded={(payment) => {
              setSelectedInquiry(null)
              setToastMessage(
                `Recorded ${formatPhp(payment.amount)} (${payment.receiptNumber}) — ${payment.lotCode} is now Sold.`,
              )
            }}
          />
        )}
      </StaffModal>
    </div>
  )
}
