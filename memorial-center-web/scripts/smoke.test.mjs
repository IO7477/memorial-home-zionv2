import assert from 'node:assert/strict'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { rolldown } from 'rolldown'

process.env.MHZ_TEST_MODE = '1'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const srcDir = path.resolve(__dirname, '../src')

async function loadBundledAppModules() {
  const entrySource = `
    export { generateLotsFromBlock, validateGeneratedLots } from ${JSON.stringify(
      path.join(srcDir, 'features/map/geometry.ts'),
    )};
    export { SEED_SECTIONS } from ${JSON.stringify(path.join(srcDir, 'data/sections.ts'))};
    export {
      SEED_BLOCKS,
      SEED_DECEASED,
      SEED_INQUIRIES,
      SEED_LOTS,
      SEED_PAYMENTS,
    } from ${JSON.stringify(path.join(srcDir, 'data/seed.ts'))};
    export { resetDemoData } from ${JSON.stringify(path.join(srcDir, 'services/storage.ts'))};
    export { lotService } from ${JSON.stringify(path.join(srcDir, 'services/lotService.ts'))};
    export { inquiryService } from ${JSON.stringify(path.join(srcDir, 'services/inquiryService.ts'))};
    export { paymentService } from ${JSON.stringify(path.join(srcDir, 'services/paymentService.ts'))};
    export { deceasedService } from ${JSON.stringify(path.join(srcDir, 'services/deceasedService.ts'))};
    export { sectionService } from ${JSON.stringify(path.join(srcDir, 'services/sectionService.ts'))};
  `

  const bundle = await rolldown({
    input: 'virtual:smoke-entry',
    external: (id) =>
      !id.startsWith('.') &&
      !id.startsWith('/') &&
      !id.includes(':\\') &&
      !id.includes(':/') &&
      id !== 'virtual:smoke-entry',
    plugins: [
      {
        name: 'virtual-smoke-entry',
        resolveId(id) {
          if (id === 'virtual:smoke-entry') return id
        },
        load(id) {
          if (id === 'virtual:smoke-entry') return entrySource
        },
      },
    ],
  })

  const { output } = await bundle.generate({ format: 'esm' })
  const codeBase64 = Buffer.from(output[0].code).toString('base64')
  return import(`data:text/javascript;base64,${codeBase64}`)
}

const app = await loadBundledAppModules()

test('generateLotsFromBlock produces valid 4-point polygons for 2x10 Lawn and 2x6 Estate blocks', () => {
  const lawnLots = app.generateLotsFromBlock(
    {
      id: 'blk-test-lawn',
      sectionId: 'memory-lawns-1',
      blockCode: 'T0001',
      gridRows: 2,
      gridCols: 10,
      cornerCoords: [
        [200, 100],
        [200, 500],
        [100, 500],
        [100, 100],
      ],
      activeSlots: ['A', 'B', 'C', 'K', 'L', 'M'],
      defaultType: 'Lawn Lot',
      defaultTier: 'Regular',
      defaultPrice: 95000,
      dimensions: '1.0m × 2.5m',
      slotOverrides: {
        B: { hasTree: true, tier: 'Premium', price: 120000 },
      },
    },
    'Memory Lawns 1',
  )

  assert.equal(lawnLots.length, 6)
  assert.deepEqual(
    lawnLots.map((l) => l.code),
    ['T0001-A', 'T0001-B', 'T0001-C', 'T0001-K', 'T0001-L', 'T0001-M'],
  )
  assert.equal(lawnLots[1].hasTree, true)
  assert.equal(lawnLots[1].tier, 'Premium')
  assert.equal(lawnLots[1].price, 120000)

  const estateLots = app.generateLotsFromBlock(
    {
      id: 'blk-test-estate',
      sectionId: 'estate-of-peace-1',
      blockCode: 'TE001',
      gridRows: 2,
      gridCols: 6,
      cornerCoords: [
        [300, 100],
        [300, 400],
        [200, 400],
        [200, 100],
      ],
      activeSlots: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L'],
      defaultType: 'Family Estate',
      defaultTier: 'Special Premium',
      defaultPrice: 420000,
      dimensions: '4.0m × 4.0m',
    },
    'Estate of Peace 1',
  )

  assert.equal(estateLots.length, 12)
  const validation = app.validateGeneratedLots([...lawnLots, ...estateLots])
  assert.equal(validation.valid, true, validation.errors.join('; '))
})

test('inquiryService.create with Hold Request transitions lot Available -> Reserved', async () => {
  await app.resetDemoData()
  const lotsBefore = await app.lotService.getAll()
  const availableLot = lotsBefore.find((l) => l.status === 'Available')
  assert.ok(availableLot, 'Expected an Available lot in seed data')

  const inquiry = await app.inquiryService.create({
    lotId: availableLot.id,
    lotCode: availableLot.code,
    customerName: 'Smoke Test Visitor',
    customerEmail: 'smoke@example.com',
    customerPhone: '+63 917 000 0001',
    type: 'Hold Request',
    notes: 'Testing hold flow',
  })

  assert.equal(inquiry.status, 'Pending')
  const updatedLot = await app.lotService.getById(availableLot.id)
  assert.equal(updatedLot?.status, 'Reserved')
})

test('inquiryService.updateStatus(id, Released) returns linked lot to Available', async () => {
  await app.resetDemoData()
  const lotsBefore = await app.lotService.getAll()
  const availableLot = lotsBefore.find((l) => l.status === 'Available')
  assert.ok(availableLot)

  const inquiry = await app.inquiryService.create({
    lotId: availableLot.id,
    lotCode: availableLot.code,
    customerName: 'Release Flow Visitor',
    customerEmail: 'release@example.com',
    customerPhone: '+63 917 000 0002',
    type: 'Hold Request',
    notes: '',
  })

  const released = await app.inquiryService.updateStatus(inquiry.id, 'Released')
  assert.equal(released.status, 'Released')

  const updatedLot = await app.lotService.getById(availableLot.id)
  assert.equal(updatedLot?.status, 'Available')
})

test('paymentService.recordPayment marks inquiry Completed and transitions lot to Sold', async () => {
  await app.resetDemoData()
  const inquiriesBefore = await app.inquiryService.getAll()
  const awaiting = inquiriesBefore.find((i) => i.status === 'Approved - Awaiting Payment')
  assert.ok(awaiting, 'Expected an Approved - Awaiting Payment inquiry in seed data')

  const payment = await app.paymentService.recordPayment({
    inquiryId: awaiting.id,
    lotId: awaiting.lotId,
    lotCode: awaiting.lotCode,
    amount: 95000,
    method: 'Cash',
    receiptNumber: 'MHZ-2026-TEST',
    recordedBy: 'Marco Villanueva',
  })

  assert.equal(payment.receiptNumber, 'MHZ-2026-TEST')

  const inquiriesAfter = await app.inquiryService.getAll()
  const updatedInquiry = inquiriesAfter.find((i) => i.id === awaiting.id)
  assert.equal(updatedInquiry?.status, 'Completed')

  const updatedLot = await app.lotService.getById(awaiting.lotId)
  assert.equal(updatedLot?.status, 'Sold')
})

test('deceasedService.create links record to lot and marks lot Occupied', async () => {
  await app.resetDemoData()
  const lotsBefore = await app.lotService.getAll()
  const targetLot = lotsBefore.find((l) => l.status === 'Available')
  assert.ok(targetLot)

  const created = await app.deceasedService.create({
    fullName: 'Juan Dela Cruz',
    birthDate: '1950-01-01',
    deathDate: '2026-01-01',
    intermentDate: '2026-01-05',
    lotId: targetLot.id,
    lotCode: targetLot.code,
    section: targetLot.section,
  })

  assert.equal(created.lotId, targetLot.id)
  const updatedLot = await app.lotService.getById(targetLot.id)
  assert.equal(updatedLot?.status, 'Occupied')
})

test('resetDemoData restores clean 861-lot seed with zero broken references', async () => {
  await app.resetDemoData()
  const sections = await app.sectionService.getAll()
  const lots = await app.lotService.getAll()
  const deceased = await app.deceasedService.getAll()
  const inquiries = await app.inquiryService.getAll()
  const payments = await app.paymentService.getAll()

  assert.equal(sections.length, 12)
  assert.equal(lots.length, 861)
  assert.equal(app.validateGeneratedLots(lots).valid, true)

  const lotById = new Map(lots.map((l) => [l.id, l]))
  for (const d of deceased) {
    const lot = lotById.get(d.lotId)
    assert.ok(lot, `Missing lot for deceased ${d.id}`)
    assert.equal(lot.code, d.lotCode)
    assert.equal(lot.section, d.section)
  }
  for (const i of inquiries) {
    const lot = lotById.get(i.lotId)
    assert.ok(lot, `Missing lot for inquiry ${i.id}`)
    assert.equal(lot.code, i.lotCode)
  }
  for (const p of payments) {
    const lot = lotById.get(p.lotId)
    assert.ok(lot, `Missing lot for payment ${p.id}`)
    assert.equal(lot.code, p.lotCode)
  }
})
