import { useQuery } from '@tanstack/react-query'
import { animate } from 'animejs'
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  MapPin,
  MessageSquare,
  RefreshCw,
  Trees,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { inquiryService } from '../../services/inquiryService'
import { lotService } from '../../services/lotService'
import { paymentService } from '../../services/paymentService'
import { prefersReducedMotion } from '../../utils/motion'
import { useAuth } from '../auth/authContext'
import { formatPhp } from '../map/mapConfig'
import { hasStaffAccess, STAFF_ROUTE_PERMISSIONS } from './staffPermissions'

interface AnimatedNumberProps {
  value: number
  format?: (val: number) => string
}

function AnimatedNumber({ value, format }: AnimatedNumberProps) {
  const reducedMotion = prefersReducedMotion()
  const [displayValue, setDisplayValue] = useState(value)
  const currentRef = useRef(value)

  useEffect(() => {
    if (reducedMotion) {
      currentRef.current = value
      return
    }

    const counter = { val: currentRef.current }
    const anim = animate(counter, {
      val: value,
      duration: 400,
      ease: 'outCubic',
      onUpdate: () => {
        const rounded = Math.round(counter.val)
        currentRef.current = rounded
        setDisplayValue(rounded)
      },
    })

    return () => {
      anim.revert()
    }
  }, [value, reducedMotion])

  const shown = reducedMotion ? value : displayValue
  return <>{format ? format(shown) : shown.toLocaleString('en-PH')}</>
}

export function StaffDashboardPage() {
  const { user } = useAuth()

  const lotsQuery = useQuery({
    queryKey: ['lots'],
    queryFn: () => lotService.getAll(),
  })

  const inquiriesQuery = useQuery({
    queryKey: ['inquiries'],
    queryFn: () => inquiryService.getAll(),
  })

  const paymentsQuery = useQuery({
    queryKey: ['payments'],
    queryFn: () => paymentService.getAll(),
  })

  const isLoading =
    lotsQuery.isLoading || inquiriesQuery.isLoading || paymentsQuery.isLoading
  const isError =
    lotsQuery.isError || inquiriesQuery.isError || paymentsQuery.isError

  const kpis = useMemo(() => {
    const lots = lotsQuery.data ?? []
    const inquiries = inquiriesQuery.data ?? []
    const payments = paymentsQuery.data ?? []

    return {
      availableLots: lots.filter((l) => l.status === 'Available').length,
      reservedLots: lots.filter((l) => l.status === 'Reserved').length,
      soldOrOccupiedLots: lots.filter(
        (l) => l.status === 'Sold' || l.status === 'Occupied',
      ).length,
      pendingInquiries: inquiries.filter((i) => i.status === 'Pending').length,
      approvedAwaitingPayment: inquiries.filter(
        (i) => i.status === 'Approved - Awaiting Payment',
      ).length,
      totalPaymentsRecorded: payments.reduce((sum, p) => sum + p.amount, 0),
    }
  }, [lotsQuery.data, inquiriesQuery.data, paymentsQuery.data])

  const recentInquiries = useMemo(() => {
    const list = [...(inquiriesQuery.data ?? [])]
    list.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    return list.slice(0, 5)
  }, [inquiriesQuery.data])

  const quickActions = [
    {
      label: user?.role === 'Cashier' ? 'View Park Map' : 'Open Map Editor',
      to: '/staff/map',
      icon: MapPin,
      allowed: STAFF_ROUTE_PERMISSIONS.map,
    },
    {
      label: 'Review Inquiries',
      to: '/staff/inquiries',
      icon: MessageSquare,
      allowed: STAFF_ROUTE_PERMISSIONS.inquiries,
    },
    {
      label: 'Record Payment',
      to: '/staff/payments',
      icon: CreditCard,
      allowed: STAFF_ROUTE_PERMISSIONS.payments,
    },
    {
      label: 'Lot Registry',
      to: '/staff/lots',
      icon: Trees,
      allowed: STAFF_ROUTE_PERMISSIONS.lots,
    },
    {
      label: 'Deceased Registry',
      to: '/staff/deceased',
      icon: FileText,
      allowed: STAFF_ROUTE_PERMISSIONS.deceased,
    },
  ].filter((action) => hasStaffAccess(user?.role, action.allowed))

  function handleRetryAll() {
    void lotsQuery.refetch()
    void inquiriesQuery.refetch()
    void paymentsQuery.refetch()
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span
            className="text-xs font-medium uppercase tracking-[0.14em]"
            style={{ color: 'var(--color-brand-primary)' }}
          >
            Staff Operations
          </span>
          <h1
            className="mt-1 text-2xl font-medium"
            style={{
              fontFamily: 'var(--font-display)',
              color: 'var(--color-ink-primary)',
            }}
          >
            Operations Dashboard
          </h1>
          <p className="mt-0.5 text-sm" style={{ color: 'var(--color-ink-secondary)' }}>
            Signed in as <strong style={{ color: 'var(--color-ink-primary)' }}>{user?.name}</strong>{' '}
            ({user?.role}). Live park inventory, inquiry queue, and payment totals.
          </p>
        </div>
      </header>

      {isError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4"
          style={{
            backgroundColor: '#FBECEB',
            borderColor: '#E9B9B5',
            color: 'var(--color-status-maintenance)',
          }}
        >
          <span className="text-sm font-medium">
            Some dashboard metrics failed to load.
          </span>
          <button
            type="button"
            onClick={handleRetryAll}
            className="inline-flex items-center gap-1.5 rounded-lg border bg-white px-3 py-1.5 text-xs font-semibold cursor-pointer"
            style={{
              borderColor: '#E9B9B5',
              color: 'var(--color-status-maintenance)',
            }}
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <section aria-label="Key Performance Indicators" className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        <KpiCard
          label="Available Lots"
          accent="var(--color-status-available)"
          icon={CheckCircle2}
          isLoading={isLoading}
        >
          <AnimatedNumber value={kpis.availableLots} />
        </KpiCard>

        <KpiCard
          label="Reserved Lots"
          accent="var(--color-status-reserved)"
          icon={Clock}
          isLoading={isLoading}
        >
          <AnimatedNumber value={kpis.reservedLots} />
        </KpiCard>

        <KpiCard
          label="Sold / Occupied Lots"
          accent="var(--color-status-sold)"
          icon={BadgeCheck}
          isLoading={isLoading}
        >
          <AnimatedNumber value={kpis.soldOrOccupiedLots} />
        </KpiCard>

        <KpiCard
          label="Pending Inquiries"
          accent="var(--color-brand-accent)"
          icon={MessageSquare}
          isLoading={isLoading}
        >
          <AnimatedNumber value={kpis.pendingInquiries} />
        </KpiCard>

        <KpiCard
          label="Approved (Awaiting Payment)"
          accent="var(--color-brand-primary)"
          icon={Clock}
          isLoading={isLoading}
        >
          <AnimatedNumber value={kpis.approvedAwaitingPayment} />
        </KpiCard>

        <KpiCard
          label="Total Payments Recorded"
          accent="var(--color-brand-primary)"
          icon={CreditCard}
          isLoading={isLoading}
        >
          <AnimatedNumber value={kpis.totalPaymentsRecorded} format={formatPhp} />
        </KpiCard>
      </section>

      {/* Quick Actions & Recent Activity */}
      <div className="grid gap-5 lg:grid-cols-3">
        <section
          aria-labelledby="quick-actions-heading"
          className="rounded-xl border p-5 space-y-3"
          style={{
            backgroundColor: 'var(--color-surface-card)',
            borderColor: 'var(--color-border-subtle)',
          }}
        >
          <h2
            id="quick-actions-heading"
            className="text-base font-semibold"
            style={{ color: 'var(--color-ink-primary)' }}
          >
            Quick Actions
          </h2>
          <p className="text-xs" style={{ color: 'var(--color-ink-secondary)' }}>
            Shortcuts enabled for the {user?.role} role.
          </p>

          <div className="space-y-2 pt-1">
            {quickActions.map(({ label, to, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                className="flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-sm font-medium transition-colors hover:bg-[#F3F7F4]"
                style={{
                  borderColor: 'var(--color-border-subtle)',
                  color: 'var(--color-ink-primary)',
                }}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Icon
                    className="h-4 w-4"
                    style={{ color: 'var(--color-brand-primary)' }}
                    aria-hidden="true"
                  />
                  <span>{label}</span>
                </span>
                <ArrowRight
                  className="h-4 w-4"
                  style={{ color: 'var(--color-ink-secondary)' }}
                  aria-hidden="true"
                />
              </Link>
            ))}
          </div>
        </section>

        <section
          aria-labelledby="recent-activity-heading"
          className="lg:col-span-2 rounded-xl border p-5 space-y-3"
          style={{
            backgroundColor: 'var(--color-surface-card)',
            borderColor: 'var(--color-border-subtle)',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2
                id="recent-activity-heading"
                className="text-base font-semibold"
                style={{ color: 'var(--color-ink-primary)' }}
              >
                Recent Inquiries
              </h2>
              <p className="text-xs" style={{ color: 'var(--color-ink-secondary)' }}>
                Latest 5 customer inquiries and lot hold requests.
              </p>
            </div>

            {hasStaffAccess(user?.role, STAFF_ROUTE_PERMISSIONS.inquiries) && (
              <Link
                to="/staff/inquiries"
                className="inline-flex items-center gap-1 text-xs font-semibold hover:underline"
                style={{ color: 'var(--color-brand-primary)' }}
              >
                <span>Open Queue</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}
          </div>

          {isLoading ? (
            <div className="space-y-2.5 pt-1">
              {[1, 2, 3].map((idx) => (
                <div key={idx} className="h-12 animate-pulse rounded-lg bg-slate-100" />
              ))}
            </div>
          ) : recentInquiries.length === 0 ? (
            <p className="py-6 text-center text-xs" style={{ color: 'var(--color-ink-secondary)' }}>
              No inquiries recorded yet.
            </p>
          ) : (
            <ul
              className="divide-y rounded-lg border"
              style={{ borderColor: 'var(--color-border-subtle)' }}
            >
              {recentInquiries.map((inq) => (
                <li
                  key={inq.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span
                        className="rounded px-1.5 py-0.5 text-[11px] font-semibold"
                        style={{
                          fontFamily: 'var(--font-mono)',
                          backgroundColor: 'var(--color-surface-subtle)',
                          color: 'var(--color-brand-primary)',
                        }}
                      >
                        {inq.lotCode}
                      </span>
                      <span className="font-semibold truncate">{inq.customerName}</span>
                    </div>
                    <p
                      className="mt-0.5 truncate"
                      style={{ color: 'var(--color-ink-secondary)' }}
                    >
                      {inq.type} · {new Date(inq.createdAt).toLocaleDateString('en-PH')}
                    </p>
                  </div>

                  <span
                    className="rounded-full border px-2.5 py-0.5 text-[11px] font-medium"
                    style={{
                      backgroundColor:
                        inq.status === 'Pending'
                          ? 'var(--color-brand-accent-soft)'
                          : 'var(--color-surface-subtle)',
                      borderColor: 'var(--color-border-subtle)',
                      color: 'var(--color-ink-primary)',
                    }}
                  >
                    {inq.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}

interface KpiCardProps {
  label: string
  accent: string
  icon: typeof CheckCircle2
  isLoading: boolean
  children: React.ReactNode
}

function KpiCard({ label, accent, icon: Icon, isLoading, children }: KpiCardProps) {
  return (
    <div
      className="rounded-xl border p-4 shadow-xs"
      style={{
        backgroundColor: 'var(--color-surface-card)',
        borderColor: 'var(--color-border-subtle)',
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium" style={{ color: 'var(--color-ink-secondary)' }}>
          {label}
        </span>
        <Icon className="h-4 w-4 shrink-0" style={{ color: accent }} aria-hidden="true" />
      </div>

      <div
        className="mt-2 text-2xl font-semibold tabular-nums"
        style={{
          fontFamily: 'var(--font-mono)',
          color: 'var(--color-ink-primary)',
        }}
      >
        {isLoading ? (
          <span className="inline-block h-7 w-16 animate-pulse rounded bg-slate-200" />
        ) : (
          children
        )}
      </div>
    </div>
  )
}
