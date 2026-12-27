'use strict';
// js/room.js: making room between bodies drawn on top of each other (v149), without touching where the match has them.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const read = function (f) { return fs.readFileSync(path.join(__dirname, '..', f), 'utf8'); };
function stage() {
  const B = vm.createContext({ hyp: Math.hypot, supple: function (o) { return o; }, Math, WeakMap, S: { human: null, units: [] }, MAP: {}, isStruct: function (u) { return u.k === 'tow'; }, seen: function () { return true; }, unitSet: function (u) { return { h: u.h || 24 }; }, blockedAt: function (m, x) { return x > m.wall; } });
  vm.runInContext(read('js/room.js') + ';globalThis.R = { ROOMK, roomPush, roomSnap, roomIn, roomOut, roomEv, r: roomR };', B); return B;
}
let ID = 0; const unit = function (k, x, y, o) { return Object.assign({ id: ++ID, k: k, x: x, y: y }, o); };
const settle = function (B, n) { let at; for (let i = 0; i < (n || 120); i++) { B.R.roomIn(false); at = B.S.units.map(function (u) { return [u.x, u.y]; }); B.R.roomOut(); } return at; };
const gap = function (a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); };

test('room: a heap opens up, you never move, and the match\'s own places come back exactly', function () {
  const B = stage(), me = unit('mon', 500.25, 400.5), L = [me, unit('mon', 508.1, 401), unit('mon', 495, 396.7), unit('min', 502, 404), unit('min', 500.25, 400.5), unit('wild', 512, 399)]; B.S.human = me; B.S.units = L;
  const was = L.map(function (u) { return [u.x, u.y]; }), at = settle(B); assert.deepStrictEqual(L.map(function (u) { return [u.x, u.y]; }), was, 'put back'); assert.deepStrictEqual(at[0], was[0], 'you stay where you are');
  for (let i = 1; i < L.length; i++) { const cap = L[i].k === 'mon' ? B.R.ROOMK.mon : B.R.ROOMK.min; assert.ok(gap(at[i], was[i]) <= cap + 2, L[i].k + ' ' + gap(at[i], was[i])); assert.ok(gap(at[i], at[0]) > gap(was[i], was[0]) + 8, 'clear of you'); }
  at.slice(1).forEach(function (p, i) { const d = [p[0] - was[i + 1][0], p[1] - was[i + 1][1]]; assert.ok(d[0] % 2 === 0 && d[1] % 2 === 0, 'whole art pixels: ' + d); });
});
test('room: two of a size end up clear of each other, and a tall one steps to the side of a small one behind it (v168)', function () {
  const B = stage(), me = unit('mon', 0, 0), a = unit('mon', 400, 300, { h: 24 }), b = unit('mon', 412, 322, { h: 24 }); B.S.human = me; B.S.units = [me, a, b]; let p = settle(B, 240); const clear = function (i, j, h) { return Math.abs(p[i][0] - p[j][0]) >= 40 || Math.abs(p[i][1] - p[j][1]) >= h * 2 - 8; }; assert.ok(clear(1, 2, 24), JSON.stringify(p));
  const C = stage(), small = unit('mon', 400, 300, { h: 22 }), tall = unit('mon', 408, 330, { h: 50 }); C.S.human = me; C.S.units = [me, small, tall]; p = settle(C, 240); const dx = p[2][0] - p[1][0], dy = p[2][1] - p[1][1]; assert.ok(dx - 8 > 24 && dx - 8 > 3 * Math.abs(dy - 30), 'to the side: ' + [dx, dy]);
  assert.ok(C.R.r(50) < 40 && C.R.r(60, true) > 50, 'tall is not wide, a boss is');
});
test('room: minions give way before Pokémon, a boss a little, and nobody with room to spare moves', function () {
  const B = stage(), far = unit('mon', 0, 0), m = unit('mon', 300, 300), n = unit('min', 310, 300), b = unit('wild', 700, 300, { h: 60, boss: 1 }), k = unit('mon', 712, 300), alone = unit('mon', 1200, 300), tow = unit('tow', 1204, 300), up = unit('mon', 1201, 301, { air: { k: 'leap' } }); B.S.human = far; B.S.units = [far, m, n, b, k, alone, tow, up];
  const at = settle(B); const d = function (i) { return gap(at[i], [B.S.units[i].x, B.S.units[i].y]); };
  assert.ok(d(2) > d(1) * 2, 'minion ' + d(2) + ' Pokémon ' + d(1)); assert.ok(d(4) > d(3), 'the boss moves less'); assert.ok(d(3) <= B.R.ROOMK.boss + 2); assert.strictEqual(d(5) + d(6) + d(7), 0);
});
test('room: once settled nobody trembles, a pause holds everybody still, and they go home when the other leaves', function () {
  const B = stage(), me = unit('mon', 0, 0), a = unit('mon', 300, 300), b = unit('mon', 309, 303), c = unit('min', 304, 296); B.S.human = me; B.S.units = [me, a, b, c]; const at = settle(B, 200);
  for (let i = 0; i < 60; i++) assert.deepStrictEqual(settle(B, 1), at, 'still'); B.R.roomIn(true); assert.deepStrictEqual([b.x, b.y], at[2]); B.R.roomOut();
  B.S.units = [me, a]; assert.deepStrictEqual(settle(B, 120)[1], [300, 300]);
});
test('room: nobody is put into the trees, and one who jumps across the map lands where it is', function () {
  const B = stage(), me = unit('mon', 0, 0), a = unit('mon', 300, 300), b = unit('min', 306, 300); B.MAP = { walls: 1, wall: 314 }; B.S.human = me; B.S.units = [me, a, b]; settle(B); B.R.roomIn(true); assert.ok(b.x <= 314 || b.x - 306 <= B.R.ROOMK.min / 2, 'kept out: ' + b.x); B.R.roomOut();
  a.x = 900; const at = settle(B, 1); assert.deepStrictEqual(at[1], [900, 300]);
});
test('room: a blow is shown on the body it hit, where that is drawn', function () {
  const B = stage(), me = unit('mon', 300, 300), b = unit('min', 306, 300); B.S.human = me; B.S.units = [me, b]; settle(B); B.R.roomIn(true); const e = { t: 'impact', x: 306, y: 300 }, z = { t: 'text', x: 306, y: 300 }; B.R.roomEv(e); B.R.roomEv(z); assert.deepStrictEqual([e.x, e.y], [b.x, b.y]); assert.ok(e.x > 306); assert.strictEqual(z.x, 306); B.R.roomOut();
});
