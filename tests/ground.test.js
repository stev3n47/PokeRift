// The painted ground (js/ground.js), what grows on it and the drawn props (js/props.js). The painter needs a canvas, but
// what it paints is decided first, a code for every art pixel (mapTer), and that must agree with what the match plays on.
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const L = require('./load.js'), src = function (f) { return fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'); };
const c = vm.createContext({ Math: Math, console: console, module: undefined }); vm.runInContext(src('maps.js') + ';\n' + src('ground.js') + ';\nthis.G = { MAPS: MAPS, TE: TE, GRD: GRD, mapTer: mapTer, waterAt: waterAt, deepAt: deepAt, brushAt: brushAt, wallAt: wallAt, laneNear: laneNear, buildProps: typeof buildProps };', c);
const G = c.G, TE = G.TE, name = function (k) { return Object.keys(TE).find(function (n) { return TE[n] === k; }); };
const ter = {}; ['skirmish', 'rift'].forEach(function (id) { const it = G.mapTer(G.MAPS[id]); let r; do r = it.next(); while (!r.done); ter[id] = r.value; });

['skirmish', 'rift'].forEach(function (id) {
  test('the painted ground is the ground you play on: ' + id, function () {
    const M = G.MAPS[id], t = ter[id], at = function (x, y) { return t.T[(y >> 1) * t.W + (x >> 1)]; };
    assert.strictEqual(t.W, M.W / 2); assert.strictEqual(t.H, M.H / 2);
    const water = new Set([TE.DEEP, TE.SHAL, TE.FORD]), way = new Set([TE.DIRT, TE.PAVE, TE.PLANK, TE.YARD, TE.FORD, TE.DEEP, TE.SHAL]);
    // the water: the Rift's river, which you wade; on Skirmish the deep river, which nobody can walk in
    const wetAt = M.river ? G.waterAt : G.deepAt, deep = M.river ? water : new Set([TE.DEEP, TE.SHAL]);
    let wet = 0, wetOk = 0, dry = 0, dryOk = 0, lane = 0, laneOk = 0, tall = 0, tallOk = 0;
    for (let y = 11; y < M.H; y += 22) for (let x = 11; x < M.W; x += 22) { const k = at(x, y);
      if (wetAt(M, x, y)) { wet++; if (deep.has(k)) wetOk++; } else { dry++; if (!deep.has(k)) dryOk++; }
      if (M.river ? G.laneNear(M, x, y) < M.laneW / 2 - 16 : Math.abs(y - M.LY) < M.LH - 16) { lane++; if (way.has(k)) laneOk++; }
      if (G.brushAt(M, x, y) >= 0) { tall++; if (k === TE.TALL) tallOk++; } }
    assert.ok(wet > 100 && wetOk / wet > 0.9, 'water is painted as water: ' + wetOk + '/' + wet); assert.ok(dryOk / dry > 0.985, 'and land as land: ' + dryOk + '/' + dry);
    assert.ok(lane > 200 && laneOk / lane > 0.99, 'the lanes are bare ground: ' + laneOk + '/' + lane); if (id === 'rift') assert.ok(tall > 50 && tallOk / tall > 0.85, 'tall grass where you can hide: ' + tallOk + '/' + tall);
    M.bases.forEach(function (b) { assert.strictEqual(name(at(b.x, b.y)), 'YARD', 'each fountain stands on its yard'); });
  });
});
test('what grows keeps to the grass, and is the same every time', function () {
  const t = ter.rift, at = function (x, y) { return x < 0 || y < 0 || x >= t.W || y >= t.H ? TE.LEAF : t.T[y * t.W + x]; }; let n = 0;
  for (let j = 0; j < 20; j++) { const a = G.GRD.grows(j * 90, 810, 90, at), b = G.GRD.grows(j * 90, 810, 90, at); assert.deepStrictEqual(Array.from(a), Array.from(b)); n += a.length / 3;
    assert.strictEqual(a.length % 3, 0); }
  assert.ok(n > 400, 'a meadow, not a few blades: ' + n);
});
test('the drawn props and the river\'s crests are whole pictures in their own palettes', function () {
  const P = require('../js/props.js');
  const whole = function (rows, pal, k) { assert.ok(rows.length > 3 && rows.every(function (r) { return r.length === rows[0].length; }), k + ' is a rectangle'); rows.forEach(function (r) { for (const ch of r) assert.ok(ch === '.' || /^#[0-9a-f]{6}$/.test(pal[ch]), k + ' colour ' + ch); }); };
  Object.keys(P.PROPS).forEach(function (k) { P.PROPS[k].forEach(function (q) { whole(q.r, q.p, k); assert.ok(/[^.]/.test(q.r[q.r.length - 1]), k + ' stands on its last row'); }); });
  assert.strictEqual(P.CRESTS.f.length, 4); P.CRESTS.f.forEach(function (f) { whole(f, P.CRESTS.p, 'crest'); });
  ['fern', 'mushrooms', 'stump', 'log', 'cattails', 'reeds', 'lotus', 'rocks', 'pillar', 'block', 'rune', 'lantern'].forEach(function (k) { assert.ok(P.PROPS[k] && P.PROPS[k].length === 2, k); });
});
test('no picture the game no longer uses is listed for download', function () {
  const h = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'), rev = JSON.parse(/PR_REV = (\{[^}]*\})/.exec(h)[1]), all = fs.readdirSync(path.join(__dirname, '..', 'js')).map(src).join('') + fs.readFileSync(path.join(__dirname, '..', 'css', 'style.css'), 'utf8') + h.replace(/<script id="build">[^<]*<\/script>/, '');
  Object.keys(rev).forEach(function (f) { assert.ok(all.includes(f), f); });
});
