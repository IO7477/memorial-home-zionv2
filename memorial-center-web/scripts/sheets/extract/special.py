"""Fixed-layout sections: Plaza of Hope 1, Plaza of Dignity 1, Estate of Peace 1."""
import sys, pickle, collections, numpy as np
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from extract import page_img, good_cells, lattice, hline_rows, legend_panels, LOT_KINDS
from rowcells import row_cells, classify_cell
from lattice import line_mask

LAYOUTS = {
    17: dict(sid='plaza-of-hope-1', hi=False, region=(700, 500, 3100, 1000), width=6, cell=(46, 115), row_y=[643, 758, 871], nblocks=8,
             bands=[dict(rows=['ABCDEF', 'GHIJKL', 'MNOPQR'], codes=lambda i: f'P{31 + i:04d}', flip=False)]),
    16: dict(sid='plaza-of-dignity-1', hi=True, region=(500, 780, 3000, 1300), width=6, nblocks=15,
             cell=(25, 60), row_y=[910, 970, 1035, 1097, 1160, 1222],
             bands=[dict(rows=['RQPONM', 'LKJIHG', 'FEDCBA'], codes=lambda i: f'P{2 + 2 * i:04d}', flip=True),
                    dict(rows=['ABCDEF', 'GHIJKL', 'MNOPQR'], codes=lambda i: f'P{1 + 2 * i:04d}', flip=False)]),
    7: dict(sid='estate-of-peace-1', hi=False, region=(600, 820, 2700, 1320), width=6, nblocks=7,
            bands=[dict(rows=['LKJIHG', 'FEDCBA'], codes=lambda i: f'E{14 - 2 * i:04d}', flip=True),
                   dict(rows=['ABCDEF', 'GHIJKL'], codes=lambda i: f'E{13 - 2 * i:04d}', flip=False)]),
}

def extract_special(page):
    cfg = LAYOUTS[page]; sc = 2 if cfg['hi'] else 1
    im = page_img(page, cfg['hi'])
    x0, y0, x1, y1 = [v * sc for v in cfg['region']]
    sub = im[y0:y1, x0:x1]
    if 'cell' in cfg:
        px, cell_h = cfg['cell'][0] * sc, cfg['cell'][1] * sc
    else:
        boxes = good_cells(sub); px, py, ox, oy = lattice(boxes)
        cell_h = float(np.median([b[3] - b[1] for b in boxes]))
    rows = [y * sc for y in cfg['row_y']] if 'row_y' in cfg else [r for r in hline_rows(sub, cell_h, px, y0)]
    L = line_mask(im)
    rowcells = []
    for ry in rows:
        cs = [c for c in row_cells(im, L, ry, cell_h, px) if x0 <= c['box'][0] and c['box'][2] <= x1]
        lot = [c for c in cs if c['kind'] in LOT_KINDS]
        if len(lot) < 6: continue
        lo, hi_ = min(c['i'] for c in lot), max(c['i'] for c in lot)
        row = sorted([c for c in cs if lo <= c['i'] <= hi_], key=lambda c: c['i'])   # incl. cells under labels
        want = cfg['nblocks'] * cfg['width']
        rank = {'typical': 3, 'premium': 3, 'special': 3, 'highlight': 3, 'label': 2, 'tree': 1}
        while len(row) > want:
            if rank.get(row[0]['kind'], 0) <= rank.get(row[-1]['kind'], 0): row.pop(0)
            else: row.pop()
        if rowcells and abs(np.mean([c['box'][1] for c in row]) - np.mean([c['box'][1] for c in rowcells[-1]])) < cell_h * 0.5:
            if sum(c['kind'] in LOT_KINDS for c in row) > sum(c['kind'] in LOT_KINDS for c in rowcells[-1]):
                rowcells[-1] = row
            continue
        rowcells.append(row)
    expected = sum(len(b['rows']) for b in cfg['bands'])
    assert len(rowcells) == expected, (page, len(rowcells), expected, [round(r) for r in rows])
    blocks = []
    ri = 0
    for band in cfg['bands']:
        brows = rowcells[ri:ri + len(band['rows'])]; ri += len(band['rows'])
        n = min(len(r) for r in brows) // cfg['width']
        for bi in range(n):
            slots = {}
            for row, letters in zip(brows, band['rows']):
                start = min(c['i'] for c in row)
                for c in row:
                    j = c['i'] - start - bi * cfg['width']
                    if 0 <= j < cfg['width']:
                        k = c['kind'] if c['kind'] in LOT_KINDS else 'typical'   # under a label
                        slots[letters[j]] = dict(c, kind=k)
            xs = [c['box'][0] for c in slots.values()] + [c['box'][2] for c in slots.values()]
            ys = [c['box'][1] for c in slots.values()] + [c['box'][3] for c in slots.values()]
            blocks.append(dict(code=band['codes'](bi), slots=slots, rect=[min(xs), min(ys), max(xs), max(ys)],
                               flip=band['flip'], rows=len(band['rows']), cols=cfg['width']))
    return dict(sid=cfg['sid'], blocks=blocks, hi=cfg['hi'])

if __name__ == '__main__':
    for p in (7, 17, 16):
        r = extract_special(p)
        tot = sum(len(b['slots']) for b in r['blocks'])
        kinds = collections.Counter(c['kind'] for b in r['blocks'] for c in b['slots'].values())
        print(p, r['sid'], len(r['blocks']), 'blocks', tot, 'lots', dict(kinds))
        print('  sold blocks:', [b['code'] for b in r['blocks'] if sum(c['kind'] == 'highlight' for c in b['slots'].values()) > len(b['slots']) / 2])
        pickle.dump(r, open(f'res-{p:02d}.pkl', 'wb'))
