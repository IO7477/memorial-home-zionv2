import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createColumnHelper } from '@tanstack/react-table'
import { Pencil, Plus, Save, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { DataTable } from '../../components/DataTable'
import type { StaffTableFeatures } from '../../components/dataTableConfig'
import { Button } from '../../components/ui/Button'
import { DataState } from '../../components/ui/DataState'
import { FilterSelect } from '../../components/ui/FilterSelect'
import { Modal } from '../../components/ui/Modal'
import { TextField } from '../../components/ui/TextField'
import { useToast } from '../../components/ui/toastContext'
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

      return isEditing
        ? deceasedService.update(initialRecord!.id, payload)
        : deceasedService.create(payload)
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
      <TextField
        label="Full Name"
        type="text"
        placeholder="e.g. Felicidad R. Mercado"
        error={errors.fullName?.message}
        {...register('fullName')}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <TextField
          label="Birth Date"
          type="date"
          error={errors.birthDate?.message}
          {...register('birthDate')}
        />
        <TextField
          label="Death Date"
          type="date"
          error={errors.deathDate?.message}
          {...register('deathDate')}
        />
        <TextField
          label="Interment Date"
          type="date"
          error={errors.intermentDate?.message}
          {...register('intermentDate')}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="dec-lot"
          className="text-label-m"
          style={{ color: 'var(--color-ink-primary)' }}
        >
          Assigned Memorial Lot
        </label>
        <select
          id="dec-lot"
          {...register('lotId')}
          className="h-10 w-full rounded-[var(--radius-md)] border px-3 text-body-s outline-none cursor-pointer"
          style={{
            backgroundColor: 'var(--color-surface-card)',
            borderColor: errors.lotId
              ? 'var(--color-status-error)'
              : 'var(--color-border-subtle)',
            color: 'var(--color-ink-primary)',
          }}
        >
          {lots.map((lot) => (
            <option key={lot.id} value={lot.id}>
              {lot.code} — {lot.section} ({lot.status})
            </option>
          ))}
        </select>
        {errors.lotId && (
          <p role="alert" className="text-caption" style={{ color: 'var(--color-status-error)' }}>
            {errors.lotId.message}
          </p>
        )}
        <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
          Saving automatically updates the assigned lot status to Occupied on the park map.
        </p>
      </div>

      {saveMutation.isError && (
        <p
          role="alert"
          className="rounded-[var(--radius-md)] border px-3 py-2 text-caption"
          style={{
            backgroundColor: 'var(--color-status-error-soft)',
            borderColor: 'var(--color-lot-maintenance-border)',
            color: 'var(--color-status-error)',
          }}
        >
          Failed to save deceased record. Please try again.
        </p>
      )}

      <div className="flex items-center justify-end gap-2 pt-2">
        <Button kind="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          type="submit"
          loading={saveMutation.isPending}
          leftIcon={<Save className="h-4 w-4" aria-hidden="true" />}
        >
          {isEditing ? 'Update Record' : 'Create Record'}
        </Button>
      </div>
    </form>
  )
}


/** "1941-03-07" → "7 Mar 1941". Parsed as a calendar date so no time zone can shift the day. */
function formatRecordDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return iso
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function DeceasedRegistryPage() {
  const { user } = useAuth()
  const { toast } = useToast()
  const queryClient = useQueryClient()

  const [sectionFilter, setSectionFilter] = useState<string>('All')
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null)
  const [editingRecord, setEditingRecord] = useState<DeceasedRecord | null>(null)
  const [deletingRecord, setDeletingRecord] = useState<DeceasedRecord | null>(null)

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
      toast({
        type: 'success',
        title: 'Record deleted',
        description: `Removed ${deleted.fullName} from the public Customer Locator.`,
      })
    },
    onError: () => {
      toast({
        type: 'error',
        title: 'Unable to delete record',
        description: 'Please try again.',
      })
    },
  })

  const records = deceasedQuery.data ?? EMPTY_DECEASED
  const lots = lotsQuery.data ?? EMPTY_LOTS

  const sectionOptions = useMemo(
    () => Array.from(new Set(records.map((r) => r.section))),
    [records],
  )

  const filteredRecords = useMemo(() => {
    if (sectionFilter === 'All') return records
    return records.filter((r) => r.section === sectionFilter)
  }, [records, sectionFilter])

  const columns = useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor('fullName', {
          header: 'Full Name',
          cell: (info) => (
            <span className="text-body-m font-medium" style={{ fontFamily: 'var(--font-display)' }}>
              {info.getValue()}
            </span>
          ),
        }),
        columnHelper.accessor('birthDate', {
          header: 'Birth Date',
          cell: (info) => (
            <span className="text-body-s whitespace-nowrap tabular-nums">{formatRecordDate(info.getValue())}</span>
          ),
        }),
        columnHelper.accessor('deathDate', {
          header: 'Death Date',
          cell: (info) => (
            <span className="text-body-s whitespace-nowrap tabular-nums">{formatRecordDate(info.getValue())}</span>
          ),
        }),
        columnHelper.accessor('intermentDate', {
          header: 'Interment',
          cell: (info) => (
            <span className="text-body-s whitespace-nowrap tabular-nums">{formatRecordDate(info.getValue())}</span>
          ),
        }),
        columnHelper.accessor('section', {
          header: 'Section',
          cell: (info) => <span className="text-body-s whitespace-nowrap">{info.getValue()}</span>,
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
        columnHelper.display({
          id: 'actions',
          header: 'Actions',
          cell: (info) => {
            const row = info.row.original
            return (
              <div className="flex items-center gap-1.5 whitespace-nowrap">
                <Button
                  size="sm"
                  kind="secondary"
                  leftIcon={<Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
                  onClick={() => {
                    setEditingRecord(row)
                    setModalMode('edit')
                  }}
                >
                  Edit
                </Button>

                {canDelete && (
                  <Button
                    size="sm"
                    kind="ghost"
                    leftIcon={<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
                    className="text-[var(--color-status-error)] hover:bg-[var(--color-status-error-soft)]"
                    onClick={() => setDeletingRecord(row)}
                  >
                    Delete
                  </Button>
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
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-display-l" style={{ color: 'var(--color-ink-primary)' }}>
            Deceased Registry
          </h1>
          <p className="text-body-s" style={{ color: 'var(--color-ink-secondary)' }}>
            Interment records shown on the park map and the public Customer Locator
          </p>
        </div>

        <Button
          disabled={lots.length === 0}
          leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
          onClick={() => {
            setEditingRecord(null)
            setModalMode('create')
          }}
        >
          Add Deceased Record
        </Button>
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
            title="Unable to load deceased registry."
            description="Check your connection, then try again."
            actionLabel="Retry"
            onAction={handleRetryAll}
          />
        </div>
      )}

      {!hasError && (
        <DataTable
            mobileTitleColumn="fullName"
          data={filteredRecords}
          columns={columns}
          isLoading={deceasedQuery.isLoading}
          searchPlaceholder="Search name or lot code"
          emptyMessage="Add a record when an interment is scheduled. It appears on the park map and in the Customer Locator right away."
          hasExternalFilters={sectionFilter !== 'All'}
          onClearFilters={() => setSectionFilter('All')}
          filterSlot={
            <FilterSelect
              aria-label="Filter deceased records by section"
              value={sectionFilter}
              isActive={sectionFilter !== 'All'}
              onChange={(e) => setSectionFilter(e.target.value)}
              options={[
                { value: 'All', label: 'All Sections' },
                ...sectionOptions.map((sec) => ({ value: sec, label: sec })),
              ]}
            />
          }
        />
      )}

      <Modal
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
              toast({
                type: 'success',
                title: mode === 'edit' ? 'Record updated' : 'Record created',
                description:
                  mode === 'edit'
                    ? `Updated ${saved.fullName} (${saved.lotCode}).`
                    : `Added ${saved.fullName} to ${saved.lotCode} (Occupied).`,
              })
            }}
          />
        )}
      </Modal>

      <Modal
        open={Boolean(deletingRecord)}
        kind="destructive"
        title="Delete Deceased Record"
        subtitle="This removes the interment entry from the public Customer Locator."
        onClose={() => setDeletingRecord(null)}
        footer={
          <>
            <Button kind="secondary" onClick={() => setDeletingRecord(null)}>
              Cancel
            </Button>
            <Button
              kind="destructive"
              loading={deleteMutation.isPending}
              leftIcon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
              onClick={() => deletingRecord && deleteMutation.mutate(deletingRecord)}
            >
              Delete Record
            </Button>
          </>
        }
      >
        {deletingRecord && (
          <p className="text-body-s leading-relaxed" style={{ color: 'var(--color-ink-secondary)' }}>
            Are you sure you want to delete the record for{' '}
            <strong style={{ color: 'var(--color-ink-primary)' }}>
              {deletingRecord.fullName}
            </strong>{' '}
            (<span className="text-mono-s">{deletingRecord.lotCode}</span>)?
          </p>
        )}
      </Modal>
    </div>
  )
}
