'use strict';
// ===== Arena damage =====
// Moves mark the ground where they land, and towers wear their damage. Fire scorches the ground, water and poison leave
// puddles, ice a patch of frost, lightning branching burns, rock, ground and fighting moves a cracked crater, grass and fairy
// moves scattered leaves and petals, and psychic, ghost, dragon and dark moves a fading sigil. Each mark is painted once,
// pixel by pixel, into a small canvas of its own and drawn on the ground under everything standing there; it fades after a
// while, and a fresh one glows (embers, sparks) as it cools. A fallen tower leaves a crater that stays for the match.
// Cosmetic only: it uses Math.random and never touches the match. ctx, paused, seen, trauma and the rest live in main.js.

// ----- a small pixel buffer: marks are painted into it, then put on a canvas in one go -----
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function dith(x, y, v) { return v * 16 > BAYER[((y & 3) << 2) | (x & 3)]; } // true for an evenly spread share v of pixels
function pbuf(w, h) { return { w: w, h: h, d: new Uint8ClampedArray(w * h * 4) }; }
function pput(B, x, y, c) { // c: [r, g, b, alpha 0-1], laid over what is there
  x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= B.w || y >= B.h) return;
  const i = (y * B.w + x) * 4, d = B.d, sa = c[3], da = d[i + 3] / 255, oa = sa + da * (1 - sa); if (oa <= 0) return;
  for (let k = 0; k < 3; k++) d[i + k] = (c[k] * sa + d[i + k] * da * (1 - sa)) / oa;
  d[i + 3] = oa * 255;
}
function pcanvas(B) { const c = document.createElement('canvas'); c.width = B.w; c.height = B.h; const g = c.getContext('2d'), im = g.createImageData(B.w, B.h); im.data.set(B.d); g.putImageData(im, 0, 0); return c; }
// An uneven blob rx by ry pixels round (cx, cy): f(x, y, d, a) for each pixel out to `out`, d being 0 at the centre and 1 at the ragged edge.
function pblob(cx, cy, rx, ry, rough, out, f) {
  const p1 = Math.random() * 6.28, p2 = Math.random() * 6.28, p3 = Math.random() * 6.28, mx = Math.ceil(rx * out * (1 + rough)) + 1, my = Math.ceil(ry * out * (1 + rough)) + 1;
  for (let y = -my; y <= my; y++) for (let x = -mx; x <= mx; x++) {
    const dx = x / Math.max(1, rx), dy = y / Math.max(1, ry), a = Math.atan2(dy, dx), n = 1 + rough * (0.5 * Math.sin(3 * a + p1) + 0.3 * Math.sin(5 * a + p2) + 0.2 * Math.sin(8 * a + p3)), d = Math.hypot(dx, dy) / n;
    if (d < out) f(cx + x, cy + y, d, a);
  }
}
// A jagged line wandering from (x, y) in direction a for n pixels (flattened to lie on the ground), forking now and then. f(x, y, k): k runs 0 to 1 along it.
function pcrack(x, y, a, n, jit, fork, f) {
  for (let i = 0; i < n; i++) {
    if (i % 2 === 0) a += (Math.random() - 0.5) * jit;
    x += Math.cos(a); y += Math.sin(a) * 0.66; f(Math.round(x), Math.round(y), i / n);
    if (fork > 0 && i > 2 && i < n - 3 && Math.random() < 0.07) pcrack(x, y, a + (Math.random() < 0.5 ? 0.75 : -0.75), Math.floor((n - i) * 0.55), jit, fork - 1, f);
  }
}
function rgbA(c, a) { if (c[0] === '#') { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255, a]; } const m = c.match(/\d+/g); return [+m[0], +m[1], +m[2], a]; } // '#rrggbb' or 'rgb(r,g,b)'

// What each type leaves (by type number: normal, fighting, flying, poison, ground, rock, bug, ghost, steel, fire, water,
// grass, electric, psychic, ice, dragon, dark, fairy).
const SCST = ['scuff', 'crack', 'gust', 'sludge', 'crack', 'crack', 'leaf', 'sigil', 'crack', 'scorch', 'puddle', 'leaf', 'burn', 'sigil', 'frost', 'sigil', 'crack', 'leaf'];
// How long each lasts and how long a fresh one glows (frames at 60 a second).
const SCLIFE = { scorch: [960, 150], puddle: [600, 0], sludge: [720, 0], frost: [840, 60], burn: [720, 50], crack: [1200, 0], scuff: [540, 0], gust: [420, 0], leaf: [720, 0], sigil: [420, 120] };
const SCARS = [], SCAR_MAX = 44;

// Paints one mark. R: its radius in art pixels. Returns the canvases and where the centre sits in them.
// The marks' fixed colours, made once rather than as a new array for every pixel painted (v115).
const SCK = [[22, 14, 10, 0.78], [34, 22, 14, 0.62], [52, 34, 20, 0.45], [60, 40, 24, 0.35], [255, 214, 70, 1], [255, 140, 42, 1], [224, 70, 26, 1], [240, 90, 30, 0.55], [30, 86, 190, 0.8], [58, 132, 226, 0.72], [22, 44, 40, 0.34], [200, 236, 255, 0.95], [96, 36, 120, 0.72], [140, 60, 160, 0.62], [40, 20, 40, 0.32], [224, 168, 236, 0.9], [255, 255, 255, 0.8], [255, 255, 255, 0.95], [60, 20, 70, 0.6], [236, 248, 255, 0.6], [212, 238, 255, 0.5], [196, 230, 252, 0.42], [255, 255, 255, 0.6], [26, 20, 14, 0.75], [40, 30, 18, 0.5], [255, 255, 230, 1], [176, 136, 88, 0.95], [120, 92, 60, 0.95], [168, 173, 182, 0.95], [106, 110, 120, 0.95], [40, 28, 18, 0.42], [52, 38, 24, 0.3], [236, 218, 180, 0.4], [30, 20, 12, 0.45], [0, 0, 0, 0.35], [44, 32, 22, 0.32], [0, 0, 0, 0.1], [0, 0, 0, 0.28], [255, 255, 255, 1], [20, 12, 28, 0.3]];
const SCWET = { puddle: { damp: [40, 40, 36, 0.22], edge: [38, 48, 58, 0.6], bank: [44, 84, 124, 0.92], deep: [70, 126, 172, 0.88], body: [104, 164, 204, 0.86], light: [158, 208, 234, 0.9], hl: [244, 252, 255, 0.97] }, sludge: { damp: [44, 28, 44, 0.24], edge: [40, 22, 44, 0.65], bank: [62, 28, 78, 0.92], deep: [96, 44, 118, 0.9], body: [134, 68, 156, 0.9], light: [172, 104, 190, 0.9], hl: [236, 190, 246, 0.95] } };
function paintScar(st, ty, R) {
  const rx = R, ry = Math.max(2, Math.round(R * 0.66)), hx = Math.ceil(R * 1.6) + 2, hy = Math.ceil(R * 1.6 * 0.66) + 2, cx = hx, cy = hy;
  const B = pbuf(hx * 2 + 1, hy * 2 + 1); let H = null; const sp = [];
  const hot = function () { return H || (H = pbuf(B.w, B.h)); };
  if (st === 'scorch') {
    pblob(cx, cy, rx, ry, 0.24, 1.3, function (x, y, d) {
      if (d < 0.45) pput(B, x, y, SCK[0]); else if (d < 0.8) pput(B, x, y, SCK[1]);
      else if (d < 1) { if (dith(x, y, 0.8)) pput(B, x, y, SCK[2]); } else if (dith(x, y, (1.3 - d) / 0.3 * 0.45)) pput(B, x, y, SCK[3]);
      if (d < 0.72 && Math.random() < 0.13) pput(hot(), x, y, d < 0.32 ? SCK[4] : Math.random() < 0.5 ? SCK[5] : SCK[6]);
      else if (d > 0.3 && d < 0.55 && dith(x, y, 0.3)) pput(hot(), x, y, SCK[7]);
    });
    for (let i = 0, n = 6 + (Math.random() * 4 | 0); i < n; i++) { const a = i / n * 6.2832 + Math.random() * 0.5; pcrack(cx + Math.cos(a) * rx * 0.6, cy + Math.sin(a) * ry * 0.6, a, Math.round(rx * (0.5 + Math.random() * 0.6)), 0.5, 0, function (x, y, k) { if (dith(x, y, 1 - k * 0.8)) pput(B, x, y, [34, 22, 14, 0.55 * (1 - k * 0.6)]); }); }
  } else if (st === 'puddle' || st === 'sludge') { // lying water, as after rain (js/weather.js): a dark wet edge, the bank's shade, the sky in it in soft bands, glints (v153; before, a blob of blue jelly)
    const W = SCWET[st], ryw = Math.max(2, R * 0.6), p = Math.random() * 6.28, sun = [];
    for (let i = 0, n = R > 8 ? 3 : 2; i < n; i++) sun.push([(Math.random() - 0.5) * R * 0.7, ryw * (-0.1 + 0.62 * i / n), R * (0.3 + Math.random() * 0.35), Math.max(0.6, R * 0.07)]); // where the sky lies brightest: long streaks across it
    pblob(cx, cy, R * 1.08, ryw, 0.26, 1 + 1.5 / ryw, function (x, y, d, a) {
      if (d > 1) { pput(B, x, y, d < 1 + 1 / ryw ? W.edge : W.damp); return; } const u = x - cx, v = y - cy, l = v / ryw + 0.16 * Math.sin(u * 0.33 + p) + 0.1 * Math.sin(u * 0.71 - p); let c = l < -0.35 ? W.deep : W.body;
      if (d > 1 - 1.6 / ryw && v < 0) c = W.bank; else for (let q = 0; q < sun.length; q++) { const S = sun[q], e = Math.abs(u - S[0] - v * 0.6) / S[2]; if (e < 1 && Math.abs(v - S[1] - Math.sin(u * 0.5 + q) * 0.6) < S[3] * (1.2 - e)) c = W.light; } if (v > 0 && d > 1 - 1.2 / ryw) c = W.light; // and along the near bank
      pput(B, x, y, c); });
    [[-0.55, -0.26, 0.4], [0.02, -0.08, 0.2], [0.3, 0.22, 0.22]].slice(0, R > 9 ? 3 : R > 5 ? 2 : 1).forEach(function (g, i) { const w = Math.max(2, Math.round(R * g[2])); for (let x = 0; x < w; x++) { const X = cx + Math.round(R * g[0]) + x, Y = cy + Math.round(R * g[1]); pput(B, X, Y, W.hl); if (x && x < w - 1) pput(hot(), X, Y, SCK[16]); } });
    if (st === 'sludge') for (let i = 0; i < 3; i++) { const bx = cx + Math.round((Math.random() - 0.5) * rx), by = cy + Math.round((Math.random() - 0.5) * R * 0.6); pput(B, bx - 1, by, W.hl); pput(B, bx + 1, by, W.hl); pput(B, bx, by - 1, W.hl); pput(B, bx, by + 1, SCK[18]); }
  } else if (st === 'frost') {
    pblob(cx, cy, rx, ry, 0.32, 1.22, function (x, y, d) {
      if (d < 0.55) pput(B, x, y, SCK[19]); else if (d < 0.92) pput(B, x, y, SCK[20]); else if (dith(x, y, (1.22 - d) / 0.3 * 0.7)) pput(B, x, y, SCK[21]);
      if (d < 0.85 && Math.random() < 0.012) sp.push(x, y);
    });
    for (let i = 0; i < 6; i++) { const a = i * 1.0472 + Math.random() * 0.35, L = Math.round(rx * (0.9 + Math.random() * 0.45));
      pcrack(cx, cy, a, L, 0.15, 0, function (x, y, k) { pput(B, x, y, [255, 255, 255, 0.75 * (1 - k * 0.5)]); });
      const bx = cx + Math.cos(a) * L * 0.55, by = cy + Math.sin(a) * L * 0.55 * 0.66; [0.8, -0.8].forEach(function (o) { pcrack(bx, by, a + o, Math.round(L * 0.25), 0.1, 0, function (x, y) { pput(B, x, y, SCK[22]); }); });
    }
  } else if (st === 'burn') {
    pblob(cx, cy, rx * 0.38, ry * 0.38, 0.3, 1.2, function (x, y, d) { if (d < 0.6) pput(B, x, y, SCK[23]); else if (dith(x, y, 0.7)) pput(B, x, y, SCK[24]); if (d < 0.5) pput(hot(), x, y, SCK[16]); });
    for (let i = 0, n = 5 + (Math.random() * 3 | 0); i < n; i++) pcrack(cx, cy, i / n * 6.2832 + Math.random() * 0.6, Math.round(rx * (0.8 + Math.random() * 0.5)), 1.1, 2, function (x, y, k) { pput(B, x, y, [30, 24, 16, 0.72 * (1 - k * 0.5)]); pput(hot(), x, y, k < 0.3 ? SCK[25] : [255, 226, 80, 1 - k * 0.5]); });
  } else if (st === 'crack') {
    const dirt = ty === T_GROUND, pb = dirt ? [SCK[26], SCK[27]] : [SCK[28], SCK[29]];
    pblob(cx, cy, rx * 0.62, ry * 0.62, 0.22, 1.12, function (x, y, d, a) {
      if (d < 0.62) pput(B, x, y, SCK[30]); else if (d < 0.92) pput(B, x, y, SCK[31]);
      if (d >= 0.88 && a > 0.25 && a < 2.9) pput(B, x, y, SCK[32]); else if (d >= 0.84 && d < 1 && a < -0.2 && a > -2.95) pput(B, x, y, SCK[33]); // the near lip catches the light, the far one is in shadow
    });
    for (let i = 0, n = 4 + (Math.random() * 3 | 0); i < n; i++) { const a = i / n * 6.2832 + Math.random() * 0.7;
      pcrack(cx + Math.cos(a) * rx * 0.4, cy + Math.sin(a) * ry * 0.4, a, Math.round(rx * (0.7 + Math.random() * 0.5)), 0.8, 1, function (x, y, k) { pput(B, x, y, [24, 16, 10, 0.8 * (1 - k * 0.6)]); pput(B, x, y + 1, [240, 224, 190, 0.2 * (1 - k)]); });
    }
    for (let i = 0, n = Math.max(3, Math.round(R * 0.45)); i < n; i++) { const a = Math.random() * 6.2832, q = 0.6 + Math.random() * 0.8, x = Math.round(cx + Math.cos(a) * rx * q), y = Math.round(cy + Math.sin(a) * ry * q), c = pb[i % 2];
      pput(B, x, y, c); if (i % 3 === 0) pput(B, x + 1, y, c); pput(B, x, y + 1, SCK[34]); }
  } else if (st === 'scuff' || st === 'gust') {
    pblob(cx, cy, rx, ry, 0.36, 1.2, function (x, y, d) { if (dith(x, y, d < 1 ? 0.45 : (1.2 - d) / 0.2 * 0.25)) pput(B, x, y, [216, 204, 176, st === 'gust' ? 0.22 : 0.3]); });
    if (st === 'gust') for (let j = 0; j < 3; j++) { const r = 0.45 + 0.27 * j, a0 = Math.random() * 6.2832; for (let s = 0; s < 1.7; s += 0.6 / (rx * r + 1)) { const a = a0 + s; pput(B, cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r, [236, 228, 204, 0.55 * Math.sin(s / 1.7 * 3.1416)]); } }
    else for (let i = 0; i < 5; i++) { const a = Math.random() * 6.2832; pcrack(cx + Math.cos(a) * rx * 0.3, cy + Math.sin(a) * ry * 0.3, a, Math.round(rx * 0.6), 0.3, 0, function (x, y, k) { if (dith(x, y, 1 - k)) pput(B, x, y, SCK[35]); }); }
  } else if (st === 'leaf') {
    const C = [rgbA(TCOL[ty], 0.95), rgbA(TLT[ty], 0.95), rgbA(TDK[ty], 0.95)];
    pblob(cx, cy, rx, ry, 0.3, 1, function (x, y) { if (dith(x, y, 0.4)) pput(B, x, y, SCK[36]); });
    for (let i = 0, n = Math.round(R * 1.2) + 3; i < n; i++) { const a = Math.random() * 6.2832, q = Math.sqrt(Math.random()) * 1.3, x = Math.round(cx + Math.cos(a) * rx * q), y = Math.round(cy + Math.sin(a) * ry * q), c = C[i % 3], dx = Math.random() < 0.5 ? 1 : -1;
      pput(B, x, y + 1, SCK[37]); pput(B, x, y, c); pput(B, x + dx, y + (i % 2), c); if (ty === T_FAIRY && i % 4 === 0) { pput(B, x, y, SCK[38]); sp.push(x, y); } }
  } else { // sigil: the residue of a spell, a broken scatter of glyph marks in the type's colour. Until v115 it was a solid
    // ring with six ticks, which read as an attack warning (the reticles in main.js); now nothing closes into a circle.
    const c = rgbA(TCOL[ty], 0.5), l = rgbA(TLT[ty], 1);
    pblob(cx, cy, rx, ry, 0, 1.01, function (x, y, d) { if (d < 0.22) pput(B, x, y, SCK[39]); });
    for (let s = 0; s < 6.2832; s += 0.5 / rx) { if (Math.floor(s * rx / 3) % 3 !== 0) continue; const ca = Math.cos(s), sa = Math.sin(s), rr = 0.7 + 0.25 * Math.sin(s * 5);
      pput(B, cx + ca * rx * rr, cy + sa * ry * rr, c); }
    for (let i = 0, n = Math.round(rx * 0.8) + 3; i < n; i++) { const a = Math.random() * 6.2832, q = Math.sqrt(Math.random()) * 0.8, x = Math.round(cx + Math.cos(a) * rx * q), y = Math.round(cy + Math.sin(a) * ry * q);
      pput(B, x, y, rgbA(TCOL[ty], 0.45)); if (i % 3 === 0) pput(hot(), x, y, l); }
  }
  return { c: pcanvas(B), h: H ? pcanvas(H) : null, ox: cx, oy: cy, sp: sp };
}

// A mark at (x, y) on the ground, R art pixels round. o.perm: it stays for the match.
function addScar(x, y, ty, R, o) {
  const perm = !!(o && o.perm);
  if (!(x > 0 && y > 0 && x < MAP.W && y < MAP.H) || (!perm && !seen(x, y, 420))) return; // passing marks out of sight are not worth painting
  if (watWet(x, y)) return; // open water: nothing to mark
  ty = ty < 0 || ty === undefined ? 0 : ty; R = Math.round(R); const st = SCST[ty]; mdMark(st, x, y, R); // and what it does to the grass (js/meadow.js)
  // a hit where the same kind of mark already lies refreshes it rather than piling another on top
  if (!perm) for (let i = 0; i < SCARS.length; i++) { const q = SCARS[i]; if (!q.perm && q.st === st && q.R >= R * 0.7 && Math.abs(q.x - x) < q.R * 1.3 && Math.abs(q.y - y) < q.R * 0.9) { q.age = Math.min(q.age, 4); return; } }
  if (SCARS.length >= SCAR_MAX) { const i = SCARS.findIndex(function (q) { return !q.perm; }); if (i < 0) return; SCARS.splice(i, 1); }
  const L = SCLIFE[st];
  const s = { x: x, y: y, ty: ty, st: st, R: R, c: null, h: null, ox: 0, oy: 0, sp: [], age: 0, life: L[0], hot: L[1] * (o && o.hot ? o.hot : 1), perm: perm, rgb: st === 'scorch' ? '255,140,50' : st === 'burn' ? '255,230,90' : st === 'frost' ? '190,235,255' : TRGB[ty] };
  if (perm) { let i = 0; while (i < SCARS.length && SCARS[i].perm) i++; SCARS.splice(i, 0, s); } else SCARS.push(s); // lasting craters lie under everything else
  SCQ.push(s);
}
// Marks are painted a frame or two after they are made: one a frame, more while under a millisecond, so a big hit's
// handful of marks doesn't land in one frame (v115: up to 2 ms at once on a desktop, several times that on a phone).
// A big mark is still several milliseconds on its own, so after three of one kind and size a fourth reuses one of them
// (v117: an Ultimate's or a falling tower's mark cost up to 19 ms in one frame on a phone, in the heaviest frames).
const SCQ = [], SCV = {}; let SCVn = 0;
function scarPaint() {
  const t0 = performance.now();
  while (SCQ.length) { const s = SCQ.shift(); if (s.c || SCARS.indexOf(s) < 0) continue;
    const key = s.R >= 16 ? s.st + ':' + s.ty + ':' + s.R : '', V = key ? SCV[key] || (SCV[key] = []) : null; let P;
    if (V && V.length >= 3) P = V[Math.random() * V.length | 0]; else { P = paintScar(s.st, s.ty, s.R); if (V) { V.push(P); if (++SCVn > 90) { for (const k in SCV) delete SCV[k]; SCVn = 0; } } }
    s.c = P.c; s.h = P.h; s.ox = P.ox; s.oy = P.oy; s.sp = P.sp; if (performance.now() - t0 > 1) break; }
}
function clearScars() { SCARS.length = 0; SCQ.length = 0; }

// Drawn on the ground after the map and the river, before anything standing on it.
function drawScars(t) {
  if (SCQ.length) scarPaint();
  let n = 0;
  for (let i = 0; i < SCARS.length; i++) {
    const s = SCARS[i]; if (!paused) s.age++;
    if (!s.perm && s.age >= s.life) continue; SCARS[n++] = s;
    if (!s.c || !seen(s.x, s.y, s.R * 4 + 24)) continue;
    const a = Math.min(1, s.age / 4) * (s.perm ? 1 : Math.min(1, (s.life - s.age) / (s.life * 0.6))), /* fades over most of its life, not only its last 3 s (v115) */ X = (Math.round(s.x / 2) - s.ox) * 2, Y = (Math.round(s.y / 2) - s.oy) * 2;
    ctx.globalAlpha = a; ctx.drawImage(s.c, X, Y, s.c.width * 2, s.c.height * 2);
    const k = s.hot > 0 && s.age < s.hot ? 1 - s.age / s.hot : 0;
    if (s.h && (k > 0 || s.st === 'puddle' || s.st === 'sludge')) { // fresh marks glow as they cool; puddles glint
      const fl = s.st === 'burn' ? (Math.random() < 0.7 ? 1 : 0.3) : s.st === 'scorch' ? 0.8 + 0.2 * Math.sin(t * 0.5 + s.x) : 1;
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = k > 0 ? a * k * k * fl : a * (0.15 + 0.15 * Math.sin(t * 0.07 + s.x * 0.05));
      ctx.drawImage(s.h, X, Y, s.h.width * 2, s.h.height * 2); ctx.globalCompositeOperation = 'source-over';
    }
    if (k > 0) light(s.x, s.y, s.R * 7, s.rgb, 0.5 * k * a);
    if (s.st === 'puddle' && s.age < 120 && QL < 3) { const e = s.age % 40, r = 1 + (e / 40 * s.R * 0.8 | 0), f = Math.max(1, Math.round(r * 0.5)); if (e < 30) { ctx.globalAlpha = e < 14 ? 0.9 : 0.5; ctx.fillStyle = '#eaf5ff'; pxRing(ctx, Math.round(s.x / 2) * 2, Math.round(s.y / 2) * 2, r, f); ctx.globalAlpha = 1; } } // still settling: rings run out over it
    if (s.st === 'scorch' && s.R >= 13 && k > 0.15 && ART.vfx.ok) { // a big blast leaves the ground burning for a while
      if (!s.fl) { s.fl = []; for (let j = 0, n = s.R >= 22 ? 2 : 1; j < n; j++) { const an = j / n * 6.2832 + Math.random(), q = n > 1 ? 0.55 : 0; s.fl.push(s.x + Math.cos(an) * s.R * 2 * q, s.y + Math.sin(an) * s.R * 1.3 * q, (Math.random() * 16) | 0); } }
      ctx.globalAlpha = a * Math.min(1, (k - 0.15) * 3);
      for (let j = 0; j < s.fl.length; j += 3) fxFrame2('v_burn', (Math.floor(t / 4) + s.fl[j + 2]) % 16, s.fl[j], s.fl[j + 1] + 8, 2);
      ctx.globalAlpha = 1;
    }
    if (s.sp.length) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#ffffff'; // frost and fairy dust twinkle
      for (let j = 0; j < s.sp.length; j += 2) { const ph = ((t >> 2) + j * 5) % 22; if (ph > 3) continue; const px = X + s.sp[j] * 2, py = Y + s.sp[j + 1] * 2; ctx.globalAlpha = a * (ph === 1 || ph === 2 ? 1 : 0.5); ctx.fillRect(px, py, 2, 2); if (ph === 1 || ph === 2) { ctx.globalAlpha = a * 0.6; ctx.fillRect(px - 2, py, 2, 2); ctx.fillRect(px + 2, py, 2, 2); ctx.fillRect(px, py - 2, 2, 2); ctx.fillRect(px, py + 2, 2, 2); } }
      ctx.globalCompositeOperation = 'source-over'; }
    if (!paused && seen(s.x, s.y, 0)) { // a little life: smoke off fresh scorch, bubbles in sludge
      if (s.st === 'scorch' && Math.random() < 0.08 * k) emit('smoke', s.x + (Math.random() - 0.5) * s.R * 1.6, s.y + (Math.random() - 0.5) * s.R, 4, 1, { spd: 0.2, up: 0.5, life: 40, s: 9 });
      else if (s.st === 'sludge' && Math.random() < 0.012 * a) emit('magic', s.x + (Math.random() - 0.5) * s.R * 1.4, s.y + (Math.random() - 0.5) * s.R * 0.9, 2, 1, { spd: 0.1, up: 0.4, life: 16, s: 3, ty: T_POISON });
    }
  }
  SCARS.length = n; ctx.globalAlpha = 1;
}

// The events that leave marks (from drainEvents in main.js).
function scarEvent(e) {
  if (e.t === 'impact') { if (e.small || e.tw) return; addScar(e.x, e.y + 12, e.ty, e.miss ? 5 : e.big ? 8 + Math.random() * 2.5 : 6); }
  else if (e.t === 'nova') addScar(e.x, e.y + 4, e.ty, Math.max(9, Math.min(40, e.r * 0.26 * (e.ult ? 1.15 : 1))));
  else if (e.t === 'spray') { for (let q = 0.45; q < 1; q += 0.35) addScar(e.x + Math.cos(e.a) * e.r * q, e.y + 12 + Math.sin(e.a) * e.r * q * 0.8, e.ty, 6); }
  else if (e.t === 'struct') { const core = e.k === 'core'; addScar(e.x, e.y + 8, T_FIRE, core ? 42 : 34, { perm: true, hot: 3 }); addScar(e.x, e.y + 8, T_ROCK, core ? 30 : 24, { perm: true }); }
}

const T_ROCK = 5, T_GROUND = 4, T_FAIRY = 17;
