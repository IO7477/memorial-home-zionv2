import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createColumnHelper } from '@tanstack/react-table'
import { Download, Pencil, Save } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { DataTable } from '../../components/DataTable'
import type { StaffTableFeatures } from '../../components/dataTableConfig'
import { StatusBadge } from '../../components/StatusBadge'
import { Button } from '../../components/ui/Button'
import { DataState } from '../../components/ui/DataState'
import { FilterSelect } from '../../components/ui/FilterSelect'
import { Modal } from '../../components/ui/Modal'
import { TextArea } from '../../components/ui/TextArea'
import { TextField } from '../../components/ui/TextField'
import { useToast } from '../../components/ui/toastContext'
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

function exportLotsCsv(rows: Lot[]) {
  const header = ['Lot Code', 'Section', 'Block', 'Type', 'Dimensions', 'Price (PHP)', 'Status']
  const dataRows = rows.map((l) => [
    l.code,
    l.section,
    l.block,
    l.type,
    l.dimensions,
    String(l.price),
    l.status,
  ])
  const csv = [header, ...dataRows]
    .map((line) => line.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(','))
    .join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'mt-zion-lot-registry.csv'
  link.click()
  URL.revokeObjectURL(url)
}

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
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="reg-lot-status"
            className="text-label-m"
            style={{ color: 'var(--color-ink-primary)' }}
          >
            Status
          </label>
          <select
            id="reg-lot-status"
            {...register('status')}
            className="h-10 w-full rounded-[var(--radius-md)] border px-3 text-body-m outline-none cursor-pointer"
            style={{
              backgroundColor: 'var(--color-surface-card)',
              borderColor: 'var(--color-border-subtle)',
              color: 'var(--color-ink-primary)',
            }}
          >
            {LOT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="reg-lot-type"
            className="text-label-m"
            style={{ color: 'var(--color-ink-primary)' }}
          >
            Type
          </label>
          <select
            id="reg-lot-type"
            {...register('type')}
            className="h-10 w-full rounded-[var(--radius-md)] border px-3 text-body-m outline-none cursor-pointer"
            style={{
              backgroundColor: 'var(--color-surface-card)',
              borderColor: 'var(--color-border-subtle)',
              color: 'var(--color-ink-primary)',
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
        <TextField
          label="Price (PHP)"
          type="number"
          step={1000}
          min={1}
          error={errors.price?.message}
          className="font-mono"
          {...register('price', { valueAsNumber: true })}
        />

        <TextField
          label="Dimensions"
          type="text"
          error={errors.dimensions?.message}
          className="font-mono"
          {...register('dimensions')}
        />
      </div>

      <TextArea
        label="Internal Staff Notes"
        rows={3}
        placeholder="Maintenance or administrative notes…"
        helperText="Not shown to customers."
        error={errors.notes?.message}
        {...register('notes')}
      />

      {updateMutation.isError && (
        <p
          role="alert"
          className="rounded-[var(--radius-md)] border px-3 py-2 text-caption"
          style={{
            backgroundColor: 'var(--color-status-error-soft)',
            borderColor: 'var(--color-lot-maintenance-border)',
            color: 'var(--color-status-error)',
          }}
        >
          Failed to save lot updates. Please try again.
        </p>
      )}

      <div className="flex items-center justify-end gap-2 pt-2">
        <Button kind="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          type="submit"
          loading={updateMutation.isPending}
          leftIcon={<Save className="h-4 w-4" aria-hidden="true" />}
        >
          Save Changes
        </Button>
      </div>
    </form>
  )
}

export function LotRegistryPage() {
  const { toast } = useToast()
  const [sectionFilter, setSectionFilter] = useState<string>('All')
  const [typeFilter, setTypeFilter] = useState<'All' | LotType>('All')
  const [statusFilter, setStatusFilter] = useState<'All' | LotStatus>('All')
  const [editingLot, setEditingLot] = useState<Lot | null>(null)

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
        columnHelper.accessor('section', {
          header: 'Section',
          cell: (info) => <span className="text-body-s whitespace-nowrap">{info.getValue()}</span>,
        }),
        columnHelper.accessor('type', {
          header: 'Type',
          cell: (info) => <span className="text-body-s whitespace-nowrap">{info.getValue()}</span>,
        }),
        columnHelper.accessor('dimensions', {
          header: 'Dimensions',
          cell: (info) => (
            <span className="text-mono-s whitespace-nowrap">{info.getValue()}</span>
          ),
        }),
        columnHelper.accessor('price', {
          header: 'Price',
          cell: (info) => (
            <span className="text-body-s font-semibold tabular-nums whitespace-nowrap">
              {formatPhp(info.getValue())}
            </span>
          ),
        }),
        columnHelper.accessor('status', {
          header: 'Status',
          cell: (info) => <StatusBadge status={info.getValue()} size="sm" />,
        }),
        columnHelper.display({
          id: 'actions',
          header: 'Actions',
          cell: (info) => (
            <Button
              size="sm"
              kind="secondary"
              leftIcon={<Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
              onClick={() => setEditingLot(info.row.original)}
            >
              Quick Edit
            </Button>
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
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-display-l" style={{ color: 'var(--color-ink-primary)' }}>
            Lot Registry
          </h1>
          <p className="text-body-s" style={{ color: 'var(--color-ink-secondary)' }}>
            {lots.length.toLocaleString('en-PH')} lots across {sectionOptions.length || 17}{' '}
            lawns
          </p>
        </div>

        <Button
          kind="secondary"
          disabled={filteredLots.length === 0}
          leftIcon={<Download className="h-4 w-4" aria-hidden="true" />}
          onClick={() => {
            exportLotsCsv(filteredLots)
            toast({ type: 'success', title: 'Exported mt-zion-lot-registry.csv' })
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
            title="Unable to load lot registry."
            description="Check your connection, then try again."
            actionLabel="Retry"
            onAction={() => void refetch()}
          />
        </div>
      )}

      {!isError && (
        <DataTable
            mobileTitleColumn="code"
          data={filteredLots}
          columns={columns}
          isLoading={isLoading}
          searchPlaceholder="Search lot code"
          emptyMessage="No lots found in registry."
          filteredEmptyMessage="No lots match these filters. Try another section, or clear the filters."
          hasExternalFilters={hasExternalFilters}
          onClearFilters={handleClearFilters}
          pageSize={10}
          filterSlot={
            <>
              <FilterSelect
                aria-label="Filter lots by section"
                value={sectionFilter}
                isActive={sectionFilter !== 'All'}
                onChange={(e) => setSectionFilter(e.target.value)}
                options={[
                  { value: 'All', label: 'All Sections' },
                  ...sectionOptions.map((sec) => ({ value: sec, label: sec })),
                ]}
              />

              <FilterSelect
                aria-label="Filter lots by status"
                value={statusFilter}
                isActive={statusFilter !== 'All'}
                onChange={(e) => setStatusFilter(e.target.value as 'All' | LotStatus)}
                options={[
                  { value: 'All', label: 'All Statuses' },
                  ...LOT_STATUSES.map((s) => ({ value: s, label: s })),
                ]}
              />

              <FilterSelect
                aria-label="Filter lots by type"
                value={typeFilter}
                isActive={typeFilter !== 'All'}
                onChange={(e) => setTypeFilter(e.target.value as 'All' | LotType)}
                options={[
                  { value: 'All', label: 'All Types' },
                  ...LOT_TYPES.map((t) => ({ value: t, label: t })),
                ]}
              />
            </>
          }
        />
      )}

      <Modal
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
              toast({
                type: 'success',
                title: 'Lot updated',
                description: `${updated.code} is now ${updated.status}. The Map Editor and customer map are updated.`,
              })
            }}
          />
        )}
      </Modal>
    </div>
  )
}
