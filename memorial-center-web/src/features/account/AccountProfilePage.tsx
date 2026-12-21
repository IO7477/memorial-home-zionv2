import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { LogOut, Phone, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { DataState } from '../../components/ui/DataState'
import { Modal } from '../../components/ui/Modal'
import { TextField } from '../../components/ui/TextField'
import { useToast } from '../../components/ui/toastContext'
import { accountService } from '../../services/accountService'
import {
  ChangePasswordFormSchema,
  CustomerProfileFormSchema,
  type ChangePasswordFormValues,
  type CustomerProfileFormValues,
  type CustomerReminders,
} from '../../types/schemas'
import { useAuth } from '../auth/authContext'

export function AccountProfilePage() {
  const { user, signOut } = useAuth()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { toast } = useToast()
  const [passwordModalOpen, setPasswordModalOpen] = useState(false)

  const profileQuery = useQuery({
    queryKey: ['account', 'profile', user?.id],
    queryFn: () => accountService.getProfile(),
    enabled: user?.role === 'Customer',
  })

  const profileForm = useForm<CustomerProfileFormValues>({
    resolver: zodResolver(CustomerProfileFormSchema),
    defaultValues: {
      fullName: '',
      email: '',
      phone: '',
      address: '',
    },
  })

  const passwordForm = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(ChangePasswordFormSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  })

  useEffect(() => {
    if (profileQuery.data) {
      profileForm.reset({
        fullName: profileQuery.data.fullName,
        email: profileQuery.data.email,
        phone: profileQuery.data.phone,
        address: profileQuery.data.address,
      })
    }
  }, [profileQuery.data, profileForm])

  const saveProfileMutation = useMutation({
    mutationFn: (values: CustomerProfileFormValues) => accountService.updateProfile(values),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['account'] })
      void queryClient.invalidateQueries({ queryKey: ['auth', 'currentUser'] })
      toast({
        type: 'success',
        title: 'Profile updated',
        description: 'Your contact details have been saved.',
      })
    },
    onError: () => {
      toast({
        type: 'error',
        title: 'Could not save profile',
        description: 'Please try again.',
      })
    },
  })

  const toggleReminderMutation = useMutation({
    mutationFn: (patch: Partial<CustomerReminders>) => accountService.updateReminders(patch),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['account', 'profile', user?.id] })
      toast({ type: 'success', title: 'Reminder preference updated' })
    },
  })

  const changePasswordMutation = useMutation({
    mutationFn: (values: ChangePasswordFormValues) =>
      accountService.changePassword(values.currentPassword, values.newPassword),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['account', 'profile', user?.id] })
      passwordForm.reset()
      setPasswordModalOpen(false)
      toast({
        type: 'success',
        title: 'Password changed',
        description: 'Use your new password next time you sign in.',
      })
    },
    onError: (err) => {
      passwordForm.setError('currentPassword', {
        message: err instanceof Error ? err.message : 'Unable to change password.',
      })
    },
  })

  async function handleSignOut() {
    await signOut()
    navigate('/login', { replace: true })
  }

  if (profileQuery.isLoading) {
    return (
      <div className="space-y-5">
        <div className="h-10 w-52 animate-pulse rounded-[var(--radius-md)] bg-[var(--color-surface-subtle)]" />
        <div className="h-64 animate-pulse rounded-[var(--radius-xl)] bg-[var(--color-surface-subtle)]/50" />
      </div>
    )
  }

  if (profileQuery.isError || !profileQuery.data) {
    return (
      <DataState
        kind="error"
        title="Unable to load your profile."
        onAction={() => void profileQuery.refetch()}
      />
    )
  }

  const profile = profileQuery.data

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-display-l" style={{ color: 'var(--color-ink-primary)' }}>
          Profile
        </h1>
        <p className="text-body-s" style={{ color: 'var(--color-ink-secondary)' }}>
          Your contact details and sign-in settings
        </p>
      </header>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Personal Details Form */}
        <section
          className="lg:col-span-2 rounded-[var(--radius-xl)] border p-6 space-y-5"
          style={{
            backgroundColor: 'var(--color-surface-card)',
            borderColor: 'var(--color-border-subtle)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div>
            <h2 className="text-heading-m" style={{ color: 'var(--color-ink-primary)' }}>
              Personal details
            </h2>
            <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
              The park uses these to reach you about payments and holds
            </p>
          </div>

          <form
            onSubmit={profileForm.handleSubmit((values) => saveProfileMutation.mutate(values))}
            noValidate
            className="space-y-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label="Full name"
                error={profileForm.formState.errors.fullName?.message}
                {...profileForm.register('fullName')}
              />
              <TextField
                label="Email address"
                type="email"
                error={profileForm.formState.errors.email?.message}
                {...profileForm.register('email')}
              />
              <TextField
                label="Mobile number"
                type="tel"
                error={profileForm.formState.errors.phone?.message}
                {...profileForm.register('phone')}
              />
              <TextField
                label="Home address"
                error={profileForm.formState.errors.address?.message}
                {...profileForm.register('address')}
              />
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <Button
                kind="secondary"
                type="button"
                onClick={() =>
                  profileForm.reset({
                    fullName: profile.fullName,
                    email: profile.email,
                    phone: profile.phone,
                    address: profile.address,
                  })
                }
              >
                Cancel
              </Button>
              <Button type="submit" loading={saveProfileMutation.isPending}>
                Save changes
              </Button>
            </div>
          </form>
        </section>

        {/* Sign-in & Security */}
        <section
          className="rounded-[var(--radius-xl)] border p-6 space-y-5 h-fit"
          style={{
            backgroundColor: 'var(--color-surface-card)',
            borderColor: 'var(--color-border-subtle)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5" style={{ color: 'var(--color-brand-primary)' }} aria-hidden="true" />
            <h2 className="text-heading-m" style={{ color: 'var(--color-ink-primary)' }}>
              Sign-in &amp; security
            </h2>
          </div>

          <dl className="space-y-3 text-body-s">
            <div>
              <dt className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                Email
              </dt>
              <dd className="font-medium break-all">{profile.email}</dd>
            </div>
            <div>
              <dt className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                Password
              </dt>
              <dd className="font-medium">{profile.passwordUpdatedLabel}</dd>
            </div>
          </dl>

          <div className="space-y-2 pt-1">
            <Button
              kind="secondary"
              fullWidth
              onClick={() => setPasswordModalOpen(true)}
            >
              Change password
            </Button>
            <Button
              kind="ghost"
              fullWidth
              leftIcon={<LogOut className="h-4 w-4" aria-hidden="true" />}
              onClick={() => void handleSignOut()}
            >
              Sign out
            </Button>
          </div>
        </section>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Reminders */}
        <section
          className="lg:col-span-2 rounded-[var(--radius-xl)] border p-6 space-y-4"
          style={{
            backgroundColor: 'var(--color-surface-card)',
            borderColor: 'var(--color-border-subtle)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <div>
            <h2 className="text-heading-m" style={{ color: 'var(--color-ink-primary)' }}>
              Reminders
            </h2>
            <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
              How we remind you about upcoming payments
            </p>
          </div>

          <div className="divide-y" style={{ borderColor: 'var(--color-border-subtle)' }}>
            {[
              {
                key: 'smsBeforeDue' as const,
                title: 'SMS 3 days before each due date',
                desc: profile.phone ? `Sent to ${profile.phone}` : 'Add a mobile number above',
                checked: profile.reminders.smsBeforeDue,
              },
              {
                key: 'emailReceipt' as const,
                title: 'Email receipt after each payment',
                desc: `Sent to ${profile.email}`,
                checked: profile.reminders.emailReceipt,
              },
              {
                key: 'parkNews' as const,
                title: 'Park news and events',
                desc: 'Memorial masses, All Saints’ Day schedules',
                checked: profile.reminders.parkNews,
              },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between gap-4 py-3.5 cursor-pointer"
              >
                <div className="space-y-0.5">
                  <p className="text-label-m font-medium" style={{ color: 'var(--color-ink-primary)' }}>
                    {item.title}
                  </p>
                  <p className="text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
                    {item.desc}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={item.checked}
                  onChange={(e) =>
                    toggleReminderMutation.mutate({ [item.key]: e.target.checked })
                  }
                  className="h-4 w-4 rounded-[var(--radius-sm)] accent-[var(--color-brand-primary)] shrink-0"
                />
              </label>
            ))}
          </div>
        </section>

        {/* Ownership changes */}
        <section
          className="rounded-[var(--radius-xl)] border p-6 space-y-3 h-fit"
          style={{
            backgroundColor: 'var(--color-surface-subtle)',
            borderColor: 'var(--color-border-subtle)',
          }}
        >
          <h2 className="text-heading-m" style={{ color: 'var(--color-ink-primary)' }}>
            Ownership changes
          </h2>
          <p className="text-body-s" style={{ color: 'var(--color-ink-secondary)' }}>
            Transfers and name corrections are done at the park office with a valid ID.
          </p>
          <a href="tel:0755824190" className="inline-flex items-center gap-1.5 text-label-s font-semibold hover:underline" style={{ color: 'var(--color-brand-primary)' }}>
            <Phone className="h-4 w-4" aria-hidden="true" />
            <span>Call (075) 582-4190</span>
          </a>
        </section>
      </div>

      <Modal
        open={passwordModalOpen}
        onClose={() => {
          passwordForm.reset()
          setPasswordModalOpen(false)
        }}
        title="Change password"
        subtitle="Use at least 8 characters with a number."
        footer={
          <>
            <Button
              kind="secondary"
              onClick={() => {
                passwordForm.reset()
                setPasswordModalOpen(false)
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="change-password-form"
              loading={changePasswordMutation.isPending}
            >
              Save password
            </Button>
          </>
        }
      >
        <form
          id="change-password-form"
          onSubmit={passwordForm.handleSubmit((values) => changePasswordMutation.mutate(values))}
          className="space-y-4"
        >
          <TextField
            label="Current password"
            type="password"
            error={passwordForm.formState.errors.currentPassword?.message}
            {...passwordForm.register('currentPassword')}
          />
          <TextField
            label="New password"
            type="password"
            error={passwordForm.formState.errors.newPassword?.message}
            {...passwordForm.register('newPassword')}
          />
          <TextField
            label="Confirm new password"
            type="password"
            error={passwordForm.formState.errors.confirmPassword?.message}
            {...passwordForm.register('confirmPassword')}
          />
        </form>
      </Modal>
    </div>
  )
}
