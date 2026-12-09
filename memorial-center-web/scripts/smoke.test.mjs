import assert from 'node:assert/strict'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { featureCollection, polygon } from '@turf/helpers'
import intersect from '@turf/intersect'
import kinks from '@turf/kinks'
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
      PARK_JUNCTIONS,
      PARK_PATHWALK_AXES,
      PARK_PATHWALK_SURFACE,
      PARK_ROADS,
    } from ${JSON.stringify(path.join(srcDir, 'data/parkNetwork.ts'))};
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
  const lotsBefore = await app.lotService.getAll()
  const availableLot = lotsBefore.find((l) => l.status === 'Available')
  assert.ok(availableLot, 'Expected an Available lot in clean seed data')

  const inquiry = await app.inquiryService.create({
    lotId: availableLot.id,
    lotCode: availableLot.code,
    customerName: 'Payment Flow Visitor',
    customerEmail: 'payment@example.com',
    customerPhone: '+63 917 000 0003',
    type: 'Hold Request',
    notes: 'Testing payment completion flow',
  })

  const awaiting = await app.inquiryService.updateStatus(
    inquiry.id,
    'Approved - Awaiting Payment',
  )
  assert.equal(awaiting.status, 'Approved - Awaiting Payment')

  const payment = await app.paymentService.recordPayment({
    inquiryId: awaiting.id,
    lotId: awaiting.lotId,
    lotCode: awaiting.lotCode,
    amount: availableLot.price,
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

test('resetDemoData restores complete 12-section 7547-lot production baseline with empty records', async () => {
  await app.resetDemoData()
  const sections = await app.sectionService.getAll()
  const lots = await app.lotService.getAll()
  const deceased = await app.deceasedService.getAll()
  const inquiries = await app.inquiryService.getAll()
  const payments = await app.paymentService.getAll()

  assert.equal(sections.length, 12)
  assert.equal(sections.every((s) => s.isDigitized), true)
  assert.equal(lots.length, 7547)
  assert.equal((await app.lotService.getBySection('memory-lawns-1')).length, 693)
  assert.equal((await app.lotService.getBySection('memory-lawns-2')).length, 939)
  assert.equal((await app.lotService.getBySection('memory-lawns-4')).length, 893)
  assert.equal((await app.lotService.getBySection('memory-lawns-5')).length, 1442)
  assert.equal((await app.lotService.getBySection('estate-of-peace-1')).length, 168)
  assert.equal((await app.lotService.getBySection('eternal-lawns-2-west')).length, 439)
  assert.equal((await app.lotService.getBySection('eternal-lawns-2-east')).length, 439)
  assert.equal((await app.lotService.getBySection('eternal-lawns-3')).length, 439)
  assert.equal((await app.lotService.getBySection('eternal-lawns-4')).length, 439)
  assert.equal((await app.lotService.getBySection('plaza-of-dignity-1')).length, 540)
  assert.equal((await app.lotService.getBySection('gentle-acres-lawns-1')).length, 972)
  assert.equal((await app.lotService.getBySection('plaza-of-hope-1')).length, 144)

  const validation = app.validateGeneratedLots(lots)
  assert.equal(validation.valid, true, validation.errors.join('; '))
  assert.equal(lots.every((lot) => lot.status === 'Available'), true)
  assert.equal(deceased.length, 0)
  assert.equal(inquiries.length, 0)
  assert.equal(payments.length, 0)
})

// ---------------------------------------------------------------- Level 1 road network topology

function closeRing(ring) {
  const [first] = ring
  const last = ring[ring.length - 1]
  return first[0] === last[0] && first[1] === last[1] ? ring : [...ring, first]
}

function toTurfPolygons(sitePolygons) {
  return sitePolygons.map((rings) => polygon(rings.map(closeRing)))
}

function ringArea(ring) {
  let sum = 0
  for (let i = 0; i < ring.length - 1; i++) {
    sum += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1]
  }
  return Math.abs(sum) / 2
}

/** Planar area of the overlap between two lists of polygons (site-plan units², not geodesic). */
function overlapArea(a, b) {
  let total = 0
  for (const pa of a) {
    for (const pb of b) {
      const hit = intersect(featureCollection([pa, pb]))
      if (!hit) continue
      const geom = hit.geometry
      const polys = geom.type === 'Polygon' ? [geom.coordinates] : geom.coordinates
      for (const rings of polys) {
        total += ringArea(rings[0]) - rings.slice(1).reduce((acc, hole) => acc + ringArea(hole), 0)
      }
    }
  }
  return total
}

function distanceToPolyline([px, py], line) {
  let best = Infinity
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, ay] = line[i]
    const [bx, by] = line[i + 1]
    const dx = bx - ax
    const dy = by - ay
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)))
    best = Math.min(best, Math.hypot(px - (ax + t * dx), py - (ay + t * dy)))
  }
  return best
}

const OVERLAP_EPSILON = 0.05 // site-plan units² (1 unit ≈ 0.4 m)

test('park road surfaces are partitioned: no two roads overlap', () => {
  const roads = app.PARK_ROADS.map((road) => ({ id: road.id, polys: toTurfPolygons(road.surface) }))
  assert.ok(roads.length >= 13)
  for (let i = 0; i < roads.length; i++) {
    for (let j = i + 1; j < roads.length; j++) {
      const area = overlapArea(roads[i].polys, roads[j].polys)
      assert.ok(area < OVERLAP_EPSILON, `${roads[i].id} overlaps ${roads[j].id} by ${area.toFixed(3)}`)
    }
  }
})

test('pathwalks never overlap road surfaces', () => {
  const paths = toTurfPolygons(app.PARK_PATHWALK_SURFACE)
  for (const road of app.PARK_ROADS) {
    const area = overlapArea(paths, toTurfPolygons(road.surface))
    assert.ok(area < OVERLAP_EPSILON, `pathwalks overlap ${road.id} by ${area.toFixed(3)}`)
  }
})

test('section outlines on the overview never overlap roads or pathwalks', () => {
  const blockers = [
    ...app.PARK_ROADS.flatMap((road) => toTurfPolygons(road.surface)),
    ...toTurfPolygons(app.PARK_PATHWALK_SURFACE),
  ]
  for (const section of app.SEED_SECTIONS) {
    // overviewPolygonCoords are Leaflet [y, x] with y up; site plan is [x, y] with y down
    const ring = section.overviewPolygonCoords.map(([lat, lng]) => [lng, 800 - lat])
    const area = overlapArea([polygon([closeRing(ring)])], blockers)
    assert.ok(area < OVERLAP_EPSILON, `${section.id} overlaps the road network by ${area.toFixed(3)}`)
  }
})

test('road and pathwalk surfaces have no self-intersections', () => {
  const all = [
    ...app.PARK_ROADS.flatMap((road) => toTurfPolygons(road.surface).map((p) => [road.id, p])),
    ...toTurfPolygons(app.PARK_PATHWALK_SURFACE).map((p) => ['pathwalks', p]),
  ]
  for (const [id, poly] of all) {
    assert.equal(kinks(poly).features.length, 0, `${id} has a self-intersecting ring`)
  }
})

test('every road/path end is snapped: tees sit on the target centerline, corners share a point', () => {
  const axisById = new Map(app.PARK_ROADS.map((road) => [road.id, road.axis]))
  const pathAxisById = new Map(app.PARK_PATHWALK_AXES.map((p) => [p.id, p.axis]))
  const endOf = (axis, end) => (end === 'start' ? axis[0] : axis[axis.length - 1])

  for (const j of app.PARK_JUNCTIONS) {
    if (j.type === 'corner') {
      const own = endOf(axisById.get(j.road), j.end)
      assert.ok(Math.hypot(own[0] - j.point[0], own[1] - j.point[1]) < 0.15, `${j.road} corner drifted`)
      continue
    }
    const targetId = j.target.replace(/^(road|path):/, '')
    const target = axisById.get(targetId) ?? pathAxisById.get(targetId)
    if (!target) continue // pads / property line are artwork, not network data
    assert.ok(
      distanceToPolyline(j.point, target) < 0.15,
      `${j.road} ${j.end} is ${distanceToPolyline(j.point, target).toFixed(2)} off ${targetId}`,
    )
  }
  // every internal road except the highway and the free perimeter ends is connected at both ends
  const connected = new Set(app.PARK_JUNCTIONS.map((j) => `${j.road}:${j.end}`))
  for (const id of ['carnation', 'hydrangea', 'calla', 'rose', 'gardenia', 'tulip', 'access-ml4-ml6']) {
    assert.ok(connected.has(`${id}:start`) && connected.has(`${id}:end`), `${id} has a dangling end`)
  }
})
