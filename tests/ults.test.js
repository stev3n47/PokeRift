// Ultimates' own shapes (js/ults.js) and the change of screens (js/wipe.js), v140. Both draw on a canvas, so what is
// checked here is what they are made of: every move and ramp they name is a real one, and the cloth covers every pixel.
const { test } = require('node:test'), assert = require('node:assert'), vm = require('vm'), fs = require('fs'), path = require('path'), G = require('./load').load();
const src = function (f) { return fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'); }, C = vm.createContext({ hyp: Math.hypot, supple: function (o) { return o; }, Math: Math });
vm.runInContext(src('crossmoves.js') + src('movefx.js') + src('ults.js') + ';globalThis.U = { UDR, UDT, UBM, UFL, UFT, UD, XPAL, UPIX, ultFall: ultFall.toString(), ultBeam: ultBeam.toString() };', C); const U = C.U;
test('each look named for an Ultimate is a real move, shape and ramp', function () {
  const names = new Set(G.get('MOVES').map(function (m) { return m.n; })); [U.UDR, U.UBM, U.UFL].forEach(function (T) { Object.keys(T).forEach(function (n) { assert.ok(names.has(n), n + ' is a move'); }); });
  Object.values(U.UDR).concat(Array.from(U.UDT)).forEach(function (v) { const q = v.split(':'); assert.strictEqual(typeof U.UD[q[0]], 'function', v); assert.ok(U.XPAL[q[1]], v); }); assert.strictEqual(U.UDT.length, 18, 'one for each type');
  Object.values(U.UBM).forEach(function (v) { assert.ok(U.ultBeam.includes("'" + v + "'"), v + ' is drawn'); }); Object.values(U.UFL).concat(Object.values(U.UFT)).forEach(function (v) { assert.ok(U.ultFall.includes("'" + v + "'"), v + ' is drawn'); });
  Object.keys(U.UPIX).forEach(function (k) { const w = U.UPIX[k][0].length; Array.from(U.UPIX[k]).forEach(function (r) { assert.ok(r.length === w && /^[.1-4]+$/.test(r), k); }); });
});
test('charges, beams and what falls no longer look alike', function () {
  const mk = G.get('makeKit'), XO = G.get('XO'), by = {}; G.BASES.forEach(function (b) { G.linePaths(b.dex).forEach(function (p) { if (XO[p[p.length - 1][0]]) return; const u = mk(p).ult; (by[u.k] = by[u.k] || {})[u.n] = u.t; }); });
  Object.keys(by.dash).forEach(function (n) { assert.ok(U.UDR[n] || U.UDT[by.dash[n]], n); }); const looks = new Set(Object.keys(by.dash).map(function (n) { return U.UDR[n] || U.UDT[by.dash[n]]; })); assert.ok(looks.size >= Object.keys(by.dash).length * 0.8, looks.size + ' looks for ' + Object.keys(by.dash).length + ' charges');
  Object.keys(by.beam).forEach(function (n) { assert.ok(U.UBM[n], n + ' has a beam of its own'); }); Object.keys(by.rain).forEach(function (n) { assert.ok(U.UFL[n] || U.UFT[by.rain[n]], n + ' has something of its own to drop'); });
});
test('the cloth between two screens covers every pixel by the end and none before it starts', function () {
  const W = require('../js/wipe.js'); [[98, 166], [320, 180], [7, 5]].forEach(function (q) { const m = W.wipeMap(q[0], q[1], W.WIPE.D); assert.strictEqual(m.length, q[0] * q[1]); let lo = 256, hi = 0; m.forEach(function (v) { if (v < lo) lo = v; if (v > hi) hi = v; }); assert.ok(lo >= 0 && lo < 40 && hi <= 255 && hi > 60, lo + ' to ' + hi); });
  const m = W.wipeMap(98, 166, W.WIPE.D); assert.ok(m[0] < m[m.length - 1], 'from the top left to the bottom right');
});
