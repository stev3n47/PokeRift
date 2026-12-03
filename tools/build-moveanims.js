#!/usr/bin/env node
// Builds js/moveanims.js: Pokémon Showdown's move animations, taken from the Showdown client's source.
//
// Usage: node tools/build-moveanims.js SHOWDOWN_CLIENT_DIR [OUT_FILE]
//   SHOWDOWN_CLIENT_DIR is a checkout of https://github.com/smogon/pokemon-showdown-client
//   Needs esbuild (npm install esbuild) to turn the TypeScript into plain JavaScript.
//
// It keeps three tables and nothing else from the client:
//   - BattleEffects (battle-animations.ts): each effect image's file name and size
//   - BattleOtherAnims (battle-animations.ts): shared pieces the move animations call, such as a contact hit
//   - BattleMoveAnims (battle-animations-moves.ts): one animation per move, plus moves that reuse another's
// The game runs them with its own small stand-in for Showdown's battle scene (js/moveanim.js).
'use strict';
const fs = require('fs'), path = require('path');
const esbuild = require('esbuild');

const SRC = path.join(process.argv[2] || '', 'play.pokemonshowdown.com', 'src');
const OUT = process.argv[3] || path.join(__dirname, '..', 'js', 'moveanims.js');
const anims = fs.readFileSync(path.join(SRC, 'battle-animations.ts'), 'utf8');
const moves = fs.readFileSync(path.join(SRC, 'battle-animations-moves.ts'), 'utf8');

// Cut a top-level `const NAME ... = {` block out of a file, up to its closing `};` at the start of a line.
function block(text, head) {
  const i = text.indexOf(head);
  if (i < 0) throw new Error('not found: ' + head);
  const j = text.indexOf('\n};\n', i);
  if (j < 0) throw new Error('no end for: ' + head);
  return text.slice(i, j + 4);
}
const effects = block(anims, 'const BattleEffects: { [k: string]: SpriteData } = {');
const other = block(anims, 'export const BattleOtherAnims: AnimTable = {').replace(/^export /, '');
// the moves file: everything after its imports, with `export` dropped
const body = moves.slice(moves.indexOf('export const BattleMoveAnims')).replace(/^export /gm, '');

const ts = [
  'type AnimTable = any; type SpriteData = any; type ScenePos = any; type JQuery = any;',
  // Showdown's own address, used by a few moves for background pictures; the game only reads the colours.
  "const Config = { routes: { client: 'play.pokemonshowdown.com' } };",
  effects, other, body,
  'export { BattleEffects as fx, BattleOtherAnims as other, BattleMoveAnims as moves };',
].join('\n');

const out = esbuild.transformSync(ts, { loader: 'ts', format: 'iife', globalName: 'SDX', target: 'es2017', minify: true, legalComments: 'none' });
const head = `// Pokémon Showdown's move animations, built by tools/build-moveanims.js from the Showdown client
// (https://github.com/smogon/pokemon-showdown-client). Do not edit by hand.
// The move animations (battle-animations-moves.ts) are CC0, by Guangcong Luo and Showdown's contributors.
// The effect table and shared animations come from battle-animations.ts, which is MIT
// ("The battle replay/animation engine (battle-*.ts) by itself is MIT", copyright Guangcong Luo) and mostly CC0.
`;
fs.writeFileSync(OUT, head + out.code);
const SDX = new Function(out.code + '; return SDX;')();
console.log(path.basename(OUT), fs.statSync(OUT).size, 'bytes:', Object.keys(SDX.moves).length, 'moves,', Object.keys(SDX.other).length, 'shared,', Object.keys(SDX.fx).length, 'effects');

// Copy the effect pictures into img/fx/. Showdown's fx folder is CC0 except a few pictures under GPL or CC BY-SA
// (its fx/LICENSE lists them); those are left out here, and js/moveanim.js fetches them from Showdown's repository.
const NOT_CC0 = ['icicle.png', 'icicle-pink.png', 'lightning.png', 'bone.png', 'rocks.png', 'rock1.png', 'rock2.png'];
const FXIN = path.join(process.argv[2] || '', 'play.pokemonshowdown.com', 'fx');
const FXOUT = path.join(path.dirname(OUT), '..', 'img', 'fx');
fs.mkdirSync(FXOUT, { recursive: true });
let n = 0, bytes = 0;
const files = new Set(Object.values(SDX.fx).map(function (e) { return e.url && e.url.split('/').pop(); }).filter(Boolean));
files.forEach(function (f) {
  if (NOT_CC0.indexOf(f) >= 0) return;
  const src = path.join(FXIN, f);
  if (!fs.existsSync(src)) { console.log('missing:', f); return; }
  fs.copyFileSync(src, path.join(FXOUT, f)); n++; bytes += fs.statSync(src).size;
});
console.log('img/fx:', n, 'pictures,', bytes, 'bytes (left out, not CC0:', NOT_CC0.join(', ') + ')');
