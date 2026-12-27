'use strict';
// js/bars.js: health bars in a crowd (v150). Off each other, off everybody's head, near their own, and never twitching.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const read = function (f) { return fs.readFileSync(path.join(__dirname, '..', f), 'utf8'); };
function board() {
  const B = vm.createContext({ Math, WeakMap, Infinity, String, S: { t: 0, human: null }, RFN: 0, paused: false, isStruct: function (u) { return u.k === 'tow' || u.k === 'core'; } });
  vm.runInContext(read('js/bars.js') + ';globalThis.R = { BARK, barHit, barFit, barBox, barLayout, barStep, barThread };', B); return B;
}
let ID = 0; const mon = function (x, y, h, o) { return Object.assign({ id: ++ID, k: 'mon', lvl: 5, energy: 0, x: x, y: y, top: y - h * 2, sts: [] }, o); };
const lay = function (B, L, hud, n) { for (let i = 0; i < (n || 1); i++) { B.RFN++; B.R.barLayout(L, hud || null); } };
const box = function (B, u) { const b = B.R.barBox(u, 0); return [b[0] + u.barDx, b[1] + u.barDy, b[2] + u.barDx, b[3] + u.barDy]; }, head = function (u) { const h = (u.y - u.top) / 2, t = u.top / 2 + 4; return [u.x / 2 - h * 0.24, t, u.x / 2 + h * 0.24, t + h * 0.42]; };

test('bars: alone, a bar sits over its own head', function () {
  const B = board(), a = mon(400, 400, 26); B.S.human = mon(900, 900, 26); lay(B, [a, B.S.human], null, 5); assert.deepStrictEqual([a.barDy, a.barDx], [0, 0]);
});
test('bars: in a heap no two overlap, yours stays where it is, and heads show', function () {
  const B = board(), me = mon(500, 500, 24), L = [me, mon(520, 512, 28), mon(470, 520, 30), mon(505, 540, 26), mon(548, 530, 24)]; B.S.human = me; lay(B, L, null, 60);
  assert.deepStrictEqual([me.barDy, me.barDx], [0, 0]); let cover = 0, was = 0;
  L.forEach(function (u, i) { const b = box(B, u), b0 = B.R.barBox(u, 0); L.forEach(function (v, j) { if (i < j) assert.strictEqual(B.R.barHit.apply(null, b.concat([box(B, v)])), 0, i + ' over ' + j); if (i !== j) { cover += B.R.barHit.apply(null, b.concat([head(v)])); was += B.R.barHit.apply(null, b0.concat([head(v)])); } }); assert.ok(u.barDy >= -B.R.BARK.up && u.barDy <= B.R.BARK.dn, 'near its own: ' + u.barDy); });
  assert.ok(was > 100 && cover < was * 0.35, 'heads covered: ' + Math.round(was) + ' to ' + Math.round(cover));
});
test('bars: a bar that only grazes somebody stays put, and one with a clear side steps aside, not away', function () {
  const B = board(), a = { b: [0, 0, 40, 8], h: null, was: 0, wasX: 0 }; B.R.barFit([a, { b: [300, 300, 340, 308], h: [38, 2, 50, 8], was: 0, wasX: 0 }], null); assert.deepStrictEqual([a.dy, a.dx], [0, 0]);
  const c = { b: [0, 0, 40, 8], h: null, was: 0, wasX: 0 }; B.R.barFit([c, { b: [300, 300, 340, 308], h: [35, -20, 60, 40], was: 0, wasX: 0 }], null); assert.strictEqual(c.dy, 0); assert.ok(c.dx < 0, 'aside: ' + c.dx);
});
test('bars: right beside a head will do when all above is taken, and a thread leads back to its owner (v168)', function () {
  const B = board(), me = mon(600, 600, 24), tall = mon(604, 640, 50), wall = { id: 999, k: 'tow', x: 604, y: 700, top: 500 }; B.S.human = me; lay(B, [me, tall, wall], null, 60); assert.ok(B.R.barHit(...box(B, tall), head(me)) < 30, 'off your face: ' + [tall.barDx, tall.barDy]); assert.ok(B.R.BARK.side.some(function (d) { return d > 20; }) && B.R.BARK.me > B.R.BARK.head);
  const L = []; B.pxBox = function (g, x, y, w, h) { L.push([x, y, w, h]); }; B.R.barThread(null, 100, 80, 100, 60, 26, 3); assert.deepStrictEqual(L, [[100, 64, 1, 15]], 'straight up'); L.length = 0; B.R.barThread(null, 100, 80, 130, 60, 26, 3); assert.deepStrictEqual(L, [[100, 61, 9, 1], [100, 62, 1, 18]], 'across, then down'); L.length = 0; B.R.barThread(null, 100, 80, 74, 78, 26, 3); assert.deepStrictEqual(L, [[88, 79, 13, 1]], 'level with it: only across');
});
test('bars: a boss gives way to nobody but you, and towers never move', function () {
  const B = board(), me = mon(500, 500, 24), boss = { id: 98, k: 'wild', boss: true, x: 520, y: 560, top: 500 }, tow = { id: 99, k: 'tow', x: 480, y: 520, top: 452 }, o = mon(515, 505, 26); B.S.human = me; lay(B, [o, boss, tow, me], null, 40);
  assert.deepStrictEqual([tow.barDy, tow.barDx], [0, 0]); [[o, boss], [o, me], [o, tow], [boss, tow], [boss, me]].forEach(function (q) { assert.strictEqual(B.R.barHit.apply(null, box(B, q[0]).concat([box(B, q[1])])), 0); });
});
test('bars: none is put under the timers at the top while there is a place past them', function () {
  const B = board(), at = function (hud) { const c = { b: [0, 0, 40, 8], h: null, was: 0, wasX: 0 }; B.R.barFit([{ b: [-20, -2, 60, 12], h: null, fix: true }, c], hud); return c.dy; };
  const up = at(null); assert.ok(up <= -10 && up > -16, 'just over the other bar: ' + up); assert.ok(at([-60, -30, 100, 0]) <= -38, 'over the timers: ' + at([-60, -30, 100, 0]));
});
test('bars: they glide, and settle: nobody flits between two places', function () {
  const B = board(), me = mon(500, 500, 24), L = [me, mon(516, 508, 26), mon(488, 512, 28), mon(500, 524, 26)]; B.S.human = me; let last = L.map(function () { return [0, 0]; }); lay(B, [me]);
  for (let i = 0; i < 80; i++) { lay(B, L); L.forEach(function (u, j) { if (i) { assert.ok(Math.abs(u.barDy - last[j][0]) <= B.R.BARK.glide && Math.abs(u.barDx - last[j][1]) <= B.R.BARK.glide); if (i > 40) assert.deepStrictEqual([u.barDy, u.barDx], last[j], 'still'); } last[j] = [u.barDy, u.barDx]; }); }
  let turns = 0; const dir = L.map(function () { return 0; }); // now they shuffle a pixel to and fro: the bars must not answer every step
  for (let i = 0; i < 120; i++) { L[1].x = 516 + (i & 2); L[2].y = 512 + (i & 2 ? 0 : 2); L[2].top = L[2].y - 56; lay(B, L); L.forEach(function (u, j) { const d = Math.sign(u.barDy - last[j][0]); if (d && dir[j] && d !== dir[j]) turns++; if (d) dir[j] = d; last[j] = [u.barDy, u.barDx]; }); } assert.ok(turns < 6, turns + ' turns');
  B.paused = true; const at = L.map(function (u) { return u.barDy; }); L[1].x = 700; lay(B, L); assert.deepStrictEqual(L.map(function (u) { return u.barDy; }), at, 'paused, nothing moves');
});
test('bars: the words and numbers over the fight use only names they have', function () {
  const m = read('js/main.js'), i = m.indexOf('function drawTexts('), f = m.slice(i, m.indexOf('\n}', i)); ['wk', 'hw'].forEach(function (k) { if (new RegExp('\\b' + k + '\\b').test(f)) assert.ok(new RegExp('(const|let|,) *' + k + ' = ').test(f), k + ' is used and never set'); });
});
