"""Snapped, non-overlapping road + pathwalk network for the Level 1 site plan (photo px space).

Rules
- A road end that lands on another road's end  -> shared corner node, round cap.
- A road end that lands on another road's body -> snapped onto that road's centerline (tee), flat cap.
- Otherwise the end is free (flat cap).
- Road surfaces are partitioned: every square metre of asphalt belongs to exactly one road.
- Pathwalks snap onto roads / pads / property line / earlier paths and are cut by road surfaces.
"""
import math
from shapely.geometry import LineString, Point, Polygon, MultiLineString
from shapely.ops import unary_union, nearest_points
import geom as G

CORNER_TOL = 22
TEE_TOL = 48
PATH_TOL = 44

# id, display name, ROW metres (from sectional PDF) or None, width (photo px), kind, raw centerline
RAW_ROADS = [
    ('macarthur', 'MacArthur Highway', None, 74, 'highway',
     [(-30, 330), (128, 600), (230, 800), (292, 1000), (330, 1200), (352, 1440)]),
    ('carnation', 'Carnation Avenue', 10, 36, 'road',
     [(236, 756), (296, 744), (345, 736), (400, 726), (480, 724), (560, 742), (640, 768), (706, 793)]),
    ('hydrangea', 'Hydrangea Road', 10, 26, 'road', [(686, 506), (768, 672)]),
    ('chrysanthemum', 'Chrysanthemum Lane', 8, 26, 'road',
     [(686, 506), (1100, 350), (1145, 338), (1175, 343), (1193, 360), (1205, 380), (1232, 430), (1515, 790)]),
    ('tulip', 'Tulip Drive', 8, 28, 'road',
     [(1515, 790), (1525, 850), (1517, 915), (1490, 978), (1447, 1030), (1392, 1067), (1335, 1093), (1000, 1222), (842, 1286)]),
    ('calla', 'Calla Lily Road', 8, 28, 'road', [(997, 744), (1362, 604)]),
    ('rose', 'Rose Lane', 7, 26, 'road', [(1070, 362), (1330, 1094)]),
    ('gardenia', 'Gardenia Drive', 8, 28, 'road', [(903, 952), (995, 1192)]),
    ('perimeter-east', 'East perimeter road', None, 36, 'road', [(1222, 262), (1580, 740)]),
    ('perimeter-west', 'West perimeter road', None, 40, 'road',
     [(365, 1165), (428, 1138), (500, 1104), (650, 1055), (700, 1100), (760, 1158), (810, 1222), (850, 1290), (872, 1380)]),
    ('perimeter-south', 'South perimeter road', None, 38, 'road',
     [(872, 1380), (1050, 1305), (1250, 1228), (1440, 1186), (1500, 1172), (1700, 1092), (1905, 1030)]),
    ('access-ml4-ml6', 'Access road', None, 20, 'road', [(650, 1055), (738, 950)]),
]
ROUNDABOUT = ('orchids', 'Orchids Road', 8)

RAW_PATHS = [
    ('pw-ml1-ml5', 9, [(478, 566), (556, 748)]),
    ('pw-ml2-ml4', 9, [(548, 760), (652, 1052)]),
    ('pw-ml2-lower', 12, [(430, 958), (592, 896)]),
    ('pw-gentle-acres', 8, [(902, 428), (1000, 714)]),
    ('pw-dignity', 8, [(992, 1130), (1320, 1044)]),
    ('pw-emerald', 7, [(1010, 760), (1118, 1058)]),
    ('pw-peace', 7, [(828, 1222), (990, 1172)]),
    ('pw-chrysanthemum-link', 8, [(1290, 500), (1336, 470)]),
    ('pw-reserve-link', 9, [(1520, 792), (1572, 744)]),
]


def circle_axis():
    return Point(G.CIRCLE_C).buffer(G.CIRCLE_R, resolution=96).exterior


def _set_end(line, end, pt):
    c = list(line.coords)
    c[0 if end == 'start' else -1] = (pt.x, pt.y) if hasattr(pt, 'x') else pt
    return LineString(c)


def _end(line, end):
    return Point(line.coords[0 if end == 'start' else -1])


def build_network():
    roads = {}
    for rid, name, row, w, kind, pts in RAW_ROADS:
        roads[rid] = dict(id=rid, name=name, row=row, width=w, kind=kind,
                          axis=LineString(G.chaikin(pts) if len(pts) > 2 else pts),
                          caps={'start': 'flat', 'end': 'flat'})
    ring = circle_axis()
    junctions = []

    # 1) shared corners (end meets end)
    ids = [r for r in roads if roads[r]['kind'] != 'highway']
    for i, a in enumerate(ids):
        for b in ids[i + 1:]:
            for ea in ('start', 'end'):
                for eb in ('start', 'end'):
                    pa, pb = _end(roads[a]['axis'], ea), _end(roads[b]['axis'], eb)
                    if pa.distance(pb) < CORNER_TOL:
                        m = Point((pa.x + pb.x) / 2, (pa.y + pb.y) / 2)
                        roads[a]['axis'] = _set_end(roads[a]['axis'], ea, m)
                        roads[b]['axis'] = _set_end(roads[b]['axis'], eb, m)
                        roads[a]['caps'][ea] = roads[b]['caps'][eb] = 'round'
                        junctions.append(dict(road=a, end=ea, target=b, type='corner', point=(m.x, m.y)))
                        junctions.append(dict(road=b, end=eb, target=a, type='corner', point=(m.x, m.y)))

    # 2) tees (end meets another road's body, or the roundabout); two passes so chains settle
    for _ in range(2):
        for rid in ids:
            for end in ('start', 'end'):
                if roads[rid]['caps'][end] == 'round':
                    continue
                p = _end(roads[rid]['axis'], end)
                best = None
                for oid, o in roads.items():
                    if oid == rid:
                        continue
                    d = o['axis'].distance(p)
                    if d < TEE_TOL and (best is None or d < best[0]):
                        best = (d, oid, o['axis'])
                d = abs(Point(G.CIRCLE_C).distance(p) - G.CIRCLE_R)
                if d < TEE_TOL and (best is None or d < best[0]):
                    best = (d, ROUNDABOUT[0], ring)
                junctions[:] = [j for j in junctions if not (j['road'] == rid and j['end'] == end)]
                if best:
                    _, oid, oline = best
                    q = oline.interpolate(oline.project(p))
                    roads[rid]['axis'] = _set_end(roads[rid]['axis'], end, q)
                    junctions.append(dict(road=rid, end=end, target=oid, type='tee', point=(q.x, q.y)))

    # 3) surfaces
    bufs = {}
    for rid, r in roads.items():
        g = r['axis'].buffer(r['width'] / 2, cap_style='flat', join_style='round', resolution=12)
        for end, cap in r['caps'].items():
            if cap == 'round':
                g = g.union(_end(r['axis'], end).buffer(r['width'] / 2, resolution=12))
        bufs[rid] = g
    # Clip tee ends at the far edge of the road they join (a wide road must not poke through a narrow one)
    island = Point(G.CIRCLE_C).buffer(G.CIRCLE_R - G.CIRCLE_W / 2, resolution=96)
    for j in junctions:
        if j['type'] != 'tee':
            continue
        r = roads[j['road']]
        q = Point(j['point'])
        if j['target'] == ROUNDABOUT[0]:
            bufs[r['id']] = bufs[r['id']].difference(island)
            continue
        t = roads[j['target']]
        tax = t['axis']
        # which side of the target the road comes from
        inner_pt = r['axis'].interpolate(min(r['width'] * 1.5, r['axis'].length * 0.5) if j['end'] == 'start'
                                         else max(r['axis'].length - r['width'] * 1.5, r['axis'].length * 0.5))
        s0 = tax.project(q)
        a_ = tax.interpolate(max(s0 - 1, 0)); b_ = tax.interpolate(min(s0 + 1, tax.length))
        cross = (b_.x - a_.x) * (inner_pt.y - a_.y) - (b_.y - a_.y) * (inner_pt.x - a_.x)
        far_side = tax.buffer(-400 if cross > 0 else 400, single_sided=True)
        # in screen coords (y down) a positive single-sided buffer is on the left; verify by testing inner_pt
        if far_side.contains(inner_pt):
            far_side = tax.buffer(400 if cross > 0 else -400, single_sided=True)
        far = far_side.difference(tax.buffer(t['width'] / 2 + 0.01, cap_style='flat')).intersection(q.buffer(r['width'] * 2))
        bufs[r['id']] = bufs[r['id']].difference(far)
    bufs[ROUNDABOUT[0]] = (Point(G.CIRCLE_C).buffer(G.CIRCLE_R + G.CIRCLE_W / 2, resolution=96)
                           .difference(Point(G.CIRCLE_C).buffer(G.CIRCLE_R - G.CIRCLE_W / 2, resolution=96)))
    highway = bufs['macarthur']
    streets = unary_union([g for k, g in bufs.items() if k != 'macarthur']).difference(highway)

    order = ['macarthur', 'orchids', 'carnation', 'perimeter-west', 'perimeter-south', 'perimeter-east',
             'chrysanthemum', 'tulip', 'calla', 'rose', 'gardenia', 'hydrangea', 'access-ml4-ml6']
    assert set(order) == set(bufs), set(bufs) ^ set(order)
    pieces, taken = {}, None
    for rid in order:
        g = bufs[rid] if rid == 'macarthur' else bufs[rid].intersection(streets)
        if taken is not None:
            g = g.difference(taken)
        pieces[rid] = g
        taken = g if taken is None else taken.union(g)

    # 4) centerlines clipped at junctions (CAD style: they stop at the crossing road's edge)
    axes = {rid: r['axis'] for rid, r in roads.items()}
    axes[ROUNDABOUT[0]] = LineString(ring.coords)
    centerlines = {}
    for rid, ax in axes.items():
        others = unary_union([g for k, g in bufs.items() if k != rid])
        cl = ax.difference(others)
        segs = [s for s in getattr(cl, 'geoms', [cl]) if s.length > 6]
        centerlines[rid] = segs

    # 5) pathwalks
    pads = [G.ADMIN_PAD, G.CHAPEL_PAD]
    pad_edges = [LineString(p.exterior.coords) for p in pads]
    prop = LineString(G.PROPERTY_LINE)
    path_targets = [('road:' + k, v) for k, v in axes.items()] + [('pad', e) for e in pad_edges] + [('property-line', prop)]
    paths = {}
    for pid, w, pts in RAW_PATHS:
        ln = LineString(pts)
        for end in ('start', 'end'):
            p = _end(ln, end)
            cands = path_targets + [('path:' + k, v['axis']) for k, v in paths.items()]
            d, tid, tl = min(((tl.distance(p), tid, tl) for tid, tl in cands), key=lambda t: t[0])
            if d < PATH_TOL:
                q = tl.interpolate(tl.project(p))
                ln = _set_end(ln, end, q)
                junctions.append(dict(road=pid, end=end, target=tid, type='path', point=(q.x, q.y)))
        paths[pid] = dict(id=pid, width=w, axis=ln)

    hub = Point(G.HUB)
    r_in = G.CIRCLE_R - G.CIRCLE_W / 2
    spokes = []
    for k, p in G.SPOKES.items():
        dx, dy = p[0] - G.CIRCLE_C[0], p[1] - G.CIRCLE_C[1]
        ang = math.atan2(p[1] - hub.y, p[0] - hub.x)
        # walk from hub along the spoke direction to just past the inner edge of the ring
        far = Point(hub.x + math.cos(ang) * 400, hub.y + math.sin(ang) * 400)
        ray = LineString([hub, far])
        hit = ray.intersection(Point(G.CIRCLE_C).buffer(r_in + 2, resolution=96).exterior)
        end = hit if hit.geom_type == 'Point' else list(hit.geoms)[0]
        spokes.append(LineString([hub, end]))
    spoke_surface = unary_union([s.buffer(G.SPOKE_W / 2, cap_style='flat') for s in spokes] + [hub.buffer(7, resolution=12)])

    blockers = unary_union([streets, highway] + pads)
    path_surface = unary_union([p['axis'].buffer(p['width'] / 2, cap_style='flat') for p in paths.values()] + [spoke_surface])
    path_surface = path_surface.difference(blockers)

    return dict(roads=roads, pieces=pieces, streets=streets, highway=highway, centerlines=centerlines,
                axes=axes, paths=paths, path_surface=path_surface, spokes=spokes, spoke_surface=spoke_surface,
                junctions=junctions, ring=ring)


if __name__ == '__main__':
    n = build_network()
    for j in n['junctions']:
        print(j['road'], j['end'], '->', j['target'], j['type'])
    # overlap audit
    ks = list(n['pieces'])
    worst = 0
    for i, a in enumerate(ks):
        for b in ks[i + 1:]:
            worst = max(worst, n['pieces'][a].intersection(n['pieces'][b]).area)
    print('max pairwise road overlap area:', worst)
    print('path ∩ roads area:', n['path_surface'].intersection(n['streets'].union(n['highway'])).area)
