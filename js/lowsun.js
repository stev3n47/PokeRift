'use strict';
// ===== The low sun (v166) =====
// As the hour goes by (js/life.js TODK) the sun sinks at the top left, and everything that stands throws its shadow away
// from it, down and to the right: short at first, longest toward the end of the golden hour, gone when the sun is. Each is
// the caster's own picture laid on the ground: a birch throws a birch, and a Pokémon's shadow walks, strikes and leaps with
// it, violet against the gold. Those of what never moves (the 3D trees, stones and drawn props) are drawn together in squares
// of the map, so where two cross the ground is no darker; the squares in view and just past it are kept, and made
// again one after another as the sun moves on: a part of a millisecond's work each frame, on a spare canvas, and put in place
// when it is whole (made in one go, a square of the Rift's woods held a slow phone up for 20 to 50 ms). Each model's shadow,
// and each frame of a Pokémon's animation, is laid down once and kept: slanting a picture costs five times what drawing it
// does. Over the ground, the water and the grass; under everyone.
const LSUN = { c: 256, n: 16, edge: 48, ms: 0.8, step: 0.12, dx: 0.78, dy: 0.58, lo: 0.5, hi: 2.1, col: '#2a1c58', a: 0.46, top: 64, px: 1e6 }; // c: a square's side in art pixels; n: how many are kept; edge: how far past the view they are made ahead; ms: how long to work at them in a frame; step: how far a shadow grows before they are made again; dx, dy: the way a shadow falls, for each pixel of height; lo, hi: how long, by day and at its longest; top: the tallest prop; px: how many pixels of the Pokémon's are kept
let sunQ = [], sunMap = null, sunJ = null, sunSp = null, sunP = new Map(), sunPx = 0, sunL = 0; const sunS = new WeakMap(), sunB = []; // sunP: each frame's shadow, at the length sunL; sunJ: the square being made; sunSp: the canvas it is made on; sunS: each model's, tower's or statue's; sunB: each team's banner, standing
// How long shadows are, and how strong, at hour d (0 day to 1 dusk).
function sunLen(d) { return LSUN.lo + (LSUN.hi - LSUN.lo) * clamp((d - 0.05) / 0.75, 0, 1); }
function sunHow(d) { return clamp((d - 0.05) / 0.3, 0, 1) * clamp((0.97 - d) / 0.17, 0, 1); }
function sunCanvas() { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = LSUN.c; g.imageSmoothingEnabled = false; return { c: c, g: g }; }
// The square (cx, cy), to be made for shadows L long: P: the props whose shadows reach into it.
function sunStart(cx, cy, L) {
  const C = LSUN.c, x0 = cx * C, y0 = cy * C, Q = bg.stkGrid, G = Q.G / 2, far = LSUN.top * L, P = [];
  const a0 = Math.max(0, Math.floor((x0 - far * LSUN.dx - 24) / G)), a1 = Math.min(Q.cols - 1, Math.floor((x0 + C + 24) / G)), b0 = Math.max(0, Math.floor((y0 - far * LSUN.dy - 8) / G)), b1 = Math.min(Q.rows - 1, Math.floor((y0 + C + 24) / G));
  for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) { const K = Q.cells[b * Q.cols + a]; if (!K) continue;
    for (let i = 0; i < K.length; i++) { const p = K[i], m = p.m, h = (m.h + m.d) * L; if (m.h < 4 || p.ax + m.w + h * LSUN.dx < x0 || p.ax - m.w > x0 + C || p.ay + h * LSUN.dy < y0 || p.ay > y0 + C) continue; P.push(p); } }
  if (!sunSp) sunSp = sunCanvas(); sunSp.g.clearRect(0, 0, C, C); sunJ = { cx: cx, cy: cy, L: L, P: P, i: 0 };
}
// Goes on with it; when it is whole it takes the place of the one before, or of the one longest out of view.
function sunWork() {
  const J = sunJ, C = LSUN.c, g = sunSp.g, end = performance.now() + LSUN.ms;
  while (J.i < J.P.length) { const p = J.P[J.i++], r = STK.render(p.m, 0), o = sunKept(r, r, 0, r.width, r.oy, J.L); g.drawImage(o.c, p.ax - r.ox - J.cx * C, p.ay - J.cy * C); if (performance.now() > end) return; }
  let q = sunAt(J.cx, J.cy); if (!q && sunQ.length < LSUN.n) { q = sunCanvas(); q.t = 0; sunQ.push(q); } if (!q) { q = sunQ[0]; for (let i = 1; i < sunQ.length; i++) if (sunQ[i].t < q.t) q = sunQ[i]; }
  const c = q.c, h = q.g; q.c = sunSp.c; q.g = g; sunSp.c = c; sunSp.g = h; q.cx = J.cx; q.cy = J.cy; q.L = J.L; q.any = J.P.length > 0; q.t = RFN; sunJ = null;
}
function sunAt(cx, cy) { for (let i = 0; i < sunQ.length; i++) if (sunQ[i].cx === cx && sunQ[i].cy === cy) return sunQ[i]; return null; }
// (ix, iy): the view's top left in art pixels. list: everything about to be drawn.
function drawLowSun(list, ix, iy) {
  if (QL > 2 || !todOn()) return; const how = sunHow(TODK) * clamp(1 - WX.dark * 1.5, 0, 1); if (how <= 0) return;
  const L = Math.round(sunLen(TODK) / LSUN.step) * LSUN.step, C = LSUN.c, E = LSUN.edge, g = ctx, x1 = ix + wv.width, y1 = iy + wv.height; if (sunMap !== bg) { sunMap = bg; sunJ = null; sunQ.forEach(function (q) { q.cx = q.cy = q.t = -99; }); }
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = LSUN.a * how;
  if (bg.stkGrid && stackOn()) { let nx = -1, ny = 0, now = false, old = null; // the next to make: one missing in view, or else just past it, or else one whose shadows have grown
    const bx = Math.min(Math.ceil(MAP.W / 2 / C) - 1, Math.floor((x1 + E) / C)), by = Math.min(Math.ceil(MAP.H / 2 / C) - 1, Math.floor((y1 + E) / C));
    for (let y = Math.max(0, Math.floor((iy - E) / C)); y <= by; y++) for (let x = Math.max(0, Math.floor((ix - E) / C)); x <= bx; x++) { const q = sunAt(x, y), v = x * C < x1 && x * C + C > ix && y * C < y1 && y * C + C > iy;
      if (q) { q.t = RFN; if (q.L !== L && !old) old = q; if (v && q.any) g.drawImage(q.c, x * C - ix, y * C - iy); } else if (nx < 0 || v && !now) { nx = x; ny = y; now = v; } }
    if (!sunJ) { if (nx >= 0) sunStart(nx, ny, L); else if (old) sunStart(old.cx, old.cy, L); } if (sunJ) sunWork(); }
  if (QL < 2) for (let i = 0; i < list.length; i++) sunOne(g, list[i], L, ix, iy);
  g.restore();
}
function sunFill(g, w, h, col) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; }
// The picture w wide at (sx, sy) of im, k art pixels to one of its own, laid down as a shadow: what stands above its foot, row
// `foot`, from row `top` down, (vx, vy) over for each pixel of height. The canvas goes (ox, oy) from the picture's left edge and the ground under the foot.
function sunCast(im, sx, sy, w, top, foot, k, vx, vy, col) {
  const n = foot - top, c = document.createElement('canvas'), W = c.width = Math.ceil((w + n * Math.abs(vx)) * k) + 1, H = c.height = Math.ceil(n * Math.abs(vy) * k) + 1, g = c.getContext('2d'); g.imageSmoothingEnabled = false; c.ox = vx < 0 ? -Math.round(-n * vx * k) : 0; c.oy = vy < 0 ? -Math.round(-n * vy * k) : 0;
  g.setTransform(k, 0, -vx * k, -vy * k, Math.max(0, n * vx) * k, Math.max(0, n * vy) * k); g.drawImage(im, sx, sy + top, w, n, 0, 0, w, n); sunFill(g, W, H, col); return c;
}
// The shadow of a picture that is always the same, kept under k while its length holds.
function sunKept(k, im, top, w, foot, L) { let o = sunS.get(k); if (!o) sunS.set(k, o = { c: null, L: 0 }); if (o.L !== L) { o.L = L; o.c = sunCast(im, 0, 0, w, top, foot, 1, L * LSUN.dx, L * LSUN.dy, LSUN.col); } return o; }
// The shadow of whoever moves (their picture of the frame before), of a tower, a statue or a banner.
function sunOne(g, u, L, ix, iy) {
  if (u.vox || u.gf || u.pb || u.pf || u.dy || u.rk || u.md) return;
  if (u.dec || isStruct(u)) { const Q = !u.dec && !u.dead && twMem(u).pic, P = u.dec ? u.dec === 'tot' ? guardPic(u.team) : sunBan(u) : Q ? Q[0] : null; if (!P) return; g.drawImage(sunKept(P, P.c, 0, P.w, P.ay, L).c, (Q ? Q[1] : Math.round(u.x / 2)) - P.ax - ix, (Q ? Q[2] : Math.round(u.y / 2)) - iy); return; }
  const R = u.rf; if (!R || u.dead || u.rfT === undefined || RFN - u.rfT > 1) return;
  const P = scPick(R[0], R[1], R[2], R[3]), a = P.a, k = R[6] / 2, foot = Math.round(a.fh / 2 + R[0].foot), up = (R[8] - R[5]) / 2 * L, c = sunSil(a, P.sx, P.sy, Math.max(0, foot - Math.ceil(R[0].h * 1.6)), foot, k, L);
  if (c) g.drawImage(c, Math.round((R[4] - a.fw * R[6] / 2) / 2 + up * LSUN.dx) - ix, Math.round(R[8] / 2 + up * LSUN.dy) - iy); // up: how far off the ground it is, which carries its shadow away from it
}
function sunSil(a, sx, sy, top, foot, k, L) {
  if (sunL !== L) { sunL = L; sunP.clear(); sunPx = 0; } if (foot - top < 2) return null; if (!a.sid) a.sid = ++scSilN; const key = a.sid + ':' + sx + ':' + sy + ':' + k; let c = sunP.get(key); if (c) return c;
  if (sunPx > LSUN.px) { sunP.clear(); sunPx = 0; } c = sunCast(a.img, sx, sy, a.fw, top, foot, k, L * LSUN.dx, L * LSUN.dy, LSUN.col); sunPx += c.width * c.height; sunP.set(key, c); return c;
}
function sunBan(d) { let b = sunB[d.team]; if (b) return b; const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 27; c.height = 66; g.fillRect(11, 1, 5, 65); g.fillRect(1, 10, 25, 4); g.drawImage(bnCloth(d.team, 0).c, 0, 8); return (sunB[d.team] = { c: c, w: 27, h: 66, ax: 13, ay: 66 }); }
function sunFree() { sunQ.forEach(function (q) { q.c.width = q.c.height = 0; }); sunQ = []; sunMap = sunJ = sunSp = null; sunP.clear(); sunPx = 0; } // a match's end gives the squares back
if (typeof module !== 'undefined') module.exports = { LSUN: LSUN, sunLen: sunLen, sunHow: sunHow };
