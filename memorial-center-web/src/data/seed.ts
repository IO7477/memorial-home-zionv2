import type {
  CoordinatePair,
  DeceasedRecord,
  Inquiry,
  Lot,
  LotStatus,
  LotType,
  PaymentRecord,
  ServicePackage,
  User,
} from '../types/schemas'

export const SEED_USERS: User[] = [
  {
    id: 'usr-admin-01',
    name: 'Elena Reyes',
    email: 'elena.reyes@memorialzion.ph',
    role: 'Admin',
  },
  {
    id: 'usr-manager-01',
    name: 'David Santos',
    email: 'david.santos@memorialzion.ph',
    role: 'Manager',
  },
  {
    id: 'usr-sales-01',
    name: 'Clara Mendoza',
    email: 'clara.mendoza@memorialzion.ph',
    role: 'Sales Agent',
  },
  {
    id: 'usr-cashier-01',
    name: 'Marco Villanueva',
    email: 'marco.villanueva@memorialzion.ph',
    role: 'Cashier',
  },
  {
    id: 'usr-customer-01',
    name: 'Guest Visitor',
    email: 'visitor@example.com',
    role: 'Customer',
  },
]

interface LotBlueprintSpec {
  id: string
  code: string
  section: string
  block: string
  type: LotType
  status: LotStatus
  price: number
  dimensions: string
  y1: number
  y2: number
  x1: number
  x2: number
  notes?: string
}

function makeRectPolygon(y1: number, y2: number, x1: number, x2: number): CoordinatePair[] {
  return [
    [y1, x1],
    [y1, x2],
    [y2, x2],
    [y2, x1],
  ]
}

const LAWN_A_STATUSES: LotStatus[] = [
  'Occupied',
  'Occupied',
  'Available',
  'Reserved',
  'Available',
  'Sold',
  'Available',
  'Occupied',
  'Available',
  'Maintenance',
  'Available',
  'Reserved',
  'Occupied',
  'Available',
  'Sold',
  'Available',
  'Occupied',
  'Available',
  'Reserved',
  'Available',
]

const LAWN_B_STATUSES: LotStatus[] = [
  'Available',
  'Occupied',
  'Available',
  'Sold',
  'Available',
  'Reserved',
  'Occupied',
  'Available',
  'Available',
  'Available',
  'Occupied',
  'Available',
  'Maintenance',
  'Reserved',
  'Available',
  'Occupied',
  'Available',
  'Available',
  'Available',
  'Available',
]

function buildSectionLots(
  sectionName: string,
  prefix: 'LA' | 'LB',
  statuses: LotStatus[],
  block1Y: [number, number],
  block2Y: [number, number],
): Lot[] {
  const specs: LotBlueprintSpec[] = []

  for (let i = 0; i < 20; i++) {
    const isBlock1 = i < 10
    const blockNum = isBlock1 ? 1 : 2
    const lotNum = (i % 10) + 1
    const col = i % 10
    const x1 = 60 + col * 88
    const x2 = x1 + 76
    const [y1, y2] = isBlock1 ? block1Y : block2Y

    const status = statuses[i]
    let type: LotType = 'Lawn Lot'
    let price = 95000
    let dimensions = '1.0m × 2.5m'

    if (prefix === 'LA' && !isBlock1 && lotNum >= 7) {
      type = 'Garden Lot'
      price = 185000
      dimensions = '2.0m × 2.5m'
    } else if (prefix === 'LB' && !isBlock1 && lotNum >= 8) {
      type = 'Family Estate'
      price = 420000
      dimensions = '4.0m × 4.0m'
    } else if (prefix === 'LB' && isBlock1 && lotNum <= 2) {
      type = 'Columbarium Niche'
      price = 68000
      dimensions = '0.4m × 0.4m'
    }

    const paddedLot = String(lotNum).padStart(2, '0')
    const code = `${prefix}-B${blockNum}-L${paddedLot}`

    specs.push({
      id: `lot-${prefix.toLowerCase()}-b${blockNum}-l${paddedLot}`,
      code,
      section: sectionName,
      block: `Block ${blockNum}`,
      type,
      status,
      price,
      dimensions,
      y1,
      y2,
      x1,
      x2,
      notes:
        status === 'Maintenance'
          ? 'Scheduled turf restoration and drainage inspection.'
          : undefined,
    })
  }

  return specs.map((spec) => ({
    id: spec.id,
    code: spec.code,
    section: spec.section,
    block: spec.block,
    type: spec.type,
    status: spec.status,
    price: spec.price,
    dimensions: spec.dimensions,
    polygonCoords: makeRectPolygon(spec.y1, spec.y2, spec.x1, spec.x2),
    ...(spec.notes ? { notes: spec.notes } : {}),
  }))
}

export const SEED_LOTS: Lot[] = [
  ...buildSectionLots('Lawn A — Garden of Peace', 'LA', LAWN_A_STATUSES, [620, 740], [460, 580]),
  ...buildSectionLots('Lawn B — Cypress Grove', 'LB', LAWN_B_STATUSES, [220, 340], [60, 180]),
]

export const SEED_DECEASED: DeceasedRecord[] = [
  {
    id: 'dec-01',
    fullName: 'Mateo Gabriel Bautista',
    birthDate: '1942-03-14',
    deathDate: '2021-11-02',
    intermentDate: '2021-11-06',
    lotId: 'lot-la-b1-l01',
    section: 'Lawn A — Garden of Peace',
    lotCode: 'LA-B1-L01',
  },
  {
    id: 'dec-02',
    fullName: 'Soledad Navarro Cruz',
    birthDate: '1948-07-21',
    deathDate: '2022-04-19',
    intermentDate: '2022-04-24',
    lotId: 'lot-la-b1-l02',
    section: 'Lawn A — Garden of Peace',
    lotCode: 'LA-B1-L02',
  },
  {
    id: 'dec-03',
    fullName: 'Ricardo Emilio Soriano',
    birthDate: '1939-12-08',
    deathDate: '2020-09-15',
    intermentDate: '2020-09-20',
    lotId: 'lot-la-b1-l08',
    section: 'Lawn A — Garden of Peace',
    lotCode: 'LA-B1-L08',
  },
  {
    id: 'dec-04',
    fullName: 'Teresita Lim Alcaraz',
    birthDate: '1954-05-03',
    deathDate: '2023-01-28',
    intermentDate: '2023-02-02',
    lotId: 'lot-la-b2-l03',
    section: 'Lawn A — Garden of Peace',
    lotCode: 'LA-B2-L03',
  },
  {
    id: 'dec-05',
    fullName: 'Fernando Pascual Mercado',
    birthDate: '1945-09-30',
    deathDate: '2024-06-11',
    intermentDate: '2024-06-15',
    lotId: 'lot-la-b2-l07',
    section: 'Lawn A — Garden of Peace',
    lotCode: 'LA-B2-L07',
  },
  {
    id: 'dec-06',
    fullName: 'Beatriz Velasquez Ocampo',
    birthDate: '1951-02-17',
    deathDate: '2023-08-05',
    intermentDate: '2023-08-10',
    lotId: 'lot-lb-b1-l02',
    section: 'Lawn B — Cypress Grove',
    lotCode: 'LB-B1-L02',
  },
  {
    id: 'dec-07',
    fullName: 'Arturo Domingo Magbanua',
    birthDate: '1937-10-12',
    deathDate: '2019-12-22',
    intermentDate: '2019-12-27',
    lotId: 'lot-lb-b1-l07',
    section: 'Lawn B — Cypress Grove',
    lotCode: 'LB-B1-L07',
  },
  {
    id: 'dec-08',
    fullName: 'Carmelita Concepcion Dizon',
    birthDate: '1946-06-25',
    deathDate: '2025-02-14',
    intermentDate: '2025-02-19',
    lotId: 'lot-lb-b2-l01',
    section: 'Lawn B — Cypress Grove',
    lotCode: 'LB-B2-L01',
  },
  {
    id: 'dec-09',
    fullName: 'Ernesto Halili Pangilinan',
    birthDate: '1941-01-09',
    deathDate: '2024-10-03',
    intermentDate: '2024-10-08',
    lotId: 'lot-lb-b2-l06',
    section: 'Lawn B — Cypress Grove',
    lotCode: 'LB-B2-L06',
  },
]

export const SEED_INQUIRIES: Inquiry[] = [
  {
    id: 'inq-01',
    lotId: 'lot-la-b1-l04',
    lotCode: 'LA-B1-L04',
    customerName: 'Patricia Tolentino',
    customerEmail: 'patricia.tolentino@example.com',
    customerPhone: '+63 917 555 0104',
    type: 'Hold Request',
    status: 'Pending',
    notes: 'Family prefers morning site walkthrough before down payment.',
    createdAt: '2026-12-04T09:30:00.000Z',
  },
  {
    id: 'inq-02',
    lotId: 'lot-la-b2-l02',
    lotCode: 'LA-B2-L02',
    customerName: 'Rafael Manalo',
    customerEmail: 'rafael.manalo@example.com',
    customerPhone: '+63 918 555 0118',
    type: 'Hold Request',
    status: 'Approved - Awaiting Payment',
    notes: 'Approved by sales; settling reservation fee via bank transfer.',
    createdAt: '2026-12-05T14:15:00.000Z',
  },
  {
    id: 'inq-03',
    lotId: 'lot-la-b2-l09',
    lotCode: 'LA-B2-L09',
    customerName: 'Lourdes Evangelista',
    customerEmail: 'lourdes.evangelista@example.com',
    customerPhone: '+63 919 555 0129',
    type: 'Hold Request',
    status: 'Pending',
    notes: 'Interested in adjacent Garden Lot availability as well.',
    createdAt: '2026-12-06T11:00:00.000Z',
  },
  {
    id: 'inq-04',
    lotId: 'lot-lb-b1-l06',
    lotCode: 'LB-B1-L06',
    customerName: 'Gabriel Salcedo',
    customerEmail: 'gabriel.salcedo@example.com',
    customerPhone: '+63 920 555 0146',
    type: 'Inquiry',
    status: 'Approved - Awaiting Payment',
    notes: 'Requested installment schedule details for Lawn B.',
    createdAt: '2026-12-07T08:45:00.000Z',
  },
  {
    id: 'inq-05',
    lotId: 'lot-lb-b2-l04',
    lotCode: 'LB-B2-L04',
    customerName: 'Marisol Pangilinan',
    customerEmail: 'marisol.p@example.com',
    customerPhone: '+63 921 555 0162',
    type: 'Hold Request',
    status: 'Pending',
    notes: 'Near occupied family plot LB-B2-L06.',
    createdAt: '2026-12-08T10:20:00.000Z',
  },
]

export const SEED_PAYMENTS: PaymentRecord[] = [
  {
    id: 'pay-01',
    inquiryId: 'inq-hist-01',
    lotId: 'lot-la-b1-l06',
    lotCode: 'LA-B1-L06',
    amount: 95000,
    method: 'Bank Transfer',
    receiptNumber: 'MHZ-2026-0001',
    recordedBy: 'Marco Villanueva',
    createdAt: '2026-11-18T10:15:00.000Z',
  },
  {
    id: 'pay-02',
    inquiryId: 'inq-hist-02',
    lotId: 'lot-la-b2-l05',
    lotCode: 'LA-B2-L05',
    amount: 95000,
    method: 'Check',
    receiptNumber: 'MHZ-2026-0002',
    recordedBy: 'Marco Villanueva',
    createdAt: '2026-11-26T15:40:00.000Z',
  },
  {
    id: 'pay-03',
    inquiryId: 'inq-hist-03',
    lotId: 'lot-lb-b1-l04',
    lotCode: 'LB-B1-L04',
    amount: 95000,
    method: 'Cash',
    receiptNumber: 'MHZ-2026-0003',
    recordedBy: 'Marco Villanueva',
    createdAt: '2026-12-02T13:05:00.000Z',
  },
]

export const SEED_SERVICE_PACKAGES: ServicePackage[] = [
  {
    id: 'pkg-lawn-lot',
    name: 'Lawn Lot Memorial Plan',
    category: 'Ground Burial',
    price: 95000,
    description:
      'Serene single-plot lawn interment surrounded by manicured Bermuda grass and botanical walkways.',
    inclusions: [
      'Perpetual care & grounds maintenance',
      'Standard granite marker allowance',
      'Interment tent & seating setup',
      'Transferable ownership certificate',
    ],
  },
  {
    id: 'pkg-garden-lot',
    name: 'Garden Lot Memorial Plan',
    category: 'Garden Estate',
    price: 185000,
    description:
      'Double-plot landscaped garden sanctuary with space for custom upright floral stone or bench.',
    inclusions: [
      'Two-plot landscaped garden frontage',
      'Perpetual botanical care & pruning',
      'Family marker & floral vase installation',
      'Priority chapel scheduling',
    ],
  },
  {
    id: 'pkg-family-estate',
    name: 'Family Estate Sanctuary',
    category: 'Private Mausoleum',
    price: 420000,
    description:
      'Dedicated multi-generational estate parcel supporting custom private pavilion or mausoleum build.',
    inclusions: [
      '4.0m × 4.0m private estate parcel',
      'Architectural review & site engineering support',
      'Dedicated family tribute plaque',
      'Perpetual estate security & upkeep',
    ],
  },
  {
    id: 'pkg-columbarium-niche',
    name: 'Columbarium Niche',
    category: 'Cremation Memorial',
    price: 68000,
    description:
      'Tranquil indoor-outdoor stone columbarium vault with engraved bronze nameplate and quiet reflection alcove.',
    inclusions: [
      'Double-urn granite-faced vault',
      'Engraved bronze inscription plate',
      'Climate-sheltered gallery access',
      'Perpetual custodial care',
    ],
  },
  {
    id: 'pkg-chapel-viewing',
    name: 'Chapel Viewing Package',
    category: 'Memorial Service',
    price: 45000,
    description:
      'Full-day private chapel vigil with floral styling, acoustic support, and family hospitality lounge.',
    inclusions: [
      '24-hour St. Jude Reflection Chapel reservation',
      'Botanical altar & casket floral arrangement',
      'Audio-visual tribute presentation setup',
      'Dedicated concierge & bereavement coordinator',
    ],
  },
]
