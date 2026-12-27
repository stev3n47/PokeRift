'use strict';
// js/floods.js: the Stadium's evening, its floodlights and the four shadows they throw (v167).
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const src = function (f) { return fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'); };
function page(o) {
  const log = { sfx: [], cheer: 0, draw: [] }, canvas = function () { const c = { width: 0, height: 0 }; c.getContext = function () { return { fillRect() { }, clearRect() { }, setTransform() { }, drawImage() { }, putImageData(im) { c.D = im; }, createImageData(w, h) { return { data: new Uint8ClampedArray(w * h * 4), width: w, height: h }; } }; }; return c; };
  const ctx = { save() { }, restore() { }, setTransform() { }, translate() { }, scale() { }, fillRect(x, y, w, h) { log.draw.push(['rect', x, y, w, h, this.globalAlpha]); }, drawImage(c, x, y) { log.draw.push(['pic', c, x, y, this.globalAlpha]); } };
  const P = vm.createContext(Object.assign({ Math, Map, Object, WeakMap, hyp: Math.hypot, clamp(v, a, b) { return v < a ? a : v > b ? b : v; }, gHash(x, y, s) { return ((x * 73 + y * 151 + s * 37) % 97) / 97; }, document: { createElement: canvas }, ctx, paused: false, st: {}, QL: 0, RFN: 5, camX: 1000, camY: 600, cheer: 0, wv: { width: 560, height: 260 }, scSilN: 0, isStruct() { return false; }, todOn() { return true; },
    sfx(n) { log.sfx.push(n); }, cheerUp() { log.cheer++; }, flashes() { }, bg: { width: 1000, height: 600, seats: [], night: { width: 1000, height: 600 }, masts: [[100, 90], [900, 90], [100, 510], [900, 510]] }, S: { mode: 'hill', t: 0, end: 36000, round: 1, score: [0, 0] }, scPick(s) { return { a: s.a, sx: 0, sy: 0 }; }, sunCast(im, sx, sy, w, top, foot, k, vx, vy) { return { width: 20, height: 9, ox: 0, oy: 0, vx: vx, vy: vy }; } }, o || {}));
  vm.runInContext(src('floods.js') + ';globalThis.F = { FLD, FLDB, fldWant, fldLamp, fldTone, fldFrame, fldFree, drawStands, drawCrossed, drawFloods, get on() { return fldOn; }, get t() { return fldT; }, get q() { return fldQ; }, get kept() { return fldP.size; } };', P); P.log = log; return P;
}
test('the night match: gold at the kick-off, dusk, then the four lamps one after another and the roar with the last', function () {
  const P = page(), F = P.F; let was = 0; const first = F.fldFrame(); assert.ok(first > 0.1 && first < 0.3, 'a low sun already: ' + first); assert.strictEqual(F.on, 0);
  for (let f = 0; f < 9000 && F.t < 0; f++) { P.S.t++; const h = F.fldFrame(); assert.ok(h >= was - 1e-9 && h < 0.9, 'it only gets later'); was = h; } assert.ok(P.S.t > 110 * 60 && P.S.t < 125 * 60, 'two minutes in: ' + P.S.t / 60); assert.strictEqual(P.log.sfx.length, 0);
  const at = []; for (let f = 0; f < 200; f++) { const n = P.log.sfx.length; F.fldFrame(); if (P.log.sfx.length > n) at.push(f); } assert.deepStrictEqual(P.log.sfx, ['lamp', 'lamp', 'lamp', 'lamp', 'stir']); assert.strictEqual(P.log.cheer, 1); assert.ok(at[1] - at[0] === F.FLD.gap && at[3] - at[2] === F.FLD.gap); assert.strictEqual(F.on, 1); assert.strictEqual(F.fldFrame(), 0, 'and the pitch is as bright as by day');
});
test('the night match: a Duel\'s second round and a Hill team well on its way bring it on; a match taken up again is where it was', function () {
  const F = page().F; assert.strictEqual(F.fldWant({ mode: 'duel', t: 600, round: 2 }), 1); assert.ok(F.fldWant({ mode: 'duel', t: 600, round: 1 }) < 0.2); assert.strictEqual(F.fldWant({ mode: 'hill', t: 600, score: [3, F.FLD.score] }), 1);
  const P = page(); P.S.t = 9000; assert.strictEqual(P.F.fldFrame(), 0); assert.strictEqual(P.F.on, 1); for (let i = 0; i < 99; i++) P.F.fldFrame(); assert.strictEqual(P.log.sfx.length, 0, 'no lamps going on again');
  const D = page(); D.S.mode = 'duel'; D.F.fldFrame(); D.S.round = 2; let n = 0; while (D.F.t < 0 && n < 999) { D.F.fldFrame(); n++; } assert.ok(n > 60 && n < 300, 'it falls, it doesn\'t switch: ' + n); D.paused = true; const t = D.F.t; D.F.fldFrame(); assert.strictEqual(D.F.t, t, 'and waits while the match is paused');
});
test('the night match: a lamp flickers as it catches, unless effects are to be few; tones meet in a narrow seam', function () {
  const F = page().F, L = []; for (let f = 0; f < 60; f++) L.push(F.fldLamp(0, f)); assert.strictEqual(L[0], 0); assert.strictEqual(L[59], 1); assert.ok(L.some(function (v, i) { return i && v < L[i - 1]; })); let was = 0; for (let f = 0; f < 60; f++) { const v = F.fldLamp(0, f, true); assert.ok(v >= was); was = v; }
  const seam = function (v) { const S = new Set(); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) S.add(F.fldTone(v, x, y)); return S.size; }; assert.strictEqual(seam(1.2), 1); assert.strictEqual(seam(1.9), 1); assert.strictEqual(seam(1.5), 2);
});
test('the night match: everyone throws four shadows, away from the masts, the darkest from the nearest', function () {
  const P = page(); P.S.t = 9000; P.F.fldFrame(); const set = { a: { fw: 40, fh: 40, img: 1 }, foot: 16, h: 24 }, u = { rf: [set, 'Idle', 0, 0, 700, 460, 1, 2, 500], rfT: 5 }; P.F.drawCrossed([u, { rf: u.rf, rfT: 1 }, { dec: 1, rf: u.rf, rfT: 5 }], 0, 0); const D = P.log.draw; assert.strictEqual(D.length, 4, 'one body, four shadows'); D.forEach(function (d) { assert.ok(Number.isInteger(d[2]) && Number.isInteger(d[3])); });
  assert.deepStrictEqual(D.map(function (d) { return [Math.sign(d[1].vx), Math.sign(d[1].vy)].join(); }), ['1,1', '-1,1', '1,-1', '-1,-1']); assert.ok(D[0][4] > D[1][4] && D[0][4] > D[3][4] && D[0][4] <= P.F.FLD.most); const n = P.F.kept; P.F.drawCrossed([u], 0, 0); assert.strictEqual(P.F.kept, n, 'made once'); P.F.fldFree(); assert.strictEqual(P.F.kept, 0);
  [{ QL: 2 }, { todOn() { return false; } }].forEach(function (o) { const Q = page(o); Q.S.t = 9000; Q.F.fldFrame(); Q.F.drawCrossed([u], 0, 0); assert.strictEqual(Q.log.draw.length, 0); });
});
test('the night match: only the stands go really dark, the lawn a little, and past the map\'s edge it is dark too', function () {
  const P = page(); P.S.t = 9000; P.F.fldFrame(); P.F.drawStands(10, -40, 20); const D = P.log.draw; assert.ok(D.some(function (d) { return d[0] === 'pic' && d[1] === P.bg.night; })); assert.ok(D.some(function (d) { return d[0] === 'rect' && d[1] === -40 && d[3] === 40; }));
  const a = src('arena.js'); assert.ok(/DN\[i \+ 3\] = \[0, 26, 46, 64\]/.test(a) && /\[0, 46, 88, 124, 156, 184\]/.test(a)); const m = src('main.js'); assert.ok(m.indexOf('drawStands(t, ix, iy)') < m.indexOf('drawCrossed(list, ix, iy)') && m.indexOf('drawCrossed(list, ix, iy)') < m.indexOf('drawWarns();')); assert.ok(src('fx.js').includes('fldFree()'));
});
