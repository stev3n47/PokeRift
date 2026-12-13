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
  assert.strictEqual(P.matchXP({ mins: 10, kos: 3, assists: 4, win: 1 }), 10 * T.perMin + 3 * T.ko + 4 * T.assist + T.win);
  assert.strictEqual(P.matchXP({ mins: 10, kos: 3, assists: 4, win: 0 }), 10 * T.perMin + 3 * T.ko + 4 * T.assist);
  assert.strictEqual(P.matchXP({ mins: 10, win: -1 }), 10 * T.perMin + T.draw);
  assert.strictEqual(P.matchXP({ mins: 2.5, kos: 9, assists: 9, win: 0, ff: true }), 25);
  assert.strictEqual(P.matchXP({ mins: -1 }), 0);
});

test('progress: each level takes more XP than the last; levels stop at the top', function () {
  const T = P.TRAINER;
  eq(P.levelOf(0), { lvl: 1, into: 0, need: T.first, stars: 0 });
  eq(P.levelOf(T.first - 1), { lvl: 1, into: T.first - 1, need: T.first, stars: 0 });
  eq(P.levelOf(T.first), { lvl: 2, into: 0, need: T.first + T.step, stars: 0 });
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
    list.forEach(function (s, i) { assert.ok(s.n); assert.ok(s.lvl >= 1 && s.lvl <= P.TRAINER.max); if (i) assert.ok(s.lvl >= list[i - 1].lvl); });
  });
  P.TRAILS.slice(1).forEach(function (s) { assert.ok(s.c.length >= 3, s.id + ' has colours'); });
});

test('progress: a match adds to the line\'s games and wins and reports what it unlocked', function () {
  const tr = P.trainerOf(null);
  const a = P.award(tr, 25, { mins: 12, kos: 3, assists: 4, win: 1 });
  assert.strictEqual(tr.xp, a.xp); assert.strictEqual(a.from.lvl, 1); assert.strictEqual(a.to.lvl, 2);
  eq(a.unlocked, ['Shiny style']);
  eq(tr.lines['25'], { g: 1, w: 1, style: '', trail: '', bk: 3 });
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

test('progress: levels stop growing at the cap, and past the top level every cap XP is a star', function () {
  const T = P.TRAINER; let xp = 0, prev = 0;
  for (let L = 1; L < T.max; L++) { const l = P.levelOf(xp); assert.strictEqual(l.lvl, L); assert.ok(l.need <= T.cap && l.need >= prev); prev = l.need; xp += l.need; }
  assert.strictEqual(P.levelOf(xp - 1).lvl, T.max - 1);
  eq(P.levelOf(xp), { lvl: T.max, into: 0, need: T.cap, stars: 0 });
  eq(P.levelOf(xp + 3 * T.cap + 7), { lvl: T.max, into: 7, need: T.cap, stars: 3 });
  assert.ok(xp < 40000, 'level 50 within reach: ' + xp + ' XP');
  assert.strictEqual(P.levelOf('12x').lvl, 1); assert.strictEqual(P.levelOf(NaN).lvl, 1);
});

test('progress: every level from 2 to 50 unlocks something, and the title is the highest reached', function () {
  const at = {}; P.STYLES.concat(P.TRAILS, P.TITLES).forEach(function (s) { at[s.lvl] = 1; });
  for (let L = 2; L <= P.TRAINER.max; L++) assert.ok(at[L], 'level ' + L);
  assert.strictEqual(P.titleOf(1), 'Rookie'); assert.strictEqual(P.titleOf(12), 'Scout'); assert.strictEqual(P.titleOf(50), 'Champion');
  assert.strictEqual(new Set(P.TITLES.map(function (t) { return t.n; })).size, P.TITLES.length);
});

test('progress: grades go by place, S and A earn more, and a forfeit has none', function () {
  assert.strictEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (r) { return P.gradeOf(r, 10); }).join(''), 'SAAABBBCCC');
  assert.strictEqual([0, 1, 2, 3, 4, 5].map(function (r) { return P.gradeOf(r, 6); }).join(''), 'SAABCC');
  assert.strictEqual(P.gradeOf(0, 2) + P.gradeOf(1, 2), 'SC');
  assert.strictEqual(P.gradeOf(0, 1), '', 'alone (solo Survival): no grade (v115)');
  const T = P.TRAINER, r = { mins: 10, kos: 2, win: 0 };
  assert.strictEqual(P.matchXP(Object.assign({ grade: 'S' }, r)) - P.matchXP(r), T.grade.S);
  assert.strictEqual(P.matchXP(Object.assign({ grade: 'A' }, r)) - P.matchXP(r), T.grade.A);
  assert.strictEqual(P.matchXP(Object.assign({ grade: 'C' }, r)), P.matchXP(r));
  const tr = P.trainerOf(null), a = P.award(tr, 4, { mins: 3, win: 0, ff: true, grade: 'S' });
  assert.strictEqual(a.grade, ''); assert.strictEqual(a.xp, 30); assert.strictEqual(tr.hist[0].g, '');
});

test('progress (v115): the bonuses scale with the match\'s length, so a minute of any mode earns about the same', function () {
  const T = P.TRAINER, win = function (mins, kos, grade) { return P.matchXP({ mins: mins, kos: kos, win: 1, grade: grade }); };
  assert.strictEqual(win(10, 2, 'S'), 10 * T.perMin + 2 * T.ko + T.win + T.grade.S, 'a 10-minute Skirmish as before');
  assert.strictEqual(win(1, 3, 'S'), Math.round(T.perMin + 0.1 * (3 * T.ko + T.win + T.grade.S)), 'a one-minute duel: a tenth of them');
  assert.strictEqual(win(4, 0, ''), Math.round(4 * T.perMin + 0.4 * T.win), 'a four-minute hill');
  assert.strictEqual(win(20, 4, ''), 20 * T.perMin + 4 * T.ko + 2 * T.win, 'a 20-minute Rift: the win twice, KOs once');
  assert.strictEqual(win(60, 0, ''), 60 * T.perMin + 2 * T.win, 'at most twice');
  const perMin = [1, 4, 10, 15].map(function (m) { return win(m, 0, 'A') / m; });
  assert.ok(Math.max.apply(null, perMin) / Math.min.apply(null, perMin) < 1.25, 'XP a minute, won with an A: ' + perMin.map(function (x) { return x.toFixed(1); }).join(' '));
});

test('progress (v115): Hard earns more and Easy less; an idle player earns its share of the match only', function () {
  const r = { mins: 10, kos: 2, assists: 1, win: 1, grade: 'A' }, base = P.matchXP(r), with_ = function (o) { return P.matchXP(Object.assign({}, r, o)); };
  assert.strictEqual(with_({ diff: 'normal' }), base); assert.strictEqual(with_({ diff: 'hard' }), Math.round(base * P.DIFFXP.hard)); assert.strictEqual(with_({ diff: 'easy' }), Math.round(base * P.DIFFXP.easy));
  assert.ok(P.DIFFXP.hard > 1 && P.DIFFXP.easy < 1);
  assert.strictEqual(with_({ act: 1 }), base); assert.strictEqual(with_({ act: P.TRAINER.act }), base, 'active enough');
  assert.strictEqual(with_({ act: P.TRAINER.act / 2 }), Math.round(base / 2)); assert.strictEqual(with_({ act: 0 }), 0, 'stood idle: nothing');
  assert.strictEqual(P.matchXP({ mins: 10, win: 1, ff: true, act: 0 }), 0);
  const tr = P.trainerOf(null), a = P.award(tr, 4, Object.assign({ day: '2026-12-05', act: 0.1 }, r));
  assert.strictEqual(a.daily, 0, 'no first-win bonus for a win stood through'); assert.strictEqual(P.award(tr, 4, Object.assign({ day: '2026-12-05', act: 0.9 }, r)).daily, P.TRAINER.daily);
  assert.strictEqual(a.gradeXP, P.matchXP(Object.assign({ act: 0.1 }, r)) - P.matchXP(Object.assign({ act: 0.1 }, r, { grade: '' })), 'the grade\'s XP as earned');
});

test('progress: the first win of each day earns more, once', function () {
  const tr = P.trainerOf(null), r = { mins: 10, win: 1, day: '2026-12-05' }, base = P.matchXP(r);
  assert.strictEqual(P.award(tr, 4, { mins: 10, win: 0, day: '2026-12-05' }).daily, 0); // a loss does not use it
  const a = P.award(tr, 4, r); assert.strictEqual(a.daily, P.TRAINER.daily); assert.strictEqual(a.xp, base + P.TRAINER.daily);
  assert.strictEqual(P.award(tr, 4, r).daily, 0);
  assert.strictEqual(P.award(tr, 4, Object.assign({}, r, { day: '2026-12-06' })).daily, P.TRAINER.daily);
  assert.strictEqual(P.award(tr, 4, { mins: 10, win: 1, ff: true, day: '2026-12-07' }).daily, 0); // nor does a forfeit
  assert.strictEqual(P.award(tr, 4, { mins: 10, win: 1 }).daily, 0); // nor a match with no date
});

test('progress: bond grows with matches played, and a line keeps its best KOs and best grade', function () {
  assert.deepStrictEqual([0, 1, 2, 3, 5, 6, 9, 10, 14, 15, 20, 21, 27, 28, 500].map(P.bondOf), [0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7]);
  const tr = P.trainerOf(null); let a;
  for (let i = 0; i < 3; i++) a = P.award(tr, 7, { mins: 5, kos: i === 1 ? 6 : 2, win: 0, grade: i === 1 ? 'B' : i === 2 ? 'A' : 'C' });
  eq(a.bond, { from: 1, to: 2 });
  assert.strictEqual(tr.lines['7'].bk, 6); assert.strictEqual(tr.lines['7'].bg, 'A');
  P.award(tr, 7, { mins: 5, kos: 1, win: 0, grade: 'C' }); assert.strictEqual(tr.lines['7'].bg, 'A');
});

test('progress: the history keeps the last 20 matches, newest first, and a bad one in a save is dropped', function () {
  const tr = P.trainerOf(null);
  for (let i = 0; i < 25; i++) P.award(tr, i % 2 ? 4 : 7, { mins: 10, kos: i, deaths: 1, assists: 2, win: i % 3 === 0 ? 1 : 0, grade: 'B', day: '2026-12-05', map: 'rift' });
  assert.strictEqual(tr.hist.length, 20); assert.strictEqual(tr.hist[0].k, 24); assert.strictEqual(tr.hist[19].k, 5);
  eq(tr.hist[0], { d: '2026-12-05', m: 'rift', b: 7, r: 1, ff: 0, k: 24, o: 1, a: 2, g: 'B', x: tr.hist[0].x });
  eq(P.trainerOf({ xp: 5, lines: {}, hist: 'x' }).hist, []);
  eq(P.trainerOf({ xp: 5, lines: {}, hist: [null, 3, { k: 1 }] }).hist, [{ k: 1 }]);
  assert.strictEqual(P.trainerOf({ xp: 5 }).hist, undefined); // an old save gets one at its first match
});
