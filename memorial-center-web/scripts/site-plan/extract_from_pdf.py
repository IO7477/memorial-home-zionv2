"""Extract Level 1 Park Overview SVG artwork, MapLibre geo/network data, exact section polygons,
and fitted lot transforms directly from docs/park-overview.pdf.

Usage:
  py -3.14 memorial-center-web/scripts/site-plan/extract_from_pdf.py
"""
from __future__ import annotations

import io
import json
import math
import re
import zlib
from collections import deque
from pathlib import Path
from typing import Iterable

import numpy as np
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[3]
PDF_PATH = REPO_ROOT / 'docs' / 'park-overview.pdf'
WEB_ROOT = REPO_ROOT / 'memorial-center-web'
EXTRACTED_DIR = WEB_ROOT / 'scripts' / 'sheets' / 'extracted'

ART_OUT = WEB_ROOT / 'src' / 'data' / 'parkSitePlanArt.ts'
GEO_OUT = WEB_ROOT / 'src' / 'data' / 'parkSiteGeo.ts'
NET_OUT = WEB_ROOT / 'src' / 'data' / 'parkNetwork.ts'
FITS_OUT = WEB_ROOT / 'src' / 'data' / 'sectionFits.ts'
SECTIONS_FILE = WEB_ROOT / 'src' / 'data' / 'sections.ts'

# Uniform fit of 2669x1583 raster into 1000x800 SVG space (no stretch or skew)
IMG_W = 2669
IMG_H = 1583
SVG_W = 1000.0
SVG_H = 800.0
SCALE = 940.0 / IMG_W
OFFSET_X = 30.0
OFFSET_Y = (SVG_H - IMG_H * SCALE) / 2.0  # ~121.24

LETTERS = 'ABCDEFGHIJKLMNOPQRST'
GRID = {'estate-of-peace-1': (2, 6), 'plaza-of-dignity-1': (3, 6), 'plaza-of-hope-1': (3, 6)}
START_ORIENTATION = {
    'memory-lawns-1': (270, -21.0),
    'memory-lawns-2': (270, -20.5),
    'memory-lawns-3': (0, -20.5),
    'memory-lawns-4': (270, -19.0),
    'memory-lawns-5': (270, -21.5),
    'memory-lawns-6': (180, -19.0),
    'memory-lawns-6b': (180, -19.0),
    'eternal-lawns-2-west': (270, 10.0),
    'eternal-lawns-2-east': (270, 10.0),
    'eternal-lawns-3': (270, 10.0),
    'eternal-lawns-4': (270, 10.0),
    'emerald-lawns-1': (180, -19.5),
    'emerald-lawns-4': (90, -19.5),
    'gentle-acres-lawns-1': (0, -19.0),
    'estate-of-peace-1': (0, -20.5),
    'plaza-of-dignity-1': (0, -16.5),
    'plaza-of-hope-1': (0, -18.0),
}


def extract_pdf_stream(pdf_bytes: bytes, obj_num: int) -> bytes:
    pat = rf'{obj_num}\s+0\s+obj\s*<<.*?>>\s*stream\r?\n'.encode()
    m = re.search(pat, pdf_bytes, re.S)
    if not m:
        raise RuntimeError(f'PDF object {obj_num} stream not found')
    start = m.end()
    end = pdf_bytes.index(b'endstream', start)
    raw = pdf_bytes[start:end]
    if raw.endswith(b'\r\n'):
        return raw[:-2]
    if raw.endswith(b'\n'):
        return raw[:-1]
    return raw


def px_to_svg(px: float, py: float) -> tuple[float, float]:
    return (round(OFFSET_X + px * SCALE, 1), round(OFFSET_Y + py * SCALE, 1))


def fill_small_holes(mask: np.ndarray, max_hole_area: int) -> np.ndarray:
    h, w = mask.shape
    inv = ~mask
    vis = np.zeros_like(inv, dtype=bool)
    out = mask.copy()
    for y in range(h):
        for x in range(w):
            if inv[y, x] and not vis[y, x]:
                q = deque([(y, x)])
                vis[y, x] = True
                pts = []
                touches_border = False
                while q:
                    cy, cx = q.popleft()
                    pts.append((cy, cx))
                    if cy == 0 or cy == h - 1 or cx == 0 or cx == w - 1:
                        touches_border = True
                    for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                        ny, nx = cy + dy, cx + dx
                        if 0 <= ny < h and 0 <= nx < w and inv[ny, nx] and not vis[ny, nx]:
                            vis[ny, nx] = True
                            q.append((ny, nx))
                if not touches_border and len(pts) <= max_hole_area:
                    for py, px in pts:
                        out[py, px] = True
    return out


def keep_large_components(mask: np.ndarray, min_area: int) -> np.ndarray:
    h, w = mask.shape
    vis = np.zeros_like(mask, dtype=bool)
    out = np.zeros_like(mask, dtype=bool)
    for y in range(h):
        for x in range(w):
            if mask[y, x] and not vis[y, x]:
                q = deque([(y, x)])
                vis[y, x] = True
                pts = []
                while q:
                    cy, cx = q.popleft()
                    pts.append((cy, cx))
                    for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                        ny, nx = cy + dy, cx + dx
                        if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not vis[ny, nx]:
                            vis[ny, nx] = True
                            q.append((ny, nx))
                if len(pts) >= min_area:
                    for py, px in pts:
                        out[py, px] = True
    return out


def erode3(mask: np.ndarray) -> np.ndarray:
    out = np.zeros_like(mask, dtype=bool)
    out[1:-1, 1:-1] = (
        mask[0:-2, 0:-2] & mask[0:-2, 1:-1] & mask[0:-2, 2:]
        & mask[1:-1, 0:-2] & mask[1:-1, 1:-1] & mask[1:-1, 2:]
        & mask[2:, 0:-2] & mask[2:, 1:-1] & mask[2:, 2:]
    )
    return out


def dilate3(mask: np.ndarray) -> np.ndarray:
    p = np.pad(mask, 1, constant_values=False)
    return (
        p[0:-2, 0:-2] | p[0:-2, 1:-1] | p[0:-2, 2:]
        | p[1:-1, 0:-2] | p[1:-1, 1:-1] | p[1:-1, 2:]
        | p[2:, 0:-2] | p[2:, 1:-1] | p[2:, 2:]
    )


def trace_contours(mask: np.ndarray) -> list[list[tuple[float, float]]]:
    padded = np.pad(mask.astype(np.uint8), 1, constant_values=0)
    segs: dict[tuple[int, int], list[tuple[int, int]]] = {}

    def add_seg(p0: tuple[int, int], p1: tuple[int, int]) -> None:
        segs.setdefault(p0, []).append(p1)

    ys, xs = np.where(padded > 0)
    for y, x in zip(ys.tolist(), xs.tolist()):
        x0, x1 = 2 * (x - 1), 2 * x
        y0, y1 = 2 * (y - 1), 2 * y
        if padded[y - 1, x] == 0:
            add_seg((x0, y0), (x1, y0))
        if padded[y, x + 1] == 0:
            add_seg((x1, y0), (x1, y1))
        if padded[y + 1, x] == 0:
            add_seg((x1, y1), (x0, y1))
        if padded[y, x - 1] == 0:
            add_seg((x0, y1), (x0, y0))

    loops: list[list[tuple[float, float]]] = []
    while segs:
        start = next(iter(segs))
        cur = start
        loop_int: list[tuple[int, int]] = []
        prev_dir: tuple[int, int] | None = None
        while True:
            loop_int.append(cur)
            choices = segs.get(cur)
            if not choices:
                break
            if len(choices) == 1:
                nxt = choices.pop()
                del segs[cur]
            else:
                if prev_dir is not None:
                    px, py = prev_dir
                    choices.sort(key=lambda c: px * (c[1] - cur[1]) - py * (c[0] - cur[0]))
                nxt = choices.pop()
            prev_dir = (nxt[0] - cur[0], nxt[1] - cur[1])
            cur = nxt
            if cur == start:
                break

        if len(loop_int) >= 4:
            loops.append([(p[0] / 2.0, p[1] / 2.0) for p in loop_int])

    return loops


def poly_area_signed(pts: list[tuple[float, float]]) -> float:
    n = len(pts)
    if n < 3:
        return 0.0
    total = 0.0
    for i in range(n):
        x1, y1 = pts[i]
        x2, y2 = pts[(i + 1) % n]
        total += x1 * y2 - x2 * y1
    return total / 2.0


def rdp_closed(pts: list[tuple[float, float]], eps: float) -> list[tuple[float, float]]:
    if len(pts) <= 6:
        return pts

    def rdp(line: list[tuple[float, float]]) -> list[tuple[float, float]]:
        if len(line) <= 2:
            return line
        ax, ay = line[0]
        bx, by = line[-1]
        dx, dy = bx - ax, by - ay
        denom = math.hypot(dx, dy)
        best_i = -1
        best_d = -1.0
        for i in range(1, len(line) - 1):
            px, py = line[i]
            d = math.hypot(px - ax, py - ay) if denom == 0 else abs(dy * (px - ax) - dx * (py - ay)) / denom
            if d > best_d:
                best_d = d
                best_i = i
        if best_d > eps and best_i > 0:
            return rdp(line[: best_i + 1])[:-1] + rdp(line[best_i:])
        return [line[0], line[-1]]

    n = len(pts)
    ax, ay = pts[0]
    i1 = max(range(1, n), key=lambda i: (pts[i][0] - ax) ** 2 + (pts[i][1] - ay) ** 2)
    simplified = rdp(pts[: i1 + 1])[:-1] + rdp(pts[i1:] + [pts[0]])[:-1]
    return simplified if len(simplified) >= 3 else pts


def mask_to_svg_polygons(
    mask: np.ndarray,
    ds: int,
    eps_svg: float = 0.85,
    min_loop_area_px: float = 1200.0,
) -> list[list[tuple[float, float]]]:
    eps_mask = eps_svg / (SCALE * ds)
    min_mask_area = min_loop_area_px / (ds * ds)
    loops = trace_contours(mask)
    out: list[list[tuple[float, float]]] = []
    for loop in loops:
        if abs(poly_area_signed(loop)) < min_mask_area:
            continue
        simp = rdp_closed(loop, eps_mask)
        svg_pts = [px_to_svg(x * ds, y * ds) for x, y in simp]
        if len(svg_pts) >= 3:
            out.append(svg_pts)
    return out


def svg_path_from_rings(rings: Iterable[list[tuple[float, float]]]) -> str:
    return ' '.join('M' + ' L'.join(f'{x} {y}' for x, y in ring) + ' Z' for ring in rings)


def rings_to_site_polygons(rings: list[list[tuple[float, float]]]) -> list[list[list[list[float]]]]:
    """Group CCW outer rings with enclosed CW holes into SitePolygon[] (GeoJSON Polygon coordinate rings)."""
    outers: list[list[list[float]]] = []
    holes: list[list[list[float]]] = []
    for ring in rings:
        pts = [[x, y] for x, y in ring]
        # In SVG y-down coords, positive signed area = CW in screen coords? Either sign separates outer vs hole!
        # Since Marching Squares traces outer rings with positive signed area and holes with negative signed area:
        if poly_area_signed(ring) > 0:
            outers.append(pts)
        else:
            holes.append(pts)

    # Sort outers largest first, assign each hole to the smallest outer bbox containing its first point
    def bbox(r: list[list[float]]) -> tuple[float, float, float, float]:
        xs = [p[0] for p in r]
        ys = [p[1] for p in r]
        return (min(xs), min(ys), max(xs), max(ys))

    outer_polys: list[list[list[list[float]]]] = [[o] for o in outers]
    outer_boxes = [bbox(o) for o in outers]

    for h_ring in holes:
        hx, hy = h_ring[0]
        candidates = [
            (i, (b[2] - b[0]) * (b[3] - b[1]))
            for i, b in enumerate(outer_boxes)
            if b[0] <= hx <= b[2] and b[1] <= hy <= b[3]
        ]
        if candidates:
            best_i = min(candidates, key=lambda c: c[1])[0]
            outer_polys[best_i].append(h_ring)
    return outer_polys


def component_masks(binary: np.ndarray, min_area: int) -> list[tuple[int, tuple[float, float], np.ndarray]]:
    h, w = binary.shape
    vis = np.zeros_like(binary, dtype=bool)
    results: list[tuple[int, tuple[float, float], np.ndarray]] = []
    for y in range(h):
        for x in range(w):
            if binary[y, x] and not vis[y, x]:
                q = deque([(y, x)])
                vis[y, x] = True
                pts = []
                while q:
                    cy, cx = q.popleft()
                    pts.append((cy, cx))
                    for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                        ny, nx = cy + dy, cx + dx
                        if 0 <= ny < h and 0 <= nx < w and binary[ny, nx] and not vis[ny, nx]:
                            vis[ny, nx] = True
                            q.append((ny, nx))
                if len(pts) >= min_area:
                    m = np.zeros_like(binary, dtype=bool)
                    ys_p = [p[0] for p in pts]
                    xs_p = [p[1] for p in pts]
                    m[ys_p, xs_p] = True
                    results.append((len(pts), (sum(xs_p) / len(xs_p), sum(ys_p) / len(ys_p)), m))
    results.sort(key=lambda r: -r[0])
    return results


def point_in_poly_batch(pts_xy: np.ndarray, poly_xy: list[tuple[float, float]]) -> bool:
    """True if every point in pts_xy (Nx2) sits strictly inside poly_xy."""
    px = pts_xy[:, 0]
    py = pts_xy[:, 1]
    inside = np.zeros(len(px), dtype=bool)
    n = len(poly_xy)
    j = n - 1
    for i in range(n):
        xi, yi = poly_xy[i]
        xj, yj = poly_xy[j]
        cond = (yi > py) != (yj > py)
        x_int = (xj - xi) * (py - yi) / ((yj - yi) if yj != yi else 1e-12) + xi
        inside ^= cond & (px < x_int)
        j = i
    return bool(np.all(inside))


def rot90_arr(pts: np.ndarray, deg: int) -> np.ndarray:
    x, y = pts[:, 0], pts[:, 1]
    if deg == 90:
        return np.column_stack([-y, x])
    if deg == 180:
        return np.column_stack([-x, -y])
    if deg == 270:
        return np.column_stack([y, -x])
    return pts.copy()


def load_sheet_lot_points(section_id: str) -> np.ndarray:
    data = json.loads((EXTRACTED_DIR / f'{section_id}.json').read_text(encoding='utf-8'))
    rows, cols = GRID.get(section_id, (2, 10))
    pts: list[tuple[float, float]] = []
    for b in data['blocks']:
        tl, tr, br, bl = b['corners']

        def at(u: float, v: float) -> tuple[float, float]:
            tx = tl[0] + (tr[0] - tl[0]) * u
            ty = tl[1] + (tr[1] - tl[1]) * u
            bx = bl[0] + (br[0] - bl[0]) * u
            by = bl[1] + (br[1] - bl[1]) * u
            return (tx + (bx - tx) * v, ty + (by - ty) * v)

        for slot in b['slots']:
            idx = LETTERS.index(slot)
            r_i, c_i = divmod(idx, cols)
            for u, v in (
                (c_i / cols, r_i / rows),
                ((c_i + 1) / cols, r_i / rows),
                ((c_i + 1) / cols, (r_i + 1) / rows),
                (c_i / cols, (r_i + 1) / rows),
            ):
                pts.append(at(u, v))
    return np.array(pts, dtype=np.float64)


def fit_section_to_polygon(
    section_id: str,
    poly_svg: list[tuple[float, float]],
    mask_ds: np.ndarray,
    ds: int,
) -> list[float]:
    """Find largest near-uniform rotated placement fitting ALL sheet lot corners inside poly_svg."""
    rot0, base_deg = START_ORIENTATION[section_id]
    pts_raw = load_sheet_lot_points(section_id)
    pts_r = rot90_arr(pts_raw, rot0)

    # Reduce to convex hull or keep full lot corners? Convex hull vertices cover all convex extremes cleanly,
    # and we verify full pts_raw against point_in_poly_batch afterwards!
    hx = float((pts_r[:, 0].min() + pts_r[:, 0].max()) / 2.0)
    hy = float((pts_r[:, 1].min() + pts_r[:, 1].max()) / 2.0)
    pts_c = pts_r - np.array([hx, hy])

    # Shrink candidate anchor inside eroded section mask to ensure clean margin (~1.2 SVG units)
    ys_m, xs_m = np.where(erode3(mask_ds))
    if len(xs_m) == 0:
        ys_m, xs_m = np.where(mask_ds)
    anchor_svg_x = OFFSET_X + float(xs_m.mean()) * ds * SCALE
    anchor_svg_y = OFFSET_Y + float(ys_m.mean()) * ds * SCALE

    # Sample local candidate offsets around eroded mask centroid
    # Distance-like candidate offsets in rotated/park coordinates
    poly_xs = [p[0] for p in poly_svg]
    poly_ys = [p[1] for p in poly_svg]
    poly_w = max(poly_xs) - min(poly_xs)
    poly_h = max(poly_ys) - min(poly_ys)
    r_w = float(pts_c[:, 0].max() - pts_c[:, 0].min())
    r_h = float(pts_c[:, 1].max() - pts_c[:, 1].min())
    s_hi0 = max(poly_w, poly_h) / max(min(r_w, r_h), 1.0) * 1.4

    # Pick eroded mask interior grid anchors (~9 candidate centers)
    anchors = [(anchor_svg_x, anchor_svg_y)]
    y_min_m, y_max_m = int(ys_m.min()), int(ys_m.max())
    x_min_m, x_max_m = int(xs_m.min()), int(xs_m.max())
    for fy in (0.38, 0.5, 0.62):
        for fx in (0.38, 0.5, 0.62):
            my = int(y_min_m + (y_max_m - y_min_m) * fy)
            mx = int(x_min_m + (x_max_m - x_min_m) * fx)
            if mask_ds[my, mx]:
                anchors.append((OFFSET_X + mx * ds * SCALE, OFFSET_Y + my * ds * SCALE))

    # Build slightly inset polygon (towards centroid by 1.2 SVG units) for safe road clearance
    pcx = sum(poly_xs) / len(poly_xs)
    pcy = sum(poly_ys) / len(poly_ys)
    inset_poly = []
    for px, py in poly_svg:
        dx, dy = pcx - px, pcy - py
        d = math.hypot(dx, dy) or 1.0
        inset_poly.append((px + dx / d * 1.35, py + dy / d * 1.35))

    best: tuple[float, float, float, float, float, float] | None = None
    # Subsample boundary corners for fast feasibility checks during search, then verify ALL pts_c
    # Sort by angle from center & take unique outer perimeter + full pts_c
    r_mat = {0: (1, 0, 0, 1), 90: (0, -1, 1, 0), 180: (-1, 0, 0, -1), 270: (0, 1, -1, 0)}[rot0]

    for k in range(-12, 13):
        theta = base_deg + k * 0.5
        rad = math.radians(theta)
        cr, sr = math.cos(rad), math.sin(rad)
        for aspect in (0.92, 0.96, 1.0, 1.04, 1.08):
            ax_f = math.sqrt(aspect)
            ay_f = 1.0 / ax_f
            unit_x = cr * (pts_c[:, 0] * ax_f) - sr * (pts_c[:, 1] * ay_f)
            unit_y = sr * (pts_c[:, 0] * ax_f) + cr * (pts_c[:, 1] * ay_f)
            unit = np.column_stack([unit_x, unit_y])

            for acx, acy in anchors:
                lo = (best[0] * 0.98) if best else 0.0
                hi = s_hi0
                if lo > 0:
                    test_pts = unit * lo + np.array([acx, acy])
                    if not point_in_poly_batch(test_pts, inset_poly):
                        continue
                for _ in range(16):
                    mid = (lo + hi) / 2.0
                    test_pts = unit * mid + np.array([acx, acy])
                    if point_in_poly_batch(test_pts, inset_poly):
                        lo = mid
                    else:
                        hi = mid
                score = lo * (1.0 - 0.02 * abs(math.log(aspect))) * (1.0 - 0.0005 * abs(k * 0.5))
                if lo > 0 and (best is None or score > best[5]):
                    best = (lo, theta, aspect, acx, acy, score)

    assert best is not None, f'Could not fit {section_id} inside polygon'
    s, theta, aspect, acx, acy, _ = best
    rad = math.radians(theta)
    cr, sr = math.cos(rad), math.sin(rad)
    ax = s * math.sqrt(aspect)
    ay = s / math.sqrt(aspect)
    m00, m01 = cr * ax, -sr * ay
    m10, m11 = sr * ax, cr * ay
    a = m00 * r_mat[0] + m01 * r_mat[2]
    b = m00 * r_mat[1] + m01 * r_mat[3]
    d = m10 * r_mat[0] + m11 * r_mat[2]
    e = m10 * r_mat[1] + m11 * r_mat[3]
    c = acx - (m00 * hx + m01 * hy)
    f = acy - (m10 * hx + m11 * hy)

    # Final verification against actual un-inset poly_svg
    final_pts = np.column_stack([
        a * pts_raw[:, 0] + b * pts_raw[:, 1] + c,
        d * pts_raw[:, 0] + e * pts_raw[:, 1] + f,
    ])
    assert point_in_poly_batch(final_pts, poly_svg), f'{section_id} final placement escaped boundary'
    return [a, b, c, d, e, f]


def dist_to_segment_grid(xs_px: np.ndarray, ys_px: np.ndarray, ax: float, ay: float, bx: float, by: float) -> np.ndarray:
    dx, dy = bx - ax, by - ay
    denom = dx * dx + dy * dy or 1.0
    t = np.clip(((xs_px - ax) * dx + (ys_px - ay) * dy) / denom, 0.0, 1.0)
    proj_x = ax + t * dx
    proj_y = ay + t * dy
    return np.hypot(xs_px - proj_x, ys_px - proj_y)


def main() -> None:
    pdf_bytes = PDF_PATH.read_bytes()
    img = Image.open(io.BytesIO(extract_pdf_stream(pdf_bytes, 10))).convert('RGB')
    w, h = img.size
    assert (w, h) == (IMG_W, IMG_H), f'Unexpected dimensions {(w, h)}'
    rgb = np.array(img)
    alpha = np.frombuffer(zlib.decompress(extract_pdf_stream(pdf_bytes, 11)), dtype=np.uint8).reshape((h, w))

    ds = 2
    rgb_ds = rgb[::ds, ::ds]
    alpha_ds = alpha[::ds, ::ds]
    mh, mw = alpha_ds.shape
    r = rgb_ds[:, :, 0].astype(np.int16)
    g = rgb_ds[:, :, 1].astype(np.int16)
    b = rgb_ds[:, :, 2].astype(np.int16)
    opaque = alpha_ds > 128

    light_raw = opaque & (np.abs(r - g) < 12) & (np.abs(g - b) < 12) & (r > 190)
    light_strip_region = np.zeros_like(light_raw, dtype=bool)
    light_strip_region[:, : 800 // ds] = True
    strip_mask = dilate3(erode3(fill_small_holes(light_raw & light_strip_region, 1200)))
    strip_mask = keep_large_components(strip_mask, 800)

    road_raw = opaque & (np.abs(g - r) <= 9) & (g - b <= 32) & (r < 180) & (~light_raw)
    road_clean = fill_small_holes(keep_large_components(road_raw, 1500), 400)
    road_rings = mask_to_svg_polygons(road_clean, ds=ds, eps_svg=0.9, min_loop_area_px=1200.0)

    xs_grid = np.arange(mw)[None, :] * ds
    ys_grid = np.arange(mh)[:, None] * ds
    grass_raw = opaque & (g - r > 12) & (g - b > 24) & (~light_raw)
    reserve_candidate = grass_raw & (xs_grid >= 2055) & (ys_grid >= 640) & (ys_grid <= 1300)
    reserve_mask = fill_small_holes(dilate3(keep_large_components(erode3(reserve_candidate), 4000)), 5000)
    reserve_rings = mask_to_svg_polygons(reserve_mask, ds=ds, eps_svg=0.9, min_loop_area_px=2000.0)

    lawn_eroded = erode3(grass_raw)
    raw_comps = component_masks(lawn_eroded, min_area=900)

    def find_comp_near(target_x: float, target_y: float) -> np.ndarray:
        best_d = 1e18
        best_m = None
        for _, (cx, cy), m in raw_comps:
            d = (cx * ds - target_x) ** 2 + (cy * ds - target_y) ** 2
            if d < best_d:
                best_d = d
                best_m = m
        assert best_m is not None
        return dilate3(fill_small_holes(best_m, 4000))

    m_ml1 = find_comp_near(628, 536)
    m_ml2 = find_comp_near(655, 785)
    m_ml3 = find_comp_near(740, 1006)
    m_ml4 = find_comp_near(894, 857)
    m_ml5 = find_comp_near(873, 500)
    m_ml6_all = find_comp_near(1140, 1124)
    m_el1 = find_comp_near(1084, 815)
    m_el2 = find_comp_near(1118, 649)
    m_el3 = find_comp_near(1284, 681)
    m_el4 = find_comp_near(1248, 850)
    m_ga1 = find_comp_near(1201, 428)
    m_top_strip = find_comp_near(1495, 170)
    m_em1 = find_comp_near(1529, 924)
    m_east_curve = find_comp_near(1881, 782)
    m_pod1 = find_comp_near(1639, 1166)
    m_eop1 = find_comp_near(1261, 1328)
    m_pass_1 = find_comp_near(1434, 407)
    m_pass_2 = find_comp_near(1655, 342)
    m_pass_3 = find_comp_near(1967, 486)

    rad21 = math.radians(-21.0)
    v_ml6 = -xs_grid * math.sin(rad21) + ys_grid * math.cos(rad21)
    v_split = float(np.percentile(v_ml6[m_ml6_all], 55))
    gap = 4.0
    m_ml6a = m_ml6_all & (v_ml6 <= v_split - gap)
    m_ml6b = m_ml6_all & (v_ml6 >= v_split + gap)

    line_hope = (xs_grid - 1268.0) + 0.36 * (ys_grid - 280.0)
    m_poh1 = keep_large_components(m_top_strip & (line_hope <= -6.0), 400)
    m_top_east_passive = keep_large_components(m_top_strip & (line_hope >= 6.0), 400)

    v_ec_split = float(np.percentile(v_ml6[m_east_curve], 72))
    m_east_upper_passive = keep_large_components(m_east_curve & (v_ml6 <= v_ec_split - gap), 400)
    m_em4 = keep_large_components(m_east_curve & (v_ml6 >= v_ec_split + gap), 400)

    section_masks: dict[str, np.ndarray] = {
        'memory-lawns-1': m_ml1,
        'memory-lawns-2': m_ml2,
        'memory-lawns-3': m_ml3,
        'memory-lawns-4': m_ml4,
        'memory-lawns-5': m_ml5,
        'memory-lawns-6': m_ml6a,
        'memory-lawns-6b': m_ml6b,
        'eternal-lawns-2-west': m_el1,
        'eternal-lawns-2-east': m_el2,
        'eternal-lawns-3': m_el3,
        'eternal-lawns-4': m_el4,
        'gentle-acres-lawns-1': m_ga1,
        'plaza-of-hope-1': m_poh1,
        'emerald-lawns-1': m_em1,
        'emerald-lawns-4': m_em4,
        'plaza-of-dignity-1': m_pod1,
        'estate-of-peace-1': m_eop1,
    }
    passive_masks = [m_pass_1, m_pass_2, m_pass_3, m_top_east_passive, m_east_upper_passive]

    section_polys: dict[str, list[tuple[float, float]]] = {}
    section_labels_svg: dict[str, tuple[float, float]] = {}

    for sid, m in section_masks.items():
        rings = mask_to_svg_polygons(m, ds=ds, eps_svg=0.8, min_loop_area_px=600.0)
        assert rings, f'No polygon extracted for {sid}'
        outer = max(rings, key=lambda r_pts: abs(poly_area_signed(r_pts)))
        section_polys[sid] = outer
        ys_m, xs_m = np.where(m)
        section_labels_svg[sid] = px_to_svg(float(xs_m.mean()) * ds, float(ys_m.mean()) * ds)

    # Fit every section's sheet lots inside its PDF polygon
    fits: dict[str, list[float]] = {}
    for sid in START_ORIENTATION:
        mat = fit_section_to_polygon(sid, section_polys[sid], section_masks[sid], ds)
        fits[sid] = mat
        print(f'Fitted {sid:22s}: [{", ".join(f"{v:.5f}" for v in mat)}]')

    # Write src/data/sectionFits.ts
    fit_lines = [
        '/**',
        " * Placement of each section's sheet lots inside its lawn on the park overview.",
        ' *',
        ' * GENERATED by scripts/site-plan/extract_from_pdf.py directly from docs/park-overview.pdf.',
        ' * overview (x, y) = (a*sx + b*sy + c, d*sx + e*sy + f) for sheet point (sx, sy), both in SVG space (y down).',
        ' */',
        'export const SECTION_FITS: Record<string, [number, number, number, number, number, number]> = {',
    ]
    for sid, mat in fits.items():
        fit_lines.append(f"  '{sid}': [{', '.join(f'{v:.6f}' for v in mat)}],")
    fit_lines.append('}\n')
    FITS_OUT.write_text('\n'.join(fit_lines), encoding='utf-8')
    print(f'Wrote {FITS_OUT}')

    # Partition road_clean across named park roads cleanly by nearest axis segment
    road_defs = [
        ('macarthur', 'MacArthur Highway', None, 'highway', [(190, 330), (355, 625), (485, 925), (665, 1480)]),
        ('carnation', 'Carnation Avenue', 10, 'road', [(460, 695), (760, 720), (1048, 705)]),
        ('orchids', 'Orchids Road', 8, 'road', [(1050, 750), (1185, 615), (1320, 750), (1185, 885), (1050, 750)]),
        ('hydrangea', 'Hydrangea Road', 10, 'road', [(1115, 620), (965, 290)]),
        ('gardenia', 'Gardenia Drive', 8, 'road', [(1225, 880), (1395, 1320)]),
        ('calla', 'Calla Lily Road', 8, 'road', [(1320, 725), (2050, 465)]),
        ('rose', 'Rose Lane', 7, 'road', [(1440, 145), (1815, 1135)]),
        ('chrysanthemum', 'Chrysanthemum Lane', 8, 'road', [(965, 285), (1800, 55), (2210, 740)]),
        ('tulip', 'Tulip Drive', 8, 'road', [(1240, 1450), (2055, 1130), (2120, 920), (2095, 740)]),
        ('perimeter-west', 'West Perimeter Road', None, 'road', [(430, 665), (965, 285)]),
        ('access-ml1-ml5', 'Lawn 1 Access Road', None, 'road', [(675, 420), (795, 675)]),
        ('access-ml2-ml4', 'Lawn 2 Access Road', None, 'road', [(695, 690), (815, 1020)]),
        ('access-ml3-ml4', 'Lawn 4 Access Road', None, 'road', [(565, 925), (790, 845), (1050, 880)]),
        ('east-divider', 'Park East Avenue', None, 'road', [(1250, 220), (1440, 680)]),
    ]

    ry, rx = np.where(road_clean)
    rx_px = rx.astype(np.float64) * ds
    ry_px = ry.astype(np.float64) * ds
    dists = np.empty((len(road_defs), len(rx)), dtype=np.float64)
    for idx, (_, _, _, _, pts_px) in enumerate(road_defs):
        d_min = np.full(len(rx), 1e12, dtype=np.float64)
        for i in range(len(pts_px) - 1):
            d_seg = dist_to_segment_grid(rx_px, ry_px, *pts_px[i], *pts_px[i + 1])
            d_min = np.minimum(d_min, d_seg)
        dists[idx] = d_min
    owner_idx = np.argmin(dists, axis=0)

    park_roads_ts: list[str] = []
    for idx, (rid, rname, row_m, kind, pts_px) in enumerate(road_defs):
        sub_mask = np.zeros_like(road_clean, dtype=bool)
        sel = owner_idx == idx
        sub_mask[ry[sel], rx[sel]] = True
        sub_rings = mask_to_svg_polygons(sub_mask, ds=ds, eps_svg=0.9, min_loop_area_px=200.0)
        site_polys = rings_to_site_polygons(sub_rings)
        axis_svg = [list(px_to_svg(x, y)) for x, y in pts_px]
        row_str = 'null' if row_m is None else str(row_m)
        park_roads_ts.append(
            f"  {{\n    id: '{rid}',\n    name: '{rname}',\n    rowMeters: {row_str},\n    kind: '{kind}',\n"
            f'    axis: {json.dumps(axis_svg)},\n    surface: {json.dumps(site_polys)},\n    centerlines: [],\n  }}'
        )

    street_outline_polys = rings_to_site_polygons(road_rings)
    hw_dash_line = [list(px_to_svg(x, y)) for x, y in road_defs[0][4]]
    net_ts = f"""/**
 * Mt. Zion Memorial Park (Rosales) — Level 1 road network extracted from docs/park-overview.pdf.
 *
 * GENERATED by scripts/site-plan/extract_from_pdf.py — do not edit by hand.
 * Units: 1000x800 site-plan SVG space (x right, y down). Convert with svgToLeaflet().
 */

export type SitePoint = [number, number]
export type SiteRing = SitePoint[]
/** Exterior ring first, then holes. */
export type SitePolygon = SiteRing[]

export interface ParkRoad {{
  id: string
  name: string
  rowMeters: number | null
  kind: 'highway' | 'road'
  axis: SitePoint[]
  surface: SitePolygon[]
  centerlines: SitePoint[][]
}}

export interface ParkJunction {{
  road: string
  end: 'start' | 'end'
  target: string
  type: 'corner' | 'tee' | 'path'
  point: SitePoint
}}

export const PARK_ROADS: ParkRoad[] = [
{','.join(park_roads_ts)}
]

export const PARK_STREET_OUTLINE: SitePolygon[] = {json.dumps(street_outline_polys)}

export const PARK_PATHWALK_AXES: Array<{{ id: string; axis: SitePoint[] }}> = []
export const PARK_PATHWALK_SURFACE: SitePolygon[] = []
export const PARK_HIGHWAY_DASHES: SitePoint[][] = [{json.dumps(hw_dash_line)}]
export const PARK_JUNCTIONS: ParkJunction[] = []
"""
    NET_OUT.write_text(net_ts, encoding='utf-8')
    print(f'Wrote {NET_OUT}')

    # Context lawns + passive lawns + Admin/Chapel strip + Landmarks + GeoJSON for MapLibre
    all_lawn_svg_rings: list[list[tuple[float, float]]] = []
    for m in [*section_masks.values(), *passive_masks]:
        rings = mask_to_svg_polygons(m, ds=ds, eps_svg=0.9, min_loop_area_px=600.0)
        if rings:
            all_lawn_svg_rings.append(max(rings, key=lambda r_pts: abs(poly_area_signed(r_pts))))

    passive_svg_rings: list[list[tuple[float, float]]] = []
    for m in passive_masks:
        rings = mask_to_svg_polygons(m, ds=ds, eps_svg=0.9, min_loop_area_px=600.0)
        if rings:
            passive_svg_rings.append(max(rings, key=lambda r_pts: abs(poly_area_signed(r_pts))))

    strip_rings = mask_to_svg_polygons(strip_mask, ds=ds, eps_svg=1.0, min_loop_area_px=1000.0)

    admin_mask = strip_mask & (ys_grid < 670)
    chapel_mask = strip_mask & (ys_grid >= 750) & (ys_grid <= 980)
    adm_y, adm_x = np.where(admin_mask)
    chp_y, chp_x = np.where(chapel_mask)
    admin_svg = px_to_svg(float(adm_x.mean()) * ds, float(adm_y.mean()) * ds)
    gate_svg = px_to_svg(445.0, 695.0)
    chapel_svg = px_to_svg(float(chp_x.mean()) * ds, float(chp_y.mean()) * ds)
    reserve_svg = px_to_svg(2310.0, 916.0)
    hub_svg = px_to_svg(1185.0, 750.0)

    road_label_specs = [
        (485, 925, 63, 'MACARTHUR HIGHWAY', 'highway', [(355, 625), (625, 1340)]),
        (895, 675, 11, 'CARNATION AVENUE', 'road', [(555, 685), (1035, 705)]),
        (1105, 578, -68, 'ORCHIDS ROAD', 'road', [(1055, 725), (1165, 610)]),
        (1450, 825, 112, 'ORCHIDS ROAD', 'road', [(1320, 735), (1210, 880)]),
        (1112, 392, 69, 'HYDRANGEA ROAD', 'road', [(965, 290), (1115, 620)]),
        (1585, 646, -21, 'CALLA LILY ROAD', 'road', [(1320, 725), (1940, 505)]),
        (1340, 1085, 69, 'GARDENIA DRIVE', 'road', [(1225, 880), (1395, 1320)]),
        (1615, 1298, -21, 'TULIP DRIVE', 'road', [(1395, 1385), (1985, 1155)]),
        (2115, 965, -75, 'TULIP DRIVE', 'road', [(2085, 1110), (2115, 800)]),
        (1522, 345, 69, 'ROSE LANE', 'road', [(1440, 145), (1595, 560)]),
        (1718, 868, 69, 'ROSE LANE', 'road', [(1630, 650), (1805, 1105)]),
        (1930, 480, 52, 'CHRYSANTHEMUM LANE', 'road', [(1800, 140), (2100, 620)]),
    ]

    geo_road_labels = [
        {
            'text': text,
            'kind': kind,
            'line': [list(px_to_svg(x, y)) for x, y in line_pts],
        }
        for _, _, _, text, kind, line_pts in road_label_specs
    ]

    rx0, ry0 = px_to_svg(2201, 856)
    rx1, ry1 = px_to_svg(2418, 976)
    # Clean Admin and Chapel building footprints inside the strip
    adm_cx, adm_cy = admin_svg
    chp_cx, chp_cy = chapel_svg
    buildings = [
        [[[round(adm_cx - 10, 1), round(adm_cy - 6, 1)], [round(adm_cx + 10, 1), round(adm_cy - 13, 1)],
          [round(adm_cx + 14, 1), round(adm_cy + 2, 1)], [round(adm_cx - 6, 1), round(adm_cy + 9, 1)]]],
        [[[round(chp_cx - 11, 1), round(chp_cy - 7, 1)], [round(chp_cx + 11, 1), round(chp_cy - 14, 1)],
          [round(chp_cx + 16, 1), round(chp_cy + 5, 1)], [round(chp_cx - 6, 1), round(chp_cy + 12, 1)]]],
    ]

    geo_ts = f"""/**
 * Mt. Zion Memorial Park (Rosales) — Level 1 site artwork as vector geometry for MapLibre GL.
 *
 * GENERATED by scripts/site-plan/extract_from_pdf.py directly from docs/park-overview.pdf.
 * Units: 1000x800 site-plan SVG space (x right, y down).
 */
import type {{ SitePoint, SitePolygon }} from './parkNetwork'

export const SITE_GROUND: SitePolygon[] = []
export const SITE_CONTEXT_LAWNS: SitePolygon[] = {json.dumps(rings_to_site_polygons(all_lawn_svg_rings))}
export const SITE_UTILITY: SitePolygon[] = []
export const SITE_RESERVE: SitePolygon[] = {json.dumps(rings_to_site_polygons(reserve_rings))}
export const SITE_PADS: SitePolygon[] = {json.dumps(rings_to_site_polygons(strip_rings))}
export const SITE_BUILDINGS: SitePolygon[] = {json.dumps(buildings)}
export const SITE_PROPERTY_LINE: SitePoint[] = [{json.dumps(list(px_to_svg(445, 530)))}, {json.dumps(list(px_to_svg(1790, 50)))}]
export const SITE_TREES: Array<[number, number, number]> = []
export const SITE_ROAD_LABELS: Array<{{ text: string; kind: 'highway' | 'road'; line: SitePoint[] }}> = {json.dumps(geo_road_labels)}
export const SITE_ROUNDABOUT = {{ center: {json.dumps(list(hub_svg))} as SitePoint, ringRadius: 48, hub: {json.dumps(list(hub_svg))} as SitePoint }}
export const SITE_UTILITY_LABEL = {{ text: 'RESERVE AREA', at: {json.dumps(list(reserve_svg))} as SitePoint, rotate: 0 }}
"""
    GEO_OUT.write_text(geo_ts, encoding='utf-8')
    print(f'Wrote {GEO_OUT}')

    # Write src/data/parkSitePlanArt.ts (for Leaflet ParkOverviewMap)
    road_labels_svg = []
    for px, py, rot, text, kind, _ in road_label_specs:
        sx, sy = px_to_svg(px, py)
        cls = 'hwy' if kind == 'highway' else 'rd'
        road_labels_svg.append(
            f'<text class="{cls}" transform="translate({sx} {sy}) rotate({rot})">{text}</text>'
        )

    roads_d = svg_path_from_rings(road_rings)
    reserve_d = svg_path_from_rings(reserve_rings)
    lawns_d = svg_path_from_rings(all_lawn_svg_rings)
    strip_d = svg_path_from_rings(strip_rings)

    base_svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 800" width="1000" height="800">
  <defs>
    <pattern id="g-minor" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M10 0H0V10" fill="none" stroke="#EAEFED" stroke-width="0.5"/></pattern>
    <pattern id="g-major" width="50" height="50" patternUnits="userSpaceOnUse"><rect width="50" height="50" fill="url(#g-minor)"/><path d="M50 0H0V50" fill="none" stroke="#DCE3DF" stroke-width="0.8"/></pattern>
    <pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V7" stroke="#A3B3AA" stroke-width="0.8"/></pattern>
    <style>
      text {{ font-family: Inter, 'Segoe UI', system-ui, sans-serif; }}
      .tb {{ font-size: 7px; letter-spacing: 0.8px; fill: #525B60; }}
    </style>
  </defs>
  <rect width="1000" height="800" fill="#FAFAFA"/>
  <rect width="1000" height="800" fill="url(#g-major)"/>
  <rect x="12" y="12" width="976" height="776" rx="14" fill="none" stroke="#D8E0DC" stroke-width="1.2"/>
  <path d="{reserve_d}" fill="#E3EDE6" stroke="#9AA8A1" stroke-width="1.1"/>
  <path d="{reserve_d}" fill="url(#hatch)" opacity="0.55"/>
  <rect x="{rx0}" y="{ry0}" width="{round(rx1 - rx0, 1)}" height="{round(ry1 - ry0, 1)}" rx="2" fill="none" stroke="#FFFFFF" stroke-width="1.2" opacity="0.9"/>
  <path d="{roads_d}" fill="#D5DDD9" fill-rule="evenodd" stroke="#9AA8A1" stroke-width="1.2" stroke-linejoin="round"/>
  <path d="{lawns_d}" fill="#E8EFEA" stroke="#BFD0C6" stroke-width="1"/>
  <path d="{strip_d}" fill="#FFFFFF" stroke="#9AA8A1" stroke-width="1.1" stroke-linejoin="round"/>
  <circle cx="{hub_svg[0]}" cy="{hub_svg[1]}" r="4.5" fill="#FFFFFF" stroke="#C5A059" stroke-width="1.4"/>
  <g transform="translate(942, 74)">
    <circle r="22" fill="#FFFFFF" stroke="#D8E0DC" stroke-width="1.5"/>
    <polygon points="0,-16 5,0 0,-4 -5,0" fill="#2E5E4E"/>
    <polygon points="0,16 5,0 0,4 -5,0" fill="#C5A059"/>
    <text y="-26" font-size="10" font-weight="700" fill="#2E5E4E" text-anchor="middle">N</text>
  </g>
  <g transform="translate(650, 718)">
    <rect width="326" height="58" rx="6" fill="#FFFFFF" fill-opacity="0.94" stroke="#CFDAD4"/>
    <line x1="0" y1="24" x2="326" y2="24" stroke="#E1E8E4"/>
    <line x1="186" y1="24" x2="186" y2="58" stroke="#E1E8E4"/>
    <text x="12" y="16" font-family="Newsreader, Georgia, serif" font-size="12" font-weight="600" fill="#1A1D20">Mt. Zion Memorial Park · Rosales</text>
    <text class="tb" x="314" y="16" text-anchor="end" fill="#2E5E4E" font-weight="700">SITE PLAN</text>
    <text class="tb" x="12" y="38">Brgy. Palakipak, Rosales, Pangasinan</text>
    <text class="tb" x="12" y="50" fill="#7A858C">Extracted from official park site plan PDF</text>
    <text class="tb" x="198" y="38">PHASE 1 · 47,001.00 SQM</text>
    <text class="tb" x="198" y="50">PHASE 2 · 37,382.00 SQM</text>
  </g>
</svg>'''.strip()

    labels_svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 800" width="1000" height="800">
  <defs>
    <style>
      text {{ font-family: Inter, 'Segoe UI', system-ui, sans-serif; text-anchor: middle; dominant-baseline: central; }}
      .rd {{ font-size: 6.4px; font-weight: 700; letter-spacing: 1px; fill: #3D4843; stroke: #F4F7F5; stroke-width: 2.2px; stroke-linejoin: round; paint-order: stroke; }}
      .hwy {{ font-size: 8.8px; font-weight: 700; letter-spacing: 2.1px; fill: #3D4843; stroke: #F4F7F5; stroke-width: 2.6px; stroke-linejoin: round; paint-order: stroke; }}
    </style>
  </defs>
  {''.join(road_labels_svg)}
</svg>'''.strip()

    art_ts = f'''/**
 * Mt. Zion Memorial Park (Rosales) — Level 1 site-plan artwork (1000x800 SVG space).
 *
 * GENERATED by scripts/site-plan/extract_from_pdf.py directly from docs/park-overview.pdf.
 */

function toDataUri(svg: string): string {{
  return `data:image/svg+xml;charset=utf-8,${{encodeURIComponent(svg)}}`
}}

const SITE_PLAN_BASE_SVG = `
{base_svg}
`.trim()

const SITE_PLAN_LABELS_SVG = `
{labels_svg}
`.trim()

export const SITE_PLAN_BASE_URI = toDataUri(SITE_PLAN_BASE_SVG)
export const SITE_PLAN_LABELS_URI = toDataUri(SITE_PLAN_LABELS_SVG)
'''
    ART_OUT.write_text(art_ts, encoding='utf-8')
    print(f'Wrote {ART_OUT}')

    # Update src/data/sections.ts overviewPolygonCoords & labelPosition in-place cleanly
    sec_text = SECTIONS_FILE.read_text(encoding='utf-8')
    for sid, pts in section_polys.items():
        lx, ly = section_labels_svg[sid]
        pts_lines = ',\n'.join(f'      [{x}, {y}]' for x, y in pts)
        pattern = re.compile(
            rf"(id:\s*'{re.escape(sid)}'[\s\S]*?overviewPolygonCoords:\s*poly\(\[)[\s\S]*?(\]\),\s*labelPosition:\s*svgToLeaflet\()[^)]+(\))",
        )
        m = pattern.search(sec_text)
        if not m:
            raise RuntimeError(f'Could not find section {sid} in {SECTIONS_FILE}')
        replacement = f"{m.group(1)}\n{pts_lines},\n    {m.group(2)}{lx}, {ly}{m.group(3)}"
        sec_text = sec_text[: m.start()] + replacement + sec_text[m.end() :]

    SECTIONS_FILE.write_text(sec_text, encoding='utf-8')
    print(f'Updated {SECTIONS_FILE} ({len(section_polys)} sections)')
    print('\nLandmarks (SVG x, y):')
    print(f'  Admin Office : {admin_svg}')
    print(f'  Main Gate    : {gate_svg}')
    print(f'  Chapel       : {chapel_svg}')
    print(f'  Reserve Area : {reserve_svg}')


if __name__ == '__main__':
    main()
