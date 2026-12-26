// Past the map's edge (js/brink.js), how wild Pokémon come back (js/guard.js) and the leaves and straw in the air (js/fx.js).
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const src = function (f) { return fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'); };
const load = function (files, out, more) { const v = vm.createContext(Object.assign({ Math: Math, console: console, WeakMap: WeakMap, WeakSet: WeakSet, Map: Map }, more)); vm.runInContext(files.map(function (f) { return src(f).replace(/^if \(typeof module.*$/m, ''); }).join(';\n') + ';\nglobalThis.O = ' + out, v); return v; };
const B = load(['ground.js', 'brink.js'], '{ BRK: BRK, brkSides: brkSides, brkTrees: brkTrees }').O;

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
test('leaves and straw: four ways each lies, in pixels it has colours for', function () {
  const O = load(['fx.js'], '{ s: LFSHP, b: LEAFB, w: STRW }').O; ['s', 'b', 'w'].forEach(function (k) { assert.strictEqual(O[k].length, 4); O[k].forEach(function (R) { R.forEach(function (r) { assert.ok(/^[.lcdk]+$/.test(r), r); assert.strictEqual(r.length, R[0].length); }); }); });
});
