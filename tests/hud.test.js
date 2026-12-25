'use strict';
// js/hud.js: what a pressed move does while its cooldown runs, and what a button answers when it can't be used (v137).
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'hud.js'), 'utf8');
const box = { S: { human: null } }; vm.createContext(box); vm.runInContext(src + '\nthis.castQueue = castQueue; this.cantUse = cantUse; this.EARLY = EARLY;', box);
const hero = function (o) { return Object.assign({ dead: false, ultOn: true, ult: 100, mv: [{}, {}], cds: [0, 0] }, o); };
// What press() in main.js puts in the queue, and what playerInput and the rules then do with it, one tick at a time.
const put = function (Q, H, s) { const wt = s < 2 ? H.cds[s] : 0; Q.push({ s: s, t: 30 + wt, w: wt > 0 }); };
const run = function (Q, H, n) { const out = []; for (let t = 0; t < n; t++) { const c = box.castQueue(Q, H); if (c && !H.busy) { out.push([t, c.s]); if (c.s === 2) H.ult = 0; else H.cds[c.s] = 300; } for (let i = 0; i < 2; i++) if (H.cds[i] > 0) H.cds[i]--; if (H.busy) H.busy--; } return out; };

test('a move pressed a little before it is ready fires once, the moment it is', function () {
  for (const early of [1, 5, 12, box.EARLY]) { const H = hero({ cds: [early, 0] }), Q = []; assert.strictEqual((box.S.human = H, box.cantUse(0)), ''); put(Q, H, 0); assert.deepStrictEqual(run(Q, H, 120), [[early, 0]], early + ' ticks early'); assert.strictEqual(Q.length, 0); }
});
test('a move that is ready goes ahead of one still waiting, and both fire', function () {
  const H = hero({ cds: [20, 0] }), Q = []; put(Q, H, 0); put(Q, H, 1); assert.deepStrictEqual(run(Q, H, 60), [[0, 1], [20, 0]]);
});
test('two ready moves fire in the order they were pressed, and a press gives up after half a second', function () {
  let H = hero(), Q = []; put(Q, H, 0); put(Q, H, 1); assert.deepStrictEqual(run(Q, H, 60).map(function (x) { return x[1]; }), [0, 1]);
  H = hero({ busy: 45 }); Q = []; put(Q, H, 0); assert.deepStrictEqual(run(Q, H, 120), []); assert.strictEqual(Q.length, 0);
});
test('a press that can not work says why, and nothing is said while you are knocked out', function () {
  const say = function (o, s) { box.S.human = hero(o); return box.cantUse(s); };
  assert.strictEqual(say({ cds: [box.EARLY + 1, 0] }, 0), 'cd'); assert.strictEqual(say({ mv: [{}, null] }, 1), 'lock'); assert.strictEqual(say({ ultOn: false }, 2), 'lock');
  assert.strictEqual(say({ ult: 62 }, 2), 'ult'); assert.strictEqual(say({}, 2), ''); assert.strictEqual(say({ dead: true }, 0), 'dead');
});
