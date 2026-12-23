import assert from 'node:assert/strict'
import path from 'node:path'
import test from 'node:test'
import { readFileSync } from 'node:fs'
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
      SEED_LOT_OVERRIDES,
      SEED_PAYMENTS,
      MOCK_DEFAULT_PASSWORD,
    } from ${JSON.stringify(path.join(srcDir, 'data/seed.ts'))};
    export { resetDemoData } from ${JSON.stringify(path.join(srcDir, 'services/storage.ts'))};
    export { authService, AuthServiceError } from ${JSON.stringify(path.join(srcDir, 'services/authService.ts'))};
    export { accountService, computePlanTotals } from ${JSON.stringify(path.join(srcDir, 'services/accountService.ts'))};
    export { lotService } from ${JSON.stringify(path.join(srcDir, 'services/lotService.ts'))};
    export { inquiryService } from ${JSON.stringify(path.join(srcDir, 'services/inquiryService.ts'))};
    export { paymentService } from ${JSON.stringify(path.join(srcDir, 'services/paymentService.ts'))};
    export { deceasedService } from ${JSON.stringify(path.join(srcDir, 'services/deceasedService.ts'))};
    export { sectionService } from ${JSON.stringify(path.join(srcDir, 'services/sectionService.ts'))};
    export { projectSectionLotsToOverview } from ${JSON.stringify(
      path.join(srcDir, 'features/map/overviewProjection.ts'),
    )};
    export { MAPZION_SECTION_POLYGONS } from ${JSON.stringify(
      path.join(srcDir, 'features/map/mapzionGeometry.ts'),
    )};
    export { MAPZION_SECTION_FITS } from ${JSON.stringify(
      path.join(srcDir, 'features/map/mapzionSectionFits.ts'),
    )};
    export * as insights from ${JSON.stringify(path.join(srcDir, 'features/account/accountInsights.ts'))};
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
  assert.equal(lawnLots[1].status, 'Not for Sale')
  assert.ok(lawnLots[1].notes?.toLowerCase().includes('tree'))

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

// Lot counts per section as read from the March 2026 sectional sheets (scripts/sheets/sheet-counts.json).
const SHEET_COUNTS = JSON.parse(
  readFileSync(path.resolve(__dirname, 'sheets/sheet-counts.json'), 'utf8'),
)

test('resetDemoData restores the 17 sheet sections, their sheet lot counts, and the demo activity', async () => {
  await app.resetDemoData()
  const sections = await app.sectionService.getAll()
  const lots = await app.lotService.getAll()
  const deceased = await app.deceasedService.getAll()
  const inquiries = await app.inquiryService.getAll()
  const payments = await app.paymentService.getAll()

  assert.equal(sections.length, 17)
  assert.equal(sections.every((s) => s.isDigitized), true)

  // The sheet baseline (before demo activity) matches the 2026 inventory sheets exactly.
  let expectedTotal = 0
  for (const [sectionId, expected] of Object.entries(SHEET_COUNTS.sections)) {
    const sheetLots = app.SEED_LOTS.filter((l) => l.sectionId === sectionId)
    assert.equal(sheetLots.length, expected.lots, `${sectionId} lot count`)
    assert.equal(new Set(sheetLots.map((l) => l.blockCode)).size, expected.blocks, `${sectionId} block count`)
    assert.equal(sheetLots.filter((l) => l.status === 'Sold').length, expected.sold, `${sectionId} sold lots`)
    expectedTotal += expected.lots
  }
  assert.equal(app.SEED_LOTS.length, expectedTotal)
  assert.equal(lots.length, expectedTotal)
  assert.equal(new Set(lots.map((l) => l.id)).size, lots.length, 'lot ids are unique')

  const validation = app.validateGeneratedLots(lots)
  assert.equal(validation.valid, true, validation.errors.join('; '))
  const treeLots = lots.filter((lot) => lot.hasTree)
  assert.equal(treeLots.length, 225)
  assert.equal(
    treeLots.every(
      (lot) => lot.status === 'Not for Sale' && Boolean(lot.notes?.toLowerCase().includes('tree')),
    ),
    true,
  )
  assert.equal(
    app.SEED_LOTS.filter((lot) => !lot.hasTree).every((lot) => lot.status === 'Available' || lot.status === 'Sold'),
    true,
  )

  // Demo activity: the records the staff screens show, consistent with lot statuses.
  assert.equal(inquiries.length, 41)
  assert.ok(payments.length > 100, 'receipts for the last six months')
  assert.ok(deceased.length > 100, 'interment records')
  const lotById = new Map(lots.map((l) => [l.id, l]))
  const sheetById = new Map(app.SEED_LOTS.map((l) => [l.id, l]))
  for (const d of deceased) assert.equal(lotById.get(d.lotId)?.status, 'Occupied', `${d.lotCode} occupied`)
  for (const i of inquiries.filter(
    (i) => i.type === 'Hold Request' && (i.status === 'Pending' || i.status === 'Approved - Awaiting Payment'),
  )) {
    assert.equal(lotById.get(i.lotId)?.status, 'Reserved', `${i.lotCode} reserved by ${i.id}`)
  }
  for (const p of payments) {
    const status = lotById.get(p.lotId)?.status
    assert.ok(status === 'Sold' || status === 'Occupied', `${p.receiptNumber} is on a sold lot`)
  }
  // Overrides never touch tree lots or lots the sheets mark Not for Sale.
  for (const id of Object.keys(app.SEED_LOT_OVERRIDES)) {
    assert.notEqual(sheetById.get(id)?.status, 'Not for Sale', `${id} override on a not-for-sale lot`)
  }
  assert.equal(new Set(payments.map((p) => p.receiptNumber)).size, payments.length, 'receipt numbers are unique')
  const maria = inquiries.find((i) => i.id === 'HR-2026-00418')
  assert.equal(maria?.status, 'Approved - Awaiting Payment')
  assert.equal(maria?.customerName, 'Maria Clara Santos')
})

test('block numbering follows the 2026 sheets (inventory decisions applied)', async () => {
  const lots = await app.lotService.getAll()
  const codes = (sectionId) => new Set(lots.filter((l) => l.sectionId === sectionId).map((l) => l.blockCode))
  // Gentle Acres gains LO627; Memory Lawn 5 has no LO303 / LO308 / LO323; Emerald Lawns 4 starts at L0846
  assert.ok(codes('gentle-acres-lawns-1').has('L0627'))
  for (const missing of ['L0303', 'L0308', 'L0323']) assert.ok(!codes('memory-lawns-5').has(missing))
  assert.ok(codes('emerald-lawns-4').has('L0846'))
  assert.ok(!codes('emerald-lawns-4').has('L0048'))
  // block codes never repeat across sections
  const owner = new Map()
  for (const lot of lots) {
    const prev = owner.get(lot.blockCode)
    assert.ok(!prev || prev === lot.sectionId, `${lot.blockCode} appears in ${prev} and ${lot.sectionId}`)
    owner.set(lot.blockCode, lot.sectionId)
  }
})

test('sold lots and tree lots from the sheet cannot be put on hold', async () => {
  await app.resetDemoData()
  const lots = await app.lotService.getAll()
  const sold = lots.find((l) => l.status === 'Sold')
  assert.ok(sold, 'the sheets mark some lots sold')

  const treeLot = lots.find((l) => l.hasTree)
  assert.ok(treeLot, 'the sheets mark some lots with trees')
  assert.equal(treeLot.status, 'Not for Sale')

  await app.inquiryService.create({
    lotId: treeLot.id,
    lotCode: treeLot.code,
    customerName: 'Tree Hold Test',
    customerEmail: 'tree@example.com',
    customerPhone: '+63 917 000 0009',
    type: 'Hold Request',
    notes: 'Should not reserve a tree plot',
  })

  const after = await app.lotService.getById(treeLot.id)
  assert.equal(after?.status, 'Not for Sale')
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

function pointInRing([x, y], ring) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]
    const [xj, yj] = ring[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

test('on the overview every lot sits inside its own lawn', () => {
  for (const section of app.SEED_SECTIONS) {
    const lots = app.SEED_LOTS.filter((lot) => lot.sectionId === section.id)
    const placed = app.projectSectionLotsToOverview(section, lots)
    const outside = placed.filter((lot) =>
      lot.polygonCoords.some((pt) => !pointInRing(pt, section.overviewPolygonCoords)),
    )
    assert.equal(outside.length, 0, `${section.id}: ${outside.length} lots cross the lawn edge`)
  }
})

test('on Mapzion.svg overview every lot sits inside its own parcel', () => {
  for (const section of app.SEED_SECTIONS) {
    const parcel = app.MAPZION_SECTION_POLYGONS[section.id]
    assert.ok(parcel && parcel.length >= 3, `Missing Mapzion polygon for ${section.id}`)
    const lots = app.SEED_LOTS.filter((lot) => lot.sectionId === section.id)
    const placed = app.projectSectionLotsToOverview(section, lots, app.MAPZION_SECTION_FITS)
    const outside = placed.filter((lot) =>
      lot.polygonCoords.some((pt) => !pointInRing(pt, parcel)),
    )
    assert.equal(outside.length, 0, `${section.id}: ${outside.length} lots cross the Mapzion parcel edge`)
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
  for (const id of ['carnation', 'hydrangea', 'calla', 'rose', 'gardenia', 'tulip', 'tulip-west', 'ml6-south', 'chrys-link', 'east-link']) {
    assert.ok(connected.has(`${id}:start`) && connected.has(`${id}:end`), `${id} has a dangling end`)
  }
})

test('authService supports signIn, 5-attempt lockout countdown, unlock, resetPassword, and signOut', async () => {
  await app.resetDemoData()
  assert.equal(await app.authService.getCurrentUser(), null)

  // 1-4 wrong attempts show remainingTries countdown
  for (let i = 1; i <= 4; i++) {
    await assert.rejects(
      () => app.authService.signIn('r.santos@mtzion.ph', 'wrong-pass'),
      (err) => {
        assert.ok(err instanceof app.AuthServiceError)
        assert.equal(err.code, 'INVALID_CREDENTIALS')
        assert.equal(err.remainingTries, 5 - i)
        return true
      },
    )
  }

  // 5th wrong attempt locks the account
  await assert.rejects(
    () => app.authService.signIn('r.santos@mtzion.ph', 'wrong-pass'),
    (err) => {
      assert.ok(err instanceof app.AuthServiceError)
      assert.equal(err.code, 'ACCOUNT_LOCKED')
      assert.ok(typeof err.lockedUntil === 'number' && err.lockedUntil > Date.now())
      return true
    },
  )

  const overviewLocked = await app.authService.getAuthOverview()
  const ramonLocked = overviewLocked.find((u) => u.email === 'r.santos@mtzion.ph')
  assert.equal(ramonLocked?.isLocked, true)

  // Even the valid password is rejected while locked
  await assert.rejects(
    () => app.authService.signIn('r.santos@mtzion.ph', app.MOCK_DEFAULT_PASSWORD),
    (err) => err instanceof app.AuthServiceError && err.code === 'ACCOUNT_LOCKED',
  )

  // Admin unlock restores access
  await app.authService.unlockAccount('r.santos@mtzion.ph')
  const signedIn = await app.authService.signIn('r.santos@mtzion.ph', app.MOCK_DEFAULT_PASSWORD)
  assert.equal(signedIn.role, 'Sales Agent')
  assert.equal((await app.authService.getCurrentUser())?.email, 'r.santos@mtzion.ph')

  // signOut clears current user
  await app.authService.signOut()
  assert.equal(await app.authService.getCurrentUser(), null)

  // Password reset updates password and clears any lockout
  const resetReq = await app.authService.requestPasswordReset('maria.santos@gmail.com')
  assert.equal(resetReq.expiresInMinutes, 30)
  await app.authService.resetPassword(resetReq.resetToken, 'NewPass123')
  await assert.rejects(
    () => app.authService.signIn('maria.santos@gmail.com', app.MOCK_DEFAULT_PASSWORD),
    (err) => err instanceof app.AuthServiceError && err.code === 'INVALID_CREDENTIALS',
  )
  const customerUser = await app.authService.signIn('maria.santos@gmail.com', 'NewPass123')
  assert.equal(customerUser.role, 'Customer')

  await app.resetDemoData()
})

const parkToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(new Date())

test('customer and staff see the same hold: price, down payment and section come from the lot', async () => {
  await app.resetDemoData()
  await app.authService.signIn('maria.santos@gmail.com', app.MOCK_DEFAULT_PASSWORD)
  const lots = await app.lotService.getAll()
  const lot = lots.find((l) => l.code === 'L0015-B')
  const hold = (await app.accountService.getHoldsAndInquiries()).find((h) => h.id === 'HR-2026-00418')

  // Staff see the lot's price (₱95,000); the customer is asked for 20% of it.
  assert.equal(hold.price, lot.price)
  assert.equal(hold.price, 95000)
  assert.equal(hold.downPayment, 19000)
  assert.equal(hold.sectionName, lot.section)
  assert.equal(hold.sectionName, 'Memory Lawn 1')

  // Her own lots carry the section's name too, so My lots and the park map agree.
  for (const owned of (await app.accountService.getOverview()).ownedLots) {
    assert.equal(owned.sectionName, lots.find((l) => l.id === owned.lotId).section)
  }
  await app.resetDemoData()
})

test('cancelling a hold releases it for staff and the park map, dated the day it was cancelled', async () => {
  await app.resetDemoData()
  await app.authService.signIn('maria.santos@gmail.com', app.MOCK_DEFAULT_PASSWORD)

  const cancelled = await app.accountService.cancelHold('HR-2026-00418')
  assert.equal(cancelled.status, 'Released')
  assert.equal(cancelled.releasedAt, parkToday())

  assert.equal((await app.inquiryService.getAll()).find((i) => i.id === 'HR-2026-00418').status, 'Released')
  assert.equal((await app.lotService.getAll()).find((l) => l.code === 'L0015-B').status, 'Available')

  const listed = (await app.accountService.getHoldsAndInquiries()).find((h) => h.id === 'HR-2026-00418')
  assert.equal(listed.status, 'Released')
  assert.equal(listed.releasedAt, parkToday())
  assert.equal(listed.releaseReason, 'Cancelled by customer')
  await app.resetDemoData()
})

test('a hold released by staff shows in the customer’s history, dated the day it was released', async () => {
  await app.resetDemoData()
  await app.authService.signIn('maria.santos@gmail.com', app.MOCK_DEFAULT_PASSWORD)

  await app.inquiryService.updateStatus('HR-2026-00418', 'Released')
  const listed = (await app.accountService.getHoldsAndInquiries()).find((h) => h.id === 'HR-2026-00418')
  assert.equal(listed.status, 'Released')
  assert.equal(listed.releasedAt, parkToday())
  await app.resetDemoData()
})

test('history rows date a released hold by the day it was released, else by the day it ran out', () => {
  const hold = { submittedAt: '2026-12-20', expiresAt: '2026-12-27' }
  assert.equal(app.insights.historyDate({ ...hold, status: 'Released', releasedAt: '2026-12-23' }), '2026-12-23')
  assert.equal(app.insights.historyDate({ ...hold, status: 'Released' }), '2026-12-27')
  assert.equal(app.insights.historyDate({ ...hold, status: 'Completed' }), '2026-12-20')
  assert.equal(app.insights.historyDate({ submittedAt: '2026-12-18', status: 'Completed' }), '2026-12-18')
})

test('accountService scopes data to signed-in customer, computes totals dynamically, and updates holds/profile/password', async () => {
  await app.resetDemoData()

  // Requires Customer session
  await assert.rejects(() => app.accountService.getOverview())

  await app.authService.signIn('maria.santos@gmail.com', app.MOCK_DEFAULT_PASSWORD)
  const overview = await app.accountService.getOverview()
  assert.equal(overview.profile.accountNumber, 'MZ-C-01482')
  assert.equal(overview.ownedLots.length, 2)
  assert.ok(overview.primaryPlan && overview.primaryPlanTotals)

  // Dynamic totals verify downPayment + 13 paid monthly installments
  const expectedPaid = Math.round((17000 + 13 * 1888.89) * 100) / 100
  assert.equal(overview.primaryPlanTotals.paidAmount, expectedPaid)
  assert.equal(overview.primaryPlanTotals.paidCount, 13)
  assert.equal(
    overview.primaryPlanTotals.balance,
    Math.round((85000 - expectedPaid) * 100) / 100,
  )

  // Verify L0015-B is used for hold (avoiding occupied L0014-B conflict)
  assert.equal(overview.activeHold?.lotCode, 'L0015-B')

  // Cancel hold marks it Released
  const cancelled = await app.accountService.cancelHold('HR-2026-00418')
  assert.equal(cancelled.status, 'Released')
  assert.equal(cancelled.releaseReason, 'Cancelled by customer')

  // Profile & reminders update
  const updatedProfile = await app.accountService.updateProfile({
    fullName: 'Maria Santos',
    email: 'maria.santos@gmail.com',
    phone: '+63 917 555 0100',
    address: 'Brgy. Carmen East, Rosales, Pangasinan',
  })
  assert.equal(updatedProfile.fullName, 'Maria Santos')
  const updatedRem = await app.accountService.updateReminders({ parkNews: true })
  assert.equal(updatedRem.reminders.parkNews, true)

  // Change password validates current password and updates login
  await assert.rejects(() => app.accountService.changePassword('wrong', 'Secure99'))
  await app.accountService.changePassword(app.MOCK_DEFAULT_PASSWORD, 'Secure99')
  await app.authService.signOut()
  const signedInAgain = await app.authService.signIn('maria.santos@gmail.com', 'Secure99')
  assert.equal(signedInAgain.role, 'Customer')

  await app.resetDemoData()
})

test('an installment on an occupied lot leaves it Occupied; a first payment sells a reserved lot', async () => {
  await app.resetDemoData()
  const lots = await app.lotService.getAll()
  const deceased = await app.deceasedService.getAll()
  const occupiedLot = lots.find((l) => l.id === deceased[0].lotId)
  assert.equal(occupiedLot.status, 'Occupied')
  await app.paymentService.recordPayment({
    inquiryId: `PLAN-${occupiedLot.code}`,
    lotId: occupiedLot.id,
    lotCode: occupiedLot.code,
    amount: 2111,
    method: 'Cash',
    recordedBy: 'Grace Dela Peña',
    purpose: 'Installment 4',
  })
  assert.equal((await app.lotService.getAll()).find((l) => l.id === occupiedLot.id).status, 'Occupied')

  const hold = (await app.inquiryService.getAll()).find((i) => i.status === 'Approved - Awaiting Payment')
  assert.equal((await app.lotService.getAll()).find((l) => l.id === hold.lotId).status, 'Reserved')
  await app.paymentService.recordPayment({
    inquiryId: hold.id,
    lotId: hold.lotId,
    lotCode: hold.lotCode,
    amount: 19000,
    method: 'Cash',
    recordedBy: 'Grace Dela Peña',
    customerName: hold.customerName,
    purpose: 'Down payment',
  })
  assert.equal((await app.lotService.getAll()).find((l) => l.id === hold.lotId).status, 'Sold')
  assert.equal((await app.inquiryService.getAll()).find((i) => i.id === hold.id).status, 'Completed')
})

test('installment accounts report overdue plans, most overdue first', async () => {
  await app.resetDemoData()
  const accounts = await app.paymentService.getInstallmentAccounts(new Date())
  const overdue = accounts.filter((a) => a.overdueCount > 0)
  assert.ok(overdue.length > 0)
  for (let i = 1; i < accounts.length; i++) assert.ok(accounts[i - 1].daysOverdue >= accounts[i].daysOverdue)
  for (const a of overdue) assert.equal(a.overdueAmount, Math.round(a.overdueCount * a.monthlyAmount * 100) / 100)
})

test('paying two overdue months at once clears both', async () => {
  await app.resetDemoData()
  const before = await app.paymentService.getInstallmentAccounts(new Date())
  const plan = before.find((a) => a.overdueCount === 2)
  assert.ok(plan, 'a plan two months behind')
  await app.paymentService.recordPayment({
    inquiryId: `PLAN-${plan.lotCode}`,
    lotId: plan.lotId,
    lotCode: plan.lotCode,
    amount: plan.overdueAmount,
    method: 'Cash',
    recordedBy: 'Grace Dela Peña',
    customerName: plan.customerName,
    purpose: `Installments ${plan.paidCount + 1}–${plan.paidCount + 2}`,
  })
  const after = (await app.paymentService.getInstallmentAccounts(new Date())).find((a) => a.lotId === plan.lotId)
  assert.equal(after.overdueCount, 0)
  assert.equal(after.paidCount, plan.paidCount + 2)
})

// Manila is UTC+8 all year (no daylight saving), so these UTC instants are fixed park clock times.
const manila = (isoLocal) => new Date(`${isoLocal}+08:00`)

test('the account greeting follows the park clock: morning, afternoon, evening', () => {
  assert.equal(app.insights.greetingFor(manila('2026-12-23T07:43:00')), 'Good morning')
  assert.equal(app.insights.greetingFor(manila('2026-12-23T11:59:00')), 'Good morning')
  assert.equal(app.insights.greetingFor(manila('2026-12-23T12:00:00')), 'Good afternoon')
  assert.equal(app.insights.greetingFor(manila('2026-12-23T17:59:00')), 'Good afternoon')
  assert.equal(app.insights.greetingFor(manila('2026-12-23T18:00:00')), 'Good evening')
  assert.equal(app.insights.greetingFor(manila('2026-12-23T23:30:00')), 'Good evening')
})

test('the office line says whether the park office is open (Mon–Sat, 8 AM–5 PM)', () => {
  const at = (iso) => app.insights.officeStatus(manila(iso))
  // Wed Dec 23, 2026
  assert.deepEqual(at('2026-12-23T07:43:00'), { isOpen: false, label: 'Office opens at 8:00 AM' })
  assert.deepEqual(at('2026-12-23T08:00:00'), { isOpen: true, label: 'Office open until 5:00 PM' })
  assert.deepEqual(at('2026-12-23T16:59:00'), { isOpen: true, label: 'Office open until 5:00 PM' })
  assert.deepEqual(at('2026-12-23T17:00:00'), { isOpen: false, label: 'Office opens tomorrow at 8:00 AM' })
  // Sat Dec 26 after closing, and all of Sun Dec 27
  assert.deepEqual(at('2026-12-26T17:30:00'), { isOpen: false, label: 'Office opens Monday at 8:00 AM' })
  assert.deepEqual(at('2026-12-27T10:00:00'), { isOpen: false, label: 'Office opens Monday at 8:00 AM' })
  assert.deepEqual(at('2026-12-26T09:00:00'), { isOpen: true, label: 'Office open until 5:00 PM' })
})

test('a hold counts down in whole park days to the day it expires', () => {
  const now = manila('2026-12-23T07:53:00')
  assert.deepEqual(app.insights.holdCountdown('2026-12-27', now), { daysLeft: 4, label: '4 days left', urgent: false })
  assert.deepEqual(app.insights.holdCountdown('2026-12-25', now), { daysLeft: 2, label: '2 days left', urgent: false })
  assert.deepEqual(app.insights.holdCountdown('2026-12-24', now), { daysLeft: 1, label: '1 day left', urgent: true })
  assert.deepEqual(app.insights.holdCountdown('2026-12-23', now), { daysLeft: 0, label: 'Expires today', urgent: true })
  assert.deepEqual(app.insights.holdCountdown('2026-12-20', now), { daysLeft: -3, label: 'Expired', urgent: true })
  // Late at night the park is already on the next day: 11:30 PM Dec 26 → 1 day left for Dec 27.
  assert.equal(app.insights.holdCountdown('2026-12-27', manila('2026-12-26T23:30:00')).daysLeft, 1)
  // At 12:30 AM Dec 27 the park is on its last day, even though UTC still reads Dec 26.
  assert.equal(app.insights.holdCountdown('2026-12-27', manila('2026-12-27T00:30:00')).label, 'Expires today')
})

// A 36-month plan like Maria's: ₱85,000 lot, ₱17,000 down, ₱1,888.89 a month.
function samplePlan(statusFor) {
  return {
    id: 'PLAN-TEST',
    userId: 'usr-test',
    lotId: 'lot-test',
    lotCode: 'L0142-H',
    sectionId: 'memory-lawns-3',
    sectionName: 'Memory Lawns 3',
    blockCode: 'L0142',
    lotType: 'Lawn Lot',
    totalPrice: 85000,
    downPayment: 17000,
    monthlyAmount: 1888.89,
    termMonths: 36,
    purchasedAt: '2025-11-20',
    installments: Array.from({ length: 36 }, (_, i) => ({
      number: i + 1,
      dueDate: `20${25 + Math.floor((i + 11) / 12)}-${String(((i + 11) % 12) + 1).padStart(2, '0')}-05`,
      amount: 1888.89,
      status: statusFor(i + 1),
    })),
  }
}

test('the next installment counts down in park days to its due date', () => {
  const now = manila('2026-12-23T07:53:00')
  assert.equal(app.insights.dueCountdownLabel('2027-01-05', now), 'Due in 13 days')
  assert.equal(app.insights.dueCountdownLabel('2026-12-24', now), 'Due tomorrow')
  assert.equal(app.insights.dueCountdownLabel('2026-12-23', now), 'Due today')
  assert.equal(app.insights.dueCountdownLabel('2026-12-05', now), 'Past due')
})

test('the payment strip marks paid months, the next one to pay, and overdue months', () => {
  const states = (plan) => app.insights.installmentStrip(plan).map((s) => s.state)
  const repeat = (n, v) => Array(n).fill(v)

  const onTrack = samplePlan((n) => (n <= 13 ? 'Paid' : 'Upcoming'))
  assert.deepEqual(states(onTrack), [...repeat(13, 'paid'), 'next', ...repeat(22, 'upcoming')])
  assert.deepEqual(app.insights.installmentStrip(onTrack)[13], { number: 14, state: 'next' })

  // Two months behind: those are what is owed now, so nothing else is marked next.
  const behind = samplePlan((n) => (n <= 11 ? 'Paid' : n <= 13 ? 'Overdue' : n === 14 ? 'Due' : 'Upcoming'))
  assert.deepEqual(states(behind), [...repeat(11, 'paid'), 'overdue', 'overdue', ...repeat(23, 'upcoming')])

  const paidUp = samplePlan(() => 'Paid')
  assert.deepEqual(states(paidUp), repeat(36, 'paid'))
})

test('the plan bar splits the lot price into down payment, installments paid and what is left', () => {
  const breakdown = (plan) => app.insights.planBreakdown(plan, app.computePlanTotals(plan))
  const onTrack = samplePlan((n) => (n <= 13 ? 'Paid' : 'Upcoming'))
  assert.deepEqual(breakdown(onTrack), {
    total: 85000,
    downPayment: 17000,
    installmentsPaid: 24555.57,
    remaining: 43444.43,
    paidCount: 13,
    termMonths: 36,
    shares: { downPayment: 20, installmentsPaid: 28.9, remaining: 51.1 },
  })

  const behind = samplePlan((n) => (n <= 11 ? 'Paid' : n <= 13 ? 'Overdue' : 'Upcoming'))
  assert.deepEqual(breakdown(behind).shares, { downPayment: 20, installmentsPaid: 24.4, remaining: 55.6 })

  // 36 × ₱1,888.89 rounds a few centavos over; the bar never runs past the price.
  const paidUp = breakdown(samplePlan(() => 'Paid'))
  assert.equal(paidUp.installmentsPaid, 68000)
  assert.equal(paidUp.remaining, 0)
  assert.deepEqual(paidUp.shares, { downPayment: 20, installmentsPaid: 80, remaining: 0 })
})

function pointInPolygon([x, y], points) {
  let inside = false
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i]
    const [xj, yj] = points[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

test('the park locator pins a lot inside its own lawn, drawn the same as on the park map', () => {
  const lot = app.SEED_LOTS.find((l) => l.code === 'L0142-H')
  const view = app.insights.buildParkLocator(app.SEED_SECTIONS, [{ lot, kind: 'owned' }], 'park')

  const highlighted = view.sections.filter((s) => s.highlighted)
  assert.deepEqual(highlighted.map((s) => s.id), ['memory-lawns-3'])
  // Site-plan space: x = lng, y = 800 − lat (the convention the park map uses).
  const liveOutline = app.MAPZION_SECTION_POLYGONS['memory-lawns-3'].map(([lat, lng]) => [lng, 800 - lat])
  assert.deepEqual(highlighted[0].points, liveOutline)

  assert.equal(view.pins.length, 1)
  const pin = view.pins[0]
  assert.equal(pin.lotCode, 'L0142-H')
  assert.ok(pointInPolygon([pin.x, pin.y], liveOutline), 'pin sits inside Memory Lawns 3')
  for (const other of view.sections.filter((s) => s.id !== 'memory-lawns-3')) {
    assert.ok(!pointInPolygon([pin.x, pin.y], other.points), `pin is not inside ${other.id}`)
  }

  const contains = ([x, y, w, h], px, py) => px >= x && px <= x + w && py >= y && py <= y + h
  assert.ok(contains(view.viewBox, pin.x, pin.y))
  // Zoomed to the lawn: smaller than the park view, and the pin is still in frame.
  const zoomed = app.insights.buildParkLocator(app.SEED_SECTIONS, [{ lot, kind: 'owned' }], 'section')
  assert.ok(contains(zoomed.viewBox, pin.x, pin.y))
  assert.ok(zoomed.viewBox[2] < view.viewBox[2] / 2)
})

const centreOf = (pts) => {
  const xs = pts.map((p) => p[0])
  const ys = pts.map((p) => p[1])
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]
}

test('the lots close-up draws each owned lot as its own plot among its neighbours', () => {
  const owned = ['L0142-H', 'L0141-H'].map((code) => app.SEED_LOTS.find((l) => l.code === code))
  const view = app.insights.buildLotCloseup(app.SEED_SECTIONS, app.SEED_LOTS, { owned: owned.map((l) => l.id) })
  assert.ok(view, 'two lots a few metres apart get a close-up')

  const [x, y, w, h] = view.viewBox
  const inFrame = ([px, py]) => px >= x && px <= x + w && py >= y && py <= y + h
  const ownedPlots = view.plots.filter((p) => p.mark === 'owned')
  assert.deepEqual(ownedPlots.map((p) => p.lotCode).sort(), ['L0141-H', 'L0142-H'])
  for (const plot of ownedPlots) assert.ok(plot.points.every(inFrame), `${plot.lotCode} is fully in frame`)

  // Plots are the same shapes the park map draws.
  const section = app.SEED_SECTIONS.find((s) => s.id === 'memory-lawns-3')
  const [placed] = app.projectSectionLotsToOverview(section, [owned[0]], app.MAPZION_SECTION_FITS)
  assert.deepEqual(
    ownedPlots.find((p) => p.lotId === owned[0].id).points,
    placed.polygonCoords.map(([lat, lng]) => [lng, 800 - lat]),
  )

  // Neighbours fill the frame, and it is zoomed well past the section view.
  const neighbours = view.plots.filter((p) => p.mark === null && p.points.some(inFrame))
  assert.ok(neighbours.length >= 20)
  const outline = view.sections.find((s) => s.id === 'memory-lawns-3')
  const outlineXs = outline.points.map((p) => p[0])
  assert.ok(w < (Math.max(...outlineXs) - Math.min(...outlineXs)) / 2)

  // These lots sit at the section's edge: the frame leans toward the plots, not the road beside them.
  const plotsMid = centreOf(neighbours.map((p) => centreOf(p.points)))
  const ownedMid = centreOf(ownedPlots.flatMap((p) => p.points))
  const frameMid = [x + w / 2, y + h / 2]
  const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
  assert.ok(gap(frameMid, plotsMid) < gap(ownedMid, plotsMid))
})

test('a held lot gets its own close-up, marked as on hold', () => {
  const held = app.SEED_LOTS.find((l) => l.code === 'L0015-B')
  const view = app.insights.buildLotCloseup(app.SEED_SECTIONS, app.SEED_LOTS, { hold: [held.id] })
  assert.ok(view)
  const [x, y, w, h] = view.viewBox
  const inFrame = ([px, py]) => px >= x && px <= x + w && py >= y && py <= y + h
  const marked = view.plots.filter((p) => p.mark !== null)
  assert.deepEqual(marked.map((p) => [p.lotCode, p.mark]), [['L0015-B', 'hold']])
  assert.ok(marked[0].points.every(inFrame))
  assert.ok(view.plots.filter((p) => p.mark === null && p.points.some(inFrame)).length >= 10)
  assert.deepEqual(view.sections.filter((s) => s.highlighted), [], 'a hold is not shown as yours')
})

test('lots far apart get no close-up, so the map falls back to the section view', () => {
  const near = app.SEED_LOTS.find((l) => l.code === 'L0142-H')
  const centre = (lot) => {
    const section = app.SEED_SECTIONS.find((s) => s.id === lot.sectionId)
    const [placed] = app.projectSectionLotsToOverview(section, [lot], app.MAPZION_SECTION_FITS)
    return centreOf(placed.polygonCoords.map(([lat, lng]) => [lng, 800 - lat]))
  }
  const [nx, ny] = centre(near)
  const far = app.SEED_LOTS.filter((l) => l.sectionId === 'memory-lawns-1')
    .map((lot) => ({ lot, d: Math.hypot(centre(lot)[0] - nx, centre(lot)[1] - ny) }))
    .sort((a, b) => b.d - a.d)[0]
  assert.ok(far.d > 100, 'the test lot is across the park')
  assert.equal(app.insights.buildLotCloseup(app.SEED_SECTIONS, app.SEED_LOTS, { owned: [near.id, far.lot.id] }), null)
})

test('a hold on its own zooms the map to the held lot’s section, without marking it as yours', () => {
  const lot = app.SEED_LOTS.find((l) => l.code === 'L0015-B')
  assert.equal(lot.sectionId, 'memory-lawns-1')
  const view = app.insights.buildParkLocator(app.SEED_SECTIONS, [{ lot, kind: 'hold' }], 'section')

  assert.deepEqual(view.sections.filter((s) => s.highlighted), [])
  const [x, y, w, h] = view.viewBox
  const outline = app.MAPZION_SECTION_POLYGONS['memory-lawns-1'].map(([lat, lng]) => [lng, 800 - lat])
  for (const [px, py] of outline) {
    assert.ok(px >= x && px <= x + w && py >= y && py <= y + h, 'the whole section is in frame')
  }
  const park = app.insights.buildParkLocator(app.SEED_SECTIONS, [{ lot, kind: 'hold' }], 'park')
  assert.ok(w < park.viewBox[2] / 2, 'zoomed in compared with the whole park')
})

test('the hold ring shows days left out of the hold’s 7 days', () => {
  const now = manila('2026-12-23T07:53:00')
  assert.deepEqual(app.insights.holdWindow('2026-12-20', '2026-12-27', now), { totalDays: 7, daysLeft: 4 })
  assert.deepEqual(app.insights.holdWindow('2026-12-20', '2026-12-27', manila('2026-12-28T09:00:00')), { totalDays: 7, daysLeft: 0 })
})

test('dates to remember: hold deadline, next installments and anniversaries, soonest first', () => {
  const now = manila('2026-12-23T07:53:00')
  const plan = samplePlan((n) => (n <= 13 ? 'Paid' : 'Upcoming'))
  const hold = {
    id: 'HR-T', lotId: 'lot-t', lotCode: 'L0015-B', sectionId: 'memory-lawns-1', sectionName: 'Memory Lawns 1',
    type: 'Hold Request', status: 'Approved - Awaiting Payment', price: 85000, downPayment: 17000,
    submittedAt: '2026-12-20', expiresAt: '2026-12-27',
  }
  const lots = [{ lotCode: 'L0141-H', restingPlace: { fullName: 'Ramon D. Santos', birthDate: '1950-05-12', deathDate: '2023-04-14', intermentDate: '2023-04-18' } }]
  const dates = app.insights.upcomingDates({ hold, plan, lots }, now)
  assert.deepEqual(
    dates.map((d) => [d.date, d.kind, d.title, d.detail]),
    [
      ['2026-12-27', 'hold', 'Hold ends · L0015-B', 'Pay ₱ 17,000 down at the office'],
      ['2027-01-05', 'installment', 'Installment 14', '₱ 1,888.89'],
      ['2027-02-05', 'installment', 'Installment 15', '₱ 1,888.89'],
      ['2027-04-14', 'anniversary', 'Ramon D. Santos', '4th anniversary'],
    ],
  )
  // Later in the year the anniversary comes first, and the plan's last month shows when there's room.
  const later = app.insights.upcomingDates({ hold: null, plan, lots }, manila('2028-04-06T10:00:00'), 6)
  assert.deepEqual(later.map((d) => d.kind), ['anniversary', 'installment', 'installment', 'plan-end'])
  assert.equal(later[0].detail, '5th anniversary')
  // How far off each date is, in park days.
  assert.equal(app.insights.untilLabel('2026-12-23', now), 'Today')
  assert.equal(app.insights.untilLabel('2026-12-24', now), 'Tomorrow')
  assert.equal(app.insights.untilLabel('2026-12-27', now), 'In 4 days')
  assert.equal(app.insights.untilLabel('2027-04-14', now), 'In 4 months')
})
