// Move kits: abilities, the type effect on every boosted attack, the slowed status, and hooks, walls and blinks.
'use strict';
const test = require('node:test'), assert = require('node:assert');
const { load } = require('./load');

// Four plain Normal-type lines (no stab, no type immunities), none a Defender or Supporter, two a side, in mid-lane on
// Skirmish with nobody else near. Each starts with no ability; setAb gives one (to that unit alone).
function setup() {
  const G = load(), BYDEX = G.get('BYDEX');
  const plain = function (p) { return p.every(function (e) { return BYDEX[e[0]].ty.length === 1 && BYDEX[e[0]].ty[0] === 0; }); };
  const L = [];
  for (const b of G.BASES) { const ps = G.linePaths(b.dex); for (let i = 0; i < ps.length; i++) { const c = G.classOf(ps[i]); if (plain(ps[i]) && c !== 'Defender' && c !== 'Supporter') { L.push({ base: b.dex, path: i }); break; } } if (L.length === 4) break; }
  const S = G.newMatch({ blue: [L[0], L[1]], red: [L[2], L[3]], human: -1, minutes: 5, seed: 3 }); S.intro = 0;
  const T = function (t) { return S.mons.filter(function (m) { return m.team === t; }); };
  const a = T(0)[0], b = T(0)[1], c = T(1)[0], d = T(1)[1];
  const setAb = function (u, n) { u.M = Object.assign({}, u.M, { dex: 90000 + u.id }); G.AB_OF[u.M.dex] = n ? Object.assign({ n: n }, G.ABIL[n]) : { n: '', e: '' }; };
  [a, b, c, d].forEach(function (u) { setAb(u, null); });
  a.x = 1500; a.y = 500; c.x = 1750; c.y = 500; // between the towers b.x = 300; b.y = 300; d.x = 3300; d.y = 700;
  const hurt = G.get('hurt');
  // the mean damage of many hits (each hit varies by up to 8%)
  const mean = function (src, tgt, o) { let s = 0; for (let i = 0; i < 400; i++) { tgt.hp = tgt.mhp; tgt.shield = 0; s += hurt(S, src, tgt, Object.assign({}, o)); } return s / 400; };
  return { G: G, S: S, a: a, b: b, c: c, d: d, setAb: setAb, hurt: hurt, mean: mean, ap: G.get('applyStatus'), STAT: G.get('STAT') };
}
const near = function (x, y, tol, msg) { assert.ok(Math.abs(x - y) < (tol || 0.03), (msg || '') + ' ' + x.toFixed(3) + ' vs ' + y); };

test('abilities: every Pokémon has one, its own where the game knows it, else its first type\'s', function () {
  const G = load(), AB = G.AB_OF, BYDEX = G.get('BYDEX'), TYPE_AB = G.get('TYPE_AB');
  assert.strictEqual(AB[4].n, 'Blaze'); assert.strictEqual(AB[1].n, 'Overgrow'); assert.strictEqual(AB[7].n, 'Torrent');
  assert.strictEqual(AB[130].n, 'Intimidate'); assert.strictEqual(AB[25].n, 'Static'); assert.strictEqual(AB[92].n, 'Levitate');
  const dex = Object.keys(AB);
  dex.forEach(function (d) { const a = AB[d]; assert.ok(a.e && a.d, d + ' ' + a.n); if (!a.own) assert.strictEqual(a.n, TYPE_AB[BYDEX[d].ty[0]], d); });
  assert.ok(dex.filter(function (d) { return AB[d].own; }).length > dex.length * 0.75, 'most have one of their own');
  assert.strictEqual(TYPE_AB.length, 18); assert.strictEqual(G.RIDE.length, 18);
});

test('abilities that power up hits: Blaze when low, Huge Power on physical hits, Technician on weak moves', function () {
  const { a, c, setAb, mean } = setup();
  const ember = { t: 9, pow: 50, kind: 'move', sp: true, mn: 'Ember', bp: 40, mvk: 'shot' }, gun = Object.assign({}, ember, { t: 10, mn: 'Water Gun' });
  const base = mean(a, c, ember), baseW = mean(a, c, gun);
  setAb(a, 'Blaze'); near(mean(a, c, ember) / base, 1, 0.03, 'Blaze at full HP');
  a.hp = a.mhp * 0.3; near(mean(a, c, ember) / base, 1.3, 0.04, 'Blaze when low'); near(mean(a, c, gun) / baseW, 1, 0.03, 'only Fire moves');
  a.hp = a.mhp; setAb(a, 'Huge Power'); const phys = Object.assign({}, ember, { sp: false }); setAb(a, null); const p0 = mean(a, c, phys);
  setAb(a, 'Huge Power'); near(mean(a, c, phys) / p0, 1.3, 0.04, 'physical'); near(mean(a, c, ember) / base, 1, 0.03, 'special');
  setAb(a, 'Technician'); near(mean(a, c, ember) / base, 1.4, 0.04, 'power 40'); near(mean(a, c, Object.assign({}, ember, { bp: 90 })) / base, 1, 0.03, 'power 90');
});

test('abilities that soften hits: Levitate, Thick Fat, Multiscale, Intimidate nearby, and Sturdy once a minute', function () {
  const { S, a, c, d, setAb, hurt, mean } = setup();
  const quake = { t: 4, pow: 50, kind: 'move', sp: false }, fire = { t: 9, pow: 50, kind: 'move', sp: true }, tackle = { t: 0, pow: 50, kind: 'move', sp: false };
  const q0 = mean(a, c, quake), f0 = mean(a, c, fire), t0 = mean(a, c, tackle);
  setAb(c, 'Levitate'); near(mean(a, c, quake) / q0, 0.5, 0.03, 'Levitate'); near(mean(a, c, fire) / f0, 1, 0.03);
  setAb(c, 'Thick Fat'); near(mean(a, c, fire) / f0, 0.6, 0.03, 'Thick Fat');
  setAb(c, 'Multiscale'); near(mean(a, c, tackle) / t0, 0.7, 0.03, 'Multiscale at full HP');
  setAb(c, null); setAb(d, 'Intimidate'); d.x = a.x + 150; d.y = a.y; near(mean(a, c, tackle) / t0, 0.9, 0.03, 'Intimidate near');
  near(mean(a, c, fire) / f0, 1, 0.03, 'not special hits'); d.x = 3300; near(mean(a, c, tackle) / t0, 1, 0.03, 'nor from afar');
  setAb(c, 'Sturdy'); c.hp = c.mhp; hurt(S, a, c, { flat: 99999, kind: 'move' }); assert.ok(!c.dead && c.hp === 1, 'holds on');
  c.hp = c.mhp; hurt(S, a, c, { flat: 99999, kind: 'move' }); assert.ok(c.dead, 'but not twice in a minute');
});

test('abilities and statuses: Insomnia, Inner Focus, Shed Skin, Magic Guard, Guts and Static', function () {
  const { G, S, a, c, setAb, hurt, ap, STAT, mean } = setup(), tick = G.get('tickStatus');
  setAb(c, 'Insomnia'); ap(S, c, 2); assert.strictEqual(c.sts[2], 0, 'no sleep'); ap(S, c, 4); assert.ok(c.sts[4] > 0);
  G.get('clearSts')(c); setAb(c, 'Inner Focus'); ap(S, c, 2); assert.strictEqual(c.sts[2], Math.round(STAT[2].t * 0.75)); ap(S, c, 6); assert.strictEqual(c.sts[6], Math.round(STAT[6].t * 0.75));
  ap(S, c, 5); assert.strictEqual(c.sts[5], STAT[5].t, 'poison as long');
  G.get('clearSts')(c); c.ccImm = 0; setAb(c, 'Shed Skin'); ap(S, c, 5); for (let i = 0; i < STAT[5].t / 2; i++) { S.t++; tick(S, c); } assert.strictEqual(c.sts[5], 0, 'gone in half the time');
  setAb(c, 'Magic Guard'); ap(S, c, 4); c.hp = c.mhp; for (let i = 0; i < 120; i++) { S.t++; tick(S, c); } assert.strictEqual(c.hp, c.mhp, 'no burn damage');
  // Guts: a status powers physical hits up instead of weakening them
  G.get('clearSts')(a); const tackle = { t: 0, pow: 50, kind: 'move', sp: false }, t0 = mean(a, c, tackle);
  setAb(a, 'Guts'); ap(S, a, 4); near(mean(a, c, tackle) / t0, 1.3, 0.04, 'Guts');
  setAb(a, null); near(mean(a, c, tackle) / t0, G.STATUS.burnK, 0.03, 'burned, without it');
  // Static: hitting it up close may paralyse you, about 3 times in 10; from range, never
  G.get('clearSts')(a); setAb(c, 'Static'); let n = 0; a.range = 80;
  for (let i = 0; i < 400; i++) { a.sts[1] = 0; c.hp = c.mhp; hurt(S, a, c, { t: -1, pow: 30, kind: 'basic' }); if (a.sts[1] > 0) n++; }
  assert.ok(n > 80 && n < 160, 'up close ' + n); a.range = 400; a.sts[1] = 0; for (let i = 0; i < 100; i++) { c.hp = c.mhp; hurt(S, a, c, { t: -1, pow: 30, kind: 'basic' }); } assert.strictEqual(a.sts[1], 0, 'from range');
});

test('boosted attacks carry the first type: Fire burns, Ice slows, Electric paralyses, Grass drains, Water pushes, and more', function () {
  const { G, S, a, c, hurt, STAT } = setup(), dist = G.get('dist');
  const hit = function (ty, boost) { G.get('clearSts')(c); c.hp = c.mhp; c.shield = 0; a.ty = [ty]; return hurt(S, a, c, { t: -1, pow: 30, kind: 'basic', boost: boost }); };
  hit(9, false); assert.ok(!G.get('anySt')(c), 'an ordinary attack adds nothing');
  hit(9, true); assert.strictEqual(c.sts[4], 90, 'Fire: a short burn');
  hit(14, true); assert.strictEqual(c.sts[6], STAT[6].t, 'Ice: slowed');
  hit(4, true); assert.strictEqual(c.sts[6], STAT[6].t, 'Ground: slowed');
  hit(12, true); assert.strictEqual(c.sts[1], 60, 'Electric: paralysed');
  hit(3, true); assert.strictEqual(c.sts[5], 120, 'Poison: poisoned');
  hit(7, true); assert.strictEqual(c.cutT, S.t + 120, 'Ghost: healing cut');
  a.shield = 0; hit(8, true); near(a.shield / a.mhp, 0.06, 1e-9, 'Steel: a shield');
  a.hp = a.mhp / 2; const dr = hit(11, true); near(a.hp - a.mhp / 2, dr * 0.3, 1e-6, 'Grass: drains');
  const d0 = dist(a, c); hit(10, true); assert.ok(dist(a, c) > d0 + 40, 'Water: knocked back'); c.x = 1750; c.y = 500;
  c.cds[0] = 100; hit(13, true); assert.strictEqual(c.cds[0], 130, 'Psychic: cooldowns slowed');
  hit(17, true); assert.ok(c.weakT > S.t, 'Fairy: weakened');
  // damage riders: Normal, Fighting and Dragon hit harder; Dark harder on the weak
  const m = function (ty, boost, low) { let s = 0; for (let i = 0; i < 300; i++) { c.weakT = 0; s += hit(ty, boost) / (low ? 1 : 1); } return s / 300; };
  near(m(1, true) / m(17, true), 1.15, 0.04, 'Fighting');
  let lo = 0, hi = 0; for (let i = 0; i < 300; i++) { a.ty = [16]; c.hp = c.mhp * 0.3; c.shield = 0; lo += hurt(S, a, c, { t: -1, pow: 30, kind: 'basic', boost: true }); c.hp = c.mhp; hi += hurt(S, a, c, { t: -1, pow: 30, kind: 'basic', boost: true }); }
  near(lo / hi, 1.25, 0.04, 'Dark on a weak target');
});

test('slowed: 30% off move speed, for 1.5 s', function () {
  const { G, S, a, ap } = setup(), stepMon = G.get('stepMon');
  const run = function () { const x0 = a.x; for (let i = 0; i < 20; i++) { S.t++; stepMon(S, a, { mx: -1, my: 0 }); } return x0 - a.x; };
  const v0 = run(); ap(S, a, 6); const v1 = run();
  near(v1 / v0, 0.7, 0.03, 'slowed');
});

test('a hook pulls the first enemy it hits to you, and it can\'t act on the way', function () {
  const { G, S, a, c } = setup(), M = G.MOVES, dist = G.get('dist');
  const vw = M.find(function (m) { return m.n === 'Vine Whip'; }); assert.strictEqual(vw.k, 'hook'); assert.strictEqual(vw.k0, 'melee');
  a.mv[0] = vw; a.cds[0] = 0; const d0 = dist(a, c);
  G.get('startCast')(S, a, 0, null); G.get('fire')(S, a, a.cast); a.cast = null;
  const stepProj = G.get('stepProj'), tick = G.get('tickStatus');
  let i = 0; while (!c.pull && i++ < 80) { S.t++; stepProj(S); }
  assert.ok(c.pull, 'caught'); assert.ok(c.hp < c.mhp, 'and hit'); assert.ok(G.get('stunned')(c), 'unable to act');
  while (c.pull && i++ < 200) { S.t++; tick(S, c); }
  assert.ok(dist(a, c) < d0 - 120 && dist(a, c) < a.r + c.r + 40, 'pulled in: ' + Math.round(d0) + ' to ' + Math.round(dist(a, c)));
});

test('a wall raises rocks enemies can\'t pass and their moves can\'t cross, for 3 s; allies walk through', function () {
  const { G, S, a, b, c } = setup(), M = G.MOVES;
  const rt = M.find(function (m) { return m.n === 'Rock Tomb'; }); assert.strictEqual(rt.k, 'wall');
  a.mv[0] = rt; a.cds[0] = 0; G.get('startCast')(S, a, 0, { x: 1, y: 0, d: 250 }); G.get('fire')(S, a, a.cast); a.cast = null;
  assert.strictEqual(S.rocks.length, rt.q.n); assert.ok(c.hp < c.mhp, 'hurts what is under it');
  const r = S.rocks[2], settle = G.get('settle');
  c.x = r.x + 2; c.y = r.y; settle(S, c); assert.ok(Math.hypot(c.x - r.x, c.y - r.y) >= r.r + c.r - 0.01, 'an enemy is pushed out');
  b.x = r.x + 2; b.y = r.y; settle(S, b); assert.strictEqual(b.x, r.x + 2, 'an ally is not');
  // an enemy's move is stopped by it
  S.proj.length = 0; S.proj.push({ x: r.x + 120, y: r.y - 14, vx: -12, vy: 0, r: 8, life: 60, src: c, team: c.team, mv: c.mv[0], frac: 1, id: 999 });
  const hp = a.hp; for (let i = 0; i < 40 && S.proj.length; i++) G.get('stepProj')(S);
  assert.strictEqual(S.proj.length, 0); assert.strictEqual(a.hp, hp, 'never reaches you');
  for (let i = 0; i < rt.q.T + 1; i++) G.step(S, {}); assert.strictEqual(S.rocks.length, 0, 'and crumbles');
});

test('a blink takes you to the spot at once and strikes there; the new kinds keep their data kind for classes and Ultimates', function () {
  const { G, S, a, c } = setup(), M = G.MOVES;
  const ss = M.find(function (m) { return m.n === 'Shadow Sneak'; }); assert.strictEqual(ss.k, 'blink');
  a.mv[0] = ss; a.cds[0] = 0; G.get('startCast')(S, a, 0, { x: 1, y: 0, d: 230 }); G.get('fire')(S, a, a.cast); a.cast = null;
  assert.ok(Math.abs(a.x - 1730) < 2, 'there: ' + a.x); assert.ok(c.hp < c.mhp, 'and strikes');
  const NEWK = G.NEWK; M.forEach(function (m) { if (m.k !== m.k0) assert.ok(NEWK[m.k] && NEWK[m.k].indexOf(m.n) >= 0, m.n); });
  assert.ok(M.filter(function (m) { return m.k !== m.k0; }).length >= 10);
});
test('v117: a line starts with moves of its better attack stat where it has them: Gallade with Zen Headbutt, not Draining Kiss', function () {
  const G = load(), MOVES = G.get('MOVES'), BYDEX = G.get('BYDEX'), FIT = G.get('KIT_FIT');
  const gallade = G.linePaths(280).find(function (p) { return BYDEX[p[p.length - 1][0]].name === 'Gallade'; }), k = G.makeKit(gallade);
  assert.strictEqual(MOVES[k.a].sp, false, MOVES[k.a].n); assert.ok(!(MOVES[k.b].p > 0 && MOVES[k.b].sp), MOVES[k.b].n);
  let n = 0, bad = [];
  G.BASES.forEach(function (b) { G.linePaths(b.dex).forEach(function (p) { const f = BYDEX[p[p.length - 1][0]], s = f.st, top = Math.max(s[1], s[3]), K = G.makeKit(p), m = MOVES[K.a];
    const fits = function (x) { return !(x.p > 0) || (x.sp ? s[3] : s[1]) / top >= FIT; };
    const could = [].concat.apply([], p.map(function (e) { return BYDEX[e[0]].mv; })).some(function (i) { const x = MOVES[i]; return x.p > 0 && x.p <= 90 && fits(x) && p.some(function (e) { return BYDEX[e[0]].ty.indexOf(x.t) >= 0; }); });
    n++; if (could && !fits(m)) bad.push(f.name + ' ' + m.n); }); });
  assert.deepStrictEqual(bad, [], 'of ' + n + ' lines');
});

// ----- move choices (v122) -----
const eq = function (a, b, m) { assert.strictEqual(JSON.stringify(a), JSON.stringify(b), m); }; // arrays from the game's own context
test('v122: an upgrade offers up to three moves, from the line\'s curated pool and what it learns by level in the games, none it knows already', function () {
  const G = load(), MOVES = G.MOVES, LEARN = G.get('LEARN'); let paths = 0, three = 0, two = 0;
  assert.ok(Object.keys(LEARN).length > 900, 'learnsets for most of the dex');
  for (const b of G.BASES) for (const p of G.linePaths(b.dex)) {
    const K = G.makeKit(p), all = [K.a, K.b].concat(K.opts[0], K.opts[1]); paths++;
    assert.ok(K.opts.every(function (o) { return o.length <= 3; }), p.map(function (e) { return e[0]; }).join() + ': at most three');
    assert.strictEqual(new Set(all).size, all.length - (K.a === K.b ? 1 : 0), p.map(function (e) { return e[0]; }).join() + ': no move twice'); // (Unown knows one move, as both)
    assert.ok(all.every(function (i) { return MOVES[i]; }));
    if (K.opts.every(function (o) { return o.length === 3; })) three++; if (K.opts.every(function (o) { return o.length >= 2; })) two++;
  }
  assert.ok(three > paths * 0.7, 'three of each on most lines: ' + three + ' of ' + paths);
  assert.ok(two > paths * 0.95, 'two at least on nearly all: ' + two + ' of ' + paths);
  // Charizard's line: its curated two and a third from its learnset, the fire beam among them
  const K = G.makeKit(G.linePaths(4)[0]), names = K.opts[0].concat(K.opts[1]).map(function (i) { return MOVES[i].n; });
  assert.strictEqual(K.opts[0].length, 3); assert.ok(names.indexOf('Flamethrower') >= 0, names.join());
});

test('v122: keep the move you have: its + at once, offered again at 11, where a new move comes with its +; a CPU keeps one worth as much', function () {
  const G = load(), S = G.newMatch({ blue: [{ base: 4, path: 0 }], red: [{ base: 7, path: 0 }], human: 0, seed: 3, minutes: 10 }), lv = G.get('levelUp'), pick = G.get('pickUpgrade');
  const H = S.human, ev = function () { return S.ev.filter(function (e) { return e.t === 'upg' && e.id === H.id; }).pop(); };
  while (H.lvl < 5) lv(S, H); eq(H.pend, [0]); assert.ok(H.kit.opts[0].length === 3);
  const a = H.mv[0].n, p0 = H.mv[0].p; pick(S, H, 0, -1);
  assert.ok(H.mv[0].plus && H.mv[0].n === a && Math.abs(H.mv[0].p - p0 * 1.2) < 1e-9, 'kept, with its +'); eq(H.pend, []); eq(H.kept, [1, 0]);
  assert.ok(ev().keep && ev().n === a + '+');
  while (H.lvl < 10) lv(S, H); eq(H.pend, [1], 'move 2 at level 7'); pick(S, H, 1, 2); assert.strictEqual(H.mv[1].i, H.kit.opts[1][2], 'the third option'); assert.ok(!H.mv[1].plus);
  lv(S, H); assert.strictEqual(H.lvl, 11); eq(H.pend, [0], 'move 1 offered again');
  pick(S, H, 0, 1); assert.strictEqual(H.mv[0].i, H.kit.opts[0][1]); assert.ok(H.mv[0].plus, 'the new move has its +'); eq(H.kept, [0, 0]);
  lv(S, H); lv(S, H); assert.strictEqual(H.lvl, 13); assert.ok(H.mv[1].plus, 'move 2, learned at 7, gets its + at 13 as before'); eq(H.pend, []);
  // kept twice: not offered a third time
  const T = G.newMatch({ blue: [{ base: 4, path: 0 }], red: [{ base: 7, path: 0 }], human: 0, seed: 3, minutes: 10 }), U = T.human;
  while (U.lvl < 5) lv(T, U); pick(T, U, 0, -1); while (U.lvl < 11) lv(T, U); pick(T, U, 1, -1); eq(U.pend, [0]); pick(T, U, 0, -1);
  eq(U.kept, [2, 1]); eq(U.pend, []); lv(T, U); lv(T, U); eq(U.pend, [1], 'move 2, kept at 7, offered at 13');
  // a choice not made by 11: the move it has gets its + meanwhile, and a move learned then keeps it
  const V = G.newMatch({ blue: [{ base: 4, path: 0 }], red: [{ base: 7, path: 0 }], human: 0, seed: 3, minutes: 10 }), W = V.human;
  while (W.lvl < 11) lv(V, W); assert.ok(W.mv[0].plus); eq(W.pend, [0, 1]); pick(V, W, 0, 0); assert.ok(W.mv[0].plus && W.mv[0].i === W.kit.opts[0][0]);
  // a CPU: keeps a move worth as much as the best on offer, counting its + (KEEP_K)
  const cpu = G.get('cpuPick'), worth = G.get('moveWorth'), c = S.mons.find(function (m) { return m.team === 1; }), mv = G.get('mvObj'), MOVES = G.MOVES;
  const best = Math.max.apply(null, c.kit.opts[0].map(function (i) { return worth(c, i, c.mv[1]); }));
  const strong = MOVES.findIndex(function (m, i) { return m.p > 0 && m.k !== 'hex' && worth(c, i, c.mv[1]) * G.get('KEEP_K') >= best && c.kit.opts[0].indexOf(i) < 0; });
  c.mv[0] = mv(strong); for (let i = 0; i < 20; i++) assert.strictEqual(cpu(c, 0), -1, 'it keeps ' + MOVES[strong].n);
  const weak = MOVES.findIndex(function (m) { return m.p > 0 && m.p <= 30 && m.k !== 'hex'; }); c.mv[0] = mv(weak); for (let i = 0; i < 20; i++) assert.ok(cpu(c, 0) >= 0, 'not ' + MOVES[weak].n);
});

test('v122: a match saved with two options to an upgrade (before v122) resumes and plays on', function () {
  const G = load(), S = G.newMatch({ blue: [{ base: 4, path: 0 }], red: [{ base: 7, path: 0 }], human: 0, seed: 3, minutes: 10 }), lv = G.get('levelUp');
  const H = S.human; H.kit.opts = H.kit.opts.map(function (o) { return o.slice(0, 2); }); delete H.kept; S.mons.forEach(function (m) { delete m.kept; });
  const T = G.restore(JSON.parse(JSON.stringify(G.snapshot(S)))), U = T.human;
  while (U.lvl < 5) lv(T, U); G.get('pickUpgrade')(T, U, 0, -1); assert.ok(U.mv[0].plus); while (U.lvl < 13) lv(T, U);
  for (let i = 0; i < 600; i++) G.step(T, {});
});
