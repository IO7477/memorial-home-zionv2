"""Global-lattice block extraction: uniform cell lattice + global block phase + per-run row pairing."""
import sys, pickle, collections, numpy as np
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from extract import extract, read_labels, cluster_letters, assign_codes
from blocklattice import sample, LOTK
from letters import legend_panels
from PIL import Image, ImageDraw, ImageFont
TOP, BOT = 'ABCDEFGHIJ', 'KLMNOPQRST'
COLUMN_STARTS = {9: [1, 13, 25, 36, 42]}
COLUMN_CODES = {
    # Memory Lawn 4: 9 block columns; leftmost starts one row down
    12: [(0, [150, 151, 152]), (0, list(range(153, 159))), (0, list(range(159, 166))), (0, list(range(166, 173))),
         (0, list(range(173, 180))), (0, list(range(180, 187))), (0, list(range(187, 195))), (0, list(range(195, 203))),
         (1, [203, 204, 205])],
    # Memory Lawn 5 (right to left)
    13: [(0, list(range(365, 377))), (0, list(range(353, 365))), (0, list(range(341, 353))), (0, list(range(329, 341))),
         (0, [316,317,318,319,320,321,322,324,325,326,327,328]), (0, [302,304,305,306,307,309,310,311,312,313,314,315]),
         (3, list(range(296, 302)))],
    # Gentle Acres Lawn 1 (right to left)
    8: [(0, list(range(612, 628))), (0, list(range(598, 612))), (0, list(range(587, 598))), (0, list(range(578, 587))),
        (0, list(range(570, 578))), (0, list(range(562, 570)))],
    # Memory Lawn 6 (right to left)
    14: [(2, list(range(206, 211))), (0, list(range(213, 221))), (0, list(range(228, 237))), (0, list(range(244, 254))),
         (0, list(range(261, 269))), (0, list(range(276, 283))), (0, list(range(290, 296)))],
    # Emerald Lawn 1 (right to left)
    1: [(0, list(range(489, 500))), (0, list(range(500, 512))), (0, list(range(512, 525))), (0, list(range(525, 541))),
        (0, list(range(541, 562)))],
}
EXCLUDE = {9: [(3200, 0, 4800, 260)]}   # Memory Lawn 1: chapel forecourt (800 dpi px)

def run(page, hi, order='AJ', verbose=True):
    sc = 2 if hi else 1
    res = extract(page, hi)
    im = res['g']['im'].copy(); rows = res['g']['rows']; lots = res['lots']
    for (p0, p1, p2, p3) in legend_panels(im):
        im[max(p1, 0):p3, max(p0, 0):p2] = (120, 123, 102)
    if not any('letter2' in c for c in lots):
        cluster_letters(im, lots)
    # global lattice: x = ox + i*cw fitted to all cell left edges
    xs = np.array([c['box'][0] for c in lots]); cw0 = float(res['g']['px'])
    ang = (xs % cw0) / cw0 * 2 * np.pi; ox = (np.angle(np.mean(np.exp(1j * ang))) % (2 * np.pi)) / (2 * np.pi) * cw0
    idx = np.round((xs - ox) / cw0); ok = np.abs(xs - (ox + idx * cw0)) < cw0 * 0.3
    cw, ox = np.polyfit(idx[ok], xs[ok], 1)
    for _ in range(3):
        idx = np.round((xs - ox) / cw); ok = np.abs(xs - (ox + idx * cw)) < cw * 0.2
        cw, ox = np.polyfit(idx[ok], xs[ok], 1)
    # rows: A-J or K-T by letter votes; global phase by letter votes
    rowv = collections.defaultdict(lambda: [0, 0]); ph = collections.Counter()
    for c in lots:
        L = c.get('letter2') or ''
        i = int(round((c['box'][0] - ox) / cw))
        if L in TOP: rowv[c['row']][0] += 1; ph[(i - TOP.index(L)) % 10] += 1
        elif L in BOT: rowv[c['row']][1] += 1; ph[(i - BOT.index(L)) % 10] += 1
    phase, pv = ph.most_common(1)[0]
    pitch = float(np.median(np.diff(rows)))
    lotrows = sorted(r for r in set(c['row'] for c in lots))
    # runs of consecutive rows (a gap > 1.4 pitch starts a new run)
    runs = []
    for r in lotrows:
        if runs and rows[r] - rows[runs[-1][-1]] < pitch * 1.4: runs[-1].append(r)
        else: runs.append([r])
    rtype = {}
    for run_ in runs:
        s0 = sum(rowv[r][0] - rowv[r][1] for k, r in enumerate(run_) if k % 2 == 0)
        s1 = sum(rowv[r][0] - rowv[r][1] for k, r in enumerate(run_) if k % 2 == 1)
        first = 'top' if s0 - s1 >= 0 else 'bot'
        for k, r in enumerate(run_):
            rtype[r] = first if k % 2 == 0 else ('bot' if first == 'top' else 'top')
    up_t = 'top' if order == 'AJ' else 'bot'
    pairs = []
    for run_ in runs:
        k = 0
        while k < len(run_):
            r = run_[k]
            if rtype[r] == up_t and k + 1 < len(run_):
                pairs.append((r, run_[k + 1])); k += 2
            elif rtype[r] == up_t:
                pairs.append((r, None)); k += 1
            else:
                pairs.append((None, r)); k += 1
    xmin = min(c['box'][0] for c in lots); xmax = max(c['box'][2] for c in lots)
    k0 = int(np.floor(((xmin - ox) / cw - phase) / 10)) - 1; k1 = int(np.ceil(((xmax - ox) / cw - phase) / 10)) + 1
    blocks = []
    for pi, (ru, rl) in enumerate(pairs):
        yu = rows[ru] if ru is not None else rows[rl] - pitch
        yl = rows[rl] if rl is not None else rows[ru] + pitch
        for k in range(k0, k1):
            x0 = ox + (phase + 10 * k) * cw
            slots, rgbs = {}, {}
            for rowi, y, letters in ((ru, yu, TOP if order == 'AJ' else BOT), (rl, yl, BOT if order == 'AJ' else TOP)):
                if rowi is None: continue
                for j in range(10):
                    kk = sample(im, x0 + j * cw, x0 + (j + 1) * cw, y - pitch / 2, y + pitch / 2)
                    if kk is None: continue
                    slots[letters[j]] = kk
                    reg = im[int(y - pitch * 0.4):int(y - pitch * 0.18), int(x0 + (j + 0.3) * cw):int(x0 + (j + 0.7) * cw)].reshape(-1, 3)
                    rgbs[letters[j]] = [int(v) for v in np.median(reg, 0)]
            final = {}
            for letters in (TOP, BOT):
                present = [j for j, L in enumerate(letters) if slots.get(L) in LOTK]
                for j, L in enumerate(letters):
                    kk = slots.get(L)
                    if kk in LOTK: final[L] = kk
                    elif kk and present and min(present) < j < max(present):
                        final[L] = kk[5:] if kk.startswith('weak:') and kk[5:] in LOTK else 'typical'
            for letters in (TOP, BOT):                     # a run of only 'tree' cells is grass, not lots
                run_ = []
                for j in range(11):
                    L = letters[j] if j < 10 else None
                    if L is not None and L in final:
                        run_.append(L); continue
                    if run_ and all(final[x] == 'tree' for x in run_):
                        for x in run_: final.pop(x)
                    run_ = []
            if final:
                blocks.append(dict(rect=[x0, yu - pitch / 2, x0 + 10 * cw, yl + pitch / 2], x0=x0, x1=x0 + 10 * cw,
                                   slots=final, rgbs=rgbs, order=order, label_nums=[], rt=ru, rb=rl, pair=pi, kcol=k))
    # grass guard: large all-tree regions are grass
    blocks = [b for b in blocks if not (sum(v == 'tree' for v in b['slots'].values()) > 0.7 * len(b['slots']) and len(b['slots']) >= 4)]
    labs = read_labels(page, hi)
    for l in labs:
        if l['num'] is None: continue
        best = None
        for bi, b in enumerate(blocks):
            x0, y0, x1, y1 = b['rect']
            if x0 <= l['cx'] <= x1 and y0 - pitch * 0.3 <= l['cy'] <= y1 + pitch * 0.3:
                d = abs(l['cy'] - (y0 + y1) / 2)
                if best is None or d < best[0]: best = (d, bi)
        if best: blocks[best[1]]['label_nums'].append(l['num'])
    for (ex0, ey0, ex1, ey1) in EXCLUDE.get(page, []):          # buildings drawn in lot-like colours
        blocks = [b for b in blocks if not (ex0 <= (b['rect'][0] + b['rect'][2]) / 2 <= ex1 and ey0 <= (b['rect'][1] + b['rect'][3]) / 2 <= ey1)]
    if page in COLUMN_CODES:
        # numbering read off the sheet: block columns right to left; each (first block row, [codes...])
        kcols = sorted({b['kcol'] for b in blocks}, reverse=True)
        table = COLUMN_CODES[page]
        issues = []
        if len(kcols) != len(table):
            issues.append(f'{len(kcols)} block columns detected, table has {len(table)}')
        pos = {}
        for ci, (k, (first, codes)) in enumerate(zip(kcols, table)):
            for i, code in enumerate(codes):
                pos[(k, first + i)] = code
        for b in blocks:
            code = pos.get((b['kcol'], b['pair']))
            b['code'] = f'L{code:04d}' if code else None
            if code: b['code_num'] = code
            if code and b['label_nums'] and code not in b['label_nums']:
                issues.append(f"label {b['label_nums']} on block numbered {code}")
        found = {b['code_num'] for b in blocks if b.get('code')}
        issues.append(f"not found on sheet: {sorted(set(pos.values()) - found)}")
        issues.append(f"lots outside the table: {[(b['kcol'], b['pair'], len(b['slots'])) for b in blocks if not b.get('code')]}")
        blocks = [b for b in blocks if b.get('code')]
    elif page in COLUMN_STARTS:
        cols = collections.defaultdict(list)
        for b in blocks: cols[b['kcol']].append(b)
        issues = []
        for k, st in zip(sorted(cols, reverse=True), COLUMN_STARTS[page]):
            for i, b in enumerate(sorted(cols[k], key=lambda b: b['rect'][1])):
                b['code'] = f'L{st + i:04d}'; b['code_num'] = st + i
    else:
        issues = assign_codes(dict(blocks=blocks))
    if verbose:
        print('lattice cw %.2f phase %d (%d/%d votes) runs %s' % (cw, phase, pv, sum(ph.values()), [len(r) for r in runs]))
        print('issues', issues)
        KC = {'typical': 'r', 'premium': 'p', 'special': 's', 'tree': 't', 'highlight': 'h'}
        for b in sorted(blocks, key=lambda b: b.get('code') or ''):
            print(b.get('code'), b['label_nums'], ''.join(sorted(b['slots'])), len(b['slots']), ''.join(KC[b['slots'][L]] for L in sorted(b['slots'])))
        print('blocks', len(blocks), 'lots', sum(len(b['slots']) for b in blocks))
    pickle.dump(dict(blocks=blocks, pitch=pitch, order=order, hi=hi, labs=labs, cw=cw), open(f'blk-{page:02d}.pkl', 'wb'))
    img = Image.open(f'hi/pg-{page:02d}.png' if hi else f'pg-{page:02d}.png').convert('RGB'); d = ImageDraw.Draw(img)
    f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 15 * sc)
    cm = {'typical': (0,150,0), 'premium': (255,110,0), 'special': (0,60,255), 'tree': (0,190,190), 'highlight': (230,0,0)}
    for b in blocks:
        x0, y0, x1, y1 = b['rect']; d.rectangle(b['rect'], outline=(255,0,255), width=3*sc)
        d.text((x0+4, y0+2), str(b.get('code')), fill=(255,0,255), font=f)
        for L, k in b['slots'].items():
            upper = (L in TOP) == (order == 'AJ')
            j = (TOP if L in TOP else BOT).index(L); cx = x0 + (j+0.5)*cw; cy = y0 + (0.5 if upper else 1.5)*pitch
            d.ellipse([cx-5*sc, cy-5*sc, cx+5*sc, cy+5*sc], fill=cm[k])
    img.crop((0, 0, 3400*sc, 1920*sc)).resize((3400, 1920)).save(f'chk-{page:02d}.png')
    return blocks

if __name__ == '__main__':
    run(int(sys.argv[1]), len(sys.argv) > 2 and sys.argv[2] == '1')
