"""Gentle Acres: blocks the lattice misses at the column's ends (read off the sheet by eye)."""
import pickle
d = pickle.load(open('blk-08.pkl', 'rb')); B = d['blocks']
by = {b['code']: b for b in B}
assert 'L0612' not in by and 'L0627' not in by
def shifted(b, dy, code, slots):
    x0, y0, x1, y1 = b['rect']
    return dict(code=code, code_num=int(code[1:]), rect=[x0, y0 + dy, x1, y1 + dy], x0=x0, x1=x1, slots=slots, rgbs={},
                order=b['order'], label_nums=[int(code[1:])], pair=b['pair'] + (1 if dy > 0 else -1), kcol=b['kcol'])
h = by['L0613']['rect'][3] - by['L0613']['rect'][1]
B.append(shifted(by['L0613'], -h, 'L0612', {'A': 'special', 'K': 'premium'}))
by['L0626']['slots'].update({'M': 'special', 'N': 'special', 'O': 'premium'})
B.append(shifted(by['L0626'], h, 'L0627', {'D': 'special', 'E': 'special', 'N': 'special', 'O': 'special'}))
for c, Ls in (('L0622', 'N'), ('L0623', 'NO'), ('L0624', 'N')):   # orange cells under the label box
    for L in Ls: by[c]['slots'][L] = 'premium'
by['L0616']['slots']['A'] = 'tree'                # flat green cell at the column edge
by['L0625']['slots'].update({'L': 'special', 'M': 'premium', 'N': 'premium', 'O': 'premium'})           # label box covers the cell
print({c: ''.join(f'{L}{v[0]}' for L, v in sorted(by[c]['slots'].items())) for c in ('L0625', 'L0626')})
pickle.dump(d, open('blk-08.pkl', 'wb'))
print('blocks', len(B), 'lots', sum(len(b['slots']) for b in B))
