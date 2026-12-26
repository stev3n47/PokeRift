'use strict';
// What hits throw off, how the beaten go down, and names on the buttons (v161): js/grains.js, js/fall.js, js/main.js nameIn.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const read = function (f) { return fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'); };
const main = read('main.js'), fx = read('fx.js');
// A canvas that keeps what was drawn on it.
function canvas() { const L = [], g = { fillStyle: '', globalAlpha: 1, fillRect: function (x, y, w, h) { L.push([x, y, w, h, g.fillStyle]); }, clearRect: function () { L.length = 0; }, createImageData: function (w, h) { return { w: w, data: new Uint8ClampedArray(w * h * 4) }; }, putImageData: function (I) { for (let i = 0; i < I.data.length / 4; i++) if (I.data[i * 4 + 3]) L.push([i % I.w, i / I.w | 0, 1, 1]); }, drawImage: function () { L.push(['img'].concat([].slice.call(arguments, 1))); } }; return { width: 0, height: 0, L: L, getContext: function () { return g; } }; }
function world() {
  const c = vm.createContext({ hyp: Math.hypot, supple: function (o) { return o; }, Math: Math, Map: Map, Object: Object, console: console, document: { createElement: canvas }, T_POISON: 3, T_FIRE: 9, T_WATER: 10 });
  const G = canvas(); c.gA = G.getContext('2d'); c.OUT = G.L; const cut = function (a) { const i = fx.indexOf(a); assert.ok(i >= 0, a); return fx.slice(i, fx.indexOf('\n', i)); };
  vm.runInContext([cut('const TCOL'), cut('function mix'), cut('const TLT'), cut('const RAMP')].join('\n') + '\n' + read('grains.js').replace("'use strict';", ''), c); return c;
}
const HEX = /^(#[0-9a-f]{6}|rgb\(\d+,\d+,\d+\))$/;
test('every shape is a tidy block of its palette\'s colours', function () {
  const c = world(), S = vm.runInContext('GRNS', c); Object.keys(S).forEach(function (k) { Object.keys(S[k]).forEach(function (q) { S[k][q].forEach(function (s) { const m = s.split('|'); m.forEach(function (r) { assert.strictEqual(r.length, m[0].length, k + ' ' + q + ': ' + s); assert.match(r, /^[0-5.]+$/); }); assert.ok(m.length <= 9 && m[0].length <= 7, k + ' ' + q + ' is small: a body behind it still shows'); assert.ok(/[0-5]/.test(s)); }); }); });
  ['S', 'M', 'L'].forEach(function (q) { assert.strictEqual(S.flame[q].length, 5); });
});
test('each kind is drawn for its whole life, whatever its type or colour, on whole pixels, in real colours', function () {
  const c = world(), seen = {}; [['fire', 9], ['fire', 9, '#5ab0ff'], ['water', 10, '#6ab4f0'], ['water', 3, 'rgb(212,167,217)'], ['plip', 10, '#e8f6ff'], ['ice', 14], ['elec', 12], ['bub', 0, '#ff8ab0'], ['magic', 3], ['magic', 11, '#ffd86a']].concat([13, 15, 17, 12, 9, 10].map(function (t) { return ['magic', t]; }), [['shade', 7], ['shade', 16]]).forEach(function (q) {
    [1.8, 3, 4.6].forEach(function (s) { const p = { k: q[0], ty: q[1], c: q[2], x: 13.3, y: 7.7, z: 0, vx: 1, vy: 0, vz: -1, max: 24, s: s }; let n = 0; for (p.life = 24; p.life > 0; p.life--) { c.OUT.length = 0; c.p = p; vm.runInContext('grain(p, p.life / p.max, p.k, p.y - p.z)', c); c.OUT.forEach(function (o) { assert.strictEqual(o[0], 'img'); n++; o.slice(5).forEach(function (v) { assert.ok(v % 2 === 0, q + ' off the grid: ' + o); }); assert.ok(o[1] >= 0 && o[1] + o[3] <= 256 && o[2] >= 0 && o[2] + o[4] <= 768); }); } assert.ok(n >= (q[0] === 'ice' ? 17 : 24), q + ' at ' + s + ' is drawn ' + n + ' times'); }); });
  const L = vm.runInContext('grnA', c).L; assert.ok(L.length > 500); L.forEach(function (o) { assert.match(String(o[4]), HEX); }); L.forEach(function (o) { seen[o[4]] = 1; }); assert.ok(Object.keys(seen).length > 40);
});
test('a full sheet is started again, and what was on it is looked up afresh', function () {
  const c = world(); vm.runInContext("var Q = { k: 'magic', ty: 17, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, max: 20, life: 10, s: 4 }; grain(Q, 0.5, 'magic', 0); var was = Q.gs; for (let i = 0; i < 200; i++) grainSheet('flame', '#' + (0x100000 + i * 991).toString(16), hueRamp('#aa5522')); var n = grnN; grain(Q, 0.5, 'magic', 0);", c);
  assert.ok(vm.runInContext('n', c) > 0); assert.notStrictEqual(vm.runInContext('was', c), vm.runInContext('Q.gs', c)); assert.strictEqual(vm.runInContext('Q.gs.n', c), vm.runInContext('grnN', c)); assert.ok(vm.runInContext('GRNC.size', c) < 90);
});
test('water breaks where it lands', function () { assert.match(fx, /k === 'water'\) \{ p\.vz -= 0\.34; if \(p\.z < 0\) \{[^}]*p\.k = 'plip'/); assert.match(fx, /GRN\[kd\]\) grain\(p, k, kd, y\)/); });
function fallWorld(o) {
  const c = vm.createContext(Object.assign({ hyp: Math.hypot, supple: function (o) { return o; }, Math: Math, Map: Map, S: { t: 100, units: [], human: { team: 0 } }, IMPS: [], st: {}, MAP: {}, gHash: function (x, y, s) { const v = Math.sin(x * 12.9 + y * 78.2 + s) * 43758.5; return v - Math.floor(v); }, document: { createElement: canvas }, seen: function () { return true; }, hidden: function () { return false; }, isStruct: function (u) { return u.k === 'tower'; }, unitSet: function (u) { return u.set; }, blockedAt: function () { return false; } }, o || {})); c.unitById = function (id) { return c.S.units.find(function (u) { return u.id === id; }); }; vm.runInContext(read('fall.js').replace("'use strict';", ''), c); return c;
}
const body = function (id, k, team, x, y, more) { return Object.assign({ id: id, k: k, team: team, x: x, y: y, row: 2, set: { an: { Hurt: {}, Faint: k === 'mon' ? { tot: 30 } : undefined }, h: 24 } }, more); };
const fall = function (c, id) { const u = c.unitById(id); c.e = { id: id, x: u.x, y: u.y }; vm.runInContext('dieFx(e)', c); const D = vm.runInContext('dying', c); return D[D.length - 1]; };
test('the beaten fly the way the blow went, or away from whoever is nearest', function () {
  const c = fallWorld(); c.S.units = [body(1, 'min', 1, 500, 500), body(2, 'mon', 0, 430, 500), body(3, 'mon', 1, 500, 500), body(4, 'wild', -1, 500, 500, { boss: true }), body(5, 'tower', 1, 500, 500)];
  let d = fall(c, 1); assert.ok(d.wx > 30 && Math.abs(d.wy) < 1 && d.spin, 'a minion, off its attacker: ' + [d.wx, d.wy]);
  c.IMPS.push({ x: 505, y: 498, vx: 0, vy: -6, t: 95 }); d = fall(c, 1); assert.ok(d.wy < -20 && Math.abs(d.wx) < 1, 'the way the shot went'); c.S.t = 200; d = fall(c, 1); assert.ok(d.wx > 30, 'an old shot is forgotten');
  d = fall(c, 3); assert.ok(!d.spin && d.wx > 10 && d.wx < 30, 'a Pokémon goes less far, and does not spin'); assert.ok(d.at > d.air + 30, 'and finishes its faint'); d = fall(c, 4); assert.ok(d.air === 0 && d.wx === 0 && d.big, 'a boss goes down where it stands');
  const n = vm.runInContext('dying.length', c); c.e = { id: 5, x: 500, y: 500 }; vm.runInContext('dieFx(e)', c); assert.strictEqual(vm.runInContext('dying.length', c), n, 'a tower has its own end');
});
test('they land once, with a thump on the ground and a splash in water', function () {
  ['grass', 'water'].forEach(function (gk) { const E = [], g = canvas().getContext('2d'), c = fallWorld({ groundAt: function () { return gk; }, emit: function (k) { E.push(k); }, mdRing: function () { E.push('ring'); }, pxOval: function () { }, scDraw: function () { }, scPick: function () { return { a: { fw: 8, fh: 8 }, sx: 0, sy: 0 }; }, scGeo: function () { return { x: 0, y: 0, w: 16, h: 16 }; }, scSil: function () { return {}; }, paused: false, ctx: g }); c.S.units = [body(1, 'min', 1, 500, 500), body(2, 'mon', 0, 430, 500)];
    c.d = fall(c, 1); let at = -1; for (let e = 0; e < c.d.T; e += 1) { if (e === c.d.air) continue; /* a frame missed just then */ vm.runInContext('drawDying(d, d.t0 + ' + e + ')', c); if (at < 0 && E.length) at = e; } assert.strictEqual(at, c.d.air + 1); assert.strictEqual(E.filter(function (k) { return k === (gk === 'water' ? 'water' : 'dust'); }).length, 1, E.join()); assert.strictEqual(E.filter(function (k) { return k === 'ring'; }).length, 1); assert.ok(E.filter(function (k) { return k === 'magic'; }).length >= 4, 'then light'); assert.ok(c.d.x > 530, 'where the blow sent it: ' + c.d.x); });
});
test('nobody is thrown into the trees, nor at all with Fewer effects on', function () {
  const c = fallWorld({ MAP: { walls: true }, blockedAt: function (m, x) { return x > 520; } }); c.S.units = [body(1, 'min', 1, 500, 500), body(2, 'mon', 0, 430, 500)]; let d = fall(c, 1); assert.ok(d.wx <= 20 && d.wx > 0, 'stops short: ' + d.wx);
  c.st.calm = true; d = fall(c, 1); assert.ok(!d.air && !d.wx && !d.wy && !d.spin && d.T > 20);
});
test('coming apart goes on to the last pixel, never back', function () {
  const c = fallWorld(), n = []; for (let k = 0; k < 8; k++) n.push(new Set(vm.runInContext('fallMask(' + k + ')', c).L.map(function (r) { return r[0] + ',' + r[1]; }))); assert.ok(n[0].size > 800 && n[7].size > 128 * 128 * 0.8, n.map(function (s) { return s.size; }).join()); for (let k = 1; k < 8; k++) { assert.ok(n[k].size > n[k - 1].size); n[k - 1].forEach(function (p) { assert.ok(n[k].has(p)); }); }
});
test('long names go on two lines on a button, cut where a reader would', function () {
  const i = main.indexOf('const WBREAK ='), src = main.slice(i, main.indexOf('function moveBtn(s)')), c = vm.createContext({ hyp: Math.hypot, supple: function (o) { return o; }, Math: Math }); vm.runInContext(src.replace('const WBREAK', 'var WBREAK'), c); const cut = function (s) { const k = vm.runInContext('nameCut', c)(s); return k > 0 ? [s.slice(0, k).trim(), s.slice(k)] : [s]; };
  assert.deepStrictEqual(cut('Hydro Pump'), ['Hydro', 'Pump']); assert.deepStrictEqual(cut('Father-Son Kamehameha'), ['Father-Son', 'Kamehameha']); assert.strictEqual(Math.max.apply(null, cut('High Jump Kick').map(function (w) { return w.length; })), 9); assert.deepStrictEqual(cut('Surf'), ['Surf']); assert.deepStrictEqual(cut('Will-O-Wisp+').join('|').length, 13);
  Object.keys(c.WBREAK).forEach(function (w) { const k = c.WBREAK[w]; assert.ok(k > 2 && w.length - k > 2 && Math.max(k, w.length - k) < 8, w); });
});
