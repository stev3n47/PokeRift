// The maps, as data (docs/adr/0003-map-as-data.md), and the lane geometry the simulation and the renderer share. No DOM.
// Loaded before game.js. Coordinates are world units, y down. Every map is the same for both teams turned half a circle
// about its centre: (x, y) for blue is (W - x, H - y) for red. Lanes run from the blue base to the red base, so a red
// structure at distance s along a lane stands where a blue one at (lane length - s) would stand, turned.
'use strict';

// ----- lane geometry -----
// A lane is a polyline. prepLane adds its segments: start (ax, ay), unit tangent (ux, uy), unit normal (nx, ny: the
// tangent turned a quarter clockwise, so on a lane running right it points down), length, and distance from the lane's
// start (s0). The tangent is a plain division, so a lane along an axis has a tangent of exactly 1 and 0 and the sums
// below come out exactly as they would without the geometry.
function prepLane(L) {
  const P = L.pts, segs = []; let s = 0;
  for (let i = 0; i + 1 < P.length; i++) {
    const ax = P[i][0], ay = P[i][1], dx = P[i + 1][0] - ax, dy = P[i + 1][1] - ay, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
    segs.push({ ax: ax, ay: ay, ux: ux, uy: uy, nx: -uy, ny: ux, len: len, s0: s }); s += len;
  }
  L.segs = segs; L.len = s;
  return L;
}
function laneSeg(L, s) { const G = L.segs; let i = 0; while (i < G.length - 1 && s > G[i].s0 + G[i].len) i++; return G[i]; }
// The point at distance s along a lane, moved off to its side by off (along the normal).
function lanePoint(L, s, off) {
  const g = laneSeg(L, s), d = s - g.s0, o = off || 0;
  return { x: g.ax + g.ux * d + g.nx * o, y: g.ay + g.uy * d + g.ny * o, tx: g.ux, ty: g.uy, nx: g.nx, ny: g.ny };
}
// The nearest point of a lane to (x, y): its distance along the lane (s), the signed distance to its side (d, along the
// normal), the point itself (px, py) and that segment's tangent and normal.
function laneProject(L, x, y) {
  let best = null, bd = Infinity;
  for (let i = 0; i < L.segs.length; i++) {
    const g = L.segs[i], ex = x - g.ax, ey = y - g.ay, t = Math.max(0, Math.min(g.len, ex * g.ux + ey * g.uy));
    const px = g.ax + g.ux * t, py = g.ay + g.uy * t, q = (x - px) * (x - px) + (y - py) * (y - py);
    if (q < bd) { bd = q; best = { s: g.s0 + t, d: (x - px) * g.nx + (y - py) * g.ny, px: px, py: py, tx: g.ux, ty: g.uy, nx: g.nx, ny: g.ny, seg: i }; }
  }
  return best;
}
// Distance from (x, y) to the nearest point of a lane.
function laneDist(L, x, y) { const p = laneProject(L, x, y); return Math.hypot(x - p.px, y - p.py); }

// ----- building a map -----
// A map is written for the blue side; buildMap adds red's half by turning each blue thing about the centre.
// structs: { k: 'tow' | 'inhib' | 'core', lane, s (distance from blue's end of the lane) or x, y, hp, o (order: 0 falls first) }
// camps: { dex, n, x, y, sz } for blue's side; a camp with mid: true sits on the line between the halves and has no twin.
function buildMap(m) {
  m.lanes.forEach(prepLane);
  const turn = function (x, y) { return { x: m.W - x, y: m.H - y }; };
  m.bases = [m.base, turn(m.base.x, m.base.y)];
  m.structDefs = [0, 1].map(function (team) {
    return m.structs.map(function (d) {
      let x = d.x, y = d.y;
      if (d.lane !== undefined && x === undefined) { const L = m.lanes[d.lane], p = lanePoint(L, team ? L.len - d.s : d.s); x = p.x; y = p.y; }
      else if (team) { const p = turn(x, y); x = p.x; y = p.y; }
      return { k: d.k, ln: d.lane, s: d.lane !== undefined ? (team ? m.lanes[d.lane].len - d.s : d.s) : undefined, o: d.o, hp: d.hp, x: x, y: y };
    });
  });
  const camps = [];
  m.campDefs.forEach(function (c) { camps.push(c); if (!c.mid) { const p = turn(c.x, c.y); camps.push(Object.assign({}, c, { x: p.x, y: p.y, side: 1 })); } });
  m.camps = camps;
  return m;
}

const MAPS = {
  // One lane left to right, jungle above and below, a river down the middle with the boss at its top.
  skirmish: buildMap({
    id: 'skirmish', name: 'Skirmish', rules: 'skirmish', W: 3600, H: 1000, baseR: 175, zoneR: 150,
    // Skirmish-only shorthands the AI and the art still use: the lane's height, its half-width and the river's x.
    LY: 500, LH: 150, RX: 1800,
    base: { x: 170, y: 500 },
    lanes: [{ id: 'mid', pts: [[0, 500], [3600, 500]] }],
    // Structures fall in order: outer tower, inner tower, core. Only the front one can be damaged or scored at.
    structs: [{ k: 'tow', lane: 0, s: 1350, hp: 3000, o: 0 }, { k: 'tow', lane: 0, s: 860, hp: 3500, o: 1 }, { k: 'core', lane: 0, s: 430, hp: 4500, o: 2 }],
    // Wild Pokémon camps. The boss sits alone at the top of the river and rewards the whole team.
    campDefs: [
      { dex: 659, n: 2, x: 1130, y: 205, sz: 'small' },
      { dex: 272, n: 1, x: 1520, y: 830, sz: 'big' },
      { dex: 143, n: 1, x: 1800, y: 165, sz: 'boss', mid: true }
    ]
  })
};
