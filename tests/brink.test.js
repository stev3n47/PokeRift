// Past the map's edge (js/brink.js), how wild Pokémon come back (js/guard.js) and the leaves and straw in the air (js/fx.js).
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const src = function (f) { return fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'); };
const load = function (files, out, more) { const v = vm.createContext(Object.assign({ hyp: Math.hypot, supple: function (o) { return o; }, Math: Math, console: console, WeakMap: WeakMap, WeakSet: WeakSet, Map: Map }, more)); vm.runInContext(files.map(function (f) { return src(f).replace(/^if \(typeof module.*$/m, ''); }).join(';\n') + ';\nglobalThis.O = ' + out, v); return v; };
const B = load(['ground.js', 'brink.js'], '{ BRK: BRK, brkSides: brkSides, brkEnds: brkEnds, brkTrees: brkTrees }').O;

test('the view runs past the edge on the buttons\' side, as far as they reach', function () {
  const W = 750, H = 342, z = 0.95, at = function (cb, touch, left, w, h) { return Array.from(B.brkSides(cb, w || W, h || H, z, touch, left)); }, mg = B.BRK.mg;
  assert.deepStrictEqual(at([535, 740], false, false), [mg, mg], 'no buttons without touch'); assert.deepStrictEqual(at(null, true, false), [mg, mg]); assert.deepStrictEqual(at([1e9, -1e9], true, false), [mg, mg], 'none up');
  assert.deepStrictEqual(at([10, 380], true, false, 390, 664), [mg, mg], 'held upright they are below');
  const r = at([535, 740], true, false), l = at([10, 215], true, true); assert.strictEqual(r[0], mg); assert.strictEqual(l[1], mg); assert.ok(Math.abs(r[1] - l[0]) < 1e-9, 'the same left-handed');
  // someone where nobody goes any further, BRK.idle in from the edge, stands clear of them
  const hw = W / 2 / z; [r[1]].forEach(function (m) { const cam = 3600 - hw + m, sx = (3600 - B.BRK.idle - cam) * z + W / 2; assert.ok(sx <= 535 + 1e-6, 'at ' + sx); });
  assert.ok(at([10, 740], true, false)[1] <= B.BRK.most, 'and no further than the stands are painted');
});
test('the woods past the edge join up with themselves', function () {
  const T = B.BRK.tile, W = B.BRK.tw, L = B.brkTrees(W, T, true, 71, 0, W); assert.strictEqual(T % 12, 0, 'whole rows'); assert.strictEqual(T / 12 % 2, 1, 'an odd number of them'); assert.ok(W % 16 === 0);
  const has = {}; L.forEach(function (q) { has[q.join()] = 1; assert.ok(q[0] === Math.round(q[0]) && q[1] === Math.round(q[1]), 'on whole pixels'); });
  L.forEach(function (q) { if (q[0] >= 0 && q[0] < W && q[1] >= 0 && q[1] < T) assert.ok(has[[q[0] + W, q[1], q[2], q[3]].join()] || has[[q[0] - W, q[1], q[2], q[3]].join()], 'again on the other side'); });
  for (let i = 1; i < L.length; i++) assert.ok(L[i][1] >= L[i - 1][1], 'back to front');
});
test('they climb out of the nest, drop in or glide down, and end where they stand', function () {
  const v = load(['ground.js', 'towers.js', 'guard.js'], '{ RISE: RISE, riseAt: riseAt }', { clamp: function (x, a, b) { return Math.max(a, Math.min(b, x)); } }), R = v.O.RISE, at = v.O.riseAt;
  ['camp', 'drop', 'glide'].forEach(function (k) { assert.ok(Math.abs(at(k, R[k], 60)) < 1e-9, k); for (let q = 0; q <= R[k]; q++) assert.ok(Math.abs(at(k, q, 61) % 2) < 1e-9, 'whole art pixels'); });
  assert.ok(at('camp', -4, 60) >= 60 && at('camp', 0, 60) >= 60, 'out of sight below'); let top = 0; for (let q = 0; q < R.camp; q++) top = Math.min(top, at('camp', q, 60)); assert.ok(top <= -20 && top >= -30, 'a hop');
  const step = function (k, q) { return at(k, q + 1, 60) - at(k, q, 60); }; assert.ok(at('drop', 0, 60) < -400); assert.ok(step('drop', R.drop - 2) > 4 * step('drop', 2), 'faster and faster'); assert.ok(step('glide', 2) > step('glide', R.glide - 3), 'slower and slower');
});
test('a wave leaps out of its base one after another, and each comes down where it stands by the rules', function () {
  const core = { k: 'core', team: 0, x: 400, y: 500 }, S = { t: 100, wave: 3, nextWave: 101, structs: [core], units: [] }, log = { dust: 0, hop: 0 };
  const v = load(['ground.js', 'towers.js', 'guard.js'], '{ MARCH: MARCH, frame: marchFrame, off: marchOff, late: marchLate }', { clamp: function (x, a, b) { return Math.max(a, Math.min(b, x)); }, S: S, st: { calm: false }, paused: false, WAVE_EVERY: 1500, dist: function (a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }, emit: function () { log.dust++; }, foHop: function () { log.hop++; } }), O = v.O, M = O.MARCH;
  const mk = function (i, o) { return Object.assign({ id: i, k: 'min', team: 0, ln: 0, r: 13, x: 480 + i * 20, y: 520 }, o); }; O.frame(); S.units = [0, 1, 2].map(function (i) { return mk(i); }).concat([mk(9, { x: 2000 })]); S.wave = 4; S.t = 101; S.nextWave = 101 + 1500; O.frame();
  assert.strictEqual(core.crF, 101, 'its crystal flares'); assert.strictEqual(O.off(S.units[3], 101), null, 'one already on the road stays there'); assert.ok(O.off(S.units[2], 103).k < 0, 'the third is still inside');
  let high = 0; for (let q = 0; q < M.hop; q++) { const m = O.off(S.units[0], 101 + q); assert.ok(m.x % 2 === 0 && m.y % 2 === 0 && m.z % 2 === 0, 'whole art pixels'); high = Math.max(high, m.z); if (!q) assert.ok(480 + m.x === 400 && m.z >= 20, 'from the base'); if (q === M.hop - 1) assert.ok(Math.abs(m.x) <= 6 && m.z <= 12, 'nearly down'); } assert.ok(high >= 50);
  assert.ok(O.late(S.units[0], 101 + M.hop - 1), 'its bar waits'); assert.strictEqual(O.off(S.units[0], 101 + M.hop), null); assert.ok(log.dust >= 5 && log.hop === 1 && !O.late(S.units[0], 101 + M.hop)); O.off(S.units[0], 101 + M.hop + 1); assert.strictEqual(log.hop, 1, 'lands once');
  S.units.push(mk(20)); S.wave = 5; S.t = 3000; S.nextWave = 4000; O.frame(); assert.strictEqual(O.off(S.units[4], 3000), null, 'a wave from before you looked is simply there');
});
test('leaves and straw: four ways each lies, in pixels it has colours for', function () {
  const O = load(['fx.js'], '{ s: LFSHP, b: LEAFB, w: STRW }').O; ['s', 'b', 'w'].forEach(function (k) { assert.strictEqual(O[k].length, 4); O[k].forEach(function (R) { R.forEach(function (r) { assert.ok(/^[.lcdk]+$/.test(r), r); assert.strictEqual(r.length, R[0].length); }); }); });
});
test('past the top and the bottom, the view runs on as far as the panels reach, and no further than it needs', function () {
  const E = B.brkEnds; assert.deepStrictEqual([].concat(E([0, 720], 720, 1.5, 100, 100)), [B.BRK.mg, B.BRK.mg], 'nothing in the way: as it was');
  const q = E([74, 342], 342, 2 / 3, 100, 100); assert.ok(Math.abs(q[0] - 171) < 1 && q[1] === B.BRK.mg, 'sideways: ' + q);
  // standing on the highest ground there is, your bar (74 up) is clear of the clock; upright, on the lowest, your feet are above the buttons
  assert.ok((100 + q[0] - 74) * 2 / 3 > 74); const u = E([186, 452], 664, 0.5, 100, 100); assert.ok(u[1] > B.BRK.mg && (100 + u[1]) * 0.5 >= 664 - 452, 'upright: ' + u);
  const s = E([74, 342], 342, 2 / 3, 300, 260); assert.strictEqual(s[0], B.BRK.mg, 'the Stadium has its stands there already');
});
