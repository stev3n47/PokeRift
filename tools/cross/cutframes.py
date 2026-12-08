"""Cut the separate poses out of a ripped sprite sheet.

Keys out the sheet's background (the colours that fill most of its border, and
transparency; if that leaves one region spanning most of the sheet, also the
colours that fill most of the sheet), finds each connected pose, unpacks frames drawn inside a
solid-colour box (Street Fighter Alpha 3's magenta boxes), drops text labels
(glyphs that are almost all near-white), and returns the poses in reading
order: rows top to bottom, then left to right.
"""
import sys
import numpy as np
from PIL import Image


def background(a):
    """Colours that cover at least 8% of the sheet's border."""
    h, w = a.shape[:2]
    ring = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]])
    ring = ring[ring[:, 3] > 0][:, :3]
    if not len(ring):
        return []
    cols, counts = np.unique(ring, axis=0, return_counts=True)
    return [tuple(c) for c, n in zip(cols, counts) if n >= 0.08 * len(ring)]


def label(mask):
    """8-connected components of a boolean mask: (labels array, count). Union-find over row runs."""
    h, w = mask.shape
    runs, parent = [], []
    def find(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i
    prev = []
    for y in range(h):
        row = mask[y]
        if not row.any():
            prev = []
            continue
        d = np.diff(np.concatenate(([0], row.view(np.int8), [0])))
        starts, ends = np.flatnonzero(d == 1), np.flatnonzero(d == -1)
        cur = []
        j = 0
        for s, e in zip(starts, ends):
            i = len(runs)
            runs.append((y, s, e))
            parent.append(i)
            while j < len(prev) and runs[prev[j]][2] < s:
                j += 1
            k = j
            while k < len(prev) and runs[prev[k]][1] <= e:
                a, b = find(i), find(prev[k])
                if a != b:
                    parent[max(a, b)] = min(a, b)
                k += 1
            cur.append(i)
        prev = cur
    lab = np.zeros((h, w), np.int32)
    ids = {}
    for i, (y, s, e) in enumerate(runs):
        r = find(i)
        lab[y, s:e] = ids.setdefault(r, len(ids) + 1)
    return lab, len(ids)


def boxes(lab, n):
    """Bounding box and pixel count of each label: list of (x0, y0, x1, y1, count)."""
    out = []
    ys, xs = np.nonzero(lab)
    ls = lab[ys, xs]
    order = np.argsort(ls, kind='stable')
    ys, xs, ls = ys[order], xs[order], ls[order]
    cuts = np.flatnonzero(np.diff(ls)) + 1
    for yy, xx in zip(np.split(ys, cuts), np.split(xs, cuts)):
        out.append((int(xx.min()), int(yy.min()), int(xx.max()) + 1, int(yy.max()) + 1, len(xx)))
    return out


def is_glyph(a, lab, k, b):
    x0, y0, x1, y1, _ = b
    px = a[y0:y1, x0:x1][lab[y0:y1, x0:x1] == k][:, :3]
    white = (px.min(axis=1) >= 200).mean() >= 0.9
    # label text, and the thin separator / underline rules Sonic Battle sheets draw between groups
    if white and ((y1 - y0) <= 24 or (x1 - x0) <= 2 or (y1 - y0) <= 2):
        return True
    # small white captions with a black drop shadow (some Street Fighter Alpha 3 sheets)
    pure_w, pure_k = (px.min(axis=1) >= 250), (px.max(axis=1) <= 8)
    return (y1 - y0) <= 12 and bool((pure_w | pure_k).all()) and pure_w.mean() >= 0.4


def unbox(a, b):
    """If the region is a solid-colour box with a pose inside, key that colour and return the pose's tight box."""
    x0, y0, x1, y1, _ = b
    sub = a[y0:y1, x0:x1]
    ring = np.concatenate([sub[0], sub[-1], sub[:, 0], sub[:, -1]])[:, :4]
    cols, counts = np.unique(ring, axis=0, return_counts=True)
    c = cols[counts.argmax()]
    if counts.max() < 0.8 * len(ring) or c[3] == 0:
        return None
    fill = np.all(sub == c, axis=2)
    if fill.mean() < 0.3:
        return None
    pose = ~fill & (sub[:, :, 3] > 0)
    if not pose.any():
        return None
    ys, xs = np.nonzero(pose)
    return (x0 + xs.min(), y0 + ys.min(), x0 + xs.max() + 1, y0 + ys.max() + 1), tuple(int(v) for v in c[:3])


def fill_colours(a, share=0.2):
    """Colours that cover at least `share` of the whole sheet (a backdrop that does not reach the border)."""
    op = a[a[:, :, 3] > 0][:, :3]
    if not len(op):
        return []
    cols, counts = np.unique(op, axis=0, return_counts=True)
    return [tuple(c) for c, n in zip(cols, counts) if n >= share * a.shape[0] * a.shape[1]]


def cut(path, min_px=40, gap=3, apart=False):
    """apart: keep poses that came out of separate solid-colour boxes apart, however close the boxes sit
    (sheets whose boxes are drawn edge to edge, where joining near poses would merge whole rows)."""
    im = Image.open(path).convert('RGBA')
    a = np.array(im)
    bg = background(a)
    keyed = a[:, :, 3] == 0
    for c in bg:
        keyed |= np.all(a[:, :, :3] == c, axis=2)
    lab, n = label(~keyed)
    bs = boxes(lab, n)
    if any((b[2] - b[0]) * (b[3] - b[1]) > 0.5 * a.shape[0] * a.shape[1] for b in bs):
        # One region spans most of the sheet: the border is a frame line in another colour than the backdrop
        # (some Street Fighter Alpha 3 sheets), so key the colours that fill the sheet too.
        bg = bg + [c for c in fill_colours(a) if c not in bg]
        for c in bg:
            keyed |= np.all(a[:, :, :3] == c, axis=2)
        lab, n = label(~keyed)
        bs = boxes(lab, n)
    frames = []
    for k, b in enumerate(bs, 1):
        if b[4] < min_px or is_glyph(a, lab, k, b):
            continue
        ub = unbox(a, b)
        if ub:
            (x0, y0, x1, y1), fill = ub
            frames.append({'box': [int(x0), int(y0), int(x1), int(y1)], 'key': [list(map(int, c)) for c in bg] + [list(fill)],
                           'boxed': apart})
        else:
            frames.append({'box': list(b[:4]), 'key': [list(map(int, c)) for c in bg]})
    frames = absorb(merge(frames, gap))
    return a, order(frames)


def area(f):
    return (f['box'][2] - f['box'][0]) * (f['box'][3] - f['box'][1])


def absorb(frames, reach=14):
    """Fold small pieces (a detached hair spike or blade) into the nearest pose within `reach` pixels."""
    if len(frames) < 3:
        return frames
    med = sorted(area(f) for f in frames)[len(frames) // 2]
    small = [f for f in frames if area(f) < 0.2 * med]
    for f in small:
        best, bd = None, reach + 1
        for g in frames:
            if g is f or area(g) < 0.2 * med:
                continue
            p, q = f['box'], g['box']
            dx = max(0, q[0] - p[2], p[0] - q[2])
            dy = max(0, q[1] - p[3], p[1] - q[3])
            if max(dx, dy) < bd:
                best, bd = g, max(dx, dy)
        if best:
            q = best['box']
            best['box'] = [min(q[0], f['box'][0]), min(q[1], f['box'][1]), max(q[2], f['box'][2]), max(q[3], f['box'][3])]
            best['key'] = best['key'] + [k for k in f['key'] if k not in best['key']]
            frames.remove(f)
    return frames


def merge(frames, gap):
    """Join poses whose boxes touch or nearly touch (a sprite drawn in separate pieces)."""
    changed = True
    while changed:
        changed = False
        for i in range(len(frames)):
            for j in range(i + 1, len(frames)):
                p, q = frames[i]['box'], frames[j]['box']
                if frames[i].get('boxed') and frames[j].get('boxed'):
                    continue
                if p[0] - gap <= q[2] and q[0] - gap <= p[2] and p[1] - gap <= q[3] and q[1] - gap <= p[3]:
                    frames[i]['box'] = [min(p[0], q[0]), min(p[1], q[1]), max(p[2], q[2]), max(p[3], q[3])]
                    frames[i]['key'] = frames[i]['key'] + [k for k in frames[j]['key'] if k not in frames[i]['key']]
                    del frames[j]
                    changed = True
                    break
            if changed:
                break
    return frames


def order(frames):
    """Rows by vertical overlap, then left to right."""
    frames.sort(key=lambda f: (f['box'][1] + f['box'][3]) / 2)
    rows, cur = [], []
    for f in frames:
        if cur:
            top = min(g['box'][1] for g in cur)
            bot = max(g['box'][3] for g in cur)
            mid = (f['box'][1] + f['box'][3]) / 2
            if not (top <= mid <= bot):
                rows.append(cur)
                cur = []
        cur.append(f)
    if cur:
        rows.append(cur)
    out = []
    for r, row in enumerate(rows):
        for f in sorted(row, key=lambda f: f['box'][0]):
            f['row'] = r
            out.append(f)
    return out


def crop(a, f):
    x0, y0, x1, y1 = f['box']
    sub = a[y0:y1, x0:x1].copy()
    for c in f['key']:
        sub[np.all(sub[:, :, :3] == c, axis=2)] = 0
    return Image.fromarray(sub, 'RGBA')


if __name__ == '__main__':
    a, frames = cut(sys.argv[1])
    print(len(frames), 'frames in', 1 + max((f['row'] for f in frames), default=-1), 'rows')
