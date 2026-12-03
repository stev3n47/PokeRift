#!/usr/bin/env python3
"""Builds the images in img/ from the free asset packs listed in img/CREDITS.md.

Usage: python3 tools/build-art.py PACKS_DIR [OUT_DIR]

PACKS_DIR holds one unzipped folder per pack, named after the pack's itch.io page,
for example PACKS_DIR/serenevillagerevamped/ for https://limezu.itch.io/serenevillagerevamped. OUT_DIR defaults to img/ next to this script.
Only the pieces the game draws are kept; the HD sheets are trimmed, scaled down and saved as WebP.
Needs Pillow (with WebP) and numpy.
"""
import json, os, re, sys
import numpy as np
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
        im.save(p, 'WEBP', quality=q or 86, method=6)
    else:
        im.save(p, optimize=True)
    print('%-22s %5dx%-5d %7d bytes' % (name, im.width, im.height, os.path.getsize(p)))


def rgb_to_hsv(a):
    r, g, b = a[..., 0] / 255.0, a[..., 1] / 255.0, a[..., 2] / 255.0
    mx, mn = np.maximum(np.maximum(r, g), b), np.minimum(np.minimum(r, g), b)
    c = mx - mn
    h = np.zeros_like(mx)
    m = c > 1e-6
    rm, gm, bm = m & (mx == r), m & (mx == g) & (mx != r), m & (mx == b) & (mx != r) & (mx != g)
    h[rm] = ((g - b)[rm] / c[rm]) % 6
    h[gm] = (b - r)[gm] / c[gm] + 2
    h[bm] = (r - g)[bm] / c[bm] + 4
    s = np.where(mx > 1e-6, c / np.maximum(mx, 1e-6), 0)
    return h * 60, s, mx, c * 255


def hsv_to_rgb(h, s, v):
    h = (h % 360) / 60
    i = np.floor(h).astype(int) % 6
    f = h - np.floor(h)
    p, q, t = v * (1 - s), v * (1 - s * f), v * (1 - s * (1 - f))
    r = np.choose(i, [v, q, p, p, t, v])
    g = np.choose(i, [t, v, v, q, p, p])
    b = np.choose(i, [p, p, t, v, v, q])
    return np.stack([r, g, b], -1) * 255


def recolor(im, hue, lo=150, hi=330, centre=265, keep=0.3, cmin=34, crange=30, sat=1.0):
    """Moves the purple/blue parts of an image to a team's hue, leaving grey stone and gold trim alone."""
    a = np.asarray(im).astype(np.float64)
    h, s, v, c = rgb_to_hsv(a)
    w = np.clip((c - cmin) / crange, 0, 1) * ((h >= lo) & (h <= hi)) * (a[..., 3] >= 96)
    nh = hue + (h - centre) * keep
    rgb = hsv_to_rgb(nh, np.clip(s * sat, 0, 1), v)
    a[..., :3] = a[..., :3] + (rgb - a[..., :3]) * w[..., None]
    return Image.fromarray(np.clip(a + 0.5, 0, 255).astype(np.uint8), 'RGBA')


def unhaze(im):
    """The pre-rendered towers sit in a faint haze; drop it and keep a softer ground shadow."""
    a = np.asarray(im).astype(np.float64)
    al = a[..., 3]
    shadow = (al >= 26) & (al < 96)
    a[al < 26] = 0
    a[shadow, :3] = 0
    a[shadow, 3] = (al[shadow] - 26) * 0.9
    return Image.fromarray(a.astype(np.uint8), 'RGBA')


BLUE, RED = 218, 356

# ----- Serene Village (LimeZu): the ground, lane, river, bridge, trees, rocks and flowers -----
sv = os.path.join(pack('serenevillagerevamped'), 'SERENE_VILLAGE_REVAMPED')
save(load(sv, 'Serene_Village_16x16.png').crop((0, 0, 304, 336)), 'serene-village.png')
save(load(sv, 'Animated stuff', 'water_waves_16x16.png'), 'serene-waves.png')

# ----- the towers and core: the pre-rendered mage towers (Darlingames), one row per team and level -----
td = pack('stylized-2d-pre-rendered-tower-defense-pack-3d-quality-sprite-sheets-json')
CROP = (104, 12, 496, 440)         # holds every frame of all three levels, shadow included (at 512 px per frame)
FW, FH = (CROP[2] - CROP[0]) // 2, (CROP[3] - CROP[1]) // 2
sheet = Image.new('RGBA', (FW * 6, FH * 6))
for t, hue in enumerate([BLUE, RED]):
    for lv in range(3):
        src = unhaze(load(td, 'Towers', 'Tower_Mage_Lv%d_sheet.png' % (lv + 1)))
        meta = json.load(open(os.path.join(td, 'Towers', 'Tower_Mage_Lv%d_sheet.json' % (lv + 1))))
        assert meta['frame_width'] == 512 and meta['frame_count'] == 6
        for f in range(6):
            fr = src.crop((f * 512, 0, f * 512 + 512, 512))
            bb = fr.getbbox()
            assert bb[0] >= CROP[0] and bb[1] >= CROP[1] and bb[2] <= CROP[2] and bb[3] <= CROP[3], bb
            fr = recolor(fr.crop(CROP), hue, sat=1.12 if t else 1.0).resize((FW, FH), Image.LANCZOS)
            sheet.alpha_composite(fr, (f * FW, (t * 3 + lv) * FH))
anchor = [(256 - CROP[0]) / 2, (512 * meta['ground_anchor_norm'][1] - CROP[1]) / 2]
save(sheet, 'towers.webp', 88)
print('  tower frame', FW, FH, 'ground anchor', anchor)

orb = load(td, 'Projectiles', 'Proj_Magic_Orb.png').resize((64, 64), Image.LANCZOS)
orbs = Image.new('RGBA', (128, 64))
orbs.alpha_composite(recolor(orb, BLUE, cmin=20), (0, 0)); orbs.alpha_composite(recolor(orb, RED, cmin=20, sat=1.12), (64, 0))
save(orbs, 'orbs.webp', 90)

# ----- effects (Bastion Road): one strip per row -----
fxd = os.path.join(pack('bastion-road-hd-isometric-tower-defense-tileset'), 'BastionRoad_TD_FREE', 'fx')
FXJ = json.load(open(os.path.join(fxd, 'fx.json')))['@128']
rows = [('explosion', None), ('magic_burst', BLUE), ('magic_burst', RED), ('upgrade_sparkle', None), ('coin_pop', None), ('build_dust', None), ('base_smoke', None)]
strips, y, layout = [], 0, {}
for name, hue in rows:
    m = FXJ[name]
    im = load(fxd, m['file'])
    assert im.width == m['frames'] * m['frame_size'][0], name
    if hue is not None:
        im = recolor(im, hue, lo=230, hi=320, centre=275, keep=0.25, cmin=24, sat=1.1)
    key = name + ('' if hue is None else '_' + ('blue' if hue == BLUE else 'red'))
    layout[key] = {'y': y, 'w': m['frame_size'][0], 'h': m['frame_size'][1], 'n': m['frames'], 'fps': m['fps'], 'ax': m['anchor'][0], 'ay': m['anchor'][1]}
    strips.append((im, y)); y += im.height
fx = Image.new('RGBA', (max(s.width for s, _ in strips), y))
for s, yy in strips:
    fx.alpha_composite(s, (0, yy))
save(fx, 'fx.webp', 84)
print('  fx layout', json.dumps(layout))

# ----- fire totems (CreativeKind) at the base gates: the idle loop, blue flames for blue and the normal ones for red -----
ft = pack('fire-totem-free')
tot = Image.new('RGBA', (7 * 64, 2 * 96))
tot.alpha_composite(load(ft, 'Fire_Totem_blue-Sheet.png').crop((0, 96, 448, 192)), (0, 0))
tot.alpha_composite(load(ft, 'Fire_Totem-full_Sheet.png').crop((0, 96, 448, 192)), (0, 96))
save(tot, 'totems.png')

# ----- Cainos (Pixel Art Top Down - Basic): statues, the spawn altar, ruins, rocks and stone slabs -----
cb = os.path.join(pack('pixel-art-top-down-basic'), 'Texture')
save(load(cb, 'TX Props.png'), 'cainos-props.png')
save(load(cb, 'TX Tileset Stone Ground.png').crop((0, 0, 96, 96)), 'cainos-stone.png')

# ----- team banners (Craftpix Free Fields tileset): the waving flag, recoloured for red -----
ff = pack('free-fields-tileset-pixel-art-for-tower-defense')
flag = load(ff, '3 Animated Objects', '1 Flag', '1.png')
ban = Image.new('RGBA', (flag.width, flag.height * 2))
ban.alpha_composite(recolor(flag, 214, lo=180, hi=260, centre=220, keep=0.3, cmin=12, crange=20, sat=1.6), (0, 0))
ban.alpha_composite(recolor(flag, 356, lo=180, hi=260, centre=220, keep=0.3, cmin=12, crange=20, sat=1.7), (0, flag.height))
save(ban, 'banners.png')

# ----- ambient effects (Foozle, Spire Tileset 1): a gust of wind and a falling leaf -----
sp = os.path.join(pack('spire-tileset-1'), 'Foozle_2DT0012_Spire_Tileset_1', 'Effects', 'Spritesheets')
amb = Image.new('RGBA', (896, 64), (0, 0, 0, 0))
amb.paste(load(sp, 'Wind Blowing.png'), (0, 0))     # 14 frames of 64x32
amb.paste(load(sp, 'Leaves Falling.png'), (0, 32))  # 14 frames of 48x32
save(amb, 'ambient.png')

# ----- melee slashes (Craftpix, Free Elemental Attack Effects): one strip per slash, 10 frames each, quarter size -----
# The game turns each slash to face the swing and tints it for types that have no slash of their own.
# For each strip it needs the direction its brightest frame lies in from the frame's centre, and how far out that frame's arc sits.
el = pack('free-elemental-attack-effects-2d-pack')
SLASHES = ['Fire Slash', 'Water Slash', 'Lightning Slash', 'Poisonous Slashes', 'Double Wind Slashes', 'Ultimate Slash']
SW, SH, SN = 200, 150, 10
sl = Image.new('RGBA', (SW * SN, SH * len(SLASHES)), (0, 0, 0, 0))
meta = []
for r, name in enumerate(SLASHES):
    d = os.path.join(el, name, 'PNG')
    fs = sorted(os.listdir(d), key=lambda f: int(re.findall(r'(\d+)\.png$', f)[0]))
    pick = [fs[round(i * (len(fs) - 1) / (SN - 1))] for i in range(SN)]
    acc = None  # the brightest frame: the slash at full stretch, which the game puts in front of the attacker
    for i, f in enumerate(pick):
        fr = load(d, f).resize((SW, SH), Image.LANCZOS)
        sl.paste(fr, (i * SW, r * SH))
        al = np.asarray(fr)[:, :, 3] / 255.0
        if acc is None or al.sum() > acc.sum():
            acc = al
    ys, xs = np.mgrid[0:SH, 0:SW]
    dx, dy = xs - SW / 2, ys - SH / 2
    w = acc.sum()
    meta.append({'a': round(float(np.arctan2((acc * dy).sum() / w, (acc * dx).sum() / w)), 3), 'r': round(float((acc * np.hypot(dx, dy)).sum() / w), 1)})
save(sl, 'slashes.webp', 84)
print('  slash strips', json.dumps(dict(zip(SLASHES, meta))))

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
save(ars, 'arsenal.png')
