/**
 * Demo activity layered on top of the 2026 inventory sheets.
 *
 * The sheet lots in SEED_LOTS stay exactly as surveyed (Available / Sold / Not for Sale).
 * This module adds the day-to-day records the Figma screens show — inquiries and holds,
 * official receipts, and interment records — and the lot status changes those records imply:
 *   - an interment turns a sold lot Occupied
 *   - a pending or approved 7-day hold turns an available lot Reserved
 *   - the sample customer's installment lot (L0142-H) is Sold, her family lot (L0141-H) Occupied
 *
 * Generation is deterministic (seeded PRNG). Dates are relative to the day the demo data is
 * first seeded, so the dashboards' "last 6 months" charts always have data. The sample
 * customer's own records keep the fixed dates used by the account pages.
 *
 * Backend note: none of this ships to production — a real API returns these records.
 */
import type { AuditEvent, DeceasedRecord, Inquiry, Lot, LotStatus, PaymentRecord } from '../types/schemas'

type LotOverride = { status: LotStatus }

export interface SeedActivity {
  inquiries: Inquiry[]
  payments: PaymentRecord[]
  deceased: DeceasedRecord[]
  auditEvents: AuditEvent[]
  lotOverrides: Record<string, LotOverride>
}

const SAMPLE_CUSTOMER = {
  name: 'Maria Clara Santos',
  email: 'maria.santos@gmail.com',
  phone: '+63 917 555 0199',
}

const CUSTOMERS: Array<[string, string]> = [
  ['Jose Ramirez', 'jose.ramirez@gmail.com'],
  ['Carmela Uy', 'carmela.uy@yahoo.com'],
  ['Benjie Torres', 'benjie.torres@gmail.com'],
  ['Rowena Dizon', 'rowena.dizon@gmail.com'],
  ['Ernesto Lim', 'ernesto.lim@outlook.com'],
  ['Ana Villareal', 'ana.villareal@gmail.com'],
  ['Danilo Reyes', 'danilo.reyes@gmail.com'],
  ['Teresita Ong', 'teresita.ong@yahoo.com'],
  ['Rodrigo Manalo', 'rodrigo.manalo@gmail.com'],
  ['Luzviminda Castro', 'luz.castro@gmail.com'],
  ['Feliciano Aquino', 'f.aquino@gmail.com'],
  ['Marites Bautista', 'marites.bautista@yahoo.com'],
  ['Arnel Pascual', 'arnel.pascual@gmail.com'],
  ['Josefina Ramos', 'josefina.ramos@gmail.com'],
  ['Virgilio Mercado', 'v.mercado@outlook.com'],
  ['Cristina Navarro', 'cristina.navarro@gmail.com'],
  ['Edgardo Salazar', 'edgardo.salazar@gmail.com'],
  ['Nenita Flores', 'nenita.flores@yahoo.com'],
  ['Rogelio Garcia', 'rogelio.garcia@gmail.com'],
  ['Imelda Soriano', 'imelda.soriano@gmail.com'],
  ['Wilfredo Domingo', 'w.domingo@gmail.com'],
  ['Erlinda Valdez', 'erlinda.valdez@yahoo.com'],
  ['Romeo Agbayani', 'romeo.agbayani@gmail.com'],
  ['Gloria Fernandez', 'gloria.fernandez@gmail.com'],
  ['Alfredo Tolentino', 'a.tolentino@outlook.com'],
  ['Milagros De Guzman', 'mila.deguzman@gmail.com'],
  ['Ricardo Cabrera', 'ricardo.cabrera@gmail.com'],
  ['Herminia Santiago', 'herminia.santiago@yahoo.com'],
  ['Eduardo Mendoza', 'eduardo.mendoza@gmail.com'],
  ['Corazon Villanueva', 'cora.villanueva@gmail.com'],
]

const DECEASED_FIRST = [
  'Ernesto', 'Remedios', 'Antonio', 'Mateo', 'Lourdes', 'Pedro', 'Rosario', 'Juan', 'Leonora',
  'Francisco', 'Consuelo', 'Manuel', 'Purificacion', 'Felipe', 'Natividad', 'Jaime', 'Soledad',
  'Ramon', 'Teodora', 'Cesar', 'Aurora', 'Gregorio', 'Dolores', 'Vicente', 'Esperanza',
  'Domingo', 'Pilar', 'Alberto', 'Carmen', 'Lorenzo',
]
const DECEASED_LAST = [
  'Dela Cruz', 'Bautista', 'Navarro', 'Ramos', 'Aquino', 'Mercado', 'Castro', 'Pascual',
  'Soriano', 'Domingo', 'Valdez', 'Agbayani', 'Fernandez', 'Tolentino', 'De Guzman',
  'Cabrera', 'Santiago', 'Villanueva', 'Salazar', 'Flores',
]
const MIDDLE_INITIALS = 'ABCDEFGLMNPRSTV'

const INQUIRY_NOTES = [
  'Asked about 48-month terms',
  'Prefers a Saturday site visit',
  'Garden lot for parents',
  'Wants a lot near the chapel',
  'Comparing lawn and estate lots',
  'Asked if the lot can be transferred',
  'Needs a quote for two adjacent lots',
  'Will visit with siblings on Sunday',
  'Asked about perpetual care fees',
  'Wants shade — near a tree line',
]

const CASHIERS = ['Grace Dela Peña', 'Grace Dela Peña', 'Jun Torres']

function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function pad(n: number, len: number): string {
  return String(n).padStart(len, '0')
}

function toIsoDate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1, 2)}-${pad(d.getDate(), 2)}`
}

function phoneFor(rand: () => number): string {
  const prefixes = ['917', '918', '927', '935', '945', '956', '966', '977']
  const p = prefixes[Math.floor(rand() * prefixes.length)]
  return `+63 ${p} ${pad(Math.floor(rand() * 1000), 3)} ${pad(Math.floor(rand() * 10000), 4)}`
}

export function buildSeedActivity(lots: Lot[], now: Date = new Date()): SeedActivity {
  const rand = mulberry32(20261222)
  const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rand() * arr.length)]
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const at = (daysAgo: number, hour: number, minute: number): string => {
    const d = new Date(today)
    d.setDate(d.getDate() - daysAgo)
    d.setHours(hour, minute, 0, 0)
    return d.toISOString()
  }

  const byCode = new Map(lots.map((l) => [l.code, l]))
  const lotByCode = (code: string): Lot => {
    const lot = byCode.get(code)
    if (!lot) throw new Error(`seedActivity: lot ${code} is missing from the sheets`)
    return lot
  }

  const used = new Set<string>()
  const soldPool = lots.filter((l) => l.status === 'Sold')
  const availablePool = lots.filter((l) => l.status === 'Available' && l.type === 'Lawn Lot')
  const takeFrom = (pool: Lot[]): Lot => {
    for (let tries = 0; tries < 5000; tries++) {
      const lot = pool[Math.floor(rand() * pool.length)]
      if (!used.has(lot.id)) {
        used.add(lot.id)
        return lot
      }
    }
    throw new Error('seedActivity: ran out of lots')
  }

  const lotOverrides: Record<string, LotOverride> = {}

  // ── Sample customer (matches the account pages) ─────────────────────────
  const mariaPlanLot = lotByCode('L0142-H')
  const mariaFamilyLot = lotByCode('L0141-H')
  const mariaHoldLot = lotByCode('L0015-B')
  const mariaOldHoldLot = lotByCode('L0139-B')
  for (const l of [mariaPlanLot, mariaFamilyLot, mariaHoldLot, mariaOldHoldLot]) used.add(l.id)
  lotOverrides[mariaPlanLot.id] = { status: 'Sold' }
  lotOverrides[mariaFamilyLot.id] = { status: 'Occupied' }
  lotOverrides[mariaHoldLot.id] = { status: 'Reserved' }

  const inquiries: Inquiry[] = [
    {
      id: 'HR-2026-00418',
      lotId: mariaHoldLot.id,
      lotCode: mariaHoldLot.code,
      customerName: SAMPLE_CUSTOMER.name,
      customerEmail: SAMPLE_CUSTOMER.email,
      customerPhone: SAMPLE_CUSTOMER.phone,
      type: 'Hold Request',
      status: 'Approved - Awaiting Payment',
      notes: 'Prefers a Saturday site visit',
      createdAt: '2026-12-20T05:05:00.000Z',
    },
    {
      id: 'IQ-2026-01273',
      lotId: mariaHoldLot.id,
      lotCode: mariaHoldLot.code,
      customerName: SAMPLE_CUSTOMER.name,
      customerEmail: SAMPLE_CUSTOMER.email,
      customerPhone: SAMPLE_CUSTOMER.phone,
      type: 'Inquiry',
      status: 'Completed',
      notes: 'Called back about installment terms',
      createdAt: '2026-12-18T02:12:00.000Z',
    },
    {
      id: 'HR-2025-00187',
      lotId: mariaOldHoldLot.id,
      lotCode: mariaOldHoldLot.code,
      customerName: SAMPLE_CUSTOMER.name,
      customerEmail: SAMPLE_CUSTOMER.email,
      customerPhone: SAMPLE_CUSTOMER.phone,
      type: 'Hold Request',
      status: 'Released',
      notes: 'Hold expired without payment',
      createdAt: '2025-10-07T01:30:00.000Z',
    },
  ]

  // ── Inquiries and holds from other customers (≈ the 41 in the Figma queue) ──
  let holdSeq = 402
  let inquirySeq = 1240
  for (let i = 0; i < 38; i++) {
    const [name, email] = CUSTOMERS[i % CUSTOMERS.length]
    const daysAgo = Math.floor((i * 45) / 38 + rand() * 2)
    const isHold = rand() < 0.55
    const roll = rand()
    let status: Inquiry['status']
    if (daysAgo <= 3) status = roll < 0.75 ? 'Pending' : 'Approved - Awaiting Payment'
    else if (daysAgo <= 7) status = roll < 0.3 ? 'Pending' : roll < 0.55 ? 'Approved - Awaiting Payment' : 'Completed'
    else status = roll < 0.7 ? 'Completed' : 'Released'
    if (!isHold && status === 'Approved - Awaiting Payment') status = 'Pending'

    // Active holds need a free lot to reserve; finished ones were bought (sold lot) or let go.
    const lot =
      isHold && (status === 'Pending' || status === 'Approved - Awaiting Payment')
        ? takeFrom(availablePool)
        : isHold && status === 'Completed'
          ? takeFrom(soldPool)
          : takeFrom(availablePool)
    if (isHold && (status === 'Pending' || status === 'Approved - Awaiting Payment')) {
      lotOverrides[lot.id] = { status: 'Reserved' }
    }

    const id = isHold ? `HR-2026-${pad(holdSeq++, 5)}` : `IQ-2026-${pad(inquirySeq++, 5)}`
    const notes =
      status === 'Released'
        ? 'Hold expired without payment'
        : status === 'Completed' && isHold
          ? 'Paid down payment at the office'
          : status === 'Completed'
            ? `Called back ${toIsoDate(new Date(at(Math.max(daysAgo - 1, 0), 9, 0))).slice(5)}`
            : pick(INQUIRY_NOTES)
    inquiries.push({
      id,
      lotId: lot.id,
      lotCode: lot.code,
      customerName: name,
      customerEmail: email,
      customerPhone: phoneFor(rand),
      type: isHold ? 'Hold Request' : 'Inquiry',
      status,
      notes,
      createdAt: at(daysAgo, 8 + Math.floor(rand() * 9), Math.floor(rand() * 60)),
    })
  }

  // ── Official receipts ───────────────────────────────────────────────────
  type Draft = Omit<PaymentRecord, 'id' | 'receiptNumber'> & { fixedReceipt?: string }
  const drafts: Draft[] = []

  // Sample customer: down payment + 13 paid installments (dates match her payment schedule).
  drafts.push({
    inquiryId: 'plan-maria-l0142-h',
    lotId: mariaPlanLot.id,
    lotCode: mariaPlanLot.code,
    amount: 17000,
    method: 'Cash',
    recordedBy: 'Grace Dela Peña',
    customerName: SAMPLE_CUSTOMER.name,
    purpose: 'Down payment',
    createdAt: '2025-11-14T02:20:00.000Z',
    fixedReceipt: 'OR-0002790',
  })
  for (let n = 1; n <= 13; n++) {
    const due = new Date(Date.UTC(2025, 11 + n - 1, 5, 2, 30))
    const fixed: Record<number, string> = { 11: 'OR-0004392', 12: 'OR-0004610', 13: 'OR-0004821' }
    drafts.push({
      inquiryId: 'plan-maria-l0142-h',
      lotId: mariaPlanLot.id,
      lotCode: mariaPlanLot.code,
      amount: 1888.89,
      method: n % 2 === 0 ? 'Cash' : 'Bank Transfer',
      recordedBy: 'Grace Dela Peña',
      customerName: SAMPLE_CUSTOMER.name,
      purpose: `Installment ${n}`,
      createdAt: due.toISOString(),
      fixedReceipt: fixed[n] ?? `OR-${pad(2800 + n * 120, 7)}`,
    })
  }

  // Lot sales (full payments and down payments) for each of the last six months, plus
  // monthly installments from earlier buyers. All on lots the sheets already mark as sold.
  const installmentLots: Array<{ lot: Lot; customer: string; monthly: number; paidSoFar: number }> = []
  for (let m = 5; m >= 0; m--) {
    const salesThisMonth = 24 + Math.floor(rand() * 10) + (m === 0 ? 6 : 0)
    for (let s = 0; s < salesThisMonth; s++) {
      const lot = takeFrom(soldPool)
      const [customer] = pick(CUSTOMERS)
      const dayInMonth = Math.floor(rand() * 28)
      const daysAgo = m * 30 + (m === 0 ? Math.floor(rand() * Math.max(today.getDate() - 1, 1)) : dayInMonth)
      const full = rand() < 0.3
      const down = Math.round(lot.price * 0.2)
      drafts.push({
        inquiryId: `SALE-${lot.code}`,
        lotId: lot.id,
        lotCode: lot.code,
        amount: full ? lot.price : down,
        method: full ? (rand() < 0.5 ? 'Check' : 'Bank Transfer') : rand() < 0.6 ? 'Cash' : 'Bank Transfer',
        recordedBy: pick(CASHIERS),
        customerName: customer,
        purpose: full ? 'Full payment' : 'Down payment',
        createdAt: at(daysAgo, 8 + Math.floor(rand() * 9), Math.floor(rand() * 60)),
      })
      if (!full) {
        installmentLots.push({
          lot,
          customer,
          monthly: Math.round(((lot.price - down) / 36) * 100) / 100,
          paidSoFar: 0,
        })
      }
    }
    // Installments due this month from everyone who bought in earlier months.
    for (const plan of installmentLots) {
      if (rand() < 0.85) {
        plan.paidSoFar += 1
        drafts.push({
          inquiryId: `PLAN-${plan.lot.code}`,
          lotId: plan.lot.id,
          lotCode: plan.lot.code,
          amount: plan.monthly,
          method: rand() < 0.55 ? 'Cash' : 'Bank Transfer',
          recordedBy: pick(CASHIERS),
          customerName: plan.customer,
          purpose: `Installment ${plan.paidSoFar}`,
          createdAt: at(m * 30 + Math.floor(rand() * Math.min(28, m === 0 ? today.getDate() : 28)), 9 + Math.floor(rand() * 7), Math.floor(rand() * 60)),
        })
      }
    }
  }

  // Receipt numbers run in date order and end at OR-0004828 (the latest in the Figma screens).
  const reserved = new Set(drafts.flatMap((d) => (d.fixedReceipt ? [d.fixedReceipt] : [])))
  const generated = drafts
    .filter((d) => !d.fixedReceipt && d.createdAt <= now.toISOString())
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  let orNumber = 4828
  const numbered = new Map<Draft, string>()
  for (const d of generated) {
    while (reserved.has(`OR-${pad(orNumber, 7)}`)) orNumber--
    numbered.set(d, `OR-${pad(orNumber, 7)}`)
    orNumber--
  }

  const payments: PaymentRecord[] = drafts
    .filter((d) => d.fixedReceipt || numbered.has(d))
    .map((d, idx) => {
      const { fixedReceipt, ...rest } = d
      return {
        ...rest,
        id: `pay-seed-${pad(idx + 1, 4)}`,
        receiptNumber: fixedReceipt ?? numbered.get(d)!,
      }
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  // ── Interment records ───────────────────────────────────────────────────
  const deceased: DeceasedRecord[] = []
  const addDeceased = (lot: Lot, fullName: string, birth: string, death: string, interment: string) => {
    lotOverrides[lot.id] = { status: 'Occupied' }
    deceased.push({
      id: `dec-seed-${pad(deceased.length + 1, 4)}`,
      fullName,
      birthDate: birth,
      deathDate: death,
      intermentDate: interment,
      lotId: lot.id,
      section: lot.section,
      lotCode: lot.code,
    })
  }

  addDeceased(mariaFamilyLot, 'Ramon D. Santos', '1950-05-12', '2023-04-14', '2023-04-18')

  // A family row of three (the Dela Cruz lots in the Figma registry).
  const familyBlock = soldPool.find((l) => l.blockCode === soldPool[0].blockCode && !used.has(l.id))
  const familyLots = familyBlock
    ? soldPool.filter((l) => l.blockCode === familyBlock.blockCode && !used.has(l.id)).slice(0, 3)
    : []
  const family: Array<[string, string, string, string]> = [
    ['Ernesto M. Dela Cruz', '1941-03-07', '2021-08-22', '2021-08-26'],
    ['Remedios S. Dela Cruz', '1945-06-02', '2024-01-09', '2024-01-13'],
    ['Antonio R. Dela Cruz', '1958-10-15', '2025-02-03', '2025-02-07'],
  ]
  familyLots.forEach((lot, i) => {
    used.add(lot.id)
    addDeceased(lot, ...family[i])
  })

  const featured: Array<[string, string, string, string]> = [
    ['Mateo Gabriel Bautista', '1937-11-11', toIsoDate(new Date(at(83, 9, 0))), toIsoDate(new Date(at(79, 9, 0)))],
    ['Lourdes P. Navarro', '1949-07-19', '2025-05-27', '2025-05-31'],
  ]
  for (const f of featured) addDeceased(takeFrom(soldPool), ...f)

  for (let i = 0; i < 112; i++) {
    const lot = takeFrom(soldPool)
    const first = pick(DECEASED_FIRST)
    const last = pick(DECEASED_LAST)
    const name = `${first} ${pick(MIDDLE_INITIALS.split(''))}. ${last}`
    const birthYear = 1928 + Math.floor(rand() * 45)
    const birth = `${birthYear}-${pad(1 + Math.floor(rand() * 12), 2)}-${pad(1 + Math.floor(rand() * 28), 2)}`
    const deathDaysAgo = 20 + Math.floor(rand() * 365 * 8)
    const death = toIsoDate(new Date(at(deathDaysAgo, 9, 0)))
    const interment = toIsoDate(new Date(at(Math.max(deathDaysAgo - 3 - Math.floor(rand() * 4), 1), 9, 0)))
    addDeceased(lot, name, birth, death, interment)
  }
  deceased.sort((a, b) => b.intermentDate.localeCompare(a.intermentDate))

  // ── Security & admin audit log ──────────────────────────────────────────
  const auditEvents: AuditEvent[] = [
    { id: 'aud-seed-01', at: at(1, 16, 40), kind: 'admin', action: 'Staff invited', actor: 'Maria Reyes', detail: 'p.garcia@mtzion.ph as Cashier' },
    { id: 'aud-seed-02', at: at(3, 9, 12), kind: 'security', action: 'Password reset', actor: 'Ramon Santos', detail: 'Reset by email link' },
    { id: 'aud-seed-03', at: at(3, 8, 55), kind: 'security', action: 'Account locked', actor: 'Ramon Santos', detail: '5 wrong passwords in a row' },
    { id: 'aud-seed-04', at: at(3, 9, 2), kind: 'admin', action: 'Account unlocked', actor: 'Maria Reyes', detail: 'Ramon Santos can sign in again' },
    { id: 'aud-seed-05', at: at(6, 14, 20), kind: 'admin', action: 'Role changed', actor: 'Maria Reyes', detail: 'Liza Mendoza can now approve 7-day holds' },
    { id: 'aud-seed-06', at: at(12, 10, 5), kind: 'admin', action: 'Staff account created', actor: 'Maria Reyes', detail: 'Jun Torres added as Cashier' },
    { id: 'aud-seed-07', at: at(15, 7, 48), kind: 'security', action: 'Failed sign-ins', actor: 'Grace Dela Peña', detail: '2 wrong passwords' },
  ].sort((a, b) => b.at.localeCompare(a.at)) as AuditEvent[]

  return { inquiries, payments, deceased, auditEvents, lotOverrides }
}
