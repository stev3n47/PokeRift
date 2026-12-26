'use strict';
// ===== The meadow and the river's crests (v134) =====
// What grows on Skirmish and the Rift: the lawn's tufts and flowers, and the tall grass, every clump of it moving. After
// IsleMon's meadow (github.com/stev3n47/IsleMon, js/royale/meadow.js). The ground's picture holds only the bed (js/ground.js);
// GRD.grows says what stands on it, and here every stamp in view is written into a layer of art pixels, row by row from
// its root up, each row pushed a little further along than the one under it, so a blade bends rather than slides.
//
// How far one leans comes from two things: the wind, the same gust that sways the trees; and the lean field, a grid of
// springs, one to 12 x 8 map units. Pokémon part it and leave a trodden path that rises behind them, a big hit runs
// through it as a ring, a blade cuts it, and it swings back and comes to rest. A cell can also be mown, burnt, frozen or
// poisoned: it grows (or thaws) back in half a minute or less. The field covers 3072 x 2048 units round the camera and
// wraps, each cell knowing whose it is, so nothing is kept for the whole map.
//
// Only looks (Math.random, never the match). Whoever hides in burnt grass is hidden as well as before, so it never burns
// away wholly; and it answers only to what you can see (lifePushers), so it gives no one away.
const MD = (function () {
  const N = 65536, F = function () { return new Float32Array(N); }, KN = Object.keys(GRD.K);
  const num = function (rows, tall) { const W = rows[0].length, H = rows.length, a = new Int16Array(W * H); let fl = false; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const ch = rows[j].charAt(i); a[j * W + i] = ch === '.' ? -1 : ch <= '9' ? +ch * 2 : 100 + KN.indexOf(ch); if (ch > '9') fl = true; } return { W: W, H: H, a: a, fl: fl, tall: tall }; }; // -1 nothing, 0 to 10 a tone of the ramp, from 100 a colour of its own
  const S = []; GRD.TC.forEach(function (r) { S.push(num(r, true), num(r.map(function (q) { return q.split('').reverse().join(''); }), true)); }); GRD.LAWN.forEach(function (r) { S.push(num(r, false)); });
  return { S: S, K: KN.map(function (k) { return GRD.K[k]; }), ux: F(), uy: F(), vx: F(), vy: F(), pr: F(), kt: F(), key: new Int32Array(N).fill(-1), kind: new Uint8Array(N), on: new Uint8Array(N), act: new Int32Array(N), na: 0, t: 0,
    rings: [], bits: [], embers: [], bg: null, L: null, n: 0, m: 0, cap: 0, char: GRD.rp(['#130e12', '#1e171b', '#2d2327', '#403336', '#54443f', '#6b574b']), curse: GRD.rp(['#160f24', '#231838', '#36254f', '#4c3569', '#664a86', '#8566a6']), frost: GRD.rp(['#3f7299', '#5b93b9', '#7eb7d7', '#a6d4eb', '#cfebf8', '#f4fcff']),
    glow: ['#fff3a0', '#ffb03a', '#f0601a'].map(function (c) { return GRD.pk(GRD.hx(c)); }) };
})(), MDSH = [0, 1, 2, -2], MD_CUT = 1500, MD_BURN = 1800, MD_ICE = 540, MD_MG = 16; // how long each lasts, in ticks; the layer's margin round the view
function mdReset() { MD.key.fill(-1); MD.on.fill(0); MD.na = 0; MD.t = 0; MD.rings.length = MD.bits.length = MD.embers.length = 0; }
function mdCell(cx, cy, add) { // where cell (cx, cy) is in the field; -1 when it is at rest and untouched (add: then it is taken over)
  if (cx < 0 || cy < 0) return -1; const i = (cx & 255) | ((cy & 255) << 8), k = cy * 1024 + cx; if (MD.key[i] === k) return i; if (!add) return -1;
  MD.key[i] = k; MD.ux[i] = MD.uy[i] = MD.vx[i] = MD.vy[i] = MD.pr[i] = 0; MD.kind[i] = 0; return i;
}
function mdWake(i) { if (!MD.on[i]) { MD.on[i] = 1; MD.act[MD.na++] = i; } }
function mdOver(x, y, r, f) { // f(cell, dx, dy, distance) for each cell within r of (x, y), an ellipse flatter than it is wide, as the ground is seen
  for (let cy = Math.floor((y - r * 0.8) / 8); cy <= Math.floor((y + r * 0.8) / 8); cy++) for (let cx = Math.floor((x - r) / 12); cx <= Math.floor((x + r) / 12); cx++) { const dx = cx * 12 + 6 - x, dy = cy * 8 + 4 - y, d = Math.sqrt(dx * dx + dy * dy * 1.56); if (d > r) continue; const i = mdCell(cx, cy, true); if (i >= 0) f(i, dx, dy, d); }
}
// Someone standing or walking in it: it parts round them, leans the way they go and stays trodden a moment behind them.
function mdBody(x, y, vx, vy, r) { // (mdOver, written out: this one runs for everybody on the grass, every step)
  for (let cy = Math.floor((y - r * 0.8) / 8), y1 = Math.floor((y + r * 0.8) / 8); cy <= y1; cy++) for (let cx = Math.floor((x - r) / 12), x1 = Math.floor((x + r) / 12); cx <= x1; cx++) { const dx = cx * 12 + 6 - x, dy = cy * 8 + 4 - y, d = Math.sqrt(dx * dx + dy * dy * 1.56); if (d > r) continue; const i = mdCell(cx, cy, true); if (i < 0) continue; const q = 1 - d / r, u = d || 1; MD.vx[i] += (dx / u * 4.6 * q + vx * 1.1 * q - MD.ux[i]) * 0.3; MD.vy[i] += (dy / u * 3.4 * q + vy * 1.1 * q - MD.uy[i]) * 0.3; if (q * 1.15 > MD.pr[i]) MD.pr[i] = Math.min(1, q * 1.15); mdWake(i); }
}
function mdPush(x, y, r, fx, fy, pr) { mdOver(x, y, r, function (i, dx, dy, d) { const q = 1 - d / r; MD.vx[i] += fx * q; MD.vy[i] += fy * q; if (pr && pr * q > MD.pr[i]) MD.pr[i] = pr * q; mdWake(i); }); }
function mdRing(x, y, R, f) { if (!bg || !bg.grow || st.calm) return; if (MD.rings.length > 9) MD.rings.shift(); MD.rings.push({ x: x, y: y, r: 0, R: R, f: f }); } // a blow running out through it
// What a mark on the ground (js/scars.js addScar) does to what grows there. R: its radius in art pixels.
const MD_KIND = { scorch: 2, burn: 2, crack: 1, frost: 3, sludge: 4 };
function mdMark(kd, x, y, R) {
  if (!bg || !bg.grow) return; const k = MD_KIND[kd] || 0, r = R * 2 * (kd === 'burn' ? 0.7 : 1.15) + 6; if (R > 7) mdRing(x, y, r * 2 + 30, k === 1 ? 1.6 : 1.1); if (MD.bits.length < 24) MD.bits.push([x, y, r, Math.min(14, R)]);
  if (!k) { mdPush(x, y, r, 0, 0.4, 0.8); return; }
  mdOver(x, y, r, function (i, dx, dy, d) { if (gHash(MD.key[i], k, 77) < (d / r - 0.55) * 1.6) return; if (k === 1 && (MD.kind[i] === 2 || MD.kind[i] === 4) && MD.t - MD.kt[i] < 600) return; MD.kind[i] = k; MD.kt[i] = MD.t + (k === 1 ? 0 : Math.round(d * 0.7)); }); // a ragged edge; burnt stays burnt; fire and frost creep outward
  if (k === 2) MD.embers.push({ x: x, y: y, R: r, t: 0 });
}
function mdMow(x, y, a, r) { // a blade through it: the arc in front is cut, and what is cut flies
  if (!bg || !bg.grow) return; mdOver(x, y, r, function (i, dx, dy) { let da = Math.abs(Math.atan2(dy, dx) - a) % 6.2832; if (da > Math.PI) da = 6.2832 - da; if (da > 0.8 + 0.4 * gHash(i, 0, 7) || (MD.kind[i] > 1 && MD.t - MD.kt[i] < 600)) return; MD.kind[i] = 1; MD.kt[i] = MD.t; });
  if (MD.bits.length < 24) MD.bits.push([x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.5, 8]);
}
const MD_BITS = ['#5ca553', '#8cc65f', '#3f874a', '#76bb5f'], MD_PET = ['#f7f4ec', '#ee8db0', '#f3c544', '#88b0ec', '#f2944e'];
function mdBit(x, y, k) { // a leaf or a petal knocked loose at (x, y), if anything grows there
  const t = terAt(x, y); if (t === TE.TALL) emit('leaf', x, y, 4 + Math.random() * 8, 1, { spd: 1.3 * k, up: 1.7 * k, life: 34, s: 2.6, c: MD_BITS[(Math.random() * 4) | 0] });
  else if ((t === TE.LAWN || t === TE.WOOD) && Math.random() < 0.5) emit('leaf', x, y, 2, 1, { spd: 1.1 * k, up: 1.4 * k, life: 30, s: 2.4, c: Math.random() < 0.35 ? MD_PET[(Math.random() * 5) | 0] : MD_BITS[(Math.random() * 4) | 0] });
}
function mdTick(lp) { // one step of the field
  MD.t++;
  for (let i = 0; i < lp.length; i++) { const u = lp[i], t = terAt(u.x, u.y); if (t !== TE.LAWN && t !== TE.TALL && t !== TE.WOOD) { u.mdx = undefined; continue; } const vx = u.mdx === undefined ? 0 : u.x - u.mdx, vy = u.mdx === undefined ? 0 : u.y - u.mdy, v = hyp(vx, vy); u.mdx = u.x; u.mdy = u.y;
    if (v > 40) continue; const r = u.k === 'minion' ? 18 : Math.min(40, 14 + (u.r || 14)); mdBody(u.x, u.y, Math.max(-4, Math.min(4, vx)), Math.max(-4, Math.min(4, vy)), r);
    if (v > 1.5 && t === TE.TALL && Math.random() < 0.05) mdBit(u.x, u.y - 4, 0.7); } // a leaf kicked up on the way through
  for (let k = MD.bits.length - 1; k >= 0; k--) { const b = MD.bits[k]; for (let i = 0; i < b[3]; i++) { const a = Math.random() * 6.2832, d = Math.sqrt(Math.random()) * b[2]; mdBit(b[0] + Math.cos(a) * d, b[1] + Math.sin(a) * d * 0.8, 1.2); } } MD.bits.length = 0;
  for (let k = MD.embers.length - 1; k >= 0; k--) { const e = MD.embers[k]; if (++e.t > e.R * 0.7 + 50) { MD.embers.splice(k, 1); continue; } if (e.t % 3) continue; const a = Math.random() * 6.2832, d = Math.min(e.R, e.t / 0.7) * (0.6 + Math.random() * 0.4), x = e.x + Math.cos(a) * d, y = e.y + Math.sin(a) * d * 0.8, t = terAt(x, y); if (t === TE.TALL || t === TE.LAWN || t === TE.WOOD) emit('spark', x, y, 3, 1, { spd: 0.6, up: 2.4, life: 18 }); } // the fire creeping outward
  for (let k = MD.rings.length - 1; k >= 0; k--) { const g = MD.rings[k], r0 = g.r; g.r += 5.5; if (r0 > g.R) { MD.rings.splice(k, 1); continue; } const f = g.f * (1 - r0 / g.R); mdOver(g.x, g.y, g.r + 5, function (i, dx, dy, d) { if (d < r0 - 5) return; const u = d || 1; MD.vx[i] += dx / u * f; MD.vy[i] += dy / u * f; mdWake(i); }); }
  const ux = MD.ux, uy = MD.uy, vx = MD.vx, vy = MD.vy, pr = MD.pr, act = MD.act; let m = 0;
  for (let k = 0; k < MD.na; k++) { const i = act[k]; vx[i] = (vx[i] - ux[i] * 0.1) * 0.89; vy[i] = (vy[i] - uy[i] * 0.1) * 0.89; ux[i] += vx[i]; uy[i] += vy[i]; pr[i] *= 0.978;
    if (Math.abs(ux[i]) + Math.abs(uy[i]) < 0.08 && Math.abs(vx[i]) + Math.abs(vy[i]) < 0.05 && pr[i] < 0.05) { ux[i] = uy[i] = vx[i] = vy[i] = pr[i] = 0; MD.on[i] = 0; } else act[m++] = i; } MD.na = m;
}
// The layer: the view and a margin, painted afresh every second frame (every third or fourth on a slower device), or when
// the view has slid out of its margin; between, it slides with the map.
function drawMeadow(t, ix, iy, lp) {
  if (!bg.grow) { MD.m = 0; return; } if (MD.bg !== bg) { MD.bg = bg; mdReset(); if (MD.L) MD.L.gx = 1e9; }
  if (!paused) mdTick(lp); const W = wv.width + MD_MG * 2, H = wv.height + MD_MG * 2; let L = MD.L;
  if (!L || L.W !== W || L.H !== H) { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), im = g.createImageData(W, H); L = MD.L = { W: W, H: H, c: c, g: g, im: im, d: new Uint32Array(im.data.buffer), gx: 1e9, gy: 0, head: new Int32Array(H + 24) }; }
  if (Math.abs(ix - MD_MG - L.gx) > MD_MG || Math.abs(iy - MD_MG - L.gy) > MD_MG || (!paused && ++MD.n >= [2, 2, 3, 4][QL])) { MD.n = 0; L.gx = ix - MD_MG; L.gy = iy - MD_MG; mdPaint(t, L); }
  ctx.drawImage(L.c, ix - L.gx, iy - L.gy, wv.width, wv.height, ix * 2, iy * 2, wv.width * 2, wv.height * 2);
}
function mdGrow(n) { const A = function (T, o) { const a = new T(n); if (o) a.set(o); return a; }; MD.cap = n; MD.nx = A(Int32Array, MD.nx); MD.X = A(Int16Array, MD.X); MD.Y = A(Int16Array, MD.Y); MD.I = A(Uint8Array, MD.I); MD.B = A(Float32Array, MD.B); MD.R = A(Uint8Array, MD.R); MD.T = A(Uint8Array, MD.T); MD.C = A(Uint8Array, MD.C); }
function mdPaint(t, L) { // every stamp in the layer, the ones further up first
  const W = L.W, H = L.H, S = MD.S, head = L.head, still = st.calm, now = MD.t, cw = bg.growW, ch = Math.ceil(bg.height / CHK); if (!MD.cap) mdGrow(4000); head.fill(-1); let m = 0;
  for (let cj = Math.max(0, Math.floor(L.gy / CHK) - 0); cj <= Math.min(ch - 1, Math.floor((L.gy + H + 12) / CHK)); cj++) for (let ci = Math.max(0, Math.floor((L.gx - 8) / CHK)); ci <= Math.min(cw - 1, Math.floor((L.gx + W) / CHK)); ci++) { const gr = bg.grow[cj * cw + ci];
    for (let k = 0; k < gr.length; k += 3) { const s = S[gr[k + 2] & 31], lx = gr[k] - L.gx, ly = gr[k + 1] + s.H - 1 - L.gy; if (lx < -10 || lx > W + 2 || ly < 0 || ly >= H + 12) continue; if (m >= MD.cap) mdGrow(MD.cap * 2);
      const wx = gr[k] * 2 + s.W, wy = (gr[k + 1] + s.H) * 2 - 1; let b = 0, v = 0, hs = 1, tone = 0, kind = 0, a = 0;
      if (!still) { const p = Math.sin(t * 0.035 - (wx + wy * 0.5) * 0.011), gu = p > 0.3 ? (p - 0.3) / 0.7 : 0; b = GRD.fs(t * 0.032 + wx * 0.05 + wy * 0.07 + 400) * 0.55 + gu * (1.7 + 0.6 * GRD.fs(t * 0.105 + wx * 0.11 + wy * 0.05 + 400)); if (gu > 0.55) tone = 1; if (WX.wind > 0) b += WX.wind * (1.1 + 0.9 * Math.sin(t * 0.15 - wx * 0.03 + wy * 0.02)); } // a gust: it leans over, and its tips catch the light
      const i = mdCell(Math.floor(wx / 12), Math.floor(wy / 8), false);
      if (i >= 0) { b += MD.ux[i]; v = MD.uy[i]; hs -= MD.pr[i] * 0.62; kind = MD.kind[i];
        if (kind) { a = now - MD.kt[i];
          if (a < 0) kind = 0; else if (kind === 1) { if (a > MD_CUT) kind = MD.kind[i] = 0; else hs *= 0.4 + 0.6 * a / MD_CUT; }
          else if (kind === 3) { if (a > MD_ICE) kind = MD.kind[i] = 0; else if (a > MD_ICE - 200 && gHash(gr[k], gr[k + 1], 5) < (a - MD_ICE + 200) / 200) kind = 0; else b *= 0.3; } // frozen stiff; it thaws stamp by stamp
          else if (a > MD_BURN) kind = MD.kind[i] = 0; else { hs *= 0.5 + 0.5 * Math.max(0, a - 500) / (MD_BURN - 500); if (kind === 2 && a < 34) kind = 5; else if (a > 500 && gHash(gr[k], gr[k + 1], 5) < (a - 500) / 900) kind = 6; } } } // burnt: glowing, then black, then green again clump by clump, and short for a while
      hs -= Math.min(0.3, Math.abs(v) * 0.06); if (!s.tall) b *= 0.55; b = b > 4.4 ? 4.4 : b < -4.4 ? -4.4 : b;
      MD.X[m] = lx; MD.Y[m] = ly; MD.I[m] = gr[k + 2]; MD.B[m] = b; MD.R[m] = Math.max(1, Math.round(s.H * hs)); MD.T[m] = tone; MD.C[m] = kind; MD.nx[m] = head[ly]; head[ly] = m++; } }
  L.d.fill(0); MD.m = m; for (let y = 0; y < H + 12; y++) for (let k = head[y]; k >= 0; k = MD.nx[k]) mdStamp(L.d, W, H, k); L.g.putImageData(L.im, 0, 0);
}
function mdStamp(d, W, H, k) {
  const ix = MD.I[k], s = MD.S[ix & 31], b = MD.B[k], n = MD.R[k], w = s.W, h = s.H, a = s.a, kind = MD.C[k], sh = MDSH[ix >> 6], x0 = MD.X[k], y0 = MD.Y[k], up = MD.T[k], bare = kind && kind !== 3 && kind !== 6 && s.fl;
  const R = kind === 2 || kind === 5 ? MD.char : kind === 4 ? MD.curse : kind === 3 ? MD.frost : GRD.RP[s.tall ? TE.TALL : ix & 32 ? TE.WOOD : TE.LAWN];
  for (let j = 0; j < n; j++) { const y = y0 - j; if (y < 0) break; if (y >= H) continue; const f = j / (h - 1), o = Math.round(b * f * (0.45 + 0.55 * f)), sr = (h - 1 - Math.floor(j * h / n)) * w, lit = up && j < 3 ? 0 : up;
    for (let i = 0; i < w; i++) { const c = a[sr + i]; if (c < 0) continue; const x = x0 + i + o; if (x < 0 || x >= W) continue;
      if (c >= 100) { if (!bare) d[y * W + x] = kind === 3 ? R[c & 1 ? 9 : 7] : MD.K[c - 100]; continue; } // a flower burnt or mown has lost its head
      if (kind === 5 && j > 1 && c > 5) { d[y * W + x] = MD.glow[(x * 7 + y * 3 + (k & 3)) % 3]; continue; }
      const q = c + lit + sh; d[y * W + x] = R[q > 10 ? 10 : q < 0 ? 0 : q]; } }
}
// The tall grass in front of the feet at (x, y), over them again: whoever wades through it is in it, not on it. Taken from
// the layer itself, in strips two pixels wide with ragged tops.
function mdFront(x, y, w) {
  const L = MD.L; if (!L || !MD.m) return; const X = Math.round(x / 2), Y = Math.round(y / 2), hw = Math.ceil(w / 4) + 1;
  for (let i = -hw; i <= hw; i++) { const px = (X >> 1) * 2 + i * 2, top = Y - 1 - Math.floor(gHash(px, 0, 19) * 4) + (Math.abs(i) > hw - 2 ? 2 : 0), sx = px - L.gx, sy = top - L.gy; if (sx < 0 || sy < 0 || sx > L.W - 2 || sy > L.H - 9) continue; ctx.drawImage(L.c, sx, sy, 2, Y + 7 - top, px * 2, top * 2, 4, (Y + 7 - top) * 2); }
}

// ----- the river's crests -----
// sprite-gen's drawing of open water (tools/crests: a 32-pixel tile in four frames), cut into its crests, which lie
// scattered over the river on a grid that drifts with the current, each on a frame of its own, in the shades of the water
// under it. (The tile itself would repeat in a pattern you can see. Until v133 the river was the art pack's wave tile, faint
// over a flat blue.) Drawn only where the whole of a crest is on open water.
let crestArt = null;
function crests() {
  if (crestArt) return crestArt;
  const F = CRESTS.f, N = 32, md = function (v) { return ((v % N) + N) % N; }, on = function (x, y) { for (let f = 0; f < 4; f++) if (F[f][y].charAt(x) !== 'c') return true; return false; }, seenAt = new Uint8Array(N * N), C = [];
  for (let y0 = 0; y0 < N; y0++) for (let x0 = 0; x0 < N; x0++) { if (seenAt[y0 * N + x0] || !on(x0, y0)) continue; const px = [], q = [[x0, y0]]; seenAt[y0 * N + x0] = 1; let ax = 1e9, ay = 1e9, bx = -1e9, by = -1e9;
    while (q.length) { const p = q.pop(); px.push(p); ax = Math.min(ax, p[0]); ay = Math.min(ay, p[1]); bx = Math.max(bx, p[0]); by = Math.max(by, p[1]); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x = p[0] + dx, y = p[1] + dy, i = md(y) * N + md(x); if (!seenAt[i] && on(md(x), md(y))) { seenAt[i] = 1; q.push([x, y]); } } } // on a torus: one may run over the tile's edge
    C.push({ px: px, x: ax, y: ay, w: bx - ax + 1, h: by - ay + 1 }); }
  let cw = 1, ch = 1; C.forEach(function (c) { cw = Math.max(cw, c.w); ch = Math.max(ch, c.h); });
  const cv = document.createElement('canvas'); cv.width = cw * C.length * 4; cv.height = ch * 10; const g = cv.getContext('2d'), im = g.createImageData(cv.width, cv.height), d = new Uint32Array(im.data.buffer);
  for (let b = 2; b < 10; b++) C.forEach(function (c, k) { for (let f = 0; f < 4; f++) c.px.forEach(function (p) { const key = F[f][md(p[1])].charAt(md(p[0])); if (key === 'c') return; const n = Math.max(0, Math.min(10, b + ('abcde'.indexOf(key) - 2) * 2)); d[(b * ch + p[1] - c.y) * cv.width + (k * 4 + f) * cw + p[0] - c.x] = key === 'f' ? GRD.K.f : GRD.R.river[n]; }); }); // a row for each half tone of water under it
  g.putImageData(im, 0, 0); return (crestArt = { cv: cv, C: C, cw: cw, ch: ch });
}
function drawCrests(t, ix, iy) {
  if (!bg.ter || QL > 2 || !(MAP.river || MAP.deep)) return; const A = crests(), T = bg.ter, W = bg.width, H = bg.height, rift = !!MAP.river, s = st.calm ? 0 : Math.floor(t * 0.07), dx = rift ? s : 0, dy = s, GX = 14, GY = 10;
  const wet = function (x, y) { return x >= 0 && y >= 0 && x < W && y < H && (T[y * W + x] & 15) === TE.DEEP; };
  for (let cy = Math.floor((iy - dy - 8) / GY); cy <= Math.floor((iy + wv.height - dy) / GY); cy++) { let a = Math.floor((ix - dx - 12) / GX), b = Math.floor((ix + wv.width - dx) / GX);
    if (rift) { const y = cy * GY + dy; a = Math.max(a, Math.floor((y - 80 - dx) / GX)); b = Math.min(b, Math.ceil((y + 80 - dx) / GX)); } else { const r = MAP.RX / 2; a = Math.max(a, Math.floor((r - 60) / GX)); b = Math.min(b, Math.ceil((r + 60) / GX)); }
    for (let cx = a; cx <= b; cx++) { const h = gHash(cx, cy, 51); if (h > 0.62) continue; const k = Math.floor(h / 0.62 * A.C.length), c = A.C[k], x = cx * GX + dx + Math.floor(gHash(cx, cy, 52) * 8), y = cy * GY + dy + Math.floor(gHash(cx, cy, 53) * 6), my = y + (c.h >> 1); if (!wet(x, my) || !wet(x + c.w, my) || !wet(x + (c.w >> 1), y + c.h)) continue;
      const e = (T[my * W + x + (c.w >> 1)] >> 4) * 2, n = (e < 5 ? 9 : e < 12 ? 8 : e < 21 ? 7 : 6) - (rift ? 0 : e > 12 ? 3 : 2), f = (Math.floor(t / 14 + gHash(cx, cy, 54) * 4)) & 3; ctx.drawImage(A.cv, (k * 4 + f) * A.cw, n * A.ch, A.cw, A.ch, x * 2, y * 2, A.cw * 2, A.ch * 2); } }
}
