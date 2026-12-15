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
  S.score = [0, 30]; assert.ok(Math.abs(k(S, 0) - 1.1) < 1e-9 && Math.abs(k(S, 1) - 0.9) < 1e-9, '30 points behind: 10% more (v115: a points gap counts half what it did)');
  S.score = [0, 100]; assert.ok(k(S, 0) > 1.25 && k(S, 1) < 1);
  S.score = [0, 0]; S.mons[0].earned = 3000; S.mons[1].earned = 1000; assert.ok(k(S, 1) > 1.25 && k(S, 0) < 0.9);
  assert.ok(k(S, 1) <= 1.3 && k(S, 0) >= 0.85, 'within bounds: 30% more, 15% less at most (v115; it was 60% and 30%)');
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

test('items: Scope Lens crits, Life Orb and Expert Belt add damage, Power Herb shortens cooldowns, Eviolite until evolved', function () {
  const G = load(), S = G.newMatch({ blue: [{ base: 4 }], red: [{ base: 1 }], human: -1, minutes: 5, seed: 3 }), a = S.mons[0], b = S.mons[1], hurt = G.get('hurt');
  S.intro = 0; b.x = a.x + 40; b.y = a.y;
  const mean = function (o) { let d = 0; for (let i = 0; i < 200; i++) { const h = b.hp; b.shield = 0; hurt(S, a, b, Object.assign({ t: 9, pow: 60, sp: true }, o)); d += h - b.hp; b.hp = h; } return d / 200; };
  const base = mean({ kind: 'move' }), baseB = mean({ kind: 'basic' });
  a.items = [{ k: 'scope', l: 3 }]; const sc = mean({ kind: 'basic' }); assert.ok(sc > baseB * 1.08 && sc < baseB * 1.18, 'Scope Lens: about 12% more on average (' + (sc / baseB).toFixed(3) + ')');
  a.items = [{ k: 'orb', l: 3 }]; assert.ok(mean({ kind: 'move' }) > base * 1.17, 'Life Orb: moves'); assert.ok(Math.abs(mean({ kind: 'basic' }) / baseB - 1.22) < 0.05, 'and basic attacks (v115)');
  const bt = G.get('IBY').belt.t[2], se = G.get('BELT_SE'); // v117: every move, three times as much when super effective
  a.items = [{ k: 'belt', l: 3 }]; assert.ok(Math.abs(mean({ kind: 'move' }) / base - (1 + bt * se)) < 0.06, 'Expert Belt: Fire on Grass is super effective');
  a.items = [{ k: 'belt', l: 3 }]; const nb = mean({ kind: 'move', t: 10 }), nbB = mean({ kind: 'basic', t: -1 }); a.items = []; assert.ok(Math.abs(nb / mean({ kind: 'move', t: 10 }) - (1 + bt)) < 0.06, 'less when it is not');
  assert.ok(Math.abs(nbB / mean({ kind: 'basic', t: -1 }) - 1) < 0.06, 'nothing on a basic attack, which has no type');
  // Life Orb's cost and Power Herb
  // (v121: by tier, 1.4%, 2.2% and 3%; 3% at every tier until then)
  a.items = [{ k: 'orb', l: 1 }, { k: 'herb', l: 3 }]; a.cds[0] = 0; a.hp = a.mhp; const cd = a.mv[0].q.cd;
  G.get('startCast')(S, a, 0, null); assert.ok(Math.abs(a.hp - a.mhp * (1 - 0.014)) < 1, 'pays 1.4% HP at tier 1'); assert.strictEqual(a.cds[0], Math.round(cd * (a.mv[0].plus ? 0.85 : 1) * 0.84));
  // Eviolite: only while it can still evolve
  a.cast = null; a.items = []; G.get('restat')(a); const def = a.def; a.items = [{ k: 'evio', l: 1 }]; G.get('restat')(a); assert.ok(Math.abs(a.def / def - 1.2) < 1e-9);
  a.pi = a.path.length - 1; a.M = G.get('BYDEX')[a.path[a.pi][0]]; G.get('restat')(a); const d2 = a.def; a.items = []; G.get('restat')(a); assert.strictEqual(d2, a.def, 'fully evolved: no bonus');
});

test('items: Focus Sash, Eject Button, Covert Cloak, Soothe Bell, and the Lucky Egg sells back in full at the top level', function () {
  const G = load(), S = G.newMatch({ blue: [{ base: 4 }, { base: 7 }], red: [{ base: 1 }], human: -1, minutes: 5, seed: 3 }), a = S.mons[2], b = S.mons[0], hurt = G.get('hurt');
  S.intro = 0; b.items = [{ k: 'sash', l: 1 }]; b.hp = 50;
  hurt(S, a, b, { flat: 500, kind: 'move' }); assert.strictEqual(b.hp, Math.round(b.mhp * 0.25), 'left at a quarter of its HP (v121; 1 HP until then)'); assert.ok(!b.dead);
  hurt(S, a, b, { flat: 500, kind: 'move' }); assert.ok(b.dead, 'once per 120 s');
  const c = S.mons[1]; c.items = [{ k: 'eject', l: 3 }]; c.hp = c.mhp * 0.35; c.haste = 0;
  hurt(S, a, c, { flat: Math.ceil(c.mhp * 0.1), kind: 'move' }); assert.strictEqual(c.haste, 150, '2.5 s of speed'); c.haste = 0; c.hp = c.mhp * 0.35;
  hurt(S, a, c, { flat: Math.ceil(c.mhp * 0.1), kind: 'move' }); assert.strictEqual(c.haste, 0, '40 s cooldown');
  c.items = [{ k: 'cloak', l: 3 }]; G.get('clearSts')(c); G.get('applyStatus')(S, c, 4); assert.strictEqual(c.sts[4], Math.round(G.get('STAT')[4].t * (1 - 0.8)), 'tier 3: 80% shorter (v121; 50% until then)');
  // Soothe Bell: a heal goes further
  G.get('clearSts')(c); c.mv[0] = Object.assign({}, c.mv[0], { k: 'heal', p: 0, q: { wind: 1, cd: 60, range: 9999 } }); c.cds[0] = 0; c.items = [];
  const heal = function () { c.hp = 1; c.cast = null; c.cds[0] = 0; G.get('startCast')(S, c, 0, null); G.get('fire')(S, c, c.cast); c.cast = null; return c.hp - 1; };
  const h0 = heal(); c.items = [{ k: 'soothe', l: 3 }]; assert.ok(Math.abs(heal() / h0 - 1.26) < 0.02);
  // the Lucky Egg
  const sell = G.get('sellItem'); c.items = [{ k: 'egg', l: 2 }]; c.lvl = G.get('MAXLV'); c.dead = true; const k0 = c.coin; sell(S, c, 0); assert.strictEqual(c.coin - k0, 600, 'in full at the top level');
  c.items = [{ k: 'egg', l: 2 }]; c.lvl = 5; const k1 = c.coin; sell(S, c, 0); assert.strictEqual(c.coin - k1, 300, 'half before it');
});

test('balance: ranged basic attacks use Attack when it is the higher stat, and every line is in its final form by level 9', function () {
  const G = load(), CLS = G.get('CLS');
  const base = G.BASES.find(function (b) { const p = G.linePaths(b.dex)[0], st = G.BYDEX[b.dex].st; return CLS[G.classOf(p)].range > 100 && st[1] > st[3] + 25; });
  const S = G.newMatch({ blue: [{ base: base.dex }], red: [{ base: 1 }], human: -1, minutes: 5, seed: 3 }), a = S.mons[0], b = S.mons[1];
  S.intro = 0; assert.ok(a.atk > a.spa && a.range > 100, base.name + ' is a ranged physical attacker');
  b.x = a.x + 120; b.y = a.y; b.sdf = 1e6; const h = b.hp;
  assert.ok(G.get('basicAttack')(S, a, b, 'pick'));
  for (let i = 0; i < 40 && b.hp === h; i++) G.get('stepProj')(S);
  assert.ok(h - b.hp > 5, 'it hits with Attack against Defense (Sp. Def does not matter)');
  G.BASES.forEach(function (bs) { G.linePaths(bs.dex).forEach(function (p) { p.forEach(function (e) { assert.ok(e[1] <= 9, bs.name + ' evolves by level 9'); }); }); });
  assert.strictEqual(JSON.stringify(G.linePaths(147)[0]), '[[147,1],[148,7],[149,9]]');
});

test('pace: out of base fast after a respawn until a hit, the base heals quickly, catch-up XP, and Rift respawns follow the coin lead', function () {
  const G = load(), S = G.newMatch({ blue: [{ base: 4 }], red: [{ base: 1 }], human: 0, minutes: 10, seed: 3 }), a = S.mons[0], b = S.mons[1], idle = G.get('idleInp');
  S.intro = 0; S.nextWave = 1e9; b.x = S.map.bases[1].x; b.y = S.map.bases[1].y;
  a.dead = true; a.hp = 0; a.respawn = 1; G.step(S, {}); assert.ok(!a.dead && a.hg > S.t, 'respawned with the speed');
  const walk = function () { a.x = S.map.bases[0].x + 1100; a.y = S.map.bases[0].y; const x0 = a.x; G.step(S, { human: Object.assign(idle(), { mx: 1 }) }); return (a.x - x0) / a.spd; };
  assert.ok(Math.abs(walk() - 1.5) < 0.02, '50% faster');
  G.get('hurt')(S, b, a, { flat: 1, kind: 'move' }); assert.ok(Math.abs(walk() - 1) < 0.02, 'a hit ends it');
  a.x = S.map.bases[0].x; a.y = S.map.bases[0].y; a.hp = 1; for (let i = 0; i < 60; i++) G.step(S, {});
  assert.ok(a.hp / a.mhp > 0.2 && a.hp / a.mhp < 0.3, 'about a quarter of max HP a second at base');
  const up = G.get('xpCatchUp'); assert.strictEqual(up(S, a), 1); b.lvl = 2; assert.strictEqual(up(S, a), 1, 'one level behind: nothing'); b.lvl = 3; assert.ok(Math.abs(up(S, a) - 1.1) < 1e-9); b.lvl = 6; assert.strictEqual(up(S, a), 1.2); assert.strictEqual(up(S, b), 1, 'none for the team ahead');
  // the Rift: 15% sooner back for the team 3000 coins behind, 15% later for the team ahead
  const R = G.newMatch({ blue: [{ base: 4 }], red: [{ base: 1 }], human: -1, minutes: 15, seed: 3, map: 'rift' }), u = R.mons[0], kill = G.get('kill');
  const wait = function (lead) { R.mons[1].earned = 5000; u.earned = 5000 + lead; u.dead = false; u.hp = u.mhp; kill(R, u, null); return u.respawn; };
  const even = wait(0); assert.ok(Math.abs(wait(3000) / even - 1.15) < 0.01); assert.ok(Math.abs(wait(-3000) / even - 0.85) < 0.01);
});

test('battle items: each does what it says, then recharges; a chosen one is carried, or the one for the class', function () {
  const G = load(), S = G.newMatch({ blue: [{ base: 4, bi: 'potion' }], red: [{ base: 1, bi: 'nonsense' }], human: 0, minutes: 5, seed: 3 }), H = S.human, R = S.mons[1];
  const use = G.useItem, B = G.BITEMS, idle = G.get('idleInp');
  assert.strictEqual(H.bi, 'potion'); assert.strictEqual(R.bi, G.BI_CLS[R.cls], 'an unknown item falls back to the class one');
  H.hp = H.mhp * 0.5; assert.ok(use(S, H, idle())); assert.ok(Math.abs(H.hp - H.mhp * 0.7) < 1, 'Potion heals 20%');
  assert.strictEqual(H.biCd, B.potion.cd * 60); assert.ok(!use(S, H, idle()), 'not again until it recharges');
  const fresh = function (k) { H.bi = k; H.biCd = 0; return use(S, H, idle()); };
  assert.ok(fresh('xspeed') && H.haste >= 240); assert.ok(fresh('xattack') && H.power >= 300);
  H.shield = 0; assert.ok(fresh('xdefense') && Math.abs(H.shield - H.mhp * 0.16) < 1e-6 && H.shieldT >= 180);
  H.sts[2] = 200; H.sts[5] = 200; H.cutT = S.t + 200; assert.ok(fresh('fullheal')); assert.ok(!G.get('anySt')(H) && H.cutT === 0); assert.ok(H.ccImm >= 120, 'and no stun for 2 s');
  // Air Balloon: a hop the way the stick points, about 220
  S.intro = 0; H.x = S.map.W / 2; const x0 = H.x, y0 = H.y, inp = idle(); inp.mx = 1;
  H.bi = 'balloon'; H.biCd = 0; H.cast = { t: 5 }; assert.ok(!use(S, H, inp), 'not while casting'); H.cast = null;
  assert.ok(use(S, H, inp)); for (let i = 0; i < 12; i++) G.get('stepMon')(S, H, idle());
  assert.ok(Math.abs(H.x - x0 - 220) < 2 && Math.abs(H.y - y0) < 2, 'hopped ' + (H.x - x0));
  H.dead = true; H.biCd = 0; assert.ok(!use(S, H, idle()), 'not while knocked out');
});

test('battle items: CPUs use theirs on Normal and Hard, and leave them alone on Easy', function () {
  const G = load(), pick = require('./load').picker(5), count = function (diff) {
    const blue = [], red = []; for (let i = 0; i < 3; i++) { blue.push(pick(G)); red.push(pick(G)); }
    const S = G.newMatch({ blue: blue, red: red, human: -1, minutes: 4, diff: diff, seed: 11 }); let n = 0;
    while (!S.over) { G.step(S, {}); for (let i = 0; i < S.ev.length; i++) if (S.ev[i].t === 'item') n++; S.ev.length = 0; }
    return n; };
  assert.strictEqual(count('easy'), 0); assert.ok(count('normal') > 3); assert.ok(count('hard') > 3);
});

test('brawl: a head start for everyone, quicker comebacks, and nothing changes outside it', function () {
  const G = load(), blue = [{ base: 4 }, { base: 1 }, { base: 7 }], red = [{ base: 25 }, { base: 133 }, { base: 92 }];
  const mk = function (o) { return G.newMatch(Object.assign({ blue: blue, red: red, human: 0, minutes: 6, seed: 5 }, o)); };
  const S = mk({ brawl: true, mut: 'swift' }), N = mk({});
  assert.ok(S.brawl && S.mut === 'swift');
  assert.ok(S.mons.every(function (m) { return m.lvl === G.BRAWL.lvl && m.coin === G.BRAWL.coin && m.hp === m.mhp && m.mv[1]; }), 'level 3, ₽450 and both moves');
  assert.strictEqual(S.ev.length, 0, 'no level-up fanfare before the match');
  assert.ok(Math.abs(S.respK - N.respK * G.BRAWL.resp) < 1e-9, 'back 40% sooner');
  assert.ok(!N.brawl && N.mut === '' && N.mons.every(function (m) { return m.lvl === 1 && m.coin === 0; }));
  assert.strictEqual(JSON.stringify(N.mk), JSON.stringify({ spd: 1, cd: 1, coin: 1, ult: 1, dmg: 1 }), 'no twist outside a Brawl');
  assert.strictEqual(mk({ brawl: true, mut: 'nonsense' }).mut, '', 'an unknown twist is none');
  const RF = mk({ map: 'rift', brawl: true, mut: 'swift' }); assert.ok(!RF.brawl && RF.mk.spd === 1, 'and the Rift has no Brawl');
});

test('brawl: each twist does what it says', function () {
  const G = load(), blue = [{ base: 4 }, { base: 1 }, { base: 7 }], red = [{ base: 25 }, { base: 133 }, { base: 92 }];
  const mk = function (mut) { const S = G.newMatch({ blue: blue, red: red, human: 0, minutes: 6, seed: 5, brawl: !!mut, mut: mut }); S.intro = 0; return S; };
  // Swift: the same walk goes 20% further
  const walk = function (S) { const H = S.human; H.x = S.map.W / 2; H.y = S.map.H / 2; H.hg = 0; const x0 = H.x; for (let i = 0; i < 30; i++) G.step(S, { human: Object.assign(G.get('idleInp')(), { mx: 1 }) }); return H.x - x0; };
  const a = walk(mk('rapid')), b = walk(mk('swift')); // both Brawls, so the same levels
  assert.ok(a > 20 && Math.abs(b / a - 1.2) < 0.02, 'swift ' + a + ' ' + b);
  // Payday: twice the coins; Ultimate rush: twice the charge
  const coin = function (S) { const H = S.human, c = H.coin; G.get('gainCoin')(S, H, 100); return H.coin - c; };
  assert.strictEqual(coin(mk('payday')), 2 * coin(mk('swift')));
  const ult = function (S) { const H = S.human; H.ultOn = true; H.ult = 0; G.get('hurt')(S, H, S.mons[3], { flat: 200, kind: 'move' }); return H.ult; };
  assert.ok(ult(mk('swift')) > 0 && Math.abs(ult(mk('rush')) - 2 * ult(mk('swift'))) < 1e-9);
  // Glass cannons: Pokémon hit 25% harder
  const hit = function (S) { const R = S.mons[3]; R.hp = R.mhp; G.get('hurt')(S, S.human, R, { pow: 60, t: -1, kind: 'move' }); return R.mhp - R.hp; };
  const h0 = hit(mk('swift')), h1 = hit(mk('glass')); assert.ok(Math.abs(h1 / h0 - 1.25) < 0.03, 'glass ' + h0 + ' ' + h1);
  // Rapid fire: moves recharge 30% sooner
  assert.strictEqual(mk('rapid').mk.cd, 0.7);
});

test('brawl: a CPU match plays to the end', function () {
  const r = play({ map: 'skirmish', size: 3, seed: 21, minutes: 6, brawl: true, mut: 'glass' });
  assert.deepStrictEqual(r.bad, []);
  assert.ok(r.S.over && ['time', 'core'].includes(r.S.over.why));
  assert.ok(r.S.mons.every(function (m) { return m.lvl > 3 && m.items.length > 0; }), 'everyone levels and buys');
});

test('held items: each line can use all but a few, and one that can do nothing says why', function () {
  const G = load(), get = G.get, BYDEX = get('BYDEX'), ITEMS = get('ITEMS'), MOVES = get('MOVES'), noUse = get('itemNoUse'), makeKit = get('makeKit'), linePaths = get('linePaths');
  let lines = 0, single = null, onlySp = null;
  get('BASES').forEach(function (m) { linePaths(m.dex).forEach(function (path) {
    lines++; const kit = makeKit(path), none = ITEMS.filter(function (it) { return noUse(path, kit, it.k); }).map(function (it) { return it.k; });
    assert.ok(none.length <= 3, path[0][0] + ': ' + none.join(','));
    assert.ok(!(none.includes('band') && none.includes('glasses')), path[0][0] + ' can use one damage item');
    none.forEach(function (k) { assert.ok(/^its? /.test(noUse(path, kit, k)), k + ' says why'); });
    if (path.length === 1 && !single) single = [path, kit];
    if (none.includes('band') && !onlySp) onlySp = [path, kit];
  }); });
  assert.ok(lines > 400);
  assert.strictEqual(noUse(single[0], single[1], 'evio'), 'it doesn\'t evolve');
  // Muscle Band does nothing when every damaging move and every stage's basic attack use Sp. Atk
  const P = onlySp[0], K = onlySp[1];
  assert.ok([K.a, K.b].concat(K.opts[0], K.opts[1]).map(function (i) { return MOVES[i]; }).concat([K.ult]).every(function (x) { return !(x.p > 0) || x.sp; }));
  assert.ok(P.every(function (e) { return BYDEX[e[0]].st[3] > BYDEX[e[0]].st[1]; }));
  // in a match: Eviolite once fully evolved, Lucky Egg at the top level
  const two = get('BASES').map(function (m) { return linePaths(m.dex)[0]; }).find(function (p) { return p.length > 1; }), k2 = makeKit(two);
  assert.strictEqual(noUse(two, k2, 'evio', { path: two, pi: 0, lvl: 1 }), '');
  assert.strictEqual(noUse(two, k2, 'evio', { path: two, pi: two.length - 1, lvl: 9 }), 'it is fully evolved');
  assert.strictEqual(noUse(two, k2, 'egg', { path: two, pi: 0, lvl: get('MAXLV') }), 'it is at the top level');
  assert.strictEqual(noUse(two, k2, 'egg', { path: two, pi: 0, lvl: 2 }), '');
});

// Balance and progression fixes from the v113 audit (v115). Their CPU rules are tested in tests/cpu.test.js.
test('rules (v115): a line\'s stats are scaled by a total that counts Speed half and its other attack stat a quarter', function () {
  const G = load(), sn = G.get('statNorm');
  assert.strictEqual(sn({ st: [80, 100, 80, 50, 80, 100] }), sn({ st: [80, 100, 80, 50, 130, 0] }), 'Speed counts half');
  assert.strictEqual(sn({ st: [80, 100, 80, 40, 80, 60] }), sn({ st: [80, 100, 80, 0, 90, 60] }), 'the other attack stat a quarter');
  assert.strictEqual(sn({ st: [80, 100, 80, 40, 80, 60] }), sn({ st: [80, 40, 80, 100, 80, 60] }), 'whichever attack stat is the better');
  const fins = G.get('BASES').map(function (b) { const p = G.linePaths(b.dex)[0]; return G.get('BYDEX')[p[p.length - 1][0]]; }), ns = fins.map(sn);
  const mean = ns.reduce(function (a, b) { return a + b; }, 0) / ns.length; assert.ok(Math.abs(mean - 1) < 0.03, 'the average scale stays about 1: ' + mean.toFixed(3));
  const S = G.newMatch({ blue: [{ base: 746 }], red: [{ base: 287 }], human: -1, minutes: 5, seed: 3 });
  assert.ok(S.mons[0].n > 2.4 && S.mons[0].n <= 2.5, 'Wishiwashi\'s Solo Form is no longer cut short: ' + S.mons[0].n.toFixed(2));
  assert.ok(S.mons[1].n >= 0.75 && S.mons[1].n < 0.8, 'nor Slaking: ' + S.mons[1].n.toFixed(2));
});
test('rules (v115): an Ultimate is the line\'s move of its better attack stat, with its power set by its kind', function () {
  const G = load(), UK = G.get('UK'), MOVES = G.get('MOVES'), k = G.makeKit(G.linePaths(129)[0]).ult, mv = MOVES.find(function (m) { return m.n === k.n; });
  assert.strictEqual(k.n, 'Waterfall', 'Gyarados (Attack 125, Sp. Atk 60) no longer takes Hydro Pump'); assert.ok(!k.sp);
  assert.ok(Math.abs(k.p - Math.min(240, Math.max(110, mv.p) * 1.6) * UK[k.k]) < 1e-9, 'power ' + k.p);
  assert.ok(UK.dash > 1 && UK.shot > 1 && UK.beam < 1 && UK.rain < 1, 'a single hit that is easy to dodge pays more than a sure area');
});
test('rules (v115): E. Honda and Zangief are built as Defenders, with the totals of their rows', function () {
  const G = load(['js/data.js', 'js/learn.js', 'js/cross.js', 'js/abilities.js', 'js/maps.js', 'js/game.js']), BYDEX = G.get('BYDEX'), rows = G.get('CROSS_MONS');
  [20102, 20096].forEach(function (d) { const m = BYDEX[d], row = rows.find(function (r) { return r[0] === d; }), sum = function (a) { return a.reduce(function (x, y) { return x + y; }, 0); };
    assert.strictEqual(G.classOf([[d, 1]]), 'Defender', m.name); assert.strictEqual(m.bst, sum(row[3]), m.name + ' keeps its total'); });
});
test('rules (v115): in a duel the bases neither heal nor hurt nor speed you up, and the spots are 120 from the middle', function () {
  const G = load(), stepMon = G.get('stepMon'), idle = G.get('idleInp'), walk = G.get('walkSpeed');
  const S = G.newMatch({ blue: [{ base: 1 }], red: [{ base: 4 }], human: -1, minutes: 5, seed: 7, mode: 'duel' }), a = S.mons[0], b = S.mons[1], B = S.map.bases[0];
  assert.strictEqual(Math.abs(a.x - b.x), 2 * G.get('MODES').duel.gap); assert.strictEqual(G.get('MODES').duel.gap, 120);
  S.intro = 0; a.x = B.x; a.y = B.y; b.x = B.x + 20; b.y = B.y; a.hp = Math.round(a.mhp / 2); const hb = b.hp;
  for (let i = 0; i < 120; i++) { S.t++; a.lastHurt = b.lastHurt = S.t; stepMon(S, a, idle()); stepMon(S, b, idle()); }
  assert.strictEqual(a.hp, Math.round(a.mhp / 2), 'no healing at your base'); assert.strictEqual(b.hp, hb, 'no harm at the other one');
  const K = G.newMatch({ blue: [{ base: 1 }], red: [{ base: 4 }], human: -1, minutes: 5, seed: 7 }), k = K.mons[0], ratio = function (T, u) { const TB = T.map.bases[0]; u.hg = 0; u.x = TB.x; u.y = TB.y; const w = walk(T, u); u.x = T.map.W / 2; return w / walk(T, u); }; // each match's own base (the duel's is the Stadium's, v118)
  assert.ok(Math.abs(ratio(K, k) - 1.4) < 1e-9 && Math.abs(ratio(S, a) - 1) < 1e-9, 'the base\'s speed is Skirmish\'s, not a duel\'s');
});
test('rules (v115): the sim counts the seconds the player was active, for the trainer XP', function () {
  const G = load(), S = G.newMatch({ blue: [{ base: 1 }], red: [{ base: 4 }], human: 0, minutes: 5, seed: 7 }), H = S.human, idle = G.get('idleInp');
  assert.strictEqual(JSON.stringify(H.act), '[0,0]'); assert.ok(!S.mons[1].act, 'only the player\'s');
  S.intro = 0; for (let i = 0; i < 30 * 60; i++) G.step(S, { human: idle() });
  assert.strictEqual(H.act[1], 30); assert.ok(H.act[0] <= 11, 'standing still: only the first 10 s count (' + H.act[0] + ')');
  const a0 = H.act[0]; for (let i = 0; i < 20 * 60; i++) { const inp = idle(); if (i % 300 === 0) inp.mx = 1; G.step(S, { human: inp }); }
  assert.strictEqual(H.act[1], 50); assert.strictEqual(H.act[0] - a0, 20, 'a step every 5 s keeps every second active');
});
test('rules (v115): in Survival a tower hits the horde hard only with one of its team\'s Pokémon out fighting near it', function () {
  const G = load(), K = G.get('MODES').survival, stepTower = G.get('stepTower');
  const S = G.newMatch({ blue: [{ base: 1 }], red: [], human: -1, minutes: 30, mode: 'survival', seed: 4 }); S.intro = 0;
  const tw = S.structs.find(function (s) { return s.team === 0 && s.k === 'tow' && s.o === 0; }), u = S.mons[0];
  const w = G.get('mkUnit')({ k: 'min', team: 1, horde: true, x: tw.x + 100, y: tw.y, hp: 1000, mhp: 1000, ln: 0 }); S.units.push(w);
  const shot = function () { tw.cd = 0; tw.tgt = 0; S.proj.length = 0; stepTower(S, tw); return S.proj[0].flat / w.mhp; };
  u.x = S.map.bases[0].x; u.y = S.map.bases[0].y; assert.ok(Math.abs(shot() - K.tow) < 1e-9, 'its Pokémon idle in base: ' + K.tow);
  u.x = tw.x - K.near + 50; u.y = tw.y; assert.ok(Math.abs(shot() - 0.42) < 1e-9, 'its Pokémon near it: a lane minion\'s share');
  u.dead = true; assert.ok(Math.abs(shot() - K.tow) < 1e-9, 'knocked out: no help');
});
// Fixes from the v113 audit (v114).
test('rules: a save\'s battle item must be a real one, and seed 0 is a seed like any other', function () {
  const G = load(), S = G.newMatch({ blue: [{ base: 1, bi: 'constructor' }], red: [{ base: 4, bi: '__proto__' }], human: -1, minutes: 5, seed: 3 });
  assert.ok(G.get('BITEMS')[S.mons[0].bi] && G.get('hasOwn')(G.get('BITEMS'), S.mons[0].bi), 'an unknown item falls back to the class\'s');
  assert.ok(G.get('hasOwn')(G.get('BITEMS'), S.mons[1].bi));
  const run = function () { const T = G.newMatch({ blue: [{ base: 1 }], red: [{ base: 4 }], human: -1, minutes: 5, seed: 0 }); for (let i = 0; i < 900; i++) G.step(T, {}); return JSON.stringify(T.mons.map(function (m) { return [m.x, m.y, m.hp]; })); };
  const a = run(); G.get('rnd')(); G.get('rnd')(); assert.strictEqual(run(), a, 'seed 0 restarts the random numbers');
});
test('rules: a tower takes the same share of a Power Weight\'s health; a knockout ends boosts; a dead user\'s drain heals nothing', function () {
  const G = load(), hurt = G.get('hurt'), restat = G.get('restat'), kill = G.get('kill');
  const S = G.newMatch({ blue: [{ base: 1 }], red: [{ base: 4 }], human: -1, minutes: 10, seed: 5 });
  const tower = S.structs.find(function (s) { return s.team === 1 && s.k === 'tow'; }), u = S.mons[0], B = S.mons[1];
  u.hp = u.mhp; const share0 = hurt(S, tower, u, { flat: 300, kind: 'tower' }) / u.mhp;
  u.items = [{ k: 'weight', l: 3 }]; restat(u); u.hp = u.mhp; const share1 = hurt(S, tower, u, { flat: 300, kind: 'tower' }) / u.mhp;
  assert.ok(Math.abs(share1 - share0) < 0.01, 'held items don\'t count against towers (' + share0.toFixed(3) + ' v ' + share1.toFixed(3) + ')');
  u.items = []; restat(u); u.power = 300; u.haste = 200; kill(S, u, B);
  assert.strictEqual(u.power, 0); assert.strictEqual(u.haste, 0);
  hurt(S, u, B, { t: 11, sp: true, pow: 80, kind: 'move', mn: 'Giga Drain', drain: 50 });
  assert.ok(u.dead && u.hp === 0, 'still knocked out, with no health');
});
test('rules: the first ending stands; no final stretch where there are no goals; the rubber band never dodges beyond Hard', function () {
  const G = load(), duelKO = G.get('duelKO');
  const D = G.newMatch({ blue: [{ base: 1 }], red: [{ base: 4 }], human: -1, minutes: 5, seed: 7, mode: 'duel' });
  D.score = [2, 2]; duelKO(D, D.mons[1]); assert.strictEqual(JSON.stringify(D.over), '{"win":0,"why":"kos"}');
  duelKO(D, D.mons[0]); assert.strictEqual(JSON.stringify(D.over), '{"win":0,"why":"kos"}', 'a second KO in the same tick doesn\'t flip it'); assert.strictEqual(JSON.stringify(D.score), '[3,2]');
  ['duel', 'hill', 'survival'].forEach(function (mode) {
    const S = G.newMatch({ blue: [{ base: 1 }], red: mode === 'survival' ? [] : [{ base: 4 }], human: -1, minutes: 5, seed: 7, mode: mode });
    S.t = S.end - 2 * 3600 + 1; G.step(S, {}); assert.ok(!S.stretch, mode + ': no "goals are worth double"');
  });
  const R = G.newMatch({ map: 'rift', blue: [1, 4, 7].map(function (b) { return { base: b }; }), red: [25, 133, 152].map(function (b) { return { base: b }; }), human: -1, minutes: 10, seed: 9, diff: 'normal' });
  R.mons.forEach(function (m) { m.lvl = m.team === 0 ? 4 : 9; });
  assert.ok(G.get('dodgeOf')(R, R.mons[0]) <= 0.7 + 1e-9, 'a Normal CPU five levels behind dodges as Hard, not more');
});

test('damage numbers name their unit and say when the player dealt or took them; only the player\'s item is named', function () {
  const G = load(), S = G.newMatch({ blue: [{ base: 1 }, { base: 7 }], red: [{ base: 4 }], human: 0, minutes: 5, seed: 3 }), hurt = G.get('hurt'), useItem = G.get('useItem');
  const H = S.human, ally = S.mons.find(function (m) { return m.team === 0 && m !== H; }), foe = S.mons.find(function (m) { return m.team === 1; });
  const nums = function (src, tgt) { S.ev.length = 0; hurt(S, src, tgt, { t: -1, sp: false, pow: 40, kind: 'basic' }); return S.ev.filter(function (e) { return e.t === 'txt' && e.id === tgt.id; }); };
  let e = nums(H, foe); assert.ok(e.length && e.every(function (x) { return x.me === 1; }), 'the player hitting');
  e = nums(foe, H); assert.ok(e.length && e.every(function (x) { return x.me === 1; }), 'the player hit');
  e = nums(ally, foe); assert.ok(e.length && e.every(function (x) { return x.me === 0; }), 'a fight the player is not in');
  const named = function (u) { S.ev.length = 0; u.bi = 'potion'; u.biCd = 0; u.hp = u.mhp / 2; assert.ok(useItem(S, u, {})); return S.ev.some(function (x) { return x.t === 'txt' && x.s === G.get('BITEMS').potion.n; }); };
  assert.ok(named(H), 'the player\'s own item is named'); assert.ok(!named(ally), 'a CPU\'s is not');
});

// Fixes from the v116 audit (v117).
test('v117: a knocked-out Pokémon\'s last shot still does its type\'s effect to the target, but nothing for itself, and no Moxie', function () {
  const G = load(), ride = G.get('ride'), kill = G.get('kill');
  const S = G.newMatch({ blue: [{ base: 1 }, { base: 714 }, { base: 227 }], red: [{ base: 4 }, { base: 570 }], human: -1, minutes: 5, seed: 3 });
  const bulba = S.mons[0], noibat = S.mons[1], skarm = S.mons[2], foe = S.mons[3], zorua = S.mons[4];
  ride(S, noibat, foe, 100); assert.ok(noibat.haste > 0, 'standing: Noibat\'s hit hastes it'); noibat.haste = 0;
  [bulba, noibat, skarm].forEach(function (u) { kill(S, u, foe); ride(S, u, foe, 100); });
  assert.strictEqual(bulba.hp, 0, 'no drain'); assert.strictEqual(noibat.haste, 0, 'no haste'); assert.strictEqual(skarm.shield || 0, 0, 'no shield');
  const ally = S.mons[1]; ally.dead = false; ally.hp = ally.mhp; kill(S, zorua, foe); kill(S, ally, zorua);
  assert.strictEqual(zorua.power, 0, 'a KO landing after Zorua\'s own: no Moxie');
  zorua.dead = false; zorua.hp = zorua.mhp; ally.dead = false; ally.hp = ally.mhp; kill(S, ally, zorua); assert.ok(zorua.power > 0, 'standing, Moxie as before');
});
test('v117: Survival run out of time is lost, whatever was beaten', function () {
  const G = load(), S = G.newMatch({ blue: [{ base: 1 }], red: [], human: 0, minutes: 30, mode: 'survival', seed: 4 }); S.intro = 0;
  S.hw = 9; S.score[0] = 8; S.hwAt = 1e12; S.t = S.end - 1; G.step(S, { human: G.get('idleInp')() });
  assert.strictEqual(JSON.stringify(S.over), '{"win":1,"why":"time"}');
});
test('v117: a difficulty must be a real one', function () {
  const G = load(), DIFF = G.get('DIFF');
  ['__proto__', 'constructor', 'toString', 'nonsense'].forEach(function (d) {
    const S = G.newMatch({ blue: [{ base: 1 }], red: [{ base: 4 }], human: -1, minutes: 5, seed: 3, diff: d, diffRed: d });
    assert.strictEqual(S.dif[0], DIFF.normal, d); assert.strictEqual(S.dif[1], DIFF.normal, d);
  });
});
test('v117: holding ATTACK, a battle item and Smite count as playing; standing idle still does not', function () {
  const G = load(), idle = G.get('idleInp');
  const S = G.newMatch({ blue: [{ base: 1 }], red: [{ base: 4 }], human: 0, minutes: 5, seed: 7 }), H = S.human, foe = S.mons[1];
  S.intro = 0; foe.ai = null;
  for (let i = 0; i < 30 * 60; i++) { H.x = 1700; H.y = 500; foe.x = 1700 + H.range - 20; foe.y = 500; foe.hp = foe.mhp; const inp = idle(); inp.basic = true; G.step(S, { human: inp }); }
  assert.strictEqual(H.act[1], 30); assert.ok(H.act[0] >= 29, 'held ATTACK, hitting: ' + H.act[0] + ' of 30 s');
  H.inT = -9999; H.bi = 'potion'; H.biCd = 0; H.hp = H.mhp / 2; assert.ok(G.get('useItem')(S, H, idle())); assert.strictEqual(H.inT, S.t, 'a battle item');
  const T = G.newMatch({ blue: [{ base: 1 }], red: [{ base: 4 }], human: 0, minutes: 5, seed: 7 }), I = T.human; T.intro = 0;
  for (let i = 0; i < 30 * 60; i++) G.step(T, { human: idle() });
  assert.ok(I.act[0] <= 11, 'standing idle: only the first 10 s count (' + I.act[0] + ')');
});
test('v117: no KO XP in a duel; a duellist shops anywhere during the countdown; a Speedster carries a Potion there', function () {
  const G = load(), kill = G.get('kill'), buy = G.get('buyItem');
  const D = G.newMatch({ blue: [{ base: 1 }], red: [{ base: 4 }], human: -1, minutes: 5, seed: 7, mode: 'duel' }), a = D.mons[0], b = D.mons[1];
  const xp = a.xp; D.intro = 0; kill(D, b, a); assert.strictEqual(a.xp, xp, 'no XP for the KO'); assert.ok(a.kos === 1);
  b.dead = false; b.hp = b.mhp; D.intro = 30; a.dead = false; a.x = D.map.W / 2; assert.ok(!G.get('inBase')(a, 0));
  assert.ok(buy(D, a, 'band'), 'in the countdown, away from base'); D.intro = 0; assert.ok(!buy(D, a, 'scope'), 'not once the round is on');
  const K = G.newMatch({ blue: [{ base: 1 }], red: [{ base: 4 }], human: -1, minutes: 5, seed: 7 }), k = K.mons[0]; K.intro = 30; k.x = K.map.W / 2;
  assert.ok(!buy(K, k, 'band'), 'Skirmish: base and KO only');
  const spd = G.BASES.find(function (x) { return G.classOf(G.linePaths(x.dex)[0]) === 'Speedster'; });
  const S2 = G.newMatch({ blue: [{ base: spd.dex }], red: [{ base: spd.dex }], human: 0, minutes: 5, seed: 7, mode: 'duel' });
  assert.strictEqual(S2.mons[0].cls, 'Speedster'); assert.strictEqual(S2.mons[0].bi, 'potion', 'the player with no pick'); assert.strictEqual(S2.mons[1].bi, 'potion', 'a CPU');
  const S3 = G.newMatch({ blue: [{ base: spd.dex }], red: [{ base: 4 }], human: 0, minutes: 5, seed: 7 }); assert.strictEqual(S3.mons[0].bi, 'balloon', 'Skirmish: its Air Balloon');
});
test('v117: coins keep the part a payment leaves over, so a cut on the 2 ₽ trickle is a cut', function () {
  const G = load(), gain = G.get('gainCoin');
  const S = G.newMatch({ blue: [{ base: 1 }], red: [{ base: 4 }], human: -1, minutes: 5, seed: 3 }), u = S.mons[0], v = S.mons[1];
  u.earned = 3000; v.earned = 0; const k = G.get('coinK')(S, 0); assert.ok(k < 0.95, 'the team ahead earns less: ' + k);
  const c0 = u.coin; for (let i = 0; i < 100; i++) gain(S, u, 2); const got = u.coin - c0;
  assert.ok(Math.abs(got - 200 * k) < 1.01, '100 payments of 2 at ' + k.toFixed(3) + ': ' + got);
  assert.ok(u.coinF > 0 && u.coinF < 1); const T = load().restore(G.snapshot(S)); assert.strictEqual(T.mons[0].coinF, u.coinF, 'the part over is saved');
});
test('v117: Survival\'s waves 7-9 are `late` times as tough, and Hard\'s last boss is as tough as its `last` says', function () {
  const G = load(), K = G.get('MODES').survival, DIFF = G.get('DIFF'), horde = G.get('horde');
  const wave = function (n, diff) { const S = G.newMatch({ blue: [{ base: 1 }, { base: 4 }], red: [], human: -1, minutes: 30, mode: 'survival', seed: 4, diff: diff });
    S.intro = 0; S.hw = n - 1; S.hwAt = S.t; horde(S); return S.units.filter(function (w) { return w.horde; }); };
  assert.ok(K.late > 1 && DIFF.hard.last < DIFF.hard.wave && DIFF.easy.wave < DIFF.normal.wave);
  const r = wave(7, 'normal')[0].mhp / wave(6, 'normal')[0].mhp; assert.ok(Math.abs(r - 1000 / 900 * K.late) < 0.01, 'wave 7 against wave 6: ' + r.toFixed(3));
  assert.ok(Math.abs(wave(10, 'normal')[0].mhp / wave(9, 'normal')[0].mhp - 1300 / 1200 / K.late) < 0.01, 'wave 10\'s Pokémon as before');
  const boss = function (d) { return wave(10, d).find(function (w) { return w.hb; }).mhp; };
  assert.ok(Math.abs(boss('hard') / boss('normal') - DIFF.hard.last / DIFF.normal.wave) < 0.01, 'Hard\'s last boss');
  assert.ok(Math.abs(wave(5, 'hard').find(function (w) { return w.hb; }).mhp / wave(5, 'normal').find(function (w) { return w.hb; }).mhp - DIFF.hard.wave / DIFF.normal.wave) < 0.01, 'its first as its waves');
});
test('v117: "block" and "miss" name their target and say when the player is in it, as damage numbers do', function () {
  const G = load(), S = G.newMatch({ blue: [{ base: 1 }, { base: 7 }], red: [{ base: 4 }], human: 0, minutes: 5, seed: 3 }), hurt = G.get('hurt');
  const H = S.human, ally = S.mons[1], foe = S.mons[2];
  const said = function (src, tgt) { S.ev.length = 0; tgt.shield = 1e6; hurt(S, src, tgt, { t: -1, sp: false, pow: 40, kind: 'basic' }); tgt.shield = 0; return S.ev.find(function (e) { return e.t === 'txt' && e.s === 'block'; }); };
  let e = said(H, foe); assert.ok(e && e.id === foe.id && e.me === 1, 'the player\'s hit blocked');
  e = said(foe, H); assert.ok(e && e.id === H.id && e.me === 1, 'a hit on the player blocked');
  e = said(ally, foe); assert.ok(e && e.id === foe.id && e.me === 0, 'a fight the player is not in');
});
test('v117: on the hill a Supporter\'s aid heals half as much', function () {
  const G = load(), aid = G.get('aid'), AID = G.get('AID'), sup = G.BASES.find(function (b) { return G.classOf(G.linePaths(b.dex)[0]) === 'Supporter'; });
  const healed = function (mode) { const S = G.newMatch({ blue: [{ base: sup.dex }, { base: 4 }], red: [{ base: 7 }], human: -1, minutes: 5, seed: 3, mode: mode }), s = S.mons[0], m = S.mons[1];
    assert.strictEqual(s.cls, 'Supporter'); m.x = s.x + 20; m.y = s.y; m.mhp = 2000; m.hp = 1000; aid(S, s); return m.hp - 1000; };
  const a = healed(undefined), b = healed('hill'); assert.ok(a > 0); assert.ok(Math.abs(b / a - AID.hill) < 0.02, 'hill ' + b + ' against ' + a);
});
test('v117: in a duel max HP goes by class (MODES.duel.hp); in other modes it does not', function () {
  const G = load(), K = G.get('MODES').duel.hp, restat = G.get('restat');
  ['Supporter', 'Attacker', 'Defender', 'Speedster', 'All-Rounder'].forEach(function (cls) {
    const b = G.BASES.find(function (x) { return G.classOf(G.linePaths(x.dex)[0]) === cls; });
    const D = G.newMatch({ blue: [{ base: b.dex }], red: [{ base: 4 }], human: -1, minutes: 5, seed: 3, mode: 'duel' }), u = D.mons[0], m = u.mhp;
    u.dhp = 1; restat(u); assert.ok(Math.abs(m / u.mhp - (K[cls] || 1)) < 0.005, cls + ': ' + (m / u.mhp).toFixed(3));
    const S = G.newMatch({ blue: [{ base: b.dex }], red: [{ base: 4 }], human: -1, minutes: 5, seed: 3 }); assert.strictEqual(S.mons[0].dhp, 1, cls + ' in Skirmish');
  });
});
test('v117: a crossover fighter\'s stats are scaled XNORM of a Pokémon line\'s with the same stats', function () {
  const G = load(['js/data.js', 'js/learn.js', 'js/cross.js', 'js/abilities.js', 'js/maps.js', 'js/game.js']), norm = G.get('statNorm'), BYDEX = G.get('BYDEX'), X = G.get('XNORM');
  assert.ok(X < 1 && X > 0.9);
  [20102, 20096].forEach(function (d) { const m = BYDEX[d], twin = { dex: 1, st: m.st }; assert.ok(Math.abs(norm(m) / norm(twin) - X) < 1e-9, m.name); });
});
test('v118: evolving heals 30% of max HP on top of the max HP it adds (capped, and not while knocked out); a plain level 8%', function () {
  const G = load(), levelUp = G.get('levelUp');
  const b = G.BASES.find(function (m) { const p = G.linePaths(m.dex)[0]; return p.length >= 2 && p[1][1] >= 3 && p[1][1] <= 6; }), at = G.linePaths(b.dex)[0][1][1];
  const mk = function (lvl) { const S = G.newMatch({ blue: [{ base: b.dex, path: 0 }], red: [{ base: 4 }], human: -1, minutes: 10, seed: 3 }), u = S.mons[0]; while (u.lvl < lvl) levelUp(S, u); S.ev.length = 0; return { S: S, u: u }; };
  const near = function (a, x, m) { assert.ok(Math.abs(a - x) < 1e-6, m + ': ' + a + ' vs ' + x); };
  let X = mk(at - 2), u = X.u; assert.strictEqual(u.pi, 0);
  u.hp = Math.round(u.mhp * 0.4); let was = u.mhp, hp = u.hp; levelUp(X.S, u);
  assert.strictEqual(u.pi, 0, 'not yet'); near(u.hp, hp + (u.mhp - was) + u.mhp * 0.08, 'a plain level: the max HP it adds and 8%'); assert.ok(!X.S.ev.some(function (e) { return e.t === 'evo'; }));
  u.hp = Math.round(u.mhp * 0.4); was = u.mhp; hp = u.hp; X.S.ev.length = 0; levelUp(X.S, u);
  assert.strictEqual(u.pi, 1, 'evolved'); assert.ok(u.mhp > was); near(u.hp, hp + (u.mhp - was) + u.mhp * G.get('EVO_HEAL'), 'evolving: the max HP it adds and 30%'); assert.strictEqual(G.get('EVO_HEAL'), 0.3);
  const e = X.S.ev.find(function (x) { return x.t === 'evo'; }); assert.ok(e && e.heal === Math.round(u.hp - hp), 'the evo event says how much'); assert.strictEqual(e.to, u.M.dex);
  X = mk(at - 1); u = X.u; u.hp = u.mhp - 5; levelUp(X.S, u); assert.strictEqual(u.pi, 1); assert.strictEqual(u.hp, u.mhp, 'never above max HP');
  X = mk(at - 1); u = X.u; u.dead = true; u.hp = 0; levelUp(X.S, u); assert.strictEqual(u.pi, 1, 'it evolves while knocked out'); assert.strictEqual(u.hp, 0, 'but is not healed');
  assert.strictEqual(X.S.ev.find(function (x) { return x.t === 'evo'; }).heal, 0);
});

// ----- v122 bug sweep -----
test('v122 Survival: no catch-up cut with nobody to catch up with, and a wave the next overran is paid when both are beaten', function () {
  const G = load(), coinK = G.get('coinK'), horde = G.get('horde'), MODES = G.MODES;
  const S = G.newMatch({ blue: [{ base: 4, path: 0 }, { base: 7, path: 0 }], red: [], human: -1, seed: 4, mode: 'survival', minutes: 30 }); S.intro = 0;
  S.score[0] = 6; S.mons[0].earned = 900; assert.strictEqual(coinK(S, 0), 1);
  const u = S.mons[0]; u.earned = 0; u.coin = 0; u.coinF = 0;
  // wave 5 still up when wave 6 comes; both beaten at once: both paid
  S.hw = 6; S.hpaid = 4; S.hclear = false; S.hwAt = S.t + 9999; S.units.forEach(function (w) { if (w.horde) w.dead = true; });
  const c0 = u.coin; horde(S); assert.strictEqual(S.hpaid, 6); assert.strictEqual(u.coin - c0, (50 + 10 * 5) + (50 + 10 * 6), 'waves 5 and 6');
  // a match saved before v122 (no hpaid): the latest wave only, as then
  const T = G.newMatch({ blue: [{ base: 4, path: 0 }], red: [], human: -1, seed: 4, mode: 'survival', minutes: 30 }); T.intro = 0; delete T.hpaid;
  T.hw = 3; T.hclear = false; T.hwAt = T.t + 9999; const v = T.mons[0], c1 = v.coin; horde(T); assert.strictEqual(v.coin - c1, 80);
  assert.ok(MODES.survival);
});

test('v122: Sheer Force leaves a status move its status; a duel\'s Pokémon get their suggested battle item; a CPU never swaps out an item it holds', function () {
  const G = load(), S = G.newMatch({ blue: [{ base: 328, path: 0 }], red: [{ base: 4, path: 0 }], human: -1, seed: 4 }); S.intro = 0;
  const u = S.mons[0], foe = S.mons[1], MOVES = G.MOVES, toxic = MOVES.findIndex(function (m) { return m.n === 'Toxic'; });
  assert.strictEqual(G.AB_OF[u.M.dex].n, 'Sheer Force');
  const m = G.get('mvObj')(toxic); foe.sts.fill(0); G.get('hurt')(S, u, foe, { p: m.p, sp: m.sp, t: m.t, ail: m.ail, ch: m.ch, kind: m.k });
  assert.ok(foe.sts[5] > 0, 'poisoned');
  const D = G.newMatch({ blue: [{ base: 23, path: 0 }], red: [{ base: 23, path: 0 }], human: -1, seed: 4, mode: 'duel' });
  D.mons.forEach(function (x) { assert.strictEqual(x.bi, G.get('cpuBi')(D, x), x.M.name); });
  // a Defender holding Rocky Helmet keeps it in its build when its foes come to read as Sp. Atk
  const cb = G.get('cpuBuild'), d = S.mons[0]; d.cls = 'Defender'; d.items = [{ k: 'helmet', l: 1 }]; const F = G.get('foeRead');
  assert.ok(F(S, 0, true).sp > F(S, 0, true).ph, 'its foe hits with Sp. Atk'); assert.strictEqual(cb(d, S, 2).join(), 'weight,helmet,band', 'the helmet it holds stays');
  d.items = []; assert.strictEqual(cb(d, S, 2).join(), 'weight,vest,band', 'holding none, the vest');
});

test('v122: walking dead on into a tower slides round it rather than stopping there', function () {
  const G = load(), S = G.newMatch({ blue: [{ base: 4, path: 0 }], red: [{ base: 7, path: 0 }], human: 0, seed: 3, minutes: 10 }); S.intro = 0;
  const H = S.human, tw = S.structs.filter(function (s) { return s.team === 0; }).sort(function (a, b) { return b.x - a.x; })[0];
  H.x = tw.x - 200; H.y = tw.y;
  for (let i = 0; i < 300; i++) { const inp = G.get('idleInp')(); inp.mx = 1; G.step(S, { human: inp }); }
  assert.ok(H.x > tw.x + tw.r, 'past it: ' + Math.round(H.x) + ' vs ' + tw.x);
});
