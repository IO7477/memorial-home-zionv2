"""Re-check every 'tree' cell against its colour: teal is a special-premium lot, darker or white-ish
green is grass/pathwalk outside the lots. Memory Lawn 5 has light grass close to its tree colour, so it
uses a tighter window."""
import sys, pickle, numpy as np
from PIL import Image
page = int(sys.argv[1])
im = np.asarray(Image.open(f'hi/pg-{page:02d}.png').convert('RGB')).astype(int)
d = pickle.load(open(f'blk-{page:02d}.pkl', 'rb')); cw = d['cw']; p = d['pitch']
TOP, BOT = 'ABCDEFGHIJ', 'KLMNOPQRST'
dropped, teal = [], []
for b in d['blocks']:
    x0, y0 = b['rect'][0], b['rect'][1]
    for L in list(b['slots']):
        if b['slots'][L] != 'tree': continue
        j = (TOP if L in TOP else BOT).index(L); up = (L in TOP) == (b['order'] == 'AJ')
        y = y0 + (0.5 if up else 1.5) * p
        reg = im[int(y - p * 0.35):int(y + p * 0.35), int(x0 + (j + 0.2) * cw):int(x0 + (j + 0.8) * cw)].reshape(-1, 3)
        r, g, bl = np.median(reg, 0); sb = reg[:, 2].std()
        if r < 130 and bl > 130:
            b['slots'][L] = 'special'; teal.append(b['code'] + L)
        elif page == 13 and not (138 <= r <= 150 and g >= 176 and sb >= 30):
            b['slots'].pop(L); dropped.append(b['code'] + L)
        elif r < 125 or r > 230:
            b['slots'].pop(L); dropped.append(b['code'] + L)
d['blocks'] = [b for b in d['blocks'] if b['slots']]
pickle.dump(d, open(f'blk-{page:02d}.pkl', 'wb'))
print(page, 'teal->special', len(teal), 'dropped', len(dropped), dropped[:40],
      'blocks', len(d['blocks']), 'lots', sum(len(b['slots']) for b in d['blocks']))
