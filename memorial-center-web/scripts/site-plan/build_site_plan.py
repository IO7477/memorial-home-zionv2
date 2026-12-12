"""Build the Level 1 site plan for the park overview map.

Writes (relative to memorial-center-web/):
  src/data/parkNetwork.ts      snapped, non-overlapping road + pathwalk network (Leaflet vector layers)
  src/data/parkSitePlanArt.ts  base artwork + road-name artwork (SVG data URIs)
  src/data/parkSiteGeo.ts      the same artwork as vector geometry (MapLibre layers)
  src/data/sections.ts         overviewPolygonCoords + labelPosition of every section (in place)

Usage:  pip install -r scripts/site-plan/requirements.txt
        python scripts/site-plan/build_site_plan.py
Then:   npm test   (topology checks: no overlaps, every junction snapped)
If section outlines change, bump STORAGE_KEYS.sections in src/services/storage.ts.
"""
import sys, math, json, random, re
from pathlib import Path
HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0, str(HERE))
from shapely.geometry import LineString, Point, Polygon, MultiPolygon
from shapely.ops import unary_union, polylabel, substring
from shapely import affinity
import geom as G
import network as N

S = 0.5
def T(x, y):
    return (20 + x * S, 110 + (y - 250) * S)
def tg(g):
    return affinity.affine_transform(g, [S, 0, 0, S, 20, 110 - 250 * S])
def f(v):
    s = f'{v:.1f}'
    return '0' if s in ('0.0', '-0.0') else (s[:-2] if s.endswith('.0') else s)
def polys(g):
    if g.is_empty:
        return []
    return [p for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon']
def path_d(g, tol=0.25):
    g = g.simplify(tol, preserve_topology=True)
    out = []
    for p in polys(g):
        for ring in [p.exterior, *p.interiors]:
            pts = list(ring.coords)[:-1]
            out.append('M' + ' L'.join(f'{f(x)} {f(y)}' for x, y in pts) + ' Z')
    return ' '.join(out)
def line_d(pts):
    return 'M' + ' L'.join(f'{f(x)} {f(y)}' for x, y in pts)
def biggest(g):
    ps = polys(g)
    return max(ps, key=lambda p: p.area)

net = N.build_network()
pads = unary_union([G.ADMIN_PAD, G.CHAPEL_PAD])
blockers = unary_union([net['streets'], net['highway'], net['path_surface'], pads])
disk = Point(G.CIRCLE_C).buffer(G.CIRCLE_R + G.CIRCLE_W / 2, resolution=96)
inner = Point(G.CIRCLE_C).buffer(G.CIRCLE_R - G.CIRCLE_W / 2, resolution=96)

# ------------------------------------------------------------ parcels
GROUND = biggest(G.GROUND.difference(net['highway']))
far = 400
def ext(p):
    dx, dy = p[0] - G.HUB[0], p[1] - G.HUB[1]; d = math.hypot(dx, dy)
    return (G.HUB[0] + dx / d * far, G.HUB[1] + dy / d * far)
W, Nn, E, Ss = (ext(G.SPOKES[k]) for k in 'WNES')
# Quarters of the roundabout island, between consecutive spokes (they are not square on the board).
def wedge(a, b):
    return Polygon([G.HUB, a, (a[0] + b[0] - G.HUB[0], a[1] + b[1] - G.HUB[1]), b])
quads = {'NW': wedge(W, Nn), 'NE': wedge(Nn, E), 'SE': wedge(E, Ss), 'SW': wedge(Ss, W)}
sections = {}
for q, poly in quads.items():
    sections[G.QUAD_TO_SECTION[q]] = biggest(inner.intersection(poly).difference(net['spoke_surface']))
lawns = GROUND.difference(blockers).difference(disk)
def lawn_at(pt):
    return next(c for c in polys(lawns) if c.contains(Point(pt)))
# Whole lawns: on the board every section's lawn is bounded by roads and pathwalks.
for sid, pt in G.SECTION_POINTS.items():
    sections[sid] = lawn_at(pt)
    if sid in G.SECTION_CLIP:
        sections[sid] = biggest(sections[sid].intersection(G.SECTION_CLIP[sid]))
taken = unary_union(list(sections.values()))
reserve = biggest(Polygon(G.RESERVE_CELL).intersection(GROUND).difference(blockers).difference(taken))

# Memory Lawn 6 / 6B share one lawn. On the sheets the blocks run in columns parallel to
# Gardenia Drive; the column beside it holds 7 blocks of 6B (LO283-LO289) and 6 of ML-6
# (LO290-LO295), so the boundary sits 7/13 of the way from the Estate of Peace pathwalk
# to the roundabout, parallel to that pathwalk.
ml6_lawn = lawn_at(G.ML6_POINT)
gard = net['axes']['gardenia']
peace = net['axes']['ml6-south']   # north edge of the Estate of Peace
s_peace = gard.project(Point(peace.coords[0]))
s_ring = gard.project(Point(gard.coords[0])) + G.CIRCLE_W / 2
split_pt = gard.interpolate(s_peace - (s_peace - s_ring) * 7 / 13)
(px0, py0), (px1, py1) = peace.coords[0], peace.coords[-1]
dl = math.hypot(px1 - px0, py1 - py0); dx, dy = (px1 - px0) / dl, (py1 - py0) / dl
nx, ny = -dy, dx
mid = peace.interpolate(0.5, normalized=True)
if (mid.x - split_pt.x) * nx + (mid.y - split_pt.y) * ny < 0:
    nx, ny = -nx, -ny                                  # normal points towards the 6B (south) side
half = Polygon([(split_pt.x - dx * 900, split_pt.y - dy * 900), (split_pt.x + dx * 900, split_pt.y + dy * 900),
                (split_pt.x + dx * 900 + nx * 900, split_pt.y + dy * 900 + ny * 900),
                (split_pt.x - dx * 900 + nx * 900, split_pt.y - dy * 900 + ny * 900)])
sections['memory-lawns-6b'] = biggest(ml6_lawn.intersection(half))
sections['memory-lawns-6'] = biggest(ml6_lawn.difference(half))

# Emerald Lawns 4 is only the Rose Lane / Tulip Drive corner of a larger lawn. Its sheet shows
# 3 block columns x 6 block rows (L0846-L0869) of 2x10-lot blocks = 30 lots across, 12 rows deep.
# Size it from the lot pitch of whole sections already traced (Memory Lawn 3: 1,000 lots;
# Memory Lawn 5: 1,442 lots), keeping the sheet's 30:12 lot grid and a lot ratio of 1:2.2.
lot_area = (sections['memory-lawns-3'].area / 1000 + sections['memory-lawns-5'].area / 1442) / 2
lot_w = math.sqrt(lot_area / 2.2)
el4_w, el4_h = 30 * lot_w, 12 * lot_w * 2.2
rose = net['axes']['rose']
(rx0, ry0), (rx1, ry1) = rose.coords[0], rose.coords[-1]
rl = math.hypot(rx1 - rx0, ry1 - ry0); ux, uy = (rx1 - rx0) / rl, (ry1 - ry0) / rl   # along Rose, southwards
ex, ey = -uy, ux                                                                     # perpendicular
if ex < 0:
    ex, ey = -ex, -ey                                                                # eastwards
cx_, cy_ = rose.coords[-1]
rw, tw = net['roads']['rose']['width'] / 2, net['roads']['tulip']['width'] / 2
rect = Polygon([(cx_ + ex * rw, cy_ + ey * rw), (cx_ + ex * (rw + el4_w), cy_ + ey * (rw + el4_w)),
                (cx_ + ex * (rw + el4_w) - ux * (tw + el4_h), cy_ + ey * (rw + el4_w) - uy * (tw + el4_h)),
                (cx_ + ex * rw - ux * (tw + el4_h), cy_ + ey * rw - uy * (tw + el4_h))])
# (pulled in a hair so its cut corner at the Rose / Tulip junction stays clear of the road surface)
sections['emerald-lawns-4'] = biggest(lawn_at(G.EMERALD4_POINT).intersection(rect).buffer(-0.15, join_style=2))
print('lot pitch (photo px): %.2f x %.2f; Emerald Lawns 4 box %.0f x %.0f' % (lot_w, lot_w * 2.2, el4_w, el4_h))
taken = unary_union(list(sections.values()))

# Context lawns = whatever ground is left, split naturally by roads and paths (no hand-drawn seams)
free = GROUND.difference(blockers).difference(disk).difference(taken).difference(reserve)
NAMED = {'utility': G.UTILITY_POINT}
context = {}
for i, comp in enumerate(sorted(polys(free), key=lambda p: -p.area)):
    if comp.area < 30:
        continue
    name = next((n for n, pt in NAMED.items() if comp.contains(Point(pt))), f'lawn-{i}')
    context[name] = comp
assert all(n in context for n in NAMED), [n for n in NAMED if n not in context]

# ------------------------------------------------------------ svg-space geometry
sec_s = {k: tg(v) for k, v in sections.items()}
ctx_s = {k: tg(v) for k, v in context.items()}
util = ctx_s.get('utility')
res_s = tg(reserve)
ground = tg(GROUND)

random.seed(7)
TREE_BANDS = G.TREE_BANDS
trees = []
for band in TREE_BANDS:
    ln = LineString(band); n = max(3, int(ln.length / 28))
    for i in range(n + 1):
        p = ln.interpolate(i / n, normalized=True)
        for _ in range(2):
            x = p.x + random.uniform(-26, 26); y = p.y + random.uniform(-22, 22)
            if GROUND.buffer(14).contains(Point(x, y)) or net['highway'].buffer(10).contains(Point(x, y)):
                continue
            sx, sy = T(x, y); trees.append((sx, sy, random.uniform(7, 12.5)))

# Optional italic names for unnamed lawns.
# 'lawn' = put the label at the visual centre of the lawn containing the seed point;
# 'at'   = fixed position (sheet-only knowledge, e.g. two sections sharing one lawn).
CONTEXT_LABELS = []  # every named lawn is now a section (labelled by the app)
ctx_labels = []
for text, mode, pt in CONTEXT_LABELS:
    if mode == 'lawn':
        comp = next(g for g in context.values() if g.contains(Point(pt)))
        c = polylabel(biggest(tg(comp)), tolerance=0.5)
        ctx_labels.append((text, c.x, c.y))
    else:
        x, y = T(*pt)
        ctx_labels.append((text, x, y))
admin_bldg = tg(G.ADMIN_BUILDING)
chapel_bldg = tg(G.CHAPEL_BUILDING)
bldg_lines = [[T(*q) for q in o] for o in G.BUILDING_OUTLINES]
gate_s = tg(G.GATE)
ux, uy = T(*G.UTILITY_POINT)

BASE = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 800" width="1000" height="800">
  <defs>
    <pattern id="g-minor" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M10 0H0V10" fill="none" stroke="#E4EBE7" stroke-width="0.5"/></pattern>
    <pattern id="g-major" width="50" height="50" patternUnits="userSpaceOnUse"><rect width="50" height="50" fill="url(#g-minor)"/><path d="M50 0H0V50" fill="none" stroke="#D6E0DA" stroke-width="0.8"/></pattern>
    <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V6" stroke="#A3B3AA" stroke-width="0.7"/></pattern>
    <pattern id="hatch-fine" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><path d="M0 0V4" stroke="#C4D0C9" stroke-width="0.5"/></pattern>
    <pattern id="lawn-dots" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="3.5" cy="3.5" r="0.55" fill="#B9CCC1"/></pattern>
    <style>
      text {{ font-family: Inter, 'Segoe UI', system-ui, sans-serif; }}
      .ctx {{ font-size: 7px; font-style: italic; font-weight: 500; letter-spacing: 0.6px; fill: #6B7C73; text-anchor: middle; }}
      .tb {{ font-size: 7px; letter-spacing: 0.8px; fill: #525B60; }}
    </style>
  </defs>
  <rect width="1000" height="800" fill="#F5F8F6"/>
  <rect width="1000" height="800" fill="url(#g-major)"/>
  <rect x="10" y="10" width="980" height="780" rx="14" fill="none" stroke="#CFDAD4" stroke-width="1"/>
  <g fill="#DDE8E1" stroke="#C3D4C9" stroke-width="0.6" opacity="0.9">{''.join(f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}"/>' for x, y, r in trees)}</g>
  <path d="{path_d(ground)}" fill="#EAF1EC" stroke="#8FA398" stroke-width="1.1"/>
  <g fill="#E1EBE4" stroke="#BCCDC3" stroke-width="0.7">{''.join(f'<path d="{path_d(g)}"/>' for g in ctx_s.values() if g is not util)}</g>
  <g fill="url(#lawn-dots)">{''.join(f'<path d="{path_d(g)}"/>' for g in ctx_s.values() if g is not util)}</g>
  {f'<path d="{path_d(util)}" fill="url(#hatch-fine)" stroke="#BCCDC3" stroke-width="0.7"/>' if util is not None else ''}
  <g fill="#DCE8E0" stroke="#A9BFB2" stroke-width="0.8">{''.join(f'<path d="{path_d(g)}"/>' for g in sec_s.values())}</g>
  <path d="{path_d(res_s)}" fill="#E6ECE8" stroke="#8FA398" stroke-width="0.9" stroke-dasharray="6 3"/>
  <path d="{path_d(res_s)}" fill="url(#hatch)" opacity="0.55"/>
  <g fill="#FFFFFF" stroke="#BAC6BF" stroke-width="0.9"><path d="{path_d(tg(G.ADMIN_PAD))}"/><path d="{path_d(tg(G.CHAPEL_PAD))}"/></g>
  <g fill="#F6EFE0"><path d="{path_d(admin_bldg)}"/><path d="{path_d(chapel_bldg)}"/></g>
  <g fill="none" stroke="#C5A059" stroke-width="0.9" stroke-linejoin="round">{''.join(f'<path d="{line_d(o)}"/>' for o in bldg_lines)}</g>
  <path d="{line_d([T(*p) for p in G.PROPERTY_LINE])}" fill="none" stroke="#5E7266" stroke-width="0.9" stroke-dasharray="14 3 2 3"/>
  {''.join(f'<text class="ctx" x="{f(x)}" y="{f(y + 2)}"{" font-size=\"6px\"" if len(n) > 14 else ""}>{n}</text>' for n, x, y in ctx_labels)}
  <text class="ctx" x="{f(ux)}" y="{f(uy)}" transform="rotate(-21 {f(ux)} {f(uy)})">Utility Block</text>
  <g transform="translate(942, 74)">
    <circle r="22" fill="#FFFFFF" stroke="#D8E0DC" stroke-width="1.5"/>
    <polygon points="0,-16 5,0 0,-4 -5,0" fill="#2E5E4E"/>
    <polygon points="0,16 5,0 0,4 -5,0" fill="#C5A059"/>
    <text y="-26" font-size="10" font-weight="700" fill="#2E5E4E" text-anchor="middle">N</text>
  </g>
  <g transform="translate(640, 642)">
    <rect width="330" height="58" rx="6" fill="#FFFFFF" fill-opacity="0.92" stroke="#CFDAD4"/>
    <line x1="0" y1="24" x2="330" y2="24" stroke="#E1E8E4"/>
    <line x1="188" y1="24" x2="188" y2="58" stroke="#E1E8E4"/>
    <text x="12" y="16" font-family="Newsreader, Georgia, serif" font-size="12" font-weight="600" fill="#1A1D20">Mt. Zion Memorial Park · Rosales</text>
    <text class="tb" x="318" y="16" text-anchor="end" fill="#2E5E4E" font-weight="700">SITE PLAN</text>
    <text class="tb" x="12" y="38">Brgy. Palakipak, Rosales, Pangasinan</text>
    <text class="tb" x="12" y="50" fill="#7A858C">Traced from official sectional maps (2024)</text>
    <text class="tb" x="200" y="38">PHASE 1 · 47,001.00 SQM</text>
    <text class="tb" x="200" y="50">PHASE 2 · 37,382.00 SQM</text>
  </g>
</svg>'''

# ------------------------------------------------------------ annotation svg (labels above the vector roads)
ax = {k: LineString([T(*c) for c in v.coords]) for k, v in net['axes'].items()}
LABELS = [
    ('macarthur', 0.42, 0.88, 'MACARTHUR HIGHWAY', None, 'hwy'),
    ('carnation', 0.30, 0.98, 'CARNATION AVENUE', '10 M ROW', 'rd'),
    ('hydrangea', 0.04, 0.96, 'HYDRANGEA RD', None, 'rd'),
    ('chrysanthemum', 0.62, 0.92, 'CHRYSANTHEMUM LANE', '8 M ROW', 'rd'),
    ('chrysanthemum', 0.21, 0.42, 'CHRYSANTHEMUM LANE', None, 'rd'),
    ('calla', 0.53, 0.98, 'CALLA LILY ROAD', None, 'rd'),
    ('rose', 0.50, 0.86, 'ROSE LANE', '7 M ROW', 'rd'),
    ('gardenia', 0.06, 0.96, 'GARDENIA DR', None, 'rd'),
    ('tulip', 0.0, 0.36, 'TULIP DRIVE', '8 M ROW', 'rd'),
]
defs, uses = [], []
for i, (rid, t0, t1, text, row, cls) in enumerate(LABELS):
    seg = substring(ax[rid], t0, t1, normalized=True)
    pts = list(seg.coords)
    if pts[0][0] > pts[-1][0] and abs(pts[0][0] - pts[-1][0]) > abs(pts[0][1] - pts[-1][1]) * 0.3:
        pts = pts[::-1]  # keep text upright
    lid = f'l{i}'
    defs.append(f'<path id="{lid}" d="{line_d(pts)}"/>')
    label = f'{text} · {row}' if row else text
    uses.append(f'<text class="{cls}" dy="2.3"><textPath href="#{lid}" xlink:href="#{lid}" startOffset="50%">{label}</textPath></text>')
cx, cy = T(*G.CIRCLE_C); cr = G.CIRCLE_R * S
arc = [(cx + cr * math.cos(math.radians(160 - 140 * i / 40)), cy + cr * math.sin(math.radians(160 - 140 * i / 40))) for i in range(41)]
defs.append(f'<path id="lo" d="{line_d(arc)}"/>')
uses.append('<text class="rd" dy="2.3"><textPath href="#lo" xlink:href="#lo" startOffset="50%">ORCHIDS ROAD · 8 M ROW</textPath></text>')
hx, hy = T(*G.HUB)
ANNOT = f'''<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 1000 800" width="1000" height="800">
  <defs>{''.join(defs)}
    <style>
      text {{ font-family: Inter, 'Segoe UI', system-ui, sans-serif; }}
      .rd {{ font-size: 6.4px; font-weight: 700; letter-spacing: 1.1px; fill: #FFFFFF; text-anchor: middle; }}
      .hwy {{ font-size: 9px; font-weight: 700; letter-spacing: 2.4px; fill: #F1F5F9; text-anchor: middle; }}
    </style>
  </defs>
  <path d="{path_d(gate_s)}" fill="#FFFFFF" stroke="#33404A" stroke-width="0.9"/>
  <circle cx="{f(cx)}" cy="{f(cy)}" r="{f(cr - G.CIRCLE_W * S / 2)}" fill="none" stroke="#C5A059" stroke-width="0.8"/>
  <circle cx="{f(hx)}" cy="{f(hy)}" r="4.2" fill="#FFFFFF" stroke="#C5A059" stroke-width="1.2"/>
  {''.join(uses)}
</svg>'''

# ------------------------------------------------------------ exact coverage (noded, shared vertices, 0.1 grid)
import shapely
from shapely.ops import polygonize
def build_coverage(owners):
    keys = list(owners)
    lines = unary_union([owners[k].boundary for k in keys])
    faces = list(polygonize(lines))
    grouped = {k: [] for k in keys}
    for face in faces:
        rp = face.representative_point()
        for k in keys:
            if owners[k].buffer(1e-7).contains(rp):
                grouped[k].append(face)
                break
    out = {}
    for k, fs in grouped.items():
        u = unary_union(fs)
        out[k] = shapely.set_precision(u, 0.1)
    return out
owners = {('road', rid): tg(g) for rid, g in net['pieces'].items()}
owners[('paths',)] = tg(net['path_surface'])
for sid, g in sec_s.items():
    owners[('sec', sid)] = g
COV = build_coverage(owners)

# ------------------------------------------------------------ network TS module
import shapely
def ts_polys(g, tol=None):
    out = []
    for p in polys(g):
        rings = []
        for ring in [p.exterior, *p.interiors]:
            rings.append('[' + ', '.join(f'[{f(x)}, {f(y)}]' for x, y in list(ring.coords)[:-1]) + ']')
        out.append('[' + ', '.join(rings) + ']')
    return '[' + ',\n      '.join(out) + ']'
def ts_line(ls, tol=None):
    return '[' + ', '.join(f'[{f(x)}, {f(y)}]' for x, y in shapely.set_precision(tg(ls), 0.1).coords) + ']'

road_meta = {r['id']: r for r in net['roads'].values()}
road_meta['orchids'] = dict(id='orchids', name='Orchids Road', row=8, kind='road')
order = list(net['pieces'])
lines = ['''/**
 * Mt. Zion Memorial Park (Rosales) — Level 1 road & pathwalk network.
 *
 * GENERATED by scripts/site-plan/build_site_plan.py — do not edit by hand.
 * Units: 1000x800 site-plan SVG space (x right, y down). Convert with svgToLeaflet().
 *
 * Topology guarantees (checked in scripts/smoke.test.mjs):
 *  - every road end is a shared corner, a tee snapped onto another road's centerline, or a free end
 *  - road surfaces are partitioned: no two roads overlap
 *  - pathwalks are cut by road surfaces and never overlap them
 */

export type SitePoint = [number, number]
export type SiteRing = SitePoint[]
/** Exterior ring first, then holes. */
export type SitePolygon = SiteRing[]

export interface ParkRoad {
  id: string
  name: string
  /** Right-of-way width from the official sectional maps, when stated. */
  rowMeters: number | null
  kind: 'highway' | 'road'
  /** Snapped centerline (full length, through junctions). */
  axis: SitePoint[]
  /** This road's share of the asphalt; never overlaps another road's surface. */
  surface: SitePolygon[]
  /** Centerline pieces, stopped at the edges of crossing roads (CAD style). */
  centerlines: SitePoint[][]
}

export interface ParkJunction {
  road: string
  end: 'start' | 'end'
  /** Road id, 'road:<id>' / 'path:<id>' for pathwalks, 'pad' or 'property-line'. */
  target: string
  type: 'corner' | 'tee' | 'path' | 'boundary'
  point: SitePoint
}

export const PARK_ROADS: ParkRoad[] = [''']
for rid in order:
    m = road_meta[rid]
    axis = net['axes'][rid]
    cls = net['centerlines'].get(rid, [])
    lines.append(f'''  {{
    id: '{rid}',
    name: '{m['name']}',
    rowMeters: {m['row'] if m.get('row') else 'null'},
    kind: '{m.get('kind', 'road')}',
    axis: {ts_line(axis)},
    surface: {ts_polys(COV[('road', rid)])},
    centerlines: [{', '.join(ts_line(c) for c in cls) if m.get('kind') != 'highway' else ''}],
  }},''')
lines.append(']\n')
lines.append(f'''/** Union of all internal road surfaces — drawn once as the asphalt outline (no seams at junctions). */
export const PARK_STREET_OUTLINE: SitePolygon[] = {ts_polys(shapely.set_precision(tg(net['streets']), 0.1))}
''')
lines.append(f'''/** Pathwalks (2–3 m) incl. the roundabout walkways, already cut away from road surfaces. */
export const PARK_PATHWALK_SURFACE: SitePolygon[] = {ts_polys(COV[('paths',)])}
''')
lines.append('export const PARK_PATHWALK_AXES: Array<{ id: string; axis: SitePoint[] }> = [\n' + ''.join(
    f"  {{ id: '{p['id']}', axis: {ts_line(p['axis'])} }},\n" for p in net['paths'].values()) + ']\n')
lines.append('export const PARK_JUNCTIONS: ParkJunction[] = [\n' + ''.join(
    f"  {{ road: '{j['road']}', end: '{j['end']}', target: '{j['target']}', type: '{j['type']}', point: [{f(T(*j['point'])[0])}, {f(T(*j['point'])[1])}] }},\n"
    for j in net['junctions']) + ']\n')
open(ROOT / 'src/data/parkNetwork.ts', 'w').write('\n'.join(lines))
assert '`' not in BASE + ANNOT and '${' not in BASE + ANNOT
open(ROOT / 'src/data/parkSitePlanArt.ts', 'w').write('''/**
 * Mt. Zion Memorial Park (Rosales) — Level 1 site-plan artwork (1000x800 SVG space).
 *
 * GENERATED by scripts/site-plan/build_site_plan.py — do not edit by hand.
 * BASE sits under the vector road network; LABELS (road names, roundabout ring) sit above it.
 */

function toDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

const SITE_PLAN_BASE_SVG = `
''' + BASE + '''
`.trim()

const SITE_PLAN_LABELS_SVG = `
''' + ANNOT + '''
`.trim()

export const SITE_PLAN_BASE_URI = toDataUri(SITE_PLAN_BASE_SVG)
export const SITE_PLAN_LABELS_URI = toDataUri(SITE_PLAN_LABELS_SVG)
''')

# ------------------------------------------------------------ vector site artwork (MapLibre layers)
def svg_polys(g, tol=0.25):
    """Polygons already in SVG space -> TS rings (no extra transform)."""
    g = g.simplify(tol, preserve_topology=True)
    out = []
    for poly_ in polys(g):
        rings = ['[' + ', '.join(f'[{f(x)}, {f(y)}]' for x, y in list(r.coords)[:-1]) + ']' for r in [poly_.exterior, *poly_.interiors]]
        out.append('[' + ', '.join(rings) + ']')
    return out
def svg_pts(pts):
    return '[' + ', '.join(f'[{f(x)}, {f(y)}]' for x, y in pts) + ']'
road_label_lines = []
for rid, t0, t1, text, row, cls in LABELS:
    seg = substring(ax[rid], t0, t1, normalized=True)
    road_label_lines.append((f'{text} · {row}' if row else text, cls, list(seg.coords)))
road_label_lines.append(('ORCHIDS ROAD · 8 M ROW', 'rd', arc))
LANDMARK_TS = ''.join("  { id: '%s', label: '%s', at: [%s, %s] },\n" % (k, lab, f(T(*pt)[0]), f(T(*pt)[1])) for k, (lab, pt) in G.LANDMARKS.items())
GEO_HEAD = """/**
 * Mt. Zion Memorial Park (Rosales) — Level 1 site artwork as vector geometry for the MapLibre map.
 *
 * GENERATED by scripts/site-plan/build_site_plan.py — do not edit by hand.
 * Units: 1000x800 site-plan SVG space (x right, y down).
 */
import type { SitePoint, SitePolygon } from './parkNetwork'
"""
geo = [GEO_HEAD]
def geo_polys(name, gs):
    geo.append(f'export const {name}: SitePolygon[] = [' + ', '.join(gs) + ']\n')
geo_polys('SITE_GROUND', svg_polys(ground))
geo_polys('SITE_CONTEXT_LAWNS', sum((svg_polys(g) for g in ctx_s.values() if g is not util), []))
geo_polys('SITE_UTILITY', svg_polys(util) if util is not None else [])
geo_polys('SITE_RESERVE', svg_polys(res_s))
geo_polys('SITE_PADS', svg_polys(tg(G.ADMIN_PAD)) + svg_polys(tg(G.CHAPEL_PAD)))
geo_polys('SITE_BUILDINGS', svg_polys(admin_bldg) + svg_polys(chapel_bldg))
geo.append('/** Building outlines as drawn on the park board (the chapel outline leaves doorway gaps). */\n'
           'export const SITE_BUILDING_OUTLINES: SitePoint[][] = [' + ', '.join(svg_pts(o) for o in bldg_lines) + ']\n')
geo.append('/** The gate marker at the mouth of Carnation Avenue (drawn above the roads). */')
geo_polys('SITE_GATE', svg_polys(gate_s))
geo.append('export const SITE_PROPERTY_LINE: SitePoint[] = ' + svg_pts([T(*q) for q in G.PROPERTY_LINE]) + '\n')
geo.append('/** Decorative tree canopies: [x, y, radius]. */\nexport const SITE_TREES: Array<[number, number, number]> = ['
           + ', '.join(f'[{f(x)}, {f(y)}, {f(r)}]' for x, y, r in trees) + ']\n')
geo.append("export const SITE_ROAD_LABELS: Array<{ text: string; kind: 'highway' | 'road'; line: SitePoint[] }> = [\n" + ''.join(
    f"  {{ text: '{t}', kind: '{'highway' if c == 'hwy' else 'road'}', line: {svg_pts(pts)} }},\n" for t, c, pts in road_label_lines) + ']\n')
geo.append(f"""/** Roundabout: decorative ring radius (inner edge of Orchids Road) and the hub marker. */
export const SITE_ROUNDABOUT = {{ center: [{f(cx)}, {f(cy)}] as SitePoint, ringRadius: {f(cr - G.CIRCLE_W * S / 2)}, hub: [{f(hx)}, {f(hy)}] as SitePoint }}
export const SITE_LANDMARKS: Array<{{ id: string; label: string; at: SitePoint }}> = [
{LANDMARK_TS}]
export const SITE_UTILITY_LABEL = {{ text: 'Utility Block', at: [{f(ux)}, {f(uy)}] as SitePoint, rotate: -21 }}
""")
open(ROOT / 'src/data/parkSiteGeo.ts', 'w').write('\n'.join(geo))

# ------------------------------------------------------------ sections + landmarks
out = {}
for sid, g0 in sec_s.items():
    if not polys(COV[('sec', sid)]):
        raise SystemExit(f'section {sid} has no area (area before coverage: {sec_s[sid].area:.1f})')
    g = biggest(COV[('sec', sid)])
    lp = polylabel(g, tolerance=0.3)
    # Prefer the lawn's middle when it is roomy enough; the widest point of a long lawn can sit at
    # one end, beside a neighbour's label.
    cen = g.centroid
    if g.contains(cen) and g.exterior.distance(cen) >= 0.6 * g.exterior.distance(lp):
        lp = cen
    if sid in G.LABEL_AT:
        lp = Point(T(*G.LABEL_AT[sid]))
    pts = list(g.exterior.coords)[:-1]
    out[sid] = dict(points=[[round(x, 1), round(y, 1)] for x, y in pts], label=[round(lp.x, 1), round(lp.y, 1)])
rp = polylabel(res_s, tolerance=0.5)
out['_landmarks'] = {'reserve': [round(rp.x, 1), round(rp.y, 1)]}

# Label placement tweaks: roundabout quadrants sit on their bisectors; Memory Lawns 1/5 nudged apart.
hub = T(*G.HUB)
inner_r = (G.CIRCLE_R - G.CIRCLE_W / 2) * S
spoke = {k: math.atan2(T(*v)[1] - hub[1], T(*v)[0] - hub[0]) for k, v in G.SPOKES.items()}
def bis(a, b, k=0.66):
    x = math.cos(spoke[a]) + math.cos(spoke[b]); y = math.sin(spoke[a]) + math.sin(spoke[b]); n = math.hypot(x, y)
    return [round(hub[0] + x / n * inner_r * k, 1), round(hub[1] + y / n * inner_r * k, 1)]
out['eternal-lawns-2-east']['label'] = bis('W', 'N')
out['eternal-lawns-3']['label'] = bis('N', 'E')
out['eternal-lawns-4']['label'] = bis('E', 'S')
out['eternal-lawns-2-west']['label'] = bis('S', 'W')
out['memory-lawns-1']['label'] = [round(v, 1) for v in T(432, 668)]
out['memory-lawns-5']['label'] = [round(v, 1) for v in T(604, 598)]
out['memory-lawns-3']['label'] = [round(v, 1) for v in T(572, 1040)]
out['memory-lawns-6b']['label'] = [round(v, 1) for v in T(822, 1168)]

p = ROOT / 'src/data/sections.ts'
src = p.read_text()
for sid, v in out.items():
    if sid.startswith('_'):
        continue
    start = src.index(f"id: '{sid}'")
    a = src.index('overviewPolygonCoords: poly([', start)
    b = src.index('labelPosition: svgToLeaflet(', a)
    c = src.index('\n', b)
    pts = '\n'.join(f'      [{x}, {y}],' for x, y in v['points'])
    lx, ly = v['label']
    src = src[:a] + f'overviewPolygonCoords: poly([\n{pts}\n    ]),\n    labelPosition: svgToLeaflet({lx}, {ly}),' + src[c:]
p.write_text(src)
print('reserve label (LANDMARK_MARKERS lm-reserve):', out['_landmarks']['reserve'])
