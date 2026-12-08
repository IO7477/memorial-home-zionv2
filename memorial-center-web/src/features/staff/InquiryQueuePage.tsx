import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createColumnHelper } from '@tanstack/react-table'
import { Check, Loader2, RefreshCw, Undo2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { DataTable } from '../../components/DataTable'
import type { StaffTableFeatures } from '../../components/dataTableConfig'
import { StaffToastBanner } from '../../components/StaffToastBanner'
import { inquiryService } from '../../services/inquiryService'
import { INQUIRY_STATUSES, type Inquiry, type InquiryStatus } from '../../types/schemas'

const columnHelper = createColumnHelper<StaffTableFeatures, Inquiry>()
const EMPTY_INQUIRIES: Inquiry[] = []

function getInquiryStatusStyle(status: InquiryStatus) {
  switch (status) {
    case 'Pending':
      return { color: '#C9821E', bg: '#FDF3E3', border: '#F0CFA0' }
    case 'Approved - Awaiting Payment':
      return { color: '#3B6B9B', bg: '#EAF1F8', border: '#B6CEE5' }
    case 'Completed':
      return { color: '#2E7D5B', bg: '#E8F4EE', border: '#B8DEC9' }
    case 'Released':
      return { color: '#64748B', bg: '#EEF2F6', border: '#CBD5E1' }
  }
}

export function InquiryQueuePage() {
  const queryClient = useQueryClient()
  const [statusFilter, setStatusFilter] = useState<'All' | InquiryStatus>('All')
  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const [pendingActionId, setPendingActionId] = useState<string | null>(null)

  const {
    data: inquiries = EMPTY_INQUIRIES,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['inquiries'],
    queryFn: () => inquiryService.getAll(),
  })

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: InquiryStatus }) =>
      inquiryService.updateStatus(id, status),
    onMutate: ({ id }) => {
      setPendingActionId(id)
    },
    onSuccess: async (updated) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['inquiries'] }),
        queryClient.invalidateQueries({ queryKey: ['lots'] }),
      ])
      setToastMessage(
        updated.status === 'Approved - Awaiting Payment'
          ? `Approved ${updated.lotCode} — moved to Awaiting Payment.`
          : `Released ${updated.lotCode} — lot returned to Available.`,
      )
    },
    onSettled: () => {
      setPendingActionId(null)
    },
  })

  const filteredInquiries = useMemo(() => {
    const sorted = [...inquiries].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    if (statusFilter === 'All') return sorted
    return sorted.filter((item) => item.status === statusFilter)
  }, [inquiries, statusFilter])

  const columns = useMemo(
    () =>
      columnHelper.columns([
      columnHelper.accessor('lotCode', {
        header: 'Lot Code',
        cell: (info) => (
          <span
            className="rounded px-2 py-0.5 text-xs font-semibold"
            style={{
              fontFamily: 'var(--font-mono)',
              backgroundColor: 'var(--color-surface-subtle)',
              color: 'var(--color-brand-primary)',
            }}
          >
            {info.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor('customerName', {
        header: 'Customer',
        cell: (info) => {
          const row = info.row.original
          return (
            <div className="min-w-[160px]">
              <p className="font-semibold text-xs sm:text-sm">{row.customerName}</p>
              <p className="text-[11px]" style={{ color: 'var(--color-ink-secondary)' }}>
                {row.customerEmail}
              </p>
              <p className="text-[11px]" style={{ color: 'var(--color-ink-secondary)' }}>
                {row.customerPhone}
              </p>
            </div>
          )
        },
      }),
      columnHelper.accessor('type', {
        header: 'Type',
        cell: (info) => <span className="text-xs font-medium whitespace-nowrap">{info.getValue()}</span>,
      }),
      columnHelper.accessor('status', {
        header: 'Status',
        cell: (info) => {
          const status = info.getValue()
          const style = getInquiryStatusStyle(status)
          return (
            <span
              className="inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap"
              style={{
                color: style.color,
                backgroundColor: style.bg,
                borderColor: style.border,
              }}
            >
              {status}
            </span>
          )
        },
      }),
      columnHelper.accessor('notes', {
        header: 'Notes',
        enableSorting: false,
        cell: (info) => (
          <p
            className="max-w-[220px] text-xs line-clamp-2"
            style={{ color: 'var(--color-ink-secondary)' }}
            title={info.getValue()}
          >
            {info.getValue() || '—'}
          </p>
        ),
      }),
      columnHelper.accessor('createdAt', {
        header: 'Created',
        cell: (info) => (
          <span className="text-xs whitespace-nowrap" style={{ color: 'var(--color-ink-secondary)' }}>
            {new Date(info.getValue()).toLocaleDateString('en-PH')}
          </span>
        ),
      }),
      columnHelper.display({
        id: 'actions',
        header: 'Actions',
        cell: (info) => {
          const row = info.row.original
          if (row.status !== 'Pending') {
            return (
              <span className="text-[11px]" style={{ color: 'var(--color-ink-secondary)' }}>
                No pending action
              </span>
            )
          }

          const isBusy = statusMutation.isPending && pendingActionId === row.id

          return (
            <div className="flex items-center gap-1.5 whitespace-nowrap">
              <button
                type="button"
                disabled={statusMutation.isPending}
                onClick={() =>
                  statusMutation.mutate({
                    id: row.id,
                    status: 'Approved - Awaiting Payment',
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold text-white cursor-pointer disabled:opacity-55"
                style={{ backgroundColor: 'var(--color-brand-primary)' }}
              >
                {isBusy ? (
                  <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                ) : (
                  <Check className="h-3 w-3" aria-hidden="true" />
                )}
                <span>Approve Hold</span>
              </button>

              <button
                type="button"
                disabled={statusMutation.isPending}
                onClick={() =>
                  statusMutation.mutate({
                    id: row.id,
                    status: 'Released',
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium cursor-pointer disabled:opacity-55"
                style={{
                  backgroundColor: 'var(--color-surface-card)',
                  borderColor: 'var(--color-border-subtle)',
                  color: 'var(--color-ink-secondary)',
                }}
              >
                <Undo2 className="h-3 w-3" aria-hidden="true" />
                <span>Release Hold</span>
              </button>
            </div>
          )
        },
      }),
    ]),
    [pendingActionId, statusMutation],
  )

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span
            className="text-xs font-medium uppercase tracking-[0.14em]"
            style={{ color: 'var(--color-brand-primary)' }}
          >
            Staff Operations
          </span>
          <h1
            className="mt-1 text-2xl font-medium"
            style={{
              fontFamily: 'var(--font-display)',
              color: 'var(--color-ink-primary)',
            }}
          >
            Inquiry & Hold Queue
          </h1>
          <p className="mt-0.5 text-sm" style={{ color: 'var(--color-ink-secondary)' }}>
            Approve customer hold requests for cashier payment or release expired holds back to
            Available.
          </p>
        </div>

        <StaffToastBanner message={toastMessage} onDismiss={() => setToastMessage(null)} />
      </header>

      {isError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4"
          style={{
            backgroundColor: '#FBECEB',
            borderColor: '#E9B9B5',
            color: 'var(--color-status-maintenance)',
          }}
        >
          <span className="text-sm font-medium">Unable to load inquiry queue.</span>
          <button
            type="button"
            onClick={() => void refetch()}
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

      {statusMutation.isError && (
        <div
          role="alert"
          className="rounded-xl border px-4 py-3 text-xs font-medium"
          style={{
            backgroundColor: '#FBECEB',
            borderColor: '#E9B9B5',
            color: 'var(--color-status-maintenance)',
          }}
        >
          Failed to update inquiry status. Please try again.
        </div>
      )}

      <DataTable
        data={filteredInquiries}
        columns={columns}
        isLoading={isLoading}
        searchPlaceholder="Search lot code, customer, or notes…"
        emptyMessage="No inquiries in the queue yet."
        filteredEmptyMessage="No inquiries match this status or search filter."
        hasExternalFilters={statusFilter !== 'All'}
        onClearFilters={() => setStatusFilter('All')}
        filterSlot={
          <select
            aria-label="Filter inquiries by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | InquiryStatus)}
            className="rounded-lg border px-2.5 py-1.5 text-xs sm:text-sm outline-none cursor-pointer"
            style={{
              backgroundColor: 'var(--color-surface-canvas)',
              borderColor: 'var(--color-border-subtle)',
              color: 'var(--color-ink-primary)',
            }}
          >
            <option value="All">All Statuses</option>
            {INQUIRY_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        }
      />
    </div>
  )
}
