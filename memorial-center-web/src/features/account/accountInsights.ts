/**
 * Pure helpers behind the customer account pages: clock-based wording, the hold and payment
 * countdowns, the installment strip, the plan bar, the site-plan locator and the lot close-up. No React, no
 * runtime zod, no storage, so `npm test` can bundle and check them directly. Data comes in as
 * arguments, read by the pages through the services.
 */
import { SITE_GROUND } from '../../data/parkSiteGeo'
import type { SitePoint } from '../../data/parkNetwork'
import type { ComputedPlanTotals } from '../../services/accountService'
import type {
  CoordinatePair,
  CustomerHoldItem,
  CustomerOwnedLot,
  InquiryStatus,
  InstallmentPlan,
  Lot,
  ParkSection,
} from '../../types/schemas'
import { PARK_TIME_ZONE } from '../../utils/parkClock'
import { MAPZION_SECTION_POLYGONS } from '../map/mapzionGeometry'
import { MAPZION_SECTION_FITS } from '../map/mapzionSectionFits'
import { projectSectionLotsToOverview } from '../map/overviewProjection'
import { formatPhp } from './accountFormat'

/* ---------- The park clock ---------- */

export { PARK_TIME_ZONE } from '../../utils/parkClock'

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
export const VISITING_HOURS_LABEL = 'Daily 7 AM–6 PM'
export const OFFICE_PHONE = { label: '(075) 582-4190', href: 'tel:0755824190' } as const
export const OFFICE_ADDRESS = 'Brgy. Palakipak, Rosales'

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

export interface HoldWindow {
  totalDays: number
  daysLeft: number
}

/** How much of a hold is left, for the countdown ring: 4 of 7 days. */
export function holdWindow(submittedAt: string, expiresAt: string, now: Date): HoldWindow {
  return {
    totalDays: Math.max(1, dayNumber(expiresAt) - dayNumber(submittedAt)),
    daysLeft: Math.max(0, daysUntil(expiresAt, now)),
  }
}

/** "Today", "Tomorrow", "In 13 days", "In 4 months": how far off a date is, for lists of dates. */
export function untilLabel(isoDate: string, now: Date): string {
  const days = daysUntil(isoDate, now)
  if (days <= 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  if (days < 60) return `In ${days} days`
  return `In ${Math.round(days / 30)} months`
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

/**
 * The date a history row shows: for a released hold, the day it was released (cancelled by the
 * customer or released by staff), or else the day it ran out; otherwise the day it was sent.
 */
export function historyDate(
  item: Pick<CustomerHoldItem, 'status' | 'submittedAt' | 'expiresAt' | 'releasedAt'>,
): string {
  if (item.status === 'Released') return item.releasedAt ?? item.expiresAt ?? item.submittedAt
  return item.submittedAt
}

/* ---------- Dates to remember ---------- */

export type ReminderKind = 'hold' | 'installment' | 'anniversary' | 'plan-end'

export interface Reminder {
  /** YYYY-MM-DD */
  date: string
  kind: ReminderKind
  title: string
  detail: string
}

function ordinal(n: number): string {
  const lastTwo = n % 100
  if (lastTwo >= 11 && lastTwo <= 13) return `${n}th`
  const suffix: Record<number, string> = { 1: 'st', 2: 'nd', 3: 'rd' }
  return `${n}${suffix[n % 10] ?? 'th'}`
}

/** The next time a date's month and day come round, today included. */
function nextAnniversary(isoDate: string, today: string): string {
  const [, month, day] = isoDate.slice(0, 10).split('-')
  const onYear = (year: number) => {
    const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
    return `${year}-${month}-${month === '02' && day === '29' && !leap ? '28' : day}`
  }
  const year = Number(today.slice(0, 4))
  return onYear(year) >= today ? onYear(year) : onYear(year + 1)
}

/**
 * What's coming up for the customer, soonest first: the hold's last day, the next two
 * installments, remembrance anniversaries and the plan's last month.
 */
export function upcomingDates(
  input: {
    hold: CustomerHoldItem | null
    plan: InstallmentPlan | null
    lots: Array<Pick<CustomerOwnedLot, 'lotCode' | 'restingPlace'>>
  },
  now: Date,
  limit = 4,
): Reminder[] {
  const today = parkClock(now).date
  const reminders: Reminder[] = []
  const { hold, plan, lots } = input

  if (hold?.expiresAt && HOLD_PROGRESS[hold.status].isOpen && hold.expiresAt.slice(0, 10) >= today) {
    reminders.push({
      date: hold.expiresAt.slice(0, 10),
      kind: 'hold',
      title: `Hold ends · ${hold.lotCode}`,
      detail:
        hold.status === 'Approved - Awaiting Payment'
          ? `Pay ${formatPhp(hold.downPayment)} down at the office`
          : 'Waiting for approval',
    })
  }

  if (plan) {
    const coming = plan.installments.filter((i) => i.status !== 'Paid' && i.dueDate.slice(0, 10) >= today).slice(0, 2)
    for (const i of coming) {
      reminders.push({ date: i.dueDate.slice(0, 10), kind: 'installment', title: `Installment ${i.number}`, detail: formatPhp(i.amount) })
    }
    const last = plan.installments[plan.installments.length - 1]
    if (last && last.status !== 'Paid' && last.dueDate.slice(0, 10) >= today && !coming.includes(last)) {
      reminders.push({ date: last.dueDate.slice(0, 10), kind: 'plan-end', title: 'Last installment', detail: `${plan.lotCode} paid off` })
    }
  }

  for (const lot of lots) {
    if (!lot.restingPlace) continue
    const date = nextAnniversary(lot.restingPlace.deathDate, today)
    const years = Number(date.slice(0, 4)) - Number(lot.restingPlace.deathDate.slice(0, 4))
    if (years > 0) {
      reminders.push({ date, kind: 'anniversary', title: lot.restingPlace.fullName, detail: `${ordinal(years)} anniversary` })
    }
  }

  return reminders.sort((a, b) => a.date.localeCompare(b.date)).slice(0, limit)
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

const centroidOf = (points: SitePoint[]): SitePoint => [
  points.reduce((sum, p) => sum + p[0], 0) / points.length,
  points.reduce((sum, p) => sum + p[1], 0) / points.length,
]

function contains([x, y, w, h]: ViewBox, [px, py]: SitePoint): boolean {
  return px >= x && px <= x + w && py >= y && py <= y + h
}

function overlaps(a: ViewBox, b: ViewBox): boolean {
  return a[0] <= b[0] + b[2] && b[0] <= a[0] + a[2] && a[1] <= b[1] + b[3] && b[1] <= a[1] + a[3]
}

/** Every section's outline as the park map draws it; `highlighted` marks the given ones. */
function locatorSections(parkSections: ParkSection[], highlighted: Set<string>): LocatorSection[] {
  return parkSections.map((section) => ({
    id: section.id,
    name: section.name,
    points: (MAPZION_SECTION_POLYGONS[section.id] ?? section.overviewPolygonCoords).map(toSitePoint),
    highlighted: highlighted.has(section.id),
  }))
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
  // Zoomed in, the frame covers every section with a mark; only owned ones are tinted as yours.
  const markedSectionIds = new Set(marks.map((m) => m.lot.sectionId))

  const sections = locatorSections(parkSections, ownedSectionIds)

  const pins: LocatorPin[] = marks.flatMap(({ lot, kind }) => {
    const section = parkSections.find((s) => s.id === lot.sectionId)
    if (!section) return []
    const [placed] = projectSectionLotsToOverview(section, [lot], MAPZION_SECTION_FITS)
    const [x, y] = centroidOf(placed.polygonCoords.map(toSitePoint))
    return [{ lotId: lot.id, lotCode: lot.code, sectionId: lot.sectionId, kind, x, y }]
  })

  const ground = SITE_GROUND[0][0]
  const pinPoints = pins.map((p): SitePoint => [p.x, p.y])
  // `park` is cropped to the sections so the small map spends its space on them, not on the
  // empty east side of the site.
  const focusPoints =
    focus === 'section'
      ? [...sections.filter((s) => markedSectionIds.has(s.id)).flatMap((s) => s.points), ...pinPoints]
      : [...sections.flatMap((s) => s.points), ...pinPoints]

  return {
    ground,
    sections,
    pins,
    viewBox: padded(boundsOf(focusPoints.length > 0 ? focusPoints : ground), focus === 'section' ? 0.15 : 0.04),
  }
}

/** How a plot is marked on the close-up: a lot you own, or one you hold. */
export type LotMark = 'owned' | 'hold'

export interface LotPlot {
  lotId: string
  lotCode: string
  points: SitePoint[]
  mark: LotMark | null
}

export interface LotCloseupView {
  ground: SitePoint[]
  sections: LocatorSection[]
  plots: LotPlot[]
  viewBox: ViewBox
}

/** Marked lots spread wider than this (plan units, about two a metre) don't fit one close-up. */
const CLOSEUP_MAX_SPREAD = 40
/** The narrowest close-up, so even one lot shows its row and the rows beside it. */
const CLOSEUP_MIN_WIDTH = 22
/** Close-ups are wide, like the map panels they fill. */
const CLOSEUP_ASPECT = 2.2
/** Room kept between a marked lot and the frame's edge when the frame leans. */
const CLOSEUP_EDGE = 2

function plotsOf(section: ParkSection, lots: Lot[], markOf: Map<string, LotMark>): LotPlot[] {
  return projectSectionLotsToOverview(section, lots, MAPZION_SECTION_FITS).map((lot) => ({
    lotId: lot.id,
    lotCode: lot.code,
    points: lot.polygonCoords.map(toSitePoint),
    mark: markOf.get(lot.id) ?? null,
  }))
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

/**
 * The lot-level map: each marked lot drawn as its own plot among the plots around it, framed
 * tight enough to tell apart lots a metre apart. The frame leans halfway toward the
 * neighbouring plots, so a lot at a section's edge isn't framed half on the road. Plots also fill
 * a band around the frame, so a map panel of another shape shows more neighbours instead of
 * blank edges. Null when the lots are too far apart for one close-up; `buildParkLocator` covers
 * that case.
 */
export function buildLotCloseup(
  parkSections: ParkSection[],
  allLots: Lot[],
  marks: Partial<Record<LotMark, string[]>>,
): LotCloseupView | null {
  const markOf = new Map<string, LotMark>()
  for (const id of marks.hold ?? []) markOf.set(id, 'hold')
  for (const id of marks.owned ?? []) markOf.set(id, 'owned')
  const lotsBySection = new Map<string, Lot[]>()
  for (const lot of allLots) lotsBySection.set(lot.sectionId, [...(lotsBySection.get(lot.sectionId) ?? []), lot])

  const markedPlots = parkSections.flatMap((section) => {
    const lots = (lotsBySection.get(section.id) ?? []).filter((l) => markOf.has(l.id))
    return lots.length > 0 ? plotsOf(section, lots, markOf) : []
  })
  if (markedPlots.length === 0) return null

  const [bx, by, bw, bh] = boundsOf(markedPlots.flatMap((p) => p.points))
  if (Math.max(bw, bh) > CLOSEUP_MAX_SPREAD) return null

  let w = Math.max(bw + 8, CLOSEUP_MIN_WIDTH)
  let h = Math.max(bh + 8, CLOSEUP_MIN_WIDTH / CLOSEUP_ASPECT)
  if (w / h < CLOSEUP_ASPECT) w = h * CLOSEUP_ASPECT
  else h = w / CLOSEUP_ASPECT
  let cx = bx + bw / 2
  let cy = by + bh / 2
  // Neighbours come from twice the frame each way, so they still cover the frame once it leans.
  const region: ViewBox = [cx - w, cy - h, w * 2, h * 2]

  const ownedSectionIds = new Set(allLots.filter((l) => markOf.get(l.id) === 'owned').map((l) => l.sectionId))
  const sections = locatorSections(parkSections, ownedSectionIds)
  const plots = parkSections.flatMap((section, idx) =>
    overlaps(boundsOf(sections[idx].points), region)
      ? plotsOf(section, lotsBySection.get(section.id) ?? [], markOf).filter((p) => contains(region, centroidOf(p.points)))
      : [],
  )

  const firstFrame: ViewBox = [cx - w / 2, cy - h / 2, w, h]
  const around = plots.filter((p) => p.mark === null && contains(firstFrame, centroidOf(p.points)))
  if (around.length > 0) {
    const [px, py] = centroidOf(around.map((p) => centroidOf(p.points)))
    cx = clamp((cx + px) / 2, bx + bw + CLOSEUP_EDGE - w / 2, bx - CLOSEUP_EDGE + w / 2)
    cy = clamp((cy + py) / 2, by + bh + CLOSEUP_EDGE - h / 2, by - CLOSEUP_EDGE + h / 2)
  }

  return { ground: SITE_GROUND[0][0], sections, plots, viewBox: [cx - w / 2, cy - h / 2, w, h] }
}
