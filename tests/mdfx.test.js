// Moves drawn with Mystery Dungeon's own effects (js/mdfx.js), v141. The pictures come from an archive, so what is checked is
// the table (every move, real frames), what each kind of move plays, the file reader, and that a move whose picture isn't
// in is left to the game's own effects.
const { test } = require('node:test'), assert = require('node:assert'), vm = require('vm'), fs = require('fs'), path = require('path'), G = require('./load').load();
const src = function (f) { return fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'); }, MOVES = G.get('MOVES');
function page() { // the file on its own, with what it uses of the game stubbed; ask: what was fetched
  const ask = [], C = vm.createContext({ hyp: Math.hypot, supple: function (o) { return o; }, Math, Map, DataView, Uint8Array, Error, Promise, Blob, encodeURIComponent, setTimeout: function () { return 1; }, clearTimeout: function () { }, MOVES, XLOOK: {}, QL: 0, st: {}, paused: false, scBusy: 0, scQ: [], S: { t: 100, units: [], human: { team: 0 } }, TRGB: [], ask,
    srcParam: function (n, d) { return d; }, getAsset: function (u) { ask.push(u); return new Promise(function () { }); }, mPreMoves: function () { }, unitById: function () { return null; }, unitPx: function () { return 2; }, typeMul: function () { return 1; }, light: function () { }, seen: function () { return true; }, hidden: function () { return false; }, mMove: function (n) { return MOVES.find(function (m) { return m.n === n; }); } });
  C.window = C; C.createImageBitmap = function (b) { return Promise.resolve({ width: 1, size: b.size }); };
  vm.runInContext(src('mdfx.js') + ';globalThis.M = { MDF, MDM, mdOf, mdIn, mdIm, mdFx, mdAdd, mdPlay, mdDir, mdPng, mdEvent, mdList, mdReady, mdWantMove, mdWide, mdHas, mdLong, mdGiveUp, mdOk, mdWhen, mdFree, MD_HIT, MD_SUP, MD_TICK, MD_GATHER, MD_PUFF };', C); return C;
}
const C = page(), M = C.M;
test('every move has an effect of its own, made of real pictures and frames', function () {
  MOVES.forEach(function (m) { const P = M.MDM[m.n]; assert.ok(P && Object.keys(P).length, m.n); Object.keys(P).forEach(function (r) { assert.ok('ctskaxhbz'.includes(r), m.n + ' ' + r); P[r].forEach(function (E) { const F = M.MDF[E.f]; assert.ok(F, m.n); const n = F.b ? F.v[0] : F.v[3]; assert.ok(E.ft > 0 && E.s >= 0 && E.n > 0 && E.s + E.n <= n, m.n + ' ' + F.n + ' ' + E.s + '+' + E.n + ' of ' + n); }); }); });
  assert.strictEqual(new Set(M.MDF.map(function (F) { return F.n; })).size, M.MDF.length, 'no picture twice'); M.MDF.forEach(function (F) { assert.ok(/^\w+$/.test(F.n) && F.v.every(function (q) { return q >= 0; }) && F.v.length === (F.b ? 7 : 4), F.n); });
  assert.ok(M.MD_GATHER.length === 18 && M.MD_PUFF.length === 18, 'one a type'); [M.MD_HIT, M.MD_SUP, M.MD_TICK].concat(Array.from(M.MD_GATHER), Array.from(M.MD_PUFF)).forEach(function (E) { assert.ok(M.MDF[E.f]); });
});
test('each kind of move has what its kind needs', function () {
  const K = { shot: 'fly', multi: 'fly', hex: 'fly', hook: 'fly', cone: 'pour' };
  MOVES.forEach(function (m) { const P = M.mdOf(m); if (K[m.k]) assert.ok(P[K[m.k]], m.n + ' (' + m.k + ') has something to throw'); if (m.k === 'beam') assert.ok(!P.b && (P.run || m.n === 'Hyper Beam'), m.n + ' has something down its beam'); if (['nova', 'leap', 'air', 'burrow'].includes(m.k)) assert.ok(P.fill || P.x || P.z || P.k, m.n + ' has a blast'); if (['power', 'guard', 'heal', 'haste'].includes(m.k)) assert.ok(P.c || P.h || P.a, m.n + ' shows on its user'); });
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
// ----- the move icons cut from the same art (js/icons.js), v142 -----
function icons(P) { vm.runInContext(src('icons.js') + ';globalThis.I = { icmOf, icoPick, icoNots, icoShape, ICM_PICK, ICM_AT, ICM_ROLE, ICM_DULL };', P); return P.I; }
test('every move has a part of its effect to be its icon, and the picks by hand name real ones', function () {
  const D = page(), I = icons(D), by = function (n) { return MOVES.find(function (m) { return m.n === n; }); }, dull = [], seen = new Set();
  MOVES.forEach(function (m) { const q = I.icmOf(m); assert.ok(q && q.L.length, m.n); assert.ok(I.ICM_ROLE[m.k], m.k); q.L.forEach(function (E) { assert.ok(D.M.MDF[E.f], m.n); }); if (I.ICM_DULL.test(D.M.MDF[q.L[0].f].n)) dull.push(m.n); seen.add(q.key); });
  assert.ok(dull.length <= 8, 'smoke stands for only a few: ' + dull); assert.ok(seen.size >= 250, seen.size + ' different icons');
  Object.keys(I.ICM_PICK).forEach(function (n) { assert.ok(by(n), n); const q = I.ICM_PICK[n].split('.'), P = q[1] ? D.M.MDM[q[0]] : D.M.mdOf(by(n)); assert.ok(P && P[q[q.length - 1]], n + ': ' + I.ICM_PICK[n]); });
  Object.keys(I.ICM_AT).forEach(function (n) { const F = D.M.MDF.find(function (f) { return f.n === n; }); assert.ok(F, n); assert.ok(I.ICM_AT[n] < F.v[3], n + ' has ' + F.v[3] + ' frames'); });
});
test('two buttons side by side look different when either move has another part to show', function () {
  const D = page(), I = icons(D), by = function (n) { return MOVES.find(function (m) { return m.n === n; }); }; let n = 0;
  MOVES.forEach(function (m) { const a = I.icmOf(m), b = I.icmOf(m, a); assert.ok(b); if (b.key !== a.key) n++; }); assert.ok(n > 200, n + ' have another'); assert.notStrictEqual(I.icmOf(by('Shadow Ball')).key, I.icmOf(by('Psychic')).key);
});
test('icons get their pictures first, are told when they can\'t, and leave none behind in the menus', async function () {
  const D = page(), M = D.M, L = [M.MD_SUP, M.MD_HIT], got = [], c = { isConnected: true }, wait = async function () { for (let i = 0; i < 40; i++) await null; await new Promise(function (r) { setImmediate(r); }); }; D.S = null; let ok = []; D.getAsset = function (u) { return new Promise(function (y, n) { ok.push({ u: u, y: y, n: n }); }); };
  const file = function () { const b = new ArrayBuffer(44); new DataView(b).setUint32(0, 20, true); return { arrayBuffer: function () { return Promise.resolve(b); } }; };
  M.mdWhen(L, c, function (q) { got.push(q); }); assert.deepStrictEqual(got, []); assert.strictEqual(ok.length, 2); ok[0].y(file()); await wait(); assert.deepStrictEqual(got, [], 'waits for both'); ok[1].y(file()); await wait(); assert.deepStrictEqual(got, [true]);
  assert.strictEqual(M.mdIm.filter(Boolean).length, 0, 'let go once drawn'); assert.strictEqual(vm.runInContext('mdAsk.length + mdQ.length', D), 0);
  ok = []; M.mdWhen(L, c, function (q) { got.push(q); }); ok.forEach(function (o) { o.n(new Error('offline')); }); await wait(); assert.deepStrictEqual(got, [true, false], 'told to do without');
  ok = []; const P = vm.runInContext('MDF.length', D); for (let i = 40; i < 60; i++) M.mdWhen([{ f: i }], { isConnected: false }, function () { }); vm.runInContext('mdAsk.forEach(function (A) { A.t = 0; })', D); M.mdWhen([{ f: P - 1 }], c, function () { }); assert.strictEqual(vm.runInContext('mdAsk.length', D), 1, 'a page flicked past is forgotten'); assert.ok(vm.runInContext('mdQ.length', D) <= 1);
});
// ----- basic attacks (v143) -----
function basics() { const D = page(); Object.assign(D, { gA: { fillRect: function () { } }, pxOval: function () { }, TLT: [], TCOL: [], XO: { 900: 1 } }); vm.runInContext(';globalThis.B = { MDB, mbShot, mbHit, mbBlow, mbFrom, mbClaws, mbStrikes, mbWant }; mdBlit = function () { };', D); D.S.mons = []; D.all = function () { D.M.MDF.forEach(function (F, i) { D.M.mdIm[i] = { width: 1 }; }); }; return D; }
const mon = function (o) { return Object.assign({ id: 1, k: 'mon', team: 0, x: 0, y: 0, fx: 1, fy: 0, r: 14, range: 60, sk: 'melee', bint: 50, basicCd: 50, basicN: 1, ty: [10], M: { dex: 7 } }, o); };
test('every type has a shot, a harder third and a blow of its own, made of real frames', function () {
  const D = basics(), B = D.B.MDB; assert.strictEqual(B.length, 18); const shots = new Set();
  B.forEach(function (P, t) { ['t', 's', 'h', 'x', 'k'].forEach(function (r) { assert.ok(P[r] && P[r].length, t + ' ' + r); }); Object.keys(P).forEach(function (r) { P[r].forEach(function (E) { const F = M.MDF[E.f], n = F.b ? F.v[0] : F.v[3]; assert.ok(E.ft > 0 && E.s >= 0 && E.n > 0 && E.s + E.n <= n, t + ' ' + r + ' ' + F.n); }); }); shots.add(P.t[0].f + '.' + P.t[0].s); });
  assert.ok(shots.size >= 15, shots.size + ' different shots');
});
test('a basic attack waits for its picture; a tower\'s shot and a crossover fighter\'s blow keep their own look', function () {
  const D = basics(), B = D.B, p = { basic: true, ty: 9, x: 0, y: 0, vx: 5, vy: 0, id: 1 }, hit = { small: true, ty: 9, x: 0, y: 0, vx: 1, vy: 0 }, blow = { t: 'burst', n: 3, ty: 0, x: 40, y: 0 }; D.S.mons = [mon()];
  assert.strictEqual(B.mbShot(p, 0), false); assert.strictEqual(B.mbHit(hit), 0); assert.strictEqual(B.mbBlow(blow), false); assert.strictEqual(B.mbClaws(mon()), false); B.mbWant(mon()); assert.ok(D.ask.length > 0, 'and asks for them');
  D.all(); assert.strictEqual(B.mbShot(p, 0), true); assert.strictEqual(B.mbShot(Object.assign({ tower: true }, p), 0), false); assert.strictEqual(B.mbHit(hit), 1); assert.strictEqual(B.mbHit(Object.assign({}, hit, { small: false })), 2); assert.strictEqual(B.mbHit(Object.assign({ tw: 1 }, hit)), 0); assert.strictEqual(B.mbHit(Object.assign({ mn: 'Ember' }, hit)), 0);
  assert.strictEqual(B.mbBlow(blow), true); assert.strictEqual(B.mbBlow(Object.assign({ mn: 'Bite' }, blow)), false); D.S.mons = [mon({ M: { dex: 900 } })]; assert.strictEqual(B.mbBlow(blow), false); assert.strictEqual(B.mbClaws(D.S.mons[0]), false);
});
test('a blow is given to whoever just swung at that spot, and plays once', function () {
  const D = basics(), B = D.B; D.all(); const a = mon(), away = mon({ id: 2, fx: -1 }), old = mon({ id: 3, x: 30, basicCd: 20 }), far = mon({ id: 4, x: 30, range: 250 }); D.S.mons = [far, old, away, a]; assert.strictEqual(B.mbFrom(40, 0), a); D.S.mons = [far, old, away]; assert.strictEqual(B.mbFrom(40, 0), null);
  for (let t = 0; t < 18; t++) { D.S.mons = [mon({ ty: [t] })]; D.M.mdFx.length = 0; assert.ok(B.mbBlow({ t: 'burst', n: 8, ty: t, x: 40, y: 0 }), 'type ' + t); D.M.mdFx.forEach(function (q) { assert.ok(q.L > 0 && q.L <= 60, 'type ' + t + ' over in a second: ' + q.L); }); }
});
test('the ATTACK button shows the shot or the blow', function () {
  const D = basics(); D.all(); vm.runInContext(src('movefx.js') + ';\n' + src('pixelfx.js'), D); const I = icons(D); vm.runInContext('globalThis.icoB = icoBasic;', D); let two = 0; for (let t = 0; t < 18; t++) { const n = I.icmOf(D.icoB(t, false)), f = I.icmOf(D.icoB(t, true)); assert.ok(n.L.length && f.L.length, 'type ' + t); if (n.key !== f.key) two++; } assert.ok(two >= 17, two + ' (a Psychic type throws the blade it cuts with)');
});
// (with our own pictures to fall back on, as in the page)
test('no two of a Pokémon\'s four buttons show the same picture (v144)', function () {
  const D = basics(), mj = src('main.js'), mm = mj.indexOf('const MLOOK = Object.create(null)'); D.all(); vm.runInContext([src('crossmoves.js').replace(/const XLOOK\b/, 'var XLOOK'), src('movefx.js'), src('pixelfx.js'), mj.slice(mm, mj.indexOf('// An effect that can be drawn now', mm)).replace('function mMove', 'function mMove0')].join(';\n'), D); const I = icons(D); vm.runInContext('globalThis.icoB = icoBasic;', D); const BYDEX = G.get('BYDEX'), CLS = G.get('CLS'), same = []; let n = 0;
  G.BASES.forEach(function (b) { G.linePaths(b.dex).forEach(function (p) { const K = G.makeKit(p), far = CLS[G.classOf(p)].range > 100, L = [MOVES[K.a], MOVES[K.b], K.ult, D.icoB(BYDEX[p[p.length - 1][0]].ty[0], far)]; n++;
    const at = L.map(function (m, i) { const q = I.icoPick(m, I.icoNots(L.slice(0, i))), P = q.M || q.I; assert.ok(P, m.n); return I.icoShape(P) + (m.ult ? ' in rays' : ''); }); if (new Set(at).size < 4) same.push(BYDEX[p[p.length - 1][0]].name + ' ' + at.join(', ')); }); });
  assert.ok(n > 450, n + ' lines'); assert.deepStrictEqual(same, []);
});
