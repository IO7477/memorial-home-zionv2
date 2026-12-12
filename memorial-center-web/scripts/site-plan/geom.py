"""Mt. Zion Memorial Park (Rosales) Level 1 site plan geometry.

Traced from the official park board (source/park-board-2026.pdf, 2669x1583 board pixels): roads,
pathwalks and the roundabout come from trace_board.py (board_trace.py); the parcels, pads and
property line below were read off the same board. Board points are converted with B() into the
generator's working space ("photo px", kept from the first trace so the 1000x800 SVG frame and every
tolerance stay the same): a uniform scale about the roundabout centre, no rotation.
"""
from shapely.geometry import Polygon, box
from shapely.ops import unary_union
import board_trace as BT
import frontage_trace as FT

# board px -> working px: the roundabout keeps its place (850, 814) and its 148-unit radius.
_S = 148.0 / BT.CIRCLE_RADIUS


def B(x, y):
    return (round(850 + (x - BT.CIRCLE_CENTER[0]) * _S, 1), round(814 + (y - BT.CIRCLE_CENTER[1]) * _S, 1))


def Bs(pts):
    return [B(x, y) for x, y in pts]


def board_width(w):
    return round(w * _S, 1)


# ---------------------------------------------------------------- roundabout (Orchids Road)
CIRCLE_C = B(*BT.CIRCLE_CENTER)
CIRCLE_R = round(BT.CIRCLE_RADIUS * _S, 1)
CIRCLE_W = round(BT.CIRCLE_WIDTH * _S, 1)
HUB = B(1183, 749)
SPOKES = {k: B(*p) for k, p in BT.SPOKE_TARGETS.items()}   # directions of the four inner paths
SPOKE_W = 6

# ---------------------------------------------------------------- parcels (board px)
PROPERTY_LINE_BOARD = [(311, 557), (1700, 0)]
PROPERTY_LINE = Bs(PROPERTY_LINE_BOARD)

# Park footprint as drawn on the board (the highway is cut out by the generator). Along the frontage the
# park runs exactly along the traced highway edge, from the property line to the chapel pad's
# south-west edge, so no sliver is left between the two.
def _frontage():
    from shapely.geometry import LineString
    from shapely.ops import substring
    east = LineString(FT.HIGHWAY_EAST)
    def hit(a, b):
        (ax, ay), (bx, by) = a, b
        far = LineString([(ax - (bx - ax) * 2, ay - (by - ay) * 2), (bx + (bx - ax) * 2, by + (by - ay) * 2)])
        return east.project(east.intersection(far))
    s0, s1 = hit(*PROPERTY_LINE_BOARD), hit(*FT.CHAPEL_BEVEL_GROUND)
    return [(round(x, 1), round(y, 1)) for x, y in substring(east, s0, s1).coords]


GROUND = Polygon(Bs([
    (2667, 1046), (2629, 1040), (2582, 1010), (2582, 995), (2477, 846), (2458, 795), (2348, 683), (2295, 586),
    (2191, 632), (2183, 627), (1860, 236), (1700, 0), *_frontage(),
    FT.CHAPEL_BEVEL_GROUND[1], (885, 1116),
 (1085, 1293), (1195, 1499), (1195, 1570), (1204, 1582), (1240, 1552),
    (1985, 1258), (1993, 1259), (2008, 1315),
]))

# ---------------------------------------------------------------- highway frontage (frontage_trace.py)
# MacArthur Highway exactly as drawn on the board, carried on straight past the board's cut ends to the
# map's panning limit, at the width the board shows at each end.
def _working_box():
    # MAX_BOX in parkMapGeo.ts is SVG (-150, -120)..(1150, 920); build_site_plan.T maps working -> SVG.
    inv = lambda sx, sy: ((sx - 20) / 0.5, (sy - 110) / 0.5 + 250)
    (x0, y0), (x1, y1) = inv(-150, -120), inv(1150, 920)
    return box(x0, y0, x1, y1)


def _extension(a, b, d, far=4000):
    ax, ay = B(*a); bx, by = B(*b)
    return Polygon([(ax, ay), (bx, by), (bx + d[0] * far, by + d[1] * far), (ax + d[0] * far, ay + d[1] * far)])


HIGHWAY_BOARD = Polygon(Bs(FT.HIGHWAY))
_cap, _ne, _nw, _up = FT.HIGHWAY_END_NORTH
_sw, _se, _down = FT.HIGHWAY_END_SOUTH
HIGHWAY = unary_union([HIGHWAY_BOARD, _extension(_ne, _nw, _up), _extension(_sw, _se, _down)]).intersection(_working_box())
HIGHWAY_AXIS = [((w[0] + e[0]) / 2, (w[1] + e[1]) / 2) for w, e in zip(
    Bs([(x, y) for x, y in FT.HIGHWAY_WEST]), Bs([(x, y) for x, y in FT.HIGHWAY_EAST]))]

def _east_of_highway(pts):
    pieces = Polygon(Bs(pts)).difference(HIGHWAY_BOARD)
    return max(getattr(pieces, 'geoms', [pieces]), key=lambda p: p.area)


# Pads share the highway's east edge; Carnation Avenue's flared mouth runs between them.
ADMIN_PAD = _east_of_highway(FT.ADMIN_PAD)
CHAPEL_PAD = _east_of_highway(FT.CHAPEL_PAD)
CARNATION_WEST = Polygon(Bs(FT.CARNATION_WEST)).buffer(0).difference(unary_union([HIGHWAY_BOARD, ADMIN_PAD, CHAPEL_PAD]))
ADMIN_BUILDING = Polygon(Bs(FT.ADMIN_BOX))
CHAPEL_BUILDING = Polygon(Bs(FT.CHAPEL_FOOTPRINT))
# Outlines as drawn: the ADMIN box is closed; the chapel outline has doorway gaps.
BUILDING_OUTLINES = [Bs(FT.ADMIN_BOX + FT.ADMIN_BOX[:1])] + [Bs(l) for l in FT.CHAPEL_OUTLINE]
GATE = Polygon(Bs(FT.GATE))

# Whole lawns: a point inside each section's lawn (board px). Roads and pathwalks bound every lawn.
SECTION_POINTS = {
    'memory-lawns-1': B(640, 560),
    'memory-lawns-5': B(840, 470),
    'plaza-of-hope-1': B(1120, 262),
    'gentle-acres-lawns-1': B(1110, 420),
    'memory-lawns-2': B(680, 820),
    'memory-lawns-3': B(720, 1010),
    'memory-lawns-4': B(880, 860),
    'estate-of-peace-1': B(1260, 1330),
    'plaza-of-dignity-1': B(1620, 1165),
    'emerald-lawns-1': B(1420, 1010),
}
# Plaza of Hope is the strip west of Chrysanthemum Lane's bend; the corner past it is open lawn.
SECTION_CLIP = {'plaza-of-hope-1': Polygon(Bs([(900, 0), (1600, 0), (1600, 400), (900, 400)]))}
# Label spots chosen by hand where the automatic one crowds a neighbour's label (board px).
LABEL_AT = {'memory-lawns-4': B(860, 960)}
ML6_POINT = B(1150, 1110)          # Memory Lawn 6-A / 6-B share this lawn
EMERALD4_POINT = B(1880, 1060)     # the large lawn east of Rose Lane; Emerald Lawns 4 is its SW corner
UTILITY_POINT = B(1600, 1310)      # strip between Tulip Drive and the south perimeter road

RESERVE_CELL = Bs([(2005, 1100), (2150, 640), (2295, 586), (2348, 683), (2458, 795), (2477, 846), (2582, 995),
                   (2629, 1040), (2700, 1046), (2700, 1100), (2010, 1330)])

# Landmarks shown on the overview (board px -> working px).
LANDMARKS = {
    'lm-admin': ('Admin Office', (ADMIN_BUILDING.centroid.x, ADMIN_BUILDING.centroid.y)),
    'lm-gate': ('Main Gate', (GATE.centroid.x, GATE.centroid.y)),
    'lm-chapel': ('Chapel', (CHAPEL_BUILDING.centroid.x, CHAPEL_BUILDING.centroid.y)),
    'lm-reserve': ('Reserve Area', B(2290, 920)),
}

# Decorative tree bands outside the park (board px).
TREE_BANDS = [
    Bs([(420, 440), (900, 250), (1400, 60)]),
    Bs([(1780, 0), (1960, 250), (2200, 560)]),
    Bs([(2360, 560), (2520, 800), (2690, 990)]),
    Bs([(1300, 1600), (1800, 1430), (2350, 1210)]),
    Bs([(560, 1300), (900, 1200), (1100, 1380)]),
]


def chaikin(pts, n=3):
    if len(pts) < 3:
        return pts
    for _ in range(n):
        out = [pts[0]]
        for a, b in zip(pts, pts[1:]):
            out += [(0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]),
                    (0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1])]
        out.append(pts[-1])
        pts = out
    return pts


# Official sectional pages: P08 = SW (Carnation + ML4 side), P09 = NW (Hydrangea side),
# P10 = NE (Calla Lily side), P11 = SE (Gardenia side).
QUAD_TO_SECTION = {
    'SW': 'eternal-lawns-2-west',
    'NW': 'eternal-lawns-2-east',
    'NE': 'eternal-lawns-3',
    'SE': 'eternal-lawns-4',
}
