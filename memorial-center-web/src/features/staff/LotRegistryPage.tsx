import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createColumnHelper } from '@tanstack/react-table'
import { Loader2, Pencil, RefreshCw, Save } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { DataTable } from '../../components/DataTable'
import type { StaffTableFeatures } from '../../components/dataTableConfig'
import { StaffModal } from '../../components/StaffModal'
import { StaffToastBanner } from '../../components/StaffToastBanner'
import { StatusBadge } from '../../components/StatusBadge'
import { lotService } from '../../services/lotService'
import {
  LOT_STATUSES,
  LOT_TYPES,
  LotRegistryEditSchema,
  type Lot,
  type LotRegistryEditValues,
  type LotStatus,
  type LotType,
} from '../../types/schemas'
import { formatPhp } from '../map/mapConfig'

const columnHelper = createColumnHelper<StaffTableFeatures, Lot>()
const EMPTY_LOTS: Lot[] = []

interface LotQuickEditFormProps {
  lot: Lot
  onSaved: (updated: Lot) => void
  onCancel: () => void
}

function LotQuickEditForm({ lot, onSaved, onCancel }: LotQuickEditFormProps) {
  const queryClient = useQueryClient()

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LotRegistryEditValues>({
    resolver: zodResolver(LotRegistryEditSchema),
    defaultValues: {
      status: lot.status,
      type: lot.type,
      price: lot.price,
      dimensions: lot.dimensions,
      notes: lot.notes ?? '',
    },
  })

  const updateMutation = useMutation({
    mutationFn: (values: LotRegistryEditValues) =>
      lotService.update(lot.id, {
        status: values.status,
        type: values.type,
        price: values.price,
        dimensions: values.dimensions,
        notes: values.notes?.trim() || undefined,
      }),
    onSuccess: async (updated) => {
      await queryClient.invalidateQueries({ queryKey: ['lots'] })
      onSaved(updated)
    },
  })

  return (
    <form
      onSubmit={(e) => void handleSubmit((values) => updateMutation.mutate(values))(e)}
      className="space-y-4"
      noValidate
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="reg-lot-status"
            className="block text-xs font-medium mb-1"
            style={{ color: 'var(--color-ink-primary)' }}
          >
            Status
          </label>
          <select
            id="reg-lot-status"
            {...register('status')}
            className="w-full rounded-lg border px-3 py-2 text-sm outline-none cursor-pointer"
            style={{
              backgroundColor: 'var(--color-surface-canvas)',
              borderColor: 'var(--color-border-subtle)',
            }}
          >
            {LOT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="reg-lot-type"
            className="block text-xs font-medium mb-1"
            style={{ color: 'var(--color-ink-primary)' }}
          >
            Lot Type
          </label>
          <select
            id="reg-lot-type"
            {...register('type')}
            className="w-full rounded-lg border px-3 py-2 text-sm outline-none cursor-pointer"
            style={{
              backgroundColor: 'var(--color-surface-canvas)',
              borderColor: 'var(--color-border-subtle)',
            }}
          >
            {LOT_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="reg-lot-price"
            className="block text-xs font-medium mb-1"
            style={{ color: 'var(--color-ink-primary)' }}
          >
            Price (PHP)
          </label>
          <input
            id="reg-lot-price"
            type="number"
            step={1000}
            min={1}
            {...register('price', { valueAsNumber: true })}
            className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
            style={{
              fontFamily: 'var(--font-mono)',
              backgroundColor: 'var(--color-surface-canvas)',
              borderColor: errors.price
                ? 'var(--color-status-maintenance)'
                : 'var(--color-border-subtle)',
            }}
          />
          {errors.price && (
            <p className="mt-1 text-xs" style={{ color: 'var(--color-status-maintenance)' }}>
              {errors.price.message}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="reg-lot-dimensions"
            className="block text-xs font-medium mb-1"
            style={{ color: 'var(--color-ink-primary)' }}
          >
            Dimensions
          </label>
          <input
            id="reg-lot-dimensions"
            type="text"
            {...register('dimensions')}
            className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
            style={{
              fontFamily: 'var(--font-mono)',
              backgroundColor: 'var(--color-surface-canvas)',
              borderColor: errors.dimensions
                ? 'var(--color-status-maintenance)'
                : 'var(--color-border-subtle)',
            }}
          />
          {errors.dimensions && (
            <p className="mt-1 text-xs" style={{ color: 'var(--color-status-maintenance)' }}>
              {errors.dimensions.message}
            </p>
          )}
        </div>
      </div>

      <div>
        <label
          htmlFor="reg-lot-notes"
          className="block text-xs font-medium mb-1"
          style={{ color: 'var(--color-ink-primary)' }}
        >
          Internal Staff Notes
        </label>
        <textarea
          id="reg-lot-notes"
          rows={3}
          {...register('notes')}
          placeholder="Maintenance or administrative notes…"
          className="w-full rounded-lg border px-3 py-2 text-sm outline-none resize-none"
          style={{
            backgroundColor: 'var(--color-surface-canvas)',
            borderColor: errors.notes
              ? 'var(--color-status-maintenance)'
              : 'var(--color-border-subtle)',
          }}
        />
        {errors.notes && (
          <p className="mt-1 text-xs" style={{ color: 'var(--color-status-maintenance)' }}>
            {errors.notes.message}
          </p>
        )}
      </div>

      {updateMutation.isError && (
        <p
          role="alert"
          className="rounded-lg border px-3 py-2 text-xs"
          style={{
            backgroundColor: '#FBECEB',
            borderColor: '#E9B9B5',
            color: 'var(--color-status-maintenance)',
          }}
        >
          Failed to save lot updates. Please try again.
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
          disabled={updateMutation.isPending}
          className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
          style={{ backgroundColor: 'var(--color-brand-primary)' }}
        >
          {updateMutation.isPending ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              <span>Saving…</span>
            </>
          ) : (
            <>
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Save Changes</span>
            </>
          )}
        </button>
      </div>
    </form>
  )
}

export function LotRegistryPage() {
  const [sectionFilter, setSectionFilter] = useState<string>('All')
  const [typeFilter, setTypeFilter] = useState<'All' | LotType>('All')
  const [statusFilter, setStatusFilter] = useState<'All' | LotStatus>('All')
  const [editingLot, setEditingLot] = useState<Lot | null>(null)
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  const {
    data: lots = EMPTY_LOTS,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['lots'],
    queryFn: () => lotService.getAll(),
  })

  const sectionOptions = useMemo(() => {
    const unique = new Set(lots.map((l) => l.section))
    return Array.from(unique)
  }, [lots])

  const filteredLots = useMemo(() => {
    return lots.filter((lot) => {
      if (sectionFilter !== 'All' && lot.section !== sectionFilter) return false
      if (typeFilter !== 'All' && lot.type !== typeFilter) return false
      if (statusFilter !== 'All' && lot.status !== statusFilter) return false
      return true
    })
  }, [lots, sectionFilter, typeFilter, statusFilter])

  const columns = useMemo(
    () =>
      columnHelper.columns([
      columnHelper.accessor('code', {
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
      columnHelper.accessor('section', {
        header: 'Section & Block',
        cell: (info) => (
          <div>
            <p className="text-xs font-medium">{info.getValue()}</p>
            <p className="text-[11px]" style={{ color: 'var(--color-ink-secondary)' }}>
              {info.row.original.block}
            </p>
          </div>
        ),
      }),
      columnHelper.accessor('type', {
        header: 'Type',
        cell: (info) => <span className="text-xs whitespace-nowrap">{info.getValue()}</span>,
      }),
      columnHelper.accessor('status', {
        header: 'Status',
        cell: (info) => <StatusBadge status={info.getValue()} size="sm" />,
      }),
      columnHelper.accessor('dimensions', {
        header: 'Dimensions',
        cell: (info) => (
          <span className="text-xs whitespace-nowrap" style={{ fontFamily: 'var(--font-mono)' }}>
            {info.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor('price', {
        header: 'Price',
        cell: (info) => (
          <span className="font-semibold tabular-nums" style={{ fontFamily: 'var(--font-mono)' }}>
            {formatPhp(info.getValue())}
          </span>
        ),
      }),
      columnHelper.display({
        id: 'actions',
        header: 'Actions',
        cell: (info) => (
          <button
            type="button"
            onClick={() => setEditingLot(info.row.original)}
            className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer"
            style={{
              backgroundColor: 'var(--color-surface-card)',
              borderColor: 'var(--color-border-subtle)',
              color: 'var(--color-brand-primary)',
            }}
          >
            <Pencil className="h-3 w-3" aria-hidden="true" />
            <span>Quick Edit</span>
          </button>
        ),
      }),
    ]),
    [],
  )

  const hasExternalFilters =
    sectionFilter !== 'All' || typeFilter !== 'All' || statusFilter !== 'All'

  function handleClearFilters() {
    setSectionFilter('All')
    setTypeFilter('All')
    setStatusFilter('All')
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span
            className="text-xs font-medium uppercase tracking-[0.14em]"
            style={{ color: 'var(--color-brand-primary)' }}
          >
            Park Inventory
          </span>
          <h1
            className="mt-1 text-2xl font-medium"
            style={{
              fontFamily: 'var(--font-display)',
              color: 'var(--color-ink-primary)',
            }}
          >
            Lot Registry
          </h1>
          <p className="mt-0.5 text-sm" style={{ color: 'var(--color-ink-secondary)' }}>
            Inspect and update lot classifications, dimensions, pricing, and status across all
            parcels.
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
          <span className="text-sm font-medium">Unable to load lot registry.</span>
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

      <DataTable
        data={filteredLots}
        columns={columns}
        isLoading={isLoading}
        searchPlaceholder="Search lot code, section, or notes…"
        emptyMessage="No lots found in registry."
        filteredEmptyMessage="No lots match the selected section, type, or status filters."
        hasExternalFilters={hasExternalFilters}
        onClearFilters={handleClearFilters}
        pageSize={10}
        filterSlot={
          <>
            <select
              aria-label="Filter lots by section"
              value={sectionFilter}
              onChange={(e) => setSectionFilter(e.target.value)}
              className="rounded-lg border px-2.5 py-1.5 text-xs sm:text-sm outline-none cursor-pointer"
              style={{
                backgroundColor: 'var(--color-surface-canvas)',
                borderColor: 'var(--color-border-subtle)',
              }}
            >
              <option value="All">All Sections</option>
              {sectionOptions.map((sec) => (
                <option key={sec} value={sec}>
                  {sec}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter lots by type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'All' | LotType)}
              className="rounded-lg border px-2.5 py-1.5 text-xs sm:text-sm outline-none cursor-pointer"
              style={{
                backgroundColor: 'var(--color-surface-canvas)',
                borderColor: 'var(--color-border-subtle)',
              }}
            >
              <option value="All">All Types</option>
              {LOT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter lots by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'All' | LotStatus)}
              className="rounded-lg border px-2.5 py-1.5 text-xs sm:text-sm outline-none cursor-pointer"
              style={{
                backgroundColor: 'var(--color-surface-canvas)',
                borderColor: 'var(--color-border-subtle)',
              }}
            >
              <option value="All">All Statuses</option>
              {LOT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </>
        }
      />

      <StaffModal
        open={Boolean(editingLot)}
        title={editingLot ? `Quick Edit · ${editingLot.code}` : 'Quick Edit Lot'}
        subtitle={editingLot ? `${editingLot.section} (${editingLot.block})` : undefined}
        onClose={() => setEditingLot(null)}
      >
        {editingLot && (
          <LotQuickEditForm
            key={editingLot.id}
            lot={editingLot}
            onCancel={() => setEditingLot(null)}
            onSaved={(updated) => {
              setEditingLot(null)
              setToastMessage(`Saved changes to ${updated.code}.`)
            }}
          />
        )}
      </StaffModal>
    </div>
  )
}
