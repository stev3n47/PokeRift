// Plays a CPU match to the end and reports what went wrong, if anything: numbers that stopped being numbers, Pokémon stuck
// in one spot, Pokémon outside the map. Shared by tests/sim.test.js and the Rift tests.
'use strict';
const { load, picker } = require('./load');
function play(o) {
  const G = load(), pick = picker(o.seed), blue = [], red = [];
  for (let i = 0; i < o.size; i++) { blue.push(pick(G)); red.push(pick(G)); }
  const S = G.newMatch({ blue: blue, red: red, human: -1, minutes: o.minutes, seed: o.seed, map: o.map, diff: o.diff || 'normal', brawl: o.brawl, mut: o.mut });
  const bad = [], last = {}, still = {}, M = S.map;
  while (!S.over) {
    G.step(S, {}); S.ev.length = 0;
    if (S.t % 600 !== 0) continue; // every 10 s
    S.units.forEach(function (u) {
      if (u.dead) return;
      if (!isFinite(u.x) || !isFinite(u.y) || !isFinite(u.hp)) bad.push('t' + S.t + ' ' + u.k + ' ' + u.id + ' has a bad number');
      if (u.x < 0 || u.y < 0 || u.x > M.W || u.y > M.H) bad.push('t' + S.t + ' ' + u.k + ' ' + u.id + ' outside the map');
    });
    S.mons.forEach(function (m) { // a CPU Pokémon that has neither moved nor dealt damage in 40 s, away from its base, is stuck
      if (m.dead || G.get('inBase')(m, m.team)) { still[m.id] = 0; last[m.id] = null; return; }
      const p = last[m.id]; still[m.id] = p && Math.hypot(p.x - m.x, p.y - m.y) < 8 && m.dealt === p.d ? (still[m.id] || 0) + 1 : 0; last[m.id] = { x: m.x, y: m.y, d: m.dealt }; // a long fight from one spot (a ranged Pokémon on a boss) is not stuck
      if (still[m.id] === 4) bad.push('t' + S.t + ' ' + m.M.name + ' stuck at ' + Math.round(m.x) + ',' + Math.round(m.y));
    });
  }
  return { S: S, G: G, bad: bad };
}
module.exports = { play: play };
