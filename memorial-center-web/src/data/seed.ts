import { generateLotsFromBlock } from '../features/map/geometry'
import type {
  DeceasedRecord,
  Inquiry,
  Lot,
  LotBlock,
  PaymentRecord,
  ServicePackage,
  User,
} from '../types/schemas'
import { SEED_SECTIONS } from './sections'
import { ESTATE_OF_PEACE_1_BLOCKS } from './sections/estateOfPeace1'
import { MEMORY_LAWNS_1_BLOCKS } from './sections/memoryLawns1'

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

export const SEED_BLOCKS: LotBlock[] = [
  ...MEMORY_LAWNS_1_BLOCKS,
  ...ESTATE_OF_PEACE_1_BLOCKS,
]

const sectionNamesById = new Map(SEED_SECTIONS.map((sec) => [sec.id, sec.name]))

export const SEED_LOTS: Lot[] = SEED_BLOCKS.flatMap((block) =>
  generateLotsFromBlock(block, sectionNamesById.get(block.sectionId) ?? block.sectionId),
)

export const SEED_DECEASED: DeceasedRecord[] = [
  {
    id: 'dec-01',
    fullName: 'Mateo Gabriel Bautista',
    birthDate: '1942-03-14',
    deathDate: '2021-11-02',
    intermentDate: '2021-11-06',
    lotId: 'lot-memory-lawns-1-l0001-a',
    section: 'Memory Lawns 1',
    lotCode: 'L0001-A',
  },
  {
    id: 'dec-02',
    fullName: 'Soledad Navarro Cruz',
    birthDate: '1948-07-21',
    deathDate: '2022-04-19',
    intermentDate: '2022-04-24',
    lotId: 'lot-memory-lawns-1-l0001-b',
    section: 'Memory Lawns 1',
    lotCode: 'L0001-B',
  },
  {
    id: 'dec-03',
    fullName: 'Ricardo Emilio Soriano',
    birthDate: '1939-12-08',
    deathDate: '2020-09-15',
    intermentDate: '2020-09-20',
    lotId: 'lot-memory-lawns-1-l0001-h',
    section: 'Memory Lawns 1',
    lotCode: 'L0001-H',
  },
  {
    id: 'dec-04',
    fullName: 'Teresita Lim Alcaraz',
    birthDate: '1954-05-03',
    deathDate: '2023-01-28',
    intermentDate: '2023-02-02',
    lotId: 'lot-memory-lawns-1-l0002-c',
    section: 'Memory Lawns 1',
    lotCode: 'L0002-C',
  },
  {
    id: 'dec-05',
    fullName: 'Fernando Pascual Mercado',
    birthDate: '1945-09-30',
    deathDate: '2024-06-11',
    intermentDate: '2024-06-15',
    lotId: 'lot-memory-lawns-1-l0002-g',
    section: 'Memory Lawns 1',
    lotCode: 'L0002-G',
  },
  {
    id: 'dec-06',
    fullName: 'Beatriz Velasquez Ocampo',
    birthDate: '1951-02-17',
    deathDate: '2023-08-05',
    intermentDate: '2023-08-10',
    lotId: 'lot-memory-lawns-1-l0003-b',
    section: 'Memory Lawns 1',
    lotCode: 'L0003-B',
  },
  {
    id: 'dec-07',
    fullName: 'Arturo Domingo Magbanua',
    birthDate: '1937-10-12',
    deathDate: '2019-12-22',
    intermentDate: '2019-12-27',
    lotId: 'lot-memory-lawns-1-l0003-p',
    section: 'Memory Lawns 1',
    lotCode: 'L0003-P',
  },
  {
    id: 'dec-08',
    fullName: 'Carmelita Concepcion Dizon',
    birthDate: '1946-06-25',
    deathDate: '2025-02-14',
    intermentDate: '2025-02-19',
    lotId: 'lot-estate-of-peace-1-e0001-a',
    section: 'Estate of Peace 1',
    lotCode: 'E0001-A',
  },
  {
    id: 'dec-09',
    fullName: 'Ernesto Halili Pangilinan',
    birthDate: '1941-01-09',
    deathDate: '2024-10-03',
    intermentDate: '2024-10-08',
    lotId: 'lot-estate-of-peace-1-e0002-b',
    section: 'Estate of Peace 1',
    lotCode: 'E0002-B',
  },
]

export const SEED_INQUIRIES: Inquiry[] = [
  {
    id: 'inq-01',
    lotId: 'lot-memory-lawns-1-l0001-d',
    lotCode: 'L0001-D',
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
    lotId: 'lot-memory-lawns-1-l0001-l',
    lotCode: 'L0001-L',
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
    lotId: 'lot-memory-lawns-1-l0002-i',
    lotCode: 'L0002-I',
    customerName: 'Lourdes Evangelista',
    customerEmail: 'lourdes.evangelista@example.com',
    customerPhone: '+63 919 555 0129',
    type: 'Hold Request',
    status: 'Pending',
    notes: 'Interested in adjacent shaded lawn plot availability as well.',
    createdAt: '2026-12-06T11:00:00.000Z',
  },
  {
    id: 'inq-04',
    lotId: 'lot-estate-of-peace-1-e0001-c',
    lotCode: 'E0001-C',
    customerName: 'Gabriel Salcedo',
    customerEmail: 'gabriel.salcedo@example.com',
    customerPhone: '+63 920 555 0146',
    type: 'Inquiry',
    status: 'Approved - Awaiting Payment',
    notes: 'Requested installment schedule details for Estate of Peace 1.',
    createdAt: '2026-12-07T08:45:00.000Z',
  },
  {
    id: 'inq-05',
    lotId: 'lot-estate-of-peace-1-e0003-j',
    lotCode: 'E0003-J',
    customerName: 'Marisol Pangilinan',
    customerEmail: 'marisol.p@example.com',
    customerPhone: '+63 921 555 0162',
    type: 'Hold Request',
    status: 'Pending',
    notes: 'Near occupied family estate E0002-B.',
    createdAt: '2026-12-08T10:20:00.000Z',
  },
]

export const SEED_PAYMENTS: PaymentRecord[] = [
  {
    id: 'pay-01',
    inquiryId: 'inq-hist-01',
    lotId: 'lot-memory-lawns-1-l0001-f',
    lotCode: 'L0001-F',
    amount: 120000,
    method: 'Bank Transfer',
    receiptNumber: 'MHZ-2026-0001',
    recordedBy: 'Marco Villanueva',
    createdAt: '2026-11-18T10:15:00.000Z',
  },
  {
    id: 'pay-02',
    inquiryId: 'inq-hist-02',
    lotId: 'lot-memory-lawns-1-l0001-o',
    lotCode: 'L0001-O',
    amount: 120000,
    method: 'Check',
    receiptNumber: 'MHZ-2026-0002',
    recordedBy: 'Marco Villanueva',
    createdAt: '2026-11-26T15:40:00.000Z',
  },
  {
    id: 'pay-03',
    inquiryId: 'inq-hist-03',
    lotId: 'lot-estate-of-peace-1-e0001-h',
    lotCode: 'E0001-H',
    amount: 420000,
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
