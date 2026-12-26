'use strict';
// ===== The light in the Stadium's dais (v150) =====
// The hill's reach was a see-through disc laid on the grass. It is a stone dais now (js/arena.js DAIS), and who holds it shows in
// the stone: light runs out from the star in its middle, along the spokes and round the rim, in the holder's colour. Every
// point sends a pulse the same way. With both teams on it their colours push at each other across it and spark where they
// meet. With nobody on it the stone is dark but for a slow pale ripple. In a duel it is lit for whoever leads. Drawing only: it reads the match
// and changes nothing in it. Whole art pixels, in five steps of each colour, no blur.
const DAISK = { fill: 3.2, wave: 2.6, wide: 12, half: 95 }; // how fast the light runs out, and a point's pulse, in art pixels a tick; the pulse's width; half the picture's side
let DSL = null, DSCD = null, DSP = null; // the light: its canvas and what it last showed, in the match and on a card; the pixels it can reach and its colours
// Every pixel the light reaches: where it is (i), how far from the middle (r) and across (x), a number of its own (n) and how
// strongly it is lit (k): 3 a channel's floor or the star's lit side, 2 in the shade of a channel's near edge or the star's
// other side, 1 the stone beside them.
function daisReach() {
  const H = DAISK.half, W = H * 2, K = new Uint8Array(W * W), top = function (x, y) { return daisTop(x + 0.5 - H, y + 0.5 - H); }; let n = 0;
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const k = top(x, y); K[y * W + x] = k === 3 || (k === 2 && top(x, y - 1) > 1 && top(x - 1, y) > 1) ? 3 : k === 2 || k === 4 ? 2 : 0; }
  const at = []; for (let y = 1; y < W - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (K[i] || K[i - 1] > 1 || K[i + 1] > 1 || K[i - W] > 1 || K[i + W] > 1) at.push(i); }
  n = at.length; const O = { i: Int32Array.from(at), x: new Float32Array(n), r: new Uint8Array(n), n: new Float32Array(n), k: new Uint8Array(n) };
  at.forEach(function (i, j) { const x = i % W, y = (i - x) / W; O.x[j] = x + 0.5 - H; O.r[j] = Math.hypot(x + 0.5 - H, y + 0.5 - H); O.n[j] = gHash(x >> 1, y >> 1, 47); O.k[j] = K[i] || 1; }); return O;
}
// Whose it is: 0 or 1 a team's, 2 fought over, -1 nobody's.
function daisWho() { const s = S.score; return S.hill ? S.hill.own : S.mode === 'duel' && s && s[0] !== s[1] ? (s[0] > s[1] ? 0 : 1) : -1; }
// How bright a pixel at r is, 0 to 4, t ticks in: since the light set out from the middle (at), and since the last point (hit).
function daisGlow(r, at, hit) { if (r > at * DAISK.fill) return -1; const w = hit * DAISK.wave - r, f = at * DAISK.fill - r; return Math.max(f < 5 ? 4 : 2, w >= 0 && w < DAISK.wide ? (w < DAISK.wide / 3 ? 4 : 3) : 2); }
function daisMake() {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = DAISK.half * 2; const im = g.createImageData(c.width, c.height);
  if (!DSP) { const I = GRD.R.ink, five = function (R, q) { return q.map(function (n) { return R[n]; }); }, gold = GRD.rp(['#7a4a12', '#a86a16', '#d6951e', '#f3c544', '#ffe486', '#fff8d4']), pale = GRD.rp(['#6f7580', '#868b94', '#a5a9ab', '#c4c6c2', '#e2e0d4', '#f7f4ec']);
    DSP = { P: daisReach(), C: [five(I[0], [3, 5, 6, 8, 10]), five(I[1], [3, 5, 6, 8, 10]), five(gold, [2, 5, 7, 9, 10]), five(pale, [1, 2, 4, 7, 10])] }; }
  return { c: c, g: g, im: im, d: new Uint32Array(im.data.buffer), glow: new Int8Array(96), s1: new Float32Array(96), s2: new Int8Array(96), S: null };
}
// Paint L with whose the light is (own) and was, how long ago that changed (at) and the last point fell (hit), in ticks; t:
// the time, for what moves by itself; lean: how far over the middle blue has pushed red, in art pixels; still: nothing moves.
function daisPaint(L, own, was, at, hit, t, lean, still) {
  const D = L.d, P = DSP.P, C = DSP.C, G = L.glow, s1 = L.s1, s2 = L.s2, rip = still ? -99 : t * 0.7 % 260; if (still) at = hit = 999;
  for (let r = 0; r < 96; r++) { G[r] = daisGlow(r, at, hit); s1[r] = still ? 0 : Math.sin(r * 0.22 + t * 0.19) * 9 + Math.sin(r * 0.61 - t * 0.33) * 4; s2[r] = r <= rip && r > rip - 14 ? (r > rip - 5 ? 2 : 1) : -1; }
  for (let j = 0, m = P.i.length; j < m; j++) { const i = P.i[j], r = P.r[j], k = P.k[j]; let g = G[r], o = own, c = o; if (g < 0) { o = c = was; g = 1; } // what it was, going out ahead of the new light
    if (o < 0) { g = s2[r]; if (g < 0 || k === 1) { D[i] = 0; continue; } c = 3; } // the bare stone, and a ripple over it now and then
    else if (o === 2) { const e = P.x[j] - lean - s1[r], a = Math.abs(e); c = e < 0 ? 0 : 1; g = 2; if (!still) { const f = (P.n[j] * 97 + t * 0.21) % 1; if (a < 5) { c = 2; g = f < 0.5 ? 4 : 2; } else if (a < 16 && f < 0.3) g = 4; else if (f < 0.12) g = 3; } }
    if (k === 1) D[i] = (C[c][g] & 0xffffff) | (g > 2 ? 0x78000000 : 0x48000000); else D[i] = C[c][k === 2 && g ? g - 1 : g]; }
  L.g.putImageData(L.im, 0, 0); return L;
}
// The match's, painted anew every other tick.
function daisLight() {
  const own = daisWho(), sum = S.score ? S.score[0] + S.score[1] : 0, L = DSL || (DSL = daisMake()), n = S.hill && S.hill.n || [0, 0], t = S.t >> 1;
  if (L.S !== S) { L.S = S; L.own = own; L.was = -1; L.at = own < 0 ? -999 : S.t; L.sum = sum; L.hit = -999; L.t = -1; }
  if (own !== L.own) { L.was = L.own; L.own = own; L.at = S.t; } if (sum !== L.sum) { L.sum = sum; L.hit = S.t; }
  if (L.t === t) return L; L.t = t; return daisPaint(L, own, L.was, S.t - L.at, S.t - L.hit, t, clamp(n[0] - n[1], -2, 2) * 12, st.calm);
}
// The same on the first match's card and How to play (js/lesson.js), laid over a piece of the Stadium's picture whose left top is at x0, y0.
function daisCard(g, x0, y0, own, hit, t) { const L = DSCD || (DSCD = daisMake()); daisPaint(L, own, own, 999, hit, t >> 1, 0, st.calm); g.drawImage(L.c, 370 - DAISK.half - x0, 250 - DAISK.half - y0); }
// On the ground, under everyone: a faint wash of the holder's colour over the whole of it, then the light in the stone.
function drawDais() {
  if (MAP.id !== 'arena' || !bg || !bg.ter) return; const x = S.hill ? S.hill.x : MAP.W / 2, y = S.hill ? S.hill.y : MAP.LY, R = DAIS.r; if (!seen(x, y, R * 2)) return;
  const L = daisLight(), o = L.own, H = DAISK.half; if (o >= 0) { ctx.fillStyle = o === 2 ? '#ffd23f' : TEAMC[o]; ctx.globalAlpha = o === 2 ? 0.07 : 0.1; pxOval(ctx, x, y, Math.min(R, st.calm ? R : Math.round((S.t - L.at) * DAISK.fill)), Math.min(R, st.calm ? R : Math.round((S.t - L.at) * DAISK.fill))); ctx.globalAlpha = 1; }
  ctx.drawImage(L.c, x - H * 2, y - H * 2, H * 4, H * 4);
  if (o < 0 || paused) return; const hit = S.t - L.hit, k = hit < 40 ? 1 - hit / 40 : 0; light(x, y, R * 2.3, o === 2 ? [255, 210, 90] : TEAMRGB[o], 0.13 + (st.calm ? 0 : k * 0.09)); light(x, y, 60, o === 2 ? [255, 220, 120] : TEAMRGB[o], 0.22 + (st.calm ? 0 : k * 0.16));
}
// It changes hands: motes come up out of the rim all round, and the turf bows outward.
function daisTaken(o) {
  if (o !== 0 && o !== 1 || !S.hill || !seen(S.hill.x, S.hill.y, DAIS.r * 2)) return; const h = S.hill, c = ['#8fd0ff', '#ffb09a'][o], n = 26; mdRing(h.x, h.y, DAIS.r * 2 + 90, 2);
  for (let i = 0; i < n; i++) { const a = i / n * 6.2832; emit('mote', h.x + Math.cos(a) * 171, h.y + Math.sin(a) * 171, 2, 1, { spd: 0.3, up: 1.5, life: 40, s: 2.6, delay: 20, c: i % 3 ? c : '#ffffff' }); }
}
if (typeof module !== 'undefined') module.exports = { DAISK: DAISK, daisGlow: daisGlow };
