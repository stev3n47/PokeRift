#!/usr/bin/env python3
"""Builds img/arsenal.webp, the fire and water bursts, from the two free packs listed in img/CREDITS.md.

Usage: python3 tools/build-art.py PACKS_DIR [OUT_DIR]

PACKS_DIR holds one unzipped folder per pack, named after the pack's itch.io page, for example
PACKS_DIR/blazing-arsenal-fire-vfx-icon-pack/. OUT_DIR defaults to img/ next to this script. Needs Pillow (with WebP).
(Until v138 it also cut the map's and the towers' art; the game draws those itself now.)
"""
import os, sys
from PIL import Image

PACKS = sys.argv[1]
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img')
os.makedirs(OUT, exist_ok=True)


def pack(slug):
    p = os.path.join(PACKS, slug)
    if not os.path.isdir(p):
        sys.exit('pack not found: ' + p)
    return p


def load(*parts):
    return Image.open(os.path.join(*parts)).convert('RGBA')


def save(im, name, q=None):
    p = os.path.join(OUT, name)
    if name.endswith('.webp'):
        if q == 'lossless': im.save(p, 'WEBP', lossless=True, quality=100, method=6)  # every pixel as it is, a third of the PNG
        else: im.save(p, 'WEBP', quality=q or 86, method=6)
    else:
        im.save(p, optimize=True)
    print('%-22s %5dx%-5d %7d bytes' % (name, im.width, im.height, os.path.getsize(p)))


# ----- fire and water spell effects (King Master, Blazing Arsenal and Tidal Arsenal free samples): 100x100 pixel-art frames -----
ba = os.path.join(pack('blazing-arsenal-fire-vfx-icon-pack'), 'fire_skills_free_pack', 'spritesheets')
ta = os.path.join(pack('tidal-arsenal-water-vfx-icon-pack'), 'water_skills_free_pack', 'spritesheets')
def frames(path, first, last):
    im = load(path)
    return [im.crop(((i % 4) * 100, (i // 4) * 100, (i % 4) * 100 + 100, (i // 4) * 100 + 100)) for i in range(first, last + 1)]
# The pillar and geyser skip their first three frames (a ring opening on the ground): the game's target marker already shows where they land.
ARS = [('fire_burst', frames(os.path.join(ba, 'vfx_01_fireball_sheet.png'), 5, 15)),
       ('fire_pillar', frames(os.path.join(ba, 'vfx_03_fire_pillar_sheet.png'), 3, 15)),
       ('water_geyser', frames(os.path.join(ta, 'vfx_03_water_geyser_sheet.png'), 3, 15)),
       ('water_burst', frames(os.path.join(ta, 'vfx_01_water_bolt_sheet.png'), 8, 12))]
ars = Image.new('RGBA', (1600, 100 * len(ARS)), (0, 0, 0, 0))
for r, (name, fr) in enumerate(ARS):
    for i, f in enumerate(fr):
        ars.paste(f, (i * 100, r * 100))
    print('  arsenal', name, 'row', r, 'frames', len(fr), 'boxes', [f.getbbox() for f in fr[:3]], fr[-1].getbbox())
save(ars, 'arsenal.webp', 'lossless')
