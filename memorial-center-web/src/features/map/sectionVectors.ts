import { createSectionFallbackBlueprintUri } from './mapConfig'

interface SectionMeta {
  title: string
  totalLots: number
  height: number
}

const SECTION_META: Record<string, SectionMeta> = {
  'memory-lawns-1': { title: 'Memory Lawn 1', totalLots: 693, height: 1154.59 },
  'memory-lawns-2': { title: 'Memory Lawn 2', totalLots: 939, height: 920.22 },
  'memory-lawns-3': { title: 'Memory Lawn 3', totalLots: 907, height: 986.08 },
  'memory-lawns-4': { title: 'Memory Lawn 4', totalLots: 893, height: 563.03 },
  'memory-lawns-5': { title: 'Memory Lawn 5', totalLots: 1442, height: 918.08 },
  'memory-lawns-6': { title: 'Memory Lawn 6', totalLots: 939, height: 788.1 },
  'memory-lawns-6b': { title: 'Memory Lawn 6B', totalLots: 679, height: 756.03 },
  'eternal-lawns-2-west': { title: 'Eternal Lawns 1', totalLots: 439, height: 1062.86 },
  'eternal-lawns-2-east': { title: 'Eternal Lawns 2', totalLots: 439, height: 1049.81 },
  'eternal-lawns-3': { title: 'Eternal Lawns 3', totalLots: 439, height: 1059.72 },
  'eternal-lawns-4': { title: 'Eternal Lawns 4', totalLots: 439, height: 1033.49 },
  'emerald-lawns-1': { title: 'Emerald Lawn 1', totalLots: 1185, height: 1795.79 },
  'emerald-lawns-4': { title: 'Emerald Lawn 4', totalLots: 263, height: 1082.16 },
  'gentle-acres-lawns-1': { title: 'Gentle Acres Lawn 1', totalLots: 1117, height: 1287.39 },
  'estate-of-peace-1': { title: 'Estate of Peace 1', totalLots: 168, height: 400.43 },
  'plaza-of-dignity-1': { title: 'Plaza of Dignity 1', totalLots: 540, height: 337.97 },
  'plaza-of-hope-1': { title: 'Plaza of Hope 1', totalLots: 144, height: 332.85 },
}

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

function fmt(n: number): string {
  const s = n.toFixed(1)
  return s.endsWith('.0') ? s.slice(0, -2) : s
}

/** Smooth cubic Bézier or polyline road drawn with outer curb stroke, inner pavement, and dashed centerline. */
function roadStroke(d: string, width = 32, options?: { centerline?: boolean }): string {
  const centerline = options?.centerline ?? true
  return [
    `<path d="${d}" fill="none" stroke="#9AA8A1" stroke-width="${width + 4}" stroke-linecap="round" stroke-linejoin="round"/>`,
    `<path d="${d}" fill="none" stroke="#D5DDD9" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`,
    centerline
      ? `<path d="${d}" fill="none" stroke="#EFF3F1" stroke-width="1.3" stroke-dasharray="10 10" stroke-linecap="round"/>`
      : '',
  ].join('')
}

function lawnPoly(d: string): string {
  return `<path d="${d}" fill="#E8EFEA" stroke="#CFDDD4" stroke-width="1.2" stroke-linejoin="round"/>`
}

function lawnRect(x: number, y: number, w: number, h: number, rx = 8): string {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="#E8EFEA" stroke="#CFDDD4" stroke-width="1.2"/>`
}

function pathwalkRect(x: number, y: number, w: number, h: number, rx = 3): string {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="#FFFFFF" stroke="#B8C4BE" stroke-width="1.2"/>`
}

function landmarkBox(
  x: number,
  y: number,
  w: number,
  h: number,
  lines: string[],
  options?: { dashed?: boolean; fill?: string },
): string {
  const dashedAttr = options?.dashed ? ' stroke-dasharray="5 4"' : ''
  const fill = options?.fill ?? '#FFFFFF'
  const cy = y + h / 2
  const textSvg =
    lines.length === 1
      ? `<text x="${x + w / 2}" y="${cy + 3.5}" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="600" letter-spacing="0.7" fill="#2C3531" text-anchor="middle">${escapeXml(lines[0])}</text>`
      : lines
          .map((line, i) => {
            const offset = (i - (lines.length - 1) / 2) * 13
            return `<text x="${x + w / 2}" y="${cy + offset + 3}" font-family="Inter, system-ui, sans-serif" font-size="9" font-weight="600" letter-spacing="0.6" fill="#2C3531" text-anchor="middle">${escapeXml(line)}</text>`
          })
          .join('')

  return `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="${fill}" stroke="#8A9991" stroke-width="1.3"${dashedAttr}/>${textSvg}</g>`
}

function roadLabel(
  x: number,
  y: number,
  text: string,
  options?: { rot?: number; size?: number },
): string {
  const rot = options?.rot ?? 0
  const size = options?.size ?? 11
  const posAttr =
    rot !== 0 ? `transform="translate(${fmt(x)}, ${fmt(y)}) rotate(${rot})"` : `x="${fmt(x)}" y="${fmt(y)}"`
  return `<text ${posAttr} font-family="Inter, system-ui, sans-serif" font-size="${size}" font-weight="600" letter-spacing="1.3" fill="#3D4843" stroke="#F7F9F8" stroke-width="3.6" stroke-linejoin="round" paint-order="stroke" text-anchor="middle">${escapeXml(text)}</text>`
}

function buildSectionBody(sectionId: string, height: number): string {
  switch (sectionId) {
    case 'memory-lawns-1': {
      // Lots occupy right/bottom-right curved wedge (x:61..939, y:114..1133)
      // L0001 at top-right (x:763..939, y:114..200); L0013 active starts at x:658, y:114
      const lawn = lawnPoly(
        'M 642 108 L 944 108 L 944 1134 L 54 1134 L 54 1036 C 148 840, 260 645, 385 450 C 460 330, 540 205, 642 108 Z',
      )
      const roundaboutRoad = [
        // Top connector curving cleanly out from the roundabout toward Carnation Ave
        roadStroke(
          'M 442 162 C 392 248, 324 398, 232 566 C 144 728, 76 880, 24 1044',
          36,
        ),
        roadStroke('M 444 128 C 482 118, 514 96, 546 66', 28, { centerline: false }),
        // Top roundabout ring (empty landscaped interior circle)
        '<circle cx="394" cy="136" r="52" fill="none" stroke="#9AA8A1" stroke-width="34"/>',
        '<circle cx="394" cy="136" r="52" fill="none" stroke="#D5DDD9" stroke-width="30"/>',
        '<circle cx="394" cy="136" r="35" fill="#E8EFEA" stroke="#9AA8A1" stroke-width="1.5"/>',
      ].join('')
      const pathwalks = [
        pathwalkRect(54, 1138, 892, 12),
        pathwalkRect(14, 214, 12, 800),
      ].join('')
      const landmarks = [
        // Top-right rectangular building above L0001
        landmarkBox(760, 46, 184, 52, ['SALES PAVILION', 'ADMIN OFFICE']),
        // Neat C.R. square immediately left of L0013
        landmarkBox(594, 126, 52, 44, ['C.R.']),
        // Reserve Areas strictly left of the roundabout
        landmarkBox(42, 62, 192, 130, ['RESERVE AREAS'], { dashed: true, fill: '#EEF4F0' }),
      ].join('')
      const labels = [
        roadLabel(226, 558, 'CARNATION AVENUE (10.00m R.O.W.)', { rot: -59, size: 12 }),
        roadLabel(500, 1148, '2.00m PATHWALK', { size: 9.5 }),
      ].join('')
      return `${lawn}${roundaboutRoad}${pathwalks}${landmarks}${labels}`
    }

    case 'memory-lawns-2': {
      // Lots span x:54..946, y:118..843; bottom-right curve tapers L0045..L0059
      const lawn = lawnPoly(
        'M 50 112 L 806 112 L 950 186 L 950 536 C 905 635, 835 745, 760 846 L 50 846 Z',
      )
      const roads = roadStroke(
        'M 982 325 C 958 460, 906 588, 840 692 C 786 776, 738 836, 678 892',
        36,
      )
      const pathwalks = [
        pathwalkRect(50, 100, 756, 10),
        pathwalkRect(50, 850, 636, 10),
        pathwalkRect(32, 112, 12, 738),
      ].join('')
      const landmarks = [
        landmarkBox(802, 54, 140, 48, ['CHAPEL']),
        landmarkBox(872, 114, 62, 42, ['C.R.']),
      ].join('')
      const labels = [
        roadLabel(862, 668, 'CARNATION AVENUE (10.00m R.O.W.)', { rot: -55, size: 11.5 }),
        roadLabel(360, 864, '2.00m PATHWALK', { size: 9.5 }),
      ].join('')
      return `${lawn}${roads}${pathwalks}${landmarks}${labels}`
    }

    case 'memory-lawns-3': {
      const lawn = lawnRect(50, 50, 904, 882)
      const roads = roadStroke(
        'M 18 886 C 88 946, 224 962, 480 962 L 972 962',
        32,
      )
      const pathwalks = [
        pathwalkRect(50, 934, 904, 10),
        pathwalkRect(28, 56, 12, 800),
      ].join('')
      const labels = [
        roadLabel(540, 943, '2.00m PATHWALK', { size: 9.5 }),
      ].join('')
      return `${lawn}${roads}${pathwalks}${labels}`
    }

    case 'memory-lawns-4': {
      // Lots x:58..1022, y:122..540; bottom-left L0205 ends y=331, L0202/L0194 go to y=540
      const lawn = lawnPoly(
        'M 122 116 L 986 116 L 986 276 C 950 375, 882 458, 770 500 L 386 544 L 160 544 L 54 336 L 54 170 Z',
      )
      const roads = [
        roadStroke('M 988 210 C 966 340, 898 456, 756 516 C 690 542, 620 550, 535 552', 30),
        roadStroke('M 26 364 C 82 460, 152 542, 240 552 L 560 552', 26),
      ].join('')
      const pathwalks = [
        pathwalkRect(126, 102, 858, 10),
        pathwalkRect(34, 122, 12, 212),
      ].join('')
      const landmarks = [
        landmarkBox(56, 118, 56, 42, ['C.R.']),
      ].join('')
      const labels = [
        roadLabel(896, 404, 'CARNATION AVENUE', { rot: -52, size: 11 }),
        roadLabel(560, 555, 'ORCHID ROAD (8.00m R.O.W.)', { size: 10.5 }),
        roadLabel(540, 110, '2.00m PATHWALK', { size: 9.5 }),
      ].join('')
      return `${lawn}${roads}${pathwalks}${landmarks}${labels}`
    }

    case 'memory-lawns-5': {
      // Lots x:55..963, y:119..881; curved left indentations top & bottom
      const lawn = lawnPoly(
        'M 182 112 L 968 112 L 968 886 L 182 886 C 110 805, 58 680, 50 532 C 52 380, 102 230, 182 112 Z',
      )
      const roads = [
        roadStroke('M 18 462 C 48 308, 122 182, 256 96', 32),
        roadStroke('M 18 546 C 52 702, 128 820, 266 898', 30),
        roadStroke('M 244 900 L 984 900', 28),
      ].join('')
      const pathwalks = pathwalkRect(184, 96, 784, 11)
      const labels = [
        roadLabel(104, 264, 'CARNATION AVENUE', { rot: -56, size: 11 }),
        roadLabel(106, 756, 'ORCHID ROAD', { rot: 56, size: 11 }),
        roadLabel(590, 904, 'HYDRANGEA ROAD (10.00m R.O.W.)', { size: 11.5 }),
      ].join('')
      return `${lawn}${roads}${pathwalks}${labels}`
    }

    case 'memory-lawns-6': {
      const lawn = lawnPoly(
        'M 50 112 L 820 112 C 885 170, 932 238, 952 320 L 952 554 L 566 742 L 434 742 C 260 660, 120 568, 50 492 Z',
      )
      const roads = [
        roadStroke('M 764 72 C 872 132, 944 208, 982 318', 28),
        roadStroke('M 980 486 C 892 606, 758 696, 566 758 C 368 738, 198 638, 34 510', 30),
      ].join('')
      const pathwalks = pathwalkRect(52, 96, 718, 10)
      const labels = [
        roadLabel(874, 168, 'CARNATION AVENUE', { rot: 40, size: 11 }),
        roadLabel(265, 650, 'GARDENIA DRIVE', { rot: 36, size: 11 }),
      ].join('')
      return `${lawn}${roads}${pathwalks}${labels}`
    }

    case 'memory-lawns-6b': {
      const lawn = lawnPoly(
        'M 56 118 L 892 118 C 930 230, 962 365, 986 508 L 986 676 L 56 676 Z',
      )
      const roads = [
        roadStroke('M 820 82 C 892 192, 946 340, 982 492', 30),
        roadStroke('M 32 714 L 986 714', 32),
      ].join('')
      const pathwalks = [
        pathwalkRect(56, 100, 740, 10),
        pathwalkRect(34, 120, 12, 556),
      ].join('')
      const labels = [
        roadLabel(914, 282, 'GARDENIA DRIVE', { rot: 70, size: 11 }),
        roadLabel(490, 718, 'TULIP DRIVE', { size: 11.5 }),
      ].join('')
      return `${lawn}${roads}${pathwalks}${labels}`
    }

    case 'eternal-lawns-2-west': {
      const lawn = lawnPoly(
        'M 50 440 C 122 260, 290 128, 496 112 L 950 112 L 950 988 L 50 988 Z',
      )
      const roads = [
        roadStroke('M 24 615 C 52 342, 258 118, 616 74 L 976 74', 34),
        // Central Orchid Road roundabout quarter-arc at bottom-right
        '<circle cx="984" cy="1030" r="88" fill="none" stroke="#9AA8A1" stroke-width="34"/>',
        '<circle cx="984" cy="1030" r="88" fill="none" stroke="#D5DDD9" stroke-width="30"/>',
      ].join('')
      const pathwalks = [
        pathwalkRect(956, 114, 12, 868),
        pathwalkRect(54, 1004, 860, 12),
      ].join('')
      const labels = [
        roadLabel(220, 252, 'ORCHID ROAD (8.00m R.O.W.)', { rot: -44, size: 12 }),
        roadLabel(790, 78, 'CARNATION AVENUE', { size: 11 }),
      ].join('')
      return `${lawn}${roads}${pathwalks}${labels}`
    }

    case 'eternal-lawns-2-east': {
      const lawn = lawnPoly(
        'M 50 112 L 504 112 C 710 128, 878 260, 950 440 L 950 988 L 50 988 Z',
      )
      const roads = [
        roadStroke('M 24 74 L 384 74 C 742 118, 948 342, 976 615', 34),
        '<circle cx="16" cy="1020" r="88" fill="none" stroke="#9AA8A1" stroke-width="34"/>',
        '<circle cx="16" cy="1020" r="88" fill="none" stroke="#D5DDD9" stroke-width="30"/>',
      ].join('')
      const pathwalks = [
        pathwalkRect(30, 114, 12, 868),
        pathwalkRect(86, 998, 860, 12),
      ].join('')
      const labels = [
        roadLabel(780, 252, 'ORCHID ROAD (8.00m R.O.W.)', { rot: 44, size: 12 }),
        roadLabel(210, 78, 'CARNATION AVENUE', { size: 11 }),
      ].join('')
      return `${lawn}${roads}${pathwalks}${labels}`
    }

    case 'eternal-lawns-3': {
      const lawn = lawnPoly(
        'M 50 112 L 950 112 L 950 660 C 875 840, 705 972, 496 988 L 50 988 Z',
      )
      const roads = [
        roadStroke('M 976 420 C 948 708, 738 938, 362 1012 L 26 1012', 34),
        '<circle cx="16" cy="40" r="86" fill="none" stroke="#9AA8A1" stroke-width="34"/>',
        '<circle cx="16" cy="40" r="86" fill="none" stroke="#D5DDD9" stroke-width="30"/>',
      ].join('')
      const pathwalks = [
        pathwalkRect(88, 92, 860, 12),
        pathwalkRect(30, 120, 12, 860),
      ].join('')
      const labels = [
        roadLabel(746, 816, 'ORCHID ROAD (8.00m R.O.W.)', { rot: -43, size: 12 }),
        roadLabel(540, 82, 'CALLA LILY ROAD', { size: 11 }),
      ].join('')
      return `${lawn}${roads}${pathwalks}${labels}`
    }

    case 'eternal-lawns-4': {
      const lawn = lawnPoly(
        'M 50 112 L 950 112 L 950 988 L 504 988 C 295 972, 125 840, 50 660 Z',
      )
      const roads = [
        roadStroke('M 24 420 C 52 708, 262 938, 638 998 L 974 998', 34),
        '<circle cx="984" cy="40" r="86" fill="none" stroke="#9AA8A1" stroke-width="34"/>',
        '<circle cx="984" cy="40" r="86" fill="none" stroke="#D5DDD9" stroke-width="30"/>',
      ].join('')
      const pathwalks = [
        pathwalkRect(54, 92, 856, 12),
        pathwalkRect(956, 120, 12, 860),
      ].join('')
      const labels = [
        roadLabel(246, 804, 'ORCHID ROAD (8.00m R.O.W.)', { rot: 43, size: 12 }),
        roadLabel(138, 688, 'GARDENIA DRIVE', { rot: 45, size: 11 }),
      ].join('')
      return `${lawn}${roads}${pathwalks}${labels}`
    }

    case 'emerald-lawns-1': {
      // Lots x:99..901, y:128..1772; diagonal bottom-right cutoff from (901,989) to (259,1772)
      const lawn = lawnPoly(
        'M 92 122 L 908 122 L 908 996 C 755 1230, 535 1495, 266 1776 L 92 1776 Z',
      )
      const roads = [
        roadStroke('M 36 78 L 964 78', 32),
        roadStroke('M 966 968 C 858 1175, 635 1455, 314 1778', 34),
      ].join('')
      const pathwalks = [
        pathwalkRect(96, 102, 810, 12),
        pathwalkRect(64, 122, 14, 1650),
      ].join('')
      const labels = [
        roadLabel(490, 82, 'ORCHID ROAD (8.00m R.O.W.)', { size: 12 }),
        roadLabel(698, 1398, 'CALLA LILY ROAD', { rot: -48, size: 12 }),
      ].join('')
      return `${lawn}${roads}${pathwalks}${labels}`
    }

    case 'emerald-lawns-4': {
      const lawn = lawnRect(50, 114, 928, 894)
      const roads = [
        roadStroke('M 22 68 L 22 1044', 28),
        roadStroke('M 22 1044 L 980 1044', 32),
      ].join('')
      const pathwalks = [
        pathwalkRect(52, 94, 920, 12),
        pathwalkRect(52, 1010, 440, 12),
      ].join('')
      const labels = [
        roadLabel(26, 520, 'CALLA LILY ROAD (8.00m R.O.W.)', { rot: -90, size: 11.5 }),
        roadLabel(660, 1048, 'TULIP DRIVE (8.00m R.O.W.)', { size: 11.5 }),
      ].join('')
      return `${lawn}${roads}${pathwalks}${labels}`
    }

    case 'gentle-acres-lawns-1': {
      // Lots x:67..933, y:118..1236; diagonal bottom-left from (67,680) -> (789,1095)
      const lawn = lawnPoly(
        'M 62 112 L 940 112 L 940 1242 L 784 1242 L 62 686 Z',
      )
      const roads = [
        roadStroke('M 32 76 L 968 76', 30),
        roadStroke('M 32 76 L 32 716 C 170 865, 398 1030, 686 1196', 32),
        roadStroke('M 686 1256 L 976 1256', 30),
      ].join('')
      const pathwalks = [
        pathwalkRect(66, 98, 868, 10),
        pathwalkRect(48, 114, 10, 560),
      ].join('')
      const landmarks = [
        landmarkBox(650, 1172, 96, 44, ['COMFORT RM']),
      ].join('')
      const labels = [
        roadLabel(500, 80, 'CHRYSANTHEMUM LANE (8.00m R.O.W.)', { size: 11.5 }),
        roadLabel(36, 410, 'HYDRANGEA ROAD (10.00m R.O.W.)', { rot: -90, size: 11.5 }),
        roadLabel(300, 944, 'ORCHID ROAD (8.00m R.O.W.)', { rot: 33, size: 11.5 }),
        roadLabel(835, 1260, 'CALLA LILY RD', { size: 11 }),
      ].join('')
      return `${lawn}${roads}${pathwalks}${landmarks}${labels}`
    }

    case 'estate-of-peace-1': {
      const lawn = lawnRect(48, 112, 904, 216)
      const roads = [
        roadStroke('M 20 80 L 980 80', 28),
        roadStroke('M 20 364 L 980 364', 30),
      ].join('')
      const pathwalks = [
        pathwalkRect(48, 100, 904, 10),
        pathwalkRect(48, 330, 904, 10),
        pathwalkRect(28, 112, 12, 216),
      ].join('')
      const labels = [
        roadLabel(500, 84, 'GARDENIA DRIVE (8.00m R.O.W.)', { size: 11 }),
        roadLabel(500, 368, 'TULIP DRIVE (8.00m R.O.W.)', { size: 11.5 }),
      ].join('')
      return `${lawn}${roads}${pathwalks}${labels}`
    }

    case 'plaza-of-dignity-1': {
      const lawn = lawnRect(48, 112, 904, 154)
      const roads = [
        roadStroke('M 20 80 L 974 80 L 974 302', 26),
        roadStroke('M 20 302 L 974 302', 28),
      ].join('')
      const pathwalks = [
        pathwalkRect(48, 100, 904, 9),
        pathwalkRect(48, 268, 904, 9),
      ].join('')
      const labels = [
        roadLabel(500, 84, 'GARDENIA DRIVE (8.00m R.O.W.)', { size: 11 }),
        roadLabel(500, 306, 'TULIP DRIVE (8.00m R.O.W.)', { size: 11.5 }),
        roadLabel(976, 190, 'ROSE LANE', { rot: -90, size: 10 }),
      ].join('')
      return `${lawn}${roads}${pathwalks}${labels}`
    }

    case 'plaza-of-hope-1': {
      const lawn = lawnRect(48, 112, 904, 150)
      const roads = [
        roadStroke('M 20 80 L 980 80', 28),
        roadStroke('M 20 296 L 980 296', 28),
      ].join('')
      const pathwalks = [
        pathwalkRect(48, 100, 904, 9),
        pathwalkRect(48, 264, 904, 9),
      ].join('')
      const labels = [
        roadLabel(500, 84, 'HYDRANGEA ROAD (10.00m R.O.W.)', { size: 11 }),
        roadLabel(500, 300, 'CHRYSANTHEMUM LANE (8.00m R.O.W.)', { size: 11.5 }),
      ].join('')
      return `${lawn}${roads}${pathwalks}${labels}`
    }

    default: {
      return lawnRect(40, 80, 920, Math.max(120, height - 160))
    }
  }
}

function buildSmoothSectionSvg(sectionId: string): string | null {
  const meta = SECTION_META[sectionId]
  if (!meta) return null

  const { height, title, totalLots } = meta
  const subtitle = `${totalLots.toLocaleString('en-US')} LOTS · SECTIONAL SHEET`

  const body = buildSectionBody(sectionId, height)

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 ${fmt(height)}" width="1000" height="${fmt(height)}">`,
    `<rect width="1000" height="${fmt(height)}" fill="#F7F9F8"/>`,
    body,
    `<text x="24" y="34" font-family="Newsreader, Georgia, serif" font-size="22" font-weight="500" fill="#2E5E4E">${escapeXml(title)}</text>`,
    `<text x="976" y="34" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="600" letter-spacing="1.5" fill="#525B60" text-anchor="end">${escapeXml(subtitle)}</text>`,
    `</svg>`,
  ].join('')
}

function svgToDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

const URI_CACHE = new Map<string, string>()

/** Clean, smooth cubic-Bézier CAD vector backdrop for each digitized section. */
export function getSectionVectorBackdropUri(
  sectionId?: string | null,
  sectionTitle?: string,
): string {
  if (!sectionId) return createSectionFallbackBlueprintUri(sectionTitle)

  let uri = URI_CACHE.get(sectionId)
  if (!uri) {
    const svg = buildSmoothSectionSvg(sectionId)
    if (!svg) return createSectionFallbackBlueprintUri(sectionTitle)
    uri = svgToDataUri(svg)
    URI_CACHE.set(sectionId, uri)
  }
  return uri
}
