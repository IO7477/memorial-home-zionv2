import sys, pickle, collections, numpy as np; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from extract import extract, read_labels, assemble, assign_codes, page_img
from blocklattice import rebuild
from PIL import Image, ImageDraw, ImageFont
ORDER = {11: 'KT'}
page = int(sys.argv[1]); hi = len(sys.argv) > 2 and sys.argv[2] == '1'
order = ORDER.get(page, 'AJ')
res = extract(page, hi)
labs = read_labels(page, hi)
a = assemble(res, page, hi, labels=None, order=order)
blocks, pitch = rebuild(res['g']['im'], res, a, order)
for l in labs:
    if l['num'] is None: continue
    best = None
    for bi, b in enumerate(blocks):
        x0, y0, x1, y1 = b['rect']
        if x0 - 2 <= l['cx'] <= x1 + 2 and y0 - pitch * 0.45 <= l['cy'] <= y1 + pitch * 0.45:
            d = abs(l['cy'] - (y0 if order == 'KT' else (y0 + y1) / 2)) + abs(l['cx'] - (x0 + x1) / 2) * 0.05
            if best is None or d < best[0]: best = (d, bi)
    if best: blocks[best[1]]['label_nums'].append(l['num'])
aa = dict(blocks=blocks)
issues = assign_codes(aa)
tot = sum(len(b['slots']) for b in blocks)
print('issues', issues)
for b in sorted(blocks, key=lambda b: b.get('code') or ''):
    print(b.get('code'), b['label_nums'], ''.join(sorted(b['slots'])), len(b['slots']),
          ''.join({'typical':'r','premium':'p','special':'s','tree':'t','highlight':'h'}[b['slots'][L]] for L in sorted(b['slots'])))
print('blocks', len(blocks), 'lots', tot)
pickle.dump(dict(blocks=blocks, pitch=pitch, order=order, hi=hi, labs=labs), open(f'blk-{page:02d}.pkl', 'wb'))
sc = 2 if hi else 1
im = Image.open(f'hi/pg-{page:02d}.png' if hi else f'pg-{page:02d}.png').convert('RGB'); d = ImageDraw.Draw(im)
f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 15 * sc)
cm = {'typical': (0,150,0), 'premium': (255,110,0), 'special': (0,60,255), 'tree': (0,190,190), 'highlight': (230,0,0)}
for b in blocks:
    x0, y0, x1, y1 = b['rect']; d.rectangle(b['rect'], outline=(255,0,255), width=3*sc)
    d.text((x0+4, y0+2), str(b.get('code')), fill=(255,0,255), font=f)
    cw = (x1-x0)/10; h = (y1-y0)/2
    for L, k in b['slots'].items():
        top = (L in 'ABCDEFGHIJ') == (b['order'] == 'AJ')
        j = ('ABCDEFGHIJ' if L in 'ABCDEFGHIJ' else 'KLMNOPQRST').index(L)
        cx = x0 + (j+0.5)*cw; cy = y0 + (0.5 if top else 1.5)*h
        d.ellipse([cx-5*sc, cy-5*sc, cx+5*sc, cy+5*sc], fill=cm[k])
        d.text((cx-5*sc, cy+6*sc), L, fill=(0,0,0), font=f)
im.crop((0, 0, 3400*sc, 1920*sc)).resize((3400, 1920)).save(f'chk-{page:02d}.png')
