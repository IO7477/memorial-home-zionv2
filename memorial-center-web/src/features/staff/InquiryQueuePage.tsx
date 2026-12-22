import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createColumnHelper } from '@tanstack/react-table'
import { Check, Download, Undo2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { DataTable } from '../../components/DataTable'
import type { StaffTableFeatures } from '../../components/dataTableConfig'
import { InquiryStatusBadge } from '../../components/InquiryStatusBadge'
import { Button } from '../../components/ui/Button'
import { DataState } from '../../components/ui/DataState'
import { FilterSelect } from '../../components/ui/FilterSelect'
import { Modal } from '../../components/ui/Modal'
import { useToast } from '../../components/ui/toastContext'
import { inquiryService } from '../../services/inquiryService'
import {
  INQUIRY_STATUSES,
  INQUIRY_TYPES,
  type Inquiry,
  type InquiryStatus,
  type InquiryType,
} from '../../types/schemas'

const columnHelper = createColumnHelper<StaffTableFeatures, Inquiry>()
const EMPTY_INQUIRIES: Inquiry[] = []

function exportInquiriesCsv(rows: Inquiry[]) {
  const header = ['Created', 'Reference ID', 'Customer', 'Email', 'Phone', 'Lot Code', 'Type', 'Status', 'Notes']
  const dataRows = rows.map((r) => [
    r.createdAt,
    r.id,
    r.customerName,
    r.customerEmail,
    r.customerPhone,
    r.lotCode,
    r.type,
    r.status,
    r.notes,
  ])
  const csv = [header, ...dataRows]
    .map((line) => line.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(','))
    .join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'mt-zion-inquiries.csv'
  link.click()
  URL.revokeObjectURL(url)
}

export function InquiryQueuePage() {
  const queryClient = useQueryClient()
  const { toast } = useToast()
  const [statusFilter, setStatusFilter] = useState<'All' | InquiryStatus>('All')
  const [typeFilter, setTypeFilter] = useState<'All' | InquiryType>('All')
  const [confirmAction, setConfirmAction] = useState<{
    inquiry: Inquiry
    targetStatus: 'Approved - Awaiting Payment' | 'Released'
  } | null>(null)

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
    onSuccess: async (updated) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['inquiries'] }),
        queryClient.invalidateQueries({ queryKey: ['lots'] }),
        queryClient.invalidateQueries({ queryKey: ['account'] }),
      ])
      setConfirmAction(null)
      toast({
        type: 'success',
        title:
          updated.status === 'Approved - Awaiting Payment'
            ? 'Hold approved'
            : updated.status === 'Completed'
              ? 'Inquiry answered'
              : 'Hold released',
        description:
          updated.status === 'Approved - Awaiting Payment'
            ? `${updated.lotCode} moved to Approved - Awaiting Payment.`
            : updated.status === 'Completed'
              ? `${updated.customerName}’s inquiry is marked Completed.`
              : `${updated.lotCode} returned to Available on the park map.`,
      })
    },
    onError: () => {
      toast({
        type: 'error',
        title: 'Unable to update inquiry',
        description: 'Please try again.',
      })
    },
  })

  const filteredInquiries = useMemo(() => {
    const sorted = [...inquiries].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    return sorted.filter((item) => {
      if (statusFilter !== 'All' && item.status !== statusFilter) return false
      if (typeFilter !== 'All' && item.type !== typeFilter) return false
      return true
    })
  }, [inquiries, statusFilter, typeFilter])

  const columns = useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor('createdAt', {
          header: 'Created',
          cell: (info) => (
            <span className="text-caption whitespace-nowrap" style={{ color: 'var(--color-ink-secondary)' }}>
              {new Date(info.getValue()).toLocaleDateString('en-PH', {
                day: 'numeric',
                month: 'short',
              })}
            </span>
          ),
        }),
        columnHelper.accessor('customerName', {
          header: 'Customer',
          cell: (info) => {
            const row = info.row.original
            return (
              <div className="min-w-[160px]">
                <p className="text-label-m font-semibold">{row.customerName}</p>
                <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                  {row.customerPhone || row.customerEmail}
                </p>
              </div>
            )
          },
        }),
        columnHelper.accessor('lotCode', {
          header: 'Lot Code',
          cell: (info) => (
            <span
              className="rounded-[var(--radius-sm)] px-2 py-0.5 text-mono-s font-semibold"
              style={{
                backgroundColor: 'var(--color-surface-subtle)',
                color: 'var(--color-brand-primary)',
              }}
            >
              {info.getValue()}
            </span>
          ),
        }),
        columnHelper.accessor('type', {
          header: 'Type',
          cell: (info) => <span className="text-body-s whitespace-nowrap">{info.getValue()}</span>,
        }),
        columnHelper.accessor('status', {
          header: 'Status',
          cell: (info) => <InquiryStatusBadge status={info.getValue()} size="sm" />,
        }),
        columnHelper.accessor('notes', {
          header: 'Notes',
          enableSorting: false,
          cell: (info) => (
            <p
              className="max-w-[220px] text-caption line-clamp-2"
              style={{ color: 'var(--color-ink-secondary)' }}
              title={info.getValue()}
            >
              {info.getValue() || '—'}
            </p>
          ),
        }),
        columnHelper.display({
          id: 'actions',
          header: 'Actions',
          cell: (info) => {
            const row = info.row.original
            // Only 7-day holds reserve a lot, so only holds can be approved or released.
            // A plain inquiry is closed once a Sales Agent has answered it.
            const isHold = row.type === 'Hold Request'
            const canApprove = isHold && row.status === 'Pending'
            const canRelease =
              isHold && (row.status === 'Pending' || row.status === 'Approved - Awaiting Payment')

            if (!isHold && row.status === 'Pending') {
              return (
                <Button
                  size="sm"
                  kind="secondary"
                  leftIcon={<Check className="h-3.5 w-3.5" aria-hidden="true" />}
                  loading={statusMutation.isPending && statusMutation.variables.id === row.id}
                  onClick={() => statusMutation.mutate({ id: row.id, status: 'Completed' })}
                >
                  Mark answered
                </Button>
              )
            }

            if (!canApprove && !canRelease) {
              return (
                <span className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                  —
                </span>
              )
            }

            return (
              <div className="flex items-center gap-1.5 whitespace-nowrap">
                {canApprove && (
                  <Button
                    size="sm"
                    kind="primary"
                    leftIcon={<Check className="h-3.5 w-3.5" aria-hidden="true" />}
                    onClick={() =>
                      setConfirmAction({
                        inquiry: row,
                        targetStatus: 'Approved - Awaiting Payment',
                      })
                    }
                  >
                    Approve Hold
                  </Button>
                )}

                {canRelease && (
                  <Button
                    size="sm"
                    kind="secondary"
                    leftIcon={<Undo2 className="h-3.5 w-3.5" aria-hidden="true" />}
                    onClick={() =>
                      setConfirmAction({
                        inquiry: row,
                        targetStatus: 'Released',
                      })
                    }
                  >
                    Release Hold
                  </Button>
                )}
              </div>
            )
          },
        }),
      ]),
    [statusMutation],
  )

  const hasFilters = statusFilter !== 'All' || typeFilter !== 'All'

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-display-l" style={{ color: 'var(--color-ink-primary)' }}>
            Inquiry Queue
          </h1>
          <p className="text-body-s" style={{ color: 'var(--color-ink-secondary)' }}>
            Inquiries and 7-day hold requests from the customer site
          </p>
        </div>

        <Button
          kind="secondary"
          disabled={filteredInquiries.length === 0}
          leftIcon={<Download className="h-4 w-4" aria-hidden="true" />}
          onClick={() => {
            exportInquiriesCsv(filteredInquiries)
            toast({ type: 'success', title: 'Exported mt-zion-inquiries.csv' })
          }}
        >
          Export
        </Button>
      </header>

      {isError && (
        <div
          className="rounded-[var(--radius-xl)] border"
          style={{
            backgroundColor: 'var(--color-surface-card)',
            borderColor: 'var(--color-border-subtle)',
          }}
        >
          <DataState
            kind="error"
            title="Unable to load inquiry queue."
            description="Check your connection, then try again."
            actionLabel="Retry"
            onAction={() => void refetch()}
          />
        </div>
      )}

      {!isError && (
        <DataTable
            mobileTitleColumn="customerName"
          data={filteredInquiries}
          columns={columns}
          isLoading={isLoading}
          searchPlaceholder="Search customer or lot code"
          emptyMessage="New inquiries and hold requests from the customer site will appear here."
          filteredEmptyMessage="No inquiries match these filters."
          hasExternalFilters={hasFilters}
          onClearFilters={() => {
            setStatusFilter('All')
            setTypeFilter('All')
          }}
          filterSlot={
            <>
              <FilterSelect
                aria-label="Filter inquiries by status"
                value={statusFilter}
                isActive={statusFilter !== 'All'}
                onChange={(e) => setStatusFilter(e.target.value as 'All' | InquiryStatus)}
                options={[
                  { value: 'All', label: 'All Statuses' },
                  ...INQUIRY_STATUSES.map((s) => ({ value: s, label: s })),
                ]}
              />
              <FilterSelect
                aria-label="Filter inquiries by type"
                value={typeFilter}
                isActive={typeFilter !== 'All'}
                onChange={(e) => setTypeFilter(e.target.value as 'All' | InquiryType)}
                options={[
                  { value: 'All', label: 'All Types' },
                  ...INQUIRY_TYPES.map((t) => ({ value: t, label: t })),
                ]}
              />
            </>
          }
        />
      )}

      <Modal
        open={Boolean(confirmAction)}
        kind={confirmAction?.targetStatus === 'Released' ? 'destructive' : 'confirm'}
        title={
          confirmAction?.targetStatus === 'Approved - Awaiting Payment'
            ? `Approve hold on ${confirmAction.inquiry.lotCode}?`
            : `Release hold on ${confirmAction?.inquiry.lotCode ?? ''}?`
        }
        subtitle={
          confirmAction?.targetStatus === 'Approved - Awaiting Payment'
            ? `Moves ${confirmAction.inquiry.customerName}’s request to Payments so a Cashier can record the Official Receipt.`
            : 'Returning this hold to Released makes the lot Available again on the park map.'
        }
        onClose={() => setConfirmAction(null)}
        footer={
          <>
            <Button kind="secondary" onClick={() => setConfirmAction(null)}>
              Cancel
            </Button>
            <Button
              kind={confirmAction?.targetStatus === 'Released' ? 'destructive' : 'primary'}
              loading={statusMutation.isPending}
              onClick={() =>
                confirmAction &&
                statusMutation.mutate({
                  id: confirmAction.inquiry.id,
                  status: confirmAction.targetStatus,
                })
              }
            >
              {confirmAction?.targetStatus === 'Approved - Awaiting Payment'
                ? 'Approve Hold'
                : 'Release Hold'}
            </Button>
          </>
        }
      >
        {confirmAction && (
          <div
            className="rounded-[var(--radius-md)] border p-3.5 text-body-s space-y-1"
            style={{
              backgroundColor: 'var(--color-surface-canvas)',
              borderColor: 'var(--color-border-subtle)',
            }}
          >
            <p>
              <strong>{confirmAction.inquiry.customerName}</strong> ({confirmAction.inquiry.type})
            </p>
            <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
              {confirmAction.inquiry.customerEmail} · {confirmAction.inquiry.customerPhone}
            </p>
          </div>
        )}
      </Modal>
    </div>
  )
}
