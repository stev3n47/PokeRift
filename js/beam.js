'use strict';
// ===== Beams (v153) =====
// Forty-one moves are beams, and every crossover fighter's Kamehameha. To v152 one was a pipe of three flat colours with a
// ball at its mouth (or, for Hyper Beam and Solar Beam, one blank white slab that hid whoever stood in it). Now it is made
// of light that moves: an edge that suits what it is (tongues of flame, jags, foam, facets), bands that shade into each
// other, two strands winding round it, a mouth that flares and an end that bursts. It shoots out, runs, and thins to
// nothing; and whoever is caught in a wide one still shows, dark against the light, so you can always see who.
// Painted once as a strip that repeats (BM.n frames of it, BM.L long), kept by ramp, kind and width, and laid along the
// beam in the map's own pixels. Drawing only.
const BM = { L: 96, n: 6, keep: 180, fast: 5, most: 5 };
const BM_KIND = ['ray', 'ray', 'wind', 'water', 'rock', 'rock', 'wind', 'ray', 'rock', 'flame', 'water', 'ray', 'bolt', 'ray', 'ice', 'ray', 'flame', 'ray']; // by type (js/data.js's order)
const BM_PAL = ['white', 'red', 'wind', 'toxic', 'earth', 'earth', 'lime', 'ghost', 'white', 'fire', 'ki', 'green', 'volt', 'pink', 'ice', 'violet', 'shadow', 'rose'];
const BM_OWN = { 'Hyper Beam': ['gold', 'ray'], 'Solar Beam': ['lime', 'ray'], 'Aeroblast': ['wind', 'wind'], 'Blue Flare': ['ki', 'flame'], 'Judgment': ['gold', 'ray'], 'Steel Beam': ['white', 'bolt'], 'Focus Blast': ['fire', 'ray'] };
const BM_XK = { fire: 'flame', red: 'flame', ice: 'ice', volt: 'bolt', shadow: 'flame' }; // a crossover beam's, by its ramp
const bmC = new Map(); let bmS = null; // the strips and flares; the small canvas a shape is cut out on
function bmLook(mv) { const O = BM_OWN[mv.n], X = XLOOK[mv.n]; return O || (X ? [X.pal, BM_XK[X.pal] || 'ray'] : [BM_PAL[mv.t] || 'white', BM_KIND[mv.t] || 'ray']); }
function bmW(u, k, p) { return Math.sin(6.28319 * (u * k / BM.L + p)); } // a wave that fits the strip k times
// How far out the edge is at u along the strip, 0.7 to 1.35 of the half-width. s: which side; q: the frame, 0 to 1.
function bmEdge(kind, u, s, q) {
  const o = s > 0 ? 0.37 : 0;
  if (kind === 'flame') { const f = wxMod(u * 5 / BM.L - q + o, 1), g = wxMod(u * 3 / BM.L + q * 2 + o * 2, 1); return 0.78 + 0.5 * f * f + 0.14 * g; } // tongues that lean the way it runs
  if (kind === 'bolt') { const p = u * 6 / BM.L + q * 2 + o, g = Math.abs(wxMod(p, 1) * 2 - 1); return 0.76 + 0.24 * g + (Math.floor(p) % 2 ? 0.2 * g : 0); }
  if (kind === 'ice' || kind === 'rock') { const n = kind === 'ice' ? 4 : 5, f = wxMod(u * n / BM.L + o, 1); return 0.84 + (f < 0.7 ? 0.36 * f / 0.7 : 0.36 * (1 - f) / 0.3) * (0.7 + 0.3 * bmW(u, 1, q)); } // facets: a long side and a short one
  if (kind === 'water') return 0.98 + 0.12 * bmW(u, 3, q + o) + 0.09 * bmW(u, 7, -q + o);
  return 0.97 + 0.1 * bmW(u, 2, q + o) + 0.06 * bmW(u, 5, -q * 2 + o); // ray, wind
}
// The ramp step (1 to 7) of the strip at u along and v off its middle; 0: nothing there. h: its half-width.
function bmAt(kind, u, v, h, q, X, Y) {
  const a = Math.abs(v), e = bmEdge(kind, u, v, q) * h, d = a / e, B = (PXB[(Y & 3) << 2 | X & 3] + 0.5) / 16 - 0.5; if (a > e + 1) return 0; if (a > e) return 1;
  const run = bmW(u, 2, v * 0.07 - q) * 0.5 + bmW(u, 5, -v * 0.11 + q) * 0.3 + bmW(u, 9, v * 0.31 + q * 2) * 0.3; // light running down it in threads
  let l = 7.4 - d * d * 4.6 + run * (0.5 + d) * 1.1; if (kind === 'wind') l -= 0.9 * (bmW(u + v * 1.6, 6, -q) > 0.55 ? 1 : 0);
  // two strands round it: bright on the near side, dim where they pass behind
  for (let i = 0; i < 2; i++) { const p = u * 2 / BM.L + q + i * 0.5; let y, near; if (kind === 'bolt') { const z = Math.abs(wxMod(p * 2.5, 1) * 2 - 1) * 2 - 1; y = z * e * 0.86; near = i === 0; } else { y = Math.sin(6.28319 * p) * e * 0.82; near = Math.cos(6.28319 * p) > 0; } const w = Math.max(0.7, h * 0.12); if (Math.abs(v - y) < w) l = near ? 7.6 : l - 1.5; else if (near && Math.abs(v - y) < w + 1) l -= 1.1; }
  if (kind === 'water' && d > 0.7 && bmW(u, 11, q + v * 0.2) + bmW(u, 7, -q) > 0.95) l = 7.5; // foam
  if ((kind === 'ice' || kind === 'rock') && Math.abs(wxMod(u * (kind === 'ice' ? 4 : 5) / BM.L + (v > 0 ? 0.37 : 0), 1) - 0.7) < 0.05 && d > 0.35) l = kind === 'ice' ? 7.6 : 2.4; // the ridge of a facet
  return Math.max(2, Math.min(7, Math.floor(l + B * (h < 11 ? 0.7 : 1.05))));
}
function bmInk(pal) { const P = (typeof XPAL !== 'undefined' && (XPAL[pal] || XPAL.white)) || ['#0c1220', '#26324a', '#4a5e80', '#7890b0', '#a4b8d0', '#cbd9e8', '#eaf1f8', '#ffffff']; return P.map(function (c) { const n = parseInt(c.slice(1), 16); return (255 << 24 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0; }); }
function bmPic(k, w, h, at) { let c = bmC.get(k); if (c) return c; if (bmC.size >= BM.keep) bmC.clear(); c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h), D = new Uint32Array(im.data.buffer); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = at(x, y); if (v) D[y * w + x] = v; } g.putImageData(im, 0, 0); bmC.set(k, c); return c; }
function bmStrip(pal, kind, h, f) { const m = Math.ceil(h * 1.42) + 2, k = pal + kind + h + 's' + f; return bmC.get(k) || (function () { const I = bmInk(pal); return bmPic(k, BM.L + 2, m * 2 + 1, function (x, y) { const l = bmAt(kind, x % BM.L, y - m, h, f / BM.n, x % BM.L, y); return l ? I[l] : 0; }); })(); } // (two columns more, so that no gap shows where one ends and the next begins)
// The flare at its mouth, and the burst at its end (end): light with spikes going round it.
function bmFlare(pal, h, f, end) {
  const R = Math.round(h * (end ? 1.9 : 1.75)) + 2, k = pal + h + (end ? 'e' : 'm') + f; return bmC.get(k) || (function () { const I = bmInk(pal), n = end ? 9 : 7, q = f / BM.n; return bmPic(k, R * 2 + 1, R * 2 + 1, function (x, y) { const X = x - R, Y = y - R, a = Math.atan2(Y, X) / 6.28319, d = Math.hypot(X, Y), s = wxMod(a * n + (end ? -q : q), 1), z = Math.abs(s * 2 - 1), i = Math.floor(wxMod(a * n + (end ? -q : q), n)), e = h * (0.98 + z * z * z * (end ? 0.9 : 0.72) * (0.55 + 0.45 * wxH(i, end ? 5 : 3))); if (d > e + 1) return 0; if (d > e) return I[1];
    const B = (PXB[(y & 3) << 2 | x & 3] + 0.5) / 16 - 0.5; return I[Math.max(2, Math.min(7, Math.floor(7.9 - (d / h) * (d / h) * 3.4 + B)))]; }); })();
}
// While a beam is being readied its pictures are painted, one a frame, so none has to be as it goes off.
function bmHalf(mv) { return Math.max(3, Math.round((mv.q && mv.q.w || 14) * 0.56)); }
function bmReady(mv) { const L = bmLook(mv), h = bmHalf(mv), n = bmC.size; for (let f = 0; f < BM.n; f++) { bmStrip(L[0], L[1], h, f); if (bmC.size !== n) return true; bmFlare(L[0], h, f, 0); if (bmC.size !== n) return true; bmFlare(L[0], h, f, 1); if (bmC.size !== n) return true; } return false; }
// Whoever stands in a wide one (an Ultimate's), darkened against the light: a narrow one only crosses them. gA is drawn over them all, so they are drawn into it here.
function bmCaught(u, B, ink) {
  let n = 0; for (let i = 0; i < S.units.length && n < BM.most; i++) { const w = S.units[i]; if (w === u || w.dead || !w.rf || isStruct(w) || w.air || hidden(S, S.human.team, w)) continue; const px = w.x - u.x, py = w.y - u.y, al = px * B.ax + py * B.ay; if (al < 0 || al > B.len + 20 || Math.abs(px * B.ay - py * B.ax) > B.w * 1.3 + w.r) continue;
    const R = w.rf, P = scPick(R[0], R[1], R[2], R[3]); if (!P) continue; const G = scGeo(P.a, R[0], R[4], R[5], R[6], R[7]), x = Math.floor(G.x / 2) - 1, y = Math.floor(G.y / 2) - 1, W = Math.ceil(G.w / 2) + 3, H = Math.ceil(G.h / 2) + 3; if (!(W > 0 && H > 0 && W < 400 && H < 400)) continue;
    if (!bmS) { bmS = document.createElement('canvas'); bmS.g = bmS.getContext('2d'); } const c = bmS, g = c.g; if (c.width < W || c.height < H) { c.width = Math.max(c.width, W); c.height = Math.max(c.height, H); } g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = false; g.setTransform(0.5, 0, 0, 0.5, -x, -y); scDraw(g, R[0], R[1], R[2], R[3], R[4], R[5], R[6], null, R[7]);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.5; g.fillStyle = ink; g.fillRect(0, 0, W, H); gA.globalCompositeOperation = 'source-atop'; gA.globalAlpha = 0.85; gA.drawImage(c, 0, 0, W, H, x * 2, y * 2, W * 2, H * 2); gA.globalCompositeOperation = 'source-over'; gA.globalAlpha = 1; n++; }
  return n;
}
// The beam B of u, whose feet are drawn at (x, y). look: [ramp, kind].
function bmDraw(u, B, x, y, t, look) {
  const pal = look[0], kind = look[1], T = B.mv.q && B.mv.q.dur || 25, age = T - B.t, out = Math.min(1, (age + 1) / 4), k = Math.min(1, 0.5 + age / 6, B.t / 5), h = Math.max(3, Math.round(B.w * 0.56)), X = Math.round((x + B.ax * 16) / 2) * 2, Y = Math.round((y - 12 + B.ay * 16) / 2) * 2, n = Math.round((B.len - 16) / 2 * out), a = Math.atan2(B.ay, B.ax), f = Math.floor(t / 3) % BM.n;
  if (k <= 0 || n < 2) return; const im = bmStrip(pal, kind, h, f), H = im.height, z = H * 2 * k, g = gA, sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.globalAlpha = 1; g.save(); g.translate(X, Y); g.rotate(a);
  for (let p = 0, s = wxMod(-t * BM.fast, BM.L); p < n;) { const w = Math.min(BM.L - s, n - p); g.drawImage(im, s, 0, w + (p + w < n ? 1 : 0), H, p * 2, -z / 2, (w + (p + w < n ? 1 : 0)) * 2, z); p += w; s = 0; } g.restore();
  const fl = function (E, px, py, q) { const r = E.width * q; g.drawImage(E, Math.round((px - r) / 2) * 2, Math.round((py - r) / 2) * 2, Math.round(r) * 2, Math.round(r) * 2); }, ex = X + B.ax * n * 2, ey = Y + B.ay * n * 2; fl(bmFlare(pal, h, f, 1), ex, ey, k); fl(bmFlare(pal, h, f, 0), X, Y, k * (t >> 1 & 1 ? 1 : 0.92)); g.imageSmoothingEnabled = sm;
  if (QL < 3 && h >= 11) bmCaught(u, B, uRamp(pal)[1]);
  if (paused || B.bmT === t) return; B.bmT = t; const C = uRamp(pal), few = st.calm ? 3 : 1; if (t % few === 0) { const s = Math.random() * n * 2, o = Math.random() < 0.5 ? -1 : 1, K = kind === 'flame' ? 'fire' : kind === 'water' ? 'water' : 'debris'; emit(K, X + B.ax * s - B.ay * o * h * 2, Y + 14 + B.ax * o * h * 2, 7, 1, { dir: Math.atan2(-(B.ay + B.ax * o * 0.9), B.ax - B.ay * o * 0.9), arc: 0.5, spd: 3, up: 1.2, life: 14, s: 2.5, c: C[5 + (t & 1)] }); if (out >= 1) emit('spark', ex, ey + 14, 8, st.calm ? 1 : 2, { spd: 3.4, up: 1.6, life: 11, c: C[6] }); } // flung off its sides, and off its end
}
if (typeof module !== 'undefined') module.exports = { BM: BM, bmAt: bmAt, bmEdge: bmEdge };
