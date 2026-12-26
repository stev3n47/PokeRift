'use strict';
// js/timers.js: which timers show under the score, in what order, and what they read (v144).
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm'), G = require('./load').load();
const B = vm.createContext({ Math, BYDEX: G.get('BYDEX'), MODES: G.get('MODES'), HORDE: G.get('HORDE'), EVENTS: G.get('EVENTS'), vw: 844, vh: 390, legOf: function () { return { dex: 384, warn: 3600 }; }, S: null, MAP: null, $: function () { return null; } });
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'timers.js'), 'utf8').replace("if (typeof module !== 'undefined')", 'if (0)') + ';globalThis.X = { TK, tkList, tkFit, tkTime, campShown };', B); const X = B.X;
const pic = require('fs').readFileSync(path.join(__dirname, '..', 'js', 'icons.js'), 'utf8');
const camp = function (boss, dex, o) { return Object.assign({ c: { sz: 'boss', boss: boss, dex: dex }, alive: 0, at: 0 }, o); };
const match = function (o) { B.S = Object.assign({ t: 6000, human: { team: 0 }, camps: [], buff: [0, 0], legend: [0, 0], event: null, mode: 'classic' }, o); B.MAP = { camps: B.S.camps.map(function (c) { return c.c; }) }; return X.tkList(); };
test('what is up comes first, then the soonest, each with its picture and a sentence of its own', function () {
  const L = match({ camps: [camp('snorlax', 143, { at: 6000 + 90 * 60 }), camp('dragon', 149, { alive: 1 })], event: { k: 'sand', on: false, at: 6000 + 20 * 60 } });
  assert.deepStrictEqual(Array.from(L, function (q) { return q.b; }), ['UP', '0:20', '1:30']); assert.strictEqual(L[0].cl, 'up'); assert.strictEqual(L[0].dex, 149); assert.strictEqual(L[0].say, 'Dragonite is up'); assert.strictEqual(L[2].say, 'Snorlax in 1:30'); L.forEach(function (q) { assert.ok(q.dex || q.ico, q.id); });
});
test('the other team\'s buff shows in red, yours (on your own panel) doesn\'t', function () {
  const c = [camp('snorlax', 143, { at: 6000 + 90 * 60 })]; let L = match({ camps: c, buff: [0, 6000 + 45 * 60] }); assert.deepStrictEqual(Array.from(L, function (q) { return q.cl + ' ' + q.b; }), ['foe 0:45', ' 1:30']); L = match({ camps: c, buff: [6000 + 45 * 60, 0] }); assert.strictEqual(L.length, 1);
});
test('Rayquaza shows from two minutes before it comes, and Snorlax no more once its den is taken', function () {
  assert.ok(!match({ camps: [camp('legend', 384, { at: 6000 + 7201 })] }).length); assert.ok(match({ camps: [camp('legend', 384, { at: 6000 + 7200 })] }).length); assert.ok(!match({ legendAt: 9000, camps: [camp('snorlax', 143, { at: 9000 })] }).length); assert.ok(match({ legendAt: 9000, camps: [camp('snorlax', 143, { at: 8999 })] }).length);
});
test('the hill reads who holds it, and Survival what is left or how long until the next wave', function () {
  const hill = function (own) { return match({ mode: 'hill', hill: { own: own } })[0]; }; assert.strictEqual(hill(0).b, 'YOURS'); assert.strictEqual(hill(1).cl, 'foe'); assert.strictEqual(hill(2).b, 'FIGHT!'); assert.strictEqual(hill(-1).b, 'OPEN'); assert.ok(hill(0).em.endsWith(String(B.MODES.hill.win)));
  assert.strictEqual(match({ mode: 'survival', hw: 3, hleft: 7, hclear: false })[0].b, '7 LEFT'); const w = match({ mode: 'survival', hw: 4, hclear: true, hwAt: 6000 + 300 })[0]; assert.strictEqual(w.b, '0:05'); assert.strictEqual(w.dex, B.HORDE.boss[5], 'the boss about to come'); assert.ok(/^Wave 5 \(.+\) in 5 s$/.test(w.say), w.say);
});
test('every timer\'s small icon is one the game has', function () {
  const has = function (k) { return new RegExp("[{, \\n]" + k + ": \\[").test(pic) || new RegExp('\\b' + k + ':').test(pic); }; Object.keys(B.EVENTS.kinds).map(function (k) { return k === 'payday' ? 'coin' : k; }).concat(['swords', 'ko', 'flag']).forEach(function (k) { assert.ok(has(k), k); });
});
test('at least one always fits, more on a wide screen, fewer under an upright phone\'s minimap', function () {
  const at = function (w, h) { B.vw = w; B.vh = h; return X.tkFit(); }; assert.ok(at(320, 568) >= 1); assert.ok(at(844, 390) >= 3, '' + at(844, 390)); assert.ok(at(1280, 720) > at(390, 844)); assert.strictEqual(X.tkTime(61), '1:01'); assert.strictEqual(X.tkTime(9), '0:09');
});
