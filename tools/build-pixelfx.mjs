#!/usr/bin/env node
// Bakes the pixelfx effects the game plays (pixelfx by Patch, https://github.com/patch-gg/pixelfx, MIT: img/CREDITS.md)
// into img/pfx/, a picture an effect, and writes where each frame is to js/pixelfx.js. In pixelfx an effect is code that paints two
// buffers each frame, its colour and its light (added on top: what makes hot things look hot); here each is rendered
// once, at one pixel per art pixel of the map, and both are kept: the colour frames as they are, the light at half size
// (it is soft glow, and a quarter of the pixels), to be drawn on js/main.js's light layer.
//
// Effects are painted round a stand-in character: those that work on its body (a heal tints it, the respawn beam writes
// it in row by row, sleep shuts its eyes) are given one of the same size with nothing in it, so only the effect is kept
// and it sits on any Pokemon (the respawn beam's sparks fly off its outline, so it has one pixel at the feet).
// PFX_TOP is that stand-in's height: where its head is, above the feet. Each effect's colour is kept in two layers,
// what pixelfx draws behind the character and what in front, as the game draws them either side of the Pokemon.
//
//   git clone https://github.com/patch-gg/pixelfx ../pixelfx
//   node tools/build-pixelfx.mjs ../pixelfx [--sheet DIR]   # --sheet: also a contact sheet of every effect, to look at
//
// The pictures are lossless WebP, written by Pillow (python3 with the Pillow package). Until v134 the effects were on five
// sheets 2048 wide: a match with one frost move fetched the whole sheet it was on (0.9 MB) and kept all of it unpacked
// (25 MB); now it fetches its own moves' effects, about 40 KB each.
import { writeFileSync, mkdirSync, mkdtempSync, rmSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const args = process.argv.slice(2), SRC = args[0] && !args[0].startsWith('--') ? resolve(args[0]) : null;
if (!SRC) { console.error('usage: node tools/build-pixelfx.mjs PIXELFX_DIR [--sheet DIR]'); process.exit(1); }
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), SHEET = args.includes('--sheet') ? args[args.indexOf('--sheet') + 1] : null;
const lib = function (p) { return import(pathToFileURL(join(SRC, p)).href); };
const { loadEffect, edgeFade } = await lib('tools/lib/fxlib.mjs'), { encodePNG } = await lib('tools/lib/png.mjs');
const { stockActor, createFx, createFrame } = await lib('src/core/index.js');

// The effects: key (as js/main.js plays it), pixelfx id, frames per second baked, seconds kept (one-shots lose their
// long fade-outs), seconds skipped at the start (a build-up the game does not wait for), options (a palette is a
// dark-to-bright ramp).
const RAMP = {
  blue: ['#0a1838', '#163a78', '#2a6ad0', '#4aa8ff', '#a8dcff', '#ffffff'],
  red: ['#380a10', '#781a22', '#d03a3a', '#ff5a5a', '#ffc4b4', '#ffffff'],
  green: ['#0a2810', '#1a5a24', '#36a044', '#7ce070', '#d2ffc4', '#ffffff'],
};
const FX = [
  { k: 'sleep', id: 'status/sleep', fps: 15 },
  { k: 'crit', id: 'impacts/crit-hit', fps: 24, keep: 0.5 },
  { k: 'land', id: 'impacts/heavy-landing', fps: 20, keep: 0.8 },
  { k: 'beam0', id: 'spawn/respawn-beam', fps: 15, keep: 1.9, dot: 1, opts: { palette: RAMP.blue } },
  { k: 'beam1', id: 'spawn/respawn-beam', fps: 15, keep: 1.9, dot: 1, opts: { palette: RAMP.red } },
  { k: 'poof', id: 'spawn/poof', fps: 15, keep: 1.0 },
  { k: 'heal', id: 'holy/heal', fps: 15, keep: 1.6, opts: { palette: RAMP.green } },
  { k: 'lvlup', id: 'ui/level-up', fps: 15, keep: 1.4, opts: { text: '' } }, // the pillar; the game says the level itself
];
// dot: one pixel of body, at the feet (under the Pokemon's own), for an effect that throws sparks off its outline
// px: a body of clear pixels rather than none, for the effects that light or tint it (only what they add round it shows)
const ghost = function (dot, px) {
  const a = stockActor(2), data = new Uint8Array(a.w * a.h); if (dot) data[(a.h - 1) * a.w + (a.w >> 1)] = 1;
  return { ...a, mask: { w: a.w, h: a.h, data }, pixels: px ? new Uint32Array(a.w * a.h) : null, eyes: [] };
};
const TOP = stockActor(2).h;

// The crossover fighters' attacks (js/crossmoves.js): baked in greys, every colour turned to its brightness and each
// palette to an even grey ramp, so js/main.js can map the greys onto any colour ramp it likes (Kamehameha blue, Final
// Flash gold...) and one bake serves every fighter. Loops are baked at a rate that fits a whole number of frames into
// one turn, so they go round without a jump. piv: the point (from the feet) an effect aimed some way is turned about:
// a shot's head, the hand a beam leaves from, a flame's nozzle.
const ATK = [
  { k: 'orb', id: 'projectiles/plasma-shot', fps: 15 },
  { k: 'fire', id: 'fire/fireball', fps: 10 },
  { k: 'disc', id: 'projectiles/energy-disc', fps: 16 },
  { k: 'bolt', id: 'projectiles/laser-bolt', fps: 16 },
  { k: 'lance', id: 'ice/ice-lance', fps: 15 },
  { k: 'beam', id: 'arcane/arcane-beam', fps: 10, piv: [15, -24] },
  { k: 'breath', id: 'fire/flamethrower', fps: 10 },
  { k: 'charge', id: 'arcane/spell-charge', fps: 10 },
  { k: 'slash', id: 'melee/sword-slash', fps: 15, keep: 0.45 },
  { k: 'xslash', id: 'melee/double-slash', fps: 15, keep: 0.5 },
  { k: 'spin', id: 'melee/spin-slash', fps: 15, keep: 0.5 },
  { k: 'claw', id: 'melee/claw-swipe', fps: 15, keep: 0.45 },
  { k: 'upper', id: 'melee/uppercut', fps: 15, keep: 0.55 },
  { k: 'thrust', id: 'melee/thrust', fps: 15, keep: 0.45 },
  { k: 'flurry', id: 'melee/dagger-flurry', fps: 15, keep: 0.7 },
  { k: 'hit', id: 'impacts/hit-spark', fps: 15, keep: 0.4 },
  { k: 'punch', id: 'impacts/blunt-hit', fps: 15, keep: 0.5 },
  { k: 'pop', id: 'explosions/plasma-explosion', fps: 10, keep: 0.9 },
  { k: 'slam', id: 'impacts/ground-slam', fps: 10, keep: 1.0 },
  { k: 'burst', id: 'arcane/mana-burst', fps: 12, keep: 1.0 },
  { k: 'dark', id: 'shadow/dark-explosion', fps: 10, skip: 0.45, keep: 0.9 },
  { k: 'pillar', id: 'fire/flame-pillar', fps: 10, skip: 0.3, keep: 1.0 },
  { k: 'strike', id: 'lightning/lightning-strike', fps: 12, skip: 0.55, keep: 0.7, no: 'b' },
  { k: 'twist', id: 'nature/tornado', fps: 8 },
  { k: 'warpin', id: 'arcane/blink-in', fps: 15, keep: 1.0 },
  { k: 'warpout', id: 'arcane/blink-out', fps: 15, keep: 1.0 },
];
// The Pokemon's moves (js/movefx.js), in three pictures, so a match fetches only those its moves use. MONA and MONB:
// effects that belong to a type, baked in pixelfx's own colours (water is blue, a quake is earth) and drawn as they
// are: MONA water, ice, electric and fire, MONB grass, poison, ground and rock, ghost, flying and the rest. MONG: more
// shapes baked in greys like ATK, painted in each type's colours. opts are added to what pixelfx would use (in MONG, its
// colours still turned to greys).
const VOLT = ['#1c1404', '#403008', '#7a6010', '#b89418', '#e8c828', '#fff060', '#fffcc0', '#ffffff'], VOLTS = ['#b89418', '#f8d838', '#fff6a0', '#ffffff'];
const MONA = [
  { k: 'splash', id: 'water/splash', fps: 12, keep: 0.9, opts: { stone: false } },
  { k: 'jet', id: 'water/water-jet', fps: 12 },
  { k: 'wave', id: 'water/wave-crash', fps: 10, skip: 0.5, keep: 1.5 },
  { k: 'geyser', id: 'water/geyser', fps: 8, skip: 1.6, keep: 1.5 },
  { k: 'frost', id: 'ice/frost-breath', fps: 12 },
  { k: 'shatter', id: 'ice/ice-shatter', fps: 12, keep: 1.0 },
  { k: 'flake', id: 'ice/snowflake-burst', fps: 10, keep: 1.4 },
  { k: 'spikes', id: 'ice/ice-spikes', fps: 10, keep: 1.5 },
  { k: 'zap', id: 'lightning/zap-hit', fps: 15, keep: 0.7, opts: { palette: VOLT, sparks: VOLTS } }, // Pokemon's electricity is yellow
  { k: 'clap', id: 'lightning/thunderclap', fps: 12, keep: 1.2, opts: { palette: VOLT, sparks: VOLTS } },
  { k: 'fbreath', id: 'fire/fire-breath', fps: 12 },
  { k: 'flame', id: 'fire/flamethrower', fps: 10 },
  { k: 'fring', id: 'fire/fire-ring', fps: 10, keep: 1.4 },
];
const MONB = [
  { k: 'vine', id: 'nature/vine-whip', fps: 12, keep: 1.2 },
  { k: 'leaves', id: 'nature/leaf-storm', fps: 10 },
  { k: 'bloom', id: 'nature/healing-bloom', fps: 10, skip: 0.3, keep: 1.8 },
  { k: 'thorns', id: 'nature/thorns', fps: 10, keep: 1.4 },
  { k: 'acid', id: 'nature/acid-splash', fps: 12, skip: 0.25, keep: 0.9 },
  { k: 'gas', id: 'nature/poison-cloud', fps: 5 },
  { k: 'quake', id: 'nature/quake', fps: 10, keep: 1.5 },
  { k: 'spike', id: 'nature/earth-spike', fps: 8, skip: 0.3, keep: 1.4 },
  { k: 'dirt', id: 'explosions/dirt-explosion', fps: 8, keep: 1.2 },
  { k: 'tendril', id: 'shadow/shadow-tendrils', fps: 10, skip: 0.3, keep: 1.5 },
  { k: 'feather', id: 'holy/feather-burst', fps: 10, keep: 1.5 },
  { k: 'bless', id: 'holy/blessing', fps: 10 },
  { k: 'confused', id: 'status/confused', fps: 10 }, // over the head: those drawn on the body (burning, frozen...) need its outline
  { k: 'rage', id: 'status/rage', fps: 10 },
];
const MONG = [
  { k: 'hammer', id: 'melee/hammer-smash', fps: 12, keep: 1.1 },
  { k: 'cleave', id: 'melee/heavy-cleave', fps: 12, skip: 0.4, keep: 1.0 },
  { k: 'whip', id: 'melee/whip-crack', fps: 15, keep: 0.7 },
  { k: 'reap', id: 'melee/scythe-reap', fps: 12, keep: 1.1 },
  { k: 'sweep', id: 'melee/spear-sweep', fps: 12, keep: 0.9 },
  { k: 'drain', id: 'shadow/life-steal', fps: 12, keep: 1.6 },
  { k: 'rune', id: 'arcane/rune-circle', fps: 8 },
  { k: 'shield', id: 'holy/divine-shield', fps: 10 },
  { k: 'smite', id: 'holy/smite', fps: 10, skip: 0.6, keep: 1.2 },
  { k: 'stars', id: 'arcane/star-fall', fps: 10, keep: 1.6 },
  { k: 'spore', id: 'nature/spore-burst', fps: 10, skip: 0.8, keep: 1.6 },
];
const grey = function (v) { v = Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0'); return '#' + v + v + v; };
const lum = function (h) { h = h.replace('#', ''); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; const n = parseInt(h.slice(0, 6), 16); return 0.299 * (n >> 16 & 255) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255); };
// GREY0: the darkest step of a palette baked in greys (js/main.js maps GREY0..255 onto a ramp's ends)
const GREY0 = 24;
const greyOpts = function (o) {
  const out = {};
  for (const k in o) { const v = o[k];
    if (k === 'palette' && Array.isArray(v)) out[k] = v.map(function (_, i) { return grey(GREY0 + (255 - GREY0) * i / (v.length - 1)); });
    else if (Array.isArray(v) && typeof v[0] === 'string' && v[0][0] === '#') out[k] = v.map(function (c) { return grey(lum(c)); });
    else if (typeof v === 'string' && v[0] === '#') out[k] = grey(lum(v)); }
  return out;
};

// A picture for each effect: grey: painted in greys, for the game to colour; px: see above.
const MAXW = 2048, out = {}, sheets = [[FX, {}], [ATK, { grey: true }], [MONA, { px: true }], [MONB, { px: true }], [MONG, { grey: true, px: true }]].flatMap(function (g) { return g[0].map(function (F) { return { file: 'pfx/' + F.k + '.webp', fx: [F], items: [], ...g[1] }; }); });
const add = function (a, b) { // light from the two layers, summed
  const o = new Uint32Array(a.length);
  for (let i = 0; i < a.length; i++) { const p = a[i], q = b[i]; if (!((p | q) & 0xffffff)) continue; let v = 0xff000000; for (let s = 0; s < 24; s += 8) v |= Math.min(255, ((p >>> s) & 255) + ((q >>> s) & 255)) << s; o[i] = v >>> 0; }
  return o;
};
for (let si = 0; si < sheets.length; si++) for (const F of sheets[si].fx) {
  const items = sheets[si].items;
  const fx = await loadEffect(F.id, join(SRC, 'src/fx')), M = fx.meta, [w0, h0] = M.size, [OX, OY] = M.origin;
  const n = Math.round((F.keep ?? M.duration) * F.fps) + (M.loop ? 0 : 1);
  const opts = sheets[si].grey ? { ...greyOpts(M.options || {}), ...greyOpts(F.opts || {}) } : F.opts;
  const inst = createFx(fx.mod, { x: OX, y: OY, ...opts, actor: ghost(F.dot, sheets[si].px) }), frames = [];
  for (let i = 0; i < Math.round((F.skip || 0) * F.fps); i++) inst.update(1 / F.fps);
  for (let i = 0; i < n; i++) {
    if (i > 0) inst.update(1 / F.fps);
    const b = createFrame(w0, h0), f = createFrame(w0, h0);
    inst.draw(b, 'back'); inst.draw(f, 'front');
    const l = { w: w0, h: h0, light: add(b.light, f.light) }; edgeFade(l); // as pixelfx's own sheets: no glow cut off square
    frames.push({ b: b.color, f: f.color, l: l.light });
  }
  // one cut short fades out over its last quarter second, rather than stopping dead
  if (F.keep && F.keep + (F.skip || 0) < M.duration) frames.forEach(function (fr, i) {
    const k = Math.min(1, (F.keep - i / F.fps) / 0.25 + 0.15); if (k >= 1) return;
    for (const L of ['b', 'f']) for (let j = 0; j < fr[L].length; j++) { const c = fr[L][j]; if (c >>> 24) fr[L][j] = ((c & 0xffffff) | (Math.round((c >>> 24) * k) << 24)) >>> 0; }
    for (let j = 0; j < fr.l.length; j++) { const c = fr.l[j]; if (c & 0xffffff) fr.l[j] = (0xff000000 | Math.round((c & 255) * k) | (Math.round(((c >>> 8) & 255) * k) << 8) | (Math.round(((c >>> 16) & 255) * k) << 16)) >>> 0; }
  });
  if (out[F.k]) throw new Error('two effects called ' + F.k);
  out[F.k] = { n, fps: F.fps, loop: M.loop ? 1 : 0, s: si, piv: F.piv };
  // each layer trimmed to what it ever covers, a pixel spare round it (the light to even bounds, as it halves)
  for (const L of ['b', 'f', 'l']) {
    if (F.no && F.no.includes(L)) continue; // a layer left out (the storm cloud's shadow behind a lightning strike)
    const on = L === 'l' ? function (v) { return v & 0xffffff; } : function (v) { return v >>> 24; };
    let x0 = w0, y0 = h0, x1 = -1, y1 = -1;
    for (const fr of frames) for (let y = 0; y < h0; y++) for (let x = 0; x < w0; x++) if (on(fr[L][y * w0 + x])) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) continue; // nothing on this layer
    x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1); x1 = Math.min(w0 - 1, x1 + 1); y1 = Math.min(h0 - 1, y1 + 1);
    if (L === 'l') { x0 &= ~1; y0 &= ~1; }
    let w = x1 - x0 + 1, h = y1 - y0 + 1; if (L === 'l') { w += w & 1; h += h & 1; }
    const get = function (fr, x, y) { x += x0; y += y0; return x < w0 && y < h0 ? fr[L][y * w0 + x] : 0; };
    // light: (w/2 + 1) x (h/2 + 1), the extra row and column left dark, so a frame drawn smoothed never takes its neighbour's edge
    const cw = L === 'l' ? w / 2 + 1 : w, ch = L === 'l' ? h / 2 + 1 : h, rows = Math.ceil(n * cw / MAXW), cols = Math.ceil(n / rows);
    const it = { k: F.k, L, w, h, cw, ch, cols, bw: cols * cw, bh: rows * ch, frames, get, ax: OX - x0, ay: OY - y0 };
    items.push(it); out[F.k][L] = it;
  }
}
const PNG = mkdtempSync(join(tmpdir(), 'pfx-'));
mkdirSync(join(ROOT, 'img', 'pfx'), { recursive: true });
for (const sh of sheets) {
  // shelves: the tallest blocks first, side by side while they fit
  const items = sh.items;
  items.sort(function (a, b) { return b.bh - a.bh || b.bw - a.bw; });
  let H = 0; const shelves = [];
  for (const b of items) {
    let s = shelves.find(function (s) { return s.x + b.bw <= MAXW && b.bh <= s.h; });
    if (!s) { s = { y: H, h: b.bh, x: 0 }; shelves.push(s); H += b.bh; }
    b.x = s.x; b.y = s.y; s.x += b.bw;
  }
  const W = Math.max(...shelves.map(function (s) { return s.x; })), img = new Uint8ClampedArray(W * H * 4);
  for (const b of items) b.frames.forEach(function (fr, i) {
    const X = b.x + (i % b.cols) * b.cw, Y = b.y + Math.floor(i / b.cols) * b.ch;
    if (b.L !== 'l') for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
      const c = b.get(fr, x, y); if (!(c >>> 24)) continue;
      const d = ((Y + y) * W + X + x) * 4; img[d] = c & 255; img[d + 1] = (c >>> 8) & 255; img[d + 2] = (c >>> 16) & 255; img[d + 3] = c >>> 24;
    } else for (let y = 0; y < b.ch - 1; y++) for (let x = 0; x < b.cw - 1; x++) {
      let R = 0, G = 0, B = 0; // the average of the four it stands for: the same light, spread
      for (let j = 0; j < 4; j++) { const l = b.get(fr, x * 2 + (j & 1), y * 2 + (j >> 1)) & 0xffffff; R += l & 255; G += (l >>> 8) & 255; B += (l >>> 16) & 255; }
      if (!(R + G + B)) continue;
      const d = ((Y + y) * W + X + x) * 4; img[d] = R / 4; img[d + 1] = G / 4; img[d + 2] = B / 4; img[d + 3] = 255;
    }
  });
  // a grey sheet keeps only brightness: the few colours an effect paints for itself (smoke, a shadow) go grey too
  if (sh.grey) for (let d = 0; d < img.length; d += 4) { const v = Math.round(0.299 * img[d] + 0.587 * img[d + 1] + 0.114 * img[d + 2]); img[d] = img[d + 1] = img[d + 2] = v; }
  writeFileSync(join(PNG, sh.fx[0].k + '.png'), encodePNG(W, H, img));
  sh.W = W; sh.H = H; sh.img = img;
}
execFileSync('python3', ['-I', '-c', "import sys, os\nfrom PIL import Image\nsrc, dst = sys.argv[1:3]\nfor f in sorted(os.listdir(src)):\n    Image.open(os.path.join(src, f)).convert('RGBA').save(os.path.join(dst, f[:-4] + '.webp'), 'WEBP', lossless=True, method=6, quality=100)", PNG, join(ROOT, 'img', 'pfx')]);
rmSync(PNG, { recursive: true });
for (const f of readdirSync(join(ROOT, 'img', 'pfx'))) if (!sheets.some(function (s) { return s.file === 'pfx/' + f; })) console.warn('img/pfx/' + f + ' is no effect any more');
const lay = function (o) { return o ? '[' + [o.x, o.y, o.w, o.h, o.cols, o.ax, o.ay].join(', ') + ']' : 0; };
const js = '// Generated by tools/build-pixelfx.mjs from pixelfx (https://github.com/patch-gg/pixelfx, MIT; img/CREDITS.md): do not edit.\n' +
  '// PFX_IMG: the pictures. Each effect: n frames, baked at fps, loop if it plays round, s: which picture (one an effect); then its layers,\n' +
  '// each [x, y, w, h, cols, ax, ay]: its frames from x, y, cols to a row, w x h art pixels, with the feet of whoever it is\n' +
  '// on at ax, ay in a frame. b: colour behind the Pokemon; f: colour in front; l: light, kept at half size (frames w/2 + 1\n' +
  '// x h/2 + 1, the extra row and column dark), added on top. 0: none. PFX_TOP: how far above the feet the head is.\n' +
  '// PFX_GREY: which pictures are in greys, for js/main.js to colour: a palette\'s steps run evenly from PFX_GREY0 to white.\n' +
  '// piv: where an effect aimed some way turns, from the feet.\n' +
  'const PFX_TOP = ' + TOP + ', PFX_GREY0 = ' + GREY0 + ', PFX_IMG = ' + JSON.stringify(sheets.map(function (s) { return s.file; })) + ', PFX_GREY = ' + JSON.stringify(sheets.map(function (s) { return s.grey ? 1 : 0; })) + ', PFX = {\n' +
  Object.keys(out).map(function (k) { const o = out[k]; return '  ' + (/^[a-z_]\w*$/.test(k) ? k : JSON.stringify(k)) + ': { n: ' + o.n + ', fps: ' + o.fps + ', loop: ' + o.loop + ', s: ' + o.s + ', b: ' + lay(o.b) + ', f: ' + lay(o.f) + ', l: ' + lay(o.l) + (o.piv ? ', piv: [' + o.piv.join(', ') + ']' : '') + ' }'; }).join(',\n') + ',\n};\n';
writeFileSync(join(ROOT, 'js/pixelfx.js'), js);
for (const k in out) console.log('  ' + k.padEnd(7) + String(out[k].n).padStart(3) + ' frames  ' + ['b', 'f', 'l'].map(function (L) { const o = out[k][L]; return L + ' ' + (o ? o.w + 'x' + o.h : '-'); }).join('  '));

if (SHEET) { // every frame as the game draws it (behind, in front, the light put back at full size), over a lane-green checkerboard
  mkdirSync(SHEET, { recursive: true });
    for (const k in out) {
    const img = sheets[out[k].s].img, W = sheets[out[k].s].W, P = function (x, y) { return (y * W + x) * 4; };
    const o = out[k], ls = ['b', 'f', 'l'].filter(function (L) { return o[L]; });
    // a cell big enough for every layer, the feet at the same spot
    let L0 = 0, T0 = 0, R0 = 0, B0 = 0;
    for (const L of ls) { const q = o[L]; L0 = Math.max(L0, q.ax); T0 = Math.max(T0, q.ay); R0 = Math.max(R0, q.w - q.ax); B0 = Math.max(B0, q.h - q.ay); }
    const fw = L0 + R0, fh = T0 + B0, z = 3, cw = fw * z, ch = fh * z, cols = Math.min(o.n, Math.max(1, Math.floor(1400 / cw))), rows = Math.ceil(o.n / cols);
    const S = new Uint8ClampedArray(cols * cw * rows * ch * 4);
    const sample = function (q, i, x, y) { // the layer's pixel at frame-cell coords (x, y) of frame i, or null
      x -= L0 - q.ax; y -= T0 - q.ay; if (q.L === 'l') { x /= 2; y /= 2; }
      if (x < 0 || y < 0 || x >= q.cw - 1 || y >= q.ch - 1) return null;
      return P(q.x + (i % q.cols) * q.cw + Math.floor(x), q.y + Math.floor(i / q.cols) * q.ch + Math.floor(y));
    };
    for (let i = 0; i < o.n; i++) for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
      const ax = Math.floor(x / z), ay = Math.floor(y / z), g = ((x >> 3) + (y >> 3)) & 1 ? 70 : 54, c = [g, g + 10, g + 2];
      for (const L of ['b', 'f']) { if (!o[L]) continue; const s = sample(o[L], i, ax, ay); if (s === null) continue; const a = img[s + 3] / 255; for (let j = 0; j < 3; j++) c[j] = c[j] * (1 - a) + img[s + j] * a; }
      if (o.l) { const s = sample(o.l, i, ax, ay); if (s !== null) for (let j = 0; j < 3; j++) c[j] += img[s + j] * 0.8; }
      const d = ((Math.floor(i / cols) * ch + y) * cols * cw + (i % cols) * cw + x) * 4;
      S[d] = c[0]; S[d + 1] = c[1]; S[d + 2] = c[2]; S[d + 3] = 255;
      if (ax === L0 && ay === T0) { S[d] = 255; S[d + 1] = 0; S[d + 2] = 255; } // the feet
    }
    writeFileSync(join(SHEET, k + '.png'), encodePNG(cols * cw, rows * ch, S));
  }
  console.log('contact sheets in ' + SHEET);
}
