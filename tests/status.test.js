// Statuses: several at once but one stun, poison and the Poison Barb cut healing, burn weakens physical hits, Defenders
// shake off crowd control sooner, an Ultimate's wind-up can't be stopped, and healing moves cleanse.
'use strict';
const test = require('node:test'), assert = require('node:assert');
const { load } = require('./load');

// A match of plain Normal-type lines (no type is immune to any status), with a Defender and a Supporter among them.
function setup() {
  const G = load(), BYDEX = G.get('BYDEX');
  const plain = function (p) { return p.every(function (e) { return BYDEX[e[0]].ty.length === 1 && BYDEX[e[0]].ty[0] === 0; }); };
  const find = function (cls, skip) {
    for (const b of G.BASES) { if (skip.indexOf(b.dex) >= 0) continue; const ps = G.linePaths(b.dex); for (let i = 0; i < ps.length; i++) if (plain(ps[i]) && G.classOf(ps[i]) === cls) return { base: b.dex, path: i }; }
    throw new Error('no plain ' + cls);
  };
  const atk = find('Attacker', []), ar = find('All-Rounder', [atk.base]), def = find('Defender', [atk.base, ar.base]);
  const S = G.newMatch({ blue: [atk, ar], red: [ar, def], human: -1, minutes: 5, seed: 3 }); S.intro = 0;
  if (G.AB_OF) S.mons.forEach(function (m) { m.M = Object.assign({}, m.M, { dex: 90000 + m.id }); G.AB_OF[m.M.dex] = { n: '', e: '' }; }); // no abilities: these are the statuses' own rules
  const T = function (t) { return S.mons.filter(function (m) { return m.team === t; }); };
  return { G: G, S: S, a: T(0)[0], b: T(0)[1], c: T(1)[0], d: T(1)[1], ap: G.get('applyStatus'), STAT: G.get('STAT') };
}

test('statuses: burn, poison and paralysis at once, each on its own timer; one stun at a time', function () {
  const { G, S, c, ap, STAT } = setup();
  ap(S, c, 4); ap(S, c, 5); ap(S, c, 1);
  assert.deepStrictEqual([c.sts[1], c.sts[4], c.sts[5]], [STAT[1].t, STAT[4].t, STAT[5].t]);
  ap(S, c, 2); assert.strictEqual(c.sts[2], STAT[2].t, 'asleep as well');
  ap(S, c, 3); assert.strictEqual(c.sts[3], 0, 'but not frozen on top of it');
  // both drain health, twice a second
  c.hp = c.mhp; const tick = G.get('tickStatus'); while (S.t % 30 !== 29) S.t++; S.t++; tick(S, c);
  assert.ok(Math.abs(c.mhp - c.hp - c.mhp * (0.0075 + 0.01)) < 1e-6);
  // each ends on its own; after the sleep, no new stun for 2 s
  for (let i = 0; i < STAT[2].t; i++) { S.t++; tick(S, c); }
  assert.strictEqual(c.sts[2], 0); assert.ok(c.sts[4] > 0 && c.sts[5] > 0 && c.sts[1] > 0); assert.ok(c.ccImm > 0);
  ap(S, c, 3); assert.strictEqual(c.sts[3], 0, 'stun-proof for a moment');
  // a second dose renews the timer, never shortens it
  c.sts[4] = 10; ap(S, c, 4); assert.strictEqual(c.sts[4], STAT[4].t);
  assert.ok(G.get('anySt')(c)); G.get('clearSts')(c); assert.ok(!G.get('anySt')(c));
});

test('statuses: poison cuts the healing a Pokémon gets by 40%, drain and Leftovers included', function () {
  const { G, S, a, c, ap } = setup(), heal = G.get('heal'), hurt = G.get('hurt');
  c.hp = c.mhp / 2; heal(S, c, 100); assert.strictEqual(c.hp, c.mhp / 2 + 100);
  ap(S, c, 5); c.hp = c.mhp / 2; heal(S, c, 100); assert.ok(Math.abs(c.hp - c.mhp / 2 - 100 * G.STATUS.cutK) < 1e-9);
  // drain: half the damage back, less while poisoned
  const drain = function () { a.hp = a.mhp / 2; a.shield = 0; c.hp = c.mhp; c.shield = 0; const d = hurt(S, a, c, { t: 0, pow: 40, kind: 'move', drain: 50 }); return (a.hp - a.mhp / 2) / d; };
  assert.ok(Math.abs(drain() - 0.5) < 1e-9); ap(S, a, 5); assert.ok(Math.abs(drain() - 0.5 * G.STATUS.cutK) < 1e-9);
});

test('Poison Barb: hits on enemy Pokémon cut their healing for a while', function () {
  const { G, S, a, b, c } = setup(), heal = G.get('heal'), hurt = G.get('hurt'), IBY = G.get('IBY');
  assert.ok(IBY.barb && G.get('itemCost')(a, 'barb') > 0, 'sold in the shop');
  a.items = [{ k: 'barb', l: 1 }]; hurt(S, a, c, { t: 0, pow: 30, kind: 'basic' });
  // v121: for BARB_T, by its tier's share (30, 45, 60%)
  assert.strictEqual(c.cutBT, S.t + G.get('BARB_T')); assert.strictEqual(c.cutB, IBY.barb.t[0]);
  c.hp = c.mhp / 2; heal(S, c, 100); assert.ok(Math.abs(c.hp - c.mhp / 2 - 100 * (1 - IBY.barb.t[0])) < 1e-9);
  a.items = [{ k: 'barb', l: 3 }]; hurt(S, a, c, { t: 0, pow: 30, kind: 'basic' }); c.hp = c.mhp / 2; heal(S, c, 100); assert.ok(Math.abs(c.hp - c.mhp / 2 - 100 * (1 - IBY.barb.t[2])) < 1e-9, 'tier 3 cuts more');
  S.t = c.cutBT; c.hp = c.mhp / 2; heal(S, c, 100); assert.strictEqual(c.hp, c.mhp / 2 + 100, 'and then it wears off');
  b.hp = b.mhp / 2; hurt(S, a, b, { t: 0, pow: 30, kind: 'basic' }); assert.strictEqual(b.cutBT, 0, 'never on a teammate');
  // v121: CPUs no longer swap one in against a team that heals (worth 1.3 points even there)
  const cpuBuild = G.get('cpuBuild'); a.cls = 'Attacker';
  S.mons.find(function (m) { return m.team === 1; }).cls = 'Supporter'; assert.strictEqual(cpuBuild(a, S).indexOf('barb'), -1);
});

test('burn: a burned Pokémon\'s physical hits do 20% less; special ones are unchanged', function () {
  const { G, S, a, c, ap } = setup(), hurt = G.get('hurt');
  const mean = function (sp) { let d = 0; for (let i = 0; i < 300; i++) { c.hp = c.mhp; c.shield = 0; d += hurt(S, a, c, { t: 0, pow: 50, kind: 'move', sp: sp }); } return d / 300; };
  const p0 = mean(false), s0 = mean(true); ap(S, a, 4); const p1 = mean(false), s1 = mean(true);
  assert.ok(Math.abs(p1 / p0 - G.STATUS.burnK) < 0.03, 'physical ' + (p1 / p0).toFixed(3));
  assert.ok(Math.abs(s1 / s0 - 1) < 0.03, 'special ' + (s1 / s0).toFixed(3));
});

test('tenacity: a Defender sleeps, freezes and is paralysed for 30% less; burns and poison last as long', function () {
  const { S, c, d, ap, STAT } = setup();
  assert.strictEqual(d.cls, 'Defender');
  ap(S, d, 2); ap(S, c, 2); assert.strictEqual(d.sts[2], Math.round(STAT[2].t * 0.7)); assert.strictEqual(c.sts[2], STAT[2].t);
  ap(S, d, 1); assert.strictEqual(d.sts[1], Math.round(STAT[1].t * 0.7));
  ap(S, d, 4); assert.strictEqual(d.sts[4], STAT[4].t);
});

test('an Ultimate\'s wind-up can\'t be stopped by sleep or freeze; a move\'s can', function () {
  const { S, c, ap } = setup();
  c.cast = { s: 2, t: 20 }; ap(S, c, 2); ap(S, c, 3); assert.strictEqual(c.sts[2] + c.sts[3], 0);
  ap(S, c, 1); assert.ok(c.sts[1] > 0, 'a slow still lands');
  c.cast = { s: 0, t: 20 }; ap(S, c, 2); assert.ok(c.sts[2] > 0);
});

test('a healing move cleanses the allies it heals', function () {
  const { G, S, a, b, ap } = setup();
  [4, 5, 1].forEach(function (k) { ap(S, b, k); }); b.hp = b.mhp / 2; b.x = a.x + 50; b.y = a.y;
  a.mv[0] = Object.assign({}, a.mv[0], { k: 'heal', p: 0, q: { wind: 1, cd: 60, range: 9999 } }); a.cds[0] = 0;
  G.get('startCast')(S, a, 0, null); G.get('fire')(S, a, a.cast); a.cast = null;
  assert.ok(!G.get('anySt')(b)); assert.ok(b.hp > b.mhp / 2);
});
