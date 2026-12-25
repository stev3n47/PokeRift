// The map data and the lane geometry (js/maps.js): every map must be sound before a match can be played on it.
'use strict';
const test = require('node:test'), assert = require('node:assert');
const { load } = require('./load');
const G = load(), MAPS = G.get('MAPS'), prepLane = G.get('prepLane'), lanePoint = G.get('lanePoint'), laneProject = G.get('laneProject'), laneDist = G.get('laneDist');
const near = function (a, b, eps, msg) { assert.ok(Math.abs(a - b) <= (eps || 1e-6), (msg || '') + ' ' + a + ' vs ' + b); };

test('lane geometry: length, points along it and projection onto it', function () {
  const L = prepLane({ pts: [[0, 0], [300, 0], [300, 400]] });
  assert.strictEqual(L.len, 700);
  const a = lanePoint(L, 100, 10); near(a.x, 100); near(a.y, 10); // on a lane running right, the side (+) is down
  const b = lanePoint(L, 500, 0); near(b.x, 300); near(b.y, 200);
  const p = laneProject(L, 320, 250); near(p.s, 550); near(p.d, -20); assert.strictEqual(p.seg, 1); // on a lane running down, + is to the left
  near(laneDist(L, 150, -40), 40);
  const ends = [lanePoint(L, -50), lanePoint(L, 900)]; near(ends[0].x, -50); near(ends[1].y, 600); // past the ends, it carries on straight
});
test('a lane along an axis has an exact tangent, so straight lanes do the same arithmetic as before (golden master)', function () {
  const L = prepLane({ pts: [[0, 500], [3600, 500]] }), g = L.segs[0];
  assert.strictEqual(g.ux, 1); assert.strictEqual(g.uy, 0); assert.strictEqual(g.ny, 1);
  assert.strictEqual(lanePoint(L, 1350).x, 1350); assert.strictEqual(lanePoint(L, 2250, 28).y, 528);
});

Object.keys(MAPS).forEach(function (id) {
  const m = MAPS[id];
  test(id + ': has what a match needs', function () {
    ['W', 'H', 'baseR', 'rules', 'lanes', 'bases', 'structDefs', 'camps'].forEach(function (k) { assert.ok(m[k] !== undefined, 'missing ' + k); });
    assert.ok(['skirmish', 'rift'].includes(m.rules));
    assert.strictEqual(m.bases.length, 2); assert.strictEqual(m.structDefs.length, 2);
    if (m.field) return; // the Stadium (Duel and the hill): no structures or camps (tested below)
    assert.ok(m.structDefs[0].some(function (d) { return d.k === 'core'; }), 'each side needs a core');
    assert.ok(m.camps.filter(function (c) { return c.sz === 'boss'; }).length >= 1, 'a boss');
  });
  test(id + ': every lane joins the two bases', function () {
    m.lanes.forEach(function (L) { [0, 1].forEach(function (t) { const b = m.bases[t]; assert.ok(laneDist(L, b.x, b.y) < m.baseR * 2.5, L.id + ' misses base ' + t + ' by ' + laneDist(L, b.x, b.y).toFixed(0)); }); });
  });
  test(id + ': the two sides are the same (' + (m.sym || 'point') + ' symmetry)', function () {
    const T = m.turn, tb = T(m.bases[0].x, m.bases[0].y); near(m.bases[1].x, tb.x); near(m.bases[1].y, tb.y);
    m.structDefs[0].forEach(function (d, i) { const r = m.structDefs[1][i], q = T(d.x, d.y); assert.strictEqual(r.k, d.k); near(r.x, q.x, 1e-6, d.k + ' x'); near(r.y, q.y, 1e-6, d.k + ' y'); });
    m.lanes.forEach(function (L) { for (let s = 0; s <= L.len; s += L.len / 20) { const a = lanePoint(L, s), b = lanePoint(L, L.len - s), q = T(b.x, b.y); near(a.x, q.x, 1e-6, L.id); near(a.y, q.y, 1e-6, L.id); } });
    const twins = m.camps.filter(function (c) { return !c.mid; }); assert.strictEqual(twins.length % 2, 0);
  });
  test(id + ': structures stand on their lanes, inside the map, in the order they fall', function () {
    [0, 1].forEach(function (t) {
      const D = m.structDefs[t];
      D.forEach(function (d) { assert.ok(d.x > 0 && d.y > 0 && d.x < m.W && d.y < m.H, d.k + ' outside the map'); if (d.ln !== undefined) assert.ok(laneDist(m.lanes[d.ln], d.x, d.y) < 1, d.k + ' off its lane'); });
      const home = m.bases[t];
      m.lanes.forEach(function (L, ln) { // along each lane, a structure that falls later stands nearer home
        const mine = D.filter(function (d) { return d.ln === ln; }).sort(function (a, b) { return a.o - b.o; });
        for (let i = 1; i < mine.length; i++) { const a = laneProject(L, mine[i - 1].x, mine[i - 1].y).s, b = laneProject(L, mine[i].x, mine[i].y).s, h = laneProject(L, home.x, home.y).s; assert.ok(Math.abs(b - h) < Math.abs(a - h), L.id + ': ' + mine[i].k + ' ' + mine[i].o + ' is not behind ' + mine[i - 1].o); }
      });
    });
  });
  test(id + ': camps are off the lanes and inside the map', function () {
    m.camps.forEach(function (c) {
      assert.ok(c.x > 60 && c.y > 60 && c.x < m.W - 60 && c.y < m.H - 60, c.dex + ' near the edge');
      m.lanes.forEach(function (L) { assert.ok(laneDist(L, c.x, c.y) > 180, c.dex + ' (' + c.sz + ') on lane ' + L.id + ': ' + laneDist(L, c.x, c.y).toFixed(0)); });
      assert.ok(G.BYDEX[c.dex], 'unknown Pokémon ' + c.dex);
    });
  });
});

// ----- the Rift's thickets (phase 4) -----
test('rift walls: the same for both teams, and clear of every place a Pokémon must reach', function () {
  const G = load(), M = G.get('MAPS').rift, W = M.walls, blocked = G.get('blockedAt');
  assert.ok(W && W.g.length === W.cols * W.rows);
  let n = 0; for (let y = 0; y < W.rows; y++) for (let x = 0; x < W.cols; x++) { assert.strictEqual(W.g[y * W.cols + x], W.g[x * W.cols + y], 'reflected across the river at ' + x + ',' + y); n += W.g[y * W.cols + x]; }
  assert.ok(n > W.g.length * 0.15 && n < W.g.length * 0.5, 'a real jungle, not a maze: ' + n);
  // walk the open cells from blue's base: every place that matters is reached
  const seen = new Uint8Array(W.g.length), q = [], at = function (x, y) { return Math.floor(y / W.C) * W.cols + Math.floor(x / W.C); };
  q.push(at(M.bases[0].x, M.bases[0].y)); seen[q[0]] = 1;
  for (let h = 0; h < q.length; h++) { const i = q[h], cx = i % W.cols, cy = (i / W.cols) | 0; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { const j = (cy + d[1]) * W.cols + cx + d[0]; if (cx + d[0] >= 0 && cx + d[0] < W.cols && cy + d[1] >= 0 && cy + d[1] < W.rows && !W.g[j] && !seen[j]) { seen[j] = 1; q.push(j); } }); }
  const must = [M.bases[1]].concat(M.camps, M.structDefs[0], M.structDefs[1]);
  M.lanes.forEach(function (L) { for (let s = 0; s <= L.len; s += 100) must.push(G.get('lanePoint')(L, s, 0)); });
  must.forEach(function (p) { assert.ok(!blocked(M, p.x, p.y), 'open at ' + Math.round(p.x) + ',' + Math.round(p.y)); assert.ok(seen[at(p.x, p.y)], 'reachable: ' + Math.round(p.x) + ',' + Math.round(p.y)); });
});

test('rift walls: a Pokémon walking into a thicket stops at its edge, and a path leads around it', function () {
  const G = load(), S = G.newMatch({ blue: [{ base: 1 }], red: [{ base: 4 }], human: -1, minutes: 5, seed: 3, map: 'rift' }), M = S.map, W = M.walls, blocked = G.get('blockedAt');
  // an open cell with a thicket to its right
  let cx = -1, cy = -1; for (let i = 0; i < W.g.length && cx < 0; i++) { const x = i % W.cols, y = (i / W.cols) | 0; if (x > 2 && x < W.cols - 4 && !W.g[i] && !W.g[i - 1] && W.g[i + 1] && W.g[i + 2] && W.g[i + 3] && !G.get('blockedAt')(M, (x + 0.5) * W.C, (y - 1.5) * W.C) && !blocked(M, (x + 0.5) * W.C, (y + 1.5) * W.C)) { cx = x; cy = y; } }
  assert.ok(cx >= 0, 'found a thicket edge');
  const u = S.mons[0]; u.x = (cx + 0.5) * W.C; u.y = (cy + 0.5) * W.C;
  for (let i = 0; i < 60; i++) G.get('moveUnit')(S, u, 4, 0);
  assert.ok(u.x + u.r <= (cx + 1) * W.C + 0.01, 'stopped at the edge: ' + u.x);
  const p = G.get('findPath')(W, cy * W.cols + cx, cy * W.cols + cx + 4 + (W.g[cy * W.cols + cx + 4] ? 6 : 0));
  assert.ok(p === null || p.every(function (c) { return !W.g[c]; }), 'a path only crosses open cells');
});

// ----- Skirmish's river and edges (terrain audit) -----
test('skirmish walls: deep water and the edge forest block, the ford, bridge and den do not, and everything is reachable', function () {
  const G = load(), M = G.get('MAPS').skirmish, W = M.walls, blocked = G.get('blockedAt'), D = M.deep;
  assert.ok(W && W.g.length === W.cols * W.rows, 'Skirmish has a wall grid');
  assert.ok(blocked(M, M.RX, (D.s + M.H) / 2), 'the river below the bridge');
  assert.ok(blocked(M, M.RX, D.n / 2), 'the river above the den');
  assert.ok(blocked(M, M.W / 3, 40) && blocked(M, M.W / 3, M.H - 40), 'the forest along the top and bottom');
  assert.ok(!blocked(M, M.RX, (D.fn + D.fs) / 2), 'the ford');
  assert.ok(!blocked(M, M.RX, M.LY), 'the bridge');
  const boss = M.camps.find(function (c) { return c.sz === 'boss'; }); assert.ok(!blocked(M, boss.x, boss.y), 'the den');
  // mirrored left to right, and every place that matters is reached from blue's base
  for (let y = 0; y < W.rows; y++) for (let x = 0; x < W.cols; x++) assert.strictEqual(W.g[y * W.cols + x], W.g[y * W.cols + W.cols - 1 - x], 'mirrored at ' + x + ',' + y);
  const seen = new Uint8Array(W.g.length), q = [], at = function (x, y) { return Math.floor(y / W.C) * W.cols + Math.floor(x / W.C); };
  q.push(at(M.bases[0].x, M.bases[0].y)); seen[q[0]] = 1;
  for (let h = 0; h < q.length; h++) { const i = q[h], cx = i % W.cols, cy = (i / W.cols) | 0; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { const j = (cy + d[1]) * W.cols + cx + d[0]; if (cx + d[0] >= 0 && cx + d[0] < W.cols && cy + d[1] >= 0 && cy + d[1] < W.rows && !W.g[j] && !seen[j]) { seen[j] = 1; q.push(j); } }); }
  const must = [M.bases[1]].concat(M.camps, M.structDefs[0], M.structDefs[1]);
  M.lanes.forEach(function (L) { for (let s = 0; s <= L.len; s += 100) { const p = G.get('lanePoint')(L, s, 0); if (p.x >= 30 && p.x <= M.W - 30) must.push(p); } }); // where a Pokémon can stand
  must.forEach(function (p) { assert.ok(!blocked(M, p.x, p.y), 'open at ' + Math.round(p.x) + ',' + Math.round(p.y)); assert.ok(seen[at(p.x, p.y)], 'reachable: ' + Math.round(p.x) + ',' + Math.round(p.y)); });
});

test('skirmish: walking off the bridge into the river stops at the bank; the ford can be waded', function () {
  const G = load(), S = G.newMatch({ blue: [{ base: 1 }], red: [{ base: 4 }], human: -1, minutes: 5, seed: 3 }), M = S.map, moveUnit = G.get('moveUnit');
  const u = S.mons[0];
  u.x = M.RX; u.y = M.LY; for (let i = 0; i < 120; i++) moveUnit(S, u, 0, 4); // south, off the bridge
  assert.ok(u.y + u.r <= M.deep.s + M.walls.C + 0.01, 'stopped at the water: ' + u.y);
  u.x = M.RX - 140; u.y = (M.deep.fn + M.deep.fs) / 2; for (let i = 0; i < 80; i++) moveUnit(S, u, 4, 0); // east, across the ford
  assert.ok(u.x > M.RX + 100, 'crossed the ford: ' + u.x);
});

test('props stand in the way: no Pokémon ends a step inside a brazier, lantern or standing stone', function () {
  ['skirmish', 'rift'].forEach(function (map) {
    const G = load(), S = G.newMatch({ blue: [{ base: 1 }], red: [{ base: 4 }], human: -1, minutes: 5, seed: 3, map: map }), M = S.map, moveUnit = G.get('moveUnit');
    assert.ok(M.solid && M.solid.length >= 4, map + ' has solid props');
    const u = S.mons[0];
    M.solid.forEach(function (d) { [[1, 0], [0, 1], [-1, 0], [0, -1]].forEach(function (v) { u.x = d.x - v[0] * (d.r + 40); u.y = d.y - v[1] * (d.r + 40); for (let i = 0; i < 40; i++) { moveUnit(S, u, v[0] * 3, v[1] * 3); assert.ok(Math.hypot(u.x - d.x, u.y - d.y) >= d.r + u.r - 0.5, map + ' ' + d.dec + ' at ' + d.x + ',' + d.y); } }); });
  });
});

test('crowds never shove a Pokémon into a thicket or off the map', function () {
  const G = load(), S = G.newMatch({ blue: [{ base: 1 }, { base: 4 }, { base: 7 }], red: [{ base: 1 }, { base: 4 }, { base: 7 }], human: -1, minutes: 5, seed: 5, map: 'rift' }), M = S.map, W = M.walls, blocked = G.get('blockedAt');
  // pile everyone onto one open cell beside a thicket and let separation push them apart
  let cx = -1, cy = -1; for (let i = 0; i < W.g.length && cx < 0; i++) { const x = i % W.cols, y = (i / W.cols) | 0; if (x > 4 && y > 4 && x < W.cols - 4 && y < W.rows - 4 && !W.g[i] && W.g[i + 1] && !W.g[i - 1] && !W.g[i - W.cols] && !W.g[i + W.cols]) { cx = x; cy = y; } }
  assert.ok(cx >= 0);
  S.mons.forEach(function (u, k) { u.ai = null; u.x = (cx + 0.5) * W.C + (k % 3); u.y = (cy + 0.5) * W.C + k; });
  for (let i = 0; i < 30; i++) G.step(S, {});
  S.mons.forEach(function (u) { assert.ok(!blocked(M, u.x, u.y), 'in a thicket at ' + u.x.toFixed(1) + ',' + u.y.toFixed(1)); assert.ok(u.x >= 30 && u.y >= 46 && u.x <= M.W - 30 && u.y <= M.H - 30); });
});

// ----- the Stadium (v118): Duel and King of the hill -----
test('arena: the geometry main.js paints (keep in step with it)', function () {
  const M = MAPS.arena;
  assert.strictEqual(M.id, 'arena'); assert.strictEqual(M.name, 'Stadium'); assert.strictEqual(M.rules, 'skirmish');
  assert.strictEqual(M.W, 2000); assert.strictEqual(M.H, 1200); assert.strictEqual(M.wallCell, 20);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(M.field)), { x0: 260, y0: 300, x1: 1740, y1: 940, r: 140 });
  assert.strictEqual(M.LY, 620); assert.strictEqual(M.LH, 150); assert.strictEqual(M.RX, 1000); assert.strictEqual(M.edgeN, 300); assert.strictEqual(M.edgeS, 940);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(M.bases)), [{ x: 380, y: 620 }, { x: 1620, y: 620 }]); assert.strictEqual(M.baseR, 130);
  assert.strictEqual(M.lanes.length, 1); assert.deepStrictEqual(JSON.parse(JSON.stringify(M.lanes[0].pts)), [[0, 620], [2000, 620]]);
  ['structs', 'camps', 'berries', 'pads', 'decor', 'solid'].forEach(function (k) { assert.strictEqual((M[k] || []).length, 0, 'no ' + k); });
  assert.ok(!M.brush, 'no tall grass'); assert.ok(!M.river && !M.deep, 'no river');
  for (let x = 0; x <= M.W; x += 50) for (let y = 0; y <= M.H; y += 50) { assert.ok(!G.get('waterAt')(M, x, y) && !G.get('deepAt')(M, x, y) && !G.get('fordAt')(M, x, y), 'no water at ' + x + ',' + y); assert.ok(!G.get('inJungle')(M, x, y)); }
});
test('arena: the field is walkable and the stands are not', function () {
  const M = MAPS.arena, W = M.walls, blocked = G.get('blockedAt'), on = G.get('onField'), F = M.field;
  // every cell is open exactly when its middle is on the field: a rectangle with corners rounded to r
  for (let cy = 0; cy < W.rows; cy++) for (let cx = 0; cx < W.cols; cx++) { const x = (cx + 0.5) * W.C, y = (cy + 0.5) * W.C; assert.strictEqual(!W.g[cy * W.cols + cx], on(M, x, y), 'cell ' + cx + ',' + cy); }
  [[1000, 620], [380, 620], [1620, 620], [F.x0 + 5, 620], [F.x1 - 5, 620], [1000, F.y0 + 5], [1000, F.y1 - 5], [F.x0 + F.r, F.y0 + 5], [F.x0 + 45, F.y0 + 45]].forEach(function (p) { assert.ok(!blocked(M, p[0], p[1]), 'open at ' + p); });
  [[1000, F.y0 - 5], [1000, F.y1 + 5], [F.x0 - 5, 620], [F.x1 + 5, 620], [F.x0 + 15, F.y0 + 15], [F.x1 - 15, F.y1 - 15], [10, 10], [1990, 1190]].forEach(function (p) { assert.ok(blocked(M, p[0], p[1]), 'stands at ' + p); });
  for (let y = 0; y < W.rows; y++) for (let x = 0; x < W.cols; x++) assert.strictEqual(W.g[y * W.cols + x], W.g[y * W.cols + W.cols - 1 - x], 'mirrored at ' + x + ',' + y);
  const T = M.turn(380, 620); assert.deepStrictEqual([T.x, T.y], [1620, 620], 'red\'s half is blue\'s mirrored left to right');
  // a Pokémon walking into the stands stops at the field's edge, whichever way
  const S = G.newMatch({ blue: [{ base: 1 }], red: [{ base: 4 }], human: -1, minutes: 5, seed: 3, mode: 'duel' }), u = S.mons[0], moveUnit = G.get('moveUnit');
  assert.strictEqual(S.map, M);
  [[0, -4], [0, 4], [-4, 0], [4, 0], [-3, -3], [3, 3]].forEach(function (v) { u.x = 1000 + v[0] * 100; u.y = 620 + v[1] * 40; for (let i = 0; i < 300; i++) { moveUnit(S, u, v[0], v[1]); assert.ok(!blocked(M, u.x, u.y), 'in the stands at ' + u.x.toFixed(0) + ',' + u.y.toFixed(0)); }
    assert.ok(on(M, u.x, u.y) && u.x >= F.x0 + u.r - 0.01 && u.x <= F.x1 - u.r + 0.01 && u.y >= F.y0 + u.r - 0.01 && u.y <= F.y1 - u.r + 0.01, 'kept on the field: ' + u.x.toFixed(1) + ',' + u.y.toFixed(1)); });
});
