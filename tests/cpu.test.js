// How the CPUs decide (since v57): each test stages a moment on the map, lets one CPU think once, and reads the input it gives.
'use strict';
const test = require('node:test'), assert = require('node:assert');
const { load, picker } = require('./load');

// A 3 v 3 Skirmish with the intro over. Blue is Bulbasaur and Omanyte (Attackers, ranged) and Fomantis (All-Rounder,
// melee); red is Sandshrew and Unown (All-Rounders, melee) and Yamask (Defender): the teams picker(4) drew until v117,
// named here since it now draws others. X.rng and X.mel are blue's Bulbasaur and Fomantis. The lane runs along y = 500:
// blue's front tower at x = 1350, red's at 2250 (reach 310), and their bases at either end.
function stage(o) {
  const G = load(), b = [1, 138, 753].map(function (d) { return { base: d, path: 0 }; }), r = [27, 201, 562].map(function (d) { return { base: d, path: 0 }; });
  const S = G.newMatch(Object.assign({ blue: b, red: r, human: -1, minutes: 10, seed: 5 }, o || {})); S.intro = 0; S.t = 600;
  const blue = S.mons.filter(function (m) { return m.team === 0; }), red = S.mons.filter(function (m) { return m.team === 1; });
  const X = { G: G, S: S, blue: blue, red: red, get: G.get, rng: blue[0], mel: blue[2] };
  assert.deepStrictEqual(S.mons.map(function (m) { return m.M.name; }).join(), 'Bulbasaur,Omanyte,Fomantis,Sandshrew,Unown,Yamask');
  assert.ok(X.rng.range > 200 && X.mel.range < 100);
  // only these Pokémon are in the match: the rest are knocked out
  X.only = function () { const keep = Array.prototype.slice.call(arguments); S.mons.forEach(function (m) { m.dead = keep.indexOf(m) < 0; if (m.dead) m.respawn = 1e9; }); };
  X.put = function (m, x, y, hpK) { m.x = x; m.y = y === undefined ? 500 : y; if (hpK !== undefined) m.hp = Math.round(m.mhp * hpK); return m; };
  X.think = function (m) { m.ai.think = 0; return G.get('aiInput0')(S, m); }; // one decision, now
  X.minion = function (team, x, y) { const w = G.get('mkUnit')({ k: 'min', team: team, x: x, y: y === undefined ? 500 : y, hp: 200, mhp: 200, ln: 0 }); S.units.push(w); return w; };
  X.tower = function (team, o) { return S.structs.find(function (s) { return s.team === team && s.o === (o || 0); }); };
  return X;
}

test('difficulty: your CPU teammates play at the difficulty you pick, as the enemy team does, but never below Normal', function () {
  ['easy', 'normal', 'hard'].forEach(function (d) {
    const X = stage({ human: 0, diff: d }), DIFF = X.get('DIFF'), D = DIFF[d], mates = d === 'easy' ? DIFF.normal : D; // v117: Easy's teammates play Normal
    assert.strictEqual(X.S.dif[0], mates); assert.strictEqual(X.S.dif[1], D);
    X.S.mons.forEach(function (m) { if (m.ai) assert.strictEqual(m.ai.D, m.team === 0 ? mates : D, m.M.name); });
    assert.strictEqual(X.S.mons.filter(function (m) { return m.ai; }).length, 5);
  });
  const X = stage({ diff: 'easy', diffRed: 'hard' }), DIFF = X.get('DIFF'); // CPU against CPU (tools/sim.js): a difficulty a side
  assert.strictEqual(X.blue[0].ai.D, DIFF.easy); assert.strictEqual(X.red[0].ai.D, DIFF.hard);
  // Survival has no enemy team: the difficulty is the hordes' strength, and the player's teammates stay on Normal
  const G = load(), pk = picker(4), S = G.newMatch({ blue: [pk(G), pk(G), pk(G)], red: [], human: 0, diff: 'hard', mode: 'survival', seed: 5 });
  S.mons.forEach(function (m) { if (m.ai) assert.strictEqual(m.ai.D, G.get('DIFF').normal, m.M.name); });
  assert.strictEqual(S.hk, 1.25, 'Hard hordes');
});

test('health that counts a burn and poison: what they will still take is already gone', function () {
  const X = stage(), u = X.mel, eff = X.get('effHp');
  u.hp = u.mhp; assert.strictEqual(eff(u), u.mhp);
  u.sts[5] = 300; assert.ok(Math.abs(eff(u) - u.mhp * 0.9) < 0.01, 'poison: 1% ten times');
  u.sts[5] = 0; u.sts[4] = 240; assert.ok(Math.abs(eff(u) - u.mhp * 0.94) < 0.01, 'a burn: 0.75% eight times');
  u.sts[5] = 300; u.hp = u.mhp * 0.1; assert.strictEqual(eff(u), 1, 'they never knock out');
  // the real thing: a poisoned Pokémon left alone for its five seconds loses that much
  u.sts[4] = 0; u.sts[5] = 300; u.hp = u.mhp; const want = eff(u); X.only(u); X.put(u, 1000, 500);
  for (let i = 0; i < 300; i++) { u.sts[5] > 0 && X.get('tickStatus')(X.S, u); X.S.t++; }
  assert.ok(Math.abs(u.hp - want) < 0.01, u.hp + ' against ' + want);
  // and it retreats on that: at 31% it stays, at 31% with a poison that will take 10% it goes
  const Y = stage(), v = Y.mel; Y.only(v); Y.put(v, 1700, 500, 0.31);
  Y.think(v); assert.strictEqual(v.ai.mode, 'lane');
  v.sts[5] = 300; Y.think(v); assert.strictEqual(v.ai.mode, 'back');
});

test('fight or not: by the strength of everyone there, not the target alone', function () {
  const X = stage(), u = X.mel, a = X.red[0], b = X.red[1];
  X.only(u, a); X.put(u, 1800, 500, 1); X.put(a, 1885, 500, 0.5);
  let inp = X.think(u); assert.strictEqual(inp.target, a.id); assert.ok(inp.basic && inp.mx > 0.5, 'one enemy at half health: it goes in');
  // the same enemy with a healthy teammate beside it: no
  X.only(u, a, b); X.put(b, 1950, 500, 1);
  inp = X.think(u); assert.ok(inp.mx < 0, 'it does not walk in: ' + inp.mx);
  assert.ok(inp.basic && inp.target === a.id, 'but swings at the one within its reach as it goes');
  // with a teammate of its own beside it, it does
  const m = X.blue[1]; X.only(u, a, b, m); X.put(m, 1760, 500, 1);
  inp = X.think(u); assert.ok(inp.target === a.id && inp.mx > 0.5, 'two against two, one of theirs hurt');
  // a teammate that is running doesn't count
  m.ai.mode = 'back'; inp = X.think(u); assert.ok(inp.mx < 0);
  // a ready Ultimate, held items and a shield all count for the enemy
  const pow = X.get('fightPow'), p0 = pow(X.S, a);
  a.items = [{ k: 'band', l: 3 }]; const p1 = pow(X.S, a); assert.ok(p1 > p0);
  a.ultOn = true; a.ult = 100; const p2 = pow(X.S, a); assert.ok(p2 > p1);
  a.shield = 100; const p3 = pow(X.S, a); assert.ok(p3 > p2);
  a.cds[0] = 200; assert.ok(pow(X.S, a) < p3, 'every move on cooldown counts against');
});

test('outnumbered: it gives ground towards its own tower, and runs when two or more are close', function () {
  const X = stage(), u = X.mel, R = X.red;
  X.only(u, R[0], R[1], R[2]); X.put(u, 1800, 500, 1); X.put(R[0], 2330, 440, 1); X.put(R[1], 2340, 500, 1); X.put(R[2], 2330, 560, 1);
  X.minion(0, 1900); u.ai.jungle = X.S.t + 400; // its wave is ahead of it: left alone, it would follow it
  let inp = X.think(u);
  assert.ok(inp.mx < -0.5, 'three healthy enemies in sight, 530 away: back towards its tower'); assert.strictEqual(u.ai.jungle, 0, 'a camp can wait');
  assert.strictEqual(u.ai.mode, 'lane', 'giving ground is not a retreat home');
  // one enemy that far is no reason
  X.only(u, R[0]); inp = X.think(u); assert.ok(inp.mx > 0.5, 'one enemy: it follows its wave (' + inp.mx + ')');
  // beside its own tower it holds against two
  X.only(u, R[0], R[1]); X.put(u, 1400, 500, 1); X.put(R[0], 1900, 470, 1); X.put(R[1], 1900, 530, 1);
  inp = X.think(u); assert.ok(!(inp.mx < -0.5), 'beside its tower it stays: ' + inp.mx);
  // two of three close: it runs for home, with its escape move if it has one
  X.only(u, R[0], R[1], R[2]); X.put(u, 1800, 500, 1); X.put(R[0], 2100, 460, 1); X.put(R[1], 2100, 540, 1); X.put(R[2], 2300, 500, 1);
  inp = X.think(u); assert.ok(inp.mx < -0.5);
});

test('under an enemy tower: a dive only for one nearly out, in good health, while its minions hold the tower', function () {
  const X = stage(), u = X.mel, a = X.red[0], tw = X.tower(1);
  X.only(u, a); X.put(u, tw.x - 360, 500, 1); X.put(a, tw.x - 100, 500, 0.2);
  let inp = X.think(u); assert.ok(inp.target !== a.id && !(inp.mx > 0.3), 'no minions: it stays out (' + inp.mx + ')');
  const mn = X.minion(0, tw.x - 150);
  inp = X.think(u); assert.ok(inp.mx > 0.5 && inp.target === a.id, 'its minions under the tower: in it goes');
  u.hp = u.mhp * 0.45; inp = X.think(u); assert.notStrictEqual(inp.target, a.id, 'not below half health');
  u.hp = u.mhp; a.hp = a.mhp * 0.6; inp = X.think(u); assert.notStrictEqual(inp.target, a.id, 'not for one at 60%');
  a.hp = a.mhp * 0.2; tw.tgt = u.id; X.put(u, tw.x - 330, 500, 1); inp = X.think(u); assert.ok(inp.mx < -0.5, 'not once the tower is on it: ' + inp.mx);
  tw.tgt = 0; mn.dead = true;
  // a ranged Pokémon that can reach it from outside the tower's reach shoots from there
  const r = X.rng; X.only(r, a); X.put(r, tw.x - 360, 500, 1); X.put(a, tw.x - 150, 500, 0.2);
  inp = X.think(r); assert.ok(inp.basic && inp.target === a.id && !(inp.mx > 0.3), 'from outside: ' + inp.mx);
});

test('under an enemy tower: once the tower aims at it, it walks out, unless the enemy is nearly out', function () {
  const X = stage(), u = X.mel, m = X.blue[1], a = X.red[0], tw = X.tower(1);
  X.only(u, m, a); X.put(u, tw.x - 200, 500, 1); X.put(m, tw.x - 280, 440, 1); X.put(a, tw.x - 130, 500, 0.5); tw.tgt = u.id; X.minion(0, tw.x - 150);
  let inp = X.think(u); assert.ok(inp.mx < -0.5, 'out of the tower it goes: ' + inp.mx);
  a.hp = a.mhp * 0.1; inp = X.think(u); assert.ok(inp.target === a.id && inp.mx > 0.5, 'one swing from the KO: it finishes');
  // carrying energy for the goal, it stays as before (the goal is under the tower)
  a.hp = a.mhp * 0.5; u.energy = 10; inp = X.think(u); assert.ok(inp.mx > 0.5, 'with energy to score: ' + inp.mx);
  // not shot at, but hitting the tower with an enemy coming at it that it won't fight there: out it steps, without a swing
  u.energy = 0; tw.tgt = 0; inp = X.think(u); assert.ok(inp.mx < -0.5 && !inp.basic, 'an enemy on it under their tower: ' + inp.mx);
  X.put(a, tw.x + 250, 500, 0.5); inp = X.think(u); assert.ok(!(inp.mx < -0.5), 'the enemy far behind the tower: it stays');
});

test('target choice: the fragile before the sturdy, one that can be finished first, and no flipping between two', function () {
  const X = stage(), u = X.mel, ar = X.red[0], df = X.red[2], m = X.blue[1];
  assert.strictEqual(df.cls, 'Defender'); assert.strictEqual(ar.cls, 'All-Rounder');
  X.only(u, m, ar, df); X.put(u, 1800, 500, 1); X.put(m, 1780, 440, 1); X.put(df, 1900, 500, 1); X.put(ar, 1940, 520, 1);
  X.think(u); assert.strictEqual(u.ai.foe, ar.id, 'the All-Rounder a little further, not the Defender in front');
  // already on the Defender, it stays on it rather than turn for so little
  u.ai.foe = df.id; X.think(u); assert.strictEqual(u.ai.foe, df.id);
  // one it can finish now comes first
  u.ai.foe = 0; const burst = X.get('burst'); df.hp = Math.round(burst(X.S, u, df)) - 5; ar.hp = Math.round(burst(X.S, u, ar)) + 30;
  X.think(u); assert.strictEqual(u.ai.foe, df.id, 'the Defender, within one burst of a KO, before the All-Rounder just out of one');
  // and one under its tower last
  const tw = X.tower(1); df.hp = df.mhp; ar.hp = ar.mhp; X.put(u, tw.x - 520, 500, 1); X.put(m, tw.x - 540, 440, 1); X.put(ar, tw.x - 200, 500, 1); X.put(df, tw.x - 330, 300, 1); u.ai.foe = 0;
  X.think(u); assert.strictEqual(u.ai.foe, df.id, 'the Defender outside the tower, not the All-Rounder under it');
});

test('kiting: a ranged Pokémon keeps a melee one at the end of its reach, shooting as it steps away', function () {
  const X = stage(), u = X.rng, a = X.red[0];
  assert.ok(u.range > 200 && a.range < 100);
  X.only(u, a); X.put(u, 1600, 500, 1); X.put(a, 1750, 500, 0.8);
  let inp = X.think(u); assert.ok(inp.basic && inp.target === a.id && inp.mx < -0.5, 'it backs away from one 150 off: ' + inp.mx);
  X.put(a, 1600 + u.range + a.r - 10, 500); inp = X.think(u); assert.ok(inp.basic && Math.abs(inp.mx) < 0.01, 'at the end of its reach it stands and shoots');
  X.put(a, 2000, 500); inp = X.think(u); assert.ok(inp.mx > 0.5, 'and follows one that leaves');
  // against another ranged Pokémon it holds its ground as before
  const Y = stage(), v = Y.rng, w = Y.red[0]; w.range = v.range; Y.only(v, w); Y.put(v, 1800, 500, 1); Y.put(w, 1990, 500, 0.8);
  inp = Y.think(v); assert.ok(inp.target === w.id && Math.abs(inp.mx) < 0.01, 'no stepping back from an equal reach at 190');
  // with the wall behind it, it steps towards home instead
  X.put(u, 1600, 130, 1); X.put(a, 1600, 280, 0.8); inp = X.think(u); assert.ok(inp.mx < -0.3, 'the forest is behind it: towards home (' + inp.mx + ', ' + inp.my + ')');
});

test('aim: a move is aimed where a walking enemy will be, and at a standing one where it is', function () {
  const X = stage(), u = X.rng, a = X.red[0];
  X.only(u, a); X.put(u, 1800, 500, 1); X.put(a, 2000, 500, 0.8); assert.ok(u.mv[0] && X.get('moveRange')(u.mv[0]) > 250);
  let inp = X.think(u); assert.strictEqual(inp.cast, 0); assert.ok(Math.abs(inp.aim.y) < 0.001 && inp.aim.id === a.id, 'standing: straight at it');
  a.moving = true; a.fx = 0; a.fy = -1; inp = X.think(u);
  assert.strictEqual(inp.cast, 0); assert.ok(inp.aim.y < -0.03 && inp.aim.x > 0.9, 'walking up: ahead of it (' + inp.aim.y.toFixed(3) + ')');
  assert.ok(Math.abs(Math.hypot(inp.aim.x, inp.aim.y) - 1) < 1e-9); assert.ok(inp.aim.d > 200);
});

test('aim: an enemy that has gone out of sight is not homed on', function () {
  const X = stage(), u = X.rng, a = X.red[0], b = X.red[1], S = X.S;
  X.only(u, a, b); X.put(u, 1800, 500, 1); X.put(a, 2000, 500, 1); X.put(b, 1900, 560, 1);
  assert.ok(X.get('startCast')(S, u, 0, { x: 1, y: 0, d: 200, id: a.id })); assert.strictEqual(u.cast.tid, a.id);
  u.cast = null; u.cds[0] = 0; S.fog = true; a.vis = [0, 1]; // out of blue's sight
  assert.ok(X.get('hidden')(S, 0, a));
  assert.ok(X.get('startCast')(S, u, 0, { x: 1, y: 0, d: 200, id: a.id })); assert.notStrictEqual(u.cast.tid, a.id);
  assert.ok(u.cast.ax > 0.9, 'the move still goes where it was aimed');
});

test('dodging: not into an enemy tower\'s reach or a wall', function () {
  const X = stage(), u = X.mel, a = X.red[0], tw = X.tower(1), MOVES = X.get('MOVES');
  const shot = MOVES.find(function (m) { return m.n === 'Ember'; }), sure = Object.assign({}, X.get('DIFF').hard, { dodge: 1 });
  const cast = function () { a.cast = { s: 0, mv: shot, t: 6, t0: 8, ax: 0, ay: 1, tx: a.x, ty: a.y + 260, tid: u.id }; u.ai.dseen = null; return X.think(u); };
  X.only(u, a); u.ai.D = sure; X.put(u, tw.x - 345, 500, 1); X.put(a, tw.x - 345, 200, 1);
  // a shot coming straight down at it: by the side it stands on it would step right, into the tower's reach
  let inp = cast(); assert.ok(inp.mx < -0.9, 'left, away from the tower: ' + inp.mx);
  tw.dead = true; inp = cast(); assert.ok(inp.mx > 0.9, 'with the tower gone, right as before');
  tw.dead = false;
  // and beside the forest's edge, away from it
  X.put(u, 1600, 852, 1); X.put(a, 1300, 850, 1); // just below the shot's line: by its side it would step down
  a.cast = { s: 0, mv: shot, t: 6, t0: 8, ax: 1, ay: 0, tx: 1600, ty: 850, tid: u.id }; u.ai.dseen = null; inp = X.think(u);
  assert.ok(inp.my < -0.9, 'up, not down into the trees: ' + inp.my);
  X.put(u, 1600, 502, 1); X.put(a, 1300, 500, 1);
  a.cast = { s: 0, mv: shot, t: 6, t0: 8, ax: 1, ay: 0, tx: 1600, ty: 500, tid: u.id }; u.ai.dseen = null; inp = X.think(u);
  assert.ok(inp.my > 0.9, 'in the open, down as before: ' + inp.my);
});

test('retreating: a berry only if it gets there first and no enemy tower covers it; a chaser only when it is alone', function () {
  const X = stage(), u = X.mel, a = X.red[0], b = X.red[1], S = X.S;
  S.berries.forEach(function (o) { o.at = 0; }); // all ripe
  // the berry at (2650, 700) is under red's second tower
  X.only(u); X.put(u, 2450, 700, 0.3); u.ai.mode = 'back'; u.lastHurt = S.t;
  let inp = X.think(u); assert.ok(inp.mx < -0.5, 'home, not to the berry under the tower: ' + inp.mx);
  X.tower(1, 1).dead = true; u.lastHurt = S.t; inp = X.think(u); assert.ok(inp.mx > 0.5, 'with that tower gone it takes the berry');
  // the berry at (950, 700), with an enemy nearer to it
  X.only(u, a); X.put(u, 1300, 700, 0.3); X.put(a, 900, 760, 1); u.lastHurt = S.t; u.ai.mode = 'back';
  inp = X.think(u); assert.ok(inp.my < -0.05, 'not the berry an enemy is nearer to: ' + inp.mx + ', ' + inp.my);
  X.put(a, 1700, 700, 1); u.lastHurt = S.t; u.ai.mode = 'back'; inp = X.think(u); assert.ok(Math.abs(inp.my) < 0.05 && inp.mx < -0.9, 'the enemy behind it: the berry on the way');
  // a weak chaser: it turns on it when no other enemy is about, and keeps running when one is
  X.only(u, a); X.put(u, 1500, 500, 0.25); X.put(a, 1560, 500, 0.08); u.lastHurt = S.t; u.ai.mode = 'back';
  inp = X.think(u); assert.ok(inp.mx > 0.5 && inp.target === a.id, 'alone with a weaker chaser: it turns');
  X.only(u, a, b); X.put(b, 2300, 500, 1); u.lastHurt = S.t; u.ai.mode = 'back';
  inp = X.think(u); assert.ok(inp.mx < -0.5 && inp.basic && inp.target === a.id, 'another enemy 800 away: it keeps going, swinging back');
});

test('estimates: what a hit would do is within the real hit\'s spread', function () {
  const X = stage(), u = X.rng, a = X.red[2], S = X.S, est = X.get('estDmg'), hurt = X.get('hurt'), hitOpts = X.get('hitOpts');
  X.only(u, a); X.put(u, 1800, 500, 1); X.put(a, 1900, 500, 1);
  [{ t: -1, sp: false, pow: 60, kind: 'basic' }, { t: -1, sp: true, pow: 60, kind: 'basic' }, hitOpts(u, u.mv[0])].forEach(function (o) {
    const e = est(S, u, a, o);
    for (let i = 0; i < 8; i++) { a.hp = a.mhp = 99999; a.shield = 0; a.sts.fill(0); const d = hurt(S, u, a, Object.assign({}, o)); assert.ok(d >= e * 0.9 && d <= e * 1.1, d + ' against an estimate of ' + e.toFixed(1)); }
  });
});

// A 5 v 5 on the Rift. Blue's base is bottom-left, red's top-right; blue's outer mid tower stands at (1451, 2149).
function riftStage() {
  const G = load(), pk = picker(5), b = [], r = [];
  for (let i = 0; i < 5; i++) { b.push(pk(G)); r.push(pk(G)); }
  const S = G.newMatch({ blue: b, red: r, human: -1, minutes: 15, seed: 5, map: 'rift' }); S.intro = 0;
  return { G: G, S: S, get: G.get, blue: S.mons.filter(function (m) { return m.team === 0; }), red: S.mons.filter(function (m) { return m.team === 1; }) };
}
// Walks m to (x, y) by the way route() gives it, and returns how close it came to each enemy tower's reach (below 0: inside).
function walk(X, m, x, y, shy) {
  const S = X.S, route = X.get('route'), moveUnit = X.get('moveUnit'), towerRange = X.get('towerRange');
  let worst = 1e9, n = 0;
  for (; n < 4000 && Math.hypot(m.x - x, m.y - y) > 60; n++) {
    const w = route(S, m, x, y, shy), l = Math.hypot(w.x - m.x, w.y - m.y) || 1; moveUnit(S, m, (w.x - m.x) / l * 3, (w.y - m.y) / l * 3); S.t++;
    S.structs.forEach(function (s) { if (s.team !== m.team && s.k !== 'inhib' && !s.dead) worst = Math.min(worst, Math.hypot(s.x - m.x, s.y - m.y) - towerRange(s)); });
  }
  return { worst: worst, steps: n, there: Math.hypot(m.x - x, m.y - y) <= 60 };
}

test('the way there: a CPU Pokémon goes round an enemy tower\'s reach, where minions and wild Pokémon walk straight on', function () {
  // a red Pokémon in blue's jungle below the mid lane, heading home: the short way is past blue's outer mid tower
  const from = { x: 1631, y: 2586 };
  let X = riftStage(), m = X.red[0], home = X.get('MAP').bases[1]; m.x = from.x; m.y = from.y;
  const plain = walk(X, m, home.x, home.y, false); assert.ok(plain.there); assert.ok(plain.worst < 0, 'the short way passes under the tower: ' + plain.worst.toFixed(0));
  X = riftStage(); m = X.red[0]; m.x = from.x; m.y = from.y;
  const shy = walk(X, m, home.x, home.y, true); assert.ok(shy.there, 'it still gets home');
  assert.ok(shy.worst > 0, 'and never under a tower: ' + shy.worst.toFixed(0)); assert.ok(shy.steps < plain.steps * 1.6, 'by a way not much longer: ' + shy.steps + ' steps against ' + plain.steps);
  // where it has to end under a tower (to hit it), it goes in as before
  X = riftStage(); m = X.blue[0]; const tw = X.S.structs.find(function (s) { return s.team === 1 && s.k === 'tow' && s.ln === 1 && s.o === 0; }); m.x = 1500; m.y = 2100;
  const inn = walk(X, m, tw.x - 60, tw.y + 60, true); assert.ok(inn.there && inn.worst < 0);
  // a straight line in the open that cuts through a tower's reach is not taken
  const cuts = X.get('cuts'), D = [1000, 1000, 300];
  assert.ok(cuts(D, 500, 1000, 1500, 1000)); assert.ok(!cuts(D, 500, 1400, 1500, 1400)); assert.ok(!cuts(D, 900, 1000, 1500, 1000), 'starting inside: out by the short way');
  assert.ok(!cuts(D, 500, 1000, 1100, 1000), 'ending inside'); assert.ok(!cuts(D, 500, 1000, 600, 1000), 'a short step nowhere near');
});

// ----- moves and Ultimates (v58) -----
// Gives u a move of kind k in slot s (the first in the game's list that `ok` accepts), ready to use.
function give(X, u, s, k, ok) {
  const MOVES = X.get('MOVES'), i = MOVES.findIndex(function (m) { return m.k === k && (!ok || ok(m)); }); assert.ok(i >= 0, 'a ' + k + ' move');
  u.mv[s] = X.get('mvObj')(i); u.cds[s] = 0; return u.mv[s];
}
// Gives u an Ultimate of kind k, charged. Hard never holds one back by chance, so what it does is the rule alone.
function giveUlt(X, u, k, p) {
  u.ultMv = { n: 'Test', t: 0, p: p || 180, k: k, sp: false, drain: 0, ail: 0, ch: 0, ult: true, q: X.get('UQ')[k] }; u.ultOn = true; u.ult = 100; u.ai.D = X.get('DIFF').hard; return u.ultMv;
}
function moves(X, u, foe, hold) { const inp = X.get('idleInp')(); X.get('fightMoves')(X.S, u, foe, inp, hold); return inp; }

test('the team-heal Ultimate: for two or more hurt teammates or to save itself, never because an enemy is hurt', function () {
  const X = stage(), u = X.rng, mate = X.mel, a = X.red[0], S = X.S, sup = function () { const inp = X.get('idleInp')(); X.get('supportCast')(S, u, inp); return inp.cast; };
  X.only(u, mate, a); X.put(u, 1600, 500, 1); X.put(mate, 1650, 560, 1); X.put(a, 1750, 500, 0.3); giveUlt(X, u, 'rally', 90); u.mv[1] = null;
  give(X, u, 0, 'shot', function (m) { return m.p > 0; });
  assert.notStrictEqual(moves(X, u, a).cast, 2, 'an enemy at 30% is no reason'); assert.strictEqual(sup(), -1);
  X.put(u, 1600, 500, 0.45); assert.strictEqual(sup(), -1, 'one hurt: not yet');
  X.put(mate, 1650, 560, 0.45); assert.strictEqual(sup(), 2, 'two below half');
  X.put(mate, 1650, 560, 1); X.put(u, 1600, 500, 0.25); assert.strictEqual(sup(), 2, 'to save itself, with an enemy on it');
  X.put(a, 2600, 500, 0.3); assert.strictEqual(sup(), -1, 'nobody near: it keeps it');
});

test('a damaging Ultimate: by what it would do', function () {
  const X = stage(), u = X.rng, a = X.red[0], b = X.red[1], S = X.S, ultNow = X.get('ultNow'), est = X.get('mvEst');
  X.only(u, a); X.put(u, 1600, 500, 1); X.put(a, 1800, 500, 1); giveUlt(X, u, 'shot'); u.mv[0] = u.mv[1] = null;
  const e = est(S, u, a, u.ultMv); assert.ok(e > 20);
  const hp = function (left, max) { a.mhp = max; a.hp = left; a.shield = 0; a.sts.fill(0); };
  hp(e * 10, e * 10); assert.strictEqual(ultNow(S, u, a), null, 'a healthy enemy it would barely scratch, one against one');
  assert.strictEqual(moves(X, u, a).cast, -1);
  hp(e * 0.9, e * 10); assert.ok(ultNow(S, u, a), 'it would knock it out'); assert.strictEqual(moves(X, u, a).cast, 2);
  hp(e * 4, e * 10); assert.ok(ultNow(S, u, a), 'below 70%, and a fifth of what is left');
  hp(e * 6, e * 10); assert.strictEqual(ultNow(S, u, a), null, 'below 70%, but too little of what is left');
  hp(e * 3, e * 3); assert.ok(ultNow(S, u, a), 'a healthy enemy in a fight it has taken up: a third of its health at once');
  assert.strictEqual(ultNow(S, u, a, true), null, 'but not while it backs away');
  u.hp = Math.round(u.mhp * 0.2); assert.ok(ultNow(S, u, a, true), 'unless it is about to go down: use it'); u.hp = u.mhp;
  hp(e * 4, e * 4); assert.strictEqual(ultNow(S, u, a), null, 'a quarter of a healthy enemy: kept for later');
  hp(e * 0.9, e * 10); a.shield = e * 1.2; assert.strictEqual(ultNow(S, u, a), null, 'a shield that would soak it all');
  a.shield = 0; a.air = { t: 0, T: 30 }; assert.strictEqual(ultNow(S, u, a), null, 'in the air'); a.air = null;
  S.fog = true; a.vis = [0, 1]; assert.strictEqual(ultNow(S, u, a), null, 'out of sight'); S.fog = false;
  X.put(a, 2300, 500); assert.strictEqual(ultNow(S, u, a), null, 'out of reach'); X.put(a, 1800, 500);
  const w = X.minion(1, 1700, 500); assert.strictEqual(ultNow(S, u, w), null, 'never on a minion');
  // one that would carry it to the enemy is kept while it backs away
  giveUlt(X, u, 'dash'); X.put(a, 1700, 500); hp(1, e * 10); assert.ok(ultNow(S, u, a)); assert.strictEqual(ultNow(S, u, a, true), null);
  // two enemies together: one that falls on a spot goes between them
  giveUlt(X, u, 'rain'); X.only(u, a, b); X.put(a, 1800, 460); hp(e * 10, e * 10); X.put(b, 1800, 560, 1);
  const U = ultNow(S, u, a); assert.ok(U && Math.abs(U.x - 1800) < 1 && Math.abs(U.y - 510) < 1, 'aimed between the two');
  const inp = moves(X, u, a); assert.strictEqual(inp.cast, 2); assert.ok(Math.abs(inp.aim.y - 10 / Math.hypot(200, 10)) < 1e-6);
  assert.strictEqual(X.get('ultCatch')(S, u, a).n, 2); X.put(b, 1800, 900); assert.strictEqual(X.get('ultCatch')(S, u, a).n, 1);
});

test('move choice: by what each move is for, not by its slot', function () {
  const X = stage(), u = X.mel, a = X.red[2], S = X.S, canAil = X.get('canAil');
  X.only(u, a); X.put(u, 1600, 500, 1); X.put(a, 1640, 500, 1); a.mhp = a.hp = 50000; u.ultOn = false;
  // a status move goes on one that can take it and doesn't have it
  give(X, u, 0, 'melee', function (m) { return m.p > 0 && !m.ail; }); const hex = give(X, u, 1, 'hex', function (m) { return m.ail === 1; });
  assert.ok(canAil(a, 1)); assert.strictEqual(moves(X, u, a).cast, 1, 'the status first');
  a.sts[1] = 100; assert.ok(!canAil(a, 1)); assert.strictEqual(moves(X, u, a).cast, 0, 'it already has it: the damage');
  a.sts[1] = 0; const ty = a.ty; a.ty = [X.get('T_ELEC')]; assert.ok(!canAil(a, hex.ail)); assert.strictEqual(moves(X, u, a).cast, 0, 'it can\'t be paralysed: the damage'); a.ty = ty;
  a.hp = 1; assert.strictEqual(moves(X, u, a).cast, 0, 'a knock-out comes before anything'); a.hp = a.mhp;
  // a shield only when something can hit it
  give(X, u, 1, 'guard'); u.cds[0] = 999; assert.strictEqual(moves(X, u, a).cast, 1, 'an enemy on it');
  X.put(a, 2100, 500); assert.strictEqual(moves(X, u, a).cast, -1, 'nothing can hit it: kept');
  // a power-up when its hits are about to land, a speed-up to close in or get away
  give(X, u, 1, 'power'); assert.strictEqual(moves(X, u, a).cast, -1, 'too far to hit'); X.put(a, 1700, 500); assert.strictEqual(moves(X, u, a).cast, 1);
  assert.strictEqual(moves(X, u, a, true).cast, -1, 'not while backing away');
  give(X, u, 1, 'haste'); X.put(a, 1640, 500); assert.strictEqual(moves(X, u, a).cast, -1, 'already on it'); X.put(a, 1900, 500); assert.strictEqual(moves(X, u, a).cast, 1, 'to close in');
  X.put(a, 1640, 500); assert.strictEqual(moves(X, u, a, true).cast, 1, 'to get away');
  // a heal below 70%, or to shake off a status
  give(X, u, 1, 'heal'); assert.strictEqual(moves(X, u, a).cast, -1); u.hp = Math.round(u.mhp * 0.6); assert.strictEqual(moves(X, u, a).cast, 1);
  u.hp = Math.round(u.mhp * 0.85); assert.strictEqual(moves(X, u, a).cast, -1); u.sts[1] = 100; assert.strictEqual(moves(X, u, a).cast, 1, 'paralysed: the heal cleanses');
  // of two damaging moves, the one that does more
  u.sts[1] = 0; u.hp = u.mhp; const weak = give(X, u, 0, 'melee', function (m) { return m.p > 0 && m.p <= 40; }), strong = give(X, u, 1, 'melee', function (m) { return m.p >= 80; });
  const est = X.get('mvEst'), e0 = est(S, u, a, weak), e1 = est(S, u, a, strong); assert.ok(e0 !== e1); assert.strictEqual(moves(X, u, a).cast, e1 > e0 ? 1 : 0);
  u.mv[0] = strong; u.mv[1] = weak; assert.strictEqual(moves(X, u, a).cast, e1 > e0 ? 0 : 1, 'whichever slot it is in');
  // while it backs away it doesn't pull the enemy to it
  give(X, u, 1, 'hook'); u.cds[0] = 999; X.put(a, 1800, 500); assert.strictEqual(moves(X, u, a).cast, 1); assert.strictEqual(moves(X, u, a, true).cast, -1);
});

test('Supporters: a heal for a teammate low once its poison has run, or held by sleep with an enemy near; Aid goes to the same one', function () {
  const X = stage(), u = X.rng, mate = X.mel, other = X.blue[1], a = X.red[0], S = X.S, sup = function () { const inp = X.get('idleInp')(); X.get('supportCast')(S, u, inp); return inp.cast; };
  X.only(u, mate, other, a); X.put(u, 1500, 500, 1); X.put(mate, 1560, 500, 0.64); X.put(other, 1500, 440, 0.62); X.put(a, 2600, 500, 1); give(X, u, 0, 'heal'); u.mv[1] = null; u.ultOn = false;
  assert.strictEqual(sup(), -1, 'both above 60%');
  mate.sts[5] = 300; assert.ok(X.get('effHp')(mate) < mate.mhp * 0.6); assert.strictEqual(sup(), 0, 'the poison will take it below');
  // Aid: the one that will be lowest, not the one lowest now
  let healed = null; const hp0 = [mate.hp, other.hp]; X.get('aid')(S, u); healed = mate.hp > hp0[0] ? mate : other.hp > hp0[1] ? other : null; assert.strictEqual(healed, mate);
  mate.sts[5] = 0; X.put(mate, 1560, 500, 1); X.put(other, 1500, 440, 1); assert.strictEqual(sup(), -1);
  mate.sts[2] = 60; assert.strictEqual(sup(), -1, 'asleep, but nobody near it'); X.put(a, 1800, 500); assert.strictEqual(sup(), 0, 'asleep with an enemy near: the heal wakes it');
});

test('a move that would knock out an enemy in reach is used even when it isn\'t fighting it', function () {
  // an enemy under its own tower, which it won't go in for: a shot from outside the tower's reach still finishes it
  const X = stage(), u = X.rng, a = X.red[0], S = X.S, tw = X.tower(1);
  X.only(u, a); X.put(u, tw.x - 370, 500, 1); X.put(a, tw.x - 50, 500, 1); u.ultOn = false; u.mv[1] = null;
  const mv = give(X, u, 0, 'shot', function (m) { return m.p >= 60; }); assert.ok(X.get('moveRange')(mv) > 330);
  let inp = X.think(u); assert.strictEqual(inp.cast, -1, 'a healthy enemy under its tower: left alone');
  a.hp = 1; inp = X.think(u); assert.strictEqual(inp.cast, 0, 'nearly out and in reach'); assert.strictEqual(inp.aim.id, a.id);
  assert.ok(Math.hypot(u.x - tw.x, u.y - tw.y) > X.get('towerRange')(tw), 'from outside the tower\'s reach');
  // and nothing that would carry it in
  const fin = function () { const i2 = X.get('idleInp')(); X.get('finisher')(S, u, a, i2); return i2.cast; };
  assert.strictEqual(fin(), 0); give(X, u, 0, 'dash', function (m) { return m.p > 0; }); X.put(a, u.x + 100, 500); a.hp = 1; assert.strictEqual(fin(), -1, 'not a dash');
});

// ----- battle items and upgrades (v59) -----
test('a CPU\'s battle item: its class\'s, a Full Heal against a team of statuses, an X Speed for a melee All-Rounder that can\'t close in', function () {
  const X = stage(), S = X.S, MOVES = X.get('MOVES'), cpuBi = X.get('cpuBi'), CARRY = X.get('CARRY'), ar = X.mel, at = X.rng;
  const idx = function (ok) { const out = []; MOVES.forEach(function (m, i) { if (ok(m)) out.push(i); }); return out; };
  const plain = idx(function (m) { return m.p > 0 && !m.ail && !CARRY[m.k] && m.k === 'melee'; }), ail = idx(function (m) { return m.ail > 0; }), dash = idx(function (m) { return m.k === 'dash'; });
  const kit = function (m, a) { m.kit = { a: a[0], b: a[1], opts: [[a[2]], [a[3]]], ult: m.kit.ult }; };
  assert.strictEqual(ar.cls, 'All-Rounder'); assert.strictEqual(at.cls, 'Attacker');
  X.red.forEach(function (m) { kit(m, plain); }); kit(ar, dash.slice(0, 2).concat(plain.slice(0, 2)));
  assert.strictEqual(cpuBi(S, ar), 'potion', 'no statuses to fear, and a dash to close in with');
  kit(ar, plain); assert.strictEqual(cpuBi(S, ar), 'xspeed', 'melee with nothing to close in with');
  assert.strictEqual(cpuBi(S, at), 'xattack', 'an Attacker keeps its own');
  kit(X.red[0], ail); assert.strictEqual(cpuBi(S, ar), 'xspeed', 'one of three deals in statuses: not enough');
  kit(X.red[1], ail); assert.strictEqual(cpuBi(S, ar), 'fullheal', 'two of three'); assert.strictEqual(cpuBi(S, at), 'xattack');
  // a pick that names an item keeps it, and the player's own is theirs
  const G = load(), pk = picker(4), b = [pk(G), pk(G), pk(G)], r = [pk(G), pk(G), pk(G)]; b[1] = Object.assign({}, b[1], { bi: 'balloon' }); b[0] = Object.assign({}, b[0], { bi: 'fullheal' });
  const S2 = G.newMatch({ blue: b, red: r, human: 0, seed: 5 }); assert.strictEqual(S2.mons[0].bi, 'fullheal'); assert.strictEqual(S2.mons[1].bi, 'balloon');
  S2.mons.forEach(function (m) { assert.ok(G.BITEMS[m.bi], m.M.name + ' has a battle item'); });
});

test('using a battle item: each at the moment it is for', function () {
  const X = stage(), u = X.mel, a = X.red[0], S = X.S, MAP = X.get('MAP');
  const use = function (k) { u.bi = k; u.biCd = 0; const inp = X.get('idleInp')(); inp.mx = u.imx || 0; inp.my = u.imy || 0; X.get('cpuItem')(S, u, inp); return inp; };
  X.only(u, a); u.ultOn = false; u.ai.mode = 'lane'; u.lastHurt = -9999;
  // a Potion: hurt with an enemy near, but not two seconds from its own base
  X.put(u, 1600, 500, 0.4); X.put(a, 1800, 500, 1); assert.ok(use('potion').item);
  X.put(u, MAP.bases[0].x + MAP.baseR + 60, 500, 0.4); X.put(a, u.x + 300, 500, 1); assert.ok(!use('potion').item, 'the base will heal it');
  u.hp = Math.round(u.mhp * 0.15); u.lastHurt = S.t; assert.ok(use('potion').item, 'unless it is going down now'); u.lastHurt = -9999;
  // an X Defense: before the hit
  X.put(u, 1600, 500, 0.75); X.put(a, 1900, 500, 1); assert.ok(!use('xdefense').item, 'nothing coming');
  a.cast = { s: 0, mv: { p: 80, k: 'shot', q: {} }, t: 5, t0: 8, ax: -1, ay: 0, tx: u.x, ty: u.y, tid: u.id }; assert.ok(!use('xdefense').item, 'a move winding up at it, at 75%: not worth it yet');
  u.hp = Math.round(u.mhp * 0.55); assert.ok(use('xdefense').item, 'below 60%: before it lands'); u.hp = Math.round(u.mhp * 0.75);
  a.cast.s = 2; assert.ok(use('xdefense').item, 'an Ultimate winding up at it'); a.cast = null;
  const tw = X.tower(1); X.put(u, tw.x - 200, 500, 0.75); X.put(a, 2900, 500, 1); tw.tgt = u.id; assert.ok(use('xdefense').item, 'a tower aiming at it'); tw.tgt = 0;
  // an X Attack: at the start of a fight it has taken up, with a move ready
  X.put(u, 1600, 500, 1); X.put(a, 1660, 500, 1); u.cds[0] = 0; u.ai.fT = -999; assert.ok(!use('xattack').item, 'not fighting');
  u.ai.fT = S.t; assert.ok(use('xattack').item); u.cds[0] = 999; if (u.mv[1]) u.cds[1] = 999; assert.ok(!use('xattack').item, 'no move ready'); u.cds[0] = 0;
  // a Full Heal: for two statuses at once
  u.ai.fT = -999; u.sts[4] = 100; assert.ok(!use('fullheal').item, 'a burn alone'); u.sts[5] = 100; assert.ok(use('fullheal').item); u.sts.fill(0);
  // the Air Balloon: onto an enemy it can finish, landing where no enemy tower reaches
  X.put(u, 1600, 500, 1); X.put(a, 1850, 500, 1); assert.ok(!use('balloon').item, 'a healthy enemy');
  a.hp = 1; const hop = use('balloon'); assert.ok(hop.item && hop.mx > 0.9, 'one it can finish: the hop goes at it');
  X.put(u, tw.x - 540, 500, 1); X.put(a, tw.x - 335, 500); a.hp = 1; assert.ok(!use('balloon').item, 'the hop would land under its tower');
  X.put(u, tw.x - 640, 500, 1); X.put(a, tw.x - 435, 500); a.hp = 1; assert.ok(use('balloon').item, 'the same hop further out');
});

test('upgrade picks: a damaging move by the stat it uses and its type, and a helping move for what its class makes of it', function () {
  const X = stage(), MOVES = X.get('MOVES'), worth = X.get('moveWorth'), u = X.mel, sup = X.rng;
  const idx = function (ok) { return MOVES.findIndex(ok); }, phys = idx(function (m) { return m.p === 80 && !m.sp && m.k !== 'hex' && u.ty.indexOf(m.t) < 0; }), spec = idx(function (m) { return m.p === 90 && m.sp && m.k !== 'hex' && u.ty.indexOf(m.t) < 0; });
  u.atk = 120; u.spa = 60; assert.ok(worth(u, phys) > worth(u, spec), 'a physical attacker takes the physical move over a stronger special one');
  u.atk = 60; u.spa = 120; assert.ok(worth(u, spec) > worth(u, phys));
  const own = idx(function (m) { return m.p === 80 && !m.sp && m.k !== 'hex' && m.t === u.ty[0]; }); if (own >= 0) { u.atk = 120; u.spa = 60; assert.ok(Math.abs(worth(u, own) / worth(u, phys) - 1.2) < 1e-9, 'a fifth more for its own type'); }
  const heal = idx(function (m) { return m.k === 'heal'; }), weak = idx(function (m) { return m.p === 60 && m.k === 'shot'; });
  sup.cls = 'Supporter'; sup.atk = sup.spa = 100; assert.ok(worth(sup, heal) > worth(sup, weak) * 1.2, 'a Supporter takes the heal');
  sup.cls = 'Attacker'; const strong = idx(function (m) { return m.p >= 90 && m.k === 'shot'; }); assert.ok(worth(sup, strong) > worth(sup, heal), 'an Attacker takes the damage');
  sup.cls = 'Supporter'; const guard = X.get('mvObj')(idx(function (m) { return m.k === 'guard'; })); assert.ok(Math.abs(worth(sup, heal, guard) - worth(sup, heal) / 2) < 1e-9, 'not a second move that does no damage, if it can help it');
  // cpuPick takes the better option; since v122 its variety (one time in five) is only among those worth 80% of the best
  sup.kit = { a: weak, b: weak, opts: [[heal, weak], [heal, weak]], ult: sup.kit.ult }; sup.mv[0] = sup.mv[1] = X.get('mvObj')(weak); /* (it would keep a better move it has) */ let n = 0; for (let i = 0; i < 200; i++) if (X.get('cpuPick')(sup, 0) === 0) n++;
  assert.strictEqual(n, 200, 'the heal, every time: the weak move is worth far less');
  const close = idx(function (m) { return m.k === 'shot' && m.p > 0 && Math.abs(worth(sup, weak) / worth(sup, MOVES.indexOf(m)) - 1) < 0.1 && MOVES.indexOf(m) !== weak; });
  sup.cls = 'Attacker'; sup.kit.opts[0] = [weak, close, heal]; sup.mv[0] = X.get('mvObj')(idx(function (m) { return m.p > 0 && m.p <= 30 && m.k !== 'hex'; })); n = 0; for (let i = 0; i < 400; i++) if (X.get('cpuPick')(sup, 0) === 1) n++;
  const wb = worth(sup, weak) >= worth(sup, close); assert.ok(wb ? n > 10 && n < 100 : n > 300 && n < 400, 'two near alike: the better mostly, the other now and then: ' + n + ' of 400');
});

// ----- team play on the Rift (v60) -----
// A 5 v 5 on the Rift at minute 9 of 15 with everyone healthy at its base and both teams 'steady' (no personality); then
// `setup` places what the test is about.
function riftCalls(setup, opts) {
  const G = load(), pk = picker(5), b = [], r = [];
  for (let i = 0; i < 5; i++) { b.push(pk(G)); r.push(pk(G)); }
  const S = G.newMatch(Object.assign({ blue: b, red: r, human: -1, minutes: 15, seed: 5, map: 'rift', fog: false, pers: ['steady', 'steady'], events: false }, opts || {})); S.intro = 0; S.t = 9 * 3600;
  S.mons.forEach(function (m) { const q = S.map.bases[m.team]; m.x = q.x; m.y = q.y; m.hp = m.mhp; if (m.ls) m.ls = [S.t, S.t]; });
  const X = { G: G, S: S, get: G.get, blue: S.mons.filter(function (m) { return m.team === 0; }), red: S.mons.filter(function (m) { return m.team === 1; }) };
  X.role = function (t, r2) { return S.mons.find(function (m) { return m.team === t && m.role === r2; }); };
  X.out = function (m) { m.dead = true; m.respawn = 1e9; };
  X.calls = function () { G.get('teamCalls')(S); return S.plan[0]; };
  X.job = function (m) { return m.ai.call ? m.ai.call.k + (m.ai.call.ln !== undefined ? m.ai.call.ln : '') : ''; };
  X.tower = function (t, ln, o) { return S.structs.find(function (s) { return s.team === t && s.ln === ln && s.o === o; }); };
  if (setup) setup(X);
  return X;
}

test('the fog: how many of the other team have been out of sight, and for how long', function () {
  const X = riftCalls(null, { fog: true }), S = X.S, missing = X.get('missing');
  X.get('updateVision')(S); X.red.forEach(function (m) { assert.ok(m.ls, 'each Pokémon keeps when it was last seen'); m.ls = [S.t, S.t]; });
  assert.strictEqual(missing(S, 0, 600), 0);
  X.red[0].ls[0] = S.t - 700; X.red[1].ls[0] = S.t - 599; assert.strictEqual(missing(S, 0, 600), 1);
  X.red[1].ls[0] = S.t - 900; X.red[2].ls[0] = S.t - 900; assert.strictEqual(missing(S, 0, 600), 3);
  X.out(X.red[2]); assert.strictEqual(missing(S, 0, 600), 2, 'one that is knocked out is not missing');
  assert.strictEqual(missing(S, 1, 600), 0, 'the other team\'s own count');
  S.fog = false; assert.strictEqual(missing(S, 0, 600), 0, 'no fog: nobody is ever missing');
  // seen again: the clock starts over
  S.fog = true; const m = X.red[0], near = X.blue[0]; m.x = near.x + 100; m.y = near.y; X.get('updateVision')(S); assert.strictEqual(m.ls[0], S.t);
});

test('plans: with two or more of the team down, a push is dropped unless there is still a reason for it', function () {
  const X = riftCalls(), S = X.S, sn = S.camps.find(function (c) { return c.c.boss === 'snorlax'; });
  S.plan[0] = { k: 'push', ln: 1, until: S.t + 3000 }; assert.strictEqual(X.calls().k, 'push', 'five against five: the push goes on');
  X.out(X.blue[0]); assert.strictEqual(X.calls().k, 'push', 'one down: still on');
  X.out(X.blue[1]); assert.strictEqual(X.calls(), null, 'two down: dropped');
  S.buff[0] = S.t + 1200; S.plan[0] = { k: 'push', ln: 1, until: S.t + 3000 }; assert.strictEqual(X.calls().k, 'push', 'with Snorlax\'s buff it is still worth it'); S.buff[0] = 0;
  S.plan[0] = { k: 'push', ln: 1, until: S.t + 3000, ping: true }; assert.strictEqual(X.calls().k, 'push', 'one the player pinged holds on');
});

test('plans: no boss with three of the other team out of sight for 10 s, and a den they hold is left', function () {
  const X = riftCalls(null, { fog: true }), S = X.S, sn = S.camps.find(function (c) { return c.c.boss === 'snorlax'; }), best = function () { return X.get('bestPlan')(S, 0, X.blue, [], 5); };
  X.get('updateVision')(S); S.mons.forEach(function (m) { m.ls = [S.t, S.t]; });
  sn.alive = 1; X.blue.forEach(function (m) { m.x = sn.c.x - 500; m.y = sn.c.y + 500; });
  let P = best(); assert.ok(P && P.k === 'boss' && P.camp === sn.i, 'everyone in sight: the boss is on');
  X.red.slice(0, 3).forEach(function (m) { m.ls[0] = S.t - 700; }); P = best(); assert.ok(!P || P.k !== 'boss', 'three unseen for 10 s: not now');
  X.red.forEach(function (m) { m.ls[0] = S.t; }); assert.ok(best().k === 'boss');
  // at the den with the boss still healthy and more of them than of us there: it is left, for 20 s
  const boss = X.get('mkUnit')({ k: 'wild', team: 2, x: sn.c.x, y: sn.c.y, hp: 5000, mhp: 5000, camp: sn.i, boss: true, r: 30 }); S.units.push(boss);
  const lost = X.get('denLost'), plan = { k: 'boss', camp: sn.i, x: sn.c.x, y: sn.c.y, until: S.t + 3000 }, at = function (m) { m.x = sn.c.x + 100; m.y = sn.c.y; return m; };
  X.blue.forEach(function (m) { m.x = 300; m.y = 3300; }); at(X.blue[0]);
  assert.ok(!lost(S, 0, plan, [at(X.red[0])]), 'one of them: no reason');
  assert.ok(lost(S, 0, plan, [X.red[0], at(X.red[1])]), 'two of them against one of us');
  at(X.blue[1]); assert.ok(!lost(S, 0, plan, [X.red[0], X.red[1]]), 'two against two: it stays');
  X.blue[1].x = 300; X.blue[1].y = 3300; assert.ok(lost(S, 0, plan, [X.red[0], X.red[1]])); boss.hp = 1500; assert.ok(!lost(S, 0, plan, [X.red[0], X.red[1]]), 'the boss nearly down: it stays for the last hit');
  boss.hp = 5000; S.fog = false; S.plan[0] = plan; X.calls(); assert.ok(!S.plan[0] || S.plan[0].k !== 'boss' || S.plan[0].camp !== sn.i, 'dropped, and not taken up again at once'); assert.strictEqual(S.den[0].camp, sn.i);
});

test('calls: a Pokémon leaves a push to defend an inner tower, unless the push is as deep on their side', function () {
  const X = riftCalls(), S = X.S, mine = X.tower(0, 2, 1), outer = X.tower(0, 2, 0); outer.dead = true; // blue's bottom outer tower is down: the inner one is exposed
  const place = function () { X.blue.forEach(function (m, i) { m.x = mine.x + 600 + i * 40; m.y = mine.y - 500; }); const e = X.red[0]; e.x = mine.x + 60; e.y = mine.y; };
  place(); S.plan[0] = { k: 'push', ln: 0, until: S.t + 3000 }; X.calls();
  assert.strictEqual(X.blue.filter(function (m) { return X.job(m) === 'lane2' && !m.ai.call.push; }).length, 1, 'the nearest one goes back');
  assert.strictEqual(X.blue.filter(function (m) { return m.ai.call && m.ai.call.push; }).length, 4, 'the others push on');
  // the push is already on their inner tower: nobody leaves it
  X.tower(1, 0, 0).dead = true; place(); S.plan[0] = { k: 'push', ln: 0, until: S.t + 3000 }; X.calls();
  assert.strictEqual(X.blue.filter(function (m) { return m.ai.call && m.ai.call.push; }).length, 5);
  // an outer tower is not worth leaving a push for (as before)
  outer.dead = false; X.tower(1, 0, 0).dead = false; X.blue.forEach(function (m, i) { m.x = outer.x - 600 - i * 40; m.y = outer.y - 400; }); X.red[0].x = outer.x + 60; X.red[0].y = outer.y;
  S.plan[0] = { k: 'push', ln: 0, until: S.t + 3000 }; X.calls(); assert.strictEqual(X.blue.filter(function (m) { return m.ai.call && m.ai.call.push; }).length, 5);
});

test('calls: a split-pusher leaves its lane with two enemies near or three out of sight', function () {
  const X = riftCalls(null, { fog: true, pers: ['splitter', 'steady'] }), S = X.S, splitter = X.get('splitter'), top = X.role(0, 'top'), bot = X.role(0, 'bot');
  X.get('updateVision')(S); S.mons.forEach(function (m) { m.ls = [S.t, S.t]; });
  const f = X.tower(1, 0, 0); top.x = f.x - 700; top.y = f.y; let sp = splitter(S, 0, X.blue, null, []); assert.ok(sp && (sp.m === top || sp.m === bot));
  const who = sp.m, other = who === top ? bot : top;
  sp = splitter(S, 0, X.blue, null, [{ x: who.x + 300, y: who.y }, { x: who.x - 300, y: who.y }]); assert.ok(!sp || sp.m === other, 'two enemies by it: not that one');
  X.red.slice(0, 3).forEach(function (m) { m.ls[0] = S.t - 700; }); assert.strictEqual(splitter(S, 0, X.blue, null, []), null, 'three out of sight: nobody splits');
});

test('calls: a laner that set out to make a 2 v 1 keeps its target for a while', function () {
  const X = riftCalls(), S = X.S, mid = X.role(0, 'mid'), bot = X.role(0, 'bot'), rmid = X.role(1, 'mid'), rbot = X.role(1, 'bot'), rsup = X.role(1, 'support');
  X.out(rmid); // blue's mid has no opponent
  mid.x = 1800; mid.y = 2000; bot.x = 2700; bot.y = 2900; rbot.x = 2800; rbot.y = 2800; rsup.x = 2900; rsup.y = 3000; // a fight in the open between bottom and mid
  X.calls(); assert.ok(mid.ai.call && mid.ai.call.k === 'gank' && mid.ai.call.rot, 'it goes to help'); const first = mid.ai.call.id; assert.strictEqual(mid.ai.rot, first);
  const o = first === rbot.id ? rsup : rbot, t = first === rbot.id ? rbot : rsup; o.x = mid.x + 200; o.y = mid.y + 200; t.x = 2800; t.y = 2800; // the other is now much nearer
  S.t += 30; X.calls(); assert.strictEqual(mid.ai.call.id, first, 'the same one, half a second later');
  S.t += X.get('CALL').gankFor + 30; X.calls(); assert.ok(!mid.ai.call || mid.ai.call.id !== first || mid.ai.rotT > S.t, 'chosen afresh once the time is up');
});

test('calls: 20 s before Rayquaza lands, a healthy team gathers by its den', function () {
  const X = riftCalls(), S = X.S, den = S.camps.find(function (c) { return c.c.boss === 'legend'; }); assert.ok(den && S.legendAt > S.t);
  S.t = S.legendAt - 30 * 60; assert.ok(!X.calls() || X.calls().k !== 'stage', 'half a minute before: not yet');
  S.t = S.legendAt - 15 * 60; const P = X.calls(); assert.strictEqual(P.k, 'stage'); assert.ok(Math.hypot(P.x - den.c.x, P.y - den.c.y) < 300, 'by the den, on its own side');
  assert.ok(Math.hypot(P.x - S.map.bases[0].x, P.y - S.map.bases[0].y) < Math.hypot(den.c.x - S.map.bases[0].x, den.c.y - S.map.bases[0].y));
  assert.strictEqual(X.blue.filter(function (m) { return X.job(m) === 'go'; }).length, X.get('CALL').party, 'four come; one holds a lane');
  X.out(X.blue[0]); X.out(X.blue[1]); assert.strictEqual(X.calls(), null, 'two down: no gathering');
});

test('a support leaves the last hit on a minion to the laner beside it', function () {
  const X = riftCalls(), S = X.S, sup = X.role(0, 'support'), bot = X.role(0, 'bot'), poke = function (who) { const inp = X.get('idleInp')(); X.get('lanePoke')(S, who, inp); return inp; };
  sup.x = 2000; sup.y = 3270; bot.x = 2050; bot.y = 3300;
  const mk = function (hp, dx) { const w = X.get('mkUnit')({ k: 'min', team: 1, x: sup.x + 60 + dx, y: sup.y, hp: hp, mhp: 400, ln: 2 }); S.units.push(w); return w; };
  const low = mk(10, 0), full = mk(400, 20);
  assert.strictEqual(poke(sup).target, full.id, 'the healthiest, not the one about to fall'); assert.strictEqual(poke(bot).target, low.id, 'the laner takes the last hit');
  full.hp = 12; assert.ok(!poke(sup).basic, 'both about to fall: it holds its attack');
  bot.x = 300; bot.y = 300; assert.strictEqual(poke(sup).target, low.id, 'its laner away: it takes them itself');
});

test('a trip to the shop: with the coins for its next item and nothing near, a CPU on the Rift recalls, and waits at its base until they are spent', function () {
  const X = riftCalls(), S = X.S, u = X.role(0, 'top'), next = X.get('cpuNext'), think = function () { u.ai.think = 0; return X.get('aiInput0')(S, u); };
  X.calls(); u.ai.call = null; u.x = 330; u.y = 1500; u.coin = 0; u.items = []; u.ai.mode = 'lane';
  assert.strictEqual(next(S, u), 200, 'its first item'); assert.ok(!think().recall, 'no coins: it stays');
  u.coin = 250; assert.ok(!think().recall, 'not for one first tier'); u.coin = 450; let inp = think(); assert.ok(inp.recall && !inp.mx && !inp.my, 'enough for two: it recalls, standing still');
  u.recall = { t: 30 }; inp = think(); assert.ok(inp.recall && !inp.mx && !inp.my, 'and keeps still for the three seconds it takes'); u.recall = null;
  assert.ok(!think().recall, 'once stopped, not again for 10 s'); u.ai.shopT = 0; assert.ok(think().recall);
  const e = X.red[0]; e.x = u.x + 300; e.y = u.y; u.ai.shopT = 0; assert.ok(!think().recall, 'an enemy in sight: not now'); e.x = S.map.bases[1].x; e.y = S.map.bases[1].y;
  u.ai.shopT = 0; u.ai.call = { k: 'lane', ln: 0, push: true }; assert.ok(!think().recall, 'on a call: not now'); u.ai.call = null;
  // played out: three seconds later it is at its base, and a second after that the coins are spent
  { const Y = riftCalls(), T = Y.S, v = Y.role(0, 'top'); T.camps.forEach(function (c) { if (c.c.sz === 'boss') c.alive = 0; }); v.x = 330; v.y = 1500; v.coin = 450; v.items = [];
    for (let i = 0; i < 330 && v.items.length < 2; i++) { Y.G.step(T, {}); T.ev.length = 0; }
    assert.ok(v.items.length >= 2 && v.coin < 200, 'it went home and bought two (' + v.items.length + ' items, ' + v.coin + ' coins)'); }
  // at its base it stays until the shop has taken its coins (cpuShop buys every half second there)
  const b = S.map.bases[0]; u.x = b.x; u.y = b.y; inp = think(); assert.ok(!inp.mx && !inp.my && !inp.recall, 'it waits');
  for (let i = 0; i < 4; i++) X.get('cpuShop')(S, u); assert.ok(u.items.length >= 2 && u.coin < 200, 'two first tiers bought'); assert.ok(next(S, u) > u.coin);
  inp = think(); assert.ok(inp.mx || inp.my, 'and off it goes');
  // cpuNext is what cpuShop buys: with every slot full, the lowest tier's next step; nothing once all are at the top
  u.items = [{ k: u.ai.build[0], l: 2 }, { k: u.ai.build[1], l: 1 }, { k: u.ai.build[2], l: 3 }]; assert.strictEqual(next(S, u), 400);
  u.items.forEach(function (h) { h.l = 3; }); assert.strictEqual(next(S, u), 0);
});

test('alone with three of the other team out of sight, a laner keeps to its own half of the lane', function () {
  const X = riftCalls(null, { fog: true }), S = X.S, u = X.role(0, 'mid'), L = S.map.lanes[1], lp = X.get('laneProject');
  X.get('updateVision')(S); S.mons.forEach(function (m) { m.ls = [S.t, S.t]; }); X.calls(); u.ai.call = null; u.coin = 0;
  const run = function () { u.x = 1700; u.y = 1900; u.way = null; u.ai.mode = 'lane'; for (let i = 0; i < 240; i++) { u.ai.think = 0; const inp = X.get('aiInput0')(S, u), l = Math.hypot(inp.mx, inp.my); if (l > 0.05) { u.x += inp.mx / l * 3; u.y += inp.my / l * 3; } } return lp(L, u.x, u.y).s; };
  const w = X.get('mkUnit')({ k: 'min', team: 0, x: 2050, y: 1550, hp: 400, mhp: 400, ln: 1 }); S.units.push(w); // its wave is past the middle
  const far = run(); assert.ok(far > L.len / 2, 'everyone in sight: it follows its wave over the middle (' + far.toFixed(0) + ' of ' + L.len.toFixed(0) + ')');
  X.red.slice(0, 3).forEach(function (m) { m.ls[0] = S.t - 700; });
  const near = run(); assert.ok(near < L.len / 2, 'three out of sight: it stays on its half (' + near.toFixed(0) + ')');
});

test('Skirmish: a team with a bounty on the enemy goal scores with less energy', function () {
  const go = function (bounty) { const X = stage(), u = X.mel, S = X.S, tw = X.tower(1); X.only(u); X.put(u, tw.x - 700, 500, 1); u.energy = 13; u.ai.scoreAt = 20; u.ai.side = 1;
    if (bounty) { S.score = [0, 40]; assert.ok(X.get('goalBounty')(S, 0) > 0); } else assert.strictEqual(X.get('goalBounty')(S, 0), 0);
    for (let i = 0; i < 200; i++) { u.ai.think = 0; const inp = X.get('aiInput0')(S, u), l = Math.hypot(inp.mx, inp.my); if (l > 0.05) { u.x += inp.mx / l * 3; u.y += inp.my / l * 3; } }
    return Math.hypot(u.x - tw.x, u.y - tw.y); };
  const zone = load().get('MAP').zoneR; assert.ok(go(true) < zone + 30, 'with the bounty, 13 energy is enough: it goes in to score'); assert.ok(go(false) > zone + 100, 'without it, it waits for more');
});

// ----- King of the hill and Duel (v61) -----
// Since v118 both are played in the Stadium (MAPS.arena): the ring is in the middle of its field, (1000, 620), with a
// radius of 180. The standard matches these are compared with are on Skirmish, where it stood at (1800, 490).
const walkFor = function (X, u, ticks) { for (let i = 0; i < ticks; i++) { u.ai.think = 0; const inp = X.get('aiInput0')(X.S, u), l = Math.hypot(inp.mx, inp.my); if (l > 0.05) { u.x += inp.mx / l * 3; u.y += inp.my / l * 3; } } };
test('King of the hill: every living CPU is called to the ring, and by the ring it goes home only below 28%', function () {
  const X = stage({ mode: 'hill' }), S = X.S, h = S.hill, u = X.mel, a = X.red[0], b = X.red[1];
  X.blue.forEach(function (m) { m.hp = m.mhp * 0.3; }); X.get('hillCalls')(S);
  assert.ok(X.blue.every(function (m) { return m.ai.call && m.ai.call.hill; }), 'the hurt ones too (only those above 45% before)');
  X.only(u, a, b); X.get('hillCalls')(S); assert.ok(!X.rng.ai.call, 'not one that is knocked out');
  // on the ring at 40% with two enemies in sight: anywhere else that is a reason to go home
  X.put(u, h.x, h.y, 0.4); X.put(a, h.x + 300, h.y, 1); X.put(b, h.x + 340, h.y + 60, 1);
  X.think(u); assert.strictEqual(u.ai.mode, 'lane', 'it holds on');
  u.hp = u.mhp * 0.27; X.think(u); assert.strictEqual(u.ai.mode, 'back', 'below 28% it goes');
  u.ai.mode = 'lane'; X.put(u, h.x - 600, h.y, 0.4); X.put(a, h.x - 300, h.y, 1); X.put(b, h.x - 260, h.y + 60, 1);
  X.think(u); assert.strictEqual(u.ai.mode, 'back', '600 from the ring, the usual rules');
  // the same moment in a standard match: home
  const Y = stage(), v = Y.mel; Y.only(v, Y.red[0], Y.red[1]); Y.put(v, h.x, h.y, 0.4); Y.put(Y.red[0], h.x + 300, h.y, 1); Y.put(Y.red[1], h.x + 340, h.y + 60, 1);
  Y.think(v); assert.strictEqual(v.ai.mode, 'back');
});

test('King of the hill: an enemy on the ring comes first, and a fight by the ring is fought from the ring', function () {
  const ring = function (X) { return X.S.hill || { x: 1800, y: 490 }; }; // the hill's ring, or the same spot on Skirmish's lane
  const place = function (X) { const h = ring(X), u = X.rng, a = X.red[0], b = X.red[1]; X.only(u, a, b); X.put(u, h.x - 150, h.y, 1); X.put(a, h.x + 100, h.y, 1); X.put(b, h.x - 150, h.y + 240, 1); return u; }; // a: on the ring, 250 away; b: off it, 240 away
  const X = stage({ mode: 'hill' }), u = place(X); X.think(u); assert.strictEqual(u.ai.foe, X.red[0].id, 'the one on the ring');
  const Y = stage(), v = place(Y); Y.think(v); assert.strictEqual(v.ai.foe, Y.red[1].id, 'in a standard match, the nearer one');
  // a weaker enemy 380 away, off the ring (on blue's side, clear of red's tower): a melee Pokémon takes the fight, but only as far as the ring's edge
  const run = function (Z) { const h = ring(Z), m = Z.mel, e = Z.red[0]; Z.only(m, e); Z.put(m, h.x - 100, h.y, 1); Z.put(e, h.x - 480, h.y, 0.4); walkFor(Z, m, 150); return Math.hypot(m.x - h.x, m.y - h.y); };
  const far = run(stage({ mode: 'hill' })); assert.ok(far <= 180 && far > 120, 'it stops at the edge (' + far.toFixed(0) + ' from the middle)');
  assert.ok(run(stage()) > 300, 'in a standard match it walks up to it');
});

// A duel: the two Pokémon picker(4) draws (Bulbasaur against Sandshrew until v117), each 120 from the middle when a
// round starts (350 until v115); the bases are at either end. Since v118 in the Stadium, whose middle is (1000, 620).
function duelStage() {
  const G = load(), pk = picker(4), S = G.newMatch({ blue: [pk(G)], red: [pk(G)], human: -1, minutes: 5, seed: 5, mode: 'duel' }); S.intro = 0; S.t = 600;
  const X = { G: G, S: S, get: G.get, u: S.mons[0], e: S.mons[1], mid: S.map.W / 2 };
  X.put = function (m, x, y, hpK) { m.x = x; m.y = y === undefined ? S.map.LY : y; if (hpK !== undefined) m.hp = Math.round(m.mhp * hpK); return m; };
  X.think = function (m) { m.ai.think = 0; return G.get('aiInput0')(S, m); };
  return X;
}
test('a duel: a hurt CPU fights on, never goes home, and follows the other Pokémon to its base (v115)', function () {
  const X = duelStage(), S = X.S, u = X.u, e = X.e, eb = S.map.bases[1];
  assert.strictEqual(S.map.id, 'arena');
  X.put(u, X.mid - 100, undefined, 0.2); X.put(e, X.mid, undefined, 1);
  let inp = X.think(u); assert.strictEqual(u.ai.mode, 'lane', 'at 20% it stays (it walked home to heal before)'); assert.ok(inp.basic && inp.target === e.id, 'and fights');
  // the other one has gone back to its base, which no longer heals it there: it follows it in, hurt or not
  X.put(e, eb.x, eb.y, 0.5); inp = X.think(u); assert.strictEqual(u.ai.mode, 'lane'); assert.ok(inp.mx > 0.5 && !inp.recall, 'after it');
  X.put(u, eb.x - 400, eb.y, 1); walkFor(X, u, 200); assert.ok(Math.hypot(u.x - e.x, u.y - e.y) < u.range + e.r + 20, 'up to its base, in reach of it (' + u.x.toFixed(0) + '; it used to wait on its spot)');
});

// v118: kiting in the Stadium. Backed up to the wall at the end of the field with a melee Pokémon too close, a ranged CPU
// stepped towards its yard, which is by that wall: straight at the other one. It goes along the wall instead.
test('v118: in the Stadium a ranged CPU too close to a melee one by the wall steps along the wall, not into it or at it', function () {
  const G = load(), S = G.newMatch({ blue: [{ base: 1, path: 0 }], red: [{ base: 27, path: 0 }], human: -1, minutes: 5, seed: 5, mode: 'duel' }), u = S.mons[0], e = S.mons[1], blocked = G.get('blockedAt');
  S.intro = 0; S.t = 600; const X = { put: function (m, x, y) { m.x = x; m.y = y; }, think: function (m) { m.ai.think = 0; return G.get('aiInput0')(S, m); } };
  assert.ok(S.map.id === 'arena' && u.range > 200 && e.range < 100, u.M.name + ' ranged, ' + e.M.name + ' melee');
  [[290, 620, 1], [290, 560, 1], [1000, 330, 0]].forEach(function (c) {
    const fx = c[2] ? c[0] + 100 : c[0], fy = c[2] ? c[1] : c[1] + 100; X.put(u, c[0], c[1]); X.put(e, fx, fy);
    const inp = X.think(u), l = Math.hypot(inp.mx, inp.my); assert.ok(l > 0.5, 'it moves at ' + c);
    const dx = inp.mx / l, dy = inp.my / l, ax = (u.x - e.x) / 100, ay = (u.y - e.y) / 100;
    assert.ok(dx * -ax + dy * -ay < 0.2, 'not towards the other one at ' + c + ' (' + dx.toFixed(2) + ', ' + dy.toFixed(2) + ')');
    assert.ok(!blocked(S.map, u.x + dx * 60, u.y + dy * 60), 'nor into the wall at ' + c);
  });
});

// Settings for comparing CPUs (v66, tools/ab.js): opts.tune replaces a team's difficulty values, and the difficulty
// tables are read by their fields (simple, wave), not by which table it is, so a tuned copy plays as its table.
test('opts.tune: a copy of a difficulty with the same values plays the same match; other values change that team only', function () {
  const run = function (o) {
    const G = load(), pk = picker(9), b = [], r = []; for (let i = 0; i < 3; i++) { b.push(pk(G)); r.push(pk(G)); }
    const S = G.newMatch(Object.assign({ blue: b, red: r, human: -1, minutes: 2, seed: 41, diff: 'easy', diffRed: 'hard' }, o)), ev = [];
    while (!S.over) { G.step(S, {}); if (S.ev.length) { ev.push(S.t + JSON.stringify(S.ev)); S.ev.length = 0; } }
    return { S: S, ev: ev.join('|'), D: G.get('DIFF') };
  };
  const plain = run({}), same = run({ tune: [{ think: 22, simple: true }, { think: 5 }] }), none = run({ tune: [null, {}] });
  assert.strictEqual(plain.S.tune, undefined, 'no tune in a normal match');
  assert.strictEqual(none.S.tune, undefined, 'nor when it changes nothing');
  assert.ok(same.S.tune && same.S.dif[0] !== same.D.easy && same.S.dif[0].simple && same.S.dif[0].wave === same.D.easy.wave, 'a copy of Easy, with its fields');
  assert.strictEqual(same.ev, plain.ev, 'the copy plays exactly as the table');
  const slow = run({ tune: [null, { think: 40 }] });
  assert.strictEqual(slow.S.dif[0], slow.D.easy, 'blue keeps its table'); assert.strictEqual(slow.S.dif[1].think, 40); assert.strictEqual(slow.S.dif[1].err, slow.D.hard.err);
  assert.notStrictEqual(slow.ev, plain.ev, 'a slower red plays differently');
});

test('a tuned match saves and restores, its tuning with it', function () {
  const G = load(), pk = picker(9), b = [], r = []; for (let i = 0; i < 3; i++) { b.push(pk(G)); r.push(pk(G)); }
  const S = G.newMatch({ blue: b, red: r, human: -1, minutes: 2, seed: 41, tune: [{ think: 30 }, null] });
  for (let i = 0; i < 900; i++) G.step(S, {});
  const json = G.snapshot(S), G2 = load(), S2 = G2.restore(json);
  assert.strictEqual(S2.dif[0].think, 30); assert.strictEqual(JSON.stringify(S2.tune), '[{"think":30},null]');
  S2.mons.filter(function (m) { return m.team === 0; }).forEach(function (m) { assert.strictEqual(m.ai.D, S2.dif[0], 'its CPUs keep the tuned table'); });
  for (let i = 0; i < 600; i++) { G.step(S, {}); G2.step(S2, {}); }
  assert.strictEqual(G2.snapshot(S2), G.snapshot(S), 'and it plays on exactly as before');
});

test('u.ai.why names the rule that decided a think', function () {
  const X = stage(); X.only(X.rng, X.red[0]);
  X.put(X.rng, 1700, 500, 1); X.put(X.red[0], 3600, 500, 1); // nobody near: it works its lane
  X.think(X.rng); assert.ok(typeof X.rng.ai.why === 'string' && X.rng.ai.why.length, 'a name: ' + X.rng.ai.why);
  X.put(X.rng, 1700, 500, 0.15); X.rng.lastHurt = X.S.t; X.think(X.rng); assert.strictEqual(X.rng.ai.mode, 'back'); assert.ok(['back', 'recall', 'turn'].indexOf(X.rng.ai.why) >= 0, 'retreating: ' + X.rng.ai.why);
});

// v115, from the v113 audit: each new rule is a 0/1 switch in DIFF, on at every difficulty, so tools/ab.js can compare it.
test('v115 switches: reach, recallSafe and steer are on at every difficulty', function () {
  const D = load().get('DIFF');
  ['easy', 'normal', 'hard'].forEach(function (k) { ['reach', 'recallSafe', 'steer'].forEach(function (f) { assert.strictEqual(D[k][f], 1, k + ' ' + f); }); });
});
test('v115 reach: a laner steps up to the minion it means to hit when that is just out of its reach', function () {
  const go = function (on) { const X = stage({ tune: [{ reach: on }, null] }), u = X.mel; X.only(u); X.put(u, 1700, 500, 1); const w = X.minion(1, 1700 + u.range + 30);
    const inp = X.think(u); return { mx: inp.mx, hit: inp.basic && inp.target === w.id }; };
  const on = go(1), off = go(0);
  assert.ok(on.hit && off.hit, 'it means to hit the minion either way');
  assert.ok(on.mx > 0.5, 'it steps up to it: ' + on.mx.toFixed(2)); assert.ok(!(off.mx > 0), 'as before (v114): it stays back on its lane spot');
});
test('v115 recallSafe: a CPU on its way home starts a recall only with no enemy in sight within 1000', function () {
  const X = stage(), u = X.rng, e = X.red[0]; X.only(u, e);
  const think = function (ex) { X.put(u, 1000, 500, 0.2); u.ai.mode = 'back'; u.lastHurt = -999; X.put(e, ex, 500, 1); return X.think(u); };
  assert.ok(!think(1800).recall, 'an enemy 800 away: it walks'); assert.ok(think(2150).recall, '1150 away: it recalls');
  u.recall = { t: 60 }; assert.ok(think(1800).recall, 'one already under way goes on while none is within 650, as before');
  u.recall = null; X.S.dif[0] = Object.assign({}, X.S.dif[0], { recallSafe: 0 }); u.ai.D = X.S.dif[0]; assert.ok(think(1800).recall, 'as before (v114)');
});
test('v117 pad: a CPU at its base\'s edge, on its way up the lane, is thrown by its pad within 2 s, from either side of it', function () {
  [[327, 424], [327, 576], [345, 500], [250, 500]].forEach(function (p) {
    ['normal', 'hard'].forEach(function (d) {
      const X = stage({ diff: d }), u = X.rng; X.only(u); X.put(u, p[0], p[1], 1); u.ai.think = 0; u.ai.mode = 'lane';
      let t = 0; for (; t < 120 && !(u.air && u.air.k === 'pad'); t++) { X.G.step(X.S, {}); X.S.ev.length = 0; }
      assert.ok(t < 120, d + ' from ' + p + ': still at ' + Math.round(u.x) + ', ' + Math.round(u.y));
    });
  });
});
test('v115 steer: a CPU walking into a structure turns along it, on the side it is already on', function () {
  const X = stage(), tw = X.tower(0), u = X.rng, steer = X.get('steerAround'); X.only(u);
  u.x = tw.x - tw.r - u.r - 10; u.y = tw.y + 3; const inp = { mx: 1, my: 0 }; steer(X.S, u, inp, 600);
  assert.ok(inp.my > 0.3 && inp.mx > 0, 'round it, on its own side: ' + inp.mx.toFixed(2) + ', ' + inp.my.toFixed(2));
  const near = { mx: 1, my: 0 }; steer(X.S, u, near, 30); assert.strictEqual(JSON.stringify(near), '{"mx":1,"my":0}', 'not when it is going no further');
  u.y = tw.y - 3; const up = { mx: 1, my: 0 }; steer(X.S, u, up, 600); assert.ok(up.my < -0.3, 'the other side');
  u.x = tw.x - tw.r - u.r - 200; const far = { mx: 1, my: 0 }; steer(X.S, u, far, 600); assert.strictEqual(far.my, 0, 'not from afar');
});
test('v117 Ultimate: below a quarter of its health a CPU uses a full damaging Ultimate on anything it would hurt', function () {
  const X = stage(), u = X.rng, a = X.red[0], S = X.S, ultNow = X.get('ultNow');
  X.only(u, a); X.put(u, 1600, 500, 1); X.put(a, 1800, 500, 1); giveUlt(X, u, 'shot'); u.mv[0] = u.mv[1] = null;
  const e = X.get('mvEst')(S, u, a, u.ultMv); a.mhp = a.hp = Math.round(e * 10);
  assert.strictEqual(ultNow(S, u, a), null, 'healthy, against a healthy enemy it would barely scratch: kept');
  X.put(u, 1600, 500, 0.2); assert.ok(ultNow(S, u, a), 'about to go down: used'); assert.ok(ultNow(S, u, a, true), 'backing away too');
});
test('v117 Survival: allies use their Ultimate on the horde\'s boss or a crowd of it, recall with none of it within 500, shop between waves, and swap no items to counter nobody', function () {
  const X = stage(), G = X.G, ultNow = G.get('ultNow'), think = function (S, u) { u.ai.think = 0; return G.get('aiInput0')(S, u); };
  const V = G.newMatch({ blue: [{ base: 1 }], red: [], human: -1, minutes: 30, mode: 'survival', seed: 4, diff: 'hard' }), v = V.mons[0]; V.intro = 0; V.t = 600;
  const mk = function (x, y, o) { const w = G.get('mkUnit')(Object.assign({ k: 'min', team: 1, horde: true, x: x, y: y, hp: 3000, mhp: 3000, ln: 0 }, o || {})); V.units.push(w); return w; };
  assert.strictEqual(JSON.stringify(G.get('cpuBuild')(v, V)), JSON.stringify(G.get('cpuBuild')(v, null)), 'no counters to an enemy team that is not there');
  giveUlt(X, v, 'shot'); v.x = 1600; v.y = 500;
  const one = mk(1800, 500); assert.strictEqual(ultNow(V, v, one), null, 'one of the horde: kept');
  mk(1850, 520); mk(1850, 480); assert.ok(ultNow(V, v, one), 'three of it together');
  const boss = mk(1600, 800, { hb: true, big: true }); assert.ok(ultNow(V, v, boss), 'its boss');
  V.units = V.units.filter(function (w) { return !w.horde; });
  v.ai.mode = 'back'; v.x = 1000; v.hp = Math.round(v.mhp * 0.2); v.lastHurt = -999;
  const w = mk(1400, 500); assert.ok(!think(V, v).recall, 'one of the horde 400 away: it walks');
  w.x = 1700; assert.ok(think(V, v).recall, '700 away: it recalls');
  V.units = V.units.filter(function (x) { return !x.horde; }); v.recall = null; v.ai.mode = 'lane'; v.hp = v.mhp; v.coin = 5000; V.hwAt = V.t + 1200;
  assert.ok(think(V, v).recall && v.ai.why === 'shopTrip', 'between waves, with coins to spend: a trip to the shop (' + v.ai.why + ')');
  v.ai.shopT = 0; V.hwAt = V.t + 200; assert.notStrictEqual(think(V, v).recall && v.ai.why, 'shopTrip', 'not with the next wave due');
});
test('v117: between thinks a CPU keeps its input, but not a recall, so one broken by a hit is not started again at once', function () {
  const X = stage(), u = X.rng; X.only(u); X.put(u, 1000, 500, 0.2); u.ai.mode = 'back'; u.lastHurt = -999;
  assert.ok(X.think(u).recall, 'it thinks: a recall'); u.ai.think = 5;
  const kept = X.get('aiInput0')(X.S, u); assert.strictEqual(kept, u.ai.inp, 'the input it kept'); assert.ok(!kept.recall, 'without the recall');
});
test('v117: a CPU Attacker\'s second item goes by its line: a Scope Lens, a Life Orb or a Razor Claw', function () {
  const G = load(), build = G.get('cpuBuild'), seen = {};
  G.BASES.filter(function (b) { return G.classOf(G.linePaths(b.dex)[0]) === 'Attacker'; }).slice(0, 30).forEach(function (b) {
    const S = G.newMatch({ blue: [{ base: b.dex }], red: [{ base: 4 }], human: -1, minutes: 5, seed: 3 }), u = S.mons[0];
    const two = build(u, null)[1]; seen[two] = (seen[two] || 0) + 1; assert.strictEqual(JSON.stringify(build(u, null)), JSON.stringify(build(u, null)), 'the same every time');
  });
  ['scope', 'orb', 'razor'].forEach(function (k) { assert.ok(seen[k] >= 5, k + ': ' + JSON.stringify(seen)); });
});

// v129: a carrier banks its energy when it would live to, whoever is in sight (D.bank), and the other side answers (D.stop)
test('banking: a CPU with enough energy goes to a goal it would live to score at, past an enemy in view, and sees it through', function () {
  const X = stage(), S = X.S, u = X.rng, e = X.red[0], f = X.tower(1); X.only(u, e);
  u.ai.D = Object.assign({}, X.get('DIFF').normal, { bank: 1, err: 0 }); u.energy = 34;
  u.mhp = 3000; X.put(u, f.x - 420, 500, 1); X.put(e, f.x + 330, 330, 1); // healthy enough for the tower's shots
  const inp = X.think(u); assert.strictEqual(u.ai.why, 'bank'); assert.ok(inp.mx > 0.5, 'towards the goal: ' + inp.mx);
  u.ai.D = Object.assign({}, u.ai.D, { bank: 0 }); X.think(u); assert.notStrictEqual(u.ai.why, 'bank', 'switched off');
  u.ai.D = Object.assign({}, u.ai.D, { bank: 1 }); e.ai = null; // the enemy only stands there
  let t = 0; for (; t < 600 && !S.score[0]; t++) { X.G.step(S, {}); S.ev.length = 0; }
  assert.ok(S.score[0] >= 34, 'banked ' + S.score[0] + ' after ' + t + ' ticks'); assert.strictEqual(u.energy, 0);
});
test('banking: not into a goal where it would be knocked out first', function () {
  const X = stage(), u = X.rng, f = X.tower(1); X.only(u, X.red[0], X.red[1], X.red[2]);
  u.ai.D = Object.assign({}, X.get('DIFF').normal, { bank: 1 }); u.energy = 34; X.put(u, f.x - 420, 500, 0.6);
  X.red.forEach(function (m, i) { X.put(m, f.x - 60, 420 + i * 70, 1); });
  assert.ok(X.get('bankCost')(X.S, u, f) > u.hp, 'three at the goal and its tower cost more than its health'); X.think(u); assert.notStrictEqual(u.ai.why, 'bank');
});
test('defending: the nearest CPU goes back when a loaded enemy walks at an empty goal, and one is enough', function () {
  const X = stage(), S = X.S, f = X.tower(0), r = X.red[0], a = X.rng, b = X.mel; X.only(a, b, r);
  [a, b].forEach(function (m) { m.ai.D = Object.assign({}, X.get('DIFF').normal, { stop: 1 }); });
  X.put(r, f.x + 560, 500, 1); r.energy = 30; r.moving = true; r.fx = -1; r.fy = 0; X.put(a, f.x - 640, 500, 1); X.put(b, f.x - 900, 500, 1);
  const q = X.get('raider')(S, 0, f); assert.ok(q && q.m === r && q.by === a.id, 'the nearer one is sent');
  const inp = X.think(a); assert.strictEqual(a.ai.why, 'guard'); assert.ok(inp.mx > 0.5); X.think(b); assert.notStrictEqual(b.ai.why, 'guard');
  r.energy = 3; assert.strictEqual(X.get('raider')(S, 0, f), null, 'nothing much to bank'); r.energy = 30; r.fx = 1; assert.strictEqual(X.get('raider')(S, 0, f), null, 'walking away');
  r.fx = -1; X.put(b, f.x - 200, 500, 1); assert.strictEqual(X.get('raider')(S, 0, f), null, 'somebody stands there already');
});

// v137: CPUs that stop where they meant to, slide round what they walk into, and stand by a choice
test('v137: whoever walks at a lantern, a standing stone or a tower slides round it, dead on or a little to either side', function () {
  const X = stage(), G = X.G, S = X.S, u = X.rng, MAP = G.get('MAP'), move = G.get('moveUnit'); X.only(u); u.air = null;
  const tw = X.tower(0), so = MAP.solid[0]; assert.ok(so, 'Skirmish has solid props');
  [tw, so].forEach(function (o) { [0, 1].forEach(function (odd) { [-3, -0.4, 0, 0.4, 3].forEach(function (off) { [-0.1, -0.05, 0, 0.05, 0.1].forEach(function (tilt) {
    u.id = 1000 + odd; const D = o.r + u.r + 30, sp = 2.5; u.x = o.x - D; u.y = o.y + off; let t = 0;
    for (; t < 240 && u.x < o.x + o.r; t++) { move(S, u, Math.cos(tilt) * sp, Math.sin(tilt) * sp); assert.ok(Math.hypot(u.x - o.x, u.y - o.y) >= o.r + u.r - 0.6, 'never inside it'); }
    assert.ok(t < 240, 'past it: ' + [o === tw ? 'tower' : 'prop', odd, off, tilt].join(' ') + ', stuck at ' + (u.x - o.x).toFixed(1));
  }); }); }); });
});
test('v137: a CPU stops where it was going, between its thinks too', function () {
  const X = stage(), u = X.rng, ai = X.get('aiInput0'); X.only(u); X.put(u, 1000, 500, 1); u.ai.mode = 'lane'; X.think(u);
  assert.ok(Math.hypot(u.ai.inp.mx, u.ai.inp.my) > 0.5 && u.ai.to, 'it sets off, and knows where to');
  u.ai.think = 9; const keep = ai(X.S, u); assert.ok(Math.hypot(keep.mx, keep.my) > 0.5, 'on its way it walks on');
  const to = u.ai.to; X.put(u, to.x - 5, to.y); u.ai.think = 9; const got = ai(X.S, u); assert.strictEqual(got.mx, 0); assert.strictEqual(got.my, 0, 'there, it stands');
  X.think(u); u.ai.D = Object.assign({}, u.ai.D, { halt: 0 }); X.put(u, 1000, 500); X.think(u); assert.strictEqual(u.ai.to, null, 'switched off');
});
test('v137: a CPU that has just given ground holds there while the same enemies are about, and goes on when they are not', function () {
  const X = stage(), u = X.mel, R = X.red; X.only(u, R[0], R[1], R[2]); X.put(u, 1800, 500, 1); X.minion(0, 1900);
  X.put(R[0], 2330, 440, 1); X.put(R[1], 2340, 500, 1); X.put(R[2], 2330, 560, 1);
  assert.ok(X.think(u).mx < 0); assert.strictEqual(u.ai.why, 'outnumbered'); X.S.t += 20;
  R.forEach(function (m) { m.x += 80; }); // a hair out of reach of the rule that sent it back
  const inp = X.think(u); assert.ok(inp.mx <= 0.01, 'it does not turn straight round (' + u.ai.why + ' ' + inp.mx + ')');
  X.only(u, R[0]); assert.ok(X.think(u).mx > 0.5, 'one left of three: on it goes');
});
test('v137 King of the hill: two even teams by the ring fight, on Easy too', function () {
  const G = load(), pick = picker(4), b = [], r = []; for (let i = 0; i < 3; i++) { b.push(pick(G)); r.push(pick(G)); }
  const S = G.newMatch({ blue: b, red: r, human: -1, minutes: 10, mode: 'hill', diff: 'easy', seed: 7004 }); let last = 0, worst = 0;
  while (!S.over && S.t < 1.5 * 3600) { G.step(S, {}); S.ev.length = 0; if (S.mons.some(function (m) { return !m.dead && m.ai && m.ai.why === 'fight'; })) last = S.t; worst = Math.max(worst, S.t - last); }
  assert.ok(worst < 40 * 60, 'the longest time with nobody fighting: ' + (worst / 60).toFixed(0) + ' s');
});
