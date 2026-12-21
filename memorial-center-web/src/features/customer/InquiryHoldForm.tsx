import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Send } from 'lucide-react'
import { useForm, useWatch } from 'react-hook-form'
import { Button } from '../../components/ui/Button'
import { TextArea } from '../../components/ui/TextArea'
import { TextField } from '../../components/ui/TextField'
import { inquiryService } from '../../services/inquiryService'
import {
  CustomerInquiryFormSchema,
  type CustomerInquiryFormValues,
  type Inquiry,
  type InquiryType,
  type Lot,
} from '../../types/schemas'

interface InquiryHoldFormProps {
  lot: Lot
  initialType?: InquiryType
  onCancel?: () => void
  onSubmitted: (inquiry: Inquiry) => void
}

export function InquiryHoldForm({
  lot,
  initialType = 'Hold Request',
  onCancel,
  onSubmitted,
}: InquiryHoldFormProps) {
  const queryClient = useQueryClient()

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors },
  } = useForm<CustomerInquiryFormValues>({
    resolver: zodResolver(CustomerInquiryFormSchema),
    defaultValues: {
      customerName: '',
      customerEmail: '',
      customerPhone: '',
      type: initialType,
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
      className="space-y-3.5"
      noValidate
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-heading-m" style={{ color: 'var(--color-ink-primary)' }}>
            {selectedType === 'Hold Request'
              ? 'Request a 7-day hold'
              : 'Send a general inquiry'}
          </h3>
          <p className="mt-0.5 text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
            <span className="text-mono-s">{lot.code}</span> · {lot.section}
          </p>
        </div>

        {onCancel && (
          <Button
            kind="ghost"
            size="sm"
            onClick={onCancel}
            leftIcon={<ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            Back
          </Button>
        )}
      </div>

      {/* 2-Option Segmented Toggle */}
      <div className="space-y-1.5">
        <span className="block text-label-s" style={{ color: 'var(--color-ink-primary)' }}>
          Request Type
        </span>
        <div
          role="group"
          aria-label="Request Type"
          className="grid grid-cols-2 gap-1 rounded-[var(--radius-md)] p-1"
          style={{ backgroundColor: 'var(--color-surface-subtle)' }}
        >
          {(
            [
              { value: 'Inquiry', label: 'General Inquiry' },
              { value: 'Hold Request', label: '7-Day Hold Request' },
            ] as const
          ).map((option) => {
            const active = selectedType === option.value
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => setValue('type', option.value, { shouldValidate: true })}
                className="rounded-[var(--radius-sm)] px-2 py-2 text-caption font-semibold transition-colors cursor-pointer"
                style={{
                  backgroundColor: active
                    ? 'var(--color-brand-primary)'
                    : 'transparent',
                  color: active
                    ? 'var(--color-ink-inverse)'
                    : 'var(--color-ink-secondary)',
                }}
              >
                {option.label}
              </button>
            )
          })}
        </div>
      </div>

      <TextField
        label="Full Name"
        type="text"
        placeholder="e.g. Maria Clara Santos"
        disabled={createMutation.isPending}
        error={errors.customerName?.message}
        {...register('customerName')}
      />

      <TextField
        label="Mobile Number"
        type="tel"
        placeholder="+63 917 555 0199"
        disabled={createMutation.isPending}
        error={errors.customerPhone?.message}
        {...register('customerPhone')}
      />

      <TextField
        label="Email Address"
        type="email"
        placeholder="name@example.com"
        disabled={createMutation.isPending}
        error={errors.customerEmail?.message}
        {...register('customerEmail')}
      />

      <TextArea
        label="Message (Optional)"
        rows={2}
        placeholder="Preferred site visit date or questions..."
        helperText="Optional. Our Rosales advisor replies within 24 hours."
        disabled={createMutation.isPending}
        error={errors.notes?.message}
        {...register('notes')}
      />

      {createMutation.isError && (
        <p
          role="alert"
          className="rounded-[var(--radius-md)] border px-3 py-2 text-caption"
          style={{
            backgroundColor: 'var(--color-status-error-soft)',
            borderColor: 'var(--color-lot-maintenance-border)',
            color: 'var(--color-status-error)',
          }}
        >
          Could not submit request. Please try again.
        </p>
      )}

      <Button
        type="submit"
        fullWidth
        loading={createMutation.isPending}
        leftIcon={<Send className="h-3.5 w-3.5" aria-hidden="true" />}
      >
        {selectedType === 'Hold Request' ? 'Submit Hold Request' : 'Submit Request'}
      </Button>

      <p
        className="text-center text-caption"
        style={{ color: 'var(--color-ink-secondary)' }}
      >
        Our Rosales advisor will confirm your request within 24 hours.
      </p>
    </form>
  )
}
