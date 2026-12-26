// The Stadium's crowd (js/crowd.js): the wave goes round in order, the flags stand at their own ends, and a side cheers for itself.
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const src = function (f) { return fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'); };
const W = 2000, H = 1200, Q = []; for (let y = 20; y < H; y += 18) for (let x = 20; x < W; x += 14) if (x < 240 || x > 1760 || y < 280 || y > 960) Q.push(x, y, 0, y > 600 ? 1 : 0);
const drawn = [], c = vm.createContext({ Math: Math, module: undefined, paused: false, QL: 0, st: { calm: false }, MAP: { W: W, H: H }, GRD: { R: { ink: [new Uint32Array(11), new Uint32Array(11)] } }, seen: function (x, y) { return true; }, ctx: { fillRect: function (x, y, w, h) { assert.ok([x, y, w, h].every(function (v) { return v % 2 === 0; }), 'on the pixel grid'); }, drawImage: function () { drawn.push(Array.from(arguments).slice(1)); } }, bg: { width: W / 2, seats: Q, cheer: {} } });
vm.runInContext(src('crowd.js') + ';\nthis.C = { ring: crowdRing, flags: crowdFlags, W: CWD, up: cheerUp, cheer: drawCheer, draw: drawCrowd, get v() { return cheer; }, set v(x) { cheer = x; } };', c); const C = c.C;
test('everyone has a place in the wave, in order round the ground, and it goes round once and stops', function () {
  const r = C.ring(Q, W, H), n = Q.length / 4; assert.strictEqual(new Set(r.ord).size, n); for (let i = 1; i < n; i++) assert.ok(r.pos[i] >= r.pos[i - 1]);
  C.draw(0); C.W.wait = 1; const stood = new Set(); let laps = 0; for (let t = 1; t < 470; t++) { drawn.length = 0; C.draw(t); if (C.W.lap >= 0) { laps++; drawn.forEach(function (a) { stood.add(a[0] + ',' + a[1]); }); assert.ok(drawn.length < n * 0.16, 'a wave, not everyone: ' + drawn.length + ' of ' + n); } }
  assert.ok(laps > 400 && C.W.lap === -1 && C.W.wait > 1500, 'once, then a rest: ' + laps); assert.ok(stood.size > n * 0.95, 'nearly everyone took part: ' + stood.size + ' of ' + n);
});
test('five flags at each end, each in its own team\'s half', function () { const F = C.flags(Q, W, H); assert.strictEqual(F.length, 10); F.forEach(function (f) { assert.ok(f.team ? f.x > W * 0.8 : f.x < W * 0.2, f.team + ' at ' + f.x); }); });
test('a side cheers for itself: the other half stays in its seats, and a big hit is for everyone', function () {
  const where = function (s) { C.v = 0; C.up(1, W / 2, s); const a = []; for (let t = 0; t < 40; t++) { drawn.length = 0; C.cheer(t, 0, 0, W, H); drawn.forEach(function (d) { a.push(d[4], d[4] + d[6]); }); } return [Math.min.apply(null, a), Math.max.apply(null, a)]; };
  assert.deepStrictEqual(where(0), [0, W / 2 + 100]); assert.deepStrictEqual(where(1), [W / 2 - 100, W]); assert.deepStrictEqual(where(-1), [0, W]);
  C.v = 0.6; C.up(0.45, 5, 1); assert.strictEqual(C.v, 0.6, 'a smaller cause does not take a cheer over');
});
