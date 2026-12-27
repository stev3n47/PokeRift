'use strict';
// ===== The Rift's weather, on the map (v152) =====
// A spell of weather changes the match for a minute, so it should be plain to see and to feel. It comes in over the ten
// seconds it is announced, is at its height, and goes. All of it belongs to the ground, not to the screen: a drop lands on
// a spot and splashes there, a bank of fog stays where it is as the view slides past. It drives what is already alive too:
// the hour's light (js/life.js), the lamps, the wind in the trees and the grass, the river's rings, the sound.
//   rain: slanting drops that splash where they land, puddles that fill on the paths, ripple, and splash underfoot, dim
//     blue light with the lamps lit, and thunder a way off now and then. The puddles dry slowly once it is over.
//   sun: broad beams through warm air, gold dust, glints on the leaves and the water.
//   sand: banks of dust rolling past with streaks in them, everything leaning downwind, tumbleweed bowling by.
//   fog: banks lying over the ground that part round whoever walks through and close behind them.
// (To v151 it was one flat tint over the view, with ninety dots of rain or eighty of sand stuck to the screen.)
// Drawing only: nothing here is seen by the match. Where a thing falls is worked out from the tick, so it is the same on
// every drawing of it and the pause holds it still.
const WXK = { lead: 300, fade: 90, wet: 480, dry: 1500, fall: 14, drop: 32, bolt: 840, wake: 100, tw: 384, th: 192 }; // ticks: it gathers before it starts, comes and goes, puddles fill and dry, a drop falls, falls again, between thunderclaps, how long fog stays parted; the banks' picture
const WXC = { // the light it is seen by (multiplied), how dark that is for the lamps, and how hard the wind blows
  rain: { c: [158, 178, 214], dark: 0.62, wind: 0.7 }, sun: { c: [255, 246, 216], dark: 0, wind: 0 }, sand: { c: [255, 236, 200], dark: 0.3, wind: 1.7 }, fog: { c: [218, 228, 244], dark: 0.42, wind: 0 } };
const WX = { S: null, k: '', a: 0, t: 0, wet: 0, wind: 0, dark: 0, clap: -1, wake: [], gaps: [] };
let TODL = 0; // how dark it is, by the hour or the weather: what the lamps and lights go by
function wxH(i, c) { let n = Math.imul(i + 1, 0x9e3779b1) ^ Math.imul(c + 7, 0x85ebca6b); n = Math.imul(n ^ n >>> 15, 0xc2b2ae35); n = Math.imul(n ^ n >>> 13, 0x27d4eb2f); return ((n ^ n >>> 16) >>> 0) / 4294967296; }
function wxMod(a, n) { return ((a % n) + n) % n; }
// Once a frame, first thing (js/life.js todFrame): what weather there is and how much of it, 0 to 1.
function wxFrame() {
  const t = S.t, E = S.event, k = E && WXC[E.k] ? E.k : ''; if (WX.S !== S) { WX.S = S; WX.a = WX.wet = WX.wind = 0; WX.k = ''; WX.t = t; WX.clap = -1; WX.wake.length = 0; }
  const dt = Math.max(0, t - WX.t); WX.t = t; if (k) WX.k = k; WX.new = dt > 0;
  WX.a = !k ? 0 : E.on ? clamp(Math.min(0.35 + 0.65 * (t - E.at) / WXK.fade, (E.until - t) / WXK.fade), 0, 1) : clamp((t - E.at + WXK.lead) / WXK.lead, 0, 1) * 0.35;
  WX.wet = clamp(WX.wet + (k === 'rain' ? dt * WX.a / WXK.wet : -dt / WXK.dry), 0, 1);
  const C = WXC[WX.k]; WX.wind = C ? C.wind * WX.a : 0; WX.dark = C ? C.dark * WX.a : 0; TODL = Math.max(TODK, WX.dark); if (k && k !== 'sun' && k !== 'rain') wxTile();
}
// The weather's own light, in 24 steps so the hour's wash isn't painted afresh every frame while it comes and goes.
function wxTint(c, part) { const C = WXC[WX.k]; if (!C || WX.a <= 0) return c; const a = Math.round(WX.a * 24) / 24 * part; return [0, 1, 2].map(function (i) { return Math.round(c[i] * (255 - (255 - C.c[i]) * a) / 255); }); }
function wxDry() { return WX.a > 0.2 && WX.k !== 'sun' ? 0 : 1; } // out come the butterflies and the birds
function wxRays() { return WX.k === 'sun' ? 1 + WX.a * 0.2 : 1 - WX.a; } // the light through the trees

// ----- banks of dust and fog -----
// (v157; until then a noise dithered into the picture, which greyed everything and gave the eye nothing to hold on to.) Each
// is a low heap of rounded lobes with a body: a bright crest where the light from the upper left strikes it, two flat tones
// under that, its foot torn into streaks. One picture of them repeats over the ground, under everyone, so whoever stands in
// it stands out of it. Made a few rows a frame while the weather is on its way.
const WXR = { fog: [['#ffffff', 255], ['#eef5fc', 226], ['#cfdef0', 196], ['#9fb8d8', 164]], sand: [['#fffae8', 255], ['#f8e6bf', 222], ['#e6c992', 190], ['#c6a06a', 158]] }; // crest, lit, body, shade: colour and how solid
const WXT = { cv: {}, row: 0, L: null, im: null };
// The lobes of a bank len to each side and th high about (cx, cy): [x, y, half-width, half-height]
function wxHeap(L, cx, cy, len, th, seed) { for (let x = -len, i = 0; x <= len; x += 8 + Math.floor(wxH(i, seed) * 5), i++) { const e = Math.pow(1 - x * x / (len * len + 60), 0.7) || 0, r = th * e * (0.72 + 0.5 * wxH(i, seed + 1)); if (r > 2.5) L.push([cx + x, cy - r * 0.35 + Math.floor(wxH(i, seed + 2) * 5) - 2, r * 1.25, r * 0.8]); } return L; }
// Which tone lies at (x, y), 0 to 3, or -1 for none. w and h: the picture repeats this often (0: it doesn't).
function wxTone(L, x, y, w, h) {
  let z = -1, z2 = -1, nx = 0, ny = 0; for (let i = 0; i < L.length; i++) { const l = L[i]; let dx = x - l[0], dy = y - l[1]; if (w) { dx = wxMod(dx + w / 2, w) - w / 2; dy = wxMod(dy + h / 2, h) - h / 2; } dx /= l[2]; dy /= l[3]; const q = dx * dx + dy * dy; if (q >= 1) continue; const v = l[3] * Math.sqrt(1 - q) + l[1] % 7 * 0.12; if (v > z) { z2 = z; z = v; nx = dx; ny = dy; } else if (v > z2) z2 = v; }
  if (z < 0) return -1; if (ny > 0.05) { const X = w ? wxMod(x + Math.floor(wxH(y, 61) * 40), w) : x + 200 + Math.floor(wxH(y, 61) * 40); if (wxH(X >> 3, 700 + (y >> 1)) < (ny - 0.05) * 1.15) return -1; } // its foot, in streaks
  const v = -nx * 0.5 - ny * 0.86; return v > 0.7 ? 0 : v > 0.08 && z - z2 > 0.35 ? 1 : v > -0.5 ? 2 : 3;
}
function wxHex(s) { const n = parseInt(s.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }
function wxTile() {
  const w = WXK.tw, h = WXK.th; if (WXT.row > h) return true; if (!WXT.L) { WXT.L = []; const nx = 5, ny = 7; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const n = j * nx + i; wxHeap(WXT.L, (i + (j & 1) * 0.5 + (wxH(n, 31) - 0.5) * 0.5) * w / nx, (j + 0.5 + (wxH(n, 32) - 0.5) * 0.5) * h / ny, 22 + wxH(n, 33) * 34, 10 + wxH(n, 34) * 8, 100 + n * 5); } WXT.im = {}; }
  const K = ['fog', 'sand'].map(function (k) { if (!WXT.im[k]) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); WXT.im[k] = { c: c, g: g, im: g.createImageData(w, h), C: WXR[k].map(function (q) { return wxHex(q[0]).concat(q[1]); }) }; } return WXT.im[k]; });
  for (let k = 0; k < 4 && WXT.row < h; k++, WXT.row++) { const y = WXT.row, R = WXT.L.filter(function (l) { return Math.abs(wxMod(y - l[1] + h / 2, h) - h / 2) < l[3]; }); for (let x = 0; x < w; x++) { const v = wxTone(R, x, y, w, h); if (v < 0) continue; const o = (y * w + x) * 4; K.forEach(function (q) { const C = q.C[v], D = q.im.data; D[o] = C[0]; D[o + 1] = C[1]; D[o + 2] = C[2]; D[o + 3] = C[3]; }); } } if (WXT.row < h) return false;
  ['fog', 'sand'].forEach(function (k) { const q = WXT.im[k]; q.g.putImageData(q.im, 0, 0); WXT.cv[k] = q.c; }); WXT.row = h + 1; WXT.L = WXT.im = null; return true;
}
function wxLay(g, cv, ox, oy, W, H) { ox = wxMod(Math.floor(ox), cv.width); oy = wxMod(Math.floor(oy), cv.height); for (let y = -oy; y < H; y += cv.height) for (let x = -ox; x < W; x += cv.width) g.drawImage(cv, x, y); }

// ----- puddles -----
// Where they gather on a map: on the paths and paving, now and then on the grass, one at most in each 120-unit square.
let WXP = { m: null, b: null, L: [] };
function wxSpots(M) {
  const L = [], G = 120; for (let j = 0; j * G < M.H; j++) for (let i = 0; i * G < M.W; i++) { const c = j * 97 + i; for (let k = 0; k < 5; k++) { const x = (i + 0.1 + 0.8 * wxH(c, k)) * G, y = (j + 0.1 + 0.8 * wxH(c, k + 20)) * G, r = 6 + Math.floor(wxH(c, k + 40) * 9), T = terAt(x, y);
    if (T !== TE.DIRT && T !== TE.PAVE && T !== TE.YARD && !(T === TE.LAWN && wxH(c, k + 60) < 0.12)) continue; if (terAt(x - r * 2, y) !== T || terAt(x + r * 2, y) !== T || terAt(x, y - r) !== T || terAt(x, y + r) !== T || blockedAt(M, x, y)) continue;
    L.push({ x: Math.round(x / 2), y: Math.round(y / 2), r: r, h: c, n: -1, rows: null }); break; } } return L;
}
function wxShape(p, r) { // its rows at half-width r: three ovals run together
  if (p.n === r) return p.rows; p.n = r; const B = [[0, 0, r]], R = p.rows = []; for (let i = 0; i < 2; i++) { const s = r * (0.45 + 0.3 * wxH(p.h, 80 + i)); B.push([(i ? 1 : -1) * r * 0.62, (wxH(p.h, 90 + i) - 0.5) * r * 0.5, s]); }
  for (let y = -Math.ceil(r * 0.6); y <= Math.ceil(r * 0.6); y++) { let a = 99, b = -99; B.forEach(function (o) { const q = (y - o[1]) / (o[2] * 0.42); if (q * q >= 1) return; const w = o[2] * Math.pow(1 - q * q, 0.38); a = Math.min(a, Math.round(o[0] - w)); b = Math.max(b, Math.round(o[0] + w)); }); if (b >= a) R.push(y, a, b); } return R;
}
function wxPuddles(t) {
  if (WX.wet <= 0.02 || QL > 2) return; if (WXP.m !== MAP || WXP.b !== bg) WXP = { m: MAP, b: bg, L: bg && bg.ter ? wxSpots(MAP) : [] }; const F = [], rain = WX.k === 'rain' ? WX.a : 0;
  for (let i = 0; i < WXP.L.length; i++) { const p = WXP.L[i]; if (!seen(p.x * 2, p.y * 2, 40) || fogged(p.x * 2, p.y * 2)) continue; const r = Math.round(p.r * clamp(WX.wet * 1.7 - wxH(p.h, 3) * 0.7, 0, 1)); if (r < 3) continue; const R = wxShape(p, r), n = R.length; F.push(p, r);
    for (let k = 0; k < n; k += 3) { const y = p.y + R[k], x = p.x + R[k + 1], w = R[k + 2] - R[k + 1] + 1, top = k === 0; ctx.globalAlpha = 0.5; pxBox(ctx, x - 1, y, w + 2, 1, '#3b3a38'); ctx.globalAlpha = 0.9; pxBox(ctx, x, y, w, 1, top ? '#565f66' : k > n * 0.6 ? '#a3bccb' : '#8399a8'); } // a dark wet edge, the bank's shade at the top, the sky in the rest
    const g = (t >> 4) + p.h; ctx.globalAlpha = 0.9; if (n > 6) { pxBox(ctx, p.x - (r >> 1) + g % 3, p.y - 1, Math.max(2, r >> 1), 1, '#d3e6f0'); if (n > 12) pxBox(ctx, p.x + 1 - g % 2, p.y + 2, Math.max(2, r >> 2), 1, '#f0f8ff'); }
    if (rain > 0.1) for (let q = 0; q < 2; q++) { const T = t + p.h * 5 + q * 17, c = Math.floor(T / 34), e = T % 34; if (e > 15) continue; ctx.globalAlpha = e < 8 ? 0.9 : 0.5; ctx.fillStyle = '#eaf5ff'; pxRing(ctx, (p.x + Math.round((wxH(p.h + q, c) - 0.5) * r)) * 2, (p.y + Math.round((wxH(p.h + q, c + 50) - 0.5) * r * 0.4)) * 2, 1 + (e >> 2), e > 7 ? 1 : 0); } }
  ctx.globalAlpha = 1; if (paused || !WX.new || !F.length) return;
  for (let i = 0; i < S.units.length; i++) { const u = S.units[i]; if (u.dead || u.air || !u.moving || isStruct(u) || (t + u.id * 5) % 7 || !seen(u.x, u.y, 0) || hidden(S, S.human.team, u)) continue;
    for (let k = 0; k < F.length; k += 2) { const p = F[k], dx = (u.x / 2 - p.x) / (F[k + 1] + 2), dy = (u.y / 2 - p.y) / (F[k + 1] * 0.5 + 2); if (dx * dx + dy * dy > 1) continue; emit('water', u.x, u.y, 2, 5, { spd: 1.6, up: 1.9, life: 15, s: 3, c: '#dcefff' }); vfxPush({ k: 'ripple', x: u.x, y: u.y + 2, r: 13, life: 12, max: 12 }); break; } } // splashed through
}

// ----- on the ground, under everyone -----
function wxCount(q) { return Math.floor(wv.width * wv.height / q * WX.a * (st.calm ? 0.45 : 1) * (QL > 1 ? 0.35 : QL > 0 ? 0.6 : 1)); }
function wxGround(t, ix, iy) {
  wxPuddles(t); const k = WX.k; if (WX.a <= 0.02) return;
  if (k === 'rain') { const W = wv.width + 48, H = wv.height + 48, n = wxCount(300); ctx.fillStyle = '#eaf5ff'; // where a drop has just landed it jumps up again
    for (let i = 0; i < n; i++) { const T = t + i * 11, c = Math.floor(T / WXK.drop), e = T % WXK.drop - WXK.fall; if (e < 0 || e > 8) continue; const X = ix - 24 + wxMod(Math.floor(wxH(i, c) * W) - ix, W), Y = iy - 24 + wxMod(Math.floor(wxH(i, c + 999) * H) - iy, H), T0 = terAt(X * 2, Y * 2); if (T0 === TE.DEEP || T0 === TE.SHAL) continue; // (the river has its own rings)
      ctx.globalAlpha = e < 5 ? 0.85 : 0.5; if (e < 2) ctx.fillRect((X - 1) * 2, Y * 2, 6, 2); else { const s = e < 5 ? 2 : 3, u = e < 4 ? 2 : e < 7 ? 3 : 1; ctx.fillRect((X - s) * 2, (Y - u) * 2, 2, 2); ctx.fillRect((X + s) * 2, (Y - u) * 2, 2, 2); if (e < 5) ctx.fillRect(X * 2, (Y - u - 2) * 2, 2, 2); } } ctx.globalAlpha = 1; }
  else if ((k === 'sand' || k === 'fog') && WXT.cv[k]) wxLow(k, t, ix, iy);
  if (k === 'sand' && !st.calm && QL < 2 && WX.a > 0.3) for (let i = 0; i < 2; i++) wxWeed(i, t, ix, iy);
}
// Tumbleweed: a ball of dry sticks bowling downwind in long hops, its shadow under it.
const WXW = [];
function wxBall(f) {
  if (WXW[f]) return WXW[f]; const c = document.createElement('canvas'), R = 8, g = c.getContext('2d'); c.width = c.height = R * 2 + 1;
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const d = hyp(x, y); if (d > R + 0.3) continue; const a = Math.atan2(y, x) + f * 0.785, s = Math.sin(a * 5 + d * 1.1) + Math.sin(d * 1.9 - a * 3), rim = d > R - 0.9, lit = x + y < -2; if (rim && s < -0.9) continue;
    g.fillStyle = rim ? '#3f2812' : s > 0.75 ? (lit ? '#f3d391' : '#c99a55') : s > -0.3 ? (lit ? '#b98545' : '#8a5f2d') : '#553718'; g.fillRect(x + R, y + R, 1, 1); } return (WXW[f] = c);
}
function wxWeed(i, t, ix, iy) { // round and round the view, crossing it, and only ever moved while out of sight
  const W = wv.width + 140 + i * 90, H = Math.max(60, wv.height + 40), T = t + i * 170, X = ix - 60 + wxMod(Math.floor(wxH(i, 1) * W + T * 1.7) - ix, W), Y = iy - 20 + wxMod(Math.floor(wxH(i, 2) * H + T * 0.12) - iy, H), p = T * 0.055, z = Math.round(Math.abs(Math.sin(p)) * 13 * (0.45 + 0.55 * wxH(i, Math.floor(p / Math.PI) + 40))), im = wxBall((T >> 2) & 7);
  ctx.globalAlpha = 0.35; ctx.fillStyle = '#1c1408'; pxOval(ctx, X * 2, (Y + 8) * 2, 8 - (z >> 2), 2); ctx.globalAlpha = 1; ctx.drawImage(im, (X - 8) * 2, (Y - 8 - z) * 2, 34, 34); if (!paused && z < 2 && WX.new && t % 3 === 0) emit('dust', X * 2, (Y + 8) * 2, 1, 2, { spd: 1, up: 0.6, life: 16, s: 4 });
}

// ----- in the air, over everyone -----
let WXV = null, WXO = {}; // the low banks' own canvas; the rounds they are parted by
function wxHole(r, col) { // a gap r wide to each side: rounded bites, not a compass circle. In white it is the crest that curls round it
  const id = r + (col || ''); if (WXO[id]) return WXO[id]; const c = document.createElement('canvas'), g = c.getContext('2d'), H = Math.ceil(r * 0.72); c.width = r * 2; c.height = H * 2; g.fillStyle = col || '#000'; for (let y = 0; y < H * 2; y++) for (let x = 0; x < r * 2; x++) { const dx = (x + 0.5 - r) / r, dy = (y + 0.5 - H) / H, a = Math.atan2(dy, dx); if (hyp(dx, dy) < 0.86 + 0.13 * Math.abs(Math.sin(a * 3.5 + r))) g.fillRect(x, y, 1, 1); } return (WXO[id] = c);
}
// The banks low on the ground, under everyone: fog lies nearly still and parts round whoever walks, sand goes by.
function wxLow(k, t, ix, iy) {
  const W = wv.width, H = wv.height, H0 = S.human, a = WX.a; if (k === 'sand') { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 0.55 * a; wxLay(ctx, WXT.cv.sand, ix - t * 1.7, iy - t * 0.22, W, H); ctx.globalAlpha = 1; ctx.setTransform(0.5, 0, 0, 0.5, -ix, -iy); return; }
  if (!WXV) { WXV = document.createElement('canvas'); WXV.g = WXV.getContext('2d'); } const c = WXV, g = c.g; if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, W, H); wxLay(g, WXT.cv.fog, ix - t * 0.11, iy - t * 0.02, W, H);
  const Q = WX.gaps, w = WX.wake; Q.length = 0; for (let i = 0; i < S.units.length; i++) { const u = S.units[i]; if (u.dead || isStruct(u) || !seen(u.x, u.y, 160) || (u.team !== H0.team && (fogged(u.x, u.y) || hidden(S, H0.team, u)))) continue; Q.push(u.x, u.y, u === H0 ? 34 : u.k === 'mon' ? 24 : 15); if (WX.new && !paused && u.moving && u.k !== 'min' && (t + u.id * 3) % 9 === 0) w.push(u.x, u.y, t); }
  const n = Q.length; while (w.length && (t - w[2] > WXK.wake || w.length > 150 || w[2] > t)) w.splice(0, 3); for (let i = 0; i < w.length; i += 3) { const q = 1 - (t - w[i + 2]) / WXK.wake; Q.push(w[i], w[i + 1], q > 0.75 ? 22 : q > 0.5 ? 18 : q > 0.25 ? 13 : 8); } // where someone has just walked it is slow to close
  wxPart(g, Q, ix, iy, 3, function (r) { return r; }); Q.length = n; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 0.86 * a; ctx.drawImage(c, 0, 0); ctx.globalAlpha = 1; ctx.setTransform(0.5, 0, 0, 0.5, -ix, -iy);
}
// Gaps in what is on g round everyone in Q ([x, y, how wide, ...]), a bright crest curling round each, rim pixels wide
function wxPart(g, Q, ix, iy, rim, size) {
  const put = function (q, r, col) { const im = wxHole(r, col); g.drawImage(im, Math.round(Q[q] / 2 - ix - r), Math.round(Q[q + 1] / 2 - iy - im.height / 2)); };
  g.globalCompositeOperation = 'source-atop'; for (let q = 0; q < Q.length; q += 3) put(q, size(Q[q + 2]) + rim, '#ffffff'); g.globalCompositeOperation = 'destination-out'; for (let q = 0; q < Q.length; q += 3) put(q, size(Q[q + 2])); g.globalCompositeOperation = 'source-over';
}
function drawWeather(t, ix, iy) {
  const k = WX.k, a = WX.a; if (a <= 0.01) return; const W = wv.width, H = wv.height; ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (k === 'rain') wxRain(t, ix, iy, W, H, a); else if (k === 'sun') wxSun(t, ix, iy, W, H, a); else if (k === 'sand') wxSand(t, ix, iy, W, H, a); else if (k === 'fog') wxFog(t, ix, iy, W, H, a);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.setTransform(0.5, 0, 0, 0.5, -ix, -iy);
}
function wxRain(t, ix, iy, W, H, a) {
  const TW = W + 48, TH = H + 48, n = wxCount(300), y0 = iy - 24, x0 = ix - 24;
  for (let L = 0; L < 2; L++) { ctx.fillStyle = L ? '#f2f8ff' : '#a7c4e8'; ctx.globalAlpha = L ? 0.85 : 0.6; // the far ones, then the near
    for (let i = L ? 0 : 1; i < n; i += L ? 3 : 1) { if (!L && i % 3 === 0) continue; const T = t + i * 11, c = Math.floor(T / WXK.drop), e = T % WXK.drop; if (e >= WXK.fall) continue; const X = x0 + wxMod(Math.floor(wxH(i, c) * TW) - ix, TW) - ix, Y = y0 + wxMod(Math.floor(wxH(i, c + 999) * TH) - iy, TH) - iy, z = Math.round((WXK.fall - e) * (L ? 13 : 10)), len = L ? 3 : 2;
      for (let j = 0; j < len; j++) ctx.fillRect(Math.round(X - (z + j * 4) * 0.25), Y - z - j * 4 - 3, 1, 4); } }
  if (st.calm || kyStill.matches || a < 0.8) return; // a storm a way off: one soft light over everything, and its rumble a while after
  const c = Math.floor(t / WXK.bolt), e = t - c * WXK.bolt - 120 - Math.floor(wxH(c, 1) * 400); if (e >= 0 && e < 24) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.2 * (1 - Math.floor(e / 4) / 6); ctx.fillStyle = '#b8ccff'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; }
  if (e >= 50 && e < 80 && WX.clap !== c && !paused) { WX.clap = c; if (typeof ambVoice === 'function' && AC && AC.state === 'running' && st.snd && st.world !== false) ambVoice(thunder, 1); }
}
function thunder() { nz(2.6, 0.2, 'lowpass', 210, 60, 0.7); nz(1.1, 0.12, 'lowpass', 420, 110, 0.8, 0.12); nz(1.5, 0.09, 'lowpass', 160, 70, 0.9, 0.9); tn(52, 34, 1.8, 'sine', 0.12); }
function wxBeam(w) { return raySpr('s' + w + '|', w + 122, 240, 2, function (x, y) { const x0 = y * 0.5, d = x - x0; if (d < 0 || d >= w) return 0; return Math.min(1, Math.min(d, w - d) / (w * 0.3)) * Math.min(1, y / 40, (240 - y) / 70); }); }
function wxSun(t, ix, iy, W, H, a) {
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.07 * a; ctx.fillStyle = '#ffd27a'; ctx.fillRect(0, 0, W, H);
  if (QL < 2) { const G = 132, px = ix * 0.85 - t * 0.04, i0 = Math.floor((px - 160) / G), i1 = Math.floor((px + W) / G), J = H > 250 ? 2 : 1; for (let j = 0; j < J; j++) for (let i = i0; i <= i1; i++) { const q = i * 2 + j; if (J === 1 && wxH(q, 5) < 0.12) continue; const b = st.calm ? 0.6 : 0.5 + 0.5 * Math.sin(t * 0.009 + wxH(q, 1) * 6.3), im = wxBeam([14, 26, 40][Math.floor(wxH(q, 2) * 3)]); ctx.globalAlpha = (0.07 + 0.15 * b) * a; ctx.drawImage(im, Math.round(i * G + wxH(q, 3) * 90 - px), Math.round((J > 1 ? -60 : -44) + wxH(q, 4) * 40 + j * (H - 120) * 0.6)); } }
  const n = wxCount(2400), TW = W + 20, TH = H + 20; // gold dust going up, and glints
  for (let i = 0; i < n; i++) { const T = t + i * 37, c = Math.floor(T / 200), e = T % 200, X = wxMod(Math.floor(wxH(i, c) * TW + Math.sin(e * 0.05 + i) * 4) - ix, TW) - 10, Y = wxMod(Math.floor(wxH(i, c + 9) * TH) - iy, TH) - 10 - Math.round(e * 0.12); ctx.globalAlpha = pxA(Math.min(1, e / 40, (200 - e) / 40) * 0.8 * a); ctx.fillStyle = i % 4 ? '#ffe08a' : '#fff6d0'; ctx.fillRect(X, Y, 1, 1); }
  ctx.fillStyle = '#fff8d8'; for (let i = 0; i < n >> 1; i++) { const T = t + i * 53, c = Math.floor(T / 90), e = T % 90; if (e > 19) continue; const X = wxMod(Math.floor(wxH(i, c + 70) * TW) - ix, TW) - 10, Y = wxMod(Math.floor(wxH(i, c + 80) * TH) - iy, TH) - 10, r = e < 5 ? 0 : e < 9 ? 1 : e < 13 ? 2 : e < 16 ? 1 : 0; ctx.globalAlpha = 0.9 * a; ctx.fillRect(X - r, Y, r * 2 + 1, 1); if (r) ctx.fillRect(X, Y - r, 1, r * 2 + 1); }
}
function wxSand(t, ix, iy, W, H, a) {
  const cv = WXT.cv.sand; ctx.globalAlpha = 0.05 * a; ctx.fillStyle = '#e6c488'; ctx.fillRect(0, 0, W, H); // little of it: until v168 the storm lay over everyone so thick that a blue Pokémon went grey-brown
  if (cv && QL < 2) { ctx.globalAlpha = 0.1 * a; wxLay(ctx, cv, ix * 1.2 - t * 3.3 + 90, iy * 1.2 + 64 - t * 0.35, W, H); }
  const n = wxCount(620), TW = W + 40, TH = H + 20; for (let L = 0; L < 2; L++) { ctx.fillStyle = L ? '#fff3cf' : '#e7bf7c'; ctx.globalAlpha = (L ? 0.85 : 0.7) * Math.min(1, a * 1.5); const v = L ? 7.5 : 4.5; for (let i = L; i < n; i += L ? 3 : 2) { const X = wxMod(Math.floor(wxH(i, 1) * TW + t * v * (0.85 + 0.3 * wxH(i, 3))) - ix, TW) - 20, Y = wxMod(Math.floor(wxH(i, 2) * TH + Math.sin(t * 0.05 + i) * 3 + t * v * 0.07) - iy, TH) - 10; ctx.fillRect(X, Y, L ? 9 : 4, 1); if (L) ctx.fillRect(X - 5, Y - 1, 5, 1); } }
}
// A few banks higher up drift over the trees, and give everyone you can see a wide berth.
function wxFog(t, ix, iy, W, H, a) {
  const cv = WXT.cv.fog; if (!cv || QL > 0 || !WXV) return; const c = WXV, g = c.g; g.clearRect(0, 0, W, H); wxLay(g, cv, ix * 1.12 + 170 - t * 0.26, iy * 1.12 + 88 - t * 0.03, W, H); wxPart(g, WX.gaps, ix, iy, 2, function (r) { return r === 34 ? 74 : r === 24 ? 46 : 26; }); ctx.globalAlpha = 0.18 * a; ctx.drawImage(c, 0, 0);
}
if (typeof module !== 'undefined') module.exports = { WXK: WXK, WXC: WXC, wxH: wxH, wxMod: wxMod };
