// The painted ground (js/ground.js), what grows on it and the drawn props (js/props.js). The painter needs a canvas, but
// what it paints is decided first, a code for every art pixel (mapTer), and that must agree with what the match plays on.
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const L = require('./load.js'), src = function (f) { return fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'); };
const c = vm.createContext({ hyp: Math.hypot, supple: function (o) { return o; }, Math: Math, console: console, module: undefined }); vm.runInContext(src('maps.js') + ';\n' + src('ground.js') + ';\nthis.G = { MAPS: MAPS, TE: TE, GRD: GRD, mapTer: mapTer, waterAt: waterAt, deepAt: deepAt, brushAt: brushAt, wallAt: wallAt, laneNear: laneNear, buildProps: typeof buildProps };', c);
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
    assert.ok(lane > 200 && laneOk / lane > 0.9, 'the lanes are bare ground (old roads, with some grass between their ruts): ' + laneOk + '/' + lane); if (id === 'rift') assert.ok(tall > 50 && tallOk / tall > 0.85, 'tall grass where you can hide: ' + tallOk + '/' + tall);
    M.bases.forEach(function (b) { assert.strictEqual(name(at(b.x, b.y)), 'YARD', 'each fountain stands on its yard'); });
  });
});
test('Skirmish\'s road (v140): the brook goes under it, never over, and red\'s half is blue\'s turned about', function () {
  const M = G.MAPS.skirmish, t = ter.skirmish, LY = M.LY / 2, wet = new Set([TE.DEEP, TE.SHAL, TE.FORD]); let over = 0, brook = 0, same = 0, all = 0;
  for (let y = 60; y < t.H - 60; y++) for (let x = 300; x < 800; x++) { const k = t.T[y * t.W + x], q = t.T[(t.H - 1 - y) * t.W + (t.W - 1 - x)]; if (Math.abs(y - LY) < 74 && wet.has(k)) over++; if (Math.abs(y - LY) > 90) { if (k === TE.FORD) brook++; all++; if ((k === TE.FORD) === (q === TE.FORD)) same++; } }
  assert.strictEqual(over, 0, 'no water on the road'); assert.ok(brook > 2000, 'a brook on either side of it: ' + brook); assert.ok(same / all > 0.99, same + '/' + all);
  for (let y = LY - 70; y < LY + 70; y += 5) assert.strictEqual(t.T[y * t.W + 549], TE.PAVE, 'a stone crossing over the culvert');
});
test('the Rift\'s tracks (v160) lead from every camp of the jungle to a lane or the next one, and never into the trees', function () {
  const M = G.MAPS.rift, t = ter.rift, P = vm.runInContext('trackPts', c)(), camps = M.camps.filter(function (q) { return q.sz !== 'crab'; }), ends = {}; assert.strictEqual(P.length % 2, 0);
  P.forEach(function (L, i) { L.forEach(function (p) { assert.ok(!vm.runInContext('blockedAt', c)(M, p[0] * 2, p[1] * 2), 'track ' + i + ' runs into the trees at ' + p); const k = t.T[Math.round(p[1]) * t.W + Math.round(p[0])]; assert.ok(k !== TE.DEEP && k !== TE.LEAF, 'track ' + i + ' at ' + p + ' is ' + name(k)); });
    [L[0], L[L.length - 1]].forEach(function (p) { const x = p[0] * 2, y = p[1] * 2, j = camps.findIndex(function (q) { return Math.hypot(q.x - x, q.y - y) < 40; }); if (j >= 0) ends[j] = (ends[j] || 0) + 1; else assert.ok(G.laneNear(M, x, y) < M.laneW / 2, 'track ' + i + ' ends nowhere, at ' + [x, y]); }); });
  camps.forEach(function (q, j) { assert.ok(ends[j] >= 1, 'no track to the camp at ' + [q.x, q.y]); });
  const H = P.length / 2; for (let i = 0; i < H; i++) assert.deepStrictEqual(Array.from(P[i][5]), Array.from(P[i + H][5]).reverse(), 'red\'s are blue\'s reflected in the river');
  let dirt = 0; P.forEach(function (L) { L.forEach(function (p) { if (t.T[Math.round(p[1]) * t.W + Math.round(p[0])] !== TE.LAWN) dirt++; }); }); assert.ok(dirt > 2000);
});
test('along the Rift\'s lanes (v160): what stands there exists, stands off the road, and each lane has its marks in order', function () {
  const w = require('../js/wayside.js'), P = require('../js/props.js'), has = P.PROPS || P, known = ['bush', 'rock']; vm.runInContext(src('wayside.js').replace(/^if \(typeof module.*$/m, ''), c); const M = G.MAPS.rift, mk = vm.runInContext('laneMarks', c)(M);
  w.WAYSIDE.concat([].concat.apply([], w.PLACES.map(function (p) { return p.L; }))).forEach(function (q) { assert.ok(has[q[0]] || known.indexOf(q[0]) >= 0, q[0] + ' is not a prop'); });
  mk.forEach(function (m, i) { assert.ok(m[0] > 0 && m[0] < m[1] && m[1] < m[2], 'lane ' + i + ': ' + m); const a = vm.runInContext('laneSpot', c)(M.lanes[i], m[2], 0); assert.ok(Math.abs(a.x - a.y) < 30, 'the middle of the lane is at the river: ' + [a.x, a.y]); });
  w.PLACES.forEach(function (p) { assert.ok(!vm.runInContext('blockedAt', c)(M, p.x, p.y) && G.laneNear(M, p.x, p.y) > 120 && G.brushAt(M, p.x, p.y) < 0, 'a place in the open: ' + [p.x, p.y]); });
});
test('what grows keeps to the grass, and is the same every time', function () {
  const t = ter.rift, at = function (x, y) { return x < 0 || y < 0 || x >= t.W || y >= t.H ? TE.LEAF : t.T[y * t.W + x]; }; let n = 0;
  for (let j = 0; j < 20; j++) { const a = G.GRD.grows(j * 90, 810, 90, at), b = G.GRD.grows(j * 90, 810, 90, at); assert.deepStrictEqual(Array.from(a), Array.from(b)); n += a.length / 3;
    assert.strictEqual(a.length % 3, 0); }
  assert.ok(n > 400, 'a meadow, not a few blades: ' + n);
});
test('tall grass (v163): every kind of clump, light and shade, rooted in the grass, and as many stamps as a number can hold', function () {
  const D = G.GRD, n = D.TCN; assert.strictEqual(n, D.TC.length * 2); assert.ok(n + D.LAWN.length <= 32, 'js/meadow.js keeps a stamp in five bits: ' + (n + D.LAWN.length)); D.TC.concat(D.LAWN).forEach(function (r) { assert.ok(r.every(function (q) { return q.length === r[0].length; }), 'a rectangle: ' + r); });
  D.TC.forEach(function (r) { assert.ok(r.length <= 13, 'the layer and the painter leave 13 rows'); r.forEach(function (q) { for (const ch of q) assert.ok(ch === '.' || /[0-9]/.test(ch) || D.K[ch] !== undefined, 'colour ' + ch); }); });
  const t = ter.rift, at = function (x, y) { return x < 0 || y < 0 || x >= t.W || y >= t.H ? TE.LEAF : t.T[y * t.W + x]; }, kind = {}, lit = {}, seen = new Set(); let all = 0;
  for (let j = 0; j * 90 < t.H; j++) for (let i = 0; i * 90 < t.W; i++) { const a = D.grows(i * 90, j * 90, 90, at); for (let k = 0; k < a.length; k += 3) { const s = a[k + 2] & 31; assert.ok(a[k + 2] < 256 && s < n + D.LAWN.length); if (s >= n) { assert.ok(a[k + 2] < 64); continue; }
    const r = D.TC[s >> 1], key = a[k] + ',' + a[k + 1] + ',' + s; assert.ok(!seen.has(key), 'one square grows it, not two'); seen.add(key); assert.strictEqual(at(a[k] + (r[0].length >> 1), a[k + 1] + r.length - 1), TE.TALL, 'its root'); kind[s >> 1] = (kind[s >> 1] || 0) + 1; lit[a[k + 2] >> 6] = (lit[a[k + 2] >> 6] || 0) + 1; all++; } }
  D.TC.forEach(function (r, i) { assert.ok(kind[i] > all * 0.01, 'clump ' + i + ' grows: ' + kind[i] + ' of ' + all); }); assert.ok(kind[4] + kind[5] < all * 0.2, 'seed heads and flowers are the exception'); for (let i = 0; i < 4; i++) assert.ok(lit[i] > all * 0.05, 'light ' + i + ': ' + lit[i] + ' of ' + all);
});
test('the Rift\'s tracks (v163) never stop dead: where the earth is grown over, trodden grass goes on', function () {
  const t = ter.rift, P = vm.runInContext('trackPts', c)(); let earth = 0, trod = 0, off = 0;
  P.forEach(function (L) { L.forEach(function (p) { const k = Math.round(p[1]) * t.W + Math.round(p[0]), q = t.T[k]; if (q === TE.LAWN || q === TE.WOOD) { if (t.E[k] === 1 || t.E[k] === 2) trod++; else off++; } else if (q === TE.DIRT) earth++; }); });
  assert.ok(earth > (earth + trod) * 0.6, 'mostly earth: ' + earth + ', trodden ' + trod); assert.ok(trod > 20, trod + ''); assert.strictEqual(off, 0, 'no gap in a track');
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
  const v = vm.createContext({ hyp: Math.hypot, supple: function (o) { return o; }, Math: Math, console: console, WeakMap: WeakMap, module: { exports: {} } }); vm.runInContext(src('ground.js').replace(/^if \(typeof module.*$/m, '') + ';\n' + src('towers.js'), v); const T = v.module.exports, count = function (P) { let n = 0; for (let i = 0; i < P.m.length; i++) if (P.m[i]) n++; return n; };
  T.TWB.forEach(function (D, lv) { let last = 1e9; for (let s = 0; s < 5; s++) { const P = T.towerPaint(lv, s), at = function (x, y) { return P.m[y * P.w + x]; }, n = count(P), k = 'tower ' + lv + ' stage ' + s;
    assert.strictEqual(P.m.length, P.w * P.h, k); assert.ok(P.ax > 0 && P.ax < P.w && P.ay > 0 && P.ay < P.h, k + ' stands inside its picture'); assert.ok(at(P.ax, P.ay), k + ' has stone at its foot');
    for (let y = 0; y < P.h; y++) assert.ok(!at(0, y) && !at(P.w - 1, y), k + ' is not cut off at a side'); for (let x = 0; x < P.w; x++) assert.ok(!at(x, 0) && !at(x, P.h - 1), k + ' is not cut off above or below');
    assert.ok(n <= last * 1.01, k + ': ' + n + ' after ' + last); last = n; } });
  ['stone', 'tile', 'gold', 'dark', 'glow', 'moss'].forEach(function (k) { assert.ok(T.TWR[k].length >= 1, k); T.TWR[k].forEach(function (r) { assert.ok(r.length === 7 && r.every(function (q) { return /^#[0-9a-f]{6}$/.test(q); }), k + ' is seven tones'); }); });
});
test('every tower a match can show, at every stage of damage and as a ruin, is painted before the match', function () {
  const v = vm.createContext({ hyp: Math.hypot, supple: function (o) { return o; }, Math: Math, console: console, WeakMap: WeakMap, module: { exports: {} } }); vm.runInContext(src('ground.js').replace(/^if \(typeof module.*$/m, '') + ';\n' + src('towers.js') + ';\n' + src('brush.js'), v);
  v.map = { decor: [], structDefs: [0, 1].map(function (t) { const x = t ? 3000 : 0; return [{ k: 'tow', o: 0, x: x + 900, y: 0 }, { k: 'tow', o: 1, x: x + 500, y: 0 }, { k: 'core', x: x, y: 0 }, { k: 'inhib', x: x + 200, y: 0 }]; }) }; v.got = {}; v.first = []; v.rest = [];
  vm.runInContext('towerPic = function (t, lv, g) { got[t + ":" + lv + ":" + g] = 1; }; towerShade = function () { }; towerSlice = function () { return true; }; towersWarm(map, function (d) { return d.x < 600; }, function (f) { first.push(f); }, function (f) { rest.push(f); }); first.forEach(function (f) { f(); });', v);
  assert.deepStrictEqual(Object.keys(v.got).sort(), ['0:1:0', '0:2:0', '0:3:0', '1:1:0', '1:2:0', '1:3:0'], 'the kinds in view where the match starts come first, whole (v144)'); v.rest.forEach(function (f) { f(); });
  assert.strictEqual(Object.keys(v.got).length, 40, Object.keys(v.got).join(' ')); // two teams, four kinds, whole to ruin
});
// (v138) the guardians, the dens' seals and the camps' nests (js/guard.js) are carved and painted in code too
const carve = function () { const v = vm.createContext({ hyp: Math.hypot, supple: function (o) { return o; }, Math: Math, console: console, WeakMap: WeakMap, module: { exports: {} } }); vm.runInContext(src('ground.js').replace(/^if \(typeof module.*$/m, '') + ';\n' + src('towers.js') + ';\n' + src('guard.js'), v); return v; };
test('a guardian is one whole picture on its foot, with its eyes, its star and its fire bowl where they are drawn', function () {
  const v = carve(), P = v.module.exports.guardPaint(), at = function (x, y) { return P.m[(P.ay - y) * P.w + P.ax + x]; }, tone = function (x, y) { return P.n[(P.ay - y) * P.w + P.ax + x]; }, M = vm.runInContext('TWM', v);
  assert.strictEqual(P.m.length, P.w * P.h); for (let y = 0; y < P.h; y++) assert.ok(!P.m[y * P.w] && !P.m[y * P.w + P.w - 1], 'not cut off at a side'); for (let x = 0; x < P.w; x++) assert.ok(!P.m[x] && !P.m[(P.h - 1) * P.w + x], 'not cut off above or below');
  [[-5, 22], [-4, 22], [4, 22], [5, 22]].forEach(function (q) { assert.ok(at(q[0], q[1]) && tone(q[0], q[1]) === 0, 'a dark hollow for its eye at ' + q); });
  assert.strictEqual(M[at(0, 10) - 1], 'tile', 'its team\'s star on its chest'); assert.ok(['gold', 'glow', 'dark'].includes(M[at(0, 38) - 1]), 'a bowl for the fire');
  // one piece: everything painted joins up with its foot
  const seen = new Uint8Array(P.m.length), Q = [P.ay * P.w + P.ax]; seen[Q[0]] = 1; let n = 0; while (Q.length) { const i = Q.pop(); n++; [i - 1, i + 1, i - P.w, i + P.w].forEach(function (j) { if (P.m[j] && !seen[j]) { seen[j] = 1; Q.push(j); } }); } assert.strictEqual(n, P.m.reduce(function (a, b) { return a + (b ? 1 : 0); }, 0));
});
test('a den\'s runes are eight different signs inside its ring, and what is painted there is whole pixels', function () {
  const v = carve(), G = v.module.exports; assert.strictEqual(new Set(G.RUNES.map(String)).size, 8); G.RUNES.forEach(function (r) { assert.ok(r.length === 7 && r.every(function (q) { return /^[.#]{5}$/.test(q); })); });
  for (let i = 0; i < 8; i++) { const p = G.denRune(i), r = Math.hypot(p[0], p[1] / 0.82); assert.ok(r > 36 && r < 43, 'rune ' + i + ' at ' + r); }
  const box = function (f) { let a = 1e9, b = -1e9, n = 0; f({ set fillStyle(c) { assert.ok(/^(#|rgba)/.test(c), c); }, fillRect: function (x, y, w, h) { n++; assert.ok(Number.isInteger(x) && Number.isInteger(y) && w >= 1 && h >= 1, [x, y, w, h].join()); a = Math.min(a, x); b = Math.max(b, x + w); } }); return [a, b, n]; };
  let q = box(function (g) { G.denPaint(g, 200, 200); }); assert.ok(q[0] >= 150 && q[1] <= 251 && q[2] > 5000, q.join());
  [0, 1].forEach(function (big) { q = box(function (g) { G.campPaint(g, 200.5, 199.5, big ? 46 : 38, !!big, 7); }); assert.ok(q[0] > 90 && q[1] < 310 && q[2] > 800, q.join()); });
});
test('a river crab has a sandbar and a burrow of its own, and the water deepens away from every sandbar', function () {
  const M = G.MAPS.rift, t = ter.rift, at = function (x, y) { return Math.round(y) * t.W + Math.round(x); }, bars = M.camps.filter(function (c) { return c.sz === 'crab'; }).map(function (c) { return [c.x / 2, c.y / 2 + 1]; }); assert.strictEqual(bars.length, 2);
  bars.forEach(function (b) { for (let a = 0; a < 6.28; a += 0.4) { assert.strictEqual(t.T[at(b[0] + Math.cos(a) * 14, b[1] + Math.sin(a) * 9)], G.TE.SAND, 'dry about its door'); let was = -1, wet = 0; for (let r = 14; r < 60; r++) { const k = at(b[0] + Math.cos(a) * r, b[1] + Math.sin(a) * r * 0.64), w = t.T[k]; if (w !== G.TE.SHAL && w !== G.TE.DEEP) { if (wet) break; continue; } wet++; assert.strictEqual(w === G.TE.SHAL, t.E[k] < 4, 'pale where it is shallow'); if (wet < 9) { assert.ok(t.E[k] >= was - 2, 'deeper further out'); was = t.E[k]; } } assert.ok(wet > 3, 'water all round it'); } });
  const v = carve(), B = v.module.exports; let n = 0, dark = 0; B.crabPaint({ set fillStyle(c) { this.c = c; assert.ok(/^(#|rgba)/.test(c), c); }, get fillStyle() { return this.c; }, fillRect: function (x, y, w, h) { n++; if (this.c === '#1c1424') dark++; assert.ok(Number.isInteger(x) && Number.isInteger(y) && w >= 1 && h >= 1 && Math.abs(x - 200) < 32 && Math.abs(y - 200) < 22, [x, y, w, h].join()); } }, 200, 200, 7); assert.ok(n > 250 && dark > 20, n + ', ' + dark);
});
test('every bridge is where the ground is boards', function () {
  ['skirmish', 'rift'].forEach(function (id) { const D = vm.runInContext('decks', c)(G.MAPS[id]), t = ter[id]; assert.ok(D.length >= 1, id); D.forEach(function (d) { assert.strictEqual(name(t.T[Math.round(d.y) * t.W + Math.round(d.x)]), 'PLANK', id); }); });
});
test('a bridge\'s boards (v164): each length its own timber, few holes and none where you walk most, and a badge with blue on blue\'s side', function () {
  const f = vm.runInContext('boardAt', c), hash0 = vm.runInContext('gHash', c), R = G.GRD.R, name = function (r) { return r === R.ink[0] ? 'blue' : r === R.ink[1] ? 'red' : Object.keys(R).find(function (k) { return R[k] === r; }); };
  ['skirmish', 'rift'].forEach(function (id) { const rift = id === 'rift'; vm.runInContext('decks', c)(G.MAPS[id]).forEach(function (d, i) { const N = {}, o = { r: null }, hash = function (a, b, k) { return hash0(a + 900, b + 900, k + 40 + i); }; let all = 0;
    for (let y = Math.ceil(d.y - 90); y < d.y + 90; y++) for (let x = Math.ceil(d.x - 90); x < d.x + 90; x++) { const ex = x - d.x, ey = y - d.y, u = ex * d.ux + ey * d.uy, v = -ex * d.uy + ey * d.ux; if (Math.abs(u) > d.hu || d.hv - Math.abs(v) < 6.5) continue; const n = f(d, rift, x, y, u, v, hash, R, o), k = name(o.r); assert.ok(k && n >= -1 && n <= 6, k + ' ' + n); all++; N[k] = (N[k] || 0) + 1;
      if (k === 'blue') assert.ok(u < 0); if (k === 'red') assert.ok(u >= 0); if (k === 'river') assert.ok(Math.abs(v) > 20, 'no hole in the middle'); }
    ['plank', 'grey', 'fresh', 'iron', 'blue', 'red'].forEach(function (k) { assert.ok(N[k] > all * 0.01, id + ': ' + k + ' ' + N[k]); }); assert.ok((N.river || 0) < all * 0.04 && N.plank > all * 0.45, 'a floor, not a sieve: ' + JSON.stringify(N)); }); });
});
test('the woods say whose half you are in (v165): wisteria on blue\'s, maple on red\'s, birches between, willows by the water', function () {
  const f = vm.runInContext('groveAt', c), stack = src('stack.js'), mini = src('minimap.js'), ground = src('ground.js');
  ['skirmish', 'rift'].forEach(function (id) { const M = G.MAPS[id], a = M.bases[0], b = M.bases[1], N = {}; let all = 0, green = 0;
    for (let y = 4; y < M.H / 2; y += 9) for (let x = 4; x < M.W / 2; x += 9) { const k = f(M, x, y), da = Math.hypot(x * 2 - a.x, y * 2 - a.y), db = Math.hypot(x * 2 - b.x, y * 2 - b.y); all++; if (!k) green++; N[k] = (N[k] || 0) + 1; if (k === 'wist') assert.ok(da < db, 'wisteria nearer blue'); if (k === 'maple') assert.ok(db < da, 'maple nearer red'); }
    ['wist', 'maple', 'birch', 'willow'].forEach(function (k) { assert.ok(N[k] > all * 0.01, id + ': some ' + k + ', ' + N[k]); assert.ok(stack.indexOf("add('" + k + "'") > 0 && mini.indexOf(k + ': [') > 0 && ground.indexOf(k + ': tall') > 0, k + ' has a model, a colour on the minimap and a place with 3D off'); });
    assert.ok(green > all * 0.35, id + ': most woods stay green, ' + green + ' of ' + all); });
});
test('what grows together looks alike, and every bush has a look', function () {
  const f = vm.runInContext('shrubAt', c), n = (src('stack.js').match(/shrub\(61 \+ i \* 7/g) || []).length; assert.strictEqual(n, 1); const M = G.MAPS.rift, seen = {}; let same = 0, all = 0;
  for (let y = 100; y < 1700; y += 40) for (let x = 100; x < 1700; x += 40) { for (let i = 0; i < 5; i++) { const k = f(M, x, y, i); assert.ok(Number.isInteger(k) && k >= 0 && k <= 10, k); seen[k] = 1; } all++; if (f(M, x, y, 1) === f(M, x + 7, y + 3, 1)) same++; } // (i: the painter's draw)
  assert.strictEqual(Object.keys(seen).length, 11, 'every look stands somewhere: ' + Object.keys(seen)); assert.ok(same > all * 0.45, 'neighbours alike: ' + same + ' of ' + all);
});
// The page's scripts share one global scope: a const named twice stops the whole second file, and node --check cannot see it.
test('no two scripts on the page declare the same top-level name', function () {
  const h = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'), at = {}, files = new Set(Array.from(h.matchAll(/src="js\/([^"?]+)/g)).map(function (m) { return m[1]; }));
  assert.ok(files.size > 5); files.forEach(function (f) { src(f).split('\n').forEach(function (l) { const m = /^(?:const|let|class|function\*?) ([\w$]+)/.exec(l); if (m) { assert.ok(!at[m[1]] || at[m[1]] === f, m[1] + ' is in ' + at[m[1]] + ' and ' + f); at[m[1]] = f; } }); });
});
