'use strict';
// ===== Attack warnings on the ground (v137) =====
// Where a move being wound up, a leap on its way down or an Ultimate's next strike is about to hurt. Until v137 these were
// flat see-through tints with smoothed edges and a one-pixel line, laid over whoever stood behind the caster.
//
// They are painted on the ground now, under everyone, and nothing in them is see-through: a shade is so many pixels in
// sixteen (pxTone, js/pixel.js). An enemy's is what you have to read: a red edge two pixels thick on a dark line, teeth
// along it pointing in at the danger, and inside it the move's own colour filling up from where the blow comes from; when
// it is full, the blow lands. In its last moments the edge blinks white. Yours is the same in blue without the teeth.
//
// How loud one is follows how much it matters to you (v138, warnHeat). The edge is always there and always the true reach.
// But only one you are standing in, or an Ultimate, is filled and toothed in full, and the ring under your own feet turns
// red with it; as you step out it sinks back to a thin line. So a fight of ten shows you the one patch of ground to leave.
// A teammate's attack can't hurt you and isn't yours to aim: only an Ultimate of theirs is shown, as a broken blue line,
// since you may want to follow it up; and a heal is a mint ring with crosses, a place to go to.
//
// k: how far the wind-up has come, 0 to 1. w: whose it is (warnWho). Positions and sizes are world units.
const WARNC = [['#ff4a40', '#4a0d18', '#ffd0c0'], ['#7cc8ff', '#12305a', '#e4f6ff'], ['#7cc8ff', '#12305a', '#e4f6ff']]; // edge, the dark under it, its blink: an enemy's, yours, a teammate's
const WARNH = ['#8dffc0', '#0f4a38']; // a heal's
let warnUlt = false, warnHot = 0; // the one being drawn is an Ultimate; how far on is the blow you stand under (0: none)
// How much an enemy's area matters to you, 0 to 1, from how far the middle of you stands outside its edge. A blow lands on
// your whole body, not on its middle (enemiesIn in js/game.js), so you are in it as soon as your side is over the edge.
// In the air or underground nothing can hit you: what you pass over is marked as near, and doesn't call for you to move.
function warnHeat(gap, k) {
  const H = S.human; if (H.dead) return warnUlt ? 0.6 : 0; gap -= H.r || 18; if (!targetable(H)) gap = Math.max(gap, 0.1); if (gap <= 0) { warnHot = Math.max(warnHot, k, 0.01); return 1; }
  const near = gap < 80 ? 0.6 * (1 - gap / 80) : 0; return warnUlt ? Math.max(0.6, near) : near;
}
function warnWho(u) { return u.team !== S.human.team ? 0 : u === S.human ? 1 : 2; }
function warnEdge(k, w, th) { return k > 0.82 && !st.calm && (S.t >> 1) & 1 && (w === 1 || w === 0 && th >= 0.6) ? WARNC[w][2] : WARNC[w][0]; }
// The shade a warning lies in: light all over, and the part already filled heavier in the move's colour.
function warnFill(w, k, col, all, part, th) {
  if (w === 2) return; const g = ctx; g.fillStyle = pxTone(WARNC[w][0], w ? 1 : th >= 1 ? 3 : th > 0.3 ? 2 : 1); all(g); if (k > 0) { g.fillStyle = pxTone(col, w ? 3 : 2 + Math.round(4 * th)); part(g); }
}
// with: the other circles of the same volley. What lies inside one of those is left out of the edge, so six strikes that
// overlap read as one patch of ground to be off, not as a tangle of rings.
function warnCircle(x, y, r, k, w, col, others, heat) { // heat: worked out already, for a circle that is one of a row
  const g = ctx, X = Math.round(x / 2) * 2, Y = Math.round(y / 2) * 2, R = Math.round(r / 2) * 2, th = w ? 0 : heat !== undefined ? heat : warnHeat(Math.hypot(S.human.x - x, S.human.y - y) - r, k), e = warnEdge(k, w, th), q = Math.round(R * k / 2) * 2, thin = !w && th < 0.3;
  if (others && others.length > 1) return warnPatch(X, Y, R, k, w, col, e, others, th);
  if (w === 2) { g.fillStyle = pxTone(WARNC[2][1], 8); pxCircle(g, X, Y + 2, R, 1, [10, 8, S.t * 0.5]); g.fillStyle = e; pxCircle(g, X, Y, R, 1, [10, 8, S.t * 0.5]); return; }
  warnFill(w, k, col, function (g) { pxOval(g, X, Y, R / 2 - 1, R / 2 - 1); }, function (g) { pxOval(g, X, Y, q / 2, q / 2); }, th);
  if (q > 6) { g.fillStyle = col; pxBand(g, X, Y, q, q, 1); } // the front of the fill, running out to the edge
  if (!thin) { g.fillStyle = pxTone(e, 8); pxBand(g, X, Y, R - 4, R - 4, 2); } // a rim of half shade inside the edge
  g.fillStyle = WARNC[w][1]; pxBand(g, X, Y, R + 2, R + 2, 1); g.fillStyle = e; pxBand(g, X, Y, R, R, thin ? 1 : 2);
  if (w === 0 && R > 30) { const n = Math.max(8, Math.round(R / 9)); for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * 6.2832, c = Math.cos(a), s = Math.sin(a); if (thin) { pxSq(g, X + c * (R - 4), Y + s * (R - 4), 2); continue; } pxSq(g, X + c * (R - 5), Y + s * (R - 5), 3); pxSq(g, X + c * (R - 10), Y + s * (R - 10), 2); if (th >= 1) pxSq(g, X + c * (R - 14), Y + s * (R - 14), 1); } }
}
function warnPatch(X, Y, R, k, w, col, e, others, th) {
  const g = ctx, c = circPts(R / 2), out = function (x, y) { for (let i = 0; i < others.length; i++) { const o = others[i], dx = x - o.x, dy = y - o.y; if (Math.abs(o.x - X) + Math.abs(o.y - Y) > 3 && dx * dx + dy * dy < (o.r - 1) * (o.r - 1)) return false; } return true; };
  const rim = function (th, off, dash) { g.beginPath(); for (let i = 0; i < c.length; i += 3) { if (dash && ((c[i + 2] + 3.1416) * R / 9 & 1)) continue; const px = X + c[i] * 2, py = Y + c[i + 1] * 2; if (!out(px, py)) continue; const m = 1 + off / R; g.rect(Math.round((X + c[i] * 2 * m) / 2) * 2 - (th > 1 ? 2 : 0), Math.round((Y + c[i + 1] * 2 * m) / 2) * 2 - (th > 1 ? 2 : 0), th * 2, th * 2); } g.fill(); };
  if (w === 2) { g.fillStyle = e; rim(1, 0, true); return; }
  warnFill(w, k, col, function (g) { pxOval(g, X, Y, R / 2 - 1, R / 2 - 1); }, function (g) { pxOval(g, X, Y, Math.round(R * k / 2), Math.round(R * k / 2)); }, th);
  g.fillStyle = WARNC[w][1]; rim(1, 4); g.fillStyle = e; rim(!w && th < 0.3 ? 1 : 2, 0);
  if (w === 0 && th >= 0.3) for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832, cs = Math.cos(a), s = Math.sin(a); if (!out(X + cs * R, Y + s * R)) continue; pxSq(g, X + cs * (R - 5), Y + s * (R - 5), 3); pxSq(g, X + cs * (R - 10), Y + s * (R - 10), 2); }
}
// A spray, a swing or a volley: a slice of a circle, h either side of the way a. It takes whoever has their middle inside
// its sides, and anyone touching whoever makes it (br: how wide they are).
function warnFan(x, y, r, a, h, k, w, col, br) {
  const da = Math.abs(((Math.atan2(S.human.y - y, S.human.x - x) - a) % 6.2832 + 9.4248) % 6.2832 - 3.1416), hd = Math.hypot(S.human.x - x, S.human.y - y), th = w ? 0 : warnHeat(hd < (br || 0) + (S.human.r || 18) ? -1 : Math.max(hd - r, da > h ? hd * Math.sin(Math.min(1.5708, da - h)) + (S.human.r || 18) : -1), k), thin = !w && th < 0.3;
  const g = ctx, e = warnEdge(k, w, th), P = function (R) { const p = [x, y], n = Math.max(3, Math.ceil(h * 2 * R / 14)); for (let i = 0; i <= n; i++) { const b = a - h + h * 2 * i / n; p.push(x + Math.cos(b) * R, y + Math.sin(b) * R); } return p; };
  const side = function (g, R, th, o) { [a - h, a + h].forEach(function (b, i) { const m = i ? -o : o; pxSeg(g, x + Math.sin(b) * m, y - Math.cos(b) * m, x + Math.cos(b) * R + Math.sin(b) * m, y + Math.sin(b) * R - Math.cos(b) * m, th); }); };
  if (w === 2) { g.fillStyle = e; pxCircle(g, x, y, r, 1, [10, 8, S.t * 0.5], a - h, a + h); [a - h, a + h].forEach(function (b) { pxLine(g, x, y, x + Math.cos(b) * r, y + Math.sin(b) * r, 1, [10, 8]); }); return; }
  warnFill(w, k, col, function (g) { pxPoly(g, P(r)); }, function (g) { pxPoly(g, P(r * k)); }, th);
  if (k > 0.05) { g.fillStyle = col; pxCircle(g, x, y, r * k, 1, null, a - h, a + h); }
  if (!thin) { g.fillStyle = pxTone(e, 8); pxCircle(g, x, y, r - 4, 2, null, a - h, a + h); }
  g.fillStyle = WARNC[w][1]; side(g, r, 1, 3); pxCircle(g, x, y, r + 2, 1, null, a - h, a + h); g.fillStyle = e; side(g, r, thin ? 1 : 2, 0); pxCircle(g, x, y, r, thin ? 1 : 2, null, a - h, a + h);
  if (w === 0) { const n = Math.max(2, Math.round(r * h * 2 / 40)); for (let i = 0; i < n; i++) { const b = a - h + h * 2 * (i + 0.5) / n, c = Math.cos(b), s = Math.sin(b); if (thin) { pxSq(g, x + c * (r - 4), y + s * (r - 4), 2); continue; } pxSq(g, x + c * (r - 5), y + s * (r - 5), 3); pxSq(g, x + c * (r - 10), y + s * (r - 10), 2); if (th >= 1) pxSq(g, x + c * (r - 14), y + s * (r - 14), 1); } }
}
// A line move (a beam, a charge, an eruption, an Ultimate's shot): as wide as what it really hits, from p to q along
// (ax, ay), hw either side, with arrowheads running down it the way it will go. s0, s1: what hurts is something
// round and hw wide that goes from s0 to s1. Without them it is a beam: that takes whoever has their middle between its
// ends, and its light is drawn 8 wider than it hurts.
function warnLane(x, y, ax, ay, p, q, hw, k, w, col, s0, s1) {
  const hx = S.human.x - x, hy = S.human.y - y, al = hx * ax + hy * ay, th = w ? 0 : warnHeat(s1 === undefined ? Math.max(Math.max(p - al, al - q) + (S.human.r || 18), Math.abs(hy * ax - hx * ay) - hw + 8) : Math.hypot(Math.max(0, s0 - al, al - s1), hy * ax - hx * ay) - hw, k), thin = !w && th < 0.3;
  const g = ctx, e = warnEdge(k, w, th), nx = -ay, ny = ax, C = function (d, o) { return [x + ax * d + nx * o, y + ay * d + ny * o]; }, box = function (d0, d1, o) { return C(d0, o).concat(C(d1, o), C(d1, -o), C(d0, -o)); };
  const line = function (g, o, th, dash) { [o, -o].forEach(function (m) { const s = C(p, m), t = C(q, m); if (dash) pxLine(g, s[0], s[1], t[0], t[1], th, dash); else pxSeg(g, s[0], s[1], t[0], t[1], th); }); };
  if (w === 2) { g.fillStyle = e; line(g, hw, 1, [10, 8]); return; }
  const m = p + (q - p) * k; warnFill(w, k, col, function (g) { pxPoly(g, box(p, q, hw)); }, function (g) { pxPoly(g, box(p, m, hw)); }, th);
  g.fillStyle = col; { const s = C(m, hw), t = C(m, -hw); pxSeg(g, s[0], s[1], t[0], t[1], 1); }
  const gap = 56, f = Math.min(hw * 0.6, 16); g.fillStyle = pxTone(e, w ? 8 : thin ? 6 : 12); for (let d = p + 20 + (S.t * 2.4) % gap; d < q - 6; d += gap) { const t = C(d + f, 0), l = C(d, f), r = C(d, -f), t2 = C(d + f - 8, 0), l2 = C(d - 8, f), r2 = C(d - 8, -f); pxPoly(g, l.concat(t, r, r2, t2, l2)); }
  g.fillStyle = WARNC[w][1]; line(g, hw + 3, 1); g.fillStyle = e; line(g, hw, thin ? 1 : 2);
  { const s = C(q, hw), t = C(q, -hw), s2 = C(q + 3, hw), t2 = C(q + 3, -hw); g.fillStyle = WARNC[w][1]; pxSeg(g, s2[0], s2[1], t2[0], t2[1], 1); g.fillStyle = e; pxSeg(g, s[0], s[1], t[0], t[1], thin ? 1 : 2); }
}
// Where a wall of rock will come up: its rocks' places, cracking open. It hurts along the whole row, a little past the rocks.
function warnWall(x, y, ax, ay, n, gap, r, k, w) {
  const hx = S.human.x - x, hy = S.human.y - y, th = w ? 0 : warnHeat(Math.max(Math.hypot(hx, hy) - (n - 1) / 2 * gap - r - 20, Math.abs(hx * ax + hy * ay) - r - 6), k);
  for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * gap; warnCircle(x - ay * o, y + ax * o, r, k, w, WARNC[w][0], null, th); }
}
// A heal on its way, a teammate's or your own: a broken ring that turns slowly, and crosses standing in it.
function warnHelp(x, y, r, k) {
  const g = ctx, X = Math.round(x / 2) * 2, Y = Math.round(y / 2) * 2, R = Math.round(r / 2) * 2; g.fillStyle = pxTone(WARNH[1], 10); pxCircle(g, X, Y + 2, R, 1, [14, 8, S.t * 0.4]); g.fillStyle = WARNH[0]; pxCircle(g, X, Y, R, k > 0.7 ? 2 : 1, [14, 8, S.t * 0.4]);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832 + 0.5, d = R * (i & 1 ? 0.72 : 0.42), px = Math.round((X + Math.cos(a) * d) / 2) * 2, py = Math.round((Y + Math.sin(a) * d - k * 14) / 2) * 2; g.fillStyle = WARNH[1]; g.fillRect(px - 6, py - 2, 14, 6); g.fillRect(px - 2, py - 6, 6, 14); g.fillStyle = WARNH[0]; g.fillRect(px - 4, py, 10, 2); g.fillRect(px, py - 4, 2, 10); }
}
// All of them, once a frame, before anyone standing there is drawn (main.js render). A caster out of the picture still
// warns of what reaches into it; one hidden in tall grass or fog does not give itself away.
function drawWarns() {
  warnHot = 0; const show = function (w, mv) { warnUlt = !!mv.ult; return w !== 2 || warnUlt; };
  for (let i = 0; i < S.units.length; i++) { const u = S.units[i], A = u.air, C = u.cast; if (!(A || C) || u.dead || !seen(u.x, u.y, 700) || hidden(S, S.human.team, u)) continue;
    if (A && A.mv) { if (show(warnWho(u), A.mv)) warnCircle(A.tx, A.ty, A.r || 34, A.t / A.T, warnWho(u), TCOL[A.mv.t]); } else if (A) ring(A.tx, A.ty, 34, TEAMC[u.team], 2, [8, 6, S.t * 0.5]); // off a launch pad: no blow, only where it comes down
    if (C && C.mv && show(warnWho(u), C.mv)) warnCast(u, C); else if (C && C.mv && C.mv.k === 'heal') warnHelp(u.x, u.y, 260, 1 - C.t / C.t0); }
  for (let i = 0; i < S.zones.length; i++) { const z = S.zones[i]; if ((z.team === S.human.team || !fogged(z.x, z.y)) && seen(z.x, z.y, z.r) && show(z.team !== S.human.team ? 0 : z.src === S.human ? 1 : 2, z.mv)) warnCircle(z.x, z.y, z.r, 1 - z.t / z.t0, z.team !== S.human.team ? 0 : z.src === S.human ? 1 : 2, TCOL[z.mv.t], S.zones.filter(function (o) { return o.src === z.src && o.mv === z.mv; })); }
}
function warnCast(u, C) {
  const mv = C.mv, q = mv.q, m = mv.k, k = 1 - C.t / C.t0, w = warnWho(u), tc = xCol(mv), an = Math.atan2(C.ay, C.ax), x = u.x, y = u.y;
  const to = function () { let tx = C.tx, ty = C.ty; const d = Math.hypot(tx - x, ty - y); if (d > q.reach) { tx = x + (tx - x) / d * q.reach; ty = y + (ty - y) / d * q.reach; } return [tx, ty]; };
  if (w && (m === 'rally' || m === 'heal')) warnHelp(x, y, q.ally || 260, k);
  if (m === 'nova' || m === 'rally') { if (w !== 2 || m === 'nova') warnCircle(x, y, q.r, k, w, tc); }
  else if (m === 'cone') warnFan(x, y, q.range, an, q.half, k, w, tc, u.r);
  else if (m === 'beam') warnLane(x, y, C.ax, C.ay, 0, q.len, q.w + 8, k, w, tc);
  else if (m === 'erupt') warnLane(x, y, C.ax, C.ay, Math.max(0, 60 - q.r), 60 + (q.n - 1) * 64 + q.r, q.r, k, w, tc, 60, 60 + (q.n - 1) * 64);
  else if (m === 'dash') warnLane(x, y, C.ax, C.ay, 0, q.spd * q.t + (u.r || 20) + 6, (u.r || 20) + 6, k, w, tc, 0, q.spd * q.t);
  else if (mv.ult && (m === 'shot' || m === 'hex' || m === 'hook')) warnLane(x, y, C.ax, C.ay, 0, Math.min(900, q.spd * q.life), q.r + 12, k, w, tc, 0, Math.min(900, q.spd * q.life));
  else if (mv.ult && (m === 'multi' || m === 'flurry' || m === 'melee')) warnFan(x, y, m === 'multi' ? Math.min(900, q.spd * q.life) : q.range, an, m === 'multi' ? (q.count - 1) / 2 * 0.17 + 0.08 : q.arc, k, w, tc, m === 'multi' ? 0 : u.r);
  else if (m === 'rain') warnCircle(C.tx, C.ty, 130, k, w, tc);
  else if (m === 'wall') { const p = to(); warnWall(p[0], p[1], C.ax, C.ay, q.n, q.gap, q.r, k, w); }
  else if (m === 'leap' || m === 'air' || m === 'burrow' || m === 'blink') { const p = to(); warnCircle(p[0], p[1], q.r, k, w, tc); }
}
