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
const BLP = { smoke: BLW(['#26232e', '#3f3b47', '#5d5963', '#7f7b83', '#a5a1a5', '#cbc7c6']), soot: BLW(['#1c1a24', '#2b2833', '#403c47', '#57525d', '#726d76', '#908b91']), dust: BLW(['#8f7556', '#a68a68', '#bca17c', '#cdb592', '#dcc8a6', '#e8d8ba']), murk: BLW(['#33303b', '#413d49', '#55515c', '#6d6973', '#8a868c', '#a5a1a5']), haze: BLW(['#4b4753', '#56525d', '#6c6872', '#86828a', '#a39fa3', '#c0bcbd']),
  fire: BLW(['#fffdf0', '#fff0a6', '#ffd24e', '#fba02c', '#e8661f', '#b53a20', '#6e2626']), gold: BLW(['#5e3a10', '#a86a18', '#e2a02a', '#ffd34e', '#fff0a0', '#ffffff']), chip: BLW(['#2e2a35', '#565c69', '#8a8f96', '#c4c6c2']), tox: BLW(['#2c0f3c', '#5a1f78', '#8a38b4', '#b965dc', '#e0a0f6', '#fdf0ff']), clod: BLW(['#5a3d2c', '#8a6544', '#c9a26d', '#f1dfb0']) };
// A frame to paint on: put a pixel, a ball of a cloud, and finish the cloud.
function blast(w, h, ox, oy, soft) {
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
  if (soft) vapour(B, D, w, h, ox, oy);
  return B;
}
// Smoke, mist and dust (v138). A blast's balls each keep a dark edge and a light of their own, which is right for a boiling
// fireball and made smoke look like a heap of pebbles. As vapour they melt together: what is painted is the one body they
// make, lit across the whole of it from the upper left, with no line on its sunny side and a deeper one in its shade, and it
// thins into wisps from the rim in. The same ball() and end() as above, so a cloud is drawn either way.
function vapour(B, D, w, h, ox, oy) {
  const P = new Float32Array(w * h), A = new Float32Array(w * h), T = new Float32Array(w * h), M = new Float32Array(w * h), K = new Uint8Array(w * h), R = []; let sd0 = 1;
  B.ball = function (x, y, r, zz, ramp, er, sd) {
    if (r < 0.8 || er >= 1) return; const k = R.indexOf(ramp) < 0 ? R.push(ramp) - 1 : R.indexOf(ramp), q = r * 1.22; x += ox; y += oy; sd0 = sd;
    for (let j = Math.max(0, Math.floor(y - q)); j <= Math.min(h - 1, y + q); j++) for (let i = Math.max(0, Math.floor(x - q)); i <= Math.min(w - 1, x + q); i++) { const dx = (i + 0.5 - x) / q, dy = (j + 0.5 - y) / q, d = dx * dx + dy * dy; if (d >= 1) continue; const v = (1 - d) * (1 - d), p = j * w + i; P[p] += v; A[p] += v * er; T[p] += v * r; if (v > M[p]) { M[p] = v; K[p] = k; } } };
  B.end = function () { const on = new Uint8Array(w * h);
    for (let y = 0, p = 0; y < h; y++) for (let x = 0; x < w; x++, p++) { if (P[p] < 0.02) continue; const er = A[p] / P[p], n = GRD.noise((x - ox) / 4.2 + 40, (y - oy) / 3.2 + 40, sd0) * 0.75 + GRD.noise((x - ox) / 1.9 + 60, (y - oy) / 1.6 + 60, sd0 + 9) * 0.25; if (Math.min(1, P[p]) * 1.15 > 0.12 + er * 1.2 * (0.2 + 1.5 * n) + (n - 0.5) * 0.14) on[p] = 1; }
    for (let y = 0, p = 0; y < h; y++) for (let x = 0; x < w; x++, p++) { if (!on[p]) continue; const r = R[K[p]], s = Math.min(6, T[p] / P[p]), at = function (i, j) { return i < 0 || j < 0 || i >= w || j >= h ? 0 : P[j * w + i]; }, dk = Math.max(0.6, Math.sqrt(P[p]));
      const gx = (at(x + 2, y) - at(x - 2, y)) * s / 4 / dk, gy = (at(x, y + 2) - at(x, y - 2)) * s / 4 / dk, lit = gx * 0.62 + gy * 0.78, nb = function (i, j) { return i >= 0 && j >= 0 && i < w && j < h && on[j * w + i]; }, dn = !nb(x + 1, y) || !nb(x, y + 1), up = !nb(x - 1, y) || !nb(x, y - 1);
      let t = Math.max(1, Math.min(5, Math.round(3.05 + lit * 1.75 + (GRD.noise((x - ox) / 5 + 20, (y - oy) / 3.4 + 20, sd0 + 3) - 0.5) * 1.5))); if (dn && lit < 0.25) t = Math.max(0, t - 2); else if (up && lit > 0.1) t = Math.min(5, t + 1); D[p] = r[t]; }
    P.fill(0); A.fill(0); T.fill(0); M.fill(0); };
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
  dust: { soft: true, w: 84, h: 52, n: 11, fps: 20, ax: 42, ay: 32, draw: function (B, f, s) {
    const go = 1 - Math.pow(1 - (f + 1) / 11, 2), S2 = 25 * s; for (let i = 0; i < 23; i++) { const a = i / 23 * 6.2832 + blR(i, 8) * 0.4, d = S2 * (0.42 + go * (0.66 + blR(i, 9) * 0.5)), r = S2 * (0.12 + 0.15 * blR(i, 10)) * (f < 3 ? 0.62 + f * 0.18 : 1.1 - f * 0.03);
      B.ball(Math.cos(a) * d, Math.sin(a) * d * 0.46 - r * 0.7 - go * 3 * s, r, Math.sin(a) * 9, BLP.dust, Math.max(0, (f - 2.5) / 8 + (blR(i, 11) - 0.5) * 0.25), 30 + i, 0); } B.end(); } },
  // smoke over a ruin, for as long as it stands: a plume that climbs, swells, leans downwind and thins to wisps. Each of its
  // SMK clouds has a place in the loop and a side of its own, so it runs round without a seam.
  smoke: { soft: true, w: 66, h: 98, n: 24, fps: 10, ax: 22, ay: 88, draw: function (B, f, s) {
    const SMK = 19; for (let i = 0; i < SMK; i++) { const g = (i / SMK + f / 24) % 1, q = blR(i, 31) - 0.5, up = Math.pow(g, 0.86); B.ball((q * (4 + 17 * g) + Math.sin(g * 6 + 1) * 2.2 * g + g * g * 17) * s, -up * 74 * s, (3 + 7.6 * Math.pow(g, 0.62)) * (0.78 + 0.5 * blR(i, 32)) * s * (g < 0.06 ? g / 0.06 : 1), 0, g < 0.13 ? BLP.soot : g < 0.3 ? BLP.murk : BLP.haze, Math.max(0, g * 1.75 - 0.78 + (blR(i, 33) - 0.5) * 0.3), 51, 0); } B.end(); } },
  // a tower's shot going off, in its team's colours
  burst0: { w: 74, h: 64, n: 9, fps: 22, ax: 37, ay: 44, draw: function (B, f, s) { blBurst(B, f, s, 0); } },
  burst1: { w: 74, h: 64, n: 9, fps: 22, ax: 37, ay: 44, draw: function (B, f, s) { blBurst(B, f, s, 1); } },
  // gold light rising off the ground: a ring that opens, and stars that swell and go
  sparkle: { w: 62, h: 70, n: 11, fps: 18, ax: 31, ay: 54, draw: function (B, f, s) {
    const k = (f + 1) / 8, r = 22 * s * Math.sqrt(Math.min(1.2, k)); if (f < 8) { B.ring(0, 0, r, r * 0.46, BLP.gold[f < 3 ? 5 : f < 5 ? 4 : 3], f < 4 ? 0 : (f - 3) * 0.2, 9); if (f < 4) B.ring(0, 1, r, r * 0.46, BLP.gold[2], 0, 9); }
    for (let i = 0; i < 9; i++) { const g = f - i * 0.55, L = 5 + blR(i, 12) * 2; if (g < 0 || g >= L) continue; const q = g / L, a = i * 2.4, big = 1 + Math.round((2 + blR(i, 13) * 2.4) * Math.min(1.3, 0.55 + s * 0.4)); B.star(Math.cos(a) * 17 * s * (0.4 + blR(i, 14) * 0.7), (Math.sin(a) * 6 - 6 - q * 30 - blR(i, 15) * 8) * s, Math.max(0, Math.round(big * Math.sin(q * 3.1416))), [BLP.gold[3], BLP.gold[4], BLP.gold[5]]); } } },
  // a poison hit (v137): a splat, and bubbles that swell off it, climb and pop
  toxhit: { w: 46, h: 50, n: 12, fps: 22, ax: 23, ay: 29, draw: function (B, f, s) {
    if (f < 6) { const e = Math.max(0, (f - 2) / 4); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.2832 + 0.3, d = (2.5 + 9 * Math.min(1, (f + 1) / 3)) * (0.7 + 0.5 * blR(i, 21)) * s; B.ball(Math.cos(a) * d, Math.sin(a) * d * 0.7, (3.4 + 1.6 * blR(i, 22)) * s * (f < 2 ? 0.8 : 1), 0, BLP.tox, e, 70 + i, 0); } B.ball(0, 0, (f < 2 ? 6 : 4.5) * s, 2, BLP.tox, e, 80, 0); B.end(); }
    for (let i = 0; i < 6; i++) { const g = f - 1 - i * 0.7, L = 5 + blR(i, 23) * 3; if (g < 0 || g > L + 1.6) continue; const x = (blR(i, 24) - 0.5) * 30 * s, y = (4 - g * (1.6 + blR(i, 25))) * s, r = Math.min(3, 1 + Math.round(g * 0.6)) - (i & 1 && g > 2 ? 1 : 0);
      if (g > L) { [[-3, -2], [3, -2], [-2, 3], [3, 2]].forEach(function (o) { B.px(x + o[0], y + o[1], BLP.tox[4]); }); continue; }
      for (let j = -r; j <= r; j++) for (let q = -r; q <= r; q++) { const d = hyp(j, q); if (d > r + 0.4) continue; B.px(x + q, y + j, d > r - 0.7 ? BLP.tox[j < 0 ? 4 : 3] : BLP.tox[2]); } if (r > 1) B.px(x - 1, y - 1, BLP.tox[5]); } } },
  // a blow of earth (v137): a flash, clods thrown up that fall back, and dust under them
  clods: { w: 60, h: 50, n: 11, fps: 22, ax: 30, ay: 32, draw: function (B, f, s) {
    if (f > 0) { for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832, d = (3 + 10 * Math.sqrt(f / 10)) * s; B.ball(Math.cos(a) * d, 5 * s + Math.sin(a) * d * 0.4, (2.2 + 2.4 * blR(i, 26)) * s, 0, BLP.dust, Math.max(0, (f - 3) / 7), 90 + i, 0); } B.end(); }
    if (f < 3) B.star(0, 0, [9, 7, 4][f], [BLP.clod[3], BLP.fire[1], BLP.fire[0]]);
    for (let i = 0; i < 11; i++) { const g = (f + 0.6) / 10, vx = (blR(i, 27) - 0.5) * 62 * s, x = vx * g, y = (4 - (34 + 26 * blR(i, 28)) * g + 62 * g * g) * s; if (y > 10 * s) continue; B.chip(x, y, f > 7 ? 1 : 2 + (i % 2), BLP.clod[i & 1], BLP.clod[2 + (i % 3 === 0 ? 1 : 0)]); } } },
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
  if (f < 3) { const r = [S2 * 0.3, S2 * 0.36, S2 * 0.2][f]; for (let y = -Math.ceil(r); y <= r; y++) for (let x = -Math.ceil(r); x <= r; x++) { const d = hyp(x, y) / r; if (d <= 1) B.px(x, y0 + y, d > 0.8 ? c[3] : c[4]); } }
  for (let i = 0; i < 10; i++) { const a = blR(i, 18) * 6.2832, d = S2 * (0.4 + k * (0.7 + blR(i, 19) * 0.6)), z = f > 5 ? 1 : 2; if (f > 1 && f < 9 - i % 3) B.chip(Math.cos(a) * d, y0 + Math.sin(a) * d * 0.8 + k * k * S2 * 0.6, z, c[2], c[4]); }
}
// Frame f of effect k at size s, painted the first time it is needed; the sizes are few, so all that are used stay.
const FXAT = Object.create(null), FXSZ = [0.6, 0.7, 0.9, 1.3, 1.7, 2.2];
function fxSz(s) { let b = FXSZ[0]; for (let i = 1; i < FXSZ.length; i++) if (Math.abs(FXSZ[i] - s) < Math.abs(b - s)) b = FXSZ[i]; return b; }
function fxAt(k, s0, f) {
  const s = fxSz(s0), key = k + s + '.' + f; let c = FXAT[key]; if (c) return c; const d = FXS[k], e = Math.max(s, 0.6), w = Math.ceil(d.w * e), h = Math.ceil(d.h * e);
  c = FXAT[key] = document.createElement('canvas'); c.width = w; c.height = h; c.ox = Math.round(d.ax * e); c.oy = Math.round(d.ay * e);
  const B = blast(w, h, c.ox, c.oy, d.soft); d.draw(B, f, s); const g = c.getContext('2d'), im = g.createImageData(w, h); new Uint32Array(im.data.buffer).set(B.D); g.putImageData(im, 0, 0); return c;
}
// ----- puffs (v137) -----
// The small clouds a fight is full of: dust off a step, the smoke after a flame, mist off ice and water. js/fx.js drew them
// as two see-through discs, one inside the other, which looked soft and grey next to the clouds above. A puff is three balls
// of the same painter, in the same hard tones and dark edge, torn away from its rim as it ages: PUFN frames side by side in
// one picture, kept by ramp, size (its radius in art pixels, one of PUFR) and which of two shapes it is.
const PUFN = 7, PUFR = [2, 3, 4, 5, 7, 9], PUFC = Object.create(null), PUFS = Object.create(null);
// The ramp of a puff: a name ('smoke', 'mist', or the ground it came off) or any colour, from which a ramp is made.
const PUFG = { smoke: ['#26232e', '#3f3b47', '#57525d', '#726d76', '#908b91', '#a5a1a5'], mist: ['#7fb4d4', '#a3cfe6', '#c6e5f4', '#def2fb', '#f2fbff', '#ffffff'], dirt: ['#8a6544', '#a88254', '#c9a26d', '#dcbb87', '#ecd3a6', '#f7e8c8'], sand: ['#b3955f', '#d5ba82', '#e8d19c', '#f3e3b8', '#fbf0d2', '#fffaea'],
  grass: ['#5f8f55', '#86b070', '#acca92', '#c9dcb0', '#dfeaca', '#f2f8e6'], turf: ['#5f8f4a', '#86b064', '#acca86', '#c9dca6', '#dfeac4', '#f2f8e2'], stone: ['#6f7580', '#8f949b', '#aeb1b3', '#c8cac6', '#dedfd9', '#f1f1ec'], wood: ['#7d5232', '#a27041', '#c39560', '#dab484', '#ebd0a6', '#f7e6c8'] };
function puffRamp(c) {
  let r = PUFC[c]; if (r) return r; let L = PUFG[c];
  if (!L) { const n = parseInt(c.slice(1), 16), v = [n >> 16, (n >> 8) & 255, n & 255], m = function (k) { return '#' + v.map(function (q) { return Math.round(k < 0 ? q * (1 + k) : q + (255 - q) * k).toString(16).padStart(2, '0'); }).join(''); }; L = [m(-0.45), m(-0.22), c, m(0.25), m(0.5), m(0.75)]; }
  return (PUFC[c] = BLW(L));
}
// Until v154 a puff was the big clouds' own texture at a tenth of the size, and the small ones came out as bare white
// blocks. Now it is a handful of round lobes, swelling, then drifting apart and drawing in until each is a dot and gone:
// lit from the upper left, a line of shade under each and none on the sunny side.
// [x, y, radius] in art pixels, each: four that make its body, and a small one thrown clear.
const PUFL = [[[0.04, -0.3, 0.6, 0.24], [-0.52, 0.12, 0.54, 0.1], [0.5, 0.14, 0.5, 0], [-0.02, 0.2, 0.5, 0.04], [1.02, -0.38, 0.25, 0.3]], [[-0.12, -0.28, 0.54, 0.26], [0.5, 0.02, 0.58, 0.16], [-0.52, 0.18, 0.46, 0.02], [0.02, 0.24, 0.46, 0], [-0.98, -0.3, 0.26, 0.34]]];
function puffLobes(r, v, f) {
  const t = f / (PUFN - 1), go = [0.72, 0.94, 1, 1.04, 1.08, 1.12, 1.16][f], o = 1 + t * 0.42;
  return PUFL[v].map(function (l, i) { const age = Math.max(0, (t - l[3]) / (0.98 - l[3])), q = r * l[2] * go * Math.sqrt(Math.max(0, 1 - Math.pow(age, 1.7))); return r < 3 && i > 2 ? [0, 0, 0] : [l[0] * r * o * (i === 4 && !f ? 0.6 : 1), (l[1] - t * 0.22) * r * o, q]; });
}
function puffPic(c, r, v) {
  const k = c + r + '.' + v; let p = PUFS[k]; if (p) return p; const n = Math.ceil(r * 1.75) * 2 + 2, h = n / 2, R = puffRamp(c);
  p = PUFS[k] = document.createElement('canvas'); p.width = n * PUFN; p.height = n; p.n = n; const g = p.getContext('2d');
  for (let f = 0; f < PUFN; f++) { const im = g.createImageData(n, n); puffPx(new Uint32Array(im.data.buffer), n, R, puffLobes(r, v, f), r); g.putImageData(im, f * n, 0); }
  return p;
}
function puffPx(D, n, R, L, r) {
  const h = n / 2, W = new Int8Array(n * n).fill(-1), Z = new Float32Array(n * n);
  L.forEach(function (l, i) { const q = l[2]; if (q < 0.6) return; const e = q + 0.1; for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) { const dx = x + 0.5 - h - l[0], dy = y + 0.5 - h - l[1], d = dx * dx + dy * dy; if (d > e * e) continue; const z = Math.sqrt(e * e - d) + i * 0.2, o = y * n + x; if (W[o] < 0 || z > Z[o]) { W[o] = i; Z[o] = z; } } });
  for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) { const o = y * n + x, w = W[o]; if (w < 0) continue; const l = L[w], q = Math.max(1, l[2]), X = x + 0.5 - h, Y = y + 0.5 - h, dx = (X - l[0]) / q, dy = (Y - l[1]) / q;
    const lit = -(dx * 0.42 + dy * 0.7) * 0.8 - (X * 0.25 + Y * 0.75) / r * 0.7; let t = Math.round(2.75 + lit * 1.9); // by its own roundness, and by where it sits on the whole of it
    if (W[o + n] < 0) t = Math.min(t, l[2] < 1.4 ? 2 : 1); else if (W[o + 1] < 0 && lit < 0) t--; D[o] = R[Math.max(W[o - n] < 0 || W[o - 1] < 0 ? 2 : 0, Math.min(5, t))]; }
}
// Draw one: r its radius in art pixels, k how much of its life is left.
function puff(g, c, x, y, r, k, v) {
  let q = 0; while (q < PUFR.length - 1 && PUFR[q] < r - 0.5) q++; const p = puffPic(c, PUFR[q], v), n = p.n, f = Math.min(PUFN - 1, Math.floor((1 - k) * PUFN));
  g.drawImage(p, f * n, 0, n, n, Math.round(x / 2) * 2 - n, Math.round(y / 2) * 2 - n, n * 2, n * 2);
}
// ----- comets (v154) -----
// A tower's shot, and a basic one whose own picture (js/mdfx.js) isn't in yet. Until v154 it was a bead with a spike: now a
// white-hot head in a dark rim, with a tail of three tongues that lick back and forth and shed a spark. Turned, a picture
// loses its pixels, so each of 16 ways it can fly is painted for itself, CMN frames side by side, as it is first needed.
const CMN = 4, CMC = Object.create(null), CMR = Object.create(null);
function cometRamp(c) { if (CMR[c]) return CMR[c]; const n = parseInt(c.slice(1), 16), v = [n >> 16, (n >> 8) & 255, n & 255], m = function (k, d) { return '#' + v.map(function (q, i) { return Math.max(0, Math.min(255, Math.round((k < 0 ? q * (1 + k) : q + (255 - q) * k) + (d || 0) * (i - 1)))).toString(16).padStart(2, '0'); }).join(''); }; return (CMR[c] = BLW([m(-0.72, 8), m(-0.4, 8), c, m(0.35), m(0.68), '#ffffff'])); } // its shade leans to blue
function cometPx(D, n, R, r, a, f) { // r the head's radius in art pixels, a the way it flies
  const h = n / 2, ux = Math.cos(a), uy = Math.sin(a), L = r * 3.6, V = new Float32Array(n * n), q = f * 6.2832 / CMN;
  for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) { const X = x + 0.5 - h, Y = y + 0.5 - h, b = -(X * ux + Y * uy), s = Y * ux - X * uy, hd = 1 - Math.sqrt(b * b + s * s) / r; let v = hd; // b: how far back, s: to which side
    if (b > 0 && b < L) { const k = b / L; for (let i = -1; i < 2; i++) { const e = L * (i ? 0.62 + 0.12 * Math.sin(q + i) : 0.94 + 0.06 * Math.sin(q * 2)), kk = b / e; if (kk >= 1) continue; const c = i * r * (0.5 + k * 0.5) + Math.sin(b * 0.62 - q + i * 2.1) * r * 0.26 * k * 2, w = r * (i ? 0.44 : 0.7) * Math.pow(1 - kk, 0.75); v = Math.max(v, (1 - Math.abs(s - c) / Math.max(0.35, w)) * (0.8 - kk * 0.5)); } }
    V[y * n + x] = v > 0 ? v : 0; }
  const B = L * (0.98 + 0.05 * f), S = Math.sin(q * 1 + 1) * r * 0.8, sx = Math.round(h - ux * B - uy * S), sy = Math.round(h - uy * B + ux * S); if (f < 3 && sx > 1 && sy > 1 && sx < n - 2 && sy < n - 2) V[sy * n + sx] = 0.4 - f * 0.1; // the spark it sheds
  for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) { const o = y * n + x, v = V[o]; if (v > 0) D[o] = R[v > 0.6 ? 5 : v > 0.44 ? 4 : v > 0.26 ? 3 : 2]; else if (V[o - 1] > 0 || V[o + 1] > 0 || V[o - n] > 0 || V[o + n] > 0) D[o] = R[V[o - n] > 0 || V[o - 1] > 0 ? 0 : 1]; } // its rim, deeper in the shade
}
function cometPic(c, r, d) {
  const k = c + r + '.' + d; let p = CMC[k]; if (p) return p; const n = Math.ceil(r * 4.1) * 2 + 4; p = CMC[k] = document.createElement('canvas'); p.width = n * CMN; p.height = n; p.n = n; const g = p.getContext('2d');
  for (let f = 0; f < CMN; f++) { const im = g.createImageData(n, n); cometPx(new Uint32Array(im.data.buffer), n, cometRamp(c), r, d * Math.PI / 8, f); g.putImageData(im, f * n, 0); } return p;
}
function comet(g, c, r, x, y, vx, vy, t) { const p = cometPic(c, r, Math.round(Math.atan2(vy, vx) * 8 / Math.PI) & 15), n = p.n; g.drawImage(p, (Math.floor(t / 3) % CMN) * n, 0, n, n, Math.round(x / 2) * 2 - n, Math.round(y / 2) * 2 - n, n * 2, n * 2); }
// Those a match is sure to play, a frame at a time behind the VS screen (js/steady.js).
function fxWarm(add) { [['dust', 0.7], ['dust', 0.9], ['sparkle', 0.9], ['sparkle', 1.3], ['burst0', 0.6], ['burst1', 0.6], ['coins', 1.3], ['smoke', 0.7], ['smoke', 0.9], ['boom', 1.7], ['dust', 1.7]].forEach(function (e) { for (let f = 0; f < FXS[e[0]].n; f++) add(function () { fxAt(e[0], e[1], f); }); });
  ['smoke', 'mist', 'dirt', 'grass', 'stone', MAP.id === 'arena' ? 'turf' : 'sand'].forEach(function (c) { PUFR.forEach(function (r) { add(function () { puffPic(c, r, 0); puffPic(c, r, 1); }); }); });
  if (MAP.id !== 'arena') CMTEAM.forEach(function (c) { for (let d = 0; d < 16; d++) add(function () { cometPic(c, 5, d); }); }); } // the Stadium has no towers
const CMTEAM = ['#5ab8ff', '#ff6a4a']; // a tower's shot, by team
