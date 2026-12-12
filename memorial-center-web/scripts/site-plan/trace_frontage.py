"""Trace the park's MacArthur Highway frontage 1:1 from the park board (source/park-board-2026.pdf).

Phase 1 of the board copy (docs/adr/0001): MacArthur Highway, the admin and chapel pads, the ADMIN
box, the CHAPEL ROSALES outline, the gate marker and Carnation Avenue's west end. Every edge is
measured off the board's own pixels and replaced by straight runs that stay within TOL board px of
it (the agreed tolerance is 3 px); the run fits are reported when the script runs.

  - Highway: both edges are scanned row by row on the asphalt colour, then fitted with the fewest
    straight runs. Where Carnation Avenue opens off it, the east edge is bridged by meeting the runs
    on either side.
  - Pads: each visible edge is fitted as one line (icons hide parts of some edges); corners are where
    the lines meet. The west side of each pad is the highway's east edge itself, so they share it.
  - Carnation's west end: its flared north and south edges between the pads and x = CARNATION_END.
  - Buildings: the ADMIN box is a rotated rectangle; the chapel outline is two open strokes (the board
    leaves doorway gaps in it). The gate marker is the hull of two circles.

Writes scripts/site-plan/frontage_trace.py (board px, 2669x1583, y down), which geom.py loads.

    python scripts/site-plan/trace_frontage.py
"""
from pathlib import Path
import numpy as np, cv2
from scipy.optimize import least_squares
from skimage.morphology import skeletonize
from shapely.geometry import LineString, Point, Polygon
from trace_board import load_board, PROPERTY_LINE

HERE = Path(__file__).resolve().parent
TOL = 1.6                      # run-fit tolerance (board px); everything must also pass the 3 px check
CHECK = 3.0
CARNATION_END = 700            # board x where Carnation Avenue settles to its 10 m width
ASPHALT = np.array([120, 122, 100])
PAD = np.array([211, 211, 213])


def cross(a, b):
    return float(a[0] * b[1] - a[1] * b[0])


def fit_line(pts, loss=cv2.DIST_HUBER):
    vx, vy, x0, y0 = cv2.fitLine(np.asarray(pts, np.float32), loss, 0, .01, .01).ravel()
    return np.array([x0, y0], float), np.array([vx, vy], float)


def line_dev(f, pts):
    (o, d), p = f, np.asarray(pts, float)
    return np.abs((p[:, 0] - o[0]) * d[1] - (p[:, 1] - o[1]) * d[0])


def meet(f, g):
    (o1, d1), (o2, d2) = f, g
    return o1 + d1 * (cross(o2 - o1, d2) / cross(d1, d2))


def at_y(f, y):
    o, d = f
    return o + d * ((y - o[1]) / d[1])


def at_x(f, x):
    o, d = f
    return o + d * ((x - o[0]) / d[0])


def runs(pts, tol=TOL):
    """Fewest straight runs (greedy, least squares) that keep every point within tol."""
    pts = np.asarray(pts, float)
    out, i = [], 0
    while i < len(pts) - 1:
        j, best = i + 2, None
        while j <= len(pts):
            f = fit_line(pts[i:j], cv2.DIST_L2)
            if line_dev(f, pts[i:j]).max() > tol:
                break
            best = (j, f)
            j += 2
        j, f = best
        if len(pts) - j < 6:                   # a few leftover end pixels join the last run
            j, f = len(pts), fit_line(pts[i:], cv2.DIST_L2)
        out.append(f)
        i = j - 1
    return out


def runs_polyline(pts, fs):
    """Join consecutive runs at the intersection of their lines; ends are projected onto the first/last run."""
    def proj(p, f):
        o, d = f
        return o + d * np.dot(np.asarray(p, float) - o, d)
    P = [proj(pts[0], fs[0])] + [meet(f, g) for f, g in zip(fs, fs[1:])] + [proj(pts[-1], fs[-1])]
    return np.array(P)


def max_dev(pts, P):
    ls = LineString(P)
    return max(ls.distance(Point(p)) for p in pts)


def r1(p):
    return (round(float(p[0]), 1), round(float(p[1]), 1))


def main():
    im, alpha = load_board()
    inside = alpha > 128
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    lawn = (g - r > 25) & (g - b > 25)
    pad = np.abs(im - PAD).sum(-1) < 40
    road = ((np.abs(im - ASPHALT).sum(-1) < 40) & inside).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(1 - road, connectivity=4)
    for i in range(1, n):                     # the white HIGHWAY lettering
        if st[i, 4] < 1500 and st[i, 0] > 0:
            road[lab == i] = 1
    road = road.astype(bool)
    report = []

    # ------------------------------------------------------------ highway edges (row scan)
    L, R = [], []
    for y in range(190, 1491):
        xs = np.where(road[y, :700])[0]
        if not len(xs):
            continue
        xl = xr = xs[0]
        while xr + 1 < 700 and road[y, xr + 1]:
            xr += 1
        L.append((xl, y)); R.append((xr + 1, y))
    L, R = np.array(L, float), np.array(R, float)
    # the top end is a slanted cap: the west edge starts where the cap meets it (leftmost point)
    k = int(np.argmin(L[:, 0][:120]))
    cap_l = L[:k + 1]
    west = L[k:]
    west_fs = runs(west)
    west_P = runs_polyline(west, west_fs)
    # east edge: above Carnation's mouth and below it; the mouth (y 650-752) is bridged
    east_top = R[R[:, 1] < 650]
    east_bot = R[R[:, 1] > 753]
    et_fs, eb_fs = runs(east_top), runs(east_bot)
    et_P, eb_P = runs_polyline(east_top, et_fs), runs_polyline(east_bot, eb_fs)
    bend = meet(et_fs[-1], eb_fs[0])
    east_P = np.vstack([et_P[:-1], bend, eb_P[1:]])
    report += [('highway west edge', max_dev(west, west_P), len(west_P)),
               ('highway east edge (north of Carnation)', max_dev(east_top, et_P), len(et_P)),
               ('highway east edge (south of Carnation)', max_dev(east_bot, eb_P), len(eb_P))]
    # top cap: from the east edge's first point through the cap's corner to the west edge's first point
    chord = west_P[0] - east_P[0]
    cap_corner = cap_l[int(np.argmax([abs(cross(chord, p - east_P[0])) for p in cap_l]))]
    bottom = 1490.0
    west_P[-1] = at_y(west_fs[-1], bottom); east_P[-1] = at_y(eb_fs[-1], bottom)
    highway = Polygon([*west_P, *east_P[::-1], cap_corner])
    assert highway.is_valid
    # directions for the straight extensions past the board's cut ends (mean of the two end runs)
    def unit(v):
        v = np.asarray(v, float); return v / np.hypot(*v)
    up = unit(-(unit(west_fs[0][1] * np.sign(west_fs[0][1][1])) + unit(et_fs[0][1] * np.sign(et_fs[0][1][1]))))
    down = unit(unit(west_fs[-1][1] * np.sign(west_fs[-1][1][1])) + unit(eb_fs[-1][1] * np.sign(eb_fs[-1][1][1])))

    # ------------------------------------------------------------ pads
    def fit_edge(name, pts, prefilter=None):
        pts = np.asarray(pts, float)
        f = fit_line(pts)
        if prefilter:
            pts = pts[line_dev(f, pts) < prefilter]
            f = fit_line(pts)
        report.append((name, float(line_dev(f, pts).max()), len(pts)))
        return f
    prop = fit_line(np.array(PROPERTY_LINE, float), cv2.DIST_L2)
    adm_top_pts = [(x, 480 + np.argmax(inside[480:620, x])) for x in range(320, 414)]
    report.append(('admin top edge vs property line', float(line_dev(prop, adm_top_pts).max()), len(adm_top_pts)))
    adm_right = []
    for y in range(516, 612):
        row = pad[y, 380:480]
        if row.any():
            x = np.where(row)[0].max() + 380
            if lawn[y, x + 2]:
                adm_right.append((x + 1, y))
    adm_right = fit_edge('admin east edge', adm_right)
    adm_bot = fit_edge('admin south edge', [(x, 620 + np.argmax(road[620:700, x])) for x in range(362, 407)])
    ch_top = fit_edge('chapel north edge', [(x, 690 + np.argmax(pad[690:800, x])) for x in range(398, 492)], prefilter=4)
    rp = [(np.argmax(lawn[y, 480:720]) + 480, y) for y in list(range(712, 790)) + list(range(905, 1145)) if lawn[y, 480:720].any()]
    ch_right = fit_edge('chapel east edge', rp, prefilter=3)
    ch_bot = fit_edge('chapel south edge', [(x, 1150 + np.argmax(~pad[1150:1260, x] & inside[1150:1260, x] & ~lawn[1150:1260, x]))
                                             for x in range(585, 665)])
    ch_bevel = fit_edge('chapel south-west edge', [(np.argmax(pad[y, 440:700]) + 440, y) for y in range(1035, 1185)])
    a_tr, a_br = meet(prop, adm_right), meet(adm_right, adm_bot)
    c_tr, c_br, c_bl = meet(ch_top, ch_right), meet(ch_right, ch_bot), meet(ch_bot, ch_bevel)
    admin_raw = Polygon([at_x(prop, 250), a_tr, a_br, at_x(adm_bot, 250)])
    chapel_raw = Polygon([at_x(ch_top, 330), c_tr, c_br, c_bl, at_y(ch_bevel, 900)])
    admin_pad = admin_raw.difference(highway)
    chapel_pad = chapel_raw.difference(highway)
    bevel_ground = [at_y(ch_bevel, 1025), at_y(ch_bevel, 1233)]

    # ------------------------------------------------------------ Carnation's west end
    from board_trace import ROADS
    cl = np.array(ROADS['carnation'][1])
    opn = lawn | pad
    N, S = [], []
    for x in range(486, CARNATION_END + 1, 2):
        yc = np.interp(x, cl[:, 0], cl[:, 1]); y = int(yc)
        nn = y
        while not opn[nn, x]:
            nn -= 1
        ss = y
        while not opn[ss, x]:
            ss += 1
        N.append((x, nn + 1)); S.append((x, ss))
    def clean(pts):            # drop samples broken by the CARNATION AVENUE lettering
        pts = np.array(pts, float); keep = [0]
        for i in range(1, len(pts)):
            if abs(pts[i, 1] - pts[keep[-1], 1]) < 4:
                keep.append(i)
        return pts[keep]
    N = clean(N); S = clean(S)
    S = S[S[:, 0] >= 504]                    # west of this the south side is the chapel pad's north edge
    n_fs, s_fs = runs(N), runs(S)
    n_P, s_P = runs_polyline(N, n_fs), runs_polyline(S, s_fs)
    report += [('Carnation north edge', max_dev(N, n_P), len(n_P)), ('Carnation south edge', max_dev(S, s_P), len(s_P))]
    carn_raw = Polygon([at_x(adm_bot, 330), a_br, *n_P, *s_P[::-1], c_tr, at_x(ch_top, 340)])
    carnation_west = carn_raw.buffer(0).difference(highway).difference(admin_pad).difference(chapel_pad)

    # ------------------------------------------------------------ buildings and gate
    dark = im.max(-1) < 70
    sub = dark[500:590, 360:445].astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(sub, connectivity=8)
    i = max(range(1, n), key=lambda k: st[k, 2] * st[k, 3])
    ys, xs = np.where(lab == i)
    (cx, cy), (w, h), ang = cv2.minAreaRect(np.c_[xs + 360, ys + 500].astype(np.float32))
    admin_box = cv2.boxPoints(((cx, cy), (w - 2, h - 2), ang))           # stroke centreline
    red = (r > 140) & (g < 100) & (b < 120)
    x0, y0 = 430, 715
    sub = red[y0:y0 + 100, x0:x0 + 100].astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(sub, 8)
    chapel_lines = []
    for k in range(1, n):
        if st[k, 4] < 150 or st[k, 0] > 60:  # skip the photo badge's rim
            continue
        P = set(zip(*np.where(skeletonize(lab == k))[::-1]))
        nb = lambda p: [(p[0] + dx, p[1] + dy) for dx in (-1, 0, 1) for dy in (-1, 0, 1) if (dx or dy) and (p[0] + dx, p[1] + dy) in P]
        ends = sorted(p for p in P if len(nb(p)) == 1)
        path = [ends[0]]; seen = {ends[0]}
        while True:
            c = [q for q in nb(path[-1]) if q not in seen]
            if not c:
                break
            c.sort(key=lambda q: abs(q[0] - path[-1][0]) + abs(q[1] - path[-1][1]))
            path.append(c[0]); seen.add(c[0])
        p = cv2.approxPolyDP(np.array(path, np.int32).reshape(-1, 1, 2), 1.5, False).reshape(-1, 2) + [x0, y0]
        chapel_lines.append([(float(a), float(b_)) for a, b_ in p])
    chapel_lines.sort(key=lambda l: min(p[1] for p in l))
    chapel_footprint = Polygon(chapel_lines[0] + chapel_lines[1][::-1]).buffer(0)
    # gate marker: two-circle hull fitted to its black rim (where the rim borders white and asphalt)
    gx0, gy0 = 415, 615
    sub = im[gy0:gy0 + 90, gx0:gx0 + 115]
    k5 = np.ones((5, 5), np.uint8)
    rim = ((sub.max(-1) < 75).astype(np.uint8) & cv2.dilate((sub.min(-1) > 235).astype(np.uint8), k5)
           & cv2.dilate(road[gy0:gy0 + 90, gx0:gx0 + 115].astype(np.uint8), k5))
    ys, xs = np.where(rim)
    P = np.c_[xs + gx0, ys + gy0].astype(float)
    P = P[~((P[:, 1] < 650) & (P[:, 0] < 470))]                       # photo pixels under the pin
    def hull(p):
        c1, r1_, c2, r2_ = p[0:2], p[2], p[3:5], p[5]
        d = c2 - c1; u = d / np.hypot(*d); a0 = np.arctan2(u[1], u[0])
        phi = np.arccos(np.clip((r1_ - r2_) / np.hypot(*d), -.99, .99))
        pts = [c1 + r1_ * np.array([np.cos(t), np.sin(t)]) for t in np.linspace(a0 + phi, a0 + 2 * np.pi - phi, 48)]
        pts += [c2 + r2_ * np.array([np.cos(t), np.sin(t)]) for t in np.linspace(a0 - phi, a0 + phi, 48)]
        return np.array(pts, np.float32)
    res = lambda p: np.array([abs(cv2.pointPolygonTest(hull(p), (float(x), float(y)), True)) for x, y in P])
    fit = least_squares(res, [450, 672, 19, 490, 652, 27], loss='soft_l1', f_scale=1.0, diff_step=1e-3)
    report.append(('gate marker rim (p90)', float(np.percentile(res(fit.x), 90)), len(P)))
    gate = hull(fit.x)

    # ------------------------------------------------------------ report + write
    print(f'{"edge":42s} {"max dev":>8s}  runs/pts')
    worst = 0.0
    for name, dev, cnt in report:
        print(f'{name:42s} {dev:8.2f}  {cnt}')
        worst = max(worst, dev)
    assert worst <= CHECK, f'an edge is {worst:.2f} board px off the board (limit {CHECK})'
    def pl(P):
        return [r1(p) for p in P]
    def poly(g):
        g = max(getattr(g, 'geoms', [g]), key=lambda q: q.area)
        return pl(list(g.exterior.coords)[:-1])
    out = ['"""GENERATED by trace_frontage.py from source/park-board-2026.pdf — do not edit by hand.',
           'Board pixel space (2669x1583, y down). See trace_frontage.py for how each shape is measured."""', '',
           f'HIGHWAY = {poly(highway)}',
           '# west and east edges, north to south (the east edge is shared with both pads)',
           f'HIGHWAY_WEST = {pl(west_P)}', f'HIGHWAY_EAST = {pl(east_P)}',
           '# the board cuts the highway off at both ends; it carries on straight along these unit vectors',
           f'HIGHWAY_END_NORTH = ({r1(cap_corner)}, {r1(east_P[0])}, {r1(west_P[0])}, ({up[0]:.4f}, {up[1]:.4f}))',
           f'HIGHWAY_END_SOUTH = ({r1(west_P[-1])}, {r1(east_P[-1])}, ({down[0]:.4f}, {down[1]:.4f}))',
           '# pads and Carnation\'s mouth as traced, running on into the highway: geom.py cuts them by HIGHWAY',
           '# (and Carnation by the pads) so all of them share the highway\'s east edge exactly',
           f'ADMIN_PAD = {pl(admin_raw.exterior.coords[:-1])}', f'CHAPEL_PAD = {pl(chapel_raw.exterior.coords[:-1])}',
           '# park boundary along the chapel pad\'s south-west edge (replaces the hand-read GROUND points)',
           f'CHAPEL_BEVEL_GROUND = {pl(bevel_ground)}',
           f'CARNATION_WEST = {pl(carn_raw.exterior.coords[:-1])}',
           f'ADMIN_BOX = {pl(admin_box)}',
           f'CHAPEL_OUTLINE = {[pl(l) for l in chapel_lines]}',
           f'CHAPEL_FOOTPRINT = {poly(chapel_footprint)}',
           f'GATE = {pl(gate[::4])}', '']
    (HERE / 'frontage_trace.py').write_text('\n'.join(out))
    print('wrote frontage_trace.py')


if __name__ == '__main__':
    main()
