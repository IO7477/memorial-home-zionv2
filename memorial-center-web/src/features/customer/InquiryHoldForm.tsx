import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Loader2, Send } from 'lucide-react'
import { useForm, useWatch } from 'react-hook-form'
import { inquiryService } from '../../services/inquiryService'
import {
  CustomerInquiryFormSchema,
  INQUIRY_TYPES,
  type CustomerInquiryFormValues,
  type Inquiry,
  type Lot,
} from '../../types/schemas'

interface InquiryHoldFormProps {
  lot: Lot
  onSubmitted: (inquiry: Inquiry) => void
}

export function InquiryHoldForm({ lot, onSubmitted }: InquiryHoldFormProps) {
  const queryClient = useQueryClient()

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<CustomerInquiryFormValues>({
    resolver: zodResolver(CustomerInquiryFormSchema),
    defaultValues: {
      customerName: '',
      customerEmail: '',
      customerPhone: '',
      type: 'Inquiry',
      notes: '',
    },
  })

  const selectedType = useWatch({ control, name: 'type' })

  const createMutation = useMutation({
    mutationFn: (values: CustomerInquiryFormValues) =>
      inquiryService.create({
        lotId: lot.id,
        lotCode: lot.code,
        customerName: values.customerName,
        customerEmail: values.customerEmail,
        customerPhone: values.customerPhone,
        type: values.type,
        notes: values.notes?.trim() ?? '',
      }),
    onSuccess: async (created) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['lots'] }),
        queryClient.invalidateQueries({ queryKey: ['inquiries'] }),
      ])
      onSubmitted(created)
    },
  })

  return (
    <form
      onSubmit={(e) => void handleSubmit((values) => createMutation.mutate(values))(e)}
      className="space-y-3"
      noValidate
    >
      <div>
        <h3
          className="text-sm font-semibold"
          style={{ color: 'var(--color-ink-primary)' }}
        >
          Inquire or Request Lot Hold
        </h3>
        <p className="mt-0.5 text-xs" style={{ color: 'var(--color-ink-secondary)' }}>
          Submit a general question or place a temporary reservation on{' '}
          <span style={{ fontFamily: 'var(--font-mono)' }}>{lot.code}</span>.
        </p>
      </div>

      <div>
        <label
          htmlFor="inq-type"
          className="block text-xs font-medium mb-1"
          style={{ color: 'var(--color-ink-primary)' }}
        >
          Request Type
        </label>
        <select
          id="inq-type"
          {...register('type')}
          className="w-full rounded-lg border px-2.5 py-2 text-xs outline-none"
          style={{
            backgroundColor: 'var(--color-surface-card)',
            borderColor: 'var(--color-border-subtle)',
            color: 'var(--color-ink-primary)',
          }}
        >
          {INQUIRY_TYPES.map((typeOption) => (
            <option key={typeOption} value={typeOption}>
              {typeOption}
            </option>
          ))}
        </select>
        {selectedType === 'Hold Request' && (
          <p
            className="mt-1 rounded-md px-2 py-1 text-[11px]"
            style={{
              backgroundColor: 'var(--color-brand-accent-soft)',
              color: 'var(--color-ink-primary)',
            }}
          >
            Submitting a Hold Request marks this lot as Reserved while our staff contacts you.
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="inq-name"
          className="block text-xs font-medium mb-1"
          style={{ color: 'var(--color-ink-primary)' }}
        >
          Full Name
        </label>
        <input
          id="inq-name"
          type="text"
          {...register('customerName')}
          placeholder="e.g. Maria Clara Santos"
          className="w-full rounded-lg border px-2.5 py-2 text-xs outline-none"
          style={{
            backgroundColor: 'var(--color-surface-card)',
            borderColor: errors.customerName
              ? 'var(--color-status-maintenance)'
              : 'var(--color-border-subtle)',
            color: 'var(--color-ink-primary)',
          }}
        />
        {errors.customerName && (
          <p className="mt-1 text-[11px]" style={{ color: 'var(--color-status-maintenance)' }}>
            {errors.customerName.message}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label
            htmlFor="inq-email"
            className="block text-xs font-medium mb-1"
            style={{ color: 'var(--color-ink-primary)' }}
          >
            Email
          </label>
          <input
            id="inq-email"
            type="email"
            {...register('customerEmail')}
            placeholder="name@example.com"
            className="w-full rounded-lg border px-2.5 py-2 text-xs outline-none"
            style={{
              backgroundColor: 'var(--color-surface-card)',
              borderColor: errors.customerEmail
                ? 'var(--color-status-maintenance)'
                : 'var(--color-border-subtle)',
              color: 'var(--color-ink-primary)',
            }}
          />
          {errors.customerEmail && (
            <p className="mt-1 text-[11px]" style={{ color: 'var(--color-status-maintenance)' }}>
              {errors.customerEmail.message}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="inq-phone"
            className="block text-xs font-medium mb-1"
            style={{ color: 'var(--color-ink-primary)' }}
          >
            Phone Number
          </label>
          <input
            id="inq-phone"
            type="tel"
            {...register('customerPhone')}
            placeholder="+63 917 555 0199"
            className="w-full rounded-lg border px-2.5 py-2 text-xs outline-none"
            style={{
              backgroundColor: 'var(--color-surface-card)',
              borderColor: errors.customerPhone
                ? 'var(--color-status-maintenance)'
                : 'var(--color-border-subtle)',
              color: 'var(--color-ink-primary)',
            }}
          />
          {errors.customerPhone && (
            <p className="mt-1 text-[11px]" style={{ color: 'var(--color-status-maintenance)' }}>
              {errors.customerPhone.message}
            </p>
          )}
        </div>
      </div>

      <div>
        <label
          htmlFor="inq-notes"
          className="block text-xs font-medium mb-1"
          style={{ color: 'var(--color-ink-primary)' }}
        >
          Notes <span style={{ color: 'var(--color-ink-secondary)' }}>(optional)</span>
        </label>
        <textarea
          id="inq-notes"
          rows={2}
          {...register('notes')}
          placeholder="Preferred schedule for site visit or questions…"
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

      {createMutation.isError && (
        <p
          role="alert"
          className="rounded-lg border px-2.5 py-2 text-xs"
          style={{
            backgroundColor: '#FBECEB',
            borderColor: '#E9B9B5',
            color: 'var(--color-status-maintenance)',
          }}
        >
          Could not submit request. Please try again.
        </p>
      )}

      <button
        type="submit"
        disabled={createMutation.isPending}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-white transition-colors cursor-pointer disabled:opacity-60"
        style={{ backgroundColor: 'var(--color-brand-primary)' }}
      >
        {createMutation.isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Submitting…</span>
          </>
        ) : (
          <>
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {selectedType === 'Hold Request' ? 'Submit Hold Request' : 'Send Inquiry'}
            </span>
          </>
        )}
      </button>
    </form>
  )
}
