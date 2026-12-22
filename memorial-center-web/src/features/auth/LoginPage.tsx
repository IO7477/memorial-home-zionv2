import { zodResolver } from '@hookform/resolvers/zod'
import { animate } from 'animejs'
import { useQuery } from '@tanstack/react-query'
import { Eye, EyeOff, KeyRound, Lock, LogIn, Mail, ShieldAlert } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { TextField } from '../../components/ui/TextField'
import { AuthServiceError, authService } from '../../services/authService'
import { SignInSchema, type SignInFormValues } from '../../types/schemas'
import { prefersReducedMotion } from '../../utils/motion'
import { useAuth } from './authContext'
import { AuthSplitLayout } from './AuthSplitLayout'

function formatRemainingTime(lockedUntil: number): string {
  const diffSec = Math.max(0, Math.ceil((lockedUntil - Date.now()) / 1000))
  const mins = Math.floor(diffSec / 60)
  const secs = diffSec % 60
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

export function LoginPage() {
  const { user, isLoading, isPending, signIn } = useAuth()
  const navigate = useNavigate()
  const formRef = useRef<HTMLDivElement | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [lockedUntil, setLockedUntil] = useState<number | null>(null)
  const [nowMs, setNowMs] = useState<number | null>(null)
  const [passwordError, setPasswordError] = useState<string | null>(null)

  const showSampleAccounts = import.meta.env.VITE_SHOW_SAMPLE_ACCOUNTS !== 'false'
  const sampleAccountsQuery = useQuery({
    queryKey: ['auth', 'sample-accounts'],
    queryFn: () => authService.getSampleAccounts(),
    enabled: showSampleAccounts,
  })

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<SignInFormValues>({
    resolver: zodResolver(SignInSchema),
    defaultValues: {
      email: '',
      password: '',
      keepSignedIn: false,
    },
  })

  useEffect(() => {
    const el = formRef.current
    if (!el || prefersReducedMotion()) return
    const anim = animate(el, {
      opacity: [0, 1],
      translateY: [10, 0],
      duration: 240,
      ease: 'outQuad',
    })
    return () => {
      anim.revert()
    }
  }, [])

  useEffect(() => {
    if (!lockedUntil) return
    const timer = window.setInterval(() => {
      const current = Date.now()
      if (lockedUntil <= current) {
        setLockedUntil(null)
        setNowMs(null)
        setPasswordError(null)
        return
      }
      setNowMs(current)
    }, 1000)
    return () => window.clearInterval(timer)
  }, [lockedUntil])

  const lockCountdown =
    lockedUntil && nowMs && lockedUntil > nowMs
      ? formatRemainingTime(lockedUntil)
      : null

  if (!isLoading && user) {
    return <Navigate to={user.role === 'Customer' ? '/account' : '/staff'} replace />
  }

  async function onSubmit(values: SignInFormValues) {
    setPasswordError(null)
    try {
      const signedIn = await signIn(values.email, values.password, values.keepSignedIn)
      navigate(signedIn.role === 'Customer' ? '/account' : '/staff', { replace: true })
    } catch (err) {
      if (err instanceof AuthServiceError) {
        if (err.code === 'ACCOUNT_LOCKED') {
          if (err.lockedUntil) {
            setLockedUntil(err.lockedUntil)
            setNowMs(err.lockedUntil - 15 * 60 * 1000)
          }
          setPasswordError(err.message)
          return
        }
        setPasswordError(err.message)
        return
      }
      setPasswordError('Unable to sign in right now. Please try again.')
    }
  }

  const isLocked = lockedUntil !== null

  function signInAs(email: string, password: string) {
    setValue('email', email, { shouldValidate: true })
    setValue('password', password, { shouldValidate: true })
    void onSubmit({ email, password, keepSignedIn: false })
  }

  return (
    <AuthSplitLayout>
      <div ref={formRef} className="flex flex-col gap-5">
        <div className="space-y-2">
          <p
            className="text-[12px] font-semibold uppercase tracking-[0.14em]"
            style={{ color: 'var(--color-brand-accent)' }}
          >
            Welcome Back
          </p>
          <h1
            className="text-display-l"
            style={{ color: 'var(--color-ink-primary)' }}
          >
            Sign in to your account
          </h1>
        </div>

        {isLocked && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-[var(--radius-lg)] border p-4"
            style={{
              backgroundColor: 'var(--color-status-error-soft)',
              borderColor: 'var(--color-lot-maintenance-border)',
              color: 'var(--color-status-error)',
            }}
          >
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div className="space-y-1 text-body-s">
              <p className="font-semibold">Your account is locked</p>
              <p style={{ color: 'var(--color-ink-primary)' }}>
                5 wrong passwords in a row. Ask the park office to unlock it, or reset
                your password to get back in.
              </p>
              {lockCountdown && (
                <p className="text-caption font-medium" style={{ fontFamily: 'var(--font-mono)' }}>
                  Try again in {lockCountdown}
                </p>
              )}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
          <TextField
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="name@example.com"
            disabled={isPending}
            leftIcon={<Mail className="h-[18px] w-[18px]" />}
            error={errors.email?.message}
            className="h-[46px] rounded-[var(--radius-lg)]"
            {...register('email', {
              onChange: () => {
                if (isLocked) {
                  setLockedUntil(null)
                  setPasswordError(null)
                }
              },
            })}
          />

          <TextField
            label="Password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="••••••••••"
            disabled={isPending}
            leftIcon={<Lock className="h-[18px] w-[18px]" />}
            error={errors.password?.message ?? passwordError ?? undefined}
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
            {...register('password', {
              onChange: () => {
                if (passwordError && !isLocked) setPasswordError(null)
              },
            })}
          />

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <label
              className="inline-flex items-center gap-2 text-body-s cursor-pointer select-none"
              style={{ color: 'var(--color-ink-primary)' }}
            >
              <input
                type="checkbox"
                className="h-4 w-4 rounded-[var(--radius-sm)] accent-[var(--color-brand-primary)]"
                {...register('keepSignedIn')}
              />
              <span>Keep me signed in</span>
            </label>

            <Link
              to="/login/forgot"
              className="text-body-s font-medium hover:underline"
              style={{ color: 'var(--color-brand-primary)' }}
            >
              Forgot password?
            </Link>
          </div>

          <Button
            type="submit"
            fullWidth
            loading={isPending}
            disabled={isPending}
            className="h-12 rounded-[var(--radius-lg)] text-[15px] font-semibold mt-1"
          >
            {isPending ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>

        {showSampleAccounts && sampleAccountsQuery.data && sampleAccountsQuery.data.length > 0 && (
          <section
            aria-labelledby="sample-accounts-heading"
            className="rounded-[var(--radius-lg)] border"
            style={{ borderColor: 'var(--color-border-subtle)', backgroundColor: 'var(--color-surface-card)' }}
          >
            <div
              className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3"
              style={{ borderColor: 'var(--color-border-subtle)' }}
            >
              <h2 id="sample-accounts-heading" className="text-label-m" style={{ color: 'var(--color-ink-primary)' }}>
                Sample accounts
              </h2>
              <p className="inline-flex items-center gap-1.5 text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                Password for all:{' '}
                <code className="text-mono-s font-semibold" style={{ color: 'var(--color-ink-primary)' }}>
                  {sampleAccountsQuery.data[0].password}
                </code>
              </p>
            </div>
            <ul className="divide-y divide-[var(--color-border-subtle)]">
              {sampleAccountsQuery.data.map((acct) => (
                <li key={acct.email} className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 text-body-s">
                      <span className="font-semibold" style={{ color: 'var(--color-ink-primary)' }}>
                        {acct.role}
                      </span>
                      <span className="truncate" style={{ color: 'var(--color-ink-secondary)' }}>
                        {acct.name}
                      </span>
                    </p>
                    <p className="truncate text-mono-s" style={{ color: 'var(--color-ink-secondary)' }}>
                      {acct.email}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    kind="secondary"
                    disabled={isPending}
                    leftIcon={<LogIn className="h-3.5 w-3.5" aria-hidden="true" />}
                    onClick={() => signInAs(acct.email, acct.password)}
                    aria-label={`Sign in as ${acct.role}, ${acct.name}`}
                  >
                    Sign in
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div
          className="rounded-[var(--radius-lg)] px-4 py-5 space-y-1.5"
          style={{ backgroundColor: 'var(--color-surface-subtle)' }}
        >
          <p
            className="text-label-s font-semibold"
            style={{ color: 'var(--color-ink-primary)' }}
          >
            No account yet?
          </p>
          <p
            className="text-body-s leading-[1.5]"
            style={{ color: 'var(--color-ink-secondary)' }}
          >
            Lot owners get their sign-in from the park office when a lot is purchased.
          </p>
        </div>
      </div>
    </AuthSplitLayout>
  )
}
