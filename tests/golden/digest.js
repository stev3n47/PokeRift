// Plays fixed CPU matches and reduces each to a hash of every event it raised and its final state. Any change to the rules,
// however small, changes the hash. tests/golden.test.js compares against skirmish.json; record it again with
//   node tests/golden/digest.js --write
// only when a change to Skirmish is meant (and say so in the commit).
'use strict';
const crypto = require('crypto'), fs = require('fs'), path = require('path');
const { load, picker } = require('../load');
const CASES = [];
[1, 2, 3].forEach(function (size) { [11, 22, 33, 44].forEach(function (seed) { CASES.push({ size: size, seed: seed, minutes: 6, diff: 'normal' }); }); });
CASES.push({ size: 3, seed: 55, minutes: 6, diff: 'easy', diffRed: 'hard' }, { size: 2, seed: 66, minutes: 4, diff: 'hard' });
function digest(c) {
  const G = load(), pick = picker(c.seed), blue = [], red = [];
  for (let i = 0; i < c.size; i++) { blue.push(pick(G)); red.push(pick(G)); }
  const S = G.newMatch(Object.assign({ blue: blue, red: red, human: -1, diff: c.diff, diffRed: c.diffRed, minutes: c.minutes, seed: 1000 + c.seed }, c.map ? { map: c.map } : {}));
  const h = crypto.createHash('sha1');
  while (!S.over) { G.step(S, {}); if (S.ev.length) { h.update(S.t + JSON.stringify(S.ev)); S.ev.length = 0; } }
  h.update(JSON.stringify({ over: S.over, t: S.t, score: S.score, mons: S.mons.map(function (m) { return [m.M.dex, m.lvl, m.x, m.y, m.hp, m.kos, m.deaths, m.assists, m.coin, m.items]; }), structs: S.structs.map(function (s) { return [s.hp, s.dead]; }) }));
  return { case: c, hash: h.digest('hex').slice(0, 16), over: S.over, score: S.score };
}
module.exports = { CASES: CASES, digest: digest, FILE: path.join(__dirname, 'skirmish.json') };
if (require.main === module) {
  const out = CASES.map(digest);
  out.forEach(function (d) { console.log(JSON.stringify(d.case), d.hash, JSON.stringify(d.over), d.score.join('-')); });
  if (process.argv.includes('--write')) { fs.writeFileSync(module.exports.FILE, JSON.stringify(out.map(function (d) { return { case: d.case, hash: d.hash }; }), null, 1) + '\n'); console.log('wrote', module.exports.FILE); }
}
