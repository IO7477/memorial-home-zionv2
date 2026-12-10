import numpy as np, collections
from scipy import ndimage as ndi
from lattice import line_mask, classify

def classify_cell(col, std):
    r, g, b = col
    if g > r + 12 and g > b + 25 and g < 235 and not (g > 240 and r > 190):
        return 'tree'                     # flat green lot-with-tree (lime page background excluded)
    return classify(tuple(col), 0)

def row_cells(im, L, ry, cell_h, px_guess):
    """Cells along one row: fit a local lattice to the row's own vertical grid lines."""
    y0, y1 = int(ry - cell_h * 0.32), int(ry + cell_h * 0.32)
    up = L[int(ry - cell_h * 0.42):int(ry - cell_h * 0.04)].mean(0)
    lo = L[int(ry + cell_h * 0.04):int(ry + cell_h * 0.42)].mean(0)
    frac = np.maximum(up, lo)
    xs = np.where(frac > 0.7)[0]
    lines = []
    for x in xs:
        if lines and x - lines[-1][-1] <= 2: lines[-1].append(x)
        else: lines.append([x])
    lines = [float(np.mean(l)) for l in lines]
    if len(lines) < 3:
        return []
    d = np.diff(lines)
    good = d[(d > px_guess * 0.75) & (d < px_guess * 1.25)]
    p = float(np.median(good)) if len(good) else px_guess
    # letter stems can look like grid lines: drop candidates too close to the previous kept line
    kept = [lines[0]]
    for x in lines[1:]:
        if x - kept[-1] >= p * 0.6:
            kept.append(x)
        elif frac[int(x)] > frac[int(kept[-1])]:
            kept[-1] = x
    lines = kept
    if len(lines) < 3:
        return []
    cells, idx = [], 0
    # two cells beyond the first line (edge cells bounded by road, not by a drawn line)
    for j in (2, 1):
        cells.append(dict(i=-j, x0=lines[0] - j * p, x1=lines[0] - (j - 1) * p, split=False))
    for a_, b_ in zip(lines, lines[1:]):
        n = int(round((b_ - a_) / p))
        if n < 1:
            continue
        if n > 12:            # a real gap (road / pathwalk): keep index continuity
            idx += n; continue
        w = (b_ - a_) / n
        for j in range(n):
            cells.append(dict(i=idx + j, x0=a_ + j * w, x1=a_ + (j + 1) * w, split=n > 1))
        idx += n
    for j in (0, 1):
        cells.append(dict(i=idx + j, x0=lines[-1] + j * p, x1=lines[-1] + (j + 1) * p, split=False))
    out = []
    for c in cells:
        reg = im[y0:y1, int(c['x0'] + (c['x1'] - c['x0']) * 0.12):int(c['x1'] - (c['x1'] - c['x0']) * 0.12)].reshape(-1, 3)
        if len(reg) == 0: continue
        keep = reg[reg.max(1) >= 95]
        if len(keep) < len(reg) * 0.3: continue
        # drop letter ink: pixels far from the median colour
        med = np.median(keep, 0)
        far = np.abs(keep - med).sum(1) > 120
        keep2 = keep[~far] if (~far).sum() > 10 else keep
        col = np.median(keep2, 0)
        white = col.min() > 215
        k = 'label' if white else classify_cell(col, 0)
        out.append(dict(i=c['i'], box=[c['x0'], ry - cell_h * 0.5, c['x1'], ry + cell_h * 0.5], kind=k,
                        rgb=[int(v) for v in col], split=c['split']))
    return out
