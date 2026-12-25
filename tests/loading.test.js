// What is fetched when (v137): js/scindex.js against the files in sc/, the page's early requests, the scripts fetched later,
// and the teams of an offline match (js/ahead.js).
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const { load } = require('./load');
const ROOT = path.join(__dirname, '..'), read = function (f) { return fs.readFileSync(path.join(ROOT, f), 'utf8'); }, html = read('index.html');
const cut = function (src, from, to) { const i = src.indexOf(from); assert.ok(i >= 0, from); return src.slice(i, src.indexOf(to, i)); };

test('js/scindex.js names exactly the sheets and Ult faces in sc/, so none is asked for that isn\'t there', function () {
  const G = load(), SPRITE = G.get('SPRITE'), LG = G.get('LEGEND'), src = read('js/assets.js'), c = { SC_BASE: 'sc/', XO: G.get('XO') };
  vm.runInNewContext(read('js/scindex.js') + '\n' + cut(src, 'const SC_ANIMS', '\n') + '\n' + cut(src, 'const SC_EXTRA', '\n') + '\n' + cut(src, 'let SCIX = null;', 'function scLoad(') + '\n' + cut(src, 'function noUlt(', '\n') + '\nthis.scFiles = scFiles; this.noUlt = noUlt; this.scIndex = scIndex; this.LET = SC_LET;', c);
  const pad4 = function (n) { return ('000' + n).slice(-4); }, bad = [], all = Object.keys(G.get('BYDEX')).map(Number).filter(function (d) { return LG.indexOf(d) < 0 && !c.XO[d]; }).concat([G.get('LEGENDARY').dex, G.get('LEGEND_SK').dex]);
  assert.ok(all.length > 800);
  all.forEach(function (d) {
    const sp = SPRITE[d], dir = path.join(ROOT, 'sc/sprite', pad4(sp ? sp[0] : d), sp && sp[1] ? sp[1] : ''), X = c.scIndex(), named = (X.of[d] || X.any).split('').map(function (l) { return c.LET[l]; }).sort();
    const there = fs.readdirSync(dir).filter(function (f) { return /-Anim\.png$/.test(f); }).map(function (f) { return f.slice(0, -9); }).sort();
    if (named.join() !== there.join()) bad.push(d + ': ' + named + ' / ' + there); if (c.scFiles(d).some(function (f) { return there.indexOf(f) < 0; })) bad.push(d + ': asks for one not there');
    if (c.noUlt(d) === fs.existsSync(path.join(ROOT, 'sc/portrait', pad4(sp && sp[3] ? sp[0] : d), 'Ult.png'))) bad.push(d + ': Ult.png');
  });
  assert.deepStrictEqual(bad, [], 'run node tools/build-sc.js --index');
  Object.keys(c.XO).forEach(function (d) { assert.deepStrictEqual(Array.from(c.scFiles(+d)).sort(), fs.readdirSync(path.join(ROOT, 'cross/sprite', d)).filter(function (f) { return /-Anim\.png$/.test(f); }).map(function (f) { return f.slice(0, -9); }).sort(), 'cross ' + d); });
});

test('the page asks early for the stage and the first visit\'s Pokémon by names that exist', function () {
  const s = html.slice(html.indexOf('window.PR_STAGE'), html.indexOf('</script>', html.indexOf('window.PR_STAGE'))), stg = read('js/stage.js'), dex = /'sc\/sprite\/(\d{4})\/' \+ n/.exec(html)[1];
  assert.ok(s && fs.existsSync(path.join(ROOT, 'js/ahead.js'))); ['skirmish', 'rift', 'arena'].forEach(function (k) { assert.ok(stg.includes("f: 'stage-" + k + ".webp'"), k); });
  const files = JSON.parse('[' + /\[('AnimData\.xml'[^\]]*)\]/.exec(html)[1].replace(/'/g, '"') + ']'), dir = path.join(ROOT, 'sc/sprite', dex); files.forEach(function (f) { assert.ok(fs.existsSync(path.join(dir, f)), f); });
  assert.deepStrictEqual(files.slice(1).sort(), fs.readdirSync(dir).filter(function (f) { return /^(Walk|Idle|Attack|Shoot|Charge|Hurt)-Anim/.test(f); }).sort());
  const main = read('js/main.js'), m = /base: LBYDEX\[(\d+)\] \?/.exec(main); assert.ok(m && +m[1] === +dex, 'the Pokémon a new player starts on');
});

test('js/moveanims.js is fetched later, but still stamped and kept for offline play', function () {
  assert.ok(!/<script[^>]*moveanims/.test(html)); const l = /<link id="madata" rel="later" href="js\/moveanims\.js(\?v=[0-9a-f]+)?">/.exec(html); assert.ok(l);
  const named = vm.runInNewContext('const ROOT = "https://x.test/";' + cut(read('sw.js'), 'function named(', '\n}') + '\n}; named(H)', { H: '<link id="madata" rel="later" href="js/moveanims.js?v=12">', URL: URL, JSON: JSON }); assert.deepStrictEqual(Array.from(named), ['https://x.test/js/moveanims.js?v=12']);
});

test('offline, the CPU\'s Pokémon are those this device keeps, as far as they go', function () {
  const c = { module: { exports: {} } }; vm.runInNewContext(read('js/ahead.js'), c); const keptTeams = c.module.exports.keptTeams;
  const lines = []; for (let i = 1; i <= 40; i++) lines.push({ m: { dex: i }, paths: [[[i, 1]], [[i, 1], [i + 100, 4]]] });
  const T = { blue: [{ base: 30, path: 0 }, { base: 31, path: 0 }, { base: 2, path: 1 }], red: [{ base: 32, path: 0 }, { base: 3, path: 0 }, { base: 33, path: 1 }] }, kept = function (max) { return function (pa) { return pa[0][0] <= max; }; };
  let s = 7; const rand = function () { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const R = keptTeams(T, lines, kept(8), 1, rand), all = R.blue.concat(R.red);
  assert.deepStrictEqual(R.blue[0], T.blue[0], 'your own choice stands'); assert.strictEqual(R.blue[2], T.blue[2]); assert.strictEqual(R.red[1], T.red[1], 'one that is kept stands');
  assert.ok(all.slice(1).every(function (p) { return p.base <= 8 && lines[p.base - 1].paths[p.path]; }), JSON.stringify(R)); assert.strictEqual(new Set(all.map(function (p) { return p.base; })).size, 6, 'no line twice');
  const few = keptTeams(T, lines, kept(3), 1, rand); assert.strictEqual(few.blue.length, 3); assert.strictEqual(few.red.length, 3); assert.strictEqual(few.blue.concat(few.red).slice(1).filter(function (p) { return p.base <= 3; }).length, 3, 'only as many as there are');
});

test('the teams made ready on the menu: remembered per choice until played, and only taken when they fit it', function () {
  const store = {}, c = { module: { exports: {} }, st: { pick: { base: 4, path: 1 } }, LBYDEX: {}, S: null, clearTimeout: clearTimeout, setTimeout: function () { }, localStorage: { getItem: function (k) { return store[k] || null; }, setItem: function (k, v) { store[k] = v; } } };
  for (let i = 1; i <= 9; i++) c.LBYDEX[i] = { m: { dex: i }, paths: [[[i, 1]], [[i, 1]]] };
  vm.runInNewContext(read('js/ahead.js') + '\nthis.put = function (k, T) { AHEAD = { key: k, teams: T }; };', c); const P = function (b) { return { base: b, path: 0 }; }, M = { map: 'skirmish', size: 2 };
  const T = function () { return { blue: [P(1), P(2)], red: [P(3), P(5)] }; };
  c.aheadKeep(c.aheadKey(M), T()); assert.strictEqual(c.aheadKept()[c.aheadKey(M)].red[1].base, 5);
  c.put(c.aheadKey(M), T()); const got = c.aheadTake(M); assert.strictEqual(got.blue[0], c.st.pick, 'with your Pokémon as chosen now'); assert.strictEqual(got.red[0].base, 3); assert.deepStrictEqual(Object.keys(c.aheadKept()), [], 'played: forgotten'); assert.strictEqual(c.aheadTake(M), null, 'and given once');
  c.put(c.aheadKey(M), T()); assert.strictEqual(c.aheadTake({ map: 'skirmish', size: 3 }), null, 'another choice');
  c.st.pick = P(3); c.put(c.aheadKey(M), T()); assert.strictEqual(c.aheadTake(M), null, 'never two of one line');
  assert.ok(!c.aheadFits({ blue: [P(1), P(77)], red: [P(3), P(5)] }, M) && !c.aheadFits({ blue: 'x', red: [] }, M) && !c.aheadFits(null, M), 'a damaged or outdated copy is passed over');
  assert.ok(c.aheadFits({ blue: [P(1), P(2)], red: [] }, { map: 'skirmish', mode: 'survival', size: 2 }));
});

test('tools/stamp.js lists a picture only when its own name is used', function () {
  const names = require('../tools/stamp.js').names;
  assert.ok(names("vfx: 'vfx.webp'", 'vfx.webp') && names("'tw:towers-px.webp'", 'towers-px.webp') && names('url(img/maps.webp)', 'maps.webp') && names('href="img/favicon-32.png"', 'favicon-32.png') && names("{s:'pfx/acid.webp'}", 'pfx/acid.webp'));
  assert.ok(!names("vfx: 'vfx.webp'", 'fx.webp') && !names("'tw:big-towers.webp'", 'towers.webp'), 'not the end of another name');
});
