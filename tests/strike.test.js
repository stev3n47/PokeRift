// Strikes (v133): the blow has to show on the tick the hurt lands. The timing lives in js/main.js, which needs a page, so
// the functions are lifted out of it by name and run here on a stand-in Pokémon.
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');

function lift(src, name) { const i = src.indexOf('\nfunction ' + name + '('); assert.ok(i >= 0, name + ' is in main.js'); const j = src.indexOf('\n}', i); return src.slice(i, j + 2); }
function stage() {
  const src = fs.readFileSync(path.join(ROOT, 'js/main.js'), 'utf8'), c = vm.createContext({ Math: Math });
  vm.runInContext(/\nconst HOLD = \d+, WUP = \d+;/.exec(src)[0] + /\nconst FIDGET = .*/.exec(src)[0] + ['windUp', 'struck', 'animOf'].map(function (n) { return lift(src, n); }).join('') +
    '\nfunction stunned() { return false; } function anySt() { return false; } function gazeOf() { return null; } function hidden() { return false; } function parSeize() { return false; }' +
    '\nfunction scAnim(set, nm) { return set.an[nm]; } const cuts = []; function slashFx(x, y, a, r, ty) { cuts.push([a, r, ty]); } let claws = false; const mown = []; function mbClaws() { return claws; } function mdMow(x, y, a, r) { mown.push([a, r]); }' +
    '\nconst held = { basic: false, basicT: 0 }, st = { auto: false }, SET = { an: { Idle: { tot: 60, hit: 24 }, Walk: { tot: 40, hit: 16 }, Attack: { tot: 30, hit: 12 }, Shoot: { tot: 24, hit: 8 } } };' +
    '\nconst foe = { x: 60, y: 0, r: 16, team: 1 }, U = { k: "mon", id: 1, team: 0, x: 0, y: 0, r: 16, fx: 1, fy: 0, ax: 1, ay: 0, ty: [4], hp: 100, mhp: 100, range: 70, bint: 30, basicN: 1, basicCd: 30, sn: 0, snSeen: 0 }, S = { t: 0, units: [U, foe], human: null };' +
    '\nfunction hit(t, sk) { U.sn++; U.sk = sk || "melee"; U.basicCd = U.bint; } function at(t) { const r = animOf(U, t, SET); U.basicCd = Math.max(0, U.basicCd - 1); return [U.an, r]; }', c);
  return function (s) { return vm.runInContext(s, c); };
}

test('strike: the hit frame shows on the very tick, is held, then plays out', function () {
  const run = stage(), hold = run('HOLD'); run('at(0); hit(1)');
  for (let t = 1; t < 1 + hold; t++) assert.deepStrictEqual(Array.from(run('at(' + t + ')')), ['Attack', 12], 'tick ' + t);
  let last = 12, t = 1 + hold; for (; t < 40; t++) { const r = run('at(' + t + ')'); if (r[0] !== 'Attack') break; assert.ok(r[1] >= last && r[1] < 30, 'on to the end, not past it: ' + r[1]); last = r[1]; }
  assert.strictEqual(run('U.an'), 'Idle'); assert.ok(last > 26, 'it played to its last frame: ' + last);
  assert.deepStrictEqual(Array.from(run('cuts[0]')), [0, 42, 0], 'and up close it cut a slash the way it struck');
});

test('strike: the frames before the hit are the wind-up of the next basic attack', function () {
  const run = stage(); run('at(0); hit(1)'); let w = []; for (let t = 1; t <= 30; t++) { const r = run('at(' + t + ')'); if (run('U.wu') > 0) w.push(r[1]); }
  assert.ok(w.length >= 6, 'it winds up: ' + w.length); for (let i = 1; i < w.length; i++) assert.ok(w[i] > w[i - 1]); assert.ok(w[w.length - 1] < 12, 'without landing early');
  run('hit(31)'); assert.deepStrictEqual(Array.from(run('at(31)')), ['Attack', 12]);
});

test('strike: no wind-up with nobody there, long after a fight, or for you with the attack button up', function () {
  const go = function (setup) { const run = stage(); run('at(0); hit(1); ' + setup); let n = 0; for (let t = 1; t <= 30; t++) { run('at(' + t + ')'); if (run('U.wu') > 0) n++; } return n; };
  assert.ok(go('') > 0); assert.strictEqual(go('foe.x = 900'), 0); assert.strictEqual(go('S.human = U'), 0); assert.ok(go('S.human = U; held.basic = true') > 0);
});

test('strike: the sheets of the whole roster say where the blow lands', function () {
  let n = 0, off = 0; const dir = path.join(ROOT, 'sc/sprite');
  fs.readdirSync(dir).forEach(function (d) { const f = path.join(dir, d, 'AnimData.xml'); if (!fs.existsSync(f)) return;
    fs.readFileSync(f, 'utf8').replace(/<Anim>([\s\S]*?)<\/Anim>/g, function (m, a) { if (!/<Name>Attack<\/Name>/.test(a) || /<CopyOf>/.test(a)) return m; const h = /<HitFrame>(\d+)</.exec(a), k = (a.match(/<Duration>/g) || []).length; n++; if (!h || +h[1] >= k) off++; return m; }); });
  assert.ok(n > 700, 'sheets with an attack: ' + n); assert.ok(off < n * 0.05, 'without a usable HitFrame (they fall back to two fifths in): ' + off + ' of ' + n);
});
test('strike (v143): where its claws are drawn it cuts no slash as well, but the grass; one that only parries still does', function () {
  const run = stage(); run('claws = true; at(0); U.basicN++; hit(1); at(1)'); assert.strictEqual(run('cuts.length'), 0); assert.strictEqual(run('mown.length'), 1); assert.deepStrictEqual(Array.from(run('mown[0]')), [0, 42]);
  for (let t = 2; t < 40; t++) run('at(' + t + ')'); run('hit(40); at(40)'); assert.strictEqual(run('cuts.length'), 1, 'its count didn\'t move: it hit nobody, it met a shot'); assert.strictEqual(run('mown.length'), 1);
});
