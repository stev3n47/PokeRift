// The quick paths (v162): things made alike in one layout, and the lean versions of the geometry agree with the plain ones.
// A match gave its fighters new fields as they came up (the first knock-out, the first wet foot, the first beam), and each
// time the browser threw away everything it had compiled for them: up to a hundred functions, and a stutter while they
// were compiled again. None of that shows in a match's result, so these tests are what keeps it so.
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const { load, picker, ROOT } = require('./load');
const src = function (f) { return fs.readFileSync(path.join(ROOT, 'js', f), 'utf8'); };
const CASES = [{ n: 5, min: 8, seed: 3 }, { map: 'rift', n: 3, min: 9, seed: 4 }, { map: 'arena', mode: 'hill', n: 3, min: 5, seed: 5 }, { map: 'arena', mode: 'duel', n: 1, min: 5, seed: 6 }, { mode: 'survival', n: 2, min: 5, seed: 7, human: 0 }];
CASES.forEach(function (c) {
  test('nobody and nothing gains a field while a match is played: ' + (c.map || 'skirmish') + ' ' + (c.mode || c.n + 'v' + c.n), function () {
    const G = load(), pick = picker(c.seed), blue = [], red = []; for (let i = 0; i < c.n; i++) { blue.push(pick(G)); red.push(pick(G)); }
    const o = { blue: blue, red: red, human: c.human === undefined ? -1 : c.human, diff: 'hard', minutes: c.min, seed: c.seed }; if (c.map) o.map = c.map; if (c.mode) o.mode = c.mode;
    const S = G.newMatch(o), own = function (x) { return Object.getOwnPropertyNames(x).join(' '); }, many = function (x) { return Object.getOwnPropertyNames(x).length; }, Unit = G.get('Unit'), Shot = G.get('Shot'), U = own(new Unit()), P = own(new Shot()), nU = many(new Unit()), nP = many(new Shot()), S0 = own(S), extra = {}; let ai = null, shots = 0, n = 0;
    while (S.t < c.min * 3600 && !S.over) { G.step(S, {}); S.ev.length = 0; if (S.t % 20) continue; n++;
      S.units.forEach(function (u) { if (many(u) !== nU) own(u).split(' ').forEach(function (k) { if (U.split(' ').indexOf(k) < 0) extra['unit.' + k] = u.k; }); if (u.ai) { const a = own(u.ai); if (ai === null) ai = a; else if (a !== ai) extra['ai: ' + a] = 1; } });
      S.proj.forEach(function (p) { shots++; if (many(p) !== nP) extra['shot: ' + own(p)] = 1; }); }
    assert.deepStrictEqual(extra, {}); assert.strictEqual(own(S), S0, 'the match itself'); assert.ok(c.mode === 'duel' ? n > 60 : n > 300 && shots > 20 && ai, 'enough was seen: ' + n + ' looks, ' + shots + ' shots');
  });
});
test('what the drawing keeps on a fighter is in the list too', function () { // every u.name = … in the drawing's scripts
  const G = load(), have = new Set(Object.getOwnPropertyNames(new (G.get('Unit'))())), miss = {};
  ['main.js', 'life.js', 'aura.js', 'xray.js', 'fall.js', 'weather.js', 'weight.js', 'guard.js', 'focus.js', 'legible.js', 'room.js', 'warn.js', 'lowsun.js', 'floods.js'].forEach(function (f) { if (!fs.existsSync(path.join(ROOT, 'js', f))) return;
    for (const m of src(f).matchAll(/(?:^|[^\w.$])(?:u|v|me|foe)\.([A-Za-z]\w*)\s*(?:=(?!=)|\+\+|--|[-+*/|]=)/g)) if (!have.has(m[1])) miss[m[1]] = f; });
  assert.deepStrictEqual(Object.keys(miss).filter(function (k) { return !NOTU[k]; }), []);
});
const NOTU = { textContent: 1, tabIndex: 1, onpointerdown: 1 }; // (a v that is an element on the page)
test('a match saved and brought back keeps those layouts, and leaves out what was never set', function () {
  const G = load(), pick = picker(9), t = [0, 1, 2, 3, 4, 5].map(function () { return pick(G); }), S = G.newMatch({ blue: t.slice(0, 3), red: t.slice(3), human: -1, diff: 'hard', minutes: 6, seed: 9 });
  while (S.t < 5000 || !S.proj.length) { G.step(S, {}); S.ev.length = 0; } S.units[0].rf = [1, 2, 3]; S.units[0].rfM = { a: 1 };
  const json = G.snapshot(S); assert.ok(!/"rfM?":/.test(json), 'the drawing\'s own pictures are not saved'); assert.ok(!/undefined/.test(json));
  const G2 = load(), S2 = G2.restore(json), U = Object.getOwnPropertyNames(new (G2.get('Unit'))()).join(' '), P = Object.getOwnPropertyNames(new (G2.get('Shot'))()).join(' ');
  S2.units.forEach(function (u) { assert.strictEqual(Object.getOwnPropertyNames(u).join(' '), U); }); S2.proj.forEach(function (p) { assert.strictEqual(Object.getOwnPropertyNames(p).join(' '), P); });
});
test('hyp() is Math.hypot() to the last bit, for two numbers', function () {
  const hyp = load().get('hyp'), odd = [0, -0, 1, -1, 3, 4, 1e-320, 1e308, -1e308, Infinity, -Infinity, NaN, 0.1, 16777217], both = function (a, b) { return Math.abs(a) === Infinity && b !== b; }; let s = 12345; const r = function () { s = (s * 16807) % 2147483647; return s / 2147483647; };
  odd.forEach(function (a) { odd.forEach(function (b) { if (both(a, b) || both(b, a)) return; /* (endless and not a number at once: never asked) */ assert.ok(Object.is(hyp(a, b), Math.hypot(a, b)), a + ', ' + b + ': ' + hyp(a, b) + ' and ' + Math.hypot(a, b)); }); });
  for (let i = 0; i < 200000; i++) { const m = Math.pow(10, r() * 8 - 4), a = (r() - 0.5) * m, b = (r() - 0.5) * (i & 1 ? m : 1); if (!Object.is(hyp(a, b), Math.hypot(a, b))) assert.fail(a + ', ' + b); }
});
test('nobody asks hyp() about three numbers', function () { // it would leave the third out
  fs.readdirSync(path.join(ROOT, 'js')).forEach(function (f) { const s = src(f); let i = -1;
    while ((i = s.indexOf('hyp(', i + 1)) >= 0) { if (/[\w.]/.test(s[i - 1] || '')) continue; let d = 0, n = 1, j = i + 3; for (; j < s.length; j++) { const ch = s[j]; if ('([{'.includes(ch)) d++; else if (')]}'.includes(ch)) { if (!--d) break; } else if (ch === ',' && d === 1) n++; } assert.strictEqual(n, 2, f + ': ' + s.slice(i, j + 1)); } });
});
test('the lean lane sums agree with laneProject(), and brushAt() with a plain search', function () {
  const G = load(), M = G.get('MAPS'), at = G.get('laneAt'), dist = G.get('laneDist'), pr = G.get('laneProject'), brush = G.get('brushAt'); let hits = 0, tried = 0;
  for (let round = 0; round < 2; round++) Object.keys(M).forEach(function (k) { const m = M[k], W = m.W || m.w, H = m.H || m.h; // (twice, so that each map's patches are asked for after another's)
    for (let i = 0; i < 1500; i++) { const x = (i * 7919 % 10007) / 10007 * W, y = (i * 104729 % 10009) / 10009 * H; tried++; assert.ok(x === x && y === y, k);
      m.lanes.forEach(function (L) { const q = pr(L, x, y); assert.strictEqual(at(L, x, y), q.s); assert.ok(Object.is(dist(L, x, y), Math.hypot(x - q.px, y - q.py)), k); });
      let w = -1; (m.brush || []).some(function (b, j) { const dx = (x - b.x) / b.rx, dy = (y - b.y) / b.ry; if (dx * dx + dy * dy < 1) { w = j; return true; } return false; }); assert.strictEqual(brush(m, x, y), w); if (w >= 0) hits++; } });
  assert.ok(hits > 40, hits + ' of ' + tried + ' in the tall grass');
});
test('every speck is made with the same fields in the same order', function () { // a new one that isn't makes drawParts() slower for all
  const want = 'k x y z vx vy vz life max s ty c d f g v gs'; let n = 0;
  fs.readdirSync(path.join(ROOT, 'js')).forEach(function (f) { const s = src(f); let i = -1;
    while ((i = s.indexOf('P2({', i + 1)) >= 0) { const names = []; let d = 0, j = i + 3, key = true, w = ''; for (; j < s.length; j++) { const ch = s[j]; if (ch === "'") { j = s.indexOf("'", j + 1); continue; } if ('([{'.includes(ch)) { d++; continue; } if (')]}'.includes(ch)) { if (!--d) break; continue; } if (d !== 1) continue; if (ch === ',') { key = true; w = ''; } else if (key && ch === ':') { names.push(w.trim()); key = false; } else if (key) w += ch; } n++; assert.strictEqual(names.join(' '), want, f + ': ' + s.slice(i, i + 80)); } });
  assert.ok(n >= 6, n + ' places');
});
test('leaves share one sheet, each colour painted once', function () {
  const s = src('fx.js'), i = s.indexOf('const LFSHP = '), j = s.indexOf('function drawParts()'); let made = 0, boxes = 0; const draws = [], g = { clearRect: function () { }, fillRect: function () { boxes++; } };
  const F = new Function('document', 'mix', 'pxA', 'gA', s.slice(i, j) + '; return { leafPic: leafPic, leafDraw: leafDraw, LFS: LFS, A: [LFSHP, LEAFB, STRW] };')({ createElement: function () { made++; return { getContext: function () { return g; } }; } }, function (c) { assert.match(c, /^#[0-9a-f]{6}$/); return c; }, function (a) { return Math.min(1, a); }, { drawImage: function () { draws.push([].slice.call(arguments, 1)); } });
  const a = F.leafPic('leaf', '#58a85a', true), b0 = boxes; assert.strictEqual(F.leafPic('leaf', '#58a85a', true), a); assert.strictEqual(boxes, b0, 'painted once'); assert.notStrictEqual(F.leafPic('leaf', 'rgb(88,168,90)', true), a);
  F.A.forEach(function (R) { assert.strictEqual(R.length, 4); R.forEach(function (f) { assert.ok(f[0].length <= 6 && f.length <= 5, 'it fits its place'); }); });
  const at = new Set(); for (let k = 0; k < 238; k++) { const P = F.leafPic('leaf', '#' + (0x100000 + k).toString(16), false); assert.ok(P.x + 24 <= 240 && P.y + 5 <= 120); at.add(P.x + ',' + P.y); } assert.strictEqual(at.size, 238, 'no two in one place');
  F.leafPic('straw', '#d8b45a', false); assert.strictEqual(F.LFS.n, 1, 'full: it starts again'); assert.strictEqual(made, 1);
  F.leafDraw({ k: 'leaf', c: '#58a85a', s: 3, z: 9, x: 100, max: 36, life: 20, f: undefined }, 0, 0.5, 60); assert.strictEqual(draws.length, 1); draws[0].forEach(function (v) { assert.strictEqual(v, Math.round(v)); });
});
