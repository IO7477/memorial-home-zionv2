"""Export one digitized sectional sheet to JSON (blocks + blueprint backdrop outlines).

Usage: python export_sheet.py <page> <out.json>
Reads blk-<page>.pkl (lawn sheets, run2.py) or res-<page>.pkl (fixed layouts, special.py)
and corrections.json, renders outlines from the page image.
"""
import sys, json, pickle, os
import numpy as np, cv2
from PIL import Image
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from letters import legend_panels

KIND_CODE = {'typical': 'r', 'premium': 'p', 'special': 's', 'tree': 't'}
SPECIAL_PAGES = {7, 16, 17}


def load_page(page, hi):
    return np.array(Image.open(f'hi/pg-{page:02d}.png' if hi else f'pg-{page:02d}.png').convert('RGB')).astype(np.int16)


def sold_tier_code(rgb):
    r, g, b = rgb
    if r < 160:
        return 'S'      # maroon: highlight over a special-premium (blue) lot
    if b < 90 and g < 135:
        return 'P'      # deep red over an orange premium lot
    return 'R'          # pink / salmon over a typical lot


def mask_polys(mask, s, ox, oy, header, min_area, eps):
    mask = mask.astype(np.uint8) * 255
    contours, hier = cv2.findContours(mask, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_SIMPLE)
    out = []
    if hier is None:
        return out
    for i, c in enumerate(contours):
        if hier[0][i][3] != -1:
            continue                              # holes are emitted with their parent
        if cv2.contourArea(c) < min_area:
            continue
        rings = [c]
        child = hier[0][i][2]
        while child != -1:
            if cv2.contourArea(contours[child]) >= min_area:
                rings.append(contours[child])
            child = hier[0][child][0]
        poly = []
        for ring in rings:
            ap = cv2.approxPolyDP(ring, eps, True).reshape(-1, 2)
            if len(ap) >= 3:
                poly.append([[round((x - ox) * s, 1), round((y - oy) * s + header, 1)] for x, y in ap])
        if poly:
            out.append(poly)
    return out


def main(page, out_path):
    corr = json.load(open('corrections.json')).get(str(page), {}) if os.path.exists('corrections.json') else {}
    if page in SPECIAL_PAGES:
        r = pickle.load(open(f'res-{page:02d}.pkl', 'rb'))
        hi = r['hi']
        blocks = []
        for b in r['blocks']:
            slots = {L: c['kind'] for L, c in b['slots'].items()}
            rgbs = {L: c['rgb'] for L, c in b['slots'].items()}
            blocks.append(dict(code=b['code'], rect=b['rect'], flip=b['flip'], order='AJ', slots=slots, rgbs=rgbs))
    else:
        r = pickle.load(open(f'blk-{page:02d}.pkl', 'rb'))
        hi = r['hi']
        blocks = [dict(code=b['code'], rect=b['rect'], flip=False, order=b['order'], slots=dict(b['slots']),
                       rgbs=b.get('rgbs', {})) for b in r['blocks'] if b.get('code')]
    im = load_page(page, hi)
    for b in blocks:
        fix = corr.get(b['code'])
        if fix is not None:
            for L in list(b['slots']):
                if L not in fix['slots']:
                    b['slots'].pop(L)
            for L in fix['slots']:
                b['slots'].setdefault(L, fix.get('kind', 'typical'))
            for L, k in fix.get('kinds', {}).items():
                b['slots'][L] = k
    blocks = [b for b in blocks if b['slots']]
    # frame: lots bbox padded, clipped to the drawing area
    xs = [v for b in blocks for v in (b['rect'][0], b['rect'][2])]
    ys = [v for b in blocks for v in (b['rect'][1], b['rect'][3])]
    span = max(max(xs) - min(xs), max(ys) - min(ys))
    pad = span * 0.06
    H_img = 1920 * (2 if hi else 1)
    fx0, fy0 = max(0, min(xs) - pad), max(0, min(ys) - pad)
    fx1, fy1 = min(im.shape[1], max(xs) + pad), min(H_img, max(ys) + pad)
    s = 1000.0 / (fx1 - fx0)
    header = 64.0
    height = round((fy1 - fy0) * s + header + 24, 2)
    crop = im[int(fy0):int(fy1), int(fx0):int(fx1)]
    r_, g_, b_ = crop[..., 0], crop[..., 1], crop[..., 2]
    mx, mn = crop.max(-1), crop.min(-1)
    road = (mx - mn < 34) & (mx > 85) & (mx < 205) & (np.abs(r_ - g_) < 14)
    white = mn > 228
    grass = (g_ > r_ + 15) & (g_ > b_ + 30) & (g_ < 215)
    lots_mask = np.zeros(road.shape, bool)
    for b in blocks:
        x0, y0, x1, y1 = b['rect']
        lots_mask[max(0, int(y0 - fy0)):int(y1 - fy0), max(0, int(x0 - fx0)):int(x1 - fx0)] = True
    for (p0, p1, p2, p3) in legend_panels(im):
        sl = (slice(max(0, int(p1 - fy0)), max(0, int(p3 - fy0))), slice(max(0, int(p0 - fx0)), max(0, int(p2 - fx0))))
        road[sl] = False; white[sl] = False; grass[sl] = False
    k = np.ones((5, 5), np.uint8)
    clean = lambda m: cv2.morphologyEx(cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_OPEN, k), cv2.MORPH_CLOSE, k) > 0
    road, white, grass = clean(road & ~lots_mask), clean(white & ~lots_mask), clean(grass & ~lots_mask)
    px = (fx1 - fx0) / 1000.0
    min_area = (12 * px) ** 2
    eps = 1.2 * px
    out = dict(page=page, scale=s, frame=[fx0, fy0, fx1, fy1], header=header, width=1000, height=height,
               roads=mask_polys(road, s, 0, 0, header, min_area, eps),
               pathwalks=mask_polys(white, s, 0, 0, header, min_area * 0.5, eps),
               grass=mask_polys(grass, s, 0, 0, header, min_area * 2, eps * 1.5),
               blocks=[])
    for b in blocks:
        x0, y0, x1, y1 = b['rect']
        P = lambda x, y: [round((x - fx0) * s, 2), round((y - fy0) * s + header, 2)]
        tl, tr, br, bl = P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)
        if b['flip']:
            corners = [br, bl, tl, tr]           # letters run right-to-left, bottom-up (rotated 180 deg)
        elif b['order'] == 'KT':
            corners = [bl, br, tr, tl]           # A-J row printed below the K-T row
        else:
            corners = [tl, tr, br, bl]
        letters = ''.join(sorted(b['slots']))
        kinds = ''
        for L in letters:
            kk = b['slots'][L]
            if kk == 'highlight':
                kinds += sold_tier_code(b['rgbs'].get(L, (200, 140, 120)))
            else:
                kinds += KIND_CODE.get(kk, 'r')
        out['blocks'].append(dict(code=b['code'], corners=corners, slots=letters, kinds=kinds))
    out['blocks'].sort(key=lambda b: b['code'])
    json.dump(out, open(out_path, 'w'))
    print(page, len(out['blocks']), 'blocks', sum(len(b['slots']) for b in out['blocks']), 'lots',
          'roads', len(out['roads']), 'paths', len(out['pathwalks']), 'grass', len(out['grass']), 'h', height)


if __name__ == '__main__':
    main(int(sys.argv[1]), sys.argv[2])
