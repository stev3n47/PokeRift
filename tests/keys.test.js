'use strict';
globalThis.hyp = Math.hypot; // js/maps.js's, for the files required alone
// v146: the battle buttons as keys (js/keys.js), the Ultimate's call-out (js/cutin.js), the panels' frame, and the towers
// painted on another thread (js/brush.js).
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const src = function (f) { return fs.readFileSync(path.join(__dirname, '..', f), 'utf8'); }, page = src('index.html'), css = src('css/style.css');
const K = require('../js/keys.js'), C = require('../js/cutin.js');

test('a key is drawn in whole screen pixels, with room on its face for its picture', function () {
  [[54, 1], [60, 2], [60, 3], [78, 3], [84, 1], [96, 2.625], [66, 1.5]].forEach(function (q) { const k = K.kyScale(q[0], q[1]), n = Math.floor(q[0] * q[1] / k); assert.ok(Number.isInteger(k) && k >= 1); assert.ok(n >= 34 && n <= 84, q + ': ' + n + ' pixels across'); });
  [[44, 1], [44, 2], [44, 3], [48, 2.625]].forEach(function (q) { const k = K.kyScale(q[0], q[1], true), n = Math.floor(q[0] * q[1] / k); assert.ok(n >= 26 && n <= 46, q + ': ' + n + ' pixels across'); }); // a small one holds a picture of 16
});
test('a key is round, edged all the way round, and its cooldown runs clockwise from the top', function () {
  [33, 40, 45, 60].forEach(function (N) { const S = K.kyShape(N), at = function (x, y) { return S.P[y * N + x]; }, c = N >> 1;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) assert.strictEqual(!!at(x, y), !!at(N - 1 - x, y), N + ' is lopsided at ' + x + ', ' + y);
    for (let y = 0; y < N; y++) { let x = 0; while (x < N && !at(x, y)) x++; if (x < N) assert.strictEqual(at(x, y), 1, 'no edge on row ' + y + ' of ' + N); }
    assert.ok(at(c, c) >= 6, 'its face'); const a = function (x, y) { return S.A[y * N + x]; }; assert.ok(a(c + 3, 1) < 0.1 && Math.abs(a(N - 2, c) - 0.25) < 0.02 && Math.abs(a(c, N - 2) - 0.5) < 0.02 && Math.abs(a(1, c) - 0.75) < 0.02 && a(c - 4, 1) > 0.9); });
});
test('every key has its button, and every button on the screen its key', function () {
  K.KY.ids.forEach(function (id) { assert.ok(new RegExp('<button class="cb[^"]*" id="' + id + '"').test(page), 'no button ' + id); });
  assert.strictEqual((page.match(/class="cb[ "]/g) || []).length, K.KY.ids.length); assert.ok(!/class="cb[^"]*glass/.test(page), 'a key is not a panel');
});
test('the call-out shoots in, stays to be read and goes, and fits across any screen', function () {
  const q = C.CTN; assert.strictEqual(C.cutAt(0), -1); let was = -2; for (let f = 0; f <= q.inn + q.hold + q.out; f++) { const v = C.cutAt(f); assert.ok(v >= was && v >= -1 && v <= 1); was = v; } assert.strictEqual(was, 1);
  for (let f = q.inn; f <= q.inn + q.hold; f++) assert.ok(C.cutAt(f) === 0, 'it moves while you read it'); assert.ok(q.inn + q.hold + q.out < 60, 'under a second');
  [[150, 320, 2], [380, 390, 3], [380, 844, 3], [260, 1600, 1], [420, 360, 1]].forEach(function (s) { const k = C.cutPx(s[0], s[1], s[2]); assert.ok(Number.isInteger(k) && k >= 1 && k <= 2 * s[2]); if (k > 1) assert.ok(s[0] * k <= s[1] * s[2], s + ': wider than the screen'); });
});
test('the call-out keeps to its side of a sideways phone, and moves up or down to leave you in sight', function () {
  [150, 228, 260].forEach(function (w) { const k = C.cutPx(w, 750, 3, 342); assert.ok(k >= 3 && w * k <= 750 * 3 * 0.5, w + ' at ' + k + ' reaches the middle'); }); assert.strictEqual(C.cutPx(260, 390, 3, 664), 4, 'nearly across an upright one'); assert.strictEqual(C.cutPx(250, 1280, 1, 720), 2, 'as big as ever on a computer');
  const at = C.CTN.at * 700; assert.ok(Math.abs(C.cutRow(400, 88, 0, 1280, 700, []) - at) < 1, 'in its place with nobody there'); const you = { x: 195, y: 330, w: 50, h: 90, k: 8 };
  [0, 1].forEach(function (t) { const y = C.cutRow(360, 88, t, 390, 664, [you]); assert.ok(y >= you.y || y + 88 <= you.y - you.h, 'over you at ' + y); assert.ok(y > 100 && y + 88 < 580); }); assert.ok(Math.abs(C.cutRow(300, 88, 1, 1280, 700, [you]) - at) < 1, 'nobody is on that side');
});
test('the panels of a match share one frame, and none keeps a rounded corner of its own', function () {
  const F = css.slice(css.indexOf('#battle :is(.glass,#toast')); assert.ok(F.length > 200, 'the frame'); const round = css.split('\n').filter(function (l) { return /border-radius:/.test(l); }).map(function (l) { return l.slice(0, l.indexOf('{')); }); assert.deepStrictEqual(round, ['.cb', '#stick'], 'only what a thumb presses round is round'); assert.ok(!/^[^}]*--rh:/.test(F), 'its colours are set apart: here they outrank every variant'); assert.ok(/#battle :where\(\.glass,#toast[^)]*\)\{--rh:[^}]*--rm:[^}]*--rl:/.test(css)); assert.ok(src('js/main.js').indexOf("setProperty('--u'") > 0, 'its pixel, set for the screen');
});
test('a tip that no longer fits is dropped, and the next one shown', function () {
  const m = src('js/main.js'), i = m.indexOf('function msgQ('), shown = [], hid = {}, msgQ = new Function('$', 'say', 'setTimeout', 'clearTimeout', m.slice(i, m.indexOf('\n}', i) + 2) + ' return msgQ;')(function () { return { classList: { add: function () { hid.on = true; }, remove: function () { hid.on = false; } } }; }, function () { }, function () { }, function () { });
  const Q = msgQ('toast', 1000, 500, function (b, x) { shown.push(x.s); }), tip = function (x) { return x.tip; }; Q.push({ s: 'aim', tip: true }); Q.push({ s: 'bought' }); Q.push({ s: 'ult', tip: true }); Q.drop(tip); assert.deepStrictEqual(shown, ['aim', 'bought']); assert.strictEqual(hid.on, false); Q.drop(tip); assert.deepStrictEqual(shown, ['aim', 'bought']);
  Q.drop(function () { return true; }); assert.strictEqual(hid.on, true); Q.drop(tip); Q.push({ s: 'back' }); assert.deepStrictEqual(shown, ['aim', 'bought', 'back']);
});
test('the towers and the guardian come out the same from the other thread as from the page', function () {
  const files = ['maps', 'ground', 'arena', 'towers', 'guard', 'brush'].map(function (f) { return src('js/' + f + '.js').replace(/^if \(typeof module.*$/m, ''); }), sum = function (q) { return [q.w, q.h, q.ax, q.ay, require('crypto').createHash('sha1').update(Buffer.from(q.m.buffer)).update(Buffer.from(q.n.buffer)).digest('hex')].join(); };
  const sent = [], W = vm.createContext({ hyp: Math.hypot, supple: function (o) { return o; }, Math: Math, console: console, performance: performance, postMessage: function (d) { sent.push(d); } }); W.importScripts = function () { [].forEach.call(arguments, function (i) { vm.runInContext(files[i], W); }); };
  vm.runInContext('const work = ' + require('../js/brush.js').brushWork.toString() + '; work({ data: { src: [0, 1, 2, 3, 4, 5], tw: ["0:0", "g"], last: false } }); work({ data: { tw: ["0:4"], last: true } })', W); // asked twice, it loads its scripts once
  assert.ok(!sent.some(function (d) { return d.bad; }), JSON.stringify(sent).slice(0, 200)); assert.deepStrictEqual(sent.map(function (d) { return d.k || String(d.done); }), ['0:0', 'g', 'false', '0:4', 'true']);
  const P = vm.createContext({ hyp: Math.hypot, supple: function (o) { return o; }, Math: Math, console: console, performance: performance }); files.forEach(function (f) { vm.runInContext(f, P); });
  assert.strictEqual(sum(sent[0].q), sum(vm.runInContext('towerPaint(0, 0)', P))); assert.strictEqual(sum(sent[3].q), sum(vm.runInContext('towerPaint(0, 4)', P))); assert.strictEqual(sum(sent[1].q), sum(vm.runInContext('guardPaint()', P)));
});
test('jobs that can only wait go to the back, and one with more to do stays at the front', function () {
  const s = src('js/steady.js'), f = s.slice(s.indexOf('function jobNext(Q)')), jobNext = new Function('AGAIN', 'WAIT', f.slice(0, f.indexOf('\n')) + ' return jobNext;')('again', 'wait');
  const did = []; let n = 0, ready = false; const Q = [function () { did.push('a' + n); return ++n < 3 ? 'again' : undefined; }, function () { if (!ready) return 'wait'; did.push('w'); }, function () { did.push('b'); }];
  assert.ok(jobNext(Q) && jobNext(Q) && jobNext(Q)); assert.strictEqual(Q.length, 2); assert.strictEqual(jobNext(Q), false); assert.ok(jobNext(Q)); ready = true; assert.ok(jobNext(Q)); assert.deepStrictEqual(did, ['a0', 'a1', 'a2', 'b', 'w']); assert.strictEqual(Q.length, 0);
});
