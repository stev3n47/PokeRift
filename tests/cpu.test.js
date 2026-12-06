// How the CPUs decide (since v57): each test stages a moment on the map, lets one CPU think once, and reads the input it gives.
'use strict';
const test = require('node:test'), assert = require('node:assert');
const { load, picker } = require('./load');

// A 3 v 3 Skirmish with the intro over. With picker(4): blue is Bulbasaur and Omanyte (Attackers, ranged) and Fomantis
// (All-Rounder, melee); red is Sandshrew and Unown (All-Rounders, melee) and Yamask (Defender). X.rng and X.mel are blue's
// Bulbasaur and Fomantis. The lane runs along y = 500: blue's front tower at x = 1350, red's at 2250 (reach 310), and
// their bases at either end.
function stage(o) {
  const G = load(), pk = picker(4), b = [], r = [];
  for (let i = 0; i < 3; i++) { b.push(pk(G)); r.push(pk(G)); }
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

test('difficulty: your CPU teammates play at the difficulty you pick, as the enemy team does', function () {
  ['easy', 'normal', 'hard'].forEach(function (d) {
    const X = stage({ human: 0, diff: d }), D = X.get('DIFF')[d];
    assert.strictEqual(X.S.dif[0], D); assert.strictEqual(X.S.dif[1], D);
    X.S.mons.forEach(function (m) { if (m.ai) assert.strictEqual(m.ai.D, D, m.M.name); });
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
  // cpuPick takes the better of the two most of the time
  sup.kit = { a: weak, b: weak, opts: [[heal, weak], [heal, weak]], ult: sup.kit.ult }; sup.mv[1] = X.get('mvObj')(weak); let n = 0; for (let i = 0; i < 200; i++) if (X.get('cpuPick')(sup, 0) === 0) n++;
  assert.ok(n > 150 && n < 200, 'the heal, with a little variety: ' + n + ' of 200');
});
