import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Receipt } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Button } from '../../../components/ui/Button'
import { Modal } from '../../../components/ui/Modal'
import { TextField } from '../../../components/ui/TextField'
import { useToast } from '../../../components/ui/toastContext'
import { paymentService } from '../../../services/paymentService'
import {
  PAYMENT_METHODS,
  RecordPaymentFormSchema,
  type InstallmentAccount,
  type Inquiry,
  type PaymentRecord,
  type RecordPaymentFormValues,
  type RecordPaymentInput,
} from '../../../types/schemas'
import { formatPhp } from '../../map/mapConfig'
import { installmentPurpose, type PaymentTarget } from './receipts'

interface RecordPaymentDialogProps {
  /** Opens the drawer pre-filled for this hold or installment plan; null closes it. */
  target: PaymentTarget | null
  defaultReceiptNumber: string
  recordedBy: string
  onClose: () => void
}

type Snapshot = {
  payments?: PaymentRecord[]
  inquiries?: Inquiry[]
  installments?: InstallmentAccount[]
}

/**
 * The record-payment drawer used by the Payments page and the Cashier dashboard.
 *
 * Optimistic: the moment the cashier confirms, the new receipt is added to the payments
 * cache (so Recent receipts and Collected today update), a hold leaves Awaiting payment,
 * and an installment plan's overdue count drops. If the save fails, all of it rolls back.
 */
export function RecordPaymentDialog({ target, defaultReceiptNumber, recordedBy, onClose }: RecordPaymentDialogProps) {
  const title = target?.kind === 'installment' ? 'Record installment' : 'Record Payment'
  const subtitle =
    target?.kind === 'installment'
      ? 'Logs the Official Receipt against this installment plan.'
      : 'Logs the Official Receipt, marks the hold Completed, and updates the lot to Sold.'
  return (
    <Modal open={Boolean(target)} title={title} subtitle={subtitle} onClose={onClose} placement="right" maxWidthClass="max-w-[440px]">
      {target && (
        <RecordPaymentForm
          key={target.kind === 'hold' ? target.inquiryId : target.account.lotId}
          target={target}
          defaultReceiptNumber={defaultReceiptNumber}
          recordedBy={recordedBy}
          onDone={onClose}
        />
      )}
    </Modal>
  )
}

function RecordPaymentForm({
  target,
  defaultReceiptNumber,
  recordedBy,
  onDone,
}: {
  target: PaymentTarget
  defaultReceiptNumber: string
  recordedBy: string
  onDone: () => void
}) {
  const queryClient = useQueryClient()
  const { toast } = useToast()
  const isHold = target.kind === 'hold'
  const customerName = isHold ? target.customerName : target.account.customerName
  const lotCode = isHold ? target.lotCode : target.account.lotCode
  const defaultAmount = isHold
    ? target.lotPrice
    : target.account.overdueAmount > 0
      ? target.account.overdueAmount
      : target.account.monthlyAmount

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RecordPaymentFormValues>({
    resolver: zodResolver(RecordPaymentFormSchema),
    defaultValues: { amount: defaultAmount, method: 'Cash', receiptNumber: defaultReceiptNumber },
  })

  function toInput(values: RecordPaymentFormValues): RecordPaymentInput {
    if (target.kind === 'hold') {
      return {
        inquiryId: target.inquiryId,
        lotId: target.lotId,
        lotCode: target.lotCode,
        amount: values.amount,
        method: values.method,
        receiptNumber: values.receiptNumber,
        recordedBy,
        customerName: target.customerName,
        purpose: values.amount >= target.lotPrice ? 'Full payment' : 'Down payment',
      }
    }
    return {
      inquiryId: `PLAN-${target.account.lotCode}`,
      lotId: target.account.lotId,
      lotCode: target.account.lotCode,
      amount: values.amount,
      method: values.method,
      receiptNumber: values.receiptNumber,
      recordedBy,
      customerName: target.account.customerName,
      purpose: installmentPurpose(target.account, values.amount),
    }
  }

  const recordMutation = useMutation({
    mutationFn: (input: RecordPaymentInput) => paymentService.recordPayment(input),
    onMutate: async (input): Promise<Snapshot> => {
      await Promise.all([
        queryClient.cancelQueries({ queryKey: ['payments'] }),
        queryClient.cancelQueries({ queryKey: ['inquiries'] }),
      ])
      const snapshot: Snapshot = {
        payments: queryClient.getQueryData<PaymentRecord[]>(['payments']),
        inquiries: queryClient.getQueryData<Inquiry[]>(['inquiries']),
        installments: queryClient.getQueryData<InstallmentAccount[]>(['payments', 'installment-accounts']),
      }
      const optimistic: PaymentRecord = {
        ...input,
        id: `optimistic-${Date.now()}`,
        receiptNumber: input.receiptNumber || defaultReceiptNumber,
        createdAt: new Date().toISOString(),
      }
      queryClient.setQueryData<PaymentRecord[]>(['payments'], (prev) => [optimistic, ...(prev ?? [])])
      if (target.kind === 'hold') {
        queryClient.setQueryData<Inquiry[]>(['inquiries'], (prev) =>
          prev?.map((i) => (i.id === target.inquiryId ? { ...i, status: 'Completed' } : i)),
        )
      } else {
        const months = Math.max(1, Math.round(input.amount / target.account.monthlyAmount))
        queryClient.setQueryData<InstallmentAccount[]>(['payments', 'installment-accounts'], (prev) =>
          prev?.map((a) => {
            if (a.lotId !== target.account.lotId) return a
            const overdueCount = Math.max(0, a.overdueCount - months)
            return {
              ...a,
              paidCount: Math.min(a.termMonths, a.paidCount + months),
              overdueCount,
              overdueAmount: Math.round(overdueCount * a.monthlyAmount * 100) / 100,
              daysOverdue: overdueCount > 0 ? a.daysOverdue : 0,
            }
          }),
        )
      }
      onDone()
      return snapshot
    },
    onError: (_error, _input, snapshot) => {
      if (snapshot?.payments) queryClient.setQueryData(['payments'], snapshot.payments)
      if (snapshot?.inquiries) queryClient.setQueryData(['inquiries'], snapshot.inquiries)
      if (snapshot?.installments) queryClient.setQueryData(['payments', 'installment-accounts'], snapshot.installments)
      toast({
        type: 'error',
        title: 'Payment not recorded',
        description: `${customerName}’s receipt couldn’t be saved, so it was removed. Please try again.`,
      })
    },
    onSuccess: (created) => {
      toast({
        type: 'success',
        title: 'Payment recorded',
        description:
          target.kind === 'hold'
            ? `${formatPhp(created.amount)} (${created.receiptNumber}) — ${created.lotCode} is now Sold.`
            : `${formatPhp(created.amount)} (${created.receiptNumber}) — ${created.purpose ?? 'installment'} for ${created.lotCode}.`,
      })
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['payments'] })
      void queryClient.invalidateQueries({ queryKey: ['inquiries'] })
      void queryClient.invalidateQueries({ queryKey: ['lots'] })
      void queryClient.invalidateQueries({ queryKey: ['account'] })
    },
  })

  return (
    <form
      onSubmit={(e) => void handleSubmit((values) => recordMutation.mutate(toInput(values)))(e)}
      className="space-y-4"
      noValidate
    >
      <dl
        className="space-y-1.5 rounded-[var(--radius-lg)] border p-3.5 text-body-s"
        style={{ backgroundColor: 'var(--color-surface-subtle)', borderColor: 'var(--color-border-subtle)' }}
      >
        <div className="flex items-center justify-between gap-2">
          <dt style={{ color: 'var(--color-ink-secondary)' }}>Customer</dt>
          <dd className="font-semibold text-right">{customerName}</dd>
        </div>
        <div className="flex items-center justify-between gap-2">
          <dt style={{ color: 'var(--color-ink-secondary)' }}>Lot Code</dt>
          <dd className="text-mono-s font-semibold">{lotCode}</dd>
        </div>
        {target.kind === 'installment' && (
          <div className="flex items-center justify-between gap-2">
            <dt style={{ color: 'var(--color-ink-secondary)' }}>Plan</dt>
            <dd className="tabular-nums">
              {target.account.paidCount} of {target.account.termMonths} paid · {formatPhp(target.account.monthlyAmount)}/month
            </dd>
          </div>
        )}
      </dl>

      <TextField
        label="Amount (PHP)"
        type="number"
        step={0.01}
        min={1}
        error={errors.amount?.message}
        className="font-mono"
        helperText={target.kind === 'installment' && target.account.overdueCount > 0 ? `${target.account.overdueCount} month(s) overdue` : undefined}
        {...register('amount', { valueAsNumber: true })}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="pay-method" className="text-label-m" style={{ color: 'var(--color-ink-primary)' }}>
            Payment Method
          </label>
          <select
            id="pay-method"
            {...register('method')}
            className="h-10 w-full cursor-pointer rounded-[var(--radius-md)] border px-3 text-body-m outline-none"
            style={{
              backgroundColor: 'var(--color-surface-card)',
              borderColor: 'var(--color-border-subtle)',
              color: 'var(--color-ink-primary)',
            }}
          >
            {PAYMENT_METHODS.map((method) => (
              <option key={method} value={method}>
                {method}
              </option>
            ))}
          </select>
        </div>

        <TextField
          label="Receipt Number"
          type="text"
          error={errors.receiptNumber?.message}
          className="font-mono"
          {...register('receiptNumber')}
        />
      </div>

      <div className="flex items-center justify-end gap-2 pt-2">
        <Button kind="secondary" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" loading={recordMutation.isPending} leftIcon={<Receipt className="h-4 w-4" aria-hidden="true" />}>
          Confirm Payment
        </Button>
      </div>
    </form>
  )
}
