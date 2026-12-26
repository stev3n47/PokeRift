'use strict';
// js/life.js: the light that comes down through the trees (v149).
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm'), { load } = require('./load');
const src = fs.readFileSync(path.join(__dirname, '..', 'js/life.js'), 'utf8'), part = src.slice(src.indexOf('const RAYL'), src.indexOf('// ----- butterflies -----'));
const G = load(), MAPS = G.get('MAPS'), built = function (id) { return Object.values(MAPS).filter(function (m) { return m.id === id; })[0]; };
const D = [], C = vm.createContext({ Math, inJungle: G.get('inJungle'), blockedAt: G.get('blockedAt'), document: { createElement: function () { const c = { getContext: function () { return { createImageData: function (w, h) { return { data: new Uint8ClampedArray(w * h * 4) }; }, putImageData: function (im) { c.D = im.data; } }; } }; return c; } } });
vm.runInContext(part + ';globalThis.R = { raySpots, rayBeam, rayPool, RAYS, RAYL, RAYSK };', C); const R = C.R;
test('light: it falls on open ground, with trees up the way it comes from', function () {
  ['rift', 'skirmish'].forEach(function (id) { const M = built(id), L = R.raySpots(M); assert.ok(L.length >= 6 && L.length < 60, id + ' ' + L.length);
    L.forEach(function (s) { const x = s.x * 2, y = s.y * 2; assert.ok(!G.get('blockedAt')(M, x, y), 'open ground'); assert.ok([50, 70, 90, 110, 130, 150].some(function (d) { return G.get('blockedAt')(M, x - d / 2, y - d); }), 'trees above'); assert.ok(Number.isInteger(s.x) && Number.isInteger(s.y)); });
    assert.deepStrictEqual(JSON.stringify(R.raySpots(M)), JSON.stringify(L), 'the same places every match'); });
  assert.strictEqual(R.raySpots(built('arena') || {}).length, 0, 'no trees, no beams');
});
test('light: a few beams of different widths, bright where they land, faint up in the leaves', function () {
  R.RAYS.forEach(function (S, v) { assert.ok(S.length >= 3 && new Set(S.map(function (b) { return b[1]; })).size >= 3); for (let i = 1; i < S.length; i++) assert.ok(S[i][0] >= S[i - 1][0] + S[i - 1][1], 'with gaps between them'); assert.ok(R.rayPool(v, 0).D.some(function (a, i) { return i % 4 === 3 && a > 150; })); });
  const c = R.rayBeam(8, 0), row = function (y) { let n = 0; for (let x = 0; x < c.width; x++) n += c.D[(y * c.width + x) * 4 + 3]; return n; }; assert.ok(row(4) < row(60) * 0.3); assert.strictEqual(R.rayBeam(8, 0), c, 'made once');
  const g = R.rayBeam(8, 4), i = (50 * c.width + 28) * 4; assert.ok(c.D[i + 3] && g.D[i + 2] < c.D[i + 2] && g.D[i + 1] < c.D[i + 1], 'golden later on');
});
