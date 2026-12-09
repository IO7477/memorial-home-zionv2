"""Mt. Zion Memorial Park (Rosales) Level 1 site plan geometry.

All coordinates are traced in PHOTO pixel space (2048x1535 photo of the official
park board), cross-checked against the sectional map PDF topology. They are then
transformed into the 1000x800 SVG space used by the app.
"""
from shapely.geometry import Polygon

# ---------------------------------------------------------------- roundabout (Orchids Road)
CIRCLE_C = (850, 814)
CIRCLE_R = 148          # road centerline radius
CIRCLE_W = 28
HUB = (848, 818)
SPOKES = {  # end points on the inner edge of the roundabout
    'W': (712, 791),
    'N': (878, 688),
    'E': (990, 842),
    'S': (826, 952),
}
SPOKE_W = 6

# ---------------------------------------------------------------- parcels
PROPERTY_LINE = [(356, 616), (1222, 258)]

GROUND = Polygon([
    (226, 668), (298, 640), (356, 616), (1222, 258), (1240, 262),
    (1600, 742), (1655, 698), (1702, 724), (1792, 812), (1840, 902), (1880, 985), (1922, 1030),
    (1712, 1112), (1505, 1194), (1255, 1248), (1056, 1326), (896, 1398), (858, 1398),
    (828, 1300), (790, 1236), (742, 1176), (688, 1124), (648, 1082), (505, 1126), (432, 1160),
    (296, 790), (230, 790),
])

ADMIN_PAD = Polygon([(228, 668), (300, 640), (320, 712), (252, 738)])
CHAPEL_PAD = Polygon([(287, 793), (358, 775), (497, 1100), (431, 1132)])

# Section id -> generous cell polygon; final shape = cell ∩ ground − roads − pads
SECTION_CELLS = {
    'memory-lawns-1': [(352, 600), (482, 552), (560, 760), (440, 750), (370, 760), (364, 700)],
    'memory-lawns-5': [(476, 556), (700, 470), (800, 700), (720, 820), (548, 760)],
    'plaza-of-hope-1': [(672, 470), (906, 380), (910, 470), (676, 540)],
    'gentle-acres-lawns-1': [(680, 520), (912, 400), (1010, 730), (900, 700), (780, 700)],
    'memory-lawns-2': [(340, 750), (556, 740), (606, 910), (434, 972), (380, 870)],
    'memory-lawns-4': [(544, 750), (712, 780), (780, 960), (652, 1060), (600, 910)],
    'estate-of-peace-1': [(812, 1216), (998, 1160), (1012, 1240), (826, 1310)],
    'plaza-of-dignity-1': [(988, 1126), (1326, 1036), (1344, 1104), (1002, 1236)],
}

RESERVE_CELL = [(1520, 870), (1580, 750), (1655, 698), (1702, 724), (1792, 812), (1840, 902), (1880, 985),
                (1922, 1030), (1712, 1112), (1505, 1194), (1440, 1180), (1450, 1040)]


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
