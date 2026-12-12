"""Trace the official park board (source/park-board-2026.pdf) into road and pathwalk centerlines.

The board is a raster illustration, so it is traced by colour, not by eye:
  1. pixels are classed as road (low-saturation grey), lawn (green) or pad (light grey);
  2. each road / pathwalk is routed along the ridge of the road mask's distance transform
     between a few rough waypoints (listed below), which puts it exactly on the drawn centreline;
  3. its width is twice the median distance-to-edge along the middle of the route;
  4. the roundabout is fitted as ellipses to the inner and outer ring edges.

Writes scripts/site-plan/board_trace.py (board pixel space, 2669x1583, y down), which geom.py
and network.py load. Rerun after changing a waypoint:

    python scripts/site-plan/trace_board.py
Requires poppler-utils (pdfimages), opencv-python, scikit-image, numpy.
"""
import subprocess, tempfile
from pathlib import Path
import numpy as np, cv2
from skimage.graph import route_through_array

HERE = Path(__file__).resolve().parent
PDF = HERE / 'source' / 'park-board-2026.pdf'

# Rough waypoints (board px). Only the order and the rough position matter: every point is
# snapped to the nearest centreline ridge and the route follows the drawn road between them.
ROADS = {
    'macarthur': [(40, 215), (300, 800), (440, 1480)],
    'carnation': [(520, 655), (800, 668), (985, 722)],
    'hydrangea': [(965, 305), (1060, 560)],
    'chrysanthemum': [(965, 305), (1400, 180), (1640, 115), (1735, 300), (1770, 315), (2100, 705)],
    'perimeter-east': [(1700, 25), (1840, 255), (2167, 633)],
    'chrys-link': [(1770, 315), (1840, 255)],
    'tulip': [(2100, 705), (2090, 800), (2078, 920), (2045, 1010), (1965, 1085), (1860, 1135), (1560, 1240), (1420, 1255)],
    'east-link': [(2167, 633), (2100, 705)],
    'calla': [(1395, 650), (1640, 565), (1860, 495)],
    'rose': [(1490, 172), (1620, 560), (1830, 1130)],
    'gardenia': [(1250, 945), (1390, 1245)],
    'perimeter-west': [(590, 1210), (880, 1100), (1130, 1350), (1180, 1420), (1210, 1520), (1200, 1575)],
    'ml6-south': [(1390, 1250), (1140, 1345)],
    'tulip-west': [(1420, 1260), (1200, 1405)],
    'perimeter-south': [(1215, 1520), (2000, 1260), (2650, 965)],
}
PATHS = {
    'pw-ml1-ml5': [(690, 430), (765, 630)],
    'pw-ml2-ml4': [(745, 700), (905, 1075)],
    'pw-ml2-lower': [(600, 940), (800, 880)],
    'pw-gentle-acres': [(1250, 210), (1390, 610)],
    'pw-dignity': [(1460, 1180), (1780, 1065)],
    'pw-emerald': [(1430, 690), (1570, 1080)],
    'pw-ml4-ml6': [(1030, 895), (905, 1075)],
}
# The Emerald pathwalk stops short of the Plaza of Dignity path on the board; the sectional
# sheets treat Emerald Lawn 1 as its own lawn, so the path is carried on to meet it.
EXTEND = {'pw-emerald': (1600, 1160)}
# Carnation Avenue runs on under the gate marker to the highway.
EXTEND_START = {'carnation': (330, 640)}
# Where several roads meet end to end, their ends are set to one shared point (board px).
JUNCTIONS = [(1405, 1255), (2100, 705), (2167, 633), (962, 296)]
# Widths read off the board where the distance transform is misled by a junction along the
# whole of a short link.
WIDTH_OVERRIDE = {'chrys-link': 26.0, 'east-link': 44.0}
SPOKE_TARGETS = {'W': (994, 724), 'N': (1224, 542), 'E': (1386, 793), 'S': (1141, 956)}


def load_board():
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(['pdfimages', '-png', str(PDF), f'{tmp}/img'], check=True)
        imgs = sorted(Path(tmp).glob('img-*.png'), key=lambda p: -p.stat().st_size)
        rgb = next(p for p in imgs if cv2.imread(str(p)).shape[:2] == (1583, 2669))
        mask = next(p for p in imgs if p != rgb and cv2.imread(str(p), 0).shape == (1583, 2669))
        return cv2.imread(str(rgb))[:, :, ::-1].astype(int), cv2.imread(str(mask), 0)


def main():
    im, alpha = load_board()
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    sat = im.max(-1) - im.min(-1)
    inside = alpha > 128
    road = (inside & (sat < 38) & (im.max(-1) < 150) & (g - r < 22)).astype(np.uint8)
    road = cv2.morphologyEx(road, cv2.MORPH_CLOSE, np.ones((15, 15), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(1 - road)
    for i in range(1, n):                       # road names printed on the asphalt
        if st[i, 4] < 1500:
            road[lab == i] = 1
    dt = cv2.distanceTransform(road, cv2.DIST_L2, 5)
    cost = np.where(road > 0, 1.0 + 40.0 / (dt + 1.0) ** 1.5, 1e4)

    def snap(w, rad=30):
        x, y = int(w[0]), int(w[1])
        y0, x0 = max(0, y - rad), max(0, x - rad)
        sub = dt[y0:y + rad, x0:x + rad]
        yy, xx = np.mgrid[y0:y0 + sub.shape[0], x0:x0 + sub.shape[1]]
        k = np.argmax(sub - 0.02 * np.hypot(yy - y, xx - x))
        return int(xx.flat[k]), int(yy.flat[k])

    def route(wps):
        pts = [snap(w) for w in wps]
        out = []
        for a, c in zip(pts, pts[1:]):
            m = 40
            x0, y0 = max(0, min(a[0], c[0]) - m), max(0, min(a[1], c[1]) - m)
            sub = cost[y0:max(a[1], c[1]) + m, x0:max(a[0], c[0]) + m]
            p, _ = route_through_array(sub, (a[1] - y0, a[0] - x0), (c[1] - y0, c[0] - x0), fully_connected=True, geometric=True)
            seg = [(x + x0, y + y0) for y, x in p]
            out += seg if not out else seg[1:]
        v = np.array([dt[y, x] for x, y in out])
        core = v[len(v) // 5:max(len(v) * 4 // 5, len(v) // 5 + 1)]
        line = cv2.approxPolyDP(np.array(out, np.float32).reshape(-1, 1, 2), 1.5, False).reshape(-1, 2)
        return [(round(float(x), 1), round(float(y), 1)) for x, y in line], round(float(2 * np.median(core)), 1)

    # Roundabout: ellipse fits to the first road run met along rays from the centre.
    cx, cy = 1182, 780
    inner, outer = [], []
    for a in np.linspace(0, 2 * np.pi, 180, endpoint=False):
        rs = np.arange(140, 300)
        xs = (cx + rs * np.cos(a)).astype(int); ys = (cy + rs * np.sin(a)).astype(int)
        on = np.where(road[ys, xs] > 0)[0]
        if not len(on):
            continue
        i0 = i1 = on[0]
        while i1 + 1 < len(rs) and road[ys[i1 + 1], xs[i1 + 1]]:
            i1 += 1
        if 25 <= i1 - i0 <= 60:                # skip spokes and junctions
            inner.append((xs[i0], ys[i0])); outer.append((xs[i1], ys[i1]))
    (icx, icy), (iw, ih), _ = cv2.fitEllipse(np.array(inner, np.float32))
    (ocx, ocy), (ow, oh), _ = cv2.fitEllipse(np.array(outer, np.float32))
    c = ((icx + ocx) / 2, (icy + ocy) / 2)
    r_in, r_out = (iw + ih) / 4, (ow + oh) / 4

    lines = ['"""GENERATED by trace_board.py from source/park-board-2026.pdf — do not edit by hand.',
             'Board pixel space (2669x1583, y down). Widths are full road widths in board px."""', '',
             f'CIRCLE_CENTER = ({c[0]:.1f}, {c[1]:.1f})',
             f'CIRCLE_RADIUS = {(r_in + r_out) / 2:.1f}   # ring centreline',
             f'CIRCLE_WIDTH = {r_out - r_in:.1f}', '',
             f'SPOKE_TARGETS = {SPOKE_TARGETS!r}', '', 'ROADS = {']
    for rid, wps in ROADS.items():
        line, w = route(wps)
        w = WIDTH_OVERRIDE.get(rid, w)
        if rid == 'macarthur':
            # The gate and pads widen the asphalt beside the highway; fit a smooth curve x(y).
            pts = np.array(line)
            keep = (pts[:, 1] < 600) | (pts[:, 1] > 880)
            k = np.polyfit(pts[keep, 1], pts[keep, 0], 3)
            ys_ = np.linspace(pts[0, 1], pts[-1, 1], 22)
            line = [(round(float(np.polyval(k, y)), 1), round(float(y), 1)) for y in ys_]
        if rid in EXTEND_START:
            line = [EXTEND_START[rid]] + line
        for jx, jy in JUNCTIONS:
            for i in (0, -1):
                if np.hypot(line[i][0] - jx, line[i][1] - jy) < 45:
                    line[i] = (float(jx), float(jy))
        lines.append(f"    '{rid}': ({w}, {line}),")
        print(f'{rid:18s} width {w:5.1f}  {len(line)} pts')
    lines += ['}', '', 'PATHS = {']
    for pid, wps in PATHS.items():
        line, w = route(wps)
        if pid in EXTEND:
            line = line + [EXTEND[pid]]
        lines.append(f"    '{pid}': ({w}, {line}),")
        print(f'{pid:18s} width {w:5.1f}  {len(line)} pts')
    lines.append('}\n')
    (HERE / 'board_trace.py').write_text('\n'.join(lines))
    print(f'roundabout centre ({c[0]:.1f}, {c[1]:.1f}) radius {(r_in + r_out) / 2:.1f} width {r_out - r_in:.1f}')


if __name__ == '__main__':
    main()
