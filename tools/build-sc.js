#!/usr/bin/env node
// Fills sc/ with the PMD Sprite Collab files the game uses (since v50 the art is hosted with the game): for every Pokémon
// it can show, AnimData.xml, the six sheets it draws (CopyOf followed), the few extra sheets it has of the ones that bring
// it to life (EXTRA: asleep, fainting, a pose, a nod, eating), the shiny sheets where there are some, the portrait (and
// the fiercer face its Ultimate cut-in shows) and credits.txt, plus credit_names.txt. Only missing files are downloaded,
// so after adding Pokémon to the game, run it again:
//   node tools/build-sc.js            # download what is missing
//   node tools/build-sc.js --refresh  # download everything again
//   node tools/build-sc.js --index    # only write js/scindex.js again, from what is in sc/ (every run ends with that)
// Then squeeze the new pictures losslessly, as the rest were: oxipng -o 2 --strip safe -r sc/
// The art is CC BY-NC 4.0 (sc/README.md, sc/LICENSE.md).
'use strict';
const fs = require('fs'), path = require('path');
const { load } = require('../tests/load');
const BASE = 'https://raw.githubusercontent.com/PMDCollab/SpriteCollab/master/', OUT = path.join(__dirname, '..', 'sc');
const EXTRA = ['Sleep', 'Faint', 'Pose', 'Nod', 'Eat']; // as js/assets.js SC_EXTRA: only some Pokémon have these
const ANIMS = ['Walk', 'Idle', 'Attack', 'Shoot', 'Charge', 'Hurt'].concat(EXTRA), refresh = process.argv.includes('--refresh');
const pad4 = function (n) { return ('000' + n).slice(-4); };
const G = load(), SPRITE = G.get('SPRITE'), LG = G.get('LEGEND');
const dexes = Object.keys(G.get('BYDEX')).map(Number).filter(function (d) { return LG.indexOf(d) < 0; }).concat([G.get('LEGENDARY').dex, G.get('LEGEND_SK').dex]);
const stats = { got: 0, had: 0, none: 0 };
async function get(rel, optional, as) { // as: where to save it, if not under its own name
  const f = path.join(OUT, as || rel);
  if (!refresh && fs.existsSync(f)) { stats.had++; return fs.readFileSync(f); }
  for (let t = 0; t < 4; t++) {
    const r = await fetch(BASE + rel).catch(function () { return null; });
    if (r && r.ok) { const b = Buffer.from(await r.arrayBuffer()); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, b); stats.got++; return b; }
    if (r && r.status === 404) { stats.none++; if (!optional) console.log('missing upstream:', rel); return null; }
    await new Promise(function (ok) { setTimeout(ok, 2000 * (t + 1)); });
  }
  throw new Error('could not download ' + rel);
}
function sheets(xml) {
  const meta = {}, out = {};
  xml.replace(/<Anim>([\s\S]*?)<\/Anim>/g, function (m, a) { const g = function (t) { const r = new RegExp('<' + t + '>([^<]*)</' + t + '>').exec(a); return r ? r[1].trim() : ''; }; meta[g('Name')] = { copy: g('CopyOf'), fw: +g('FrameWidth') || 0 }; return m; });
  ANIMS.forEach(function (n) { let f = n, m = meta[n]; for (let hop = 0; m && m.copy && hop < 4; hop++) { f = m.copy; m = meta[f]; } if (m && m.fw) out[f] = 1; });
  return Object.keys(out);
}
async function folder(dir, optional) {
  const xml = await get(dir + 'AnimData.xml', optional); if (!xml) return;
  for (const f of sheets(xml.toString())) await get(dir + f + '-Anim.png');
}
async function one(dex) {
  const sp = SPRITE[dex], d4 = pad4(sp ? sp[0] : dex), dir = 'sprite/' + d4 + '/' + (sp && sp[1] ? sp[1] + '/' : '');
  const f = (sp && sp[1] ? sp[1] : '0000').split('/'); f[1] = '0001';
  await folder(dir, false); await folder('sprite/' + d4 + '/' + f.join('/') + '/', true); // the shiny sheets, if any
  const pd = 'portrait/' + pad4(sp && sp[3] ? sp[0] : dex) + '/';
  await get(pd + 'Normal.png', false);
  // the face its Ultimate cut-in shows (v118): Determined, else Shouting, else Angry, saved as Ult.png (none: the cut-in
  // shows the Normal portrait)
  for (const e of ['Determined', 'Shouting', 'Angry']) if (await get(pd + e + '.png', true, pd + 'Ult.png')) break;
  await get(dir + 'credits.txt', true);
}
// js/scindex.js: which sheets each Pokémon's folder holds, so the page asks for them along with AnimData.xml instead of
// after it, and which have no Ult.png, so none is asked for a file that isn't there. A letter a sheet (LET); the commonest
// set stands for every Pokémon not listed.
const LET = { Walk: 'w', Idle: 'i', Attack: 'a', Shoot: 's', Charge: 'c', Hurt: 'h', Sleep: 'Z', Faint: 'F', Pose: 'P', Nod: 'N', Eat: 'E', Shake: 'k', SpAttack: 'q', RearUp: 'r' };
function ranges(a) { const o = []; a = a.slice().sort(function (x, y) { return x - y; }); for (let i = 0; i < a.length; i++) { let j = i; while (a[j + 1] === a[j] + 1) j++; o.push(j > i ? a[i] + '-' + a[j] : String(a[i])); i = j; } return o.join(' '); }
function index() {
  const sets = {}, noUlt = [];
  dexes.forEach(function (dex) {
    const sp = SPRITE[dex], f = path.join(OUT, 'sprite', pad4(sp ? sp[0] : dex), sp && sp[1] ? sp[1] : '', 'AnimData.xml'); if (!fs.existsSync(f)) return;
    const k = sheets(fs.readFileSync(f, 'utf8')).map(function (n) { if (!LET[n]) throw new Error('no letter for the sheet ' + n); return LET[n]; }).sort().join(''); (sets[k] = sets[k] || []).push(dex);
    if (!fs.existsSync(path.join(OUT, 'portrait', pad4(sp && sp[3] ? sp[0] : dex), 'Ult.png'))) noUlt.push(dex);
  });
  const ks = Object.keys(sets).sort(function (a, b) { return sets[b].length - sets[a].length; });
  return "'use strict';\n// Written by tools/build-sc.js (--index): the sheets each Pokémon has in sc/, by letter (SC_LET), so they are asked for along\n// with its AnimData.xml rather than once that is in (js/assets.js scLoad): a round trip less for each Pokémon in a match.\n// 'letters:dexes', the first set standing for every Pokémon not listed; SC_NOULT: those with no Ult.png.\n" +
    'const SC_LET = ' + JSON.stringify(Object.keys(LET).reduce(function (o, n) { o[LET[n]] = n; return o; }, {})) + ';\nconst SC_SETS = \'' + ks.map(function (k, i) { return k + ':' + (i ? ranges(sets[k]) : ''); }).join('|') + '\';\nconst SC_NOULT = \'' + ranges(noUlt) + '\';\n';
}
function writeIndex() { fs.writeFileSync(path.join(__dirname, '..', 'js', 'scindex.js'), index()); }
if (process.argv.includes('--index')) { writeIndex(); process.exit(0); }
(async function () {
  await get('credit_names.txt', false);
  let i = 0;
  await Promise.all(Array.from({ length: 8 }, async function () { while (i < dexes.length) await one(dexes[i++]); }));
  writeIndex();
  console.log(dexes.length + ' Pokémon: ' + stats.got + ' files downloaded, ' + stats.had + ' already here, ' + stats.none + ' not in the Sprite Collab (shiny sheets and credits some Pokémon lack)');
})().catch(function (e) { console.error(e.message); process.exit(1); });
