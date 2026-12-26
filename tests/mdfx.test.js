// Moves drawn with Mystery Dungeon's own effects (js/mdfx.js), v141. The pictures come from an archive, so what is checked is
// the table (every move, real frames), what each kind of move plays, the file reader, and that a move whose picture isn't
// in is left to the game's own effects.
const { test } = require('node:test'), assert = require('node:assert'), vm = require('vm'), fs = require('fs'), path = require('path'), G = require('./load').load();
const src = function (f) { return fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'); }, MOVES = G.get('MOVES');
function page() { // the file on its own, with what it uses of the game stubbed; ask: what was fetched
  const ask = [], C = vm.createContext({ Math, Map, DataView, Uint8Array, Error, Promise, Blob, encodeURIComponent, setTimeout: function () { return 1; }, clearTimeout: function () { }, MOVES, XLOOK: {}, QL: 0, st: {}, paused: false, scBusy: 0, scQ: [], S: { t: 100, units: [], human: { team: 0 } }, TRGB: [], ask,
    srcParam: function (n, d) { return d; }, getAsset: function (u) { ask.push(u); return new Promise(function () { }); }, mPreMoves: function () { }, unitById: function () { return null; }, unitPx: function () { return 2; }, typeMul: function () { return 1; }, light: function () { }, seen: function () { return true; }, hidden: function () { return false; }, mMove: function (n) { return MOVES.find(function (m) { return m.n === n; }); } });
  C.window = C; C.createImageBitmap = function (b) { return Promise.resolve({ width: 1, size: b.size }); };
  vm.runInContext(src('mdfx.js') + ';globalThis.M = { MDF, MDM, mdOf, mdIn, mdIm, mdFx, mdAdd, mdPlay, mdDir, mdPng, mdEvent, mdList, mdReady, mdWantMove, mdWide, mdHas, mdLong, mdGiveUp, mdOk, MD_HIT, MD_SUP, MD_TICK, MD_GATHER, MD_PUFF };', C); return C;
}
const C = page(), M = C.M;
test('every move has an effect of its own, made of real pictures and frames', function () {
  MOVES.forEach(function (m) { const P = M.MDM[m.n]; assert.ok(P && Object.keys(P).length, m.n); Object.keys(P).forEach(function (r) { assert.ok('ctskaxhbz'.includes(r), m.n + ' ' + r); P[r].forEach(function (E) { const F = M.MDF[E.f]; assert.ok(F, m.n); const n = F.b ? F.v[0] : F.v[3]; assert.ok(E.ft > 0 && E.s >= 0 && E.n > 0 && E.s + E.n <= n, m.n + ' ' + F.n + ' ' + E.s + '+' + E.n + ' of ' + n); }); }); });
  assert.strictEqual(new Set(M.MDF.map(function (F) { return F.n; })).size, M.MDF.length, 'no picture twice'); M.MDF.forEach(function (F) { assert.ok(/^\w+$/.test(F.n) && F.v.every(function (q) { return q >= 0; }) && F.v.length === (F.b ? 7 : 4), F.n); });
  assert.ok(M.MD_GATHER.length === 18 && M.MD_PUFF.length === 18, 'one a type'); [M.MD_HIT, M.MD_SUP, M.MD_TICK].concat(Array.from(M.MD_GATHER), Array.from(M.MD_PUFF)).forEach(function (E) { assert.ok(M.MDF[E.f]); });
});
test('each kind of move has what its kind needs', function () {
  const K = { shot: 'fly', multi: 'fly', hex: 'fly', hook: 'fly', cone: 'pour' };
  MOVES.forEach(function (m) { const P = M.mdOf(m); if (K[m.k]) assert.ok(P[K[m.k]], m.n + ' (' + m.k + ') has something to throw'); if (m.k === 'beam') assert.ok(P.b || P.run, m.n + ' has something down its beam'); if (['nova', 'leap', 'air', 'burrow'].includes(m.k)) assert.ok(P.fill || P.x || P.z || P.k, m.n + ' has a blast'); if (['power', 'guard', 'heal', 'haste'].includes(m.k)) assert.ok(P.c || P.h || P.a, m.n + ' shows on its user'); });
  const fly = new Set(MOVES.filter(function (m) { return m.k === 'shot'; }).map(function (m) { return M.mdOf(m).fly.map(function (E) { return E.f; }).join(); })); assert.ok(fly.size >= 45, fly.size + ' different shots');
});
test('until its picture is in, a move is left to the effects the game has, and the picture is asked for', function () {
  const e = { t: 'impact', mn: 'Shadow Ball', x: 0, y: 0, vx: 1, vy: 0 }; assert.strictEqual(M.mdReady('Shadow Ball'), false); assert.strictEqual(M.mdEvent(e), false); assert.strictEqual(M.mdFx.length, 0);
  assert.ok(C.ask.length > 0 && C.ask.every(function (u) { return u.startsWith('https://raw.githubusercontent.com/audinowho/DumpAsset/master/Content/'); }), C.ask[0]); assert.ok(C.ask.length <= 3, 'three at a time');
  M.MDF.forEach(function (F, i) { M.mdIm[i] = { width: 1 }; }); assert.strictEqual(M.mdReady('Shadow Ball'), true); assert.ok(M.mdEvent(e)); assert.ok(M.mdFx.length > 0);
  M.mdGiveUp(); assert.strictEqual(M.mdOk(), false); assert.strictEqual(M.mdEvent(e), false, 'an archive that never answers is given up on');
});
test('a picture the archive no longer has costs only the moves that play it', async function () {
  const D = page(), gone = Object.assign(new Error('404'), { missing: true }); let n = 0; D.getAsset = function () { n++; return Promise.reject(gone); }; D.M.mdWantMove(MOVES.find(function (m) { return m.n === 'Flamethrower'; })); for (let i = 0; i < 40; i++) await null; await new Promise(function (r) { setImmediate(r); });
  assert.ok(n >= 3, n + ' asked for'); assert.ok(D.M.mdOk(), 'the archive is not given up on'); const by = function (k) { return D.M.mdHas(MOVES.find(function (m) { return m.n === k; })); }; assert.strictEqual(by('Flamethrower'), false); assert.strictEqual(by('Shadow Ball'), true);
});
test('effects play for their time on the match clock, and then go', function () {
  const D = page(), N = D.M; N.MDF.forEach(function (F, i) { N.mdIm[i] = { width: 1 }; }); N.mdAdd(N.MD_HIT, 0, 0, 0); const L = N.mdFx[0].L; assert.strictEqual(L, 12); D.S.t = 100 + L - 1; N.mdList([], D.S.t); assert.strictEqual(N.mdFx.length, 1); D.S.t = 100 + L; N.mdList([], D.S.t); assert.strictEqual(N.mdFx.length, 0);
  for (let i = 0; i < 400; i++) N.mdAdd(N.MD_HIT, 0, 0, 0); assert.ok(N.mdFx.length <= 110, 'never more than the cap'); D.QL = 3; N.mdFx.length = 0; for (let i = 0; i < 400; i++) N.mdAdd(N.MD_HIT, 0, 0, 0); assert.ok(N.mdFx.length <= 36, 'fewer on a slow phone');
});
test('the eight facings are the games\' own: down first, then clockwise', function () {
  [[1.5708, 0], [2.3562, 1], [3.1416, 2], [-2.3562, 3], [-1.5708, 4], [-0.7854, 5], [0, 6], [0.7854, 7]].forEach(function (q) { assert.strictEqual(M.mdDir(q[0]), q[1]); });
});
test('the archive\'s files are read as they are laid out, and anything else is refused', async function () {
  const b = new ArrayBuffer(8 + 20 + 16), d = new DataView(b); d.setUint32(0, 20, true); assert.strictEqual((await M.mdPng(b)).size, 20);
  for (const n of [0, 5000]) { d.setUint32(0, n, true); await assert.rejects(M.mdPng(b), function (e) { return e.bad === true; }); } await assert.rejects(M.mdPng(new ArrayBuffer(3)));
});
