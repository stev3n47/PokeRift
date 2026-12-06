// Plays CPU-only matches in Node and prints how they went:
//   node tools/sim.js [--map skirmish|rift] [--mode survival|duel|hill] [--metrics] [matches] [team size] [minutes] [difficulty] [red's difficulty]
// --metrics adds how the CPUs played over all the matches: where knock-outs happened (under an enemy tower, alone against
// two or more, outnumbered by two or more), how long a ready Ultimate went unused and what team heals were used for, the
// coins held on average and left unspent, the time spent retreating, in their own base and (King of the hill) on the
// ring, and how one-sided the matches were (the winner's share of the knock-outs, the gap in levels at the end, matches
// over in under 55% of the time). Run it before and after a change to the CPUs.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ctx = { console: console, Math: Math, Object: Object, JSON: JSON, Set: Set, Map: Map, module: { exports: {} } };
vm.createContext(ctx);
['data.js', 'abilities.js', 'maps.js', 'game.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), ctx, { filename: f }));
const G = ctx.module.exports, get = name => vm.runInContext(name, ctx);
const argv = process.argv.slice(2);
const flag = (name, takes) => { const i = argv.indexOf(name); if (i < 0) return takes ? '' : false; const v = argv.splice(i, takes ? 2 : 1); return takes ? v[1] : true; };
const map = flag('--map', true) || 'skirmish', mode = flag('--mode', true), metrics = flag('--metrics');
if (!ctx.module.exports || !get('MAPS')[map]) { console.error('unknown map: ' + map); process.exit(1); }
if (mode && (!G.MODES[mode] || map !== 'skirmish')) { console.error('unknown mode (they are played on Skirmish): ' + mode); process.exit(1); }
const rift = map === 'rift';
const [N, size, minutes, diff, diffRed] = [+argv[0] || 6, +argv[1] || (rift ? 5 : mode === 'duel' ? 1 : 3), +argv[2] || (rift ? 15 : mode === 'survival' ? 30 : mode === 'duel' ? 5 : 10), argv[3] || 'normal', argv[4]];
const pick = r => { const b = G.BASES[Math.floor(r() * G.BASES.length)]; return { base: b.dex, path: Math.floor(r() * G.linePaths(b.dex).length) }; };
let s0 = 7; const r = () => { s0 = (s0 * 16807) % 2147483647; return s0 / 2147483647; };
const LV = {};
const tally = { blue: 0, red: 0, draw: 0, core: 0 }, cls = {};
// how the CPUs played, summed over the matches
const M = { ko: 0, tower: 0, alone: 0, outnum: 0, ultOn: 0, ultFull: 0, ultCast: 0, heal: 0, healWaste: 0, healSelf: 0, alive: 0, back: 0, base: 0, hill: 0, held: 0, coin: 0, tiers: 0, mons: 0, share: 0, shareN: 0, gap: 0, short: 0 };
const towerRange = get('towerRange'), far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function watch(S, MAP) {
  for (let i = 0; i < S.ev.length; i++) { const e = S.ev[i];
    if (e.t === 'ko') { const v = S.mons.find(m => m.id === e.id); if (!v) continue; M.ko++;
      const foes = S.mons.filter(m => m.team !== v.team && !m.dead && far(m, v) < 600).length, mates = S.mons.filter(m => m.team === v.team && !m.dead && m !== v && far(m, v) < 600).length;
      if (!mates && foes >= 2) M.alone++; if (foes - (mates + 1) >= 2) M.outnum++;
      if (S.structs.some(s => !s.dead && s.team !== v.team && s.k !== 'inhib' && far(s, v) < towerRange(s) + 30)) M.tower++; }
    else if (e.t === 'ultgo') { const u = S.mons.find(m => m.id === e.id); M.ultCast++;
      if (u && u.ultMv.k === 'rally') { M.heal++; if (u.hp < u.mhp * 0.35) M.healSelf++; else if (S.mons.filter(m => m.team === u.team && !m.dead && m.hp < m.mhp * 0.6 && far(m, u) < u.ultMv.q.ally).length < 2) M.healWaste++; } } }
  if (S.t % 30) return;
  for (let i = 0; i < S.mons.length; i++) { const m = S.mons[i]; if (m.dead) continue; M.alive++; M.held += m.coin;
    if (m.ultOn) { M.ultOn++; if (m.ult >= 100) M.ultFull++; }
    if (m.ai && m.ai.mode === 'back') M.back++;
    if (far(m, MAP.bases[m.team]) < MAP.baseR) M.base++;
    if (S.hill && far(m, S.hill) < S.hill.r + m.r * 0.5) M.hill++; }
}
for (let n = 0; n < N; n++) {
  const blue = [], red = []; for (let i = 0; i < size; i++) { blue.push(pick(r)); red.push(pick(r)); }
  const S = G.newMatch({ blue, red: mode === 'survival' ? [] : red, human: -1, diff, diffRed, minutes, map, mode: mode || '', seed: 1000 + n });
  const t0 = Date.now(), MAP = get('MAP'); let towers = [];
  const lv = {};
  while (!S.over) { G.step(S, {}); if (metrics) watch(S, MAP); S.ev.forEach(e => { if (e.t === 'struct') towers.push((e.team ? 'R' : 'B') + e.k + '@' + (S.t / 3600).toFixed(1)); if (e.t === 'lvl' && [5, 9, 15].includes(e.lvl)) (lv[e.lvl] = lv[e.lvl] || []).push(S.t / 3600); }); S.ev.length = 0; }
  [5, 9, 15].forEach(L => { const a = lv[L] || []; (LV[L] = LV[L] || []).push(...a); });
  S.mons.forEach(m => { M.mons++; M.coin += m.coin; M.tiers += m.items.reduce((a, h) => a + h.l, 0); });
  { const side = t => S.mons.filter(m => m.team === t), sum = (t, f) => side(t).reduce((a, m) => a + f(m), 0), k = [sum(0, m => m.kos), sum(1, m => m.kos)];
    if (k[0] + k[1] && side(1).length) { M.share += Math.max(k[0], k[1]) / (k[0] + k[1]); M.shareN++; M.gap += Math.abs(sum(0, m => m.lvl) / side(0).length - sum(1, m => m.lvl) / side(1).length); }
    if (S.t < S.end * 0.55) M.short++; }
  const w = S.over.win; tally[w === 0 ? 'blue' : w === 1 ? 'red' : 'draw']++; if (S.over.why === 'core') tally.core++; if (rift && S.over.by) tally[S.over.by] = (tally[S.over.by] || 0) + 1;
  console.log(`#${n} ${S.over.why}${S.over.by ? ' by ' + S.over.by : ''} win=${w} t=${(S.t / 3600).toFixed(1)}m ${rift ? 'KOs ' + S.kills.join('-') + ' structures ' + S.fell.join('-') : 'score ' + S.score[0] + '-' + S.score[1]} (${Date.now() - t0}ms) fell: ${towers.join(' ')}`);
  if (N <= 6) S.mons.forEach(m => { (cls[m.cls] = cls[m.cls] || { n: 0, k: 0, d: 0, dmg: 0, sc: 0, lv: 0, win: 0 }); const c = cls[m.cls]; c.n++; c.k += m.kos; c.d += m.deaths; c.dmg += m.dealt; c.sc += m.scored; c.lv += m.lvl; if (m.team === w) c.win++;
    console.log(`   ${m.team ? 'R' : 'B'} ${(m.role || '').padEnd(7)}${m.M.name.padEnd(12)} ${m.cls.padEnd(11)} lv${String(m.lvl).padStart(2)} KO ${m.kos}/${m.deaths}/${m.assists} dmg ${m.dealt} scored ${m.scored} moves: ${m.mv.map(x => x && x.n).join(', ')}${m.ultOn ? ' | ult ' + m.ultMv.n + ' (' + m.ultMv.k + ')' : ''}`); });
}
console.log(tally);
[5, 9, 15].forEach(L => { const a = (LV[L] || []).sort((x, y) => x - y); console.log('level ' + L + ': reached by ' + a.length + '/' + N * size * 2 + ', median minute ' + (a.length ? a[a.length >> 1].toFixed(1) : '-')); });
Object.keys(cls).forEach(k => { const c = cls[k]; console.log(k.padEnd(12), 'n', c.n, 'win%', (100 * c.win / c.n).toFixed(0), 'KO', (c.k / c.n).toFixed(1), 'deaths', (c.d / c.n).toFixed(1), 'dmg', (c.dmg / c.n).toFixed(0), 'scored', (c.sc / c.n).toFixed(0), 'lv', (c.lv / c.n).toFixed(1)); });
if (metrics) {
  const pc = (a, b) => b ? Math.round(100 * a / b) + '%' : '-';
  console.log(`how the CPUs played (${N} match${N === 1 ? '' : 'es'}, ${diff}${diffRed ? ' v ' + diffRed : ''}):`);
  console.log(`  knock-outs: ${(M.ko / N).toFixed(1)} a match; under an enemy tower ${pc(M.tower, M.ko)}, alone against two or more ${pc(M.alone, M.ko)}, outnumbered by two or more ${pc(M.outnum, M.ko)}`);
  console.log(`  Ultimates: ready but unused ${pc(M.ultFull, M.ultOn)} of the time alive; ${(M.ultCast / N).toFixed(1)} used a match; team heals: ${M.heal}, of which ${M.healSelf} to save a caster below 35% and ${M.healWaste} with fewer than two hurt teammates`);
  console.log(`  coins: ${Math.round(M.held / (M.alive || 1))} held on average while standing, ${Math.round(M.coin / M.mons)} unspent at the end; item tiers ${(M.tiers / M.mons).toFixed(1)} of 9`);
  console.log(`  time: retreating ${pc(M.back, M.alive)}, in its own base ${pc(M.base, M.alive)}${mode === 'hill' ? ', on the ring ' + pc(M.hill, M.alive) : ''}`);
  if (M.shareN) console.log(`  one-sided: the side with more knock-outs had ${pc(M.share, M.shareN)} of them; ${(M.gap / M.shareN).toFixed(1)} levels apart at the end; ${M.short} of ${N} over in under 55% of the time`);
}
