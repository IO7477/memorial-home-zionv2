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
      [146, 264],
      [244, 224],
      [278, 344],
      [166, 324],
    ]),
    labelPosition: svgToLeaflet(212, 288),
    blueprintImageUrl: '/assets/blueprints/page-01.png',
    bounds: [
      [0, 0],
      [1647.06, 1000],
    ],
    neighbors: [
      { label: 'Connect to Page 02', targetSectionId: 'memory-lawns-2', position: [960, 215] },
      { label: 'Connect to Page 04', targetSectionId: 'memory-lawns-4', position: [600, 175] },
      { label: 'Connect to Page 05', targetSectionId: 'memory-lawns-5', position: [435, 620] },
    ],
  },
  {
    id: 'memory-lawns-5',
    name: 'Memory Lawns 5',
    pageRef: 'Page 05',
    category: 'Lawn',
    isDigitized: true,
    overviewPolygonCoords: poly([
      [252, 220],
      [336, 184],
      [374, 294],
      [326, 348],
      [286, 342],
    ]),
    labelPosition: svgToLeaflet(316, 272),
    bounds: [
      [0, 0],
      [1260, 1000],
    ],
    neighbors: [
      { label: 'Connect to Page 01', targetSectionId: 'memory-lawns-1', position: [1160, 560] },
      { label: 'Connect to Page 18', targetSectionId: 'gentle-acres-lawns-1', position: [90, 560] },
    ],
  },
  {
    id: 'plaza-of-hope-1',
    name: 'Plaza of Hope 1',
    pageRef: 'Page 19-A',
    category: 'Family Estate',
    isDigitized: true,
    overviewPolygonCoords: poly([
      [350, 168],
      [500, 108],
      [512, 142],
      [362, 202],
    ]),
    labelPosition: svgToLeaflet(432, 152),
    bounds: [
      [0, 0],
      [620, 1000],
    ],
    neighbors: [
      { label: 'Connect to Page 05', targetSectionId: 'memory-lawns-5', position: [360, 62] },
      { label: 'Connect to Page 18', targetSectionId: 'gentle-acres-lawns-1', position: [130, 480] },
    ],
  },
  {
    id: 'gentle-acres-lawns-1',
    name: 'Gentle Acres Lawns 1',
    pageRef: 'Page 18',
    category: 'Lawn',
    isDigitized: true,
    overviewPolygonCoords: poly([
      [368, 210],
      [516, 150],
      [562, 314],
      [522, 286],
      [435, 268],
      [396, 280],
    ]),
    labelPosition: svgToLeaflet(468, 232),
    bounds: [
      [0, 0],
      [1260, 1000],
    ],
    neighbors: [
      { label: 'Connect to Page 05', targetSectionId: 'memory-lawns-5', position: [840, 72] },
      { label: 'Connect to Page 09', targetSectionId: 'eternal-lawns-2-east', position: [400, 260] },
      { label: 'Connect to Page 10', targetSectionId: 'eternal-lawns-3', position: [220, 480] },
      { label: 'Connect to Page 19-A', targetSectionId: 'plaza-of-hope-1', position: [1170, 520] },
    ],
  },
  {
    id: 'memory-lawns-2',
    name: 'Memory Lawns 2',
    pageRef: 'Page 02',
    category: 'Lawn',
    isDigitized: true,
    overviewPolygonCoords: poly([
      [190, 358],
      [276, 374],
      [304, 464],
      [216, 486],
    ]),
    labelPosition: svgToLeaflet(246, 422),
    bounds: [
      [0, 0],
      [760, 1000],
    ],
    neighbors: [
      { label: 'Connect to Page 01', targetSectionId: 'memory-lawns-1', position: [350, 860] },
      { label: 'Connect to Page 04', targetSectionId: 'memory-lawns-4', position: [42, 340] },
    ],
  },
  {
    id: 'memory-lawns-4',
    name: 'Memory Lawns 4',
    pageRef: 'Page 04',
    category: 'Lawn',
    isDigitized: true,
    overviewPolygonCoords: poly([
      [284, 376],
      [326, 384],
      [336, 456],
      [422, 542],
      [344, 558],
      [312, 466],
    ]),
    labelPosition: svgToLeaflet(342, 480),
    bounds: [
      [0, 0],
      [760, 1000],
    ],
    neighbors: [
      { label: 'Connect to Page 02', targetSectionId: 'memory-lawns-2', position: [688, 720] },
      { label: 'Connect to Page 05', targetSectionId: 'memory-lawns-5', position: [150, 860] },
      { label: 'Connect to Page 08', targetSectionId: 'eternal-lawns-2-west', position: [120, 415] },
    ],
  },
  {
    id: 'eternal-lawns-2-west',
    name: 'Eternal Lawns 2 (West)',
    pageRef: 'Page 08',
    category: 'Lawn',
    isDigitized: true,
    overviewPolygonCoords: poly([
      [431, 381],
      [350, 381],
      [358, 345],
      [384, 314],
      [431, 302],
    ]),
    labelPosition: svgToLeaflet(388, 342),
    bounds: [
      [0, 0],
      [840, 1000],
    ],
    neighbors: [
      { label: 'Connect to Page 04', targetSectionId: 'memory-lawns-4', position: [690, 145] },
      { label: 'Connect to Page 05', targetSectionId: 'memory-lawns-5', position: [785, 865] },
      { label: 'Connect to Page 09', targetSectionId: 'eternal-lawns-2-east', position: [420, 885] },
      { label: 'Connect to Page 11', targetSectionId: 'eternal-lawns-4', position: [68, 460] },
    ],
  },
  {
    id: 'eternal-lawns-2-east',
    name: 'Eternal Lawns 2 (East)',
    pageRef: 'Page 09',
    category: 'Lawn',
    isDigitized: true,
    overviewPolygonCoords: poly([
      [439, 381],
      [439, 302],
      [486, 314],
      [512, 345],
      [520, 381],
    ]),
    labelPosition: svgToLeaflet(482, 342),
    bounds: [
      [0, 0],
      [840, 1000],
    ],
    neighbors: [
      { label: 'Connect to Page 05', targetSectionId: 'memory-lawns-5', position: [785, 420] },
      { label: 'Connect to Page 08', targetSectionId: 'eternal-lawns-2-west', position: [420, 115] },
      { label: 'Connect to Page 10', targetSectionId: 'eternal-lawns-3', position: [68, 540] },
      { label: 'Connect to Page 18', targetSectionId: 'gentle-acres-lawns-1', position: [520, 890] },
    ],
  },
  {
    id: 'eternal-lawns-3',
    name: 'Eternal Lawns 3',
    pageRef: 'Page 10',
    category: 'Lawn',
    isDigitized: true,
    overviewPolygonCoords: poly([
      [431, 389],
      [431, 468],
      [384, 456],
      [358, 425],
      [350, 389],
    ]),
    labelPosition: svgToLeaflet(388, 428),
    bounds: [
      [0, 0],
      [840, 1000],
    ],
    neighbors: [
      { label: 'Connect to Page 09', targetSectionId: 'eternal-lawns-2-east', position: [772, 540] },
      { label: 'Connect to Page 11', targetSectionId: 'eternal-lawns-4', position: [420, 115] },
    ],
  },
  {
    id: 'eternal-lawns-4',
    name: 'Eternal Lawns 4',
    pageRef: 'Page 11',
    category: 'Lawn',
    isDigitized: true,
    overviewPolygonCoords: poly([
      [439, 389],
      [520, 389],
      [512, 425],
      [486, 456],
      [439, 468],
    ]),
    labelPosition: svgToLeaflet(482, 428),
    bounds: [
      [0, 0],
      [840, 1000],
    ],
    neighbors: [
      { label: 'Connect to Page 08', targetSectionId: 'eternal-lawns-2-west', position: [772, 460] },
      { label: 'Connect to Page 10', targetSectionId: 'eternal-lawns-3', position: [420, 885] },
    ],
  },
  {
    id: 'estate-of-peace-1',
    name: 'Estate of Peace 1',
    pageRef: 'Page 07',
    category: 'Family Estate',
    isDigitized: true,
    overviewPolygonCoords: poly([
      [362, 588],
      [472, 548],
      [494, 636],
      [434, 678],
    ]),
    labelPosition: svgToLeaflet(438, 612),
    blueprintImageUrl: '/assets/blueprints/page-07.png',
    bounds: [
      [0, 0],
      [607.14, 1000],
    ],
    neighbors: [
      { label: 'Connect to Page 04', targetSectionId: 'memory-lawns-4', position: [468, 420] },
      { label: 'Connect to Page 13', targetSectionId: 'plaza-of-dignity-1', position: [335, 830] },
    ],
  },
  {
    id: 'plaza-of-dignity-1',
    name: 'Plaza of Dignity 1',
    pageRef: 'Page 13',
    category: 'Family Estate',
    isDigitized: true,
    overviewPolygonCoords: poly([
      [506, 542],
      [620, 498],
      [640, 554],
      [526, 614],
    ]),
    labelPosition: svgToLeaflet(576, 552),
    bounds: [
      [0, 0],
      [640, 1000],
    ],
    neighbors: [
      { label: 'Connect to Page 07', targetSectionId: 'estate-of-peace-1', position: [468, 76] },
    ],
  },
]
