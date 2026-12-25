'use strict';
// ===== Attack warnings on the ground (v137) =====
// Where a move being wound up, a leap on its way down or an Ultimate's next strike is about to hurt. Until v137 these were
// flat see-through tints with smoothed edges and a one-pixel line, laid over whoever stood behind the caster.
//
// They are painted on the ground now, under everyone, and nothing in them is see-through: a shade is so many pixels in
// sixteen (pxTone, js/pixel.js). An enemy's is what you have to read: a red edge two pixels thick on a dark line, teeth
// along it pointing in at the danger, and inside it the move's own colour filling up from where the blow comes from; when
// it is full, the blow lands. In its last moments the edge blinks white. Yours is the same in blue without the teeth. A
// teammate's can't hurt you and isn't yours to aim, so it is only a broken blue line: ten Pokémon casting at once used to
// lay ten tints over the fight.
//
// k: how far the wind-up has come, 0 to 1. w: whose it is (warnWho). Positions and sizes are world units.
const WARNC = [['#ff4a40', '#4a0d18', '#ffd0c0'], ['#7cc8ff', '#12305a', '#e4f6ff'], ['#7cc8ff', '#12305a', '#e4f6ff']]; // edge, the dark under it, its blink: an enemy's, yours, a teammate's
function warnWho(u) { return u.team !== S.human.team ? 0 : u === S.human ? 1 : 2; }
function warnEdge(k, w) { return k > 0.82 && (S.t >> 1) & 1 && w < 2 ? WARNC[w][2] : WARNC[w][0]; }
// The shade a warning lies in: light all over, and the part already filled heavier in the move's colour.
function warnFill(w, k, col, all, part) {
  if (w === 2) return; const g = ctx; g.fillStyle = pxTone(WARNC[w][0], w ? 1 : 2); all(g); if (k > 0) { g.fillStyle = pxTone(col, w ? 4 : 6); part(g); }
}
// with: the other circles of the same volley. What lies inside one of those is left out of the edge, so six strikes that
// overlap read as one patch of ground to be off, not as a tangle of rings.
function warnCircle(x, y, r, k, w, col, others) {
  const g = ctx, X = Math.round(x / 2) * 2, Y = Math.round(y / 2) * 2, R = Math.round(r / 2) * 2, e = warnEdge(k, w), q = Math.round(R * k / 2) * 2;
  if (others && others.length > 1) return warnPatch(X, Y, R, k, w, col, e, others);
  if (w === 2) { g.fillStyle = pxTone(WARNC[2][1], 8); pxCircle(g, X, Y + 2, R, 1, [10, 8, S.t * 0.5]); g.fillStyle = e; pxCircle(g, X, Y, R, 1, [10, 8, S.t * 0.5]); return; }
  warnFill(w, k, col, function (g) { pxOval(g, X, Y, R / 2 - 1, R / 2 - 1); }, function (g) { pxOval(g, X, Y, q / 2, q / 2); });
  if (q > 6) { g.fillStyle = col; pxBand(g, X, Y, q, q, 1); } // the front of the fill, running out to the edge
  g.fillStyle = pxTone(e, 8); pxBand(g, X, Y, R - 4, R - 4, 2); // a rim of half shade inside the edge
  g.fillStyle = WARNC[w][1]; pxBand(g, X, Y, R + 2, R + 2, 1); g.fillStyle = e; pxBand(g, X, Y, R, R, 2);
  if (w === 0 && R > 30) { const n = Math.max(8, Math.round(R / 9)); for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * 6.2832, c = Math.cos(a), s = Math.sin(a); pxSq(g, X + c * (R - 5), Y + s * (R - 5), 3); pxSq(g, X + c * (R - 10), Y + s * (R - 10), 2); pxSq(g, X + c * (R - 14), Y + s * (R - 14), 1); } }
}
function warnPatch(X, Y, R, k, w, col, e, others) {
  const g = ctx, c = circPts(R / 2), out = function (x, y) { for (let i = 0; i < others.length; i++) { const o = others[i], dx = x - o.x, dy = y - o.y; if (Math.abs(o.x - X) + Math.abs(o.y - Y) > 3 && dx * dx + dy * dy < (o.r - 1) * (o.r - 1)) return false; } return true; };
  const rim = function (th, off, dash) { g.beginPath(); for (let i = 0; i < c.length; i += 3) { if (dash && ((c[i + 2] + 3.1416) * R / 9 & 1)) continue; const px = X + c[i] * 2, py = Y + c[i + 1] * 2; if (!out(px, py)) continue; const m = 1 + off / R; g.rect(Math.round((X + c[i] * 2 * m) / 2) * 2 - (th > 1 ? 2 : 0), Math.round((Y + c[i + 1] * 2 * m) / 2) * 2 - (th > 1 ? 2 : 0), th * 2, th * 2); } g.fill(); };
  if (w === 2) { g.fillStyle = e; rim(1, 0, true); return; }
  warnFill(w, k, col, function (g) { pxOval(g, X, Y, R / 2 - 1, R / 2 - 1); }, function (g) { pxOval(g, X, Y, Math.round(R * k / 2), Math.round(R * k / 2)); });
  g.fillStyle = WARNC[w][1]; rim(1, 4); g.fillStyle = e; rim(2, 0);
  if (w === 0) for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832, cs = Math.cos(a), s = Math.sin(a); if (!out(X + cs * R, Y + s * R)) continue; pxSq(g, X + cs * (R - 5), Y + s * (R - 5), 3); pxSq(g, X + cs * (R - 10), Y + s * (R - 10), 2); }
}
// A spray, a swing or a volley: a slice of a circle, h either side of the way a.
function warnFan(x, y, r, a, h, k, w, col) {
  const g = ctx, e = warnEdge(k, w), P = function (R) { const p = [x, y], n = Math.max(3, Math.ceil(h * 2 * R / 14)); for (let i = 0; i <= n; i++) { const b = a - h + h * 2 * i / n; p.push(x + Math.cos(b) * R, y + Math.sin(b) * R); } return p; };
  const side = function (g, R, th, o) { [a - h, a + h].forEach(function (b, i) { const m = i ? -o : o; pxSeg(g, x + Math.sin(b) * m, y - Math.cos(b) * m, x + Math.cos(b) * R + Math.sin(b) * m, y + Math.sin(b) * R - Math.cos(b) * m, th); }); };
  if (w === 2) { g.fillStyle = e; pxCircle(g, x, y, r, 1, [10, 8, S.t * 0.5], a - h, a + h); [a - h, a + h].forEach(function (b) { pxLine(g, x, y, x + Math.cos(b) * r, y + Math.sin(b) * r, 1, [10, 8]); }); return; }
  warnFill(w, k, col, function (g) { pxPoly(g, P(r)); }, function (g) { pxPoly(g, P(r * k)); });
  if (k > 0.05) { g.fillStyle = col; pxCircle(g, x, y, r * k, 1, null, a - h, a + h); }
  g.fillStyle = pxTone(e, 8); pxCircle(g, x, y, r - 4, 2, null, a - h, a + h);
  g.fillStyle = WARNC[w][1]; side(g, r, 1, 3); pxCircle(g, x, y, r + 2, 1, null, a - h, a + h); g.fillStyle = e; side(g, r, 2, 0); pxCircle(g, x, y, r, 2, null, a - h, a + h);
  if (w === 0) { const n = Math.max(2, Math.round(r * h * 2 / 40)); for (let i = 0; i < n; i++) { const b = a - h + h * 2 * (i + 0.5) / n, c = Math.cos(b), s = Math.sin(b); pxSq(g, x + c * (r - 5), y + s * (r - 5), 3); pxSq(g, x + c * (r - 10), y + s * (r - 10), 2); pxSq(g, x + c * (r - 14), y + s * (r - 14), 1); } }
}
// A line move (a beam, a charge, an eruption, an Ultimate's shot): as wide as what it really hits, from p to q along
// (ax, ay), hw either side, with arrowheads running down it the way it will go.
function warnLane(x, y, ax, ay, p, q, hw, k, w, col) {
  const g = ctx, e = warnEdge(k, w), nx = -ay, ny = ax, C = function (d, o) { return [x + ax * d + nx * o, y + ay * d + ny * o]; }, box = function (d0, d1, o) { return C(d0, o).concat(C(d1, o), C(d1, -o), C(d0, -o)); };
  const line = function (g, o, th, dash) { [o, -o].forEach(function (m) { const s = C(p, m), t = C(q, m); if (dash) pxLine(g, s[0], s[1], t[0], t[1], th, dash); else pxSeg(g, s[0], s[1], t[0], t[1], th); }); };
  if (w === 2) { g.fillStyle = e; line(g, hw, 1, [10, 8]); return; }
  const m = p + (q - p) * k; warnFill(w, k, col, function (g) { pxPoly(g, box(p, q, hw)); }, function (g) { pxPoly(g, box(p, m, hw)); });
  g.fillStyle = col; { const s = C(m, hw), t = C(m, -hw); pxSeg(g, s[0], s[1], t[0], t[1], 1); }
  const gap = 56, f = Math.min(hw * 0.6, 16); g.fillStyle = pxTone(e, w ? 8 : 12); for (let d = p + 20 + (S.t * 2.4) % gap; d < q - 6; d += gap) { const t = C(d + f, 0), l = C(d, f), r = C(d, -f), t2 = C(d + f - 8, 0), l2 = C(d - 8, f), r2 = C(d - 8, -f); pxPoly(g, l.concat(t, r, r2, t2, l2)); }
  g.fillStyle = WARNC[w][1]; line(g, hw + 3, 1); g.fillStyle = e; line(g, hw, 2);
  { const s = C(q, hw), t = C(q, -hw), s2 = C(q + 3, hw), t2 = C(q + 3, -hw); g.fillStyle = WARNC[w][1]; pxSeg(g, s2[0], s2[1], t2[0], t2[1], 1); g.fillStyle = e; pxSeg(g, s[0], s[1], t[0], t[1], 2); }
}
// Where a wall of rock will come up: its rocks' places, cracking open.
function warnWall(x, y, ax, ay, n, gap, r, k, w) {
  const e = warnEdge(k, w); for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * gap; warnCircle(x - ay * o, y + ax * o, r, k, w, WARNC[w][0]); }
}
// All of them, once a frame, before anyone standing there is drawn (main.js render). A caster out of the picture still
// warns of what reaches into it; one hidden in tall grass or fog does not give itself away.
function drawWarns() {
  for (let i = 0; i < S.units.length; i++) { const u = S.units[i], A = u.air, C = u.cast; if (!(A || C) || u.dead || !seen(u.x, u.y, 700) || hidden(S, S.human.team, u)) continue;
    if (A && A.mv) warnCircle(A.tx, A.ty, A.r || 34, A.t / A.T, warnWho(u), TCOL[A.mv.t]); else if (A) ring(A.tx, A.ty, 34, TEAMC[u.team], 2, [8, 6, S.t * 0.5]); // off a launch pad: no blow, only where it comes down
    if (C && C.mv) warnCast(u, C); }
  for (let i = 0; i < S.zones.length; i++) { const z = S.zones[i]; if ((z.team === S.human.team || !fogged(z.x, z.y)) && seen(z.x, z.y, z.r)) warnCircle(z.x, z.y, z.r, 1 - z.t / z.t0, z.team !== S.human.team ? 0 : z.src === S.human ? 1 : 2, TCOL[z.mv.t], S.zones.filter(function (o) { return o.src === z.src && o.mv === z.mv; })); }
}
function warnCast(u, C) {
  const mv = C.mv, q = mv.q, m = mv.k, k = 1 - C.t / C.t0, w = warnWho(u), tc = xCol(mv), an = Math.atan2(C.ay, C.ax), x = u.x, y = u.y;
  const to = function () { let tx = C.tx, ty = C.ty; const d = Math.hypot(tx - x, ty - y); if (d > q.reach) { tx = x + (tx - x) / d * q.reach; ty = y + (ty - y) / d * q.reach; } return [tx, ty]; };
  if (m === 'nova' || m === 'rally') warnCircle(x, y, q.r, k, w, tc);
  else if (m === 'cone') warnFan(x, y, q.range, an, q.half, k, w, tc);
  else if (m === 'beam') warnLane(x, y, C.ax, C.ay, 0, q.len, q.w + 8, k, w, tc);
  else if (m === 'erupt') warnLane(x, y, C.ax, C.ay, Math.max(0, 60 - q.r), 60 + (q.n - 1) * 64 + q.r, q.r, k, w, tc);
  else if (m === 'dash') warnLane(x, y, C.ax, C.ay, 0, q.spd * q.t, (u.r || 20) + 6, k, w, tc);
  else if (mv.ult && (m === 'shot' || m === 'hex' || m === 'hook')) warnLane(x, y, C.ax, C.ay, 0, Math.min(900, q.spd * q.life), q.r + 12, k, w, tc);
  else if (mv.ult && (m === 'multi' || m === 'flurry' || m === 'melee')) warnFan(x, y, m === 'multi' ? Math.min(900, q.spd * q.life) : q.range, an, m === 'multi' ? (q.count - 1) / 2 * 0.17 + 0.08 : q.arc, k, w, tc);
  else if (m === 'rain') warnCircle(C.tx, C.ty, 130, k, w, tc);
  else if (m === 'wall') { const p = to(); warnWall(p[0], p[1], C.ax, C.ay, q.n, q.gap, q.r, k, w); }
  else if (m === 'leap' || m === 'air' || m === 'burrow' || m === 'blink') { const p = to(); warnCircle(p[0], p[1], q.r, k, w, tc); }
}
