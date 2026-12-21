import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Save } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Button } from '../../components/ui/Button'
import { TextArea } from '../../components/ui/TextArea'
import { TextField } from '../../components/ui/TextField'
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
    reset,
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
      className="space-y-3.5"
      noValidate
    >
      <div className="flex items-center justify-between">
        <h3 className="text-heading-m" style={{ color: 'var(--color-ink-primary)' }}>
          Edit Lot Record
        </h3>
        <span className="text-mono-s" style={{ color: 'var(--color-ink-secondary)' }}>
          {lot.code}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="staff-lot-status"
            className="text-label-m"
            style={{ color: 'var(--color-ink-primary)' }}
          >
            Status
          </label>
          <select
            id="staff-lot-status"
            {...register('status')}
            className="h-10 w-full rounded-[var(--radius-md)] border px-3 text-body-s outline-none cursor-pointer"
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

        <TextField
          label="Price (PHP)"
          type="number"
          step={1000}
          min={1}
          error={errors.price?.message}
          className="font-mono"
          {...register('price', { valueAsNumber: true })}
        />
      </div>

      <TextArea
        label="Notes"
        rows={2}
        placeholder="Optional maintenance or sales notes…"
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
          Failed to save lot changes. Please try again.
        </p>
      )}

      <div className="flex items-center gap-2 pt-1">
        {isDirty && (
          <Button kind="secondary" size="sm" onClick={() => reset()}>
            Cancel
          </Button>
        )}
        <Button
          type="submit"
          fullWidth
          disabled={!isDirty}
          loading={updateMutation.isPending}
          leftIcon={<Save className="h-4 w-4" aria-hidden="true" />}
        >
          Save Changes
        </Button>
      </div>
    </form>
  )
}
