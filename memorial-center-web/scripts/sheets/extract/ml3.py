"""Memory Lawn 3: regular 5 x 10 block grid. Standard A-J over K-T with the label between them;
the top block row is cut by the boundary and keeps only its K-T row. Columns are numbered right to left."""
import sys, pickle, collections, numpy as np
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from extract import page_img, good_cells, lattice, hline_rows, read_labels
from rowcells import row_cells
from lattice import line_mask
from blocklattice import sample, LOTK

page = 11; hi = True
im = page_img(page, hi)
sub = im[:3840]
boxes = good_cells(sub); px, py, ox, oy = lattice(boxes)
rows = hline_rows(sub, 186, px)
L = line_mask(im) | ((im.max(-1) < 115) & (im[..., 1] - im[..., 0] < 30))
# lot rows = rows with many lot-coloured cells
lotrows = []
for ry in rows:
    cs = [c for c in row_cells(im, L, ry, 186, px) if c['kind'] in LOTK or c['kind'] == 'label']
    if len(cs) >= 20:
        lotrows.append((ry, cs))
print('lot rows', len(lotrows), [round(r) for r, _ in lotrows])
assert len(lotrows) == 19, len(lotrows)
pitch = float(np.median(np.diff([r for r, _ in lotrows])))
# right edge of the grid = right edge of the rightmost lot cell (median over rows)
right = float(np.median([max(c['box'][2] for c in cs if c['kind'] in LOTK) for _, cs in lotrows]))
left = float(np.median([min(c['box'][0] for c in cs if c['kind'] in LOTK) for _, cs in lotrows[1:]]))
cw = (right - left) / 43.0                             # 3 lots of the partial column + 4 full blocks
W = 10 * cw
blocks = []
for bi in range(10):                                   # block rows, top to bottom
    if bi == 0:
        ya, yk = None, lotrows[0][0]
    else:
        ya, yk = lotrows[2 * bi - 1][0], lotrows[2 * bi][0]
    for col in range(5):                              # block columns, right to left: 100, 110, ... 140
        x1 = right - col * W; x0 = x1 - W
        slots = {}
        for rowy, letters in ((yk, 'KLMNOPQRST'), (ya, 'ABCDEFGHIJ')):
            if rowy is None: continue
            for j in range(10):
                k = sample(im, x0 + j * cw, x0 + (j + 1) * cw, rowy - pitch / 2, rowy + pitch / 2)
                if k in LOTK: slots[letters[j]] = k
                elif k == 'label': slots[letters[j]] = 'typical'
                elif k and k.startswith('weak:'): slots[letters[j]] = k[5:]
        rgbs = {}
        for Lt in slots:
            kt = Lt in 'KLMNOPQRST'; j = ('KLMNOPQRST' if kt else 'ABCDEFGHIJ').index(Lt); ry_ = yk if kt else ya
            reg = im[int(ry_ - pitch * 0.4):int(ry_ - pitch * 0.18), int(x0 + (j + 0.3) * cw):int(x0 + (j + 0.7) * cw)].reshape(-1, 3)
            rgbs[Lt] = [int(v) for v in np.median(reg, 0)]
        if col == 4:                                    # partial column: only H-J / R-T exist (pathwalk strip beside it)
            slots = {k: v for k, v in slots.items() if k in 'HIJRST'}
        code = f'L{100 + col * 10 + bi:04d}'
        top = (ya if ya is not None else yk - pitch) - pitch / 2
        blocks.append(dict(code=code, rect=[x0, top, x1, yk + pitch / 2], slots=slots, x0=x0, x1=x1,
                           order='AJ', label_nums=[], rgbs=rgbs))
labs = read_labels(page, hi)
for b in blocks:
    for l in labs:
        x0, y0, x1, y1 = b['rect']
        if x0 <= l['cx'] <= x1 and abs(l['cy'] - (y0 + y1) / 2) < pitch * 0.5 and l['num']:
            b['label_nums'].append(l['num'])
bad = [(b['code'], b['label_nums']) for b in blocks if b['label_nums'] and int(b['code'][1:]) not in b['label_nums']]
print('label mismatches', bad)
for b in blocks:
    print(b['code'], ''.join(sorted(b['slots'])), len(b['slots']),
          ''.join({'typical':'r','premium':'p','special':'s','tree':'t','highlight':'h'}[b['slots'][x]] for x in sorted(b['slots'])))
print('blocks', len(blocks), 'lots', sum(len(b['slots']) for b in blocks))
pickle.dump(dict(blocks=blocks, pitch=pitch, order='AJ', hi=hi, labs=labs), open('blk-11.pkl', 'wb'))
