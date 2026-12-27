// The camera that keeps a fight out from under the touch buttons (js/focus.js) and the people in the Stadium's stands
// (js/arena.js), v143.
'use strict';
globalThis.hyp = Math.hypot; // js/maps.js's, for the files required alone
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm'), F = require('../js/focus.js');
const src = function (f) { return fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'); };
// A phone on its side: the panel, score and minimap along the top, the buttons on the right, the stick on the left.
const O = [[8, 8, 228, 72], [304, 8, 446, 38], [544, 8, 742, 63], [660, 252, 736, 328], [591, 263, 645, 317], [614, 206, 668, 260], [669, 178, 727, 236], [537, 120, 581, 164], [537, 174, 581, 218], [537, 228, 581, 272], [537, 282, 581, 326], [8, 80, 52, 124], [8, 132, 80, 176], [14, 196, 146, 328]];
const V = { W: 750, H: 342, z: 2 / 3, x: 1000, y: 600, x0: 0, x1: 2000, y0: 0, y1: 1200 }, up = 74, hid = function (u, q, v) { const cx = Math.max(v.x0, Math.min(v.x1, v.x + q[0] / v.z)), cy = Math.max(v.y0, Math.min(v.y1, v.y + q[1] / v.z)), x = (u.x - cx) * v.z + v.W / 2, y = (u.y - cy) * v.z + v.H / 2; return F.fcHid(O, v.W, v.H, x - 20 * v.z, y - up * v.z, x + 20 * v.z, y + 8 * v.z); };
const ME = { x: 1000, y: 600, w: F.FC.me };
test('how much of someone is out of sight', function () {
  assert.strictEqual(F.fcHid([], 100, 100, 10, 10, 20, 20), 0); assert.strictEqual(F.fcHid([], 100, 100, -10, 10, 10, 20), 0.5); assert.strictEqual(F.fcHid([[0, 0, 50, 50]], 100, 100, 45, 10, 55, 20), 0.5); assert.strictEqual(F.fcHid([[0, 0, 50, 50], [0, 0, 60, 60]], 100, 100, 10, 10, 20, 20), 1);
});
test('the camera moves over for whoever is behind the buttons, and never hides you', function () {
  let was = 0, now = 0; for (let a = 0; a < 48; a++) for (let d = 120; d <= 330; d += 30) { const u = { x: 1000 + Math.cos(a / 48 * 6.283) * d, y: 600 + Math.sin(a / 48 * 6.283) * d, w: F.FC.tgt }, q = F.fcBest([u, ME], O, V, [0, 0]); was += hid(u, [0, 0], V) > 0.4; now += hid(u, q, V) > 0.4; assert.ok(hid(ME, q, V) < 0.1, 'you stay in the clear'); assert.ok(Math.abs(q[0]) <= V.W * F.FC.mx + 1e-9 && Math.abs(q[1]) <= V.H * F.FC.my + 1e-9); }
  assert.ok(was >= 60, 'some were hidden: ' + was); assert.ok(now <= was * 0.1, 'and now are not: ' + now + ' of ' + was);
});
test('a pocket between two buttons is no place for a fight, and you never stand under the banners (v167)', function () {
  const Z = F.fcPock(O, 750, 342); assert.deepStrictEqual(Z, [[537, 120, 750, 342]]); assert.strictEqual(F.fcPock(O, 342, 750), null, 'a phone held upright: the buttons are below'); const at = function (u, q) { return [(u.x - V.x) * V.z - q[0] + V.W / 2, (u.y - V.y) * V.z - q[1] + V.H / 2]; };
  let was = 0, now = 0; for (let x = 1290; x <= 1420; x += 26) for (let y = 560; y <= 760; y += 40) { const u = { x: x, y: y, w: 3 }, p = at(u, [0, 0]), q = at(u, F.fcBest([u, ME], O, V, [0, 0])); was += p[0] > 537 && p[1] > 120; now += q[0] > 537 && q[1] > 120; } assert.ok(was > 15 && now <= was * 0.15, now + ' of ' + was);
  const far = 540, foe2 = { x: 1000 + far * 0.8, y: 600 - far * 0.6, w: F.fcFoe(far) }, near = { x: 1330, y: 640, w: F.fcFoe(332) }; assert.ok(Math.abs(F.fcBest([foe2, ME], O, V, [0, 0])[0]) < V.W * 0.12, 'not for somebody far off (v168)'); assert.ok(F.fcBest([near, ME], O, V, [0, 0])[0] > V.W * 0.1, 'for somebody near it is'); assert.ok(F.fcFoe(100) > 0.9 && F.fcFoe(380) > 0.7 && F.fcFoe(520) < 0.2 && F.fcFoe(560) === 0);
  const low = { x: 1000, y: 600, w: F.FC.me, fl: 280 }, foe = { x: 1000, y: 260, w: 3 }; assert.ok(at(low, F.fcBest([foe, low], O, V, [0, 0]))[1] <= 290, 'for someone far above you, only so far');
});
test('it stays put when everyone is in the clear, and doesn\'t hunt about', function () {
  assert.deepStrictEqual(F.fcBest([{ x: 1080, y: 600, w: 3 }, ME], O, V, [0, 0]), [0, 0]);
  let q = [0, 0], turns = 0; for (let i = 0; i < 60; i++) { const n = F.fcBest([{ x: 1250 + (i & 1) * 6, y: 600, w: 3 }, ME], O, V, q); if (n[0] !== q[0] || n[1] !== q[1]) turns++; q = n; } assert.ok(turns <= 2, turns + ' moves for someone who hardly moves');
});
test('at the map\'s edge, where the view can\'t follow, it reckons with what will really be seen', function () {
  const E = Object.assign({}, V, { x1: 1000 }), q = F.fcBest([{ x: 1250, y: 600, w: 3 }, ME], O, E, [0, 0]); assert.ok(q[0] <= 0, 'no use going right'); assert.ok(hid({ x: 1250, y: 600 }, q, E) < 0.1, 'so it goes up or down');
});
test('the fans: every row as wide as its picture, in colours it has, and the standing ones taller', function () {
  const C = vm.createContext({ hyp: Math.hypot, supple: function (o) { return o; }, Math: Math }); vm.runInContext(src('arena.js') + ';globalThis.A = { FAN: FAN, FAN_W: FAN_W, FAN_H: FAN_H };', C); const N = C.A.FAN;
  Object.keys(N).forEach(function (k) { const w = N[k][0].length; N[k].forEach(function (r) { assert.strictEqual(r.length, w, k); assert.ok(/^[.hHsSemcCwl]+$/.test(r), k + ' ' + r); }); });
  ['front', 'side', 'back'].forEach(function (k) { assert.ok(N[k][0].length < C.A.FAN_W, 'a gap between them'); assert.ok(N[k].length <= C.A.FAN_H); assert.strictEqual(N[k + '2'][0].length, N[k][0].length + 2, 'an arm on each side'); assert.ok(N[k + '2'].length > N[k].length); }); assert.strictEqual(N.scarf[0].length, N.front2[0].length);
});
test('you stand in the middle of what the panels leave clear', function () {
  const B = F.fcBand, side = [[8, 8, 228, 70], [306, 8, 444, 38], [544, 8, 742, 63], [344, 54, 406, 74], [660, 252, 736, 328], [537, 120, 581, 164], [537, 282, 581, 326], [14, 196, 146, 328]]; // a phone held sideways
  assert.deepStrictEqual(B(side, 750, 342), [74, 342], 'below the clock and its timers; the buttons and the stick are off to the sides');
  assert.deepStrictEqual(B(side.concat([[150, 214, 530, 334]]), 750, 342), [74, 214], 'and above the new-move panel while it is open');
  assert.deepStrictEqual(B([[8, 8, 195, 68], [207, 8, 382, 42], [250, 54, 382, 186], [292, 566, 376, 650], [235, 452, 279, 496], [312, 431, 356, 475], [10, 134, 71, 174], [14, 518, 146, 650]], 390, 664), [186, 452], 'upright: between the minimap and the buttons');
  assert.deepStrictEqual(B([], 1280, 720), [0, 720]);
  const small = [[355, 174, 399, 218], [400, 8, 560, 60]]; assert.deepStrictEqual(B(small, 568, 320), [0, 320], 'on the smallest phones the buttons are still at the side');
});
test('news on a phone held upright comes by the stick, where the tips do, and they take turns', function () {
  const css = require('fs').readFileSync(require('path').join(__dirname, '../css/style.css'), 'utf8'), i = css.indexOf('#battle:not(.ko):not(.upgm) #banner{top:auto'), at = css.lastIndexOf('@media', i); assert.ok(i > 0 && /^@media \(orientation:portrait\) and \(max-width:700px\)/.test(css.slice(at, i)));
  const b = css.slice(i, css.indexOf('}', i)), t = css.slice(css.indexOf('#toast{bottom:calc(22px + var(--A)')), foot = function (s) { return /bottom:(calc\(.*?safe-area-inset-bottom\)\))/.exec(s)[1]; }; assert.strictEqual(foot(b), foot(t), 'on the same line'); assert.ok(/max-width:var\(--nw\)/.test(b), 'clear of the buttons'); assert.ok(css.slice(i, css.indexOf('\n}', i) + 1 || i + 900).includes('#battle:has(#banner:not(.hid)) #toast{visibility:hidden}'));
});
