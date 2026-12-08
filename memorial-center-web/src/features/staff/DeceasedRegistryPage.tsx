import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createColumnHelper } from '@tanstack/react-table'
import { Loader2, Pencil, Plus, RefreshCw, Save, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { DataTable } from '../../components/DataTable'
import type { StaffTableFeatures } from '../../components/dataTableConfig'
import { StaffModal } from '../../components/StaffModal'
import { StaffToastBanner } from '../../components/StaffToastBanner'
import { deceasedService } from '../../services/deceasedService'
import { lotService } from '../../services/lotService'
import {
  DeceasedFormSchema,
  type DeceasedFormValues,
  type DeceasedRecord,
  type Lot,
} from '../../types/schemas'
import { useAuth } from '../auth/authContext'

const columnHelper = createColumnHelper<StaffTableFeatures, DeceasedRecord>()
const EMPTY_DECEASED: DeceasedRecord[] = []
const EMPTY_LOTS: Lot[] = []

interface DeceasedModalFormProps {
  initialRecord: DeceasedRecord | null
  lots: Lot[]
  onSaved: (record: DeceasedRecord, mode: 'create' | 'edit') => void
  onCancel: () => void
}

function DeceasedModalForm({
  initialRecord,
  lots,
  onSaved,
  onCancel,
}: DeceasedModalFormProps) {
  const queryClient = useQueryClient()
  const isEditing = Boolean(initialRecord)

  const defaultLotId =
    initialRecord?.lotId ??
    lots.find((l) => l.status === 'Available' || l.status === 'Sold')?.id ??
    lots[0]?.id ??
    ''

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<DeceasedFormValues>({
    resolver: zodResolver(DeceasedFormSchema),
    defaultValues: {
      fullName: initialRecord?.fullName ?? '',
      birthDate: initialRecord?.birthDate ?? '',
      deathDate: initialRecord?.deathDate ?? '',
      intermentDate: initialRecord?.intermentDate ?? '',
      lotId: defaultLotId,
    },
  })

  const saveMutation = useMutation({
    mutationFn: async (values: DeceasedFormValues) => {
      const targetLot = lots.find((l) => l.id === values.lotId)
      if (!targetLot) {
        throw new Error('Selected lot could not be found.')
      }

      const payload = {
        fullName: values.fullName,
        birthDate: values.birthDate,
        deathDate: values.deathDate,
        intermentDate: values.intermentDate,
        lotId: targetLot.id,
        lotCode: targetLot.code,
        section: targetLot.section,
      }

      const saved = initialRecord
        ? await deceasedService.update(initialRecord.id, payload)
        : await deceasedService.create(payload)

      if (targetLot.status !== 'Occupied') {
        await lotService.update(targetLot.id, { status: 'Occupied' })
      }

      return saved
    },
    onSuccess: async (saved) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['deceased'] }),
        queryClient.invalidateQueries({ queryKey: ['lots'] }),
      ])
      onSaved(saved, isEditing ? 'edit' : 'create')
    },
  })

  return (
    <form
      onSubmit={(e) => void handleSubmit((values) => saveMutation.mutate(values))(e)}
      className="space-y-4"
      noValidate
    >
      <div>
        <label
          htmlFor="dec-fullname"
          className="block text-xs font-medium mb-1"
          style={{ color: 'var(--color-ink-primary)' }}
        >
          Full Name
        </label>
        <input
          id="dec-fullname"
          type="text"
          {...register('fullName')}
          placeholder="e.g. Mateo Gabriel Bautista"
          className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
          style={{
            backgroundColor: 'var(--color-surface-canvas)',
            borderColor: errors.fullName
              ? 'var(--color-status-maintenance)'
              : 'var(--color-border-subtle)',
          }}
        />
        {errors.fullName && (
          <p className="mt-1 text-xs" style={{ color: 'var(--color-status-maintenance)' }}>
            {errors.fullName.message}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label
            htmlFor="dec-birth"
            className="block text-xs font-medium mb-1"
            style={{ color: 'var(--color-ink-primary)' }}
          >
            Birth Date
          </label>
          <input
            id="dec-birth"
            type="date"
            {...register('birthDate')}
            className="w-full rounded-lg border px-2.5 py-2 text-xs sm:text-sm outline-none"
            style={{
              backgroundColor: 'var(--color-surface-canvas)',
              borderColor: errors.birthDate
                ? 'var(--color-status-maintenance)'
                : 'var(--color-border-subtle)',
            }}
          />
          {errors.birthDate && (
            <p className="mt-1 text-[11px]" style={{ color: 'var(--color-status-maintenance)' }}>
              {errors.birthDate.message}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="dec-death"
            className="block text-xs font-medium mb-1"
            style={{ color: 'var(--color-ink-primary)' }}
          >
            Death Date
          </label>
          <input
            id="dec-death"
            type="date"
            {...register('deathDate')}
            className="w-full rounded-lg border px-2.5 py-2 text-xs sm:text-sm outline-none"
            style={{
              backgroundColor: 'var(--color-surface-canvas)',
              borderColor: errors.deathDate
                ? 'var(--color-status-maintenance)'
                : 'var(--color-border-subtle)',
            }}
          />
          {errors.deathDate && (
            <p className="mt-1 text-[11px]" style={{ color: 'var(--color-status-maintenance)' }}>
              {errors.deathDate.message}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="dec-interment"
            className="block text-xs font-medium mb-1"
            style={{ color: 'var(--color-ink-primary)' }}
          >
            Interment Date
          </label>
          <input
            id="dec-interment"
            type="date"
            {...register('intermentDate')}
            className="w-full rounded-lg border px-2.5 py-2 text-xs sm:text-sm outline-none"
            style={{
              backgroundColor: 'var(--color-surface-canvas)',
              borderColor: errors.intermentDate
                ? 'var(--color-status-maintenance)'
                : 'var(--color-border-subtle)',
            }}
          />
          {errors.intermentDate && (
            <p className="mt-1 text-[11px]" style={{ color: 'var(--color-status-maintenance)' }}>
              {errors.intermentDate.message}
            </p>
          )}
        </div>
      </div>

      <div>
        <label
          htmlFor="dec-lot"
          className="block text-xs font-medium mb-1"
          style={{ color: 'var(--color-ink-primary)' }}
        >
          Assigned Memorial Lot
        </label>
        <select
          id="dec-lot"
          {...register('lotId')}
          className="w-full rounded-lg border px-3 py-2 text-xs sm:text-sm outline-none cursor-pointer"
          style={{
            backgroundColor: 'var(--color-surface-canvas)',
            borderColor: errors.lotId
              ? 'var(--color-status-maintenance)'
              : 'var(--color-border-subtle)',
          }}
        >
          {lots.map((lot) => (
            <option key={lot.id} value={lot.id}>
              {lot.code} — {lot.section} ({lot.status})
            </option>
          ))}
        </select>
        {errors.lotId && (
          <p className="mt-1 text-xs" style={{ color: 'var(--color-status-maintenance)' }}>
            {errors.lotId.message}
          </p>
        )}
        <p className="mt-1 text-[11px]" style={{ color: 'var(--color-ink-secondary)' }}>
          Saving automatically updates the assigned lot status to Occupied on the park map.
        </p>
      </div>

      {saveMutation.isError && (
        <p
          role="alert"
          className="rounded-lg border px-3 py-2 text-xs"
          style={{
            backgroundColor: '#FBECEB',
            borderColor: '#E9B9B5',
            color: 'var(--color-status-maintenance)',
          }}
        >
          Failed to save deceased record. Please try again.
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
          disabled={saveMutation.isPending}
          className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
          style={{ backgroundColor: 'var(--color-brand-primary)' }}
        >
          {saveMutation.isPending ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              <span>Saving…</span>
            </>
          ) : (
            <>
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isEditing ? 'Update Record' : 'Create Record'}</span>
            </>
          )}
        </button>
      </div>
    </form>
  )
}

export function DeceasedRegistryPage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null)
  const [editingRecord, setEditingRecord] = useState<DeceasedRecord | null>(null)
  const [deletingRecord, setDeletingRecord] = useState<DeceasedRecord | null>(null)
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  const canDelete = user?.role === 'Admin' || user?.role === 'Manager'

  const deceasedQuery = useQuery({
    queryKey: ['deceased'],
    queryFn: () => deceasedService.getAll(),
  })

  const lotsQuery = useQuery({
    queryKey: ['lots'],
    queryFn: () => lotService.getAll(),
  })

  const deleteMutation = useMutation({
    mutationFn: (record: DeceasedRecord) => deceasedService.remove(record.id),
    onSuccess: async (_, deleted) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['deceased'] }),
        queryClient.invalidateQueries({ queryKey: ['lots'] }),
      ])
      setDeletingRecord(null)
      setToastMessage(`Removed record for ${deleted.fullName}.`)
    },
  })

  const records = deceasedQuery.data ?? EMPTY_DECEASED
  const lots = lotsQuery.data ?? EMPTY_LOTS

  const columns = useMemo(
    () =>
      columnHelper.columns([
      columnHelper.accessor('fullName', {
        header: 'Full Name',
        cell: (info) => (
          <span
            className="font-medium text-sm"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {info.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor('birthDate', {
        header: 'Birth Date',
        cell: (info) => (
          <span className="text-xs whitespace-nowrap" style={{ fontFamily: 'var(--font-mono)' }}>
            {info.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor('deathDate', {
        header: 'Death Date',
        cell: (info) => (
          <span className="text-xs whitespace-nowrap" style={{ fontFamily: 'var(--font-mono)' }}>
            {info.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor('intermentDate', {
        header: 'Interment',
        cell: (info) => (
          <span className="text-xs whitespace-nowrap" style={{ fontFamily: 'var(--font-mono)' }}>
            {info.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor('section', {
        header: 'Section',
        cell: (info) => <span className="text-xs">{info.getValue()}</span>,
      }),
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
      columnHelper.display({
        id: 'actions',
        header: 'Actions',
        cell: (info) => {
          const row = info.row.original
          return (
            <div className="flex items-center gap-1.5 whitespace-nowrap">
              <button
                type="button"
                onClick={() => {
                  setEditingRecord(row)
                  setModalMode('edit')
                }}
                className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer"
                style={{
                  backgroundColor: 'var(--color-surface-card)',
                  borderColor: 'var(--color-border-subtle)',
                  color: 'var(--color-brand-primary)',
                }}
              >
                <Pencil className="h-3 w-3" aria-hidden="true" />
                <span>Edit</span>
              </button>

              {canDelete && (
                <button
                  type="button"
                  onClick={() => setDeletingRecord(row)}
                  className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer"
                  style={{
                    backgroundColor: '#FBECEB',
                    borderColor: '#E9B9B5',
                    color: 'var(--color-status-maintenance)',
                  }}
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                  <span>Delete</span>
                </button>
              )}
            </div>
          )
        },
      }),
    ]),
    [canDelete],
  )

  const hasError = deceasedQuery.isError || lotsQuery.isError

  function handleRetryAll() {
    void deceasedQuery.refetch()
    void lotsQuery.refetch()
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span
            className="text-xs font-medium uppercase tracking-[0.14em]"
            style={{ color: 'var(--color-brand-primary)' }}
          >
            Memorial Records
          </span>
          <h1
            className="mt-1 text-2xl font-medium"
            style={{
              fontFamily: 'var(--font-display)',
              color: 'var(--color-ink-primary)',
            }}
          >
            Deceased Registry
          </h1>
          <p className="mt-0.5 text-sm" style={{ color: 'var(--color-ink-secondary)' }}>
            Manage interment records linked to park plots and sync directly with the Customer
            Deceased Locator.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <StaffToastBanner message={toastMessage} onDismiss={() => setToastMessage(null)} />

          <button
            type="button"
            disabled={lots.length === 0}
            onClick={() => {
              setEditingRecord(null)
              setModalMode('create')
            }}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-55"
            style={{ backgroundColor: 'var(--color-brand-primary)' }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Deceased Record</span>
          </button>
        </div>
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
          <span className="text-sm font-medium">Unable to load deceased registry.</span>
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

      <DataTable
        data={records}
        columns={columns}
        isLoading={deceasedQuery.isLoading}
        searchPlaceholder="Search full name, lot code, or section…"
        emptyMessage="No deceased records have been logged yet."
      />

      {/* Add / Edit Modal */}
      <StaffModal
        open={modalMode !== null}
        title={modalMode === 'edit' ? 'Edit Deceased Record' : 'Add Deceased Record'}
        subtitle="Changes immediately update the park map and Customer Locator."
        onClose={() => {
          setModalMode(null)
          setEditingRecord(null)
        }}
      >
        {modalMode !== null && (
          <DeceasedModalForm
            key={editingRecord?.id ?? 'new'}
            initialRecord={editingRecord}
            lots={lots}
            onCancel={() => {
              setModalMode(null)
              setEditingRecord(null)
            }}
            onSaved={(saved, mode) => {
              setModalMode(null)
              setEditingRecord(null)
              setToastMessage(
                mode === 'edit'
                  ? `Updated record for ${saved.fullName} (${saved.lotCode}).`
                  : `Added ${saved.fullName} to ${saved.lotCode} (Occupied).`,
              )
            }}
          />
        )}
      </StaffModal>

      {/* Delete Confirmation Modal */}
      <StaffModal
        open={Boolean(deletingRecord)}
        title="Delete Deceased Record"
        subtitle="This removes the interment entry from the public locator."
        onClose={() => setDeletingRecord(null)}
      >
        {deletingRecord && (
          <div className="space-y-4">
            <p className="text-sm leading-relaxed" style={{ color: 'var(--color-ink-secondary)' }}>
              Are you sure you want to delete the record for{' '}
              <strong style={{ color: 'var(--color-ink-primary)' }}>
                {deletingRecord.fullName}
              </strong>{' '}
              (<span style={{ fontFamily: 'var(--font-mono)' }}>{deletingRecord.lotCode}</span>)?
            </p>

            {deleteMutation.isError && (
              <p
                role="alert"
                className="rounded-lg border px-3 py-2 text-xs"
                style={{
                  backgroundColor: '#FBECEB',
                  borderColor: '#E9B9B5',
                  color: 'var(--color-status-maintenance)',
                }}
              >
                Failed to delete record. Please try again.
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setDeletingRecord(null)}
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
                type="button"
                disabled={deleteMutation.isPending}
                onClick={() => deleteMutation.mutate(deletingRecord)}
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
                style={{ backgroundColor: 'var(--color-status-maintenance)' }}
              >
                {deleteMutation.isPending ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    <span>Deleting…</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Delete Record</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </StaffModal>
    </div>
  )
}
