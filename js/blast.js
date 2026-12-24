'use strict';
// ===== Blasts, dust, smoke, sparkles, coins (v135) =====
// Drawn here a pixel at a time, one pixel to an art pixel of the map, in the ground's kind of ramps (js/ground.js). Until
// v134 they were a painted sheet (266 KB) of smooth balls, shrunk to size: soft edges and see-through greys among
// hard pixels.
//
// A cloud is a heap of balls. Each pixel takes the ball that stands highest there, lit from the upper left in five hard
// tones, with a dark edge where the cloud ends and a crease where one ball stands before another. Nothing fades: a cloud
// that thins is eaten away by slow noise, from its rim inward. In a fire each ball has a heat, and its hot middle runs from
// white through yellow and orange to dark red as it cools, then is smoke.
//
// FXS: what there is. n frames at fps, w x h art pixels at size 1 with the feet at (ax, ay); draw(B, f, s) paints frame f.
const BLW = function (a) { return a.map(function (h) { return GRD.pk(GRD.hx(h)); }); };
const BLP = { smoke: BLW(['#26232e', '#3f3b47', '#5d5963', '#7f7b83', '#a5a1a5', '#cbc7c6']), soot: BLW(['#1c1a24', '#2b2833', '#403c47', '#57525d', '#726d76', '#908b91']), dust: BLW(['#b39670', '#bfa27a', '#d0b58c', '#e2cba2', '#f0dfbd', '#fcf4df']), haze: BLW(['#4b4753', '#56525d', '#6c6872', '#86828a', '#a39fa3', '#c0bcbd']),
  fire: BLW(['#fffdf0', '#fff0a6', '#ffd24e', '#fba02c', '#e8661f', '#b53a20', '#6e2626']), gold: BLW(['#5e3a10', '#a86a18', '#e2a02a', '#ffd34e', '#fff0a0', '#ffffff']), chip: BLW(['#2e2a35', '#565c69', '#8a8f96', '#c4c6c2']) };
// A frame to paint on: put a pixel, a ball of a cloud, and finish the cloud.
function blast(w, h, ox, oy) {
  const D = new Uint32Array(w * h), Z = new Float32Array(w * h).fill(-1e9), V = new Float32Array(w * h), Q = new Float32Array(w * h), R = [], K = new Uint8Array(w * h);
  const B = { D: D, w: w, h: h,
    px: function (x, y, c) { x = Math.round(x) + ox; y = Math.round(y) + oy; if (x >= 0 && y >= 0 && x < w && y < h) D[y * w + x] = c; },
    // a ball at (x, y), r across half, zz how far forward; ramp its colours; er: 0 whole to 1 gone; ht: its heat, 0 to 1
    ball: function (x, y, r, zz, ramp, er, sd, ht) {
      if (r < 0.8 || er >= 1) return; const k = R.indexOf(ramp) < 0 ? R.push(ramp) - 1 : R.indexOf(ramp); x += ox; y += oy;
      for (let j = Math.max(0, Math.floor(y - r)); j <= Math.min(h - 1, y + r); j++) for (let i = Math.max(0, Math.floor(x - r)); i <= Math.min(w - 1, x + r); i++) {
        const dx = (i + 0.5 - x) / r, dy = (j + 0.5 - y) / r, d = dx * dx + dy * dy; if (d > 1) continue; const nz = Math.sqrt(1 - d), n = GRD.noise((i - x) / 3.4 + 40, (j - y) / 3 + 40, sd);
        if (n < er * (0.5 + 0.8 * d)) continue; const z = zz + nz * r, p = j * w + i; if (z < Z[p]) continue;
        Z[p] = z; K[p] = k; V[p] = -0.52 * dx - 0.62 * dy + 0.5 * nz + (n - 0.5) * 0.34; Q[p] = ht ? ht + (nz - 0.62) * 0.5 + (n - 0.5) * 0.3 : 0; } },
    end: function () { const up = function (p, q, ok) { return !ok || Z[q] < -1e8; };
      for (let y = 0, p = 0; y < h; y++) for (let x = 0; x < w; x++, p++) { if (Z[p] < -1e8) continue;
        const edge = up(p, p - 1, x > 0) || up(p, p + 1, x < w - 1) || up(p, p - w, y > 0) || up(p, p + w, y < h - 1), cr = !edge && Math.max(Z[p - 1], Z[p + 1], Z[p - w], Z[p + w]) - Z[p] > 2.6, r = R[K[p]];
        let t = Math.max(1, Math.min(5, Math.floor(2.35 + V[p] * 2.9))); if (cr) t = Math.max(1, t - 1);
        if (Q[p] > 0.16) { const i = Math.floor((1 - Math.min(1, Q[p])) * 7.4 - (V[p] - 0.3) * 0.9) + (edge ? 2 : cr ? 1 : 0); D[p] = BLP.fire[Math.max(0, Math.min(6, i))]; } else D[p] = r[edge ? 0 : t]; } },
    // an oval line on the ground, th pixels thick, broken where gap (0 to 1) of it is gone
    ring: function (x, y, rx, ry, c, gap, sd) { let lx = 1e9, ly = 1e9; const n = Math.ceil(rx * 8); for (let i = 0; i < n; i++) { const a = i / n * 6.2832, X = Math.round(x + Math.cos(a) * rx), Y = Math.round(y + Math.sin(a) * ry); if (X === lx && Y === ly) continue; lx = X; ly = Y; if (gHash(Math.floor(a * 3.4), sd, 5) * 0.6 + gHash(Math.floor(a * 11), sd, 6) * 0.4 < gap) continue; B.px(X, Y, c); } },
    // a star of four points, arms a long; c its ramp's colours from the tips in
    star: function (x, y, a, c) { for (let i = -a; i <= a; i++) { const q = Math.abs(i), k = q === 0 ? c[2] : q > a * 0.55 ? c[0] : c[1]; B.px(x + i, y, k); B.px(x, y + i, k); } if (a > 2) [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (o) { B.px(x + o[0], y + o[1], c[0]); }); },
    // a chip of stone or an ember, sz pixels, lit on top
    chip: function (x, y, sz, c0, c1) { for (let j = 0; j < sz; j++) for (let i = 0; i < sz; i++) B.px(x + i, y + j, j === 0 && i < sz - 1 ? c1 : c0); }
  };
  return B;
}
const blR = function (i, k) { return gHash(i, k, 77); }; // a random number for ball i, kept from frame to frame
const FXS = {
  // a tower falling: a white flash, a fireball that boils up, cools and tears, chips thrown out of it, a ring along the ground
  boom: { w: 92, h: 92, n: 15, fps: 21, ax: 46, ay: 70, draw: function (B, f, s) {
    const t = f / 14, u = f / 4, go = 1 - Math.pow(1 - Math.min(1, f / 7), 2.4), S2 = 25 * s;
    if (f < 7) { const k = (f + 1) / 7; B.ring(0, 0, S2 * (0.5 + k * 1.05), S2 * (0.5 + k * 1.05) * 0.5, BLP.fire[f < 2 ? 0 : f < 4 ? 1 : 2], f < 3 ? 0 : (f - 2) * 0.17, 3); if (f < 4) B.ring(0, 0, S2 * (0.46 + k), S2 * (0.46 + k) * 0.5, BLP.fire[2], 0, 3); }
    for (let i = 0; i < 16 && f > 0; i++) { const a = blR(i, 5) * 6.2832, v = S2 * (0.7 + blR(i, 6) * 0.95), g = f / 12, x = Math.cos(a) * v * g, y = Math.sin(a) * v * g * 0.5 - S2 * 0.3 - S2 * (1.5 + blR(i, 7) * 1.3) * g + S2 * 2.7 * g * g; if (y > Math.sin(a) * v * g * 0.5 + 2) continue; const e = i % 3 === 0; B.chip(x, y, f > 9 ? 1 : 1 + (i % 3), e ? BLP.fire[f < 6 ? 3 : 5] : BLP.chip[0], e ? BLP.fire[f < 6 ? 1 : 4] : BLP.chip[2]); }
    if (f < 2) { B.ball(0, -S2 * 0.35, S2 * (0.42 + f * 0.28), 0, BLP.smoke, 0, 1, 2); B.end(); }
    if (f > 0) { for (let i = 0; i < 14; i++) { const a = i * 2.4 + 0.6, q = Math.sqrt((i + 0.5) / 14), x = Math.cos(a) * q * S2 * 0.86 * go, y = -S2 * (0.34 + go * 0.42 + t * 0.5) + Math.sin(a) * q * S2 * 0.6 * go, r = S2 * (0.3 + 0.2 * blR(i, 1)) * (0.62 + 0.5 * go) * (1 - t * 0.12);
        const heat = 1.22 - u * 0.36 - blR(i, 2) * 0.4 - q * 0.1; B.ball(x, y, r, (y + S2) * 0.5 + blR(i, 3) * 4, BLP.smoke, Math.max(0, (f - 7.5) / 7 + (blR(i, 4) - 0.5) * 0.3), 10 + i, Math.max(0, heat)); }
      B.end(); } } },
  // dust kicked up round someone's feet: a ring of puffs that rolls outward and tears
  dust: { w: 84, h: 52, n: 11, fps: 20, ax: 42, ay: 32, draw: function (B, f, s) {
    const go = 1 - Math.pow(1 - (f + 1) / 11, 2), S2 = 25 * s; for (let i = 0; i < 17; i++) { const a = i / 17 * 6.2832 + blR(i, 8) * 0.4, d = S2 * (0.3 + go * (0.7 + blR(i, 9) * 0.5)), r = S2 * (0.1 + 0.13 * blR(i, 10)) * (f < 2 ? 0.7 + f * 0.25 : 1.12 - f * 0.03);
      B.ball(Math.cos(a) * d, Math.sin(a) * d * 0.46 - r * 0.7 - go * 3 * s, r, Math.sin(a) * 9, BLP.dust, Math.max(0, (f - 2.5) / 8 + (blR(i, 11) - 0.5) * 0.25), 30 + i, 0); } B.end(); } },
  // smoke over a ruin, for as long as it stands: puffs climbing, large and small by turns, drifting downwind and tearing.
  // Over the loop each takes the place of the one two before it, so it runs on without a seam.
  smoke: { w: 50, h: 92, n: 24, fps: 10, ax: 20, ay: 84, draw: function (B, f, s) {
    B.ball(0, -1, 4.2 * s, 9, BLP.soot, 0, 51, 0.36 + 0.1 * Math.sin(f / 24 * 12.5664));
    for (let i = 0; i < 8; i++) { const g = (i + f / 12) / 8; if (g > 1) continue; const o = i & 1, x = Math.sin(g * 5 + 0.4) * 3.5 * s * (0.3 + g) + g * g * 13 * s + (o ? 1 : -1) * (1.2 + 4.5 * g) * s, r = (o ? 0.72 : 1) * (3.6 + 8.4 * Math.pow(g, 0.8)) * s; B.ball(x, -g * 72 * s, r, (o ? 3 : 0) - g * 24, BLP.haze, Math.max(0, g * 1.5 - 0.42), 51 + o, 0); } B.end(); } },
  // a tower's shot going off, in its team's colours
  burst0: { w: 74, h: 64, n: 9, fps: 22, ax: 37, ay: 44, draw: function (B, f, s) { blBurst(B, f, s, 0); } },
  burst1: { w: 74, h: 64, n: 9, fps: 22, ax: 37, ay: 44, draw: function (B, f, s) { blBurst(B, f, s, 1); } },
  // gold light rising off the ground: a ring that opens, and stars that swell and go
  sparkle: { w: 62, h: 70, n: 11, fps: 18, ax: 31, ay: 54, draw: function (B, f, s) {
    const k = (f + 1) / 8, r = 22 * s * Math.sqrt(Math.min(1.2, k)); if (f < 8) { B.ring(0, 0, r, r * 0.46, BLP.gold[f < 3 ? 5 : f < 5 ? 4 : 3], f < 4 ? 0 : (f - 3) * 0.2, 9); if (f < 4) B.ring(0, 1, r, r * 0.46, BLP.gold[2], 0, 9); }
    for (let i = 0; i < 9; i++) { const g = f - i * 0.55, L = 5 + blR(i, 12) * 2; if (g < 0 || g >= L) continue; const q = g / L, a = i * 2.4, big = 1 + Math.round((2 + blR(i, 13) * 2.4) * Math.min(1.3, 0.55 + s * 0.4)); B.star(Math.cos(a) * 17 * s * (0.4 + blR(i, 14) * 0.7), (Math.sin(a) * 6 - 6 - q * 30 - blR(i, 15) * 8) * s, Math.max(0, Math.round(big * Math.sin(q * 3.1416))), [BLP.gold[3], BLP.gold[4], BLP.gold[5]]); } } },
  // coins thrown up as energy is scored, turning over as they fall
  coins: { w: 44, h: 60, n: 14, fps: 20, ax: 22, ay: 50, draw: function (B, f, s) {
    for (let i = 0; i < 7; i++) { const g = (f - i * 0.6) / 11; if (g < 0 || g > 1) continue; const x = (blR(i, 16) - 0.5) * 30 * s * g, y = (-78 * g + 76 * g * g) * s * (0.75 + blR(i, 17) * 0.4) , w = [1, 0.7, 0.2, 0.7][(f + i * 3) % 4];
      for (let j = -3; j <= 3; j++) { const ww = Math.round([3, 3, 2, 1][Math.abs(j)] * w); for (let q = -ww; q <= ww; q++) { const rim = Math.abs(q) === ww || Math.abs(j) === 3; B.px(x + q, y + j, rim ? BLP.gold[q + j < -2 ? 3 : 1] : BLP.gold[q + j < -1 ? 5 : q + j < 1 ? 4 : 3]); } } }
    for (let i = 0; i < 3; i++) { const g = f - 3 - i * 3; if (g >= 0 && g < 4) B.star((i - 1) * 9 * s, (-20 - (i % 2) * 9) * s, [1, 2, 2, 1][g], [BLP.gold[4], BLP.gold[5], BLP.gold[5]]); } } }
};
function blBurst(B, f, s, team) {
  const I = GRD.R.ink[team], c = [I[3], I[6], I[8], I[10], 0xffffffff], S2 = 30 * s, k = (f + 1) / 9, o = Math.min(1, (f + 1) / 3);
  if (f < 6) B.ring(0, 0, S2 * (0.35 + k * 0.85), S2 * (0.35 + k * 0.85) * 0.5, c[f < 2 ? 3 : f < 4 ? 2 : 1], f < 3 ? 0 : (f - 2) * 0.2, 7);
  const y0 = -S2 * 0.45; if (f < 5) for (let i = 0; i < 8; i++) { const a = i * 0.7854 + 0.2, L = S2 * (i % 2 ? 0.62 : 0.95) * o, i0 = f < 2 ? 0 : S2 * (f - 1) * 0.2; for (let r = i0; r < L; r += 0.7) { const w = Math.max(0, Math.round((1 - r / L) * 2.4 * (f < 3 ? 1 : 0.4))); for (let q = -w; q <= w; q++) B.px(Math.cos(a) * r - Math.sin(a) * q, y0 + Math.sin(a) * r * 0.86 + Math.cos(a) * q, c[r > L * 0.75 ? 1 : Math.abs(q) === w && w ? 2 : f < 2 ? 4 : 3]); } }
  if (f < 3) { const r = [S2 * 0.3, S2 * 0.36, S2 * 0.2][f]; for (let y = -Math.ceil(r); y <= r; y++) for (let x = -Math.ceil(r); x <= r; x++) { const d = Math.hypot(x, y) / r; if (d <= 1) B.px(x, y0 + y, d > 0.8 ? c[3] : c[4]); } }
  for (let i = 0; i < 10; i++) { const a = blR(i, 18) * 6.2832, d = S2 * (0.4 + k * (0.7 + blR(i, 19) * 0.6)), z = f > 5 ? 1 : 2; if (f > 1 && f < 9 - i % 3) B.chip(Math.cos(a) * d, y0 + Math.sin(a) * d * 0.8 + k * k * S2 * 0.6, z, c[2], c[4]); }
}
// Frame f of effect k at size s, painted the first time it is needed; the sizes are few, so all that are used stay.
const FXAT = {}, FXSZ = [0.6, 0.7, 0.9, 1.3, 1.7, 2.2];
function fxSz(s) { let b = FXSZ[0]; for (let i = 1; i < FXSZ.length; i++) if (Math.abs(FXSZ[i] - s) < Math.abs(b - s)) b = FXSZ[i]; return b; }
function fxAt(k, s0, f) {
  const s = fxSz(s0), key = k + s + '.' + f; let c = FXAT[key]; if (c) return c; const d = FXS[k], e = Math.max(s, 0.6), w = Math.ceil(d.w * e), h = Math.ceil(d.h * e);
  c = FXAT[key] = document.createElement('canvas'); c.width = w; c.height = h; c.ox = Math.round(d.ax * e); c.oy = Math.round(d.ay * e);
  const B = blast(w, h, c.ox, c.oy); d.draw(B, f, s); const g = c.getContext('2d'), im = g.createImageData(w, h); new Uint32Array(im.data.buffer).set(B.D); g.putImageData(im, 0, 0); return c;
}
// Those a match is sure to play, a frame at a time behind the VS screen (js/steady.js).
function fxWarm(add) { [['dust', 0.7], ['dust', 0.9], ['sparkle', 0.9], ['sparkle', 1.3], ['burst0', 0.6], ['burst1', 0.6], ['coins', 1.3], ['smoke', 0.7], ['smoke', 0.9], ['boom', 1.7]].forEach(function (e) { for (let f = 0; f < FXS[e[0]].n; f++) add(function () { fxAt(e[0], e[1], f); }); }); }
