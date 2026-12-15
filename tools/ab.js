// Compares two CPU settings in CPU-only matches, fairly: every pair is one line-up and one seed played twice, with the
// settings swapping sides, so neither the line-ups nor the side of the map favours one of them.
//   node tools/ab.js [--map skirmish|rift] [--mode hill|duel] [--lineups draft|random] [--size n] [--minutes m]
//                    [--pairs max] [--min n] [--every n] [--jobs n] [--seed n] [--metrics] [--out file.jsonl] A B
// A and B are settings: a difficulty (easy, normal, hard), optionally with values of its table replaced for that team
// (normal:think=13; see setting() below). A's score is its share of the matches won (a draw
// counts half). It prints that with a 95% interval from the spread between pairs (the right one here: the two matches
// of a pair are not independent), and the Wilson interval on the matches for comparison.
// Stopping: from --min pairs (default 40) it looks every --every pairs (default 20) and stops early when A's score is
// 2.8 standard errors or more from 50% (a strict bound, so the looks don't inflate false alarms); otherwise it plays
// --pairs (default 280, about ±3 points between close settings). Looks are taken on the first n pairs in order, so the
// result does not depend on which worker finished first: the same arguments give the same matches and the same answer.
// --metrics adds how each setting played (tools/metrics.js), side by side, with the difference and its interval.
// --out writes one JSON line a match, in order at the end (and file.part as they finish, in case the run is stopped). Matches run in worker processes (--jobs, default one per core).
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os'), cp = require('child_process');

const DIFFS = ['easy', 'normal', 'hard'];
// a setting: a difficulty, then optionally values of its table (DIFF in js/game.js) to replace for that team, such as a
// rule's 0/1 switch: normal, hard, normal:think=13, normal:lone=1,err=0.1
function setting(s) {
  const [d, rest] = s.split(':'), tune = {};
  if (!DIFFS.includes(d)) throw new Error('unknown setting "' + s + '" (a difficulty, easy, normal or hard, then :name=value,...)');
  (rest || '').split(',').filter(Boolean).forEach(kv => { const [k, v] = kv.split('='); if (!k || v === undefined || !isFinite(+v)) throw new Error('a value to replace is name=number: ' + kv); tune[k] = +v; });
  return { name: s, diff: d, tune: Object.keys(tune).length ? tune : null };
}

function parse(argv) {
  argv = argv.slice();
  const flag = (name, takes) => { const i = argv.indexOf(name); if (i < 0) return takes ? '' : false; const v = argv.splice(i, takes ? 2 : 1); return takes ? v[1] : true; };
  const map = flag('--map', true) || 'skirmish', mode = flag('--mode', true) || '', rift = map === 'rift';
  const c = { map, mode, rift, lineups: flag('--lineups', true) || (rift ? 'draft' : 'random'), metrics: flag('--metrics'), out: flag('--out', true),
    size: +flag('--size', true) || (rift ? 5 : mode === 'duel' ? 1 : 3), minutes: +flag('--minutes', true) || (rift ? 15 : mode === 'duel' ? 5 : 10),
    pairs: +flag('--pairs', true) || 280, min: +flag('--min', true) || 40, every: +flag('--every', true) || 20, jobs: +flag('--jobs', true) || os.cpus().length, seed: +flag('--seed', true) || 5000 };
  flag('--worker');
  if (argv.length !== 2) throw new Error('give two settings, A and B');
  if (mode === 'survival') throw new Error('Survival has no second team to compare');
  if (!['draft', 'random'].includes(c.lineups)) throw new Error('--lineups is draft or random');
  c.a = setting(argv[0]); c.b = setting(argv[1]);
  return c;
}

// ---- a worker: loads the engine once, plays the matches it is sent
function worker() {
  const c = parse(process.argv.slice(2));
  const ctx = { console: console, Math: Math, Object: Object, JSON: JSON, Set: Set, Map: Map, module: { exports: {} } };
  vm.createContext(ctx);
  ['data.js', 'learn.js', 'abilities.js', 'maps.js', 'game.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), ctx, { filename: f }));
  const G = ctx.module.exports, get = name => vm.runInContext(name, ctx), X = require('./metrics.js');
  if (!get('MAPS')[c.map] || (c.mode && (!G.MODES[c.mode] || c.rift))) { process.send({ err: 'unknown map or mode' }); return; }
  if (c.metrics) X.install(ctx, vm);
  const W = c.metrics ? X.watcher(get) : null, draftPicks = get('draftPicks'), ROLES = get('ROLES');
  process.on('message', job => {
    if (job.quit) process.exit(0);
    const seed = c.seed + job.pair; let s = (seed * 48271) % 2147483647 || 1; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    let blue = [], red = [];
    if (c.lineups === 'draft') { const taken = new Set(), roles = c.rift ? ROLES[c.size] || ROLES[5] : null; blue = draftPicks(c.size, taken, roles, r); red = draftPicks(c.size, taken, roles, r); }
    else for (let i = 0; i < c.size; i++) [blue, red].forEach(t => { const b = G.BASES[Math.floor(r() * G.BASES.length)]; t.push({ base: b.dex, path: Math.floor(r() * G.linePaths(b.dex).length) }); });
    const A = job.swap ? c.b : c.a, B = job.swap ? c.a : c.b, aTeam = job.swap ? 1 : 0; // A of this match is blue unless swapped
    const S = G.newMatch({ blue, red, human: -1, diff: A.diff, diffRed: B.diff, tune: A.tune || B.tune ? [A.tune, B.tune] : undefined, minutes: c.minutes, map: c.map, mode: c.mode, seed: seed });
    if (W) W.begin(S);
    while (!S.over) { G.step(S, {}); if (W) W.tick(S); S.ev.length = 0; }
    const w = S.over.win, rec = { pair: job.pair, swap: job.swap, seed: seed, blue: A.name, red: B.name, win: w, why: S.over.why, t: S.t,
      score: w === aTeam ? 1 : w === 1 - aTeam ? 0 : 0.5, lineup: { blue: blue.map(p => p.base + '/' + p.path), red: red.map(p => p.base + '/' + p.path) },
      kos: [0, 1].map(t => S.mons.filter(m => m.team === t).reduce((a, m) => a + m.kos, 0)), score2: [S.score[0], S.score[1]], fell: [S.fell[0], S.fell[1]] };
    if (W) { const m = W.end(S); rec.ab = [m.teams[aTeam], m.teams[1 - aTeam]]; rec.lv = m.lv; } // the counters of setting A, then B
    process.send(rec);
  });
  process.send({ ready: true });
}

// ---- statistics
const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
const sdErr = a => a.length > 1 ? Math.sqrt(a.reduce((s, x) => s + (x - mean(a)) ** 2, 0) / (a.length - 1) / a.length) : 0;
function wilson(k, n, z) { if (!n) return [0, 1]; const p = k / n, d = 1 + z * z / n, c = (p + z * z / (2 * n)) / d, h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d; return [c - h, c + h]; }
const pairScores = P => P.map(p => (p[0].score + p[1].score) / 2);
// a ratio of sums for A and for B over the pairs, their difference and its standard error (linearized, pairs as clusters)
function ratioDiff(P, a, b) {
  const sum = (p, k, key) => p[0].ab[k][key] + p[1].ab[k][key];
  const xa = P.map(p => [sum(p, 0, a), sum(p, 0, b)]), xb = P.map(p => [sum(p, 1, a), sum(p, 1, b)]);
  const SA = xa.reduce((s, x) => s + x[1], 0), SB = xb.reduce((s, x) => s + x[1], 0); if (!SA || !SB) return null;
  const RA = xa.reduce((s, x) => s + x[0], 0) / SA, RB = xb.reduce((s, x) => s + x[0], 0) / SB, n = P.length;
  const e = P.map((_, i) => (xa[i][0] - RA * xa[i][1]) * n / SA - (xb[i][0] - RB * xb[i][1]) * n / SB);
  return { a: RA, b: RB, d: RA - RB, se: sdErr(e) };
}
function perMatchDiff(P, key) { // a count a match for A and B (each pair is two matches)
  const xa = P.map(p => (p[0].ab[0][key] + p[1].ab[0][key]) / 2), xb = P.map(p => (p[0].ab[1][key] + p[1].ab[1][key]) / 2);
  return { a: mean(xa), b: mean(xb), d: mean(xa) - mean(xb), se: sdErr(xa.map((x, i) => x - xb[i])) };
}

function summary(c, P, stopped, secs) {
  const sc = pairScores(P), n = sc.length, p = mean(sc), se = sdErr(sc), games = P.flat(), wins = games.reduce((s, g) => s + g.score, 0), W = wilson(wins, games.length, 1.96);
  const both = sc.filter(x => x === 1).length, none = sc.filter(x => x === 0).length, draws = games.filter(g => g.score === 0.5).length;
  const pc = x => (100 * x).toFixed(1) + '%';
  console.log(`A = ${c.a.name}, B = ${c.b.name}: ${c.map}${c.mode ? ' ' + c.mode : ''}, ${c.lineups} line-ups, ${c.size} v ${c.size}, ${c.minutes} min, seeds from ${c.seed}`);
  console.log(`${n} pairs (${games.length} matches)${stopped ? ', stopped early: ' + stopped : ''}; ${(secs / 60).toFixed(1)} min with ${c.jobs} workers`);
  console.log(`A's score ${pc(p)}; 95% interval ${pc(Math.max(0, p - 1.96 * se))} to ${pc(Math.min(1, p + 1.96 * se))} from the pairs (standard error ${(100 * se).toFixed(1)}); Wilson on the matches ${pc(W[0])} to ${pc(W[1])}`);
  console.log(`pairs: A won both ${both}, half ${sc.filter(x => x === 0.5).length}, lost both ${none}, other (with a draw) ${n - both - none - sc.filter(x => x === 0.5).length}; draws ${draws} of ${games.length} matches`);
  if (c.rift && P.every(p => p[0].fell && p[1].fell)) { // structures taken, by setting (A is blue in the first match of a pair)
    const ta = P.map(p => (p[0].fell[0] + p[1].fell[1]) / 2), tb = P.map(p => (p[0].fell[1] + p[1].fell[0]) / 2), d = ta.map((x, i) => x - tb[i]), se = sdErr(d);
    console.log(`structures taken a match: A ${mean(ta).toFixed(1)}, B ${mean(tb).toFixed(1)}, A minus B ${mean(d).toFixed(1)} (${(mean(d) - 1.96 * se).toFixed(1)} to ${(mean(d) + 1.96 * se).toFixed(1)})`); }
  if (!c.metrics || !n) return;
  const f = (x, pct, dp) => pct ? (100 * x).toFixed(dp) + '%' : x.toFixed(dp);
  const row = (name, r, pct, dp) => { if (!r) return; const lo = r.d - 1.96 * r.se, hi = r.d + 1.96 * r.se;
    console.log('  ' + name.padEnd(56) + f(r.a, pct, dp).padEnd(10) + f(r.b, pct, dp).padEnd(10) + ((r.d >= 0 ? '+' : '') + f(r.d, pct, dp)).padEnd(10) + `${f(lo, pct, dp)} to ${f(hi, pct, dp)}${lo > 0 || hi < 0 ? '  *' : ''}`); };
  console.log('how each setting played (A, B, A minus B and its 95% interval; * the interval excludes 0):');
  row('knock-outs suffered a match', perMatchDiff(P, 'ko'), false, 1);
  row('  under an enemy tower', ratioDiff(P, 'tower', 'ko'), true, 1);
  row('  alone against two or more', ratioDiff(P, 'alone', 'ko'), true, 1);
  row('    of those, the fight gate wavered in the 5 s before', ratioDiff(P, 'aloneWaver', 'alone'), true, 1);
  row('      on a team call', ratioDiff(P, 'aloneCall', 'alone'), true, 1);
  row('      not yet retreating 5 s before', ratioDiff(P, 'aloneLate', 'alone'), true, 1);
  row('  outnumbered by two or more', ratioDiff(P, 'outnum', 'ko'), true, 1);
  row('  retreating for 1 s or more', ratioDiff(P, 'koBack', 'ko'), true, 1);
  row('  holding a full Ultimate (of those with it unlocked)', ratioDiff(P, 'koHold', 'koUnl'), true, 1);
  row('knock-outs made a match', perMatchDiff(P, 'kos'), false, 1);
  row('fights with a full Ultimate left unused', ratioDiff(P, 'fU', 'fF'), true, 1);
  row('fights taken up again within 90 ticks, a match', perMatchDiff(P, 'retake'), false, 1);
  row('item tiers at minute 5', ratioDiff(P, 't5', 'n5'), false, 2);
  row('item tiers at minute 10', ratioDiff(P, 't10', 'n10'), false, 2);
  row('coins unspent at the end', ratioDiff(P, 'coin', 'mons'), false, 0);
  row('time retreating', ratioDiff(P, 'back', 'alive'), true, 1);
  if (c.rift) { row('launch-pad jumps a match', perMatchDiff(P, 'padN'), false, 1); row('  into more enemies in sight than its side', perMatchDiff(P, 'padBad'), false, 2); row('    knocked out within 8 s of landing', perMatchDiff(P, 'padBadKO'), false, 2); }
  if (c.mode === 'hill') { row('points a minute', ratioDiff(P, 'pts', 'mins'), false, 1); row('nobody of the team on the ring', ratioDiff(P, 'empty', 'teamS'), true, 1); }
}

function main() {
  let c; try { c = parse(process.argv.slice(2)); } catch (e) { console.error(e.message); process.exit(1); }
  const t0 = Date.now(), res = [], queue = [], workers = [];
  for (let p = 0; p < c.pairs; p++) queue.push({ pair: p, swap: 0 }, { pair: p, swap: 1 });
  let limit = c.pairs, look = Math.min(c.min, c.pairs), stopped = '', busy = 0, done = false;
  const prefix = () => { let k = 0; while (k < limit && res[k] && res[k][0] && res[k][1]) k++; return k; };
  const check = () => {
    const k = prefix();
    while (!stopped && look <= k && look < c.pairs) { // a look on exactly the first `look` pairs
      const sc = pairScores(res.slice(0, look)), se = sdErr(sc), z = se ? (mean(sc) - 0.5) / se : 0;
      process.stderr.write(`  ${look} pairs: A's score ${(100 * mean(sc)).toFixed(1)}% (z ${z.toFixed(2)})\n`);
      if (Math.abs(z) >= 2.8) { stopped = `A's score is ${Math.abs(z).toFixed(1)} standard errors from 50% at ${look} pairs`; limit = look; }
      look += c.every;
    }
    if (!done && prefix() >= limit && busy === 0) finish();
  };
  const next = w => { const j = queue.find(q => q.pair < limit && !q.sent); if (!j) { check(); return; } j.sent = true; busy++; w.send(j); };
  const finish = () => {
    done = true; workers.forEach(w => w.send({ quit: true }));
    const P = res.slice(0, limit);
    if (c.out) { fs.writeFileSync(c.out, P.flat().map(r => JSON.stringify(r)).join('\n') + '\n'); try { fs.unlinkSync(c.out + '.part'); } catch (e) { /* none */ } }
    summary(c, P, stopped, (Date.now() - t0) / 1000);
  };
  for (let i = 0; i < Math.max(1, Math.min(c.jobs, 2 * c.pairs)); i++) {
    const w = cp.fork(__filename, process.argv.slice(2).concat('--worker'), { stdio: ['ignore', 'inherit', 'inherit', 'ipc'] }); workers.push(w);
    w.on('message', m => {
      if (m.err) { console.error(m.err); process.exit(1); }
      if (!m.ready) { busy--; (res[m.pair] = res[m.pair] || [])[m.swap] = m; if (c.out) fs.appendFileSync(c.out + '.part', JSON.stringify(m) + '\n'); check(); if (done) return; }
      next(w);
    });
  }
}

if (process.argv.includes('--worker')) worker(); else main();
