// What must stay readable in a crowd (v138): damage numbers over the bars they are about (js/main.js txtLayout), and smoke,
// mist and dust that are one body of cloud and not a heap of balls (js/blast.js vapour). All drawing, run on stand-ins.
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const read = function (f) { return fs.readFileSync(path.join(__dirname, '..', f), 'utf8'); };
const main = read('js/main.js'), a = main.indexOf('function txtLayout(hud) {'), fn = main.slice(a, main.indexOf('\n}\n', a) + 2);
function layout(units, list, hud) {
  const c = vm.createContext({ Math: Math, U: units, texts: list, hud: hud }); vm.runInContext('const S = { human: U[0] }, EFFUP = {}, EFFDN = {}; function unitById(i) { return U.find(function (u) { return u.id === i; }); } function isStruct(u) { return u.k === "tow"; } function hidden(s, t, u) { return !!u.hid; }' + fn + 'txtLayout(hud);', c); return list;
}
const mon = function (id, x, y, o) { return Object.assign({ id: id, k: 'mon', x: x, y: y, top: y - 60 }, o || {}); }, num = function (id, s, o) { return Object.assign({ id: id, s: s, x: 0, y: 0, w: s.length * 12, life: 40 }, o || {}); };
const box = function (f) { const h = f.minor ? 9 : 18; return [f.gx - f.w / 2, f.gy - h / 2, f.gx + f.w / 2, f.gy + h / 2]; }, hit = function (p, q) { return p[0] < q[2] - 0.5 && q[0] < p[2] - 0.5 && p[1] < q[3] - 2.5 && q[1] < p[3] - 2.5; }; // (their dark outlines may touch)

test('numbers: they stand clear above the bar of whom they are about, the newest nearest it', function () {
  const L = layout([mon(1, 900, 900), mon(2, 200, 200)], [num(2, '120'), num(2, '45'), num(2, '300')]), bar = (200 - 60) / 2;
  L.forEach(function (f) { assert.strictEqual(f.gx, 100); assert.ok(box(f)[3] <= bar, f.s + ' ends at ' + box(f)[3] + ', the bar is at ' + bar); });
  assert.ok(L[2].gy > L[1].gy && L[1].gy > L[0].gy, 'older ones further up');
});
test('numbers: those of Pokémon side by side, or one behind another, never cover each other', function () {
  const U = [mon(1, 900, 900), mon(2, 200, 200), mon(3, 226, 204), mon(4, 190, 170), mon(5, 214, 150, { energy: 9 })], L = []; for (let i = 0; i < 8; i++) L.push(num(2 + i % 4, String(100 + i * 37), { minor: i % 3 === 0, w: i % 3 === 0 ? 18 : 36 })); layout(U, L);
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) assert.ok(!hit(box(L[i]), box(L[j])), L[i].s + ' and ' + L[j].s);
});
test('numbers: yours keep their place beside you, and those of someone who has just gone stay where they were', function () {
  const U = [mon(1, 300, 300), mon(2, 200, 200)], me = num(1, '50'), of = num(2, '80'), cut = { s: 'Cut!', x: 5, y: 5, life: 40 }; layout(U, [me, of, cut]); assert.strictEqual(me.gy, undefined); assert.strictEqual(cut.gy, undefined);
  const y = of.gy; U[1].dead = true; U[1].x = 999; layout(U, [of]); assert.strictEqual(of.gy, y); assert.strictEqual(of.gx, 100);
  const late = num(7, '30', { x: 80, y: 120 }); layout(U, [late]); assert.ok(Number.isFinite(late.gx) && Number.isFinite(late.gy), 'of someone not in the match any more');
});
test('numbers: other fights run up in one per Pokémon, yours never do with theirs', function () {
  const b = main.indexOf('const TALLY = {'), e = main.indexOf('// Damage and healing numbers: they pop in big', b), c = vm.createContext({ S: { t: 10, human: { id: 1 } }, texts: [] }); vm.runInContext('const TXTN = /^(\\+?)(\\d+)(!?)$/;' + main.slice(b, e), c);
  const say = function (id, s, col, me) { const ev = { id: id, s: s, c: col, me: me ? 1 : 0 }; if (!c.txtMerge(ev)) c.texts.push({ id: id, s: s, c: col, life: 45, minor: !me, t0: c.S.t }); }, on = function () { return c.texts.map(function (f) { return f.s; }).join(' '); };
  say(2, '40', 'white'); say(2, '90', 'red'); say(2, '30!', 'white'); assert.strictEqual(on(), '160!'); assert.strictEqual(c.texts[0].c, 'red', 'the colour of the hardest'); say(2, '+25', 'green'); assert.strictEqual(on(), '160! +25', 'healing apart');
  say(2, '50', 'white', true); say(2, '10', 'white'); assert.strictEqual(on(), '170! +25 50', 'yours stands by itself'); say(3, '10', 'white'); assert.strictEqual(on(), '170! +25 50 10');
  c.texts[3].life = 20; say(3, '15', 'white'); assert.strictEqual(on(), '170! +25 50 10 15', 'a new blow after a lull starts again'); c.texts[4].t0 = -200; say(3, '5', 'white'); assert.ok(/15 5$/.test(on()), 'and a long beating is told in parts');
  say(5, '7', 'white'); say(4, 'BLOCK', 'grey'); assert.ok(!/BLOCK/.test(on()), 'no room for their words'); say(4, 'BLOCK', 'grey', true); assert.ok(/BLOCK$/.test(on()), 'always for yours');
});
test('numbers: under the clock, or at the top of the picture, they go down beside the bar and still never cover each other', function () {
  const hud = { l: 60, r: 140, b: 44, t: 10 };
  [[200, 160], [200, 130], [170, 200], [400, 90]].forEach(function (p) { const U = [mon(1, 190, 260), mon(2, p[0], p[1])], L = [num(2, '120'), num(2, '45'), num(2, '300'), num(2, '71')]; layout(U, L, hud);
    L.forEach(function (f) { const b = box(f), under = b[2] > hud.l && b[0] < hud.r; assert.ok(b[1] >= (under ? hud.b : hud.t) - 0.5, f.s + ' at ' + b + ' is under the clock, for one at ' + p); });
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) assert.ok(!hit(box(L[i]), box(L[j])), L[i].s + ' and ' + L[j].s + ' for one at ' + p); });
});
test('numbers: they do not follow someone into the grass', function () {
  const U = [mon(1, 900, 900), mon(2, 200, 200)], f = num(2, '80'); layout(U, [f]); const at = [f.gx, f.gy]; U[1].hid = true; U[1].x = 320; U[1].top = 40; layout(U, [f]); assert.deepStrictEqual([f.gx, f.gy], at);
  const g = num(2, '9', { x: 260, y: 210 }); layout(U, [g]); assert.strictEqual(g.gx, 130, 'one that comes up while it is hidden stands where the rules put it');
});

const clouds = function () { const c = vm.createContext({ Math: Math, console: console, Uint32Array: Uint32Array, Float32Array: Float32Array, Uint8Array: Uint8Array, WeakMap: WeakMap, MAP: { id: 'rift' }, module: { exports: {} } }); vm.runInContext(read('js/ground.js').replace(/^if \(typeof module.*$/m, '') + ';\n' + read('js/blast.js').replace(/^if \(typeof module.*$/m, ''), c); return function (s) { return vm.runInContext(s, c); }; };
test('smoke: a plume is one body from its foot up, thins as it climbs, and never touches its picture\'s edge', function () {
  const run = clouds(); run('function pic(k, f, s) { const d = FXS[k], e = Math.max(s, 0.6), w = Math.ceil(d.w * e), h = Math.ceil(d.h * e), B = blast(w, h, Math.round(d.ax * e), Math.round(d.ay * e), d.soft); d.draw(B, f, s); return B; }');
  [0.7, 0.9].forEach(function (s) { for (let f = 0; f < 24; f += 3) { const r = run('(function () { const B = pic("smoke", ' + f + ', ' + s + '), w = B.w, h = B.h, D = B.D, seen = new Uint8Array(w * h); let n = 0, best = 0, edge = 0; for (let i = 0; i < w * h; i++) { if (!D[i]) continue; n++; if (i % w === 0 || i % w === w - 1 || i < w || i >= w * (h - 1)) edge++; if (seen[i]) continue; let c = 0; const Q = [i]; seen[i] = 1; while (Q.length) { const p = Q.pop(); c++; [p - 1, p + 1, p - w, p + w].forEach(function (q) { if (D[q] && !seen[q]) { seen[q] = 1; Q.push(q); } }); } best = Math.max(best, c); } return [n, best, edge]; })()');
    assert.ok(r[0] > 300, 'frame ' + f + ': ' + r[0] + ' pixels'); assert.ok(r[1] > r[0] * 0.85, 'frame ' + f + ': its largest piece is ' + r[1] + ' of ' + r[0]); assert.strictEqual(r[2], 0, 'frame ' + f + ' at ' + s + ' is cut off'); } });
});
test('puffs: no dark line on the sunny side, and they thin out as they age', function () {
  const run = clouds(); ['smoke', 'mist', 'dirt'].forEach(function (c) { const r = run('(function () { const R = puffRamp("' + c + '"), out = []; [0, 0.9].forEach(function (er) { const B = blast(40, 40, 20, 20, true); B.ball(0, 0, 9, 0, R, er, 67); B.ball(6, 3, 6, 1, R, er, 68); B.end(); let n = 0, dark = 0; for (let y = 1; y < 40; y++) for (let x = 1; x < 40; x++) { const p = y * 40 + x; if (!B.D[p]) continue; n++; if (!B.D[p - 1] && !B.D[p - 40] && B.D[p] === R[0]) dark++; } out.push(n, dark); }); return out; })()');
    assert.ok(r[0] > 150, c); assert.strictEqual(r[1], 0, c + ' has ' + r[1] + ' dark pixels at its upper left'); assert.ok(r[2] < r[0] * 0.7, c + ': ' + r[2] + ' left of ' + r[0]); });
});
