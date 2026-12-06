// Objectives: Skirmish's legendary (Terrakion and its charge), berry bushes and launch pads.
'use strict';
const test = require('node:test'), assert = require('node:assert');
const { load } = require('./load');

const lines = function (G, n) { return G.BASES.slice(0, n).map(function (b) { return { base: b.dex }; }); };

test('berries and launch pads: on open ground on both maps, each side matching the other', function () {
  const G = load(), MAPS = G.get('MAPS'), blocked = G.get('blockedAt');
  ['skirmish', 'rift'].forEach(function (id) {
    const M = MAPS[id];
    assert.ok(M.berries.length >= 4 && M.pads.length >= 2, id);
    const clear = function (x, y, r, what) {
      for (let a = 0; a < 6.28; a += 0.5) for (const k of [0, 0.5, 1]) assert.ok(!blocked(M, x + Math.cos(a) * r * k, y + Math.sin(a) * r * k), id + ' ' + what + ' at ' + x + ',' + y + ' is in a wall');
      M.solid.forEach(function (s) { assert.ok(Math.hypot(s.x - x, s.y - y) > s.r + r, id + ' ' + what + ' in a prop'); });
      M.structDefs.forEach(function (L) { L.forEach(function (s) { assert.ok(Math.hypot(s.x - x, s.y - y) > 60 + r, id + ' ' + what + ' on a structure'); }); });
    };
    M.berries.forEach(function (b) { clear(b.x, b.y, 40, 'berry'); });
    M.pads.forEach(function (p) { clear(p.x, p.y, 34, 'pad'); clear(p.tx, p.ty, 30, 'landing'); });
    // the same for both teams
    [0, 1].forEach(function (t) { const mine = M.pads.filter(function (p) { return p.team === t; }); assert.strictEqual(mine.length, M.pads.length / 2);
      mine.forEach(function (p) { const q = M.turn(p.x, p.y), m = M.pads.find(function (o) { return o.team === 1 - t && Math.abs(o.x - q.x) < 1 && Math.abs(o.y - q.y) < 1; }); assert.ok(m, id + ' pad mirrored'); }); });
    M.berries.forEach(function (b) { const q = M.turn(b.x, b.y); assert.ok(M.berries.some(function (o) { return Math.abs(o.x - q.x) < 1 && Math.abs(o.y - q.y) < 1; }), id + ' berry mirrored'); });
  });
});

test('a ripe berry heals a hurt Pokémon that walks over it 15% of its health, then grows back', function () {
  const G = load(), S = G.newMatch({ blue: lines(G, 1), red: [{ base: G.BASES[5].dex }], human: -1, minutes: 10, seed: 3 }), B = G.BERRY, berries = G.get('berries');
  const u = S.mons[0], b = S.berries[0];
  assert.strictEqual(b.at, B.first, 'the first ripen a minute in');
  S.t = B.first; u.x = b.x; u.y = b.y; u.hp = u.mhp; berries(S); assert.strictEqual(b.at, B.first, 'not eaten at full health');
  u.hp = u.mhp / 2; berries(S); assert.ok(Math.abs(u.hp - u.mhp * (0.5 + B.heal)) < 1, 'healed 15%'); assert.strictEqual(b.at, S.t + B.again);
  u.hp = u.mhp / 2; berries(S); assert.strictEqual(u.hp, u.mhp / 2, 'gone until it grows back');
});

test('a launch pad throws its own team heading out to its landing spot, out of reach on the way', function () {
  const G = load(), S = G.newMatch({ blue: lines(G, 1), red: [{ base: G.BASES[5].dex }], human: -1, minutes: 10, seed: 3 }), MAP = S.map;
  const pads = G.get('pads'), stepMon = G.get('stepMon'), targetable = G.get('targetable'), P = MAP.pads.find(function (p) { return p.team === 0; });
  const u = S.mons[0], foe = S.mons[1]; S.intro = 0;
  const put = function (w, fx) { w.x = P.x; w.y = P.y; w.fx = fx; w.fy = 0; w.moving = true; w.air = null; };
  put(u, -1); pads(S); assert.ok(!u.air, 'not walking back into base');
  put(foe, 1); foe.team = 1; pads(S); assert.ok(!foe.air, 'not the other team');
  put(u, 1); pads(S); assert.ok(u.air && u.air.k === 'pad', 'thrown');
  for (let i = 0; i < 10; i++) { S.t++; stepMon(S, u, {}); } assert.ok(!targetable(u), 'out of reach');
  for (let i = 0; i < G.PAD.T; i++) { S.t++; stepMon(S, u, {}); }
  assert.ok(!u.air && Math.hypot(u.x - P.tx, u.y - P.ty) < 30, 'landed at ' + Math.round(u.x) + ',' + Math.round(u.y));
  put(u, 1); pads(S); assert.ok(!u.air, 'not again straight away');
});

test('Skirmish\'s legendary: Terrakion takes Snorlax\'s den at 55% of the match and charges for the team that beats it', function () {
  const G = load(), S = G.newMatch({ blue: lines(G, 2), red: lines(G, 2), human: -1, minutes: 10, seed: 3 }), L = G.LEGEND_SK;
  assert.strictEqual(S.legendAt, Math.round(S.end * L.at / 600) * 600);
  const den = S.camps.find(function (c) { return c.c.sz === 'boss' && !c.c.boss; }), lg = S.camps.find(function (c) { return c.c.boss === 'legend'; });
  assert.ok(den.at <= S.legendAt - 2 * 3600, 'Snorlax still comes first');
  // straight to the legendary's arrival
  S.t = S.legendAt - 1; G.get('legendTick')(S); G.get('camps')(S); S.t++; G.get('legendTick')(S); G.get('camps')(S);
  assert.ok(den.gone, 'Snorlax leaves'); const T = S.units.find(function (w) { return w.k === 'wild' && w.boss && w.M.dex === L.dex; }); assert.ok(T, 'Terrakion is there');
  // red beats it: the team gains, and Terrakion charges at blue's front tower
  const by = S.mons.find(function (m) { return m.team === 1; }), xp = by.xp, front = S.structs.find(function (s) { return s.team === 0 && G.get('exposed')(S, s); });
  G.get('kill')(S, T, by); assert.ok(by.xp > xp);
  const ram = S.units.find(function (w) { return w.ram && !w.dead; }); assert.ok(ram && ram.team === 1, 'charging for red');
  assert.strictEqual(lg.at, S.t + L.again, 'back in three minutes');
  const hp = front.hp; let i = 0; while (!ram.dead && i++ < 3000) { S.t++; G.get('stepMinion')(S, ram); }
  assert.ok(ram.dead && i < 3000, 'gets there'); assert.strictEqual(hp - front.hp, Math.round(front.mhp * L.ram), 'a third of its health');
});

test('Skirmish CPUs go for Terrakion together, and take a launch pad back to their lane', function () {
  const G = load(), S = G.newMatch({ blue: lines(G, 3), red: lines(G, 3), human: -1, minutes: 10, seed: 3 });
  const lg = S.camps.find(function (c) { return c.c.boss === 'legend'; }), call = G.get('skCalls');
  call(S); assert.ok(S.mons.every(function (m) { return !m.ai.call; }), 'not before it comes');
  lg.alive = 1; call(S); assert.ok(S.mons.every(function (m) { return m.ai.call && m.ai.call.k === 'boss'; }), 'all go while healthy');
  S.mons[0].hp = S.mons[0].mhp * 0.3; call(S); assert.ok(!S.mons[0].ai.call, 'not when hurt');
  lg.alive = 0; call(S); assert.ok(S.mons.every(function (m) { return !m.ai.call; }), 'and stop once it is beaten');
  // from base, a CPU heads for its pad
  const u = S.mons[0], P = S.map.pads.find(function (p) { return p.team === 0; }), padFor = G.get('padFor');
  u.x = S.map.bases[0].x; u.y = S.map.bases[0].y; u.padT = 0; assert.strictEqual(padFor(S, u, 1300, 500), P);
  assert.strictEqual(padFor(S, u, 500, 500), null, 'not for a short way');
});
