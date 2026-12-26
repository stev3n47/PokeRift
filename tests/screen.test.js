'use strict';
globalThis.hyp = Math.hypot; // js/maps.js's, for the files required alone
// v145's match screen (js/minimap.js, stick.js, ko.js, finale.js, notes.js) and the ground painted on another thread (js/brush.js).
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const src = function (f) { return fs.readFileSync(path.join(__dirname, '..', f), 'utf8'); }, page = src('index.html');
const S = require('../js/stick.js'), K = require('../js/ko.js'), F = require('../js/finale.js'), M = require('../js/minimap.js');
const has = function (id) { return page.indexOf('id="' + id + '"') >= 0 || src('js/main.js').indexOf("'" + id + "'") >= 0; };

test('the thumbstick shows the way it is pushed: sixteen ways, two strengths, none at rest', function () {
  assert.deepStrictEqual(S.skWay(0, 0), [-1, 0]); assert.deepStrictEqual(S.skWay(0.05, -0.05), [-1, 0]); // a resting thumb trembles
  assert.deepStrictEqual(S.skWay(1, 0), [0, 2]); assert.deepStrictEqual(S.skWay(0, 0.5), [4, 1]); assert.deepStrictEqual(S.skWay(-0.5, 0), [8, 1]); assert.deepStrictEqual(S.skWay(0, -1), [12, 2]);
  assert.deepStrictEqual(S.skWay(1, -0.01), [0, 2]); // just past a full turn is the first way again, not a seventeenth
  for (let i = 0; i < 360; i++) { const w = S.skWay(Math.cos(i * Math.PI / 180), Math.sin(i * Math.PI / 180))[0]; assert.ok(w >= 0 && w < 16, i + ': ' + w); }
});
test('the knocked out card adds up the last ten seconds by who dealt it, most first', function () {
  const L = [{ t: 100, n: 'Onix', d: 90, mn: 'Rock Slide' }, { t: 900, n: 'Gengar', d: 40, mn: 'Shadow Ball' }, { t: 950, n: 'Gengar', d: 70, mn: 'Burn' }, { t: 980, n: 'Gengar', d: 40, mn: 'Shadow Ball' }, { t: 990, n: 'A tower', d: 60 }], T = K.koTally(L, 1000);
  assert.deepStrictEqual(T.map(function (g) { return [g.n, g.d]; }), [['Gengar', 150], ['A tower', 60]]); // Onix's was longer ago
  assert.deepStrictEqual(T[0].mv, [['Shadow Ball', 80], ['Burn', 70]]); assert.deepStrictEqual(T[1].mv, [['', 60]]); assert.strictEqual(K.koTally(L, 0).length, 3); assert.deepStrictEqual(K.koTally([], 1000), []);
});
test('a move\'s name on that card is never cut mid-word: as many of its words as fit', function () {
  const w = function (n) { return function (s) { return s.length > n; }; }; assert.strictEqual(K.koWord('Energy Ball', w(11)), 'Energy Ball'); assert.strictEqual(K.koWord('Energy Ball', w(10)), 'Energy'); assert.strictEqual(K.koWord('High Jump Kick', w(10)), 'High Jump'); assert.strictEqual(K.koWord('U-turn', w(4)), ''); assert.strictEqual(K.koWord('Thunderbolt', w(6)), '');
});
test('the big letters are the font\'s, doubled with their steps smoothed', function () {
  assert.deepStrictEqual(F.twice([[1, 1], [1, 1]]), [[0, 1, 1, 0], [1, 1, 1, 1], [1, 1, 1, 1], [0, 1, 1, 0]]); // a block keeps its size, its corners rounded
  assert.deepStrictEqual(F.twice([[1], [1], [1]]).slice(1, 5), [[1, 1], [1, 1], [1, 1], [1, 1]]); // a stem stays solid and straight
  const st = F.twice([[1, 0], [0, 1]]); assert.strictEqual(st.length, 4); assert.strictEqual(st[0].length, 4); assert.ok(st[0][0] && st[3][3]);
});
test('each letter of the ending drops in, one after another, and settles on the line', function () {
  assert.strictEqual(F.finLetter(0, 0), null); let was = null; for (let f = 12; f < 12 + F.FNL.fall; f++) { const y = F.finLetter(0, f); assert.ok(y <= 0 && Number.isInteger(y)); if (was !== null) assert.ok(y >= was); was = y; }
  for (let i = 0; i < 9; i++) assert.strictEqual(F.finLetter(i, 200), 0, 'letter ' + i); assert.strictEqual(F.finLetter(3, 14), null); // the fourth waits its turn
});
test('the minimap\'s pictures are whole: rows of one length, and round where they are round', function () {
  Object.keys(M.MM).forEach(function (k) { const p = M.MM[k]; if (Array.isArray(p) && typeof p[0] === 'string' && p[0][0] !== '#') p.forEach(function (r) { assert.strictEqual(r.length, p[0].length, k); }); });
  for (let r = 1; r < 12; r++) { assert.strictEqual(M.mmHalf(r, 0), r); assert.strictEqual(M.mmHalf(r, 3), M.mmHalf(r, -3)); }
});
test('every tip and note points at a button and a picture the page has', function () {
  const N = src('js/notes.js'), A = N + src('js/main.js'), ic = src('js/icons.js'), at = [], btn = [], pics = []; let n = 0;
  N.replace(/hint\('\w+'.*?, ('\w+'|\{ (?:btn: '(\w+)'|mv: [^}]+) \})(?:, '(\w+)')?\)\) return/g, function (m, i, b, a) { n++; if (b) btn.push(b); if (i[0] === "'") pics.push(i.slice(1, -1)); if (a) at.push(a); });
  A.replace(/toast\([^;]*?\bi: '(\w+)'/g, function (m, i) { pics.push(i); }); A.replace(/\bat: '(\w+)'/g, function (m, i) { at.push(i); });
  assert.ok(n >= 7, n + ' tips'); at.concat(btn).forEach(function (id) { assert.ok(has(id) || /^m[0-9]$/.test(id), 'no button ' + id); });
  const B = ic.slice(ic.indexOf('const BICO = {'), ic.indexOf('const BICO_AT')); pics.forEach(function (k) { assert.ok(new RegExp('\\b' + k + ': ').test(B), 'no picture ' + k); });
});
test('the ground comes out the same from the other thread as from the page', function () {
  const files = ['maps', 'ground', 'arena', 'brush'].map(function (f) { return src('js/' + f + '.js').replace(/^if \(typeof module.*$/m, ''); }), sum = function (o) { return require('crypto').createHash('sha1').update(Buffer.from(o.buffer || o)).digest('hex'); };
  const make = function (extra) { return vm.createContext(Object.assign({ hyp: Math.hypot, supple: function (o) { return o; }, Math: Math, console: console, performance: performance }, extra)); };
  const sent = [], W = make({ postMessage: function (d) { sent.push(d); } }); W.importScripts = function () { [].forEach.call(arguments, function (i) { vm.runInContext(files[i], W); }); };
  vm.runInContext('(' + require('../js/brush.js').brushWork.toString() + ')({ data: { src: [0, 1, 2, 3], id: "arena" } })', W);
  assert.ok(!sent.some(function (d) { return d.bad; }), JSON.stringify(sent[0]).slice(0, 200)); const last = sent.pop(), strips = sent.map(function (d) { return d.y + ' ' + d.h + ' ' + sum(d.a); });
  // the page itself, with a worker that stays silent while the map is needed at once
  const got = [], ctx = { createImageData: function (w, h) { return { data: new Uint8ClampedArray(w * h * 4), width: w, height: h }; }, putImageData: function (im, x, y, a, b, w, h) { got.push(y + ' ' + h + ' ' + sum(im.data.slice(0, w * h * 4))); } };
  const P = make({ document: { createElement: function () { return { getContext: function () { return ctx; } }; } }, URL: { revokeObjectURL: function () { } }, stopped: 0 }); files.forEach(function (f) { vm.runInContext(f, P); });
  const r = vm.runInContext('var B = { at: performance.now(), t: null, bad: false, u: "", w: { terminate: function () { stopped++; } } }, it = layGround(MAPS.arena, B), q = it.next(), first = q.value === WAIT; bakeNow = true; do q = it.next(); while (!q.done); ({ first: first, t: q.value.t, stopped: stopped, bad: B.bad })', P);
  assert.ok(r.first, 'it waits for the worker'); assert.ok(r.bad && r.stopped === 1, 'and stops it when it can wait no longer'); assert.deepStrictEqual(got, strips); assert.ok(strips.length > 5); assert.strictEqual(sum(r.t.T), sum(last.t.T)); assert.strictEqual(sum(r.t.P), sum(last.t.P));
});
