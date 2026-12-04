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

// ----- team calls (phase 3) -----
// A 5 v 5 match with every Pokémon placed by hand, then one round of calls.
function calls(setup) {
  const r = rift(5), S = r.S, G = r.G; S.t = 9 * 3600; S.end = 15 * 3600;
  S.mons.forEach(function (m) { const b = S.map.bases[m.team]; m.x = b.x; m.y = b.y; m.hp = m.mhp; });
  setup(S, r); G.get('teamCalls')(S);
  return r;
}
const team = function (S, t) { return S.mons.filter(function (m) { return m.team === t; }); };
const job = function (m) { return m.ai.call ? m.ai.call.k + (m.ai.call.ln !== undefined ? m.ai.call.ln : '') : ''; };

test('calls: a boss that is up, with the team healthy, draws the jungler and the nearest teammates, at most four', function () {
  const { S } = calls(function (S) { S.camps.forEach(function (c) { c.alive = c.c.boss === 'snorlax' ? 1 : 0; }); });
  const blue = team(S, 0), at = blue.filter(function (m) { return job(m) === 'boss'; });
  assert.strictEqual(S.plan[0].k, 'boss');
  assert.ok(at.some(function (m) { return m.ai.role === 'jungle'; }), 'the jungler goes');
  assert.ok(at.length >= 3 && at.length <= 4, 'three or four go, so a lane is held: ' + at.length);
});

test('calls: no boss when the enemy waits at the den', function () {
  const { S } = calls(function (S) { const c = S.camps.find(function (c) { return c.c.boss === 'snorlax'; }); S.camps.forEach(function (x) { x.alive = x === c ? 1 : 0; });
    team(S, 1).forEach(function (m) { m.x = c.c.x; m.y = c.c.y; }); });
  assert.ok(!S.plan[0] || S.plan[0].k !== 'boss');
});

test('calls: with Snorlax\'s buff the team pushes its best lane together', function () {
  const { S, G } = calls(function (S) { S.camps.forEach(function (c) { c.alive = 0; }); S.buff[0] = S.t + 600; S.structs.find(function (s) { return s.team === 1 && s.ln === 2 && s.o === 0; }).dead = true; });
  assert.strictEqual(S.plan[0].k, 'push'); assert.strictEqual(S.plan[0].ln, 2, 'the lane already opened');
  assert.ok(team(S, 0).every(function (m) { return job(m) === 'lane2'; }));
  assert.ok(!S.plan[1] || S.plan[1].k !== 'push', 'red has no reason to push');
});

test('calls: a siege by three brings the whole team; one raider brings one', function () {
  const { S } = calls(function (S) { S.camps.forEach(function (c) { c.alive = 0; }); const t = S.structs.find(function (s) { return s.team === 0 && s.ln === 0 && s.o === 0; });
    team(S, 1).slice(0, 3).forEach(function (m, i) { m.x = t.x + 40 * i; m.y = t.y - 100; }); });
  assert.ok(team(S, 0).every(function (m) { return job(m) === 'lane0'; }), team(S, 0).map(job).join());
  const r2 = calls(function (S) { S.camps.forEach(function (c) { c.alive = 0; }); const t = S.structs.find(function (s) { return s.team === 0 && s.ln === 1 && s.o === 0; }); const m = team(S, 1)[0]; m.x = t.x; m.y = t.y - 100; });
  assert.strictEqual(team(r2.S, 0).filter(function (m) { return job(m) === 'lane1'; }).length, 1);
});

test('calls: the jungler ganks a hurt enemy laner near it, but not under its tower', function () {
  const { S } = calls(function (S) { S.camps.forEach(function (c) { c.alive = 0; });
    const j = team(S, 0).find(function (m) { return m.ai.role === 'jungle'; }), f = team(S, 1).find(function (m) { return m.ai.role === 'mid'; });
    j.x = 1500; j.y = 2100; f.x = 1700; f.y = 1900; f.hp = f.mhp * 0.4; });
  const j = team(S, 0).find(function (m) { return m.ai.role === 'jungle'; });
  assert.strictEqual(job(j), 'gank');
  const r2 = calls(function (S) { S.camps.forEach(function (c) { c.alive = 0; });
    const j = team(S, 0).find(function (m) { return m.ai.role === 'jungle'; }), f = team(S, 1).find(function (m) { return m.ai.role === 'mid'; }), tw = S.structs.find(function (s) { return s.team === 1 && s.ln === 1 && s.o === 0; });
    f.x = tw.x + 60; f.y = tw.y + 60; f.hp = f.mhp * 0.4; j.x = f.x + 400; j.y = f.y + 400; });
  assert.notStrictEqual(job(team(r2.S, 0).find(function (m) { return m.ai.role === 'jungle'; })), 'gank');
});

// ----- tall grass (phase 4) -----
test('tall grass: a Pokémon in it is hidden from enemies outside it, seen by one inside or right beside it, and shown when it attacks', function () {
  const { G, S } = rift(1), hidden = G.get('hidden'), pick = G.get('pickTarget'), a = S.mons[0], b = S.mons[1], br = S.map.brush[0];
  const at = function (m, x, y) { m.x = x; m.y = y; m.brush = G.get('brushAt')(S.map, x, y); };
  S.t = 1000; at(b, br.x, br.y); at(a, br.x + br.rx + 200, br.y);
  assert.ok(hidden(S, 0, b), 'hidden from outside'); assert.ok(!hidden(S, 1, b), 'never from its own team');
  assert.strictEqual(pick(S, a, 400, true, true), null, 'cannot be targeted');
  at(a, br.x, br.y + 10); assert.ok(!hidden(S, 0, b), 'seen from inside the same grass');
  at(a, br.x + br.rx + 200, br.y); b.seenT = S.t + 60; assert.ok(!hidden(S, 0, b), 'shown after attacking');
  S.t += 61; assert.ok(hidden(S, 0, b), 'hidden again a second later');
  // chosen by id (a tap, a CPU's gank): still not attacked while hidden
  a.x = b.x - 240; a.y = b.y; a.brush = -1; a.basicCd = 0; a.range = 600; S.intro = 0;
  assert.strictEqual(G.get('basicAttack')(S, a, b, 'pick'), false, 'no attack on a hidden Pokémon picked by id');
});

// ----- buff camps (phase 4) -----
test('buff camps: the killer gets the blue or red buff, a KO passes it on, blue speeds cooldowns, red burns and slows', function () {
  const { G, S, R } = rift(1), a = S.mons[0], b = S.mons[1], kill = G.get('kill');
  S.intro = 0; const blue = S.camps.find(function (c) { return c.c.buff === 'blue'; }), red = S.camps.find(function (c) { return c.c.buff === 'red'; });
  assert.ok(blue && red, 'both camps on the map');
  // a wild unit of each buff camp, felled by a
  [blue, red].forEach(function (cp) { const w = { k: 'wild', sz: cp.c.sz, camp: cp.i, x: a.x, y: a.y, team: 2, hp: 0, dead: false, M: { name: 'x' } }; cp.alive = 1; kill(S, w, a); });
  assert.strictEqual(a.bb, S.t + R.camp.t); assert.strictEqual(a.rb, S.t + R.camp.t);
  // blue: a cooldown of 300 ticks runs out in about 3/4 of the time
  a.cds[0] = 300; let n = 0; while (a.cds[0] > 0 && n < 400) { G.get('stepMon')(S, a, G.get('idleInp')()); S.t++; n++; }
  assert.ok(n < 240 && n > 200, 'blue buff: ' + n + ' ticks');
  // red: a basic hit burns and slows
  b.x = a.x + 40; b.y = a.y; G.get('hurt')(S, a, b, { t: -1, pow: 30, kind: 'basic' });
  assert.strictEqual(b.rbT, S.t + R.camp.burnT); const hp = b.hp; for (let i = 0; i < 61; i++) { S.t++; G.get('tickStatus')(S, b); } assert.ok(b.hp < hp, 'the burn hurts');
  // a KO hands both buffs over, at least R.camp.keep long
  a.bb = S.t + 600; a.hp = 0; kill(S, a, b);
  assert.ok(!(a.bb > S.t) && !(a.rb > S.t), 'lost on a KO');
  assert.strictEqual(b.bb, S.t + R.camp.keep, 'a short remainder is raised to the minimum'); assert.ok(b.rb > S.t + R.camp.keep);
  b.rbT = S.t + 100; b.hp = 0; kill(S, b, a); assert.ok(!(b.rbT > S.t), 'a KO puts out the burn');
});

test('buff camps: no buffs on Skirmish', function () {
  const G = load(), pk = picker(1), S = G.newMatch({ blue: [pk(G)], red: [pk(G)], human: -1, minutes: 5, seed: 3 });
  assert.ok(!S.map.camps.some(function (c) { return c.buff; }));
});

// ----- pings (phase 4) -----
test('pings: what is at the spot sets the meaning, and CPU teammates follow it', function () {
  const { S, G } = calls(function () {}), ping = G.get('ping'), H = team(S, 0)[0];
  // an enemy outer tower: attack its lane, the whole healthy team goes
  const tw = S.structs.find(function (s) { return s.team === 1 && s.ln === 0 && s.o === 0; });
  ping(S, H, tw.x + 50, tw.y); assert.strictEqual(S.ping[0].k, 'push'); assert.strictEqual(S.ping[0].ln, 0);
  G.get('teamCalls')(S); assert.strictEqual(S.plan[0].k, 'push'); assert.strictEqual(S.plan[0].ln, 0);
  assert.ok(team(S, 0).filter(function (m) { return m.ai.call; }).every(function (m) { return job(m) === 'lane0'; }));
  // one a second at most
  const mine = S.structs.find(function (s) { return s.team === 0 && s.ln === 2 && s.o === 0; });
  ping(S, H, mine.x, mine.y); assert.strictEqual(S.ping[0].k, 'push', 'too soon');
  S.t += 60; ping(S, H, mine.x, mine.y); assert.strictEqual(S.ping[0].k, 'defend');
  G.get('teamCalls')(S); assert.strictEqual(team(S, 0).filter(function (m) { return job(m) === 'lane2'; }).length, G.get('CALL').party, 'the nearest four go to defend');
  mine.dead = true; G.get('teamCalls')(S); assert.ok(!S.plan[0] || S.plan[0].k !== 'defend', 'a defence ends when the structure falls'); mine.dead = false;
  // a boss that is up: take it; open ground: on my way, and the plan stays
  S.t += 60; const sn = S.camps.find(function (c) { return c.c.boss === 'snorlax'; }); sn.alive = 1;
  ping(S, H, sn.c.x, sn.c.y); assert.strictEqual(S.ping[0].k, 'boss'); G.get('teamCalls')(S); assert.strictEqual(S.plan[0].k, 'boss');
  S.t += 60; const open = S.map.camps.find(function (c) { return !c.boss && S.structs.every(function (x) { return Math.hypot(x.x - c.x, x.y - c.y) > 500; }); }); ping(S, H, open.x, open.y); assert.strictEqual(S.ping[0].k, 'go'); G.get('teamCalls')(S); assert.strictEqual(S.plan[0].k, 'boss');
  assert.ok(S.ev.some(function (e) { return e.t === 'ping' && e.s === 'On my way'; }));
});
