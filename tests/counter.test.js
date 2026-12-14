// Counter-building (v56): Razor Claw, reading the other team, and CPU builds that answer it by difficulty.
'use strict';
const test = require('node:test'), assert = require('node:assert');
const { load, picker } = require('./load');

function rift5(o) {
  const G = load(), pk = picker(4), b = [], r = [];
  for (let i = 0; i < 5; i++) { b.push(pk(G)); r.push(pk(G)); }
  const S = G.newMatch(Object.assign({ blue: b, red: r, human: -1, minutes: 15, seed: 5, map: 'rift' }, o || {})); S.intro = 0;
  return { G: G, S: S, blue: S.mons.filter(function (m) { return m.team === 0; }), red: S.mons.filter(function (m) { return m.team === 1; }) };
}
// The same hit twice with the same random numbers, so two results differ only by what changed between them.
const hitWith = function (G, S, a, b, o) { G.get('seed = 777'); b.hp = b.mhp; b.shield = 0; return G.get('hurt')(S, a, b, Object.assign({ t: -1, pow: 200, kind: 'move' }, o)); }; // big enough that rounding to whole HP hardly counts

test('Razor Claw: ignores a share of Defense and Sp. Def, twice that against the item that raises it, and nothing on structures', function () {
  const { G, S, blue, red } = rift5(), a = blue[0], b = red[0], cut = G.get('razorCut'), IBY = G.get('IBY');
  assert.ok(IBY.razor && G.get('ITEMS')[G.get('ITEMS').length - 1].k === 'razor', 'last in the list, for matches saved before it');
  a.items = []; b.items = [];
  [1, 2, 3].forEach(function (l) { a.items = [{ k: 'razor', l: l }]; assert.strictEqual(cut(a, b), IBY.razor.t[l - 1]); });
  // twice against the item that raises the defense the hit is taken on (v115): a Rocky Helmet for physical, an Assault Vest for special, an Eviolite for both
  [['helmet', 2, 1], ['vest', 1, 2], ['evio', 2, 2]].forEach(function (c) { b.items = [{ k: c[0], l: 1 }]; assert.strictEqual(cut(a, b, false), IBY.razor.t[2] * c[1], c[0] + ' physical'); assert.strictEqual(cut(a, b, true), IBY.razor.t[2] * c[2], c[0] + ' special'); });
  b.items = [{ k: 'weight', l: 3 }]; assert.strictEqual(cut(a, b), IBY.razor.t[2], 'Assault Vest, Rocky Helmet, Eviolite only');
  // damage: the defense stat counts for (1 - cut), physical and special alike
  [false, true].forEach(function (sp) {
    b.items = []; a.items = []; const d0 = hitWith(G, S, a, b, { sp: sp }); a.items = [{ k: 'razor', l: 3 }]; const d1 = hitWith(G, S, a, b, { sp: sp });
    assert.ok(Math.abs(d1 / d0 - 1 / (1 - 0.14)) < 0.01, (sp ? 'special ' : 'physical ') + (d1 / d0).toFixed(3));
    b.items = [{ k: 'helmet', l: 1 }]; a.items = []; const h0 = hitWith(G, S, a, b, { sp: sp }); a.items = [{ k: 'razor', l: 3 }]; const h1 = hitWith(G, S, a, b, { sp: sp });
    assert.ok(Math.abs(h1 / h0 - 1 / (1 - (sp ? 0.14 : 0.28))) < 0.01, 'against a Rocky Helmet ' + (h1 / h0).toFixed(3));
  });
  // a tower takes the same from a Pokémon with or without it
  const tw = S.structs.find(function (s) { return s.team === 1 && G.get('exposed')(S, s); }), hit = function () { G.get('seed = 9'); const h = tw.hp; G.get('hurt')(S, a, tw, { t: -1, pow: 40, kind: 'basic' }); const d = h - tw.hp; tw.hp = h; return d; };
  a.items = []; const t0 = hit(); a.items = [{ k: 'razor', l: 3 }]; assert.ok(t0 > 0); assert.strictEqual(hit(), t0);
});

test('reading the other team: tanks, healers and statuses, and a player doing well counts double', function () {
  const { G, S, blue, red } = rift5({ human: 0 }), read = G.get('foeRead'), H = S.human;
  const r0 = read(S, 0, false); assert.strictEqual(r0.n, 5); assert.ok(r0.ph + r0.sp <= 5);
  assert.strictEqual(r0.tank, red.filter(function (m) { return m.cls === 'Defender'; }).length);
  const nd = red.find(function (m) { return m.cls !== 'Defender'; }); nd.items = [{ k: 'vest', l: 1 }];
  assert.strictEqual(read(S, 0, false).tank, r0.tank + 1, 'holding Assault Vest counts as a tank');
  const MOVES = G.get('MOVES'), heals = function (m) { return m.cls === 'Supporter' || [m.kit.a, m.kit.b].concat(m.kit.opts[0], m.kit.opts[1]).some(function (i) { return MOVES[i].k === 'heal'; }); };
  assert.strictEqual(r0.heal, red.filter(heals).length);
  const nh = red.find(function (m) { return !heals(m); });
  if (nh) { nh.cls = 'Supporter'; assert.strictEqual(read(S, 0, false).heal, r0.heal + 1, 'a Supporter heals'); }
  // the player, with three KOs and the most on their team, counts twice for CPU builds that look for it
  assert.strictEqual(read(S, 1, true).n, 5);
  H.kos = 3; assert.strictEqual(read(S, 1, true).n, 6); assert.strictEqual(read(S, 1, false).n, 5, 'only when asked');
  blue.find(function (m) { return m !== H; }).kos = 4; assert.strictEqual(read(S, 1, true).n, 5, 'not when a teammate has more');
});

test('CPU builds answer the other team: none on Easy, one change on Normal, all on Hard', function () {
  const { G, S, blue } = rift5(), D = G.get('DIFF'), build = G.get('cpuBuild');
  let F = null; G.get('(function (f) { foeRead = f; })')(function () { return F; }); // what the other team looks like, set here
  const u = blue[0]; u.ai.D = D.normal; u.cls = 'Defender'; const dm = G.get('dmgItem')(u);
  const at = function (d, f) { F = Object.assign({ n: 5, ph: 0, sp: 0, heal: 0, sts: 0, tank: 0 }, f); u.ai.D = D[d]; return build(u, S).join(); };
  // a Defender on the Rift: Assault Vest, which becomes Rocky Helmet against a team that hits with Attack (v121: and its
  // damage item in place of Leftovers)
  assert.strictEqual(at('normal', { sp: 3, ph: 2 }), 'weight,vest,' + dm);
  assert.strictEqual(at('easy', { ph: 4, sts: 3 }), 'weight,vest,' + dm, 'Easy builds the same every match');
  assert.strictEqual(at('normal', { ph: 4, sts: 3 }), 'weight,helmet,' + dm, 'one answer on Normal');
  assert.strictEqual(at('hard', { ph: 1, sp: 1, sts: 2 }), 'weight,vest,' + dm, 'not against an even team');
  // a Supporter takes Covert Cloak against statuses, in place of its Power Herb, on Hard with the other answers
  u.cls = 'Supporter'; const sp0 = at('easy', { ph: 4, sts: 3 }).split(','), sp2 = at('hard', { ph: 4, sts: 3 }).split(','); assert.strictEqual(sp0[2], 'herb'); assert.strictEqual(sp2[2], 'cloak'); assert.strictEqual(sp2.slice(0, 2).join(), sp0.slice(0, 2).join());
  u.cls = 'Defender';
  // a damage dealer takes Razor Claw against tanks, keeping a Poison Barb
  u.cls = 'Attacker';
  const plain = at('easy', { tank: 3 }).split(','); assert.strictEqual(plain[0], dm);
  const nrm = at('normal', { tank: 3 }).split(','); assert.ok(nrm.indexOf('razor') > 0);
  if (plain[2] === 'barb') assert.strictEqual(nrm[2], 'barb'); else assert.strictEqual(nrm[2], 'razor');
  assert.strictEqual(at('normal', { tank: 2 }).indexOf('razor'), -1, 'not against two tanks of five');
});

test('CPU builds: an item that can do nothing gives way to one that suits the class', function () {
  const G = load(), get = G.get, build = get('cpuBuild'), noUse = get('itemNoUse'), makeKit = get('makeKit'), linePaths = get('linePaths'), classOf = get('classOf');
  let sup = null;
  get('BASES').some(function (m) { return linePaths(m.dex).some(function (path) { const kit = makeKit(path); if (classOf(path) === 'Supporter' && noUse(path, kit, 'soothe')) { sup = { path: path, kit: kit }; return true; } return false; }); });
  assert.ok(sup, 'a Supporter with no heal or shield');
  const st = get('BYDEX')[sup.path[sup.path.length - 1][0]].st, b = build({ cls: 'Supporter', atk: st[1], spa: st[3], path: sup.path, kit: sup.kit }, null);
  assert.strictEqual(b.indexOf('soothe'), -1); assert.strictEqual(b.join(), 'weight,left,herb'); // v121: Power Herb in its build, Leftovers first of the rest
  b.forEach(function (k) { assert.strictEqual(noUse(sup.path, sup.kit, k), '', k); });
});

test('CPU shop: with every slot full it raises tiers, even when its plan changed after it bought', function () {
  const { G, S, blue } = rift5(), u = blue[1];
  u.items = [{ k: 'band', l: 1 }, { k: 'scope', l: 1 }, { k: 'float', l: 1 }]; u.ai.build = ['band', 'razor', 'float']; u.coin = 5000; u.dead = true;
  G.get('cpuShop')(S, u);
  assert.strictEqual(u.items.length, 3); assert.ok(u.items.some(function (h) { return h.l === 2; }), JSON.stringify(u.items));
});
