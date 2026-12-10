"""Second stage: rebuild every block on a regular block lattice and resample its 20 lots."""
import collections, numpy as np
from lattice import classify
from rowcells import classify_cell

LOTK = ('typical', 'premium', 'special', 'tree', 'highlight')
TOP, BOT = 'ABCDEFGHIJ', 'KLMNOPQRST'

def sample(im, x0, x1, y0, y1):
    """Classify a cell from three horizontal bands; labels/letters only spoil some of them."""
    w, h = x1 - x0, y1 - y0
    res = []
    for f0, f1 in ((0.10, 0.32), (0.40, 0.60), (0.68, 0.90)):
        reg = im[int(y0 + h * f0):int(y0 + h * f1), int(x0 + w * 0.15):int(x1 - w * 0.15)].reshape(-1, 3)
        if len(reg) < 4: continue
        reg = reg[reg.max(1) >= 95]
        if len(reg) < 4: continue
        purewhite = (reg.min(1) > 228) & ((reg.max(1) - reg.min(1)) < 25)
        if (~purewhite).sum() >= 0.25 * len(reg):
            reg = reg[~purewhite]                    # cell partly covered by a white strip/label
        if len(reg) < 4: continue
        med = np.median(reg, 0)
        far = np.abs(reg - med).sum(1) > 120          # letter ink
        reg2 = reg[~far] if (~far).sum() >= 4 else reg
        col = np.median(reg2, 0)
        if col.min() > 215 and col.max() - col.min() < 30: res.append('label'); continue
        k = classify_cell(col, 0)
        if k == 'tree' and float(np.std(reg2, 0).mean()) > 9:
            k = None                                    # textured grass, not a flat 'lot with tree'
        res.append(k)
    kinds = [k for k in res if k in LOTK]
    if len(kinds) < 2:
        if kinds and res.count('label') >= 1:
            return kinds[0]                      # partly under a white label box
        if kinds:
            return 'weak:' + kinds[0]            # accepted only when enclosed by lots in its row
        return 'label' if res.count('label') >= 2 else None
    return collections.Counter(kinds).most_common(1)[0][0]

def rebuild(im, res, a, order='AJ'):
    from letters import legend_panels
    g = res['g']; ys = g['rows']; info = a['info']
    im = im.copy()
    for (p0, p1, p2, p3) in legend_panels(im):
        im[max(p1, 0):p3, max(p0, 0):p2] = (120, 123, 102)      # paint legend panels as road (non-lot)
    lots = res['lots']
    byrow = collections.defaultdict(list)
    for c in lots: byrow[c['row']].append(c)
    lotrows = sorted(r for r in byrow if info.get(r, {}).get('type') in ('top', 'bot'))
    first, second = ('top', 'bot') if order == 'AJ' else ('bot', 'top')
    pitch = float(np.median(np.diff([ys[r] for r in lotrows]))) if len(lotrows) > 1 else g['cell_h']
    # block rows: (upper row y, lower row y)
    brows, used = [], set()
    for r in lotrows:
        if r in used: continue
        if info[r]['type'] == first:
            nxt = r + 1
            if nxt in lotrows and info[nxt]['type'] == second and ys[nxt] - ys[r] < pitch * 1.4:
                brows.append((ys[r], ys[nxt], r, nxt)); used |= {r, nxt}
            else:
                brows.append((ys[r], ys[r] + pitch, r, None)); used.add(r)
        else:
            brows.append((ys[r] - pitch, ys[r], None, r)); used.add(r)
    # block borders: x of letter-A/K positions from assembled blocks, pooled (columns align through the sheet)
    W = float(np.median([b['x1'] - b['x0'] for b in a['blocks']]))
    starts = sorted(b['x0'] for b in a['blocks'] if len(b['slots']) >= 10)
    cols = []
    for x in starts:
        if cols and x - cols[-1][-1] < W * 0.3: cols[-1].append(x)
        else: cols.append([x])
    colx = sorted(float(np.median(c)) for c in cols)
    # extend the lattice one column each side
    if colx:
        colx = [colx[0] - W] + colx + [colx[-1] + W]
    blocks = []
    for (yu, yl, ru, rl) in brows:
        # per-block-row x borders: nearest assembled block in this row, else lattice column
        row_blocks = [b for b in a['blocks'] if (b.get('rt') in (ru, rl) and b.get('rt') is not None) or (b.get('rb') in (ru, rl) and b.get('rb') is not None)]
        for cx in colx:
            near = [b for b in row_blocks if abs(b['x0'] - cx) < W * 0.3 and len(b['slots']) >= 5]
            x0 = near[0]['x0'] if near else cx
            x1 = near[0]['x1'] if near else cx + W
            cw = (x1 - x0) / 10
            slots = {}
            for rowy, letters in ((yu, TOP if order == 'AJ' else BOT), (yl, BOT if order == 'AJ' else TOP)):
                for j in range(10):
                    k = sample(im, x0 + j * cw, x0 + (j + 1) * cw, rowy - pitch / 2, rowy + pitch / 2)
                    if k is not None:
                        slots[letters[j]] = k
            # cells reading 'label' count only when enclosed by lots in the same row (block label boxes)
            final = {}
            for letters in (TOP, BOT):
                present = [j for j, L in enumerate(letters) if slots.get(L) in LOTK]
                for j, L in enumerate(letters):
                    kk = slots.get(L)
                    if kk in LOTK:
                        final[L] = kk
                    elif kk == 'label' and present and min(present) < j < max(present):
                        final[L] = 'typical'
                    elif kk and kk.startswith('weak:') and present and min(present) < j < max(present):
                        final[L] = kk[5:]
            if sum(1 for v in final.values()) == 0:
                continue
            rgbs = {}
            for L in final:
                upper = (L in TOP) == (order == 'AJ')
                j = (TOP if L in TOP else BOT).index(L)
                ry_ = yu if upper else yl
                reg = im[int(ry_ - pitch * 0.4):int(ry_ - pitch * 0.18), int(x0 + (j + 0.3) * cw):int(x0 + (j + 0.7) * cw)].reshape(-1, 3)
                rgbs[L] = [int(v) for v in np.median(reg, 0)] if len(reg) else [200, 140, 120]
            blocks.append(dict(rect=[x0, yu - pitch / 2, x1, yl + pitch / 2], slots=final, x0=x0, x1=x1,
                               order=order, label_nums=[], rgbs=rgbs))
    # grass looks like 'lot with tree': keep tree cells only in small groups touching other lots
    pts = []
    for bi, b in enumerate(blocks):
        x0, y0, x1, y1 = b['rect']; cw = (x1 - x0) / 10; h = (y1 - y0) / 2
        for L, k in b['slots'].items():
            upper = (L in TOP) == (order == 'AJ')
            j = (TOP if L in TOP else BOT).index(L)
            pts.append((x0 + (j + 0.5) * cw, y0 + (0.5 if upper else 1.5) * h, bi, L, k))
    P = np.array([(p[0], p[1]) for p in pts]) if pts else np.zeros((0, 2))
    cw_med = float(np.median([(b['x1'] - b['x0']) / 10 for b in blocks])) if blocks else 1
    def neigh(i):
        d = np.abs(P - P[i])
        return np.where((d[:, 0] < cw_med * 1.3) & (d[:, 1] < pitch * 1.3) & ((d[:, 0] + d[:, 1]) > 0))[0]
    tree_idx = [i for i, p in enumerate(pts) if p[4] == 'tree']
    seen = set(); drop = set()
    for i in tree_idx:
        if i in seen: continue
        comp, stack, touches = [], [i], False
        seen.add(i)
        while stack:
            cur = stack.pop(); comp.append(cur)
            for n in neigh(cur):
                if pts[n][4] == 'tree':
                    if n not in seen: seen.add(n); stack.append(n)
                else:
                    touches = True
        if len(comp) > 6 or not touches:
            drop |= set(comp)
    for i in drop:
        blocks[pts[i][2]]['slots'].pop(pts[i][3], None)
    blocks = [b for b in blocks if b['slots']]
    return blocks, pitch
