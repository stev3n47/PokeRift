// Saving a match mid-way (v49): snapshot() and restore() in js/game.js. A match saved at any moment and restored in a fresh
// copy of the game plays on exactly as the original does. And the surrender rule for lopsided matches (MERCY).
'use strict';
const test = require('node:test'), assert = require('node:assert'), crypto = require('crypto');
const { load, picker } = require('./load');

function match(G, o) {
  const pk = picker(o.seed), n = o.size || 3, blue = [], red = [];
  for (let i = 0; i < n; i++) { blue.push(pk(G)); red.push(pk(G)); }
  return G.newMatch(Object.assign({ blue: blue, red: red, human: -1, minutes: 6, seed: 100 + o.seed }, o.opts || {}));
}
// Plays S to its end (or `cap` ticks), hashing every event and the final state.
function playOut(G, S, cap) {
  const h = crypto.createHash('sha1'), end = S.t + (cap || 1e9);
  while (!S.over && S.t < end) { G.step(S, {}); if (S.ev.length) { h.update(S.t + JSON.stringify(S.ev)); S.ev.length = 0; } }
  h.update(JSON.stringify({ over: S.over, t: S.t, score: S.score, fell: S.fell, mons: S.mons.map(function (m) { return [m.M.dex, m.lvl, m.x, m.y, m.hp, m.kos, m.deaths, m.coin, m.items, m.st]; }), units: S.units.length, structs: S.structs.map(function (s) { return [s.hp, s.dead]; }) }));
  return h.digest('hex');
}
const CASES = [
  { name: 'Skirmish 3 v 3', seed: 1, at: 2.5 * 3600 },
  { name: 'Skirmish 1 v 1, Hard against Easy', seed: 2, size: 1, at: 4 * 3600, opts: { diff: 'easy', diffRed: 'hard' } },
  { name: 'the Rift 5 v 5', seed: 3, size: 5, at: 5 * 3600, cap: 2 * 3600, opts: { map: 'rift', minutes: 20 } },
  { name: 'Survival', seed: 4, size: 2, at: 2 * 3600, opts: { mode: 'survival' } },
  { name: 'Duel', seed: 5, size: 1, at: 15 * 60, opts: { mode: 'duel' } }, // v115: this duel is over in 28 s now
  { name: 'King of the hill', seed: 6, at: 80 * 60, cap: 2 * 3600, opts: { mode: 'hill', minutes: 10 } } // and this hill in 151 s
];
CASES.forEach(function (c) {
  test('a saved match plays on exactly as it would have: ' + c.name, function () {
    const G = load(), S = match(G, c);
    while (!S.over && S.t < c.at) { G.step(S, {}); S.ev.length = 0; }
    assert.ok(!S.over, 'still on when saved');
    const json = G.snapshot(S);
    assert.strictEqual(typeof json, 'string'); assert.ok(json.length < 2e6, 'a snapshot is small enough to keep: ' + json.length);
    const G2 = load(), S2 = G2.restore(json);
    assert.strictEqual(G2.snapshot(S2), json, 'restoring and saving again gives the same snapshot');
    assert.strictEqual(playOut(G2, S2, c.cap), playOut(G, S, c.cap), 'the restored match plays on the same');
  });
});

test('a snapshot points into the game\'s own tables rather than copying them, and keeps shared objects shared', function () {
  const G = load(), S = match(G, { seed: 7 });
  while (S.t < 90 * 60) G.step(S, {});
  const G2 = load(), S2 = G2.restore(G.snapshot(S));
  assert.strictEqual(S2.diff, G2.get('DIFF').normal, 'the difficulty is the table, not a copy');
  S2.mons.forEach(function (m, i) { assert.strictEqual(m.M, G2.get('BYDEX')[S.mons[i].M.dex], 'a Pokémon\'s data is its table'); });
  S2.mons.forEach(function (m) { assert.ok(S2.units.indexOf(m) >= 0, 'a Pokémon in mons is the same object as in units'); });
  assert.strictEqual(S2.human, S.human, 'no player, still none');
});

test('restore() refuses what it can\'t read', function () {
  const G = load();
  assert.throws(function () { G.restore('{"v":999}'); });
  assert.throws(function () { G.restore('not json'); });
});

// ----- surrender -----
function behind(G, team, opts) {
  const S = match(G, Object.assign({ seed: 8, opts: Object.assign({ minutes: 10 }, opts || {}) }));
  S.t = Math.ceil(S.end * G.MERCY.at / G.MERCY.every) * G.MERCY.every - 2;
  S.score[team] = 10; S.score[1 - team] = 90;
  return S;
}
test('surrender: a CPU team far behind gives up to the player', function () {
  const G = load(), S = behind(G, 1, { human: 0 });
  G.step(S, {}); assert.ok(!S.over, 'only on the check');
  G.step(S, {}); assert.deepStrictEqual(JSON.parse(JSON.stringify(S.over)), { win: 0, why: 'mercy' });
});
test('surrender: not before 60% of the match, not while the gap is small, not when turned off, not in the modes', function () {
  const G = load();
  const P = { human: 0 };
  let S = behind(G, 1, P); S.t -= G.MERCY.every; G.step(S, {}); G.step(S, {}); assert.ok(!S.over, 'too early');
  S = behind(G, 1, P); S.score = [40, 15]; G.step(S, {}); G.step(S, {}); assert.ok(!S.over, 'under three times as many');
  S = behind(G, 1, P); S.score = [50, 10]; G.step(S, {}); G.step(S, {}); assert.ok(!S.over, 'under 60 points ahead');
  S = behind(G, 1, { human: 0, mercy: false }); G.step(S, {}); G.step(S, {}); assert.ok(!S.over, 'turned off');
  S = behind(G, 1, { human: 0, mode: 'hill' }); G.step(S, {}); G.step(S, {}); assert.ok(!S.over || S.over.why !== 'mercy', 'not on the hill');
  S = behind(G, 1); G.step(S, {}); G.step(S, {}); assert.ok(!S.over, 'not between CPU teams: they play to the end');
});
test('surrender: the player\'s team is asked, and gives up only if the player agrees', function () {
  const G = load(), S = behind(G, 0, { human: 0 }), idle = G.get('idleInp');
  G.step(S, { human: idle() }); G.step(S, { human: idle() });
  assert.ok(!S.over, 'the player\'s team doesn\'t give up by itself');
  assert.ok(S.vote && S.vote.team === 0 && S.ev.some(function (e) { return e.t === 'vote' && e.team === 0; }), 'the player is asked');
  for (let i = 0; i < 20 * 60; i++) G.step(S, { human: idle() });
  assert.strictEqual(S.ev.filter(function (e) { return e.t === 'vote'; }).length, 1, 'and not asked again for a while');
  const ff = Object.assign(idle(), { ff: true });
  G.step(S, { human: ff }); assert.ok(!S.over, 'an answer after 20 s doesn\'t count');
  const T = behind(G, 0, { human: 0 }); G.step(T, { human: idle() }); G.step(T, { human: idle() }); G.step(T, { human: ff });
  assert.deepStrictEqual(JSON.parse(JSON.stringify(T.over)), { win: 1, why: 'surrender' });
});
test('surrender on the Rift: from minute 8, when the other team has destroyed six more structures', function () {
  const G = load(), S = match(G, { seed: 9, size: 5, opts: { map: 'rift', minutes: 20, human: 0 } });
  S.t = 8 * 3600 - 1; S.fell = [7, 1]; // the check runs every 10 s, minute 8 is one
  G.step(S, {}); assert.deepStrictEqual(JSON.parse(JSON.stringify(S.over)), { win: 0, why: 'mercy' });
  const T = match(G, { seed: 9, size: 5, opts: { map: 'rift', minutes: 20, human: 0 } });
  T.t = 8 * 3600 - G.MERCY.every - 1; T.fell = [9, 0]; G.step(T, {}); assert.ok(!T.over, 'not before minute 8');
});
