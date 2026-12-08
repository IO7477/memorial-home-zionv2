import type { CoordinatePair, ParkSection } from '../types/schemas'

export const OVERVIEW_BOUNDS: [[number, number], [number, number]] = [
  [0, 0],
  [800, 1000],
]

/**
 * Converts [svgX, svgY] (origin top-left, 1000x800) to Leaflet CRS.Simple [y, x] (origin bottom-left).
 */
export function svgToLeaflet(svgX: number, svgY: number): CoordinatePair {
  return [800 - svgY, svgX]
}

function poly(points: Array<[number, number]>): CoordinatePair[] {
  return points.map(([x, y]) => svgToLeaflet(x, y))
}

export const SEED_SECTIONS: ParkSection[] = [
  {
    id: 'memory-lawns-1',
    name: 'Memory Lawns 1',
    pageRef: 'Page 01',
    category: 'Lawn',
    isDigitized: true,
    overviewPolygonCoords: poly([
      [136, 268],
      [244, 224],
      [282, 346],
      [160, 326],
    ]),
    labelPosition: svgToLeaflet(206, 290),
    blueprintImageUrl: '/assets/blueprints/page-01.png',
    bounds: OVERVIEW_BOUNDS,
    neighbors: [
      { label: 'Memory Lawns 5 →', targetSectionId: 'memory-lawns-5', position: [400, 950] },
      { label: '↓ Memory Lawns 2', targetSectionId: 'memory-lawns-2', position: [30, 500] },
    ],
  },
  {
    id: 'memory-lawns-5',
    name: 'Memory Lawns 5',
    pageRef: 'Page 05',
    category: 'Lawn',
    isDigitized: false,
    overviewPolygonCoords: poly([
      [252, 220],
      [344, 182],
      [380, 304],
      [336, 356],
      [290, 348],
    ]),
    labelPosition: svgToLeaflet(318, 282),
    bounds: OVERVIEW_BOUNDS,
    neighbors: [
      { label: '← Memory Lawns 1', targetSectionId: 'memory-lawns-1', position: [400, 50] },
    ],
  },
  {
    id: 'plaza-of-hope-1',
    name: 'Plaza of Hope 1',
    pageRef: 'Page 19-A',
    category: 'Family Estate',
    isDigitized: false,
    overviewPolygonCoords: poly([
      [352, 178],
      [492, 122],
      [504, 156],
      [364, 212],
    ]),
    labelPosition: svgToLeaflet(428, 166),
    bounds: OVERVIEW_BOUNDS,
    neighbors: [
      { label: '↓ Gentle Acres Lawns 1', targetSectionId: 'gentle-acres-lawns-1', position: [30, 500] },
    ],
  },
  {
    id: 'gentle-acres-lawns-1',
    name: 'Gentle Acres Lawns 1',
    pageRef: 'Page 18',
    category: 'Lawn',
    isDigitized: false,
    overviewPolygonCoords: poly([
      [368, 220],
      [508, 164],
      [552, 328],
      [472, 314],
      [402, 304],
    ]),
    labelPosition: svgToLeaflet(462, 256),
    bounds: OVERVIEW_BOUNDS,
    neighbors: [
      { label: '↑ Plaza of Hope 1', targetSectionId: 'plaza-of-hope-1', position: [770, 500] },
    ],
  },
  {
    id: 'memory-lawns-2',
    name: 'Memory Lawns 2',
    pageRef: 'Page 02',
    category: 'Lawn',
    isDigitized: false,
    overviewPolygonCoords: poly([
      [184, 356],
      [276, 372],
      [306, 464],
      [214, 488],
    ]),
    labelPosition: svgToLeaflet(246, 420),
    bounds: OVERVIEW_BOUNDS,
    neighbors: [
      { label: '↑ Memory Lawns 1', targetSectionId: 'memory-lawns-1', position: [770, 500] },
    ],
  },
  {
    id: 'memory-lawns-4',
    name: 'Memory Lawns 4',
    pageRef: 'Page 04',
    category: 'Lawn',
    isDigitized: false,
    overviewPolygonCoords: poly([
      [284, 374],
      [336, 384],
      [362, 456],
      [414, 548],
      [334, 558],
      [312, 466],
    ]),
    labelPosition: svgToLeaflet(340, 472),
    bounds: OVERVIEW_BOUNDS,
    neighbors: [
      { label: '↓ Estate of Peace 1', targetSectionId: 'estate-of-peace-1', position: [30, 500] },
    ],
  },
  {
    id: 'eternal-lawns-2-west',
    name: 'Eternal Lawns 2 (West)',
    pageRef: 'Page 08',
    category: 'Lawn',
    isDigitized: false,
    overviewPolygonCoords: poly([
      [413, 383],
      [362, 383],
      [366, 354],
      [385, 336],
      [413, 332],
    ]),
    labelPosition: svgToLeaflet(389, 360),
    bounds: OVERVIEW_BOUNDS,
    neighbors: [],
  },
  {
    id: 'eternal-lawns-2-east',
    name: 'Eternal Lawns 2 (East)',
    pageRef: 'Page 09',
    category: 'Lawn',
    isDigitized: false,
    overviewPolygonCoords: poly([
      [417, 383],
      [417, 332],
      [445, 336],
      [464, 354],
      [468, 383],
    ]),
    labelPosition: svgToLeaflet(441, 360),
    bounds: OVERVIEW_BOUNDS,
    neighbors: [],
  },
  {
    id: 'eternal-lawns-3',
    name: 'Eternal Lawns 3',
    pageRef: 'Page 10',
    category: 'Lawn',
    isDigitized: false,
    overviewPolygonCoords: poly([
      [413, 387],
      [413, 438],
      [385, 434],
      [366, 416],
      [362, 387],
    ]),
    labelPosition: svgToLeaflet(389, 412),
    bounds: OVERVIEW_BOUNDS,
    neighbors: [],
  },
  {
    id: 'eternal-lawns-4',
    name: 'Eternal Lawns 4',
    pageRef: 'Page 11',
    category: 'Lawn',
    isDigitized: false,
    overviewPolygonCoords: poly([
      [417, 387],
      [468, 387],
      [464, 416],
      [445, 434],
      [417, 438],
    ]),
    labelPosition: svgToLeaflet(441, 412),
    bounds: OVERVIEW_BOUNDS,
    neighbors: [],
  },
  {
    id: 'estate-of-peace-1',
    name: 'Estate of Peace 1',
    pageRef: 'Page 07',
    category: 'Family Estate',
    isDigitized: true,
    overviewPolygonCoords: poly([
      [356, 584],
      [466, 546],
      [490, 634],
      [428, 678],
    ]),
    labelPosition: svgToLeaflet(434, 610),
    blueprintImageUrl: '/assets/blueprints/page-07.png',
    bounds: OVERVIEW_BOUNDS,
    neighbors: [
      { label: 'Plaza of Dignity 1 →', targetSectionId: 'plaza-of-dignity-1', position: [400, 950] },
      { label: '↑ Memory Lawns 4', targetSectionId: 'memory-lawns-4', position: [770, 500] },
    ],
  },
  {
    id: 'plaza-of-dignity-1',
    name: 'Plaza of Dignity 1',
    pageRef: 'Page 13',
    category: 'Family Estate',
    isDigitized: false,
    overviewPolygonCoords: poly([
      [496, 540],
      [608, 498],
      [628, 554],
      [514, 612],
    ]),
    labelPosition: svgToLeaflet(562, 550),
    bounds: OVERVIEW_BOUNDS,
    neighbors: [
      { label: '← Estate of Peace 1', targetSectionId: 'estate-of-peace-1', position: [400, 50] },
    ],
  },
]
