// Loads the game's DOM-free scripts into a fresh context, as the page does with classic scripts: each file's top-level
// names are visible to the files after it. Returns what game.js exports, plus a way to read any global (G.get('MAPS')).
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
// The scripts the simulation needs, in the order index.html loads them.
const SIM_FILES = ['js/data.js'].concat(fs.existsSync(path.join(ROOT, 'js/learn.js')) ? ['js/learn.js'] : []).concat(fs.existsSync(path.join(ROOT, 'js/abilities.js')) ? ['js/abilities.js'] : [], fs.existsSync(path.join(ROOT, 'js/maps.js')) ? ['js/maps.js'] : [], ['js/game.js']);
function load(files) {
  const ctx = { console: console, Math: Math, Object: Object, JSON: JSON, Set: Set, Map: Map, module: { exports: {} } };
  vm.createContext(ctx);
  (files || SIM_FILES).forEach(function (f) { vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }); });
  const G = ctx.module.exports;
  G.get = function (name) { return vm.runInContext(name, ctx); };
  return G;
}
// A seeded pick of teams, the same every run. The seed is stirred first (v117): the first draw was seed × 16807 / 2³¹,
// which for any seed under about 200 picked the first line, so every test match led with Bulbasaur.
function picker(seed) {
  let s = seed % 2147483647 || 1;
  const r = function () { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 3; i++) r();
  return function (G) { const b = G.BASES[Math.floor(r() * G.BASES.length)]; return { base: b.dex, path: Math.floor(r() * G.linePaths(b.dex).length) }; };
}
module.exports = { load: load, picker: picker, ROOT: ROOT };
