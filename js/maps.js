// The maps, as data (docs/adr/0003-map-as-data.md), and the lane geometry the simulation and the renderer share. No DOM.
// Loaded before game.js. Coordinates are world units, y down. Each map is the same for both teams: its sym says how red's
// half is made from blue's. 'point' turns it half a circle about the centre, (x, y) to (W - x, H - y). 'diag' reflects
// it across the diagonal from the top-left corner, (x, y) to (y, x), as on League of Legends' map, so both teams share the
// same top lane. 'mirror' reflects it left to right, (x, y) to (W - x, y) (the Stadium, whose middle is not at H / 2). Lanes run from the blue base to the red base and are the same reversed as reflected, so a red structure
// at distance s along a lane stands where a blue one at (lane length - s) would stand.
'use strict';
// The length of (a, b): Math.hypot to the last bit (V8's own steps), which makes a list of its arguments each time it is
// called. A Rift match asks for some 60,000 a second (v162). And every browser now gets the same answer: theirs differ in the last digit.
const hyp = function (a, b) { if (!(a > 0)) a = 0 - a; if (!(b > 0)) b = 0 - b; const m = a > b ? a : b; if (!(m > 0 && m < Infinity)) return a + b; a /= m; b /= m; return Math.sqrt(a * a + b * b) * m; };

// An object that lives through a match has all its fields from the start, and each is written twice before play (v162). A
// browser takes a field that has never changed for one that never will, and one that isn't there for one that never comes;
// it builds that into every function that reads the object, and throws them all away when it turns out wrong. The first
// knock-out, the first event or a first wet foot each cost some hundred functions, which then ran slowly until rebuilt.
// dec: the fields that start at a whole number and take decimals.
const supple = function (o, dec) { if (dec) dec.split(' ').forEach(function (k) { const v = o[k]; o[k] = 0.5; o[k] = v; }); Object.keys(o).forEach(function (k) { const v = o[k]; o[k] = typeof v === 'number' ? v + 1 : typeof v === 'boolean' ? !v : v ? null : 1; o[k] = v; }); return o; };

// ----- lane geometry -----
// A lane is a polyline. prepLane adds its segments: start (ax, ay), unit tangent (ux, uy), unit normal (nx, ny: the
// tangent turned a quarter clockwise, so on a lane running right it points down), length, and distance from the lane's
// start (s0). The tangent is a plain division, so a lane along an axis has a tangent of exactly 1 and 0 and the sums
// below come out exactly as they would without the geometry.
function prepLane(L) {
  const P = L.pts, segs = []; let s = 0;
  for (let i = 0; i + 1 < P.length; i++) {
    const ax = P[i][0], ay = P[i][1], dx = P[i + 1][0] - ax, dy = P[i + 1][1] - ay, len = hyp(dx, dy), ux = dx / len, uy = dy / len;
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
  let k = 0, bt = 0, bx = 0, by = 0, bd = Infinity; const G = L.segs; // (one object at the end, not one for each nearer piece: v162)
  for (let i = 0; i < G.length; i++) {
    const g = G[i], ex = x - g.ax, ey = y - g.ay, t = Math.max(0, Math.min(g.len, ex * g.ux + ey * g.uy));
    const px = g.ax + g.ux * t, py = g.ay + g.uy * t, q = (x - px) * (x - px) + (y - py) * (y - py);
    if (q < bd) { bd = q; k = i; bt = t; bx = px; by = py; }
  }
  if (bd === Infinity) return null; const g = G[k];
  return { s: g.s0 + bt, d: (x - bx) * g.nx + (y - by) * g.ny, px: bx, py: by, tx: g.ux, ty: g.uy, nx: g.nx, ny: g.ny, seg: k };
}
// The same, only the distance along the lane; and only the distance from (x, y) to the lane's nearest point.
function laneAt(L, x, y) {
  let k = 0, bt = 0, bd = Infinity; const G = L.segs;
  for (let i = 0; i < G.length; i++) { const g = G[i], t = Math.max(0, Math.min(g.len, (x - g.ax) * g.ux + (y - g.ay) * g.uy)), px = g.ax + g.ux * t, py = g.ay + g.uy * t, q = (x - px) * (x - px) + (y - py) * (y - py); if (q < bd) { bd = q; k = i; bt = t; } }
  return G[k].s0 + bt;
}
function laneDist(L, x, y) {
  let bx = 0, by = 0, bd = Infinity; const G = L.segs;
  for (let i = 0; i < G.length; i++) { const g = G[i], t = Math.max(0, Math.min(g.len, (x - g.ax) * g.ux + (y - g.ay) * g.uy)), px = g.ax + g.ux * t, py = g.ay + g.uy * t, q = (x - px) * (x - px) + (y - py) * (y - py); if (q < bd) { bd = q; bx = px; by = py; } }
  return hyp(x - bx, y - by);
}
// Towers, inhibitors and cores (the nexus).
function isStruct(u) { return u.k === 'tow' || u.k === 'core' || u.k === 'inhib'; }

// ----- what lies where: where water is, where leaves may fall -----
// The distance from (x, y) to the river's middle line (the Rift's river runs on the diagonal from the top-left corner).
// The Rift's thickets keep clear of it (wallAt); the rest is for the art.
// The Stadium has no river (Infinity).
function riverDist(M, x, y) { return M.river ? Math.abs(x - y) * Math.SQRT1_2 : M.deep ? Math.abs(x - M.RX) : Infinity; }
// The nearest lane's distance from (x, y).
function laneNear(M, x, y) { let d = Infinity; for (let i = 0; i < M.lanes.length; i++) d = Math.min(d, laneDist(M.lanes[i], x, y)); return d; }
// Open water: in the river, off the bridges and away from the boss dens. On Skirmish the river is deep (deepAt: nobody
// can walk in it) except for the ford between the bridge and the boss's den; the Rift's river is shallow all along, so
// Pokémon wade across it anywhere, as in League of Legends. The Stadium (no river, no M.deep) has no water at all.
function deepAt(M, x, y) { return !M.river && !!M.deep && Math.abs(x - M.RX) < M.deep.w && (y > M.deep.s || y < M.deep.n); }
function fordAt(M, x, y) { return !M.river && !!M.deep && Math.abs(x - M.RX) < M.deep.w && y > M.deep.fn && y < M.deep.fs; }
function waterAt(M, x, y) {
  if (!M.river) return deepAt(M, x, y) || fordAt(M, x, y);
  if (riverDist(M, x, y) > M.riverW / 2 - 6 || laneNear(M, x, y) < M.laneW / 2 + 24) return false;
  const bar = function (c, rx, ry) { return hyp((c.x - x) / rx, (c.y + 3 - y) / ry) < 1.1; }; // the sandbars a crab's burrow and a berry bush stand on (js/ground.js mapTer)
  return !M.camps.some(function (c) { return c.sz === 'boss' ? hyp(c.x - x, c.y - y) < 150 : c.sz === 'crab' && bar(c, 50, 32); }) && !(M.berries || []).some(function (b) { return bar(b, 40, 26); });
}
// The jungle: off the lanes, out of the river and outside the bases (none in the Stadium).
function inJungle(M, x, y) {
  if (!M.river) return !!M.deep && Math.abs(y - M.LY) > M.LH + 50 && Math.abs(x - M.RX) > 110;
  return laneNear(M, x, y) > M.laneW / 2 + 50 && riverDist(M, x, y) > M.riverW / 2 + 40 && !M.bases.some(function (b) { return hyp(b.x - x, b.y - y) < M.baseR + 120; });
}

// ----- building a map -----
// A map is written for the blue side; buildMap adds red's half by turning each blue thing about the centre.
// structs: { k: 'tow' | 'inhib' | 'core', lane, s (distance from blue's end of the lane) or x, y, hp, o (order: 0 falls first) }
// camps: { dex, n, x, y, sz } for blue's side; a camp with mid: true sits on the line between the halves and has no twin.
function buildMap(m) {
  m.lanes.forEach(prepLane);
  const turn = m.turn = m.sym === 'diag' ? function (x, y) { return { x: y, y: x }; } : m.sym === 'mirror' ? function (x, y) { return { x: m.W - x, y: y }; } : function (x, y) { return { x: m.W - x, y: m.H - y }; };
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
  m.berries = []; (m.berryDefs || []).forEach(function (b) { m.berries.push({ x: b.x, y: b.y }); if (!b.mid) { const p = turn(b.x, b.y); m.berries.push({ x: p.x, y: p.y }); } });
  m.pads = []; (m.padDefs || []).forEach(function (d) { m.pads.push({ x: d.x, y: d.y, tx: d.tx, ty: d.ty, team: 0 }); const p = turn(d.x, d.y), q = turn(d.tx, d.ty); m.pads.push({ x: p.x, y: p.y, tx: q.x, ty: q.y, team: 1 }); });
  if (m.brushDefs) { m.brush = []; m.brushDefs.forEach(function (b) { m.brush.push(b); const p = turn(b.x, b.y); m.brush.push({ x: p.x, y: p.y, rx: m.sym === 'diag' ? b.ry : b.rx, ry: m.sym === 'diag' ? b.rx : b.ry }); }); }
  buildProps(m);
  if (m.wallCell) buildWalls(m);
  return m;
}
// The base decorations and the boss dens' standing stones, placed here so the art draws them where the simulation keeps
// Pokémon out of them (solid: circles nobody walks through; game.js solidPush). dec: 'tot' brazier (a fire totem until v136), 'ban' banner,
// 'lan' lantern, 'rune' standing stone.
function buildProps(m) {
  const D = m.decor = [], add = function (dec, team, x, y, r) { D.push({ dec: dec, team: team, x: x, y: y, r: r || 0 }); };
  if (m.field) { /* the Stadium: an empty field, nothing in the way */ }
  else if (!m.river) { // Skirmish: braziers either side of each base's way out along the lane, banners behind, lanterns by each core
    [0, 1].forEach(function (t) { const sx = m.bases[t].x, dir = t ? -1 : 1; [-1, 1].forEach(function (s) { add('tot', t, sx + dir * 140, m.LY + s * (s < 0 ? 158 : 182), 24); add('ban', t, sx - dir * 66, m.LY + s * (s < 0 ? 150 : 176)); }); });
    m.structDefs[0].forEach(function (d) { if (d.k !== 'core') return; [d.x, m.W - d.x].forEach(function (x) { add('lan', -1, x, m.LY - 156, 10); add('lan', -1, x, m.LY + 176, 10); }); });
  } else { // the Rift: braziers either side of each base's way out towards the middle, banners behind; lanterns off the nexus's roads
    [0, 1].forEach(function (t) { const b = m.bases[t], l = hyp(m.W / 2 - b.x, m.H / 2 - b.y), ux = (m.W / 2 - b.x) / l, uy = (m.H / 2 - b.y) / l;
      [-1, 1].forEach(function (s) { add('tot', t, b.x + ux * 150 - uy * s * 150, b.y + uy * 150 + ux * s * 150, 24); add('ban', t, b.x - ux * 120 - uy * s * 110, b.y - uy * 120 + ux * s * 110); }); });
    m.structDefs[0].forEach(function (d) { if (d.k !== 'core') return; [[80, 160], [-160, -80]].forEach(function (o) { const p = m.turn(d.x + o[0], d.y + o[1]); add('lan', -1, d.x + o[0], d.y + o[1], 10); add('lan', -1, p.x, p.y, 10); }); });
  }
  m.camps.forEach(function (c) { if (c.sz !== 'boss') return; const dx = m.river ? 132 : 140, q = m.river ? m.turn(c.x - dx, c.y + 60) : { x: c.x + dx + 4, y: c.y + 60 }; add('rune', 0, c.x - dx, c.y + 60, 16); add('rune', 1, q.x, q.y, 16); }); // on the Rift, mirrored across the river
  m.solid = D.filter(function (d) { return d.r > 0; });
}

// ----- walls: the Rift's jungle (docs/THREE-LANES.md, phase 4) -----
// The jungle is cut into a grid of wallCell-sized cells, each open or blocked (a thicket nobody can walk through). A cell
// is a thicket where a slow wave across the map runs high (wallAt), unless it is near a lane, the river, a base or a camp,
// so the thickets come in clumps with paths between them. Red's half is blue's reflected across the river. Last, every
// open cell that cannot be reached from blue's base is filled, so there are no hollows to be trapped in.
// Smooth noise from 0 to 1: random heights at the corners of a lattice (an integer hash, so every browser gets the same
// map), blended across each square; two sizes of lattice added together.
function hash2(ix, iy) { let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise(x, y, s) { const fx = x / s, fy = y / s, ix = Math.floor(fx), iy = Math.floor(fy), u = fx - ix, v = fy - iy, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (hash2(ix, iy) * (1 - a) + hash2(ix + 1, iy) * a) * (1 - b) + (hash2(ix, iy + 1) * (1 - a) + hash2(ix + 1, iy + 1) * a) * b; }
function wallWave(x, y) { return vnoise(x, y, 340) * 0.7 + vnoise(x + 1000, y, 150) * 0.3; }
function wallAt(m, x, y) {
  if (x < 70 || y < 70 || x > m.W - 70 || y > m.H - 70) return true; // the map's edge
  if (laneNear(m, x, y) < m.laneW / 2 + 75) return false;
  if (riverDist(m, x, y) < m.riverW / 2 + 75) { const a = (x + y) / 2; if (a > 470 && a < m.W - 470) return false; } // the river, but not out past the side lanes' bridges: those dead-end pockets are forest
  for (let i = 0; i < m.bases.length; i++) if (hyp(m.bases[i].x - x, m.bases[i].y - y) < m.baseR + 220) return false;
  for (let i = 0; i < m.camps.length; i++) if (hyp(m.camps[i].x - x, m.camps[i].y - y) < (m.camps[i].sz === 'boss' ? 330 : 270)) return false;
  if (m.brush) for (let i = 0; i < m.brush.length; i++) { const b = m.brush[i], dx = (x - b.x) / (b.rx + 70), dy = (y - b.y) / (b.ry + 70); if (dx * dx + dy * dy < 1) return false; } // room round the tall grass
  return wallWave(x, y) > m.wallK;
}
function buildWalls(m) {
  const C = m.wallCell, cols = Math.ceil(m.W / C), rows = Math.ceil(m.H / C), g = new Uint8Array(cols * rows), at = m.cellWall || wallAt;
  for (let cy = 0; cy < rows; cy++) for (let cx = 0; cx < cols; cx++) {
    let x = (cx + 0.5) * C, y = (cy + 0.5) * C; if (m.sym === 'diag' && y < x) { const t = x; x = y; y = t; } // red's half: blue's, reflected
    g[cy * cols + cx] = at(m, x, y) ? 1 : 0;
  }
  const open = function (x, y) { return x >= 0 && y >= 0 && x < cols && y < rows && !g[y * cols + x]; };
  // a strip one cell wide between the map's edge and a thicket looks like solid forest: make it so
  for (let cy = 0; cy < rows; cy++) for (let cx = 0; cx < cols; cx++) { if (!open(cx, cy) || (cx > 1 && cy > 1 && cx < cols - 2 && cy < rows - 2)) continue;
    if ((!open(cx - 1, cy) && !open(cx + 1, cy)) || (!open(cx, cy - 1) && !open(cx, cy + 1))) g[cy * cols + cx] = 1; }
  // fill what blue's base cannot reach
  const seen = new Uint8Array(cols * rows), q = [], b = Math.floor(m.base.y / C) * cols + Math.floor(m.base.x / C); seen[b] = 1; q.push(b);
  for (let h = 0; h < q.length; h++) { const i = q[h], cx = i % cols, cy = (i / cols) | 0;
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { const nx = cx + d[0], ny = cy + d[1]; if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) return; const j = ny * cols + nx; if (!seen[j] && !g[j]) { seen[j] = 1; q.push(j); } }); }
  for (let i = 0; i < g.length; i++) if (!g[i] && !seen[i]) g[i] = 1;
  // fill dead ends (an open cell with three sides blocked), again and again, so no one-cell nook leads nowhere
  for (let more = true; more;) { more = false;
    for (let cy = 0; cy < rows; cy++) for (let cx = 0; cx < cols; cx++) { if (!open(cx, cy)) continue;
      if ((open(cx - 1, cy) ? 1 : 0) + (open(cx + 1, cy) ? 1 : 0) + (open(cx, cy - 1) ? 1 : 0) + (open(cx, cy + 1) ? 1 : 0) <= 1) { g[cy * cols + cx] = 1; more = true; } } }
  m.walls = { C: C, cols: cols, rows: rows, g: g };
}
// Skirmish's walls: the deep river (all but the bridge, the ford below the boss's den and the den itself) and the forest
// along the top and bottom edges.
function skirmishWall(m, x, y) { return y < m.edgeN || y > m.edgeS || deepAt(m, x, y); }
// Whether (x, y) is on the Stadium's field (m.field): a rectangle from (x0, y0) to (x1, y1) with corners rounded to r.
// Everything else is the stands, a wall (arenaWall).
function onField(m, x, y) {
  const F = m.field; if (x < F.x0 || x > F.x1 || y < F.y0 || y > F.y1) return false;
  const cx = Math.min(Math.max(x, F.x0 + F.r), F.x1 - F.r), cy = Math.min(Math.max(y, F.y0 + F.r), F.y1 - F.r); // the nearest point of the field's inner rectangle
  return (x - cx) * (x - cx) + (y - cy) * (y - cy) <= F.r * F.r;
}
function arenaWall(m, x, y) { return !onField(m, x, y); }
// ----- tall grass (phase 4): a Pokémon standing in it can't be seen from outside it (game.js hidden) -----
// The index of the patch of tall grass at (x, y), or -1.
let BRM = null, BRF = null; // the map's patches as one list of numbers (x, y, half-width, half-height), read some hundreds of times a tick
function brushAt(m, x, y) { const B = m.brush; if (!B) return -1; if (BRM !== B) { BRM = B; BRF = new Float64Array(B.length * 4); B.forEach(function (b, i) { BRF.set([b.x, b.y, b.rx, b.ry], i * 4); }); } const F = BRF; for (let i = 0, k = 0; k < F.length; i++, k += 4) { const dx = (x - F[k]) / F[k + 2], dy = (y - F[k + 1]) / F[k + 3]; if (dx * dx + dy * dy < 1) return i; } return -1; }
// Whether the point (x, y) is inside a thicket (false on a map without walls).
function blockedAt(m, x, y) {
  const W = m.walls; if (!W) return false;
  const cx = Math.floor(x / W.C), cy = Math.floor(y / W.C); if (cx < 0 || cy < 0 || cx >= W.cols || cy >= W.rows) return true;
  return W.g[cy * W.cols + cx] === 1;
}

const MAPS = {
  // One lane left to right, jungle above and below, a river down the middle with the boss at its top.
  skirmish: buildMap({
    id: 'skirmish', name: 'Skirmish', rules: 'skirmish', W: 3600, H: 1000, baseR: 175, zoneR: 150,
    // Skirmish-only shorthands the AI and the art still use: the lane's height, its half-width and the river's x.
    LY: 500, LH: 150, RX: 1800,
    // Walls in 20-unit cells (skirmishWall): the forest north of edgeN and south of edgeS, and the deep river, w either side
    // of RX, north of n (above the boss's den) and south of s (below the bridge). Between the den and the bridge is a
    // ford (fn to fs) anyone can wade across.
    wallCell: 20, cellWall: skirmishWall, edgeN: 100, edgeS: 890, deep: { w: 60, n: 100, s: 680, fn: 214, fs: 326 },
    base: { x: 170, y: 500 },
    lanes: [{ id: 'mid', pts: [[0, 500], [3600, 500]] }],
    // Structures fall in order: outer tower, inner tower, core. Only the front one can be damaged or scored at.
    structs: [{ k: 'tow', lane: 0, s: 1350, hp: 3000, o: 0 }, { k: 'tow', lane: 0, s: 860, hp: 3500, o: 1 }, { k: 'core', lane: 0, s: 430, hp: 4500, o: 2 }],
    // Wild Pokémon camps. The boss sits alone at the top of the river and rewards the whole team.
    campDefs: [
      { dex: 659, n: 2, x: 1130, y: 205, sz: 'small' },
      { dex: 272, n: 1, x: 1520, y: 830, sz: 'big' },
      { dex: 143, n: 1, x: 1800, y: 165, sz: 'boss', mid: true }
    ],
    // Berry bushes (blue's side; red's are turned to match) and the launch pad out of blue's base, with where it lands.
    berryDefs: [{ x: 950, y: 300 }, { x: 950, y: 700 }],
    padDefs: [{ x: 320, y: 500, tx: 1180, ty: 500 }]
  }),
  // The Rift (docs/adr/0001-rift-map-and-structures.md): a square map like League of Legends'. Blue's base is at the bottom
  // left and red's at the top right. Mid runs on the diagonal between them; top along the left and top edges; bottom along
  // the bottom and right edges, each with a cut corner. The river runs on the other diagonal, from the top-left corner to
  // the bottom-right one, with a boss den in each half. The jungle is the four triangles between lanes and river.
  // The Stadium (v118): Duel and King of the hill. A rounded field with the stands all round it (walls), each team's yard
  // (where it comes back and shops) at its end, and the hill's ring in the middle. No river, lanes of minions, towers,
  // wild Pokémon, berries or launch pads. Its one lane, along the middle, is only for the code that measures along a lane.
  arena: buildMap({
    id: 'arena', name: 'Stadium', rules: 'skirmish', sym: 'mirror', W: 2000, H: 1200, baseR: 130, zoneR: 150,
    LY: 620, LH: 150, RX: 1000, edgeN: 300, edgeS: 940,
    wallCell: 20, cellWall: arenaWall, field: { x0: 260, y0: 300, x1: 1740, y1: 940, r: 140 },
    base: { x: 380, y: 620 },
    lanes: [{ id: 'mid', pts: [[0, 620], [2000, 620]] }],
    structs: [], campDefs: []
  }),
  rift: buildMap({
    id: 'rift', name: 'The Rift', rules: 'rift', sym: 'diag', W: 3600, H: 3600, baseR: 190, laneW: 130, riverW: 120, wallCell: 60, wallK: 0.4,
    base: { x: 230, y: 3370 },
    lanes: [
      { id: 'top', pts: [[420, 3000], [330, 2620], [330, 760], [760, 330], [2620, 330], [3000, 420]] },
      { id: 'mid', pts: [[560, 3040], [3040, 560]] },
      { id: 'bot', pts: [[600, 3180], [980, 3270], [2840, 3270], [3270, 2840], [3270, 980], [3180, 600]] }
    ],
    river: [[0, 0], [3600, 3600]],
    // Tall grass (ellipses), on blue's half; red's are reflected. Beside each lane where it nears the river, on the river
    // by each den, and at the jungle's mouths.
    brushDefs: [
      { x: 500, y: 1450, rx: 70, ry: 150 }, { x: 1776, y: 2064, rx: 120, ry: 70 }, // beside mid, clear of the outer tower
      { x: 2150, y: 3100, rx: 150, ry: 70 }, // (v140) beside the bottom lane by the river: from v33 to v139 it stood behind the comment before it, so it was never there
      { x: 950, y: 1400, rx: 90, ry: 90 }, { x: 2200, y: 2700, rx: 90, ry: 90 },
      { x: 1350, y: 2700, rx: 100, ry: 70 }, { x: 1000, y: 1950, rx: 70, ry: 100 }
    ],
    // In each lane, from the middle of the map in: the outer tower, the inner tower, the inhibitor tower and the inhibitor.
    // The nexus stands in front of the base and shoots; it can be hit once one of its team's inhibitors is down.
    structs: [].concat.apply([], [0, 1, 2].map(function (ln) {
      const side = ln !== 1, S = side ? [1900, 1080, 600, 330] : [1260, 860, 500, 300];
      return [{ k: 'tow', lane: ln, s: S[0], hp: 2700, o: 0 }, { k: 'tow', lane: ln, s: S[1], hp: 3000, o: 1 }, { k: 'tow', lane: ln, s: S[2], hp: 3400, o: 2 }, { k: 'inhib', lane: ln, s: S[3], hp: 2400, o: 3 }];
    })).concat([{ k: 'core', x: 470, y: 3130, hp: 4400, o: 4 }]),
    berryDefs: [{ x: 1300, y: 1300, mid: true }, { x: 2300, y: 2300, mid: true }, { x: 1000, y: 2000 }, { x: 2000, y: 2700 }],
    padDefs: [{ x: 400, y: 2900, tx: 330, ty: 1300 }, { x: 650, y: 2950, tx: 1300, ty: 2300 }, { x: 780, y: 3230, tx: 2300, ty: 3270 }],
    campDefs: [
      // blue's top jungle (between the top lane and mid) and bottom jungle (between mid and the bottom lane)
      // (rng: shoots from range; the Rift's wild Pokémon are in RWILD, js/game.js)
      { dex: 272, n: 1, x: 820, y: 1700, sz: 'big', buff: 'blue' }, { dex: 659, n: 3, x: 1100, y: 2160, sz: 'small' }, { dex: 75, n: 1, x: 660, y: 2380, sz: 'big' },
      { dex: 126, n: 1, x: 1900, y: 2780, sz: 'big', buff: 'red' }, { dex: 454, n: 2, x: 1440, y: 2500, sz: 'small', rng: true }, { dex: 21, n: 3, x: 1220, y: 2940, sz: 'small' },
      // the river crabs, between each boss and the middle lane
      { dex: 98, n: 1, x: 1460, y: 1460, sz: 'crab', mid: true }, { dex: 98, n: 1, x: 2140, y: 2140, sz: 'crab', mid: true },
      // the dens on the river: the team buff in the top half, the lasting stack in the bottom half
      { dex: 143, n: 1, x: 1150, y: 1150, sz: 'boss', mid: true, boss: 'snorlax' },
      { dex: 149, n: 1, x: 2450, y: 2450, sz: 'boss', mid: true, boss: 'dragon' }
    ]
  })
};
