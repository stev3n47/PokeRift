'use strict';
// ===== Pixel drawing: shapes and text on the art-pixel grid =====
// The world is drawn one pixel per art pixel (main.js), but canvas arcs, lines and text are always smoothed, which
// shows up as blurry edges once the picture is blown up. These draw in whole art pixels instead, with hard edges like the art.
// Positions are world units (two per art pixel); sizes are art pixels unless a name says otherwise.

// A filled oval, rx by ry art pixels around (x, y).
function pxOval(g, x, y, rx, ry) {
  const X = Math.round(x / 2), Y = Math.round(y / 2); g.beginPath();
  for (let j = -ry; j <= ry; j++) { const h = ovalW(rx, ry, j); if (h >= 0) g.rect((X - h) * 2, (Y + j) * 2, (2 * h + 1) * 2, 2); }
  g.fill();
}
function ovalW(rx, ry, j) { return Math.abs(j) > ry ? -1 : Math.round((rx + 0.5) * Math.sqrt(Math.max(0, 1 - (j * j) / ((ry + 0.5) * (ry + 0.5)))) - 0.5); }
// An oval's outline, one pixel wide: each row runs from where the row beyond it ends to its own edge, so there are no gaps.
function pxRing(g, x, y, rx, ry) {
  const X = Math.round(x / 2), Y = Math.round(y / 2); g.beginPath();
  for (let j = -ry; j <= ry; j++) {
    const h = ovalW(rx, ry, j), inner = Math.min(h - 1, ovalW(rx, ry, j + (j < 0 ? -1 : 1))), w = h - inner;
    if (inner < 0) g.rect((X - h) * 2, (Y + j) * 2, (2 * h + 1) * 2, 2);
    else { g.rect((X - h) * 2, (Y + j) * 2, w * 2, 2); g.rect((X + inner + 1) * 2, (Y + j) * 2, w * 2, 2); }
  }
  g.fill();
}
// A clean one-pixel circle of radius R (the midpoint algorithm), as x, y, angle triples. Kept per radius.
const CIRC = {};
function circPts(R) {
  let c = CIRC[R]; if (c) return c; c = CIRC[R] = [];
  const add = function (x, y) { c.push(x, y, Math.atan2(y, x)); };
  if (R <= 0) { add(0, 0); return c; }
  for (let x = R, y = 0, e = 1 - R; x >= y;) { add(x, y); add(y, x); add(-y, x); add(-x, y); add(-x, -y); add(-y, -x); add(y, -x); add(x, -y); y++; if (e < 0) e += 2 * y + 1; else { x--; e += 2 * (y - x) + 1; } }
  return c;
}
// A circle of radius r (world units): th pixels thick, dashed (dash: [on, off] in world units, moved along by dash[2]),
// or only the arc from angle a0 to a1 (clockwise on screen).
function pxCircle(g, x, y, r, th, dash, a0, a1) {
  const X = Math.round(x / 2), Y = Math.round(y / 2), R0 = Math.round(r / 2), per = dash ? dash[0] + dash[1] : 0, sh = dash && dash[2] ? dash[2] : 0;
  g.beginPath();
  for (let k = 0; k < (th || 1); k++) {
    const R = R0 - k; if (R < 0) break; const c = circPts(R);
    for (let i = 0; i < c.length; i += 3) {
      const a = c[i + 2];
      if (a0 !== undefined) { let d = a - a0; d -= Math.floor(d / 6.2832) * 6.2832; if (d > a1 - a0) continue; }
      if (per) { let s = ((a + 3.1416) * R0 * 2 + sh) % per; if (s < 0) s += per; if (s >= dash[0]) continue; } // distance round the circle
      g.rect((X + c[i]) * 2, (Y + c[i + 1]) * 2, 2, 2);
    }
  }
  g.fill();
}
// A straight line in pixels (Bresenham), th pixels thick, dashed like pxCircle.
// Part of a circle, strongest at angle am and gone half an angle either side of it, in four steps of alpha.
function pxArcFade(g, x, y, r, am, half, th, al) {
  const X = Math.round(x / 2), Y = Math.round(y / 2), R0 = Math.round(r / 2);
  for (let q = 0; q < 4; q++) { g.globalAlpha = al * (1 - q * 0.25); g.beginPath();
    for (let k = 0; k < (th || 1); k++) { const c = circPts(R0 - k); for (let i = 0; i < c.length; i += 3) { let d = c[i + 2] - am; d = Math.abs(d - Math.round(d / 6.2832) * 6.2832) / half; if (d < 1 && ((d * 4) | 0) === q) g.rect((X + c[i]) * 2, (Y + c[i + 1]) * 2, 2, 2); } }
    g.fill(); }
  g.globalAlpha = 1;
}
function pxLine(g, x0, y0, x1, y1, th, dash) {
  let X = Math.round(x0 / 2), Y = Math.round(y0 / 2); const X1 = Math.round(x1 / 2), Y1 = Math.round(y1 / 2), dx = Math.abs(X1 - X), dy = -Math.abs(Y1 - Y), sx = X < X1 ? 1 : -1, sy = Y < Y1 ? 1 : -1, t = th || 1, per = dash ? dash[0] + dash[1] : 0;
  g.beginPath();
  for (let n = 0, e = dx + dy; n < 3000; n++) {
    if (!per || (n * 2) % per < dash[0]) g.rect((X - (t >> 1)) * 2, (Y - (t >> 1)) * 2, t * 2, t * 2);
    if (X === X1 && Y === Y1) break;
    const e2 = 2 * e; if (e2 >= dy) { e += dy; X += sx; } if (e2 <= dx) { e += dx; Y += sy; }
  }
  g.fill();
}
// ----- the effects' shapes (v133) -----
// Particles, shots, rings and beams (fx.js) were drawn with canvas arcs, strokes and squares at any fraction of a pixel, so
// each had a soft, half-lit edge beside crisp sprites. These take world units like the ones above, use g's fillStyle, and
// never overlap themselves, so they can be see-through.
function pxN(s) { return Math.max(1, Math.round(s / 2)); } // world units to whole art pixels, at least one
// A square n art pixels wide about (x, y).
function pxSq(g, x, y, n) { g.fillRect(Math.round((x - n) / 2) * 2, Math.round((y - n) / 2) * 2, n * 2, n * 2); }
// A disc of radius r: its rows' insets are kept per width, rows alike drawn as one box. Three pixels wide it is a plus.
const PXD = {};
function pxDisc(g, x, y, r) {
  const n = Math.max(1, Math.round(r)); let d = PXD[n];
  if (!d) { d = PXD[n] = []; for (let j = 0, at = -1; j < n; j++) { const q = j + 0.5 - n / 2, i = n === 3 ? (j === 1 ? 0 : 1) : Math.round(n / 2 - Math.sqrt(n * n / 4 - q * q)); if (at >= 0 && d[at] === i) d[at + 2]++; else { at = d.length; d.push(i, j, 1); } } }
  const X = Math.round((x - n) / 2) * 2, Y = Math.round((y - n) / 2) * 2;
  for (let k = 0; k < d.length; k += 3) g.fillRect(X + d[k] * 2, Y + d[k + 1] * 2, (n - d[k] * 2) * 2, d[k + 2] * 2);
}
// An oval's outline th art pixels thick (rx, ry in world units), from its edge inward.
function pxBand(g, x, y, rx, ry, th) {
  const X = Math.round(x / 2), Y = Math.round(y / 2), a = Math.max(1, Math.round(rx / 2)), b = Math.max(1, Math.round(ry / 2)); g.beginPath();
  for (let j = -b; j <= b; j++) { const h = ovalW(a, b, j), i = a > th ? Math.min(h - 1, ovalW(a - th, b - th, j)) : -1;
    if (i < 0) g.rect((X - h) * 2, (Y + j) * 2, (2 * h + 1) * 2, 2); else { g.rect((X - h) * 2, (Y + j) * 2, (h - i) * 2, 2); g.rect((X + i + 1) * 2, (Y + j) * 2, (h - i) * 2, 2); } }
  g.fill();
}
// A straight line th art pixels thick, in runs along its longer way.
function pxSeg(g, x0, y0, x1, y1, th) {
  let X = Math.round(x0 / 2), Y = Math.round(y0 / 2), X1 = Math.round(x1 / 2), Y1 = Math.round(y1 / 2); const t = th || 1, o = t >> 1, flat = Math.abs(X1 - X) >= Math.abs(Y1 - Y);
  if (!flat) { let q = X; X = Y; Y = q; q = X1; X1 = Y1; Y1 = q; } if (X1 < X) { let q = X; X = X1; X1 = q; q = Y; Y = Y1; Y1 = q; }
  const s = X1 > X ? (Y1 - Y) / (X1 - X) : 0;
  for (let i = X, a = X, r = Y; i <= X1; i++) { const q = i < X1 ? Math.round(Y + s * (i + 1 - X)) : NaN; if (q === r) continue;
    if (flat) g.fillRect(a * 2, (r - o) * 2, (i + 1 - a) * 2, t * 2); else g.fillRect((r - o) * 2, a * 2, t * 2, (i + 1 - a) * 2); a = i + 1; r = q; }
}
// A filled shape from its corners (x, y, x, y, ...), row by row: a pixel is in it if its middle is.
const PXCUT = []; // where a row crosses the shape's sides
function pxPoly(g, p) {
  let lo = 1e9, hi = -1e9; const n = p.length; for (let i = 1; i < n; i += 2) { if (p[i] < lo) lo = p[i]; if (p[i] > hi) hi = p[i]; }
  for (let Y = Math.floor(lo / 2), E = Math.ceil(hi / 2); Y < E; Y++) { const c = Y * 2 + 1, xs = PXCUT; let m = 0;
    for (let i = 0, j = n - 2; i < n; j = i, i += 2) { const ya = p[j + 1], yb = p[i + 1]; if (ya <= c !== yb <= c) { const v = p[j] + (c - ya) / (yb - ya) * (p[i] - p[j]); let k = m++; while (k > 0 && xs[k - 1] > v) { xs[k] = xs[k - 1]; k--; } xs[k] = v; } } // (kept in order as they come)
    for (let k = 0; k + 1 < m; k += 2) { const a = Math.round(xs[k] / 2), b = Math.round(xs[k + 1] / 2); if (b > a) g.fillRect(a * 2, Y * 2, (b - a) * 2, 2); } }
}
// Fades go down in five steps, like a hand-drawn effect's, instead of a new shade every frame.
function pxA(a) { return a <= 0 ? 0 : a >= 1 ? 1 : Math.ceil(a * 5) / 5; }
// A shade by pattern instead of by see-through: col on n of every 16 pixels, in an even 4 x 4 grid laid on the world's own
// pixels, so it stays put as the view slides over it. For fillStyle, under a transform where one art pixel is two units.
const PXT = Object.create(null), PXB = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; let pxtN = 0;
function pxTone(col, n) {
  n = Math.round(n); if (n >= 16) return col; if (n <= 0) return 'rgba(0,0,0,0)'; const k = col + n; let p = PXT[k]; if (p) return p;
  if (++pxtN > 300) { for (const q in PXT) delete PXT[q]; pxtN = 1; }
  const c = document.createElement('canvas'); c.width = c.height = 4; const g = c.getContext('2d'); g.fillStyle = col; for (let i = 0; i < 16; i++) if (PXB[i] < n) g.fillRect(i & 3, i >> 2, 1, 1);
  p = g.createPattern(c, 'repeat'); if (p.setTransform && typeof DOMMatrix !== 'undefined') p.setTransform(new DOMMatrix([2, 0, 0, 2, 0, 0])); return (PXT[k] = p);
}
// A box of whole art pixels: X, Y, w, h all in art pixels.
function pxBox(g, X, Y, w, h, col) { g.fillStyle = col; g.fillRect(X * 2, Y * 2, w * 2, h * 2); }

// ----- the pixel font: 5×7 for numbers and labels, 3×5 for the small print on health bars -----
const PF = { 7: {}, 5: {} };
(function () {
  const big = {
    '0': '.###. #...# #...# #...# #...# #...# .###.', '1': '..#.. .##.. ..#.. ..#.. ..#.. ..#.. .###.', '2': '.###. #...# ....# ...#. ..#.. .#... #####',
    '3': '####. ....# ....# .###. ....# ....# ####.', '4': '...#. ..##. .#.#. #..#. ##### ...#. ...#.', '5': '##### #.... ####. ....# ....# #...# .###.',
    '6': '..##. .#... #.... ####. #...# #...# .###.', '7': '##### ....# ...#. ..#.. .#... .#... .#...', '8': '.###. #...# #...# .###. #...# #...# .###.',
    '9': '.###. #...# #...# .#### ....# ...#. .##..',
    'A': '.###. #...# #...# ##### #...# #...# #...#', 'B': '####. #...# #...# ####. #...# #...# ####.', 'C': '.###. #...# #.... #.... #.... #...# .###.',
    'D': '###.. #..#. #...# #...# #...# #..#. ###..', 'E': '##### #.... #.... ####. #.... #.... #####', 'F': '##### #.... #.... ####. #.... #.... #....',
    'G': '.###. #...# #.... #.### #...# #...# .####', 'H': '#...# #...# #...# ##### #...# #...# #...#', 'I': '### .#. .#. .#. .#. .#. ###',
    'J': '..### ...#. ...#. ...#. ...#. #..#. .##..', 'K': '#...# #..#. #.#.. ##... #.#.. #..#. #...#', 'L': '#.... #.... #.... #.... #.... #.... #####',
    'M': '#...# ##.## #.#.# #.#.# #...# #...# #...#', 'N': '#...# #...# ##..# #.#.# #..## #...# #...#', 'O': '.###. #...# #...# #...# #...# #...# .###.',
    'P': '####. #...# #...# ####. #.... #.... #....', 'Q': '.###. #...# #...# #...# #.#.# #..#. .##.#', 'R': '####. #...# #...# ####. #.#.. #..#. #...#',
    'S': '.#### #.... #.... .###. ....# ....# ####.', 'T': '##### ..#.. ..#.. ..#.. ..#.. ..#.. ..#..', 'U': '#...# #...# #...# #...# #...# #...# .###.',
    'V': '#...# #...# #...# #...# #...# .#.#. ..#..', 'W': '#...# #...# #...# #.#.# #.#.# #.#.# .#.#.', 'X': '#...# #...# .#.#. ..#.. .#.#. #...# #...#',
    'Y': '#...# #...# .#.#. ..#.. ..#.. ..#.. ..#..', 'Z': '##### ....# ...#. ..#.. .#... #.... #####',
    '+': '..... ..#.. ..#.. ##### ..#.. ..#.. .....', '-': '..... ..... ..... ##### ..... ..... .....', '!': '# # # # # . #', '?': '.###. #...# ....# ...#. ..#.. ..... ..#..',
    ':': '. # . . . # .', '.': '. . . . . . #', '/': '....# ....# ...#. ..#.. .#... #.... #....', '◆': '..... ..#.. .###. ##### .###. ..#.. .....',
    '₽': '.###. .#..# .#..# .###. ###.. .#... .#...'
  };
  const small = {
    '0': '### #.# #.# #.# ###', '1': '.#. ##. .#. .#. ###', '2': '### ..# ### #.. ###', '3': '### ..# .## ..# ###', '4': '#.# #.# ### ..# ..#',
    '5': '### #.. ### ..# ###', '6': '### #.. ### #.# ###', '7': '### ..# ..# .#. .#.', '8': '### #.# ### #.# ###', '9': '### #.# ### ..# ###',
    'A': '.#. #.# ### #.# #.#', 'B': '##. #.# ##. #.# ##.', 'C': '.## #.. #.. #.. .##', 'D': '##. #.# #.# #.# ##.', 'E': '### #.. ##. #.. ###',
    'F': '### #.. ##. #.. #..', 'G': '.## #.. #.# #.# .##', 'H': '#.# #.# ### #.# #.#', 'I': '### .#. .#. .#. ###', 'J': '..# ..# ..# #.# .#.',
    'K': '#.# #.# ##. #.# #.#', 'L': '#.. #.. #.. #.. ###', 'M': '#.# ### ### #.# #.#', 'N': '##. #.# #.# #.# #.#', 'O': '.#. #.# #.# #.# .#.',
    'P': '##. #.# ##. #.. #..', 'Q': '.#. #.# #.# ##. .##', 'R': '##. #.# ##. #.# #.#', 'S': '.## #.. .#. ..# ##.', 'T': '### .#. .#. .#. .#.',
    'U': '#.# #.# #.# #.# ###', 'V': '#.# #.# #.# #.# .#.', 'W': '#.# #.# ### ### #.#', 'X': '#.# #.# .#. #.# #.#', 'Y': '#.# #.# .#. .#. .#.',
    'Z': '### ..# .#. #.. ###', '+': '... .#. ### .#. ...', '-': '... ... ### ... ...', ':': '. # . # .', '.': '. . . . #', '/': '..# ..# .#. #.. #..',
    '!': '# # # . #', '?': '### ..# .## ... .#.', '◆': '..#.. .###. ##### .###. ..#..', '₽': '.##. .#.# .##. ###. .#..'
  };
  [[big, 7], [small, 5]].forEach(function (p) { for (const ch in p[0]) { const rows = p[0][ch].split(' '); PF[p[1]][ch] = { w: rows[0].length, rows: rows }; } });
})();
// Each string is drawn once per colour into a small canvas, outline and all, and kept.
const PTC = new Map();
function ptCanvas(s, col, f, ol) {
  const key = f + col + (ol || '') + '|' + s; let c = PTC.get(key); if (c) { PTC.delete(key); PTC.set(key, c); return c; } // a hit moves to the back
  if (PTC.size > 500) { let n = 50; for (const k of PTC.keys()) { PTC.delete(k); if (--n <= 0) break; } } // past 500 the 50 least recently used go, not all (v117)
  const F = PF[f], gl = []; let w = 0;
  for (const ch of String(s).toUpperCase()) { const q = ch === ' ' ? null : F[ch] || F['?']; gl.push(q); w += (q ? q.w : f === 7 ? 3 : 2) + 1; }
  const pad = ol ? 1 : 0; c = document.createElement('canvas'); c.width = Math.max(1, w - 1 + pad * 2); c.height = f + pad * 2;
  const g = c.getContext('2d');
  const plot = function (ox, oy) { let x = pad + ox; for (let i = 0; i < gl.length; i++) { const q = gl[i]; if (q) for (let r = 0; r < f; r++) for (let k = 0; k < q.w; k++) if (q.rows[r].charCodeAt(k) === 35) g.fillRect(x + k, pad + oy + r, 1, 1); x += (q ? q.w : f === 7 ? 3 : 2) + 1; } };
  if (ol) { g.fillStyle = ol; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) plot(dx, dy); }
  g.fillStyle = col; plot(0, 0);
  PTC.set(key, c); return c;
}
// Text centred on (x, y) (world units), in font f (7 or 5), with an outline colour ol, sc times the size (a whole number).
// al: -1 starts the text at x, 1 ends it there. Returns its width in art pixels.
function ptext(g, s, x, y, col, f, ol, sc, al) {
  const c = ptCanvas(s, col, f || 7, ol), k = sc || 1, w = c.width * k, h = c.height * k;
  const X = Math.round(x / 2) - (al === -1 ? 0 : al === 1 ? w : w >> 1), Y = Math.round(y / 2) - (h >> 1);
  g.drawImage(c, X * 2, Y * 2, w * 2, h * 2); return w;
}
// A colour a little lighter, for the top row of a bar.
const LITC = Object.create(null);
function lit(col) {
  let v = LITC[col]; if (v) return v;
  const m = /^#([0-9a-f]{6})$/i.exec(col); if (!m) return (LITC[col] = col);
  const n = parseInt(m[1], 16), f = function (c) { return Math.round(c + (255 - c) * 0.45); };
  return (LITC[col] = 'rgb(' + f(n >> 16) + ',' + f((n >> 8) & 255) + ',' + f(n & 255) + ')');
}
