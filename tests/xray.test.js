'use strict';
// js/xray.js: what counts as covering a Pokémon, so that only the covered part of it shows through (v144).
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const made = [], canvas = function () { const c = { width: 0, height: 0, getContext: function () { return { setTransform: function () { }, clearRect: function () { c.wiped = (c.wiped || 0) + 1; } }; } }; made.push(c); return c; };
const B = vm.createContext({ Math, RFN: 7, document: { createElement: canvas }, isStruct: function (u) { return u.k === 'tow'; }, twMem: function (u) { return u.mem; }, STK: { inView: function (m, X, Y, W, H) { return X > -10 && X < W + 10 && Y > 0 && Y - m.h < H; } },
  scPick: function () { return { a: {} }; }, scGeo: function (a, r) { return r.box; } });
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'xray.js'), 'utf8') + ';globalThis.X = { XRAY, xrOver, xrCanvas, next: function () { xrN = 0; } };', B); const X = B.X;
const me = { x: 100, y: 100, w: 20, h: 24 }; // its box, in art pixels
test('a tower covers whoever its picture reaches, and a fallen one covers nobody', function () {
  const T = function (x, y, o) { return Object.assign({ k: 'tow', mem: { pic: [{ ax: 20, ay: 90, w: 40, h: 96 }, x, y] } }, o); };
  assert.ok(X.xrOver(T(110, 150), me, true)); assert.ok(X.xrOver(T(135, 150), me, true), 'its edge'); assert.ok(!X.xrOver(T(145, 150), me, true), 'beside it'); assert.ok(!X.xrOver(T(110, 240), me, true), 'well south of it'); assert.ok(!X.xrOver(T(110, 150, { dead: true }), me, true)); assert.ok(!X.xrOver({ k: 'tow', mem: {} }, me, true), 'not drawn yet');
});
test('a tree covers, a bush or a stone too low to hide anyone doesn\'t', function () {
  const V = function (h, ax, ay) { return { vox: 1, m: { h: h }, ax: ax, ay: ay }; }; assert.ok(X.xrOver(V(40, 110, 140), me, false)); assert.ok(!X.xrOver(V(X.XRAY.tall - 1, 110, 120), me, false)); assert.ok(!X.xrOver(V(40, 180, 140), me, false));
});
test('any body covers you, only a big one covers the others, and one not on screen this frame covers nobody', function () {
  const U = function (h, o) { return Object.assign({ k: 'mon', rf: [{ h: h, box: { x: 210, y: 210, w: 40, h: h * 2 } }], rfT: 7 }, o); };
  assert.ok(X.xrOver(U(24), me, true)); assert.ok(!X.xrOver(U(24), me, false)); assert.ok(X.xrOver(U(X.XRAY.big), me, false)); assert.ok(!X.xrOver(U(60, { rfT: 6 }), me, true)); assert.ok(!X.xrOver({ k: 'mon' }, me, true));
});
test('the small canvases are used again frame after frame, wiped, and only ever grow', function () {
  X.next(); const a = X.xrCanvas(20, 30), b = X.xrCanvas(10, 10); assert.notStrictEqual(a, b); X.next(); const c = X.xrCanvas(18, 30); assert.strictEqual(c, a); assert.strictEqual(c.wiped, 1); assert.deepStrictEqual([c.width, c.height], [20, 30]);
  X.next(); X.xrCanvas(40, 8); assert.deepStrictEqual([a.width, a.height], [40, 30]); assert.strictEqual(made.length, 2);
});
test('behind a tree a fighter shows filled in, behind another body only as a line round it; you always show filled in', function () {
  const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'xray.js'), 'utf8'), ops = [], g = { setTransform: function () { }, clearRect: function () { }, drawImage: function () { ops.push(this.globalCompositeOperation); } }, ctx = { drawImage: function () { ops.push('shown ' + this.globalAlpha); } };
  const H = { k: 'mon', team: 0, x: 0, y: 0 }, C = vm.createContext({ Math, S: { human: H }, RFN: 1, ctx: ctx, TEAMC: ['#00f', '#f00'], document: { createElement: function () { return { width: 0, height: 0, getContext: function () { return g; } }; } }, isStruct: function () { return false; }, twMem: function () { }, STK: { inView: function () { return true; } }, scRim: function () { return {}; }, scPick: function () { return { a: {}, sx: 0, sy: 0 }; }, scGeo: function (a, r) { return { x: 0, y: 0, w: 40, h: r.h * 2 }; } });
  vm.runInContext(src + ';xrShape = function () { }; xrOver = function (o) { return !!o.over; }; globalThis.go = xrDraw;', C); const run = function (u, over) { ops.length = 0; C.go([u, over], 0); return ops.slice(); }, foe = { k: 'mon', team: 1, x: 9, y: 9, rf: [{ h: 20 }], rfT: 1 };
  assert.deepStrictEqual(run(foe, { over: 1, k: 'mon' }), ['source-in', 'destination-out', 'shown 1']); assert.deepStrictEqual(run(foe, { over: 1, vox: 1 }), ['source-in', 'source-atop', 'shown 0.82']);
  Object.assign(H, { rf: [{ h: 20 }], rfT: 1 }); assert.deepStrictEqual(run(H, { over: 1, k: 'mon' }), ['source-in', 'source-atop', 'shown 0.95']);
});
