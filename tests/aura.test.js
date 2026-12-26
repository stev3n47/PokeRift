'use strict';
// js/aura.js: power, shields, ice, burns, poison and shocks, drawn on whoever has them (v151).
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const read = function (f) { return fs.readFileSync(path.join(__dirname, '..', f), 'utf8'); };
function make() { // a body 20 wide and 24 tall, standing in a 40 x 40 frame
  const g = { ops: 0, globalAlpha: 1, clearRect: function () { }, fillRect: function (x, y, w, h) { this.ops++; assert.ok([x, y, w, h].every(Number.isInteger), 'whole pixels: ' + [x, y, w, h]); }, drawImage: function (c) { this.ops++; for (let i = 1; i < arguments.length; i++) assert.ok(Number.isInteger(arguments[i])); this.last = arguments; }, beginPath: function () { }, rect: function () { }, fill: function () { this.ops++; } };
  g.getImageData = function (x, y, w, h) { const d = new Uint8Array(w * h * 4); for (let Y = 10; Y < 34; Y++) for (let X = 10; X < 30; X++) d[(Y * w + X) * 4 + 3] = 255; return { data: d }; };
  const canvas = function () { const c = { width: 0, height: 0, g: Object.assign({}, g), getContext: function () { return c.g; } }; return c; }, a = { fw: 40, fh: 40, img: {} };
  const B = vm.createContext({ hyp: Math.hypot, supple: function (o) { return o; }, Math, WeakMap, Map, Int16Array, Uint8Array, document: { createElement: canvas }, st: { calm: 0 }, scTmp: {}, scTG: g, parSeize: function () { return true; }, scSil: function () { return {}; }, scPick: function () { return { a: a, sx: 0, sy: 0 }; }, scGeo: function (A, set, x, y) { return { x: x - 40, y: y - 68, w: 80, h: 80 }; } });
  vm.runInContext(read('js/pixel.js').replace("'use strict';", '') + read('js/aura.js') + ';globalThis.A = { AURK, AURF, AURP, aurFlame, aurSize, aurBlock, aurBubble, auraBack, auraFront, aurM };', B);
  const set = { h: 24 }, u = { id: 3, k: 'mon', sts: [0, 0, 0, 0, 0, 0, 0], shield: 0, shieldT: 0, power: 0, hitDir: { x: 1, y: 0 } };
  return { A: B.A, B: B, g: g, u: u, set: set, tick: function (t) { g.ops = 0; B.A.auraBack(g, u, set, 'Idle', 0, 0, 100, 200, 2, 0, t); return B.A.auraFront(g, u, set, 'Idle', 0, 0, 100, 200, 2, 0, t); } };
}
test('tongues of flame: always lit, never past their height, and no step from one column to the next', function () {
  const A = make().A; let lo = 99, hi = 0; for (let q = 0; q < 40; q++) for (let x = 0, was = null; x < 60; x++) { const F = A.aurFlame(x, q, 5, 9); lo = Math.min(lo, F.h); hi = Math.max(hi, F.h); assert.ok(F.h >= 1 && F.h <= 12); if (was !== null && x % 6) assert.ok(Math.abs(F.h - was) <= 5, x + ' ' + was + ' ' + F.h); was = F.h; }
  assert.ok(lo === 1 && hi >= 8, lo + ' ' + hi); assert.deepStrictEqual(A.aurFlame(7, 1, 5, 9), A.aurFlame(7, 10, 5, 9), 'nine steps and round again');
});
test('a body with nothing on it costs nothing, and nothing is ever written on it for the match to see', function () {
  const M = make(), keys = Object.keys(M.u).join(); assert.strictEqual(M.tick(1), ''); assert.strictEqual(M.g.ops, 0); assert.ok(!M.A.aurM.get(M.u));
  M.u.power = 9; M.u.shield = 50; M.u.shieldT = 100; for (let k = 1; k <= 6; k++) { M.u.sts[k] = 30; for (let t = 0; t < 120; t += 7) M.tick(t); M.u.sts[k] = 0; } assert.ok(M.g.ops > 0); assert.strictEqual(Object.keys(M.u).join(), keys);
});
test('a shield opens, rings, cracks as it runs down and breaks once; one that runs out just goes', function () {
  const M = make(), u = M.u, made = []; const size = function () { return M.g.last; };
  u.shield = 100; u.shieldT = 200; assert.strictEqual(M.tick(10), ''); const w0 = size()[3]; for (let t = 11; t < 25; t++) M.tick(t); assert.ok(size()[3] > w0, 'it opened');
  u.shield = 30; assert.strictEqual(M.tick(30), ''); assert.strictEqual(M.A.aurM.get(u).hit, 30); assert.ok(Math.abs(Math.abs(M.A.aurM.get(u).ha) - Math.PI) < 0.01, 'struck from the left, where the blow came from');
  u.shield = 0; assert.strictEqual(M.tick(40), 'broke'); assert.strictEqual(M.tick(41), '', 'once'); assert.ok(M.g.ops > 5, 'its splinters are in the air'); assert.strictEqual(M.tick(40 + M.A.AURK.burst), ''); assert.strictEqual(M.g.ops, 0);
  u.shield = 60; u.shieldT = 9; M.tick(100); u.shield = 0; u.shieldT = 0; assert.strictEqual(M.tick(110), 'out'); assert.strictEqual(M.g.ops, 0); assert.strictEqual(made.length, 0);
});
test('ice closes from the ground up, bursts as it thaws, and a knockout leaves nothing behind', function () {
  const M = make(), u = M.u; u.sts[3] = 50; M.tick(5); const n0 = M.g.last[8]; for (let t = 6; t < 20; t++) M.tick(t); assert.ok(M.g.last[8] > n0 * 3); u.sts[3] = 0; assert.strictEqual(M.tick(20), 'thaw'); assert.strictEqual(M.tick(21), '');
  u.sts[3] = 50; u.shield = 40; u.shieldT = 90; M.tick(60); u.dead = true; u.shield = 0; u.sts[3] = 0; assert.strictEqual(M.tick(61), ''); u.dead = false; assert.strictEqual(M.tick(62), ''); assert.strictEqual(M.g.ops, 0);
});
test('the small flame is three frames of one size in its own colours, and pictures kept are few', function () {
  const M = make(), A = M.A; A.AURF.forEach(function (f) { assert.strictEqual(f.length, 7); f.forEach(function (r) { assert.ok(/^[.roy]{6}$/.test(r)); }); }); for (let i = 0; i < 300; i++) A.aurBubble(12 + i % 150, 14, 0); assert.strictEqual(vm.runInContext('aurPic.size', M.B), A.AURK.keep); assert.strictEqual(A.aurBubble(20, 14, 0), A.aurBubble(20, 14, 0));
});
test('power no longer blinks the body, and an Ultimate\'s banner stays off the Knocked out card', function () {
  assert.ok(!/u\.power > 0 && \(t >>/.test(read('js/main.js'))); const c = read('js/cutin.js'); assert.ok(/function cutin\(u\) \{\n {2}if \(cutKo\(\)\) return;/.test(c) && /\|\| cutKo\(\)\) \{ cutStop\(\); return; \}/.test(c));
});
