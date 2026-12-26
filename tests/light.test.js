'use strict';
// js/life.js: the light that comes down through the trees (v149); js/fx.js: how the lights of a fight fall on it (v159).
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm'), { load } = require('./load');
const src = fs.readFileSync(path.join(__dirname, '..', 'js/life.js'), 'utf8'), part = src.slice(src.indexOf('const RAYL'), src.indexOf('// ----- butterflies -----'));
const G = load(), MAPS = G.get('MAPS'), built = function (id) { return Object.values(MAPS).filter(function (m) { return m.id === id; })[0]; };
const D = [], C = vm.createContext({ hyp: Math.hypot, supple: function (o) { return o; }, Math, inJungle: G.get('inJungle'), blockedAt: G.get('blockedAt'), document: { createElement: function () { const c = { getContext: function () { return { createImageData: function (w, h) { return { data: new Uint8ClampedArray(w * h * 4) }; }, putImageData: function (im) { c.D = im.data; } }; } }; return c; } } });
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
test('light: a fight is lit, not whitened: one brightening pass by day, a glow added only toward evening', function () {
  const fx = fs.readFileSync(path.join(__dirname, '..', 'js/fx.js'), 'utf8'), a = fx.indexOf('const LK = 4'), b = fx.indexOf('function disc(g, x, y, r)'); assert.ok(a > 0 && b > a);
  const log = [], small = { setTransform() { }, fillRect() { log.push(['fill', this.fillStyle, +this.globalAlpha.toFixed(2)]); }, clearRect() { assert.fail('dark, not empty: what blends with it needs black'); }, drawImage() { log.push(['glow', this.globalCompositeOperation]); }, createRadialGradient() { return { addColorStop() { } }; } };
  const main = { save() { }, restore() { }, beginPath() { }, rect(x, y, w, h) { log.push(['band', x, y, w, h]); }, clip() { }, drawImage() { log.push(['blit', this.globalCompositeOperation, +this.globalAlpha.toFixed(2)]); }, imageSmoothingEnabled: false };
  const P = vm.createContext({ hyp: Math.hypot, supple: function (o) { return o; }, Math, Int32Array, Object, BRT: 1, TODL: 0, LIGHT_LATE: 0.25, vL: 0, vT: 0, fW: 400, fH: 200, PXS: 2, lights: [], lightsNext: [], ctx: main, document: { createElement: function () { return { getContext: function () { return small; } }; } } });
  vm.runInContext(fx.slice(a, b), P);
  const day = function (l) { return vm.runInContext('lights = [200, 200, 80, "255,140,50", 0.5]; TODL = ' + l + '; drawLights();', P); };
  day(0); let B = log.filter(function (q) { return q[0] === 'blit'; }); assert.ok(B.length && B.every(function (q) { return q[1] === 'overlay'; }), 'by day nothing is added: ' + JSON.stringify(B)); assert.deepStrictEqual(log[0].slice(0, 2), ['fill', '#000']); const F = log.filter(function (q) { return q[0] === 'fill'; }).pop(), grey = parseInt(F[1].slice(1, 3), 16) * F[2]; assert.ok(Math.abs(grey - 127.5) < 1.5, 'where no light falls it is middle grey, which changes nothing: ' + grey);
  const full = (255 * (1 - F[2]) + grey) / 255, lit = function (b) { return b < 0.5 ? 2 * b * full : 1 - 2 * (1 - b) * (1 - full); }; assert.ok(full > 0.75 && full < 0.9 && lit(0.45) > 0.7, 'full light tells'); assert.ok(lit(0.9) - lit(0.78) > 0.025 && lit(0.96) < 0.995 && lit(0) === 0, 'an ice sheet keeps its plates, an outline stays black');
  log.length = 0; day(0.9); assert.ok(!log.some(function (q) { return q[0] === 'blit'; }), 'held back for the evening pass'); vm.runInContext('lightsAgain(1.7)', P); B = log.filter(function (q) { return q[0] === 'blit'; }); const add = B.filter(function (q) { return q[1] === 'lighter'; }); assert.ok(add.length && add.length === B.length / 2, 'a glow as well'); assert.ok(add.every(function (q) { return q[2] < 0.62; }), 'less than the old one'); assert.strictEqual(main.globalCompositeOperation, 'source-over'); assert.strictEqual(main.globalAlpha, 1);
});
