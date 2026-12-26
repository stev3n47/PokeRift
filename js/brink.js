'use strict';
// ===== Past the edge of the map (v156) =====
// On a phone held sideways the battle buttons take almost a third of the screen. The view used to stop 90 units past the
// map's edge on every side, so in the Rift's right-hand lane, and at the enemy's base on the other maps, you stood
// against the buttons and whoever you fought was behind them. Now it runs on, on the buttons' side, as far as they reach:
// what lies under them there is more of the woods, or of the crowd, and never ground anyone fights on. Since v158 it runs on
// past the top and the bottom too, as far as the clock and the timers, and an upright phone's buttons, reach.
const BRK = { mg: 90, idle: 70, most: 320, over: 60, foot: 30, tw: 112, tile: 204, ease: 0.06 }; // idle: the strip along the edge where nobody fights; most: as far as the stands are painted
let brkL = BRK.mg, brkR = BRK.mg, brkU = BRK.mg, brkD = BRK.mg, brkOn = false; // how far past the left and right sides, the top and the bottom, now
const BRV = { x0: 0, x1: 0, y0: 0, y1: 0 };
// How far past the left and the right side the view may run. cb: the buttons' [left, right] on a screen W by H; z: its scale.
function brkSides(cb, W, H, z, touch, lefty) {
  if (!touch || W <= H || !cb || cb[1] <= cb[0]) return [BRK.mg, BRK.mg]; // (upright, the buttons are below)
  const m = Math.min(BRK.most, Math.max(BRK.mg, (lefty ? cb[1] : W - cb[0]) / z - BRK.idle)); return lefty ? [m, BRK.mg] : [BRK.mg, m];
}
// And past the top and the bottom. band: the clear part of the screen [from, to] (js/focus.js), H high; n and s: how far in
// from the top and the bottom edge anyone can walk. At the top you have your bar and some ground clear of the clock.
function brkEnds(band, H, z, n, s) { return [Math.max(BRK.mg, band[0] / z + BRK.over + 100 - n), band[1] < H ? Math.max(BRK.mg, (H - band[1]) / z + BRK.foot - s) : BRK.mg]; }
// How far the middle of the view may go: x0 to x1 and y0 to y1. A map narrower than the view stays in the middle.
function camRoom() {
  const hw = vw / 2 / zoom, hh = vh / 2 / zoom, touch = document.body.classList.contains('touch'), Q = brkSides(touch && vw > vh ? ctlRects().cb : null, vw, vh, zoom, touch, !!st.left), E = brkEnds(fcBand(ctlRects().raw, vw, vh), vh, zoom, MAP.edgeN || 100, MAP.edgeS ? MAP.H - MAP.edgeS : 100), k = brkOn ? BRK.ease : 1; brkOn = true;
  brkL += (Q[0] - brkL) * k; brkR += (Q[1] - brkR) * k; if (Math.abs(Q[0] - brkL) < 1) brkL = Q[0]; if (Math.abs(Q[1] - brkR) < 1) brkR = Q[1]; brkU += (E[0] - brkU) * k; brkD += (E[1] - brkD) * k; // it slides there when the screen turns or a button comes up
  const wx = MAP.W + brkL + brkR > hw * 2, wy = MAP.H + brkU + brkD > hh * 2;
  BRV.x0 = wx ? hw - brkL : MAP.W / 2; BRV.x1 = wx ? MAP.W - hw + brkR : MAP.W / 2; BRV.y0 = wy ? hh - brkU : (MAP.H + brkD - brkU) / 2; BRV.y1 = wy ? MAP.H - hh + brkD : BRV.y0; return BRV;
}
// Trees for a piece of wood w by h art pixels that repeats every BRK.tile down it (and across it, if wrap), back to front.
function brkTrees(w, h, wrap, seed, x0, x1) {
  const L = [], N = Math.round(h / 12); for (let r = 0; r < N; r++) for (let x = x0 + (r & 1 ? 8 : 0); x < x1; x += 16) {
    const a = gHash(x, r, seed), b = gHash(x, r, seed + 1), q = [x + Math.round((a - 0.5) * 7), r * 12 + Math.round((b - 0.5) * 5), a < 0.24 ? 'pine' : b < 0.3 ? 'oakS' : 'oak', Math.floor(gHash(x, r, seed + 2) * (b < 0.3 ? 3 : 6))];
    for (let j = 0; j < 2; j++) for (let i = wrap ? -1 : 0; i < (wrap ? 2 : 1); i++) L.push([q[0] + i * w, q[1] + j * h, q[2], q[3]]); }
  return L.sort(function (a, b) { return a[1] - b[1]; });
}
function brkWood(w, wrap, seed, x0, x1, shade) {
  const h = BRK.tile, c = document.createElement('canvas'), g = c.getContext('2d'), MO = STK.models(); c.width = w; c.height = h; if (wrap) { g.fillStyle = '#173a34'; g.fillRect(0, 0, w, h); }
  brkTrees(w, h, wrap, seed, x0, x1).forEach(function (q) { const M = MO[q[2]]; STK.draw(g, M[q[3] % M.length], q[0], q[1], 0, 1); });
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = shade; g.fillRect(0, 0, w, h); return c;
}
let brkPic = null, brkRoof = null;
// The stands beyond the picture: the last block of the crowd again and again, an aisle between them, each darker than the
// one before. s: -1 the left side, 1 the right.
function brkStand(s) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), n = 40, B = BRK.most / 2 / n, kb = bg.width * 2 / MAP.W, H = MAP.H / 2; c.width = n * B; c.height = H; g.imageSmoothingEnabled = false;
  for (let i = 0; i < B; i++) { const x = s > 0 ? i * n : (B - 1 - i) * n, a = s > 0 ? x : x + n - 5; g.drawImage(bg, s > 0 ? bg.width - n * kb : 0, 0, n * kb, H * kb, x, 0, n, H);
    g.fillStyle = '#3a3f52'; g.fillRect(a, 0, 5, H); g.fillStyle = '#4c5268'; for (let y = 1; y < H; y += 4) g.fillRect(a, y, 5, 1); g.fillStyle = '#20232f'; for (let y = 3; y < H; y += 4) g.fillRect(a, y, 5, 1); // its steps
    g.fillStyle = 'rgba(12,14,26,' + [0.38, 0.6, 0.74, 0.84][Math.min(3, i)] + ')'; g.fillRect(x, 0, n, H); }
  return c;
}
// The ground past the edge, under everything. (ix, iy): the view's corner, W by H its size, all in art pixels. over: once
// the map is drawn: with 3D trees off there are no trees of its own along its edge, and the front row hides where it is cut.
function drawBrink(ix, iy, W, H, over) {
  const mw = MAP.W / 2, mh = MAP.H / 2, l = Math.min(W, -ix), r = Math.min(W, ix + W - mw), u = Math.min(H, -iy), d = Math.min(H, iy + H - mh); if (l <= 0 && r <= 0 && u <= 0 && d <= 0) return;
  const fill = function (p) { ctx.fillStyle = p; if (u > 0) ctx.fillRect(ix * 2, iy * 2, W * 2, u * 2); if (d > 0) ctx.fillRect(ix * 2, mh * 2, W * 2, d * 2); if (l > 0) ctx.fillRect(ix * 2, iy * 2, l * 2, H * 2); if (r > 0) ctx.fillRect(mw * 2, iy * 2, r * 2, H * 2); };
  const pat = function (c) { const p = ctx.createPattern(c, 'repeat'); if (p.setTransform) p.setTransform(new DOMMatrix([2, 0, 0, 2, 0, 0])); return p; };
  if (over && (MAP.id === 'arena' || !bg.trees)) return;
  if (MAP.id === 'arena') {
    if (!brkRoof) { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 32; c.height = 16; g.fillStyle = '#1b1e28'; g.fillRect(0, 0, 32, 16); g.fillStyle = '#232735'; g.fillRect(0, 0, 32, 1); g.fillRect(0, 8, 32, 1); g.fillStyle = '#2c3142'; g.fillRect(4, 3, 2, 2); g.fillRect(20, 11, 2, 2); brkRoof = pat(c); } // above and below: the roof, with a row of lamps
    fill(brkRoof); const K = bg.brk || (bg.brk = {}), y = Math.max(0, iy), h = Math.min(mh, iy + H) - y; if (h <= 0) return;
    if (r > 0) { const c = K.r || (K.r = brkStand(1)), w = Math.min(c.width, r); ctx.drawImage(c, 0, y, w, h, mw * 2, y * 2, w * 2, h * 2); } if (l > 0) { const c = K.l || (K.l = brkStand(-1)), w = Math.min(c.width, l); ctx.drawImage(c, c.width - w, y, w, h, -w * 2, y * 2, w * 2, h * 2); }
    return;
  }
  // the woods: deep shade, a row of trees that catches some light in front of it, and then the map's own (js/ground.js)
  if (!brkPic) { const f = brkWood(BRK.tw, true, 71, 0, BRK.tw, 'rgba(12,28,44,.52)'), e = brkWood(56, false, 75, 14, 42, 'rgba(12,30,42,.24)'); brkPic = { f: pat(f), e: e }; }
  if (!over) fill(brkPic.f); if (!over && bg.trees) return; const e = brkPic.e, T = BRK.tile, at = over ? -24 : 34;
  for (let y = Math.floor(iy / T) * T; y < iy + H; y += T) { if (r > at) ctx.drawImage(e, (mw + at) * 2, y * 2, e.width * 2, T * 2); if (l > at) ctx.drawImage(e, (-at - e.width) * 2, y * 2, e.width * 2, T * 2); }
}
function brkReset() { brkOn = false; }
if (typeof module !== 'undefined') module.exports = { BRK: BRK, brkSides: brkSides, brkEnds: brkEnds, brkTrees: brkTrees };
