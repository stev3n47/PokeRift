'use strict';
// Automatic quality (js/steady.js, v128) judged on made-up devices: each has a cost for the full picture, what each level
// saves of it, and a frame that lasts a whole number of the screen's ticks.
const test = require('node:test'), assert = require('node:assert'), { qNew, qJudge, QMAX } = require('../js/steady.js');
const SAVE = [1, 0.8, 0.62, 0.52]; // the share of the drawing left at each level
function run(o, n, Q) { Q = Q || qNew(0); const lv = []; for (let i = 0; i < n; i++) { const work = (o.cost instanceof Function ? o.cost(i) : o.cost) * SAVE[Q.lv], gpu = (o.gpu || 0) * SAVE[Q.lv], tick = o.tick || 1000 / 60, iv = Math.max(tick, Math.max(work, gpu) * (o.smooth ? 1 : 1.04)); const even = o.gpu || work < tick * 0.8 ? 1 : 9; lv.push(qJudge(Q, o.gpu ? Math.ceil(iv / tick) * tick : iv, work, even)); } return { Q, lv }; }
test('a device that keeps up is left alone', function () { const r = run({ cost: 9 }, 200); assert.ok(r.lv.every(function (l) { return l === 0; })); });
test('one that can\'t steps down until it can, two stretches a step, and stays there', function () {
  const r = run({ cost: 24 }, 60); assert.strictEqual(r.lv[0], 0); assert.strictEqual(r.lv[1], 1); assert.strictEqual(r.Q.lv, 2, '24 ms is 14.9 at level 2'); assert.ok(r.lv.slice(4).every(function (l) { return l === 2; }), 'no time to spare: no flicker back');
  assert.strictEqual(run({ cost: 60 }, 60).Q.lv, QMAX); });
test('one bad stretch (a level loading, a call coming in) changes nothing', function () { const r = run({ cost: function (i) { return i % 7 === 3 ? 40 : 9; } }, 100); assert.ok(r.lv.every(function (l) { return l === 0; })); });
test('once a hot spell is over it steps back up', function () { const r = run({ cost: function (i) { return i < 20 ? 26 : 7; } }, 120); assert.ok(r.lv[19] >= 2); assert.strictEqual(r.Q.lv, 0); });
test('a step back up that turns out too much waits twice as long before the next', function () {
  // light work until everything is back on, when it chokes: the up-steps thin out
  const Q = qNew(0), ups = []; let was = 0; for (let i = 0; i < 700; i++) { const l = Q.lv, n = qJudge(Q, l === 0 ? 24 : 16.7, l === 0 ? 20 : 6, l === 0 ? 9 : 1); if (n < l) ups.push(i); was = n; }
  assert.ok(ups.length >= 3 && ups.length <= 9, 'ups: ' + ups.length); assert.ok(ups[2] - ups[1] > ups[1] - ups[0], 'further apart: ' + ups); });
test('a battery saver holding the screen to 30 costs no decoration', function () { const r = run({ cost: 6, tick: 1000 / 30 }, 100); assert.strictEqual(r.Q.lv, 0); assert.ok(r.Q.cap); assert.ok(r.lv.filter(function (l) { return l > 0; }).length <= 1, 'tried once'); });
test('a slow graphics chip is found out by trying', function () { const r = run({ cost: 5, gpu: 28 }, 30); assert.ok(r.Q.lv > 0, 'level ' + r.Q.lv); assert.ok(!r.Q.cap); });
// (v144) the first picture of a match is drawn behind the VS screen, once what it shows is made, and never before
test('the match is first drawn once the pictures it needs are made, in a frame of its own', function () {
  const fs = require('fs'), path = require('path'), vm = require('vm'); let now = 0, vs = true; const did = [], job = function (n) { return function () { now += 5; did.push(n); }; };
  const B = vm.createContext({ Math, performance: { now: function () { return now; } }, setTimeout: function () { }, coverN: 0, paused: true, mLookQ: [1, 2], mLookWarm: function () { now += 5; B.mLookQ.shift(); did.push('look'); }, $: function () { return { classList: { contains: function () { return !vs; } } }; } });
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'brush.js'), 'utf8').replace(/^if \(typeof module.*$/m, '') + ';' + fs.readFileSync(path.join(__dirname, '..', 'js', 'steady.js'), 'utf8') + ';globalThis.X = { set: function (q, n) { WQ = q; WQi = 0; WQn = n; vsDrew = false; }, warmRun, warmLeft, vsDraw, drew: function () { return vsDrew; } };', B); const X = B.X;
  X.set([job('a'), job('b'), job('c'), job('late')], 3); X.warmRun(9); assert.deepStrictEqual(did, ['a', 'b']); assert.strictEqual(X.vsDraw(), false, 'not yet'); X.warmRun(40); assert.deepStrictEqual(did, ['a', 'b', 'c'], 'nothing else in the frame it is drawn'); assert.strictEqual(X.vsDraw(), true); assert.ok(X.drew());
  assert.strictEqual(X.vsDraw(), false, 'not every frame after'); X.warmRun(100); assert.deepStrictEqual(did.slice(3), ['look', 'look', 'late']); assert.strictEqual(X.warmLeft(), 0);
  // (v146) one it needs is still on its way from another thread: it is waited for, and what comes later is not begun; a later one that waits holds nothing up
  let here = false, k = 0; const far = function () { now += 1; if (!here) return 'wait'; did.push('far'); }, part = function () { now += 5; did.push('part' + ++k); return k < 3 ? 'again' : undefined; };
  did.length = 0; X.set([part, far, job('f'), far, job('g')], 2); X.warmRun(100); assert.deepStrictEqual(did, ['part1', 'part2', 'part3']); assert.strictEqual(X.vsDraw(), false, 'not without it'); here = true; X.warmRun(100); assert.deepStrictEqual(did.slice(3), ['far']); assert.strictEqual(X.vsDraw(), true);
  here = false; X.warmRun(100); assert.ok(X.warmLeft() > 0); X.warmRun(100); assert.deepStrictEqual(did.slice(4), ['f', 'g']); assert.ok(X.warmLeft() > 0, 'still waiting for it'); here = true; X.warmRun(100); assert.strictEqual(did[6], 'far'); X.warmRun(1); assert.strictEqual(X.warmLeft(), 0);
  X.set([job('d'), job('e')], 1); vs = false; X.warmRun(100); assert.deepStrictEqual(did.slice(-2), ['d', 'e'], 'under the pause screen, or in a match, all of it'); assert.strictEqual(X.warmLeft(), 0);
});
