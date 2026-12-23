import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BadgeCheck, MapPin, MessageSquare, TimerOff, type LucideIcon } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { DataState } from '../../components/ui/DataState'
import { Modal } from '../../components/ui/Modal'
import { InquiryStatusPill } from '../../components/ui/StatusPill'
import { useToast } from '../../components/ui/toastContext'
import { accountService } from '../../services/accountService'
import type { CustomerHoldItem } from '../../types/schemas'
import { useAuth } from '../auth/authContext'
import { firstNameOf, formatDateLong } from './accountFormat'
import { buildLotCloseup, HOLD_PROGRESS } from './accountInsights'
import { lotMapHref } from './accountNavItems'
import { useSitePlanData, type SitePlanData } from './accountQueries'
import { AccountCard, BringToOfficeCard, HoldTrackerCard, HowHoldsWorkCard, IconBadge } from './AccountVisuals'
import { LotCloseupMap, ParkLocatorMap } from './SitePlanMaps'
import { useNow } from './useNow'

/** What happened, in a few words, for the history row. */
function historyDetail(item: CustomerHoldItem): string {
  if (item.status === 'Released') return item.releaseReason ?? 'Released'
  if (item.status === 'Pending') return 'waiting for a reply'
  if (item.handledBy) return `answered by ${firstNameOf(item.handledBy)}`
  return item.status
}

function historyIcon(item: CustomerHoldItem): { icon: LucideIcon; tone: 'brand' | 'neutral' | 'success' } {
  if (item.type !== 'Hold Request') return { icon: MessageSquare, tone: 'brand' }
  if (item.status === 'Completed') return { icon: BadgeCheck, tone: 'success' }
  return { icon: TimerOff, tone: 'neutral' }
}

/** One line per past hold or inquiry (wraps on phones). */
function HistoryRow({ item }: { item: CustomerHoldItem }) {
  const date = item.status === 'Released' && item.expiresAt ? item.expiresAt : item.submittedAt
  const { icon, tone } = historyIcon(item)
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-5 py-3">
      <IconBadge icon={icon} tone={tone} size="sm" />
      <p className="min-w-0 flex-1 text-body-s" style={{ color: 'var(--color-ink-secondary)' }}>
        <span className="font-medium" style={{ color: 'var(--color-ink-primary)' }}>
          {item.type === 'Hold Request' ? '7-day hold' : 'Inquiry'} ·{' '}
          <span className="text-mono-s font-semibold">{item.lotCode}</span>
        </span>
        {` · ${item.sectionName} · ${formatDateLong(date)} · ${historyDetail(item)}`}
      </p>
      <InquiryStatusPill status={item.status} />
    </li>
  )
}

/** Where the held lot is: its plot among the plots around it. */
function HoldLocationCard({ hold, sitePlan }: { hold: CustomerHoldItem; sitePlan: SitePlanData | undefined }) {
  const lot = sitePlan?.lotsById.get(hold.lotId)
  const closeup = useMemo(
    () => (sitePlan ? buildLotCloseup(sitePlan.sections, sitePlan.lots, { hold: [hold.lotId] }) : null),
    [sitePlan, hold.lotId],
  )
  return (
    <AccountCard padded={false}>
      <div className="flex items-center justify-between gap-2 px-5 pb-3 pt-4">
        <h2 className="text-heading-m" style={{ color: 'var(--color-ink-primary)' }}>
          Where it is
        </h2>
        <span className="flex items-center gap-1.5 text-caption" style={{ color: 'var(--color-ink-secondary)' }}>
          <span
            className="h-3 w-2.5 rounded-[2px] border-[1.5px] border-dashed"
            style={{ borderColor: 'var(--color-brand-accent)', backgroundColor: 'var(--color-brand-accent-soft)' }}
            aria-hidden="true"
          />
          On hold
        </span>
      </div>
      <div className="border-y" style={{ backgroundColor: 'var(--color-surface-canvas)', borderColor: 'var(--color-border-subtle)' }}>
        {closeup ? (
          <LotCloseupMap
            view={closeup}
            labels={{}}
            activeLotId={hold.lotId}
            label={`Close-up of ${hold.sectionName}: ${hold.lotCode}, on hold, among the lots around it`}
            className="h-[220px] w-full"
          />
        ) : (
          <ParkLocatorMap
            sitePlan={sitePlan && lot ? sitePlan : undefined}
            marks={lot ? [{ lot, kind: 'hold' }] : []}
            focus="section"
            label={`Map of ${hold.sectionName} with ${hold.lotCode} on hold`}
            className="h-[220px] w-full"
          />
        )}
      </div>
      <p className="flex items-center gap-2 px-5 py-3 text-body-s" style={{ color: 'var(--color-ink-secondary)' }}>
        <MapPin className="h-4 w-4 shrink-0" style={{ color: 'var(--color-brand-primary)' }} aria-hidden="true" />
        <span>
          <span className="text-mono-s font-semibold" style={{ color: 'var(--color-ink-primary)' }}>
            {hold.lotCode}
          </span>{' '}
          · {hold.sectionName}
        </span>
      </p>
    </AccountCard>
  )
}

export function AccountHoldsPage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const { toast } = useToast()
  const now = useNow()
  const sitePlan = useSitePlanData()
  const [cancelTarget, setCancelTarget] = useState<CustomerHoldItem | null>(null)

  const holdsQuery = useQuery({
    queryKey: ['account', 'holds', user?.id],
    queryFn: () => accountService.getHoldsAndInquiries(),
    enabled: user?.role === 'Customer',
  })

  const cancelMutation = useMutation({
    mutationFn: (holdId: string) => accountService.cancelHold(holdId),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: ['account'] })
      void queryClient.invalidateQueries({ queryKey: ['inquiries'] })
      void queryClient.invalidateQueries({ queryKey: ['lots'] })
      toast({
        type: 'success',
        title: 'Hold cancelled',
        description: `${updated.lotCode} is back on the park map.`,
      })
      setCancelTarget(null)
    },
    onError: () => {
      toast({
        type: 'error',
        title: 'Unable to cancel hold',
        description: 'Please try again or contact the park office.',
      })
    },
  })

  const items = holdsQuery.data ?? []
  // Open holds get the tracker; everything else (inquiries, finished holds) is history.
  const activeHolds = items.filter((h) => h.type === 'Hold Request' && HOLD_PROGRESS[h.status].isOpen)
  const history = items.filter((h) => !activeHolds.includes(h))
  const featuredHold = activeHolds[0]

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-display-l" style={{ color: 'var(--color-ink-primary)' }}>
            Holds
          </h1>
          <p className="text-body-s" style={{ color: 'var(--color-ink-secondary)' }}>
            7-day holds and the questions you sent
          </p>
        </div>

        <Link to="/home?slide=map&tab=browse">
          <Button>Request a hold</Button>
        </Link>
      </header>

      {holdsQuery.isLoading ? (
        <div className="space-y-4" role="status" aria-label="Loading holds">
          {[1, 2].map((idx) => (
            <div key={idx} className="h-40 animate-pulse rounded-[var(--radius-xl)] bg-[var(--color-surface-subtle)]/50" />
          ))}
        </div>
      ) : holdsQuery.isError ? (
        <DataState
          kind="error"
          title="Unable to load your holds."
          onAction={() => void holdsQuery.refetch()}
        />
      ) : items.length === 0 ? (
        <AccountCard padded={false}>
          <DataState
            kind="empty"
            title="No holds or inquiries yet"
            description="On the park map, open a lot and choose Request 7-day Hold or Send Inquiry."
            actionSlot={
              <Link to="/home?slide=map&tab=browse">
                <Button kind="primary">Open the park map</Button>
              </Link>
            }
          />
        </AccountCard>
      ) : (
        <div className="grid gap-5 xl:grid-cols-12">
          <div className="space-y-5 xl:col-span-8">
            {activeHolds.map((hold) => (
              <HoldTrackerCard
                key={hold.id}
                hold={hold}
                now={now}
                showPrice
                actions={
                  <>
                    <Link to={lotMapHref(hold)}>
                      <Button kind="secondary" size="sm" leftIcon={<MapPin className="h-3.5 w-3.5" aria-hidden="true" />}>
                        Show on map
                      </Button>
                    </Link>
                    <Button
                      kind="ghost"
                      size="sm"
                      onClick={() => setCancelTarget(hold)}
                      style={{ color: 'var(--color-status-error)' }}
                    >
                      Cancel hold
                    </Button>
                  </>
                }
              />
            ))}

            {history.length > 0 && (
              <AccountCard padded={false} label="History">
                <h2 className="px-5 pb-1 pt-4 text-heading-m" style={{ color: 'var(--color-ink-primary)' }}>
                  History
                </h2>
                <ul className="divide-y" style={{ borderColor: 'var(--color-border-subtle)' }}>
                  {history.map((item) => (
                    <HistoryRow key={item.id} item={item} />
                  ))}
                </ul>
              </AccountCard>
            )}
          </div>

          <div className="grid gap-5 md:grid-cols-2 xl:col-span-4 xl:grid-cols-1 xl:content-start">
            {featuredHold ? (
              <>
                <HoldLocationCard hold={featuredHold} sitePlan={sitePlan} />
                {featuredHold.status === 'Approved - Awaiting Payment' && <BringToOfficeCard hold={featuredHold} now={now} />}
              </>
            ) : (
              <HowHoldsWorkCard className="md:col-span-2 xl:col-span-1" />
            )}
          </div>
        </div>
      )}

      <Modal
        open={Boolean(cancelTarget)}
        kind="destructive"
        title="Cancel this hold?"
        subtitle={
          cancelTarget
            ? `${cancelTarget.lotCode} goes back on the park map right away, and another family can reserve it.`
            : undefined
        }
        onClose={() => setCancelTarget(null)}
        footer={
          <>
            <Button kind="secondary" onClick={() => setCancelTarget(null)}>
              Keep hold
            </Button>
            <Button
              kind="destructive"
              loading={cancelMutation.isPending}
              onClick={() => cancelTarget && cancelMutation.mutate(cancelTarget.id)}
            >
              Cancel hold
            </Button>
          </>
        }
      >
        <p className="text-body-s" style={{ color: 'var(--color-ink-secondary)' }}>
          This can’t be undone. To hold it again, send a new request.
        </p>
      </Modal>
    </div>
  )
}
