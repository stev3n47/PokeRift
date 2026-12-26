'use strict';
// ===== Seen through whatever covers them (v144) =====
// A Pokémon that walks behind a tree, a tower or a boss's body is still there to see: just the part of it that is covered
// shows through, to the pixel, as its own shape in its team's colour (yours in gold). Nothing changes while nothing covers
// it. Behind another body it is only the line round them: whoever is in front stays whole (v151). (v117 to v143 only you showed, drawn again whole over a rim of gold whenever something stood in front of you within
// reach, covering you or not: near any tree or tower your colours were washed out in gold.)
const XRAY = { n: 6, big: 40, tall: 14, col: '#ffd23f', a: 0.95, own: 0.88, foe: 0.5, foeA: 0.82, mate: 0.5, mateA: 0.6, fxN: 8, fxMe: 0.8, fx: 0.62 }; // n: how many at most in a frame; big: a body at least this tall (art pixels) hides others too; tall: so does a tree or stone; own, foe, mate: how much of their own colours show
const xrPool = []; let xrN = 0; // a small canvas for each shown in a frame
function xrCanvas(w, h) {
  let c = xrPool[xrN]; if (!c) { c = xrPool[xrN] = document.createElement('canvas'); c.g = c.getContext('2d'); c.width = c.height = 0; } xrN++;
  if (c.width < w || c.height < h) { c.width = Math.max(c.width, w); c.height = Math.max(c.height, h); } else { c.g.setTransform(1, 0, 0, 1, 0, 0); c.g.globalCompositeOperation = 'source-over'; c.g.globalAlpha = 1; c.g.clearRect(0, 0, c.width, c.height); }
  c.g.imageSmoothingEnabled = false; return c;
}
const XRB = { x: 0, y: 0, w: 0, h: 0 }; // the box of whoever is looked at, in art pixels
// Does u, drawn after them, reach into the box B? small: whether a body of an ordinary size counts too (for you it does).
function xrOver(u, B, small) {
  if (u.vox) return u.m.h >= XRAY.tall && STK.inView(u.m, u.ax - B.x, u.ay - B.y, B.w, B.h);
  if (u.dec) return Math.abs(u.x / 2 - B.x - B.w / 2) < 22 + B.w / 2 && u.y / 2 > B.y && u.y / 2 - 100 < B.y + B.h;
  if (isStruct(u)) { const Q = !u.dead && twMem(u).pic; return !!Q && Q[1] - Q[0].ax < B.x + B.w && Q[1] - Q[0].ax + Q[0].w > B.x && Q[2] - Q[0].ay < B.y + B.h && Q[2] - Q[0].ay + Q[0].h > B.y; }
  if (!u.rf || u.rfT !== RFN || (!small && u.rf[0].h < XRAY.big)) return false;
  const R = u.rf, P = scPick(R[0], R[1], R[2], R[3]), G = scGeo(P.a, R[0], R[4], R[5], R[6], R[7]); return G.x / 2 < B.x + B.w && (G.x + G.w) / 2 > B.x && G.y / 2 < B.y + B.h && (G.y + G.h) / 2 > B.y;
}
// Seen through the moves too (v155). Everything a move draws over the Pokémon is on the two effect canvases (js/fx.js), so
// what covers each of them is known to the pixel: there, and only there, their shape comes through. L: who, as xrDraw
// sorted them. A lone spark on somebody is left as it is; the more, and the longer, the moves lie over them, the more shows.
function xrThrough(t) {
  if (!fxA || !XRW.length) return; const H = S.human, now = xrLoad();
  for (let k = 0, n = QL > 1 ? Math.min(3, XRAY.fxN) : XRAY.fxN; k < XRW.length && k < n; k++) { // (a phone that is struggling: you and the two nearest)
    const u = XRW[k].u, me = u === H, R = u.rf, P = scPick(R[0], R[1], R[2], R[3]), a = P.a, G = scGeo(a, R[0], R[4], R[5], R[6], R[7]), gx = G.x, gy = G.y, gw = G.w, gh = G.h, B = XRB; let q = XRM.get(u) || 0;
    B.x = Math.round(gx / 2) - 1; B.y = Math.round(gy / 2) - 1; B.w = Math.ceil(gw / 2) + 2; B.h = Math.ceil(gh / 2) + 2; q += (Math.min(1, now ? xrHeat(B) : 0) - q) * 0.2; XRM.set(u, q); if (q < 0.12) continue;
    const X = B.x - vL / 2, Y = B.y - vT / 2, c = xrCanvas(B.w, B.h), g = c.g; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(fxA, X, Y, B.w, B.h, 0, 0, B.w, B.h); g.drawImage(fxL, X, Y, B.w, B.h, 0, 0, B.w, B.h); g.drawImage(c, 0, 0, B.w, B.h, 0, 0, B.w, B.h);
    g.setTransform(0.5, 0, 0, 0.5, -B.x, -B.y); g.globalCompositeOperation = 'source-in'; g.drawImage(scRim(a, P.sx, P.sy, me ? XRAY.col : TEAMC[u.team]), gx - 2, gy - 2, gw + 4, gh + 4);
    g.globalCompositeOperation = 'source-atop'; g.drawImage(a.img, P.sx, P.sy, a.fw, a.fh, gx, gy, gw, gh); ctx.globalAlpha = q * (me ? XRAY.fxMe : XRAY.fx); ctx.drawImage(c, 0, 0, B.w, B.h, B.x * 2, B.y * 2, B.w * 2, B.h * 2); ctx.globalAlpha = 1;
  }
}
const XRM = new WeakMap(), XRW = [], XRF = []; // how much shows of each now; who; and the effects over them, [left, top, right, bottom, how solid] each, in art pixels
function xrLoad() {
  XRF.length = 0; const put = function (x, y, w, h, a) { if (w * h > 60) XRF.push(x - w / 2, y - h, x + w / 2, y, a); };
  for (let i = 0; i < mdFx.length; i++) { const e = mdFx[i], q = S.t - e.t0; if (e.E.u || q < 0 || e.L - q < 1) continue; const w = e.F.v[0], h = e.F.v[1] || w; put(e.x / 2 + e.vx * q / 2, e.y / 2 + h * 0.4, w, h, 0.5 * Math.min(1, q / 6) + 0.5 * clamp((q - 14) / 14, 0, 1)); } // half for the blow itself, and all of it once it has been there a quarter of a second or so
  for (let i = 0; i < sprites.length; i++) { const p = sprites[i], d = FXS[p.k], w = d.im ? d.w * p.s / 2 : 30 * p.s; if (p.a >= 0) put(p.x / 2, p.y / 2 + w * 0.3, w, w * 0.8, 0.5); }
  return XRF.length > 0;
}
function xrHeat(B) { let s = 0; for (let i = 0; i < XRF.length; i += 5) { const ox = Math.min(B.x + B.w, XRF[i + 2]) - Math.max(B.x, XRF[i]), oy = Math.min(B.y + B.h, XRF[i + 3]) - Math.max(B.y, XRF[i + 1]); if (ox > 0 && oy > 0) s += XRF[i + 4] * ox * oy / (B.w * B.h); } return (s - 0.42) * 1.7; }
// u's shape on g, where it was just drawn.
function xrShape(g, u, t) {
  if (u.vox) { STK.draw(g, u.m, u.ax, u.ay, u.tx || 0, 2); return; }
  if (!u.dec && !isStruct(u)) { const R = u.rf; scDraw(g, R[0], R[1], R[2], R[3], R[4], R[5], R[6], null, R[7]); return; }
  const c = ctx; ctx = g; try { if (u.dec) decShape(u, t); else { const Q = twMem(u).pic; twPut(Q[0], Q[1], Q[2]); } } finally { ctx = c; }
}
// Who shows: you first, then the nearest to you, enemies before friends. list: everything drawn, back to front.
function xrDraw(list, t) {
  const H = S.human, W = XRW; W.length = 0; xrN = 0;
  for (let i = 0; i < list.length; i++) { const u = list[i]; if (u.k === 'mon' && !u.dead && u.rf && u.rfT === RFN) W.push({ u: u, i: i, d: u === H ? -1e9 : Math.hypot(u.x - H.x, u.y - H.y) + (u.team === H.team ? 400 : 0) }); }
  W.sort(function (a, b) { return a.d - b.d; });
  for (let k = 0; k < W.length && xrN < XRAY.n; k++) {
    const u = W[k].u, me = u === H, R = u.rf, P = scPick(R[0], R[1], R[2], R[3]), a = P.a, sx = P.sx, sy = P.sy, G = scGeo(a, R[0], R[4], R[5], R[6], R[7]), gx = G.x, gy = G.y, gw = G.w, gh = G.h, B = XRB;
    B.x = gx / 2 - 1; B.y = gy / 2 - 1; B.w = Math.ceil(gw / 2) + 2; B.h = Math.ceil(gh / 2) + 2; let c = null, g = null, solid = me;
    for (let i = W[k].i + 1; i < list.length; i++) { const o = list[i]; if (o.pb || o.pf || o.gf || o.dy || o.rk || o.md || !xrOver(o, B, me)) continue;
      if (!c) { c = xrCanvas(B.w, B.h); g = c.g; g.setTransform(0.5, 0, 0, 0.5, -B.x, -B.y); } if (o.vox || o.dec || isStruct(o)) solid = true; xrShape(g, o, t); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    if (!c) continue;
    const col = me ? XRAY.col : TEAMC[u.team]; g.globalCompositeOperation = 'source-in'; // their shape and its rim, kept only where something covers it
    g.drawImage(scRim(a, sx, sy, col), gx - 2, gy - 2, gw + 4, gh + 4);
    if (solid) { g.globalCompositeOperation = 'source-atop'; g.globalAlpha = me ? XRAY.own : u.team === H.team ? XRAY.mate : XRAY.foe; } else g.globalCompositeOperation = 'destination-out'; // behind another body only the rim (v151): two in one place, both half there, were neither
    g.drawImage(a.img, sx, sy, a.fw, a.fh, gx, gy, gw, gh);
    ctx.globalAlpha = !solid ? 1 : me ? XRAY.a : u.team === H.team ? XRAY.mateA : XRAY.foeA; ctx.drawImage(c, 0, 0, B.w, B.h, B.x * 2, B.y * 2, B.w * 2, B.h * 2); ctx.globalAlpha = 1;
  }
}
