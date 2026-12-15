// Plays CPU-only matches in Node and prints how they went:
//   node tools/sim.js [--map skirmish|rift] [--mode survival|duel|hill] [--lineups draft|random] [--metrics] [matches] [team size] [minutes] [difficulty] [red's difficulty]
// Line-ups: on the Rift, drafted by role as the game drafts CPU teams (draftPicks); elsewhere, or with --lineups random,
// a random Pokémon and branch each (the old way, kept to compare with earlier figures). Both come from one seeded stream.
// --metrics adds how the CPUs played, per team with a spread over the matches (tools/metrics.js): where knock-outs
// happened (under an enemy tower, alone against two or more and whether the fight gate wavered just before, outnumbered,
// while retreating, holding a full Ultimate), fights with a full Ultimate left unused, item tiers at minutes 5 and 10
// against shopping the instant it can, coins left unspent, time retreating and in its own base; on the hill, the ring,
// points a minute and the time a team has nobody on it; on the Rift, whether the side ahead in levels at minutes 3, 5
// and 8 won; and how one-sided the matches were. Run it before and after a change to the CPUs.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ctx = { console: console, Math: Math, Object: Object, JSON: JSON, Set: Set, Map: Map, module: { exports: {} } };
vm.createContext(ctx);
['data.js', 'learn.js', 'abilities.js', 'maps.js', 'game.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), ctx, { filename: f }));
const G = ctx.module.exports, get = name => vm.runInContext(name, ctx);
const argv = process.argv.slice(2);
const flag = (name, takes) => { const i = argv.indexOf(name); if (i < 0) return takes ? '' : false; const v = argv.splice(i, takes ? 2 : 1); return takes ? v[1] : true; };
const map = flag('--map', true) || 'skirmish', mode = flag('--mode', true), metrics = flag('--metrics'), lineups = flag('--lineups', true) || (map === 'rift' ? 'draft' : 'random');
if (!['draft', 'random'].includes(lineups)) { console.error('--lineups is draft or random'); process.exit(1); }
const X = require('./metrics.js'); if (metrics) X.install(ctx, vm);
const W = metrics ? X.watcher(get) : null, recs = [];
if (!ctx.module.exports || !get('MAPS')[map]) { console.error('unknown map: ' + map); process.exit(1); }
if (mode && (!G.MODES[mode] || map !== 'skirmish')) { console.error('unknown mode (they are played on Skirmish): ' + mode); process.exit(1); }
const rift = map === 'rift';
const [N, size, minutes, diff, diffRed] = [+argv[0] || 6, +argv[1] || (rift ? 5 : mode === 'duel' ? 1 : 3), +argv[2] || (rift ? 15 : mode === 'survival' ? 30 : mode === 'duel' ? 5 : 10), argv[3] || 'normal', argv[4]];
const pick = r => { const b = G.BASES[Math.floor(r() * G.BASES.length)]; return { base: b.dex, path: Math.floor(r() * G.linePaths(b.dex).length) }; };
let s0 = 7; const r = () => { s0 = (s0 * 16807) % 2147483647; return s0 / 2147483647; };
// drafted line-ups: by role on the Rift, as main.js drafts CPU teams, from the same seeded stream
const draft = () => { const taken = new Set(), roles = rift ? get('ROLES')[size] || get('ROLES')[5] : null; return { blue: get('draftPicks')(size, taken, roles, r), red: get('draftPicks')(size, taken, roles, r) }; };
const LV = {};
const tally = { blue: 0, red: 0, draw: 0, core: 0 }, cls = {};
for (let n = 0; n < N; n++) {
  let blue = [], red = []; if (lineups === 'draft') ({ blue, red } = draft()); else for (let i = 0; i < size; i++) { blue.push(pick(r)); red.push(pick(r)); }
  const S = G.newMatch({ blue, red: mode === 'survival' ? [] : red, human: -1, diff, diffRed, minutes, map, mode: mode || '', seed: 1000 + n });
  const t0 = Date.now(), MAP = get('MAP'); let towers = [];
  const lv = {}; if (W) W.begin(S);
  while (!S.over) { G.step(S, {}); if (W) W.tick(S); S.ev.forEach(e => { if (e.t === 'struct') towers.push((e.team ? 'R' : 'B') + e.k + '@' + (S.t / 3600).toFixed(1)); if (e.t === 'lvl' && [5, 9, 15].includes(e.lvl)) (lv[e.lvl] = lv[e.lvl] || []).push(S.t / 3600); }); S.ev.length = 0; }
  [5, 9, 15].forEach(L => { const a = lv[L] || []; (LV[L] = LV[L] || []).push(...a); });
  if (W) recs.push(W.end(S));
  const w = S.over.win; tally[w === 0 ? 'blue' : w === 1 ? 'red' : 'draw']++; if (S.over.why === 'core') tally.core++; if (rift && S.over.by) tally[S.over.by] = (tally[S.over.by] || 0) + 1;
  console.log(`#${n} ${S.over.why}${S.over.by ? ' by ' + S.over.by : ''} win=${w} t=${(S.t / 3600).toFixed(1)}m ${rift ? 'KOs ' + S.kills.join('-') + ' structures ' + S.fell.join('-') : 'score ' + S.score[0] + '-' + S.score[1]} (${Date.now() - t0}ms) fell: ${towers.join(' ')}`);
  if (N <= 6) S.mons.forEach(m => { (cls[m.cls] = cls[m.cls] || { n: 0, k: 0, d: 0, dmg: 0, sc: 0, lv: 0, win: 0 }); const c = cls[m.cls]; c.n++; c.k += m.kos; c.d += m.deaths; c.dmg += m.dealt; c.sc += m.scored; c.lv += m.lvl; if (m.team === w) c.win++;
    console.log(`   ${m.team ? 'R' : 'B'} ${(m.role || '').padEnd(7)}${m.M.name.padEnd(12)} ${m.cls.padEnd(11)} lv${String(m.lvl).padStart(2)} KO ${m.kos}/${m.deaths}/${m.assists} dmg ${m.dealt} scored ${m.scored} moves: ${m.mv.map(x => x && x.n).join(', ')}${m.ultOn ? ' | ult ' + m.ultMv.n + ' (' + m.ultMv.k + ')' : ''}`); });
}
console.log(tally);
[5, 9, 15].forEach(L => { const a = (LV[L] || []).sort((x, y) => x - y); console.log('level ' + L + ': reached by ' + a.length + '/' + N * size * 2 + ', median minute ' + (a.length ? a[a.length >> 1].toFixed(1) : '-')); });
Object.keys(cls).forEach(k => { const c = cls[k]; console.log(k.padEnd(12), 'n', c.n, 'win%', (100 * c.win / c.n).toFixed(0), 'KO', (c.k / c.n).toFixed(1), 'deaths', (c.d / c.n).toFixed(1), 'dmg', (c.dmg / c.n).toFixed(0), 'scored', (c.sc / c.n).toFixed(0), 'lv', (c.lv / c.n).toFixed(1)); });
if (metrics) X.report(recs, `${map}${mode ? ' ' + mode : ''}, ${lineups} line-ups, ${diff}${diffRed ? ' v ' + diffRed : ''}`, mode, rift);
