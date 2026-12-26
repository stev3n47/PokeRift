'use strict';
// The Stadium's stone dais (js/arena.js) and the light in it (js/dais.js), v150.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const read = function (f) { return fs.readFileSync(path.join(__dirname, '..', f), 'utf8'); }, G = require('../js/dais.js');
function yard() { const B = vm.createContext({ hyp: Math.hypot, supple: function (o) { return o; }, Math, console }); ['maps', 'ground', 'arena'].forEach(function (f) { vm.runInContext(read('js/' + f + '.js').replace(/^if \(typeof module.*$/m, ''), B); }); vm.runInContext('globalThis.R = { DAIS, daisTop, daisAt, daisTone, arenaTer, pitchOpts, TE, MAPS };', B); return B.R; }
const R = yard(), each = function (n, f) { for (let y = -n; y < n; y++) for (let x = -n; x < n; x++) f(x + 0.5, y + 0.5); };

test('dais: its edge is the edge of what counts', function () {
  const g = read('js/game.js'), r = +/hill: \{ r: (\d+)/.exec(g)[1]; assert.strictEqual(R.DAIS.r * 2, r); each(100, function (x, y) { const d = Math.hypot(x, y); if (d > R.DAIS.r) assert.strictEqual(R.daisTop(x, y), 0); else if (d >= R.DAIS.rim) assert.ok(R.daisTop(x, y) > 0, x + ',' + y); });
});
test('dais: the same for both teams, with turf between its spokes', function () {
  const n = [0, 0, 0, 0, 0]; each(92, function (x, y) { const k = R.daisTop(x, y); n[k]++; assert.strictEqual(R.daisTop(-x, y) > 2, k > 2); if (k < 3) assert.strictEqual(R.daisTop(-x, y), k, x + ',' + y); }); assert.ok(n[0] > 5000 && n[1] > 9000 && n[2] > 1500 && n[3] > 200 && n[4] > 200, n.join());
});
test('dais: light can run from the star to the rim without a gap', function () {
  const W = 200, K = {}, key = function (x, y) { return (y + 100) * W + x + 100; }; for (let y = -100; y < 100; y++) for (let x = -100; x < 100; x++) if (R.daisTop(x + 0.5, y + 0.5) > 1) K[key(x, y)] = 1;
  const Q = [[0, 0]], S = {}; S[key(0, 0)] = 1; let far = 0; while (Q.length) { const q = Q.pop(); far = Math.max(far, Math.hypot(q[0], q[1])); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { const x = q[0] + d[0], y = q[1] + d[1], k = key(x, y); if (K[k] && !S[k]) { S[k] = 1; Q.push([x, y]); } }); }
  assert.strictEqual(Object.keys(S).length, Object.keys(K).length, 'all of it joined up'); assert.ok(far > 85);
});
test('dais: it is stone underfoot, in the middle of the field, clear of both emblems', function () {
  const M = R.MAPS.arena, it = R.arenaTer(M); let q; do q = it.next(); while (!q.done); const t = q.value, at = function (dx, dy) { return t.T[(620 / 2 + dy) * t.W + 500 + dx]; };
  assert.strictEqual(at(0, 0), R.TE.YARD); assert.strictEqual(at(80, 0), R.TE.YARD); assert.strictEqual(at(-80, 0), R.TE.YARD); assert.strictEqual(at(60, 24), R.TE.LAWN, 'turf between the spokes'); assert.strictEqual(at(100, 6), R.TE.LAWN);
  for (let y = 0; y < t.H; y++) for (let x = 0; x < t.W; x++) if (t.P[y * t.W + x] & 48) assert.ok(Math.hypot(x + 0.5 - 500, y + 0.5 - 310) > R.DAIS.r + 6, 'paint at ' + x + ',' + y);
  const o = R.pitchOpts(M, t).yards; assert.strictEqual(o.length, 3); assert.ok(o[2].d && !o[0].d); each(94, function (x, y) { if (R.daisAt(x, y)) { const n = R.daisTone(x, y); assert.ok(n >= -6 && n <= 5 && n === n, x + ',' + y + ' ' + n); } });
});
test('dais: the light runs outward, then each point follows it', function () {
  const g = G.daisGlow; assert.strictEqual(g(80, 5, 999), -1, 'not there yet'); assert.strictEqual(g(80, 25.5, 999), 4, 'its bright front'); assert.strictEqual(g(80, 200, 999), 2, 'then steady');
  const when = function (r) { let b = 0, at = -1; for (let h = 0; h < 60; h++) { const v = g(r, 999, h); if (v > b) { b = v; at = h; } } return at; }; assert.ok(when(10) < when(45) && when(45) < when(88)); assert.ok(when(88) < 60, 'round the rim before the next point'); for (let h = 0; h < 200; h++) for (let r = 0; r < 96; r += 5) { const v = g(r, h, h); assert.ok(v >= -1 && v <= 4 && v === Math.round(v)); }
});
