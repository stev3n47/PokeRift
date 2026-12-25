#!/usr/bin/env python3
"""Builds img/vfx.webp, the pixel-art effects, from IceMaan's Pixel VFX Essentials (https://icemaan.itch.io/pixel-vfx-essentials).

Usage: python3 tools/build-vfx.py PACKS_DIR [OUT_DIR]

PACKS_DIR/pixel-vfx-essentials/ holds the unpacked pack (its Spritesheets/ folder). Only the effects the game plays are kept,
one 32x32-frame strip per row. The plain hit spark is also recoloured for the types with no hit of their own. Prints the
layout that FXS in js/main.js uses (row, frames). Needs Pillow and numpy.
"""
import json, os, sys
import numpy as np
from PIL import Image

PACKS = sys.argv[1]
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img')
SS = os.path.join(PACKS, 'pixel-vfx-essentials', 'Spritesheets')
if not os.path.isdir(SS):
    sys.exit('pack not found: ' + SS)


def sheet(cat, name):
    return Image.open(os.path.join(SS, cat, name + '.png')).convert('RGBA')


def hexrgb(h):
    n = int(h[1:], 16)
    return np.array([n >> 16, (n >> 8) & 255, n & 255], float)


# The hit spark recoloured: each pixel's lightness picks a colour on a ramp from the type's dark shade through its colour
# and a pale tint to white, so the spark keeps its shading and white-hot core in the type's colour.
def tint(im, col):
    a = np.asarray(im).astype(float)
    c = hexrgb(col)
    ramp = [c * 0.32, c * 0.6, c, c + (255 - c) * 0.55, np.array([255.0, 255, 255])]
    L = (a[..., 0] * 0.299 + a[..., 1] * 0.587 + a[..., 2] * 0.114) / 255
    t = np.clip(L, 0, 1) ** 1.8 * (len(ramp) - 1)  # weighted toward the colour: only the hottest pixels stay white
    i = np.minimum(t.astype(int), len(ramp) - 2)
    f = (t - i)[..., None]
    lo = np.stack([ramp[k] for k in range(len(ramp))])[i]
    hi = np.stack([ramp[k] for k in range(len(ramp))])[i + 1]
    out = a.copy()
    out[..., :3] = lo * (1 - f) + hi * f
    return Image.fromarray(out.round().clip(0, 255).astype(np.uint8), 'RGBA')


# key: (category, sheet, tint or None). The order is the row order in vfx.webp.
ROWS = [
    ('hit', 'Hit Sparks', 'Hit Spark', None), ('punch', 'Hit Sparks', 'Punch Impact', None), ('pierce', 'Hit Sparks', 'Pierce Spark', None),
    ('poison', 'Hit Sparks', 'Poison Hit', None), ('thud', 'Hit Sparks', 'Blunt Thud', None), ('heavy', 'Hit Sparks', 'Heavy Hit', None),
    ('slash', 'Hit Sparks', 'Slash Hit', None), ('parry', 'Hit Sparks', 'Parry Flash', None), ('fire', 'Hit Sparks', 'Fire Hit', None),
    ('ice', 'Hit Sparks', 'Ice Hit', None), ('shock', 'Hit Sparks', 'Shock Hit', None), ('weak', 'Hit Sparks', 'Weak Hit', None),
    ('crit', 'Hit Sparks', 'Critical Star', None),
    ('hwater', 'Hit Sparks', 'Hit Spark', '#4a8cf0'), ('hgrass', 'Hit Sparks', 'Hit Spark', '#58b848'), ('hghost', 'Hit Sparks', 'Hit Spark', '#7a58c0'),
    ('hpsy', 'Hit Sparks', 'Hit Spark', '#f05088'), ('hdragon', 'Hit Sparks', 'Hit Spark', '#6840e8'), ('hdark', 'Hit Sparks', 'Hit Spark', '#8a5a9a'),
    ('hfairy', 'Hit Sparks', 'Hit Spark', '#e888b0'),
    ('flame', 'Fire', 'Flame Loop', None), ('burn', 'Fire', 'Burning Ground', None), ('smoke', 'Smoke and Dust', 'Smoke Column', None),
    ('rocks', 'Explosions', 'Rock Burst', None), ('lvlup', 'Pickups and UI', 'Level Up', None), ('heal', 'Pickups and UI', 'Heal Cross', None),
    ('tele', 'Magic', 'Teleport', None), ('ping', 'Pickups and UI', 'Notify Ping', None),
]
strips = []
for key, cat, name, col in ROWS:
    im = sheet(cat, name)
    assert im.height == 32 and im.width % 32 == 0, name
    if col:
        im = tint(im, col)
    strips.append((key, im))
W = max(im.width for _, im in strips)
atlas = Image.new('RGBA', (W, 32 * len(strips)), (0, 0, 0, 0))
layout = {}
for r, (key, im) in enumerate(strips):
    atlas.alpha_composite(im, (0, r * 32))
    layout[key] = [r, im.width // 32]
p = os.path.join(OUT, 'vfx.webp')
atlas.save(p, 'WEBP', lossless=True, quality=100, method=6)
print('%-22s %5dx%-5d %7d bytes' % ('vfx.webp', atlas.width, atlas.height, os.path.getsize(p)))
print('  vfx layout', json.dumps(layout))
