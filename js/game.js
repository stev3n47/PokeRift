'use strict';
// ===== PokeRift rules and simulation =====
// Nothing in this file touches the page, so tools/sim.js can play whole CPU-only matches in Node.
// Time runs in ticks, 60 a second. Distances are world pixels; the map is MAP.W wide (js/maps.js).

const TY = DATA.types, EFF = DATA.eff;
const MOVES = DATA.moves.map(function (m) { return { n: m[0], t: m[1], p: m[2], k: m[3], sp: !!m[4], drain: m[5] ? 50 : 0, ail: m[6] || 0, ch: m[7] || 0 }; });
(DATA.hom || []).forEach(function (i) { if (MOVES[i]) MOVES[i].hm = true; }); // never-miss moves (Swift, Aura Sphere...) home in
// The crossover fighters' own moves (js/crossmoves.js: Kamehameha, Hadouken...), after the Pokémon's, by name in XMI.
const XMI = {};
if (typeof XMOVES !== 'undefined' && typeof CROSS_MONS !== 'undefined') Object.keys(XMOVES).forEach(function (n) {
  const r = XMOVES[n]; XMI[n] = MOVES.length;
  MOVES.push({ n: n, t: TY.indexOf(r[0]), p: r[1], k: r[2], sp: !!r[3], drain: r[7] ? 50 : 0, ail: r[5] || 0, ch: r[6] || 0 }); // js/main.js draws it by its look, r[4]
});
// Crossover fighters (js/cross.js, built by tools/cross/build.py): fighters from other games, numbered from 20001, picked
// and played like any Pokémon. The tests and tools/sim.js leave js/cross.js out, so their rosters are Pokémon only.
const XO = typeof CROSS === 'undefined' ? {} : CROSS;
// Two wrestlers built to hold a lane whose rows fell just short of a Defender's bulk (HP + Def + Sp. Def of at least 56% of the
// total) and so played as All-Rounders (v115): a few points of Attack moved into HP, the total unchanged.
const XSTAT = { 'E. Honda': [124, 116, 100, 60, 85, 65], 'Zangief': [127, 128, 100, 50, 80, 60] };
if (typeof CROSS_MONS !== 'undefined') CROSS_MONS.forEach(function (r) { if (XSTAT[r[1]]) { r = r.slice(); r[3] = XSTAT[r[1]].slice(); } DATA.mons.push(r); });
const XSETS = Object.keys(XO).reduce(function (o, d) { if (o.indexOf(XO[d].set) < 0) o.push(XO[d].set); return o; }, []); // the pick screen's series row: Pokémon, then each crossover franchise (Jump Ultimate, SEGA, Capcom)
const MONS = DATA.mons.map(function (m, i) { return { i: i, dex: m[0], name: m[1], ty: m[2], st: m[3], mv: m[4], h: m[6] || 10, ult: m[7], lo: m[8] || 'w', bst: m[3].reduce(function (a, b) { return a + b; }, 0) }; });
const BYDEX = {}; MONS.forEach(function (m) { BYDEX[m.dex] = m; });
// A fighter plays with its own four moves in place of the Pokémon moves its row stands in with, and its own Ultimate (xu).
if (typeof XKIT !== 'undefined') MONS.forEach(function (m) { const k = XO[m.dex] && XKIT[m.dex]; if (!k || k.some(function (n) { return XMI[n] === undefined; })) return; m.mv = k.slice(0, 4).map(function (n) { return XMI[n]; }); m.xu = XMI[k[4]]; });
// Evolutions only a regional form makes (Galarian Meowth into Perrserker, Paldean Wooper into Clodsire...). The game has the
// normal forms, so these lines stop before them, and the regional Pokémon are lines of their own.
const REGIONAL = { 52: 863, 83: 865, 122: 866, 194: 980, 211: 904, 215: 903, 222: 864, 264: 862, 550: 902, 562: 867 };
Object.keys(REGIONAL).forEach(function (d) { if (!EVO[d]) return; EVO[d] = EVO[d].filter(function (e) { return e[0] !== REGIONAL[d]; }); if (!EVO[d].length) delete EVO[d]; });
const PRE = {}; Object.keys(EVO).forEach(function (d) { EVO[d].forEach(function (e) { PRE[e[0]] = +d; }); });
const LEG = new Set(LEGEND);
const clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
const hasOwn = function (o, k) { return typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k); }; // a save's 'constructor' is not an item
const dist = function (a, b) { return hyp(a.x - b.x, a.y - b.y); };
const T_FIRE = 9, T_WATER = 10, T_GRASS = 11, T_ELEC = 12, T_ICE = 14, T_POISON = 3, T_GHOST = 7, T_STEEL = 8, T_NORMAL = 0;
let seed = 1;
function rnd() { seed = (seed + 0x6D2B79F5) | 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }

// ----- the map -----
// The map of the match being played (js/maps.js). S.map is the match's own; newMatch and step point MAP at it, so helpers
// that are not handed S (inBase, moveUnit, clamps to the map's edge) read the right one.
let MAP = MAPS.skirmish;
const WILD = { small: { hp: 520, hpm: 60, atk: 22, xp: 55, en: 3, first: 1800, again: 3600, r: 15 }, big: { hp: 1500, hpm: 140, atk: 40, xp: 160, en: 10, first: 1800, again: 3600, r: 22 }, boss: { hp: 5200, hpm: 380, atk: 75, xp: 320, en: 15, first: 7200, again: 7200, r: 30 } };
// Lane minions: each team has its own species. [melee, ranged, big]; one big minion joins each wave for every enemy tower destroyed.
const MINION = [[60, 278, 61], [19, 218, 20]];
const WAVE_EVERY = 25 * 60, FIRST_WAVE = 12 * 60;
// The Rift's rules (docs/adr/0001-rift-map-and-structures.md, 0002-energy-on-the-rift.md). No energy: coins are the
// economy and the nexus is the goal. inhibBack: ticks until a fallen inhibitor rebuilds, at inhibHp of its health. heat:
// a tower's shots at the same Pokémon grow this much stronger each, up to heatMax. A wave is two melee and two ranged
// minions, a big one every bigEvery waves, and a super minion where the lane's enemy inhibitor is down (and in every lane
// in the final push, the last two minutes). The bosses: Snorlax's buff, and the dragon's lasting stack (dragonK more damage
// each, up to dragonMax).
// The buff camps (one of each in each jungle) give their killer 90 s of a personal buff, passed on to whoever KOs the holder
// (for what was left of it, and at least 30 s): blue, moves recharge a third faster; red, basic attacks burn and slow. They come back three minutes after they fall.
const RIFT = { towMin: 0.42, inhibBack: 3 * 3600, inhibHp: 0.5, heat: 0.25, heatMax: 4, bigEvery: 3, firstWave: 15 * 60, buffT: 90 * 60, dragonK: 0.05, dragonMax: 4,
  camp: { t: 90 * 60, keep: 30 * 60, cdEvery: 3, burnT: 3 * 60, burn: 3, burnLv: 1.1, slow: 0.82 },
  coin: { ko: 80, assist: 35, minion: 8, big: 18, super: 25, tower: 60, inhib: 40, boss: 120, dragon: 70 },
  boss: { snorlax: { first: 8 * 3600, again: 4 * 3600 }, dragon: { first: 2 * 3600, again: 3 * 3600 }, legend: { first: 0, again: 5 * 3600 } } };
function rift(S) { return S.rules === 'rift'; }

// ----- classes -----
const CLS = {
  'Attacker': { hp: 0.88, def: 0.9, spd: 1, range: 250, bint: 1, heal: 1, c: '#f0603c', d: 'Long-range damage. Fragile up close.' },
  'Defender': { hp: 1.18, def: 1.12, spd: 0.94, range: 72, bint: 1.08, heal: 1, ten: 0.3, c: '#58b848', d: 'Very sturdy, and shakes off sleep, freeze and paralysis sooner. Holds the lane and protects allies.' },
  'Speedster': { hp: 1.08, def: 1.02, spd: 1.12, range: 72, bint: 0.86, heal: 1, c: '#4a8cf0', d: 'Fast and slippery. Picks off weakened foes.' },
  'All-Rounder': { hp: 1.1, def: 1.06, spd: 1.02, range: 72, bint: 1, heal: 1, c: '#a044a8', d: 'Close-range fighter that can take and deal damage.' },
  'Supporter': { hp: 1, def: 1.04, spd: 1, range: 230, bint: 1.05, heal: 1.1, c: '#e8b818', d: 'Keeps the team alive: its hits on enemy Pokémon heal the most-hurt ally near it.' }
};
// Battle items: one per Pokémon, chosen before the match and used from its own button, on its own cooldown (cd, in s).
// A CPU carries the one that suits its class (BI_CLS) and uses it when it helps (cpuItem).
const BITEMS = {
  potion: { n: 'Potion', cd: 50, d: 'Heals 20% of your max HP' },
  xspeed: { n: 'X Speed', cd: 40, d: 'You move 30% faster for 4 s' },
  xattack: { n: 'X Attack', cd: 65, d: 'Your attacks hit 25% harder for 5 s' },
  xdefense: { n: 'X Defense', cd: 50, d: 'A shield of 16% of your max HP for 3 s' },
  fullheal: { n: 'Full Heal', cd: 45, d: 'Ends a status, and no sleep or freeze for 2 s' },
  balloon: { n: 'Air Balloon', cd: 55, d: 'A quick hop of 220 the way you move' }
};
const BI_CLS = { 'Attacker': 'xattack', 'Defender': 'xdefense', 'Speedster': 'balloon', 'All-Rounder': 'potion', 'Supporter': 'potion' };
// A class's battle item in this match: in a duel a Speedster's is a Potion (v117), as there is no base to hop from and
// the spots are close; with the balloon, Speedsters won about 8 points fewer duels.
function biOf(S, cls) { const k = BI_CLS[cls] || 'potion'; return k === 'balloon' && S && S.mode === 'duel' ? 'potion' : k; }
const SUP_K = { heal: 1, guard: 1, haste: 1, hex: 1, power: 1 }, AID_K = { heal: 1, guard: 1, haste: 1 }, RANGED_K = { shot: 1, multi: 1, beam: 1, cone: 1, nova: 1 };
// A Pokémon's class comes from the final form of its chosen line: its stats and the kind of moves it has. A Supporter
// helps its team: it knows a move that heals, shields or speeds up, or it is built like Blissey (all HP, no attack). A hard
// hitter that is just bulky (Snorlax) is a Defender instead.
function classOf(path) {
  const m = BYDEX[path[path.length - 1][0]], s = m.st, tot = m.bst, k = m.mv.map(function (i) { return MOVES[i].k0; });
  const bulk = (s[0] + s[2] + s[4]) / tot, sup = k.filter(function (x) { return SUP_K[x]; }).length, ranged = k.filter(function (x) { return RANGED_K[x]; }).length;
  const aid = k.some(function (x) { return AID_K[x]; }), nurse = Math.max(s[1], s[3]) <= 80 && s[0] >= 100 && s[4] >= 90, brute = s[1] >= 100 && bulk >= 0.56;
  if (nurse || (aid && !brute && (sup >= 2 || s[4] >= Math.max(s[1], s[3])))) return 'Supporter';
  if (bulk >= 0.56 && s[5] <= Math.max(s[1], s[3])) return 'Defender';
  if (s[5] >= Math.max(s[0], s[2], s[4]) && s[5] >= 0.9 * Math.max(s[1], s[3]) && s[1] >= s[3]) return 'Speedster';
  if (s[3] > s[1] || ranged >= 3) return 'Attacker';
  return 'All-Rounder';
}

// ----- evolution lines -----
// Pickable: every Pokémon with no pre-evolution in the game, except legendary and mythical ones (saved for map objectives).
const BASES = MONS.filter(function (m) { return !PRE[m.dex] && !LEG.has(m.dex); });
// Every way a line can go, as [[dex, level it is reached], ...]; Eevee has eight.
// Evolution levels, capped at 9 so every line is in its final form by the time its Ultimate unlocks.
const EVO_MAX = 9;
function linePaths(base) { const out = []; (function walk(d, acc) { const nx = EVO[d]; if (!nx) out.push(acc); else nx.forEach(function (e) { walk(e[0], acc.concat([[e[0], Math.min(EVO_MAX, e[1])]])); }); })(base, [[base, 1]]); return out; }

// ----- moves -----
// How each kind of move plays here. Cooldowns are in ticks; ranges are what the auto-aim and the CPU use.
function mp(m) {
  const p = m.p, s = 60;
  switch (m.k) {
    case 'melee': return { wind: 8, cd: (p <= 60 ? 4 : p <= 85 ? 5.5 : 7) * s, range: 78, arc: 1.1 };
    case 'flurry': return { wind: 7, cd: 7 * s, hits: 3, gap: 9, range: 74, arc: 1.2 };
    case 'dash': return { wind: 12, cd: (p < 90 ? 6 : p < 120 ? 7.5 : 9) * s, t: 14, spd: 10.5, range: 150 };
    case 'shot': return { wind: 8, cd: (p <= 60 ? 4 : p <= 90 ? 6 : 8) * s, spd: 10.5, r: 14, life: 47, range: 470 };
    case 'multi': return { wind: 8, cd: 6.5 * s, spd: 8, r: 8, life: 54, count: 3, range: 420 };
    case 'beam': return { wind: 20, cd: (p <= 95 ? 8 : 10) * s, dur: 25, len: 400, w: 14, every: 5, range: 390 };
    case 'cone': return { wind: 14, cd: (p >= 120 ? 11 : 8) * s, range: 190, half: 0.55 };
    case 'nova': return { wind: 24, cd: (p >= 120 ? 12 : 10) * s, r: 145, range: 130 };
    case 'air': return { wind: 10, cd: 11 * s, T: 60, r: 115, reach: 330, range: 320 };
    case 'leap': return { wind: 10, cd: 7 * s, T: 26, r: 95, reach: 270, range: 260 };
    case 'hook': return { wind: 10, cd: 8 * s, spd: 13, r: 14, life: 31, range: 400, pull: 10 };
    case 'wall': return { wind: 12, cd: 10 * s, n: 5, gap: 30, r: 18, T: 180, reach: 300, range: 280 };
    case 'blink': return { wind: 4, cd: (p > 0 ? 8 : 10) * s, r: 90, reach: 260, range: 240 };
    case 'burrow': return { wind: 8, cd: 9 * s, T: 52, r: 110, reach: 290, range: 280 };
    case 'hex': return { wind: 12, cd: 9 * s, spd: 7, r: 11, life: 66, range: 430 };
    case 'heal': return { wind: 16, cd: 14 * s, range: 9999 };
    case 'guard': return { wind: 2, cd: 10 * s, t: 150, range: 9999 };
    case 'haste': return { wind: 6, cd: 15 * s, t: 240, range: 9999 };
    default: return { wind: 10, cd: 15 * s, t: 300, range: 9999 }; // power up
  }
}
// Three kinds the data doesn't have, given by name: a hook pulls the first enemy it hits to you, a wall raises a line of rocks
// that blocks enemies and their moves for 3 s, a blink takes you to the spot at once (and strikes there, if it has power).
// k0 keeps the data's own kind, which classes and Ultimates still go by.
const NEWK = { hook: ['Vine Whip', 'Whirlpool', 'Dragon Tail', 'Smack Down', 'Leaf Tornado'], wall: ['Rock Tomb', 'Rock Slide', 'Ancient Power'], blink: ['Shadow Sneak', 'Feint Attack', 'Feint', 'Teleport'] };
MOVES.forEach(function (m) { m.k0 = m.k; });
Object.keys(NEWK).forEach(function (k) { NEWK[k].forEach(function (n) { MOVES.forEach(function (m) { if (m.n === n) m.k = k; }); }); });
MOVES.forEach(function (m) { m.q = mp(m); });
// Ultimates: each line's final form's biggest move at full scale. Some famous moves fall from the sky or race along the ground.
const USTYLE = { 'Thunder': 'rain', 'Draco Meteor': 'rain', 'Origin Pulse': 'rain', 'Rock Slide': 'rain', 'Ancient Power': 'rain', 'Meteor Beam': 'rain', 'Make It Rain': 'rain', 'Wildbolt Storm': 'rain', 'Doom Desire': 'rain', 'Future Sight': 'rain', 'Icicle Crash': 'rain', 'Star Assault': 'rain', 'Diamond Storm': 'rain', 'Rock Wrecker': 'rain', 'Seed Flare': 'rain', 'Judgment': 'rain', 'Thunderbolt': 'rain', 'Hurricane': 'rain', 'Power Gem': 'rain', 'Blizzard': 'rain',
  'Blast Burn': 'erupt', 'Frenzy Plant': 'erupt', 'Eruption': 'erupt', 'Earth Power': 'erupt', 'Precipice Blades': 'erupt', 'Stone Edge': 'erupt', 'Magma Storm': 'erupt', 'Power Whip': 'erupt', 'Solar Beam': 'beam', 'Leaf Storm': 'erupt', 'Overheat': 'erupt', 'Fire Blast': 'erupt', 'Sludge Wave': 'erupt', 'Water Spout': 'erupt', 'Surf': 'erupt', 'Muddy Water': 'erupt', 'Inferno': 'erupt', 'Earthquake': 'nova', 'Petal Blizzard': 'nova', 'Explosion': 'nova' };
// UK: an Ultimate's power by its kind (v115), so that each kind deals nearer the same in a match. In 120 CPU Skirmish
// matches (with v115's other changes), one cast dealt this much to enemy Pokémon, in full hits on the Pokémon it was aimed
// at: shot 0.58 and dash 0.68 (one hit, often dodged), flurry 0.93, erupt 1.16, nova 1.16, air 1.14, rain 1.39, beam 1.45,
// leap 1.52 (several hits, or several Pokémon); 1.08 on average (v114, before the CPUs held their fights: 0.57 to 1.20).
// The factors close half of each kind's gap to the average, so one that is hard to land still pays less than a sure one,
// and an Ultimate's average power stays as it was (1.01 over the casts measured).
// v117: with those, a shot still landed 0.86 of a full hit per cast and a dash 0.87, against 1.08 to 1.31 for the other
// kinds, and lines with a shot Ultimate won 36% of their Skirmish slots: shot 1.35 to 1.7 and dash 1.25 to 1.45.
const UK = { shot: 1.7, dash: 1.45, flurry: 1.1, cone: 1.05, erupt: 0.95, nova: 0.95, air: 0.95, burrow: 0.95, rain: 0.88, beam: 0.86, leap: 0.85 };
const UQ = { rain: { wind: 40, n: 6, r: 85, frac: 0.45, range: 420 }, erupt: { wind: 40, n: 7, r: 70, frac: 0.6, range: 450 }, beam: { wind: 40, dur: 40, len: 560, w: 26, every: 5, range: 540 }, nova: { wind: 40, r: 210, range: 190 }, cone: { wind: 40, range: 290, half: 0.7 }, shot: { wind: 40, spd: 12, r: 34, life: 53, range: 560 }, dash: { wind: 40, t: 22, spd: 13, range: 280 }, flurry: { wind: 40, hits: 5, gap: 7, range: 96, arc: 1.4 }, air: { wind: 30, T: 64, r: 165, reach: 380, range: 370 }, leap: { wind: 30, T: 28, r: 150, reach: 360, range: 350 }, burrow: { wind: 30, T: 56, r: 160, reach: 360, range: 350 }, rally: { wind: 30, r: 170, ally: 440, range: 9999 } };
function ultOf(m, pool, force) {
  // the line's strongest move of its own types (its first type counts a fifth more), so Lycanroc's ultimate is a rock move
  // rather than Giga Impact, and Gengar's a ghost move rather than a poison one.
  // force: a healing move, which a Supporter line turns into a team heal instead
  // Since v115 the attack stat a move uses counts too, as for an upgrade (moveWorth): a move of the line's weaker attack
  // stat is worth that much less, so Gyarados no longer takes Hydro Pump, which hit with 48% of its Attack. Not for a
  // crossover fighter, whose row names its Ultimate (and which plays its own, xu, with js/crossmoves.js).
  let bi = force !== undefined ? force : m.ult === undefined ? m.mv[0] : m.ult, bv = -1;
  if (force === undefined) {
    const all = [bi].concat(pool || []).filter(function (i) { return MOVES[i].p > 0; }), own = all.filter(function (i) { return m.ty.indexOf(MOVES[i].t) >= 0; }), s = m.st, top = Math.max(s[1], s[3], 1), wt = !XO[m.dex];
    (own.length ? own : all).forEach(function (i) { const x = MOVES[i], v = x.p * (x.t === m.ty[0] ? 1.2 : 1) * (x.t === 0 && m.ty.indexOf(0) < 0 ? 0.8 : 1) * (wt ? (x.sp ? s[3] : s[1]) / top : 1); if (v > bv) { bv = v; bi = i; } }); }
  const b = MOVES[bi];
  const bk = b.k0 || b.k, k = SUP_K[bk] && bk !== 'hex' ? 'rally' : USTYLE[b.n] || (bk === 'melee' ? 'flurry' : bk === 'multi' || bk === 'hex' ? 'shot' : UQ[bk] ? bk : 'nova');
  return { n: b.n, t: b.t, p: k === 'rally' ? 90 : Math.min(240, Math.max(110, b.p) * 1.6) * (UK[k] || 1), k: k, sp: b.sp, drain: b.drain, ail: b.ail, ch: b.ch, ult: true, q: UQ[k] };
}
// A line's moves: the weakest attack of its own types and the weakest other move to start with, the strongest offered as
// upgrades at levels 5 and 7, the ultimate at 9. Since v117 the two to start with are, where the line has them, damaging
// moves of its better attack stat (by its final form's, at least KIT_FIT of it, as moveWorth weighs them) or moves that do
// no damage: Gallade started with special Draining Kiss on 65 Sp. Atk against 125 Attack. Not for a crossover fighter,
// whose row names its moves.
const KIT_FIT = 0.8;
function makeKit(path) {
  const pool = [];
  path.forEach(function (e) { BYDEX[e[0]].mv.forEach(function (i) { if (pool.indexOf(i) < 0) pool.push(i); }); });
  const val = function (i) { return MOVES[i].p > 0 ? MOVES[i].p : 72; };
  pool.sort(function (a, b) { return val(a) - val(b) || a - b; });
  const tys = []; path.forEach(function (e) { BYDEX[e[0]].ty.forEach(function (t) { if (tys.indexOf(t) < 0) tys.push(t); }); });
  const fm = BYDEX[path[path.length - 1][0]], s = fm.st, top = Math.max(s[1], s[3], 1);
  const fit = function (i) { const x = MOVES[i]; return !!XO[fm.dex] || !(x.p > 0) || (x.sp ? s[3] : s[1]) / top >= KIT_FIT; };
  const own = function (i) { return MOVES[i].p > 0 && MOVES[i].p <= 90 && tys.indexOf(MOVES[i].t) >= 0; }; // Pichu starts with an Electric move
  let a = pool.find(function (i) { return own(i) && fit(i); }); if (a === undefined) a = pool.find(own);
  if (a === undefined) a = pool.find(function (i) { return MOVES[i].p > 0; }); if (a === undefined) a = pool[0];
  const rest = pool.filter(function (i) { return i !== a; }), b0 = rest.find(fit), b = b0 !== undefined ? b0 : rest.length ? rest[0] : a, r = rest.filter(function (i) { return i !== b; }), n = r.length;
  // a Supporter line that knows a healing move gets the team heal as its ultimate
  // (a crossover fighter's is the one its kit names)
  const healer = fm.xu !== undefined ? fm.xu : classOf(path) === 'Supporter' ? pool.filter(function (i) { return MOVES[i].k === 'heal'; }).pop() : undefined;
  const opts = [[r[n - 1], r[n - 3]].filter(function (x) { return x !== undefined; }), [r[n - 2], r[n - 4]].filter(function (x) { return x !== undefined; })];
  if (!XO[fm.dex]) moreOpts(path, pool, a, b, opts);
  return { a: a, b: b, opts: opts, ult: ultOf(fm, pool, healer) };
}
// More moves to choose from (v122): each upgrade offers up to KIT_N, the two above and more from the moves the line knows
// (its forms' four in DATA that aren't offered, then what they learn by levelling up, js/learn.js), as sidegrades: no
// stronger than the strongest move that upgrade offered before (so no power creep), stronger than the moves it starts
// with, of its better attack stat (KIT_FIT), and at most one that does no damage, worth as much to its class as a
// damaging one (UTIL). The first upgrade, which takes the place of a move of its own types, leans to its own types; the
// second to other types and moves that do no damage. Each pick favours a shape and a type the upgrade doesn't offer yet.
// Until v122 an upgrade offered two moves at most, and in 163 of 468 lines one (a line that knows only four moves).
const KIT_N = 3, LEARNED = typeof LEARN !== 'undefined' ? LEARN : {}, OPT_UTIL = { heal: 1, guard: 1, haste: 1, power: 1, hex: 1, blink: 1, wall: 1 };
function moreOpts(path, pool, a, b, opts) {
  const fm = BYDEX[path[path.length - 1][0]], s = fm.st, top = Math.max(s[1], s[3], 1), cls = classOf(path), tys = [], cand = [];
  path.forEach(function (e) { BYDEX[e[0]].ty.forEach(function (t) { if (tys.indexOf(t) < 0) tys.push(t); }); });
  pool.concat.apply(pool, path.map(function (e) { return LEARNED[e[0]] || []; })).forEach(function (i) { if (cand.indexOf(i) < 0) cand.push(i); });
  const used = [a, b].concat(opts[0], opts[1]), pw = function (i) { return MOVES[i].p > 0 && MOVES[i].k !== 'hex' ? MOVES[i].p : 0; };
  const floor = Math.max(50, Math.min(pw(a), pw(b)) + 10), utilV = function (i) { const t = UTIL[MOVES[i].k] || {}; return t[cls] || t[''] || 60; };
  const cap = opts.map(function (o, k) { const q = o.length ? o : opts[1 - k]; return Math.max(80, Math.max.apply(null, q.map(pw).concat([0]))); });
  const ok = function (i) { const x = MOVES[i]; if (used.indexOf(i) >= 0) return false; return pw(i) ? x.p >= floor && (x.sp ? s[3] : s[1]) / top >= KIT_FIT : !!OPT_UTIL[x.k] && utilV(i) >= 85; };
  const worth = function (i, k) { const x = MOVES[i], own = tys.indexOf(x.t) >= 0, mine = pool.indexOf(i) >= 0 ? 1.1 : 1;
    if (pw(i)) return x.p * (own ? 1.2 : 1) * (x.sp ? s[3] : s[1]) / top * (k ? (own ? 0.95 : 1.05) : (own ? 1.1 : 0.9)) * mine;
    return utilV(i) * (k ? 1.05 : 0.85) * mine; };
  for (let round = 0; round < KIT_N; round++) for (let k = 0; k < 2; k++) {
    const o = opts[k]; if (o.length >= KIT_N) continue;
    const util = o.some(function (i) { return !pw(i); }); let bi = -1, bv = -1;
    cand.forEach(function (i) { if (!ok(i) || (pw(i) && MOVES[i].p > cap[k]) || (!pw(i) && util)) return;
      const v = worth(i, k) * (o.some(function (j) { return MOVES[j].k === MOVES[i].k; }) ? 0.85 : 1) * (o.some(function (j) { return MOVES[j].t === MOVES[i].t; }) ? 0.9 : 1);
      if (v > bv || (v === bv && i < bi)) { bv = v; bi = i; } });
    if (bi >= 0) { o.push(bi); used.push(bi); }
  }
}
function mvObj(i, plus) { const m = MOVES[i]; return { i: i, n: m.n, t: m.t, p: m.p * (plus ? 1.2 : 1), k: m.k, sp: m.sp, drain: m.drain, ail: m.ail, ch: m.ch, hm: m.hm, q: m.q, plus: !!plus }; }
// Level milestones. Everything else a level gives is stats.
const UNLOCK = { 2: 'b', 5: 'upA', 7: 'upB', 9: 'ult', 11: 'plusA', 13: 'plusB' };
const XP_AT = [0, 0]; for (let L = 2; L <= 15; L++) XP_AT[L] = XP_AT[L - 1] + 100 + 60 * (L - 2);
const MAXLV = 15, EN_MAX = 50;
// Comebacks. A knocked-out Pokémon drops half the energy it carried as orbs anyone can pick up, and energy past the cap drops
// for teammates. A KO pays more when the victim's team leads on points (a shutdown), never when it trails, and the boss pays
// a bounty to a team that is behind. Both are shown to both teams.
const ORB = { life: 20 * 60, r: 26, size: 5 }, KO_EN = 4, BUFF_T = 45 * 60;
function shutdown(S, u) { if (rift(S)) return 0; const lead = S.score[u.team] - S.score[1 - u.team]; return lead > 0 ? Math.min(20, Math.round(lead * 0.15)) : 0; }
function bossBounty(S, team) { if (rift(S)) return 0; const gap = S.score[1 - team] - S.score[team]; return gap >= 20 ? Math.min(15, Math.round(gap * 0.1)) : 0; }
// A team 20 or more points behind also has a bounty on the enemy goal: its next score there adds bonus points. Once claimed,
// the next one comes 40 s later.
function goalBounty(S, team) { if (rift(S)) return 0; const gap = S.score[1 - team] - S.score[team]; return gap >= 20 && S.t >= S.gb[team] ? Math.min(25, Math.max(5, Math.round(gap * 0.15))) : 0; }
// On the Rift, a Pokémon on a KO streak, or on a team ahead on coins, is worth more coins to whoever knocks it out.
function koBounty(S, u) {
  if (!rift(S)) return 0;
  let a = 0, b = 0; S.mons.forEach(function (m) { if (m.team === u.team) a += m.earned; else b += m.earned; });
  return Math.min(250, 30 * Math.max(0, (u.streak || 0) - 1) + Math.max(0, Math.round((a - b) * 0.05)));
}
// How far a team's average level is behind the other's.
function levelLag(S, team) { let a = 0, b = 0, na = 0, nb = 0; S.mons.forEach(function (m) { if (m.team === team) { a += m.lvl; na++; } else { b += m.lvl; nb++; } }); return na && nb ? b / nb - a / na : 0; }
// Kill XP by level gap, as in LoL: 20% more for each level the victim is above you past the first, 20% less below, at least 40%.
function gapXp(d) { return d > 1 ? Math.min(1.8, 1 + 0.2 * (d - 1)) : d < -1 ? Math.max(0.4, 1 + 0.2 * (d + 1)) : 1; }
// Ticks a score takes: half a second plus 2 ticks per energy, twice as fast with the boss's buff.
function scoreNeed(S, u) { return (30 + 2 * u.energy) * (S.buff[u.team] > S.t ? 0.5 : 1); }

// ----- held items -----
// Coins (₽) come from scoring, KOs, assists, minions, wild Pokémon, towers and a steady trickle. They buy held items at
// your own base or while you are knocked out. Up to three at once; each has three tiers bought one after another, and
// t holds its bonus at each tier. Selling one gives back half of what it cost.
// g: the shop's group (attack, defense, other). u: how its tiers read when they are not a percentage (seconds).
// a: a two-letter code for the scoreboard (v56). ds: the effect in fewer words, for the shop's rows (v121)
const ITEMS = [
  { k: 'band', a: 'MB', n: 'Muscle Band', d: 'Attack', t: [0.08, 0.14, 0.2], s: 'Attack', c: '#f07040', g: 'atk' },
  { k: 'glasses', a: 'WG', n: 'Wise Glasses', d: 'Sp. Atk', t: [0.08, 0.14, 0.2], s: 'Sp. Atk', c: '#a070f0', g: 'atk' },
  { k: 'scope', a: 'SL', n: 'Scope Lens', d: 'chance of a critical hit (1.5x damage) on Pokémon and wild Pokémon', ds: 'crit chance (1.5x damage)', t: [0.1, 0.17, 0.25], s: 'crit chance', c: '#e85a5a', g: 'atk' },
  { k: 'orb', a: 'LO', n: 'Life Orb', d: 'damage from your attacks and moves; each damaging move costs some of your max HP (1.4%, 2.2% and 3% at tiers 1 to 3)', ds: 'damage; damaging moves cost 1.4-3% max HP', t: [0.1, 0.16, 0.22], s: 'damage', c: '#9a5ad0', g: 'atk' },
  // v117: every move and Ultimate, three times as much when super effective (BELT_SE). Until then only super-effective hits:
  // at tier 3 in a duel it was worth 2.5 points of win rate, against 12 to 21 for Muscle Band or Wise Glasses. Now +6 (on
  // 120 pairings: Life Orb +10, Muscle Band +12; at 11% it was +2.5, at 17% +5).
  { k: 'belt', a: 'XB', n: 'Expert Belt', d: 'damage from moves and Ultimates, three times that when super effective', ds: 'move damage, x3 when super effective', t: [0.1, 0.16, 0.22], s: 'move damage (x3 super effective)', c: '#d0a040', g: 'atk' },
  { k: 'claw', a: 'QC', n: 'Quick Claw', d: 'faster attacks', t: [0.06, 0.11, 0.16], s: 'attack speed', c: '#e8d040', g: 'atk' },
  { k: 'barb', a: 'PB', n: 'Poison Barb', d: 'cut to the healing of enemy Pokémon you hit, for 2.5 s', ds: 'heal cut on enemies you hit (2.5 s)', t: [0.3, 0.45, 0.6], s: 'heal cut', c: '#b060c0', g: 'atk' },
  { k: 'weight', a: 'PW', n: 'Power Weight', d: 'Max HP', t: [0.06, 0.1, 0.14], s: 'max HP', c: '#a0a8b8', g: 'def' },
  { k: 'helmet', a: 'RH', n: 'Rocky Helmet', d: 'Defense', t: [0.1, 0.18, 0.26], s: 'Defense', c: '#c09058', g: 'def' },
  { k: 'vest', a: 'AV', n: 'Assault Vest', d: 'Sp. Def', t: [0.1, 0.18, 0.26], s: 'Sp. Def', c: '#e05058', g: 'def' },
  { k: 'evio', a: 'EV', n: 'Eviolite', d: 'Defense and Sp. Def while you can still evolve', t: [0.2, 0.32, 0.45], s: 'defenses until evolved', c: '#c878d8', g: 'def' },
  { k: 'left', a: 'LF', n: 'Leftovers', d: 'of max HP back each second', t: [0.003, 0.005, 0.007], s: 'HP back a second', c: '#58b848', g: 'def' },
  { k: 'bell', a: 'SH', n: 'Shell Bell', d: 'of damage dealt heals you', t: [0.04, 0.07, 0.1], s: 'of damage as HP', c: '#f0c890', g: 'def' },
  { k: 'sash', a: 'FS', n: 'Focus Sash', d: 'A knockout blow leaves you at a quarter of your HP, once every', ds: 'Survive a KO at 25% HP, once every', t: [120, 100, 80], u: 's', s: 'survive a KO, every', c: '#f08848', g: 'def' },
  { k: 'cloak', a: 'CC', n: 'Covert Cloak', d: 'shorter status effects on you', t: [0.35, 0.6, 0.8], s: 'shorter statuses', c: '#6a8aa8', g: 'def' },
  { k: 'float', a: 'FL', n: 'Float Stone', d: 'Move speed', t: [0.05, 0.08, 0.11], s: 'move speed', c: '#70c8e8', g: 'other' },
  { k: 'herb', a: 'PH', n: 'Power Herb', d: 'shorter move cooldowns (not the Ultimate)', t: [0.06, 0.11, 0.16], s: 'shorter cooldowns', c: '#68c060', g: 'other' },
  { k: 'soothe', a: 'SO', n: 'Soothe Bell', d: 'heals and shields you give', t: [0.1, 0.18, 0.26], s: 'heals and shields', c: '#f0a0c0', g: 'other' },
  { k: 'eject', a: 'EJ', n: 'Eject Button', d: 'Falling below 30% HP gives a burst of speed for', t: [1.5, 2, 2.5], u: 's', s: 'burst of speed', c: '#e84848', g: 'other' },
  { k: 'egg', a: 'LE', n: 'Lucky Egg', d: 'Experience (sells back in full at the top level)', t: [0.1, 0.18, 0.25], s: 'experience', c: '#f4e8c8', g: 'other' },
  // since v56, the answer to defense items: a share of the target's Defense and Sp. Def ignored, twice that against one holding
  // the item that raises the defense the hit is taken on (razorCut; any of Rocky Helmet, Assault Vest or Eviolite until v115)
  // (last in the list, so that matches saved by earlier versions keep their items)
  { k: 'razor', a: 'RC', n: 'Razor Claw', d: 'of the target\'s Defense and Sp. Def ignored (twice that against the item that raises the one you hit: a Rocky Helmet for physical hits, an Assault Vest for special ones, an Eviolite for both)', ds: 'of defenses ignored, x2 through a defense item', t: [0.06, 0.1, 0.14], s: 'defense ignored', c: '#b8c4d8', g: 'atk' }
];
const IBY = {}; ITEMS.forEach(function (it) { IBY[it.k] = it; });
// Why an item can do nothing for a Pokémon (since v53), or '' when it can help: for the shop and the Pokémon page, never the
// CPUs. Over the line (path, kit): Muscle Band with no Attack move or basic attack at any stage, Wise Glasses likewise with
// Sp. Atk, Eviolite on a line that doesn't evolve, Soothe Bell with nothing that heals or shields. With the unit u, also what
// stopped helping: Eviolite once fully evolved, a Lucky Egg at the top level.
function itemNoUse(path, kit, k, u) {
  const mv = [kit.a, kit.b].concat(kit.opts[0], kit.opts[1]).map(function (i) { return MOVES[i]; });
  if (k === 'band' || k === 'glasses') {
    const sp = k === 'glasses';
    if (mv.concat([kit.ult]).some(function (m) { return m.p > 0 && m.sp === sp; })) return '';
    if (path.some(function (e) { const s = BYDEX[e[0]].st; return sp ? s[3] > s[1] : s[1] >= s[3]; })) return ''; // its basic attack
    return sp ? 'its attacks all use Attack' : 'its attacks all use Sp. Atk';
  }
  if (k === 'evio') return path.length === 1 ? 'it doesn\'t evolve' : u && !u.path[u.pi + 1] ? 'it is fully evolved' : '';
  if (k === 'soothe') return mv.some(function (m) { return m.k === 'heal' || m.k === 'guard'; }) || kit.ult.k === 'rally' || kit.ult.k === 'heal' ? '' : 'it has no move that heals or shields';
  if (k === 'egg' && u && u.lvl >= MAXLV) return 'it is at the top level';
  return '';
}
const ITEM_COST = [200, 400, 650], ITEM_SLOTS = 3, COIN_TICK = 2, BELT_SE = 3; // the trickle: 2 ₽ a second
// v121, from duels of each item against none (120 pairings, both sides, same seeds; win rate in points):
// - Life Orb's cost by tier (it was 3% at every tier, and tier 1 gave +0.0: its damage paid for its cost and no more; now
//   +5.8, tier 3 as it was at +15.4)
// - a Poison Barb's cut lasts BARB_T and its tier sets how much (t: 30, 45, 60%); it was 40% for 1.5, 2.5 or 3.5 s, and
//   since every hit renews it tiers 1 and 3 played the same (+3.3)
// - a Focus Sash leaves a quarter of your HP (SASH_HP), not 1: tier 3 from +0.4 to +5.0
// - Covert Cloak 35, 60, 80% (was 20, 35, 50%): against a team that deals in statuses from +3.3 to +7.1
const ORB_COST = [0.014, 0.022, 0.03], BARB_T = 150, SASH_HP = 0.25;
// Razor Claw's cut of a target's defenses (v56): its share, doubled against a defense item; not on structures.
// Since v115 only against the item that raises the defense the hit is taken on: a Rocky Helmet (Defense) for a physical hit,
// an Assault Vest (Sp. Def) for a special one, an Eviolite (both) for either.
const DEF_ITEMS = ['helmet', 'vest', 'evio'];
function razorCut(src, tgt, sp) { const r = itemB(src, 'razor'); return r && tgt.items && tgt.items.some(function (h) { return h.k === 'evio' || h.k === (sp ? 'vest' : 'helmet'); }) ? r * 2 : r; }
function itemL(u, k) { const L = u.items; if (L) for (let i = 0; i < L.length; i++) if (L[i].k === k) return L[i].l; return 0; }
function itemB(u, k) { const L = u.items; if (L) for (let i = 0; i < L.length; i++) if (L[i].k === k) return IBY[k].t[L[i].l - 1]; return 0; }
function itemCost(u, k) { const L = u.items; let l = 0; for (let i = 0; i < L.length; i++) if (L[i].k === k) l = L[i].l; return l >= 3 || (!l && L.length >= ITEM_SLOTS) ? 0 : ITEM_COST[l]; }
function itemRefund(it, u) { let c = 0; for (let l = 0; l < it.l; l++) c += ITEM_COST[l]; return it.k === 'egg' && u && u.lvl >= MAXLV ? c : Math.floor(c / 2); } // a Lucky Egg is no use at the top level: it sells back in full
// In a duel also anywhere during each round's countdown (S.intro, v117): its spots are far from the bases, which it never
// goes back to, so in 12 duels 8 winners never spent the ₽450 they started with. Without S (main.js), base and KO only.
function canShop(u, S) { return u.dead || inBase(u, u.team) || !!S && S.mode === 'duel' && S.intro > 0; }
// Catch-up, so items don't snowball: a team behind on points or on coins earned gets up to 30% more, one ahead up to 15%
// less. Until v115 it was 60% more and 30% less, with the points gap counting twice as much (/ 150), and in Skirmish the
// losing team out-earned the winners in 73% of 120 CPU matches (43% with these values).
function coinK(S, team) {
  if (!S.mons.some(function (m) { return m.team !== team; })) return 1; // Survival: nobody to catch up with (v122: it took waves beaten for a lead, and cut every coin by 15%)
  let a = 0, b = 0; S.mons.forEach(function (m) { if (m.team === team) a += m.earned; else b += m.earned; });
  const g = (rift(S) ? 0 : (S.score[1 - team] - S.score[team]) / 300) + (b - a) / (a + b + 1500) * 2; // on the Rift, S.score counts KOs
  return clamp(1 + g, 0.85, 1.3);
}
// The part of a coin a payment leaves over is kept (u.coinF) for the next (v117): rounded, the 2 ₽ trickle came out at 2
// for any factor from 0.85 to 1.24, so the leading team's trickle was never cut.
function gainCoin(S, u, n, show) { if (!u.items || n <= 0) return; const f = (u.coinF || 0) + n * coinK(S, u.team) * S.mk.coin; n = Math.floor(f); u.coinF = f - n; if (n <= 0) return; u.coin += n; u.earned += n; if (show && u === S.human) txt(S, u.x - 18, u.y - 70, '+' + n + '₽', '#ffd23f'); }
function buyItem(S, u, k) {
  const c = itemCost(u, k); if (!c || !IBY[k] || u.coin < c || !canShop(u, S)) return false;
  u.coin -= c; let it = null; u.items.forEach(function (x) { if (x.k === k) it = x; });
  if (it) it.l++; else u.items.push(it = { k: k, l: 1 });
  const was = u.mhp; restat(u); if (!u.dead) u.hp = Math.min(u.mhp, u.hp + Math.max(0, u.mhp - was));
  ev(S, { t: 'buy', id: u.id, k: k, l: it.l }); return true;
}
function sellItem(S, u, i) {
  const it = u.items[i]; if (!it || !canShop(u, S)) return false;
  u.coin += itemRefund(it, u); u.items.splice(i, 1); restat(u); u.hp = Math.min(u.hp, u.mhp);
  ev(S, { t: 'sell', id: u.id, k: it.k }); return true;
}
// A line's damage item (v121): Muscle Band or Wise Glasses by how its damage leans over the match, counting the last form's
// basic attack as two moves (as foeRead does), each move it has learned, the two it may still pick at half each, and its
// Ultimate; a tie goes by the last form's Attack and Sp. Atk. One already held is kept. Until v121 it went by the stats of
// the form of the moment, so a CPU of the 39 lines whose first form leans the other way from its last (Venomoth, Espeon,
// Gyarados) bought both. The moves overrule the last form's stats in 2 lines (Hypno, Arctozolt).
function dmgItem(u) {
  if (u.items) for (let i = 0; i < u.items.length; i++) if (u.items[i].k === 'band' || u.items[i].k === 'glasses') return u.items[i].k;
  if (!u.path || !u.kit) return u.atk >= u.spa ? 'band' : 'glasses';
  const f = BYDEX[u.path[u.path.length - 1][0]].st, w = [[u.kit.ult, 1]];
  [0, 1].forEach(function (s) { const o = u.kit.opts[s]; if (u.up && u.up[s] && u.mv && u.mv[s]) w.push([MOVES[u.mv[s].i], 1]); else if (!o.length) w.push([MOVES[u.mv && u.mv[s] ? u.mv[s].i : s ? u.kit.b : u.kit.a], 1]); /* (v122) no choice: the move it has (Unown counted as physical until its +) */ else o.forEach(function (i) { w.push([MOVES[i], 1 / o.length]); }); });
  let p = f[1] >= f[3] ? 2 : 0, q = 2 - p;
  w.forEach(function (x) { if (x[0] && x[0].p > 0) { if (x[0].sp) q += x[1]; else p += x[1]; } });
  return p > q || (p === q && f[1] >= f[3]) ? 'band' : 'glasses';
}
// What a CPU buys, by class: its damage item first, then the rest; one of each, then upgrades in the same order.
// lvo: how many answers to the other team (as a CPU's counter level), for the player's suggested build in a match (v121);
// sw, when given, gets what each answer took the place of.
function cpuBuild(u, S, lvo, sw) {
  const dmg = dmgItem(u);
  // An Attacker's second item goes by its line (v117): a Scope Lens, a Life Orb or a Razor Claw, a third of the lines each.
  // Until then every one took the Scope Lens, and in 380 CPU matches none held a Life Orb or a Razor Claw.
  const atk2 = ATK2[u.path ? u.path[0][0] % ATK2.length : 0];
  // v121, from the item duels (balance study; full tier-3 builds against CPU-built ones, 100 duel pairings and 60 of 3v3
  // King of the hill): a Speedster's Scope Lens and Razor Claw (+18 in duels over Float Stone and a Scope Lens or Poison
  // Barb: Float Stone loses a Speedster 2.5 points), an All-Rounder's Razor Claw over Shell Bell (+12 in duels), a
  // Defender's damage item over Leftovers (+6.5 in duels, +6.7 in 3v3), a Supporter's Power Herb over Leftovers (+6.7 in
  // 3v3). No Poison Barb against healers any more: +1.3 even there, in place of items worth 7 to 16.
  const b = u.cls === 'Defender' ? ['weight', S && rift(S) ? 'vest' : 'helmet', dmg] : u.cls === 'Supporter' ? ['weight', 'soothe', 'herb'] : u.cls === 'Speedster' ? [dmg, 'scope', 'razor'] : u.cls === 'Attacker' ? [dmg, atk2, 'float'] : [dmg, 'weight', 'razor'];
  // an item that can do nothing for it (Soothe Bell for a Supporter with no heal or shield) gives way to the next that suits
  // its class (v56)
  if (u.path && u.kit) { const alt = (ITEM_ALSO[u.cls] || []).filter(function (k) { return b.indexOf(k) < 0 && !itemNoUse(u.path, u.kit, k); }); for (let i = 0; i < b.length; i++) if (itemNoUse(u.path, u.kit, b[i])) b[i] = alt.shift() || b[i]; }
  // answers to the other team (v56), one on Normal and all on Hard, where a player doing well counts double: the defense item
  // that suits how they hit, Razor Claw against tanks (for a damage dealer, in place of its third item) and, for a Supporter,
  // Covert Cloak in place of its third item against a team full of statuses (none where there is no enemy Pokémon to
  // answer, as in Survival: v117, every ally there swapped on 0 of 0)
  const lv = lvo !== undefined ? lvo : S && u.ai && u.ai.D ? u.ai.D.counter || 0 : 0, F = lv && S ? foeRead(S, u.team, lv >= 2) : null;
  if (F && F.n) {
    const sw2 = [], di = b.indexOf('helmet') >= 0 ? b.indexOf('helmet') : b.indexOf('vest');
    // never in place of an item it holds (v122): the build is read again at each visit to the shop, and a Defender whose
    // foes came to read as Sp. Atk bought the vest beside its helmet, filling the slot its damage item was to have
    const held = function (i) { return !!(u.items && itemL(u, b[i])); };
    if (di >= 0) { const want = F.sp > F.ph ? 'vest' : F.ph > F.sp ? 'helmet' : b[di]; if (want !== b[di] && b.indexOf(want) < 0 && !held(di)) sw2.push([di, want]); }
    if (b[0] === dmg && F.tank * 2 >= F.n && b.indexOf('razor') < 0 && !held(2)) sw2.push([2, 'razor']);
    if (F.sts * 2 >= F.n && u.cls === 'Supporter' && b.indexOf('cloak') < 0 && !held(2)) sw2.push([2, 'cloak']); // in place of its Power Herb (Leftovers until v121)
    sw2.slice(0, lv >= 2 ? 3 : 1).forEach(function (q) { if (sw) sw[q[1]] = b[q[0]]; b[q[0]] = q[1]; }); // sw (the shop's): what each answer took the place of
  }
  return b;
}
// What a team's opponents are like (v56), for the shop's counters and CPU builds: how many hit mostly with Attack or with
// Sp. Atk (the basic attack counting as two moves), heal (a Supporter or a healing move), cause statuses (two moves or more),
// or are tanky (Defenders, or holding Rocky Helmet, Assault Vest or Eviolite: items show on the scoreboard). With `fed`, a
// player doing well (three KOs or more, the most on their team) counts double. n: the total weight.
function foeRead(S, team, fed) {
  const foes = S.mons.filter(function (m) { return m.team !== team; }), top = foes.reduce(function (a, m) { return Math.max(a, m.kos); }, 0), r = { n: 0, ph: 0, sp: 0, heal: 0, sts: 0, tank: 0 };
  foes.forEach(function (m) {
    // v121: its moves as they will stand: one learned in a slot counts whole, and while a slot's choices are open each counts
    // as a share (half, of two); the first two moves, which those replace at levels 5 and 7, not at all, and the Ultimate
    // only for damage. Until v121 all six counted, though a Pokémon learns one of each pair: 67 of 119 lines read as dealing
    // in statuses only by taking both.
    const w = fed && m.ctl === 'human' && m.kos >= 3 && m.kos >= top ? 2 : 1, mv = [[m.kit.ult, 1]];
    [0, 1].forEach(function (s) { const o = m.kit.opts[s]; if (m.up && m.up[s] && m.mv[s]) mv.push([MOVES[m.mv[s].i], 1]); else if (!o.length) mv.push([MOVES[m.mv[s] ? m.mv[s].i : s ? m.kit.b : m.kit.a], 1]); else o.forEach(function (i) { mv.push([MOVES[i], 1 / o.length]); }); });
    let p = m.atk >= m.spa ? 2 : 0, q = 2 - p, hl = 0, ai = 0;
    mv.forEach(function (x) { const o = x[0]; if (o.p > 0) { if (o.sp) q += x[1]; else p += x[1]; } if (o !== m.kit.ult) { if (o.k === 'heal') hl += x[1]; if (o.ail) ai += x[1]; } });
    r.n += w; if (p > q) r.ph += w; else if (q > p) r.sp += w;
    if (m.cls === 'Supporter' || hl >= 1) r.heal += w;
    if (ai >= 2) r.sts += w;
    if (m.cls === 'Defender' || m.items.some(function (h) { return DEF_ITEMS.indexOf(h.k) >= 0; })) r.tank += w;
  });
  return r;
}
// More items that suit each class, after its build (the shop's "Also good for", and what takes the place of an item that
// can do nothing for a Pokémon).
const ATK2 = ['scope', 'orb', 'razor'];
const ITEM_ALSO = { Attacker: ['orb', 'belt', 'razor', 'claw', 'scope', 'herb', 'bell'], Speedster: ['claw', 'belt', 'orb', 'bell', 'herb', 'eject'], 'All-Rounder': ['bell', 'claw', 'scope', 'herb', 'helmet', 'vest', 'sash'], Defender: ['left', 'helmet', 'vest', 'cloak', 'sash', 'herb'], Supporter: ['left', 'float', 'cloak', 'sash', 'eject'] }; // v121: no Float Stone for a Speedster (it loses them 2.5 points)
function cpuShop(S, u) {
  const B = !u.ai.build || u.items.length < ITEM_SLOTS ? (u.ai.build = cpuBuild(u, S)) : u.ai.build; // rethought at each visit while it has a free slot
  if (u.items.length < ITEM_SLOTS) for (let i = 0; i < B.length; i++) if (!itemB(u, B[i])) { if (u.coin >= itemCost(u, B[i])) buyItem(S, u, B[i]); return; }
  const lo = cpuUp(u, B); if (lo && u.coin >= itemCost(u, lo.k)) buyItem(S, u, lo.k);
}
// The held item a CPU raises next: the lowest tier among its build's items, then among the rest (v121: before, the lowest of
// any, so an item outside its plan took coins as soon as it lagged).
function cpuUp(u, B) { let lo = null, lb = null; u.items.forEach(function (x) { if (x.l >= 3) return; if (B.indexOf(x.k) >= 0) { if (!lb || x.l < lb.l) lb = x; } else if (!lo || x.l < lo.l) lo = x; }); return lb || lo; }

// Status: 1 paralysis (slow), 2 sleep, 3 freeze (both a short stun), 4 burn, 5 poison (both drain health). A Pokémon can carry
// several at once, each on its own timer (u.sts[k], ticks left), but only one stun: sleep and freeze don't stack, and for 2 s
// after one ends no new one takes. Burn also weakens physical hits; poison cuts the healing you get, as the Poison Barb does.
const STAT = { 1: { n: 'PAR', f: 'Paralysed', c: '#e8b818', t: 180 }, 2: { n: 'SLP', f: 'Asleep', c: '#b4b8e0', t: 70 }, 3: { n: 'FRZ', f: 'Frozen', c: '#70c8d8', t: 50 },
  4: { n: 'BRN', f: 'Burned', c: '#f07828', t: 240 }, 5: { n: 'PSN', f: 'Poisoned', c: '#b060c0', t: 300 }, 6: { n: 'SLW', f: 'Slowed', c: '#8fb8d8', t: 90 } };
const NST = 6; // statuses 1..NST; 6, slowed (by Ice and Ground hits), takes 30% off move speed
const STATUS = { burnK: 0.8, cutK: 0.6, cut: { n: 'CUT', f: 'Heal cut', c: '#e05080' } };
function anySt(u) { const q = u.sts; return q[1] > 0 || q[2] > 0 || q[3] > 0 || q[4] > 0 || q[5] > 0 || q[6] > 0; }
function clearSts(u) { if (u.sts) for (let k = 1; k <= NST; k++) u.sts[k] = 0; }
// The share of a heal that lands: less while poisoned or cut by a Poison Barb.
// What a burn (4) or poison (5) takes of max HP every half second, and a Pokémon's health less what those it carries will
// still take (they never knock out, so at least 1). The CPUs decide by that, for themselves and for the enemies they weigh.
const DOT = { 4: 0.0075, 5: 0.01 };
function effHp(u) {
  const q = u.sts; if (!q || !(q[4] > 0 || q[5] > 0)) return u.hp;
  const a = ab(u); if (a && a.e === 'magic') return u.hp;
  const sh = a && a.e === 'shed' ? 60 : 30;
  return Math.max(1, u.hp - u.mhp * (DOT[4] * Math.ceil(Math.max(0, q[4]) / sh) + DOT[5] * Math.ceil(Math.max(0, q[5]) / sh)));
}
function healK(S, u) { const k = u.sts[5] > 0 || u.cutT > S.t ? STATUS.cutK : 1; return u.cutBT > S.t ? Math.min(k, 1 - u.cutB) : k; } // v121: a Poison Barb's cut by its tier (cutB)
const STIMM = { 1: [T_ELEC], 3: [T_ICE], 4: [T_FIRE], 5: [T_POISON, T_STEEL] };
function typeMul(t, ty) { let e = 1; for (let i = 0; i < ty.length; i++) e *= EFF[t][ty[i]]; return e === 0 ? 0.5 : Math.pow(e, 0.6); } // softened: no immunities, no one-shots

// ----- units -----
let UID = 1;
// Every unit, whatever it is, is made with the same fields in the same order (v162), those it may never use undefined. A
// browser keeps the objects made alike in one layout and reads them straight from their place; and before this a Rift
// match's ninety units were in 29 layouts, with each Pokémon (over a hundred fields, added as they came up) in none at all
// but a table looked up by name, so that every read of a position was slow and left a number behind to be thrown away.
// A field the rules or the drawing give a unit goes in this list (tests/swift.test.js plays matches to check). The drawing's come last.
function Unit() {
  this.id = 0; this.x = 0; this.y = 0; this.r = 16; this.hp = 1; this.mhp = 1; this.dead = false; this.team = 2; this.ty = null; this.atk = 50; this.spa = 50; this.def = 50; this.sdf = 50; this.spd = 2; this.fx = 1; this.fy = 0; this.moving = false; this.sts = null; 
  this.cutT = 0; this.cutB = 0; this.cutBT = 0; this.ccImm = 0; this.shield = 0; this.shieldT = 0; this.lastHurt = -9999; this.flash = 0; this.tgt = 0; this.tgtT = 0; this.cd = 0; this.sn = 0; this.sk = ''; this.an = ''; this.at0 = 0; this.row = 2; this.once = false; this.alen = 30;
  this.k = this.ln = this.s = this.heat = this.back = this.o = this.heatOn = this.hg = this.ox = this.oy = this.top = this.barDy = this.barDx = undefined;
  this.hpLag = this.hpWas = this.wear = this.hpSeen = this.ctl = this.path = this.pi = this.M = this.lvl = this.xp = this.cls = this.CL = this.n = undefined;
  this.dhp = this.single = this.kit = this.mv = this.up = this.kept = this.pend = this.ultOn = this.ultMv = this.ult = this.cds = this.basicCd = undefined;
  this.basicN = this.energy = this.scoring = this.recall = this.cast = this.dash = this.beam = this.flurry = this.air = this.haste = this.power = undefined;
  this.respawn = this.coin = this.earned = this.items = this.bi = this.biCd = this.kos = this.deaths = this.assists = this.dealt = this.taken = undefined;
  this.scored = this.log = this.ko = this.hitBy = this.mhit = this.inp = this.ai = this.act = this.inT = this.range = this.bint = this.role = undefined;
  this.vis = this.ls = this.snSeen = this.wu = this.hit = this.aT = this.lkT = this.lfx = this.lfy = this.frzAt = this.parAt = this.wf = this.sqT = undefined;
  this.sq = this.sqv = this.sqAir = this.sqAn = this.sqN = this.sqFl = this.pk = this.pkT = this.lx = this.ly = this.rfT = this.fpx = this.fpy = undefined;
  this.mdx = this.wph = this.ws = this.brush = this.sep = this.way = this.coinF = this.padT = this.ax = this.ay = this.seenT = this.rev = this.rbT = undefined;
  this.rbBy = this.pull = this.smSlow = this.bb = this.rb = this.streak = this.afx = this.afy = this.hpHold = this.kick = this.bsT = this.bsK = undefined;
  this.mdy = this.lkFoe = this.gl = this.lk = this.mbN = this.wn = this.wb = this.wt = this.hitDir = this.wuT = this.wuOk = this.eatAt = this.pet = undefined;
  this.smiteCd = this.aidT = this.crF = this.trailBuf = this.sz = this.boss = this.camp = this.slam = this.hx = this.hy = this.chX = this.chY = undefined;
  this.chT = this.calm = this.rng = this.ranged = this.big = this.sup = this.off = this.bounty = this.weakT = this.ram = this.horde = this.hb = this.pw = this.crab = undefined;
  this.wwx = this.wwy = this.wetT = this.beamIn = this.udr = this.rcX = this.rcY = this.rcT = this.fidN = this.fps = this.rf = this.rfM = undefined;
}
Unit.prototype = Object.prototype; // a plain object otherwise
supple(new Unit(), 'x y hp mhp shield atk spa def sdf spd fx fy');
// And every shot: a basic attack, a minion's, a tower's bolt, a move's (their own fields first, then the drawing's).
function Shot() {
  this.id = undefined; this.x = 0; this.y = 0; this.vx = 0; this.vy = 0; this.r = 0; this.life = 0; this.src = null; this.team = 0; this.mv = this.hex = this.hook = this.small = this.home = this.frac = this.basic = this.pow = this.boost = this.ty = this.sp = this.minion = this.tower = this.flat = undefined;
  this.ox = this.oy = this.c = this.mdT = undefined;
}
Shot.prototype = Object.prototype; supple(new Shot(), 'x y vx vy');
function shoot(S, o) { S.proj.push(Object.assign(new Shot(), o)); }
function mkUnit(o) { const u = new Unit(); u.id = UID++; u.ty = []; u.sts = [0, 0, 0, 0, 0, 0, 0]; return Object.assign(u, o); }
// Difficulty applies to every CPU in the match: the enemy team and, since v57, your CPU teammates (who always played on
// Normal before). Easy also hits softer and comes back slower.
const DIFF = {
  easy: { bank: 1.6, stop: 0, think: 22, err: 0.35, engage: 0.75, scoreAt: 30, ult: 0.4, dodge: 0, dmg: 0.85, resp: 1.25, item: false, counter: 0, simple: true, wave: 0.9, padSafe: 1, callSafe: 1, band: 2, reach: 1, recallSafe: 1, steer: 1, halt: 1, hold: 1, ring: 1 }, // Easy CPUs leave their battle items alone
  normal: { bank: 1, stop: 1, think: 12, err: 0.15, engage: 1, scoreAt: 20, ult: 0.75, dodge: 0.15, dmg: 0.9, resp: 1, counter: 1, wave: 1.05, padSafe: 1, callSafe: 1, band: 2, reach: 1, recallSafe: 1, steer: 1, halt: 1, hold: 1, ring: 1 },
  hard: { bank: 1, stop: 1, think: 5, err: 0.03, engage: 1.15, scoreAt: 14, ult: 1, dodge: 0.7, dmg: 1, resp: 1, counter: 2, wave: 1.25, last: 1.1, padSafe: 1, callSafe: 1, band: 2, reach: 1, recallSafe: 1, steer: 1, halt: 1, hold: 1, ring: 1 } // counter: CPU builds answer the other team (cpuBuild)
};
// simple: Easy's team play (no plan noise, no 2 v 1 rotations, bosses or power spikes); wave: Survival's waves against that
// difficulty, and last its last boss where it differs (v117, MODES.survival). Two rules against lone knock-outs on the Rift (v67, on at every difficulty since v68), each a 0/1 switch so
// it can be compared on one team (tools/ab.js, opts.tune): padSafe, a launch pad's landing spot; callSafe, a gank target
// or a boss den ahead of the team. Both on the Rift only (team calls are the Rift's; Skirmish's pad is left as measured).
// bank (v129, Skirmish): a carrier goes to score when its health is more than this many times what it stands to take on the
// way and in the ring (bankCost); 0 is off. stop: it
// hits an enemy scoring at its goal before any other, and goes back to meet one on its way there (raider).
// band: the rubber band on the Rift (bandOf, v69). See DESIGN.md, "What was measured".
// Normal's dodge (0.3) and dmg (1) were lowered in v115: a simple scripted player won 58% of duels against Easy, 28% against
// Normal and 18% against Hard, so Normal was much nearer Hard than Easy; with these, 36% of 120 (25% before, same duels).
// Fields, not tests of which table it is, so a tuned copy of a table (opts.tune, below) plays as the table.
// Brawl: a quick match on the one lane, 3 v 3 for 6 minutes with random Pokémon. Everyone starts at level 3 with ₽450 to
// spend before leaving base, and comes back 40% sooner. Each day brings one twist from MUTATORS (main.js picks it by date).
const BRAWL = { size: 3, mins: 6, lvl: 3, coin: 450, resp: 0.6 };
// More modes on Skirmish's lane (v48), each with rules of its own; none of them has energy to score.
// - survival: your team (1 to 3) against ten waves of wild Pokémon from the far end, with your towers and core and no enemy
//   ones. A wave comes `gap` after the last is beaten (the first at `first`), or `maxGap` after it began whatever happens.
//   Beat the tenth to win; lose the core, or run out of time, and it's over. Everyone starts at level lvl with ₽coin. A tower's shot takes a
//   lane minion's 42% of a horde Pokémon's health only with one of its team's Pokémon out of their base and within `near`
//   of it; without, `tow` (v115: until then the towers of a player who stood idle in base beat 8-9 of the 10 waves; now
//   5-6, and teams that fight play as before).
//   Waves 7-9 are `late` times as tough, and every wave 1 + `size` × (team size - 2) times (v117). With the allies using
//   their Ultimate on the horde (ultNow) and recalling and shopping between waves, a team of CPUs on Normal won 96% (Easy
//   98%, Hard 65%, all but none of the losses on wave 10); with these, the waves' strength by difficulty (DIFF: wave, and
//   Hard's last boss at 1.1 rather than its waves' 1.25), 75% (Easy 92%, Hard 33%, 14 of 32 Hard losses before wave 10),
//   over 48 matches each of 1 to 3 Pokémon.
// - duel: 1 v 1 with no towers, minions or wild Pokémon, in rounds from spots `gap` either side of the middle. First to kos
//   KOs wins (when time runs out, the one ahead). Both start at level lvl with ₽coin; a new round `round` ticks after a KO.
//   A KO gives no experience (v117: with it, the first KO's levels decided 87% of duels and 75% ended 3-0; with v117's
//   changes 59% do). Max HP is scaled by class (hp, v117): in 9,328 CPU duels Supporters won 71% and Speedsters 37%, as
//   one alone can't be protected, healed or caught; with these, every class 47-54% over the same 9,328 duels. Moved to
//   the Stadium with melee strikes cutting shots (v118), ranged Pokémon (Attackers and Supporters) won 39% against melee
//   ones and Attackers 42% (its field is no long lane to kite down; in 2,332 duels); retuned (v118), every class 49-51%
//   over the 9,328, ranged 52% against melee (55% in v117) and crossover fighters 56% against Pokémon lines (as before).
// - hill: a ring of radius r in the middle of the map. Each second a team with Pokémon on it and the other with none scores
//   a point; the first to win points wins (when time runs out, the one ahead). Back resp times sooner. In the Stadium
//   (v118), over 400 CPU matches of 3 v 3: 3.0 minutes (4.0 on the bridge), the team with more Supporters won 54% (67%),
//   and ₽177 came in a minute (175) with no minions or camps, from the trickle, KOs and assists.
// Since v118 a duel and the hill are played in the Stadium (MAPS.arena, MODE_MAP), whatever map is asked for: no towers,
// minions, wild Pokémon, berries or launch pads, and each team's yard at its end of the field. Until then they were played
// on Skirmish's lane, the hill's ring on its bridge with the towers, minions and camps (all but Snorlax) still there.
// Surrender (v49): a team that is far behind gives up. Skirmish, from 60% of the match: the other team has three times its
// points and at least `pts` more. The Rift, from minute `min`: the other team has destroyed at least `fell` more structures.
// A CPU team surrenders at once (why 'mercy'); a team with the player in it asks the player, at most once every `again`
// ticks (event 'vote'), and the player answers with the input `ff`. Only with a player in the match (CPU matches play to
// the end, for the balance runs and the golden master), and none in Survival, a duel or on the hill.
const MERCY = { at: 0.6, k: 3, pts: 60, min: 8, fell: 6, every: 600, again: 2 * 3600 };
const MODES = {
  survival: { waves: 10, lvl: 3, coin: 300, first: 8 * 60, gap: 10 * 60, maxGap: 50 * 60, xpK: 1.3, resp: 0.8, hp: 2.4, atk: 1.7, tow: 0.15, near: 800, late: 1.6, size: 0.05 },
  duel: { kos: 3, lvl: 9, coin: 450, gap: 120, round: 3 * 60, resp: 1, hp: { Supporter: 0.89, Attacker: 1.04, Defender: 1.06, Speedster: 1.05, 'All-Rounder': 0.97 } },
  hill: { r: 180, win: 100, resp: 0.6 }
};
// The map each of these modes is played on, whatever map a match asks for (v118). opts.arena === false keeps the one asked
// for (a tool comparing the two); the Stadium is for these modes alone, so a match of any other kind asking for it gets
// Skirmish.
const MODE_MAP = { duel: 'arena', hill: 'arena' };
// Survival's waves: melee and ranged Pokémon by stage (waves 1-3, 4-6, 7-10), and the bosses that lead waves 5 and 10.
const HORDE = { melee: [[19, 66], [20, 74], [67, 75]], ranged: [41, 42, 93], boss: { 5: 217, 10: 248 } };
const MUTATORS = {
  swift: { n: 'Swift', d: 'Everyone moves 20% faster', spd: 1.2 },
  rapid: { n: 'Rapid fire', d: 'Moves recharge 30% sooner', cd: 0.7 },
  payday: { n: 'Payday', d: 'Coins come in twice as fast', coin: 2 },
  rush: { n: 'Ultimate rush', d: 'Ultimates charge twice as fast', ult: 2 },
  glass: { n: 'Glass cannons', d: 'Pokémon hit 25% harder', dmg: 1.25 }
};
function mutK(k) { const M = MUTATORS[k] || {}; return { spd: M.spd || 1, cd: M.cd || 1, coin: M.coin || 1, ult: M.ult || 1, dmg: M.dmg || 1 }; }
// How much a line's stats are scaled (u.n), so every line's final form has about the same total that counts (v115): its
// HP, better attack stat and both defences in full, half its Speed and a quarter of its other attack stat. Until v115 it
// was the plain base-stat total, which counted Speed and the attack stat a line doesn't use at full value, so fast lines
// came out weakest (Speedsters won 21% of 1,000 CPU duels). 0.813 keeps the average scale as it was; the bounds hold
// every line, Slaking (0.77) to Wishiwashi's Solo Form (2.47), which the old 0.8-1.8 cut short.
// A crossover fighter's is XNORM of that (v117): their kits use both attack stats, and with the other stat at a quarter
// they won 58.3% of 3,030 duels against Pokémon lines (52.0% before v116), 67% of their Rift slots and 58% on the hill.
// With it: 50% on the hill (80 matches), 55.7% of those duels (54.1% without the duel's class HP, which lifts Speedsters,
// a third of the crossover fighters; the duel's other v117 changes account for the rest).
const XNORM = 0.975;
function statNorm(m) { const s = m.st, w = s[0] + Math.max(s[1], s[3]) + s[2] + s[4] + 0.5 * s[5] + 0.25 * Math.min(s[1], s[3]); return clamp(Math.pow(500 * 0.813 / w, 0.85), 0.75, 2.5) * (XO[m.dex] ? XNORM : 1); }
function mkMon(S, team, pick, ctl) {
  const paths = linePaths(pick.base), path = paths[clamp(pick.path || 0, 0, paths.length - 1)], fin = BYDEX[path[path.length - 1][0]], cls = classOf(path);
  const u = mkUnit({ k: 'mon', team: team, r: 18, ctl: ctl, path: path, pi: 0, M: BYDEX[path[0][0]], lvl: 1, xp: 0, cls: cls, CL: CLS[cls],
    n: statNorm(fin), dhp: S.mode === 'duel' && MODES.duel.hp[cls] || 1, single: path.length === 1, kit: null, mv: [null, null], up: [0, 0], kept: [0, 0], pend: [], ultOn: false, ultMv: null, ult: 0,
    cds: [0, 0, 0], basicCd: 0, basicN: 0, energy: 0, scoring: null, recall: null, cast: null, dash: null, beam: null, flurry: null, air: null,
    haste: 0, power: 0, respawn: 0, coin: 0, earned: 0, items: [], bi: hasOwn(BITEMS, pick.bi) ? pick.bi : biOf(S, cls), biCd: 0, kos: 0, deaths: 0, assists: 0, dealt: 0, taken: 0, scored: 0, log: [], ko: null, hitBy: {}, mhit: -9999, inp: null, ai: null });
  u.kit = makeKit(path); u.ultMv = u.kit.ult; u.mv[0] = mvObj(u.kit.a);
  if (ctl === 'human') { u.act = [0, 0]; u.inT = 0; } // how much of the match the player played (stepMon, v115)
  if (ctl === 'cpu') { const D = S.dif[team]; u.ai = { D: D, think: (rnd() * 20) | 0, mode: 'lane', scoreAt: D.scoreAt + ((rnd() * 12) | 0), inp: idleInp(), jungle: 0, side: rnd() < 0.5 ? -1 : 1, role: undefined, ln: undefined, build: undefined, call: undefined, to: undefined, fid: undefined, fT: undefined, rot: undefined, rotT: undefined, gank: undefined, gankT: undefined, shopT: undefined, bankT: undefined, goalT: undefined, foe: undefined, dseen: undefined, gave: undefined, gaveN: undefined, hs: undefined, lnNow: undefined, why: undefined }; }
  restat(u); u.hp = u.mhp; place(u, MAP.bases[team]);
  return u;
}
function idleInp() { return { mx: 0, my: 0, basic: false, cast: -1, aim: null, recall: false, pick: null, target: 0, only: '', buy: '', sell: -1, item: false, ff: false }; }
function place(u, p) { u.x = p.x + (rnd() - 0.5) * 60; u.y = p.y + (rnd() - 0.5) * 80; u.fx = u.team === 0 ? 1 : -1; u.fy = 0; }
// Stats follow the current form's real base stats, scaled by level. Each line is balanced on its final form,
// so evolving is a real step up. Single-stage Pokémon start a little weaker and catch up by level 9.
function restat(u) {
  const b = u.M.st, n = u.n, C = u.CL, sc = (1 + 0.075 * (u.lvl - 1)) * (u.single ? 0.85 + 0.15 * Math.min(1, (u.lvl - 1) / 8) : 1);
  u.mhp = Math.round((260 + 3.6 * b[0] * n) * sc * C.hp * (u.dhp || 1));
  u.atk = (30 + b[1] * n) * sc; u.spa = (30 + b[3] * n) * sc; u.def = (30 + b[2] * n) * sc * C.def; u.sdf = (30 + b[4] * n) * sc * C.def;
  u.spd = (2.05 + Math.min(150, b[5] * n) * 0.006) * C.spd; u.ty = u.M.ty; u.range = C.range;
  u.bint = Math.round(clamp(58 - b[5] * n * 0.12, 36, 54) * C.bint);
  if (u.items && u.items.length) { // held items
    u.mhp = Math.round(u.mhp * (1 + itemB(u, 'weight'))); u.atk *= 1 + itemB(u, 'band'); u.spa *= 1 + itemB(u, 'glasses');
    u.def *= 1 + itemB(u, 'helmet'); u.sdf *= 1 + itemB(u, 'vest'); u.spd *= 1 + itemB(u, 'float'); u.bint = Math.round(u.bint * (1 - itemB(u, 'claw')));
    const ev = itemB(u, 'evio'); if (ev && u.path && u.path[u.pi + 1]) { u.def *= 1 + ev; u.sdf *= 1 + ev; } // Eviolite: until the last evolution
  }
}

// ----- a match -----
// opts: { blue: [picks], red: [picks], human: index of the player's Pokémon in blue (or -1), diff, minutes }
// diff is every CPU's difficulty, the player's teammates included (since v57; they played on Normal before); diffRed,
// if given (tools/sim.js), is the red team's instead. In Survival, where the difficulty is the hordes' strength and
// there is no enemy team to match, the player's teammates stay on Normal.
function newMatch(opts) {
  if (typeof opts.seed === 'number' && isFinite(opts.seed)) seed = opts.seed; // 0 is a seed like any other
  UID = 1;
  const want = hasOwn(MAPS, opts.map) ? opts.map : 'skirmish', mm0 = want !== 'rift' && hasOwn(MODE_MAP, opts.mode) && opts.arena !== false ? MODE_MAP[opts.mode] : '';
  MAP = MAPS[mm0 || (want === 'arena' && !hasOwn(MODE_MAP, opts.mode) ? 'skirmish' : want)];
  // a difficulty by its own name only: a save's '__proto__' or 'constructor' is not one (v117)
  const mm = +opts.minutes, m = mm > 0 && mm < 1000 ? mm : 10, dB = hasOwn(DIFF, opts.diff) ? DIFF[opts.diff] : DIFF.normal, human = opts.human !== undefined && opts.human >= 0;
  // With the player on Easy, their CPU teammates play on Normal (v117), as in Survival: on Easy a beginner stand-in's team
  // won 56% of 3 v 3 Skirmish, and 81% with teammates on Normal. Easy is for the other team.
  const mates = human && (opts.mode === 'survival' || dB === DIFF.easy) ? DIFF.normal : dB;
  const S = { map: MAP, rules: MAP.rules, kills: [0, 0], fell: [0, 0], stacks: [0, 0], t: 0, end: Math.round(m * 3600), diff: dB, dif: [mates, human && opts.mode === 'survival' || !hasOwn(DIFF, opts.diffRed) ? dB : DIFF[opts.diffRed]], units: [], mons: [], structs: [], proj: [], zones: [], rocks: [], ev: [], score: [0, 0], feed: [],
    over: null, wave: 0, nextWave: MAP.rules === 'rift' ? RIFT.firstWave : FIRST_WAVE, camps: [], plan: [null, null], ping: [null, null], shrines: [], stretch: false, intro: 120, human: null, mins: m,
    orbs: [], oid: 0, buff: [0, 0], breach: [0, 0], gb: [0, 0], firstKO: false,
    // Levelling keeps pace with the match: the Ultimate (level 9) comes at about 40% of it and level 15 at about 85%.
    xpK: 1.3 * Math.pow(10 / m, 1.05), respK: 0.7 + 0.03 * m, brawl: !!opts.brawl && MAP.rules !== 'rift' && !hasOwn(MODES, opts.mode), mut: '', mk: mutK(''),
    mode: MAP.rules !== 'rift' && hasOwn(MODES, opts.mode) ? opts.mode : '', mercy: opts.mercy !== false, vote: null, pid: undefined, event: undefined, evLast: undefined, den: undefined, legendWarn: undefined, legendCame: undefined, introHold: undefined };
  // opts.tune: [blue's, red's] values that replace their difficulty's (DIFF) for that team's CPUs, such as a new rule's 0/1
  // switch, for comparing settings in CPU-only matches (tools/ab.js). Kept in S.tune; absent in a normal match.
  if (Array.isArray(opts.tune) && opts.tune.some(function (o) { return o && Object.keys(o).length; })) { S.tune = [opts.tune[0] || null, opts.tune[1] || null]; S.dif = S.dif.map(function (d, t) { return S.tune[t] ? Object.assign({}, d, S.tune[t]) : d; }); }
  if (S.brawl && hasOwn(MUTATORS, opts.mut)) { S.mut = opts.mut; S.mk = mutK(opts.mut); }
  const auto = []; // the CPUs whose pick names no battle item: theirs is chosen once both teams are known (cpuBi)
  [0, 1].forEach(function (team) {
    if (S.mode === 'duel' || S.mode === 'survival' && team === 1) return void (team ? opts.red : opts.blue).forEach(function (p, i) { const u = mkMon(S, team, p, team === 0 && i === opts.human ? 'human' : 'cpu'); S.mons.push(u); S.units.push(u); if (u.ctl === 'human') S.human = u; if (!hasOwn(BITEMS, p.bi)) auto.push(u); }); // no towers: a duel's, or the horde's side (v122: a duel's Pokémon get their suggested battle item too; they all kept the Potion)
    MAP.structDefs[team].forEach(function (d) { const s = mkUnit({ k: d.k, team: team, x: d.x, y: d.y, ln: d.ln, s: d.s, heat: 0, back: 0, r: d.k === 'core' ? 46 : d.k === 'inhib' ? 30 : 34, hp: d.hp, mhp: d.hp, o: d.o, def: 100, sdf: 100 }); S.structs.push(s); S.units.push(s); });
    (team ? opts.red : opts.blue).forEach(function (p, i) { const u = mkMon(S, team, p, team === 0 && i === opts.human ? 'human' : 'cpu'); S.mons.push(u); S.units.push(u); if (u.ctl === 'human') S.human = u; if (!hasOwn(BITEMS, p.bi)) auto.push(u); }); // v121: the player too, when the line names none
  });
  auto.forEach(function (u) { u.bi = cpuBi(S, u); });
  if (MAP.rules === 'rift') { assignRoles(S, opts.role);
    // each team's personality (v54): the match's choice, or one drawn from its seed (hashed, so rnd's numbers are untouched)
    S.pseed = hash32((seed ^ 0x9e3779b9) >>> 0) || 1; S.lastBoss = [-1e9, -1e9]; S.behind = [false, false];
    S.pers = [0, 1].map(function (t) { const o = opts.pers && opts.pers[t]; return hasOwn(PERS, o) ? o : PERS_K[hash32(S.pseed + 977 * (t + 1)) % PERS_K.length]; }); }
  MAP.camps.forEach(function (c, i) { if (S.mode === 'survival' || S.mode === 'duel' || S.mode === 'hill' && c.sz === 'boss') return; const B = c.boss && MAP.rules === 'rift' ? RIFT.boss[c.boss] : MAP.rules === 'rift' ? RWILD[c.buff ? 'buff' : c.sz] || WILD[c.sz] : WILD[c.sz]; S.camps.push({ c: c, i: i, at: B.first, alive: 0 }); });
  if (MAP.rules === 'rift') { // the legendary and the map events
    const den = MAP.camps.find(function (c) { return c.boss === 'snorlax'; });
    if (den && opts.legend !== false) { S.legendAt = Math.round(S.end * LEGENDARY.at / 600) * 600; S.legend = [0, 0];
      S.camps.forEach(function (k) { if (k.c.boss === 'snorlax') k.at = Math.min(k.at, S.legendAt - 2 * 3600); }); // in a short match Snorlax still comes, two minutes before Rayquaza takes its den
      S.camps.push({ c: { dex: LEGENDARY.dex, n: 1, x: den.x, y: den.y, sz: 'boss', mid: true, boss: 'legend' }, i: S.camps.length, at: S.legendAt, alive: 0 }); }
    S.loot = []; S.sight = 1; if (opts.events !== false) S.evNext = EVENTS.first; }
  else if (opts.legend !== false && !S.mode) { // Skirmish's legendary takes Snorlax's den
    const den = MAP.camps.find(function (c) { return c.sz === 'boss'; });
    if (den) { S.legendAt = Math.round(S.end * LEGEND_SK.at / 600) * 600;
      S.camps.forEach(function (k) { if (k.c === den) k.at = Math.min(k.at, S.legendAt - 2 * 3600); });
      S.camps.push({ c: { dex: LEGEND_SK.dex, n: 1, x: den.x, y: den.y, sz: 'boss', mid: true, boss: 'legend' }, i: S.camps.length, at: S.legendAt, alive: 0 }); } }
  S.berries = (MAP.berries || []).map(function (b) { return { x: b.x, y: b.y, at: BERRY.first }; });
  supple(S); if (MAP.rules === 'rift' && opts.fog !== false) { S.fog = true; updateVision(S); } // fog of war
  if (S.brawl) { // the head start, quietly: no level-up fanfare before the match begins
    S.respK *= BRAWL.resp;
    S.mons.forEach(function (u) { while (u.lvl < BRAWL.lvl) { u.xp = XP_AT[u.lvl + 1]; levelUp(S, u); } u.hp = u.mhp; u.coin = BRAWL.coin; });
    S.ev.length = 0; }
  if (S.mode) modeStart(S);
  return S;
}
// Rift roles: who plays which lane. A side of n Pokémon fills ROLES[n] in order; the player's Pokémon takes the role they
// chose (if any) and the CPU Pokémon fill the rest. Skirmish has one lane, so every CPU plays it.
const ROLES = { 1: ['mid'], 2: ['mid', 'bot'], 3: ['top', 'mid', 'bot'], 4: ['top', 'mid', 'bot', 'jungle'], 5: ['top', 'jungle', 'mid', 'bot', 'support'] };
const ROLE_LANE = { top: 0, jungle: 1, mid: 1, bot: 2, support: 2 };
// How well each class suits each role (0 if not at all). CPU teams draft by it (main.js) and take their roles by it.
const ROLE_FIT = { top: { 'Defender': 3, 'All-Rounder': 3, 'Speedster': 1 }, jungle: { 'Speedster': 3, 'All-Rounder': 2, 'Attacker': 1 },
  mid: { 'Attacker': 3, 'All-Rounder': 1, 'Speedster': 1 }, bot: { 'Attacker': 3, 'Speedster': 1 }, support: { 'Supporter': 3, 'Defender': 2 } };
const ROLE_ORDER = ['support', 'jungle', 'top', 'bot', 'mid']; // the hardest to fill first
// A CPU team's Pokémon (main.js cpuPicks). rand is the caller's random number: a draft happens before the match, outside
// the game's own seeded stream. Given roles (the Rift), each Pokémon is drafted for one: a line with a branch whose
// class suits the role best (ROLE_FIT 3; 2 if no such line is left), then one of that line's fitting branches. Since v62
// the line is drawn first; before, every branch was an entry, so Eevee, five of whose eight branches are Attackers, was
// drafted for mid or bottom five times as often as a line with one. Without roles the classes just vary. avoid: classes
// not to draw (Brawl's reroll gives another class).
// Crossover fighters (js/cross.js) are drawn about one pick in ten: there are about half as many of them as Pokémon lines,
// and drawn evenly they would crowd the Pokémon out. Without them no extra random number is drawn, so a draft is as before.
let DRAFT = null, DRAFT_P = null, DRAFT_X = null;
const XDRAW = 0.1;
function xDraw(pool, rand) { const x = pool.filter(function (L) { return XO[L.d]; }); if (!x.length) return pool; const p = pool.filter(function (L) { return !XO[L.d]; }); return !p.length || rand() < XDRAW ? x : p; }
function draftPicks(n, taken, roles, rand, avoid) {
  const out = [], have = Object.assign({}, avoid || {});
  if (!DRAFT) { DRAFT = BASES.map(function (m) { return { d: m.dex, paths: linePaths(m.dex).map(function (pa, i) { return { p: i, cls: classOf(pa) }; }) }; }); DRAFT_P = DRAFT.filter(function (L) { return !XO[L.d]; }); DRAFT_X = DRAFT.filter(function (L) { return XO[L.d]; }); }
  for (let k = 0; k < n; k++) {
    const want = roles && ROLE_FIT[roles[k]];
    if (want) {
      const fit = function (min) { const o = []; DRAFT.forEach(function (L) { if (taken.has(L.d)) return; const ps = L.paths.filter(function (x) { return (want[x.cls] || 0) >= min; }); if (ps.length) o.push({ d: L.d, ps: ps }); }); return o; };
      let pool = fit(3); if (!pool.length) pool = fit(2);
      if (pool.length) { pool = xDraw(pool, rand); const L = pool[(rand() * pool.length) | 0], x = L.ps[(rand() * L.ps.length) | 0]; taken.add(L.d); have[x.cls] = 1; out.push({ base: L.d, path: x.p }); continue; }
    }
    let L, x, tries = 0;
    do { const D = !DRAFT_X.length ? DRAFT : rand() < XDRAW ? DRAFT_X : DRAFT_P; L = D[(rand() * D.length) | 0]; x = L.paths[(rand() * L.paths.length) | 0]; tries++; } while (tries < 80 && (taken.has(L.d) || (have[x.cls] && tries < 50)));
    taken.add(L.d); have[x.cls] = 1; out.push({ base: L.d, path: x.p }); // classes vary by the branch it will grow into
  }
  return out;
}
function assignRoles(S, humanRole) {
  [0, 1].forEach(function (team) {
    const mine = S.mons.filter(function (m) { return m.team === team; }), open = (ROLES[mine.length] || ROLES[5]).slice();
    const h = mine.filter(function (m) { return m.ctl === 'human'; })[0];
    if (h) { const r = open.indexOf(humanRole) >= 0 ? humanRole : open[0]; h.role = r; open.splice(open.indexOf(r), 1); }
    // the CPUs take the open roles in the way that suits their classes best overall (at most 5! ways to try); of two ways
    // that suit them equally, the one that leaves fewer Pokémon in a role their class doesn't suit at all (v62: it was
    // whichever came first, so two Attackers, two Speedsters and a Defender sent a Speedster to support and the Defender
    // top, where the Defender as support and the Speedster on top is as good and misplaces nobody)
    const free = mine.filter(function (m) { return m.ctl !== 'human'; }), roles = ROLE_ORDER.filter(function (r) { return open.indexOf(r) >= 0; });
    let best = null, bf = -1, bz = 99;
    (function perm(done, left) {
      if (done.length === free.length || !left.length) { let f = 0, z = 0; done.forEach(function (r, i) { const v = ROLE_FIT[r][free[i].cls] || 0; f += v; if (!v) z++; }); if (f > bf || (f === bf && z < bz)) { bf = f; bz = z; best = done; } return; }
      left.forEach(function (r, j) { perm(done.concat([r]), left.slice(0, j).concat(left.slice(j + 1))); });
    })([], roles);
    free.forEach(function (m, i) { m.role = best && best[i] || 'mid'; m.ai.role = m.role; m.ai.ln = ROLE_LANE[m.role]; });
    mine.forEach(function (m) { if (m.role === 'jungle') { m.pet = { n: 0 }; m.smiteCd = 0; } }); // the jungler's companion and Smite
  });
}
function ev(S, o) { if (S.ev.length < 400) S.ev.push(o); }
// id: the unit a number belongs to, so main.js can merge quick repeat hits on it; me: the player dealt or took it (shown full size)
function txt(S, x, y, s, c, big, hs, id, me) { const o = { t: 'txt', x: x, y: y, s: s, c: c, big: big, hs: hs || 0 }; if (id !== undefined) { o.id = id; o.me = me ? 1 : 0; } ev(S, o); }
function minute(S) { return S.t / 3600; }
// The last ten seconds of damage a Pokémon took, for the knocked-out screen.
function hitLog(S, u, id, n, mn, d) { const L = u.log; while (L.length && (S.t - L[0].t > 600 || L.length > 40)) L.shift(); L.push({ t: S.t, id: id, n: n, mn: mn, d: Math.round(d) }); }
const enemy = function (a, b) { return a.team !== b.team && b.team !== undefined; };
function targetable(u) { if (u.dead) return false; const a = u.air; if (!a) return true; return a.t < 5 || a.t > a.T - 5; } // in the air or underground nobody can hit you
// The front structure of a team: the only one that can be damaged or scored at.
// The structure that falls next. In Skirmish there is one line of them. On the Rift, each lane has its own (pass ln), and
// once a lane is cleared its front is the nexus; the nexus itself can be hit once one of its team's inhibitors is down.
function frontOf(S, team, ln) {
  if (!rift(S) || ln === undefined) { let f = null; for (let i = 0; i < S.structs.length; i++) { const s = S.structs[i]; if (s.team === team && !s.dead && (!f || s.o < f.o)) f = s; } return f; }
  let f = null, core = null;
  for (let i = 0; i < S.structs.length; i++) { const s = S.structs[i]; if (s.team !== team || s.dead) continue; if (s.k === 'core') core = s; else if (s.ln === ln && (!f || s.o < f.o)) f = s; }
  return f || core;
}
function exposed(S, s) {
  if (!rift(S)) return frontOf(S, s.team) === s;
  if (s.k === 'core') return S.structs.some(function (w) { return w.team === s.team && w.k === 'inhib' && w.dead; });
  return frontOf(S, s.team, s.ln) === s;
}
// The enemy structures u could hit now, nearest first.
function hittable(S, u) { return S.structs.filter(function (s) { return s.team !== u.team && !s.dead && exposed(S, s); }).sort(function (a, b) { return dist(u, a) - dist(u, b); }); }

// Damage. o: { t: type (-1 typeless), sp: special, pow, kind: 'basic'|'move'|'ult'|'tower'|'minion'|'wild', mn: move name, ail, ch, drain }
function hurt(S, src, tgt, o) {
  if (tgt.dead || !targetable(tgt)) return 0;
  const isS = isStruct(tgt);
  if (isS && !exposed(S, tgt)) return 0;
  tgt.hg = 0; if (src) src.hg = 0; // a hit ends the speed from base
  if (src && src.k === 'mon' && o.kind !== 'burn') src.seenT = S.t + 60; // attacking shows you for a second, even from tall grass
  if (S.fog && src && src.k === 'mon' && (tgt.team === 0 || tgt.team === 1) && tgt.team !== src.team) { const r = src.rev || (src.rev = [0, 0]); r[tgt.team] = S.t + VISION.rev; if (src.vis) src.vis[tgt.team] = 1; } // and, out of the fog, to those you hit
  const sa = ab(src), ta = ab(tgt);
  // "miss" and "block" name their target, as damage numbers do, so main.js can merge and size them (v117)
  if (ta && ((o.kind === 'basic' && ta.e === 'dodge' && rnd() < ta.p) || (o.kind === 'burn' && ta.e === 'magic'))) { if (o.kind === 'basic') txt(S, tgt.x, tgt.y - 40, 'miss', '#bfe6fa', false, 0, tgt.id, src === S.human || tgt === S.human); return 0; } // Sand Veil, Magic Guard
  let dmg;
  if (o.flat) { dmg = o.flat;
    // held items are for fights between Pokémon: a tower's shot takes as big a share of a Power Weight's extra HP
    if (o.kind === 'tower' && tgt.k === 'mon' && tgt.items.length) dmg *= 1 + itemB(tgt, 'weight'); }
  else {
    const A = (o.sp ? src.spa : src.atk) * (src.power > 0 ? 1.25 : 1), D = (o.sp ? tgt.sdf : tgt.def) * (src.k === 'mon' && !isS && src.items.length ? 1 - razorCut(src, tgt, o.sp) : 1);
    const stab = src.k === 'mon' && o.t >= 0 && src.ty.indexOf(o.t) >= 0 ? 1.2 : 1, eff = o.t >= 0 && tgt.ty.length ? typeMul(o.t, tgt.ty) : 1;
    dmg = o.pow * 0.7 * A / D * stab * eff * (0.92 + rnd() * 0.16);
    if (isS && src.k === 'min') dmg *= 0.75;
    // held items are for fights between Pokémon: towers take and deal damage as if there were none
    if (isS && src.k === 'mon' && src.items.length) dmg /= 1 + itemB(src, o.sp ? 'glasses' : 'band');
    if (isStruct(src) && tgt.k === 'mon' && tgt.items.length) dmg *= (1 + itemB(tgt, o.sp ? 'vest' : 'helmet')) * (1 + itemB(tgt, 'weight'));
    if (src.ai) dmg *= src.ai.D.dmg;
    if (src.k === 'mon') dmg *= S.mk.dmg;
    if (src.sts && src.sts[4] > 0 && !o.sp && !(sa && sa.e === 'guts')) dmg *= STATUS.burnK; // a burn weakens physical hits (not with Guts)
    if (sa) { // the attacker's ability
      if (sa.e === 'pinch') { if (o.t === sa.t && src.hp < src.mhp / 3) dmg *= 1.3; }
      else if (sa.e === 'guts') { if (anySt(src)) dmg *= 1.3; }
      else if (sa.e === 'power') { if (!o.sp) dmg *= 1 + sa.k; }
      else if (sa.e === 'adapt') { if (stab > 1) dmg *= 1.4 / 1.2; }
      else if (sa.e === 'sheer') { if (o.ail && o.kind !== 'hex') dmg *= 1.25; }
      else if (sa.e === 'boost' && o.mn && (sa.re ? sa.re.test(o.mn) : sa.bp ? o.bp > 0 && o.bp <= sa.bp : sa.mk.indexOf(o.mvk) >= 0)) dmg *= 1 + sa.k; }
    if (ta) { // the target's
      if (ta.e === 'resist') { if (ta.t.indexOf(o.t) >= 0) dmg *= ta.k; }
      else if (ta.e === 'scale') { if (tgt.hp > tgt.mhp * 0.9) dmg *= 0.7; }
      else if (ta.e === 'filter') { if (eff > 1.05) dmg *= 0.75; } }
    if (src.k === 'mon' && !o.sp && intimidated(S, src)) dmg *= 0.9;
    if (src.weakT > S.t) dmg *= 0.85; // a fairy's boosted hit
    if (o.boost && src.k === 'mon') { const R = RIDE[src.ty[0]]; dmg *= (R.k || 1) * (isS && R.ks || 1) * ((tgt.k === 'wild' || tgt.k === 'min') && R.kw || 1) * (tgt.hp < tgt.mhp * 0.4 && R.kl || 1); }
    if (rift(S) && src.team < 2) { // the bosses' buffs
      if (src.k === 'mon') dmg *= (1 + RIFT.dragonK * S.stacks[src.team]) * (S.buff[src.team] > S.t ? 1.15 : 1);
      else if (src.k === 'min' && isS && S.buff[src.team] > S.t) dmg *= 1.5;
      if (tgt.k === 'min' && S.buff[tgt.team] > S.t) dmg *= 0.7;
      if (S.legend) { // Rayquaza's blessing
        if (S.legend[src.team] > S.t) { if (src.k === 'min') dmg *= LEGENDARY.minDmg; else if (src.k === 'mon' && isS) dmg *= LEGENDARY.structK; }
        if (tgt.k === 'min' && S.legend[tgt.team] > S.t) dmg *= LEGENDARY.minTaken; }
    }
    if (S.event && S.event.on && (o.t === T_WATER || o.t === T_FIRE)) { const w = S.event.k; if (w === 'rain' || w === 'sun') dmg *= 1 + ((o.t === T_WATER) === (w === 'rain') ? EVENTS.typeK : -EVENTS.typeK); } // the weather
    if (rift(S)) { if (src.pet && tgt.k === 'wild') dmg *= PET.dmg[petStage(src)]; else if (tgt.pet && src.k === 'wild') dmg *= PET.taken[petStage(tgt)]; } // the jungler's companion
    if (src.k === 'mon' && !isS && src.items.length) { // held items that change damage
      const lo = itemB(src, 'orb'); if (lo && (o.kind === 'move' || o.kind === 'ult' || o.kind === 'basic')) dmg *= 1 + lo; // since v115 basic attacks too
      const eb = itemB(src, 'belt'); if (eb && o.t >= 0) dmg *= 1 + eb * (eff > 1.05 ? BELT_SE : 1);
    }
    if (src.k === 'mon' && !isS && !(ta && ta.e === 'armor')) { // critical hits: the Scope Lens and abilities
      const ca = sa && sa.e === 'crit' ? sa : null, cc = (src.items.length ? itemB(src, 'scope') : 0) + (ca ? ca.p : 0);
      if (cc && rnd() < cc) { dmg *= ca && ca.x || 1.5; o.crit = true; } }
    if (o.eff !== undefined) o.eff = eff;
  }
  dmg = Math.max(1, Math.round(dmg));
  if (tgt.shield > 0 && !(sa && sa.e === 'infil')) { const a = Math.min(tgt.shield, dmg); tgt.shield -= a; dmg = Math.round(dmg - a); if (dmg <= 0) { txt(S, tgt.x, tgt.y - 40, 'block', '#bfe6fa', false, 0, tgt.id, src === S.human || tgt === S.human); return 0; } }
  tgt.hp -= dmg; tgt.lastHurt = S.t; tgt.flash = Math.max(tgt.flash, o.kind === 'basic' || o.kind === 'minion' ? 4 : 10);
  if (src && src.act) src.inT = S.t; // the player's hits count as playing (stepMon; v117: holding ATTACK counted as idle)
  if (tgt.k === 'mon') { tgt.taken += dmg; hitLog(S, tgt, src.k === 'mon' ? src.id : 0, src.k === 'mon' ? src.M.name : isStruct(src) ? 'Tower' : src.k === 'min' ? (src.horde ? src.M.name : 'Minions') : src.M ? src.M.name : 'Wild', o.kind === 'basic' ? 'Attack' : o.mn || '', dmg); }
  if (src.k === 'mon' && tgt.k === 'mon' && src.cls === 'Supporter' && tgt.team !== src.team && S.t >= (src.aidT || 0)) aid(S, src);
  if (src.k === 'mon') { src.dealt += dmg; if (src.ultOn && src.ult < 100) src.ult = Math.min(100, src.ult + dmg * (tgt.k === 'mon' ? 0.05 : 0.012) * S.mk.ult); }
  if (tgt.k === 'mon' && src.k === 'mon') {
    tgt.hitBy[src.id] = S.t; tgt.mhit = S.t;
    if (src.items.length && tgt.team !== src.team) { const pb = itemB(src, 'barb'); if (pb) { if (!(tgt.cutBT > S.t) || pb >= tgt.cutB) tgt.cutB = pb; tgt.cutBT = S.t + BARB_T; } } // the Poison Barb (v121: its tier sets how much)
    if (tgt.scoring && !(S.buff[tgt.team] > S.t)) tgt.scoring.t = 0; // a hit from a Pokémon breaks a goal attempt, unless the boss's buff protects it
    // Hitting a Pokémon near its own tower or minions draws their fire, as in other MOBAs.
    for (let i = 0; i < S.units.length; i++) { const w = S.units[i]; if (w.dead || w.team !== tgt.team || (!isStruct(w) && w.k !== 'min')) continue; const rr = w.k === 'min' ? 320 : towerRange(w); if (dist(w, src) < rr) { w.tgt = src.id; w.tgtT = S.t + 180; } }
  }
  if (tgt.recall) tgt.recall = null;
  if (tgt.k === 'wild' && src.team !== 2 && !(tgt.calm > S.t)) { tgt.tgt = src.id; tgt.tgtT = S.t + 300;
    if (rift(S) && tgt.camp !== undefined) for (let i = 0; i < S.units.length; i++) { const w = S.units[i]; if (w !== tgt && !w.dead && w.k === 'wild' && w.camp === tgt.camp && !(w.tgtT > S.t)) { w.tgt = src.id; w.tgtT = S.t + 300; } } } // on the Rift the whole camp fights back
  if (o.drain && src.k === 'mon' && !src.dead) src.hp = Math.min(src.mhp, src.hp + dmg * o.drain / 100 * healK(S, src));
  if (src.k === 'mon' && !src.dead && src.items.length) { const sb = itemB(src, 'bell'); if (sb) src.hp = Math.min(src.mhp, src.hp + dmg * sb * (tgt.k === 'mon' ? 1 : isS ? 0 : 0.5) * healK(S, src)); } // Shell Bell: half as much from minions and wild Pokémon, nothing from towers
  if (o.ail && !isStruct(tgt) && !(sa && sa.e === 'sheer' && o.kind !== 'hex') /* (v122) a status move's status is the move, not an added effect: Trapinch's Toxic never poisoned */ && !(ta && ta.e === 'dust' && o.kind !== 'hex') && (o.kind === 'hex' || rnd() * 100 < (o.ch || 30) * (sa && sa.e === 'luck' ? sa.x : 1))) applyStatus(S, tgt, o.ail);
  if (src.k === 'mon' && tgt.k === 'mon' && src.team !== tgt.team && ((o.kind === 'basic' && src.range <= 100) || o.mvk === 'melee' || o.mvk === 'flurry' || o.mvk === 'dash')) { // up close
    if (ta && ta.e === 'contact' && rnd() < ta.p) applyStatus(S, src, ta.s || [1, 2, 5][Math.floor(rnd() * 3)]);
    if (ta && ta.e === 'rough' && !src.dead) src.hp = Math.max(1, src.hp - dmg * ta.k);
    if (sa && sa.e === 'touch' && rnd() < sa.p) applyStatus(S, tgt, sa.s); }
  if (o.boost && src.k === 'mon' && !isS && tgt.hp > 0) ride(S, src, tgt, dmg);
  if (o.kind === 'basic' && src.rb > S.t && !isStruct(tgt)) { tgt.rbT = S.t + RIFT.camp.burnT; tgt.rbBy = src.id; } // the red buff
  const show = src === S.human || tgt === S.human || (src.k === 'mon' && tgt.k === 'mon'); // like LoL: your own numbers, and fights between Pokémon
  const big = o.kind === 'ult' || (tgt.k === 'mon' && dmg > tgt.mhp * 0.2);
  // Damage number colour tracks effectiveness (crit / super / weak), matched to a pixel-art ladder; `hs` freezes the sim for a
  // few ticks on big hits (crit, super, ult, taking a fifth of HP), which main.js turns into real hit-stop. Human-taking hits
  // keep a warm red hue so the player still reads "I'm hurt" at a glance.
  if (show) {
    const hum = tgt === S.human, eff = o.eff || 1;
    let c, hs = 0;
    if (o.crit) { c = hum ? '#ff6050' : '#ffe040'; hs = big ? 3 : 2; }
    else if (eff > 1.2) { c = hum ? '#ff8660' : '#ff8830'; hs = big ? 2 : 1; }
    else if (eff < 0.9) { c = hum ? '#ffa0a4' : '#a0a8b0'; hs = 0; }
    else { c = hum ? '#ff8a8a' : '#ffffff'; hs = big ? 1 : 0; }
    txt(S, tgt.x + (rnd() - 0.5) * 16, tgt.y - (tgt.r + 22), dmg + (o.crit ? '!' : ''), c, big, hs, tgt.id, src === S.human || hum);
  }
  if (tgt.k === 'mon' && tgt.items.length) {
    const fs = itemB(tgt, 'sash'); if (fs && tgt.hp <= 0 && !(tgt.sashT > S.t)) { tgt.hp = Math.max(1, Math.round(tgt.mhp * SASH_HP)); tgt.sashT = S.t + fs * 60; txt(S, tgt.x, tgt.y - (tgt.r + 44), 'Focus Sash!', '#f08848'); ev(S, { t: 'snd', n: 'block', x: tgt.x, y: tgt.y }); }
    const ej = itemB(tgt, 'eject'); if (ej && tgt.hp > 0 && tgt.hp < tgt.mhp * 0.3 && tgt.hp + dmg >= tgt.mhp * 0.3 && !(tgt.ejT > S.t)) { tgt.haste = Math.max(tgt.haste, Math.round(ej * 60)); tgt.ejT = S.t + 40 * 60; txt(S, tgt.x, tgt.y - (tgt.r + 44), 'Eject!', '#e84848'); } }
  if (tgt.hp <= 0 && ta && ta.e === 'sturdy' && tgt.hp + dmg >= tgt.mhp * 0.8 && !(tgt.sturdyT > S.t)) { tgt.hp = 1; tgt.sturdyT = S.t + 3600; txt(S, tgt.x, tgt.y - (tgt.r + 44), 'Sturdy!', '#d8c070'); ev(S, { t: 'snd', n: 'block', x: tgt.x, y: tgt.y }); }
  if (tgt.hp <= 0) kill(S, tgt, src);
  return dmg;
}
// dur: how long, if not the status's usual time (the short ones from boosted attacks)
function applyStatus(S, u, k, dur) {
  if (u.dead || isStruct(u)) return;
  const im = STIMM[k]; if (im && u.ty.some(function (t) { return im.indexOf(t) >= 0; })) return;
  const a = ab(u); if (a && a.e === 'immune' && a.s.indexOf(k) >= 0) return;
  if ((k === 2 || k === 3) && (u.ccImm > 0 || stunned(u) || (u.cast && u.cast.s === 2))) return; // no stun chains, and an Ultimate's wind-up can't be stopped
  const cc = k <= 3 || k === 6, ten = cc ? (u.CL && u.CL.ten || 0) + (a && a.e === 'tenacity' ? a.k : 0) : 0;
  const t = Math.round((dur || STAT[k].t) * (u.k === 'wild' && u.boss ? 0.5 : 1) * (1 - itemB(u, 'cloak')) * (1 - ten));
  if (u.sts[k] >= t) return; // already has it, as long
  if (!(u.sts[k] > 0)) { ev(S, { t: 'snd', n: 'status', x: u.x, y: u.y }); if (a && a.e === 'defiant') u.power = Math.max(u.power, 180); }
  u.sts[k] = t;
}
// ----- abilities -----
// Each Pokémon has one ability, from its real ones (js/abilities.js, from PokéAPI): the first the game knows, its normal
// abilities before its hidden one. A Pokémon with none the game knows takes its first type's (TYPE_AB). Evolving brings the
// new form's ability. e: what it does (hurt, applyStatus, tickStatus, abSpeed, kill, useItem); d: what its page says.
const ABIL = {
  'Overgrow': { e: 'pinch', t: T_GRASS, d: 'Grass moves do 30% more below a third of your HP.' },
  'Blaze': { e: 'pinch', t: T_FIRE, d: 'Fire moves do 30% more below a third of your HP.' },
  'Torrent': { e: 'pinch', t: T_WATER, d: 'Water moves do 30% more below a third of your HP.' },
  'Swarm': { e: 'pinch', t: 6, d: 'Bug moves do 30% more below a third of your HP.' },
  'Keen Eye': { e: 'crit', p: 0.1, d: 'A 10% chance of a critical hit (1.5x damage).' },
  'Sniper': { e: 'crit', p: 0.05, x: 2, d: 'A 5% chance of a critical hit, and yours do 2x damage.' },
  'Shell Armor': { e: 'armor', d: 'Critical hits on you are normal hits.' },
  'Sturdy': { e: 'sturdy', d: 'From above 80% HP, a knockout blow leaves you at 1 HP (once a minute).' },
  'Swift Swim': { e: 'speed', w: 'rain', d: 'Move speed +6%, and +20% in the rain.' },
  'Chlorophyll': { e: 'speed', w: 'sun', d: 'Move speed +6%, and +20% in harsh sunlight.' },
  'Sand Rush': { e: 'speed', w: 'sand', d: 'Move speed +6%, and +20% in a sandstorm.' },
  'Speed Boost': { e: 'speed', k: 0.1, d: 'Move speed +10%.' },
  'Quick Feet': { e: 'quick', d: 'Move speed +25% while you have a status.' },
  'Run Away': { e: 'runaway', d: 'Move speed +15% below 40% HP.' },
  'Levitate': { e: 'resist', t: [4], k: 0.5, d: 'Ground moves do half damage to you.' },
  'Thick Fat': { e: 'resist', t: [T_FIRE, T_ICE], k: 0.6, d: 'Fire and Ice moves do 40% less to you.' },
  'Flash Fire': { e: 'resist', t: [T_FIRE], k: 0.5, d: 'Fire moves do half damage to you.' },
  'Water Absorb': { e: 'resist', t: [T_WATER], k: 0.5, d: 'Water moves do half damage to you.' },
  'Volt Absorb': { e: 'resist', t: [T_ELEC], k: 0.5, d: 'Electric moves do half damage to you.' },
  'Sap Sipper': { e: 'resist', t: [T_GRASS], k: 0.5, d: 'Grass moves do half damage to you.' },
  'Intimidate': { e: 'intimidate', d: 'Enemy Pokémon near you deal 10% less physical damage.' },
  'Inner Focus': { e: 'tenacity', k: 0.25, d: 'Sleep, freeze, paralysis and slows on you are 25% shorter.' },
  'Insomnia': { e: 'immune', s: [2], d: 'You can\'t fall asleep.' },
  'Limber': { e: 'immune', s: [1], d: 'You can\'t be paralysed.' },
  'Water Veil': { e: 'immune', s: [4], d: 'You can\'t be burned.' },
  'Immunity': { e: 'immune', s: [5], d: 'You can\'t be poisoned.' },
  'Magma Armor': { e: 'immune', s: [3], d: 'You can\'t be frozen.' },
  'Shed Skin': { e: 'shed', d: 'Statuses on you wear off twice as fast.' },
  'Static': { e: 'contact', s: 1, p: 0.3, d: 'A Pokémon that hits you up close may be paralysed (30%).' },
  'Flame Body': { e: 'contact', s: 4, p: 0.3, d: 'A Pokémon that hits you up close may be burned (30%).' },
  'Poison Point': { e: 'contact', s: 5, p: 0.3, d: 'A Pokémon that hits you up close may be poisoned (30%).' },
  'Effect Spore': { e: 'contact', s: 0, p: 0.25, d: 'A Pokémon that hits you up close may be poisoned, paralysed or put to sleep (25%).' },
  'Cute Charm': { e: 'contact', s: 6, p: 0.3, d: 'A Pokémon that hits you up close may be slowed (30%).' },
  'Poison Touch': { e: 'touch', s: 5, p: 0.25, d: 'Your hits up close may poison (25%).' },
  'Guts': { e: 'guts', d: 'With a status you deal 30% more damage, and a burn doesn\'t weaken you.' },
  'Sand Veil': { e: 'dodge', p: 0.1, d: 'A 10% chance to dodge a basic attack.' },
  'Shield Dust': { e: 'dust', d: 'Moves\' added effects (burns, freezes...) don\'t affect you.' },
  'Serene Grace': { e: 'luck', x: 2, d: 'Your moves\' added effects are twice as likely.' },
  'Compound Eyes': { e: 'luck', x: 1.5, d: 'Your moves\' added effects are 50% more likely.' },
  'Hustle': { e: 'power', k: 0.1, d: 'Physical damage +10%.' },
  'Huge Power': { e: 'power', k: 0.3, d: 'Physical damage +30%.' },
  'Ice Body': { e: 'regen', k: 0.004, d: '0.4% of max HP back each second.' },
  'Regenerator': { e: 'regen', k: 0.01, idle: 240, d: '1% of max HP back each second when not hit for 4 s.' },
  'Moxie': { e: 'moxie', d: 'Knocking out a Pokémon powers you up for 4 s.' },
  'Sheer Force': { e: 'sheer', d: 'Moves with an added effect do 25% more, without the effect.' },
  'Unburden': { e: 'unburden', d: 'Using your battle item gives you 4 s of speed.' },
  'Infiltrator': { e: 'infil', d: 'Your hits go through shields.' },
  'Strong Jaw': { e: 'boost', re: /Bite|Crunch|Fang|Jaw/, k: 0.3, d: 'Biting moves do 30% more.' },
  'Iron Fist': { e: 'boost', re: /Punch|Hammer Arm|Plasma Fists/, k: 0.25, d: 'Punches do 25% more.' },
  'Sharpness': { e: 'boost', re: /Slash|Cut|Blade|Scissor|Razor|Cleave|Cross Poison/, k: 0.3, d: 'Slicing moves do 30% more.' },
  'Mega Launcher': { e: 'boost', re: /Pulse|Aura Sphere/, k: 0.3, d: 'Pulse and aura moves do 30% more.' },
  'Technician': { e: 'boost', bp: 60, k: 0.4, d: 'Moves of power 60 or less do 40% more.' },
  'Tough Claws': { e: 'boost', mk: ['melee', 'flurry', 'dash'], k: 0.2, d: 'Moves up close do 20% more.' },
  'Skill Link': { e: 'boost', mk: ['multi', 'flurry'], k: 0.3, d: 'Multi-hit moves do 30% more.' },
  'Reckless': { e: 'boost', mk: ['dash'], k: 0.2, d: 'Charges do 20% more.' },
  'Magic Guard': { e: 'magic', d: 'Only attacks hurt you: no damage from burns, poison, the red buff or the Life Orb.' },
  'Defiant': { e: 'defiant', d: 'A status on you powers you up for 3 s.' },
  'Rough Skin': { e: 'rough', k: 0.12, d: 'A Pokémon that hits you up close takes 12% of the damage back.' },
  'Multiscale': { e: 'scale', d: 'Above 90% HP you take 30% less damage.' },
  'Filter': { e: 'filter', d: 'Super-effective hits do 25% less to you.' },
  'Adaptability': { e: 'adapt', d: 'Moves of your own types do 40% more instead of 20%.' }
};
// abilities that work like another
const ABIL_AS = { 'Super Luck': 'Keen Eye', 'Battle Armor': 'Shell Armor', 'Heatproof': 'Flash Fire', 'Storm Drain': 'Water Absorb', 'Dry Skin': 'Water Absorb', 'Lightning Rod': 'Volt Absorb', 'Motor Drive': 'Volt Absorb',
  'Own Tempo': 'Inner Focus', 'Oblivious': 'Inner Focus', 'Leaf Guard': 'Inner Focus', 'Clear Body': 'Inner Focus', 'White Smoke': 'Inner Focus', 'Steadfast': 'Inner Focus', 'Full Metal Body': 'Inner Focus',
  'Vital Spirit': 'Insomnia', 'Sweet Veil': 'Insomnia', 'Water Bubble': 'Water Veil', 'Pastel Veil': 'Immunity', 'Natural Cure': 'Shed Skin', 'Hydration': 'Shed Skin',
  'Snow Cloak': 'Sand Veil', 'Pure Power': 'Huge Power', 'Rain Dish': 'Ice Body', 'Beast Boost': 'Moxie', 'Competitive': 'Defiant', 'Iron Barbs': 'Rough Skin', 'Shadow Shield': 'Multiscale',
  'Solid Rock': 'Filter', 'Prism Armor': 'Filter', 'Slush Rush': 'Sand Rush' };
Object.keys(ABIL_AS).forEach(function (n) { ABIL[n] = ABIL[ABIL_AS[n]]; });
const TYPE_AB = ['Hustle', 'Guts', 'Keen Eye', 'Poison Point', 'Sand Veil', 'Sturdy', 'Swarm', 'Infiltrator', 'Inner Focus', 'Blaze', 'Torrent', 'Overgrow', 'Static', 'Inner Focus', 'Ice Body', 'Rough Skin', 'Moxie', 'Shed Skin'];
const AB_OF = {};
MONS.forEach(function (m) {
  const real = typeof ABILITY !== 'undefined' && ABILITY[m.dex] ? ABILITY[m.dex].map(function (i) { return AB_NAMES[i]; }) : [];
  const n = real.filter(function (x) { return ABIL[x]; })[0] || TYPE_AB[m.ty[0]];
  AB_OF[m.dex] = Object.assign({ n: n, own: real.indexOf(n) >= 0 }, ABIL[n]);
});
function ab(u) { return u && u.k === 'mon' && u.M ? AB_OF[u.M.dex] : null; }
function abSpeed(S, u) {
  const a = ab(u); if (!a) return 1;
  if (a.e === 'speed') return 1 + (a.k || (S.event && S.event.on && S.event.k === a.w ? 0.2 : 0.06));
  if (a.e === 'quick') return anySt(u) ? 1.25 : 1;
  if (a.e === 'runaway') return u.hp < u.mhp * 0.4 ? 1.15 : 1;
  return 1;
}
function intimidated(S, u) { for (let i = 0; i < S.mons.length; i++) { const m = S.mons[i]; if (m.team !== u.team && !m.dead && AB_OF[m.M.dex].e === 'intimidate' && dist(m, u) < 300) return true; } return false; }
// Boosted attacks (every third basic attack) carry the attacker's first type: k, ks (towers), kw (minions and wild Pokémon)
// and kl (a target below 40% HP) multiply the damage; s gives a short status for t ticks; f does something else.
const RIDE = [
  { d: '10% more damage', k: 1.1 }, // normal
  { d: '15% more damage', k: 1.15 }, // fighting
  { d: 'a burst of speed for 1 s', f: 'haste', t: 60 }, // flying
  { d: 'poisons for 2 s', s: 5, t: 120 }, // poison
  { d: 'slows for 1.5 s', s: 6, t: 90 }, // ground
  { d: '30% more damage to towers', ks: 1.3 }, // rock
  { d: '30% more damage to minions and wild Pokémon', kw: 1.3 }, // bug
  { d: 'cuts the target\'s healing by 40% for 2 s', f: 'cut', t: 120 }, // ghost
  { d: 'shields you for 6% of max HP for 2 s', f: 'shield', k2: 0.06, t: 120 }, // steel
  { d: 'burns for 1.5 s', s: 4, t: 90 }, // fire
  { d: 'knocks the target back', f: 'push', r: 50 }, // water
  { d: 'heals you by 30% of the damage', f: 'drain', k2: 0.3 }, // grass
  { d: 'paralyses for 1 s', s: 1, t: 60 }, // electric
  { d: 'adds 0.5 s to the target\'s cooldowns', f: 'cd', t: 30 }, // psychic
  { d: 'slows for 1.5 s', s: 6, t: 90 }, // ice
  { d: '15% more damage', k: 1.15 }, // dragon
  { d: '25% more damage to a target below 40% HP', kl: 1.25 }, // dark
  { d: 'weakens the target\'s hits by 15% for 2 s', f: 'weak', t: 120 } // fairy
];
// What it does for the attacker itself (haste, shield, drain) needs the attacker standing (v117): a shot that lands after
// its KO still does what it does to the target, but a knocked-out Bulbasaur sat at 11 HP and a Noibat came back hasted.
function ride(S, u, w, dmg) {
  const R = RIDE[u.ty[0]];
  if (R.s) applyStatus(S, w, R.s, R.t);
  else if (R.f === 'haste') { if (!u.dead) u.haste = Math.max(u.haste, R.t); }
  else if (R.f === 'cut') { if (w.k === 'mon') w.cutT = Math.max(w.cutT, S.t + R.t); }
  else if (R.f === 'shield') { if (!u.dead) { u.shield = Math.max(u.shield, u.mhp * R.k2); u.shieldT = Math.max(u.shieldT, R.t); } }
  else if (R.f === 'push') { if (!w.boss) { const d = dist(u, w) || 1; moveUnit(S, w, (w.x - u.x) / d * R.r, (w.y - u.y) / d * R.r); } }
  else if (R.f === 'drain') { if (!u.dead) u.hp = Math.min(u.mhp, u.hp + dmg * R.k2 * healK(S, u)); }
  else if (R.f === 'cd') { if (w.cds) for (let i = 0; i < 2; i++) if (w.cds[i] > 0) w.cds[i] += R.t; }
  else if (R.f === 'weak') w.weakT = Math.max(w.weakT || 0, S.t + R.t);
}
// A hook's catch: pulled to just in front of the one who threw it over `T` ticks, unable to act on the way.
function pull(S, u, w, T, ty) {
  const dx = u.x - w.x, dy = u.y - w.y, d = hyp(dx, dy) || 1, go = d - (u.r + w.r + 24); if (go < 6) return;
  w.pull = { t: T, dx: dx / d * go / T, dy: dy / d * go / T }; ev(S, { t: 'hook', id: u.id, to: w.id, T: T, ty: ty });
}
// Rocks from a wall: enemies (and wild Pokémon) can't walk through them; allies can.
function rockPush(S, u) {
  for (let i = 0; i < S.rocks.length; i++) { const s = S.rocks[i]; if (s.team === u.team) continue; const ex = u.x - s.x, ey = u.y - s.y, m = s.r + u.r; if (ex > m || ex < -m || ey > m || ey < -m) continue; const d = hyp(ex, ey); if (d < m) { if (d < 0.01) u.y += m; else { u.x = s.x + ex / d * m; u.y = s.y + ey / d * m; } } }
}
// A battle item: what it does, then its cooldown. Air Balloon needs to be free to move; the rest work any time.
function useItem(S, u, inp) {
  const k = u.bi, B = hasOwn(BITEMS, k) ? BITEMS[k] : null; if (!B || u.biCd > 0 || u.dead) return false;
  if (k === 'balloon') { if (u.cast || u.dash || u.beam || u.flurry || u.air || stunned(u)) return false;
    let ax = inp.mx || 0, ay = inp.my || 0, l = hyp(ax, ay); if (l < 0.1) { ax = u.fx || 1; ay = u.fy || 0; l = hyp(ax, ay) || 1; }
    u.dash = { mv: null, t: 12, dx: ax / l * 220 / 12, dy: ay / l * 220 / 12, hit: {} }; u.recall = null; }
  else if (k === 'potion') heal(S, u, u.mhp * 0.2);
  else if (k === 'xspeed') u.haste = Math.max(u.haste, 240);
  else if (k === 'xattack') u.power = Math.max(u.power, 300);
  else if (k === 'xdefense') { u.shield = Math.max(u.shield, u.mhp * 0.16); u.shieldT = Math.max(u.shieldT, 180); }
  else if (k === 'fullheal') { clearSts(u); u.cutT = u.cutBT = 0; u.ccImm = Math.max(u.ccImm, 120); }
  if (ab(u).e === 'unburden') u.haste = Math.max(u.haste, 240);
  u.biCd = B.cd * 60; ev(S, { t: 'item', id: u.id, k: k, x: u.x, y: u.y }); if (u === S.human) txt(S, u.x, u.y - (u.r + 44), B.n, '#9fe0ff'); // only yours: every CPU's item named buried the fight
  if (u.act) u.inT = S.t; // playing, for the trainer XP (v117)
  return true;
}
// The battle item of a CPU whose pick names none (v59): its class's (BI_CLS), unless the match-up calls for another.
// Against a team that deals in statuses (half of it or more, and two where there are that many: foeRead), one that
// would carry a Potion carries a Full Heal; and a melee All-Rounder with no move to close in with (CARRY) carries an
// X Speed. Until v59 no CPU carried either.
// v121: the same rules for a line before any match (S null: no Full Heal, which goes by the other team), so a Pokémon's page
// suggests what a CPU of the line would carry (the 8 lines the X Speed rule picks were told a Potion), and in a match the
// player whose line names none carries what a CPU would.
// The battle item a CPU takes, and the one the player is told suits a line (v121, biSuggest; S null outside a match): its
// class's (biOf), but a Full Heal in place of a Potion against a team that deals in statuses, and an X Speed for a melee
// All-Rounder with no move that carries it to its target.
function cpuBi(S, u) { return biSuggest(S, u.cls, u.kit, u.team, u.range); }
function biSuggest(S, cls, kit, team, range) {
  const def = biOf(S, cls);
  if (S && def === 'potion') { const R = foeRead(S, team); if (R.n > 0 && R.sts >= Math.max(Math.min(2, R.n), R.n / 2)) return 'fullheal'; }
  if (cls === 'All-Rounder' && (range === undefined ? CLS[cls].range : range) <= 100 && !kit.opts[0].concat(kit.opts[1], [kit.a, kit.b]).some(function (i) { return CARRY[MOVES[i].k]; })) return 'xspeed';
  return def;
}
// When a CPU uses its battle item: each looks for the moment its item is for. Checked every tick, as Smite is.
// Since v59: a Potion not when its base is two seconds' walk away (the base heals), unless it is being hit below a
// fifth; an X Defense also before the hit (an enemy tower aiming at it below 80%, an enemy's Ultimate winding up at
// it, or a move below 60%); an X Attack at the start of a fight it has taken up with a move ready, whatever the
// enemy's health; a Full Heal also for two statuses at once; and the Air Balloon's hop only to where no enemy tower
// reaches, onto an enemy it can finish.
function cpuItem(S, u, inp) {
  inp.item = false; const A = u.ai; if (!u.bi || u.biCd > 0 || S.intro > 0 || A.D.item === false || inBase(u, u.team)) return;
  const k = u.bi, hpF = effHp(u) / u.mhp, hit = S.t - u.lastHurt < 30, fleeing = A.mode === 'back';
  if (k === 'xdefense' && hpF < 0.8 && S.structs.some(function (s) { return !s.dead && s.team !== u.team && s.tgt === u.id && dist(s, u) < towerRange(s) + 30; })) { inp.item = true; return; }
  let near = null, nd = 1e9, aimed = 0; // aimed: a damaging move winding up at it (2: an Ultimate)
  for (let i = 0; i < S.mons.length; i++) { const m = S.mons[i]; if (m.team === u.team || m.dead || hidden(S, u.team, m)) continue; const d = dist(m, u); if (d < nd) { nd = d; near = m; }
    const C = m.cast; if (C && C.mv.p > 0 && (C.tid === u.id || hyp(C.tx - u.x, C.ty - u.y) < 80)) aimed = Math.max(aimed, C.s === 2 ? 2 : 1); }
  // in Survival the horde is the enemy (v117: with only Pokémon counted, the allies there never used an item)
  if (S.mode === 'survival') for (let i = 0; i < S.units.length; i++) { const w = S.units[i]; if (!w.horde || w.dead) continue; const d = dist(w, u); if (d < nd) { nd = d; near = w; } }
  if (!near || nd > 700) return;
  const home = MAP.bases[u.team], soon = dist(u, home) - MAP.baseR < walkSpeed(S, u) * 120; // its base, which heals, is two seconds away
  const lands = function (ax, ay) { return !towerNear(S, u, { x: u.x + ax * 220, y: u.y + ay * 220 }); }, ml = hyp(inp.mx, inp.my);
  const chase = !fleeing && effHp(near) + (near.shield || 0) < burst(S, u, near) && nd > u.range + near.r + 40 && nd < 330 && hpF > 0.35 && !towerNear(S, u, near) && lands((near.x - u.x) / nd, (near.y - u.y) / nd);
  const ready = (u.mv[0] && u.cds[0] <= 0) || (u.mv[1] && u.cds[1] <= 0) || (u.ultOn && u.ult >= 100), sts = (u.sts[1] > 0) + (u.sts[2] > 0) + (u.sts[3] > 0) + (u.sts[4] > 0) + (u.sts[5] > 0);
  inp.item = k === 'potion' ? hpF < 0.45 && (hit || nd < 450) && (!soon || (hit && hpF < 0.2))
    : k === 'xdefense' ? (hpF < 0.6 && (hit || aimed) && nd < 450) || (hpF < 0.9 && aimed === 2)
    : k === 'xattack' ? !fleeing && nd < u.range + near.r + 120 && hpF > 0.3 && (near.hp < near.mhp * 0.75 || (S.t - (A.fT || -999) < 30 && ready))
    : k === 'xspeed' ? (fleeing && nd < 450 && hpF < 0.5) || (!fleeing && nd < 500 && near.hp < near.mhp * 0.3 && hpF > 0.4)
    : k === 'fullheal' ? ((stunned(u) || u.sts[1] > 0) && nd < 500) || sts >= 2
    : k === 'balloon' ? !u.cast && !u.dash && !u.air && (fleeing ? nd < 280 && hpF < 0.4 && ml > 0.5 && lands(inp.mx / ml, inp.my / ml) : chase) : false;
  if (inp.item && k === 'balloon' && !fleeing) { inp.mx = (near.x - u.x) / nd; inp.my = (near.y - u.y) / nd; } // a hop onto an enemy that is getting away
}
function towerNear(S, u, p) { for (let i = 0; i < S.structs.length; i++) { const s = S.structs[i]; if (!s.dead && s.team !== u.team && s.k !== 'inhib' && hyp(s.x - p.x, s.y - p.y) < towerRange(s) + 20) return true; } return false; } // not into a tower's reach
// Aid, every Supporter's passive: a hit on an enemy Pokémon heals the most-hurt ally within r (not the Supporter itself; since
// v58 the one lowest once its burn and poison have run, rather than lowest now) by k of
// that ally's max HP (more with the class's heal bonus), at most once every `every` ticks.
// On the hill it heals hill of that (v117): a team that stands on one ring and trades hits there all match gets the most
// of it, and Supporter slots won 68% of 80 CPU matches there (55% with no aid; 50-51% in Skirmish and on the Rift);
// 64% with half (the same matches, with v117's other changes).
const AID = { r: 340, k: 0.025, every: 60, hill: 0.5 };
function aid(S, u) {
  let best = null, bf = 0.999;
  for (let i = 0; i < S.mons.length; i++) { const m = S.mons[i]; if (m === u || m.dead || m.team !== u.team || dist(m, u) > AID.r || m.hp >= m.mhp) continue; const f = effHp(m) / m.mhp; if (f < bf) { bf = f; best = m; } }
  if (!best) return; u.aidT = S.t + AID.every; heal(S, best, best.mhp * AID.k * u.CL.heal * (S.mode === 'hill' ? AID.hill : 1)); ev(S, { t: 'aid', id: u.id, to: best.id });
}
function heal(S, u, n) { if (u.dead) return; const a = Math.min(u.mhp - u.hp, n * healK(S, u)); if (a < 1) return; u.hp += a; txt(S, u.x, u.y - (u.r + 26), '+' + Math.round(a), '#6ae08a', false, 0, u.id, u === S.human); }

// ----- experience, levels and evolution -----
// XP is scaled to the match's length, and a little more of it comes early. Past level 15 it charges the Ultimate instead.
// Pace: staying away from base costs less. Base heals 0.4% of max HP a tick (full in about 4 s), and for 8 s after
// respawning or recalling you move 50% faster until you hit or are hit (League's homeguard).
const BASE_HEAL = 0.004, HOMEGUARD = { t: 8 * 60, k: 1.5 };
// Catch-up XP: 10% more per level you are below the enemy team's average beyond the first, up to 20% more. (15% from
// the first level brought the Ultimate at a third of the match instead of 40%.)
function xpCatchUp(S, u) { if (!S.mons || u.team > 1) return 1; let s = 0, n = 0; for (let i = 0; i < S.mons.length; i++) { const m = S.mons[i]; if (m.team !== u.team) { s += m.lvl; n++; } } const lag = n ? s / n - u.lvl - 1 : 0; return lag > 0 ? Math.min(1.2, 1 + 0.1 * lag) : 1; }
// A team's coin lead over the other (what its Pokémon have earned), for the Rift's respawn timer.
function coinLead(S, team) { let d = 0; for (let i = 0; i < S.mons.length; i++) { const m = S.mons[i]; d += (m.team === team ? 1 : -1) * (m.earned || 0); } return d; }
function gainXp(S, u, n) {
  n *= S.xpK * (1.2 - 0.4 * Math.min(1, S.t / S.end));
  n *= 1 + itemB(u, 'egg');
  n *= xpCatchUp(S, u);
  if (u.lvl >= MAXLV) { if (u.ultOn && u.ult < 100) u.ult = Math.min(100, u.ult + n * 0.03 * S.mk.ult); return; }
  u.xp += n; while (u.lvl < MAXLV && u.xp >= XP_AT[u.lvl + 1]) levelUp(S, u);
}
function gainEn(S, u, n, any) {
  if ((u.dead && !any) || n <= 0 || rift(S) || S.mode) return; /* no energy on the Rift, or in the modes */ const a = Math.min(EN_MAX - u.energy, n);
  if (n > a && !u.dead) dropOrbs(S, u.x, u.y, n - a); // past the cap it falls to the ground for teammates
  if (a <= 0) return; u.energy += a; if (u === S.human) txt(S, u.x + 18, u.y - 54, '+' + a + '◆', '#8fe3ff');
}
// Energy on the ground, in orbs of up to 5. Any Pokémon with room picks one up by walking over it; they fade after 20 s.
function dropOrbs(S, x, y, n) {
  if (n <= 0) return;
  while (n > 0) { const v = Math.min(ORB.size, n), a = rnd() * 6.283, r = 12 + rnd() * 34; n -= v; const at = { x: clamp(x + Math.cos(a) * r, 40, MAP.W - 40), y: clamp(y + Math.sin(a) * r * 0.7, 56, MAP.H - 40), r: 12 }; if (MAP.walls) wallPush(MAP.walls, at); S.orbs.push({ id: ++S.oid, x: at.x, y: at.y, n: v, t: S.t, end: S.t + ORB.life }); }
  ev(S, { t: 'orbs', x: x, y: y });
}
function stepOrbs(S) {
  for (let i = S.orbs.length - 1; i >= 0; i--) {
    const o = S.orbs[i]; if (S.t >= o.end) { S.orbs.splice(i, 1); continue; }
    if (S.t - o.t < 24) continue; // it lands first
    let best = null, bd = 1e9;
    for (let j = 0; j < S.mons.length; j++) { const m = S.mons[j]; if (m.dead || m.air || m.energy >= EN_MAX) continue; const d = hyp(m.x - o.x, m.y - o.y); if (d < ORB.r + m.r && d < bd) { bd = d; best = m; } }
    if (!best) continue;
    const a = Math.min(EN_MAX - best.energy, o.n); best.energy += a; o.n -= a;
    ev(S, { t: 'orb', id: best.id, x: o.x, y: o.y, n: a }); if (best === S.human) txt(S, best.x + 18, best.y - 54, '+' + a + '◆', '#8fe3ff');
    if (o.n <= 0) S.orbs.splice(i, 1);
  }
}
// A level brings the max HP it adds and 8% of max HP more; evolving (v118) brings 30% (EVO_HEAL) in place of the 8%, a
// comeback in a fight that turns on it. The 'evo' event says how much it healed (heal).
const LVL_HEAL = 0.08, EVO_HEAL = 0.3;
function levelUp(S, u) {
  const was = u.mhp, hp0 = u.hp; u.lvl++;
  const nx = u.path[u.pi + 1], evo = !!nx && u.lvl >= nx[1], from = u.M.dex;
  if (evo) { u.pi++; u.M = BYDEX[nx[0]]; }
  restat(u); if (!u.dead) u.hp = Math.min(u.mhp, u.hp + (u.mhp - was) + u.mhp * (evo ? EVO_HEAL : LVL_HEAL)); // XP still comes in while knocked out
  if (evo) ev(S, { t: 'evo', id: u.id, from: from, to: u.M.dex, heal: u.dead ? 0 : Math.round(u.hp - hp0) });
  ev(S, { t: 'lvl', id: u.id, lvl: u.lvl });
  const w = UNLOCK[u.lvl];
  if (w === 'b') u.mv[1] = mvObj(u.kit.b);
  else if (w === 'upA' || w === 'upB') offer(S, u, w === 'upA' ? 0 : 1); // since v122 with even one move to learn: it can be turned down
  else if (w === 'ult') { u.ultOn = true; u.ult = 60; ev(S, { t: 'unlock', id: u.id, s: 2 }); }
  else if (w === 'plusA' || w === 'plusB') { const s = w === 'plusA' ? 0 : 1; if (u.kept && u.kept[s] === 1 && u.kit.opts[s].length && u.pend.indexOf(s) < 0) offer(S, u, s); else plusMove(S, u, s); }
}
// An upgrade's choice (v122): learn one of the moves it offers, or keep the move you have (pickUpgrade with -1), which
// then gets its + at once rather than at level 11 or 13. A move kept at level 5 or 7 is offered again at 11 or 13, the
// new moves coming with their + (u.kept: 1 kept once, 2 kept twice, 0 learned or never offered). A player chooses when
// they like (u.pend), as LoL holds a skill point; a CPU at once.
function offer(S, u, s) { if (!u.kit.opts[s].length) { plusMove(S, u, s); return; } if (u.ctl === 'human') { if (u.pend.indexOf(s) < 0) u.pend.push(s); } else pickUpgrade(S, u, s, cpuPick(u, s)); }
function pickUpgrade(S, u, s, o) {
  if (o < 0) { keepMove(S, u, s); return; }
  const i = u.kit.opts[s][o]; if (i === undefined) return;
  const plus = !!(u.mv[s] && u.mv[s].plus); // picked after level 11 or 13 (or after keeping one): the new move keeps its +
  u.mv[s] = mvObj(i, plus); u.up[s] = plus ? 2 : 1; u.cds[s] = 0; u.pend = u.pend.filter(function (x) { return x !== s; }); if (u.kept) u.kept[s] = 0;
  ev(S, { t: 'upg', id: u.id, s: s, n: u.mv[s].n + (plus ? '+' : '') });
}
function keepMove(S, u, s) {
  const m = u.mv[s]; u.pend = u.pend.filter(function (x) { return x !== s; }); if (!m) return;
  if (!m.plus) u.mv[s] = mvObj(m.i, true); u.up[s] = 2; u.kept = u.kept || [0, 0]; u.kept[s] = Math.min(2, (u.kept[s] || 0) + (u.lvl >= (s ? 13 : 11) ? 2 : 1));
  ev(S, { t: 'upg', id: u.id, s: s, n: u.mv[s].n + '+', keep: true });
}
// What a move is worth to u as an upgrade (v59). A damaging move: its power, a fifth more for one of its own types,
// scaled by the attack stat it uses against its better one, so a physical attacker doesn't take a special move for
// its power alone. A move that does no damage: what its class makes of it (UTIL; they counted for nothing until v59,
// so a CPU Supporter never took a heal), less when its other move does no damage either.
const UTIL = { heal: { Supporter: 125, Defender: 95, '': 70 }, guard: { Defender: 105, Supporter: 100, 'All-Rounder': 85, '': 65 }, haste: { Supporter: 95, Speedster: 90, '': 65 },
  power: { Attacker: 100, 'All-Rounder': 95, Speedster: 95, '': 70 }, hex: { Supporter: 110, '': 85 }, blink: { Speedster: 95, '': 70 }, wall: { Defender: 95, Supporter: 90, '': 70 } };
function moveWorth(u, i, other) {
  const m = MOVES[i];
  if (m.p > 0 && m.k !== 'hex') return m.p * (u.ty.indexOf(m.t) >= 0 ? 1.2 : 1) * ((m.sp ? u.spa : u.atk) / Math.max(u.atk, u.spa, 1));
  const t = UTIL[m.k] || {}, v = t[u.cls] || t[''] || 60;
  return other && !(other.p > 0 && other.k !== 'hex') ? v * 0.5 : v;
}
// A CPU takes the option worth more to it, with a little variety (one time in five, any worth at least 80% of the best).
// Since v122 it keeps the move it has (-1) when that is worth as much, counting a fifth more for the + keeping gives it
// (once it has its +, so would a new move).
const KEEP_K = 1.2;
function cpuPick(u, s) {
  const o = u.kit.opts[s], other = u.mv[1 - s], cur = u.mv[s], w = o.map(function (i) { return moveWorth(u, i, other); });
  let bi = 0; for (let k = 1; k < w.length; k++) if (w[k] > w[bi]) bi = k;
  if (cur && moveWorth(u, cur.i, other) * (cur.plus ? 1 : KEEP_K) >= w[bi]) return -1;
  if (rnd() < 0.2) { const ok = []; w.forEach(function (v, k) { if (v >= w[bi] * 0.8) ok.push(k); }); return ok[(rnd() * ok.length) | 0]; }
  return bi;
}
function plusMove(S, u, s) { const m = u.mv[s]; if (!m || m.plus) return; u.mv[s] = mvObj(m.i, true); u.up[s] = 2; ev(S, { t: 'upg', id: u.id, s: s, n: u.mv[s].n + '+' }); }

// ----- defeats -----
// A buff camp's buff (RIFT.camp), on u.bb (blue) or u.rb (red): the tick it ends.
// The Rift's wild Pokémon, tougher than Skirmish's (WILD) and paid in coins: packs of small ones, a big one alone, the buff
// camps, and the river crabs, which never fight back. Per minute of the match each gains hpm health, atkm attack and defm defence.
const RWILD = {
  small: { hp: 480, hpm: 65, atk: 40, atkm: 5, def: 70, defm: 7, xp: 40, coin: 16, first: 1800, again: 75 * 60, r: 15 },
  big: { hp: 1500, hpm: 160, atk: 60, atkm: 6, def: 80, defm: 8, xp: 120, coin: 45, first: 1800, again: 75 * 60, r: 22 },
  buff: { hp: 2000, hpm: 200, atk: 66, atkm: 6, def: 85, defm: 8, xp: 160, coin: 65, first: 1800, again: 3 * 3600, r: 24 },
  crab: { hp: 1500, hpm: 130, atk: 0, atkm: 0, def: 90, defm: 8, xp: 110, coin: 55, first: 90 * 60, again: 150 * 60, r: 20 }
};
function wildOf(S, c) { return c.boss === 'legend' ? legOf(S) : (rift(S) && !c.boss && RWILD[c.buff ? 'buff' : c.sz]) || WILD[c.sz]; }
// The legendary (the Rift): Rayquaza comes down at Snorlax's den two thirds of the way through a match, after a minute's
// warning, and Snorlax leaves for good. Its blessing lasts t for the team that takes it: its minions hit minDmg times as
// hard and take minTaken of the damage, and its Pokémon hit structures structK times as hard, so it can end the match.
const LEGENDARY = { dex: 384, at: 2 / 3, warn: 60 * 60, t: 150 * 60, minDmg: 1.6, minTaken: 0.6, structK: 1.4,
  hp: 8000, hpm: 420, atk: 95, atkm: 6, def: 110, defm: 8, xp: 420, coin: 160, r: 34 };
// Skirmish's legendary (v47): Terrakion comes down to Snorlax's den a little after halfway (at), after a minute's warning, and
// Snorlax leaves for good; beaten, Terrakion comes back `again` ticks later. The team that beats it gains as from Snorlax, and Terrakion charges down the lane for it at the
// enemy's front structure, taking ram of its max HP when it gets there, unless the other team stops it first (it has
// ramHp health, more each minute; towers and minions fight it as a big minion).
const LEGEND_SK = { dex: 639, at: 0.55, warn: 60 * 60, again: 3 * 3600, hp: 6400, hpm: 380, atk: 85, atkm: 5, def: 105, defm: 7, xp: 380, en: 20, coin: 150, r: 30,
  ram: 0.3, ramHp: 2400, ramHpm: 150, ramSpd: 2.4 };
function legOf(S) { return rift(S) ? LEGENDARY : LEGEND_SK; }
function legendTick(S) {
  if (!S.legendAt) return;
  if (!S.legendWarn && S.t >= S.legendAt - legOf(S).warn) { S.legendWarn = true; ev(S, { t: 'banner', s: BYDEX[legOf(S).dex].name + ' is coming', d: 'In one minute, to Snorlax\'s den', c: '#7cffb0', i: 'clock' }); }
  if (!S.legendCame && S.t >= S.legendAt) { S.legendCame = true; // Snorlax leaves; Rayquaza's camp spawns this tick
    const sn = S.camps.find(function (c) { return c.c.sz === 'boss' && (c.c.boss === 'snorlax' || !c.c.boss); }); if (!sn) return; const was = sn.alive > 0;
    S.units.forEach(function (u) { if (u.k === 'wild' && !u.dead && u.camp === sn.i) { u.dead = true; ev(S, { t: 'die', id: u.id, x: u.x, y: u.y, big: true }); } });
    sn.alive = 0; sn.at = 1e12; sn.gone = true; if (was) ev(S, { t: 'banner', s: 'Snorlax wandered off', c: '#ffd23f', i: 'clock' }); }
}
// Map events (the Rift): from minute 3, every two and a half minutes, a spell of weather or a Pay Day, announced ten seconds
// before. Rain: Water moves typeK stronger and Fire moves weaker; sun: the reverse; sandstorm: Pokémon that aren't Rock,
// Ground or Steel lose sand of their health a second (not below sandMin), and sight shrinks; fog: sight shrinks more;
// Pay Day: piles of coins along the river for whoever walks over them first.
const EVENTS = { first: 3 * 3600, every: 150 * 60, warn: 10 * 60, typeK: 0.3, sand: 0.006, sandMin: 0.3, pile: 30, piles: 10, pickR: 46,
  kinds: {
    rain: { n: 'Rain', t: 60 * 60, soon: 'Rain is coming', go: 'Rain', d: 'Water moves hit 30% harder and Fire moves 30% softer for a minute', c: '#8fc8ff' },
    sun: { n: 'Harsh sunlight', t: 60 * 60, soon: 'Harsh sun is coming', go: 'Harsh sunlight', d: 'Fire moves hit 30% harder and Water moves 30% softer for a minute', c: '#ffc04a' },
    sand: { n: 'Sandstorm', t: 60 * 60, sight: 0.8, soon: 'A sandstorm is brewing', go: 'Sandstorm', d: 'For a minute all but Rock, Ground and Steel slowly lose health, and sight is shorter', c: '#e0b070' },
    fog: { n: 'Thick fog', t: 60 * 60, sight: 0.55, soon: 'Fog is rolling in', go: 'Thick fog', d: 'Everyone sees about half as far for a minute', c: '#d8e0ea' },
    payday: { n: 'Pay Day', t: 45 * 60, soon: 'Pay Day is coming', go: 'Pay Day!', d: 'Piles of coins along the river, for whoever gets there first', i: 'coin', c: '#ffd23f' } } };
function weather(S) { return S.event && S.event.on ? S.event.k : ''; }
function mapEvents(S) {
  if (!S.evNext) return;
  let E = S.event;
  if (E && S.t >= E.until) { S.event = E = null; S.sight = 1; S.loot.length = 0; ev(S, { t: 'weather', k: '' }); }
  if (!E && S.t >= S.evNext - EVENTS.warn && S.evNext + 30 * 60 < S.end) {
    const ks = Object.keys(EVENTS.kinds).filter(function (k) { return k !== S.evLast; }), k = ks[(rnd() * ks.length) | 0], K = EVENTS.kinds[k];
    S.event = E = { k: k, at: S.evNext, until: S.evNext + K.t, on: false }; S.evLast = k; S.evNext += EVENTS.every;
    ev(S, { t: 'banner', s: K.soon, c: K.c, i: 'clock' }); }
  if (E && !E.on && S.t >= E.at) { const K = EVENTS.kinds[E.k]; E.on = true; S.sight = K.sight || 1; ev(S, { t: 'banner', s: K.go, d: K.d, c: K.c, i: K.i || 'cloud' }); ev(S, { t: 'weather', k: E.k }); if (E.k === 'payday') payDay(S); }
  if (E && E.on && E.k === 'sand' && S.t % 60 === 0) S.mons.forEach(function (m) { // a sandstorm wears down all but Rock, Ground and Steel
    if (m.dead || m.ty.some(function (t) { return t === 4 || t === 5 || t === T_STEEL; })) return; if (m.hp > m.mhp * EVENTS.sandMin) { m.hp = Math.max(m.mhp * EVENTS.sandMin, m.hp - m.mhp * EVENTS.sand); } });
  if (S.loot.length) stepLoot(S);
}
function payDay(S) { // piles spread along the river, between the bases' corners
  S.loot.length = 0;
  for (let i = 0; i < EVENTS.piles; i++) { const f = 0.14 + 0.72 * i / (EVENTS.piles - 1), j = (rnd() - 0.5) * 140, x = MAP.W * f + j * Math.SQRT1_2, y = MAP.H * f - j * Math.SQRT1_2;
    S.loot.push({ id: i + 1, x: x, y: y, n: EVENTS.pile }); }
}
function stepLoot(S) {
  for (let i = S.loot.length - 1; i >= 0; i--) { const o = S.loot[i]; let best = null, bd = EVENTS.pickR;
    for (let j = 0; j < S.mons.length; j++) { const m = S.mons[j]; if (m.dead || m.air) continue; const d = hyp(m.x - o.x, m.y - o.y); if (d < bd) { bd = d; best = m; } }
    if (!best) continue;
    gainCoin(S, best, o.n, true); ev(S, { t: 'loot', id: best.id, x: o.x, y: o.y }); S.loot.splice(i, 1); }
}
// The jungler's tools on the Rift. Smite: big damage to a wild Pokémon or minion in reach (and, with a grown companion, to an
// enemy Pokémon, slowing it), on a cooldown; it heals a little when it hits a wild one. The companion grows with each wild
// Pokémon its jungler defeats (a buff counts 2, a crab 3): it helps against wild Pokémon from the start, more at each stage.
const SMITE = { cd: 40 * 60, range: 520, dmg: 420, dmgLv: 30, mon: 110, monLv: 14, slow: 2 * 60, slowK: 0.7, heal: 0.08 };
const PET = { at: [0, 12, 30], dmg: [1.3, 1.45, 1.6], taken: [0.8, 0.7, 0.65], cd: [1, 0.85, 0.7] };
const SHRINE = { t: 60 * 60, r: 380, see: 700 };
function petStage(u) { return !u.pet ? -1 : u.pet.n >= PET.at[2] ? 2 : u.pet.n >= PET.at[1] ? 1 : 0; }
function smiteDmg(u, t) { return t.k === 'mon' ? SMITE.mon + SMITE.monLv * u.lvl : SMITE.dmg + SMITE.dmgLv * u.lvl; }
function canSmite(S, u, t) {
  if (!u.pet || u.dead || u.smiteCd > 0 || !t || t.dead || !targetable(t) || dist(u, t) - t.r > SMITE.range) return false;
  if (t.k === 'wild') return true;
  if (t.team === u.team) return false;
  return t.k === 'min' || (t.k === 'mon' && petStage(u) >= 2 && !hidden(S, u.team, t));
}
function smite(S, u, t) {
  if (!canSmite(S, u, t) || stunned(u)) return false;
  u.smiteCd = Math.round(SMITE.cd * PET.cd[petStage(u)]); if (u.act) u.inT = S.t; // playing (v117)
  if (t.k === 'mon') { t.smSlow = S.t + SMITE.slow; } else if (t.k === 'wild') u.hp = Math.min(u.mhp, u.hp + u.mhp * SMITE.heal);
  ev(S, { t: 'smite', id: u.id, tid: t.id, x: t.x, y: t.y });
  hurt(S, u, t, { flat: smiteDmg(u, t), kind: 'smite' });
  return true;
}
// What Smite should hit: a wild Pokémon it would finish (a boss first, then a buff, a crab, the rest), else (unless only
// finishing blows will do) the nearest wild one, else, with a grown companion, an enemy Pokémon it would finish.
function smiteTarget(S, u, kill) {
  let best = null, bs = -1, near = null, nd = 1e9;
  for (let i = 0; i < S.units.length; i++) { const w = S.units[i]; if (w.k !== 'wild' && w.k !== 'mon' && w.k !== 'min') continue; if (!canSmite(S, u, w)) continue;
    const fin = w.hp <= smiteDmg(u, w), cp = w.camp !== undefined ? S.camps[w.camp].c : null, pr = w.boss ? 5 : cp && cp.buff ? 4 : w.crab ? 3 : w.k === 'mon' ? 2 : w.k === 'wild' ? 1 : 0;
    if (fin && pr > bs) { bs = pr; best = w; }
    const d = dist(u, w); if (w.k === 'wild' && d < nd) { nd = d; near = w; } }
  return best || (kill ? null : near);
}
// A CPU jungler smites to finish a boss, a buff, a crab or a big one (to take it, or to steal it), or an enemy Pokémon.
function cpuSmite(S, u) { const t = smiteTarget(S, u, true); if (!t) return 0; const cp = t.camp !== undefined ? S.camps[t.camp].c : null; return t.boss || t.crab || t.k === 'mon' || (cp && (cp.buff || cp.sz === 'big')) ? t.id : 0; }
function giveBuff(S, u, k, t) {
  const f = k === 'blue' ? 'bb' : 'rb'; u[f] = Math.max(u[f] || 0, S.t + t);
  txt(S, u.x, u.y - 70, k === 'blue' ? 'Blue buff' : 'Red buff', k === 'blue' ? '#7cc8ff' : '#ff7a5a', true);
  ev(S, { t: 'campbuff', id: u.id, k: k });
  if (u === S.human) ev(S, { t: 'banner', s: k === 'blue' ? 'Blue buff' : 'Red buff', d: (k === 'blue' ? 'Your moves recharge faster for ' : 'Your attacks burn and slow for ') + Math.round(t / 60) + ' s', c: k === 'blue' ? '#7cc8ff' : '#ff9a7a', i: 'up' });
}
function nearAllies(S, team, x, y, r) { return S.mons.filter(function (m) { return m.team === team && !m.dead && hyp(m.x - x, m.y - y) < r; }); }
function kill(S, u, src) {
  u.dead = true; u.hp = 0; u.cast = u.dash = u.beam = u.flurry = u.air = u.scoring = u.recall = u.pull = null; clearSts(u); u.cutT = u.cutBT = 0; u.rbT = 0; u.smSlow = 0;
  u.power = 0; u.haste = 0; // X Attack, Moxie and speed boosts end with a knockout (they only count down while alive)
  let by = src && src.k === 'mon' ? src : null;
  if (!by && u.k === 'mon') { let bt = -1; S.mons.forEach(function (m) { const h = u.hitBy[m.id]; if (m.team !== u.team && h && S.t - h < 600 && h > bt) { bt = h; by = m; } }); }
  const team = by ? by.team : src ? src.team : u.k === 'mon' ? 1 - u.team : 2;
  if (u.k === 'mon') {
    // Back sooner in a short match and when your team is behind, later when it leads (by up to 15%).
    const lead = rift(S) ? coinLead(S, u.team) / 100 : S.score[u.team] - S.score[1 - u.team], shut = shutdown(S, u), bty = koBounty(S, u);
    u.deaths++; u.respawn = Math.round((4 + 0.9 * u.lvl) * 60 * S.respK * (1 + clamp(lead / 200, -0.15, 0.15)) * (u.ai ? u.ai.D.resp : 1));
    const drop = u.energy; u.energy = 0; dropOrbs(S, u.x, u.y, Math.ceil(drop / 2)); // half falls as orbs, the rest is lost
    u.ko = { t: S.t, by: by ? by.id : 0, n: by ? by.M.name : !src ? 'Enemy base' : isStruct(src) ? 'Tower' : src.k === 'min' ? (src.horde ? src.M.name : 'Minions') : 'Wild', lost: drop, wait: u.respawn };
    if (by && !by.dead && ab(by).e === 'moxie') by.power = Math.max(by.power, 240); // not for a shot landing after its own KO (v117)
    const xp = S.mode === 'duel' ? 0 : 110 + 22 * u.lvl; // none in a duel (v117: MODES.duel)
    const helpers = S.mons.filter(function (m) { return m.team !== u.team && !m.dead && m !== by && u.hitBy[m.id] && S.t - u.hitBy[m.id] < 600; });
    if (by) { by.kos++; if (xp) gainXp(S, by, xp * gapXp(u.lvl - by.lvl)); gainEn(S, by, KO_EN + shut); gainCoin(S, by, rift(S) ? RIFT.coin.ko + bty : 45 + 6 * shut, true); by.streak = (by.streak || 0) + 1; if (rift(S)) { S.score[by.team]++; S.kills[by.team]++; } if (shut) txt(S, u.x, u.y - 64, 'Shutdown +' + shut + '◆', '#ffd23f', true); }
    helpers.forEach(function (m) { m.assists++; gainXp(S, m, Math.round(xp * 0.6 * gapXp(u.lvl - m.lvl))); gainEn(S, m, 1); gainCoin(S, m, rift(S) ? RIFT.coin.assist : 25, true); });
    if (!by) nearAllies(S, 1 - u.team, u.x, u.y, 800).forEach(function (m) { gainXp(S, m, Math.round(xp * 0.6)); });
    if (rift(S)) ['blue', 'red'].forEach(function (k) { const f = k === 'blue' ? 'bb' : 'rb', left = (u[f] || 0) - S.t; u[f] = 0; if (by && left > 0) giveBuff(S, by, k, Math.max(left, RIFT.camp.keep)); });
    u.hitBy = {}; u.streak = 0;
    S.feed.push({ t: S.t, a: by ? by.M.name : !src ? 'Enemy base' : isStruct(src) ? 'Tower' : src.k === 'min' ? (src.horde ? src.M.name : 'Minions') : 'Wild', at: team, b: u.M.name, bt: u.team, sh: by ? shut : 0 });
    ev(S, { t: 'ko', id: u.id, x: u.x, y: u.y, by: by ? by.id : 0, shut: by ? shut : 0, first: !S.firstKO && !!by }); if (by) S.firstKO = true;
    if (S.mode === 'duel') duelKO(S, u);
  } else if (u.k === 'min') {
    if (u.hb) { S.mons.forEach(function (m) { if (m.team !== u.team) { gainXp(S, m, 250); gainCoin(S, m, 120, true); } }); ev(S, { t: 'banner', s: u.M.name + ' beaten!', c: '#8fd0ff', i: 'crown', big: 1 }); }
    const mates = nearAllies(S, 1 - u.team, u.x, u.y, 720);
    mates.forEach(function (m) { gainXp(S, m, (m === by ? 30 : 18) * (u.big ? 2 : 1)); });
    if (by) { gainEn(S, by, u.big ? 5 : 2); gainCoin(S, by, rift(S) ? (u.sup ? RIFT.coin.super : u.big ? RIFT.coin.big : RIFT.coin.minion) : u.big ? 16 : 8); } // a big minion is worth more, so defending a breach pays
    ev(S, { t: 'die', id: u.id, x: u.x, y: u.y });
  } else if (u.k === 'wild') {
    const camp = S.camps[u.camp], W = camp ? wildOf(S, camp.c) : WILD[u.sz];
    if (by) {
      const mates = nearAllies(S, by.team, u.x, u.y, 800);
      if (u.boss && !rift(S) && camp && camp.c.boss === 'legend') skLegend(S, u, by, W);
      else if (u.boss && rift(S)) riftBoss(S, u, by, W);
      else if (u.boss) { // the whole team gains, with extra XP for a team behind on levels and a bounty for one behind on points
        const bon = bossBounty(S, by.team), xk = Math.min(2, 1 + 0.25 * Math.max(0, levelLag(S, by.team)));
        S.buff[by.team] = S.t + BUFF_T;
        S.mons.forEach(function (m) { if (m.team === by.team) { gainXp(S, m, W.xp * xk); gainEn(S, m, W.en + bon, true); gainCoin(S, m, 120, true); } });
        S.feed.push({ t: S.t, a: by.M.name, at: by.team, b: u.M.name, bt: 2, boss: true });
        ev(S, { t: 'banner', s: by.team === 0 ? u.M.name + ' defeated!' : 'Red beat ' + u.M.name, d: (bon ? 'Bounty +' + bon + '◆ each. ' : '') + (by.team === 0 ? 'Your' : 'Its') + ' scoring can\'t be stopped and is twice as fast for ' + BUFF_T / 60 + ' s', c: by.team === 0 ? '#ffd23f' : '#ff8a8a', i: 'crown', big: 1 });
        ev(S, { t: 'buff', team: by.team });
      }
      else { gainXp(S, by, W.xp); gainEn(S, by, W.en); gainCoin(S, by, rift(S) ? W.coin : W.en * 8, true); mates.forEach(function (m) { if (m !== by) gainXp(S, m, Math.round(W.xp * 0.4)); });
        if (camp && camp.c.buff && rift(S)) giveBuff(S, by, camp.c.buff, RIFT.camp.t);
        if (u.crab) { S.shrines.push({ x: u.x, y: u.y, team: by.team, until: S.t + SHRINE.t }); ev(S, { t: 'banner', s: by.team === 0 ? 'River crab taken' : 'Red took the river crab', d: 'Its shrine speeds ' + (by.team === 0 ? 'you' : 'them') + ' up for ' + SHRINE.t / 60 + ' s', c: by.team === 0 ? '#8fe3ff' : '#ff8a8a', i: 'up' }); } }
      if (rift(S) && by.pet) { const was = petStage(by); by.pet.n += camp && camp.c.buff ? 2 : u.crab ? 3 : 1; const st = petStage(by); if (st > was) { ev(S, { t: 'pet', id: by.id, st: st }); txt(S, by.x, by.y - 80, st === 2 ? 'Companion fully grown!' : 'Companion grew!', '#c8ff7a', true); } }
    }
    if (camp) { camp.alive--; if (camp.alive <= 0) camp.at = S.t + (camp.c.boss && rift(S) ? RIFT.boss[camp.c.boss].again : W.again); }
    ev(S, { t: 'die', id: u.id, x: u.x, y: u.y, big: true });
  } else { // a structure
    S.mons.forEach(function (m) { if (m.team !== u.team) { gainXp(S, m, 150); gainCoin(S, m, rift(S) ? (u.k === 'inhib' ? RIFT.coin.inhib : RIFT.coin.tower) : 60, true); } });
    S.breach[1 - u.team] = 3; // its big minions come in full for three waves (Skirmish)
    S.fell[1 - u.team]++; if (u.k === 'inhib') u.back = S.t + RIFT.inhibBack;
    const nm = structName(S, u);
    S.feed.push({ t: S.t, a: by ? by.M.name : 'Minions', at: 1 - u.team, b: (u.team === 0 ? 'Blue ' : 'Red ') + nm, bt: u.team, st: true });
    ev(S, { t: 'struct', id: u.id, x: u.x, y: u.y, team: u.team, k: u.k });
    const lane = rift(S) && u.k !== 'core', kn = lane ? nm.slice(nm.indexOf(' ') + 1) : nm, ln = lane ? { top: 'Top', mid: 'Middle', bot: 'Bottom' }[S.map.lanes[u.ln].id] || S.map.lanes[u.ln].id : ''; // the lane goes in the detail
    const nx = rift(S) || u.k === 'core' ? null : frontOf(S, u.team); // what is open to attack and to score at now
    ev(S, { t: 'banner', s: kn.charAt(0).toUpperCase() + kn.slice(1) + (u.team === 0 ? ' lost' : ' destroyed!'), d: nx ? (u.team === 0 ? 'Next they can score at your ' : 'Next, score at their ') + structName(S, nx) : (ln ? ln + ' lane, ' + (u.team === 0 ? 'to ' : 'by ') : u.team === 0 ? 'To ' : 'By ') + (by && by.M ? by.M.name : 'minions'), c: u.team === 0 ? '#ff8a8a' : '#ffd23f', i: 'tower', big: 1 });
    if (u.k === 'core' && !S.over) S.over = { win: 1 - u.team, why: 'core' }; // the first ending stands: both cores falling in one tick doesn't flip it
  }
}

// ----- targeting -----
// A structure's name: "core", "outer tower"; on the Rift with its lane: "top inner tower", "mid inhibitor", "nexus".
function structName(S, u) {
  if (!rift(S)) return u.k === 'core' ? 'core' : u.o === 0 ? 'outer tower' : 'inner tower';
  if (u.k === 'core') return 'nexus';
  return S.map.lanes[u.ln].id + ' ' + (u.k === 'inhib' ? 'inhibitor' : ['outer', 'inner', 'inhibitor'][u.o] + ' tower');
}
function towerRange(s) { return s.k === 'core' ? 330 : s.k === 'inhib' ? 0 : 310; }
// The nearest enemy in reach. Pokémon first when asked; structures only when nothing else is in reach and they can be damaged.
// Fog of war (the Rift): a team sees what is near its Pokémon, minions, structures and crab shrines (VISION, radii in map
// units). Enemy Pokémon, minions and wild Pokémon out of its sight can't be seen or targeted, by players or by CPUs, and a
// Pokémon that hits one of the team's units is shown to that team for a second. Worked out every few ticks (w.vis).
const VISION = { mon: 700, min: 450, tow: 800, core: 1000, every: 3, rev: 60 };
const VS = [[], []];
function visionSources(S, team, out) { // flat [x, y, r, ...]
  out.length = 0;
  for (let i = 0; i < S.units.length; i++) { const u = S.units[i]; if (u.dead || u.team !== team) continue;
    const r = u.k === 'mon' ? VISION.mon * (S.sight || 1) : u.k === 'min' ? VISION.min * (S.sight || 1) : u.k === 'core' ? VISION.core : isStruct(u) ? VISION.tow : 0; if (r) out.push(u.x, u.y, r); } // weather shortens a unit's sight, not a structure's
  for (let i = 0; i < S.shrines.length; i++) { const h = S.shrines[i]; if (h.team === team && S.t < h.until) out.push(h.x, h.y, SHRINE.see * (S.sight || 1)); }
  return out;
}
function sees(src, x, y) { for (let i = 0; i < src.length; i += 3) { const dx = src[i] - x, dy = src[i + 1] - y, r = src[i + 2]; if (dx * dx + dy * dy < r * r) return true; } return false; }
function updateVision(S) {
  visionSources(S, 0, VS[0]); visionSources(S, 1, VS[1]);
  for (let i = 0; i < S.units.length; i++) { const w = S.units[i]; if (w.dead || isStruct(w)) continue; const v = w.vis || (w.vis = [1, 1]);
    for (let t = 0; t < 2; t++) v[t] = w.team === t || (w.rev && S.t < w.rev[t]) || sees(VS[t], w.x, w.y) ? 1 : 0;
    if (w.k === 'mon') { const ls = w.ls || (w.ls = [S.t, S.t]); if (v[0]) ls[0] = S.t; if (v[1]) ls[1] = S.t; } } // ls: the tick each team last saw it (v60)
}
// How many enemy Pokémon that are not knocked out team hasn't seen for `ticks` (v60): they may be anywhere. None where
// there is no fog.
function missing(S, team, ticks) { if (!S.fog) return 0; let n = 0; for (let i = 0; i < S.mons.length; i++) { const m = S.mons[i]; if (m.team !== team && !m.dead && S.t - (m.ls ? m.ls[team] : S.t) >= ticks) n++; } return n; }
// Whether team can't see w: out of its sight in the fog (the Rift), or a Pokémon in tall grass that has not attacked in
// the last second, with none of team's Pokémon in the same patch (since v58, standing right beside the patch no longer
// sees in). Structures are always seen. by: a tower, minion or wild Pokémon looking, which sees into a patch it stands in
// itself. The wild (team 2) have no fog, only the grass; towers, minions and wild Pokémon have been held to it since v58.
function hidden(S, team, w, by) {
  if (team < 2 && S.fog && w.vis && !w.vis[team] && w.team !== team && !isStruct(w)) return true;
  if (!MAP.brush || w.k !== 'mon' || w.team === team || !(w.brush >= 0) || S.t < (w.seenT || 0)) return false;
  for (let i = 0; i < S.shrines.length; i++) { const h = S.shrines[i]; if (h.team === team && S.t < h.until && hyp(w.x - h.x, w.y - h.y) < SHRINE.see) return false; } // a crab's shrine sees into nearby grass
  for (let i = 0; i < S.mons.length; i++) { const m = S.mons[i]; if (m.team === team && !m.dead && m.brush === w.brush) return false; }
  return !(by && by.k !== 'mon' && brushAt(MAP, by.x, by.y) === w.brush);
}
function pickTarget(S, u, range, monsFirst, noStruct) {
  let best = null, bd = 1e9, bm = null, bmd = 1e9;
  for (let i = 0; i < S.units.length; i++) {
    const w = S.units[i]; if (w.dead || w.team === u.team || !targetable(w)) continue;
    if ((w.k === 'mon' || S.fog) && hidden(S, u.team, w)) continue;
    const isS = isStruct(w); if (isS && (noStruct || !exposed(S, w))) continue;
    const d = dist(u, w) - w.r; if (d > range) continue;
    if (w.k === 'mon' && d < bmd) { bm = w; bmd = d; }
    const dd = isS ? d + 400 : d; if (dd < bd) { best = w; bd = dd; }
  }
  return monsFirst && bm ? bm : best;
}
// A unit by its id. Since v115 each match remembers where in S.units it last found each id and looks there first (the list
// changes only by units added at its end and by the dead being filtered out, and ids are never reused), scanning only when
// that misses: it was a full scan, about 1,100 a step. The memory is kept outside S, so it is never saved and a restored
// match starts without it; the answer is the same unit either way.
const BYID = new WeakMap();
function byId(S, id) {
  const U = S.units; let ix = BYID.get(S);
  if (!ix) BYID.set(S, ix = new Map()); else { const i = ix.get(id); if (i !== undefined && i < U.length && U[i].id === id) return U[i]; }
  for (let i = 0; i < U.length; i++) if (U[i].id === id) { ix.set(id, i); return U[i]; }
  return null;
}

// ----- using moves -----
function moveRange(mv) { return mv.q.range || 300; }
function canCast(u, s) { if (u.dead || u.cast || u.dash || u.beam || u.flurry || u.air || stunned(u)) return false; if (s === 2) return u.ultOn && u.ult >= 100 && !!u.ultMv; return !!u.mv[s] && u.cds[s] <= 0; }
function stunned(u) { return u.sts[2] > 0 || u.sts[3] > 0 || !!u.pull; }
function startCast(S, u, s, aim) {
  if (!canCast(u, s)) return false;
  const mv = s === 2 ? u.ultMv : u.mv[s], q = mv.q, rng = moveRange(mv), self = rng > 5000;
  const chose = aim && aim.id ? byId(S, aim.id) : null; // a CPU names the enemy it means (one that has gone into grass or fog since is not homed on)
  const tgt = self ? null : chose && !chose.dead && !hidden(S, u.team, chose) ? chose : pickTarget(S, u, rng + 30, true, true) || pickTarget(S, u, rng + 30, false, true);
  let ax = u.fx, ay = u.fy, tx, ty;
  if (aim) { ax = aim.x; ay = aim.y; } else if (tgt) { const d = dist(u, tgt) || 1; ax = (tgt.x - u.x) / d; ay = (tgt.y - u.y) / d; }
  const l = hyp(ax, ay) || 1; ax /= l; ay /= l;
  if (aim && aim.d > 0) { tx = u.x + ax * aim.d; ty = u.y + ay * aim.d; } // dragged or clicked to a spot
  else if (tgt && !aim) { tx = tgt.x; ty = tgt.y; } else { tx = u.x + ax * Math.min(rng, 260); ty = u.y + ay * Math.min(rng, 260); }
  if (u.ai && u.ai.D.err) { // a CPU's aim is off by up to its difficulty's error: the direction, and the spot it aims at with it
    const b = bandOf(S, u), e = (rnd() - 0.5) * (b < 0 ? u.ai.D.err * (1 - 1.3 * b) : Math.max(Math.min(u.ai.D.err, 0.03), u.ai.D.err * (1 - 0.6 * b))), c = Math.cos(e), sn = Math.sin(e), nx = ax * c - ay * sn; ay = ax * sn + ay * c; ax = nx;
    const ox = tx - u.x, oy = ty - u.y; tx = u.x + ox * c - oy * sn; ty = u.y + ox * sn + oy * c; }
  if (mv.k === 'air' || mv.k === 'leap' || mv.k === 'burrow' || mv.k === 'blink' || mv.k === 'wall') { const L = landAt(u, tx, ty, q.reach); tx = L.x; ty = L.y; } // where it will really land: the warning circle and dodging use it
  u.cast = { s: s, mv: mv, t: q.wind, t0: q.wind, ax: ax, ay: ay, tx: tx, ty: ty, tid: tgt ? tgt.id : 0 }; // tid: what a never-miss shot homes on
  ev(S, { t: 'cast', id: u.id, mn: mv.n, k: mv.k, ax: ax, ay: ay, tx: tx, ty: ty, tg: tgt ? tgt.id : 0, w: q.wind }); // for the move's animation
  u.fx = u.ax = ax; u.fy = u.ay = ay; // ax, ay: which way it faces while the move plays, whichever way it then walks
  if (s === 2) { u.ult = 0; ev(S, { t: 'ultgo', id: u.id }); } else u.cds[s] = Math.round(q.cd * (mv.plus ? 0.85 : 1) * (1 - itemB(u, 'herb')) * S.mk.cd);
  if (mv.p > 0 && itemB(u, 'orb') && ab(u).e !== 'magic') u.hp = Math.max(1, u.hp - u.mhp * ORB_COST[itemL(u, 'orb') - 1]); // Life Orb's cost: never a knockout
  u.scoring = null; u.recall = null;
  ev(S, { t: 'snd', n: s === 2 ? 'ult' : 'charge0', ty: mv.t, mn: mv.n, x: u.x, y: u.y });
  return true;
}
// Where a leap, flight or burrow aimed at (tx, ty) comes down: no further than its reach, on the map, and, aimed into a
// thicket, at the last open ground short of it on the way from the caster (then clear of walls and props).
function landAt(u, tx, ty, reach) {
  const d = hyp(tx - u.x, ty - u.y); if (d > reach) { tx = u.x + (tx - u.x) / d * reach; ty = u.y + (ty - u.y) / d * reach; }
  tx = clamp(tx, 40, MAP.W - 40); ty = clamp(ty, 50, MAP.H - 40);
  if (MAP.walls && blockedAt(MAP, tx, ty)) { const dx = u.x - tx, dy = u.y - ty, l = hyp(dx, dy) || 1;
    for (let k = 15; k < l; k += 15) { const x = tx + dx / l * k, y = ty + dy / l * k; if (!blockedAt(MAP, x, y)) { tx = x; ty = y; break; } } }
  const p = { x: tx, y: ty, r: u.r, air: null }; solidPush(p); if (MAP.walls) wallPush(MAP.walls, p);
  return p;
}
function mvPow(u, mv) { return mv.p > 0 ? mv.p : 40; }
function hitOpts(u, mv, frac, kind) { return { t: mv.t, sp: mv.sp, pow: mvPow(u, mv) * (frac || 1), kind: kind || (mv.ult ? 'ult' : 'move'), mn: mv.n, ail: mv.ail, ch: mv.ch, drain: mv.drain, eff: 1, mvk: mv.k, bp: mv.p }; }
function enemiesIn(S, u, x, y, r) { const out = []; for (let i = 0; i < S.units.length; i++) { const w = S.units[i]; if (w.dead || w.team === u.team || isStruct(w) || !targetable(w)) continue; if (hyp(w.x - x, w.y - y) < r + w.r) out.push(w); } return out; }
function inArc(u, w, range, ax, ay, half) { const dx = w.x - u.x, dy = w.y - u.y, d = hyp(dx, dy); if (d > range + w.r) return false; if (d < u.r + w.r) return true; return Math.acos(clamp((dx * ax + dy * ay) / d, -1, 1)) < half; }
function fire(S, u, C) {
  const mv = C.mv, q = mv.q, k = mv.k, ax = C.ax, ay = C.ay;
  u.sn++; u.sk = k;
  if (k === 'melee' || k === 'flurry') {
    if (k === 'flurry') { u.flurry = { mv: mv, n: q.hits, gap: q.gap, t: 0, ax: ax, ay: ay }; return; }
    swing(S, u, mv, ax, ay, q.range, q.arc, 1);
  } else if (k === 'dash') { u.dash = { mv: mv, t: q.t, dx: ax * q.spd, dy: ay * q.spd, hit: {} }; ev(S, { t: 'snd', n: 'dash', ty: mv.t, mn: mv.n, x: u.x, y: u.y, id: u.id }); }
  else if (k === 'shot' || k === 'multi' || k === 'hex' || k === 'hook') {
    const n = k === 'multi' ? q.count : 1;
    for (let i = 0; i < n; i++) { const a = Math.atan2(ay, ax) + (n > 1 ? (i - (n - 1) / 2) * 0.17 : 0); S.pid = (S.pid | 0) + 1; shoot(S, { id: S.pid, x: u.x + Math.cos(a) * 20, y: u.y - 14 + Math.sin(a) * 20, vx: Math.cos(a) * q.spd, vy: Math.sin(a) * q.spd, r: q.r, life: q.life, src: u, team: u.team, mv: mv, hex: k === 'hex', hook: k === 'hook', small: k === 'multi', home: mv.hm ? C.tid || 0 : 0, frac: k === 'multi' ? 0.6 : 1 }); }
    ev(S, { t: 'shot', id: u.id, pid: S.pid - (n - 1 >> 1), spd: q.spd }); // the middle shot, for the move's animation
    ev(S, { t: 'snd', n: k === 'multi' ? 'pew' : 'shot', ty: mv.t, mn: mv.n, x: u.x, y: u.y });
  } else if (k === 'beam') { u.beam = { mv: mv, t: q.dur, ax: ax, ay: ay, len: q.len, w: q.w, every: q.every, hit: {} }; ev(S, { t: 'snd', n: 'beam', ty: mv.t, mn: mv.n, x: u.x, y: u.y }); }
  else if (k === 'cone') {
    enemiesIn(S, u, u.x, u.y, q.range).forEach(function (w) { if (inArc(u, w, q.range, ax, ay, q.half)) hurt(S, u, w, hitOpts(u, mv)); });
    ev(S, { t: 'spray', x: u.x, y: u.y, a: Math.atan2(ay, ax), h: q.half, r: q.range, ty: mv.t, mn: mv.n }); ev(S, { t: 'snd', n: 'shot', ty: mv.t, mn: mv.n, x: u.x, y: u.y });
  } else if (k === 'nova') {
    enemiesIn(S, u, u.x, u.y, q.r).forEach(function (w) { hurt(S, u, w, hitOpts(u, mv)); });
    ev(S, { t: 'nova', x: u.x, y: u.y, r: q.r, ty: mv.t, ult: !!mv.ult, mn: mv.n }); ev(S, { t: 'snd', n: 'boom', ty: mv.t, mn: mv.n, x: u.x, y: u.y });
  } else if (k === 'blink') { // there at once, striking what is around the spot if the move has power
    const L = landAt(u, C.tx, C.ty, q.reach); ev(S, { t: 'blink', id: u.id, x: u.x, y: u.y, tx: L.x, ty: L.y, ty2: mv.t, mn: mv.n });
    u.x = L.x; u.y = L.y; settle(S, u);
    if (mv.p > 0) { let n = 0; enemiesIn(S, u, u.x, u.y, q.r).forEach(function (w) { if (n++ < 3) { hurt(S, u, w, hitOpts(u, mv)); ev(S, { t: 'burst', ty: mv.t, x: w.x, y: w.y, n: 8, mn: mv.n, fl: w.x < u.x ? 1 : 0 }); } }); }
    ev(S, { t: 'snd', n: 'swap', ty: mv.t, mn: mv.n, x: u.x, y: u.y });
  } else if (k === 'wall') { // a line of rocks across the way it was aimed, hurting what is under it
    const L = landAt(u, C.tx, C.ty, q.reach), half = (q.n - 1) / 2 * q.gap;
    for (let i = 0; i < q.n; i++) { const o = (i - (q.n - 1) / 2) * q.gap; S.rocks.push({ x: L.x - ay * o, y: L.y + ax * o, r: q.r, team: u.team, t: q.T, T: q.T, i: i, rk: 1 }); }
    enemiesIn(S, u, L.x, L.y, half + q.r + 20).forEach(function (w) { if (Math.abs((w.x - L.x) * ax + (w.y - L.y) * ay) < q.r + w.r + 6) hurt(S, u, w, hitOpts(u, mv)); });
    ev(S, { t: 'wall', x: L.x, y: L.y, ax: ax, ay: ay, ty: mv.t, mn: mv.n, n: q.n, gap: q.gap }); ev(S, { t: 'snd', n: 'boom', ty: mv.t, mn: mv.n, x: L.x, y: L.y });
  } else if (k === 'air' || k === 'leap' || k === 'burrow') {
    const land = landAt(u, C.tx, C.ty, q.reach); // it lands where it can stand (worked out at the cast; again here, as the caster may have been pushed)
    u.air = { mv: mv, k: k, t: 0, T: q.T, sx: u.x, sy: u.y, tx: land.x, ty: land.y, r: q.r };
    ev(S, { t: 'snd', n: k === 'burrow' ? 'dig' : 'dash', ty: mv.t, mn: mv.n, x: u.x, y: u.y });
  } else if (k === 'rain' || k === 'erupt') {
    for (let i = 0; i < q.n; i++) {
      let x, y; if (k === 'rain') { const a = rnd() * 6.283, rr = i === 0 ? 0 : 40 + rnd() * 90; x = C.tx + Math.cos(a) * rr; y = C.ty + Math.sin(a) * rr * 0.75; } else { x = u.x + ax * (60 + i * 64); y = u.y + ay * (60 + i * 64); }
      S.zones.push({ x: x, y: y, r: q.r, t: 18 + i * (k === 'rain' ? 9 : 5), t0: 18 + i * (k === 'rain' ? 9 : 5), src: u, team: u.team, mv: mv, frac: q.frac, k: k });
    }
  } else if (k === 'rally') {
    const al = nearAllies(S, u.team, u.x, u.y, q.ally);
    const sb = 1 + itemB(u, 'soothe'); al.forEach(function (m) { clearSts(m); heal(S, m, m.mhp * 0.2 * u.CL.heal * sb); m.shield = Math.max(m.shield, m.mhp * 0.1 * sb); m.shieldT = 240; m.haste = Math.max(m.haste, 180); });
    enemiesIn(S, u, u.x, u.y, q.r).forEach(function (w) { hurt(S, u, w, hitOpts(u, mv)); });
    ev(S, { t: 'nova', x: u.x, y: u.y, r: q.r, ty: mv.t, ult: true, mn: mv.n }); ev(S, { t: 'rally', x: u.x, y: u.y, r: q.ally }); ev(S, { t: 'snd', n: 'heal', ty: mv.t, mn: mv.n, x: u.x, y: u.y });
  } else if (k === 'heal') {
    nearAllies(S, u.team, u.x, u.y, 260).forEach(function (m) { clearSts(m); heal(S, m, m.mhp * (m === u ? 0.18 : 0.12) * u.CL.heal * (1 + itemB(u, 'soothe'))); });
    ev(S, { t: 'rally', x: u.x, y: u.y, r: 260 }); ev(S, { t: 'snd', n: 'heal', ty: mv.t, mn: mv.n, x: u.x, y: u.y });
  } else if (k === 'guard') { u.shield = Math.max(u.shield, u.mhp * 0.22 * u.CL.heal * (1 + itemB(u, 'soothe'))); u.shieldT = q.t; ev(S, { t: 'snd', n: 'block', mn: mv.n, x: u.x, y: u.y }); }
  else if (k === 'haste') { u.haste = q.t; ev(S, { t: 'snd', n: 'swap', mn: mv.n, x: u.x, y: u.y }); }
  else { u.power = q.t; ev(S, { t: 'snd', n: 'charge', mn: mv.n, x: u.x, y: u.y }); }
}
function swing(S, u, mv, ax, ay, range, half, frac) {
  let n = 0;
  enemiesIn(S, u, u.x, u.y, range).forEach(function (w) { if (n < 4 && inArc(u, w, range, ax, ay, half)) { n++; hurt(S, u, w, hitOpts(u, mv, frac)); ev(S, { t: 'burst', ty: mv.t, x: w.x, y: w.y, n: 8, mn: mv.n, fl: ax < 0 ? 1 : 0 }); } });
  if (!u.dead) cutShots(S, u, ax, ay, range, half, true); // and the shots it sweeps through (v118)
  ev(S, { t: 'swing', x: u.x, y: u.y, a: Math.atan2(ay, ax), r: range, ty: mv.t, mn: mv.n, id: u.id, n: n }); ev(S, { t: 'snd', n: n ? 'hit' : 'swing', ty: mv.t, mn: mv.n, x: u.x, y: u.y });
}
// ----- cutting shots (v118) -----
// A Pokémon's strike up close cuts the enemy shots it sweeps through, so a melee Pokémon can answer poke from range: its
// basic attack (a melee class's, range <= 100), a strike or a combo (melee, flurry: each swing) and a charge (dash: each
// tick of it, all round its body, as far ahead as it goes in a tick so a shot coming the other way can't slip through).
// A shot is cut when it is within the strike's reach of the striker plus the shot's own radius, and in its arc; at most
// CUT.n a strike, the nearest first. Cut: the moves' shots of enemy Pokémon (shot, volley, status, hook) and, by a move
// only (not a basic attack: CUT.basic), their basic attacks' shots. Never an Ultimate, a beam, a tower's shot, a minion's
// or a wild Pokémon's. A cut shot is gone, with a 'cut' event (where it was, its type, who cut it and its id) and no
// 'impact'. With nothing in reach to hit, a melee Pokémon's basic attack swings at a cuttable shot coming at it (parry):
// the player's, holding ATTACK, and a CPU's (aiInput).
const CUT = { n: 3, arc: 1.1, basic: false, parry: true };
function cuttable(p, u, byMove) { const s = p.src; return p.team !== u.team && !!s && s.k === 'mon' && !p.tower && !p.minion && !(p.mv && p.mv.ult) && (!p.basic || byMove || CUT.basic); }
// The shots u's strike would cut: within reach (+ the shot's radius) of u and within half (radians, 0: all round) of the
// way (ax, ay) it strikes, nearest first, up to max. A shot flies 14 above the ground (stepProj), so it is measured from there.
function cutList(S, u, ax, ay, reach, half, byMove, max) {
  const out = [], P = S.proj;
  for (let i = 0; i < P.length; i++) { const p = P[i]; if (!cuttable(p, u, byMove)) continue;
    const dx = p.x - u.x, dy = p.y + 14 - u.y, d = hyp(dx, dy); if (d > reach + p.r) continue;
    if (half && d >= u.r + p.r && Math.acos(clamp((dx * ax + dy * ay) / (d || 1), -1, 1)) >= half) continue;
    out.push({ p: p, d: d, i: i }); }
  out.sort(function (a, b) { return a.d - b.d || a.i - b.i; });
  return out.slice(0, max || CUT.n);
}
function cutShots(S, u, ax, ay, reach, half, byMove) {
  const L = cutList(S, u, ax, ay, reach, half, byMove);
  for (let k = 0; k < L.length; k++) { const p = L[k].p, i = S.proj.indexOf(p); if (i >= 0) S.proj.splice(i, 1); ev(S, { t: 'cut', x: p.x, y: p.y, ty: p.mv ? p.mv.t : p.ty, id: u.id, pid: p.id }); }
  return L.length;
}
// A cuttable shot coming at u (closing on it) within its basic attack's reach, for a parry: the nearest, or null.
function incoming(S, u) {
  const L = cutList(S, u, 0, 0, u.range, 0, false, 8);
  for (let k = 0; k < L.length; k++) { const p = L[k].p; if (p.vx * (u.x - p.x) + p.vy * (u.y - 14 - p.y) > 0) return p; }
  return null;
}
// The least u's next basic attack can do to t, for the HUD to mark a minion it would finish: the same sum as hurt() with the
// lowest roll. A ranged attack's shot always uses Sp. Atk.
function basicMin(u, t) { const sp = u.spa > u.atk, pow = (30 + 2.6 * (u.lvl - 1)) * ((u.basicN + 1) % 3 === 0 ? 1.7 : 1), A = (sp ? u.spa : u.atk) * (u.power > 0 ? 1.25 : 1); return Math.max(1, Math.round(pow * 0.7 * A / (sp ? t.sdf : t.def) * 0.92)); }
// Basic attacks: every third one is boosted. Melee classes strike, the others fire a shot that cannot miss.
// only: 'mon' attacks nothing but Pokémon; 'pick' attacks nothing but the chosen target.
function basicAttack(S, u, prefer, only) {
  if (u.basicCd > 0 || u.cast || u.dash || u.beam || u.flurry || u.air || stunned(u)) return false;
  let t = prefer && prefer.team !== u.team && !prefer.dead && targetable(prefer) && !hidden(S, u.team, prefer) && dist(u, prefer) - prefer.r < u.range + 8 && (!isStruct(prefer) || exposed(S, prefer)) ? prefer : null;
  if (!t && only !== 'pick') { t = pickTarget(S, u, u.range, true, false); if (t && only === 'mon' && t.k !== 'mon') t = null; }
  if (!t) return CUT.parry && u.k === 'mon' && u.range <= 100 ? parry(S, u) : false;
  u.basicN++; const boost = u.basicN % 3 === 0, pow = (30 + 2.6 * (u.lvl - 1)) * (boost ? 1.7 : 1), sp = u.spa > u.atk;
  const d = dist(u, t) || 1; u.fx = (t.x - u.x) / d; u.fy = (t.y - u.y) / d; u.ax = u.fx; u.ay = u.fy; u.basicCd = u.bint; u.sn++; u.sk = u.range > 100 ? 'shot' : 'melee';
  u.recall = null;
  if (u.range > 100) { S.pid = (S.pid | 0) + 1; shoot(S, { id: S.pid, x: u.x + u.fx * 18, y: u.y - 14, vx: u.fx * 10, vy: u.fy * 10, r: boost ? 7 : 5, life: 80, src: u, team: u.team, basic: true, home: t.id, pow: pow, boost: boost, ty: u.ty[0], sp: sp }); } // an id since v118, for a 'cut'
  else { hurt(S, u, t, { t: -1, sp: sp, pow: pow, kind: 'basic', boost: boost }); ev(S, { t: 'burst', ty: boost ? u.ty[0] : 0, x: t.x, y: t.y, n: boost ? 8 : 3 }); ev(S, { t: 'snd', n: boost ? 'hit' : 'swing', ty: boost ? u.ty[0] : -1, x: u.x, y: u.y });
    if (u.k === 'mon' && !u.dead) cutShots(S, u, u.fx, u.fy, u.range, CUT.arc, false); }
  return true;
}
// A melee basic attack with nothing in reach to hit: a swing at the nearest cuttable shot coming at u, if there is one
// (CUT.parry, v118). It costs the attack's cooldown, and the swing cuts what else is in its arc.
function parry(S, u) {
  const p = incoming(S, u); if (!p) return false;
  const dx = p.x - u.x, dy = p.y + 14 - u.y, d = hyp(dx, dy) || 1;
  u.fx = u.ax = dx / d; u.fy = u.ay = dy / d; u.basicCd = u.bint; u.sn++; u.sk = 'melee'; u.recall = null;
  cutShots(S, u, u.fx, u.fy, u.range, CUT.arc, false);
  ev(S, { t: 'snd', n: 'swing', ty: -1, x: u.x, y: u.y });
  return true;
}

// ----- one tick -----
function step(S, inputs) {
  MAP = S.map;
  S.t++;
  // A duel's countdown (when canShop lets the player shop anywhere) waits at READY while the player has the shop open,
  // up to 20 s a round, with the match clock stopped (v117: 1.5 s was too short to choose and buy anything).
  if (S.intro > 0) { const hu = inputs && inputs.human; if (S.mode === 'duel' && hu && hu.shop && S.intro <= 60 && (S.introHold || 0) < 1200) { S.introHold = (S.introHold || 0) + 1; S.end++; } else S.intro--; }
  const left = S.end - S.t;
  // the final stretch: not in Survival, a duel or on the hill, which have no goals
  if (!S.stretch && !S.mode && left <= 2 * 3600 && S.end >= 4 * 3600) { S.stretch = true; ev(S, { t: 'banner', s: rift(S) ? 'Final push!' : 'Final stretch!', d: rift(S) ? 'Super minions in every lane' : 'Goals are worth double', c: '#ffd23f', i: 'clock', big: 1 }); }
  // Survival is won only by beating every wave: out of time is a loss (v117; it counted as a win with any wave beaten)
  if (S.t >= S.end && !S.over) { const a = S.score[0], b = S.score[1]; S.over = rift(S) ? riftTieBreak(S) : S.mode === 'survival' ? { win: 1, why: 'time' } : { win: a > b ? 0 : b > a ? 1 : -1, why: 'time' }; }
  if (rift(S)) for (let i = 0; i < S.structs.length; i++) { const s = S.structs[i]; if (s.k === 'inhib' && s.dead && S.t >= s.back) { s.dead = false; s.hp = Math.round(s.mhp * RIFT.inhibHp); s.tgt = 0; ev(S, { t: 'rebuilt', id: s.id, team: s.team }); ev(S, { t: 'banner', s: 'Inhibitor rebuilt', d: (s.team === 0 ? 'Your ' : 'Their ') + structName(S, s), c: s.team === 0 ? '#8fd0ff' : '#ff8a8a', i: 'tower' }); } }
  if (S.over) return;
  if (S.mode) modeTick(S);
  if (S.t % MERCY.every === 0 && S.human && !S.mode && S.mercy !== false) mercy(S);
  if (inputs.human && inputs.human.ff && S.human && S.vote && S.vote.team === S.human.team && S.t - S.vote.t < 20 * 60) { S.over = { win: 1 - S.human.team, why: 'surrender' }; return; } // the player agreed to surrender
  waves(S); legendTick(S); if (rift(S)) mapEvents(S); camps(S); berries(S); pads(S);
  if (!rift(S) && S.t % CALL.every === 0) skCalls(S);
  if (rift(S) && S.t % CALL.every === 0) teamCalls(S);
  // On the Rift each side goes first every other tick, so neither always lands the first hit in an even trade
  // (Skirmish keeps one order: its replays are pinned by the golden master).
  const rev = rift(S) && S.t % 2 === 1, nm = S.mons.length, nu = S.units.length;
  for (let j = 0; j < (rev ? nm : S.mons.length); j++) { const u = S.mons[rev ? nm - 1 - j : j]; stepMon(S, u, u.ctl === 'human' ? inputs.human || idleInp() : aiInput(S, u)); }
  for (let j = 0; j < (rev ? nu : S.units.length); j++) { const u = S.units[rev ? nu - 1 - j : j]; if (u.dead) continue; if (u.k === 'min') stepMinion(S, u); else if (u.k === 'wild') stepWild(S, u); else if (isStruct(u)) stepTower(S, u); tickStatus(S, u); }
  stepProj(S); stepZones(S); stepOrbs(S); separate(S);
  for (let i = S.rocks.length - 1; i >= 0; i--) if (--S.rocks[i].t <= 0) S.rocks.splice(i, 1);
  if (S.fog && S.t % VISION.every === 0) updateVision(S);
  if (S.t % 300 === 0) S.units = S.units.filter(function (u) { return !u.dead || u.k === 'mon' || isStruct(u); });
}
// The Rift at the time cap: more structures destroyed, then more KOs, then more coins earned.
function riftTieBreak(S) {
  const earned = [0, 1].map(function (t) { return S.mons.reduce(function (n, m) { return n + (m.team === t ? m.earned : 0); }, 0); });
  const keys = [['structures', S.fell], ['KOs', S.kills], ['coins', earned]];
  for (let i = 0; i < keys.length; i++) { const v = keys[i][1]; if (v[0] !== v[1]) return { win: v[0] > v[1] ? 0 : 1, why: 'time', by: keys[i][0] }; }
  return { win: -1, why: 'time', by: '' };
}
function tickStatus(S, u) {
  if (u.flash > 0) u.flash--; if (u.ccImm > 0) u.ccImm--;
  if (u.shieldT > 0 && --u.shieldT === 0) u.shield = 0;
  if (u.haste > 0) u.haste--; if (u.power > 0) u.power--;
  if (anySt(u)) { const q = u.sts;
    const sa = ab(u), sh = sa && sa.e === 'shed' ? 2 : 1;
    if (S.t % 30 === 0 && !(sa && sa.e === 'magic')) [4, 5].forEach(function (k) { if (!(q[k] > 0)) return; const d = u.mhp * DOT[k]; u.hp -= d; u.lastHurt = S.t; if (u.k === 'mon') hitLog(S, u, 0, k === 4 ? 'Burn' : 'Poison', '', d); });
    if (u.hp <= 0) { u.hp = 1; }
    for (let k = 1; k <= NST; k++) if (q[k] > 0 && (q[k] -= sh) <= 0) { q[k] = 0; if (k === 2 || k === 3) u.ccImm = 120; } }
  if (u.pull) { moveUnit(S, u, u.pull.dx, u.pull.dy); if (--u.pull.t <= 0) u.pull = null; }
  if (u.rbT > S.t && S.t % 30 === 0) { const s = byId(S, u.rbBy); if (s) hurt(S, s, u, { flat: Math.round(RIFT.camp.burn + RIFT.camp.burnLv * s.lvl), kind: 'burn', mn: 'Red buff' }); } // the red buff's burn, twice a second
}
function moveUnit(S, u, dx, dy) { u.x += dx; u.y += dy; settle(S, u, dx, dy); }
// Puts a unit where it may stand: out of structures, solid props and walls (unless it is in the air), and on the map.
// (dx, dy) is the step it just took, if it took one.
function settle(S, u, dx, dy) {
  for (let i = 0; i < S.structs.length; i++) { const s = S.structs[i]; if (!s.dead && nearBox(u, s)) roundOff(u, s, dx, dy); }
  if (!u.air) { solidPush(u, dx, dy); if (S.rocks && S.rocks.length) rockPush(S, u); if (MAP.walls) wallPush(MAP.walls, u); }
  u.x = clamp(u.x, 30, MAP.W - 30); u.y = clamp(u.y, 46, MAP.H - 30);
}
// Keeps a unit out of the solid props: braziers, lanterns, the dens' standing stones (js/maps.js buildProps).
function solidPush(u, dx, dy) { const P = MAP.solid; if (P) for (let i = 0; i < P.length; i++) if (nearBox(u, P[i])) roundOff(u, P[i], dx, dy); }
function nearBox(u, s) { const m = s.r + u.r, ex = u.x - s.x, ey = u.y - s.y; return !(ex > m || ex < -m || ey > m || ey < -m); } // (roundOff's own first test)
// Out of one round obstacle, sliding round it. Pushed straight back the way it came (dead on its middle) a unit walking on
// would stay pinned, so whoever walks at the middle half of one slips to the side it is already on by SLIP of its step,
// and dead on by its id. (v122 set it half a unit to the side its id gave whichever way it was drifting: one that drifted
// the other way by less than that a step was put back every tick, and the Rift's top laner stood against its own base's
// lantern for up to a minute, Terrakion's charge ended at the den's standing stone, and a stick held a little off the
// straight stopped the player at a tower.)
const SLIP = 0.25;
function roundOff(u, s, dx, dy) {
  const m = s.r + u.r; let ex = u.x - s.x, ey = u.y - s.y; if (ex > m || ex < -m || ey > m || ey < -m) return;
  let d = hyp(ex, ey); if (d >= m) return; if (d < 0.01) { u.y += m; return; }
  const l = hyp(dx || 0, dy || 0);
  if (l > 0.01) { const px = dy / l, py = -dx / l, o = ex * px + ey * py; // how far to the side of its way the middle is
    if (ex * dx + ey * dy < 0 && Math.abs(o) < m * 0.5) { const k = (Math.abs(o) > 0.02 ? o > 0 : u.id & 1) ? SLIP * l : -SLIP * l; ex += px * k; ey += py * k; d = hyp(ex, ey) || 1; } }
  u.x = s.x + ex / d * m; u.y = s.y + ey / d * m;
}
// Keeps a unit out of the walls (js/maps.js buildWalls). A unit whose middle is inside one steps out through the nearest
// side of its cell that is open, or failing that goes to the nearest open cell. Otherwise it slides along the cells it
// overlaps: pushed out of the deepest overlap first, up to four times, so sliding is as quick whichever way it goes.
function cellOpen(W, x, y) { return x >= 0 && y >= 0 && x < W.cols && y < W.rows && !W.g[y * W.cols + x]; }
function wallPush(W, u) {
  const C = W.C, cols = W.cols, rows = W.rows; let cx = Math.floor(u.x / C), cy = Math.floor(u.y / C);
  if (cellOpen(W, cx, cy)) { wallSlide(W, u); return; }
  // inside one
  const fx = u.x - cx * C, fy = u.y - cy * C, sides = [[fx, -1, 0], [C - fx, 1, 0], [fy, 0, -1], [C - fy, 0, 1]].sort(function (a, b) { return a[0] - b[0]; });
  for (let i = 0; i < 4; i++) { const sd = sides[i]; if (sd[0] > C / 2 || !cellOpen(W, cx + sd[1], cy + sd[2])) continue; if (sd[1]) u.x = (cx + (sd[1] > 0 ? 1 : 0)) * C + sd[1] * (u.r + 0.5); else u.y = (cy + (sd[2] > 0 ? 1 : 0)) * C + sd[2] * (u.r + 0.5); wallSlide(W, u); return; }
  cx = clamp(cx, 0, cols - 1); cy = clamp(cy, 0, rows - 1);
  for (let r = 1; r < 12; r++) { let best = -1, bd = 1e9;
    for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) { if (!cellOpen(W, x, y)) continue; const d = hyp((x + 0.5) * C - u.x, (y + 0.5) * C - u.y); if (d < bd) { bd = d; best = y * cols + x; } }
    if (best >= 0) { u.x = (best % cols + 0.5) * C; u.y = ((best / cols) | 0) * C + C / 2; break; } }
}
function wallSlide(W, u) {
  const C = W.C;
  for (let k = 0; k < 4; k++) { let bd = u.r, bx = 0, by = 0; const x0 = Math.floor((u.x - u.r) / C), x1 = Math.floor((u.x + u.r) / C), y1 = Math.floor((u.y + u.r) / C);
    for (let y = Math.floor((u.y - u.r) / C); y <= y1; y++) for (let x = x0; x <= x1; x++) {
      if (cellOpen(W, x, y)) continue;
      const px = clamp(u.x, x * C, x * C + C), py = clamp(u.y, y * C, y * C + C), d = hyp(u.x - px, u.y - py);
      if (d < bd && d > 0.001) { bd = d; bx = px; by = py; } }
    if (bd >= u.r) return;
    u.x = bx + (u.x - bx) / bd * u.r; u.y = by + (u.y - by) / bd * u.r; }
}
// ----- paths through the jungle -----
// Whether a unit of radius r can walk straight from (x0, y0) to (x1, y1): points along the way, and to either side.
function walkable(W, x0, y0, x1, y1, r) {
  const dx = x1 - x0, dy = y1 - y0, l = hyp(dx, dy), n = Math.ceil(l / (W.C / 3)), nx = l ? -dy / l * r : 0, ny = l ? dx / l * r : 0;
  for (let i = 0; i <= n; i++) { const x = x0 + dx * i / n, y = y0 + dy * i / n; if (blockedAt(MAP, x, y) || blockedAt(MAP, x + nx, y + ny) || blockedAt(MAP, x - nx, y - ny)) return false; }
  return true;
}
// A* over the open cells, eight ways (no cutting a thicket's corner). Returns cell indices from just after the start to
// the goal, or null.
function findPath(W, a, b, shy) {
  const g = W.g, cols = W.cols, N = g.length, cost = new Float64Array(N).fill(Infinity), from = new Int32Array(N).fill(-1), shut = new Uint8Array(N), heap = [];
  const h = function (i) { const dx = Math.abs(i % cols - b % cols), dy = Math.abs(((i / cols) | 0) - ((b / cols) | 0)); return Math.max(dx, dy) + 0.414 * Math.min(dx, dy); };
  const push = function (i, f) { heap.push([f, i]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; const t = heap[p]; heap[p] = heap[k]; heap[k] = t; k = p; } };
  const pop = function () { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; const t = heap[m]; heap[m] = heap[k]; heap[k] = t; k = m; } } return top[1]; };
  cost[a] = 0; push(a, h(a));
  while (heap.length) {
    const i = pop(); if (i === b) break; if (shut[i]) continue; shut[i] = 1;
    const x = i % cols, y = (i / cols) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= cols || ny >= W.rows) continue;
      const j = ny * cols + nx; if (g[j] || (dx && dy && (g[y * cols + nx] || g[ny * cols + x]))) continue;
      const c = cost[i] + (dx && dy ? 1.414 : 1) + (shy && sees(shy, (nx + 0.5) * W.C, (ny + 0.5) * W.C) ? SHY.cost : 0); if (c < cost[j]) { cost[j] = c; from[j] = i; push(j, c + h(j)); } }
  }
  if (from[b] < 0 && a !== b) return null;
  const out = []; for (let i = b; i !== a; i = from[i]) out.push(i); return out.reverse();
}
// Where a CPU Pokémon heading for (x, y) should walk next: straight there when nothing is in the way, otherwise the
// furthest point of its path that it can see. Paths are kept and found again when the goal moves to another cell or
// every second and a half.
// shy (a CPU Pokémon, since v57; minions and wild Pokémon walk as before): it would rather not pass under an enemy tower
// or nexus on the way. A step under one costs SHY.cost more steps in the open, so it goes round when the way round is not
// much longer; a straight line that cuts through a tower's reach is not taken; and where it starts or ends in that
// reach, it goes as before.
const SHY = { pad: 40, cost: 3 };
function shyOf(S, u) { const out = []; for (let i = 0; i < S.structs.length; i++) { const s = S.structs[i]; if (!s.dead && s.team !== u.team && s.k !== 'inhib') out.push(s.x, s.y, towerRange(s) + SHY.pad); } return out; }
// Whether the straight line from (x0, y0) to (x1, y1) passes through one of those circles that neither end is in.
function cuts(D, x0, y0, x1, y1) {
  const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy;
  for (let i = 0; i < D.length; i += 3) { const cx = D[i], cy = D[i + 1], r2 = D[i + 2] * D[i + 2], ax = cx - x0, ay = cy - y0, bx = cx - x1, by = cy - y1;
    if (ax * ax + ay * ay < r2 || bx * bx + by * by < r2) continue;
    const k = l2 ? clamp((ax * dx + ay * dy) / l2, 0, 1) : 0, ex = ax - dx * k, ey = ay - dy * k; if (ex * ex + ey * ey < r2) return true; }
  return false;
}
function route(S, u, x, y, shy) {
  const W = MAP.walls, D = shy ? shyOf(S, u) : null, open = function (px, py) { return walkable(W, u.x, u.y, px, py, u.r) && !(D && D.length && cuts(D, u.x, u.y, px, py)); };
  if (open(x, y)) { u.way = null; return { x: x, y: y }; }
  const C = W.C, cell = function (px, py) { return clamp(Math.floor(py / C), 0, W.rows - 1) * W.cols + clamp(Math.floor(px / C), 0, W.cols - 1); };
  let goal = cell(x, y); if (W.g[goal]) { const p = { x: x, y: y, r: u.r, air: null }; wallPush(W, p); goal = cell(p.x, p.y); }
  let P = u.way;
  if (!P || P.goal !== goal || S.t > P.t + 90 || !P.cells.length || !P.shy !== !shy) { const c = findPath(W, cell(u.x, u.y), goal, D); P = u.way = { goal: goal, t: S.t, cells: c || [], shy: !!shy }; if (!c) return { x: x, y: y }; }
  const at = cell(u.x, u.y), k = P.cells.indexOf(at); if (k >= 0) P.cells.splice(0, k + 1);
  if (!P.cells.length) return { x: x, y: y };
  let best = P.cells[0];
  for (let i = Math.min(P.cells.length - 1, 8); i > 0; i--) { const c = P.cells[i]; if (open((c % W.cols + 0.5) * C, ((c / W.cols) | 0) * C + C / 2)) { best = c; break; } }
  return { x: (best % W.cols + 0.5) * C, y: ((best / W.cols) | 0) * C + C / 2 };
}
function inBase(u, team) { return hyp(u.x - MAP.bases[team].x, u.y - MAP.bases[team].y) < MAP.baseR; }
// How far a Pokémon walks in a tick at full stick.
function walkSpeed(S, u) { return u.spd * (u.haste > 0 ? 1.3 : 1) * (u.sts[1] > 0 ? 0.6 : 1) * (u.sts[6] > 0 ? 0.7 : 1) * abSpeed(S, u) * (u.rbT > S.t ? RIFT.camp.slow : 1) * (u.smSlow > S.t ? SMITE.slowK : 1) * Math.max(inBase(u, u.team) && S.mode !== 'duel' ? 1.4 : 1, u.hg > S.t ? HOMEGUARD.k : 1) * S.mk.spd; }
function stepMon(S, u, inp) {
  u.inp = inp;
  // The player's activity, for the trainer XP (js/progress.js matchXP, v115): u.act counts the seconds after the intro, and
  // of them those in which it had moved, used a move, recalled, shopped or picked an upgrade within the last 10 s, or was
  // knocked out. Since v117 also dealt damage (hurt), used its battle item or Smite: a player who stood and held ATTACK
  // to win a duel 3-0 was counted 22% active.
  if (u.act && S.intro <= 0) { if (inp.mx || inp.my || inp.cast >= 0 || inp.recall || inp.buy || inp.pick) u.inT = S.t; if (S.t % 60 === 0) { u.act[1]++; if (u.dead || S.t - u.inT < 600) u.act[0]++; } }
  if (inp.ping && rift(S)) ping(S, u, inp.ping.x, inp.ping.y);
  if (MAP.brush) u.brush = brushAt(MAP, u.x, u.y);
  if (S.t % 60 === 0 && S.intro <= 0) gainCoin(S, u, COIN_TICK);
  if (canShop(u, S)) { if (inp.buy) buyItem(S, u, inp.buy); if (inp.sell >= 0) sellItem(S, u, inp.sell); if (u.ai && S.t % 30 === 0) cpuShop(S, u); }
  for (let s = 0; s < 3; s++) if (u.cds[s] > 0) u.cds[s]--; // cooldowns keep running while knocked out, as in Unite and LoL
  if (u.smiteCd > 0) u.smiteCd--; if (u.biCd > 0) u.biCd--;
  if (u.dead) { if (S.t % 60 === 0 && u.lvl < MAXLV) gainXp(S, u, 1); if (--u.respawn <= 0) { u.dead = false; u.hp = u.mhp; clearSts(u); u.cutT = u.cutBT = 0; u.shield = 0; place(u, MAP.bases[u.team]); u.hg = S.t + HOMEGUARD.t; ev(S, { t: 'spawn', id: u.id }); } return; }
  if (S.shrines && S.shrines.length) for (let i = 0; i < S.shrines.length; i++) { const h = S.shrines[i]; if (h.team === u.team && S.t < h.until && hyp(u.x - h.x, u.y - h.y) < SHRINE.r) u.haste = Math.max(u.haste || 0, 30); } // a crab's shrine
  if (u.bb > S.t && S.t % RIFT.camp.cdEvery === 0) for (let s = 0; s < 2; s++) if (u.cds[s] > 0) u.cds[s]--; // the blue buff
  if (u.basicCd > 0) u.basicCd--;
  if (S.t % 40 === 0) gainXp(S, u, 1);
  if (u.ultOn && u.ult < 100 && S.t % 6 === 0) u.ult = Math.min(100, u.ult + 0.12 * S.mk.ult);
  if (inp.pick && u.pend.indexOf(inp.pick[0]) >= 0) pickUpgrade(S, u, inp.pick[0], inp.pick[1]);
  // the base heals your team and drives the other team out; not in a duel (v115), where a Pokémon one KO up could sit in
  // its base, out of reach, until time ran out
  const bases = S.mode !== 'duel';
  if (bases && inBase(u, u.team)) { if (u.hp < u.mhp) u.hp = Math.min(u.mhp, u.hp + u.mhp * BASE_HEAL); }
  else if (bases && inBase(u, 1 - u.team) && S.t % 10 === 0) { u.hp -= u.mhp * 0.03; u.lastHurt = S.t; hitLog(S, u, 0, 'Enemy base', '', u.mhp * 0.03); if (u.hp <= 0) kill(S, u, null); if (u.dead) return; }
  if (S.t - u.lastHurt > 300 && u.hp < u.mhp) u.hp = Math.min(u.mhp, u.hp + u.mhp * 0.00018);
  if (S.t % 60 === 0 && u.hp < u.mhp) { const lf = itemB(u, 'left'); if (lf) u.hp = Math.min(u.mhp, u.hp + u.mhp * lf * healK(S, u));
    const ra = ab(u); if (ra && ra.e === 'regen' && (!ra.idle || S.t - u.lastHurt > ra.idle)) u.hp = Math.min(u.mhp, u.hp + u.mhp * ra.k * healK(S, u)); } // Leftovers
  if (S.intro > 0) return;
  if (inp.item) useItem(S, u, inp); // a battle item works mid-move and, for Full Heal, while stunned
  // moves in progress
  if (u.cast) { if (stunned(u)) { const C = u.cast; u.cast = null; if (C.s === 2) u.ult = 100; else u.cds[C.s] = 0; } else if (--u.cast.t <= 0) { const C = u.cast; u.cast = null; fire(S, u, C); } u.moving = false; }
  if (u.flurry) { const F = u.flurry; if (F.t % F.gap === 0) { swing(S, u, F.mv, F.ax, F.ay, F.mv.q.range, F.mv.q.arc, F.mv.ult ? 0.38 : 0.5); u.sn++; } F.t++; if (F.t >= F.n * F.gap) u.flurry = null; u.moving = false; }
  if (u.dash) { const D = u.dash; moveUnit(S, u, D.dx, D.dy); u.moving = true; if (D.mv) enemiesIn(S, u, u.x, u.y, u.r + 6).forEach(function (w) { if (!D.hit[w.id]) { D.hit[w.id] = 1; hurt(S, u, w, hitOpts(u, D.mv)); ev(S, { t: 'burst', ty: D.mv.t, x: w.x, y: w.y, n: 10, mn: D.mv.n, fl: D.dx < 0 ? 1 : 0 }); ev(S, { t: 'snd', n: 'heavy', ty: D.mv.t, mn: D.mv.n, x: w.x, y: w.y }); } });
    if (D.mv && !u.dead && S.proj.length) cutShots(S, u, 0, 0, u.r + 6 + hyp(D.dx, D.dy), 0, true); // a charge cuts the shots it runs through (v118)
    if (--D.t <= 0) u.dash = null; return; }
  if (u.beam) { const B = u.beam; if (B.t % B.every === 0) enemiesIn(S, u, u.x, u.y, B.len).forEach(function (w) { const px = w.x - u.x, py = w.y - u.y, along = px * B.ax + py * B.ay; if (along < 0 || along > B.len) return; if (Math.abs(px * B.ay - py * B.ax) < B.w + w.r) hurt(S, u, w, hitOpts(u, B.mv, 0.24)); }); if (--B.t <= 0) u.beam = null; u.moving = false; return; }
  if (u.air) { const A = u.air; A.t++; const k = A.t / A.T, e = A.k === 'leap' ? k : A.k === 'pad' ? k * k * (3 - 2 * k) : k < 0.25 ? 0 : k > 0.8 ? 1 : (k - 0.25) / 0.55; u.x = A.sx + (A.tx - A.sx) * e; u.y = A.sy + (A.ty - A.sy) * e; u.moving = true;
    if (A.t >= A.T && !A.mv) { u.air = null; moveUnit(S, u, 0, 0); ev(S, { t: 'land', id: u.id, x: u.x, y: u.y }); return; } // off a launch pad
    if (A.t >= A.T) { u.air = null; moveUnit(S, u, 0, 0); enemiesIn(S, u, u.x, u.y, A.r).forEach(function (w) { hurt(S, u, w, hitOpts(u, A.mv)); }); ev(S, { t: 'nova', x: u.x, y: u.y, r: A.r, ty: A.mv.t, ult: !!A.mv.ult, mn: A.mv.n }); ev(S, { t: 'snd', n: 'boom', ty: A.mv.t, mn: A.mv.n, x: u.x, y: u.y }); } return; }
  if (u.cast || u.flurry) return;
  if (stunned(u)) { u.moving = false; return; }
  if (inp.smite && u.pet) smite(S, u, byId(S, inp.smite)); // instant, between anything else
  // casting
  if (inp.cast >= 0 && startCast(S, u, inp.cast, inp.aim)) { u.moving = false; return; }
  // walking
  const mx = inp.mx, my = inp.my, ml = hyp(mx, my);
  u.moving = ml > 0.08;
  if (u.moving) { // a half-pushed stick walks at half speed
    const sp = walkSpeed(S, u) * Math.min(1, ml);
    u.fx = mx / ml; u.fy = my / ml; moveUnit(S, u, u.fx * sp, u.fy * sp); u.recall = null;
  }
  // recall: three seconds standing still, then home
  if (inp.recall && !u.recall && !u.moving && !inBase(u, u.team)) { u.recall = { t: 0 }; u.scoring = null; ev(S, { t: 'snd', n: 'swap', x: u.x, y: u.y }); }
  if (u.recall) { if (u.moving) u.recall = null; else if (++u.recall.t >= 180) { u.recall = null; place(u, MAP.bases[u.team]); u.hg = S.t + HOMEGUARD.t; ev(S, { t: 'recalled', id: u.id }); } }
  // basic attack
  if (inp.basic) basicAttack(S, u, inp.target ? byId(S, inp.target) : null, inp.only);
  // scoring: stand in the enemy's front goal ring with energy
  const f = rift(S) ? null : frontOf(S, 1 - u.team);
  if (f && u.energy > 0 && dist(u, f) < MAP.zoneR + 10) {
    if (!u.scoring) u.scoring = { t: 0, f: f.id };
    if (++u.scoring.t >= scoreNeed(S, u)) score(S, u, f);
  } else u.scoring = null;
}
function score(S, u, f) {
  const bon = goalBounty(S, u.team), en = u.energy, pts = en * (S.stretch ? 2 : 1) + bon;
  if (bon) { S.gb[u.team] = S.t + 40 * 60; txt(S, f.x, f.y - 120, 'Bounty +' + bon, '#ffd23f', true); }
  S.score[u.team] += pts; u.scored += pts; u.energy = 0; u.scoring = null; gainCoin(S, u, pts * 6, true);
  ev(S, { t: 'score', id: u.id, pts: pts, bon: bon, x: f.x, y: f.y, team: u.team });
  hurt(S, u, f, { flat: en * 40, kind: 'score' });
  if (u.ultOn) u.ult = Math.min(100, u.ult + (4 + pts * 0.4) * S.mk.ult);
  gainXp(S, u, 10 + pts * 2);
}

// ----- minions -----
// The Rift's bosses. Snorlax: for 90 s the team deals 15% more damage, and its minions deal half as much again to structures
// and take 30% less. The dragon: a lasting stack of 5% more damage for the team, up to four.
function riftBoss(S, u, by, W) {
  const bk = u.camp !== undefined ? S.camps[u.camp].c.boss : '', drg = bk === 'dragon', lg = bk === 'legend', xk = Math.min(2, 1 + 0.25 * Math.max(0, levelLag(S, by.team)));
  if (S.lastBoss) S.lastBoss[by.team] = S.t;
  if (lg) S.legend[by.team] = S.t + LEGENDARY.t; else if (drg) S.stacks[by.team] = Math.min(RIFT.dragonMax, S.stacks[by.team] + 1); else S.buff[by.team] = S.t + RIFT.buffT;
  S.mons.forEach(function (m) { if (m.team === by.team) { gainXp(S, m, W.xp * xk); gainCoin(S, m, lg ? LEGENDARY.coin : drg ? RIFT.coin.dragon : RIFT.coin.boss, true); } });
  if (lg) { const you = by.team === 0; S.feed.push({ t: S.t, a: by.M.name, at: by.team, b: u.M.name, bt: 2, boss: true });
    ev(S, { t: 'banner', s: you ? 'Rayquaza defeated!' : 'Red beat Rayquaza', d: (you ? 'Your' : 'Its') + ' minions are tougher and ' + (you ? 'your' : 'its') + ' Pokémon break structures faster for ' + LEGENDARY.t / 60 + ' s', c: you ? '#7cffb0' : '#ff8a8a', i: 'crown', big: 1 });
    ev(S, { t: 'legend', team: by.team }); return; }
  S.feed.push({ t: S.t, a: by.M.name, at: by.team, b: u.M.name, bt: 2, boss: true });
  const you = by.team === 0;
  ev(S, { t: 'banner', s: you ? u.M.name + ' defeated!' : 'Red beat ' + u.M.name, d: drg ? Math.round(RIFT.dragonK * 100 * S.stacks[by.team]) + '% more damage from now on' : (you ? 'You hit' : 'It hits') + ' harder and ' + (you ? 'your' : 'its') + ' minions push for ' + RIFT.buffT / 60 + ' s', c: you ? '#ffd23f' : '#ff8a8a', i: 'crown', big: 1 });
  ev(S, { t: 'buff', team: by.team, drg: drg });
}
function skLegend(S, u, by, W) {
  const bon = bossBounty(S, by.team), xk = Math.min(2, 1 + 0.25 * Math.max(0, levelLag(S, by.team))), you = by.team === 0;
  S.mons.forEach(function (m) { if (m.team === by.team) { gainXp(S, m, W.xp * xk); gainEn(S, m, W.en + bon, true); gainCoin(S, m, W.coin, true); } });
  S.feed.push({ t: S.t, a: by.M.name, at: by.team, b: u.M.name, bt: 2, boss: true });
  const hp = Math.round(W.ramHp + W.ramHpm * minute(S)), r = mkUnit({ k: 'min', team: by.team, M: u.M, ty: u.M.ty, r: 26, big: true, ram: true, x: u.x, y: u.y, ln: 0, mhp: hp, atk: 60, spa: 60, def: 120, sdf: 120, spd: W.ramSpd, off: 0 });
  r.hp = hp; S.units.push(r);
  const t = ramTarget(S, r); ev(S, { t: 'banner', s: you ? 'Terrakion defeated!' : 'Red beat Terrakion', d: (bon ? 'Bounty +' + bon + '◆ each. ' : '') + 'It charges at ' + (you ? 'their ' : 'your ') + (t ? structName(S, t) : 'base'), c: you ? '#7cffb0' : '#ff8a8a', i: 'crown', big: 1 });
  ev(S, { t: 'legend', team: by.team });
}
// Terrakion's charge: straight for the enemy's front structure, paying no mind to anything that hits it on the way.
function ramTarget(S, u) { let b = null, bd = 1e9; S.structs.forEach(function (s) { if (s.dead || s.team === u.team || !exposed(S, s)) return; const d = dist(u, s); if (d < bd) { bd = d; b = s; } }); return b; }
function stepRam(S, u) {
  const t = ramTarget(S, u); if (!t) { u.dead = true; ev(S, { t: 'die', id: u.id, x: u.x, y: u.y, big: true }); return; }
  const d = dist(u, t) - t.r - u.r;
  if (d > 8) { const w = MAP.walls ? route(S, u, t.x, t.y) : t, dx = w.x - u.x, dy = w.y - u.y, l = hyp(dx, dy) || 1; moveUnit(S, u, dx / l * u.spd, dy / l * u.spd); u.fx = dx / l; u.fy = dy / l; u.moving = true; return; }
  const n = hurt(S, u, t, { flat: Math.round(t.mhp * LEGEND_SK.ram), kind: 'ram', mn: 'Sacred Sword' });
  ev(S, { t: 'ram', x: t.x, y: t.y, team: u.team, n: n }); ev(S, { t: 'snd', n: 'boom', x: t.x, y: t.y }); ev(S, { t: 'jolt', n: 6 });
  ev(S, { t: 'banner', s: 'Terrakion struck!', d: n + ' damage to ' + (u.team === 0 ? 'their ' : 'your ') + structName(S, t), c: u.team === 0 ? '#7cffb0' : '#ff8a8a', i: 'tower' });
  u.dead = true; ev(S, { t: 'die', id: u.id, x: u.x, y: u.y, big: true });
}
// Skirmish's CPUs go for Terrakion together while it is up: those with health to spare, when two or more of them can.
function skCalls(S) {
  const cp = S.camps.find(function (c) { return c.c.boss === 'legend'; }); if (!cp) return;
  [0, 1].forEach(function (team) {
    const mine = S.mons.filter(function (m) { return m.team === team && m.ai; }), fit = mine.filter(function (m) { return !m.dead && m.hp > m.mhp * 0.55; });
    mine.forEach(function (m) { const go = cp.alive > 0 && fit.length >= 2 && fit.indexOf(m) >= 0;
      if (go) m.ai.call = { k: 'boss', camp: cp.i }; else if (m.ai.call && m.ai.call.k === 'boss') m.ai.call = null; });
  });
}
// ----- berries and launch pads (v47) -----
// A berry bush: walk over it hurt and the berry heals heal of your max HP; a new one grows again seconds later. The first
// ripen a minute in.
const BERRY = { heal: 0.15, again: 75 * 60, first: 60 * 60, r: 34 };
function berries(S) {
  for (let i = 0; i < S.berries.length; i++) { const b = S.berries[i]; if (S.t < b.at) continue;
    for (let j = 0; j < S.mons.length; j++) { const m = S.mons[j]; if (m.dead || m.air || m.hp >= m.mhp * 0.98 || hyp(m.x - b.x, m.y - b.y) > BERRY.r + m.r) continue;
      heal(S, m, m.mhp * BERRY.heal); b.at = S.t + BERRY.again; ev(S, { t: 'berry', id: m.id, x: b.x, y: b.y }); break; } }
}
function ripeBerry(S, u, r) { let b = null, bd = r; if (!S.berries) return null; for (let i = 0; i < S.berries.length; i++) { const o = S.berries[i]; if (S.t < o.at) continue; const d = hyp(o.x - u.x, o.y - u.y); if (d < bd) { bd = d; b = o; } } return b; }
// A launch pad near each base: step on your team's heading its way and you are thrown to its landing spot, out of reach in
// the air for T ticks. Not again for `again` ticks after landing.
const PAD = { r: 30, T: 54, again: 180, dot: 0.3 };
function pads(S) {
  const P = MAP.pads; if (!P || !P.length) return;
  for (let j = 0; j < S.mons.length; j++) { const u = S.mons[j];
    if (u.dead || !u.moving || u.air || u.dash || u.cast || u.beam || u.flurry || u.scoring || stunned(u) || u.padT > S.t) continue;
    for (let i = 0; i < P.length; i++) { const p = P[i]; if (p.team !== u.team || hyp(u.x - p.x, u.y - p.y) > PAD.r + u.r * 0.5) continue;
      const dx = p.tx - p.x, dy = p.ty - p.y, d = hyp(dx, dy) || 1; if ((u.fx * dx + u.fy * dy) / d < PAD.dot) continue; // only heading its way
      u.air = { mv: null, k: 'pad', t: 0, T: PAD.T, sx: u.x, sy: u.y, tx: p.tx, ty: p.ty, r: 0 }; u.recall = null; u.padT = S.t + PAD.T + PAD.again;
      ev(S, { t: 'pad', id: u.id, x: p.x, y: p.y, tx: p.tx, ty: p.ty, team: u.team }); break; } }
}
// For a CPU on its way somewhere far: the pad to take, if one of its team's is near and lands it much closer.
function padFor(S, u, x, y) {
  const P = MAP.pads; if (!P || !P.length || u.padT > S.t) return null; const far = hyp(x - u.x, y - u.y); if (far < 900) return null;
  const D = u.ai ? u.ai.D : null;
  for (let i = 0; i < P.length; i++) { const p = P[i]; if (p.team !== u.team) continue; const dp = hyp(p.x - u.x, p.y - u.y);
    if (dp < 450 && hyp(x - p.tx, y - p.ty) + dp < far - 500 && !(D && D.padSafe && rift(S) && crowded(S, u.team, p.tx, p.ty, u))) return p; } // the Rift's rule (v68)
  return null;
}
// A spot where the enemies in sight within 700 are two or more and more than u's side would be there (u and its
// teammates within 700): not to be jumped to, ganked at or walked to alone (v67).
function crowded(S, team, x, y, u) {
  let e = 0, a = u ? 1 : 0;
  for (let i = 0; i < S.mons.length; i++) { const m = S.mons[i]; if (m.dead || m === u || hyp(m.x - x, m.y - y) >= 700) continue; if (m.team === team) a++; else if (!hidden(S, team, m)) e++; }
  return e >= 2 && e > a;
}
// Is a team so far behind that it should give up?
function hopeless(S, team) {
  const o = 1 - team;
  if (rift(S)) return minute(S) >= MERCY.min && S.fell[o] - S.fell[team] >= MERCY.fell;
  return S.t >= S.end * MERCY.at && S.score[o] >= MERCY.k * S.score[team] && S.score[o] - S.score[team] >= MERCY.pts;
}
function mercy(S) {
  [0, 1].forEach(function (team) {
    if (S.over || !hopeless(S, team)) return;
    const you = S.human && S.human.team === team;
    if (!you) { S.over = { win: 1 - team, why: 'mercy' }; ev(S, { t: 'banner', s: (team === 1 ? 'Red' : 'Blue') + ' surrendered', c: '#ffd23f', i: 'flag', big: 1 }); return; }
    if (!S.vote || S.t - S.vote.t >= MERCY.again) { S.vote = { team: team, t: S.t }; ev(S, { t: 'vote', team: team }); }
  });
}
// ----- modes (v48) -----
function modeStart(S) {
  const K = MODES[S.mode];
  S.respK *= K.resp; if (K.xpK) S.xpK = K.xpK;
  S.mons.forEach(function (u) { while (u.lvl < (K.lvl || 1)) { u.xp = XP_AT[u.lvl + 1]; levelUp(S, u); } u.hp = u.mhp; if (K.coin) u.coin = K.coin; });
  if (S.mode === 'survival') { S.nextWave = 1e12; S.hw = 0; S.hpaid = 0; S.hwAt = K.first; S.hleft = 0; S.hclear = true; S.hk = S.dif[1].wave || 1; }
  if (S.mode === 'duel') { S.nextWave = 1e12; S.round = 1; S.roundAt = 0; S.mons.forEach(function (u) { duelSpot(S, u); }); }
  if (S.mode === 'hill') S.hill = { x: MAP.W / 2, y: MAP.LY, r: K.r, own: -1, n: [0, 0] }; // in the middle of the field (v118; it was on Skirmish's bridge, at 1800, 490)
  S.ev.length = 0; // the head start, quietly
}
function modeTick(S) {
  if (S.mode === 'survival') horde(S);
  else if (S.mode === 'duel') duelTick(S);
  else if (S.mode === 'hill') { hillTick(S); if (S.t % CALL.every === 0) hillCalls(S); }
}
// Survival: a wave of wild Pokémon marches from the far end like minions (as the red team's, so your towers and Pokémon
// fight them as usual). Each wave is bigger and tougher than the last, more so with a bigger team or on Hard.
function horde(S) {
  const K = MODES.survival; let left = 0;
  for (let i = 0; i < S.units.length; i++) { const w = S.units[i]; if (w.horde && !w.dead) left++; }
  S.hleft = left;
  if (!left && !S.hclear) { S.hclear = true; S.score[0] = S.hw;
    // every wave not yet paid for: one the next overran (it comes 50 s after the last began, whatever happens) was beaten
    // with it, and until v122 its reward was lost (most often the wave 5 boss's)
    for (let w = S.hpaid === undefined ? S.hw : S.hpaid + 1; w <= S.hw; w++) S.mons.forEach(function (m) { if (m.team === 0) { gainXp(S, m, 100 + 30 * w); gainCoin(S, m, 50 + 10 * w, true); } });
    S.hpaid = S.hw;
    if (S.hw >= K.waves) { ev(S, { t: 'banner', s: 'All ' + K.waves + ' waves beaten!', c: '#ffd23f', i: 'crown', big: 1 }); S.over = { win: 0, why: 'waves' }; return; }
    ev(S, { t: 'banner', s: 'Wave ' + S.hw + ' beaten!', d: 'The next comes in ' + K.gap / 60 + ' s', c: '#8fd0ff', i: 'star' }); S.hwAt = Math.min(S.hwAt, S.t + K.gap); }
  if (S.t < S.hwAt || S.hw >= K.waves) return;
  const n = ++S.hw, tier = Math.min(2, Math.floor((n - 1) / 3)), nb = S.mons.filter(function (m) { return m.team === 0; }).length, L = MAP.lanes[0];
  const tk = 0.45 + 0.55 * nb / 3, count = Math.round((3 + n) * (0.3 + 0.7 * nb / 3)), boss = HORDE.boss[n], k = S.hk, hk = k * K.hp * tk, ak = k * K.atk;
  // late: waves 7-9 are K.late times as tough, and every wave more so with a bigger team (K.size); kb: the same for the
  // bosses, and the last is as tough as the difficulty's `last` (DIFF) says, where it names one (v117: MODES.survival)
  const late = (n > 6 && n < K.waves ? K.late : 1) * (1 + K.size * (nb - 2)), kb = (n === K.waves && S.dif[1].last ? S.dif[1].last / k : 1) * (1 + K.size * (nb - 2));
  S.hclear = false; S.hwAt = S.t + K.maxGap;
  const add = function (dex, i, kind) {
    const M = BYDEX[dex], big = kind === 'boss', ranged = kind === 'ranged', at = lanePoint(L, L.len - 240 - Math.floor(i / 2) * 44 - (ranged ? 50 : 0), big ? 0 : i % 2 ? -40 : 40);
    const hp = Math.round((big ? (n === 10 ? 7000 : 4000) * (0.4 + nb / 5) / tk : ranged ? 200 + 65 * n : 300 + 100 * n) * hk * (big ? kb : late)), atk = Math.round(((big ? 90 : 30) + (big ? 8 : 10) * n) * ak * (big ? kb : late));
    const u = mkUnit({ k: 'min', team: 1, horde: true, hb: big, M: M, ty: M.ty, r: big ? 26 : ranged ? 14 : 16, ranged: ranged, big: big, x: at.x, y: at.y, ln: 0,
      mhp: hp, atk: atk, spa: atk, def: (big ? 90 : 50) + 7 * n, sdf: (big ? 90 : 50) + 7 * n, spd: big ? 1.6 : 1.9, pw: big ? 80 : 0, off: big ? 0 : (i % 2 ? -1 : 1) * (12 + (i % 4) * 10) });
    u.hp = u.mhp; S.units.push(u);
  };
  for (let i = 0; i < count; i++) { const r = i % 3 === 2, pool = r ? null : HORDE.melee[tier]; add(r ? HORDE.ranged[tier] : pool[i % pool.length], i, r ? 'ranged' : 'melee'); }
  if (boss) add(boss, count, 'boss');
  ev(S, { t: 'banner', s: 'Wave ' + n + ' of ' + K.waves, d: boss ? BYDEX[boss].name + ' leads it!' : '', c: boss ? '#ff8a8a' : '#ffd23f', i: 'swords', big: boss ? 1 : 0 }); ev(S, { t: 'wave', n: n, boss: !!boss });
}
// Duel: each round starts with both Pokémon on their spots either side of the middle, at full health.
function duelSpot(S, u) { u.x = MAP.W / 2 + (u.team ? 1 : -1) * MODES.duel.gap; u.y = MAP.LY || MAP.H / 2; u.fx = u.team ? -1 : 1; u.fy = 0; }
function duelTick(S) {
  if (!S.roundAt || S.t < S.roundAt) return;
  S.roundAt = 0; S.round++; S.proj.length = 0; S.zones.length = 0; if (S.rocks) S.rocks.length = 0; // a clean field
  S.mons.forEach(function (u) { u.dead = false; u.respawn = 0; u.hp = u.mhp; clearSts(u); u.cutT = u.cutBT = 0; u.shield = 0; u.cast = u.dash = u.beam = u.flurry = u.air = u.scoring = u.recall = null; u.cds = [0, 0, 0]; duelSpot(S, u); ev(S, { t: 'spawn', id: u.id }); });
  S.intro = 90; S.introHold = 0; ev(S, { t: 'banner', s: 'Round ' + S.round, d: S.score[0] + ' – ' + S.score[1], c: '#ffd23f', i: 'swords' });
}
// A KO in a duel: a point to the other side, and the match or the next round.
function duelKO(S, u) {
  if (S.over) return; // a shot still in flight after the deciding KO changes nothing
  const w = 1 - u.team; S.score[w]++; S.kills[w]++;
  if (S.score[w] >= MODES.duel.kos) { S.over = { win: w, why: 'kos' }; return; }
  S.roundAt = S.t + MODES.duel.round; u.respawn = MODES.duel.round + 30;
}
// King of the hill: who is on the ring, once a second.
function hillTick(S) {
  if (S.t % 60 !== 0 || S.intro > 0) return; const h = S.hill, n = [0, 0];
  S.mons.forEach(function (m) { if (!m.dead && !m.air && m.team < 2 && hyp(m.x - h.x, m.y - h.y) < h.r + m.r * 0.5) n[m.team]++; });
  const own = n[0] && !n[1] ? 0 : n[1] && !n[0] ? 1 : n[0] ? 2 : -1; // 2: both teams on it
  if (own !== h.own && own >= 0) ev(S, { t: 'hill', own: own });
  if (own !== h.own && own < 2 && own >= 0) ev(S, { t: 'banner', s: own === 0 ? 'Your team holds the hill' : 'Red team holds the hill', c: own === 0 ? '#8fd0ff' : '#ff8a8a', i: 'flag' });
  h.own = own; h.n = n;
  if (own === 0 || own === 1) { S.score[own]++; if (S.score[own] >= MODES.hill.win && !S.over) S.over = { win: own, why: 'hill' }; }
}
// Every CPU makes for the hill (they fight whoever they meet on the way, as ever). Until v61 only those above 45% health
// were called, and one hurt on the ring wandered off it.
// How a CPU plays by the ring (v61, aiInput0). Within `hold` of its middle it goes home only below `back` of its health
// (the reasons to leave a fight early, such as losing health fast or two enemies in sight, don't count there: a walk home
// and back takes 20 s or more, and a Pokémon on the ring stops the other team scoring); a fight it takes there it fights
// from the ring, without chasing off it; and an enemy on the ring comes first (worth `first` in the choice of whom to
// hit). Played against teams without these rules, teams with them won 59% of 200 matches and stood on the ring 53% of
// the time against 40%. Two further ideas lost and were left out: taking every fight by the ring and staying down to
// 15% (4 wins in 40: it feeds knock-outs), and turning round at 80% health on the way home (no gain).
const HILLCPU = { hold: 420, back: 0.28, first: 200 };
function hillCalls(S) {
  const h = S.hill;
  S.mons.forEach(function (m) { if (!m.ai) return; if (!m.dead) m.ai.call = { k: 'go', x: h.x + ((m.id * 37) % 120 - 60), y: h.y + ((m.id * 53) % 100 - 50), hill: true }; else if (m.ai.call && m.ai.call.hill) m.ai.call = null; });
}
function waves(S) {
  if (S.t < S.nextWave) return;
  S.nextWave += WAVE_EVERY; S.wave++;
  const m = minute(S);
  if (rift(S)) { riftWaves(S, m); return; }
  [0, 1].forEach(function (team) {
    const core = S.structs.find(function (s) { return s.team === team && s.k === 'core'; }); if (!core || core.dead) return;
    // A fallen structure's big minions join the next three waves (one per structure down), then one fewer for good.
    const down = S.structs.filter(function (s) { return s.team !== team && s.dead; }).length, big = S.breach[team] > 0 ? down : Math.max(0, down - 1);
    if (S.breach[team] > 0) S.breach[team]--;
    for (let i = 0; i < 4 + big; i++) {
      const ranged = i === 2 || i === 3, huge = i >= 4, dex = MINION[team][huge ? 2 : ranged ? 1 : 0], dir = team ? -1 : 1;
      const L = MAP.lanes[core.ln], at = lanePoint(L, core.s + dir * (70 + (ranged ? 0 : 40) + (huge ? 40 : 0) + (i % 2) * 18), i % 2 ? -28 : 28);
      const u = mkUnit({ k: 'min', team: team, M: BYDEX[dex], ty: BYDEX[dex].ty, r: huge ? 17 : 13, ranged: ranged, big: huge, x: at.x, y: at.y, ln: core.ln,
        mhp: Math.round(huge ? 700 + 60 * m : (ranged ? 150 : 210) + (ranged ? 16 : 22) * m), atk: (huge ? 40 : 22) + 3 * m, spa: 22 + 3 * m, def: (huge ? 80 : 50) + 6 * m, sdf: (huge ? 80 : 50) + 6 * m, spd: 1.85, off: (i % 2 ? -1 : 1) * (10 + i * 6) });
      u.hp = u.mhp; S.units.push(u);
    }
  });
}
// One wave in each lane from each nexus: two melee and two ranged minions, a big one every few waves, and a super minion
// where the enemy's inhibitor in that lane is down, or everywhere in the final push.
function riftWaves(S, m) {
  [0, 1].forEach(function (team) {
    const core = S.structs.find(function (s) { return s.team === team && s.k === 'core'; }); if (!core || core.dead) return;
    MAP.lanes.forEach(function (L, ln) {
      const sup = S.stretch || S.structs.some(function (s) { return s.team !== team && s.k === 'inhib' && s.ln === ln && s.dead; }), big = S.wave % RIFT.bigEvery === 0;
      const kinds = ['m', 'm', 'r', 'r'].concat(big ? ['b'] : [], sup ? ['s'] : []), dir = team ? -1 : 1, s0 = team ? L.len : 0;
      kinds.forEach(function (k, i) {
        const ranged = k === 'r', huge = k === 'b' || k === 's', sp = k === 's', dex = MINION[team][huge ? 2 : ranged ? 1 : 0];
        const at = lanePoint(L, s0 + dir * (40 + (ranged ? 0 : 40) + (huge ? 40 : 0) + (i % 2) * 18), i % 2 ? -28 : 28);
        const u = mkUnit({ k: 'min', team: team, M: BYDEX[dex], ty: BYDEX[dex].ty, r: sp ? 20 : huge ? 17 : 13, ranged: ranged, big: huge, sup: sp, x: at.x, y: at.y, ln: ln,
          mhp: Math.round(sp ? 1400 + 90 * m : huge ? 700 + 60 * m : (ranged ? 150 : 210) + (ranged ? 16 : 22) * m), atk: (sp ? 70 : huge ? 40 : 22) + 3 * m, spa: 22 + 3 * m,
          def: (sp ? 110 : huge ? 80 : 50) + 6 * m, sdf: (sp ? 110 : huge ? 80 : 50) + 6 * m, spd: sp ? 2.1 : 1.85, off: (i % 2 ? -1 : 1) * (10 + i * 6) });
        u.hp = u.mhp; S.units.push(u);
      });
    });
  });
}
function stepMinion(S, u) {
  if (u.ram) { stepRam(S, u); return; }
  if (u.cd > 0) u.cd--;
  if (stunned(u)) { u.moving = false; return; }
  const range = u.ranged ? 210 : 44, dir = u.team ? -1 : 1;
  // on a map with a jungle a minion keeps to its lane: nothing more than MIN_LEASH off it is worth chasing
  const L = MAP.lanes[u.ln], leash = !!MAP.walls;
  let t = u.tgt ? byId(S, u.tgt) : null;
  if (t && (t.dead || !targetable(t) || S.t > u.tgtT || dist(u, t) > 360 || isStruct(t) && !exposed(S, t) || leash && !isStruct(t) && laneDist(L, t.x, t.y) > MIN_LEASH + 40 || t.k === 'mon' && hidden(S, u.team, t, u))) { t = null; u.tgt = 0; }
  if (!t && S.t % 8 === u.id % 8) { // minions before Pokémon, then the front structure
    let best = null, bd = 1e9;
    for (let i = 0; i < S.units.length; i++) { const w = S.units[i]; if (w.dead || w.team === u.team || w.team === 2 || !targetable(w)) continue; const isS = isStruct(w); if (isS && !exposed(S, w)) continue; const d = dist(u, w) - w.r; if (d > 260) continue; if (leash && !isS && !(laneDist(L, w.x, w.y) < MIN_LEASH)) continue; if (w.k === 'mon' && hidden(S, u.team, w, u)) continue; const sc = d + (w.k === 'mon' ? 160 : isS ? 60 : 0); if (sc < bd) { bd = sc; best = w; } }
    if (best) { t = best; u.tgt = best.id; u.tgtT = S.t + 600; }
  }
  if (t) {
    const d = dist(u, t) - t.r;
    if (d > range) { const w = MAP.walls ? route(S, u, t.x, t.y) : t, dx = w.x - u.x, dy = w.y - u.y, l = hyp(dx, dy) || 1; moveUnit(S, u, dx / l * u.spd, dy / l * u.spd); u.fx = dx / l; u.fy = dy / l; u.moving = true; } // around the thickets
    else { u.moving = false; const l = dist(u, t) || 1; u.fx = (t.x - u.x) / l; u.fy = (t.y - u.y) / l;
      if (u.cd <= 0) { u.cd = u.ranged ? 75 : u.big ? 70 : 62; u.sn++; u.sk = u.ranged ? 'shot' : 'melee';
        if (u.ranged) shoot(S, { x: u.x, y: u.y - 12, vx: u.fx * 8, vy: u.fy * 8, r: 5, life: 60, src: u, team: u.team, basic: true, home: t.id, pow: 34, ty: u.ty[0], minion: true });
        else hurt(S, u, t, { t: -1, sp: false, pow: u.pw || (u.big ? 60 : 34), kind: 'minion' }); } }
    return;
  }
  // march down the lane: along it toward the enemy base, steering back to its own place across it (off)
  const P = laneProject(L, u.x, u.y);
  if (L.segs.length > 1 || rift(S)) { if (dir > 0 ? P.s > L.len - 4 : P.s < 4) { u.moving = false; return; } } // at the end of the lane, in front of the enemy nexus: wait there
  if (MAP.walls && hyp(u.x - P.px, u.y - P.py) > 90) { // pushed or drawn off the lane: back to it the way it came, around the thickets
    const a = lanePoint(L, clamp(P.s + dir * 60, 0, L.len), u.off), w = route(S, u, a.x, a.y), dx = w.x - u.x, dy = w.y - u.y, l = hyp(dx, dy) || 1;
    moveUnit(S, u, dx / l * u.spd, dy / l * u.spd); u.fx = dx / l; u.fy = dy / l; u.moving = true; return; }
  let tx = P.tx * dir, ty = P.ty * dir;
  if (L.segs.length > 1) { const a = lanePoint(L, clamp(P.s + dir * 90, 0, L.len), u.off), dx = a.x - u.x, dy = a.y - u.y, l = hyp(dx, dy); if (l > 1) { tx = dx / l; ty = dy / l; } } // a bent lane: aim a little ahead, to round its corners
  // a structure of its own just ahead (on a bent lane the march runs into it): go round it on the minion's own side
  for (let i = 0; i < S.structs.length; i++) { const st = S.structs[i]; if (st.dead || st.team !== u.team) continue; const ox = st.x - u.x, oy = st.y - u.y, od = hyp(ox, oy);
    if (od > st.r + u.r + 50 || ox * tx + oy * ty <= 0) continue;
    const sx = -ty, sy = tx, sg = (u.x - st.x) * sx + (u.y - st.y) * sy >= 0 ? 1 : -1, k = 1 - (od - st.r - u.r) / 50; tx += sx * sg * k; ty += sy * sg * k; const l = hyp(tx, ty) || 1; tx /= l; ty /= l; break; }
  const e = (P.px + P.nx * u.off - u.x) * P.nx + (P.py + P.ny * u.off - u.y) * P.ny, c = clamp(e * 0.05, -0.8, 0.8);
  moveUnit(S, u, tx * u.spd + P.nx * c, ty * u.spd + P.ny * c); u.fx = tx; u.fy = ty; u.moving = true;
}
const MIN_LEASH = 220;

// ----- towers and cores -----
function stepTower(S, u) {
  if (u.k === 'inhib') return; // inhibitors don't attack
  if (u.cd > 0) { u.cd--; return; }
  const R = towerRange(u);
  let t = u.tgt ? byId(S, u.tgt) : null;
  if (t && (t.dead || !targetable(t) || dist(u, t) > R + t.r || (S.t > u.tgtT && t.k === 'mon' && hasMinionNear(S, u, R)) || t.k === 'mon' && hidden(S, u.team, t, u))) { t = null; u.tgt = 0; } // a Pokémon gone into tall grass is lost
  if (!t) { let best = null, bd = 1e9; for (let i = 0; i < S.units.length; i++) { const w = S.units[i]; if (w.dead || w.team === u.team || w.team === 2 || isStruct(w)) continue; const ex = w.x - u.x, ey = w.y - u.y, rr = R + w.r; if (ex > rr || ex < -rr || ey > rr || ey < -rr || !targetable(w)) continue; const d = dist(u, w) - w.r; if (d > R || w.k === 'mon' && hidden(S, u.team, w, u)) continue; const sc = d + (w.k === 'mon' ? 1000 : 0); if (sc < bd) { bd = sc; best = w; } } if (best) { t = best; u.tgt = best.id; u.tgtT = S.t + 60; } }
  if (!t) return;
  u.cd = 66; u.sn++;
  if (rift(S)) { u.heat = t.k === 'mon' && t.id === u.heatOn ? Math.min(RIFT.heatMax, u.heat + 1) : 0; u.heatOn = t.id; } // on the Rift, shots at the same Pokémon grow stronger
  const m = minute(S), dx = t.x - u.x, dy = t.y - u.y - 60, l = hyp(dx, dy) || 1;
  shoot(S, { x: u.x, y: u.y - 70, vx: dx / l * 9, vy: dy / l * 9, r: 8, life: 120, src: u, team: u.team, basic: true, home: t.id, tower: true, flat: t.k === 'min' ? t.mhp * (t.hb ? 0.03 : t.sup ? 0.08 : t.big ? 0.15 : t.horde ? (MODES.survival.near && S.mons.some(function (m) { return m.team === u.team && !m.dead && !inBase(m, m.team) && dist(m, u) < MODES.survival.near; }) ? 0.42 : MODES.survival.tow) : rift(S) ? RIFT.towMin : 0.42) : (150 + 14 * m) * (1 + RIFT.heat * (u.heat || 0)), ty: u.team ? 9 : 10 });
  ev(S, { t: 'snd', n: 'tshot', x: u.x, y: u.y });
}
function hasMinionNear(S, u, R) { for (let i = 0; i < S.units.length; i++) { const w = S.units[i]; if (!w.dead && w.k === 'min' && w.team !== u.team && dist(u, w) < R) return true; } return false; }

// ----- wild Pokémon -----
function camps(S) {
  S.camps.forEach(function (cp) {
    if (cp.alive > 0 || S.t < cp.at) return;
    const c = cp.c, W = wildOf(S, c), m = minute(S), R = (rift(S) || c.boss === 'legend') && W !== WILD[c.sz]; cp.alive = c.n; cp.at = 1e12;
    for (let i = 0; i < c.n; i++) {
      const hp = Math.round(W.hp + W.hpm * m), M = BYDEX[c.dex], a = 6.2832 * i / c.n - 1.5708; // on the Rift a pack stands in a ring
      const atk = R ? W.atk + W.atkm * m : W.atk + 3 * m, df = R ? W.def + W.defm * m : 60 + 6 * m;
      const u = mkUnit({ k: 'wild', team: 2, M: M, ty: M.ty, sz: c.sz, boss: c.sz === 'boss', camp: cp.i, r: W.r, x: c.x + (c.n > 1 ? (R ? Math.cos(a) * 34 : i ? 30 : -30) : 0), y: c.y + (c.n > 1 ? (R ? Math.sin(a) * 24 : i ? 10 : -10) : 0), hp: hp, mhp: hp, atk: atk, spa: atk, def: df, sdf: df, spd: 2, slam: 0 });
      if (c.rng) u.rng = true; if (c.sz === 'crab') { u.crab = true; u.spd = 1.2; }
      u.hx = u.x; u.hy = u.y; u.fx = c.x < MAP.W / 2 ? 1 : -1; S.units.push(u);
    }
    if (c.sz === 'crab') ev(S, { t: 'banner', s: 'A river crab appeared', c: '#8fe3ff', i: 'star' });
    if (c.boss === 'legend') ev(S, { t: 'banner', s: rift(S) ? 'Rayquaza is at the river!' : 'Terrakion is at the river!', d: rift(S) ? 'Its blessing helps a team end the match' : 'Beat it and it charges the enemy\'s tower for you', c: '#7cffb0', i: 'crown', big: 1 });
    else if (c.sz === 'boss') ev(S, { t: 'banner', s: BYDEX[c.dex].name + ' appeared', d: rift(S) ? 'In the river' : 'At the top of the river', c: '#ffd23f', i: 'star' });
  });
}
function stepWild(S, u) {
  if (u.cd > 0) u.cd--;
  if (stunned(u)) { u.moving = false; return; }
  if (u.crab) { // the river crab never fights: it walks up and down the river, a little faster once hit
    const k = Math.sin((S.t + u.id * 97) / 260) * 220, tx = u.hx + k * 0.7071, ty = u.hy + k * 0.7071, d = hyp(tx - u.x, ty - u.y), v = S.t - u.lastHurt < 120 ? 2 : u.spd;
    if (d > 2) { moveUnit(S, u, (tx - u.x) / d * Math.min(v, d), (ty - u.y) / d * Math.min(v, d)); u.moving = true; u.fx = tx > u.x ? 1 : -1; } else u.moving = false;
    if (u.hp < u.mhp && S.t - u.lastHurt > 300) u.hp = Math.min(u.mhp, u.hp + u.mhp / 600);
    return;
  }
  let t = u.tgt ? byId(S, u.tgt) : null;
  const home = hyp(u.x - u.hx, u.y - u.hy);
  if (t && (t.dead || !targetable(t) || S.t > u.tgtT || hyp(t.x - u.hx, t.y - u.hy) > 420 || t.k === 'mon' && hidden(S, 2, t, u))) { t = null; u.tgt = 0; } // lost in tall grass too
  const range = u.boss ? 70 : u.rng ? 250 : 52;
  if (t) { // chasing but held in place for a second and a half (shot at from across a thicket or the river): give up and go home
    if (dist(u, t) - t.r <= range || u.chT === undefined || hyp(u.x - u.chX, u.y - u.chY) > 20) { u.chX = u.x; u.chY = u.y; u.chT = S.t; } else if (S.t - u.chT > 90) { t = null; u.tgt = 0; u.chT = undefined; u.calm = S.t + 180; } }
  if (!t) { // walk home, then recover: nothing on the way back, and only once nobody has hurt it for a second and a half
    if (home > 4) { const w = MAP.walls ? route(S, u, u.hx, u.hy) : { x: u.hx, y: u.hy }, l = hyp(w.x - u.x, w.y - u.y) || 1; u.fx = (w.x - u.x) / l; u.fy = (w.y - u.y) / l; moveUnit(S, u, u.fx * Math.min(3.5, home), u.fy * Math.min(3.5, home)); u.moving = true; if (u.calm > S.t && u.hp < u.mhp) u.hp = Math.min(u.mhp, u.hp + u.mhp / 360); } // given up on a target it couldn't reach: it heals on the way and ignores hits for three seconds
    else { u.moving = false; if (u.hp < u.mhp && S.t - u.lastHurt > 90) u.hp = Math.min(u.mhp, u.hp + u.mhp / 360); } // full again in six seconds
    return;
  }
  const d = dist(u, t) - t.r, l = dist(u, t) || 1;
  u.fx = (t.x - u.x) / l; u.fy = (t.y - u.y) / l;
  if (d > range) { const w = MAP.walls ? route(S, u, t.x, t.y) : t, wl = hyp(w.x - u.x, w.y - u.y) || 1; u.fx = (w.x - u.x) / wl; u.fy = (w.y - u.y) / wl; moveUnit(S, u, u.fx * u.spd, u.fy * u.spd); u.moving = true; return; }
  u.moving = false;
  if (u.cd <= 0) {
    u.cd = u.boss ? 80 : 70; u.sn++; u.sk = 'melee';
    if (u.boss && ++u.slam % 4 === 0) { // the boss slams the ground every fourth attack
      enemiesIn(S, u, u.x, u.y, 170).forEach(function (w) { hurt(S, u, w, { t: u.ty[0], sp: false, pow: 70, kind: 'wild' }); });
      ev(S, { t: 'nova', x: u.x, y: u.y, r: 170, ty: 4, mn: '' }); ev(S, { t: 'snd', n: 'boom', ty: 4, x: u.x, y: u.y });
    } else if (u.rng) { shoot(S, { x: u.x, y: u.y - 14, vx: u.fx * 8, vy: u.fy * 8, r: 6, life: 70, src: u, team: 2, basic: true, home: t.id, pow: 40, ty: u.ty[0], minion: true }); ev(S, { t: 'snd', n: 'swing', ty: u.ty[0], x: u.x, y: u.y }); } // a ranged camp spits
    else { hurt(S, u, t, { t: u.ty[0], sp: false, pow: 40, kind: 'wild' }); ev(S, { t: 'burst', ty: u.ty[0], x: t.x, y: t.y, n: 5 }); ev(S, { t: 'snd', n: 'hit', ty: u.ty[0], x: u.x, y: u.y }); }
  }
}

// ----- projectiles and delayed blasts -----
function stepProj(S) {
  for (let i = S.proj.length - 1; i >= 0; i--) {
    const p = S.proj[i];
    if (p.home) { const t = byId(S, p.home); if (t && !t.dead && targetable(t)) { const dx = t.x - p.x, dy = t.y - 14 - p.y, d = hyp(dx, dy) || 1, sp = hyp(p.vx, p.vy); if (p.basic) { p.vx = dx / d * sp; p.vy = dy / d * sp; } else { const k = 0.14; p.vx += (dx / d * sp - p.vx) * k; p.vy += (dy / d * sp - p.vy) * k; } } else if (p.basic) { S.proj.splice(i, 1); continue; } }
    p.x += p.vx; p.y += p.vy;
    if (!p.basic && S.rocks.length && S.rocks.some(function (r) { return r.team !== p.team && hyp(r.x - p.x, r.y - 14 - p.y) < r.r + p.r; })) { ev(S, { t: 'impact', x: p.x, y: p.y, ty: p.mv ? p.mv.t : p.ty, vx: p.vx, vy: p.vy, big: false, mn: '', pid: p.id }); S.proj.splice(i, 1); continue; } // a wall stops enemy moves
    let hit = null;
    if (p.basic) { const t = byId(S, p.home); if (t && hyp(t.x - p.x, t.y - 14 - p.y) < t.r + p.r + 4) hit = t; }
    else for (let j = 0; j < S.units.length; j++) { const w = S.units[j]; if (w.dead || w.team === p.team || isStruct(w) || !targetable(w)) continue; if (hyp(w.x - p.x, w.y - 14 - p.y) < w.r + p.r) { hit = w; break; } }
    if (hit) {
      if (p.tower) hurt(S, p.src, hit, { flat: p.flat, kind: 'tower' });
      else if (p.basic) hurt(S, p.src, hit, { t: -1, sp: p.sp !== false, pow: p.pow, kind: p.minion ? 'minion' : 'basic', boost: !p.minion && p.boost });
      else { const o = hitOpts(p.src, p.mv, p.frac); if (p.hex) { o.pow = 24; o.kind = 'hex'; if (!o.ail) applyStatus(S, hit, 1); } hurt(S, p.src, hit, o); if (p.hook && !hit.dead && !hit.boss && !p.src.dead) pull(S, p.src, hit, p.mv.q.pull, p.mv.t); }
      ev(S, { t: 'impact', x: p.x, y: p.y, ty: p.mv ? p.mv.t : p.ty, vx: p.vx, vy: p.vy, big: !p.basic && !p.small, mn: p.mv ? p.mv.n : '', small: p.basic && !p.boost, tw: p.tower ? p.team + 1 : 0, pid: p.id });
      if (!p.basic && p.mv && p.mv.ult && p.mv.k === 'shot') { enemiesIn(S, p.src, p.x, p.y, 90).forEach(function (w) { if (w !== hit) hurt(S, p.src, w, hitOpts(p.src, p.mv, 0.8)); }); }
      S.proj.splice(i, 1); continue;
    }
    if (--p.life <= 0) { if (!p.basic) ev(S, { t: 'impact', x: p.x, y: p.y, ty: p.mv.t, vx: p.vx, vy: p.vy, big: false, mn: p.mv.n, miss: true, pid: p.id }); S.proj.splice(i, 1); }
  }
}
function stepZones(S) {
  for (let i = S.zones.length - 1; i >= 0; i--) {
    const z = S.zones[i]; if (--z.t > 0) continue;
    enemiesIn(S, z.src, z.x, z.y, z.r).forEach(function (w) { hurt(S, z.src, w, hitOpts(z.src, z.mv, z.frac)); });
    ev(S, { t: 'nova', x: z.x, y: z.y, r: z.r, ty: z.mv.t, ult: false, mn: z.mv.n, zone: 1 }); ev(S, { t: 'snd', n: 'boom', ty: z.mv.t, mn: z.mv.n, x: z.x, y: z.y });
    S.zones.splice(i, 1);
  }
}
// Units push each other apart a little so minions spread out instead of stacking.
// Units that overlap push each other apart. Every pair (i, j) with i < j is checked in that order, as a plain double loop
// would, but only pairs in neighbouring cells of a grid are visited: a pair can only touch when both its gaps are under
// (a.r + b.r) * 0.8, at most 48 (the biggest radius is 30), and a cell is SEP_CELL wide, so the 3 x 3 cells around a unit
// hold every unit within SEP_CELL of it, with room for the small pushes made earlier in the same tick.
const SEP_CELL = 96;
let sepGrid = null; // scratch arrays, kept between ticks (not part of the match state)
function separate(S) {
  const U = S.units, n = U.length, cols = Math.ceil(MAP.W / SEP_CELL) + 2, rows = Math.ceil(MAP.H / SEP_CELL) + 2, nc = cols * rows;
  let G = sepGrid;
  if (!G || G.nc !== nc || G.cap < n) { const cap = Math.max(64, n * 2); G = sepGrid = { nc: nc, cap: cap, head: new Int32Array(nc + 1), cellOf: new Int32Array(cap), order: new Int32Array(cap), cand: new Int32Array(cap) }; }
  const head = G.head, cellOf = G.cellOf, order = G.order, cand = G.cand;
  head.fill(0);
  for (let i = 0; i < n; i++) { const a = U[i]; if (a.dead || isStruct(a) || a.air || a.dash) { cellOf[i] = -1; continue; }
    const c = (clamp(Math.floor(a.y / SEP_CELL), -1, rows - 2) + 1) * cols + clamp(Math.floor(a.x / SEP_CELL), -1, cols - 2) + 1; cellOf[i] = c; head[c + 1]++; }
  for (let c = 0; c < nc; c++) head[c + 1] += head[c];
  // counting sort: each cell's units, in index order
  const fill = G.fill || (G.fill = new Int32Array(nc)); for (let c = 0; c < nc; c++) fill[c] = head[c];
  for (let i = 0; i < n; i++) { const c = cellOf[i]; if (c >= 0) order[fill[c]++] = i; }
  for (let i = 0; i < n; i++) { const c0 = cellOf[i]; if (c0 < 0) continue; const a = U[i], am = a.k === 'mon';
    let k = 0;
    for (let ry = -1; ry <= 1; ry++) for (let rx = -1; rx <= 1; rx++) { const c = c0 + ry * cols + rx; if (c < 0 || c >= nc) continue;
      for (let p = head[c], e = head[c + 1]; p < e; p++) { const j = order[p]; if (j > i) cand[k++] = j; } }
    if (k > 1) { for (let i1 = 1; i1 < k; i1++) { const v = cand[i1]; let p = i1 - 1; while (p >= 0 && cand[p] > v) { cand[p + 1] = cand[p]; p--; } cand[p + 1] = v; } }
    for (let q = 0; q < k; q++) { const b = U[cand[q]]; if (am !== (b.k === 'mon')) continue;
      const dx = b.x - a.x, dy = b.y - a.y, m = (a.r + b.r) * 0.8; if (Math.abs(dx) > m || Math.abs(dy) > m) continue; const d = hyp(dx, dy); if (d >= m || d < 0.01) continue;
      const push = (m - d) * 0.25, ux = dx / d, uy = dy / d; a.x -= ux * push; a.y -= uy * push; b.x += ux * push; b.y += uy * push; a.sep = b.sep = S.t; } }
  for (let i = 0; i < n; i++) { const a = U[i]; if (a.sep === S.t && cellOf[i] >= 0) settle(S, a); } // nobody is pushed into a wall, a prop or off the map
}

// ===== CPU players =====
// Each CPU Pokémon thinks every few ticks: dodge a move aimed at it, finish a score nobody can stop, retreat when hurt (sooner
// when carrying a lot, using escape moves), fight enemy Pokémon it can beat, pick up energy orbs, score when it carries enough
// (less the riskier it gets), otherwise farm minions behind its own wave and clear nearby wild camps.
// ----- the Rift's team calls (docs/THREE-LANES.md, phase 3) -----
// Twice a second each team looks at the whole map and gives its CPU Pokémon jobs that override their own lane:
// - boss: when a boss is up, enough of the team is healthy and the enemy is not waiting at the den, the jungler and the
//   healthy Pokémon near enough gather at it and take it together;
// - push: with Snorlax's buff, in the final push, or two or more Pokémon up on the enemy, the healthy ones group on the
//   lane whose enemy structures are weakest and push it as far as they can;
// - defend: a structure with enemy Pokémon at it calls the nearest free teammate to its lane, or, against three or more,
//   the whole team (all but those at a boss);
// - gank: the jungler, between those, hunts an enemy laner near it that is hurt or has pushed past the middle of its lane.
// A call lasts until its reason is gone; S.plan keeps the team's current one so the team does not change its mind each
// time. Skirmish has none of this.
// Since v54 a new plan is the best of the candidates (each boss that is up, and pushing each lane when the team has a
// reason to), scored by what each is worth, how near and how guarded it is, the levels lead and the match's phase, then
// weighed by the team's personality (PERS), with a little noise on Normal and Hard. The personality and the noise come
// from the match's seed (planNoise), without drawing from the game's random numbers, so a seed still replays the same.
const CALL = { every: 30, pushFrom: 7 * 3600, party: 4, bossR: 3200, bossHp: 0.55, pushHp: 0.45, bossFor: 50 * 60, pushFor: 50 * 60, gankFor: 12 * 60, gankR: 1500, defendR: 2600,
  noise: 0.16, min: 0.4, boss: { legend: 1.25, snorlax: 0.9, dragon: 0.8 }, splitFrom: 4 * 3600, afterBoss: 25 * 60, tradeFor: 30 * 60,
  mia: 3, miaT: 10 * 60, denFor: 20 * 60, stage: 20 * 60 }; // v60: how many enemies out of sight, and for how long, make it careful; how long a lost den is left; how early it gathers for Rayquaza
// How each personality weighs its choices. boss, push: candidate weights (early before 40% of the match, late after 60%);
// lead: how many Pokémon up it must be to push; pushFrom: the minute from which it pushes on numbers; need: healthy
// Pokémon fewer than usual it takes a boss with; engage: how readily its Pokémon take a fight; gankR, gankHp: how far its
// jungler looks and how hurt a laner must be; def: teammates sent to a raided tower; split: one Pokémon keeps a side lane;
// afterBoss: a boss it took is a reason to push. Since v55: trade, how much it likes taking something else while the other
// team holds a boss; spike, how much stronger per Pokémon than the other team it must be (and not outnumbered) to group and push (lateSpike, lateLead: from
// 60% of the match); rot: how far a laner whose lane is empty goes to make a 2 v 1. 'steady' plays as before v54 (a match
// saved by an earlier version).
const PERS = {
  aggro: { n: 'Aggressive', d: 'takes fights readily, ganks often and pushes as soon as it is a Pokémon up', boss: 0.85, push: 1.3, lead: 1, pushFrom: 4, engage: 1.15, gankR: 1900, gankHp: 0.75, def: 1, trade: 0.9, spike: 1.1, rot: 3000 },
  scaler: { n: 'Patient', d: 'farms and defends in numbers early, then takes the late bosses and pushes hard', boss: 1, early: 0.7, late: 1.3, push: 0.8, latePush: 1.2, lead: 2, lateLead: 1, pushFrom: 9, engage: 1, gankR: 1300, gankHp: 0.5, def: 2, trade: 1, spike: 1.2, lateSpike: 1.08, rot: 2000 },
  splitter: { n: 'Split-pushing', d: 'keeps one Pokémon pushing a side lane while the rest take bosses, and groups up to push', boss: 0.95, push: 1, lead: 2, pushFrom: 6, engage: 1, gankR: 1500, gankHp: 0.6, def: 1, split: true, trade: 1.1, spike: 1.15, rot: 2500 },
  objective: { n: 'Objective-hungry', d: 'takes bosses early, even a Pokémon short, trades them when it can\'t, and pushes after them', boss: 1.3, early: 1.15, push: 1.1, lead: 2, pushFrom: 7, engage: 1, gankR: 1400, gankHp: 0.6, def: 1, need: 1, afterBoss: true, trade: 1.25, spike: 1.15, rot: 2500 },
  steady: { n: '', d: '', boss: 1, push: 1, lead: 2, pushFrom: 7, engage: 1, gankR: 1500, gankHp: 0.6, def: 1, trade: 1, spike: 1.15, rot: 2500 }
};
// A team well behind (v55: 1.5 levels down on average, three structures down, or ten KOs down) plays safe whatever its
// personality, so an Aggressive team doesn't throw: it fights no more readily than usual, pushes only two up, defends with
// two and likes trades more (they are how a team behind gets back in).
const PERS_BEHIND = {};
Object.keys(PERS).forEach(function (k) { const T = PERS[k]; PERS_BEHIND[k] = Object.assign({}, T, { engage: Math.min(T.engage, 1), lead: Math.max(T.lead, 2), lateLead: 0, gankHp: Math.min(T.gankHp, 0.55), def: 2, trade: T.trade * 1.2, behind: true }); });
function behindNow(S, team) { const o = 1 - team; return levelLead(S, team) <= -1.5 || S.fell[o] - S.fell[team] >= 3 || S.kills[o] - S.kills[team] >= 10; }
const PERS_K = ['aggro', 'scaler', 'splitter', 'objective'];
function hash32(a) { a = Math.imul(a ^ (a >>> 16), 0x45d9f3b); a = Math.imul(a ^ (a >>> 16), 0x45d9f3b); return (a ^ (a >>> 16)) >>> 0; }
function persOf(S, team) { const k = S.pers && PERS[S.pers[team]] ? S.pers[team] : 'steady'; return (S.behind && S.behind[team] ? PERS_BEHIND : PERS)[k]; }
// From -0.5 to 0.5 times CALL.noise, the same for the same match, team, candidate and moment; none on Easy.
function planNoise(S, team, k) { if (S.dif[team].simple || !S.pseed) return 0; return (hash32(S.pseed ^ Math.imul(team + 1, 0x632be5ab) ^ Math.imul(k + 1, 0x85ebca6b) ^ Math.imul((S.t / CALL.every) | 0, 0x27d4eb2d)) / 4294967296 - 0.5) * CALL.noise; }
function healthy(m, k) { return !m.dead && m.hp >= m.mhp * k && !(m.ai && m.ai.mode === 'back'); }
function bossUnit(S, ci) { for (let i = 0; i < S.units.length; i++) { const w = S.units[i]; if (!w.dead && w.k === 'wild' && w.camp === ci) return w; } return null; }
// The lane to push: the one whose front enemy structure is furthest gone (nearest the nexus), then the weakest.
function pushLane(S, team) {
  let best = -1, bs = -1e9;
  for (let ln = 0; ln < MAP.lanes.length; ln++) { const f = frontOf(S, 1 - team, ln); if (!f) continue; const sc = (f.k === 'core' ? 5 : f.o) * 2 - f.hp / f.mhp; if (sc > bs) { bs = sc; best = ln; } }
  return best;
}
// ----- pings (the Rift) -----
// A tap on the minimap (or G at the cursor) tells the team what you mean by what is there: an enemy structure you can hit,
// attack it; one of ours, defend it; a boss that is up, take it; anywhere else, "on my way". Your CPU teammates follow the
// first three as a team call (teamCalls) in place of their own plan; one ping a second at most, kept for PING.show to draw.
const PING = { gap: 60, show: 4 * 60, near: 420, defendFor: 30 * 60, goFor: 15 * 60 };
function ping(S, u, x, y) {
  const was = S.ping[u.team]; if (was && was.by === u.id && S.t - was.t < PING.gap) return;
  x = clamp(x, 0, MAP.W); y = clamp(y, 0, MAP.H);
  let P = { k: 'go', x: x, y: y, t: S.t, by: u.id, s: 'On my way' }, bd = PING.near;
  S.structs.forEach(function (s) { const d = hyp(s.x - x, s.y - y); if (s.dead || d >= bd) return;
    if (s.team !== u.team && exposed(S, s)) { bd = d; P = { k: 'push', ln: s.ln !== undefined ? s.ln : pushLane(S, u.team), x: s.x, y: s.y, t: S.t, by: u.id, s: 'Attack the ' + structName(S, s) }; }
    else if (s.team === u.team && s.k !== 'core') { bd = d; P = { k: 'defend', ln: s.ln, sid: s.id, x: s.x, y: s.y, t: S.t, by: u.id, s: 'Defend the ' + structName(S, s) }; } });
  S.camps.forEach(function (c) { const d = hyp(c.c.x - x, c.c.y - y); if (c.c.sz === 'boss' && c.alive > 0 && d < bd) { bd = d; P = { k: 'boss', camp: c.i, x: c.c.x, y: c.c.y, t: S.t, by: u.id, s: 'Take ' + BYDEX[c.c.dex].name }; } });
  if (P.k === 'push' && P.ln < 0) P = { k: 'go', x: x, y: y, t: S.t, by: u.id, s: 'On my way' };
  S.ping[u.team] = P;
  ev(S, { t: 'ping', team: u.team, id: u.id, k: P.k, s: P.s, x: P.x, y: P.y });
}
function teamCalls(S) {
  for (let team = 0; team < 2; team++) {
    const mine = S.mons.filter(function (m) { return m.team === team && m.ai; }); if (!mine.length) continue;
    const foes = S.mons.filter(function (m) { return m.team !== team && !m.dead && !hidden(S, team, m); }), up = S.mons.filter(function (m) { return m.team === team && !m.dead; }).length;
    const down2 = S.mons.filter(function (m) { return m.team !== team && !m.dead; }).length - up >= 2; // two or more Pokémon down, seen or not (v60)
    if (S.pseed) (S.behind || (S.behind = [false, false]))[team] = behindNow(S, team);
    let P = S.plan[team];
    // a new ping from a teammate replaces the plan
    const G = S.ping[team]; if (G && !G.used) { G.used = true;
      if (G.k === 'boss' && S.camps[G.camp].alive > 0) P = S.plan[team] = { k: 'boss', camp: G.camp, x: G.x, y: G.y, until: S.t + CALL.bossFor, ping: true };
      else if (G.k === 'push' && frontOf(S, 1 - team, G.ln)) P = S.plan[team] = { k: 'push', ln: G.ln, until: S.t + CALL.pushFor, ping: true };
      else if (G.k === 'defend') P = S.plan[team] = { k: 'defend', ln: G.ln, sid: G.sid, x: G.x, y: G.y, until: S.t + PING.defendFor, ping: true };
      else if (G.k === 'go' && (!P || P.k === 'push' && !P.ping) && !mine.some(function (m) { return m.id === G.by; })) P = S.plan[team] = { k: 'go', x: G.x, y: G.y, until: S.t + PING.goFor, ping: true }; } // the player's "on my way": the nearest two come too
    // drop a plan whose reason is gone (one you pinged holds on against the odds)
    if (P && (S.t > P.until || up < 2 || (P.k === 'boss' && S.camps[P.camp].alive <= 0) || (P.k === 'defend' && byId(S, P.sid).dead) || (P.k === 'push' && ((!P.ping && foes.length > up + 1) || !frontOf(S, 1 - team, P.ln))))) P = S.plan[team] = null;
    // since v60, also: a push, a boss or a gathering after a lost fight (two or more down, whether the other team is in
    // sight or not; bestPlan below takes it up again only if it would choose it now, which a push for numbers is not),
    // and a boss still above 40% with more enemies than teammates at its den (it is left alone for 20 s)
    if (P && !P.ping && down2 && (P.k === 'push' || P.k === 'boss' || P.k === 'stage')) P = S.plan[team] = null;
    if (P && !P.ping && P.k === 'boss' && denLost(S, team, P, foes)) { (S.den || (S.den = [null, null]))[team] = { camp: P.camp, until: S.t + CALL.denFor }; P = S.plan[team] = null; }
    if (!P) { const best = bestPlan(S, team, mine, foes, up); if (best) P = S.plan[team] = best; }
    // Rayquaza lands within 20 s: a team with enough healthy Pokémon and nothing better to do gathers by its den (v60)
    if (S.legendAt && S.t < S.legendAt && S.t >= S.legendAt - CALL.stage && !down2 && (!P || (P.k === 'push' && !P.ping && !(S.buff[team] > S.t)))) {
      const den = S.camps.find(function (c) { return c.c.boss === 'legend'; }), b = MAP.bases[team];
      if (den && mine.filter(function (m) { return healthy(m, CALL.bossHp); }).length >= Math.min(3, mine.length)) { const d = hyp(b.x - den.c.x, b.y - den.c.y) || 1;
        P = S.plan[team] = { k: 'stage', x: den.c.x + (b.x - den.c.x) / d * 240, y: den.c.y + (b.y - den.c.y) / d * 240, until: S.legendAt + 30 }; } }
    // jobs: the plan first, then defence, then the jungler's ganks
    mine.forEach(function (m) { m.ai.call = null; });
    const T = persOf(S, team), sp = T.split ? splitter(S, team, mine, P, foes) : null; // a Split-pushing team's side-laner keeps its lane
    if (sp) sp.m.ai.call = { k: 'lane', ln: sp.ln, push: true, split: true };
    if (P && P.k === 'boss') { // the jungler and the nearest healthy teammates, up to CALL.party, so a lane is still held
      const d = function (m) { return m.ai.role === 'jungle' ? -1 : hyp(m.x - P.x, m.y - P.y) + (m.ai.role === 'top' ? 1500 : 0); }; // top comes last: it holds the side lane
      mine.filter(function (m) { return !m.ai.call && healthy(m, CALL.bossHp) && d(m) < CALL.bossR + (m.ai.role === 'top' ? 1500 : 0); }).sort(function (a, b) { return d(a) - d(b) || a.id - b.id; }).slice(0, CALL.party).forEach(function (m) { m.ai.call = { k: 'boss', camp: P.camp }; }); }
    if (P && P.k === 'push') mine.filter(function (m) { return !m.ai.call && healthy(m, CALL.pushHp); }).forEach(function (m) { m.ai.call = { k: 'lane', ln: P.ln, push: true }; });
    if (P && P.k === 'stage') mine.filter(function (m) { return !m.ai.call && healthy(m, CALL.bossHp); }).sort(function (a, b) { return hyp(a.x - P.x, a.y - P.y) - hyp(b.x - P.x, b.y - P.y) || a.id - b.id; }).slice(0, CALL.party).forEach(function (m) { m.ai.call = { k: 'go', x: P.x, y: P.y }; });
    if (P && P.k === 'go') mine.filter(function (m) { return healthy(m, 0.5); }).sort(function (a, b) { return hyp(a.x - P.x, a.y - P.y) - hyp(b.x - P.x, b.y - P.y) || a.id - b.id; }).slice(0, 2).forEach(function (m) { m.ai.call = { k: 'go', x: P.x, y: P.y }; });
    if (P && P.k === 'defend') mine.filter(function (m) { return healthy(m, 0.4); }).sort(function (a, b) { return hyp(a.x - P.x, a.y - P.y) - hyp(b.x - P.x, b.y - P.y) || a.id - b.id; }).slice(0, CALL.party).forEach(function (m) { m.ai.call = { k: 'lane', ln: P.ln }; }); // the nearest, so a lane is still held
    const pf = P && P.k === 'push' ? frontOf(S, 1 - team, P.ln) : null; // what the team's push is on
    S.structs.forEach(function (s) {
      if (s.team !== team || s.dead || !exposed(S, s)) return;
      const ln = s.ln !== undefined ? s.ln : pushLane(S, 1 - team); if (!(ln >= 0)) return; // the nexus (v60): held from the lane the other team is furthest down
      const R = towerRange(s) + 150, n = foes.filter(function (m) { return dist(m, s) < R; }).length; if (!n) return;
      if (n >= 3) { mine.forEach(function (m) { if (!(m.ai.call && m.ai.call.k === 'boss') && healthy(m, 0.4)) m.ai.call = { k: 'lane', ln: ln }; }); return; } // a siege: the whole team holds
      // the nearest free teammate (two for a Patient team), unless enough of its own are already there. Since v60 an inner
      // tower, an inhibitor or the nexus is worth leaving a push for, unless that push is as far down the other team's side.
      const at = mine.filter(function (m) { return !m.dead && dist(m, s) < R; }).length; if (at >= T.def) return;
      const leave = s.o >= 1 && !(pf && pf.o >= s.o);
      mine.filter(function (m) { return (!m.ai.call || m.ai.call.split || (leave && m.ai.call.push)) && healthy(m, 0.5) && dist(m, s) < CALL.defendR; }).sort(function (a, b) { return dist(a, s) - dist(b, s) || a.id - b.id; }).slice(0, T.def - at).forEach(function (m) { m.ai.call = { k: 'lane', ln: ln }; });
    });
    // a laner whose lane is empty, its opponents knocked out or at their base, goes to make a 2 v 1 where a teammate is
    // fighting an enemy laner not under its tower, within the personality's reach (v55; not on Easy)
    if (!S.dif[team].simple) mine.forEach(function (m) {
      const A = m.ai; if (A.call || A.role === 'jungle' || A.role === 'support' || !healthy(m, 0.6)) return;
      // the one it set out for is kept for CALL.gankFor, as the jungler's gank is (v60: it was chosen afresh every half second)
      if (A.rot && S.t < A.rotT) { const t = S.mons.find(function (x) { return x.id === A.rot; });
        if (t && !t.dead && !hidden(S, team, t) && dist(t, m) < T.rot + 400 && !(S.dif[team].callSafe && crowded(S, team, t.x, t.y, m)) && !S.structs.some(function (x) { return x.team === t.team && !x.dead && x.k !== 'inhib' && dist(x, t) < towerRange(x) + 40; })) { A.call = { k: 'gank', id: t.id, rot: true }; return; } }
      A.rot = 0;
      const ln = A.ln || 0, opp = S.mons.filter(function (f) { return f.team !== team && f.role !== 'jungle' && ROLE_LANE[f.role] === ln; });
      if (!opp.length || opp.some(function (f) { return !f.dead && !inBase(f, f.team); })) return;
      let tgt = null, td = T.rot;
      foes.forEach(function (f) { if (f.role === 'jungle' || ROLE_LANE[f.role] === ln || inBase(f, f.team)) return; const d = dist(f, m); if (d >= td) return;
        if (!S.mons.some(function (x) { return x.team === team && !x.dead && x !== m && dist(x, f) < 900; })) return;
        if (S.structs.some(function (x) { return x.team === f.team && !x.dead && x.k !== 'inhib' && dist(x, f) < towerRange(x) + 40; })) return;
        if (S.dif[team].callSafe && crowded(S, team, f.x, f.y, m)) return; // not into more enemies than it brings (v67)
        td = d; tgt = f; });
      if (tgt) { A.rot = tgt.id; A.rotT = S.t + CALL.gankFor; A.call = { k: 'gank', id: tgt.id, rot: true }; }
    });
    mine.forEach(function (m) {
      const A = m.ai; if (A.role !== 'jungle' || A.call || !healthy(m, 0.5)) return;
      if (A.gank && S.t < A.gankT) { const t = S.mons.find(function (x) { return x.id === A.gank; }); if (t && !t.dead && !hidden(S, team, t) && dist(t, m) < T.gankR + 400 && !(S.dif[team].callSafe && crowded(S, team, t.x, t.y, m))) { A.call = { k: 'gank', id: t.id }; return; } }
      A.gank = 0;
      let tgt = null, ts = 1e9;
      foes.forEach(function (f) {
        const d = dist(f, m); if (d > T.gankR) return;
        const ln = f.ai ? f.ai.ln || 0 : 1, L = MAP.lanes[ln], s = laneAt(L, f.x, f.y), past = team ? s > L.len / 2 : s < L.len / 2; // on our half of its lane
        if (!(f.hp < f.mhp * T.gankHp || past)) return;
        if (S.dif[team].callSafe && crowded(S, team, f.x, f.y, m)) return; // not into more enemies than it brings (v67)
        if (S.structs.some(function (x) { return x.team === f.team && !x.dead && x.k !== 'inhib' && dist(x, f) < towerRange(x) + 40; })) return; // not under its own tower
        const ours = frontOf(S, team, ln), sc = d + f.hp / f.mhp * 600 - (past ? 300 : 0) - (ours && dist(ours, f) < 700 ? 200 : 0);
        if (sc < ts) { ts = sc; tgt = f; }
      });
      if (tgt) { A.gank = tgt.id; A.gankT = S.t + CALL.gankFor; A.call = { k: 'gank', id: tgt.id }; }
    });
  }
}
// The team's best new plan, or null when nothing scores CALL.min. Bosses need enough healthy Pokémon and an unguarded den
// (as before v54); pushing needs a reason: Snorlax's or Rayquaza's buff, the final push, being enough Pokémon up (from the
// personality's minute), or, for the Objective-hungry, a boss it has just taken.
function bestPlan(S, team, mine, foes, up) {
  const T = persOf(S, team), ph = S.t / S.end, late = ph > 0.6, lead = clamp(levelLead(S, team), -2, 2), cand = [], easy = !!S.dif[team].simple;
  const foesUp = S.mons.filter(function (m) { return m.team !== team && !m.dead; }).length;
  // a boss is not started with three or more of the other team out of sight for 10 s (v60: they may be on their way), nor
  // one this team has just been driven from
  const mia = missing(S, team, CALL.miaT) >= CALL.mia, off = S.den && S.den[team] && S.t < S.den[team].until ? S.den[team].camp : -1;
  const fit = mine.filter(function (m) { return healthy(m, CALL.bossHp); }), need = Math.max(Math.min(2, mine.length), Math.min(3, mine.length) - (T.need || 0));
  const phase = ph < 0.4 ? T.early || 1 : late ? T.late || 1 : 1;
  // a boss the other team holds (v55): seen at its den in more numbers than this team could take on. Not on Easy.
  let held = null;
  if (!easy) S.camps.forEach(function (cp) { if (held || cp.c.sz !== 'boss' || cp.alive <= 0) return; const n = foes.filter(function (m) { return hyp(m.x - cp.c.x, m.y - cp.c.y) < 900; }).length; if (n >= 2 && n > Math.max(0, fit.length - 2)) held = cp; });
  S.camps.forEach(function (cp) {
    if (cp.c.sz !== 'boss' || cp.alive <= 0 || mia || cp.i === off) return;
    const c = cp.c, guard = foes.filter(function (m) { return hyp(m.x - c.x, m.y - c.y) < 900; }).length, nd = c.boss === 'legend' ? Math.max(need, Math.min(4, mine.length) - (T.need || 0)) : need;
    if (fit.length < nd || guard > Math.max(0, fit.length - 2)) return;
    const far = fit.reduce(function (a, m) { return a + hyp(m.x - c.x, m.y - c.y); }, 0) / fit.length;
    cand.push({ s: (CALL.boss[c.boss] || 0.8) * T.boss * phase * (1 - 0.15 * guard) * (1 - Math.min(0.3, far / 12000)) * (1 + 0.08 * lead) + (held ? 0.15 * T.trade : 0) + planNoise(S, team, 1 + cp.i), // the other boss, while they're busy
      P: { k: 'boss', camp: cp.i, x: c.x, y: c.y, until: S.t + CALL.bossFor, trade: !!held } });
  });
  // reasons to push: a buff, the final push, a boss just taken (Objective-hungry), the other team busy at a boss (a trade: the
  // lane furthest from it), enough Pokémon up (alive, seen or not), or a power spike (levels, items, Ultimates ready, dragons)
  const from = S.t >= T.pushFrom * 3600;
  const spike = !easy && from && up >= foesUp && teamPower(S, team, true) >= teamPower(S, 1 - team, false) * (late && T.lateSpike ? T.lateSpike : T.spike);
  const why = S.buff[team] > S.t || (S.legend && S.legend[team] > S.t) ? 1.15 : S.stretch ? 1 : T.afterBoss && S.lastBoss && S.t - S.lastBoss[team] < CALL.afterBoss ? 0.85
    : held ? 0.9 * T.trade : from && up - foesUp >= (late && T.lateLead ? T.lateLead : T.lead) ? 0.75 : spike ? 0.7 : 0;
  const trading = why === 0.9 * T.trade && !!held, diag = hyp(MAP.W, MAP.H);
  if (why) for (let ln = 0; ln < MAP.lanes.length; ln++) { const f = frontOf(S, 1 - team, ln); if (!f) continue;
    const v = (f.k === 'core' ? 5 : f.o) * 2 - f.hp / f.mhp, away = trading ? 0.6 + 0.8 * hyp(f.x - held.c.x, f.y - held.c.y) / diag : 1; // as pushLane: the lane whose enemy structures are furthest gone
    cand.push({ s: why * T.push * (late && T.latePush ? T.latePush : 1) * (1 + 0.1 * v) * away + planNoise(S, team, 100 + ln), P: { k: 'push', ln: ln, until: S.t + (trading ? CALL.tradeFor : CALL.pushFor), trade: trading } }); }
  let b = null; cand.forEach(function (c) { if (c.s >= CALL.min && (!b || c.s > b.s)) b = c; });
  return b ? b.P : null;
}
// A team's strength per Pokémon standing, for a power spike (v55): levels, item tiers, its own Ultimates that are ready (the
// other team's it can't see: half of those unlocked count), and a share of its dragon stacks.
// A boss this team is at that it should leave: still above 40%, with two or more enemies in sight at its den and more
// of them than teammates within reach of it.
function denLost(S, team, P, foes) {
  const b = bossUnit(S, P.camp); if (!b || b.hp <= b.mhp * 0.4) return false;
  const nf = foes.filter(function (m) { return hyp(m.x - P.x, m.y - P.y) < 900; }).length;
  return nf >= 2 && nf > S.mons.filter(function (m) { return m.team === team && !m.dead && hyp(m.x - P.x, m.y - P.y) < 1400; }).length;
}
function teamPower(S, team, own) { let p = 0, n = 0; S.mons.forEach(function (m) { if (m.team !== team || m.dead) return; n++; p += m.lvl + 0.6 * m.items.reduce(function (a, h) { return a + h.l; }, 0) + (!m.ultOn ? 0 : own ? (m.ult >= 100 ? 1.5 : 0) : 0.75); }); return n ? p / n + 0.3 * (S.stacks[team] || 0) : 0; }
// Levels ahead of the other team on average (negative when behind).
// The rubber band (v69), as racing games and Left 4 Dead's director keep a match close: how much better (above 0) or
// worse (below 0) a CPU plays for its team's place in levels, from 0 within half a level to the table's `band` at two
// levels or more. The side ahead thinks less often, aims wider and stops dodging; the side behind thinks, aims and dodges
// better, never beyond Hard (and on Easy not at all: Easy stays easy). The Rift only, and never the player's own team.
function dodgeOf(S, u) { const d = u.ai.D.dodge, b = bandOf(S, u); return b < 0 ? d * Math.max(0, 1 + b) : d + Math.max(0, 0.7 - d) * Math.min(1, b); } // Hard's 0.7 at most (band reaches 2)
function bandOf(S, u) { const D = u.ai && u.ai.D; if (!D || !D.band || !rift(S) || (S.human && S.human.team === u.team)) return 0;
  const l = levelLead(S, u.team), k = Math.max(0, Math.min(1, (Math.abs(l) - 0.5) / 1.5)) * D.band; return l > 0 ? -k : D.simple ? 0 : k; }
function levelLead(S, team) { let a = 0, na = 0, b = 0, nb = 0; S.mons.forEach(function (m) { if (m.team === team) { a += m.lvl; na++; } else { b += m.lvl; nb++; } }); return (na ? a / na : 0) - (nb ? b / nb : 0); }
// A Split-pushing team's side-laner: from CALL.splitFrom, the healthy top or bottom laner keeps pushing its side lane (the
// one whose enemy structures are further gone) while the others take bosses or hold their lanes. When the team pushes
// together (since v55), it comes too. Returns { m, ln } or null.
function splitter(S, team, mine, P, foes) {
  if (S.t < CALL.splitFrom || MAP.lanes.length < 3 || (P && P.k === 'push')) return null;
  if (missing(S, team, CALL.miaT) >= CALL.mia) return null; // three of the other team out of sight: it may be walking into them (v60)
  let best = null, bs = -1e9;
  [0, 2].forEach(function (ln) { const f = frontOf(S, 1 - team, ln); if (!f) return;
    const m = mine.find(function (x) { return x.ai.role === (ln === 0 ? 'top' : 'bot') && healthy(x, 0.6); }); if (!m) return;
    if (foes && foes.filter(function (e) { return dist(e, m) < 1100; }).length >= 2) return; // two enemies in sight near it: it leaves (v60)
    const sc = (f.k === 'core' ? 5 : f.o) * 2 - f.hp / f.mhp; if (sc > bs) { bs = sc; best = { m: m, ln: ln }; } });
  return best;
}
// ----- what a CPU reckons with in a fight (v57) -----
// About what a hit would do: hurt()'s sum without its random spread, critical hits and the rarer abilities.
function estDmg(S, src, tgt, o) {
  if (o.flat) return o.flat;
  const A = (o.sp ? src.spa : src.atk) * (src.power > 0 ? 1.25 : 1), D = (o.sp ? tgt.sdf : tgt.def) * (src.items && src.items.length && tgt.k === 'mon' ? 1 - razorCut(src, tgt, o.sp) : 1);
  const stab = o.t >= 0 && src.ty.indexOf(o.t) >= 0 ? 1.2 : 1, eff = o.t >= 0 && tgt.ty.length ? typeMul(o.t, tgt.ty) : 1;
  let dmg = o.pow * 0.7 * A / D * stab * eff * S.mk.dmg * (src.ai ? src.ai.D.dmg : 1);
  if (src.sts[4] > 0 && !o.sp) dmg *= STATUS.burnK;
  if (rift(S)) dmg *= (1 + RIFT.dragonK * S.stacks[src.team]) * (S.buff[src.team] > S.t ? 1.15 : 1);
  if (src.items && src.items.length) { const lo = itemB(src, 'orb'); if (lo) dmg *= 1 + lo; const eb = itemB(src, 'belt'); if (eb && o.t >= 0) dmg *= 1 + eb * (eff > 1.05 ? BELT_SE : 1); }
  return dmg;
}
// About what it can do to m in the next second or two: two basic attacks and each damaging move that is ready.
function burst(S, u, m) {
  let b = 2 * estDmg(S, u, m, { t: -1, sp: u.spa > u.atk, pow: 30 + 2.6 * (u.lvl - 1), kind: 'basic' });
  for (let s = 0; s < 2; s++) { const mv = u.mv[s]; if (mv && mv.p > 0 && u.cds[s] <= 0) b += estDmg(S, u, m, hitOpts(u, mv)); }
  return b;
}
// What it stands to take to bank its energy at goal f (Skirmish, v129): on the way in and while it scores, to weigh against
// its health. The tower: a shot every 66 ticks in its reach, none while it has minions to shoot. Each enemy that can be
// there in time: its burst, more the longer it has, up to half as much again; teammates alongside draw some of it. A hit
// from an enemy Pokémon starts the score over (hurt), and yet it isn't held off by that: counting a goal where one can
// get a hit in as twice as dear, or turning to fight whoever does, made matches slower and more one-sided (DESIGN.md).
function bankCost(S, u, f) {
  const sp = Math.max(0.5, walkSpeed(S, u)), d = Math.max(0, dist(u, f) - MAP.zoneR + 20), walk = d / sp, stand = Math.max(0, scoreNeed(S, u) - (u.scoring ? u.scoring.t : 0)), R = towerRange(f);
  const under = Math.min(d, Math.max(0, R - MAP.zoneR + 20)) / sp + stand; // ticks in the tower's reach
  let c = hasMinionNear(S, f, R) && f.tgt !== u.id ? 0 : (1 + Math.floor(under / 66)) * (150 + 14 * minute(S)), foe = 0, by = 0;
  for (let i = 0; i < S.mons.length; i++) { const m = S.mons[i]; if (m.dead || m === u) continue;
    if (m.team === u.team) { if (dist(m, f) < 450 || dist(m, u) < 350) by++; continue; }
    if (hidden(S, u.team, m)) continue;
    const late = Math.max(0, Math.min(dist(m, f) - MAP.zoneR, dist(m, u)) - m.range - m.r) / Math.max(0.5, walkSpeed(S, m)), T = Math.min(walk, 90) + stand - Math.max(0, late - Math.max(0, walk - 90)); // how long it has to hit
    if (T > 0) foe += burst(S, m, u) * Math.min(1.5, 0.35 + T / 100);  }
  return c + foe / (1 + 0.4 * by);
}
// How much fight a Pokémon has in it now: its health (less what a burn or poison will take) and shield, by its level and
// held items; more with its Ultimate ready, less with every move on cooldown.
function fightPow(S, m) {
  let p = (effHp(m) + (m.shield || 0)) * (1 + m.lvl * 0.1) * (1 + 0.03 * m.items.reduce(function (a, h) { return a + h.l; }, 0));
  if (m.ultOn && m.ult >= 100) p *= 1.2;
  if (m.mv[0] && m.cds[0] > 45 && (!m.mv[1] || m.cds[1] > 45)) p *= 0.85;
  return p;
}
// Whom to fight first, by class: the fragile ones before the sturdy.
const TGT_CLS = { Attacker: -50, Speedster: -40, Supporter: -70, Defender: 90 };
function aiInput(S, u) {
  const inp = aiInput0(S, u); if (!u.ai || u.dead) return inp;
  cpuItem(S, u, inp);
  // A melee CPU that isn't attacking swings at a shot coming at it (v118, CUT.parry): with nothing named and only 'pick',
  // basicAttack hits nothing else, and parries the shot. Not while recalling, which a swing would break.
  if (CUT.parry && !inp.basic && u.range <= 100 && u.basicCd <= 0 && !u.recall && !inp.recall && S.proj.length && incoming(S, u)) { inp.basic = true; inp.only = 'pick'; inp.target = 0; }
  // In an enemy tower's reach, a swing meant for a minion or the tower itself must not land on an enemy Pokémon instead
  // (a basic attack with nothing to hit takes the nearest Pokémon): that would turn the tower on it.
  if (inp.basic && !inp.only && towerNear(S, u, u)) { const t = inp.target ? byId(S, inp.target) : null; if (!t || t.k !== 'mon') inp.only = 'pick'; }
  return inp;
}
// A structure in the way of a CPU's walk (v115, DIFF steer): it turns along it on the side it is already on, as a minion
// does (stepMinion), rather than pressing into it while settle() pushes it back out. CPUs spent about 16 s a match each
// side rubbing against their own nexus. d: how far it is going; a structure not short of that is not in the way.
// The solid props too (v137): a lantern or a standing stone on its way was walked straight into.
function steerAround(S, u, inp, d) {
  let tx = inp.mx, ty = inp.my; const ns = S.structs.length, P = MAP.solid || [];
  for (let i = 0; i < ns + P.length; i++) { const st = i < ns ? S.structs[i] : P[i - ns]; if (st.dead) continue; const ox = st.x - u.x, oy = st.y - u.y, od = hyp(ox, oy);
    if (od > st.r + u.r + 50 || d < od + 20 || ox * tx + oy * ty <= 0) continue;
    const sx = -ty, sy = tx, sg = ox * sx + oy * sy <= 0 ? 1 : -1, k = clamp(1 - (od - st.r - u.r) / 50, 0, 1);
    tx += sx * sg * k; ty += sy * sg * k; const l = hyp(tx, ty) || 1; inp.mx = tx / l; inp.my = ty / l; return; }
}
// Whether a CPU between thinks has come as far as it meant to (A.to, DIFF halt, v137): within r of the spot or of the unit
// id, or past the spot; or, with r below 0 (it was stepping back), as far as -r from the unit. It stops there. Until then
// it walked on until its next think, 30 to 60 units too far, and turned round: 5% of the time alive, and 10% on the hill,
// a CPU was running back and forth on the spot.
function arrived(S, u, to, inp) {
  const t = to.id ? byId(S, to.id) : null; if (to.id && (!t || t.dead)) return false;
  const dx = (t || to).x - u.x, dy = (t || to).y - u.y, d = hyp(dx, dy);
  return to.r < 0 ? d >= -to.r : d <= to.r || !t && d < 60 && dx * inp.mx + dy * inp.my <= 0;
}
function aiInput0(S, u) {
  const A = u.ai; if (!A || u.dead) return idleInp();
  const D = A.D;
  const sm = u.pet && !(u.smiteCd > 0) ? cpuSmite(S, u) : 0; // checked every tick, to win a race for a boss
  const urgent = u.hp < u.mhp * 0.5 && A.mode !== 'back' && S.t - u.lastHurt < 2; // hit while below half: think again at once
  // between thinks the input is kept, but not a recall (v117): one broken by a hit started again on the next tick
  if (--A.think > 0 && !urgent) { const keep = A.inp; keep.cast = -1; keep.aim = null; keep.recall = false; keep.smite = sm; if (A.to && arrived(S, u, A.to, keep)) { keep.mx = keep.my = 0; A.to = null; } return keep; }
  const bd = bandOf(S, u); A.think = Math.round(bd < 0 ? D.think * (1 - 0.8 * bd) : Math.max(Math.min(D.think, 5), D.think * (1 - 0.4 * bd))) + ((rnd() * 6) | 0);
  const inp = A.inp = idleInp(); inp.smite = sm; A.to = null;
  const out = function (k, r) { A.why = k; return r || inp; }; // which rule decided this think (A.why: read only by tools, such as tools/metrics.js)
  if (u.pend.length) inp.pick = [u.pend[0], cpuPick(u, u.pend[0])];
  const C = A.call || null, dir = u.team ? -1 : 1, hpF = effHp(u) / u.mhp, home = MAP.bases[u.team], ln = A.lnNow = C && C.ln !== undefined ? C.ln : A.ln || 0, L = MAP.lanes[ln], P = laneProject(L, u.x, u.y); // its lane (or the one its team called it to), and where it is along it
  // King of the hill and a duel (v61). H: the ring; hold: it is by the ring (HILLCPU); leash: walking, but not off the
  // ring. In a duel it never walks home: since v115 the bases neither heal nor hurt there, so it follows the other
  // Pokémon anywhere (until then it waited outside while that one healed at its base, and one a KO up could wait out the clock).
  const H = S.mode === 'hill' ? S.hill : null, hold = !!H && hyp(u.x - H.x, u.y - H.y) < HILLCPU.hold, duel = S.mode === 'duel';
  // The pad, crossing it its way (pads): it walks to a spot well past the pad's middle when that line crosses the pad
  // headed its way, else first to a spot behind the pad. Until v117 it walked to 24 past the middle, so from the base's
  // edge it met the pad too steeply to be thrown and stopped there (or pressed on into the nexus in front of it), and a pad
  // never throws a Pokémon standing still: CPUs stood on their pad for 344 s in six Normal matches.
  const go = function (x, y, near) { A.to = null; const pd = padFor(S, u, x, y); if (pd) { const l = hyp(pd.tx - pd.x, pd.ty - pd.y) || 1, px = (pd.tx - pd.x) / l, py = (pd.ty - pd.y) / l;
      const ex = pd.x + px * (PAD.r + 40), ey = pd.y + py * (PAD.r + 40), hx = ex - u.x, hy = ey - u.y, hl = hyp(hx, hy) || 1, c = clamp(((pd.x - u.x) * hx + (pd.y - u.y) * hy) / hl, 0, hl);
      const on = (hx * px + hy * py) / hl > PAD.dot + 0.1 && hyp(u.x + hx / hl * c - pd.x, u.y + hy / hl * c - pd.y) < PAD.r + u.r * 0.5 - 6;
      x = on ? ex : pd.x - px * (PAD.r + 20); y = on ? ey : pd.y - py * (PAD.r + 20); near = 2; }
    const dx = x - u.x, dy = y - u.y, d = hyp(dx, dy); if (d > (near || 12)) {
    if (D.halt && !pd) A.to = { x: x, y: y, r: near || 12, id: 0 };
    if (MAP.walls) { const w = route(S, u, x, y, true), ex = w.x - u.x, ey = w.y - u.y, l = hyp(ex, ey) || 1; inp.mx = ex / l; inp.my = ey / l; } // around the thickets
    else { inp.mx = dx / d; inp.my = dy / d; }
    if (D.steer) steerAround(S, u, inp, d); } };
  const leash = function (x, y, near) { const dx = x - H.x, dy = y - H.y, d = hyp(dx, dy), R = H.r - 20; if (d > R) { x = H.x + dx / d * R; y = H.y + dy / d * R; } go(x, y, near); };
  const foes = S.mons.filter(function (m) { return m.team !== u.team && !m.dead && dist(m, u) < 700 && !hidden(S, u.team, m); });
  const tower = frontOf(S, 1 - u.team, ln), myFront = frontOf(S, u.team, ln);
  // any enemy tower or nexus that shoots, not only the lane's front one: a fight can drift under the next tower or another lane's
  const towerAt = function (x, y, pad) { for (let i = 0; i < S.structs.length; i++) { const s = S.structs[i]; if (!s.dead && s.team !== u.team && s.k !== 'inhib' && hyp(s.x - x, s.y - y) < towerRange(s) + pad) return s; } return null; };
  const twOn = S.structs.find(function (s) { return !s.dead && s.team !== u.team && s.tgt === u.id && dist(s, u) < towerRange(s) + 30; }) || null, towerOnMe = !!twOn; // an enemy tower aiming at it
  const buffed = S.buff[u.team] > S.t, carry = u.energy / EN_MAX;
  // Strength on each side (fightPow): it and the teammates within 600 that are not running (each for 0.75, as they may
  // not join), 1.4 times that beside its own tower, against the enemies in sight within 600. Whether to fight weighs that
  // by its difficulty and its team's nerve; whether it is outnumbered does not.
  const mates = S.mons.filter(function (m) { return m.team === u.team && !m.dead && m !== u && dist(m, u) < 600; }), allies = mates.length;
  const gaveT = D.hold && !duel ? S.t - (A.gave || -999) : 999; // ticks since it gave ground (gave(), below)
  const around = foes.filter(function (m) { return dist(m, u) < (gaveT < 75 ? 750 : 600); }); // (a step back put one of them out of the count, and it turned and fought the rest: v137)
  const ownTw = S.structs.find(function (s) { return !s.dead && s.team === u.team && s.k !== 'inhib' && dist(s, u) < towerRange(s); }) || null; // its own tower, when it stands in its reach
  let myAll = fightPow(S, u), theirAll = 0;
  mates.forEach(function (m) { if (!(m.ai && m.ai.mode === 'back')) myAll += 0.75 * fightPow(S, m); }); around.forEach(function (m) { theirAll += fightPow(S, m); });
  if (ownTw) myAll *= 1.4;
  // On the hill with both sides by the ring it is never timid (ring, v137): at Easy's nerve of 0.75 neither of two even
  // teams would start, and six healthy Pokémon stood on the ring looking at each other, for ten minutes in the worst match.
  const nerve = Math.max(D.ring && hold && S.mons.some(function (m) { return m.team !== u.team && !m.dead && hyp(m.x - H.x, m.y - H.y) < HILLCPU.hold; }) ? 1 : 0, D.engage * persOf(S, u.team).engage);
  if (D.dodge && dodge(S, u, A, foes, inp)) return out('dodge');
  supportCast(S, u, inp); // a heal for a hurt teammate goes first; whatever it does next, it does as well
  // a score under way that nobody can stop: stand still and finish it
  if (u.scoring && (buffed || !foes.some(function (m) { return dist(m, u) < 420; })) && (!towerOnMe || hpF > 0.35) && hpF > 0.12) return out('scoring');
  // retreat: sooner when carrying a lot, or when a much stronger Pokémon is close
  if (A.mode === 'back' && hpF > 0.95) A.mode = 'lane';
  const hs = A.hs || (A.hs = []); hs.push(S.t, u.hp); while (hs.length > 4 && S.t - hs[2] >= 120) hs.splice(0, 2); // HP about two seconds ago
  const lost = S.t - hs[0] >= 100 ? (hs[1] - u.hp) / u.mhp : 0;
  if (duel) A.mode = 'lane'; // a duel: never home
  else if (hold) { if (hpF < HILLCPU.back) A.mode = 'back'; } // by the ring: it holds on
  else {
    if (lost > 0.3 && hpF < 0.7 && foes.some(function (m) { return dist(m, u) < 450; })) A.mode = 'back'; // losing a fight fast: leave before it is too late
    if (hpF < 0.28 + 0.14 * carry || (hpF < 0.45 + 0.1 * carry && foes.length > 1) || towerOnMe && hpF < 0.6 || (hpF < 0.5 && foes.some(function (m) { return m.lvl >= u.lvl + 2 && dist(m, u) < 450; }))) A.mode = 'back';
    if (hpF < 0.5 && theirAll > 1.4 * myAll && around.some(function (m) { return dist(m, u) < 450; })) A.mode = 'back'; // below half with a stronger side close: before it is too late
  }
  // Bank it (v129, D.bank): with enough energy and a goal it would live to score at, it goes, whoever is in sight, and sees
  // it through unless that turns clearly worse. Until then any enemy in view turned a carrier round: 3 trips in 100 scored.
  const want = scoreWant(S, u, A, hpF, tower, buffed);
  if (D.bank && tower && !S.mode && u.energy >= Math.max(4, want) && (dist(u, tower) < 1000 + 30 * u.energy || buffed) && !(A.mode === 'back' && (inBase(u, u.team) || dist(u, tower) > 700))) {
    const on = S.t - (A.bankT || -999) < 60;
    if (effHp(u) + u.shield > bankCost(S, u, tower) * (on ? D.bank * 0.75 : D.bank)) { A.bankT = S.t; A.jungle = 0;
      const d = dist(u, tower), ch = towerAt(u.x, u.y, 0) ? null : foes.filter(function (m) { return dist(m, u) < u.range + m.r + 8; }).sort(function (x, y) { return x.hp - y.hp; })[0];
      if (d < MAP.zoneR - 15) { inp.mx = inp.my = 0; } else go(tower.x - dir * (MAP.zoneR - 40), tower.y + A.side * 60, 10);
      if (ch) { inp.basic = true; inp.target = ch.id; inp.only = 'mon'; } else lanePoke(S, u, inp);
      if (d < MAP.zoneR + 10) inp.cast = -1; // a move would break the score off
      return out('bank'); } }
  if (A.mode === 'back') {
    if (inBase(u, u.team)) return out('base');
    const near = foes.filter(function (m) { return dist(m, u) < 650; });
    // recall (three seconds standing still): since v115 (recallSafe) it starts one only with no enemy in sight within 1000
    // (and keeps on while none is within 650, as before); before, 239 of 427 recalls were broken off, most by an enemy
    // already in view. In Survival (v117) the horde's wild Pokémon within 500 count too: 82-85% of the allies' recalls
    // were broken by their shots.
    const hordeNear = S.mode === 'survival' && S.units.some(function (w) { return w.horde && !w.dead && dist(w, u) < 500; });
    if (!near.length && !hordeNear && S.t - u.lastHurt > 90 && !(D.recallSafe && !u.recall && S.mons.some(function (m) { return m.team !== u.team && !m.dead && dist(m, u) < 1000 && !hidden(S, u.team, m); }))) { inp.recall = true; return out('recall'); }
    // a berry or an orb on the way, when no enemy is close, none is nearer to it, and no enemy tower covers it
    const orb = nearOrb(S, u, 110), bb = ripeBerry(S, u, 420), first = function (o) { const d = hyp(o.x - u.x, o.y - u.y); return !towerAt(o.x, o.y, 0) && !near.some(function (m) { return hyp(m.x - o.x, m.y - o.y) < d; }); };
    if (bb && first(bb) && !near.some(function (m) { return dist(m, u) < 300; })) go(bb.x, bb.y, 4); else if (orb && first(orb) && !near.some(function (m) { return dist(m, u) < 260; })) go(orb.x, orb.y, 4); else go(home.x, home.y);
    escape(S, u, inp, near, home);
    // keep shooting back at whoever chases (not with a move that would carry it to them), and turn to fight one that is
    // weaker, when no other enemy is in sight within 900 and no tower covers it
    const ch = near.filter(function (m) { return dist(m, u) < u.range + m.r + 40; }).sort(function (x, y) { return x.hp - y.hp; })[0];
    if (ch) { inp.basic = true; inp.target = ch.id; inp.only = 'mon'; if (inp.cast < 0) fightMoves(S, u, ch, inp, true);
      if (near.length === 1 && effHp(ch) < effHp(u) * 0.8 && !towerAt(ch.x, ch.y, 0) && !S.mons.some(function (m) { return m.team !== u.team && !m.dead && m !== ch && dist(m, u) < 900 && !hidden(S, u.team, m); })) return out('turn', fight(S, u, ch, inp, go)); }
    return out('back');
  }
  const bossJob = function () { const b = bossUnit(S, C.camp); if (!b) return false;
    const near = S.mons.filter(function (m) { return m.team === u.team && !m.dead && dist(m, b) < 650; }).length;
    if (D.callSafe && rift(S) && !near && !allies) { // nobody at the den or beside it (v67): not among more enemies than it brings, nor ahead of the team
      if (crowded(S, u.team, b.x, b.y, u)) return false;
      let mt = null, md = 1e9; S.mons.forEach(function (m) { if (m.team !== u.team || m.dead || m === u || !(m.ai && m.ai.call && m.ai.call.k === 'boss')) return; const d = dist(m, b); if (d < md) { md = d; mt = m; } });
      if (mt && dist(u, b) < md - 600) { go(mt.x, mt.y, 200); lanePoke(S, u, inp); return true; } } // it goes to meet the nearest teammate on the way
    if (near < 2 && b.hp > b.mhp * 0.5 && !b.tgt) { go(b.x - (b.x - u.x) / (dist(u, b) || 1) * 420, b.y - (b.y - u.y) / (dist(u, b) || 1) * 420, 30); return true; } // wait at the den for a teammate
    go(b.x, b.y, u.range * 0.7); inp.basic = true; inp.target = b.id; fightMoves(S, u, b, inp); return true; };
  if (C && C.k === 'boss' && !foes.some(function (m) { return dist(m, u) < 300; }) && bossJob()) return out('boss'); // the team's boss before a fight of its own
  // fight: whom, and whether. Each enemy in sight within 520 is weighed (the lowest wins) by how far it is, how hurt, whether
  // it can be finished now, its class (a Defender last), a tower over it, and whether it is the one already being fought.
  const eF = function (m) { return effHp(m) / m.mhp; };
  let foe = null, best = 1e9;
  foes.forEach(function (m) { const d = dist(m, u); if (d >= 520) return;
    const sc = d + 260 * eF(m) - (effHp(m) + m.shield < burst(S, u, m) ? 200 : 0) + (TGT_CLS[m.cls] || 0) + (towerAt(m.x, m.y, 0) ? 220 : 0) - (m.id === A.foe ? 80 : 0) - (D.stop && m.scoring ? 240 : 0) // one scoring at its goal before the rest (v129)
      - (H && hyp(m.x - H.x, m.y - H.y) < H.r + m.r * 0.5 + 20 ? HILLCPU.first : 0); // King of the hill: one on the ring first
    if (sc < best) { best = sc; foe = m; } });
  A.foe = foe ? foe.id : 0;
  // It gave ground (gave(), below) within the last second and a quarter, and as many enemies are still about: it doesn't
  // march straight back in (DIFF hold, v137). Until then it stepped back until the enemy was a hair out of reach of the rule that
  // sent it, went about its business, which was forward, and stepped back again, three or four times a second.
  const wary = gaveT < 75 && foes.filter(function (m) { return dist(m, u) < 800; }).length >= A.gaveN, gave = function (k) { A.gave = S.t; A.gaveN = Math.max(1, around.length); return out(k); };
  // where it would stand to fight m: the enemy tower that covers that spot (true for the enemy base), or null
  const cover = function (m) { const d = dist(m, u) || 1, k = Math.min(1, fightAt(u, m) / d), x = m.x + (u.x - m.x) * k, y = m.y + (u.y - m.y) * k;
    return towerAt(x, y, SHY.pad) || (hyp(x - MAP.bases[1 - u.team].x, y - MAP.bases[1 - u.team].y) < MAP.baseR + 20 ? true : null); };
  // A dive under a tower (a hit on an enemy Pokémon from in its reach turns the tower on it): only for an enemy below a
  // quarter, above half health itself, before the tower aims at it, and while its own minions are in the tower's reach.
  const canDive = function (m, tw) { return tw !== true && hpF > 0.5 && !towerOnMe && eF(m) < 0.25 && hasMinionNear(S, tw, towerRange(tw)); };
  if (foe) {
    const cov = cover(foe), fF = eF(foe), finish = fF < 0.15 && dist(foe, u) < u.range + foe.r + 60; // nearly out, and within its reach
    // an enemy tower is shooting at it mid-fight: out of its reach, unless the enemy is nearly out (with energy to score it stays for the goal)
    if (twOn && !finish && !buffed && u.energy < 4 && S.mode !== 'duel') { const d = dist(u, twOn) || 1, R = towerRange(twOn) + 90; A.jungle = 0;
      go(twOn.x + (u.x - twOn.x) / d * R, twOn.y + (u.y - twOn.y) / d * R); inp.basic = true; inp.target = foe.id; inp.only = 'mon'; fightMoves(S, u, foe, inp, true); return gave('towerOut'); }
    // an enemy that has come into its own tower's reach it fights there (the tower turns on whoever hits it), unless outnumbered (below)
    const sway = !D.hold ? 1 : A.fid === foe.id && S.t - (A.fT || -999) < 45 ? 1.08 : wary ? 0.93 : 1; // a fight it is in is kept, and one it has just left is left, unless the odds move
    const diver = !!ownTw && dist(foe, ownTw) < towerRange(ownTw) && theirAll <= 2 * myAll;
    if (duel || diver || myAll * nerve * sway > (0.8 * theirAll + 0.2 * fightPow(S, foe)) * 0.85 && (!cov || (towerOnMe && finish) || canDive(foe, cov))) return out('fight', fight(S, u, foe, inp, hold ? leash : go));
    // In an enemy tower's reach (hitting the tower, say) with an enemy coming at it that it won't fight there: out of the
    // tower's reach, where it can hit back. With energy to score it stays for the goal, as before.
    const twIn = towerAt(u.x, u.y, SHY.pad);
    if (twIn && !buffed && u.energy < 4 && dist(foe, u) < Math.max(foe.range, 120) + foe.r + 110) { const d = dist(u, twIn) || 1, R = towerRange(twIn) + SHY.pad + 50; A.jungle = 0;
      go(twIn.x + (u.x - twIn.x) / d * R, twIn.y + (u.y - twIn.y) / d * R); return gave('towerIn'); }
  }
  // Outnumbered: the enemies in sight (two or more within 600, or one within 400) are more than twice as strong as its side.
  // It gives ground towards its own tower and holds there, behind it, hitting what comes in reach. With two or more close
  // it runs for home, unless it is beside its tower and they have not come into the tower's reach. A camp or a push can wait.
  if (!duel && theirAll > (wary ? 1.8 : 2) * myAll && (around.length > 1 || around.some(function (m) { return dist(m, u) < 400; }))) {
    // (v122) On the hill, with no towers, it fell back all the way home and sat there while the ring was lost: it waits by
    // the ring on its own side instead, to go back in with the next of its team.
    const hb = S.mode === 'hill' && S.hill ? (function () { const h = S.hill, dx = home.x - h.x, dy = home.y - h.y, d = hyp(dx, dy) || 1, R = Math.min(d, MODES.hill.r + 380); return { x: h.x + dx / d * R, y: h.y + dy / d * R }; })() : null;
    const close = around.filter(function (m) { return dist(m, u) < 450; }), b = ownTw || hb || myFront || home; A.jungle = 0;
    if (close.length > 1 && !(ownTw && !close.some(function (m) { return dist(m, ownTw) < towerRange(ownTw); }))) { go(home.x, home.y); escape(S, u, inp, close, home); }
    else { const bd = hyp(home.x - b.x, home.y - b.y) || 1; go(b.x + (home.x - b.x) / bd * 80, b.y + (home.y - b.y) / bd * 80, 30); }
    const ch = around.filter(function (m) { return dist(m, u) < u.range + m.r + 40; }).sort(function (x, y) { return x.hp - y.hp; })[0];
    if (ch) { inp.basic = true; inp.target = ch.id; inp.only = 'mon'; if (inp.cast < 0) fightMoves(S, u, ch, inp, true); } else lanePoke(S, u, inp);
    return gave('outnumbered');
  }
  // Not a fight to take, and it is close and the healthier or the stronger: back off down its lane, swinging as it goes,
  // as far as its own tower, where it makes its stand. A spot down the lane that is in a wall (behind its base in the
  // Stadium, whose yards are by the field's ends: v118) is its base instead; it pressed against the stand wall.
  if (foe && !ownTw && dist(foe, u) < Math.max(foe.range, 120) + 180 && (eF(foe) > hpF + 0.2 || fightPow(S, foe) > fightPow(S, u) * 1.15)) {
    const bx = u.x - P.tx * dir * 300, by = u.y - P.ty * dir * 300, bw = MAP.walls && blockedAt(MAP, bx, by);
    go(bw ? home.x : bx, bw ? home.y : by); inp.basic = true; inp.target = foe.id; inp.only = 'mon'; fightMoves(S, u, foe, inp, true); return gave('backOff'); }
  // not fighting it, but it is within reach while this one goes about its lane: swing at it (not from under an enemy tower, which would turn on it)
  if (foe && !towerAt(u.x, u.y, SHY.pad)) { if (dist(foe, u) - foe.r < u.range + 8) { inp.basic = true; inp.target = foe.id; } finisher(S, u, foe, inp); }
  if (wary && S.mode !== 'survival' && !towerAt(u.x, u.y, SHY.pad)) { if (!inp.basic) lanePoke(S, u, inp); return out('hold'); } // it has just given ground to them: it stands, and hits what it can reach
  // a duel: find the enemy; Survival: the nearest of the horde, or wait in front of the front tower (below)
  if (S.mode === 'duel') { const e = S.mons.find(function (m) { return m.team !== u.team && !m.dead; }); if (e) { go(e.x, e.y, Math.max(60, u.range * 0.8)); fightMoves(S, u, e, inp); return out('duel'); } }
  if (S.mode === 'survival') { let w = null, wd = 950; for (let i = 0; i < S.units.length; i++) { const o = S.units[i]; if (!o.horde || o.dead) continue; const d = dist(o, u); if (d < wd) { wd = d; w = o; } }
    if (w) { go(w.x, w.y, u.range * 0.8); inp.basic = true; inp.target = w.id; inp.only = ''; fightMoves(S, u, w, inp); return out('wave'); } }
  // the team's call (the Rift): a boss to take together, or an enemy to gank
  if (C && C.k === 'boss' && bossJob()) return out('boss');
  if (C && C.k === 'go') { if (hyp(C.x - u.x, C.y - u.y) > 160) go(C.x, C.y, 120); lanePoke(S, u, inp); return out('go'); } // "on my way": come and stand there
  if (C && C.k === 'gank') { const t = byId(S, C.id); if (t && !t.dead && !hidden(S, u.team, t) && !(D.callSafe && crowded(S, u.team, t.x, t.y, u))) { const cv = dist(t, u) < 700 ? cover(t) : null; if (!cv || canDive(t, cv)) return out('gank', fight(S, u, t, inp, go)); } } // not under its tower
  // Pay Day's coins nearby that it can reach first
  if (S.loot && S.loot.length) { let lp = null, ld = 650; S.loot.forEach(function (o) { const d = hyp(o.x - u.x, o.y - u.y); if (d < ld) { ld = d; lp = o; } });
    if (lp && !foes.some(function (m) { return hyp(m.x - lp.x, m.y - lp.y) < ld - 40; })) { go(lp.x, lp.y, 4); lanePoke(S, u, inp); return out('loot'); } }
  // a berry close by when hurt
  if (hpF < 0.7) { const bb = ripeBerry(S, u, 380), bd = bb ? hyp(bb.x - u.x, bb.y - u.y) : 0; // not one an enemy stands by or is nearer to, nor one under an enemy tower
    if (bb && !towerAt(bb.x, bb.y, 0) && !foes.some(function (m) { const e = hyp(m.x - bb.x, m.y - bb.y); return e < 300 || e < bd; })) { go(bb.x, bb.y, 4); lanePoke(S, u, inp); return out('berry'); } }
  // An enemy with energy to bank is coming at its goal and nobody stands there: the nearest free one goes back to meet it (v129, D.stop)
  if (D.stop && myFront && !S.mode && !rift(S) && hpF > 0.5 && !u.scoring) { const c = raider(S, u.team, myFront);
    if (c && c.by === u.id) { const q = c.m, d = dist(q, myFront) || 1; if (dist(u, myFront) > 160) go(myFront.x + (q.x - myFront.x) / d * 110, myFront.y + (q.y - myFront.y) / d * 110, 20); lanePoke(S, u, inp); if (D.hold || dist(u, myFront) > 160) return out('guard'); } } // there, it waits for it (v137: it went back to its lane, was sent again, and so on)
  // energy on the ground that it can reach first
  const orb = nearOrb(S, u, 340);
  if (orb && !foes.some(function (m) { return hyp(m.x - orb.x, m.y - orb.y) < dist(u, orb) - 30 && m.hp / m.mhp > hpF * 0.8; })) { go(orb.x, orb.y, 4); lanePoke(S, u, inp); return out('orb'); }
  // score (scoreWant)
  // a guarded goal is still worth a try with enough teammates alongside
  const guards = tower ? foes.filter(function (m) { return dist(m, tower) < 380; }).length : 0, open = buffed || !guards || (hpF > 0.6 && allies + 1 > guards);
  if (tower && u.energy >= Math.max(4, want) && open && (dist(u, tower) < 1000 + 30 * u.energy + (D.hold && S.t - (A.goalT || -999) < 60 ? 250 : 0) || buffed)) { A.goalT = S.t; // on its way it keeps on (v137): the pad it goes back for put it a step out of range, and it turned round, and round again
    const zx = tower.x - dir * (MAP.zoneR - 40), zy = tower.y + A.side * 60;
    go(zx, zy, 10);
    if (dist(u, tower) < MAP.zoneR) { inp.mx = inp.my = 0; }
    lanePoke(S, u, inp); return out('goal');
  }
  // a trip to the shop (the Rift, v60): out of danger, on no call, with the coins for its next item (and 400 at least,
  // so not for a first tier alone), it recalls; and it stays in its base until they are spent. Before, a CPU shopped
  // only when it was knocked out or came home hurt, and one that was doing well ended with its coins unspent. In Survival
  // too (v117), with none of the horde within 950 (the rule above) and the next wave not due within 6 s: the sturdiest
  // ally ended with ₽1,600-2,100 unspent.
  if ((rift(S) && !C || S.mode === 'survival' && S.hwAt - S.t > 360) && S.end - S.t > 45 * 60) { const cost = cpuNext(S, u);
    if (cost && u.coin >= cost && inBase(u, u.team)) { inp.mx = inp.my = 0; return out('shop'); }
    if (cost && u.coin >= Math.max(cost, 400) && !foes.length && !buffed && S.t - u.lastHurt > 180 && (u.recall || S.t >= (A.shopT || 0)) && !towerAt(u.x, u.y, 0)) {
      if (!u.recall) A.shopT = S.t + 600; // if it is stopped (a hit, an enemy coming into sight), not again for 10 s
      inp.mx = inp.my = 0; inp.basic = false; inp.recall = true; return out('shopTrip'); } }
  // alone with three or more of the other team out of sight (the Rift's fog, v60): it keeps to its own half
  const mia = rift(S) && !allies && !(C && C.push) && missing(S, u.team, CALL.miaT) >= CALL.mia, ownHalf = function (p) { return hyp(p.x - home.x, p.y - home.y) <= hyp(p.x - MAP.bases[1 - u.team].x, p.y - MAP.bases[1 - u.team].y); };
  // the jungler (on the Rift) clears camps, and helps a lane when none is up
  if (A.role === 'jungle' && !C) { const c = nearestCamp(S, u, 1e9); if (c && !(mia && !ownHalf(c))) { go(c.x, c.y, u.range * 0.7); inp.basic = true; inp.target = c.id; if (c.hp > c.mhp * 0.3) fightMoves(S, u, c, inp); return out('jungle'); } }
  // jungle when the lane is quiet
  const wave = frontMinion(S, u.team, ln);
  // On the Rift the camps are the jungler's: laners leave them alone unless their team has no jungler (3 v 3)
  const mine = !rift(S) || A.role === 'jungle' || !S.mons.some(function (m) { return m.team === u.team && m.role === 'jungle'; });
  const camp0 = mine ? nearestCamp(S, u) : null, camp = camp0 && mia && !ownHalf(camp0) ? null : camp0, jungling = A.jungle > S.t; // A.jungle: the tick until which it keeps at a camp
  if (camp && (dist(camp, u) < 520 || jungling) && (!wave || Math.abs(laneS(L, wave) - P.s) > 600 || jungling)) { if (!jungling) A.jungle = S.t + 420; go(camp.x, camp.y, u.range * 0.7); inp.basic = true; inp.target = camp.id; if (camp.hp > camp.mhp * 0.3) fightMoves(S, u, camp, inp); return out('camp'); }
  if (pushTower(S, u, inp, go)) return out('push');
  // farm the lane behind your own minions
  let px; // distances along its lane
  const ts = tower ? laneS(L, tower) : 0;
  if (wave) px = laneS(L, wave) - dir * (u.range > 100 ? 130 : 50);
  else if (C && C.push && tower) px = ts - dir * (towerRange(tower) + 160); // pushing: wait for the next wave just outside the enemy tower
  else px = (myFront ? laneS(L, myFront) : laneS(L, home)) + dir * 120;
  if (tower && !hasMinionNear(S, tower, towerRange(tower)) && dir * (px - (ts - dir * (towerRange(tower) + 40))) > 0) px = ts - dir * (towerRange(tower) + 40); // never stand under the enemy tower alone
  if (mia && dir * (px - L.len / 2) > -100) px = L.len / 2 - dir * 100; // not past the middle of its lane
  const at = lanePoint(L, px, A.side * 50); go(at.x, at.y, 24);
  lanePoke(S, u, inp);
  const mt = inp.basic && inp.target ? byId(S, inp.target) : null, by = D.hold && hyp(at.x - u.x, at.y - u.y) < 260; // by its spot in the lane
  // the minion it means to hit is just out of its reach (lanePoke looks a little beyond it): it steps up to it, unless an
  // enemy tower covers it (reach, v115). Until then a melee laner on the Rift stood idle for 13% of its lane time, about
  // 19 px short.
  // Since v137 (hold) only by its spot in the lane, and once it has the minion in reach it stays and hits it: on its way
  // elsewhere it turned back for every minion it passed, and by its spot it stepped up and back between the two, for as
  // long as the minion lived.
  if (D.reach && mt && mt.k === 'min' && (by || !D.hold) && !towerAt(mt.x, mt.y, 0)) { if (dist(u, mt) - mt.r >= u.range + 8) go(mt.x, mt.y, u.range + mt.r); else if (by) { inp.mx = inp.my = 0; A.to = null; } }
  return out('lane');
}
// What a CPU would buy next at the shop (as cpuShop does), as its cost: 0 when there is nothing left to buy.
function cpuNext(S, u) {
  const B = u.ai.build || cpuBuild(u, S);
  if (u.items.length < ITEM_SLOTS) { for (let i = 0; i < B.length; i++) if (!itemB(u, B[i])) return itemCost(u, B[i]); return 0; }
  const lo = cpuUp(u, B);
  return lo ? itemCost(u, lo.k) : 0;
}
// The energy it waits for before it scores: the riskier it is to keep carrying (low health, the final stretch, a buff to
// use), the less; less too with a bounty on the enemy goal (the team is 20 points behind: v60), and when it is near one.
function scoreWant(S, u, A, hpF, tower, buffed) {
  let want = A.scoreAt * (0.45 + 0.55 * hpF) * (S.stretch ? 0.6 : 1);
  if (buffed) want = Math.min(want, 6);
  if (goalBounty(S, u.team) > 0) want *= 0.6;
  return tower && dist(u, tower) < 520 ? Math.min(want, 10) : want;
}
// The enemy most likely to score next at a team's goal f: in sight, carrying 12 or more, nearer the goal than 900 and headed
// for it, with none of the team within 420 of the goal; and which CPU should meet it (the nearest that can be there first).
function raider(S, team, f) {
  let m = null; for (let i = 0; i < S.mons.length; i++) { const q = S.mons[i]; if (q.dead) continue; const d = dist(q, f);
    if (q.team === team) { if (d < 420) return null; continue; }
    if (q.energy < 12 || d > 900 || hidden(S, team, q) || (m && m.energy >= q.energy)) continue;
    if (d < MAP.zoneR + 60 || q.moving && (f.x - q.x) * q.fx + (f.y - q.y) * q.fy > 0.6 * d) m = q; }
  if (!m) return null;
  let by = 0, bd = 1100; for (let i = 0; i < S.mons.length; i++) { const q = S.mons[i]; if (q.dead || q.team !== team || !q.ai || q.ai.mode === 'back' || q.hp < q.mhp * 0.5) continue; const d = dist(q, f); if (d < bd) { bd = d; by = q.id; } }
  return by ? { m: m, by: by } : null;
}
function nearOrb(S, u, r) { let b = null, bd = r; if (u.energy >= EN_MAX) return null; for (let i = 0; i < S.orbs.length; i++) { const o = S.orbs[i], d = hyp(o.x - u.x, o.y - u.y); if (d < bd && !inBase(o, 1 - u.team)) { bd = d; b = o; } } return b; }
// Running home with enemies close: leap, dash or burrow towards home, or shield, speed up or heal.
function escape(S, u, inp, near, home) {
  if (!near.some(function (m) { return dist(m, u) < 380; })) return;
  if (inp.cast >= 0) return;
  const d = hyp(home.x - u.x, home.y - u.y) || 1, wl = hyp(inp.mx, inp.my), dx = MAP.walls && wl ? inp.mx / wl : (home.x - u.x) / d, dy = MAP.walls && wl ? inp.my / wl : (home.y - u.y) / d; // the way it is walking home, around the thickets
  for (let s = 0; s < 2; s++) {
    const mv = u.mv[s]; if (!mv || u.cds[s] > 0) continue; const k = mv.k;
    if (k === 'leap' || k === 'air' || k === 'burrow' || k === 'blink') { inp.cast = s; inp.aim = { x: dx, y: dy, d: Math.min(mv.q.reach, d) }; return; }
    if (k === 'wall') { let c = null, cd = 1e9; near.forEach(function (m) { const e = dist(m, u); if (e < cd) { cd = e; c = m; } }); if (c && cd < 320) { inp.cast = s; inp.aim = { x: (c.x - u.x) / cd, y: (c.y - u.y) / cd, d: cd / 2 }; return; } }
    if (k === 'dash') { inp.cast = s; inp.aim = { x: dx, y: dy }; return; }
    if (k === 'guard' || k === 'haste' || (k === 'heal' && u.hp < u.mhp * 0.7)) { inp.cast = s; return; }
  }
}
// A move winding up that would hit it: step out of the way (away from the caster or its landing spot, or sideways off its line).
// Each wind-up is judged once, so how often it dodges is the difficulty's dodge chance.
function dodge(S, u, A, foes, inp) {
  // not out of a move's way into a wall, off the map or under an enemy tower: another way, if one is clear
  const bad = function (px, py) { const p = { x: u.x + px * 70, y: u.y + py * 70 }; return p.x < 40 || p.x > MAP.W - 40 || p.y < 50 || p.y > MAP.H - 40 || !!(MAP.walls && blockedAt(MAP, p.x, p.y)) || (towerNear(S, u, p) && !towerNear(S, u, u)); };
  const way = function (px, py, line) { if (!bad(px, py)) return [px, py]; if (line) return bad(-px, -py) ? [px, py] : [-px, -py]; return !bad(-py, px) ? [-py, px] : !bad(py, -px) ? [py, -px] : [px, py]; };
  for (let i = 0; i < foes.length; i++) {
    const m = foes[i], C = m.cast; if (!C || C.t < 4 || A.dseen === C) continue;
    A.dseen = C; if (rnd() >= dodgeOf(S, u)) continue;
    const q = C.mv.q, k = C.mv.k; let px = 0, py = 0, line = false;
    if (k === 'air' || k === 'leap' || k === 'burrow' || k === 'rain' || k === 'blink' || k === 'wall') { const dx = u.x - C.tx, dy = u.y - C.ty, d = hyp(dx, dy); if (d > (q.r || 100) + u.r + 12) continue; px = d ? dx / d : 1; py = d ? dy / d : 0; }
    else if (k === 'nova' || k === 'rally' || k === 'melee' || k === 'flurry' || k === 'cone') { const dx = u.x - m.x, dy = u.y - m.y, d = hyp(dx, dy); if (d > (k === 'nova' || k === 'rally' ? q.r : q.range) + u.r + 12) continue; px = d ? dx / d : 1; py = d ? dy / d : 0; }
    else { const dx = u.x - m.x, dy = u.y - m.y, along = dx * C.ax + dy * C.ay, side = dx * C.ay - dy * C.ax, reach = k === 'beam' ? q.len : k === 'dash' ? q.spd * q.t : k === 'erupt' ? 60 + q.n * 64 : q.range;
      if (along < 0 || along > reach + 40 || Math.abs(side) > (q.w || q.r || 20) + u.r + 16) continue;
      const sg = side >= 0 ? 1 : -1; px = C.ay * sg; py = -C.ax * sg; line = true; }
    const w = way(px, py, line); inp.mx = w[0]; inp.my = w[1]; A.think = C.t + 4; return true;
  }
  for (let i = 0; i < S.zones.length; i++) { // a barrage or eruption about to land on it: step out of the circle
    const z = S.zones[i]; if (z.team === u.team || z.t < 4) continue; const dx = u.x - z.x, dy = u.y - z.y, d = hyp(dx, dy); if (d > z.r + u.r + 8) continue;
    const seen = z.dg || (z.dg = {}); if (seen[u.id]) continue; seen[u.id] = 1; if (rnd() >= dodgeOf(S, u)) continue;
    const w = way(d ? dx / d : 1, d ? dy / d : 0, false); inp.mx = w[0]; inp.my = w[1]; A.think = Math.min(z.t, 20) + 2; return true;
  }
  return false;
}
// How far from foe it wants to stand: a melee Pokémon up close, a ranged one inside its reach, and at the very end of it
// against an enemy Pokémon with a shorter reach, which then has to walk through its shots (kiting).
function fightAt(u, foe) { return u.range <= 100 ? 40 : foe.k === 'mon' && foe.range < u.range - 40 ? u.range + foe.r - 4 : u.range - 30; }
const KITE = { look: 320, side: 0.55 };
function fight(S, u, foe, inp, go) {
  const d = dist(u, foe), want = fightAt(u, foe), kite = u.range > 100 && want > u.range;
  if (foe.k === 'mon') { u.ai.fT = S.t; u.ai.fid = foe.id; } // the last time it took up a fight with an enemy Pokémon (cpuItem's X Attack)
  if (d > want) { go(foe.x, foe.y); if (u.ai.to && u.ai.to.x === foe.x && u.ai.to.y === foe.y) u.ai.to = { x: 0, y: 0, r: want, id: foe.id }; } // (not where a leash keeps it short of the enemy)
  else if (u.range > 100 && d < want - (kite ? 30 : 80)) { // too close: step away from it, or towards home when that way is a wall, the map's edge or an enemy tower
    const l = d || 1, home = MAP.bases[u.team], hd = hyp(home.x - u.x, home.y - u.y) || 1, ax = (u.x - foe.x) / l, ay = (u.y - foe.y) / l; let x = u.x + ax * 120, y = u.y + ay * 120;
    const bad = function (x, y) { return x < 40 || x > MAP.W - 40 || y < 50 || y > MAP.H - 40 || (MAP.walls && blockedAt(MAP, x, y)) || towerNear(S, u, { x: x, y: y }); };
    // In the Stadium (v118) its yard is by the wall at the end of the field, so home was the corner it was backed into:
    // there ranged Pokémon won 31% of their CPU duels with melee ones (in 2,332 duels, shots not cut), against 55% on
    // Skirmish's long lane. There it weighs the ways from straight away to 120 degrees off it, either side, by the room
    // ahead (to KITE.look) and how much they lead away, and takes the best: along a wall rather than into it, and round
    // the field (45% with this).
    if (MAP.field) { let best = -1; for (let a = -4; a <= 4; a++) { const r = a * 0.5236, c = Math.cos(r), n = Math.sin(r), rx = ax * c - ay * n, ry = ax * n + ay * c;
        let f = 0; while (f < KITE.look && !bad(u.x + rx * (f + 40), u.y + ry * (f + 40))) f += 40;
        const sc = f * (KITE.side + (1 - KITE.side) * c); if (sc > best) { best = sc; x = u.x + rx * 120; y = u.y + ry * 120; } } }
    else if (bad(x, y)) { x = u.x + (home.x - u.x) / hd * 120; y = u.y + (home.y - u.y) / hd * 120; }
    go(x, y); if (u.ai.to) u.ai.to = { x: 0, y: 0, r: 4 - want, id: foe.id }; }
  inp.basic = true; inp.target = foe.id; fightMoves(S, u, foe, inp);
  return inp;
}
// The moves to use on foe now. hold: not one that would carry it to foe (while it backs away).
const CARRY = { dash: 1, leap: 1, air: 1, burrow: 1, blink: 1 };
// The cast of move s (2: the Ultimate) at foe: at where a walking enemy Pokémon will be when the move is out, or at the
// spot (px, py) if one is given.
function aimAt(S, u, foe, s, inp, px, py) {
  const mv = s === 2 ? u.ultMv : u.mv[s], q = mv.q, k = mv.k, d = dist(u, foe); let tx = foe.x, ty = foe.y;
  if (px !== undefined) { tx = px; ty = py; }
  else if (foe.k === 'mon' && foe.moving && !foe.dash && !foe.air && !foe.cast && !stunned(foe)) {
    const T = Math.min(40, (q.wind || 0) + (k === 'shot' || k === 'multi' || k === 'hex' || k === 'hook' ? d / (q.spd || 10) : k === 'rain' ? 18 : k === 'air' || k === 'leap' || k === 'burrow' ? q.T * 0.6 : 0)), sp = walkSpeed(S, foe) * 0.8;
    tx += foe.fx * sp * T; ty += foe.fy * sp * T; }
  const dx = tx - u.x, dy = ty - u.y, l = hyp(dx, dy) || 1; inp.cast = s; inp.aim = { x: dx / l, y: dy / l, d: l, id: foe.id };
}
// Whether tgt can be given status k now: it doesn't have it, and its types and ability let it (as applyStatus has it).
function canAil(tgt, k) {
  if (isStruct(tgt) || tgt.sts[k] > 0) return false;
  const im = STIMM[k]; if (im && tgt.ty.some(function (t) { return im.indexOf(t) >= 0; })) return false;
  const a = ab(tgt); if (a && a.e === 'immune' && a.s.indexOf(k) >= 0) return false;
  return !((k === 2 || k === 3) && (tgt.ccImm > 0 || stunned(tgt)));
}
// About how many full hits a move of each kind lands on the one it is aimed at: a flurry's swings, a beam's ticks, a
// volley's shots and an Ultimate's falling or erupting patches don't all connect.
const HITS = { flurry: 1.5, beam: 1.2, multi: 0.9 }, ULT_HITS = { flurry: 1.4, beam: 1.2, rain: 1.1, erupt: 1.2 };
function mvEst(S, u, m, mv) { return estDmg(S, u, m, hitOpts(u, mv)) * ((mv.ult ? ULT_HITS : HITS)[mv.k] || 1); }
// How many enemy Pokémon its Ultimate would catch aimed at foe, and the spot to aim at: one that falls on a spot goes
// between foe and the nearest other it can reach both of; the rest go at foe.
function ultCatch(S, u, foe) {
  const q = u.ultMv.q, k = u.ultMv.k, R = k === 'rain' ? 120 : k === 'air' || k === 'leap' || k === 'burrow' ? q.r : 0;
  const rest = S.mons.filter(function (m) { return m.team !== u.team && !m.dead && m !== foe && !m.air && !hidden(S, u.team, m); });
  if (R) { let o = null, od = R * 1.6; rest.forEach(function (m) { const e = dist(m, foe); if (e < od) { od = e; o = m; } });
    const x = o ? (foe.x + o.x) / 2 : foe.x, y = o ? (foe.y + o.y) / 2 : foe.y;
    return { x: x, y: y, spot: !!o, n: 1 + rest.filter(function (m) { return hyp(m.x - x, m.y - y) < R + m.r; }).length }; }
  if (k === 'nova' || k === 'rally') return { n: 1 + rest.filter(function (m) { return dist(m, u) < q.r + m.r; }).length };
  if (k === 'shot') return { n: 1 }; // stops at the first it hits
  const dx = foe.x - u.x, dy = foe.y - u.y, l = hyp(dx, dy) || 1, ux = dx / l, uy = dy / l, reach = k === 'beam' ? q.len : k === 'dash' ? q.spd * q.t : k === 'erupt' ? 60 + q.n * 64 : q.range, w = k === 'beam' ? q.w : k === 'erupt' ? q.r : 24;
  return { n: 1 + rest.filter(function (m) { if (k === 'cone' || k === 'flurry') return inArc(u, m, q.range, ux, uy, k === 'cone' ? q.half : q.arc);
    const px = m.x - u.x, py = m.y - u.y, along = px * ux + py * uy; return along > 0 && along < reach && Math.abs(px * uy - py * ux) < w + m.r; }).length };
}
// Whether to use its damaging Ultimate on foe now, and where (v58). It recharges in a minute or so, so it is for any
// fight that matters, by what it would do (mvEst): it would knock foe out; it catches two or more enemy Pokémon; foe is
// below 70% and it takes a fifth of what foe has left; or it takes 30% of what a healthier foe has left, in a fight it
// has taken up (not while it backs away: hold) or when it is about to go down anyway. A boss in reach gets it, as
// before, and so does a Survival horde's boss or a crowd of the horde (three within 220, foe counted: v117; Survival
// allies cast it 0 times, holding it full 93% of the time). Never minions or small camps, an enemy in the air or under
// ground or out of sight, nor one whose shield would soak it all. A CPU below a quarter of its health uses it on
// anything it would hurt (v117: 9-14% of duel KOs were of a CPU holding a full damaging Ultimate).
function ultNow(S, u, foe, hold) {
  const mv = u.ultMv, q = mv.q, d = dist(u, foe);
  if (mv.k === 'rally' || d >= q.range || (hold && CARRY[mv.k])) return null; // the team heal goes by supportCast's rule
  if (foe.k !== 'mon') return foe.boss || foe.hb || foe.horde && S.units.filter(function (w) { return w.horde && !w.dead && dist(w, foe) < 220; }).length >= 3 ? {} : null;
  if (foe.air || hidden(S, u.team, foe)) return null;
  const est = mvEst(S, u, foe, mv), sh = foe.shield || 0, left = effHp(foe) + sh, C = ultCatch(S, u, foe), aim = C.spot ? { x: C.x, y: C.y } : {};
  if (C.n >= 2) return aim;
  if (sh >= est) return null;
  if (est >= left * 0.9) return {};
  if (effHp(foe) < foe.mhp * 0.7 && est >= left * 0.2) return {};
  return est >= left * 0.3 && (!hold || effHp(u) < u.mhp * 0.25) || effHp(u) < u.mhp * 0.25 && est > 0 ? {} : null;
}
// Whether something can hit it now: an enemy Pokémon within its own reach of it, the wild Pokémon it is fighting, or an
// enemy tower aiming at it.
function underFire(S, u, foe) {
  if (foe.k !== 'mon' && !isStruct(foe) && dist(foe, u) < (foe.range || 80) + u.r + 50) return true;
  for (let i = 0; i < S.mons.length; i++) { const m = S.mons[i]; if (m.team !== u.team && !m.dead && dist(m, u) < m.range + u.r + 50 && !hidden(S, u.team, m)) return true; }
  return S.structs.some(function (s) { return !s.dead && s.team !== u.team && s.tgt === u.id; });
}
// The moves to use on foe now. hold: not one that would carry it to foe, or pull foe to it (while it backs away).
// Since v58 each ready move is weighed by what it is for, and the best is used (they went by slot before): a heal when it
// is below 70% (or to shake off a status); a shield when something can hit it; a status move on one that can take the
// status and doesn't have it; a power-up when its hits are about to land, a speed-up to close in or get away; and a
// damaging move by what it would do, most of all if it would knock foe out.
function fightMoves(S, u, foe, inp, hold) {
  if (inp.cast >= 0) return;
  const d = dist(u, foe);
  if (u.ultOn && u.ult >= 100 && u.ultMv.k !== 'rally' && !(hold && CARRY[u.ultMv.k]) && rnd() < u.ai.D.ult) { const U = ultNow(S, u, foe, hold); if (U) { aimAt(S, u, foe, 2, inp, U.x, U.y); return; } }
  const hpF = effHp(u) / u.mhp, left = effHp(foe) + (foe.shield || 0), mon = foe.k === 'mon'; let bs = 0, bi = -1, shot = null;
  for (let s = 0; s < 2; s++) { const mv = u.mv[s]; if (!mv || u.cds[s] > 0 || (hold && (CARRY[mv.k] || mv.k === 'hook'))) continue;
    const r = moveRange(mv), k = mv.k; let v = 0;
    if (k === 'heal') v = hpF < 0.7 || (hpF < 0.9 && (u.sts[1] > 0 || u.sts[4] > 0 || u.sts[5] > 0)) ? 3 : 0;
    else if (k === 'guard') { if (shot === null) shot = underFire(S, u, foe); v = shot ? 2.6 : 0; }
    else if (k === 'haste') v = hold ? 2.4 : d > u.range + foe.r + 30 ? 2 : 0;
    else if (r > 5000) v = !hold && d < Math.max(u.range, 150) + foe.r + 90 ? 2.2 : 0; // a power-up
    else if (d >= r || (mon && foe.air)) v = 0;
    else if (k === 'hex') v = mon || foe.boss ? (canAil(foe, mv.ail || 1) ? 2.4 : 0) : 0.8;
    else if (k === 'blink' && !(mv.p > 0)) v = d > u.range + foe.r + 40 ? 1 : 0;
    else { const e = mvEst(S, u, foe, mv); v = e >= left ? 3.5 : 1 + Math.min(1, e / Math.max(1, left)); }
    if (v > bs) { bs = v; bi = s; } }
  if (bi < 0) return;
  if (moveRange(u.mv[bi]) > 5000) inp.cast = bi; else aimAt(S, u, foe, bi, inp);
}
// An enemy in reach that it isn't fighting (it is the weaker, or about its lane): a move or the Ultimate that would
// knock it out is still used, from where it stands.
function finisher(S, u, foe, inp) {
  if (inp.cast >= 0 || foe.k !== 'mon' || foe.air || hidden(S, u.team, foe)) return;
  const d = dist(u, foe), left = effHp(foe) + (foe.shield || 0);
  for (let s = 0; s < 2; s++) { const mv = u.mv[s]; if (!mv || u.cds[s] > 0 || !(mv.p > 0) || CARRY[mv.k] || mv.k === 'hook' || d >= moveRange(mv)) continue;
    if (mvEst(S, u, foe, mv) >= left) { aimAt(S, u, foe, s, inp); return; } }
  if (u.ultOn && u.ult >= 100 && u.ultMv.k !== 'rally' && !CARRY[u.ultMv.k] && d < u.ultMv.q.range && mvEst(S, u, foe, u.ultMv) * 0.9 >= left && rnd() < u.ai.D.ult) aimAt(S, u, foe, 2, inp);
}
// A heal for teammates close by: one below 60% (counting the burn and poison still to come), or one asleep, frozen or
// paralysed with an enemy near it, as a heal also cleanses. And the team-heal Ultimate when two or more of the team
// are below half within its reach (itself included), or to save itself below 30% with an enemy near. This is the only
// rule the team heal goes by: an enemy being hurt is no reason for it (it was one until v58).
function supportCast(S, u, inp) {
  const by = function (m, r) { return m.team === u.team && !m.dead && dist(m, u) < r; }, foeBy = function (m) { return S.mons.some(function (e) { return e.team !== u.team && !e.dead && dist(e, m) < 420 && !hidden(S, u.team, e); }); };
  const low = function (r, k) { return S.mons.filter(function (m) { return by(m, r) && effHp(m) < m.mhp * k; }); };
  for (let s = 0; s < 2; s++) { const mv = u.mv[s]; if (!mv || mv.k !== 'heal' || u.cds[s] > 0) continue;
    if (low(240, 0.6).some(function (m) { return m !== u; }) || S.mons.some(function (m) { return m !== u && by(m, 240) && (m.sts[1] > 0 || m.sts[2] > 0 || m.sts[3] > 0) && foeBy(m); })) { inp.cast = s; return; } }
  if (u.ultOn && u.ult >= 100 && u.ultMv && u.ultMv.k === 'rally' && (low(u.ultMv.q.ally, 0.5).length >= 2 || (effHp(u) < u.mhp * 0.3 && foeBy(u)))) inp.cast = 2;
}
function lanePoke(S, u, inp) {
  // last-hit low minions, otherwise hit whatever is closest; use a move on a crowd now and then
  let low = null, near = 0, high = null;
  for (let i = 0; i < S.units.length; i++) { const w = S.units[i]; if (w.dead || w.team === u.team || w.k !== 'min') continue; const d = dist(u, w); if (d < u.range + 60) { near++; if (!low || w.hp < low.hp) low = w; if (!high || w.hp > high.hp) high = w; } }
  // On the Rift a support leaves the last hit to the laner beside it, as its coins go to whoever lands it (v60): it hits
  // the healthiest minion, and none that its hit could finish.
  if (low && rift(S) && u.ai && u.ai.role === 'support' && S.mons.some(function (m) { return m.team === u.team && !m.dead && m !== u && m.role !== 'support' && m.role !== 'jungle' && dist(m, u) < 600; })) {
    low = high.hp > 1.6 * estDmg(S, u, high, { t: -1, sp: u.spa > u.atk, pow: 30 + 2.6 * (u.lvl - 1), kind: 'basic' }) ? high : null; if (!low) return; }
  if (low) { inp.basic = true; inp.target = low.id; if (near >= 3 && !u.scoring && inp.cast < 0 && rnd() < 0.2) { for (let s = 0; s < 2; s++) { const mv = u.mv[s]; if (mv && u.cds[s] <= 0 && moveRange(mv) < 5000 && mv.p > 0) { inp.cast = s; break; } } } }
  else { const f = frontOf(S, 1 - u.team, u.ai ? u.ai.ln : undefined); if (f && exposed(S, f) && dist(u, f) < u.range + f.r + 10) { inp.basic = true; inp.target = f.id; } }
}
// When your own minions are under the enemy tower and it is shooting them, walk in and hit the tower.
function pushTower(S, u, inp, go) {
  const ln = u.ai.lnNow || 0, f = frontOf(S, 1 - u.team, ln); if (!f || !exposed(S, f)) return false;
  const R = towerRange(f), t = f.tgt ? byId(S, f.tgt) : null;
  if (!t || t.k !== 'min' || t.team !== u.team || !hasMinionNear(S, f, R) || dist(u, f) > R + 260) return false;
  if (S.mons.some(function (m) { return m.team !== u.team && !m.dead && dist(m, f) < R + 60 && !hidden(S, u.team, m); }) && u.hp < u.mhp * 0.6) return false;
  const dir = u.team ? -1 : 1, L = MAP.lanes[ln], T = lanePoint(L, f.s !== undefined ? f.s : dir > 0 ? L.len : 0), k = u.range > 100 ? u.range * 0.8 : f.r + 50, sd = u.ai.side * 40; // stand off along the lane, a little to its side
  go(f.x - T.tx * dir * k + T.nx * sd, f.y - T.ty * dir * k + T.ny * sd, 14);
  if (dist(u, f) < u.range + f.r + 10) { inp.basic = true; inp.target = f.id; }
  return true;
}
// A team's minion furthest along a lane, and how far along a lane a unit is (a structure knows; others are projected).
function frontMinion(S, team, ln) { let f = null, fs = 0; const dir = team ? -1 : 1, L = MAP.lanes[ln || 0]; for (let i = 0; i < S.units.length; i++) { const w = S.units[i]; if (w.dead || w.k !== 'min' || w.team !== team || (w.ln || 0) !== (ln || 0)) continue; const ws = laneAt(L, w.x, w.y); if (!f || (ws - fs) * dir > 0) { f = w; fs = ws; } } return f; }
function laneS(L, w) { return w.s !== undefined && w.ln !== undefined && MAP.lanes[w.ln] === L ? w.s : laneAt(L, w.x, w.y); }
function nearestCamp(S, u, max) { let b = null, bd = 1e9; for (let i = 0; i < S.units.length; i++) { const w = S.units[i]; if (w.dead || w.k !== 'wild') continue; if (w.boss && S.mons.filter(function (m) { return m.team === u.team && !m.dead && dist(m, w) < 500; }).length < 2 && u.lvl < 9) continue; const d = dist(u, w); if (d < bd) { bd = d; b = w; } } return b && bd < (max || 1100) ? b : null; }

// ----- saving a match mid-way (v49) -----
// A match is S, plus the random seed, the next unit id and the map. snapshot() writes them as JSON: the game's own tables
// (Pokémon, moves, maps, difficulties...) by where they are, an object met twice by reference (a shot's source, say), and
// what JSON can't hold (undefined, Infinity, NaN, typed arrays, sets, maps) tagged; a key starting with $ gets one more.
// restore() rebuilds it, so a resumed match plays on exactly as it would have (tests/save.test.js checks this).
const SNAP_V = 1;
function isUnit(o) { return o.cutBT !== undefined && o.sts !== undefined && o.alen !== undefined; } // (a unit, or one as saved)
function isShot(o) { return o.vx !== undefined && o.src !== undefined && o.team !== undefined; }
function likeNew(v) { return isUnit(v) ? new Unit() : isShot(v) ? new Shot() : {}; }
const UNSAVED = { rf: 1, rfM: 1 }; // what the drawing keeps on a unit (js/main.js, js/life.js)
let SNAP_REG = null;
function snapRoots() { return { MOVES: MOVES, BYDEX: BYDEX, MAPS: MAPS, DIFF: DIFF, CLS: CLS, WILD: WILD, RWILD: RWILD, RIFT: RIFT, LEGENDARY: LEGENDARY, LEGEND_SK: LEGEND_SK, BITEMS: BITEMS, ITEMS: ITEMS, ABIL: ABIL, AB_OF: AB_OF, STATUS: STATUS, MUTATORS: MUTATORS, BRAWL: BRAWL, MODES: MODES, HORDE: HORDE, EVENTS: EVENTS, MINION: MINION, UNLOCK: UNLOCK, RIDE: RIDE, ROLES: ROLES, EVO: EVO }; }
function snapReg() {
  if (SNAP_REG) return SNAP_REG;
  const reg = new Map(), roots = snapRoots(), stack = [];
  Object.keys(roots).forEach(function (k) { stack.push([roots[k], [k]]); });
  while (stack.length) { const e = stack.pop(), o = e[0]; if (!o || (typeof o !== 'object' && typeof o !== 'function') || reg.has(o)) continue; reg.set(o, e[1]);
    if (typeof o === 'function' || ArrayBuffer.isView(o) || o instanceof Set || o instanceof Map) continue;
    const ks = Object.keys(o); for (let i = 0; i < ks.length; i++) stack.push([o[ks[i]], e[1].concat(ks[i])]); }
  return (SNAP_REG = reg);
}
function snapshot(S) {
  const reg = snapReg(), seen = new Map(), twice = new Set();
  (function count(o) { if (!o || typeof o !== 'object' || reg.has(o)) return; if (seen.has(o)) { twice.add(o); return; } seen.set(o, 0);
    if (ArrayBuffer.isView(o)) return; if (o instanceof Set) { o.forEach(count); return; } if (o instanceof Map) { o.forEach(function (v, k) { count(k); count(v); }); return; }
    const ks = Object.keys(o); for (let i = 0; i < ks.length; i++) if (UNSAVED[ks[i]] !== 1) count(o[ks[i]]); })(S);
  const ids = new Map();
  const enc = function (o) {
    if (o === undefined) return { $u: 1 };
    if (typeof o === 'number') return isFinite(o) ? o : { $n: String(o) };
    if (o === null || typeof o !== 'object' && typeof o !== 'function') return o;
    if (reg.has(o)) return { $s: reg.get(o) };
    if (typeof o === 'function') throw new Error('snapshot: a function in the match');
    if (ids.has(o)) return { $r: ids.get(o) };
    let v;
    const id = twice.has(o) ? ids.size : -1; if (id >= 0) ids.set(o, id);
    if (ArrayBuffer.isView(o)) v = { $t: o.constructor.name, d: Array.prototype.slice.call(o) };
    else if (o instanceof Set) { v = { $set: [] }; o.forEach(function (x) { v.$set.push(enc(x)); }); }
    else if (o instanceof Map) { v = { $map: [] }; o.forEach(function (x, k) { v.$map.push([enc(k), enc(x)]); }); }
    else if (Array.isArray(o)) { v = new Array(o.length); for (let i = 0; i < o.length; i++) v[i] = enc(o[i]); }
    else { v = {}; const ks = Object.keys(o), un = isUnit(o) || isShot(o); for (let i = 0; i < ks.length; i++) if (!(un && o[ks[i]] === undefined) && UNSAVED[ks[i]] !== 1) v[ks[i].charAt(0) === '$' ? '$' + ks[i] : ks[i]] = enc(o[ks[i]]); } // (what a unit or a shot never had is left out)
    return id >= 0 ? { $i: id, $v: v } : v;
  };
  return JSON.stringify({ v: SNAP_V, seed: seed, uid: UID, S: enc(S) });
}
function restore(json) {
  const J = typeof json === 'string' ? JSON.parse(json) : json; if (!J || J.v !== SNAP_V) throw new Error('snapshot: not one this version can read');
  const roots = snapRoots(), ids = [];
  const at = function (path) { let o = roots[path[0]]; for (let i = 1; i < path.length; i++) { if (o === undefined || o === null) throw new Error('snapshot: no ' + path.join('.')); o = o[path[i]]; } if (o === undefined) throw new Error('snapshot: no ' + path.join('.')); return o; };
  const dec = function (v) {
    if (v === null || typeof v !== 'object') return v;
    if (Array.isArray(v)) return fill([], v);
    if (v.$u) return undefined;
    if (v.$n !== undefined) return Number(v.$n);
    if (v.$s) return at(v.$s);
    if (v.$r !== undefined) return ids[v.$r];
    if (v.$i !== undefined) { const x = v.$v; let o;
      if (Array.isArray(x)) o = []; else if (x.$t) o = new (globalThis[x.$t])(x.d); else if (x.$set) o = new Set(); else if (x.$map) o = new Map(); else o = likeNew(x);
      ids[v.$i] = o; return fill(o, x); }
    return fill(v.$t || v.$set || v.$map ? null : likeNew(v), v);
  };
  const fill = function (o, x) {
    if (x.$t) return o || new (globalThis[x.$t])(x.d);
    if (x.$set) { const s2 = o || new Set(); x.$set.forEach(function (e) { s2.add(dec(e)); }); return s2; }
    if (x.$map) { const m2 = o || new Map(); x.$map.forEach(function (e) { m2.set(dec(e[0]), dec(e[1])); }); return m2; }
    if (Array.isArray(x)) { for (let i = 0; i < x.length; i++) o[i] = dec(x[i]); return o; }
    const ks = Object.keys(x); for (let i = 0; i < ks.length; i++) { const k = ks[i]; o[k.charAt(0) === '$' ? k.slice(1) : k] = dec(x[k]); } return o;
  };
  const S = dec(J.S); seed = J.seed; UID = J.uid; MAP = S.map; return S;
}
if (typeof module !== 'undefined') module.exports = { MERCY: MERCY, snapshot: snapshot, restore: restore, MODES: MODES, HORDE: HORDE, LEGEND_SK: LEGEND_SK, BERRY: BERRY, PAD: PAD, ABIL: ABIL, AB_OF: AB_OF, RIDE: RIDE, NEWK: NEWK, STATUS: STATUS, ROLE_FIT: ROLE_FIT, ROLE_ORDER: ROLE_ORDER, AID: AID, BRAWL: BRAWL, MUTATORS: MUTATORS, BITEMS: BITEMS, BI_CLS: BI_CLS, useItem: useItem, newMatch: newMatch, step: step, scoreNeed: scoreNeed, goalBounty: goalBounty, BASES: BASES, linePaths: linePaths, classOf: classOf, makeKit: makeKit, BYDEX: BYDEX, MOVES: MOVES, CLS: CLS, XP_AT: XP_AT };
