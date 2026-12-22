import { generateLotsFromBlock } from '../features/map/geometry'
import type {
  DeceasedRecord,
  Inquiry,
  Lot,
  LotBlock,
  PaymentRecord,
  ServicePackage,
  User, AuditEvent } from '../types/schemas'
import { buildSeedActivity } from './seedActivity'
import { SEED_SECTIONS } from './sections'
import { EMERALD_LAWNS_1_BLOCKS } from './sections/emeraldLawns1'
import { EMERALD_LAWNS_4_BLOCKS } from './sections/emeraldLawns4'
import { ESTATE_OF_PEACE_1_BLOCKS } from './sections/estateOfPeace1'
import { ETERNAL_LAWNS_2_EAST_BLOCKS } from './sections/eternalLawns2East'
import { ETERNAL_LAWNS_2_WEST_BLOCKS } from './sections/eternalLawns2West'
import { ETERNAL_LAWNS_3_BLOCKS } from './sections/eternalLawns3'
import { ETERNAL_LAWNS_4_BLOCKS } from './sections/eternalLawns4'
import { GENTLE_ACRES_LAWNS_1_BLOCKS } from './sections/gentleAcresLawns1'
import { MEMORY_LAWNS_1_BLOCKS } from './sections/memoryLawns1'
import { MEMORY_LAWNS_2_BLOCKS } from './sections/memoryLawns2'
import { MEMORY_LAWNS_3_BLOCKS } from './sections/memoryLawns3'
import { MEMORY_LAWNS_4_BLOCKS } from './sections/memoryLawns4'
import { MEMORY_LAWNS_5_BLOCKS } from './sections/memoryLawns5'
import { MEMORY_LAWNS_6_BLOCKS } from './sections/memoryLawns6'
import { MEMORY_LAWNS_6B_BLOCKS } from './sections/memoryLawns6b'
import { PLAZA_OF_DIGNITY_1_BLOCKS } from './sections/plazaOfDignity1'
import { PLAZA_OF_HOPE_1_BLOCKS } from './sections/plazaOfHope1'

export const MOCK_DEFAULT_PASSWORD = 'Zion2026!'

export const SEED_USERS: User[] = [
  {
    id: 'usr-admin-01',
    name: 'Maria Reyes',
    email: 'm.reyes@mtzion.ph',
    role: 'Admin',
  },
  {
    id: 'usr-manager-01',
    name: 'Antonio Cruz',
    email: 'a.cruz@mtzion.ph',
    role: 'Manager',
  },
  {
    id: 'usr-sales-01',
    name: 'Liza Mendoza',
    email: 'l.mendoza@mtzion.ph',
    role: 'Sales Agent',
  },
  {
    id: 'usr-sales-02',
    name: 'Ramon Santos',
    email: 'r.santos@mtzion.ph',
    role: 'Sales Agent',
  },
  {
    id: 'usr-cashier-01',
    name: 'Grace Dela Peña',
    email: 'g.delapena@mtzion.ph',
    role: 'Cashier',
  },
  {
    id: 'usr-cashier-02',
    name: 'Jun Torres',
    email: 'j.torres@mtzion.ph',
    role: 'Cashier',
  },
  {
    id: 'usr-customer-01',
    name: 'Maria Clara Santos',
    email: 'maria.santos@gmail.com',
    role: 'Customer',
  },
]

export const SEED_BLOCKS: LotBlock[] = [
  ...MEMORY_LAWNS_1_BLOCKS,
  ...MEMORY_LAWNS_2_BLOCKS,
  ...MEMORY_LAWNS_3_BLOCKS,
  ...MEMORY_LAWNS_4_BLOCKS,
  ...MEMORY_LAWNS_5_BLOCKS,
  ...MEMORY_LAWNS_6_BLOCKS,
  ...MEMORY_LAWNS_6B_BLOCKS,
  ...ETERNAL_LAWNS_2_WEST_BLOCKS,
  ...ETERNAL_LAWNS_2_EAST_BLOCKS,
  ...ETERNAL_LAWNS_3_BLOCKS,
  ...ETERNAL_LAWNS_4_BLOCKS,
  ...ESTATE_OF_PEACE_1_BLOCKS,
  ...PLAZA_OF_DIGNITY_1_BLOCKS,
  ...GENTLE_ACRES_LAWNS_1_BLOCKS,
  ...PLAZA_OF_HOPE_1_BLOCKS,
  ...EMERALD_LAWNS_1_BLOCKS,
  ...EMERALD_LAWNS_4_BLOCKS,
]

const sectionNamesById = new Map(SEED_SECTIONS.map((sec) => [sec.id, sec.name]))

export const SEED_LOTS: Lot[] = SEED_BLOCKS.flatMap((block) =>
  generateLotsFromBlock(block, sectionNamesById.get(block.sectionId) ?? block.sectionId),
)

/**
 * Demo activity (inquiries, receipts, interments) and the lot status changes it implies.
 * SEED_LOTS above stays exactly as the 2026 inventory sheets; SEED_LOT_OVERRIDES is applied
 * on top when the demo data is seeded (see services/storage.ts).
 */
const SEED_ACTIVITY = buildSeedActivity(SEED_LOTS)

export const SEED_DECEASED: DeceasedRecord[] = SEED_ACTIVITY.deceased

export const SEED_INQUIRIES: Inquiry[] = SEED_ACTIVITY.inquiries

export const SEED_PAYMENTS: PaymentRecord[] = SEED_ACTIVITY.payments

export const SEED_LOT_OVERRIDES = SEED_ACTIVITY.lotOverrides

export const SEED_AUDIT_EVENTS: AuditEvent[] = SEED_ACTIVITY.auditEvents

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
