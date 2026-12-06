// The roster's data and classes: no regional-only evolutions, Ultimates and first moves of the line's own type, every
// Supporter's Aid, and CPU teams that take the roles their classes suit.
'use strict';
const test = require('node:test'), assert = require('node:assert');
const { load } = require('./load');

const G = load(), BYDEX = G.get('BYDEX'), MOVES = G.get('MOVES'), TY = G.get('TY');
const pathTo = function (end) { for (const b of G.BASES) { const p = G.linePaths(b.dex).find(function (x) { return x[x.length - 1][0] === end; }); if (p) return p; } return null; };
// the first line (and branch) of a class, skipping the bases given
const lineOf = function (cls, skip) {
  for (const b of G.BASES) { if (skip.indexOf(b.dex) >= 0) continue; const ps = G.linePaths(b.dex); for (let i = 0; i < ps.length; i++) if (G.classOf(ps[i]) === cls) return { base: b.dex, path: i }; }
  return null;
};

test('roster: no line evolves into a regional form; those Pokémon are lines of their own', function () {
  const R = G.get('REGIONAL'), EVO = G.get('EVO');
  Object.keys(R).forEach(function (d) {
    assert.ok(!(EVO[d] || []).some(function (e) { return e[0] === R[d]; }), BYDEX[d].name + ' does not evolve into ' + BYDEX[R[d]].name);
    G.linePaths(+d).forEach(function (p) { assert.ok(!p.some(function (e) { return e[0] === R[d]; })); });
    assert.ok(G.BASES.some(function (b) { return b.dex === R[d]; }), BYDEX[R[d]].name + ' is its own line');
  });
  assert.deepStrictEqual(JSON.parse(JSON.stringify(G.linePaths(52).map(function (p) { return p.map(function (e) { return BYDEX[e[0]].name; }); }))), [['Meowth', 'Persian']]);
});

test('roster: an Ultimate is of the line\'s own type when it has one (Gengar\'s is Ghost), and the first move too (Pichu\'s is Electric)', function () {
  assert.strictEqual(TY[G.makeKit(pathTo(94)).ult.t], 'ghost');
  assert.strictEqual(TY[MOVES[G.makeKit(pathTo(26)).a].t], 'electric');
  let off = 0;
  G.BASES.forEach(function (b) {
    G.linePaths(b.dex).forEach(function (p) {
      const k = G.makeKit(p), fin = BYDEX[p[p.length - 1][0]], tys = {};
      p.forEach(function (e) { BYDEX[e[0]].ty.forEach(function (t) { tys[t] = 1; }); });
      const pool = []; p.forEach(function (e) { BYDEX[e[0]].mv.forEach(function (i) { pool.push(i); }); });
      if (k.ult.k !== 'rally' && pool.some(function (i) { return MOVES[i].p > 0 && fin.ty.indexOf(MOVES[i].t) >= 0; }) && fin.ty.indexOf(k.ult.t) < 0) off++;
    });
  });
  assert.strictEqual(off, 0, 'no line with a damaging move of its own type has an Ultimate of another');
});

test('classes: a Pokémon built to hit hard is not a Supporter (Snorlax and Lapras are Defenders)', function () {
  assert.strictEqual(G.classOf(pathTo(143)), 'Defender');
  assert.strictEqual(G.classOf(pathTo(131)), 'Defender');
  const n = {}; G.BASES.forEach(function (b) { G.linePaths(b.dex).forEach(function (p) { const c = G.classOf(p); n[c] = (n[c] || 0) + 1; }); });
  Object.keys(G.get('CLS')).forEach(function (c) { assert.ok(n[c] >= 20, c + ': ' + n[c] + ' lines'); });
});

test('Aid: a Supporter\'s hit on an enemy Pokémon heals the most-hurt ally near it, once a second', function () {
  const sup = lineOf('Supporter', []), atk = lineOf('Attacker', [sup.base]), atk2 = lineOf('Attacker', [sup.base, atk.base]);
  const S = G.newMatch({ blue: [sup, atk, atk2], red: [atk, atk2, sup].map(function (x) { return { base: x.base, path: x.path }; }), human: -1, minutes: 5, seed: 3 });
  const team = function (t) { return S.mons.filter(function (m) { return m.team === t; }); };
  const [u, a, b] = team(0), foe = team(1)[0], A = G.AID, hurt = G.get('hurt');
  assert.strictEqual(u.cls, 'Supporter');
  u.x = 1000; u.y = 1000; foe.x = 1100; foe.y = 1000;
  a.x = 1000 + A.r - 20; a.y = 1000; a.hp = a.mhp * 0.5; // near and the most hurt
  b.x = 1000 - 60; b.y = 1000; b.hp = b.mhp * 0.8;
  u.hp = u.mhp * 0.2; // the Supporter never heals itself
  const hit = function (src) { foe.hp = foe.mhp; foe.shield = 0; hurt(S, src, foe, { t: 0, pow: 30, kind: 'move' }); };
  let h = a.hp; hit(u);
  assert.ok(Math.abs(a.hp - h - a.mhp * A.k * u.CL.heal) < 1e-6, 'heals the most-hurt ally');
  assert.strictEqual(u.hp, u.mhp * 0.2);
  assert.ok(S.ev.some(function (e) { return e.t === 'aid' && e.id === u.id && e.to === a.id; }));
  h = a.hp; hit(u); assert.strictEqual(a.hp, h, 'once a second');
  S.t += A.every; hit(u); assert.ok(a.hp > h, 'and again a second later');
  a.x = 1000 + A.r + 40; h = b.hp; S.t += A.every; hit(u); assert.ok(b.hp > h, 'an ally out of reach is passed over');
  S.t += A.every; h = b.hp; hit(a); assert.strictEqual(b.hp, h, 'other classes have no Aid');
});

test('roles: CPU teams take the roles their classes suit (Supporter support, Speedster jungle, Defender top)', function () {
  const sup = lineOf('Supporter', []), spd = lineOf('Speedster', [sup.base]), def = lineOf('Defender', [sup.base, spd.base]);
  const a1 = lineOf('Attacker', [sup.base, spd.base, def.base]), a2 = lineOf('Attacker', [sup.base, spd.base, def.base, a1.base]);
  const blue = [a1, sup, a2, def, spd];
  const S = G.newMatch({ blue: blue, red: blue.slice().reverse(), human: -1, minutes: 15, seed: 5, map: 'rift' });
  [0, 1].forEach(function (t) {
    const by = {}; S.mons.filter(function (m) { return m.team === t; }).forEach(function (m) { by[m.cls] = (by[m.cls] || []).concat([m.role]); });
    by['Attacker'].sort();
    assert.deepStrictEqual(JSON.parse(JSON.stringify(by)), { 'Attacker': ['bot', 'mid'], 'Supporter': ['support'], 'Defender': ['top'], 'Speedster': ['jungle'] });
  });
  // you keep the role you chose, and the CPUs fit around it
  const H = G.newMatch({ blue: blue, red: blue, human: 4, role: 'mid', minutes: 15, seed: 5, map: 'rift' });
  assert.strictEqual(H.human.cls, 'Speedster'); assert.strictEqual(H.human.role, 'mid');
  const role = function (c) { return H.mons.find(function (m) { return m.team === 0 && m.cls === c; }).role; };
  assert.strictEqual(role('Supporter'), 'support'); assert.strictEqual(role('Defender'), 'top');
});

// ----- drafts and roles (v62) -----
// a repeatable random number for the draft (the game passes Math.random)
const rng = function (seed) { let s = seed; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; };
test('drafts: for a role a CPU team draws a line first, then one of its fitting branches, so a line with many branches comes up no more often', function () {
  const draft = G.get('draftPicks'), FIT = G.get('ROLE_FIT'), r = rng(11), N = 30000;
  ['mid', 'support', 'jungle', 'top'].forEach(function (role) {
    // the lines with a branch whose class suits the role best, and how many such branches each has
    const fits = {}; G.BASES.forEach(function (b) { const n = G.linePaths(b.dex).filter(function (p) { return FIT[role][G.classOf(p)] === 3; }).length; if (n) fits[b.dex] = n; });
    const lines = Object.keys(fits), count = {}; assert.ok(lines.length > 5, role + ': ' + lines.length + ' lines');
    for (let i = 0; i < N; i++) { const p = draft(1, new Set(), [role], r)[0]; assert.strictEqual(FIT[role][G.classOf(G.linePaths(p.base)[p.path])], 3, 'a branch that suits ' + role); count[p.base] = (count[p.base] || 0) + 1; }
    const want = N / lines.length; lines.forEach(function (d) { assert.ok(Math.abs((count[d] || 0) - want) < want * 0.25 + 30, role + ': ' + BYDEX[d].name + ' (' + fits[d] + ' fitting branches) drawn ' + (count[d] || 0) + ' times, about ' + Math.round(want) + ' expected'); });
    assert.strictEqual(Object.keys(count).length, lines.length, 'and no other line');
  });
  // a team of five for the Rift: five different lines, each suiting its role, none the player's
  for (let i = 0; i < 200; i++) { const taken = new Set([4]), roles = G.get('ROLES')[5], t = draft(5, taken, roles, r);
    assert.strictEqual(new Set(t.map(function (p) { return p.base; })).size, 5); assert.ok(t.every(function (p) { return p.base !== 4; }));
    t.forEach(function (p, k) { assert.ok((FIT[roles[k]][G.classOf(G.linePaths(p.base)[p.path])] || 0) >= 2, roles[k]); }); }
});

test('drafts: without roles the classes vary, and Brawl\'s reroll gives a Pokémon of another class', function () {
  const draft = G.get('draftPicks'), r = rng(3), cls = function (p) { return G.classOf(G.linePaths(p.base)[p.path]); };
  let varied = 0; for (let i = 0; i < 200; i++) { const t = draft(3, new Set(), null, r); assert.strictEqual(new Set(t.map(function (p) { return p.base; })).size, 3); if (new Set(t.map(cls)).size === 3) varied++; }
  assert.ok(varied >= 195, 'three classes in ' + varied + ' of 200 teams of three');
  ['Attacker', 'Defender', 'Speedster', 'All-Rounder', 'Supporter'].forEach(function (c) { const av = {}; av[c] = 1;
    for (let i = 0; i < 300; i++) { const taken = new Set([4, 7]), p = draft(1, taken, null, r, av)[0]; assert.notStrictEqual(cls(p), c); assert.ok(p.base !== 4 && p.base !== 7); } });
});

test('roles: of two ways that suit a team equally, the one with fewer Pokémon in a role their class doesn\'t suit', function () {
  // Two Attackers, two Speedsters and a Defender. Two ways add up to 12: a Speedster as support (which doesn't suit it at
  // all) with the Defender on top, or the Defender as support and that Speedster on top. The first was found first, and
  // taken until v62.
  const used = [], team = ['Attacker', 'Attacker', 'Speedster', 'Defender', 'Speedster'].map(function (c) { const p = lineOf(c, used); used.push(p.base); return p; });
  const S = G.newMatch({ blue: team, red: team.slice().reverse(), human: -1, minutes: 15, seed: 5, map: 'rift' }), FIT = G.get('ROLE_FIT');
  [0, 1].forEach(function (t) { const mine = S.mons.filter(function (m) { return m.team === t; }), by = {};
    mine.forEach(function (m) { by[m.cls] = (by[m.cls] || []).concat([m.role]).sort(); });
    assert.deepStrictEqual(JSON.parse(JSON.stringify(by)), { 'Attacker': ['bot', 'mid'], 'Speedster': ['jungle', 'top'], 'Defender': ['support'] });
    assert.strictEqual(mine.reduce(function (a, m) { return a + (FIT[m.role][m.cls] || 0); }, 0), 12); assert.ok(mine.every(function (m) { return FIT[m.role][m.cls] > 0; }), 'nobody in a role that doesn\'t suit it'); });
});
