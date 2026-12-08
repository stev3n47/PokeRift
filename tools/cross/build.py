"""Build the crossover fighters' sprites from the ripped sheets in assets/roster/.

    python3 tools/cross/build.py [--js js/cross.js | --embed index.html]

Run from the repository root. Reads tools/cross/cross.json and writes, for each fighter:

- cross/sprite/<dex>/AnimData.xml and <Anim>-Anim.png, laid out like a PMD Sprite Collab folder so both games load them the
  way they load a Pokemon: eight direction rows (down, down-right, right, up-right, up, up-left, left, down-left), the
  rows that face left mirrored, every animation the same frame size with the feet at the same point;
- cross/portrait/<dex>/Normal.png, a 40x40 head shot cut from the first idle frame;
- cross/sprite/<dex>/credits.txt, naming the source game and sheet.

Then the roster itself: with --js the file is written as a script that defines CROSS (dex -> name, series, source,
credit), CROSS_MONS (rows in the games' own Pokemon format) and CROSS_V (a hash of cross/, for cache busting); with
--embed the same text replaces what sits between the /* CROSS:BEGIN */ and /* CROSS:END */ markers in that file.
Fighters dropped from the manifest lose their folders.

Frames are scaled so the first idle frame stands `px` art pixels tall (Pokemon sprites stand about 22-30), unless the
sheet is already within `keep` of that, which keeps the art pixel for pixel.
A fighter can give `scale` instead, so that fighters cut from one game keep their sizes relative to each other.
"""
import hashlib
import json
import os
import shutil
import sys

import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cutframes import cut, crop  # noqa: E402

ROSTER = 'assets/roster'
ORDER = ['Walk', 'Idle', 'Attack', 'Shoot', 'Charge', 'Hurt']
# rows 0-3 (down, down-right, right, up-right) face right as drawn; rows 4-7 (up, up-left, left, down-left) are mirrored
LEFT_ROWS = (4, 5, 6, 7)


def anchor(im):
    """Feet point of a pose: the middle of its lowest four rows of pixels, and the row under them."""
    a = np.array(im)[:, :, 3] > 0
    ys = np.flatnonzero(a.any(axis=1))
    bot = ys[-1]
    xs = np.flatnonzero(a[max(0, bot - 3):bot + 1].any(axis=0))
    return (xs[0] + xs[-1] + 1) / 2, bot + 1


def scale(im, s):
    if s == 1:
        return im
    w, h = max(1, round(im.width * s)), max(1, round(im.height * s))
    out = im.convert('RGBa').resize((w, h), Image.BOX if s < 0.6 else Image.LANCZOS).convert('RGBA')
    a = np.array(out)
    a[:, :, 3] = np.where(a[:, :, 3] >= 128, 255, 0)  # hard edges, like the rest of the pixel art
    return Image.fromarray(a, 'RGBA')


def poses(f, cache):
    """Every animation's poses for one fighter, as {anim: [(image, feet x, feet y), ...]}, at the sheet's own size."""
    out = {}
    for name, spec in f['anims'].items():
        key = spec[0] if spec and isinstance(spec[0], str) else 'a'
        idx = [i for i in spec if not isinstance(i, str)]
        path = os.path.join(ROSTER, f['sheets'][key])
        ck = (path, bool(f.get('apart')))
        if ck not in cache:
            cache[ck] = cut(path, apart=bool(f.get('apart')))
        a, frames = cache[ck]
        out[name] = []
        for i in idx:
            im = crop(a, frames[i])
            if f.get('flip'):  # a sheet drawn facing left
                im = im.transpose(Image.FLIP_LEFT_RIGHT)
            out[name].append((im,) + anchor(im))
    return out


def portrait(im, face):
    """40x40 head shot: a square from the top of the body, `face` = [side as a share of the body's height, nudge right,
    nudge down] (the nudges as shares of the side), centred on the topmost pixels (the top of the head)."""
    a = np.array(im)[:, :, 3] > 0
    ys = np.flatnonzero(a.any(axis=1))
    top, h = ys[0], ys[-1] - ys[0] + 1
    side = max(10, round(h * face[0]))
    xs = np.flatnonzero(a[top:top + max(2, round(side * 0.3))].any(axis=0))
    cx = (xs[0] + xs[-1] + 1) / 2 + face[1] * side
    x0, y0 = round(cx - side / 2), round(top - side * 0.08 + face[2] * side)
    box = Image.new('RGBA', (side, side), (0, 0, 0, 0))
    box.alpha_composite(im, (-x0, -y0))
    k = -(-40 // side)  # blow the pixels up whole, then bring the square down to 40
    box = box.resize((side * k, side * k), Image.NEAREST)
    return scale(box, 40 / box.width) if box.width != 40 else box


def save(im, path):
    """PNG with a palette (index 0 see-through): the art is flat colours and hard edges, so this is several times smaller."""
    a = np.array(im)
    on = a[:, :, 3] >= 128
    rgb = a[:, :, :3][on]
    cols, inv = np.unique(rgb, axis=0, return_inverse=True)
    if len(cols) > 255:
        q = Image.fromarray(rgb.reshape(1, -1, 3), 'RGB').quantize(255, Image.MEDIANCUT)
        cols = np.array(q.getpalette()[:765], np.uint8).reshape(-1, 3)
        inv = np.array(q).reshape(-1)
    idx = np.zeros(on.shape, np.uint8)
    idx[on] = inv.reshape(-1) + 1
    out = Image.fromarray(idx, 'P')
    pal = [255, 0, 255] + cols.reshape(-1).tolist()
    out.putpalette(pal + [0] * (768 - len(pal)))
    out.save(path, optimize=True, transparency=0)


def build(f, defaults, credits, cache):
    dex, name = f['row'][0], f['row'][1]
    ps = poses(f, cache)
    i0 = ps['Idle'][0][0]
    ys = np.flatnonzero(np.array(i0)[:, :, 3].any(axis=1))
    native = ys[-1] - ys[0] + 1
    px, keep = f.get('px', defaults['px']), f.get('keep', defaults['keep'])
    s = f['scale'] if 'scale' in f else 1 if abs(native / px - 1) <= keep else px / native
    # scale every pose and its feet point
    for anim in ps:
        ps[anim] = [(scale(im, s), ax * s, ay * s) for im, ax, ay in ps[anim]]
    # one frame size for the fighter: wide enough either side of the feet for its widest pose, tall enough for its tallest
    half = max(max(ax, im.width - ax) for v in ps.values() for im, ax, ay in v)
    up = max(ay for v in ps.values() for im, ax, ay in v)
    fw = 2 * int(np.ceil(half + 1))
    fh = int(np.ceil(up)) + 4
    fh += fh % 2
    foot = fh - 4
    d = os.path.join('cross', 'sprite', str(dex))
    os.makedirs(d, exist_ok=True)
    for old in os.listdir(d):
        os.remove(os.path.join(d, old))
    xml = ['<?xml version="1.0" ?>', '<AnimData>', '\t<ShadowSize>1</ShadowSize>', '\t<Anims>']
    for k, anim in enumerate(ORDER):
        v = ps[anim]
        sheet = Image.new('RGBA', (fw * len(v), fh * 8), (0, 0, 0, 0))
        for c, (im, ax, ay) in enumerate(v):
            cell = Image.new('RGBA', (fw, fh), (0, 0, 0, 0))
            cell.alpha_composite(im, (int(round(fw / 2 - ax)), int(round(foot - ay))))
            flip = cell.transpose(Image.FLIP_LEFT_RIGHT)
            for r in range(8):
                sheet.alpha_composite(flip if r in LEFT_ROWS else cell, (c * fw, r * fh))
        save(sheet, os.path.join(d, anim + '-Anim.png'))
        dur = f.get('dur', {}).get(anim, defaults['dur'][anim])
        xml += ['\t\t<Anim>', '\t\t\t<Name>%s</Name>' % anim, '\t\t\t<Index>%d</Index>' % k,
                '\t\t\t<FrameWidth>%d</FrameWidth>' % fw, '\t\t\t<FrameHeight>%d</FrameHeight>' % fh, '\t\t\t<Durations>']
        xml += ['\t\t\t\t<Duration>%d</Duration>' % dur] * len(v)
        xml += ['\t\t\t</Durations>', '\t\t</Anim>']
    xml += ['\t</Anims>', '</AnimData>', '']
    with open(os.path.join(d, 'AnimData.xml'), 'w', newline='\n') as fh_:
        fh_.write('\n'.join(xml))
    credit = credits[f['game']]
    with open(os.path.join(d, 'credits.txt'), 'w', newline='\n') as fh_:
        fh_.write('%s\n%s\n' % (credit, ', '.join(sorted(set(f['sheets'].values())))))
    pd = os.path.join('cross', 'portrait', str(dex))
    os.makedirs(pd, exist_ok=True)
    save(portrait(i0, f.get('face', defaults['face'])), os.path.join(pd, 'Normal.png'))
    return {'name': name, 'from': f['from'], 'game': f['game'], 'credit': credit, 'scale': round(s, 3), 'frame': [fw, fh]}


def tidy(ids):
    """Drop the folders of fighters no longer in the manifest."""
    for kind in ('sprite', 'portrait'):
        d = os.path.join('cross', kind)
        for name in os.listdir(d):
            if name not in ids:
                shutil.rmtree(os.path.join(d, name))


def digest():
    """A short hash of everything in cross/, which the games put on each file's address so a changed file is fetched again."""
    h = hashlib.sha1()
    for root, dirs, files in os.walk('cross'):
        dirs.sort()
        for f in sorted(files):
            p = os.path.join(root, f)
            h.update(p.replace(os.sep, '/').encode())
            with open(p, 'rb') as fh:
                h.update(fh.read())
    return h.hexdigest()[:8]


def roster_js(man, info, ver):
    def entry(f):
        e = {'name': f['row'][1], 'from': f['from'], 'tag': f['tag'], 'game': f['game']}
        if f.get('set'):
            e['set'] = f['set']
        return e
    cross = {f['row'][0]: entry(f) for f in man['fighters']}
    games = {f['game']: {'credit': info[f['row'][0]]['credit'], 'set': man['sets'][f['game']]} for f in man['fighters']}
    rows = [f['row'] for f in man['fighters']]
    js = lambda x: json.dumps(x, separators=(',', ':'), ensure_ascii=False)  # noqa: E731
    return ('// Generated by tools/cross/build.py from tools/cross/cross.json. Do not edit by hand.\n'
            '// CROSS[dex]: a crossover fighter\'s name, series (and a short label for it), the game its sprites come from, its\n'
            '// credit and the pick screen\'s franchise chip it is under (set), both from CROSS_GAMES, by game.\n'
            '// CROSS_MONS: the fighters as rows in the games\' own Pokemon format, numbered from 20001 so they never meet a Pokedex number.\n'
            '// CROSS_V: a hash of the files in cross/, added to their addresses so a rebuilt file is not served from a stale cache.\n'
            'const CROSS_V = \'' + ver + '\';\n'
            'const CROSS_GAMES = ' + js(games) + ';\n'
            'const CROSS = ' + js(cross) + ';\n'
            'Object.keys(CROSS).forEach(function (d) { const c = CROSS[d], g = CROSS_GAMES[c.game]; c.credit = g.credit; c.set = c.set || g.set; });\n'
            'const CROSS_MONS = ' + js(rows) + ';\n')


def main(argv):
    here = os.path.dirname(os.path.abspath(__file__))
    with open(os.path.join(here, 'cross.json'), encoding='utf-8') as fh:
        man = json.load(fh)
    cache, info = {}, {}
    for f in man['fighters']:
        info[f['row'][0]] = build(f, man['defaults'], man['credits'], cache)
        i = info[f['row'][0]]
        print('%5d %-18s scale %-6s frame %dx%d' % (f['row'][0], i['name'], i['scale'], i['frame'][0], i['frame'][1]))
    tidy({str(f['row'][0]) for f in man['fighters']})
    js = roster_js(man, info, digest())
    if len(argv) >= 2 and argv[0] == '--js':
        with open(argv[1], 'w', encoding='utf-8', newline='\n') as fh:
            fh.write(js)
    elif len(argv) >= 2 and argv[0] == '--embed':
        with open(argv[1], encoding='utf-8') as fh:
            s = fh.read()
        a, b = s.index('/* CROSS:BEGIN */'), s.index('/* CROSS:END */')
        s = s[:a] + '/* CROSS:BEGIN */\n' + js + s[b:]
        with open(argv[1], 'w', encoding='utf-8', newline='\n') as fh:
            fh.write(s)


if __name__ == '__main__':
    main(sys.argv[1:])
