'use strict';
// The first-match card (js/lesson.js, v139): every kind of match has its scenes and short lines, every scene can be drawn at
// any moment of its loop at any size the card gives it, always on whole pixels, and leaves the canvas as it found it.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const L0 = require('./load').load(), G = {}, read = function (f) { return fs.readFileSync(path.join(__dirname, '..', f), 'utf8'); };
['MODES', 'BRAWL', 'HORDE', 'MINION', 'ROLE_LANE', 'clamp'].forEach(function (k) { G[k] = L0.get(k); });
let bad = [], n = 0, at = '';
const whole = function (what, a) { n++; for (let i = 0; i < a.length; i++) if (!Number.isInteger(a[i])) bad.push(at + ' ' + what + ' ' + a.join()); };
const pic = function (w, h) { return { width: w, height: h, ox: w >> 1, oy: h >> 1, ok: true }; };
const canvas = { globalAlpha: 1, imageSmoothingEnabled: false, set fillStyle(c) { assert.match(String(c), /^(#[0-9a-f]{6}|rgba?\([\d.,]+\))$/i, at + ' colour ' + c); }, fillRect: function (x, y, w, h) { whole('fillRect', [x, y, w, h]); if (w < 0 || h < 0) bad.push(at + ' negative box'); }, drawImage: function () { const a = Array.prototype.slice.call(arguments, 1); assert.ok(arguments[0], at + ' no picture'); whole('drawImage', a); } };
const drawn = [], ctx = vm.createContext({ console: console, Math: Math, st: {}, S: null, clamp: G.clamp, MODES: G.MODES, BRAWL: G.BRAWL, HORDE: G.HORDE, MINION: G.MINION, ROLE_LANE: G.ROLE_LANE, SC: {}, SLN: 8, STG: { line: [4], at: 0 }, document: { createElement: function () { return {}; } },
  stgPic: function (id) { return Object.assign(pic(id === 'arena' ? 740 : 1060, id === 'arena' ? 300 : 320), { id: id }); }, scGet: function () { return { h: 24 }; }, scKey: function (d, s) { return d + s; }, scDraw: function (g, set, an, f, row, x, y) { whole('sprite', [x, y]); assert.ok(f >= 0 && row >= 0 && row < 8, at + ' frame ' + f + ' row ' + row); drawn.push([x, y]); },
  daisCard: function (g, x0, y0, own, hit) { whole('dais', [x0, y0]); assert.ok((own === 0 || own === 2) && hit >= 0 && x0 >= 0 && y0 >= 0, at); },
  ptCanvas: function (s) { return pic(String(s).length * 6, 9); }, bico: function () { return pic(9, 9); }, slashPic: function () { return pic(27, 20); }, fxAt: function () { return pic(60, 40); }, FXS: { dust: { n: 11, fps: 20 }, boom: { n: 15, fps: 21 }, sparkle: { n: 11, fps: 18 } },
  TWK: {}, towerSlice: function () { return true; }, towerPic: function (t, l, s) { assert.ok(l >= 0 && l < 4 && s >= 0 && s < 5, at + ' tower ' + l + ':' + s); return { c: pic(64, 100), ax: 32, ay: 88 }; }, towerShade: function () { return { c: pic(60, 40), ax: 30, ay: 20 }; }, TWB: [{ crys: 40 }, { crys: 55 }, { crys: 66 }, { crys: 34 }], STK: { CFR: 12, crysFrame: function (t, r, h, i) { assert.ok(i >= 0 && i < 12); return {}; }, draw: function (g, m, x, y) { whole('crystal', [x, y]); } }, lit: function (c) { return c; },
  ovalW: new Function('rx', 'ry', 'j', /function ovalW\(rx, ry, j\) \{(.*)\}/.exec(read('js/pixel.js'))[1]) });
vm.runInContext(read('js/lesson.js') + '\nthis.X = { LES: LES, LESSON: LESSON, LSTOUCH: LSTOUCH, LSROLE: LSROLE, LSA: LSA, lsDraw: lsDraw, lsCast: lsCast };', ctx, { filename: 'js/lesson.js' }); const X = ctx.X;

test('every kind of match has three or four scenes, each with a short line', function () {
  assert.deepEqual(Object.keys(X.LESSON).sort(), ['brawl', 'duel', 'hill', 'rift', 'skirmish', 'survival']); const used = {};
  Object.keys(X.LESSON).forEach(function (k) { const C = X.LESSON[k]; assert.ok(C.t.length <= 22, C.t); assert.ok(C.s.length === 3 || C.s.length === 4, k); C.s.forEach(function (s) { assert.ok(X.LES[s[0]], k + ' ' + s[0]); used[s[0]] = 1; if (s[0] !== 'lanes') assert.ok(s[1].length > 10 && s[1].length <= 46, s[1]); }); });
  X.LSTOUCH.forEach(function (s) { used[s[0]] = 1; assert.ok(s[1].length <= 28, s[1]); }); assert.deepEqual(Object.keys(X.LES).filter(function (k) { return !used[k]; }), [], 'scenes nobody sees');
  Object.keys(G.ROLE_LANE).forEach(function (r) { assert.ok(X.LSROLE[r] && X.LSROLE[r].length <= 46, r); });
});
test('a scene draws at every tick and size on whole pixels', function () {
  X.lsCast(); X.LSA.team = [4, 7, 25]; X.LSA.foes = [94, 133, 66]; X.LSA.thumb = true; bad = [];
  Object.keys(X.LES).forEach(function (k) { const D = X.LES[k]; assert.ok(D.at > 0 && D.at < D.L, k); [[57, 40], [82, 52], [101, 51], [137, 50], [167, 93], [215, 104]].forEach(function (s) { for (let t = 0; t < D.L; t += 3) { at = k + ' ' + s.join('x') + ' @' + t; X.lsDraw(k, canvas, s[0], s[1], t); assert.equal(canvas.globalAlpha, 1, at); } }); });
  assert.deepEqual(bad.slice(0, 5), []); assert.ok(n > 1e5, 'it drew: ' + n);
});
test('the ticks between two frames of a phone are fractions: a scene takes those too', function () {
  bad = []; Object.keys(X.LES).forEach(function (k) { const D = X.LES[k]; for (let t = 0.37; t < D.L; t += 7.13) { at = k + ' @' + t; X.lsDraw(k, canvas, 88, 54, t); } }); assert.deepEqual(bad.slice(0, 5), []);
});
test('your Pokémon is in the picture at the still moment of each scene', function () {
  Object.keys(X.LES).forEach(function (k) { [[88, 54], [167, 93]].forEach(function (s) { if (k === 'lanes' && s[0] < 90) return; drawn.length = 0; X.lsDraw(k, canvas, s[0], s[1], X.LES[k].at); assert.ok(drawn.some(function (p) { return p[0] > 4 && p[0] < s[0] - 4 && p[1] > 14 && p[1] <= s[1]; }), k + ' ' + s + ' ' + JSON.stringify(drawn)); }); });
});
test('each role is shown the way to its lane', function () {
  bad = []; Object.keys(G.ROLE_LANE).forEach(function (r) { X.LSA.role = r; for (let t = 0; t < 260; t += 5) { at = 'lanes ' + r + ' @' + t; X.lsDraw('lanes', canvas, 101, 56, t); } }); assert.deepEqual(bad, []);
});
test('no switch in Settings or the pause menu loses its role to a comment', function () {
  const L = read('js/main.js').split('\n').find(function (l) { return l.indexOf("el('button', 'sw')") >= 0; }), i = L.indexOf('//'); assert.ok(L.indexOf("b.setAttribute('role', 'switch')") > 0); assert.ok(i < 0 || i > L.indexOf("b.setAttribute('role', 'switch')"), 'the role is behind a comment');
});
