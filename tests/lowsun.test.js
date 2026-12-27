'use strict';
// js/lowsun.js: the long shadows of the evening (v166), and js/life.js: the hour's colour over the world.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const src = function (f) { return fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'); };
const clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
// A page with a wood of props a cell apart, a view of 560 by 260 art pixels and a clock that moves on 0.1 ms each time it is read.
function page(o) {
  let now = 0; const log = [], made = []; const canvas = function () { const c = { width: 0, height: 0, id: made.length }; made.push(c); c.getContext = function () { return c.g || (c.g = { c: c, setTransform() { }, clearRect() { c.n = 0; }, fillRect() { }, save() { }, restore() { }, drawImage(im, x, y) { c.n = (c.n || 0) + 1; if (c.main) log.push([im, x, y, c.g.globalAlpha]); } }); }; return c; };
  const main = canvas(); main.main = true; const G = 256, W = 4096, H = 2048, cols = W / G + 1, rows = H / G + 1, cells = []; for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) cells.push([0, 1, 2, 3, 4, 5].map(function (i) { return { ax: q * 128 + i * 20, ay: r * 128 + i * 15, m: { h: 30, d: 20, w: 30, k: i } }; }));
  const pics = []; const P = vm.createContext({ Math, Map, WeakMap, clamp, performance: { now() { return (now += 0.1); } }, document: { createElement: canvas }, STK: { render(m) { return pics[m.k] || (pics[m.k] = { width: 34, height: 50, ox: 17, oy: 44 }); } }, bg: { stkGrid: { G: G, cols: cols, rows: rows, cells: cells } }, MAP: { W: W, H: H }, WX: { dark: 0 }, wv: { width: 560, height: 260 }, ctx: main.getContext(), RFN: 1, QL: 0, TODK: 0.6, todOn() { return true; }, stackOn() { return true; }, isStruct() { return false; } });
  Object.assign(P, o || {}); vm.runInContext(src('lowsun.js') + ';globalThis.R = { LSUN, sunLen, sunHow, drawLowSun, sunFree, get sunQ() { return sunQ; }, get sunJ() { return sunJ; } };', P); P.log = log; P.made = made; return P;
}
test('the low sun: no long shadows by day or once it has set, longest late in the golden hour', function () {
  const R = page().R; assert.strictEqual(R.sunHow(0), 0); assert.strictEqual(R.sunHow(1), 0); assert.strictEqual(R.sunHow(0.6), 1); let was = 0; for (let d = 0; d <= 1; d += 0.05) { const l = R.sunLen(d); assert.ok(l >= was); was = l; } assert.ok(R.sunLen(0.8) > 3 * R.sunLen(0)); assert.ok(R.LSUN.dx > 0 && R.LSUN.dy > 0, 'away from the top left, where the art is lit from');
  [{ TODK: 0 }, { TODK: 1 }, { todOn() { return false; } }, { QL: 3 }, { WX: { dark: 0.7 } }].forEach(function (o) { const P = page(o); P.R.drawLowSun([], 500, 300); assert.strictEqual(P.log.length + P.R.sunQ.length, 0, JSON.stringify(o)); });
});
test('the low sun: the squares are made a little each frame, all of them in the end, and no more are kept than there is room for', function () {
  const P = page(), R = P.R; let most = 0; for (let f = 0; f < 400; f++) { P.RFN = f; const n = P.made.map(function (c) { return c.n || 0; }); P.log.length = 0; R.drawLowSun([], 500, 300); let work = 0; P.made.forEach(function (c, i) { if (!c.main && (c.n || 0) > (n[i] || 0)) work += c.n - (n[i] || 0); }); most = Math.max(most, work); }
  assert.ok(most <= 2 * R.LSUN.ms / 0.1 + 2, 'pictures in one frame: ' + most); assert.ok(P.log.length >= 6, 'squares over the view: ' + P.log.length); assert.ok(!R.sunJ, 'nothing left to do while the hour stands still'); assert.ok(P.log.every(function (q) { return Number.isInteger(q[1]) && Number.isInteger(q[2]) && q[3] > 0.3 && q[3] < 0.6; }), 'on whole pixels');
  const had = R.sunQ.map(function (q) { return q.L; })[0]; P.TODK = 0.75; for (let f = 400; f < 900; f++) { P.RFN = f; R.drawLowSun([], 500, 300); } assert.ok(R.sunQ.filter(function (q) { return q.t === 899; }).every(function (q) { return q.L > had; }), 'made again as the shadows grow');
  for (let f = 900; f < 3000; f++) { P.RFN = f; R.drawLowSun([], (f - 900) * 0.7 | 0, 300 + ((f / 300 | 0) % 2) * 300); assert.ok(R.sunQ.length <= R.LSUN.n); } R.sunFree(); assert.strictEqual(R.sunQ.length, 0);
});
test('the hour: the light turns the world gold, not brown, then violet, and an outline stays black', function () {
  const life = src('life.js'), a = life.indexOf('const TODC'), b = life.indexOf('// The hour\'s colour over the view'), P = vm.createContext({ Math, wxFrame() { }, S: null, st: {}, MAP: {}, bg: null, TODK: 0, RFN: 0, clamp }); assert.ok(a > 0 && b > a); vm.runInContext(life.slice(a, b), P);
  const over = function (d, c) { const s = P.todCol(d); return c.map(function (v, i) { v /= 255; const q = s[i] / 255; return 255 * (v < 0.5 ? 2 * v * q : 1 - 2 * (1 - v) * (1 - q)); }); }, lum = function (c) { return 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]; }, dirt = [178, 132, 86], grass = [82, 160, 84];
  [dirt, grass].forEach(function (c) { over(0, c).forEach(function (v, i) { assert.ok(Math.abs(v - c[i]) < 2, 'day changes nothing'); }); const g = over(0.65, c), n = over(1, c); assert.ok(g[0] > c[0] + 12 && g[2] < c[2], 'gold: ' + g); assert.ok(lum(g) > lum(c), 'and no darker for it'); assert.ok(lum(n) < lum(c) * 0.8 && lum(n) > lum(c) * 0.5, 'dusk is darker, but you can see: ' + n); assert.ok(n[2] / n[0] > c[2] / c[0] * 1.08, 'and bluer'); });
  assert.deepStrictEqual(over(0.65, [0, 0, 0]), [0, 0, 0]); assert.ok(life.indexOf("= 'overlay'; ctx.drawImage(todWash(") > 0, 'laid over, not multiplied');
});
test('a fence reads as a fence from a way off: close boards, not a few posts and rails', function () {
  const F = require('../js/props.js').PROPS.fence; assert.strictEqual(F.length, 2); F.forEach(function (f) { const r = f.r[Math.floor(f.r.length * 0.55)]; let runs = 0; for (let i = 0; i < r.length; i++) if (r[i] !== '.' && (i === 0 || r[i - 1] === '.')) runs++; assert.ok(runs >= 6, runs + ' boards: ' + r); });
});
