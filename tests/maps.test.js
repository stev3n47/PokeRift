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
