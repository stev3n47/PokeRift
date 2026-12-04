// The Rift's rules (docs/adr/0001-rift-map-and-structures.md, 0002-energy-on-the-rift.md): gating per lane, the nexus,
// inhibitors and their rebuild, super minions, the final push, the tie-break, no energy, roles, and whole CPU matches.
'use strict';
const test = require('node:test'), assert = require('node:assert');
const { load, picker } = require('./load');
const { play } = require('./smoke');

function rift(size, o) {
  const G = load(), pk = picker(5), blue = [], red = [];
  for (let i = 0; i < size; i++) { blue.push(pk(G)); red.push(pk(G)); }
  const S = G.newMatch(Object.assign({ blue: blue, red: red, human: -1, minutes: 15, seed: 5, map: 'rift' }, o || {}));
  return { G: G, S: S, R: G.get('RIFT') };
}
const of = function (S, team, k, ln, o) { return S.structs.find(function (s) { return s.team === team && s.k === k && (ln === undefined || s.ln === ln) && (o === undefined || s.o === o); }); };
// values made in the game's own context: compared as plain data (their prototypes are that context's)
const plain = function (x) { return JSON.parse(JSON.stringify(x)); };
const fell = function (G, S, s) { s.hp = 0; G.get('kill')(S, s, S.mons.find(function (m) { return m.team !== s.team; })); };

test('rift: thirteen structures a side, in lane order', function () {
  const { S } = rift(5);
  [0, 1].forEach(function (t) {
    const mine = S.structs.filter(function (s) { return s.team === t; });
    assert.strictEqual(mine.length, 13);
    assert.strictEqual(mine.filter(function (s) { return s.k === 'inhib'; }).length, 3);
    assert.strictEqual(mine.filter(function (s) { return s.k === 'core'; }).length, 1);
  });
});

test('rift: only the front structure of each lane can be damaged, and the nexus once an inhibitor is down', function () {
  const { G, S } = rift(5), exposed = G.get('exposed');
  const front = S.structs.filter(function (s) { return s.team === 1 && exposed(S, s); });
  assert.deepStrictEqual(plain(front.map(function (s) { return s.ln + ':' + s.o; }).sort()), ['0:0', '1:0', '2:0'], 'the three outer towers');
  // take mid down to its inhibitor, one at a time
  for (let o = 0; o < 3; o++) { const s = of(S, 1, 'tow', 1, o); assert.ok(exposed(S, s)); assert.ok(!exposed(S, of(S, 1, 'inhib', 1)), 'not the inhibitor yet'); fell(G, S, s); }
  const inh = of(S, 1, 'inhib', 1), core = of(S, 1, 'core');
  assert.ok(exposed(S, inh)); assert.ok(!exposed(S, core), 'the nexus waits for an inhibitor');
  assert.ok(exposed(S, of(S, 1, 'tow', 0, 0)), 'other lanes keep their own front');
  fell(G, S, inh);
  assert.ok(exposed(S, core), 'an inhibitor down opens the nexus');
  assert.strictEqual(S.fell[0], 4);
});

test('rift: an inhibitor rebuilds after three minutes at half health, and super minions come while it is down', function () {
  const { G, S, R } = rift(3);
  for (let o = 0; o < 3; o++) fell(G, S, of(S, 1, 'tow', 2, o));
  const inh = of(S, 1, 'inhib', 2); fell(G, S, inh);
  assert.ok(inh.dead); const back = inh.back; assert.strictEqual(back, S.t + R.inhibBack);
  // run to the next wave: blue's bottom lane brings a super minion, the other lanes don't
  const wave = S.wave; while (S.wave === wave) { G.step(S, {}); S.ev.length = 0; }
  const sup = S.units.filter(function (u) { return u.k === 'min' && u.sup && !u.dead; });
  assert.ok(sup.length >= 1 && sup.every(function (u) { return u.team === 0 && u.ln === 2; }), 'a super minion in that lane only');
  while (S.t < back) { G.step(S, {}); S.ev.length = 0; }
  G.step(S, {});
  assert.ok(!inh.dead, 'rebuilt'); assert.strictEqual(inh.hp, Math.round(inh.mhp * R.inhibHp));
});

test('rift: no energy, KOs are the score, and coins pay for KOs', function () {
  const { G, S, R } = rift(1);
  const a = S.mons[0], b = S.mons[1], c0 = a.coin;
  G.get('gainEn')(S, a, 10); assert.strictEqual(a.energy, 0, 'energy is switched off');
  b.hp = 0; G.get('kill')(S, b, a);
  assert.strictEqual(S.score[0], 1); assert.strictEqual(S.kills[0], 1);
  assert.ok(a.coin - c0 >= R.coin.ko, 'a KO pays at least its coins');
});

test('rift: at the cap, structures decide, then KOs, then coins', function () {
  const { G, S } = rift(1), tb = G.get('riftTieBreak');
  S.fell = [3, 2]; S.kills = [0, 9]; assert.deepStrictEqual(plain(tb(S)), { win: 0, why: 'time', by: 'structures' });
  S.fell = [2, 2]; S.kills = [4, 5]; assert.deepStrictEqual(plain(tb(S)), { win: 1, why: 'time', by: 'KOs' });
  S.kills = [5, 5]; S.mons[0].earned = 900; S.mons[1].earned = 800; assert.deepStrictEqual(plain(tb(S)), { win: 0, why: 'time', by: 'coins' });
  S.mons[1].earned = 900; assert.strictEqual(tb(S).win, -1, 'a draw when all are level');
});

test('rift: roles fill the lanes, and your pick takes the role you chose', function () {
  const { S } = rift(5, { human: 0, role: 'jungle' });
  assert.strictEqual(S.human.role, 'jungle');
  [0, 1].forEach(function (t) { assert.deepStrictEqual(plain(S.mons.filter(function (m) { return m.team === t; }).map(function (m) { return m.role; }).sort()), ['bot', 'jungle', 'mid', 'support', 'top']); });
});

[3, 5].forEach(function (size) {
  test('rift ' + size + 'v' + size + ': a CPU match ends cleanly', function () {
    const r = play({ map: 'rift', size: size, seed: 11 + size, minutes: 10 });
    assert.deepStrictEqual(r.bad, []);
    assert.ok(r.S.over && ['time', 'core'].includes(r.S.over.why));
    assert.ok(r.S.fell[0] + r.S.fell[1] > 0, 'structures fall');
    assert.ok(r.S.mons.every(function (m) { return m.lvl > 1 && m.earned > 0; }), 'everyone levels and earns');
  });
});
