// Plays CPU-only matches in Node and prints how they went:
//   node tools/sim.js [--map skirmish|rift] [matches] [team size] [minutes] [difficulty] [red's difficulty]
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ctx = { console: console, Math: Math, Object: Object, JSON: JSON, Set: Set, module: { exports: {} } };
vm.createContext(ctx);
['data.js', 'abilities.js', 'maps.js', 'game.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), ctx, { filename: f }));
const G = ctx.module.exports;
const argv = process.argv.slice(2), mi = argv.indexOf('--map'), map = mi >= 0 ? argv.splice(mi, 2)[1] : 'skirmish';
if (!ctx.module.exports || !vm.runInContext('MAPS', ctx)[map]) { console.error('unknown map: ' + map); process.exit(1); }
const rift = map === 'rift';
const [N, size, minutes, diff, diffRed] = [+argv[0] || 6, +argv[1] || (rift ? 5 : 3), +argv[2] || (rift ? 15 : 10), argv[3] || 'normal', argv[4]];
const pick = r => { const b = G.BASES[Math.floor(r() * G.BASES.length)]; return { base: b.dex, path: Math.floor(r() * G.linePaths(b.dex).length) }; };
let s0 = 7; const r = () => { s0 = (s0 * 16807) % 2147483647; return s0 / 2147483647; };
const LV = {};
const tally = { blue: 0, red: 0, draw: 0, core: 0 }, cls = {};
for (let n = 0; n < N; n++) {
  const blue = [], red = []; for (let i = 0; i < size; i++) { blue.push(pick(r)); red.push(pick(r)); }
  const S = G.newMatch({ blue, red, human: -1, diff, diffRed, minutes, map, seed: 1000 + n });
  const t0 = Date.now(); let towers = [];
  const lv = {};
  while (!S.over) { G.step(S, {}); S.ev.forEach(e => { if (e.t === 'struct') towers.push((e.team ? 'R' : 'B') + e.k + '@' + (S.t / 3600).toFixed(1)); if (e.t === 'lvl' && [5, 9, 15].includes(e.lvl)) (lv[e.lvl] = lv[e.lvl] || []).push(S.t / 3600); }); S.ev.length = 0; }
  [5, 9, 15].forEach(L => { const a = lv[L] || []; (LV[L] = LV[L] || []).push(...a); });
  const w = S.over.win; tally[w === 0 ? 'blue' : w === 1 ? 'red' : 'draw']++; if (S.over.why === 'core') tally.core++; if (rift && S.over.by) tally[S.over.by] = (tally[S.over.by] || 0) + 1;
  console.log(`#${n} ${S.over.why}${S.over.by ? ' by ' + S.over.by : ''} win=${w} t=${(S.t / 3600).toFixed(1)}m ${rift ? 'KOs ' + S.kills.join('-') + ' structures ' + S.fell.join('-') : 'score ' + S.score[0] + '-' + S.score[1]} (${Date.now() - t0}ms) fell: ${towers.join(' ')}`);
  if (N <= 6) S.mons.forEach(m => { (cls[m.cls] = cls[m.cls] || { n: 0, k: 0, d: 0, dmg: 0, sc: 0, lv: 0, win: 0 }); const c = cls[m.cls]; c.n++; c.k += m.kos; c.d += m.deaths; c.dmg += m.dealt; c.sc += m.scored; c.lv += m.lvl; if (m.team === w) c.win++;
    console.log(`   ${m.team ? 'R' : 'B'} ${(m.role || '').padEnd(7)}${m.M.name.padEnd(12)} ${m.cls.padEnd(11)} lv${String(m.lvl).padStart(2)} KO ${m.kos}/${m.deaths}/${m.assists} dmg ${m.dealt} scored ${m.scored} moves: ${m.mv.map(x => x && x.n).join(', ')}${m.ultOn ? ' | ult ' + m.ultMv.n + ' (' + m.ultMv.k + ')' : ''}`); });
}
console.log(tally);
[5, 9, 15].forEach(L => { const a = (LV[L] || []).sort((x, y) => x - y); console.log('level ' + L + ': reached by ' + a.length + '/' + N * size * 2 + ', median minute ' + (a.length ? a[a.length >> 1].toFixed(1) : '-')); });
Object.keys(cls).forEach(k => { const c = cls[k]; console.log(k.padEnd(12), 'n', c.n, 'win%', (100 * c.win / c.n).toFixed(0), 'KO', (c.k / c.n).toFixed(1), 'deaths', (c.d / c.n).toFixed(1), 'dmg', (c.dmg / c.n).toFixed(0), 'scored', (c.sc / c.n).toFixed(0), 'lv', (c.lv / c.n).toFixed(1)); });
