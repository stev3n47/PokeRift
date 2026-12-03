// Builds js/data.js from the Pokémon Arena game's data, PokéAPI's tables and the PMD Sprite Collab's tracker.
//   node tools/build-data.js <pokemon-arena/index.html> <PokéAPI csv folder> <SpriteCollab tracker.json>
// The CSV files are in github.com/PokeAPI/pokeapi under data/v2/csv/ (pokemon, pokemon_species, pokemon_species_names,
// pokemon_evolution, pokemon_types, pokemon_stats, pokemon_moves, moves). tracker.json is at the root of
// github.com/PMDCollab/SpriteCollab.
'use strict';
const fs = require('fs'), path = require('path');
const [arenaHtml, csvDir, trackerJson] = process.argv.slice(2);
if (!trackerJson) { console.error('usage: node tools/build-data.js <arena index.html> <PokéAPI csv folder> <SpriteCollab tracker.json>'); process.exit(1); }

// Types, moves and Pokémon exactly as the arena game uses them. The arena only has Pokémon the Sprite Collab had sprites for.
const src = fs.readFileSync(arenaHtml, 'utf8'), m = src.match(/const DATA = (\{[\s\S]*?\});\s*const TY/);
if (!m) throw new Error('DATA block not found in ' + arenaHtml);
const DATA = JSON.parse(m[1]);

const csv = f => fs.readFileSync(path.join(csvDir, f + '.csv'), 'utf8').trim().split(/\r?\n/).slice(1).map(l => l.split(','));
const from = {}, legendAll = new Set(), names = {}, realLv = {};
csv('pokemon_species').forEach(r => { const id = +r[0]; if (r[3]) from[id] = +r[3]; if (r[16] === '1' || r[17] === '1') legendAll.add(id); });
fs.readFileSync(path.join(csvDir, 'pokemon_species_names.csv'), 'utf8').split(/\r?\n/).forEach(l => { const c = l.split(','); if (c[1] === '9') names[+c[0]] = c[2]; });
csv('pokemon_evolution').forEach(r => { const to = +r[1], lv = r[6] ? +r[6] : 0; if (lv && (!realLv[to] || lv < realLv[to])) realLv[to] = lv; }); // lowest level-up level

// ----- Pokémon the arena lacks: the evolutions that cut lines short, and any with sprites now -----
const tracker = JSON.parse(fs.readFileSync(trackerJson, 'utf8'));
// Where a species' walking sprites are: its own folder, or a form's (Pyroar's are under the female form). null: none at all.
function spriteDir(d) {
  const e = tracker[String(d).padStart(4, '0')]; if (!e) return null;
  const ok = x => x && x.sprite_files && ('Walk' in x.sprite_files || 'Idle' in x.sprite_files); // values are lock flags, often false
  if (ok(e)) return '';
  let best = null;
  (function walk(x, p) { Object.keys(x.subgroups || {}).forEach(k => { const y = x.subgroups[k], q = p ? p + '/' + k : k, parts = q.split('/'); if (!best && ok(y) && parts[1] !== '0001') best = q; walk(y, q); }); })(e, ''); // never a shiny
  return best;
}
const hasPortrait = d => { const e = tracker[String(d).padStart(4, '0')]; return !!(e && e.portrait_files && 'Normal' in e.portrait_files); };

const dflt = {}; // species -> its default Pokémon id, height
csv('pokemon').forEach(r => { if (r[7] === '1') dflt[+r[2]] = { id: +r[0], h: +r[3] }; });
const types = {}, stats = {};
csv('pokemon_types').forEach(r => { (types[+r[0]] = types[+r[0]] || [])[+r[2] - 1] = +r[1] - 1; }); // PokéAPI type ids start at 1, the game's at 0
csv('pokemon_stats').forEach(r => { const s = +r[1]; if (s <= 6) (stats[+r[0]] = stats[+r[0]] || [])[s - 1] = +r[2]; });
const slug = n => n.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const moveIdx = {}; DATA.moves.forEach((mv, i) => { moveIdx[slug(mv[0])] = i; });
const moveOf = {}; csv('moves').forEach(r => { if (moveIdx[r[1]] !== undefined) moveOf[+r[0]] = moveIdx[r[1]]; });
const learn = {}; // Pokémon id -> { the game's move index: 1 if learned by levelling up, else 0 }, by any method in any game
const users = {}; // move index -> how many Pokémon can learn it
csv('pokemon_moves').forEach(r => { const i = moveOf[+r[2]]; if (i === undefined) return; const s = learn[+r[0]] = learn[+r[0]] || {}; if (!(i in s)) users[i] = (users[i] || 0) + 1; s[i] = s[i] || (r[3] === '1' ? 1 : 0); });
const nMon = Object.keys(learn).length;

const inGame = new Map(DATA.mons.map(x => [x[0], x]));
const SPRITE = {}; // dex -> [dex whose sprites it uses, form folder, size factor, 1 if it has no portrait of its own]
// Four moves in the arena's style: the best move of each of its types, the best of another type, and a support move.
// Moves it learns by levelling up count for more than machine moves, and moves nearly everything learns (Giga Impact, Rest) for less.
function pickMoves(d, ty) {
  const S = learn[dflt[d].id] || {}, L = Object.keys(S).map(Number), M = DATA.moves, out = [], kinds = new Set();
  const dmg = L.filter(i => M[i][2] > 0), sup = L.filter(i => !(M[i][2] > 0));
  const own = i => (S[i] ? 1 : 0.75) * ((users[i] || 0) / nMon > 0.3 ? 0.55 : 1);
  const val = i => M[i][2] * own(i) * (ty.includes(M[i][1]) ? 1.5 : 1) * (kinds.has(M[i][3]) ? 0.8 : 1); // a different kind of move beats a bit more power
  const take = i => { if (i !== undefined && !out.includes(i)) { out.push(i); kinds.add(M[i][3]); } };
  const best = list => list.filter(i => !out.includes(i)).sort((a, b) => val(b) - val(a) || a - b)[0];
  ty.forEach(t => take(best(dmg.filter(i => M[i][1] === t))));
  take(best(dmg.filter(i => !ty.includes(M[i][1]))));
  const pref = { heal: 4, guard: 3, power: 3, haste: 2, hex: 2 }, sv = i => (pref[M[i][3]] || 1) * own(i);
  take(sup.filter(i => !out.includes(i)).sort((a, b) => sv(b) - sv(a) || a - b)[0]);
  while (out.length < 4) { const i = best(dmg); if (i === undefined) break; take(i); }
  const ult = dmg.filter(i => ty.includes(M[i][1])).sort((a, b) => M[b][2] * own(b) - M[a][2] * own(a) || a - b)[0];
  return { mv: out.slice(0, 4), ult: ult === undefined ? best(dmg) : ult, ok: dmg.length > 0 };
}
const added = [];
for (let changed = true; changed;) {
  changed = false;
  for (let d = 1; d <= 1025; d++) {
    if (inGame.has(d) || !dflt[d] || !names[d]) continue;
    const dir = spriteDir(d), p = from[d] && inGame.has(from[d]) ? from[d] : 0;
    if (dir === null && !p) continue; // no sprites and nothing to borrow them from
    const ty = types[dflt[d].id], mv = pickMoves(d, ty); if (!mv.ok) continue; // a Pokémon with no attacking move can't play
    const pre = p ? inGame.get(p) : null;
    const x = [d, names[d], ty, stats[dflt[d].id], mv.mv, 1, dflt[d].h, mv.ult, pre ? pre[8] : 'w'];
    inGame.set(d, x); DATA.mons.push(x); added.push(d); changed = true;
    if (dir === null) { const s = SPRITE[p]; SPRITE[d] = [s ? s[0] : p, s ? s[1] : '', +((s ? s[2] : 1) * 1.2).toFixed(2), hasPortrait(d) ? 0 : 1]; } // drawn as its previous stage, a size bigger
    else if (dir) SPRITE[d] = [d, dir, 1, hasPortrait(d) ? 0 : 1];
  }
}
DATA.mons.sort((a, b) => a[0] - b[0]);
const legend = DATA.mons.map(x => x[0]).filter(d => legendAll.has(d));

// A Pokémon's pre-evolution only counts if it is in the game too; otherwise the Pokémon starts its own line.
const pre = d => (from[d] && inGame.has(from[d]) ? from[d] : 0);
const stage = d => { let s = 1; for (let x = d; pre(x); x = pre(x)) s++; return s; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Match level of each evolution: the real level scaled to a 15-level match, or a fixed level for stones, trades and friendship.
const lvOf = {};
const matchLv = d => {
  if (lvOf[d]) return lvOf[d];
  const real = realLv[d], p = pre(d);
  const v = stage(d) === 2 ? (real ? clamp(Math.round(real / 5) + 1, 3, 7) : 5)
    : (() => { const prev = matchLv(p); return real ? clamp(Math.round(real / 5) + 1, prev + 2, 11) : clamp(prev + 3, 8, 11); })();
  return (lvOf[d] = v);
};
const EVO = {};
DATA.mons.forEach(x => { const d = x[0], p = pre(d); if (p) (EVO[p] = EVO[p] || []).push([d, matchLv(d)]); });

const bases = DATA.mons.filter(x => !pre(x[0]));
const out = '// Generated by tools/build-data.js. Do not edit by hand.\n' +
  '// DATA: types, type chart, moves and Pokémon, from the Pokémon Arena game plus the evolutions it lacks (PokéAPI data).\n' +
  '// EVO[dex] = [[evolves into, match level], ...]. LEGEND: legendary and mythical Pokémon.\n' +
  '// SPRITE[dex] = [dex whose Sprite Collab sprites it uses, form folder, size factor, 1 if it borrows the portrait too]:\n' +
  '// a form\'s sprites, or for an evolution with no sprites at all, its previous stage drawn bigger.\n' +
  'const DATA = ' + JSON.stringify(DATA) + ';\n' +
  'const EVO = ' + JSON.stringify(EVO) + ';\n' +
  'const LEGEND = ' + JSON.stringify(legend) + ';\n' +
  'const SPRITE = ' + JSON.stringify(SPRITE) + ';\n';
fs.writeFileSync(path.join(__dirname, '..', 'js', 'data.js'), out);
const lines = bases.filter(x => !legend.includes(x[0]));
console.log('Pokémon:', DATA.mons.length, '| lines:', bases.length, '| pickable (not legendary or mythical):', lines.length,
  '| evolving lines:', lines.filter(x => EVO[x[0]]).length, '| bytes:', out.length);
console.log('added:', added.map(d => names[d] + (SPRITE[d] ? (SPRITE[d][0] !== d ? ' (as ' + names[SPRITE[d][0]] + ')' : ' (form ' + SPRITE[d][1] + ')') : '')).join(', '));
const show = n => { const x = DATA.mons.find(y => y[1] === n); if (!x) return n + '?'; const walk = (d, s) => (EVO[d] || []).map(([t, l]) => s + ' -> ' + DATA.mons.find(y => y[0] === t)[1] + ' @' + l).join(' | ');
  const one = walk(x[0], n); return one + (EVO[x[0]] ? ' :: ' + EVO[x[0]].map(([t]) => walk(t, '')).join(' ') : ''); };
['Charmander', 'Pansear', 'Panpour', 'Foongus', 'Litleo', 'Pidove', 'Rolycoly', 'Pikipek', 'Gimmighoul', 'Eevee'].forEach(n => console.log('  ' + show(n)));
