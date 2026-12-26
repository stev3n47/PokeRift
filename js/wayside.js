'use strict';
// ===== Along the Rift's roads and through its jungle (v160) =====
// The ground itself, the worn paving and the tracks, is js/ground.js (mapTer, riftRoad, PATHS). Here is what lies on the
// roads and stands beside them, and the places you come to between the camps. As on Skirmish's road, what you pass tells you
// where you are: a well and a shrine by the inner towers, stores behind the outer ones, stakes, carts, craters and spent
// arrows before the river; a ruin, a woodcutter's clearing, a ring of toadstools and a traveller's camp in the jungle. All of
// it is laid for blue's half and again for red's, reflected in the river as everything on the map is. Only looks.

// The place s along lane L and v to its right, in art pixels, as { x, y, ux, uy }; s in world units.
function laneSpot(L, s, v) { const g = laneSeg(L, s), t = s - g.s0; return { x: (g.ax + g.ux * t) / 2 + g.nx * v, y: (g.ay + g.uy * t) / 2 + g.ny * v, ux: g.ux, uy: g.uy }; }
// Where along each lane its towers stand and it meets the river: [inner tower, outer tower, river], on blue's half.
function laneMarks(M) { return M.lanes.map(function (L, i) { const D = M.structDefs[0].filter(function (d) { return d.k === 'tow' && d.ln === i; }).map(function (d) { return d.s; }).sort(function (a, b) { return a - b; }); return [D[1], D[2], L.len / 2]; }); }
function riftTurn(s, x, y) { return s ? [y, x] : [x, y]; }
// On the ground: ruts either side of the paving, loose slabs, and before the river craters, puddles and arrows.
function riftPaint(o) {
  const K = roadKit(o), D = GRD.R.dirt, H = gHash, rd = Math.round, MK = laneMarks(o.M);
  o.M.lanes.forEach(function (L, n) { const m = MK[n], war = m[2] - m[1]; for (let t = 0; t < 2; t++) {
    for (let s = 200, k = 0; s < m[2] - 90; s += 2, k++) for (let i = 0; i < 2; i++) { const w = GRD.noise(k / 17, i + n * 3, 171 + t); if (w < 0.5) continue; const p = laneSpot(L, s, (i ? 15 : -15) + Math.sin(k / 31 + i) * 2), q = riftTurn(t, p.x, p.y), x = rd(q[0]), y = rd(q[1]), up = Math.abs(t ? p.uy : p.ux) > 0.5; // two pixels wide, lit on the side away from the sun
      if (!K.bare(x, y) || !K.bare(x + (up ? 0 : 2), y + (up ? 2 : 0))) continue; K.box(x, y, up ? 1 : 2, up ? 2 : 1, D[H(k, i, 172) < 0.3 ? 3 : 4]); if (w > 0.57 && k % 5 < 4) K.box(x + (up ? 0 : 2), y + (up ? 2 : 0), 1, 1, D[8]); }
    for (let i = 0; i < 16; i++) { const p = laneSpot(L, m[0] * 0.5 + H(i, n, 173 + t) * (m[2] - m[0] * 0.5 - 160), (H(i, n, 174 + t) - 0.5) * 44), q = riftTurn(t, p.x, p.y); K.slab(rd(q[0]), rd(q[1]), 4 + (H(i, n, 175) * 4 | 0)); }
    [[0.3, 13, 10], [0.52, -14, 12], [0.66, 9, 8], [0.42, -19, 7]].forEach(function (c, i) { const p = laneSpot(L, m[1] + war * c[0], c[1] * (n & 1 ? -1 : 1)), q = riftTurn(t, p.x, p.y); K.crater(rd(q[0]), rd(q[1]), c[2], i); });
    for (let i = 0; i < 8; i++) { const p = laneSpot(L, m[1] + war * (0.2 + H(i, n, 176 + t) * 0.55), (H(i, n, 177 + t) - 0.5) * 50), q = riftTurn(t, p.x, p.y); K.arrow(rd(q[0]), rd(q[1]), t ? -1 : 1, 6 + (H(i, n, 178) * 3 | 0), t ? '#d65a4b' : '#3a86da'); } } });
}
// What stands beside the lanes: [what, its look, where (from 0 at the inner tower by 1 at the outer to 2 at the river), which
// side]. A rail fence runs across the picture, so it stands only where the road does; elsewhere old stones take its place.
const WAYSIDE = [['well', 0, 0.16, -1], ['fence', 0, 0.25, -1], ['fence', 2, 0.33, -1], ['shrine', 0, 0.2, 1], ['fence', 2, 0.3, 1], ['fence', 0, 0.38, 1], ['signpost', 0, 0.55, -1], ['crates', 0, 0.8, 1], ['crates', 2, 0.9, -1], ['log', 0, 0.68, 1], ['stakes', 0, 1.22, -1], ['stakes', 2, 1.3, -1], ['stakes', 2, 1.24, 1], ['stakes', 0, 1.42, 1], ['cart', 0, 1.5, -1], ['wheel', 0, 1.56, 1], ['wheel', 2, 0.62, 1]];
// The jungle's own places, in world units on blue's half: things about a middle, [what, its look, dx, dy] in art pixels.
const PLACES = [
  { x: 690, y: 1330, L: [['pillar', 0, -30, -14], ['pillar', 1, 4, -22], ['pillar', 0, 33, -10], ['block', 0, -36, 8], ['block', 1, 28, 14], ['rune', 0, 0, -8], ['fern', 1, -20, 16], ['fern', 2, 42, 2], ['bush', 1, -46, -4]] }, // a ruin
  { x: 1050, y: 2750, L: [['stump', 0, -22, -8], ['stump', 1, 4, -15], ['stump', 0, 24, -4], ['log', 0, -6, 6], ['log', 1, 18, 14], ['cart', 0, -30, 12], ['mushrooms', 0, 34, 10]] }, // a woodcutter's clearing
  { x: 1290, y: 1880, L: [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return [i % 4 === 3 ? 'fern' : 'mushrooms', i, Math.round(Math.cos(i * 0.785 + 0.3) * 26), Math.round(Math.sin(i * 0.785 + 0.3) * 15)]; }) }, // a ring of toadstools
  { x: 2020, y: 2960, L: [['crates', 0, -16, -10], ['cart', 0, 14, -12], ['log', 0, -10, 10], ['log', 1, 16, 12], ['wheel', 0, 32, -2], ['stump', 0, -32, 4]] } // a traveller's camp
];
// Is art pixel (x, y) within d of one of them? What is strewn about at random keeps out.
function placeNear(x, y, d) { return PLACES.some(function (P) { return hyp(P.x / 2 - x, (P.y / 2 - y) * 1.4) < d || hyp(P.y / 2 - x, (P.x / 2 - y) * 1.4) < d; }); }
function riftSide(o) {
  const M = o.M, has = STK.models(), hl = M.laneW / 4, MK = laneMarks(M), at = o.at;
  roadLamps(M).forEach(function (q) { o.put('lantern', 0, q.x / 2, q.y / 2); });
  decks(M).forEach(function (d) { for (let i = -2; i < 3; i++) [-1, 1].forEach(function (e) { const u = i * 17, v = e * (d.hv - 1.5); o.put('bollard', 0, d.x + d.ux * u - d.uy * v, d.y + d.uy * u + d.ux * v + 1); }); }); // bollards along the bridges (v164)
  const grass = function (x, y) { const k = at(x, y); return k === TE.LAWN || k === TE.WOOD; }, ok = function (x, y, d) { return grass(x, y) && grass(x - 13, y - 1) && grass(x + 13, y - 1) && !blockedAt(M, x * 2, y * 2) && !o.near(M.camps, x, y, d) && !o.near(M.solid, x, y, 22) && !o.near(M.bases, x, y, M.baseR / 2 + 20) && brushAt(M, x * 2, y * 2) < 0; };
  M.lanes.forEach(function (L, n) { const m = MK[n]; for (let t = 0; t < 2; t++) WAYSIDE.forEach(function (q, i) { const f = q[2], s = f < 1 ? m[0] + (m[1] - m[0]) * f : m[1] + (m[2] - m[1]) * (f - 1), e = n & 1 ? -q[3] : q[3], p = laneSpot(L, s, e * (hl + 11)), a = riftTurn(t, p.x, p.y), c = laneSpot(L, s, 0), b = riftTurn(t, c.x, c.y), ux = t ? p.uy : p.ux;
    let k = q[0]; if (k === 'fence' && Math.abs(ux) < 0.8) { if (i % 2) return; k = 'block'; } if (!has[k]) return; const y = a[1] + (a[1] > b[1] + 8 ? 9 : Math.abs(a[1] - b[1]) < 8 ? 6 : 0); if (ok(a[0], y, 56)) o.put(k, q[1] + t, a[0], y); }); });
  PLACES.forEach(function (P) { for (let t = 0; t < 2; t++) { const c = riftTurn(t, P.x / 2, P.y / 2); P.L.forEach(function (q) { const x = c[0] + (t ? -q[2] : q[2]), y = c[1] + q[3]; if (has[q[0]] && ok(x, y, 40)) o.put(q[0], q[1] + t, x, y); }); } });
}
if (typeof module !== 'undefined') module.exports = { WAYSIDE: WAYSIDE, PLACES: PLACES, laneSpot: laneSpot, laneMarks: laneMarks };
