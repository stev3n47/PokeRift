// Whole CPU matches, and the rules of the economy and the shop.
'use strict';
const test = require('node:test'), assert = require('node:assert');
const { load } = require('./load');
const { play } = require('./smoke');

[1, 3].forEach(function (size) {
  test('skirmish ' + size + 'v' + size + ': a CPU match ends cleanly', function () {
    const r = play({ map: 'skirmish', size: size, seed: 7 + size, minutes: 5 });
    assert.deepStrictEqual(r.bad, []);
    assert.ok(r.S.over && ['time', 'core'].includes(r.S.over.why));
    assert.ok(r.S.mons.every(function (m) { return m.lvl > 1 && m.earned > 0; }), 'everyone levels and earns');
  });
});

test('shop: buying, raising a tier, the slot limit, selling and where you may shop', function () {
  const G = load(), S = G.newMatch({ blue: [{ base: 1 }], red: [{ base: 4 }], human: 0, minutes: 5, seed: 3 }), H = S.human;
  const buy = G.get('buyItem'), sell = G.get('sellItem'), cost = G.get('itemCost');
  H.coin = 5000;
  const atk = H.atk; assert.ok(buy(S, H, 'band')); assert.ok(H.atk > atk * 1.07 && H.atk < atk * 1.09, 'tier 1 adds 8%');
  assert.ok(buy(S, H, 'band')); assert.strictEqual(H.items[0].l, 2); assert.ok(buy(S, H, 'band')); assert.ok(!buy(S, H, 'band'), 'three tiers at most');
  assert.ok(buy(S, H, 'egg') && buy(S, H, 'claw')); assert.strictEqual(cost(H, 'vest'), 0); assert.ok(!buy(S, H, 'vest'), 'three slots at most');
  const c = H.coin; assert.ok(sell(S, H, 0)); assert.strictEqual(H.coin - c, Math.floor((200 + 400 + 650) / 2), 'selling gives back half');
  assert.ok(Math.abs(H.atk - atk) < 1e-9, 'selling takes the bonus away');
  H.x = S.map.W / 2; assert.ok(!buy(S, H, 'band'), 'only at base'); H.dead = true; assert.ok(buy(S, H, 'band'), 'or while knocked out');
  H.coin = 10; H.dead = false; H.x = S.map.bases[0].x; assert.ok(!buy(S, H, 'vest'), 'not without the coins');
});

test('economy: the team behind on points or coins earns more, the team ahead less', function () {
  const G = load(), S = G.newMatch({ blue: [{ base: 1 }], red: [{ base: 4 }], human: -1, minutes: 5, seed: 3 }), k = G.get('coinK');
  assert.strictEqual(k(S, 0), 1);
  S.score = [0, 100]; assert.ok(k(S, 0) > 1.5 && k(S, 1) < 1);
  S.score = [0, 0]; S.mons[0].earned = 3000; S.mons[1].earned = 1000; assert.ok(k(S, 1) > 1.2 && k(S, 0) < 0.8);
  assert.ok(k(S, 1) <= 1.6 && k(S, 0) >= 0.7, 'within bounds');
});

test('knocked out: cooldowns keep running, a level up does not heal, and a basic attack never hits an ally', function () {
  const G = load(), S = G.newMatch({ blue: [{ base: 1 }, { base: 7 }], red: [{ base: 4 }], human: -1, minutes: 5, seed: 3 }), u = S.mons[0], ally = S.mons[1];
  S.intro = 0; u.dead = true; u.hp = 0; u.respawn = 600; u.cds[0] = 100;
  for (let i = 0; i < 60; i++) { S.t++; G.get('stepMon')(S, u, {}); }
  assert.strictEqual(u.cds[0], 40, 'a second off the cooldown');
  G.get('levelUp')(S, u); assert.strictEqual(u.hp, 0, 'still at 0 HP');
  u.dead = false; u.hp = u.mhp; u.basicCd = 0; ally.x = u.x + 20; ally.y = u.y; const h = ally.hp;
  G.get('basicAttack')(S, u, ally, 'pick'); assert.strictEqual(ally.hp, h);
});

test('a match length that is not a number plays ten minutes', function () {
  const G = load(), S = G.newMatch({ blue: [{ base: 1 }], red: [{ base: 4 }], human: -1, minutes: 'x', seed: 3 }), T = G.newMatch({ blue: [{ base: 1 }], red: [{ base: 4 }], human: -1, minutes: 10, seed: 3 });
  assert.strictEqual(S.end, T.end);
});
