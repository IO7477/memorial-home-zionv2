import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, Eye, EyeOff, Lock, ShieldAlert } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { TextField } from '../../components/ui/TextField'
import { useToast } from '../../components/ui/toastContext'
import { authService, AuthServiceError } from '../../services/authService'
import {
  ResetPasswordSchema,
  type ResetPasswordFormValues,
} from '../../types/schemas'
import { AuthSplitLayout } from './AuthSplitLayout'

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { toast } = useToast()
  const token = searchParams.get('token') ?? ''

  const [isSaving, setIsSaving] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [tokenError, setTokenError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(ResetPasswordSchema),
    defaultValues: {
      password: '',
      confirmPassword: '',
    },
  })

  async function onSubmit(values: ResetPasswordFormValues) {
    if (!token) {
      setTokenError(
        'This reset link is missing or has expired. Please request a new reset link.',
      )
      return
    }

    setIsSaving(true)
    setTokenError(null)
    try {
      await authService.resetPassword(token, values.password)
      toast({
        type: 'success',
        title: 'Password updated',
        description: 'You can now sign in with your new password.',
      })
      navigate('/login', { replace: true })
    } catch (err) {
      if (err instanceof AuthServiceError) {
        setTokenError(err.message)
      } else {
        setTokenError('Unable to save your new password. Please try again.')
      }
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <AuthSplitLayout>
      <div className="flex flex-col gap-5">
        <div className="space-y-2">
          <p
            className="text-[12px] font-semibold uppercase tracking-[0.14em]"
            style={{ color: 'var(--color-brand-accent)' }}
          >
            New Password
          </p>
          <h1
            className="text-display-l"
            style={{ color: 'var(--color-ink-primary)' }}
          >
            Set a new password
          </h1>
          <p
            className="text-body-s leading-relaxed"
            style={{ color: 'var(--color-ink-secondary)' }}
          >
            Use at least 8 characters with a number. You’ll sign in with it from now on.
          </p>
        </div>

        {(tokenError || !token) && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-[var(--radius-lg)] border p-3.5 text-body-s"
            style={{
              backgroundColor: 'var(--color-status-warning-soft)',
              borderColor: 'var(--color-lot-reserved-border)',
              color: 'var(--color-ink-primary)',
            }}
          >
            <ShieldAlert
              className="mt-0.5 h-4 w-4 shrink-0"
              style={{ color: 'var(--color-status-warning)' }}
              aria-hidden="true"
            />
            <span>
              {tokenError ??
                'No reset token was found in this link. Request a fresh link to continue.'}
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
          <TextField
            label="New password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="••••••••••"
            disabled={isSaving}
            leftIcon={<Lock className="h-[18px] w-[18px]" />}
            error={errors.password?.message}
            className="h-[46px] rounded-[var(--radius-lg)]"
            rightSlot={
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] transition-colors hover:bg-[var(--color-surface-subtle)] cursor-pointer"
                style={{ color: 'var(--color-ink-secondary)' }}
              >
                {showPassword ? (
                  <EyeOff className="h-[18px] w-[18px]" aria-hidden="true" />
                ) : (
                  <Eye className="h-[18px] w-[18px]" aria-hidden="true" />
                )}
              </button>
            }
            {...register('password')}
          />

          <TextField
            label="Confirm new password"
            type={showConfirm ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="••••••••••"
            disabled={isSaving}
            leftIcon={<Lock className="h-[18px] w-[18px]" />}
            error={errors.confirmPassword?.message}
            className="h-[46px] rounded-[var(--radius-lg)]"
            rightSlot={
              <button
                type="button"
                onClick={() => setShowConfirm((prev) => !prev)}
                aria-label={showConfirm ? 'Hide password' : 'Show password'}
                className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] transition-colors hover:bg-[var(--color-surface-subtle)] cursor-pointer"
                style={{ color: 'var(--color-ink-secondary)' }}
              >
                {showConfirm ? (
                  <EyeOff className="h-[18px] w-[18px]" aria-hidden="true" />
                ) : (
                  <Eye className="h-[18px] w-[18px]" aria-hidden="true" />
                )}
              </button>
            }
            {...register('confirmPassword')}
          />

          <Button
            type="submit"
            fullWidth
            loading={isSaving}
            className="h-12 rounded-[var(--radius-lg)] text-[15px] font-semibold mt-1"
          >
            {isSaving ? 'Saving password…' : 'Save password'}
          </Button>
        </form>

        <div className="flex flex-wrap items-center gap-2 text-body-s">
          <span style={{ color: 'var(--color-ink-secondary)' }}>Link expired?</span>
          <Link
            to="/login/forgot"
            className="inline-flex items-center gap-1 font-medium hover:underline"
            style={{ color: 'var(--color-brand-primary)' }}
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Request a new reset link</span>
          </Link>
        </div>
      </div>
    </AuthSplitLayout>
  )
}
