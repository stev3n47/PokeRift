'use strict';
// js/xray.js: what counts as covering a Pokémon, so that only the covered part of it shows through (v144).
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const made = [], canvas = function () { const c = { width: 0, height: 0, getContext: function () { return { setTransform: function () { }, clearRect: function () { c.wiped = (c.wiped || 0) + 1; } }; } }; made.push(c); return c; };
const B = vm.createContext({ hyp: Math.hypot, supple: function (o) { return o; }, Math, RFN: 7, document: { createElement: canvas }, isStruct: function (u) { return u.k === 'tow'; }, twMem: function (u) { return u.mem; }, STK: { inView: function (m, X, Y, W, H) { return X > -10 && X < W + 10 && Y > 0 && Y - m.h < H; } },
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
  const H = { k: 'mon', team: 0, x: 0, y: 0 }, C = vm.createContext({ hyp: Math.hypot, supple: function (o) { return o; }, Math, S: { human: H }, RFN: 1, ctx: ctx, TEAMC: ['#00f', '#f00'], document: { createElement: function () { return { width: 0, height: 0, getContext: function () { return g; } }; } }, isStruct: function () { return false; }, twMem: function () { }, STK: { inView: function () { return true; } }, scRim: function () { return {}; }, scPick: function () { return { a: {}, sx: 0, sy: 0 }; }, scGeo: function (a, r) { return { x: 0, y: 0, w: 40, h: r.h * 2 }; } });
  vm.runInContext(src + ';xrShape = function () { }; xrOver = function (o) { return !!o.over; }; globalThis.go = xrDraw;', C); const run = function (u, over) { ops.length = 0; C.go([u, over], 0); return ops.slice(); }, foe = { k: 'mon', team: 1, x: 9, y: 9, rf: [{ h: 20 }], rfT: 1 };
  assert.deepStrictEqual(run(foe, { over: 1, k: 'mon' }), ['source-in', 'destination-out', 'shown 1']); assert.deepStrictEqual(run(foe, { over: 1, vox: 1 }), ['source-in', 'source-atop', 'shown 0.82']);
  Object.assign(H, { rf: [{ h: 20 }], rfT: 1 }); assert.deepStrictEqual(run(H, { over: 1, k: 'mon' }), ['source-in', 'source-atop', 'shown 0.95']);
});
test('under a heap of moves whoever is there shows, and under one quick hit they don\'t', function () {
  const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'xray.js'), 'utf8'), C = vm.createContext({ hyp: Math.hypot, supple: function (o) { return o; }, Math, S: { t: 100 }, mdFx: [], sprites: [], FXS: { dust: {}, big: { im: 'a', w: 48 } }, clamp: function (v, a, b) { return Math.max(a, Math.min(b, v)); }, document: {} }); vm.runInContext(src + ';globalThis.heat = function (B) { return xrLoad() ? xrHeat(B) : 0; };', C);
  const B = { x: 40, y: 30, w: 24, h: 30 }, fx = function (age, o) { return Object.assign({ x: 104, y: 120, vx: 0, vy: 0, t0: 100 - age, L: 60, E: {}, F: { v: [64, 64] } }, o); }, heat = function (L, sp) { C.mdFx = L; C.sprites = sp || []; vm.runInContext('mdFx; sprites', C); return C.heat(B); };
  assert.strictEqual(heat([]), 0); assert.ok(heat([fx(8)]) < 0.2, 'one blow, just landed'); assert.ok(heat([fx(40)]) > 0.7, 'one that goes on and on'); assert.ok(heat([fx(8), fx(9), fx(10)]) > 0.7, 'three at once'); assert.ok(heat([fx(40, { E: { u: 1 } })]) <= 0, 'what plays behind them'); assert.ok(heat([fx(40, { x: 400 })]) <= 0, 'far off'); assert.ok(heat([fx(-5)]) <= 0, 'not begun');
});
test('only what the moves cover shows through, over the light too, and it comes and goes gently', function () {
  const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'xray.js'), 'utf8'), ops = [], g = { setTransform: function () { }, clearRect: function () { }, drawImage: function (im) { ops.push(im.k + ' ' + (this.globalCompositeOperation || 'source-over')); } }, ctx = { drawImage: function () { ops.push(+this.globalAlpha.toFixed(3)); } }, H = { k: 'mon', team: 0, rf: [{}], rfT: 1 };
  const C = vm.createContext({ hyp: Math.hypot, supple: function (o) { return o; }, Math, S: { t: 1, human: H }, RFN: 1, QL: 0, ctx: ctx, vL: 0, vT: 0, fxA: { k: 'fx' }, fxL: { k: 'light' }, TEAMC: [], document: { createElement: function () { return { k: 'own', width: 0, height: 0, getContext: function () { return g; } }; } }, scRim: function () { return { k: 'rim' }; }, scPick: function () { return { a: { img: { k: 'body' } } }; }, scGeo: function () { return { x: 10, y: 10, w: 40, h: 40 }; } });
  vm.runInContext(src + ';let load = true; xrLoad = function () { return load; }; xrHeat = function () { return 5; }; XRW.push({ u: S.human }); globalThis.go = function (n, on) { load = on; for (let i = 0; i < n; i++) { xrN = 0; xrThrough(1); } }; globalThis.X = XRAY;', C);
  C.go(1, true); assert.deepStrictEqual(ops.slice(0, 5), ['fx source-over', 'light source-over', 'own source-over', 'rim source-in', 'body source-atop']); const first = ops[5]; C.go(40, true); const full = ops[ops.length - 1]; assert.ok(first < full * 0.3 && Math.abs(full - C.X.fxMe) < 0.01, first + ' to ' + full); C.go(40, false); ops.length = 0; C.go(3, false); assert.strictEqual(ops.length, 0, 'nothing drawn when nothing covers');
  const crowd = function (q) { C.QL = q; vm.runInContext('XRW.length = 0; for (let i = 0; i < 10; i++) XRW.push({ u: { k: "mon", team: 1, rf: [{}], rfT: 1 } });', C); ops.length = 0; C.go(1, true); return ops.filter(function (o) { return typeof o === 'number'; }).length; }; assert.strictEqual(crowd(0), C.X.fxN); assert.strictEqual(crowd(2), 3, 'fewer on a phone that is struggling');
});
