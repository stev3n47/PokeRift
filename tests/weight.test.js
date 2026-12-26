// Fighting you can feel and read (v137): attack warnings on the ground (js/warn.js), feet and landings (js/weight.js), a
// body that is hit, and how far a move's animation may carry one (js/moveanim.js). All drawing, run here on stand-ins.
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const read = function (f) { return fs.readFileSync(path.join(__dirname, '..', f), 'utf8'); };

function stage(files, more) {
  const c = vm.createContext({ hyp: Math.hypot, supple: function (o) { return o; }, Math: Math, console: console });
  vm.runInContext('const R = [], E = [], P = []; const G = { set fillStyle(v) { this.c = v; }, get fillStyle() { return this.c; }, fillRect: function (x, y, w, h) { R.push([x, y, w, h, this.c]); }, beginPath: function () { }, fill: function () { } }; G.rect = G.fillRect;' +
    'let paused = false, trauma = 0; const st = { calm: false, shake: true }, ctx = G, gA = G, gL = G, TCOL = Array(18).fill("#a0a0a0"), TLT = TCOL, TDK = TCOL, TRGB = Array(18).fill("1,1,1"), TEAMC = ["#00f", "#f00"];' +
    'function emit(k, x, y, z, n, o) { E.push([k, n, o]); } function spr(k) { P.push(k); } function mdRing() { P.push("ring"); } function light() { } function groundAt() { return "dirt"; } function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); } const GBITS = { dirt: ["#c9a26d", "#79553b"] };' + (more || ''), c);
  files.forEach(function (f) { vm.runInContext(read(f), c, { filename: f }); });
  vm.runInContext('pxTone = function (c, n) { return c + "/" + Math.round(n); };', c);
  return function (s) { return vm.runInContext(s, c); };
}
const WARN = 'const H = { team: 0, x: 0, y: 0, r: 18 }, targetable = function (u) { return !u.air; }, S = { t: 0, human: H, units: [H], zones: [] }; let fog = false; function hidden(s, t, u) { return !!u.hid; } function fogged() { return fog; } function seen() { return true; } function xCol() { return "#abcdef"; } function ring() { P.push("pad"); }' +
  'function foe(k, q, o) { S.units = [H, Object.assign({ team: 1, x: 100, y: 40, r: 16, cast: { mv: { k: k, q: q, t: 3 }, t: 10, t0: 20, ax: 1, ay: 0, tx: 300, ty: 40 } }, o || {})]; R.length = 0; drawWarns(); return R.slice(); }';

test('warn: every warning is whole pixels, nothing see-through, an enemy\'s in red', function () {
  const run = stage(['js/pixel.js', 'js/warn.js'], WARN), kinds = [['nova', '{ r: 145 }'], ['cone', '{ range: 190, half: 0.5 }'], ['beam', '{ len: 400, w: 14 }'], ['erupt', '{ r: 70, n: 7 }'], ['dash', '{ spd: 13, t: 14 }'], ['wall', '{ n: 5, gap: 44, r: 22, reach: 200 }'], ['leap', '{ r: 90, reach: 300 }']];
  kinds.forEach(function (k) { const L = run('foe("' + k[0] + '", ' + k[1] + ')'); assert.ok(L.length > 20, k[0] + ' drew nothing');
    L.forEach(function (r) { for (let i = 0; i < 4; i++) assert.ok(Number.isInteger(r[i]) && r[i] % 2 === 0, k[0] + ' is off the grid: ' + r); });
    assert.ok(L.some(function (r) { return r[4] === '#ff4a40'; }), k[0] + ' has its red edge'); });
  assert.ok(!/globalAlpha/.test(read('js/warn.js').replace(/\/\/.*/g, '')));
});

test('warn: a line\'s edges run as far either side as the move hurts, and a blast\'s ring is where it does', function () {
  const run = stage(['js/pixel.js', 'js/warn.js'], WARN), red = function (L) { return L.filter(function (r) { return r[4] === '#ff4a40'; }); };
  let L = red(run('foe("beam", { len: 400, w: 14 })')), lo = Math.min.apply(null, L.map(function (r) { return r[1]; })), hi = Math.max.apply(null, L.map(function (r) { return r[1] + r[3]; }));
  assert.ok(Math.abs(lo - (40 - 22)) <= 2 && Math.abs(hi - (40 + 22)) <= 4, lo + ' to ' + hi);
  L = red(run('foe("nova", { r: 144 })')); hi = Math.max.apply(null, L.map(function (r) { return r[0] + r[2]; })); assert.ok(Math.abs(hi - 244) <= 4, 'reaches ' + hi);
});

test('warn: no enemy hidden in grass or fog gives itself away, and a volley\'s circles join into one edge', function () {
  const run = stage(['js/pixel.js', 'js/warn.js'], WARN); assert.strictEqual(run('foe("nova", { r: 145 }, { hid: 1 })').length, 0);
  const z = 'S.units = [H]; const F = { team: 1 }, mv = { t: 3 }; [0, 60, 120].forEach(function (x, i) { S.zones.push({ x: x, y: 0, r: 80, t: 20, t0: 40, team: 1, src: F, mv: mv }); }); R.length = 0; drawWarns();';
  run(z); const inside = run('R.filter(function (r) { return r[4] === "#ff4a40" && Math.hypot(r[0] - 60, r[1]) < 66; }).length'); assert.strictEqual(inside, 0, 'no edge crosses the middle one');
  run('fog = true; R.length = 0; drawWarns()'); assert.strictEqual(run('R.length'), 0);
});

test('warn: an enemy\'s area is loud where you stand in it and quiet where you do not; its edge is the same', function () {
  const run = stage(['js/pixel.js', 'js/warn.js'], WARN), box = function (L) { const e = L.filter(function (r) { return r[4] === '#ff4a40'; }); return [Math.min.apply(null, e.map(function (r) { return r[0]; })), Math.max.apply(null, e.map(function (r) { return r[0] + r[2]; }))]; };
  [['nova', '{ r: 144 }'], ['cone', '{ range: 190, half: 0.5 }'], ['beam', '{ len: 400, w: 14 }']].forEach(function (k) {
    const at = function (x, y, ult) { run('H.x = ' + x + '; H.y = ' + y); const L = run('foe("' + k[0] + '", ' + k[1] + (ult ? ', { cast: { mv: { k: "' + k[0] + '", q: ' + k[1] + ', t: 3, ult: true }, t: 10, t0: 20, ax: 1, ay: 0, tx: 300, ty: 40 } })' : ')')); return { L: L, hot: run('warnHot') }; }, inn = at(180, 40), out = at(-900, 40), ult = at(-900, 40, true);
    assert.ok(inn.hot > 0 && out.hot === 0, k[0] + ' warns the feet of whoever is in it'); const ink = function (L) { return L.reduce(function (a, r) { const m = /\/(\d+)$/.exec(r[4]); return a + r[2] * r[3] * (m ? +m[1] / 16 : 1); }, 0); }; assert.ok(ink(inn.L) > ink(out.L) * 1.3 && ink(ult.L) > ink(out.L) * 1.2, k[0] + ': ' + [inn, out, ult].map(function (q) { return Math.round(ink(q.L)); })); assert.ok(out.L.length > 20, k[0] + ' is still there from afar');
    const a = box(inn.L), b = box(out.L); assert.ok(Math.abs(a[0] - b[0]) <= 4 && Math.abs(a[1] - b[1]) <= 4, k[0] + ' reaches as far: ' + a + ' and ' + b); });
  run('H.x = 180; H.y = 40; H.dead = true; foe("nova", { r: 144 })'); assert.strictEqual(run('warnHot'), 0); run('H.dead = false');
});

test('warn: your ring turns red wherever the rules would hit you, and hardly anywhere else', function () {
  const run = stage(['js/pixel.js', 'js/warn.js'], WARN), src = read('js/game.js'), cut = function (n) { const i = src.indexOf('function ' + n + '('); return src.slice(i, src.indexOf('\n', i)) + '\n'; };
  run(cut('enemiesIn') + cut('inArc') + 'function isStruct() { return false; } let sd = 7; const rnd = function () { return (sd = sd * 16807 % 2147483647) / 2147483647; }; const L = function (u, r, f) { return enemiesIn(S, u, u.x, u.y, r).filter(f || function () { return true; }).length > 0; };');
  const kinds = [['nova', '{ r: 144 }', 'L(u, q.r)'], ['cone', '{ range: 190, half: 0.5 }', 'L(u, q.range, function (w) { return inArc(u, w, q.range, 1, 0, q.half); })'], ['beam', '{ len: 400, w: 14 }', 'L(u, q.len, function (w) { const a = w.x - u.x; return a >= 0 && a <= q.len && Math.abs(w.y - u.y) < q.w + w.r; })'],
    ['wall', '{ n: 5, gap: 30, r: 18, reach: 300 }', 'enemiesIn(S, u, 300, 40, 2 * q.gap + q.r + 20).some(function (w) { return Math.abs(w.x - 300) < q.r + w.r + 6; })'], ['erupt', '{ r: 70, n: 6 }', '[0,1,2,3,4,5].some(function (i) { return enemiesIn(S, u, u.x + 60 + 64 * i, u.y, q.r).length > 0; })'], ['dash', '{ spd: 13, t: 14 }', '[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14].some(function (i) { return enemiesIn(S, u, u.x + 13 * i, u.y, u.r + 6).length > 0; })']];
  kinds.forEach(function (k) { const r = JSON.parse(run('(function () { let hit = 0, miss = 0, extra = 0; for (let i = 0; i < 1500; i++) { H.x = -80 + rnd() * 660; H.y = -240 + rnd() * 560; foe("' + k[0] + '", ' + k[1] + '); const u = S.units[1], q = u.cast.mv.q, h = ' + k[2] + ', w = warnHot > 0; if (h) hit++; if (h && !w) miss++; if (!h && w) extra++; } return JSON.stringify([hit, miss, extra]); })()'));
    assert.ok(r[0] > 40, k[0] + ' hits ' + r); assert.strictEqual(r[1], 0, k[0] + ' hits you unwarned: ' + r); assert.ok(r[2] <= r[0] * 0.12, k[0] + ' warns for nothing: ' + r); });
  run('H.x = 100; H.y = 60; H.air = {}; foe("nova", { r: 144 })'); assert.strictEqual(run('warnHot'), 0, 'nothing hits you in the air');
});

test('warn: of a teammate you see an Ultimate and a heal, and no other attack', function () {
  const run = stage(['js/pixel.js', 'js/warn.js'], WARN), mate = function (k, q, ult) { return run('foe("' + k + '", ' + q + ', { team: 0, cast: { mv: { k: "' + k + '", q: ' + q + ', t: 3' + (ult ? ', ult: true' : '') + ' }, t: 10, t0: 20, ax: 1, ay: 0, tx: 300, ty: 40 } })'); };
  assert.strictEqual(mate('nova', '{ r: 144 }').length, 0); assert.ok(mate('nova', '{ r: 144 }', true).length > 5);
  [['heal', '{}', false], ['rally', '{ r: 120, ally: 300 }', true]].forEach(function (k) { const L = mate(k[0], k[1], k[2]); assert.ok(L.some(function (r) { return r[4] === '#8dffc0'; }), k[0]); assert.ok(!L.some(function (r) { return /ff4a40/.test(r[4]); }), k[0]); });
  assert.strictEqual(run('foe("heal", {})').length, 0, 'an enemy\'s heal is not a danger');
});

const UNIT = 'const SET = { an: { Walk: { tot: 24 } } }; function mon(o) { return Object.assign({ M: { lo: "" }, fx: 1, fy: 0, moving: true, wph: 0, x: 0, y: 0 }, o || {}); } function go(u, t) { stepFx(u, u.x, u.y, t, 14, SET); }';
test('weight: one puff a footfall, none held by a hit-stop, and none under what flies', function () {
  const run = stage(['js/weight.js'], UNIT);
  run('const u = mon(); for (let t = 0; t < 49; t++) { u.wph = t; go(u, t); go(u, t); }'); assert.strictEqual(run('E.filter(function (e) { return e[0] === "dust"; }).length'), 4);
  run('E.length = 0; const f = mon({ M: { lo: "f" } }); for (let t = 0; t < 49; t++) { f.wph = t; go(f, t); }'); assert.strictEqual(run('E.length'), 0);
});
test('weight: coming down leaves a ring of dust, a dash skids at both ends', function () {
  const run = stage(['js/weight.js'], UNIT);
  run('const u = mon({ moving: false, air: { k: "leap" } }); go(u, 0); go(u, 1); u.air = null; go(u, 2);'); assert.ok(run('P.indexOf("dust") >= 0 && P.indexOf("ring") >= 0'));
  run('E.length = 0; const d = mon(); go(d, 0); d.dash = { dx: 10, dy: 0 }; go(d, 1);'); assert.ok(run('E[0][1]') >= 5 && Math.abs(run('Math.cos(E[0][2].dir)') + 1) < 1e-6, 'kicked back');
  run('E.length = 0; d.dash = null; go(d, 2);'); assert.ok(run('Math.cos(E[0][2].dir)') > 0.99, 'and on past where it stops');
});
test('weight: a hit is white for three frames, and a beam does not keep its target white', function () {
  const run = stage(['js/weight.js'], ''); run('const u = { flash: 10 }, L = []; for (let i = 0; i < 9; i++) L.push(hitWash(u, 100));'); // a hit-stop: the same tick, drawn nine times
  assert.strictEqual(run('L.filter(function (c) { return c === "#ffffff"; }).length'), 3); assert.strictEqual(run('L[8]'), 'rgba(255,255,255,.22)');
  run('L.length = 0; const b = { flash: 0 }; for (let t = 0; t < 60; t++) { b.flash = t % 5 ? b.flash - 1 : 10; L.push(hitWash(b, t)); }'); assert.strictEqual(run('L.filter(function (c) { return c === "#ffffff"; }).length'), 3, 'only its first blow');
  assert.strictEqual(run('hitWash({ flash: 0 }, 5)'), null);
});
test('weight: nobody strobes: at most two and a half white flashes a second, a boss never solid white, softer still with fewer effects', function () {
  const go = 'function hits(o, every) { const u = Object.assign({ flash: 0 }, o), L = []; for (let t = 0; t < 600; t++) { u.flash = t % every ? Math.max(0, u.flash - 1) : 10; L.push(hitWash(u, t)); } return L; } const V = function (c) { return c === null ? 0 : c === "#ffffff" ? 1 : +/([.\\d]+)\\)$/.exec(c)[1]; }; function flashes(L) { let n = 0; for (let i = 1; i < L.length; i++) if (V(L[i]) >= 0.45 && V(L[i - 1]) < 0.45) n++; return n; }';
  const run = stage(['js/weight.js'], ''); run(go);
  [4, 8, 14, 15, 18, 23, 30].forEach(function (n) { assert.ok(run('flashes(hits({}, ' + n + '))') <= 25, 'every ' + n + ' ticks: ' + run('flashes(hits({}, ' + n + '))') + ' in ten seconds'); });
  assert.strictEqual(run('Math.max.apply(null, hits({ boss: 1 }, 15).map(V))'), 0.5); assert.ok(run('hits({}, 40).indexOf("#ffffff") >= 0'), 'a single blow still lands white');
  run('st.calm = true'); assert.strictEqual(run('Math.max.apply(null, hits({}, 40).map(V))'), 0.22);
});
test('weight: a blast that catches a crowd turns two of them white, you and your target always, the rest pale', function () {
  const run = stage(['js/weight.js'], 'let S = { human: null }, tgtMark = null;'); run('const M = []; for (let i = 0; i < 6; i++) M.push({ flash: 10 }); S.human = M[4]; tgtMark = M[5]; const A = M.map(function (u) { return hitWash(u, 200); });');
  assert.deepStrictEqual(JSON.parse(run('JSON.stringify(A)')), ['#ffffff', '#ffffff', 'rgba(255,255,255,.55)', 'rgba(255,255,255,.55)', '#ffffff', '#ffffff']);
  assert.strictEqual(run('const z = { flash: 10 }; hitWash(z, 206)'), '#ffffff', 'a moment later there is room again'); assert.strictEqual(run('WHN.length = 0; WHN.push(9000, 9001); hitWash({ flash: 10 }, 30)'), '#ffffff', 'and a new match starts afresh');
});

test('weight: a move\'s animation never draws a body far from its ring, or for long after the blow', function () {
  const src = read('js/moveanim.js'), cut = function (a, b) { const i = src.indexOf(a); assert.ok(i >= 0, a); return src.slice(i, src.indexOf(b, i) + b.length); };
  const run = stage([], 'const maOff = {}; function maMap(F, x, y, z) { return { x: x, y: z, h: y }; } function maSprAt(q) { return q[0]; }' + cut('const MA_LUNGE', '\n') + cut('function maNudge', '\n}'));
  const at = function (max, env) { return JSON.parse(run('delete maOff[1]; maNudge({}, [{ x: 300, y: 90, z: 400, opacity: 0 }], { x: 0, y: 0, z: 0 }, 0, 1, ' + max + ', ' + env + '); JSON.stringify(maOff[1] || null)')); };
  const o = at('MA_LUNGE', 1); assert.ok(Math.hypot(o.x, o.y) <= 26 && o.h <= 16, JSON.stringify(o)); assert.strictEqual(at('MA_LUNGE', 0), null);
  const d = at('0', 1); assert.ok(d.x === 0 && d.y === 0 && d.h <= 8, 'a dash is only where the game has it'); assert.ok([o, d].every(function (p) { return p.x % 2 === 0 && p.y % 2 === 0 && p.h % 2 === 0; }), 'on the pixel grid');
});
