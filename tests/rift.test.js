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
  skipTo(S, back - 2); while (S.t < back) { G.step(S, {}); S.ev.length = 0; }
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
// A 5 v 5 match with every Pokémon placed by hand, then one round of calls. Both teams play 'steady' (as before v54, with
// no personality); personalities have tests of their own.
function calls(setup, pers) {
  const r = rift(5, { fog: false, pers: pers || ['steady', 'steady'] }), S = r.S, G = r.G; S.t = 9 * 3600; S.end = 15 * 3600; // the calls themselves; fog: its own tests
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

// ----- team personalities (v54) -----
test('personalities: each Rift team gets one from its seed, the same every time and without using the game\'s random numbers; a match can choose; Skirmish has none', function () {
  const G = load(), seen = {}, mk = function (sd, o) { const pk = picker(sd), b = [], r = []; for (let i = 0; i < 5; i++) { b.push(pk(G)); r.push(pk(G)); } return G.newMatch(Object.assign({ blue: b, red: r, human: -1, minutes: 15, seed: sd, map: 'rift' }, o || {})); };
  for (let sd = 1; sd <= 24; sd++) { const a = mk(sd), b = mk(sd); assert.deepStrictEqual(plain(a.pers), plain(b.pers)); a.pers.forEach(function (p) { seen[p] = 1; }); }
  assert.deepStrictEqual(Object.keys(seen).sort(), ['aggro', 'objective', 'scaler', 'splitter']);
  assert.deepStrictEqual(plain(mk(3, { pers: ['objective', 'aggro'] }).pers), ['objective', 'aggro']);
  mk(3, { pers: ['aggro', 'aggro'] }); const n1 = G.get('rnd()'); mk(3, { pers: ['scaler', 'splitter'] }); const n2 = G.get('rnd()');
  assert.strictEqual(n1, n2, 'the next random number is the same whatever the personalities');
  const pk = picker(1); assert.ok(!G.newMatch({ blue: [pk(G)], red: [pk(G)], human: -1, minutes: 5, seed: 3 }).pers);
  assert.ok(Object.keys(G.get('PERS')).every(function (k) { const T = G.get('PERS')[k]; return k === 'steady' || (T.n && T.d); }), 'each has a name and says how it plays');
});

test('personalities: a little noise breaks the fixed order (none on Easy), so the first boss is not always the same', function () {
  const first = {};
  for (let sd = 1; sd <= 30; sd++) {
    const { S } = calls(function (S) { S.pseed = sd * 7919; S.camps.forEach(function (c) { c.alive = c.c.boss === 'snorlax' || c.c.boss === 'dragon' ? 1 : 0; }); });
    const b = S.plan[0] && S.plan[0].k === 'boss' ? S.camps[S.plan[0].camp].c.boss : 'none'; first[b] = (first[b] || 0) + 1;
  }
  assert.ok(first.snorlax > first.dragon && first.dragon > 0, JSON.stringify(first));
  const { S, G } = calls(function () {}), noise = G.get('planNoise');
  assert.strictEqual(noise(S, 0, 1), noise(S, 0, 1), 'the same at the same moment');
  assert.ok(Math.abs(noise(S, 0, 1)) <= G.get('CALL').noise / 2);
  S.dif[0] = G.get('DIFF').easy; assert.strictEqual(noise(S, 0, 1), 0);
});

test('personalities: Aggressive pushes a Pokémon up, Objective-hungry takes a boss a Pokémon short, Patient sends two to a raided tower', function () {
  const oneDown = function (S) { S.camps.forEach(function (c) { c.alive = 0; }); team(S, 1)[4].dead = true; };
  assert.strictEqual(calls(oneDown, ['aggro', 'steady']).S.plan[0].k, 'push');
  assert.ok(!calls(oneDown, ['steady', 'steady']).S.plan[0], 'steady waits to be two up');
  const twoFit = function (S) { S.camps.forEach(function (c) { c.alive = c.c.boss === 'snorlax' ? 1 : 0; }); team(S, 0).slice(2).forEach(function (m) { m.hp = m.mhp * 0.3; }); };
  const ob = calls(twoFit, ['objective', 'steady']).S; assert.strictEqual(ob.plan[0] && ob.plan[0].k, 'boss');
  assert.ok(!calls(twoFit, ['steady', 'steady']).S.plan[0], 'steady wants three healthy');
  const raid = function (S) { S.camps.forEach(function (c) { c.alive = 0; }); const t = S.structs.find(function (s) { return s.team === 0 && s.ln === 1 && s.o === 0; }); const m = team(S, 1)[0]; m.x = t.x; m.y = t.y - 100; };
  assert.strictEqual(team(calls(raid, ['scaler', 'steady']).S, 0).filter(function (m) { return job(m) === 'lane1'; }).length, 2);
  assert.strictEqual(team(calls(raid, ['steady', 'steady']).S, 0).filter(function (m) { return job(m) === 'lane1'; }).length, 1);
});

test('personalities: a Split-pushing team keeps its side-laner pushing while the rest take a boss', function () {
  const { S } = calls(function (S) { S.camps.forEach(function (c) { c.alive = c.c.boss === 'snorlax' ? 1 : 0; }); }, ['splitter', 'steady']);
  const side = team(S, 0).filter(function (m) { return m.ai.call && m.ai.call.split; });
  assert.strictEqual(side.length, 1); assert.ok(['top', 'bot'].includes(side[0].ai.role)); assert.ok(side[0].ai.call.push);
  assert.strictEqual(S.plan[0].k, 'boss'); assert.ok(team(S, 0).filter(function (m) { return job(m) === 'boss'; }).length >= 3);
  const early = calls(function (S) { S.t = 2 * 3600; S.camps.forEach(function (c) { c.alive = 0; }); }, ['splitter', 'steady']).S;
  assert.ok(team(early, 0).every(function (m) { return !(m.ai.call && m.ai.call.split); }), 'not while laning');
});

// ----- trades, power spikes, 2 v 1s and playing safe (v55) -----
test('trades: while the other team holds a boss, a team takes something else (a lane away from it, or another boss); not on Easy', function () {
  const hold = function (S) { const c = S.camps.find(function (c) { return c.c.boss === 'snorlax'; }); S.camps.forEach(function (x) { x.alive = x === c ? 1 : 0; }); team(S, 1).slice(0, 4).forEach(function (m) { m.x = c.c.x; m.y = c.c.y; }); };
  const { S, G } = calls(hold), sn = S.camps.find(function (c) { return c.c.boss === 'snorlax'; }).c;
  assert.strictEqual(S.plan[0].k, 'push'); assert.ok(S.plan[0].trade, 'a trade');
  const d = [0, 1, 2].map(function (ln) { const f = G.get('frontOf')(S, 1, ln); return Math.hypot(f.x - sn.x, f.y - sn.y); });
  assert.notStrictEqual(S.plan[0].ln, d.indexOf(Math.min.apply(null, d)), 'not the lane nearest the boss');
  const two = calls(function (S) { hold(S); S.camps.forEach(function (x) { if (x.c.boss === 'dragon') x.alive = 1; }); }).S;
  assert.ok(two.plan[0] && two.plan[0].trade, 'with the dragon up too, still a trade: ' + JSON.stringify(two.plan[0]));
  const easy = calls(function (S, r) { hold(S); S.dif[0] = r.G.get('DIFF').easy; }).S;
  assert.ok(!easy.plan[0], 'Easy has no trades');
});

test('power spikes: a team stronger per Pokémon, and not outnumbered, groups and pushes; not on Easy', function () {
  const spike = function (S) { S.camps.forEach(function (c) { c.alive = 0; }); team(S, 0).forEach(function (m) { m.lvl = 10; m.ultOn = true; m.ult = 100; m.items = [{ k: 'band', l: 2 }]; }); team(S, 1).forEach(function (m) { m.lvl = 7; }); };
  assert.strictEqual(calls(spike).S.plan[0].k, 'push');
  assert.ok(!calls(function (S) { S.camps.forEach(function (c) { c.alive = 0; }); }).S.plan[0], 'even teams: no reason to push');
  assert.ok(!calls(function (S, r) { spike(S); S.dif[0] = r.G.get('DIFF').easy; }).S.plan[0], 'not on Easy');
  assert.ok(!calls(function (S) { spike(S); team(S, 0).slice(3).forEach(function (m) { m.dead = true; }); }).S.plan[0], 'not when outnumbered');
});

test('2 v 1: a laner whose lane is empty goes to help a teammate fighting a nearby enemy laner; not on Easy', function () {
  const setup = function (S, r) {
    S.camps.forEach(function (c) { c.alive = 0; });
    const L = S.map.lanes[1], P = r.G.get('lanePoint')(L, L.len / 2, 0), role = function (t, k) { return team(S, t).find(function (m) { return m.role === k; }); };
    role(1, 'top').dead = true;
    const rm = role(1, 'mid'), bm = role(0, 'mid'), bt = role(0, 'top'); rm.x = P.x; rm.y = P.y; bm.x = P.x + 80; bm.y = P.y + 40; bt.x = P.x - 1100; bt.y = P.y - 1100; };
  const { S } = calls(setup), bt = team(S, 0).find(function (m) { return m.role === 'top'; }), rm = team(S, 1).find(function (m) { return m.role === 'mid'; });
  assert.deepStrictEqual(plain(bt.ai.call), { k: 'gank', id: rm.id, rot: true });
  const live = calls(function (S, r) { setup(S, r); const t = team(S, 1).find(function (m) { return m.role === 'top'; }), L0 = S.map.lanes[0], q = r.G.get('lanePoint')(L0, L0.len / 2, 0); t.dead = false; t.x = q.x; t.y = q.y; }).S;
  assert.ok(!(team(live, 0).find(function (m) { return m.role === 'top'; }).ai.call || {}).rot, 'not while its own opponent is in lane');
  const easy = calls(function (S, r) { setup(S, r); S.dif[0] = r.G.get('DIFF').easy; }).S;
  assert.ok(!(team(easy, 0).find(function (m) { return m.role === 'top'; }).ai.call || {}).rot, 'not on Easy');
});

test('behind: a team well down plays safe whatever its personality; a Split-pushing team groups up to push', function () {
  const { S, G } = calls(function (S) { S.camps.forEach(function (c) { c.alive = 0; }); S.kills[0] = 12; team(S, 0)[4].dead = true; }, ['steady', 'aggro']);
  assert.ok(S.behind[1] && !S.behind[0]);
  const T = G.get('persOf')(S, 1); assert.ok(T.behind && T.engage <= 1 && T.lead === 2 && T.def === 2);
  assert.ok(!S.plan[1], 'one up is not enough while behind');
  const sp = calls(function (S) { S.camps.forEach(function (c) { c.alive = 0; }); S.buff[0] = S.t + 600; }, ['splitter', 'steady']).S;
  assert.strictEqual(sp.plan[0].k, 'push'); assert.ok(team(sp, 0).every(function (m) { return !(m.ai.call && m.ai.call.split); }), 'everyone pushes together');
});

// ----- tall grass (phase 4) -----
test('tall grass: a Pokémon in it is hidden from enemies outside it, even right beside it, seen by one inside, and shown when it attacks', function () {
  const { G, S } = rift(1), hidden = G.get('hidden'), pick = G.get('pickTarget'), a = S.mons[0], b = S.mons[1], br = S.map.brush[0];
  const at = function (m, x, y) { m.x = x; m.y = y; m.brush = G.get('brushAt')(S.map, x, y); G.get('updateVision')(S); };
  S.t = 1000; at(b, br.x, br.y); at(a, br.x + br.rx + 200, br.y);
  assert.ok(hidden(S, 0, b), 'hidden from outside'); assert.ok(!hidden(S, 1, b), 'never from its own team');
  assert.strictEqual(pick(S, a, 400, true, true), null, 'cannot be targeted');
  at(a, br.x + br.rx + 25, br.y); assert.ok(hidden(S, 0, b), 'not seen from right beside the grass (v58)');
  at(a, br.x, br.y + 10); assert.ok(!hidden(S, 0, b), 'seen from inside the same grass');
  at(a, br.x + br.rx + 200, br.y); b.seenT = S.t + 60; assert.ok(!hidden(S, 0, b), 'shown after attacking');
  S.t += 61; assert.ok(hidden(S, 0, b), 'hidden again a second later');
  // chosen by id (a tap, a CPU's gank): still not attacked while hidden
  a.x = b.x - 240; a.y = b.y; a.brush = -1; a.basicCd = 0; a.range = 600; S.intro = 0;
  assert.strictEqual(G.get('basicAttack')(S, a, b, 'pick'), false, 'no attack on a hidden Pokémon picked by id');
});

test('tall grass hides a Pokémon from towers, minions and wild Pokémon too, until it attacks (v58)', function () {
  const { G, S } = rift(1), hidden = G.get('hidden'), at = function (m, x, y) { m.x = x; m.y = y; m.brush = G.get('brushAt')(S.map, x, y); };
  while (!S.units.some(function (w) { return w.k === 'min' && !w.dead; }) || !S.units.some(function (w) { return w.k === 'wild' && !w.dead && !w.crab; })) G.step(S, {});
  const b = S.mons.find(function (m) { return m.team === 1; }), br = S.map.brush.find(function (q) { return G.get('brushAt')(S.map, q.x, q.y) >= 0; });
  S.mons.forEach(function (m) { if (m !== b) at(m, 100, 3500); }); // everyone else far away
  S.units.forEach(function (w) { if (w.team === 1 && w.k === 'min') w.dead = true; });
  at(b, br.x, br.y); b.seenT = 0; const reveal = function () { b.seenT = S.t + 60; }, hide = function () { b.seenT = 0; };
  // a tower: nothing to shoot while it hides; it fires at once when the Pokémon attacks, and lets go when it hides again
  const tw = S.structs.find(function (s) { return s.team === 0 && s.k === 'tow'; }), step = G.get('stepTower');
  tw.x = br.x + 260; tw.y = br.y; tw.cd = 0; tw.tgt = 0; G.get('updateVision')(S);
  assert.ok(G.get('towerRange')(tw) > 260 - b.r, 'in range');
  step(S, tw); assert.strictEqual(tw.tgt, 0, 'the tower doesn\'t shoot into the grass');
  reveal(); tw.cd = 0; step(S, tw); assert.strictEqual(tw.tgt, b.id, 'it attacked: the tower sees it');
  hide(); tw.cd = 0; step(S, tw); assert.strictEqual(tw.tgt, 0, 'hidden again: the tower lets go');
  tw.x = 100; tw.y = 100;
  // a minion: the same
  const mn = S.units.find(function (w) { return w.k === 'min' && w.team === 0 && !w.dead; }), sm = G.get('stepMinion'); mn.cd = 0;
  mn.ln = S.map.lanes.reduce(function (bi, L, i) { return G.get('laneDist')(L, br.x, br.y) < G.get('laneDist')(S.map.lanes[bi], br.x, br.y) ? i : bi; }, 0);
  const near = function () { const L = S.map.lanes[mn.ln], P = G.get('laneProject')(L, br.x, br.y); mn.x = P.px; mn.y = P.py; mn.tgt = 0; while (S.t % 8 !== mn.id % 8) S.t++; };
  near(); sm(S, mn); assert.notStrictEqual(mn.tgt, b.id, 'a minion doesn\'t see into the grass');
  near(); reveal(); sm(S, mn); assert.strictEqual(mn.tgt, b.id, 'it attacked: the minion goes for it');
  hide(); sm(S, mn); assert.strictEqual(mn.tgt, 0, 'hidden again: the minion lets go');
  // a wild Pokémon chasing it loses it in the grass, unless it is in the same patch
  const w = S.units.find(function (x) { return x.k === 'wild' && !x.dead && !x.crab; }), sw = G.get('stepWild');
  const chase = function (x, y) { w.x = x; w.y = y; w.hx = br.x; w.hy = br.y; w.tgt = b.id; w.tgtT = S.t + 300; w.chT = undefined; };
  chase(br.x + br.rx + 40, br.y); sw(S, w); assert.strictEqual(w.tgt, 0, 'lost in the grass');
  chase(br.x + br.rx + 40, br.y); reveal(); sw(S, w); assert.strictEqual(w.tgt, b.id, 'not while it is attacking'); hide();
  chase(br.x + 10, br.y); sw(S, w); assert.strictEqual(w.tgt, b.id, 'a wild Pokémon in the same patch still sees it');
  assert.ok(!hidden(S, 2, b, w) && hidden(S, 2, b), 'the wild have no fog, only the grass');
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

// ----- the jungle (camps, Smite, the companion, crabs) -----
const spawnAll = function (G, S) { S.camps.forEach(function (c) { if (!c.c.boss) c.at = 0; }); G.get('camps')(S); S.ev.length = 0; };
const wildsOf = function (S, cp) { return S.units.filter(function (u) { return u.k === 'wild' && !u.dead && u.camp === cp.i; }); };
const jungler = function (S, team) { return S.mons.find(function (m) { return m.team === team && m.role === 'jungle'; }); };

test('jungle: Rift camps are tougher packs paid in coins; Skirmish keeps its own camps', function () {
  const { G, S } = rift(5), RW = G.get('RWILD'); S.intro = 0; spawnAll(G, S);
  const buff = S.camps.find(function (c) { return c.c.buff; }), pack = S.camps.find(function (c) { return c.c.sz === 'small' && c.c.n === 3; }), rng = S.camps.find(function (c) { return c.c.rng; });
  assert.strictEqual(wildsOf(S, buff)[0].mhp, RW.buff.hp);
  assert.strictEqual(wildsOf(S, pack).length, 3, 'a pack of three'); assert.ok(wildsOf(S, rng).every(function (u) { return u.rng; }), 'a ranged camp');
  assert.strictEqual(S.camps.filter(function (c) { return c.c.sz === 'crab'; }).length, 2, 'two river crabs');
  const Gs = load(), pk = picker(1), Sk = Gs.newMatch({ blue: [pk(Gs)], red: [pk(Gs)], human: -1, minutes: 5, seed: 3 });
  spawnAll(Gs, Sk); const W = Gs.get('WILD');
  Sk.camps.forEach(function (cp) { if (!cp.c.boss) wildsOf(Sk, cp).forEach(function (u) { assert.strictEqual(u.mhp, W[cp.c.sz].hp); }); });
  assert.ok(!Sk.mons.some(function (m) { return m.pet; }), 'no Smite on Skirmish');
});

test('jungle: hitting one wild Pokémon brings its whole pack', function () {
  const { G, S } = rift(5); S.intro = 0; spawnAll(G, S);
  const pack = S.camps.find(function (c) { return c.c.sz === 'small' && c.c.n === 3; }), ws = wildsOf(S, pack), a = jungler(S, 0);
  a.x = pack.c.x + 60; a.y = pack.c.y;
  G.get('hurt')(S, a, ws[0], { t: -1, pow: 20, kind: 'basic' });
  assert.ok(ws.every(function (w) { return w.tgt === a.id; }), 'all three turn on the attacker');
});

test('jungle: only the jungler smites; it finishes a wild Pokémon, pays, heals, grows the companion and starts the cooldown', function () {
  const { G, S } = rift(5), SM = G.get('SMITE'); S.intro = 0; spawnAll(G, S);
  const big = S.camps.find(function (c) { return c.c.sz === 'big' && !c.c.buff; }), w = wildsOf(S, big)[0], j = jungler(S, 0), laner = S.mons.find(function (m) { return m.team === 0 && m.role !== 'jungle'; });
  j.x = laner.x = w.x + 200; j.y = laner.y = w.y;
  assert.ok(!G.get('canSmite')(S, laner, w), 'a laner has no Smite');
  assert.ok(G.get('canSmite')(S, j, w));
  w.hp = 100; j.hp = Math.round(j.mhp / 2); const hp = j.hp, coin = j.coin;
  assert.strictEqual(G.get('smiteTarget')(S, j, true), w, 'the one it would finish');
  assert.ok(G.get('smite')(S, j, w));
  assert.ok(w.dead, 'finished'); assert.ok(j.coin > coin, 'the coins are the jungler\'s');
  assert.ok(j.hp > hp, 'heals'); assert.strictEqual(j.smiteCd, SM.cd); assert.strictEqual(j.pet.n, 1);
  assert.ok(!G.get('smite')(S, j, wildsOf(S, S.camps.find(function (c) { return c.c.buff; }))[0]), 'on cooldown');
});

test('jungle: the companion grows in stages; grown, Smite reaches an enemy Pokémon and slows it', function () {
  const { G, S } = rift(5), P = G.get('PET'), stage = G.get('petStage'), j = jungler(S, 0), foe = S.mons.find(function (m) { return m.team === 1; });
  S.intro = 0; foe.x = j.x + 200; foe.y = j.y; G.get('updateVision')(S);
  assert.strictEqual(stage(j), 0); assert.ok(!G.get('canSmite')(S, j, foe), 'not at first');
  j.pet.n = P.at[1]; assert.strictEqual(stage(j), 1); assert.ok(!G.get('canSmite')(S, j, foe));
  j.pet.n = P.at[2]; assert.strictEqual(stage(j), 2); assert.ok(G.get('canSmite')(S, j, foe));
  const hp = foe.hp; assert.ok(G.get('smite')(S, j, foe));
  assert.ok(foe.hp < hp); assert.ok(foe.smSlow > S.t, 'slowed');
  assert.strictEqual(j.smiteCd, Math.round(G.get('SMITE').cd * P.cd[2]), 'a grown companion shortens the cooldown');
});

test('jungle: a river crab never fights; taking it leaves a shrine that speeds the team and sees into tall grass', function () {
  const { G, S } = rift(5); S.intro = 0;
  const cp = S.camps.find(function (c) { return c.c.sz === 'crab'; }); cp.at = 0; G.get('camps')(S);
  const crab = wildsOf(S, cp)[0], j = jungler(S, 0); assert.ok(crab.crab);
  j.x = crab.x + 40; j.y = crab.y; const hp = j.hp;
  for (let i = 0; i < 120; i++) { G.get('hurt')(S, j, crab, { t: -1, pow: 1, kind: 'basic' }); G.get('stepWild')(S, crab); S.t++; }
  assert.strictEqual(j.hp, hp, 'it never hits back');
  crab.hp = 0; G.get('kill')(S, crab, j);
  assert.strictEqual(S.shrines.length, 1); const sh = S.shrines[0]; assert.strictEqual(sh.team, 0);
  assert.strictEqual(j.pet.n, 3, 'a crab counts three');
  j.x = sh.x; j.y = sh.y; j.haste = 0; G.get('stepMon')(S, j, G.get('idleInp')()); assert.ok(j.haste > 0, 'speeds an ally at the shrine');
  const foe = S.mons.find(function (m) { return m.team === 1; }); foe.x = sh.x + 300; foe.y = sh.y;
  G.get('updateVision')(S); assert.ok(!G.get('hidden')(S, 0, foe), 'seen near the shrine');
});

test('jungle: laners leave the camps to their jungler', function () {
  const { G, S } = rift(5); S.intro = 0; S.t = 3000; spawnAll(G, S);
  const big = S.camps.find(function (c) { return c.c.sz === 'big' && !c.c.buff; }), w = wildsOf(S, big)[0];
  const laner = S.mons.find(function (m) { return m.team === 0 && m.role === 'top'; });
  S.units.forEach(function (u) { if (u.k === 'min') u.dead = true; });
  laner.x = w.x + 150; laner.y = w.y; laner.ai.think = 0; laner.ai.jungle = 0;
  assert.notStrictEqual(G.get('aiInput')(S, laner).target, w.id, 'a laner with a jungler skips it');
  // a team without a jungler still takes the camps
  S.mons.forEach(function (m) { if (m.team === 0 && m.role === 'jungle') m.role = 'mid'; }); laner.ai.think = 0;
  assert.strictEqual(G.get('aiInput')(S, laner).target, w.id, 'with no jungler the laner farms it');
});

// ----- fog of war -----
const farFrom = function (S, t) { let b = null, bd = 0; // the jungle camp farthest from team t's structures
  S.map.camps.forEach(function (c) { if (c.boss) return; let d = 1e9; S.structs.forEach(function (s) { if (s.team === t) d = Math.min(d, Math.hypot(s.x - c.x, s.y - c.y)); }); if (d > bd) { bd = d; b = { x: c.x, y: c.y }; } });
  return b; };
test('fog: an enemy out of sight is hidden and can\'t be targeted; a Pokémon, a minion, a tower or a shrine of yours sees it', function () {
  const { G, S } = rift(5), hidden = G.get('hidden'), upd = G.get('updateVision'), V = G.get('VISION');
  assert.ok(S.fog, 'on by default on the Rift');
  const blue = team(S, 0), foe = team(S, 1)[0], me = blue[0];
  blue.forEach(function (m) { const b = S.map.bases[0]; m.x = b.x; m.y = b.y; });
  S.units.forEach(function (u) { if (u.k === 'min') u.dead = true; });
  const F = farFrom(S, 0); foe.x = F.x; foe.y = F.y; upd(S); // far from blue's structures
  assert.ok(hidden(S, 0, foe), 'in the fog'); assert.ok(!hidden(S, 1, foe), 'its own team sees it');
  me.x = foe.x - 150; me.y = foe.y;
  assert.ok(!G.get('pickTarget')(S, me, 400, true, true) || hidden(S, 0, foe), 'stale until the next look');
  upd(S); assert.ok(!hidden(S, 0, foe), 'a Pokémon of yours nearby sees it');
  assert.strictEqual(G.get('pickTarget')(S, me, 400, true, true), foe);
  me.x = S.map.bases[0].x; me.y = S.map.bases[0].y;
  const tw = S.structs.find(function (s) { return s.team === 0 && s.k === 'tow' && s.ln === 1 && s.o === 0; });
  foe.x = tw.x + V.tow - 60; foe.y = tw.y; upd(S); assert.ok(!hidden(S, 0, foe), 'a tower sees around it');
  foe.x = tw.x + V.tow + 300; upd(S); assert.ok(hidden(S, 0, foe));
  S.shrines.push({ x: foe.x - 200, y: foe.y, team: 0, until: S.t + 600 }); upd(S); assert.ok(!hidden(S, 0, foe), 'a crab shrine sees too');
});

test('fog: hitting one of a team\'s units shows you to that team for a second; minions and wild Pokémon hide, structures never', function () {
  const { G, S } = rift(5), hidden = G.get('hidden'), upd = G.get('updateVision');
  const blue = team(S, 0), foe = team(S, 1)[0];
  blue.forEach(function (m) { const b = S.map.bases[0]; m.x = b.x; m.y = b.y; });
  S.units.forEach(function (u) { if (u.k === 'min') u.dead = true; });
  const F = farFrom(S, 0); foe.x = F.x; foe.y = F.y; upd(S); assert.ok(hidden(S, 0, foe));
  G.get('hurt')(S, foe, blue[0], { t: -1, pow: 10, kind: 'basic' });
  assert.ok(!hidden(S, 0, foe), 'shown at once'); upd(S); assert.ok(!hidden(S, 0, foe));
  S.t += 61; upd(S); assert.ok(hidden(S, 0, foe), 'hidden again after a second');
  spawnAll(G, S); upd(S);
  const far = S.units.filter(function (u) { return u.k === 'wild' && !u.dead; }).find(function (u) { return u.x > S.map.W / 2 && u.y < S.map.H / 2; });
  assert.ok(far && hidden(S, 0, far), 'a camp on the far side is in the fog');
  assert.ok(S.structs.every(function (s) { return !hidden(S, 0, s); }), 'structures are always seen');
});

test('fog: CPUs only count the enemies they can see', function () {
  const r = rift(5), S = r.S, G = r.G; S.t = 9 * 3600; S.end = 15 * 3600;
  S.mons.forEach(function (m) { const b = S.map.bases[m.team]; m.x = b.x; m.y = b.y; m.hp = m.mhp; });
  const c = S.camps.find(function (c) { return c.c.boss === 'snorlax'; }); S.camps.forEach(function (x) { x.alive = x === c ? 1 : 0; });
  team(S, 1).forEach(function (m) { m.x = c.c.x; m.y = c.c.y; });
  S.units.forEach(function (u) { if (u.k === 'min') u.dead = true; });
  G.get('updateVision')(S); team(S, 1).forEach(function (m) { m.ls[0] = S.t - 120; }); G.get('teamCalls')(S); // blue saw them two seconds ago, elsewhere
  assert.strictEqual(S.plan[0] && S.plan[0].k, 'boss', 'the guard at the den is out of sight, so blue goes for it');
  // since v60: with three or more of them out of sight for 10 s, it doesn't start a boss at all
  S.plan[0] = null; team(S, 1).forEach(function (m) { m.ls[0] = S.t - 700; }); G.get('teamCalls')(S);
  assert.ok(!S.plan[0] || S.plan[0].k !== 'boss', 'nobody has seen them for a while: not now');
});

test('fog: none on Skirmish, and off when a match asks', function () {
  const G = load(), pk = picker(1), Sk = G.newMatch({ blue: [pk(G)], red: [pk(G)], human: -1, minutes: 5, seed: 3 });
  assert.ok(!Sk.fog);
  assert.ok(!rift(1, { fog: false }).S.fog);
});

// ----- the legendary and map events -----
const runTo = function (G, S, t) { while (S.t < t) { G.step(S, {}); S.ev.length = 0; } };
// Moves the clock on without playing the time between, when what a test checks comes after it. Minion waves start again
// from there: otherwise every wave missed comes at once, a few hundred minions that made these tests take half a minute.
const skipTo = function (S, t) { if (t > S.t) { S.t = t; if (S.nextWave < t) S.nextWave = t; } };
test('legendary: Rayquaza comes to Snorlax\'s den two thirds of the way through, after a warning, and Snorlax leaves for good', function () {
  const { G, S } = rift(5, { fog: false, events: false }), L = G.get('LEGENDARY');
  assert.strictEqual(S.legendAt, 10 * 3600, 'minute 10 of 15');
  const sn = S.camps.find(function (c) { return c.c.boss === 'snorlax'; }), lc = S.camps.find(function (c) { return c.c.boss === 'legend'; });
  assert.strictEqual(lc.c.x, sn.c.x); assert.strictEqual(lc.c.y, sn.c.y);
  skipTo(S, S.legendAt - L.warn - 1); sn.alive = 0; sn.at = S.t + 2; // Snorlax comes back just before
  const banners = []; while (S.t < S.legendAt + 1) { G.step(S, {}); S.ev.forEach(function (e) { if (e.t === 'banner') banners.push(e.s); }); S.ev.length = 0; }
  assert.ok(banners.some(function (b) { return /Rayquaza descends .* in one minute/.test(b); }), 'warned');
  assert.ok(banners.indexOf('Snorlax wandered off') >= 0); assert.ok(sn.gone && sn.at > 1e11, 'Snorlax never returns');
  const ray = S.units.filter(function (u) { return u.k === 'wild' && !u.dead && u.camp === lc.i; });
  assert.strictEqual(ray.length, 1); assert.strictEqual(ray[0].M.dex, L.dex); assert.ok(ray[0].boss);
  assert.ok(!S.units.some(function (u) { return u.k === 'wild' && !u.dead && u.camp === sn.i; }), 'Snorlax is gone from the den');
});

test('legendary: its blessing strengthens the team\'s minions and its Pokémon against structures, and the CPU goes for it first', function () {
  const { G, S } = rift(5, { fog: false, events: false }), L = G.get('LEGENDARY'), hurt = G.get('hurt');
  const lc = S.camps.find(function (c) { return c.c.boss === 'legend'; }); lc.at = S.t; G.get('camps')(S);
  const ray = S.units.find(function (u) { return u.k === 'wild' && !u.dead && u.camp === lc.i; }), a = team(S, 0)[0];
  // the CPU's call: Rayquaza before Snorlax
  S.t = 9 * 3600; S.mons.forEach(function (m) { const b = S.map.bases[m.team]; m.x = b.x; m.y = b.y; m.hp = m.mhp; });
  const sn = S.camps.find(function (c) { return c.c.boss === 'snorlax'; }); sn.alive = 1; G.get('teamCalls')(S);
  assert.strictEqual(S.plan[0].k, 'boss'); assert.strictEqual(S.plan[0].camp, lc.i, 'Rayquaza first');
  // damage before and after
  const min0 = S.units.find(function (u) { return u.k === 'min' && u.team === 0; }) || (G.step(S, {}), null);
  const tw = S.structs.find(function (s) { return s.team === 1 && s.k === 'tow' && s.o === 0; }), pw = { t: -1, pow: 50, kind: 'basic' };
  const dmg = function (src, tgt) { const h = tgt.hp; tgt.shield = 0; hurt(S, src, tgt, Object.assign({}, pw)); const d = h - tgt.hp; tgt.hp = h; return d; };
  const before = dmg(a, tw); ray.hp = 0; G.get('kill')(S, ray, a);
  assert.strictEqual(S.legend[0], S.t + L.t); assert.ok(!(S.legend[1] > S.t));
  const after = dmg(a, tw); assert.ok(after > before * 1.3, 'structures: ' + before + ' then ' + after);
  assert.ok(lc.at === S.t + G.get('RIFT').boss.legend.again, 'it comes back later');
});

test('events: one every two and a half minutes from minute 3, warned, never the same twice running; each does what it says', function () {
  const { G, S } = rift(5, { fog: false, legend: false }), E = G.get('EVENTS'), hurt = G.get('hurt');
  assert.strictEqual(S.evNext, E.first);
  const seen = []; let warned = 0;
  // the nexuses stay up, so the match runs long enough for four events however the fights go; the quiet between an event
  // and the next one's warning is skipped
  while (S.t < 14 * 3600 && seen.length < 4) { if (!S.event) skipTo(S, S.evNext - E.warn - 1); G.step(S, {}); S.structs.forEach(function (s) { if (s.k === 'core') s.hp = s.mhp; }); S.ev.forEach(function (e) { if (e.t === 'weather' && e.k) seen.push([e.k, S.t]); if (e.t === 'banner' && Object.keys(E.kinds).some(function (k) { return E.kinds[k].soon === e.s; })) warned++; }); S.ev.length = 0; if (S.over) break; }
  assert.ok(seen.length >= 4, seen.length + ' events');
  seen.forEach(function (x, i) { assert.strictEqual(x[1], E.first + i * E.every, 'on time'); if (i) assert.notStrictEqual(x[0], seen[i - 1][0], 'not twice running'); });
  assert.strictEqual(warned, seen.length, 'each one warned');
  // rain and sun: Fire and Water
  const a = team(S, 0)[0], b = team(S, 1)[0]; b.x = a.x + 40; b.y = a.y;
  a.dead = b.dead = false; a.hp = a.mhp; b.hp = b.mhp; a.items = []; b.items = []; // whoever they are may be knocked out at that moment, and holding a Scope Lens
  const dmg = function (ty) { let d = 0; for (let i = 0; i < 40; i++) { const h = b.hp; b.shield = 0; hurt(S, a, b, { t: ty, pow: 60, kind: 'move', sp: true }); d += h - b.hp; b.hp = h; } return d / 40; }; // the mean: each hit rolls ±8%
  S.event = null; const fire0 = dmg(9), water0 = dmg(10);
  S.event = { k: 'rain', at: S.t, until: S.t + 600, on: true }; assert.ok(dmg(10) > water0 * 1.2 && dmg(9) < fire0 * 0.8, 'rain');
  S.event.k = 'sun'; assert.ok(dmg(9) > fire0 * 1.2 && dmg(10) < water0 * 0.8, 'sun');
});

test('events: a sandstorm wears down all but Rock, Ground and Steel, never below 30%; fog shortens sight; Pay Day coins go to whoever gets there', function () {
  const { G, S } = rift(5, { legend: false }), E = G.get('EVENTS');
  S.evNext = S.t + E.warn + 1; S.evLast = '';
  // force a sandstorm next
  G.step(S, {}); S.event.k = 'sand'; runTo(G, S, S.event.at + 1);
  const rock = S.mons.find(function (m) { return m.ty.some(function (t) { return t === 4 || t === 5 || t === 8; }); }), soft = S.mons.find(function (m) { return !m.ty.some(function (t) { return t === 4 || t === 5 || t === 8; }); });
  S.mons.forEach(function (m) { m.hp = m.mhp * 0.31; m.x = S.map.bases[m.team].x; m.y = S.map.bases[m.team].y; });
  for (let i = 0; i < 600; i++) { S.t++; G.get('mapEvents')(S); }
  assert.ok(Math.abs(soft.hp - soft.mhp * E.sandMin) < 1, 'worn down to 30% and no further');
  if (rock) assert.ok(Math.abs(rock.hp - rock.mhp * 0.31) < 1, 'Rock, Ground and Steel are spared');
  assert.strictEqual(S.sight, E.kinds.sand.sight);
  S.event.k = 'fog'; S.event.on = false; G.get('mapEvents')(S); assert.strictEqual(S.sight, E.kinds.fog.sight);
  const V = G.get('VISION'), src = G.get('visionSources')(S, 0, []), radii = src.filter(function (v, i) { return i % 3 === 2; });
  assert.ok(radii.some(function (r) { return Math.abs(r - V.mon * E.kinds.fog.sight) < 1e-6; }) && radii.indexOf(V.mon) < 0, 'a Pokémon sees about half as far'); assert.ok(radii.indexOf(V.tow) >= 0, 'towers see as before');
  S.event.until = S.t; G.get('mapEvents')(S); assert.strictEqual(S.sight, 1, 'sight comes back');
  // Pay Day
  G.get('payDay')(S); assert.strictEqual(S.loot.length, E.piles);
  const a = soft, o = S.loot[0], c0 = a.coin; a.x = o.x + 10; a.y = o.y; G.get('stepLoot')(S);
  assert.strictEqual(S.loot.length, E.piles - 1); assert.ok(a.coin > c0, 'paid');
});

test('legendary and events on Skirmish: no map events and no Rayquaza; its own legendary (v47) unless a match asks', function () {
  const G = load(), pk = picker(1), Sk = G.newMatch({ blue: [pk(G)], red: [pk(G)], human: -1, minutes: 15, seed: 3 });
  assert.ok(!Sk.evNext && !Sk.legend, 'no events, no blessing');
  assert.ok(Sk.legendAt && Sk.camps.some(function (c) { return c.c.boss === 'legend' && c.c.dex === G.LEGEND_SK.dex; }), 'Terrakion');
  const off = G.newMatch({ blue: [pk(G)], red: [pk(G)], human: -1, minutes: 15, seed: 3, legend: false });
  assert.ok(!off.legendAt && !off.camps.some(function (c) { return c.c.boss === 'legend'; }));
});

// ----- v33: the CPU and pathing fixes from the audits -----
test('pings: the player\'s "on my way" brings the two nearest CPU teammates, and they come', function () {
  const { S, G } = calls(function () {}), H = team(S, 0)[0]; H.ai = null; S.plan[0] = null;
  const c = S.map.camps.find(function (c) { return !c.boss && S.structs.every(function (x) { return Math.hypot(x.x - c.x, x.y - c.y) > 500; }); }), spot = { x: c.x, y: c.y };
  S.t += 60; G.get('ping')(S, H, spot.x, spot.y); assert.strictEqual(S.ping[0].k, 'go');
  G.get('teamCalls')(S); assert.strictEqual(S.plan[0].k, 'go');
  const come = team(S, 0).filter(function (m) { return m.ai && m.ai.call && m.ai.call.k === 'go'; }); assert.strictEqual(come.length, 2);
  const m = come[0], d0 = Math.hypot(m.x - spot.x, m.y - spot.y); m.ai.think = 0; const inp = G.get('aiInput')(S, m);
  const d1 = Math.hypot(m.x + inp.mx * 50 - spot.x, m.y + inp.my * 50 - spot.y); assert.ok(d1 < d0, 'heads for the spot');
});

test('minions keep to their lane on the Rift: a Pokémon far off it is not chased', function () {
  const { G, S } = rift(5, { fog: false, legend: false });
  for (let i = 0; i < 40 * 60; i++) { G.step(S, {}); S.ev.length = 0; }
  const mn = S.units.find(function (u) { return u.k === 'min' && !u.dead && u.team === 0; }), L = S.map.lanes[mn.ln], ld = G.get('laneDist');
  const foe = team(S, 1)[0], P = G.get('laneProject')(L, mn.x, mn.y); mn.x = P.px; mn.y = P.py; foe.x = P.px + P.nx * 240; foe.y = P.py + P.ny * 240; foe.dead = false; foe.hp = foe.mhp;
  assert.ok(ld(L, foe.x, foe.y) > G.get('MIN_LEASH'));
  S.units.forEach(function (u) { if ((u.k === 'min' && u !== mn) || (u.k === 'mon' && u.team === 1 && u !== foe)) u.dead = true; }); mn.tgt = 0; S.t = S.t - (S.t % 8) + (mn.id % 8); // nothing else to take
  G.get('stepMinion')(S, mn); assert.ok(mn.tgt !== foe.id, 'not taken as a target');
  foe.x = P.px + P.nx * 290; foe.y = P.py + P.ny * 290; mn.x = P.px; mn.y = P.py; mn.tgt = foe.id; mn.tgtT = S.t + 600; G.get('stepMinion')(S, mn); assert.strictEqual(mn.tgt, 0, 'dropped when it is already the target');
});

test('a leap aimed into a thicket lands on open ground short of it, and the warning shows where', function () {
  const { G, S } = rift(5, { fog: false, legend: false }), M = S.map, bl = G.get('blockedAt'), landAt = G.get('landAt');
  const u = team(S, 0)[0]; let wall = null;
  for (let y = 600; y < M.H - 600 && !wall; y += 20) for (let x = 600; x < M.W - 600 && !wall; x += 20) if (bl(M, x, y) && !bl(M, x - 160, y)) wall = { x: x + 40, y: y };
  assert.ok(wall, 'a thicket edge'); u.x = wall.x - 200; u.y = wall.y;
  const L = landAt(u, wall.x, wall.y, 360); assert.ok(!bl(M, L.x, L.y), 'open ground'); assert.ok(L.x < wall.x, 'short of the thicket');
});

test('a wild Pokémon held in place by a wall gives up, heals on the way home and ignores hits for a while', function () {
  const { G, S } = rift(5, { fog: false, legend: false }); S.camps.forEach(function (c) { if (!c.c.boss) c.at = 0; }); G.get('camps')(S);
  const w = S.units.find(function (u) { return u.k === 'wild' && !u.crab && !u.boss; }), a = team(S, 0)[0];
  a.x = w.x + 380; a.y = w.y; w.tgt = a.id; w.tgtT = S.t + 600; w.hp = w.mhp * 0.5;
  for (let i = 0; i < 100; i++) { S.t++; const x = w.x, y = w.y; G.get('stepWild')(S, w); w.x = x; w.y = y; } // held where it is
  assert.strictEqual(w.tgt, 0, 'gave up'); assert.ok(w.calm > S.t);
  G.get('hurt')(S, a, w, { flat: 10 }); assert.strictEqual(w.tgt, 0, 'a hit does not bring it back'); w.x += 100; const h = w.hp; S.t++; G.get('stepWild')(S, w); assert.ok(w.hp > h, 'heals on the way');
});

test('a CPU Supporter heals a hurt teammate near it', function () {
  const { G, S } = rift(5, { fog: false, legend: false }); S.intro = 0;
  const u = team(S, 0)[0], ally = team(S, 0)[1]; u.mv[0] = Object.assign({}, u.mv[0], { k: 'heal', q: { wind: 20, cd: 300, range: 9999 } }); u.cds[0] = 0;
  ally.x = u.x + 100; ally.y = u.y; ally.hp = ally.mhp * 0.4;
  const inp = { cast: -1 }; G.get('supportCast')(S, u, inp); assert.strictEqual(inp.cast, 0);
  ally.hp = ally.mhp; const inp2 = { cast: -1 }; G.get('supportCast')(S, u, inp2); assert.strictEqual(inp2.cast, -1, 'not when everyone is fine');
});

// Rules against lone knock-outs (v67), each a 0/1 switch of the difficulty table, here switched on or off for blue (opts.tune).
// Every other Pokémon is knocked out; the enemies placed are made visible (no fog over them, out of the grass).
function lone(on, o) {
  const off = {}; Object.keys(o).forEach(function (k) { off[k] = 0; }); // the rule switched on, or off, for blue only
  const { G, S } = rift(5, { tune: [on ? o : off, null] }); S.intro = 0; S.t = 3600;
  const u = S.mons.find(function (m) { return m.team === 0; }), reds = S.mons.filter(function (m) { return m.team === 1; });
  S.mons.forEach(function (m) { if (m !== u) { m.dead = true; m.respawn = 1e9; } });
  const show = function (m, x, y, hpK) { m.dead = false; m.respawn = 0; m.x = x; m.y = y; m.vis = [1, 1]; m.brush = -1; m.seenT = 0; if (hpK !== undefined) m.hp = Math.round(m.mhp * hpK); return m; };
  const think = function () { u.ai.think = 0; return G.get('aiInput0')(S, u); };
  return { G: G, S: S, u: u, reds: reds, show: show, think: think, MAP: G.get('MAP') };
}

test('v67 padSafe: no jump to a landing spot with more enemies in sight than its side', function () {
  const at = function (on, n) { const X = lone(on, { padSafe: 1 }), P = X.MAP.pads.find(function (p) { return p.team === 0; });
    X.u.x = P.x + 60; X.u.y = P.y; X.u.padT = 0;
    for (let i = 0; i < n; i++) X.show(X.reds[i], P.tx + 120 * i, P.ty + 60);
    return X.G.get('padFor')(X.S, X.u, P.tx + 2 * (P.tx - P.x), P.ty + 2 * (P.ty - P.y)); };
  assert.ok(at(false, 2), 'without the rule it jumps');
  assert.strictEqual(at(true, 2), null, 'with it, not into two');
  assert.ok(at(true, 1), 'one enemy there is no reason not to');
});

test('v67 callSafe: a gank call is not walked into more enemies than its side brings', function () {
  const go = function (on, n) { const X = lone(on, { callSafe: 1 }), cx = X.MAP.W / 2, cy = X.MAP.H / 2;
    X.u.x = cx - 1000; X.u.y = cy; for (let i = 0; i < n; i++) X.show(X.reds[i], cx + 150 * i, cy);
    X.u.ai.call = { k: 'gank', id: X.reds[0].id }; X.think(); return X.u.ai.why; };
  assert.strictEqual(go(false, 2), 'gank'); assert.notStrictEqual(go(true, 2), 'gank'); assert.strictEqual(go(true, 1), 'gank');
});

test('v69 band: a CPU team ahead in levels thinks, aims and dodges worse, one behind better; never the player\'s team', function () {
  const at = function (lead, you) { const X = lone(true, { band: 1 }), S = X.S, u = X.u; if (you) S.human = u;
    S.mons.forEach(function (m) { m.lvl = m.team === 0 ? 5 + Math.max(0, lead) : 5 - Math.min(0, lead); });
    X.think(); return { b: X.G.get('bandOf')(S, u), d: X.G.get('dodgeOf')(S, u), t: u.ai.think, red: X.G.get('bandOf')(S, X.reds[0]) }; };
  const up = at(2), down = at(-2), level = at(0), you = at(-2, true);
  assert.strictEqual(up.b, -1); assert.strictEqual(up.d, 0); assert.ok(up.t >= 21, 'thinks as seldom as Easy: ' + up.t);
  assert.strictEqual(down.b, 1); assert.strictEqual(down.d, 0.7); assert.ok(down.t <= 12, 'thinks more often: ' + down.t);
  assert.strictEqual(level.b, 0); assert.strictEqual(level.d, 0.15); // Normal's own (0.3 until v115)
  assert.strictEqual(you.b, 0, 'the player\'s own team is never changed');
  assert.strictEqual(up.red, 2, 'the other side, behind, at its table\'s band');
  const X = lone(true, { band: 1, simple: true }); X.S.mons.forEach(function (m) { m.lvl = m.team === 0 ? 5 : 7; });
  assert.strictEqual(X.G.get('bandOf')(X.S, X.u), 0, 'Easy behind: not sharper');
  const D = X.G.get('DIFF'); ['easy', 'normal', 'hard'].forEach(function (k) { assert.strictEqual(D[k].band, 2, k); });
});

test('v68: both rules on at every difficulty', function () {
  const { G } = rift(5), D = G.get('DIFF');
  ['easy', 'normal', 'hard'].forEach(function (k) { assert.strictEqual(D[k].padSafe, 1, k); assert.strictEqual(D[k].callSafe, 1, k); });
});

