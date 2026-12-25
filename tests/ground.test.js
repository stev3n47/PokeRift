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
// (v137) the towers are cast in code (js/towers.js), so their pictures can be checked without a canvas
test('every tower is one whole picture on its foot, and damage only takes stone away', function () {
  const v = vm.createContext({ Math: Math, console: console, WeakMap: WeakMap, module: { exports: {} } }); vm.runInContext(src('ground.js').replace(/^if \(typeof module.*$/m, '') + ';\n' + src('towers.js'), v); const T = v.module.exports, count = function (P) { let n = 0; for (let i = 0; i < P.m.length; i++) if (P.m[i]) n++; return n; };
  T.TWB.forEach(function (D, lv) { let last = 1e9; for (let s = 0; s < (lv === 3 ? 1 : 5); s++) { const P = T.towerPaint(lv, s), at = function (x, y) { return P.m[y * P.w + x]; }, n = count(P), k = 'tower ' + lv + ' stage ' + s;
    assert.strictEqual(P.m.length, P.w * P.h, k); assert.ok(P.ax > 0 && P.ax < P.w && P.ay > 0 && P.ay < P.h, k + ' stands inside its picture'); assert.ok(at(P.ax, P.ay), k + ' has stone at its foot');
    for (let y = 0; y < P.h; y++) assert.ok(!at(0, y) && !at(P.w - 1, y), k + ' is not cut off at a side'); for (let x = 0; x < P.w; x++) assert.ok(!at(x, 0) && !at(x, P.h - 1), k + ' is not cut off above or below');
    assert.ok(n <= last * 1.01, k + ': ' + n + ' after ' + last); last = n; } });
  ['stone', 'tile', 'gold', 'dark', 'glow', 'moss'].forEach(function (k) { assert.ok(T.TWR[k].length >= 1, k); T.TWR[k].forEach(function (r) { assert.ok(r.length === 7 && r.every(function (q) { return /^#[0-9a-f]{6}$/.test(q); }), k + ' is seven tones'); }); });
});
test('every tower a match can show, at every stage of damage and as a ruin, is painted before the match', function () {
  const v = vm.createContext({ Math: Math, console: console, WeakMap: WeakMap, module: { exports: {} } }); vm.runInContext(src('ground.js').replace(/^if \(typeof module.*$/m, '') + ';\n' + src('towers.js'), v);
  v.S = { units: [0, 1].flatMap(function (t) { return [{ k: 'tow', team: t, o: 0 }, { k: 'tow', team: t, o: 1 }, { k: 'core', team: t }]; }) }; v.DECOR = []; v.isStruct = function () { return true; }; v.got = {}; v.jobs = [];
  vm.runInContext('towerPic = function (t, lv, g) { got[t + ":" + lv + ":" + g] = 1; }; towerShade = towerSlice = function () { }; towersWarm(function (f) { jobs.push(f); }); jobs.forEach(function (f) { f(); });', v);
  assert.strictEqual(Object.keys(v.got).length, 30, Object.keys(v.got).join(' ')); // two teams, three kinds, whole to ruin
});
test('every bridge is where the ground is boards', function () {
  ['skirmish', 'rift'].forEach(function (id) { const D = vm.runInContext('decks', c)(G.MAPS[id]), t = ter[id]; assert.ok(D.length >= 1, id); D.forEach(function (d) { assert.strictEqual(name(t.T[Math.round(d.y) * t.W + Math.round(d.x)]), 'PLANK', id); }); });
});
// The page's scripts share one global scope: a const named twice stops the whole second file, and node --check cannot see it.
test('no two scripts on the page declare the same top-level name', function () {
  const h = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'), at = {}, files = new Set(Array.from(h.matchAll(/src="js\/([^"?]+)/g)).map(function (m) { return m[1]; }));
  assert.ok(files.size > 5); files.forEach(function (f) { src(f).split('\n').forEach(function (l) { const m = /^(?:const|let|class|function\*?) ([\w$]+)/.exec(l); if (m) { assert.ok(!at[m[1]] || at[m[1]] === f, m[1] + ' is in ' + at[m[1]] + ' and ' + f); at[m[1]] = f; } }); });
});
