"""Build the app's section data from the digitized March 2026 sectional sheets.

Input : scripts/sheets/extracted/<section-id>.json   (produced by scripts/sheets/extract/)
Output: src/data/sections/<file>.ts                  lot blocks per section
        src/data/sectionBlueprints.ts                blueprint backdrop SVG + size per section
        src/data/sections.ts                         bounds / neighbour positions updated in place

Usage: python scripts/sheets/build_sections.py
"""
import json, re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
EXTRACTED = ROOT / 'scripts/sheets/extracted'

LAWN = dict(gridRows=2, gridCols=10, lotType='Lawn Lot', dimensions='1.0m × 2.5m', prices='LAWN_PRICES')
SECTIONS = {
    'memory-lawns-1': ('memoryLawns1', 'MEMORY_LAWNS_1_BLOCKS', 'Memory Lawn 1', LAWN),
    'memory-lawns-2': ('memoryLawns2', 'MEMORY_LAWNS_2_BLOCKS', 'Memory Lawn 2', LAWN),
    'memory-lawns-3': ('memoryLawns3', 'MEMORY_LAWNS_3_BLOCKS', 'Memory Lawn 3', LAWN),
    'memory-lawns-4': ('memoryLawns4', 'MEMORY_LAWNS_4_BLOCKS', 'Memory Lawn 4', LAWN),
    'memory-lawns-5': ('memoryLawns5', 'MEMORY_LAWNS_5_BLOCKS', 'Memory Lawn 5', LAWN),
    'memory-lawns-6': ('memoryLawns6', 'MEMORY_LAWNS_6_BLOCKS', 'Memory Lawn 6', LAWN),
    'memory-lawns-6b': ('memoryLawns6b', 'MEMORY_LAWNS_6B_BLOCKS', 'Memory Lawn 6B', LAWN),
    'eternal-lawns-2-west': ('eternalLawns2West', 'ETERNAL_LAWNS_2_WEST_BLOCKS', 'Eternal Lawns 1', LAWN),
    'eternal-lawns-2-east': ('eternalLawns2East', 'ETERNAL_LAWNS_2_EAST_BLOCKS', 'Eternal Lawns 2', LAWN),
    'eternal-lawns-3': ('eternalLawns3', 'ETERNAL_LAWNS_3_BLOCKS', 'Eternal Lawns 3', LAWN),
    'eternal-lawns-4': ('eternalLawns4', 'ETERNAL_LAWNS_4_BLOCKS', 'Eternal Lawns 4', LAWN),
    'emerald-lawns-1': ('emeraldLawns1', 'EMERALD_LAWNS_1_BLOCKS', 'Emerald Lawn 1', LAWN),
    'emerald-lawns-4': ('emeraldLawns4', 'EMERALD_LAWNS_4_BLOCKS', 'Emerald Lawns 4', LAWN),
    'gentle-acres-lawns-1': ('gentleAcresLawns1', 'GENTLE_ACRES_LAWNS_1_BLOCKS', 'Gentle Acres Lawn 1', LAWN),
    'estate-of-peace-1': ('estateOfPeace1', 'ESTATE_OF_PEACE_1_BLOCKS', 'Estate of Peace 1',
                          dict(gridRows=2, gridCols=6, lotType='Family Estate', dimensions='4.0m × 4.0m', prices='ESTATE_PRICES')),
    'plaza-of-dignity-1': ('plazaOfDignity1', 'PLAZA_OF_DIGNITY_1_BLOCKS', 'Plaza of Dignity 1',
                           dict(gridRows=3, gridCols=6, lotType='Family Estate', dimensions='4.0m × 4.0m', prices='ESTATE_PRICES')),
    'plaza-of-hope-1': ('plazaOfHope1', 'PLAZA_OF_HOPE_1_BLOCKS', 'Plaza of Hope 1',
                        dict(gridRows=3, gridCols=6, lotType='Family Estate', dimensions='4.0m × 4.0m', prices='ESTATE_PRICES')),
}


def f(v):
    s = f'{v:.1f}'
    return s[:-2] if s.endswith('.0') else s


def leaflet(pt, height):
    x, y = pt
    return [round(height - y, 2), round(x, 2)]


def svg_path(poly):
    return ' '.join('M' + ' L'.join(f'{f(x)} {f(y)}' for x, y in ring) + ' Z' for ring in poly)


def ring_area(ring):
    n = len(ring)
    if n < 3:
        return 0.0
    total = 0.0
    for i in range(n):
        x1, y1 = ring[i]
        x2, y2 = ring[(i + 1) % n]
        total += x1 * y2 - x2 * y1
    return abs(total) / 2.0


def ring_span(ring):
    xs = [p[0] for p in ring]
    ys = [p[1] for p in ring]
    return max(max(xs) - min(xs), max(ys) - min(ys))


def clean_roads(polys):
    """Drop stray text specks and tiny OCR letter punchout holes from road polygons."""
    cleaned = []
    for poly in polys:
        if not poly or ring_area(poly[0]) < 900.0:
            continue
        holes = [r for r in poly[1:] if ring_area(r) >= 4000.0]
        cleaned.append([poly[0], *holes])
    return cleaned


def clean_pathwalks(polys):
    """Keep genuine pathwalk strips and building pads while dropping small edge rubble."""
    cleaned = []
    for poly in polys:
        if not poly:
            continue
        area = ring_area(poly[0])
        span = ring_span(poly[0])
        if area >= 1500.0 or (span >= 75.0 and area >= 300.0):
            holes = [r for r in poly[1:] if ring_area(r) >= 4000.0]
            cleaned.append([poly[0], *holes])
    return cleaned


SECTION_ANNOTATIONS = {
    'memory-lawns-1': {
        'landmarks': [
            (62, 92, 130, 44, 'RESERVE AREA'),
            (324, 108, 136, 46, 'SALES PAVILION'),
            (500, 108, 48, 30, 'C.R.'),
            (592, 114, 130, 38, 'ADMIN OFFICE'),
        ],
        'roads': [
            (238, 565, -56, 'CARNATION AVENUE (10.00m R.O.W.)', 13),
            (500, 1142, 0, '2.00m PATHWALK', 10),
        ],
    },
    'memory-lawns-2': {
        'landmarks': [
            (866, 82, 102, 42, 'CHAPEL'),
            (868, 138, 44, 26, 'C.R.'),
        ],
        'roads': [
            (868, 672, -54, 'CARNATION AVENUE (10.00m R.O.W.)', 12),
            (325, 860, 0, '2.00m PATHWALK', 10),
        ],
    },
    'memory-lawns-3': {
        'landmarks': [],
        'roads': [
            (560, 940, 0, '2.00m PATHWALK', 10),
        ],
    },
    'memory-lawns-4': {
        'landmarks': [
            (64, 122, 46, 26, 'C.R.'),
        ],
        'roads': [
            (585, 514, 0, 'ORCHID ROAD (8.00m R.O.W.)', 12),
            (922, 396, -58, 'CARNATION AVENUE', 11),
            (560, 111, 0, '2.00m PATHWALK', 10),
        ],
    },
    'memory-lawns-5': {
        'landmarks': [],
        'roads': [
            (92, 246, -58, 'CARNATION AVENUE', 11),
            (92, 760, 58, 'ORCHID ROAD', 11),
            (520, 898, 0, 'HYDRANGEA ROAD (10.00m R.O.W.)', 12),
        ],
    },
    'memory-lawns-6': {
        'landmarks': [],
        'roads': [
            (225, 618, 38, 'GARDENIA DRIVE', 11),
            (845, 165, -38, 'CARNATION AVENUE', 11),
        ],
    },
    'memory-lawns-6b': {
        'landmarks': [],
        'roads': [
            (896, 275, -68, 'GARDENIA DRIVE', 11),
            (450, 742, 0, 'TULIP DRIVE', 11),
        ],
    },
    'estate-of-peace-1': {
        'landmarks': [],
        'roads': [
            (500, 86, 0, 'GARDENIA DRIVE (8.00m R.O.W.)', 11),
            (500, 354, 0, 'TULIP DRIVE (8.00m R.O.W.)', 12),
        ],
    },
    'eternal-lawns-2-west': {
        'landmarks': [],
        'roads': [
            (256, 262, -42, 'ORCHID ROAD (8.00m R.O.W.)', 12),
            (840, 86, 0, 'CARNATION AVENUE', 11),
        ],
    },
    'eternal-lawns-2-east': {
        'landmarks': [],
        'roads': [
            (742, 262, 42, 'ORCHID ROAD (8.00m R.O.W.)', 12),
            (180, 86, 0, 'CARNATION AVENUE', 11),
        ],
    },
    'eternal-lawns-3': {
        'landmarks': [],
        'roads': [
            (726, 800, -42, 'ORCHID ROAD (8.00m R.O.W.)', 12),
            (560, 84, 0, 'CALLA LILY ROAD', 11),
        ],
    },
    'eternal-lawns-4': {
        'landmarks': [],
        'roads': [
            (242, 768, 42, 'ORCHID ROAD (8.00m R.O.W.)', 12),
            (132, 680, -42, 'GARDENIA DRIVE', 11),
        ],
    },
    'gentle-acres-lawns-1': {
        'landmarks': [
            (850, 1185, 86, 36, 'COMFORT RM'),
        ],
        'roads': [
            (88, 420, -90, 'HYDRANGEA ROAD (10.00m R.O.W.)', 12),
            (500, 88, 0, 'CHRYSANTHEMUM LANE (8.00m R.O.W.)', 12),
            (258, 862, 34, 'ORCHID ROAD (8.00m R.O.W.)', 12),
            (746, 1185, 0, 'CALLA LILY RD', 11),
        ],
    },
    'plaza-of-dignity-1': {
        'landmarks': [],
        'roads': [
            (500, 88, 0, 'GARDENIA DRIVE (8.00m R.O.W.)', 11),
            (500, 294, 0, 'TULIP DRIVE (8.00m R.O.W.)', 12),
        ],
    },
    'plaza-of-hope-1': {
        'landmarks': [],
        'roads': [
            (240, 88, 0, 'HYDRANGEA ROAD', 11),
            (500, 286, 0, 'CHRYSANTHEMUM LANE (8.00m R.O.W.)', 12),
        ],
    },
    'emerald-lawns-1': {
        'landmarks': [],
        'roads': [
            (280, 128, -42, 'ORCHID ROAD (8.00m R.O.W.)', 12),
            (420, 1480, 0, 'CALLA LILY ROAD', 12),
        ],
    },
    'emerald-lawns-4': {
        'landmarks': [],
        'roads': [
            (42, 520, -90, 'CALLA LILY ROAD (8.00m R.O.W.)', 12),
            (700, 1032, 0, 'TULIP DRIVE (8.00m R.O.W.)', 11),
        ],
    },
}


LETTERS = 'ABCDEFGHIJKLMNOPQRST'


def ground_quads(block, rows, cols):
    """Ground under the lots that exist: one quad per lot row, spanning its first to last lot."""
    tl, tr, br, bl = block['corners']

    def at(u, v):
        top = (tl[0] + (tr[0] - tl[0]) * u, tl[1] + (tr[1] - tl[1]) * u)
        bot = (bl[0] + (br[0] - bl[0]) * u, bl[1] + (br[1] - bl[1]) * u)
        return (top[0] + (bot[0] - top[0]) * v, top[1] + (bot[1] - top[1]) * v)

    quads = []
    for r in range(rows):
        idx = [LETTERS.index(L) % cols for L in block['slots'] if LETTERS.index(L) // cols == r]
        if not idx:
            continue
        u0, u1, v0, v1 = min(idx) / cols, (max(idx) + 1) / cols, r / rows, (r + 1) / rows
        quads.append([at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)])
    return quads


def backdrop_svg(sid, data, title, total, cfg):
    w, h = data['width'], data['height']
    grass = ''.join(f'<path d="{svg_path(p)}"/>' for p in data['grass'])
    ground = ''.join(
        '<path d="M' + ' L'.join(f'{f(x)} {f(y)}' for x, y in q) + ' Z"/>'
        for b in data['blocks'] for q in ground_quads(b, cfg['gridRows'], cfg['gridCols']))
    roads = ''.join(f'<path d="{svg_path(p)}"/>' for p in clean_roads(data['roads']))
    paths = ''.join(f'<path d="{svg_path(p)}"/>' for p in clean_pathwalks(data['pathwalks']))
    ann = SECTION_ANNOTATIONS.get(sid, {})
    landmarks_svg = ''.join(
        f'<g><rect x="{x}" y="{y}" width="{bw}" height="{bh}" rx="4" fill="#FFFFFF" stroke="#8A9991" stroke-width="1.3"/>'
        f'<text x="{x + bw / 2}" y="{y + bh / 2 + 3.5}" font-family="Inter, system-ui, sans-serif" font-size="9" '
        f'font-weight="600" letter-spacing="0.6" fill="#2C3531" text-anchor="middle">{label}</text></g>'
        for x, y, bw, bh, label in ann.get('landmarks', [])
    )
    road_labels_svg = ''.join(
        (
            f'<text transform="translate({rx}, {ry}) rotate({rot})" font-family="Inter, system-ui, sans-serif" '
            if rot != 0
            else f'<text x="{rx}" y="{ry}" font-family="Inter, system-ui, sans-serif" '
        )
        + f'font-size="{fs}" font-weight="600" letter-spacing="1.4" fill="#3D4843" stroke="#FFFFFF" '
        + f'stroke-width="3.5" stroke-linejoin="round" paint-order="stroke" text-anchor="middle">{txt}</text>'
        for rx, ry, rot, txt, fs in ann.get('roads', [])
    )
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {f(h)}" width="{w}" height="{f(h)}">'
        # 1. Clean canvas background
        f'<rect width="{w}" height="{f(h)}" fill="#F7F9F8"/>'
        # 2. Soft lawn & ground polygons beneath roads so lot grids never clip roads
        f'<g fill="#E8EFEA" stroke="#CFDDD4" stroke-width="0.9">{grass}{ground}</g>'
        # 3. Roads (crisp curb strokes, evenodd fill to preserve genuine interior islands)
        f'<g fill="#D5DDD9" fill-rule="evenodd" stroke="#9AA8A1" stroke-width="1.4" stroke-linejoin="round">{roads}</g>'
        # 4. Pathwalks
        f'<g fill="#FFFFFF" fill-rule="evenodd" stroke="#B8C4BE" stroke-width="1.1" stroke-linejoin="round">{paths}</g>'
        # 5. Landmarks & Road labels with white text halo
        f'{landmarks_svg}'
        f'{road_labels_svg}'
        f'<text x="24" y="40" font-family="Newsreader, Georgia, serif" font-size="24" font-weight="500" fill="#2E5E4E">{title}</text>'
        f'<text x="{w - 24}" y="40" font-family="Inter, system-ui, sans-serif" font-size="12" font-weight="600" '
        f'letter-spacing="1.6" fill="#525B60" text-anchor="end">{total:,} LOTS · SECTIONAL SHEET, MARCH 2026</text>'
        '</svg>'
    )


def main():
    blueprint_entries = []
    summary = {}
    for sid, (fname, const, title, cfg) in SECTIONS.items():
        p = EXTRACTED / f'{sid}.json'
        if not p.exists():
            continue
        data = json.loads(p.read_text())
        h = data['height']
        total = sum(len(b['slots']) for b in data['blocks'])
        summary[sid] = (len(data['blocks']), total)
        lines = [
            f"import {{ buildSheetBlocks, {cfg['prices']}, type SheetBlockRecord }} from './sheetBlocks'",
            '',
            f'// {title}: digitized from the March 2026 sectional sheet ({len(data["blocks"])} blocks, {total} lots).',
            '// GENERATED by scripts/sheets/build_sections.py — do not edit by hand.',
            'const RECORDS: SheetBlockRecord[] = [',
        ]
        for b in data['blocks']:
            c = ', '.join(f'[{y}, {x}]' for y, x in (leaflet(pt, h) for pt in b['corners']))
            lines.append(f"  {{ code: '{b['code']}', corners: [{c}], slots: '{b['slots']}', kinds: '{b['kinds']}' }},")
        lines += [
            ']',
            '',
            f'export const {const} = buildSheetBlocks(',
            '  {',
            f"    sectionId: '{sid}',",
            f"    gridRows: {cfg['gridRows']},",
            f"    gridCols: {cfg['gridCols']},",
            f"    lotType: '{cfg['lotType']}',",
            f"    dimensions: '{cfg['dimensions']}',",
            f"    prices: {cfg['prices']},",
            '  },',
            '  RECORDS,',
            ')',
            '',
        ]
        (ROOT / f'src/data/sections/{fname}.ts').write_text('\n'.join(lines))
        svg = backdrop_svg(sid, data, title, total, cfg)
        assert '`' not in svg and '${' not in svg
        blueprint_entries.append((sid, h, svg))

    out = [
        '/**',
        ' * Section blueprint backdrops traced from the March 2026 sectional sheets.',
        ' * GENERATED by scripts/sheets/build_sections.py — do not edit by hand.',
        ' */',
        '',
        'export interface SectionBlueprint {',
        '  /** Blueprint height in map units (width is always 1000). */',
        '  height: number',
        '  svg: string',
        '}',
        '',
        'export const SECTION_BLUEPRINTS: Record<string, SectionBlueprint> = {',
    ]
    for sid, h, svg in blueprint_entries:
        out.append(f"  '{sid}': {{ height: {h}, svg: `{svg}` }},")
    out += ['}', '']
    (ROOT / 'src/data/sectionBlueprints.ts').write_text('\n'.join(out))

    # sections.ts: bounds + neighbour positions follow the new blueprint size
    sp = ROOT / 'src/data/sections.ts'
    src = sp.read_text()
    for sid, h, _ in blueprint_entries:
        start = src.index(f"id: '{sid}'")
        end = src.find("\n  },\n", start)
        body = src[start:end]
        body = re.sub(r"\n    blueprintImageUrl: '[^']*',", '', body)
        body = re.sub(r'bounds: \[\s*\[0, 0\],\s*\[[^\]]*\],\s*\]', f'bounds: [\n      [0, 0],\n      [{h}, 1000],\n    ]', body)
        nb = re.findall(r"\{ label: '([^']*)', targetSectionId: '([^']*)', position: \[[^\]]*\] \}", body)
        if nb:
            step = 1000 / (len(nb) + 1)
            items = ''.join(
                f"\n      {{ label: '{lab}', targetSectionId: '{tid}', position: [{round(h - 30, 2)}, {round(step * (i + 1), 1)}] }},"
                for i, (lab, tid) in enumerate(nb))
            body = re.sub(r'neighbors: \[.*?\n    \]', f'neighbors: [{items}\n    ]', body, flags=re.S)
        body = body.replace('isDigitized: false', 'isDigitized: true')
        body = re.sub(r"\n    // Coming soon:[^\n]*", '', body)
        src = src[:start] + body + src[end:]
    sp.write_text(src)
    for sid, (n, t) in summary.items():
        print(f'{sid:22s} {n:3d} blocks {t:5d} lots')
    print('total', sum(t for _, t in summary.values()))


if __name__ == '__main__':
    main()
