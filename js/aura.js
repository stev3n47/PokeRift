'use strict';
// ===== What a Pokémon is wearing: power, a shield, ice, fire, poison, a shock (v151) =====
// Each lasting state is drawn in whole pixels to the shape of whoever has it. Power burns up off its back in tongues of gold;
// a shield is a glass bubble its size, that rings where it is struck, cracks as it runs down and flies apart when it breaks;
// ice is a block round it, frosted at the foot, that bursts as it thaws; a burn is small flames on it, poison bubbles off it,
// and a shock crawls over it. (To v150 power blinked the whole body orange four times a second, a shield was a circle of one
// size flickering white whatever was left of it, and the rest were loose specks. A shield that just ran out also broke.)
const AURK = { pop: 7, gone: 40, ring: 9, burst: 18, ice: 7, burn: 3, bub: 4, keep: 90 }; // ticks: a bubble's opening, its fading, the ring of a blow, shards in the air, ice closing; how many flames and bubbles; pictures kept
const AURC = { p: ['#ff8a1e', '#ffc23a', '#fff2b0'], ice: ['#eafcff', '#a9e6f7', '#6cc4e6', '#2f7fae'], glass: ['#ffffff', '#c4efff', '#83cdf7', '#4797dc'], psn: ['#5b2585', '#b45ee0', '#f3d2ff'], elec: ['#fffbe0', '#ffdf3a', '#7a4600'] };
const aurM = new WeakMap(), aurTop = new WeakMap(), aurSz = new WeakMap(), aurPic = new Map();
function aurH(n) { n = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); n = Math.imul(n ^ n >>> 13, 0xc2b2ae35); return ((n ^ n >>> 16) >>> 0) / 4294967296; } // 0 to 1, the same for the same n
// The top of the body in each column of a frame (-1: nothing there), and its lowest row. Measured once a frame.
function aurCols(a, sx, sy) {
  let m = aurTop.get(a); if (!m) aurTop.set(a, m = new Map()); const k = sx * 4096 + sy; let c = m.get(k); if (c) return c;
  const w = a.fw, h = a.fh; c = { top: new Int16Array(w).fill(-1), lo: 0, x0: w, x1: -1 };
  try { scTmp.width = w; scTmp.height = h; scTG.clearRect(0, 0, w, h); scTG.drawImage(a.img, sx, sy, w, h, 0, 0, w, h); const d = scTG.getImageData(0, 0, w, h).data;
    for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) if (d[(y * w + x) * 4 + 3] > 40) { if (c.top[x] < 0) { c.top[x] = y; if (x < c.x0) c.x0 = x; if (x > c.x1) c.x1 = x; } if (y > c.lo) c.lo = y; } } catch (e) { }
  m.set(k, c); return c;
}
// Its size standing, in art pixels: a bubble or a block keeps one size while the body in it moves.
function aurSize(set) {
  let s = aurSz.get(set); if (s) return s; const P = scPick(set, 'Idle', 0, 0), c = aurCols(P.a, P.sx, P.sy), w = c.x1 < 0 ? 18 : c.x1 - c.x0 + 1;
  s = { w: Math.max(10, Math.min(110, w)), h: Math.max(10, Math.min(110, Math.round(set.h) || 20)) }; aurSz.set(set, s); return s;
}
// How high a tongue of flame stands over column x at step q, and the wisp let go above it (0: none). Six pixels to a tongue.
function aurFlame(x, q, id, tall) {
  const n = Math.floor(x / 6), f = x - n * 6, k = ((q + Math.floor(aurH(n * 31 + id) * 9)) % 9) / 9, pk = 1 + Math.floor(aurH(n * 7 + id + 3) * 4), side = Math.abs(f - pk), H = tall * (0.7 + 0.6 * aurH(n * 13 + id));
  const up = k < 0.6 ? 0.35 + 0.65 * k / 0.6 : 0.5 - 0.35 * (k - 0.6) / 0.4; return { h: Math.max(1, Math.round(H * up - side * (1.1 + H * up * 0.22))), wisp: k >= 0.6 && side < 1 ? Math.round(H * (0.6 + (k - 0.6) * 1.5)) : 0 };
}
// Power: fire off its back, behind it. P: the frame it is drawn with, G: where that lands.
function aurPower(g, u, set, P, G, t) {
  const a = P.a, C = aurCols(a, P.sx, P.sy), q = Math.floor(t / (st.calm ? 12 : 4)), s = aurSize(set), tall = Math.min(13, 4 + s.h * 0.17), X0 = G.x / 2, Y0 = G.y / 2, W = Math.round(G.w / 2), kx = a.fw / W, ky = G.h / 2 / a.fh, sil = scSil(a, P.sx, P.sy, AURC.p[0]);
  [[-4, 0], [4, 0], [-2, -2], [2, -2]].forEach(function (o) { g.drawImage(sil, 0, 0, a.fw, a.fh, G.x + o[0], G.y + o[1], G.w, G.h); });
  for (let L = 0; L < 3; L++) { g.fillStyle = AURC.p[L];
    for (let x = 0; x < W; x++) { const c = C.top[Math.min(a.fw - 1, Math.floor(x * kx))]; if (c < 0) continue; const F = aurFlame(x, q, u.id, tall), y = Y0 + Math.floor(c * ky), h = L ? Math.round(F.h * (L === 1 ? 0.62 : 0.28)) : F.h;
      if (h > 0) g.fillRect((X0 + x) * 2, (y - h - (L ? 0 : 1)) * 2, 2, (h + 2) * 2); if (F.wisp && L < 2) g.fillRect((X0 + x) * 2, (y - F.h - F.wisp - L) * 2, 2, L ? 2 : 4); } }
}
// A picture made once and kept, the least recently used dropped first.
function aurKeep(k, w, h, f) {
  let c = aurPic.get(k); if (c) { aurPic.delete(k); aurPic.set(k, c); return c; } c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); f(function (x, y, col, al) { g.globalAlpha = al === undefined ? 1 : al; g.fillStyle = col; g.fillRect(x, y, 1, 1); });
  aurPic.set(k, c); if (aurPic.size > AURK.keep) aurPic.delete(aurPic.keys().next().value); return c;
}
// The bubble: lit from the top left, thick at the bottom right, a window's shine on it; n cracks run in from the edge.
function aurBubble(rx, ry, n) {
  return aurKeep('b' + rx + ',' + ry + ',' + n, rx * 2 + 1, ry * 2 + 1, function (dot) {
    const C = AURC.glass;
    for (let j = -ry; j <= ry; j++) { const w = ovalW(rx, ry, j); for (let i = -w; i <= w; i++) {
      const edge = Math.abs(i) === w || Math.abs(i) > ovalW(rx, ry, j + (j < 0 ? -1 : 1)), d = Math.hypot(i / rx, j / ry), s = (i / rx + j / ry) / (d || 1); // s: from the light (-1.41) to away from it
      if (edge) dot(i + rx, j + ry, s < -0.9 ? C[0] : s < 0.5 ? C[1] : C[2]);
      else if (d > 0.86) dot(i + rx, j + ry, s < 0.4 ? C[2] : C[3], s < 0.4 ? 0.3 : 0.5); else if (d > 0.7 && s > 0.9) dot(i + rx, j + ry, C[2], 0.35);
      else if (d > 0.62 && d < 0.8 && s < -1.2) dot(i + rx, j + ry, C[0], 0.95); else if (d > 0.62 && d < 0.8 && i < 0 && j < 0 && s > -1.1 && s < -0.95) dot(i + rx, j + ry, C[0], 0.7);
      else dot(i + rx, j + ry, C[2], 0.13); } }
    for (let c = 0; c < n; c++) { let a = 0.5 + c * 2.3, x = Math.cos(a) * rx, y = Math.sin(a) * ry; const L = Math.round(Math.min(rx, ry) * 0.75);
      for (let i = 0; i < L; i++) { const X = Math.round(x), Y = Math.round(y); if (Math.abs(X) < ovalW(rx, ry, Y)) { dot(X + rx, Y + ry, C[0]); if (i % 4 === 2 && Math.abs(X + 1) < ovalW(rx, ry, Y)) dot(X + rx + 1, Y + ry, C[0], 0.8); } if (i % 3 === 0) a = 0.5 + c * 2.3 + (aurH(c * 17 + i) - 0.5) * 2.2; x -= Math.cos(a); y -= Math.sin(a); } }
  });
}
// The ice: a big cut crystal round it with a smaller one leaning out each side, an outline to stand off the grass, light on the
// left faces, dark on the right, a shine across, and snow heaped at the foot. Drawn twice: solid behind the
// body (back), a thin sheet of it in front, so whoever is in it is clear to see and the grass isn't.
function aurBlock(w, h, back) {
  return aurKeep((back ? 'j' : 'i') + w + ',' + h, w, h, function (dot) {
    const C = AURC.ice, m = Math.round(w * 0.14), W = w - m * 2, fold = Math.round(m + W * 0.6), ch = Math.round(h * 0.46), lerp = function (a, b, k) { return a + (b - a) * Math.max(0, Math.min(1, k)); };
    const L = function (y) { const k = y / h; return m + W * (k < 0.2 ? lerp(0.34, 0.06, k / 0.2) : lerp(0.06, 0, (k - 0.2) / 0.5)); }, R = function (y) { const k = y / h; return m + W * (1 - (k < 0.3 ? lerp(0.42, 0, k / 0.3) : lerp(0, 0.06, (k - 0.3) / 0.5))); };
    const side = function (x, y, d) { const j = h - 1 - y, X = d < 0 ? x : w - 1 - x, H = d < 0 ? ch : Math.round(ch * 0.7); if (j > H) return 0; const k = j / H, c = lerp(m * 1.2, m * 0.5, k), r = Math.max(0.6, m * 1.15 * (1 - k * k)); return Math.abs(X - c) <= r ? (X < c ? 1 : 2) : 0; }; // 1 its lit half, 2 the other
    const at = function (x, y) { if (x < 0 || y < 0 || x >= w || y >= h) return 0; const a = side(x, y, -1) || side(x, y, 1); return a ? 4 + a : x >= L(y) && x <= R(y) ? (x < fold - Math.max(0, h * 0.24 - y) * 0.25 ? (y < h * 0.3 && x - L(y) < (h * 0.3 - y) * 0.9 ? 3 : 1) : 2) : 0; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const f = at(x, y); if (!f) continue; const l = at(x - 1, y), r = at(x + 1, y), u = at(x, y - 1), snow = y >= h - 3 - Math.round(aurH((x >> 1) + w) * 3), sh = (x + y) % 23;
      if (snow) dot(x, y, y === h - 1 || !r ? C[1] : C[0]); else if (!l || !r || !u) dot(x, y, C[3]);
      else if (f > 4) dot(x, y, f === 5 ? (l !== f ? C[0] : C[1]) : C[2], 0.96);
      else if (l > 4 !== f > 4 || r > 4 !== f > 4) dot(x, y, C[3], 0.7); else if (!at(x - 2, y) || !at(x, y - 2)) dot(x, y, C[0]); else if (r !== f) dot(x, y, C[0], 0.85);
      else if (f < 3 && (sh === 4 || sh === 5 || sh === 8) && f === 1) dot(x, y, C[0], 0.75); else dot(x, y, f === 3 ? C[0] : f === 1 ? C[1] : C[2], back ? 0.94 : f === 3 ? 0.4 : f === 1 ? 0.26 : 0.42); }
  });
}
function aurBreak(q, k, x, y, rx, ry, t) { q.burst = { k: k, x: x, y: y, rx: rx, ry: ry, t: t }; }
// What is left of it flying: chips of its edge thrown outwards, turning over, then falling.
function aurShards(g, B, t) {
  const e = t - B.t, C = AURC[B.k], n = Math.min(18, 8 + ((B.rx + B.ry) >> 2)), k = e / AURK.burst;
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + aurH(i) * 0.5, v = 0.9 + aurH(i + 50) * 0.9, d = 1 + v * (1 - Math.pow(1 - k, 2)) * 0.9, X = Math.round(B.x / 2 + Math.cos(a) * B.rx * d), Y = Math.round(B.y / 2 + Math.sin(a) * B.ry * d + e * e * 0.035), s = k > 0.8 ? 1 : k > 0.55 ? 2 : k > 0.3 ? 3 : 4 + (i & 1), flip = (e >> 2) + i & 1;
    if (k > 0.85 && i & 1) continue; for (let j = 0; j < s; j++) { pxBox(g, X + (flip ? j >> 1 : 0), Y + j - (s >> 1), flip ? s - j : j + 1, 1, j ? C[1 + (i & 1)] : C[0]); } } // a splinter, thick end first or last as it turns
}
// Shield, or none: opening, struck, cracking, fading, broken. cx, cy: the middle of the body; rx, ry: the bubble's size.
function aurShield(g, u, q, cx, cy, rx, ry, t) {
  const s = u.shield || 0, was = q.s || 0;
  if (s > was) { if (!was) q.t0 = t; q.max = Math.max(s, was ? q.max : 0); } else if (s > 0 && s < was) { q.hit = t; const h = u.hitDir; q.ha = h ? Math.atan2(-h.y, -h.x) : -1.57; }
  q.s = s; if (s <= 0) { if (was > 0 && !u.dead) { if (u.shieldT > 0) { aurBreak(q, 'glass', cx, cy, rx, ry, t); return 'broke'; } return 'out'; } return ''; }
  const e = t - q.t0, h = q.hit === undefined ? 99 : t - q.hit, o = e < AURK.pop ? [0.45, 0.7, 0.9, 1.06, 1.12, 1.06, 1.03][Math.max(0, e)] || 1 : 1, wob = h < 3 ? 1 : h < 6 ? -1 : 0, X = Math.max(4, Math.round(rx * o) + wob), Y = Math.max(4, Math.round(ry * o) - wob), left = s / q.max, n = left > 0.7 ? 0 : left > 0.35 ? 1 : 3;
  const ga = g.globalAlpha, PX = Math.round(cx / 2), PY = Math.round(cy / 2); g.globalAlpha = ga * (u.shieldT < AURK.gone ? pxA(0.25 + 0.75 * u.shieldT / AURK.gone) : 1); g.drawImage(aurBubble(X, Y, n), (PX - X) * 2, (PY - Y) * 2, (X * 2 + 1) * 2, (Y * 2 + 1) * 2);
  const m = (t + u.id * 37) % 150; if (m < 22 && !st.calm) { g.fillStyle = AURC.glass[0]; g.globalAlpha = ga * 0.55; for (let j = -Y + 1; j < Y; j++) { const w = ovalW(X, Y, j) - 1, b = Math.round(-X + m / 22 * X * 2 - j * 0.6); for (let i = 0; i < 3; i++) if (i !== 1 && Math.abs(b + i) <= w) g.fillRect((PX + b + i) * 2, (PY + j) * 2, 2, 2); } } // a gleam goes across
  if (h < AURK.ring) { g.globalAlpha = ga * (h < 4 ? 1 : 0.6); g.fillStyle = AURC.glass[0]; const r = h < 4 ? 0.75 : 0.75 - (h - 4) * 0.1; for (let a = -r; a <= r; a += 0.05) for (let w = 0; w < (h < 4 ? 3 : 2); w++) g.fillRect(Math.round(PX + Math.cos(q.ha + a) * (X + w)) * 2, Math.round(PY + Math.sin(q.ha + a) * (Y + w)) * 2, 2, 2); }
  g.globalAlpha = ga; return '';
}
const AURF = [['..r...', '..rr..', '.ror..', '.roor.', 'rooyor', 'royyor', '.ryyr.'], ['...r..', '.r.r..', '.rror.', 'rooor.', 'royoor', 'royyor', '.ryyr.'], ['.r....', '.rr.r.', '..rorr', '.rooor', 'rooyor', 'royyor', '.ryyr.']], AURP = { r: '#e8481c', o: '#ff9a22', y: '#ffe76a' }; // a small flame, three frames
function aurBurn(g, u, C, X0, Y0, t) { // small flames that sit on it, each at its own beat
  const w = C.x1 - C.x0 + 1; if (w < 2) return;
  for (let n = 0; n < AURK.burn; n++) { const f = AURF[((st.calm ? t >> 4 : t >> 2) + n * 2 + u.id) % 3], x = C.x0 + Math.round(w * [0.24, 0.72, 0.5][n]), top = C.top[Math.min(C.top.length - 1, x)]; if (top < 0) continue; const y = Math.round(top + (C.lo - top) * [0.2, 0.42, 0.78][n]);
    for (let j = 0; j < 7; j++) for (let i = 0; i < 6; i++) { const c = AURP[f[j][i]]; if (c) pxBox(g, X0 + x + i - 3, Y0 + y + j - 6, 1, 1, c); } }
}
function aurPoison(g, u, C, X0, Y0, t) { // bubbles come up out of it, swell and pop
  const w = C.x1 - C.x0 + 1, D = AURC.psn; if (w < 2) return;
  for (let n = 0; n < AURK.bub; n++) { const T = t + n * 14 + u.id * 5, c = Math.floor(T / 56), k = (T % 56) / 56, x = X0 + C.x0 + Math.round(w * (0.12 + 0.76 * aurH(c * 5 + n))) + (k > 0.3 && k < 0.6 ? 1 : 0), y = Math.round(Y0 + C.lo - (C.lo - Math.max(0, C.top[C.x0 + (w >> 1)])) * (0.25 + k * 1.05)), r = k < 0.25 ? 1 : k < 0.6 ? 2 : 3;
    if (k > 0.92) { [[-3, 0], [3, 0], [0, -3], [0, 3]].forEach(function (o) { pxBox(g, x + o[0], y + o[1], 1, 1, D[1]); }); continue; }
    g.fillStyle = D[0]; pxOval(g, x * 2, y * 2, r, r); g.fillStyle = D[1]; pxOval(g, x * 2, y * 2, r - 1, r - 1); pxBox(g, x - (r > 1 ? 1 : 0), y - (r > 1 ? 1 : 0), 1, 1, D[2]); }
}
function aurShock(g, u, C, X0, Y0, t) { // two crooked bolts climb over the body, new ones every few ticks: dark behind, yellow, a white heart
  const w = C.x1 - C.x0 + 1, h = C.lo - Math.max(0, C.top[C.x0 + (w >> 1)]), s = (st.calm ? t >> 4 : t >> 2) * 7 + u.id; if (w < 4) return;
  for (let n = 0; n < 2; n++) { let x = n ? C.x1 - Math.round(w * 0.3 * aurH(s)) : C.x0 + Math.round(w * 0.3 * aurH(s + 1)), y = C.lo - Math.round(h * 0.1); const d = n ? -1 : 1, p = [x, y];
    for (let i = 0; i < 4; i++) { x += (i & 1 ? -d : d) * (2 + Math.floor(aurH(s + n * 41 + i) * 4)); y -= Math.round(h * (0.16 + 0.12 * aurH(s + n * 23 + i))); p.push(x, y); }
    for (let L = 0; L < 3; L++) { g.fillStyle = AURC.elec[2 - L]; for (let i = 0; i + 3 < p.length; i += 2) if (L < 2 || i & 2) pxSeg(g, (X0 + p[i]) * 2, (Y0 + p[i + 1]) * 2, (X0 + p[i + 2]) * 2, (Y0 + p[i + 3]) * 2, L ? 1 : 3); } }
}
function aurOf(u) { let q = aurM.get(u); if (!q) aurM.set(u, q = {}); return q; } // kept beside it, not on it: the match never sees it
function aurIce(g, q, x, y, w, h, t, back) { // it closes from the ground up
  if (q.ice === undefined) q.ice = t; const W = Math.round((w + 4) / 0.72), H = h + 9, n = Math.round(H * Math.min(1, (t - q.ice + 1) / AURK.ice)); if (n > 0) g.drawImage(aurBlock(W, H, back), 0, H - n, W, n, (Math.round(x / 2) - (W >> 1)) * 2, (Math.round(y / 2) + 3 - n) * 2, W * 2, n * 2);
}
// Behind the body, before its rim. set, an, ft, row, x, y, px, sq: as it is about to be drawn (js/main.js drawUnit).
function auraBack(g, u, set, an, ft, row, x, y, px, sq, t) {
  if (u.dead) return; if (u.sts && u.sts[3] > 0) { const z = aurSize(set), k = px / 2; aurIce(g, aurOf(u), x, y, Math.round(z.w * k), Math.round(z.h * k), t, true); }
  if (u.power > 0) { const P = scPick(set, an, ft, row), p = { a: P.a, sx: P.sx, sy: P.sy }; aurPower(g, u, set, p, scGeo(p.a, set, x, y, px, sq), t); }
}
// Over the body. Returns what just happened, for its sound: 'broke' (a shield), 'thaw' (ice).
function auraFront(g, u, set, an, ft, row, x, y, px, sq, t) {
  if (u.dead) { const d = aurM.get(u); if (d) { d.s = 0; d.ice = d.burst = undefined; } return ''; } const s = u.sts, hurt = s && (s[1] > 0 || s[3] > 0 || s[4] > 0 || s[5] > 0); let q = aurM.get(u); if (!q && !hurt && !(u.shield > 0)) return ''; q = q || aurOf(u); let r = '';
  const z = aurSize(set), k = px / 2, w = Math.round(z.w * k), h = Math.round(z.h * k), cy = y - h; // the middle: half its height up from its feet
  if (hurt && !(s[3] > 0)) { const P = scPick(set, an, ft, row), a = P.a, c = aurCols(a, P.sx, P.sy), G = scGeo(a, set, x, y, px, sq), X0 = G.x / 2, Y0 = G.y / 2; if (G.w === a.fw * 2) { if (s[4] > 0) aurBurn(g, u, c, X0, Y0, t); if (s[5] > 0) aurPoison(g, u, c, X0, Y0, t); if (s[1] > 0 && (parSeize(u, t) || t % 20 < 4)) aurShock(g, u, c, X0, Y0, t); } }
  if (s && s[3] > 0) aurIce(g, q, x, y, w, h, t, false);
  else if (q.ice !== undefined) { q.ice = undefined; aurBreak(q, 'ice', x, cy, (w >> 1) + 3, (h >> 1) + 3, t); r = 'thaw'; }
  r = aurShield(g, u, q, x, cy, Math.max(12, (w >> 1) + 6), Math.max(13, (h >> 1) + 5), t) || r;
  if (q.burst) { if (t - q.burst.t >= AURK.burst || t < q.burst.t) q.burst = undefined; else aurShards(g, q.burst, t); } return r;
}
if (typeof module !== 'undefined') module.exports = { AURK: AURK, AURF: AURF, AURP: AURP, aurFlame: aurFlame, aurH: aurH };
