"""Extract lot blocks from a March 2026 sectional sheet."""
import sys, json, collections, subprocess, re, os
import numpy as np, cv2
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from lattice import good_cells, lattice, classify, line_mask
from letters import glyphs, legend_panels

def page_img(page, hi):
    return np.array(Image.open(f'hi/pg-{page:02d}.png' if hi else f'pg-{page:02d}.png').convert('RGB')).astype(int)

def hline_rows(im, cell_h, px, y_off=0):
    """Lot rows = bands between long horizontal grid lines."""
    L = line_mask(im) | ((im.max(-1) < 115) & (im[..., 1] - im[..., 0] < 30))   # olive grid lines incl. junctions, not grass
    Lh = ndi.binary_opening(L, structure=np.ones((1, int(px * 5))))
    prof = Lh.sum(1)
    ys = np.where(prof > px * 5)[0]
    lines = []
    for y in ys:
        if lines and y - lines[-1][-1] <= 3: lines[-1].append(y)
        else: lines.append([y])
    lines = [float(np.mean(l)) for l in lines]
    merged = []
    for y in lines:                                   # double lines at block edges
        if merged and y - merged[-1] < px * 0.6: merged[-1] = (merged[-1] + y) / 2
        else: merged.append(y)
    lines = merged
    allg = np.array([b_ - a_ for a_, b_ in zip(lines, lines[1:])])
    cand = allg[(allg > px * 1.4) & (allg < px * 4.5)]
    if not len(cand):
        return []
    hist = collections.Counter(np.round(cand / 4).astype(int))
    pk = max(hist, key=lambda v: hist[v] + hist.get(v - 1, 0) + hist.get(v + 1, 0)) * 4
    pitch = float(np.median(cand[np.abs(cand - pk) < pk * 0.2]))
    rows = []
    for a_, b_ in zip(lines, lines[1:]):
        n = int(round((b_ - a_) / pitch))
        if 1 <= n <= 3 and abs((b_ - a_) / pitch - n) < 0.2:
            step = (b_ - a_) / n
            rows += [a_ + step * (k + 0.5) for k in range(n)]      # a faint line in between was missed
    # one row beyond the outermost lines (edge rows bounded by road, not a drawn line)
    if rows:
        for e in (rows[0] - pitch, rows[-1] + pitch):
            if pitch / 2 < e < im.shape[0] - pitch / 2:
                rows.append(e)
    return [r + y_off for r in sorted(rows)]

def grid(page, hi=False, region=None):
    sc = 2 if hi else 1
    im = page_img(page, hi)[:1920 * sc]
    sub = im
    ox_, oy_ = 0, 0
    if region:
        x0, y0, x1, y1 = [v * sc for v in region]
        sub = im[y0:y1, x0:x1]; ox_, oy_ = x0, y0
    boxes = good_cells(sub)
    px, py, ox, oy = lattice(boxes)
    if os.environ.get('MHZ_PX'):
        px = float(os.environ['MHZ_PX'])            # measured cell width for dense sheets
    ox += ox_; oy += oy_
    cap, L = glyphs(page, hi=hi, region=[v * sc for v in region] if region else None)
    # row centres from glyph rows
    ys = sorted(l['cy'] for l in L)
    rows = []
    for y in ys:
        if rows and y - rows[-1][-1] < cap * 0.6: rows[-1].append(y)
        else: rows.append([y])
    rows = hline_rows(sub if region else im, float(np.median([b[3] - b[1] for b in boxes])), px, oy_)
    rows = [(y, 999) for y in rows]
    if rows:
        med = np.median([n for _, n in rows])
        rows = [(y, n) for y, n in rows if n >= max(3, 0.12 * med)]
        # rows closer than 0.7 cell height: keep the fuller one (the other is label text)
        boxes_h = np.median([b[3] - b[1] for b in good_cells(im if not region else sub)]) if True else 0
        changed = True
        while changed:
            changed = False
            for i in range(len(rows) - 1):
                if rows[i + 1][0] - rows[i][0] < boxes_h * 0.7:
                    drop = i if rows[i][1] < rows[i + 1][1] else i + 1
                    rows.pop(drop); changed = True; break
    rows = [y for y, _ in rows]
    cell_h = float(np.median([b[3] - b[1] for b in boxes]))
    return dict(im=im, px=px, py=py, ox=ox, oy=oy, cap=cap, letters=L, rows=rows, cell_h=cell_h, sc=sc)

def cells(g):
    from rowcells import row_cells
    L = line_mask(g['im'])
    out = []
    for ri, ry in enumerate(g['rows']):
        for c in row_cells(g['im'], L, ry, g['cell_h'], g['px']):
            c['row'] = ri; c['col'] = c['i']
            out.append(c)
    return out

def ocr_row(im, ry, half, x0=0, x1=None, scale=2):
    """OCR one row strip; returns [(letter, cx)] in page pixel coords."""
    x1 = x1 or im.shape[1]
    y0, y1 = int(ry - half), int(ry + half)
    strip = im[y0:y1, x0:x1].astype(np.uint8)
    gray = strip.mean(-1)
    # letters are dark on light cells or light on dark cells: binarise per pixel against a local background
    k = np.ones((int(half * 1.2) | 1, int(half * 1.2) | 1), np.uint8)
    g8 = gray.astype(np.uint8)
    bgc = cv2.morphologyEx(g8, cv2.MORPH_CLOSE, k).astype(int)
    bgo = cv2.morphologyEx(g8, cv2.MORPH_OPEN, k).astype(int)
    ink = ((gray < bgc - 50) & (strip.max(-1) < 140)) | ((gray > bgo + 40) & (strip.min(-1) > 190))
    # drop long lines (grid)
    ink = ink & ~ndi.binary_opening(ink, structure=np.ones((int(half * 1.4), 1)))
    ink = ink & ~ndi.binary_opening(ink, structure=np.ones((1, int(half * 1.6))))
    img = Image.fromarray(np.where(ink, 0, 255).astype(np.uint8))
    img = img.resize((img.width * scale, img.height * scale), Image.LANCZOS)
    path = '/tmp/_row.png'; img.save(path)
    r = subprocess.run(['tesseract', path, '-', '--psm', '7', '-c', 'tessedit_char_whitelist=ABCDEFGHIJKLMNOPQRST',
                        '-c', 'hocr_char_boxes=1', 'hocr'], capture_output=True, text=True).stdout
    out = []
    for m in re.finditer(r"<span class='ocrx_cinfo' title='x_bboxes (\d+) (\d+) (\d+) (\d+);[^']*'>([^<]+)</span>", r):
        a, b, c, d, ch = int(m.group(1)), int(m.group(2)), int(m.group(3)), int(m.group(4)), m.group(5)
        if len(ch) == 1 and 'A' <= ch <= 'T':
            out.append((ch, x0 + (a + c) / 2 / scale, (d - b) / scale))
    return out

def cell_ink(im, box, pad_x=0.14, pad_y=0.08):
    x0, y0, x1, y1 = box
    w, h = x1 - x0, y1 - y0
    c = im[int(y0 + h * pad_y):int(y1 - h * pad_y), int(x0 + w * pad_x):int(x1 - w * pad_x)]
    if c.size == 0:
        return None
    gray = c.mean(-1)
    reg = c.reshape(-1, 3)
    bgv = np.median(gray)
    dark = (gray < bgv - 55) & (c.max(-1) < 150)
    light = (gray > bgv + 40) & (c.min(-1) > 185)
    ink = dark if dark.sum() >= light.sum() else light
    lab, n = ndi.label(ink)
    if n == 0:
        return None
    sizes = ndi.sum(np.ones_like(lab), lab, range(1, n + 1))
    keep = np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s >= max(6, sizes.max() * 0.15)])
    # drop components touching the left/right edge (grid lines)
    for i in range(1, n + 1):
        ys, xs = np.where(lab == i)
        if len(xs) and (xs.min() == 0 or xs.max() == ink.shape[1] - 1) and (ys.max() - ys.min()) > ink.shape[0] * 0.8:
            keep[lab == i] = False
    if keep.sum() < 8:
        return None
    return keep

def ocr_cells(im, boxes, workers=8):
    import concurrent.futures as cf, tempfile
    tmp = tempfile.mkdtemp()
    jobs = []
    for i, b in enumerate(boxes):
        ink = cell_ink(im, b)
        if ink is None:
            jobs.append(None); continue
        ys, xs = np.where(ink)
        crop = ink[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
        h = crop.shape[0]
        sc = max(1, int(round(60 / max(h, 1))))
        img = Image.fromarray(np.where(crop, 0, 255).astype(np.uint8)).resize((crop.shape[1] * sc, crop.shape[0] * sc), Image.NEAREST)
        canvas = Image.new('L', (img.width + 40, img.height + 40), 255); canvas.paste(img, (20, 20))
        p = f'{tmp}/{i}.png'; canvas.save(p); jobs.append(p)
    def run(p):
        if p is None: return ''
        r = subprocess.run(['tesseract', p, '-', '--psm', '10', '-c', 'tessedit_char_whitelist=ABCDEFGHIJKLMNOPQRST'],
                           capture_output=True, text=True).stdout.strip()
        return r[:1] if r else ''
    with cf.ThreadPoolExecutor(workers) as ex:
        return list(ex.map(run, jobs))

LOT_KINDS = ('typical', 'premium', 'special', 'tree', 'highlight')
TOP, BOT = 'ABCDEFGHIJ', 'KLMNOPQRST'

def read_labels(page, hi, workers=8):
    from lattice import find_labels
    sc = 2 if hi else 1
    labs = find_labels(page, ocr=False)
    im = page_img(page, False)
    import concurrent.futures as cf
    def run(i_l):
        i, l = i_l
        x0, y0, x1, y1 = l['box']
        c = Image.fromarray(im[y0:y1, x0:x1].astype(np.uint8)).convert('L')
        c = c.point(lambda v: 0 if v < 205 else 255).resize(((x1 - x0) * 4, (y1 - y0) * 4), Image.LANCZOS)
        canvas = Image.new('L', (c.width + 40, c.height + 40), 255); canvas.paste(c, (20, 20))
        p = f'/tmp/_lab{i}.png'; canvas.save(p)
        t = subprocess.run(['tesseract', p, '-', '--psm', '7', '-c', 'tessedit_char_whitelist=LOPE0123456789'],
                           capture_output=True, text=True).stdout.strip()
        return t
    with cf.ThreadPoolExecutor(workers) as ex:
        texts = list(ex.map(run, enumerate(labs)))
    out = []
    for l, t in zip(labs, texts):
        digits = re.sub(r'[^0-9]', '', t.replace('O', '0').replace('o', '0'))
        out.append(dict(box=[v * sc for v in l['box']], text=t, num=int(digits[-4:]) if digits else None,
                        cx=(l['box'][0] + l['box'][2]) / 2 * sc, cy=(l['box'][1] + l['box'][3]) / 2 * sc))
    return out

def extract(page, hi=False, region=None, debug=None):
    g = grid(page, hi, region)
    im = g['im']; sc = g['sc']
    panels = legend_panels(im) + [(250 * sc, 60 * sc, 1450 * sc, 460 * sc)]
    cs = [c for c in cells(g) if not any(p[0] <= (c['box'][0] + c['box'][2]) / 2 <= p[2] and
                                          p[1] <= (c['box'][1] + c['box'][3]) / 2 <= p[3] for p in panels)]
    if region:
        x0, y0, x1, y1 = [v * sc for v in region]
        cs = [c for c in cs if x0 <= (c['box'][0] + c['box'][2]) / 2 <= x1 and y0 <= (c['box'][1] + c['box'][3]) / 2 <= y1]
    # keep runs: lot cells plus label cells sandwiched between lot cells in the same row
    byrow = collections.defaultdict(dict)
    for c in cs: byrow[c['row']][c['col']] = c
    lots = []
    for r, row in byrow.items():
        cols = sorted(row)
        lotcols = [c for c in cols if row[c]['kind'] in LOT_KINDS]
        if len(lotcols) < 2: continue
        for c in cols:
            k = row[c]['kind']
            if k in LOT_KINDS:
                lots.append(row[c])
            elif k in ('label', '?'):
                left = [x for x in lotcols if x < c]; right = [x for x in lotcols if x > c]
                if left and right and c - max(left) <= 5 and min(right) - c <= 5:
                    row[c]['under_label'] = True; lots.append(row[c])
    # drop isolated cells (no lot neighbour left/right/up/down)
    pos = {(c['row'], c['col']) for c in lots}
    lots = [c for c in lots if any((c['row'] + dr, c['col'] + dc) in pos for dr, dc in ((0, 1), (0, -1), (1, 0), (-1, 0)))]
    # drop connected groups that are (almost) all green: grass, not lots with trees
    pos = {(c['row'], c['col']): c for c in lots}
    seen, keep = set(), []
    for k in pos:
        if k in seen: continue
        comp, stack = [], [k]; seen.add(k)
        while stack:
            cur = stack.pop(); comp.append(cur)
            for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nb = (cur[0] + dr, cur[1] + dc)
                if nb in pos and nb not in seen: seen.add(nb); stack.append(nb)
        if sum(pos[x]['kind'] == 'tree' for x in comp) <= 0.6 * len(comp) and len(comp) >= 3:
            keep += [pos[x] for x in comp]
    lots = keep
    # grow rows outwards: edge lots bounded by road/pathwalk have no drawn outer line
    from rowcells import classify_cell
    byrow2 = collections.defaultdict(list)
    for c in lots: byrow2[c['row']].append(c)
    have = {(c['row'], c['col']) for c in lots}
    for r, rc in byrow2.items():
        rc.sort(key=lambda c: c['col'])
        for edge, step in ((rc[0], -1), (rc[-1], 1)):
            x0, y0, x1, y1 = edge['box']; w = x1 - x0; col = edge['col']
            for n in range(1, 4):
                nx0 = x0 + step * n * w
                reg = im[int(y0 + (y1 - y0) * 0.25):int(y1 - (y1 - y0) * 0.25), int(nx0 + w * 0.3):int(nx0 + w * 0.7)].reshape(-1, 3)
                if len(reg) < 10: break
                colr = np.median(reg, 0)
                k = classify_cell(colr, 0)
                if k not in LOT_KINDS or (col + step * n) in [cc['col'] for cc in rc] or (r, col + step * n) in have:
                    break
                new_c = dict(row=r, col=col + step * n, kind=k, rgb=[int(v) for v in colr], box=[nx0, y0, nx0 + w, y1], grown=True)
                lots.append(new_c); have.add((r, col + step * n))
    letters = ocr_cells(im, [c['box'] for c in lots])
    for c, l in zip(lots, letters): c['letter'] = l
    # row type + phase by vote
    rows = collections.defaultdict(list)
    for c in lots: rows[c['row']].append(c)
    rowinfo = {}
    for r, rc in rows.items():
        votes = collections.Counter()
        for c in rc:
            L = c.get('letter') or ''
            if L in TOP: votes[('top', (c['col'] - TOP.index(L)) % 10)] += 1
            elif L in BOT: votes[('bot', (c['col'] - BOT.index(L)) % 10)] += 1
        if votes:
            (typ, ph), n = votes.most_common(1)[0]
            rowinfo[r] = dict(type=typ, phase=ph, support=n, total=sum(votes.values()))
    return dict(g=g, lots=lots, rowinfo=rowinfo)

def assemble(res, page, hi=False, labels=None, order='AJ'):
    g = res['g']; lots = res['lots']
    nrows = len(g['rows']); ys = g['rows']
    if not any('letter2' in c for c in lots):
        cluster_letters(g['im'], lots)
    byrow = collections.defaultdict(list)
    for c in lots: byrow[c['row']].append(c)
    info = {}
    votes = {}
    for r, rc in byrow.items():
        v = collections.Counter()
        for c in rc:
            L = c.get('letter2') or ''
            if L in TOP: v[('top', (c['col'] - TOP.index(L)) % 10)] += 1
            elif L in BOT: v[('bot', (c['col'] - BOT.index(L)) % 10)] += 1
        votes[r] = v
        mc = v.most_common(2)
        if mc and mc[0][1] >= 4 and (len(mc) < 2 or mc[0][1] >= 2 * mc[1][1]):
            info[r] = dict(type=mc[0][0][0], phase=mc[0][0][1], support=mc[0][1], total=sum(v.values()))
    strong = dict(info)
    if not strong:
        raise ValueError('no confident rows')
    lotrows = sorted(byrow)
    for r in lotrows:
        if r in strong: continue
        s_ = min(strong, key=lambda x: abs(x - r))
        starts = [c['box'][0] for c in byrow[s_] if (c['col'] - strong[s_]['phase']) % 10 == 0]
        best = None
        for ph in range(10):
            xs = [c['box'][0] for c in byrow[r] if (c['col'] - ph) % 10 == 0]
            if not xs or not starts: continue
            d = np.mean([min(abs(x - st) for st in starts) for x in xs])
            if best is None or d < best[0]: best = (d, ph)
        ph = best[1] if best else strong[s_]['phase']
        t = strong[s_]['type']
        if (lotrows.index(r) - lotrows.index(s_)) % 2: t = 'bot' if t == 'top' else 'top'
        info[r] = dict(type=t, phase=ph, support=0, total=sum(votes[r].values()), inferred=True)
    # block borders align vertically: re-derive every row's phase from the border x's of confident rows
    starts = []
    for r_, i_ in strong.items():
        starts += [c['box'][0] for c in byrow[r_] if (c['col'] - i_['phase']) % 10 == 0]
    if len(starts) >= 3:
        for r in lotrows:
            best = None
            for ph in range(10):
                xs = [c['box'][0] for c in byrow[r] if (c['col'] - ph) % 10 == 0]
                if not xs: continue
                d = np.median([min(abs(x - st) for st in starts) for x in xs])
                if best is None or d < best[0]: best = (d, ph)
            if best and best[1] != info[r]['phase']:
                info[r]['phase_vote'] = info[r]['phase']; info[r]['phase'] = best[1]
    model = {}
    for r, rc in byrow.items():
        i = np.array([c['col'] for c in rc], float); x = np.array([c['box'][0] for c in rc], float)
        b1, b0 = (np.polyfit(i, x, 1) if len(i) >= 2 and np.ptp(i) > 0 else (g['px'], x[0] - i[0] * g['px']))
        model[r] = (b0, b1)
    for r in range(nrows):
        info.setdefault(r, dict(type='none', phase=0, support=0, total=0))
    # geometric pairing: when row gaps are bimodal (tight within a block, wide between blocks),
    # the pair order comes from the sheet layout, not from letter votes
    lr = [r for r in lotrows]
    gaps = [(ys[b_] - ys[a_], a_, b_) for a_, b_ in zip(lr, lr[1:])]
    if len(gaps) >= 3:
        gv = np.array([gp for gp, _, _ in gaps])
        small = np.percentile(gv, 25)
        tight = [(a_, b_) for gp, a_, b_ in gaps if gp < small * 1.3]
        wide = [gp for gp in gv if gp >= small * 1.3 and gp < small * 3]
        if tight and len(wide) >= 2:
            up_t, lo_t = ('top', 'bot') if order == 'AJ' else ('bot', 'top')
            paired = set()
            for a_, b_ in tight:
                if a_ in paired or b_ in paired: continue
                info[a_]['type'] = up_t; info[b_]['type'] = lo_t; paired |= {a_, b_}
            res['geometric_pairs'] = len(paired) // 2
    pair_gaps = [ys[r + 1] - ys[r] for r in range(nrows - 1) if info[r]['type'] == 'top' and info[r + 1]['type'] == 'bot']
    pitch_y = float(np.median(pair_gaps)) if pair_gaps else g['cell_h']
    # local phase per cell: letter votes within +-6 cells (absorbs a single index slip mid-row)
    for r, rc in byrow.items():
        letters_ = TOP if info[r]['type'] == 'top' else BOT
        for c in rc:
            v = collections.Counter()
            for o in rc:
                if abs(o['col'] - c['col']) <= 6:
                    L = o.get('letter2') or ''
                    if L in letters_: v[(o['col'] - letters_.index(L)) % 10] += 1
            mc = v.most_common(1)
            c['ph'] = mc[0][0] if mc and mc[0][1] >= 3 else info[r]['phase']
    rowblocks = {}
    for r, rc in byrow.items():
        ph = info[r]['phase']; letters = TOP if info[r]['type'] == 'top' else BOT
        for c in rc:
            c['_k'], c['_j'] = (c['col'] - ph) // 10, (c['col'] - ph) % 10
        for c in rc:
            k = c['_k']; j = c['_j']
            blk = rowblocks.setdefault((r, k), dict(row=r, k=k, slots={}, x0=None, x1=None))
            blk['slots'][letters[j]] = c
            w = c['box'][2] - c['box'][0]
            x0c, x1c = c['box'][0] - j * w, c['box'][2] + (9 - j) * w
            blk.setdefault('_x0', []).append(x0c); blk.setdefault('_x1', []).append(x1c)
    for blk in rowblocks.values():
        blk['x0'] = float(np.median(blk['_x0'])); blk['x1'] = float(np.median(blk['_x1']))
    blocks = []
    used = set()
    for (r, k), tb in sorted(rowblocks.items()):
        if (r, k) in used or info[r]['type'] != 'top': continue
        match = None
        if r + 1 < nrows and info[r + 1]['type'] == 'bot' and ys[r + 1] - ys[r] < pitch_y * 1.4:
            cands = [(abs((bb['x0'] + bb['x1']) / 2 - (tb['x0'] + tb['x1']) / 2), key) for key, bb in rowblocks.items() if key[0] == r + 1]
            if cands:
                dmin, key = min(cands)
                if dmin < (tb['x1'] - tb['x0']) * 0.3: match = key
        used.add((r, k))
        slots = dict(tb['slots']); rb = None
        if match:
            used.add(match); slots.update(rowblocks[match]['slots']); rb = r + 1
        blocks.append(dict(rt=r, rb=rb, x0=tb['x0'], x1=tb['x1'], slots=slots))
    for (r, k), bb in sorted(rowblocks.items()):
        if (r, k) in used: continue
        blocks.append(dict(rt=None, rb=r, x0=bb['x0'], x1=bb['x1'], slots=dict(bb['slots'])))
    for b in blocks:
        yt = ys[b['rt']] if b['rt'] is not None else ys[b['rb']] - pitch_y
        yb = ys[b['rb']] if b['rb'] is not None else ys[b['rt']] + pitch_y
        b['rect'] = [b['x0'], yt - pitch_y / 2, b['x1'], yb + pitch_y / 2]
        b['label_nums'] = []
    for l in labels or []:
        if l['num'] is None: continue
        best = None
        for bi, b in enumerate(blocks):
            x0, y0, x1, y1 = b['rect']
            if x0 - 2 <= l['cx'] <= x1 + 2 and y0 - pitch_y * 0.3 <= l['cy'] <= y1 + pitch_y * 0.3:
                d = abs(l['cy'] - (y0 + y1) / 2) + abs(l['cx'] - (x0 + x1) / 2) * 0.1
                if best is None or d < best[0]: best = (d, bi)
        if best: blocks[best[1]]['label_nums'].append(l['num'])
    return dict(blocks=blocks, info=info, pitch_y=pitch_y)


def assign_codes(a, prefix='L'):
    """Codes run consecutively down each column of blocks; fill unlabelled blocks from labelled neighbours."""
    blocks = a['blocks']
    w = np.median([b['x1'] - b['x0'] for b in blocks])
    cols = []
    for b in sorted(blocks, key=lambda b: (b['x0'] + b['x1']) / 2):
        cx = (b['x0'] + b['x1']) / 2
        if cols and abs(cx - cols[-1]['cx']) < w * 0.3:
            cols[-1]['b'].append(b); cols[-1]['cx'] = np.mean([(x['x0'] + x['x1']) / 2 for x in cols[-1]['b']])
        else:
            cols.append(dict(cx=cx, b=[b]))
    issues = []
    for col in cols:
        bl = sorted(col['b'], key=lambda b: b['rect'][1])
        offs = collections.Counter()
        for i, b in enumerate(bl):
            for n in b['label_nums']:
                offs[n - i] += 1
        if not offs:
            issues.append(f"column at x={col['cx']:.0f}: no readable label"); continue
        base, votes = offs.most_common(1)[0]
        for i, b in enumerate(bl):
            b['code_num'] = base + i
            b['code'] = f"{prefix}{base + i:04d}"
            if b['label_nums'] and (base + i) not in b['label_nums']:
                issues.append(f"label {b['label_nums']} read on block inferred as {base + i}")
    return issues

def letter_vectors(im, boxes, size=(20, 28)):
    vecs, ok = [], []
    for b in boxes:
        ink = cell_ink(im, b)
        if ink is None:
            vecs.append(None); continue
        ys, xs = np.where(ink)
        crop = ink[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
        h, w = crop.shape
        # keep aspect: scale to height, pad width
        sc = size[1] / h
        nw = max(1, min(size[0], int(round(w * sc))))
        img = Image.fromarray((crop * 255).astype(np.uint8)).resize((nw, size[1]), Image.BILINEAR)
        canvas = np.zeros((size[1], size[0]), np.float32)
        x0 = (size[0] - nw) // 2
        canvas[:, x0:x0 + nw] = np.array(img) / 255.0
        vecs.append(canvas.reshape(-1))
    return vecs

def cluster_letters(im, lots, k=40):
    from sklearn.cluster import KMeans
    vecs = letter_vectors(im, [c['box'] for c in lots])
    idx = [i for i, v in enumerate(vecs) if v is not None]
    X = np.array([vecs[i] for i in idx])
    if len(X) < k: k = max(2, len(X) // 3)
    km = KMeans(n_clusters=k, n_init=4, random_state=0).fit(X)
    labels = collections.defaultdict(collections.Counter)
    for j, i in enumerate(idx):
        Lt = lots[i].get('letter') or ''
        if Lt: labels[km.labels_[j]][Lt] += 1
    name = {}
    for cl in range(k):
        cnt = labels.get(cl)
        if cnt:
            (Lt, n), = cnt.most_common(1)
            if n >= 2 and n >= 0.4 * sum(cnt.values()):
                name[cl] = Lt
    for j, i in enumerate(idx):
        lots[i]['letter2'] = name.get(km.labels_[j], '')
    return name
