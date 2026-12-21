import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, Mail, MailCheck } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { TextField } from '../../components/ui/TextField'
import { authService } from '../../services/authService'
import {
  ForgotPasswordSchema,
  type ForgotPasswordFormValues,
} from '../../types/schemas'
import { AuthSplitLayout } from './AuthSplitLayout'

export function ForgotPasswordPage() {
  const [isSending, setIsSending] = useState(false)
  const [sentInfo, setSentInfo] = useState<{ email: string; resetToken: string } | null>(
    null,
  )
  const [submitError, setSubmitError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(ForgotPasswordSchema),
    defaultValues: { email: '' },
  })

  async function onSubmit(values: ForgotPasswordFormValues) {
    setIsSending(true)
    setSubmitError(null)
    try {
      const result = await authService.requestPasswordReset(values.email)
      setSentInfo({ email: result.email, resetToken: result.resetToken })
    } catch {
      setSubmitError('Unable to send a reset link right now. Please try again.')
    } finally {
      setIsSending(false)
    }
  }

  if (sentInfo) {
    return (
      <AuthSplitLayout>
        <div className="flex flex-col gap-5">
          <span
            className="flex h-12 w-12 items-center justify-center rounded-full"
            style={{
              backgroundColor: 'var(--color-surface-subtle)',
              color: 'var(--color-brand-primary)',
            }}
            aria-hidden="true"
          >
            <MailCheck className="h-6 w-6" />
          </span>

          <div className="space-y-2">
            <p
              className="text-[12px] font-semibold uppercase tracking-[0.14em]"
              style={{ color: 'var(--color-brand-accent)' }}
            >
              Check Your Email
            </p>
            <h1
              className="text-display-l"
              style={{ color: 'var(--color-ink-primary)' }}
            >
              Reset link sent
            </h1>
            <p
              className="text-body-s leading-relaxed"
              style={{ color: 'var(--color-ink-secondary)' }}
            >
              We sent a link to{' '}
              <strong style={{ color: 'var(--color-ink-primary)' }}>
                {sentInfo.email}
              </strong>
              . It expires in 30 minutes. Didn’t get it? Check your spam folder, or send
              it again.
            </p>
          </div>

          <Link to="/login" className="w-full">
            <Button fullWidth className="h-12 rounded-[var(--radius-lg)] text-[15px] font-semibold">
              Back to sign in
            </Button>
          </Link>

          <button
            type="button"
            onClick={() => setSentInfo(null)}
            className="w-fit text-body-s font-medium hover:underline cursor-pointer"
            style={{ color: 'var(--color-brand-primary)' }}
          >
            Send to a different email
          </button>

          <div
            className="rounded-[var(--radius-lg)] px-4 py-4 space-y-1"
            style={{ backgroundColor: 'var(--color-surface-subtle)' }}
          >
            <p
              className="text-label-s font-semibold"
              style={{ color: 'var(--color-ink-primary)' }}
            >
              Still stuck?
            </p>
            <p
              className="text-body-s leading-relaxed"
              style={{ color: 'var(--color-ink-secondary)' }}
            >
              Call the park office at (075) 582-4190, Mon–Sat, 8 AM–5 PM.
            </p>
          </div>

          {import.meta.env.DEV && (
            <div
              className="rounded-[var(--radius-md)] border border-dashed p-3 text-caption"
              style={{
                borderColor: 'var(--color-border-subtle)',
                color: 'var(--color-ink-secondary)',
              }}
            >
              Dev preview link:{' '}
              <Link
                to={`/login/reset?token=${encodeURIComponent(sentInfo.resetToken)}`}
                className="font-medium underline"
                style={{ color: 'var(--color-brand-primary)' }}
              >
                Open set new password page
              </Link>
            </div>
          )}
        </div>
      </AuthSplitLayout>
    )
  }

  return (
    <AuthSplitLayout>
      <div className="flex flex-col gap-5">
        <div className="space-y-2">
          <p
            className="text-[12px] font-semibold uppercase tracking-[0.14em]"
            style={{ color: 'var(--color-brand-accent)' }}
          >
            Reset Password
          </p>
          <h1
            className="text-display-l"
            style={{ color: 'var(--color-ink-primary)' }}
          >
            Forgot your password?
          </h1>
          <p
            className="text-body-s leading-relaxed"
            style={{ color: 'var(--color-ink-secondary)' }}
          >
            Enter the email you sign in with. We’ll send you a link to set a new
            password.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
          <TextField
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="name@example.com"
            disabled={isSending}
            leftIcon={<Mail className="h-[18px] w-[18px]" />}
            error={errors.email?.message ?? submitError ?? undefined}
            className="h-[46px] rounded-[var(--radius-lg)]"
            {...register('email')}
          />

          <Button
            type="submit"
            fullWidth
            loading={isSending}
            className="h-12 rounded-[var(--radius-lg)] text-[15px] font-semibold mt-1"
          >
            {isSending ? 'Sending reset link…' : 'Send reset link'}
          </Button>
        </form>

        <div className="flex items-center gap-2 text-body-s">
          <span style={{ color: 'var(--color-ink-secondary)' }}>Remembered it?</span>
          <Link
            to="/login"
            className="inline-flex items-center gap-1 font-medium hover:underline"
            style={{ color: 'var(--color-brand-primary)' }}
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to sign in</span>
          </Link>
        </div>
      </div>
    </AuthSplitLayout>
  )
}
