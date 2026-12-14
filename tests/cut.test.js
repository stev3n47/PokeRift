// v118: a Pokémon's strike up close cuts the enemy shots it sweeps through (game.js CUT, cutShots, parry).
'use strict';
const test = require('node:test'), assert = require('node:assert');
const { load } = require('./load');

// Bulbasaur (ranged, blue) and Sandshrew (melee, red) alone on Skirmish's bridge, out of the towers' reach, the countdown over.
function arena() {
  const G = load(), S = G.newMatch({ blue: [{ base: 1, path: 0 }], red: [{ base: 27, path: 0 }], human: -1, minutes: 10, seed: 5 });
  S.intro = 0; S.t = 600; S.ev.length = 0;
  const shooter = S.mons[0], blade = S.mons[1];
  assert.ok(shooter.range > 100 && blade.range <= 100, 'a ranged Pokémon and a melee one');
  shooter.ai = blade.ai = null;
  shooter.x = 1500; shooter.y = 500; blade.x = 1800; blade.y = 500; blade.fx = -1; blade.fy = 0;
  const MOVES = G.get('MOVES'), mvObj = G.get('mvObj');
  const shotMv = mvObj(MOVES.findIndex(function (m) { return m.k === 'shot' && m.p > 0; })), meleeMv = mvObj(MOVES.findIndex(function (m) { return m.k === 'melee' && m.p > 0; }));
  const dashMv = mvObj(MOVES.findIndex(function (m) { return m.k === 'dash' && m.p > 0; }));
  // a shot of shooter's at (x, y) on the ground (a shot flies 14 above it), heading along (vx, vy)
  const shot = function (x, y, o) { S.pid = (S.pid | 0) + 1; const p = Object.assign({ id: S.pid, x: x, y: y - 14, vx: -10.5, vy: 0, r: 14, life: 40, src: shooter, team: shooter.team, mv: shotMv, home: 0, frac: 1 }, o || {}); S.proj.push(p); return p; };
  const cuts = function () { return S.ev.filter(function (e) { return e.t === 'cut'; }); };
  return { G: G, S: S, shooter: shooter, blade: blade, shot: shot, cuts: cuts, shotMv: shotMv, meleeMv: meleeMv, dashMv: dashMv, get: G.get };
}

test('a melee strike cuts an enemy shot in its arc: gone, with a cut event and no impact', function () {
  const X = arena(), S = X.S, b = X.blade, p = X.shot(b.x - 60, b.y);
  X.get('swing')(S, b, X.meleeMv, -1, 0, X.meleeMv.q.range, X.meleeMv.q.arc, 1);
  assert.strictEqual(S.proj.indexOf(p), -1, 'the shot is gone');
  const c = X.cuts(); assert.strictEqual(c.length, 1);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(c[0])), { t: 'cut', x: p.x, y: p.y, ty: X.shotMv.t, id: b.id, pid: p.id }, 'where it was, its type, who cut it, which shot');
  const hp = b.hp; for (let i = 0; i < 60; i++) X.get('stepProj')(S);
  assert.ok(!S.ev.some(function (e) { return e.t === 'impact' && e.pid === p.id; }), 'no impact or miss for it'); assert.strictEqual(b.hp, hp, 'and it never lands');
});

test('only what is in reach and in the arc: not a shot behind the striker, nor one out of reach', function () {
  const X = arena(), S = X.S, b = X.blade, q = X.meleeMv.q;
  const behind = X.shot(b.x + 50, b.y), far = X.shot(b.x - (q.range + 14 + 20), b.y), side = X.shot(b.x, b.y - 60), close = X.shot(b.x + 10, b.y + 10);
  X.get('swing')(S, b, X.meleeMv, -1, 0, q.range, q.arc, 1);
  assert.ok(S.proj.indexOf(behind) >= 0, 'behind it'); assert.ok(S.proj.indexOf(far) >= 0, 'out of reach'); assert.ok(S.proj.indexOf(side) >= 0, 'off to the side, outside the arc');
  assert.strictEqual(S.proj.indexOf(close), -1, 'one touching it is cut whichever way it strikes');
});

test('never an Ultimate, a tower\'s shot, a minion\'s, a wild Pokémon\'s or a teammate\'s; and a beam is not a shot', function () {
  const X = arena(), S = X.S, b = X.blade, G = X.G, q = X.meleeMv.q;
  const ult = X.shot(b.x - 40, b.y, { mv: Object.assign({}, X.shotMv, { ult: true }) });
  const tower = S.structs.find(function (s) { return s.team === 0; }), tw = X.shot(b.x - 45, b.y + 4, { src: tower, basic: true, tower: true, mv: undefined, flat: 100, ty: 10, r: 8 });
  const minion = G.get('mkUnit')({ k: 'min', team: 0, x: 900, y: 500 }), mn = X.shot(b.x - 50, b.y - 4, { src: minion, basic: true, minion: true, mv: undefined, ty: 0, r: 5 });
  const wild = G.get('mkUnit')({ k: 'wild', team: 2, x: 900, y: 500 }), wl = X.shot(b.x - 35, b.y + 2, { src: wild, team: 2, basic: true, minion: true, mv: undefined, ty: 0, r: 6 });
  const own = X.shot(b.x - 30, b.y - 2, { src: b, team: b.team });
  const n = S.proj.length;
  X.get('swing')(S, b, X.meleeMv, -1, 0, q.range, q.arc, 1);
  assert.strictEqual(S.proj.length, n, 'nothing cut'); [ult, tw, mn, wl, own].forEach(function (p) { assert.ok(S.proj.indexOf(p) >= 0); });
  assert.strictEqual(X.cuts().length, 0);
  // a beam: the caster holds it (u.beam), it is never in S.proj, and a strike through it leaves it hurting
  const sh = X.shooter; sh.x = b.x - 60; sh.y = b.y; sh.beam = { mv: Object.assign({}, X.shotMv, { k: 'beam' }), t: 20, ax: 1, ay: 0, len: 400, w: 14, every: 5, hit: {} };
  X.get('swing')(S, b, X.meleeMv, -1, 0, q.range, q.arc, 1); assert.ok(sh.beam, 'the beam goes on');
  const hp = b.hp; for (let i = 0; i < 10; i++) X.get('stepMon')(S, sh, X.get('idleInp')()); assert.ok(b.hp < hp, 'and still hurts');
});

test('a basic attack up close cuts moves\' shots but not basic shots; a melee move cuts both; a ranged attack cuts nothing', function () {
  const X = arena(), S = X.S, b = X.blade, sh = X.shooter, basicAttack = X.get('basicAttack');
  assert.strictEqual(X.get('CUT').basic, false);
  sh.x = b.x - 60; sh.y = b.y; // in reach of the blade's basic attack
  const mvShot = X.shot(b.x - 40, b.y), bShot = X.shot(b.x - 30, b.y + 6, { basic: true, mv: undefined, ty: 11, r: 5, home: b.id, pow: 30 });
  b.basicCd = 0; assert.ok(basicAttack(S, b, sh, ''));
  assert.strictEqual(S.proj.indexOf(mvShot), -1, 'the move\'s shot is cut'); assert.ok(S.proj.indexOf(bShot) >= 0, 'the basic shot is not');
  assert.strictEqual(X.cuts()[0].pid, mvShot.id);
  X.get('swing')(S, b, X.meleeMv, -1, 0, X.meleeMv.q.range, X.meleeMv.q.arc, 1);
  assert.strictEqual(S.proj.indexOf(bShot), -1, 'a melee move cuts the basic shot'); assert.strictEqual(X.cuts()[1].ty, 11, 'its type: the attacker\'s');
  // the ranged Pokémon's basic attack, with a red shot in front of it
  const red = X.shot(sh.x + 40, sh.y, { src: b, team: b.team, vx: 10.5 }); sh.basicCd = 0; assert.ok(basicAttack(S, sh, b, ''));
  assert.ok(S.proj.indexOf(red) >= 0, 'a shot is no strike up close');
  assert.ok(S.proj.some(function (p) { return p.src === sh && p.basic && p.id > 0; }), 'basic shots carry an id (for a cut event)');
});

test('at most CUT.n shots a strike, the nearest first', function () {
  const X = arena(), S = X.S, b = X.blade, q = X.meleeMv.q, N = X.get('CUT').n;
  const ps = []; for (let i = 0; i < N + 2; i++) ps.push(X.shot(b.x - 70 + i * 8, b.y + (i % 2 ? 4 : -4)));
  X.get('swing')(S, b, X.meleeMv, -1, 0, q.range, q.arc, 1);
  assert.strictEqual(X.cuts().length, N);
  const left = ps.filter(function (p) { return S.proj.indexOf(p) >= 0; }); assert.deepStrictEqual(left.map(function (p) { return p.id; }), ps.slice(0, 2).map(function (p) { return p.id; }), 'the two furthest are left');
});

test('a parry: with nothing in reach to hit, a melee basic attack swings at a shot coming at it (and not at one going away)', function () {
  const X = arena(), S = X.S, b = X.blade, basicAttack = X.get('basicAttack');
  const away = X.shot(b.x - 50, b.y, { vx: -10.5 }); b.basicCd = 0;
  assert.ok(!basicAttack(S, b, null, ''), 'a shot flying away is left alone'); assert.strictEqual(b.basicCd, 0);
  S.proj.length = 0; const p = X.shot(b.x - 60, b.y, { vx: 10.5 }), sn = b.sn;
  assert.ok(basicAttack(S, b, null, ''), 'it swings'); assert.strictEqual(S.proj.indexOf(p), -1, 'the shot is cut');
  assert.strictEqual(b.basicCd, b.bint, 'it costs the attack'); assert.strictEqual(b.sn, sn + 1, 'and is drawn as one'); assert.ok(b.fx < -0.9, 'facing the shot');
  // the ranged one does not parry
  const sh = X.shooter, q = X.shot(sh.x + 60, sh.y, { src: b, team: b.team, vx: -10.5 }); sh.basicCd = 0; sh.x = 1000; X.blade.x = 2000;
  assert.ok(!basicAttack(S, sh, null, '')); assert.ok(S.proj.indexOf(q) >= 0);
});

test('a charge cuts the shots it runs through, even one coming straight at it', function () {
  const X = arena(), S = X.S, b = X.blade, sh = X.shooter, idle = X.get('idleInp');
  sh.x = 400; // far away, out of the way
  b.dash = { mv: X.dashMv, t: 14, dx: -10.5, dy: 0, hit: {} };
  const p = X.shot(b.x - 150, b.y, { vx: 10.5 }), hp = b.hp;
  for (let i = 0; i < 14; i++) { S.t++; X.get('stepMon')(S, b, idle()); X.get('stepProj')(S); }
  assert.strictEqual(S.proj.indexOf(p), -1); assert.strictEqual(X.cuts().length, 1, 'cut, not landed'); assert.strictEqual(b.hp, hp);
});

test('a melee CPU that is not attacking swings at a shot coming at it', function () {
  const G = load(), S = G.newMatch({ blue: [{ base: 1, path: 0 }], red: [{ base: 27, path: 0 }], human: -1, minutes: 10, seed: 5 });
  S.intro = 0; S.t = 600; const sh = S.mons[0], b = S.mons[1], aiInput = G.get('aiInput');
  sh.x = 400; sh.y = 500; b.x = 2400; b.y = 500; b.basicCd = 0; sh.dead = true; sh.respawn = 1e9;
  const MOVES = G.get('MOVES'), mv = G.get('mvObj')(MOVES.findIndex(function (m) { return m.k === 'shot' && m.p > 0; }));
  S.pid = 99; S.proj.push({ id: 99, x: b.x - 60, y: b.y - 14, vx: 10.5, vy: 0, r: 14, life: 40, src: sh, team: sh.team, mv: mv, home: 0, frac: 1 });
  b.ai.think = 0; const inp = aiInput(S, b);
  assert.ok(inp.basic && inp.only === 'pick' && !inp.target, 'a swing at nothing but the shot');
  G.get('stepMon')(S, b, inp); assert.strictEqual(S.proj.length, 0, 'cut');
});
