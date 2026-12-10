import sys, json, collections
from PIL import Image, ImageDraw
import numpy as np
from scipy import ndimage as ndi

def load(page, top=0, bottom=1920, left=0, right=3400):
    src = Image.open(f'pg-{page:02d}.png').convert('RGB').crop((left, top, right, bottom))
    return src, np.array(src).astype(int)

def line_mask(im):
    import cv2
    gray = im.mean(-1).astype(np.uint8)
    bg = cv2.medianBlur(gray, 15).astype(int)
    return (im.max(-1) < 95) | (gray.astype(int) < bg - 28)

def good_cells(im, lo=0.55, hi=1.6):
    dark = line_mask(im)
    lab, n = ndi.label(~dark)
    objs = ndi.find_objects(lab)
    sizes = ndi.sum(np.ones_like(lab), lab, range(1, n + 1))
    boxes = []
    for sl, s in zip(objs, sizes):
        y, x = sl
        w, h = x.stop - x.start, y.stop - y.start
        if 200 < s and h > w * 1.4 and s > 0.8 * w * h:   # tall, solid rectangles = lot cells
            boxes.append((x.start, y.start, x.stop, y.stop, s))
    if not boxes:
        return []
    med = np.median([b[4] for b in boxes])
    return [b for b in boxes if lo * med < b[4] < hi * med]

def lattice(boxes):
    ws = [b[2] - b[0] for b in boxes]; hs = [b[3] - b[1] for b in boxes]
    # pitch = median distance between neighbouring left edges
    xs = sorted(set(b[0] for b in boxes)); ys = sorted(set(b[1] for b in boxes))
    def pitch(vals, guess):
        d = np.diff(sorted(vals)); d = d[(d > guess * 0.7) & (d < guess * 1.3)]
        return float(np.median(d)) if len(d) else guess
    px = pitch(xs, np.median(ws) + 3); py = pitch(ys, np.median(hs) + 3)
    # phase: circular mean of left/top edges modulo pitch
    def phase(vals, p):
        a = np.array(vals) / p * 2 * np.pi
        return (np.angle(np.mean(np.exp(1j * a))) / (2 * np.pi) * p) % p
    ox, oy = phase([b[0] for b in boxes], px), phase([b[1] for b in boxes], py)
    # refine by least squares: edge = origin + index * pitch
    def refine(edges, p, o):
        idx = np.round((np.array(edges) - o) / p)
        A = np.vstack([np.ones_like(idx), idx]).T
        (o2, p2), *_ = np.linalg.lstsq(A, np.array(edges, float), rcond=None)
        return p2, o2
    px, ox = refine([b[0] for b in boxes], px, ox)
    py, oy = refine([b[1] for b in boxes], py, oy)
    return px, py, ox, oy

def cell_color(im, x0, y0, x1, y1):
    pad_x, pad_y = (x1 - x0) * 0.15, (y1 - y0) * 0.12
    reg = im[int(y0 + pad_y):int(y1 - pad_y), int(x0 + pad_x):int(x1 - pad_x)].reshape(-1, 3)
    if len(reg) == 0:
        return None
    keep = reg[(reg.max(1) >= 95) & ~((reg.min(1) > 215))]   # drop lines/letters and white label boxes
    if len(keep) < len(reg) * 0.15:
        return None
    return np.median(keep, 0), float(np.std(keep, 0).mean())

def classify(col, std):
    r, g, b = col
    mx, mn = max(col), min(col)
    if mx - mn < 34 and 85 < mx < 205 and abs(r - g) < 14:
        return None                       # road grey / grey edge
    if g > 215 and g - r > 25:
        return None                       # lime page background (light-yellow lots have g ~ r)
    if mn > 215:
        return None                       # white pathwalk / label
    if b > r + 10 and b > g - 30:
        return 'special'                  # blue
    if g > r + 15 and g > b + 30:
        return 'tree' if std < 14 else None   # flat green = lot with tree; textured = grass
    if r > 185 and g < 155 and b >= 78 and r - g > 60:
        return 'highlight'                # salmon / pink = red overlay on a light lot
    if r > 150 and g < 125 and r - g > 55:
        return 'highlight'                # red overlay
    if r < 160 and g < 110 and r > g:
        return 'highlight'                # maroon = red overlay on blue/khaki
    if r > 165 and 115 <= g < 165 and b < 110:
        return 'premium'                  # orange
    if r > 200 and 165 <= g < 215 and b < 95 and r - g > 20:
        return 'premium'                  # light orange (Memory Lawn 3 / 6 palette)
    if r > 200 and g > 185 and b < 200 and r - b > 45:
        return 'typical'                  # light yellow
    if r > 185 and 115 <= g < 175 and 95 <= b < 155 and r - g > 45:
        return 'highlight'                # pink = red overlay on light yellow
    if r > 160 and g >= 150 and b < 160:
        return 'typical'                  # khaki
    if r > 120 and g > 120 and b < 100 and abs(r - g) < 40:
        return 'typical'                  # darker olive-khaki
    return '?'

def scan(page, crop=(0, 0, 3400, 1920), margin=(3, 2), debug=None):
    left, top, right, bottom = crop
    src, im = load(page, top, bottom, left, right)
    boxes = good_cells(im)
    px, py, ox, oy = lattice(boxes)
    x0 = min(b[0] for b in boxes) - margin[0] * px; x1 = max(b[2] for b in boxes) + margin[0] * px
    y0 = min(b[1] for b in boxes) - margin[1] * py; y1 = max(b[3] for b in boxes) + margin[1] * py
    c0 = int((x0 - ox) // px); c1 = int((x1 - ox) // px) + 1
    r0 = int((y0 - oy) // py); r1 = int((y1 - oy) // py) + 1
    cells = []
    for r in range(r0, r1):
        for c in range(c0, c1):
            X0 = ox + c * px; Y0 = oy + r * py
            if X0 < 0 or Y0 < 0 or X0 + px > im.shape[1] or Y0 + py > im.shape[0]:
                continue
            cc = cell_color(im, X0, Y0, X0 + px, Y0 + py)
            if cc is None:
                continue
            k = classify(tuple(cc[0]), cc[1])
            if k:
                cells.append(dict(r=r, c=c, kind=k, rgb=[int(v) for v in cc[0]], std=round(cc[1], 1),
                                  box=[X0 + left, Y0 + top, X0 + px + left, Y0 + py + top]))
    # keep lot clusters only: 4-connected groups on the lattice that are not mostly flat green (= grass)
    pos = {(c['r'], c['c']): c for c in cells}
    seen, keep = set(), []
    for k in pos:
        if k in seen:
            continue
        comp, stack = [], [k]
        seen.add(k)
        while stack:
            cur = stack.pop(); comp.append(cur)
            for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nb = (cur[0] + dr, cur[1] + dc)
                if nb in pos and nb not in seen:
                    seen.add(nb); stack.append(nb)
        trees = sum(pos[k2]['kind'] == 'tree' for k2 in comp)
        if len(comp) >= 4 and trees <= len(comp) * 0.5:
            keep += [pos[k2] for k2 in comp]
    cells = keep
    # legend panels (solid orange boxes) and the white 'SOLD' tag are not lots
    orange = (im[..., 0] > 170) & (im[..., 1] > 80) & (im[..., 1] < 135) & (im[..., 2] < 60)
    olab, on = ndi.label(orange)
    panels = []
    for sl in ndi.find_objects(olab):
        y, x = sl
        if (x.stop - x.start) * (y.stop - y.start) > 60000:
            panels.append((x.start - 40 + left, y.start - 40 + top, x.stop + 120 + left, y.stop + 60 + top))
    def in_panel(b):
        cx_, cy_ = (b[0] + b[2]) / 2, (b[1] + b[3]) / 2
        return any(p[0] <= cx_ <= p[2] and p[1] <= cy_ <= p[3] for p in panels)
    cells = [c for c in cells if not in_panel(c['box'])]
    # a full lattice row/column of 'tree' cells is a grass verge, not lots with trees
    for key in ('r', 'c'):
        groups = {}
        for c in cells:
            groups.setdefault(c[key], []).append(c)
        bad = {k for k, g in groups.items() if len(g) >= 4 and sum(x['kind'] == 'tree' for x in g) > 0.8 * len(g)}
        cells = [c for c in cells if c[key] not in bad]
    if debug:
        ov = Image.open(f'pg-{page:02d}.png').convert('RGB')
        d = ImageDraw.Draw(ov)
        colmap = {'typical': (0, 200, 0), 'premium': (255, 140, 0), 'special': (0, 90, 255), 'tree': (0, 255, 255),
                  'highlight': (255, 0, 0), '?': (255, 0, 255)}
        for cell in cells:
            x0_, y0_, x1_, y1_ = cell['box']
            d.rectangle([x0_ + 3, y0_ + 3, x1_ - 3, y1_ - 3], outline=colmap[cell['kind']], width=4)
        ov.crop((left, top, right, bottom)).save(debug)
    return dict(pitch=[round(px, 2), round(py, 2)], cells=cells)

def find_labels(page, crop=(0, 0, 3400, 1920), ocr=True):
    import subprocess
    left, top, right, bottom = crop
    src, im = load(page, top, bottom, left, right)
    whiteish = (im.min(-1) > 200)
    closed = ndi.binary_closing(whiteish, structure=np.ones((11, 11)))
    lab, n = ndi.label(closed)
    objs = ndi.find_objects(lab)
    labels = []
    for i, sl in enumerate(objs):
        y, x = sl; w = x.stop - x.start; h = y.stop - y.start
        if 70 < w < 320 and 22 < h < 80 and w > h * 2.2:
            fill = (lab[sl] == i + 1).mean()
            if fill > 0.85:
                # must be framed by a dark border just outside
                ring = im[max(y.start - 4, 0):y.stop + 4, max(x.start - 4, 0):x.stop + 4]
                if (ring.max(-1) < 90).mean() > 0.08:
                    labels.append((x.start, y.start, x.stop, y.stop))
    out = []
    for (x0, y0, x1, y1) in labels:
        text = ''
        if ocr:
            c = src.crop((x0, y0, x1, y1)).convert('L')
            c = c.point(lambda v: 0 if v < 200 else 255).resize(((x1 - x0) * 3, (y1 - y0) * 3))
            c.save('/tmp/_lab.png')
            text = subprocess.run(['tesseract', '/tmp/_lab.png', '-', '--psm', '7', '-c',
                                   'tessedit_char_whitelist=LOPE0123456789 '], capture_output=True, text=True).stdout.strip()
        out.append(dict(box=[x0 + left, y0 + top, x1 + left, y1 + top], text=text))
    return out
