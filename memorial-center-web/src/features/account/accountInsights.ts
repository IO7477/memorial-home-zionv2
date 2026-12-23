/**
 * Pure helpers behind the customer account pages: clock-based wording, the hold and payment
 * countdowns, the installment strip, the plan bar and the small site-plan locator. No React, no
 * runtime zod, no storage, so `npm test` can bundle and check them directly. Data comes in as
 * arguments, read by the pages through the services.
 */
import { SITE_GROUND } from '../../data/parkSiteGeo'
import type { SitePoint } from '../../data/parkNetwork'
import type { ComputedPlanTotals } from '../../services/accountService'
import type { CoordinatePair, InquiryStatus, InstallmentPlan, Lot, ParkSection } from '../../types/schemas'
import { MAPZION_SECTION_POLYGONS } from '../map/mapzionGeometry'
import { MAPZION_SECTION_FITS } from '../map/mapzionSectionFits'
import { projectSectionLotsToOverview } from '../map/overviewProjection'

/* ---------- The park clock ---------- */

/** The park's clock. Manila keeps UTC+8 all year. */
export const PARK_TIME_ZONE = 'Asia/Manila'

interface ParkClock {
  /** 0 = Sunday … 6 = Saturday */
  weekday: number
  hour: number
  /** Calendar date at the park, YYYY-MM-DD */
  date: string
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function parkClock(now: Date): ParkClock {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: PARK_TIME_ZONE,
    weekday: 'short',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now)
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? ''
  return {
    weekday: WEEKDAYS.indexOf(get('weekday')),
    hour: Number(get('hour')),
    date: `${get('year')}-${get('month')}-${get('day')}`,
  }
}

export type Greeting = 'Good morning' | 'Good afternoon' | 'Good evening'

export function greetingFor(now: Date): Greeting {
  const { hour } = parkClock(now)
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

/* ---------- The park office ---------- */

/** Admin office, where holds and installments are paid: Monday to Saturday. */
export const OFFICE_HOURS = { opensHour: 8, closesHour: 17 } as const
export const OFFICE_DAYS_LABEL = 'Mon–Sat'
export const VISITING_HOURS_LABEL = 'Visiting daily 7 AM–6 PM'
export const OFFICE_PHONE = { label: '(075) 582-4190', href: 'tel:0755824190' } as const

const clockTime = (hour: number) => `${((hour + 11) % 12) + 1}:00 ${hour < 12 ? 'AM' : 'PM'}`
const shortTime = (hour: number) => `${((hour + 11) % 12) + 1} ${hour < 12 ? 'AM' : 'PM'}`

/** "Mon–Sat 8 AM–5 PM" */
export const OFFICE_HOURS_LABEL = `${OFFICE_DAYS_LABEL} ${shortTime(OFFICE_HOURS.opensHour)}–${shortTime(OFFICE_HOURS.closesHour)}`

export interface OfficeStatus {
  isOpen: boolean
  label: string
}

export function officeStatus(now: Date): OfficeStatus {
  const { weekday, hour } = parkClock(now)
  const isWorkday = weekday >= 1 && weekday <= 6
  const opens = clockTime(OFFICE_HOURS.opensHour)
  if (isWorkday && hour >= OFFICE_HOURS.opensHour && hour < OFFICE_HOURS.closesHour) {
    return { isOpen: true, label: `Office open until ${clockTime(OFFICE_HOURS.closesHour)}` }
  }
  if (isWorkday && hour < OFFICE_HOURS.opensHour) {
    return { isOpen: false, label: `Office opens at ${opens}` }
  }
  // After closing, or Sunday: the next opening is tomorrow, unless tomorrow is Sunday.
  const opensMonday = weekday === 6 || weekday === 0
  return { isOpen: false, label: `Office opens ${opensMonday ? 'Monday' : 'tomorrow'} at ${opens}` }
}

/* ---------- Countdowns ---------- */

const DAY_MS = 24 * 60 * 60 * 1000

function dayNumber(isoDate: string): number {
  return Math.round(Date.parse(`${isoDate.slice(0, 10)}T00:00:00Z`) / DAY_MS)
}

/** Whole calendar days from today at the park to a date (0 = today, negative = past). */
export function daysUntil(isoDate: string, now: Date): number {
  return dayNumber(isoDate) - dayNumber(parkClock(now).date)
}

export interface HoldCountdown {
  daysLeft: number
  label: string
  /** One day or less left, or already expired. */
  urgent: boolean
}

/** Whole days from today at the park to the hold's last day (the expiry date counts as a day to pay). */
export function holdCountdown(expiresAt: string, now: Date): HoldCountdown {
  const daysLeft = daysUntil(expiresAt, now)
  const label =
    daysLeft < 0
      ? 'Expired'
      : daysLeft === 0
        ? 'Expires today'
        : `${daysLeft} day${daysLeft === 1 ? '' : 's'} left`
  return { daysLeft, label, urgent: daysLeft <= 1 }
}

/** For the next installment: "Due in 13 days", "Due tomorrow", "Due today", "Past due". */
export function dueCountdownLabel(dueDate: string, now: Date): string {
  const days = daysUntil(dueDate, now)
  if (days < 0) return 'Past due'
  if (days === 0) return 'Due today'
  if (days === 1) return 'Due tomorrow'
  return `Due in ${days} days`
}

/* ---------- Holds ---------- */

/**
 * Where a hold stands: the step the customer is on (Sent, Approved, Pay at office, Lot is
 * yours; steps before it are done) and whether it still needs them.
 */
export const HOLD_PROGRESS: Record<InquiryStatus, { step: number; isOpen: boolean }> = {
  Pending: { step: 1, isOpen: true },
  'Approved - Awaiting Payment': { step: 2, isOpen: true },
  Completed: { step: 4, isOpen: false },
  Released: { step: -1, isOpen: false },
}

/* ---------- Installments ---------- */

export type StripState = 'paid' | 'next' | 'overdue' | 'upcoming'

export interface StripSegment {
  number: number
  state: StripState
}

/**
 * One block per installment. Overdue months are what is owed now; when none are overdue, the
 * first unpaid month is the next one to pay.
 */
export function installmentStrip(plan: InstallmentPlan): StripSegment[] {
  const hasOverdue = plan.installments.some((i) => i.status === 'Overdue')
  const nextNumber = hasOverdue
    ? null
    : (plan.installments.find((i) => i.status === 'Due' || i.status === 'Upcoming')?.number ?? null)
  return plan.installments.map((i) => ({
    number: i.number,
    state:
      i.status === 'Paid'
        ? 'paid'
        : i.status === 'Overdue'
          ? 'overdue'
          : i.number === nextNumber
            ? 'next'
            : 'upcoming',
  }))
}

export interface PlanBreakdown {
  total: number
  downPayment: number
  installmentsPaid: number
  remaining: number
  paidCount: number
  termMonths: number
  /** Percent of the price for each part of the bar, one decimal, adding up to 100. */
  shares: { downPayment: number; installmentsPaid: number; remaining: number }
}

const roundToCentavo = (pesos: number) => Math.round(pesos * 100) / 100
const roundToTenth = (value: number) => Math.round(value * 10) / 10

/** Splits the plan's totals (from computePlanTotals) into the three parts of the plan bar. */
export function planBreakdown(
  plan: InstallmentPlan,
  totals: Pick<ComputedPlanTotals, 'paidAmount' | 'balance' | 'paidCount'>,
): PlanBreakdown {
  const installmentsPaid = roundToCentavo(Math.max(0, totals.paidAmount - plan.downPayment))
  const percentOf = (pesos: number) => (plan.totalPrice > 0 ? (pesos / plan.totalPrice) * 100 : 0)
  const downShare = roundToTenth(percentOf(Math.min(plan.downPayment, plan.totalPrice)))
  const installmentsShare = roundToTenth(percentOf(installmentsPaid))
  return {
    total: plan.totalPrice,
    downPayment: plan.downPayment,
    installmentsPaid,
    remaining: totals.balance,
    paidCount: totals.paidCount,
    termMonths: plan.termMonths,
    shares: {
      downPayment: downShare,
      installmentsPaid: installmentsShare,
      remaining: Math.max(0, roundToTenth(100 - downShare - installmentsShare)),
    },
  }
}

/* ---------- Site-plan locator ---------- */

/** [x, y, width, height] of an SVG viewBox on the site plan. */
export type ViewBox = [number, number, number, number]

export type LocatorMarkKind = 'owned' | 'hold' | 'context'

export interface LocatorMark {
  lot: Lot
  kind: LocatorMarkKind
}

export interface LocatorSection {
  id: string
  name: string
  points: SitePoint[]
  highlighted: boolean
}

export interface LocatorPin {
  lotId: string
  lotCode: string
  sectionId: string
  kind: LocatorMarkKind
  x: number
  y: number
}

export interface ParkLocatorView {
  ground: SitePoint[]
  sections: LocatorSection[]
  pins: LocatorPin[]
  viewBox: ViewBox
}

/** Leaflet CRS.Simple [lat, lng] → site plan [x, y]. */
const toSitePoint = ([lat, lng]: CoordinatePair): SitePoint => [lng, 800 - lat]

function boundsOf(points: SitePoint[]): ViewBox {
  const xs = points.map((p) => p[0])
  const ys = points.map((p) => p[1])
  const minX = Math.min(...xs)
  const minY = Math.min(...ys)
  return [minX, minY, Math.max(...xs) - minX, Math.max(...ys) - minY]
}

function padded([x, y, w, h]: ViewBox, ratio: number): ViewBox {
  const padX = w * ratio
  const padY = h * ratio
  return [x - padX, y - padY, w + padX * 2, h + padY * 2]
}

/**
 * The small "where is my lot" map: the park outline, every section (the ones holding your lots
 * highlighted) and a pin per lot, using the same outlines and lot placement as the park map.
 * `section` zooms to the highlighted sections; `park` frames every section.
 */
export function buildParkLocator(
  parkSections: ParkSection[],
  marks: LocatorMark[],
  focus: 'park' | 'section',
): ParkLocatorView {
  const ownedSectionIds = new Set(marks.filter((m) => m.kind === 'owned').map((m) => m.lot.sectionId))

  const sections: LocatorSection[] = parkSections.map((section) => ({
    id: section.id,
    name: section.name,
    points: (MAPZION_SECTION_POLYGONS[section.id] ?? section.overviewPolygonCoords).map(toSitePoint),
    highlighted: ownedSectionIds.has(section.id),
  }))

  const pins: LocatorPin[] = marks.flatMap(({ lot, kind }) => {
    const section = parkSections.find((s) => s.id === lot.sectionId)
    if (!section) return []
    const [placed] = projectSectionLotsToOverview(section, [lot], MAPZION_SECTION_FITS)
    const corners = placed.polygonCoords.map(toSitePoint)
    const x = corners.reduce((sum, p) => sum + p[0], 0) / corners.length
    const y = corners.reduce((sum, p) => sum + p[1], 0) / corners.length
    return [{ lotId: lot.id, lotCode: lot.code, sectionId: lot.sectionId, kind, x, y }]
  })

  const ground = SITE_GROUND[0][0]
  const pinPoints = pins.map((p): SitePoint => [p.x, p.y])
  // `park` is cropped to the sections so the small map spends its space on them, not on the
  // empty east side of the site.
  const focusPoints =
    focus === 'section'
      ? [...sections.filter((s) => s.highlighted).flatMap((s) => s.points), ...pinPoints]
      : [...sections.flatMap((s) => s.points), ...pinPoints]

  return {
    ground,
    sections,
    pins,
    viewBox: padded(boundsOf(focusPoints.length > 0 ? focusPoints : ground), focus === 'section' ? 0.15 : 0.04),
  }
}
