"""Fit each section's digitized sheet lots inside its lawn on the park overview.

For every section this finds the largest placement of the sheet's lot area (rotation near the
lawn's axis, near-uniform scale, translation) that keeps every lot inside the lawn outline with a
small clearance from its roads and pathwalks, then writes the placement as a 2x3 affine matrix.

Reads:   src/data/sections.ts                 overview outlines (overviewPolygonCoords, SVG space)
         scripts/sheets/extracted/<id>.json   sheet blocks (corners in sheet SVG space)
Writes:  src/data/sectionFits.ts              SECTION_FITS[id] = [a, b, c, d, e, f]
         where overview (x, y) = (a*sx + b*sy + c, d*sx + e*sy + f) for sheet point (sx, sy).

Usage:   python scripts/site-plan/fit_sections.py
"""
import json, math, re
from pathlib import Path
from shapely.geometry import MultiPoint, Point, Polygon
from shapely import affinity
from shapely.ops import polylabel

ROOT = Path(__file__).resolve().parents[2]
LETTERS = 'ABCDEFGHIJKLMNOPQRST'
GRID = {'estate-of-peace-1': (2, 6), 'plaza-of-dignity-1': (3, 6), 'plaza-of-hope-1': (3, 6)}

# Starting orientation: sheet rotation (multiple of 90 deg, clockwise) and the lawn's axis angle.
# The search explores +-SEARCH_DEG around it.
START = {
    'memory-lawns-1': (270, -21), 'memory-lawns-2': (270, -20.5), 'memory-lawns-3': (0, -20.5),
    'memory-lawns-4': (270, -19), 'memory-lawns-5': (270, -21.5), 'memory-lawns-6': (180, -19),
    'memory-lawns-6b': (180, -19), 'eternal-lawns-2-west': (270, 10), 'eternal-lawns-2-east': (270, 10),
    'eternal-lawns-3': (270, 10), 'eternal-lawns-4': (270, 10), 'emerald-lawns-1': (180, -19.5),
    'emerald-lawns-4': (90, -19.5), 'gentle-acres-lawns-1': (0, -19), 'estate-of-peace-1': (0, -20.5),
    'plaza-of-dignity-1': (0, -16.5), 'plaza-of-hope-1': (0, -18),
}
SEARCH_DEG = 12
CLEARANCE = 1.2          # overview units kept free between lots and the lawn edge
ASPECTS = [0.86, 0.9, 0.94, 0.97, 1.0, 1.03, 1.07, 1.11, 1.16]


def overview_polygons():
    src = (ROOT / 'src/data/sections.ts').read_text()
    out = {}
    for m in re.finditer(r"id: '([^']+)',[\s\S]*?overviewPolygonCoords: poly\(\[([\s\S]*?)\]\)", src):
        pts = [(float(x), float(y)) for x, y in re.findall(r'\[([-\d.]+),\s*([-\d.]+)\]', m.group(2))]
        out[m.group(1)] = Polygon(pts).buffer(0)
    return out


def lot_points(section_id):
    data = json.loads((ROOT / f'scripts/sheets/extracted/{section_id}.json').read_text())
    rows, cols = GRID.get(section_id, (2, 10))
    pts = []
    for b in data['blocks']:
        tl, tr, br, bl = b['corners']
        def at(u, v):
            top = (tl[0] + (tr[0] - tl[0]) * u, tl[1] + (tr[1] - tl[1]) * u)
            bot = (bl[0] + (br[0] - bl[0]) * u, bl[1] + (br[1] - bl[1]) * u)
            return (top[0] + (bot[0] - top[0]) * v, top[1] + (bot[1] - top[1]) * v)
        for L in b['slots']:
            i = LETTERS.index(L); r, c = divmod(i, cols)
            for u, v in ((c / cols, r / rows), ((c + 1) / cols, r / rows), ((c + 1) / cols, (r + 1) / rows), (c / cols, (r + 1) / rows)):
                pts.append(at(u, v))
    return pts


def rot90(x, y, deg):
    return {0: (x, y), 90: (-y, x), 180: (-x, -y), 270: (y, -x)}[deg]


def fit(section_id, lawn, pts):
    rot0, base = START[section_id]
    hull = MultiPoint([rot90(x, y, rot0) for x, y in pts]).convex_hull
    hx, hy = hull.centroid.x, hull.centroid.y
    hull = affinity.translate(hull, -hx, -hy)
    inner = lawn.buffer(-CLEARANCE, join_style=2)
    if inner.geom_type != 'Polygon':
        inner = max(inner.geoms, key=lambda g: g.area)
    hull_len = math.sqrt(hull.area)
    s_hi0 = math.sqrt(inner.area) / hull_len * 1.6
    best = None

    def placement(theta, aspect, s):
        g = affinity.scale(hull, s * math.sqrt(aspect), s / math.sqrt(aspect), origin=(0, 0))
        g = affinity.rotate(g, theta, origin=(0, 0))
        verts = list(g.exterior.coords)[:-1]
        feas = inner
        for vx, vy in verts:
            feas = feas.intersection(affinity.translate(inner, -vx, -vy))
            if feas.is_empty:
                return None
        if feas.geom_type != 'Polygon':
            feas = max(feas.geoms, key=lambda q: q.area)
        c = polylabel(feas, tolerance=0.05) if feas.area > 0.01 else feas.representative_point()
        if not inner.contains(affinity.translate(g, c.x, c.y)):
            return None
        return c

    for k in range(-SEARCH_DEG * 2, SEARCH_DEG * 2 + 1):
        theta = base + k / 2
        for aspect in ASPECTS:
            lo, hi = (best[0] if best else 0.0), s_hi0
            if placement(theta, aspect, lo + 1e-6) is None and best:
                continue
            for _ in range(22):
                mid = (lo + hi) / 2
                if placement(theta, aspect, mid) is not None:
                    lo = mid
                else:
                    hi = mid
            # Prefer the larger fit; on near-ties prefer aspect closest to 1 and angle closest to base.
            score = lo * (1 - 0.02 * abs(math.log(aspect))) * (1 - 0.0005 * abs(k / 2))
            if lo > 0 and (best is None or score > best[3]):
                best = (lo, theta, aspect, score)
    s, theta, aspect, _ = best
    c = placement(theta, aspect, s)
    # Compose: sheet (x, y) -> rot90 -> -centroid -> scale(aspect) -> rotate(theta) -> +c
    cr, sr = math.cos(math.radians(theta)), math.sin(math.radians(theta))
    ax, ay = s * math.sqrt(aspect), s / math.sqrt(aspect)
    r = {0: (1, 0, 0, 1), 90: (0, -1, 1, 0), 180: (-1, 0, 0, -1), 270: (0, 1, -1, 0)}[rot0]
    # M = R(theta) @ diag(ax, ay) @ r
    m00, m01 = cr * ax, -sr * ay
    m10, m11 = sr * ax, cr * ay
    a = m00 * r[0] + m01 * r[2]; b = m00 * r[1] + m01 * r[3]
    d = m10 * r[0] + m11 * r[2]; e = m10 * r[1] + m11 * r[3]
    cx = c.x - (m00 * hx + m01 * hy); cy = c.y - (m10 * hx + m11 * hy)
    placed = affinity.affine_transform(MultiPoint(pts).convex_hull, [a, b, d, e, cx, cy])
    fill = placed.area / lawn.area
    return [a, b, cx, d, e, cy], theta, aspect, fill, lawn.contains(placed)


def main():
    lawns = overview_polygons()
    lines = ['/**', ' * Placement of each section\'s sheet lots inside its lawn on the park overview.', ' *',
             ' * GENERATED by scripts/site-plan/fit_sections.py — do not edit by hand.',
             ' * overview (x, y) = (a*sx + b*sy + c, d*sx + e*sy + f) for sheet point (sx, sy), both in SVG space (y down).',
             ' */', 'export const SECTION_FITS: Record<string, [number, number, number, number, number, number]> = {']
    for sid in START:
        m, theta, aspect, fill, ok = fit(sid, lawns[sid], lot_points(sid))
        print(f'{sid:24s} angle {theta:6.1f}  aspect {aspect:.2f}  fills {fill:5.1%} of lawn  inside={ok}')
        assert ok, sid
        lines.append(f"  '{sid}': [{', '.join(f'{v:.6f}' for v in m)}],")
    lines.append('}\n')
    (ROOT / 'src/data/sectionFits.ts').write_text('\n'.join(lines))


if __name__ == '__main__':
    main()
