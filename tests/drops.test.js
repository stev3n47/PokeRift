// What crossover fighters call down and throw (js/drops.js, v169), and the colour of the stones their blows throw up. Both
// draw on a canvas, so what is checked here is that each thing is there, has a shape of its own and a ramp to paint it in.
const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const src = function (f) { return fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'); }, C = vm.createContext({ hyp: Math.hypot, Math: Math });
vm.runInContext(src('crossmoves.js') + src('movefx.js') + src('ults.js') + src('drops.js') + ';globalThis.D = { UXF, UXS, DROPG, XMOVES, XPAL, dropPx, uRamp, dropWhat, dropFall: dropFall.toString(), dropShot: dropShot.toString(), ultFall: ultFall.toString() };', C); const D = C.D;
const PIC = ['ghost', 'oni', 'note', 'robot', 'orb', 'bloom', 'flake', 'bomb', 'chess', 'heart', 'stone', 'star'];
test('every crossover Ultimate that falls has something of its own to drop', function () {
  const rain = Object.keys(D.XMOVES).filter(function (n) { return D.XMOVES[n][2] === 'rain'; }); assert.ok(rain.length > 15);
  rain.forEach(function (n) { assert.ok(D.UXF[n], n + ' drops something'); }); Object.keys(D.UXF).forEach(function (n) { assert.ok(D.XMOVES[n] && D.XMOVES[n][2] === 'rain', n + ' is a move that falls'); });
  assert.ok(new Set(rain.map(function (n) { return D.UXF[n]; })).size === rain.length, 'no two drop the same thing in the same colour');
});
test('what is thrown is a real shot, and each thing has a shape and a ramp', function () {
  Object.keys(D.UXS).forEach(function (n) { assert.ok(D.XMOVES[n] && ['shot', 'multi', 'hook'].includes(D.XMOVES[n][2]), n + ' is a move that is thrown'); });
  [[D.UXF, D.dropFall + D.ultFall], [D.UXS, D.dropShot]].forEach(function (q) { Object.keys(q[0]).forEach(function (n) { const w = q[0][n].split(':'); w[1].split(',').forEach(function (p) { assert.ok(D.XPAL[p], n + ' has a ramp, ' + p); }); assert.ok(PIC.includes(w[0]) || q[1].includes("n === '" + w[0] + "'"), w[0] + ' is drawn'); }); });
});
test('the painted pieces fit a button, keep a clear edge and turn', function () {
  const jobs = {}; [D.UXF, D.UXS].forEach(function (T) { Object.values(T).forEach(function (v) { const w = v.split(':'); if (PIC.includes(w[0])) w[1].split(',').forEach(function (p) { jobs[w[0] + ':' + p] = [w[0], p]; }); }); });
  Object.values(jobs).forEach(function (j) { const seen = []; for (let f = 0; f < 4; f++) { const q = D.dropPx(j[0], D.uRamp(j[1]), j[1], f), on = q.a.filter(Boolean).length; assert.strictEqual(q.a.length, q.w * q.h, j[0]); assert.ok(q.w <= 32 && q.h <= 32 && on > 40, j[0] + ' ' + on); q.a.forEach(function (c) { assert.ok(c === '' || /^#[0-9a-f]{6}$/.test(c), j[0] + ' ' + c); }); seen.push(q.a.join());
      if (q.edge) for (let i = 0; i < q.w; i++) assert.ok(!q.a[i] && !q.a[(q.h - 1) * q.w + i], j[0] + ' has room for its edge above and below'); }
    if (!['oni', 'note', 'robot', 'heart'].includes(j[0])) assert.ok(new Set(seen).size > 1, j[0] + ' moves as it goes'); });
});
test('a button shows a thing where the move throws one', function () {
  assert.strictEqual(D.dropWhat('Knife Throw'), 's:knife:white'); assert.strictEqual(D.dropWhat('Zenki and Goki'), 'f:oni:violet'); assert.strictEqual(D.dropWhat('Zeus Breeze Tempo'), ''); assert.strictEqual(D.dropWhat('Kamehameha'), '');
});
test('the stones a blow throws up are stone, whatever its colour', function () {
  const m = src('main.js'), at = m.indexOf('const X_STONE'), code = m.slice(at, m.indexOf('\n}\n', at) + 2); assert.ok(at > 0 && code.includes('function xLut'));
  vm.runInContext('const xLuts = Object.create(null); const clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); }, PFX_GREY0 = 0;' + code + ';globalThis.lut = function (p, st) { return Array.from(xLut(p, false, st)); };', C);
  const own = C.lut('rose', false), st = C.lut('rose', true), v = 60 * 3; assert.ok(own[v] - own[v + 1] > 60, 'rose dark is red'); assert.ok(st[v] - st[v + 1] < 45 && st[v + 1] > st[v + 2], 'stone is brown'); assert.deepStrictEqual(st.slice(200 * 3), own.slice(200 * 3), 'the light is the move\'s');
});
