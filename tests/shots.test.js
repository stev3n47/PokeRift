// What flies and what it leaves behind (v154): small puffs that are clouds and not blocks, comets for a tower's shot and for a
// basic one whose picture isn't in, the minions' own pictures asked for in time, and the Stadium's mown grass.
const { test } = require('node:test'), assert = require('node:assert'), vm = require('vm'), fs = require('fs'), path = require('path'), G = require('./load').load();
const read = function (f) { return fs.readFileSync(path.join(__dirname, '..', 'js', f + '.js'), 'utf8').replace(/^if \(typeof module.*$/m, ''); };
const C = vm.createContext({ hyp: Math.hypot, supple: function (o) { return o; }, Math, console, Uint32Array, Uint8ClampedArray, Float32Array, Float64Array, Int32Array, Uint8Array, Int8Array, WeakMap, MAP: { id: 'rift' } });
vm.runInContext(['maps', 'ground', 'arena', 'blast'].map(read).join(';\n') + ';globalThis.B = { PUFN, PUFR, CMN, CMTEAM, puffPx, puffLobes, puffRamp, cometPx, cometRamp, GRD, TE, MAPS, arenaTer, pitchOpts, DAIS };', C); const B = C.B;
const run = function (it) { let q; do q = it.next(); while (!q.done); return q.value; };
function puffAt(c, r, v, f) { const n = Math.ceil(r * 1.75) * 2 + 2, D = new Uint32Array(n * n); B.puffPx(D, n, B.puffRamp(c), B.puffLobes(r, v, f), r); return { n, D, on: Array.from(D).reduce(function (L, q, i) { if (q) L.push(i); return L; }, []) }; }
test('puffs: a small one is a rounded cloud with a shaded foot, never a plain block', function () {
  ['mist', 'smoke', 'dirt'].forEach(function (c) { const R = Array.from(B.puffRamp(c)); B.PUFR.forEach(function (r) { [0, 1].forEach(function (v) { for (let f = 1; f < 4; f++) {
    const p = puffAt(c, r, v, f), who = c + ' ' + r + '.' + v + ' frame ' + f, xs = p.on.map(function (i) { return i % p.n; }), ys = p.on.map(function (i) { return i / p.n | 0; }), w = Math.max.apply(null, xs) - Math.min.apply(null, xs) + 1, h = Math.max.apply(null, ys) - Math.min.apply(null, ys) + 1;
    assert.ok(p.on.length >= 5, who + ' is there'); assert.ok(p.on.length < w * h * 0.93, who + ' fills its box: ' + p.on.length + ' of ' + w + 'x' + h);
    const tone = function (i) { return R.indexOf(p.D[i]); }, low = p.on.filter(function (i) { return !p.D[i + p.n]; }), high = p.on.filter(function (i) { return !p.D[i - p.n]; }), mean = function (L) { return L.reduce(function (a, i) { return a + tone(i); }, 0) / L.length; };
    assert.ok(new Set(p.on.map(tone)).size >= (r < 3 ? 2 : 3), who + ' has its shades'); assert.ok(mean(high) > mean(low) + 0.8, who + ': lit above, dark below'); assert.ok(high.every(function (i) { return tone(i) > 0; }), who + ': no dark line on top');
    assert.ok(Math.min.apply(null, xs) > 0 && Math.max.apply(null, xs) < p.n - 1 && Math.min.apply(null, ys) > 0 && Math.max.apply(null, ys) < p.n - 1, who + ' is cut off'); } }); }); });
});
test('puffs: they come apart and are gone', function () {
  B.PUFR.forEach(function (r) { [0, 1].forEach(function (v) { const n = []; for (let f = 0; f < B.PUFN; f++) n.push(puffAt('mist', r, v, f).on.length); assert.ok(n[B.PUFN - 1] <= 2, r + ' leaves ' + n[B.PUFN - 1]); assert.ok(n[5] < Math.max.apply(null, n) * 0.75, r + ' thins: ' + n); }); });
});
test('comets: a white-hot head in a closed rim, its tail behind it, whichever way it flies', function () {
  B.CMTEAM.concat('#a8a878').forEach(function (c) { const R = Array.from(B.cometRamp(c)); [3, 4, 5].forEach(function (r) { for (let d = 0; d < 16; d++) { const a = d * Math.PI / 8, n = Math.ceil(r * 4.1) * 2 + 4, seen = new Set();
    for (let f = 0; f < B.CMN; f++) { const D = new Uint32Array(n * n), who = c + ' ' + r + ' way ' + d + ' frame ' + f; B.cometPx(D, n, R, r, a, f); let sx = 0, sy = 0, k = 0; seen.add(Array.from(D).join());
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const q = R.indexOf(D[y * n + x]); if (!D[y * n + x]) continue; assert.ok(x > 0 && y > 0 && x < n - 1 && y < n - 1, who + ' is cut off'); sx += x + 0.5 - n / 2; sy += y + 0.5 - n / 2; k++; if (q > 1) assert.ok(D[y * n + x - 1] && D[y * n + x + 1] && D[y * n + x - n] && D[y * n + x + n], who + ': its rim is open'); }
      assert.strictEqual(D[(n / 2) * n + n / 2], R[5], who + ': its heart'); assert.ok(sx / k * Math.cos(a) + sy / k * Math.sin(a) < -r * 0.3, who + ': its tail'); }
    assert.strictEqual(seen.size, B.CMN, 'it moves'); } }); });
});
test('what the minions throw is asked for as a match starts', function () {
  const D = vm.createContext({ hyp: Math.hypot, supple: function (o) { return o; }, Math, Map, DataView, Uint8Array, Promise, encodeURIComponent, setTimeout: function () { return 1; }, clearTimeout: function () { }, MOVES: G.get('MOVES'), MINION: G.get('MINION'), HORDE: G.get('HORDE'), BYDEX: G.get('BYDEX'), srcParam: function (n, d) { return d; } }); D.window = D; vm.runInContext(read('mdfx') + ';globalThis.T = mbThrown; globalThis.B = MDB;', D);
  const at = function (dex) { return D.BYDEX[dex].ty[0]; }, has = function (L, dex) { return L.indexOf(D.B[at(dex)].t) >= 0 && L.indexOf(D.B[at(dex)].h) >= 0; }, lane = Array.from(D.T({ mode: '' })), horde = Array.from(D.T({ mode: 'survival' }));
  assert.ok(has(lane, D.MINION[0][1]) && has(lane, D.MINION[1][1]) && lane.length === 4); D.HORDE.ranged.forEach(function (d) { assert.ok(has(horde, d), d); });
  assert.ok(/S\.mons\.forEach\(mPreMoves\); if \(mdOk\(\)\) mbThrown\(S\)\.forEach\(mdWant\)/.test(read('main')), 'after the fighters\' own');
});
test('Stadium: the grass is mown in even stripes, and worn only where feet go', function () {
  const M = B.MAPS.arena, t = run(B.arenaTer(M)), W = t.W, H = t.H, O = new Uint32Array(W * H), L = B.TE.LAWN; let lean = [0, 0], bare = 0;
  run(B.GRD.paint(Object.assign(B.pitchOpts(M, t), { g: { createImageData: function (w, h) { return { data: new Uint8ClampedArray(w * h * 4), width: w, height: h }; }, putImageData: function (im, x, y, a, b, w, h) { O.set(new Uint32Array(im.data.buffer).subarray(0, w * h), y * W); } } })));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = y * W + x; if (t.T[k] === L) lean[t.P[k] & 64 ? 1 : 0]++;
    if (t.T[k] === B.TE.DIRT && t.D[k] < -14) { bare++; const c = Math.hypot(x - t.cx, y - t.cy) - B.DAIS.r, b = Math.min.apply(null, M.bases.map(function (q) { return Math.abs(Math.hypot(x - q.x / 2, y - q.y / 2) - M.baseR / 2 - 9); })); assert.ok((c > 2 && c < 20) || b < 12, 'bare earth at ' + x + ', ' + y); } }
  assert.ok(lean[0] > 20000 && lean[1] > 20000 && Math.abs(lean[0] - lean[1]) < (lean[0] + lean[1]) * 0.2, 'both ways of the mower: ' + lean); assert.ok(bare > 250 && bare < 2500, bare + ' bare pixels');
  const ramp = Array.from(B.GRD.RP[L]), tone = function (x0) { let a = 0, n = 0; for (let y = 180; y < 230; y++) for (let x = x0; x < x0 + 24; x++) { const q = ramp.indexOf(O[y * W + x]); if (q >= 0) { a += q; n++; } } return a / n; }, S = [0, 1, 2, 3].map(function (i) { return tone(Math.round(t.cx) - 18 - 36 * 5 + i * 36 + 6); });
  for (let i = 0; i < 3; i++) assert.ok(Math.abs(S[i] - S[i + 1]) > 0.8, 'stripe ' + i + ' and the next: ' + S); assert.ok((S[0] - S[1]) * (S[1] - S[2]) < 0, 'pale and dark by turns');
});
