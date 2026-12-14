// Skirmish's other modes: Survival (waves of wild Pokémon), Duel (1 v 1 in rounds) and King of the hill. Since v118 the
// duel and the hill are played in the Stadium (MAPS.arena), even when a match asks for Skirmish, as main.js does.
'use strict';
const test = require('node:test'), assert = require('node:assert');
const { load } = require('./load');

const lines = function (G, n, from) { return G.BASES.slice(from || 0, (from || 0) + n).map(function (b) { return { base: b.dex }; }); };
const same = function (a, b, m) { assert.deepStrictEqual(JSON.parse(JSON.stringify(a)), b, m); }; // values from the game's own realm
const horde = function (S) { return S.units.filter(function (w) { return w.horde && !w.dead; }); };

test('survival: your team alone with its towers, against waves that grow; beating the tenth wins', function () {
  const G = load(), K = G.MODES.survival, S = G.newMatch({ map: 'skirmish', mode: 'survival', blue: lines(G, 2), red: [], human: -1, minutes: 30, seed: 3 });
  const tick = G.get('horde'), kill = G.get('kill');
  assert.strictEqual(S.mode, 'survival');
  assert.ok(S.structs.length > 0 && S.structs.every(function (s) { return s.team === 0; }), 'only your towers');
  assert.strictEqual(S.camps.length, 0, 'no wild camps'); assert.ok(!S.legendAt, 'no Terrakion');
  assert.ok(S.mons.every(function (m) { return m.lvl === K.lvl && m.coin === K.coin; }), 'the head start');
  while (S.hw < 1) G.step(S, {});
  assert.strictEqual(S.t, K.first, 'the first wave a few seconds in');
  assert.ok(!S.units.some(function (w) { return w.k === 'min' && !w.horde; }), 'no minions');
  const w1 = horde(S); assert.strictEqual(w1.length, Math.round(4 * (0.3 + 0.7 * 2 / 3)));
  assert.ok(w1.every(function (w) { return w.team === 1 && w.x > 3000; }), 'from the far end');
  const hp1 = Math.max.apply(null, w1.map(function (w) { return w.mhp; }));
  w1.forEach(function (w) { kill(S, w, S.mons[0]); }); tick(S);
  assert.strictEqual(S.score[0], 1, 'one wave beaten'); assert.ok(S.hwAt <= S.t + K.gap);
  for (let n = 2; n <= K.waves; n++) {
    S.t = S.hwAt; tick(S); assert.strictEqual(S.hw, n);
    const w = horde(S), boss = w.filter(function (u) { return u.hb; });
    assert.strictEqual(boss.length, G.HORDE.boss[n] ? 1 : 0, 'a boss on wave ' + n);
    if (boss.length) assert.strictEqual(boss[0].M.dex, G.HORDE.boss[n]);
    if (n === 2) assert.ok(Math.max.apply(null, w.map(function (u) { return u.mhp; })) > hp1, 'tougher');
    w.forEach(function (u) { kill(S, u, S.mons[0]); }); tick(S);
    if (n < K.waves) assert.ok(!S.over && S.score[0] === n);
  }
  same(S.over, { win: 0, why: 'waves' });
});

test('survival: a wave not beaten in time does not hold back the next, and losing the core ends it', function () {
  const G = load(), K = G.MODES.survival, S = G.newMatch({ map: 'skirmish', mode: 'survival', blue: lines(G, 1), red: [], human: -1, minutes: 30, seed: 4 });
  const tick = G.get('horde');
  S.t = S.hwAt; tick(S); const n1 = horde(S).length;
  S.t = S.hwAt - 1; tick(S); assert.strictEqual(S.hw, 1);
  S.t++; tick(S); assert.strictEqual(S.hw, 2, 'the next wave ' + K.maxGap / 60 + ' s on'); assert.ok(horde(S).length > n1, 'on top of the last');
  const core = S.structs.find(function (s) { return s.k === 'core'; }); G.get('kill')(S, core, horde(S)[0]);
  same(S.over, { win: 1, why: 'core' });
});

test('duel: no towers, minions or wild Pokémon; a KO scores and starts a round; three wins it', function () {
  const G = load(), K = G.MODES.duel, S = G.newMatch({ map: 'skirmish', mode: 'duel', blue: lines(G, 1), red: lines(G, 1, 5), human: -1, minutes: 5, seed: 3 });
  const kill = G.get('kill'), a = S.mons[0], b = S.mons[1];
  assert.strictEqual(S.structs.length, 0); assert.strictEqual(S.camps.length, 0);
  assert.ok(S.mons.every(function (m) { return m.lvl === K.lvl && m.coin === K.coin && m.ultOn; }), 'level 9, the Ultimate on');
  assert.ok(Math.abs(a.x - (S.map.W / 2 - K.gap)) < 1 && Math.abs(b.x - (S.map.W / 2 + K.gap)) < 1, 'either side of the middle');
  for (let i = 0; i < 40 * 60; i++) G.step(S, {});
  assert.ok(!S.units.some(function (w) { return w.k === 'min' || w.k === 'wild'; }), 'nothing but the two');
  assert.ok(S.mons.every(function (m) { return m.energy === 0; }), 'no energy');
  const r0 = S.round; S.over = null; S.score = [0, 0]; a.dead = b.dead = false; a.hp = a.mhp; b.hp = b.mhp; S.roundAt = 0;
  kill(S, b, a); same(S.score, [1, 0]); assert.ok(S.roundAt > S.t && !S.over);
  a.hp = 1; a.x = 100; while (S.roundAt) G.step(S, {});
  assert.strictEqual(S.round, r0 + 1); assert.ok(!b.dead && b.hp === b.mhp && a.hp === a.mhp, 'both back at full health');
  assert.ok(Math.abs(a.x - (S.map.W / 2 - K.gap)) < 1, 'on their spots'); assert.ok(S.intro > 0, 'a countdown');
  kill(S, a, b); same(S.score, [1, 1]);
  while (S.roundAt) G.step(S, {});
  kill(S, b, a); while (S.roundAt) G.step(S, {}); kill(S, b, a);
  same(S.over, { win: 0, why: 'kos' });
});

test('hill: a point a second to the only team on the ring; first to 100; in the Stadium, with nothing else on the field', function () {
  const G = load(), K = G.MODES.hill, S = G.newMatch({ map: 'skirmish', mode: 'hill', blue: lines(G, 2), red: lines(G, 2, 5), human: -1, minutes: 10, seed: 3 });
  const tick = G.get('hillTick'), h = S.hill;
  assert.strictEqual(S.map.id, 'arena'); assert.strictEqual(h.x, 1000); assert.strictEqual(h.y, 620); assert.strictEqual(h.r, K.r);
  assert.strictEqual(S.camps.length, 0, 'no wild Pokémon'); assert.strictEqual(S.structs.length, 0, 'no towers'); assert.ok(!S.legendAt, 'no Terrakion');
  S.intro = 0; S.t = 600; const away = function (m) { m.x = S.map.bases[m.team].x; m.y = S.map.bases[m.team].y; };
  S.mons.forEach(away); tick(S); same(S.score, [0, 0]); assert.strictEqual(h.own, -1);
  S.mons[0].x = h.x; S.mons[0].y = h.y; tick(S); same(S.score, [1, 0]); assert.strictEqual(h.own, 0);
  S.t += 30; tick(S); same(S.score, [1, 0], 'once a second');
  S.t += 30; S.mons[2].x = h.x + 40; S.mons[2].y = h.y; tick(S); same(S.score, [1, 0], 'contested'); assert.strictEqual(h.own, 2);
  S.t += 60; away(S.mons[0]); tick(S); same(S.score, [1, 1]);
  S.score[1] = K.win - 1; S.t += 60; tick(S); same(S.over, { win: 1, why: 'hill' });
});

test('modes: CPUs play them (the horde fought, a duel won by KOs, the hill held)', function () {
  const G = load();
  let S = G.newMatch({ map: 'skirmish', mode: 'survival', blue: lines(G, 3), red: [], human: -1, minutes: 30, seed: 5 });
  while (!S.over && S.t < 4 * 3600) G.step(S, {});
  assert.ok(S.score[0] >= 3, 'three waves beaten in four minutes: ' + S.score[0]);
  S = G.newMatch({ map: 'skirmish', mode: 'duel', blue: lines(G, 1, 2), red: lines(G, 1, 7), human: -1, minutes: 5, seed: 5 });
  while (!S.over) G.step(S, {});
  assert.ok(S.score[0] + S.score[1] >= 2, 'KOs: ' + S.score);
  S = G.newMatch({ map: 'skirmish', mode: 'hill', blue: lines(G, 3), red: lines(G, 3, 6), human: -1, minutes: 8, seed: 5 });
  while (!S.over) G.step(S, {});
  assert.ok(S.score[0] + S.score[1] >= 60, 'hill points: ' + S.score);
  assert.ok(S.mons.every(function (m) { return m.energy === 0; }), 'no energy');
});

test('duel: the countdown waits at READY while the player has the shop open (up to 20 s a round), clock stopped', function () {
  const G = load(), mk = function () { return G.newMatch({ map: 'skirmish', mode: 'duel', blue: lines(G, 1), red: lines(G, 1, 5), human: 0, minutes: 5, seed: 3 }); };
  let S = mk(); const end = S.end, H = S.human, canShop = G.get('canShop'), it = G.get('ITEMS')[0].k, c0 = H.coin;
  while (S.intro > 60) G.step(S, {});
  for (let i = 0; i < 600; i++) G.step(S, { human: { shop: true } });
  assert.strictEqual(S.intro, 60, 'held at READY'); assert.strictEqual(S.end, end + 600, 'the clock stopped');
  assert.ok(canShop(H, S), 'anywhere while it holds');
  G.step(S, { human: { shop: true, buy: it } }); assert.ok(H.coin < c0 && H.items.some(function (x) { return x.k === it; }), 'and buying works');
  while (S.intro > 0) G.step(S, {}); assert.ok(!canShop(H, S) || H.dead, 'the round under way: back to the usual rule');
  S = mk(); while (S.intro > 60) G.step(S, {});
  for (let i = 0; i < 1500 && S.intro > 0; i++) G.step(S, { human: { shop: true } });
  assert.strictEqual(S.intro, 0, 'twenty seconds at most'); assert.strictEqual(S.end, end + 1200);
});

test('v118: Duel and the hill are played in the Stadium whatever map is asked for; the other modes keep theirs', function () {
  const G = load(), mk = function (o) { return G.newMatch(Object.assign({ blue: lines(G, 1), red: lines(G, 1, 5), human: -1, minutes: 5, seed: 3 }, o)); };
  ['duel', 'hill'].forEach(function (mode) { [undefined, 'skirmish', 'arena'].forEach(function (map) { const S = mk({ mode: mode, map: map }); assert.strictEqual(S.map.id, 'arena', mode + ' asking for ' + map); assert.strictEqual(S.mode, mode); assert.strictEqual(S.rules, 'skirmish'); }); });
  assert.strictEqual(mk({ mode: 'duel', map: 'skirmish', arena: false }).map.id, 'skirmish', 'a tool can keep the map it asked for');
  assert.strictEqual(mk({ mode: 'survival', map: 'skirmish' }).map.id, 'skirmish');
  assert.strictEqual(mk({ map: 'skirmish' }).map.id, 'skirmish'); assert.strictEqual(mk({ map: 'skirmish', brawl: true }).map.id, 'skirmish');
  assert.strictEqual(mk({ map: 'arena' }).map.id, 'skirmish', 'the Stadium is for the duel and the hill alone');
  const R = mk({ map: 'rift', mode: 'hill' }); assert.strictEqual(R.map.id, 'rift'); assert.strictEqual(R.mode, '', 'the Rift has no modes');
  // a duel's spots either side of the middle of the field
  const D = mk({ mode: 'duel', map: 'skirmish' }), a = D.mons[0], b = D.mons[1];
  assert.deepStrictEqual([a.x, a.y, b.x, b.y], [1000 - G.MODES.duel.gap, 620, 1000 + G.MODES.duel.gap, 620]);
});

test('v118: arena hill played out by CPUs: no towers, minions or camps ever; everyone back at their yard; coins to shop with', function () {
  const G = load(), S = G.newMatch({ map: 'skirmish', mode: 'hill', blue: lines(G, 3), red: lines(G, 3, 6), human: -1, minutes: 8, seed: 5 }), blocked = G.get('blockedAt'), inBase = G.get('inBase');
  let spawns = 0, home = 0;
  while (!S.over) { G.step(S, {});
    S.ev.forEach(function (e) { if (e.t === 'spawn') { spawns++; const u = S.mons.find(function (m) { return m.id === e.id; }); if (inBase(u, u.team)) home++; } }); S.ev.length = 0;
    if (S.t % 60 === 0) { assert.ok(!S.units.some(function (w) { return w.k !== 'mon'; }), 'only Pokémon at ' + S.t); S.mons.forEach(function (m) { assert.ok(m.dead || !blocked(S.map, m.x, m.y), m.M.name + ' in the stands'); }); } }
  assert.ok(S.over.why === 'hill' || S.over.why === 'time', S.over.why); assert.ok(S.score[0] + S.score[1] >= 60, 'hill points: ' + S.score);
  assert.ok(spawns > 0 && home === spawns, 'back at their own yard: ' + home + ' of ' + spawns);
  assert.ok(S.mons.some(function (m) { return m.items.length > 0; }), 'items bought');
});
