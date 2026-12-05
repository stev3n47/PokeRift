// Trainer progress and styles (js/progress.js): XP for a match, levels, what each level unlocks, and the look a line is
// drawn with. Run: node --test tests/
'use strict';
const test = require('node:test'), assert = require('node:assert');
const { load } = require('./load.js');
const P = load(['js/progress.js']);
// Objects made in the scripts' context have its prototypes, so compare them as plain data.
const eq = function (a, b) { assert.deepStrictEqual(JSON.parse(JSON.stringify(a)), b); };

test('progress: a match earns XP for its minutes, KOs, assists and result; a forfeit earns its minutes only', function () {
  const T = P.TRAINER;
  assert.strictEqual(P.matchXP({ mins: 12, kos: 3, assists: 4, win: 1 }), 12 * T.perMin + 3 * T.ko + 4 * T.assist + T.win);
  assert.strictEqual(P.matchXP({ mins: 12, kos: 3, assists: 4, win: 0 }), 12 * T.perMin + 3 * T.ko + 4 * T.assist);
  assert.strictEqual(P.matchXP({ mins: 12, win: -1 }), 12 * T.perMin + T.draw);
  assert.strictEqual(P.matchXP({ mins: 2.5, kos: 9, assists: 9, win: 0, ff: true }), 25);
  assert.strictEqual(P.matchXP({ mins: -1 }), 0);
});

test('progress: each level takes more XP than the last; levels stop at the top', function () {
  const T = P.TRAINER;
  eq(P.levelOf(0), { lvl: 1, into: 0, need: T.first });
  eq(P.levelOf(T.first - 1), { lvl: 1, into: T.first - 1, need: T.first });
  eq(P.levelOf(T.first), { lvl: 2, into: 0, need: T.first + T.step });
  let need = 0, prev = 0;
  for (let L = 1; L < 12; L++) { const n = T.first + T.step * (L - 1); assert.ok(n > prev); prev = n; need += n; }
  assert.strictEqual(P.levelOf(need).lvl, 12);
  assert.strictEqual(P.levelOf(1e9).lvl, T.max);
  assert.strictEqual(P.levelOf(-50).lvl, 1);
});

test('progress: every style and trail has a name and an unlock level; the first of each is free', function () {
  [P.STYLES, P.TRAILS].forEach(function (list) {
    assert.strictEqual(list[0].id, ''); assert.strictEqual(list[0].lvl, 1);
    const ids = new Set(list.map(function (s) { return s.id; })); assert.strictEqual(ids.size, list.length);
    list.forEach(function (s, i) { assert.ok(s.n); assert.ok(s.lvl >= 1 && s.lvl <= 15); if (i) assert.ok(s.lvl >= list[i - 1].lvl); });
  });
  P.TRAILS.slice(1).forEach(function (s) { assert.ok(s.c.length >= 3, s.id + ' has colours'); });
});

test('progress: a match adds to the line\'s games and wins and reports what it unlocked', function () {
  const tr = P.trainerOf(null);
  const a = P.award(tr, 25, { mins: 12, kos: 3, assists: 4, win: 1 });
  assert.strictEqual(tr.xp, a.xp); assert.strictEqual(a.from.lvl, 1); assert.strictEqual(a.to.lvl, 2);
  eq(a.unlocked, ['Shiny style']);
  eq(tr.lines['25'], { g: 1, w: 1, style: '', trail: '' });
  const b = P.award(tr, 25, { mins: 1, win: 1, ff: true }); // a forfeit counts as played, not won
  assert.strictEqual(tr.lines['25'].g, 2); assert.strictEqual(tr.lines['25'].w, 1); eq(b.unlocked, []);
  const c = P.award(tr, 4, { mins: 400, win: 1 }); // a big jump unlocks several at once
  assert.ok(c.unlocked.indexOf('Crystal style') >= 0 && c.unlocked.indexOf('Rainbow trail') >= 0 && c.unlocked.indexOf('Shiny style') < 0);
});

test('progress: a line is drawn in its chosen look only while that look is unlocked', function () {
  const tr = P.trainerOf({ xp: 0 });
  P.lineOf(tr, 7).style = 'gold'; P.lineOf(tr, 7).trail = 'ember';
  eq(P.lookOf(tr, 7), { style: '', trail: '' });
  tr.xp = 1e6; eq(P.lookOf(tr, 7), { style: 'gold', trail: 'ember' });
  P.lineOf(tr, 7).style = 'gone'; assert.strictEqual(P.lookOf(tr, 7).style, '');
  eq(P.lookOf(tr, 999), { style: '', trail: '' });
  eq(P.lookOf(undefined, 7), { style: '', trail: '' }); // nothing saved yet
});

test('progress: matches from before trainer levels count, and a broken save starts afresh', function () {
  assert.strictEqual(P.startXP({ w: 3, l: 2, d: 1 }), 3 * 120 + 2 * 80 + 100);
  assert.strictEqual(P.startXP(null), 0);
  eq(P.trainerOf({ xp: 'x', lines: 5 }), { xp: 0, lines: {} });
});
