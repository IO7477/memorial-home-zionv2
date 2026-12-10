import numpy as np, cv2, collections, json, sys
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from lattice import classify

def legend_panels(im):
    orange = (im[..., 0] > 170) & (im[..., 1] > 80) & (im[..., 1] < 135) & (im[..., 2] < 60)
    lab, _ = ndi.label(orange)
    out = []
    for sl in ndi.find_objects(lab):
        y, x = sl
        if (x.stop - x.start) * (y.stop - y.start) > 60000:
            out.append((x.start - 30, y.start - 30, x.stop + 30, y.stop + 30))
    return out

def page_path(page, hi=False):
    return f'hi/pg-{page:02d}.png' if hi else f'pg-{page:02d}.png'

def glyphs(page, region=None, debug=None, cap=None, hi=False):
    sc = 2 if hi else 1
    src = Image.open(page_path(page, hi)).convert('RGB')
    im = np.array(src).astype(int)[:1920 * sc]
    if region:
        x0, y0, x1, y1 = region
        mask_region = np.zeros(im.shape[:2], bool); mask_region[y0:y1, x0:x1] = True
    else:
        mask_region = np.ones(im.shape[:2], bool)
    for (a, b, c, d) in legend_panels(im) + [(250 * sc, 60 * sc, 1450 * sc, 460 * sc)]:
        mask_region[max(b, 0):d, max(a, 0):c] = False
    gray = im.mean(-1).astype(np.uint8)
    k = np.ones((19 * sc, 19 * sc), np.uint8)
    bg_dark = cv2.morphologyEx(gray, cv2.MORPH_CLOSE, k).astype(int)   # removes thin dark strokes
    bg_light = cv2.morphologyEx(gray, cv2.MORPH_OPEN, k).astype(int)   # removes thin light strokes
    g = gray.astype(int)
    dark = (g < bg_dark - 60) & (im.max(-1) < 130)
    light = (g > bg_light + 45) & (im.min(-1) > 195)
    found = []
    for polarity, m in (('dark', dark), ('light', light)):
        lab, n = ndi.label(m & mask_region)
        for i, sl in enumerate(ndi.find_objects(lab)):
            y, x = sl
            h, w = y.stop - y.start, x.stop - x.start
            if 14 <= h <= 90 * sc and 2 <= w <= 90 * sc:
                found.append(dict(pol=polarity, x0=x.start, y0=y.start, x1=x.stop, y1=y.stop, h=h, w=w,
                                  fill=float((lab[sl] == i + 1).mean())))
    hs = collections.Counter(f['h'] for f in found if f['w'] < f['h'] * 1.3 and f['w'] > f['h'] * 0.2)
    if cap is None:
        # cap height = most common glyph height (smoothed)
        sm = {h: sum(hs.get(h + d, 0) for d in (-1, 0, 1)) for h in hs}
        cap = max(sm, key=sm.get)
    letters = []
    for f in found:
        if not (0.85 * cap <= f['h'] <= 1.18 * cap and 2 <= f['w'] <= 1.25 * cap and (f['w'] >= 0.2 * cap or f['fill'] > 0.6)):
            continue
        # background colour in a ring around the glyph (the lot fill)
        pad = int(cap * 0.35)
        ys = slice(max(f['y0'] - pad, 0), f['y1'] + pad); xs = slice(max(f['x0'] - pad, 0), f['x1'] + pad)
        reg = im[ys, xs].reshape(-1, 3)
        gm = (dark if f['pol'] == 'dark' else light)[ys, xs].reshape(-1)
        reg = reg[~gm]
        reg = reg[(reg.max(1) >= 95)]
        if len(reg) < 20:
            continue
        col = np.median(reg, 0)
        k = classify(tuple(col), float(np.std(reg, 0).mean()))
        if k in (None,):
            continue
        letters.append(dict(kind=k, cx=(f['x0'] + f['x1']) / 2, cy=(f['y0'] + f['y1']) / 2, h=f['h'], w=f['w'],
                            rgb=[int(v) for v in col], box=[f['x0'], f['y0'], f['x1'], f['y1']]))
    if debug:
        ov = src.copy(); d = ImageDraw.Draw(ov)
        colmap = {'typical': (0, 160, 0), 'premium': (255, 120, 0), 'special': (0, 60, 255), 'tree': (0, 220, 220),
                  'highlight': (255, 0, 0), '?': (255, 0, 255)}
        for l in letters:
            x0, y0, x1, y1 = l['box']; d.rectangle([x0 - 4, y0 - 4, x1 + 4, y1 + 4], outline=colmap[l['kind']], width=3)
        ov.crop((0, 0, 3400 * sc, 1920 * sc)).resize((3400, 1920)).save(debug)
    return cap, letters


def rows_and_fill(page, letters, cap, im=None, hi=False):
    """Group letters into rows; fill interior gaps that sit on lot colour or under a label box."""
    if im is None:
        im = np.array(Image.open(page_path(page, hi)).convert('RGB')).astype(int)
    letters = sorted(letters, key=lambda l: l['cy'])
    rows = []
    for l in letters:
        if rows and abs(l['cy'] - np.mean([x['cy'] for x in rows[-1]])) < cap * 0.5:
            rows[-1].append(l)
        else:
            rows.append([l])
    inferred = []
    all_dx = []
    for r in rows:
        r.sort(key=lambda l: l['cx'])
        all_dx += list(np.diff([l['cx'] for l in r]))
    all_dx = np.array(all_dx)
    cand_all = all_dx[(all_dx > cap * 0.6) & (all_dx < cap * 3)]
    hist = collections.Counter(np.round(cand_all).astype(int))
    sm = {v: sum(hist.get(v + d, 0) for d in (-2, -1, 0, 1, 2)) for v in hist}
    sheet_pitch = float(max(sm, key=sm.get)) if sm else None
    for r in rows:
        if len(r) < 2:
            continue
        dx = np.diff([l['cx'] for l in r])
        cand = dx[(dx > cap * 0.6) & (dx < cap * 3)]
        pitch = float(np.median(cand)) if len(cand) >= 12 else sheet_pitch
        if pitch and sheet_pitch and abs(pitch - sheet_pitch) > 0.15 * sheet_pitch:
            pitch = sheet_pitch
        if not pitch:
            continue
        for a, b, d in zip(r, r[1:], dx):
            k = int(round(d / pitch)) - 1
            if k < 1 or k > 8 or abs(d / pitch - round(d / pitch)) > 0.35:
                continue
            for j in range(1, k + 1):
                x = a['cx'] + d * j / (k + 1); y = (a['cy'] + b['cy']) / 2
                patch = im[int(y - cap * 0.4):int(y + cap * 0.4), int(x - pitch * 0.3):int(x + pitch * 0.3)].reshape(-1, 3)
                if len(patch) == 0:
                    continue
                col = np.median(patch, 0)
                kind = classify(tuple(col), float(np.std(patch, 0).mean()))
                white = col.min() > 215
                if kind in ('typical', 'premium', 'special', 'tree', 'highlight'):
                    inferred.append(dict(kind=kind, cx=x, cy=y, inferred='hidden-letter', rgb=[int(v) for v in col]))
                elif white:
                    inferred.append(dict(kind=r[0]['kind'] if a['kind'] == b['kind'] else 'typical', cx=x, cy=y,
                                         inferred='under-label', rgb=[int(v) for v in col]))
                elif col[0] > 200 and col[1] < 170 and col[2] < 170 and col[0] - col[1] > 40:
                    inferred.append(dict(kind='highlight', cx=x, cy=y, inferred='under-label', rgb=[int(v) for v in col]))
    return rows, inferred
