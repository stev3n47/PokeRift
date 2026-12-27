// The map's drawn props: js/props.js from sprite-gen's grids. node tools/props/build.mjs
//
// Each *-spec.json here is what sprite-gen (github.com/aldegad/sprite-gen, Apache-2.0) was asked to draw:
//   sprite-gen pixel-draw --spec tools/props/ruins-spec.json --candidates 2 --effort high --out-dir <dir>
// and *-1.txt, *-2.txt are its two answers, a letter a pixel, which can be edited by hand. Its gate G6 (every frame the
// same height) fails them: that is for the frames of an animation, and these are different things on one sheet.
// The picket fence was drawn over its split rails by hand in v166 (from a way off, posts and rails read as letters).
// tools/crests/ is the river's crests the same way: a 32-pixel tile of open water in four frames.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)), root = join(here, '..', '..');
function grid(file) { // { pal: { letter: colour }, frames: [[name, rows]] }
  const pal = {}, frames = []; let cur = null;
  for (const ln of readFileSync(file, 'utf8').split(/\r?\n/)) { let m;
    if ((m = /^FRAME (\S+)/.exec(ln))) frames.push([m[1], cur = []]); else if (cur) { if (/^\S{16,}$/.test(ln.trim())) cur.push(ln.trim()); } else if ((m = /^(\S) (#[0-9A-Fa-f]{6})$/.exec(ln))) pal[m[1]] = m[2].toLowerCase(); }
  return { pal, frames };
}
const trim = (rows) => { let r = rows.slice(); while (r.length && !/[^.]/.test(r[0])) r.shift(); while (r.length && !/[^.]/.test(r[r.length - 1])) r.pop(); let a = 1e9, b = 0; r.forEach((q) => { const i = q.search(/[^.]/); if (i >= 0) { a = Math.min(a, i); b = Math.max(b, q.replace(/\.+$/, '').length); } }); return r.map((q) => q.slice(a, b)); };
const out = {}; for (const f of readdirSync(here).filter((n) => /-\d\.txt$/.test(n)).sort()) { const g = grid(join(here, f)); for (const [name, rows] of g.frames) { const t = trim(rows), used = {}; t.join('').split('').forEach((c) => { if (c !== '.') used[c] = g.pal[c]; }); (out[name] = out[name] || []).push({ p: used, r: t }); } }
const C = grid(join(root, 'tools', 'crests', 'grid.txt'));
let s = "'use strict';\n// Made by tools/props/build.mjs; don't edit. The map's props and the river's crests, drawn with sprite-gen's pixel-draw\n// (github.com/aldegad/sprite-gen) in our own colours: a letter a pixel, '.' nothing. Used by js/stack.js (flat) and js/meadow.js (crests).\nconst PROPS = {\n";
s += Object.keys(out).sort().map((k) => `  ${k}: [${out[k].map((q) => `{ p: ${JSON.stringify(q.p).replace(/"/g, "'")},\n    r: ${JSON.stringify(q.r).replace(/"/g, "'")} }`).join(',\n    ')}]`).join(',\n') + '\n};\n';
s += `const CRESTS = { p: ${JSON.stringify(C.pal).replace(/"/g, "'")}, f: [\n${C.frames.map((f) => '  ' + JSON.stringify(f[1]).replace(/"/g, "'")).join(',\n')}] };\n`;
s += "if (typeof module !== 'undefined') module.exports = { PROPS: PROPS, CRESTS: CRESTS };\n";
writeFileSync(join(root, 'js', 'props.js'), s); console.log('js/props.js:', Object.keys(out).map((k) => k + ' x' + out[k].length).join(', '), '|', (s.length / 1024).toFixed(1), 'KB');
