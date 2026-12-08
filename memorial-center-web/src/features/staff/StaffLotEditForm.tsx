import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Loader2, Save } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { lotService } from '../../services/lotService'
import {
  LOT_STATUSES,
  StaffLotEditSchema,
  type Lot,
  type StaffLotEditValues,
} from '../../types/schemas'

interface StaffLotEditFormProps {
  lot: Lot
  onSaved: (updated: Lot) => void
}

export function StaffLotEditForm({ lot, onSaved }: StaffLotEditFormProps) {
  const queryClient = useQueryClient()

  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<StaffLotEditValues>({
    resolver: zodResolver(StaffLotEditSchema),
    defaultValues: {
      status: lot.status,
      price: lot.price,
      notes: lot.notes ?? '',
    },
  })

  const updateMutation = useMutation({
    mutationFn: (values: StaffLotEditValues) =>
      lotService.update(lot.id, {
        status: values.status,
        price: values.price,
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
      className="space-y-3"
      noValidate
    >
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold" style={{ color: 'var(--color-ink-primary)' }}>
          Edit Lot Record
        </h3>
        <span
          className="text-[11px] font-medium"
          style={{
            fontFamily: 'var(--font-mono)',
            color: 'var(--color-ink-secondary)',
          }}
        >
          {lot.code}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label
            htmlFor="staff-lot-status"
            className="block text-xs font-medium mb-1"
            style={{ color: 'var(--color-ink-primary)' }}
          >
            Status
          </label>
          <select
            id="staff-lot-status"
            {...register('status')}
            className="w-full rounded-lg border px-2.5 py-2 text-xs outline-none cursor-pointer"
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

        <div>
          <label
            htmlFor="staff-lot-price"
            className="block text-xs font-medium mb-1"
            style={{ color: 'var(--color-ink-primary)' }}
          >
            Price (PHP)
          </label>
          <input
            id="staff-lot-price"
            type="number"
            step={1000}
            min={1}
            {...register('price', { valueAsNumber: true })}
            className="w-full rounded-lg border px-2.5 py-2 text-xs outline-none"
            style={{
              fontFamily: 'var(--font-mono)',
              backgroundColor: 'var(--color-surface-card)',
              borderColor: errors.price
                ? 'var(--color-status-maintenance)'
                : 'var(--color-border-subtle)',
              color: 'var(--color-ink-primary)',
            }}
          />
          {errors.price && (
            <p className="mt-1 text-[11px]" style={{ color: 'var(--color-status-maintenance)' }}>
              {errors.price.message}
            </p>
          )}
        </div>
      </div>

      <div>
        <label
          htmlFor="staff-lot-notes"
          className="block text-xs font-medium mb-1"
          style={{ color: 'var(--color-ink-primary)' }}
        >
          Internal Staff Notes
        </label>
        <textarea
          id="staff-lot-notes"
          rows={2}
          {...register('notes')}
          placeholder="Optional maintenance or sales notes…"
          className="w-full rounded-lg border px-2.5 py-2 text-xs outline-none resize-none"
          style={{
            backgroundColor: 'var(--color-surface-card)',
            borderColor: errors.notes
              ? 'var(--color-status-maintenance)'
              : 'var(--color-border-subtle)',
            color: 'var(--color-ink-primary)',
          }}
        />
        {errors.notes && (
          <p className="mt-1 text-[11px]" style={{ color: 'var(--color-status-maintenance)' }}>
            {errors.notes.message}
          </p>
        )}
      </div>

      {updateMutation.isError && (
        <p
          role="alert"
          className="rounded-lg border px-2.5 py-2 text-xs"
          style={{
            backgroundColor: '#FBECEB',
            borderColor: '#E9B9B5',
            color: 'var(--color-status-maintenance)',
          }}
        >
          Failed to save lot changes. Please try again.
        </p>
      )}

      <button
        type="submit"
        disabled={updateMutation.isPending || !isDirty}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-white transition-colors cursor-pointer disabled:opacity-55"
        style={{ backgroundColor: 'var(--color-brand-primary)' }}
      >
        {updateMutation.isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Saving Changes…</span>
          </>
        ) : (
          <>
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Save Lot Changes</span>
          </>
        )}
      </button>
    </form>
  )
}
