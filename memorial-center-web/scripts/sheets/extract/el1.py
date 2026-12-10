"""Emerald Lawn 1: 5 block columns at fixed x starts (measured), cells 36.1 px at 800 dpi; block rows every ~176 px.
Columns numbered right to left: 489-499, 500-511, 512-524, 525-540, 541-561 (each from the top block row)."""
import sys, pickle, numpy as np
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from extract import page_img
from blocklattice import sample, LOTK
im = page_img(1, True)
cw = 36.1
starts = [4912, 4551, 4190, 3829, 3468]                 # right to left
codes = [range(489, 500), range(500, 512), range(512, 525), range(525, 541), range(541, 562)]
top0, step = 143.4, 176.0; pitch = step / 2
TOP, BOT = 'ABCDEFGHIJ', 'KLMNOPQRST'
blocks = []
for col, (x0, cs) in enumerate(zip(starts, codes)):
    for bi, code in enumerate(cs):
        top = top0 + bi * step
        raw = {}
        for letters, y in ((TOP, top + pitch / 2), (BOT, top + 1.5 * pitch)):
            for j in range(10):
                k = sample(im, x0 + j * cw, x0 + (j + 1) * cw, y - pitch / 2, y + pitch / 2)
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
        if code == 511:                                 # lower row is K-L only (a grass cell reads as a lot)
            slots = {L: v for L, v in slots.items() if L in TOP or L in 'KL'}
        rgbs = {}
        for L in slots:
            j = (TOP if L in TOP else BOT).index(L); y = top + (0.5 if L in TOP else 1.5) * pitch
            reg = im[int(y - pitch * 0.4):int(y - pitch * 0.18), int(x0 + (j + 0.3) * cw):int(x0 + (j + 0.7) * cw)].reshape(-1, 3)
            rgbs[L] = [int(v) for v in np.median(reg, 0)]
        blocks.append(dict(code=f'L{code:04d}', code_num=code, rect=[x0, top, x0 + 10 * cw, top + step], x0=x0, x1=x0 + 10 * cw,
                           slots=slots, rgbs=rgbs, order='AJ', label_nums=[], pair=bi, kcol=col))
KC = {'typical': 'r', 'premium': 'p', 'special': 's', 'tree': 't', 'highlight': 'h'}
for b in blocks:
    print(b['code'], ''.join(sorted(b['slots'])), len(b['slots']), ''.join(KC[b['slots'][L]] for L in sorted(b['slots'])))
print('blocks', len(blocks), 'lots', sum(len(b['slots']) for b in blocks), 'empty', [b['code'] for b in blocks if not b['slots']])
pickle.dump(dict(blocks=blocks, pitch=pitch, order='AJ', hi=True, labs=[], cw=cw), open('blk-01.pkl', 'wb'))
