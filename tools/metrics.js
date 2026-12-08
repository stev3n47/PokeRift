// How the CPUs played a match, counted per team, for tools/sim.js --metrics and tools/ab.js.
//   const X = require('./metrics.js'); X.install(ctx, vm); const w = X.watcher(get); w.begin(S); ... w.tick(S) after
//   every step, before S.ev is cleared ...; const rec = w.end(S);   then X.report(recs, mode, rift) prints the table.
// install() wraps three engine functions inside the vm context: hurt (damage between enemy Pokémon, per Pokémon),
// fight and aiInput0 (what the fight gate answered at each think about the enemy it chose). The wrappers call no rnd()
// and write nothing into the match, so a match plays exactly as it would without them.
// The measures follow the traces behind docs/research/CPU logic algorithm options.md, on the same definitions:
//  - a fight: a Pokémon's 5 s windows (ten half-second samples, on a fixed grid from the start) with an enemy Pokémon
//    within 600 and damage between enemy Pokémon dealt or taken, consecutive windows joined. It counts when the
//    Ultimate is unlocked and was full for 2 s or more of it; unused when no 'ultgo' came from (its start - 30 ticks) to
//    its end. Team-heal Ultimates are left out (they have their own rule).
//  - item tiers against shopping the instant it can: the tiers the coins earned so far would buy, cheapest first.
//  - the fight gate wavered: at a think about the same chosen enemy, not retreating, it dropped a fight it had taken, or
//    took it up again within 90 ticks of dropping it. A lone knock-out (no teammate within 600, two or more enemies)
//    counts as wavering when that happened to the Pokémon in the 5 s before.
//  - a dangerous launch-pad jump: at take-off, two or more enemies in sight within 700 of the landing spot, and more than
//    the jumper and its teammates there.
//  - a knock-out while retreating: the Pokémon had turned for home 1 s or more before (a CPU nearly always turns at the
//    think before it falls, so the mode alone says little).
'use strict';

function install(ctx, vm) {
  vm.runInContext(`var __MX = { dm: {}, tm: {}, took: {}, gate: {}, waver: {}, backT: {}, start: [0, 0], retake: [0, 0] };
  (function () {
    var _h = hurt, _f = fight, _a = aiInput0;
    hurt = function (S, src, tgt, o) {
      var mm = !!src && src.k === 'mon' && tgt.k === 'mon' && src.team !== tgt.team, b = mm ? tgt.taken : 0, r = _h(S, src, tgt, o);
      if (mm) { var d = tgt.taken - b; if (d > 0) { __MX.dm[src.id] = (__MX.dm[src.id] || 0) + d; __MX.tm[tgt.id] = (__MX.tm[tgt.id] || 0) + d; } }
      return r;
    };
    fight = function (S, u, foe, inp, go) {
      if (u.ai && foe && foe.k === 'mon' && foe.id === u.ai.foe && u.ai.mode !== 'back') __MX.took[u.id] = 1;
      return _f(S, u, foe, inp, go);
    };
    aiInput0 = function (S, u) {
      var A = u.ai; if (!A || u.dead) return _a(S, u);
      var before = A.inp, wasBack = A.mode === 'back'; __MX.took[u.id] = 0;
      var inp = _a(S, u);
      if (A.mode === 'back' && !wasBack) __MX.backT[u.id] = S.t; // when it turned for home
      if (A.inp !== before) { // a think (a new input was made)
        var L = __MX.gate[u.id] || (__MX.gate[u.id] = { foe: 0, st: '', drop: -1 }), took = __MX.took[u.id] === 1;
        if (A.foe && A.foe === L.foe && A.mode !== 'back') {
          if (took && L.st !== 'F') { __MX.start[u.team]++; if (L.st === 'N' && L.drop >= 0 && S.t - L.drop <= 90) { __MX.retake[u.team]++; __MX.waver[u.id] = S.t; } }
          if (!took && L.st === 'F') { L.drop = S.t; __MX.waver[u.id] = S.t; }
          L.st = took ? 'F' : 'N';
        } else { if (took) __MX.start[u.team]++; L.foe = A.foe; L.st = took ? 'F' : A.foe ? 'N' : ''; L.drop = -1; }
      }
      return inp;
    };
  })();`, ctx, { filename: 'metrics-hooks' });
}

const KEYS = ['ko', 'tower', 'alone', 'outnum', 'aloneWaver', 'koBack', 'koUnl', 'koHold', 'fF', 'fU', 'alive', 'ultOn', 'ultFull', 'ultCast',
  'heal', 'healSelf', 'healWaste', 'back', 'base', 'ring', 'held', 'coin', 'tiers', 'mons', 'n5', 't5', 'i5', 'n10', 't10', 'i10',
  'teamS', 'empty', 'emptyFit', 'pts', 'mins', 'start', 'retake', 'kos', 'padN', 'padBad', 'padBadKO', 'aloneCall', 'aloneLate'];

function watcher(get) {
  const MX = get('__MX'), hidden = get('hidden'), towerRange = get('towerRange'), costs = get('ITEM_COST'), slots = get('ITEM_SLOTS');
  const CUM = []; costs.forEach(c => { for (let i = 0; i < slots; i++) CUM.push((CUM.length ? CUM[CUM.length - 1] : 0) + c); });
  const ideal = E => { let t = 0; while (t < CUM.length && CUM[t] <= E) t++; return t; };
  const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  let C, casts, F, T, k, lv, MAP, padW;
  function close(id, team, e, cum, on) { // a 5 s window of Pokémon id ends at sample e
    const W = F[id], q = W.near && cum - W.cum0 > 0 && W.aliveN > 0;
    if (q) { if (!W.cur) W.cur = { s0: W.w, s1: e, readyN: 0, unl: 0 }; W.cur.s1 = e; W.cur.readyN += W.readyN; if (on) W.cur.unl = 1; }
    else if (W.cur) { done(W.cur, id, team); W.cur = null; }
    W.w = e; W.near = false; W.readyN = 0; W.aliveN = 0; W.cum0 = cum;
  }
  function done(f, id, team) {
    if (!f.unl || f.readyN < 4) return; const c = C[team]; c.fF++;
    const t0 = T[f.s0] - 30, t1 = T[f.s1]; if (!(casts[id] || []).some(t => t > t0 && t <= t1)) c.fU++;
  }
  return {
    begin(S) {
      C = [0, 1].map(() => { const o = {}; KEYS.forEach(key => { o[key] = 0; }); return o; });
      casts = {}; F = {}; T = []; k = -1; lv = []; MAP = get('MAP'); padW = {};
      ['dm', 'tm', 'took', 'gate', 'waver', 'backT'].forEach(key => { MX[key] = {}; }); MX.start = [0, 0]; MX.retake = [0, 0];
      S.mons.forEach(m => { F[m.id] = { w: 0, near: false, readyN: 0, aliveN: 0, cum0: 0, cur: null, pend: null, last: null }; });
    },
    tick(S) {
      for (let i = 0; i < S.ev.length; i++) { const e = S.ev[i];
        if (e.t === 'ko') { const v = S.mons.find(m => m.id === e.id); if (!v) continue; const c = C[v.team]; c.ko++;
          const foes = S.mons.filter(m => m.team !== v.team && !m.dead && far(m, v) < 600).length, mates = S.mons.filter(m => m.team === v.team && !m.dead && m !== v && far(m, v) < 600).length;
          if (!mates && foes >= 2) { c.alone++; if (MX.waver[v.id] !== undefined && S.t - MX.waver[v.id] <= 300) c.aloneWaver++;
            if (v.ai && v.ai.call) c.aloneCall++; // sent by a team call
            if (!(v.ai && v.ai.mode === 'back' && S.t - (MX.backT[v.id] || 0) >= 300)) c.aloneLate++; } // not yet retreating 5 s before
          if (padW[v.id] !== undefined && S.t - padW[v.id] <= 480) c.padBadKO++; delete padW[v.id];
          if (foes - (mates + 1) >= 2) c.outnum++;
          if (S.structs.some(s => !s.dead && s.team !== v.team && s.k !== 'inhib' && far(s, v) < towerRange(s) + 30)) c.tower++;
          if (v.ai && v.ai.mode === 'back' && S.t - (MX.backT[v.id] || 0) >= 60) c.koBack++; // caught while fleeing, not turning as it fell
          if (v.ultOn) { c.koUnl++; if (Math.round(v.ult) >= 100) c.koHold++; } }
        else if (e.t === 'pad') { const u = S.mons.find(m => m.id === e.id); if (!u) continue; const c = C[u.team]; c.padN++;
          let en = 0, al = 1; S.mons.forEach(m => { if (m.dead || m === u || Math.hypot(m.x - e.tx, m.y - e.ty) >= 700) return; if (m.team === u.team) al++; else if (!hidden(S, u.team, m)) en++; });
          if (en >= 2 && en > al) { c.padBad++; padW[u.id] = S.t + 54; } } // a dangerous jump: more enemies in sight at the landing spot than its side
        else if (e.t === 'ultgo') { const u = S.mons.find(m => m.id === e.id); if (!u) continue; const c = C[u.team]; c.ultCast++; (casts[u.id] = casts[u.id] || []).push(S.t);
          if (u.ultMv.k === 'rally') { c.heal++; if (u.hp < u.mhp * 0.35) c.healSelf++; else if (S.mons.filter(m => m.team === u.team && !m.dead && m.hp < m.mhp * 0.6 && far(m, u) < u.ultMv.q.ally).length < 2) c.healWaste++; } } }
      if ([5, 10].includes(S.t / 3600)) { const mn = S.t / 3600; S.mons.forEach(m => { const c = C[m.team]; c['n' + mn]++; c['t' + mn] += m.items.reduce((a, h) => a + h.l, 0); c['i' + mn] += ideal(m.earned); }); }
      if (S.t % 1800 === 0) { const a = [0, 1].map(t => { const s = S.mons.filter(m => m.team === t); return s.length ? s.reduce((x, m) => x + m.lvl, 0) / s.length : 0; }); lv.push(+(a[0] - a[1]).toFixed(2)); }
      if (S.t % 30) return;
      k++; T.push(S.t); const H = S.hill || null, onR = m => !m.dead && H && far(m, H) < H.r + m.r * 0.5;
      for (let i = 0; i < S.mons.length; i++) { const m = S.mons[i], c = C[m.team], W = F[m.id];
        if (!m.dead) { c.alive++; c.held += m.coin; if (m.ultOn) { c.ultOn++; if (m.ult >= 100) c.ultFull++; }
          if (m.ai && m.ai.mode === 'back') c.back++; if (far(m, MAP.bases[m.team]) < MAP.baseR) c.base++; if (onR(m)) c.ring++; }
        if (m.ultMv.k === 'rally') continue;
        // the fight windows: last sample's flags join the window, then a window ends every ten samples
        if (W.pend) { const p = W.pend; if (p.alive) { W.aliveN++; if (p.near) W.near = true; if (p.ready) W.readyN++; } }
        const cum = (MX.dm[m.id] || 0) + (MX.tm[m.id] || 0); if (k === 0) W.cum0 = cum;
        if (k && k % 10 === 0) close(m.id, m.team, k, cum, m.ultOn);
        let near = false; if (!m.dead) for (let j = 0; j < S.mons.length; j++) { const x = S.mons[j]; if (x.team !== m.team && !x.dead && far(x, m) < 600) { near = true; break; } }
        W.pend = { alive: !m.dead, near: near, ready: !m.dead && m.ultOn && Math.round(m.ult * 10) >= 1000 }; W.last = { cum: cum, on: m.ultOn };
      }
      if (H) [0, 1].forEach(t => { const c = C[t], mine = S.mons.filter(m => m.team === t); c.teamS++; if (mine.some(onR)) return; c.empty++;
        if (mine.some(m => !m.dead && !(m.ai && m.ai.mode === 'back') && Math.round(1000 * m.hp / m.mhp) >= 500)) c.emptyFit++; });
    },
    end(S) {
      S.mons.forEach(m => { const W = F[m.id], c = C[m.team]; c.mons++; c.coin += m.coin; c.tiers += m.items.reduce((a, h) => a + h.l, 0); c.kos += m.kos;
        if (m.ultMv.k === 'rally' || !W) return; if (W.last && W.w < k) close(m.id, m.team, k, W.last.cum, W.last.on); if (W.cur) done(W.cur, m.id, m.team); });
      [0, 1].forEach(t => { C[t].pts = S.score[t]; C[t].mins = S.t / 3600; C[t].start = MX.start[t]; C[t].retake = MX.retake[t]; });
      const avg = t => { const s = S.mons.filter(m => m.team === t); return s.length ? s.reduce((x, m) => x + m.lvl, 0) / s.length : 0; };
      return { lvEnd: S.mons.some(m => m.team === 1) ? +(avg(0) - avg(1)).toFixed(2) : 0, win: S.over.win, why: S.over.why, by: S.over.by || '', t: S.t, end: S.end, teams: C, lv: lv };
    },
  };
}

// a pooled share over matches (the sums' ratio) and its standard error from the spread between matches
function ratio(recs, team, a, b) {
  const xs = recs.map(r => team < 0 ? [r.teams[0][a] + r.teams[1][a], r.teams[0][b] + r.teams[1][b]] : [r.teams[team][a], r.teams[team][b]]);
  const A = xs.reduce((s, x) => s + x[0], 0), B = xs.reduce((s, x) => s + x[1], 0), n = xs.length; if (!B) return null;
  const R = A / B, v = n > 1 ? xs.reduce((s, x) => s + (x[0] - R * x[1]) ** 2, 0) * n / (n - 1) : 0;
  return { p: R, se: Math.sqrt(v) / B };
}
// a count a match: its mean and standard error (both teams: their sum in each match)
function perMatch(recs, team, a) {
  const xs = recs.map(r => team < 0 ? r.teams[0][a] + r.teams[1][a] : r.teams[team][a]), n = xs.length; if (!n) return null;
  const m = xs.reduce((s, x) => s + x, 0) / n, v = n > 1 ? xs.reduce((s, x) => s + (x - m) ** 2, 0) / (n - 1) : 0;
  return { p: m, se: Math.sqrt(v / n) };
}

function report(recs, label, mode, rift) {
  const f = (x, pct, dp) => !x ? '-' : pct ? (100 * x.p).toFixed(dp === undefined ? 0 : dp) + '% ±' + (100 * x.se).toFixed(dp === undefined ? 0 : dp) : x.p.toFixed(dp === undefined ? 1 : dp) + ' ±' + x.se.toFixed(dp === undefined ? 1 : dp);
  const row = (name, fn, pct, dp) => console.log('  ' + name.padEnd(58) + [0, 1, -1].map(t => f(fn(t), pct, dp).padEnd(15)).join(''));
  const sh = (a, b) => t => ratio(recs, t, a, b), pm = a => t => perMatch(recs, t, a);
  console.log(`how the CPUs played (${recs.length} match${recs.length === 1 ? '' : 'es'}, ${label}); per team, ± one standard error over matches:`);
  console.log('  ' + ''.padEnd(58) + 'blue'.padEnd(15) + 'red'.padEnd(15) + 'both');
  row('knock-outs suffered a match', pm('ko'));
  row('  under an enemy tower', sh('tower', 'ko'), true);
  row('  alone against two or more', sh('alone', 'ko'), true);
  row('    of those, the fight gate wavered in the 5 s before', sh('aloneWaver', 'alone'), true);
  row('      on a team call', sh('aloneCall', 'alone'), true);
  row('      not yet retreating 5 s before', sh('aloneLate', 'alone'), true);
  row('  outnumbered by two or more', sh('outnum', 'ko'), true);
  row('  retreating for 1 s or more', sh('koBack', 'ko'), true);
  row('  holding a full Ultimate (of those with it unlocked)', sh('koHold', 'koUnl'), true);
  row('fights with a full Ultimate (2 s or more) a match', pm('fF'));
  row('  of them, the Ultimate left unused', sh('fU', 'fF'), true);
  row('Ultimate ready and unused, of the time alive with it', sh('ultFull', 'ultOn'), true);
  row('Ultimates used a match', pm('ultCast'));
  row('fights taken up by the gate a match', pm('start'));
  row('  taken up again within 90 ticks of dropping one', pm('retake'));
  row('item tiers at minute 5 (of nine)', sh('t5', 'n5'), false, 2);
  row('  shopping the instant it can afford', sh('i5', 'n5'), false, 2);
  row('item tiers at minute 10', sh('t10', 'n10'), false, 2);
  row('  shopping the instant it can afford', sh('i10', 'n10'), false, 2);
  row('coins unspent at the end', sh('coin', 'mons'), false, 0);
  row('time retreating, of the time alive', sh('back', 'alive'), true);
  row('time in its own base', sh('base', 'alive'), true);
  if (mode === 'hill') {
    row('on the ring, of the time alive', sh('ring', 'alive'), true);
    row('points a minute', sh('pts', 'mins'));
    row('nobody of the team on the ring, of the time', sh('empty', 'teamS'), true);
    row('  while a teammate above half health is not retreating', sh('emptyFit', 'teamS'), true);
  }
  const heal = recs.reduce((a, r) => a + r.teams[0].heal + r.teams[1].heal, 0);
  if (heal) { const s = recs.reduce((a, r) => a + r.teams[0].healSelf + r.teams[1].healSelf, 0), w = recs.reduce((a, r) => a + r.teams[0].healWaste + r.teams[1].healWaste, 0);
    console.log(`  team heals: ${heal}, of which ${s} to save a caster below 35% and ${w} with fewer than two hurt teammates`); }
  if (rift) { row('launch-pad jumps a match', pm('padN')); row('  into more enemies in sight than its side, a match', pm('padBad')); row('    knocked out within 8 s of landing, a match', pm('padBadKO'), false, 2); }
  if (rift) { const at = [3, 5, 8].map(mn => { let lead = 0, won = 0, even = 0, n = 0; recs.forEach(r => { const g = r.lv[mn * 2 - 1]; if (g === undefined) return; n++; if (!g) { even++; return; } lead++; if ((g > 0 ? 0 : 1) === r.win) won++; });
    return `minute ${mn}: ${n ? Math.round(100 * won / Math.max(1, lead)) + '% of ' + lead : '-'}${even ? ' (' + even + ' even)' : ''}`; });
    console.log('  the side ahead in levels won: ' + at.join(', '));
    const g = [3, 5, 8].map(mn => { const a = recs.map(r => r.lv[mn * 2 - 1]).filter(x => x !== undefined); return a.length ? (a.reduce((s, x) => s + Math.abs(x), 0) / a.length).toFixed(2) : '-'; });
    console.log(`  levels apart on average at minutes 3, 5 and 8: ${g.join(', ')}`); }
  let share = 0, gap = 0, n = 0, short = 0;
  recs.forEach(r => { gap += Math.abs(r.lvEnd || 0); });
  recs.forEach(r => { const k = [r.teams[0].kos, r.teams[1].kos]; if (k[0] + k[1]) { share += Math.max(k[0], k[1]) / (k[0] + k[1]); n++; } if (r.t < r.end * 0.55) short++; });
  if (n) console.log(`  one-sided: the side with more knock-outs had ${Math.round(100 * share / n)}% of them; ${(gap / recs.length).toFixed(1)} levels apart at the end; ${short} of ${recs.length} over in under 55% of the time`);
}

module.exports = { install, watcher, report, ratio, perMatch };
