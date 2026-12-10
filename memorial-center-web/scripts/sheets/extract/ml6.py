"""Memory Lawn 6: uniform lattice (51.63 px at 800 dpi) from x 2953; block rows every 251 px from y 1223.
Columns left to right: 290-295, 276-282, 261-268, 244-253, 228-236, 213-220, 206-210 (from block row 2)."""
import sys, pickle, numpy as np
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from extract import page_img
from blocklattice import sample, LOTK
im = page_img(14, True)
cw = 51.63
starts = [2953.4 + 10 * cw * i for i in range(7)]   # left to right
codes = [range(290, 296), range(276, 283), range(261, 269), range(244, 254), range(228, 237), range(213, 221), range(206, 211)]
first = [0, 0, 0, 0, 0, 0, 2]
top0, step = 1223.0, 251.0; pitch = step / 2
TOP, BOT = 'ABCDEFGHIJ', 'KLMNOPQRST'
blocks = []
for col, (x0, cs) in enumerate(zip(starts, codes)):
    for bi, code in enumerate(cs):
        bi += first[col]; top = top0 + bi * step
        raw = {}
        for letters, y in ((TOP, top + 62), (BOT, top + 188)):
            for j in range(10):
                k = sample(im, x0 + j * cw, x0 + (j + 1) * cw, y - 40, y + 40)
                if k: raw[letters[j]] = k
        slots = {}
        for letters in (TOP, BOT):
            present = [j for j, L in enumerate(letters) if raw.get(L) in LOTK]
            for j, L in enumerate(letters):
                k = raw.get(L)
                if k in LOTK: slots[L] = k
                elif k and present and min(present) < j < max(present):
                    slots[L] = k[5:] if k.startswith('weak:') and k[5:] in LOTK else 'typical'
        for letters in (TOP, BOT):                     # grass beside the curved road reads as tree lots
            seq = [L for L in letters if L in slots]
            while len(seq) > 1 and slots[seq[-1]] == 'tree' and 'special' in [slots[x] for x in seq[:-1]][-3:] + ['?'][:0]:
                if not any(slots[x] == 'special' for x in seq[:-1]): break
                slots.pop(seq.pop())
        for L in list(slots):                          # textured grass outside the lots reads as tree/highlight
            if slots[L] not in ('tree', 'highlight'): continue
            j = (TOP if L in TOP else BOT).index(L); y = top + (62 if L in TOP else 188)
            med = np.median(im[int(y - 30):int(y + 30), int(x0 + (j + 0.2) * cw):int(x0 + (j + 0.8) * cw)].reshape(-1, 3), 0)
            if (slots[L] == 'tree' and not (med[0] >= 132 and med[1] < 215)) or (slots[L] == 'highlight' and med[1] > med[0]):
                slots.pop(L)
        for L in {295: 'S', 253: 'Q'}.get(code, ''):        # isolated grass cells under the last row
            slots.pop(L, None)
        rgbs = {}
        for L in slots:
            j = (TOP if L in TOP else BOT).index(L); y = top + (62 if L in TOP else 188)
            reg = im[int(y - pitch * 0.4):int(y - pitch * 0.18), int(x0 + (j + 0.3) * cw):int(x0 + (j + 0.7) * cw)].reshape(-1, 3)
            rgbs[L] = [int(v) for v in np.median(reg, 0)]
        blocks.append(dict(code=f'L{code:04d}', code_num=code, rect=[x0, top, x0 + 10 * cw, top + step], x0=x0, x1=x0 + 10 * cw,
                           slots=slots, rgbs=rgbs, order='AJ', label_nums=[], pair=bi, kcol=col))
KC = {'typical': 'r', 'premium': 'p', 'special': 's', 'tree': 't', 'highlight': 'h'}
for b in blocks:
    print(b['code'], ''.join(sorted(b['slots'])), len(b['slots']), ''.join(KC[b['slots'][L]] for L in sorted(b['slots'])))
print('blocks', len(blocks), 'lots', sum(len(b['slots']) for b in blocks), 'empty', [b['code'] for b in blocks if not b['slots']])
pickle.dump(dict(blocks=blocks, pitch=pitch, order='AJ', hi=True, labs=[], cw=cw), open('blk-14.pkl', 'wb'))
