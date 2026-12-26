// The art hosted with the game (sc/, since v50) and what makes the game installable: every Pokémon the game can show has
// its sheets, portrait and credits in sc/, the manifest names icons that exist, and the service worker leaves the art and
// version.json to the page.
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const { load } = require('./load');
const ROOT = path.join(__dirname, '..'), SC = path.join(ROOT, 'sc');
const pad4 = function (n) { return ('000' + n).slice(-4); };
const ANIMS = ['Walk', 'Idle', 'Attack', 'Shoot', 'Charge', 'Hurt', 'Sleep', 'Faint', 'Pose', 'Nod', 'Eat']; // the six, and assets.js SC_EXTRA where AnimData lists them

// The same folders as js/assets.js spDir and portrait.
function spDir(SPRITE, dex) { const sp = SPRITE[dex]; return 'sprite/' + pad4(sp ? sp[0] : dex) + '/' + (sp && sp[1] ? sp[1] + '/' : ''); }
function portrait(SPRITE, dex) { const sp = SPRITE[dex]; return 'portrait/' + pad4(sp && sp[3] ? sp[0] : dex) + '/Normal.png'; }
function sheets(xml) { // AnimData.xml: the sheet each animation is drawn from, CopyOf followed
  const meta = {};
  xml.replace(/<Anim>([\s\S]*?)<\/Anim>/g, function (m, a) { const g = function (t) { const r = new RegExp('<' + t + '>([^<]*)</' + t + '>').exec(a); return r ? r[1].trim() : ''; }; meta[g('Name')] = { copy: g('CopyOf'), fw: +g('FrameWidth') || 0 }; return m; });
  const out = {};
  ANIMS.forEach(function (n) { let f = n, m = meta[n]; for (let hop = 0; m && m.copy && hop < 4; hop++) { f = m.copy; m = meta[f]; } if (m && m.fw) out[n] = f; });
  return out;
}
function shown(G) { // what offlineDex in js/main.js keeps: every Pokémon but the legendaries, and the two legendary objectives
  const LG = G.get('LEGEND');
  return Object.keys(G.get('BYDEX')).map(Number).filter(function (d) { return LG.indexOf(d) < 0; }).concat([G.get('LEGENDARY').dex, G.get('LEGEND_SK').dex]);
}

test('every Pokémon the game shows has its sprites, portrait and credits in sc/', function () {
  const G = load(), SPRITE = G.get('SPRITE'), bad = [];
  const all = shown(G);
  assert.ok(all.length > 900, 'the whole roster: ' + all.length);
  all.forEach(function (dex) {
    const dir = path.join(SC, spDir(SPRITE, dex)), xml = path.join(dir, 'AnimData.xml');
    if (!fs.existsSync(xml)) return bad.push(dex + ': no AnimData.xml');
    const sh = sheets(fs.readFileSync(xml, 'utf8'));
    if (!sh.Walk && !sh.Idle) bad.push(dex + ': no walk or idle animation');
    Object.keys(sh).forEach(function (n) { if (!fs.existsSync(path.join(dir, sh[n] + '-Anim.png'))) bad.push(dex + ': no ' + sh[n] + ' sheet'); });
    if (!fs.existsSync(path.join(SC, portrait(SPRITE, dex)))) bad.push(dex + ': no portrait');
    if (!fs.existsSync(path.join(dir, 'credits.txt'))) bad.push(dex + ': no credits.txt (where assets.js scCredit looks)');
  });
  assert.deepStrictEqual(bad, []);
});

test('the art keeps its licence and the names its credits use', function () {
  assert.ok(/Attribution-NonCommercial 4\.0/.test(fs.readFileSync(path.join(SC, 'LICENSE.md'), 'utf8')));
  assert.ok(fs.readFileSync(path.join(SC, 'credit_names.txt'), 'utf8').split('\n').length > 100);
});

function webpSize(f) { const b = fs.readFileSync(f); assert.strictEqual(b.toString('latin1', 8, 12), 'WEBP', f); const v = b.readUInt32LE(21); return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1]; } // lossless ones
function pngSize(f) { const b = fs.readFileSync(f); assert.strictEqual(b.toString('latin1', 1, 4), 'PNG', f); return [b.readUInt32BE(16), b.readUInt32BE(20)]; }

test('move icons: the picture holds the effects js/icons.js names, and every move look names one of them', function () {
  const src = fs.readFileSync(path.join(ROOT, 'js/icons.js'), 'utf8'), keys = /const ICO_K = '([^']+)'/.exec(src)[1].split(' '), cols = +/ICO_COLS = (\d+)/.exec(src)[1], px = +/ICO_PX = (\d+)/.exec(src)[1];
  const [W, H] = webpSize(path.join(ROOT, 'img/moveicons.webp')); assert.strictEqual(W, cols * px); assert.strictEqual(H, Math.ceil(keys.length / cols) * px); assert.strictEqual(new Set(keys).size, keys.length);
  const c = {}; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/pixelfx.js'), 'utf8') + ';this.PFX = PFX;', c); keys.forEach(function (k) { assert.ok(c.PFX[k], k + ' is an effect'); });
  const fx = fs.readFileSync(path.join(ROOT, 'js/movefx.js'), 'utf8'), cr = fs.readFileSync(path.join(ROOT, 'js/crossmoves.js'), 'utf8'), miss = new Set();
  fx.replace(/\b(?:shot|hit|hex|blow|cone|beam|area|land|zone|self|dash|wall)=(\w+)/g, function (m, k) { if (keys.indexOf(k) < 0) miss.add(k); return m; }); cr.replace(/, '(\w+):\w+'/g, function (m, k) { if (keys.indexOf(k) < 0) miss.add(k); return m; });
  assert.deepStrictEqual(Array.from(miss), [], 'run node tools/build-moveicons.cjs');
});

test('pixelfx: js/pixelfx.js matches its pictures, every effect main.js plays is in it, and the credits carry its licence', function () {
  const c = {}; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/pixelfx.js'), 'utf8') + ';this.PFX = PFX; this.PFX_TOP = PFX_TOP; this.PFX_IMG = PFX_IMG; this.PFX_GREY0 = PFX_GREY0; this.PFX_GREY = PFX_GREY;', c);
  const main = fs.readFileSync(path.join(ROOT, 'js/main.js'), 'utf8');
  // a picture an effect (v135), and none in the folder that no effect uses
  const keys = Object.keys(c.PFX); assert.deepStrictEqual(Array.from(c.PFX_IMG), keys.map(function (k) { return 'pfx/' + k + '.webp'; })); keys.forEach(function (k, i) { assert.strictEqual(c.PFX[k].s, i, k); });
  assert.deepStrictEqual(fs.readdirSync(path.join(ROOT, 'img/pfx')).sort(), keys.map(function (k) { return k + '.webp'; }).sort()); assert.strictEqual(c.PFX_GREY.length, keys.length);
  const size = c.PFX_IMG.map(function (f) { const [W, H] = webpSize(path.join(ROOT, 'img', f)); assert.ok(W <= 2048 && H <= 4096, 'small enough for any phone: ' + f + ' ' + W + 'x' + H); return [W, H]; });
  // lossless, or a grey picture's ramps would not find their steps
  c.PFX_IMG.forEach(function (f) { assert.strictEqual(fs.readFileSync(path.join(ROOT, 'img', f)).toString('latin1', 12, 16), 'VP8L', f + ' is lossless'); });
  const rev = JSON.parse(/PR_REV = (\{[^}]*\})/.exec(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'))[1]); c.PFX_IMG.forEach(function (f) { assert.ok(rev[f], f + ' is stamped, so the service worker keeps it'); });
  assert.ok(c.PFX_TOP > 0 && c.PFX_GREY0 > 0 && c.PFX_GREY0 < 128);
  Object.keys(c.PFX).forEach(function (k) {
    const d = c.PFX[k], [W, H] = size[d.s]; assert.ok(d.n > 0 && d.fps > 0 && (d.f || d.b) && size[d.s], k);
    ['b', 'f', 'l'].forEach(function (L) { const q = d[L]; if (!q) return; const [x, y, w, h, cols] = q, lt = L === 'l';
      const cw = lt ? w / 2 + 1 : w, ch = lt ? h / 2 + 1 : h, rows = Math.ceil(d.n / cols);
      assert.ok(!lt || (w % 2 === 0 && h % 2 === 0), k + '.l halves evenly');
      assert.ok(x >= 0 && y >= 0 && x + cols * cw <= W && y + rows * ch <= H, k + '.' + L + ' lies inside the picture'); });
  });
  const used = new Set(), grey = new Set(); main.replace(/pfxAdd\('(\w+)'/g, function (m, k) { used.add(k); return m; }); ['sleep', 'beam0', 'beam1'].forEach(function (k) { used.add(k); });
  main.replace(/xAt\(L, '(\w+)'|PFX\.(\w+)\b|pfxDraw\('(\w+)'/g, function (m, a, b, d) { grey.add(a || b || d); return m; });
  used.forEach(function (k) { assert.ok(c.PFX[k] && !c.PFX_GREY[c.PFX[k].s], 'main.js plays ' + k); });
  grey.forEach(function (k) { assert.ok(c.PFX[k] && c.PFX_GREY[c.PFX[k].s], 'main.js paints ' + k + ' off a grey picture'); });
  assert.ok(grey.has('breath') && grey.has('pop') && grey.has('warpin'));
  assert.ok(/<script defer src="js\/pixelfx\.js\?v=[^"]+"><\/script>\s*<script defer src="js\/main\.js/.test(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')), 'loaded just before main.js');
  const cr = fs.readFileSync(path.join(ROOT, 'img/CREDITS.md'), 'utf8');
  assert.ok(/## pfx\/: the attacks' and effects' pictures/.test(cr) && /Copyright \(c\) 2026 Patch/.test(cr) && /Copyright \(c\) 2026 Hugo Duprez/.test(cr) && /Permission is hereby granted, free of charge/.test(cr), 'the MIT notice');
});
// js/movefx.js: every Pokémon move gets a look, each part an effect main.js can draw, in a ramp it can paint
test('pixelfx: every Pokémon move has a look: each effect in js/pixelfx.js, each ramp 8 steps, each move it names real', function () {
  const c = {}; vm.runInNewContext(['js/data.js', 'js/pixelfx.js', 'js/crossmoves.js', 'js/movefx.js'].map(function (f) { return fs.readFileSync(path.join(ROOT, f), 'utf8'); }).join(';\n') + ';this.DATA = DATA; this.PFX = PFX; this.PFX_GREY = PFX_GREY; this.XPAL = XPAL; this.MFX_TYPE = MFX_TYPE; this.MFX_MOVE = MFX_MOVE; this.mfxParse = mfxParse;', c);
  const ROLES = ['shot', 'hit', 'hex', 'blow', 'cone', 'beam', 'area', 'land', 'zone', 'self', 'dash', 'drain', 'wall'], names = new Set(c.DATA.moves.map(function (m) { return m[0]; }));
  const main = fs.readFileSync(path.join(ROOT, 'js/main.js'), 'utf8'), set = function (n) { const m = new RegExp('const ' + n + ' = (\\{[^}]*\\})').exec(main); return Object.keys(Function('return ' + m[1])()); };
  const SHOT = set('X_SHOT'), NOZ = set('M_NOZ');
  const check = function (s, where) { const L = c.mfxParse(s, 'x'); Object.keys(L).forEach(function (r) { if (r === 'pal') { assert.ok(c.XPAL[L.pal], where + ': ramp ' + L.pal); return; }
    assert.ok(ROLES.indexOf(r) >= 0, where + ': part ' + r); [L[r], L[r].and].forEach(function (R) { if (!R) return; assert.ok(c.PFX[R.k], where + ': ' + r + ' ' + R.k + ' is an effect');
      assert.ok(!c.PFX_GREY[c.PFX[R.k].s] || R.pal === 'x' || c.XPAL[R.pal], where + ': ' + r + ' ramp ' + R.pal); });
    if (r === 'shot') assert.ok(SHOT.indexOf(L[r].k) >= 0, where + ': a shot flies'); if (r === 'beam') assert.ok(NOZ.indexOf(L[r].k) >= 0, where + ': a beam streams'); }); };
  assert.strictEqual(c.MFX_TYPE.length, 18, 'a look for each type');
  c.MFX_TYPE.forEach(function (s, t) { check(s, 'type ' + t); ROLES.slice(0, 11).forEach(function (r) { assert.ok(new RegExp('\\b' + r + '=').test(s), 'type ' + t + ' has a ' + r); }); });
  Object.keys(c.MFX_MOVE).forEach(function (n) { assert.ok(names.has(n), n + ' is a move'); check(c.MFX_MOVE[n], n); });
  Object.keys(c.XPAL).forEach(function (p) { assert.ok(c.XPAL[p].length === 8 && c.XPAL[p].every(function (h) { return /^#[0-9a-f]{6}$/.test(h); }), p); });
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), at = function (f) { return html.indexOf('src="js/' + f); };
  assert.ok(at('crossmoves.js') < at('movefx.js') && at('movefx.js') < at('pixelfx.js'), 'loaded after crossmoves.js (its ramps) and before main.js');
});
test('pixelfx: the painted copies of effects (and those cut from the colour pictures) are let go: the longest unused past the budget, and all as a match starts', function () {
  const main = fs.readFileSync(path.join(ROOT, 'js/main.js'), 'utf8'), a = main.indexOf('const xLuts = Object.create(null)'), b = main.indexOf('\n', main.indexOf('function xClear('));
  assert.ok(a > 0 && b > a && /pfxs\.length = 0; xClear\(\);/.test(main), 'beginMatch clears them');
  // the cache's own code, painting into stand-in canvases of 8 MB each
  const canvas = function () { const c = { width: 0, height: 0, getContext: function () { return { drawImage: function () { }, putImageData: function () { }, getImageData: function () { return { data: new Uint8ClampedArray(c.width * c.height * 4) }; } }; } }; return c; };
  const PFX = {}; for (let i = 0; i < 8; i++) PFX['k' + i] = { s: 1, n: 1, f: [0, 0, 1000, 2000, 1, 0, 0] };
  PFX.col = { s: 2, n: 1, f: [0, 0, 1000, 500, 1, 0, 0] }; // from a colour picture: cut out, not painted
  const c = { PFX: PFX, PFX_GREY: [0, 1, 0, 0, 1], XPAL: { red: ['#000000', '#ff0000'] }, ART: { pfxa: { ok: true } }, XLOOK: { Move: { k: 'k0', pal: 'red', ok: true } }, clamp: function (v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }, document: { createElement: canvas } };
  c.pfxSheet = function () { return c.ART.pfxa; };
  vm.runInNewContext(main.slice(a, b) + ';this.T = { xTint: xTint, xClear: xClear, tints: xTints, max: X_TINT_MAX, bytes: function () { return xTintB; } };', c);
  const T = c.T, paint = function (i) { return T.xTint('k' + i, 'f', 'red'); }, kept = function () { return Object.keys(T.tints).map(function (k) { return k.split('.')[0]; }).sort().join(' '); };
  assert.ok(T.max >= 32e6 && T.max <= 64e6, 'a budget a phone can hold');
  for (let i = 0; i < 5; i++) paint(i);
  assert.strictEqual(T.bytes(), 40e6); assert.strictEqual(kept(), 'k0 k1 k2 k3 k4');
  const k0 = paint(0); assert.strictEqual(paint(0), k0, 'kept while it is used');
  paint(5); // 48 MB: the longest unused go, down to three quarters of the budget
  assert.strictEqual(kept(), 'k0 k3 k4 k5'); assert.ok(T.bytes() <= T.max * 0.75);
  const before = T.bytes(), col = T.xTint('col', 'f', ''); assert.ok(col && col.width === 1000, 'a colour effect is cut out without a ramp'); assert.strictEqual(T.bytes(), before + 2e6, 'and counted in the same budget');
  const k3 = T.tints['k3.f.red']; T.xClear();
  assert.strictEqual(kept(), ''); assert.strictEqual(T.bytes(), 0); assert.strictEqual(k3.width, 0, 'its memory given back');
  assert.strictEqual(c.XLOOK.Move.ok, undefined, 'and each look is checked again');
});
test('installable: the manifest, its icons, and the page links them', function () {
  const M = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8'));
  assert.strictEqual(M.name, 'PokeRift'); assert.strictEqual(M.start_url, './'); assert.ok(['fullscreen', 'standalone'].includes(M.display));
  assert.ok(M.icons.some(function (i) { return i.sizes === '192x192'; }) && M.icons.some(function (i) { return i.sizes === '512x512' && i.purpose === 'any'; }) && M.icons.some(function (i) { return i.purpose === 'maskable'; }));
  M.icons.forEach(function (i) { const s = i.sizes.split('x').map(Number); assert.deepStrictEqual(pngSize(path.join(ROOT, i.src)), s, i.src); });
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.ok(html.includes('<link rel="manifest" href="manifest.webmanifest">') && html.includes('rel="apple-touch-icon"'));
  assert.ok(fs.existsSync(path.join(ROOT, 'img/apple-touch-icon.png')) && fs.existsSync(path.join(ROOT, 'img/favicon-32.png')));
});

// A stand-in for the worker's world: caches by name, a network that can be cut or made to hang, and quick timers.
function swWorld() {
  const src = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8'), on = {}, stores = {}, W = { online: true, hang: false, fetched: [], on: on, stores: stores };
  const res = function (body, ok) { return { ok: ok !== false, type: 'basic', body: body, clone: function () { return res(body, ok); }, text: function () { return Promise.resolve(body); } }; };
  const open = function (n) { const store = stores[n] = stores[n] || {}; return { match: function (k) { return Promise.resolve(store[k.url || k]); }, put: function (k, r) { store[k.url || k] = r; return Promise.resolve(); }, keys: function () { return Promise.resolve(Object.keys(store).map(function (u) { return { url: u }; })); }, delete: function (k) { delete store[k.url]; return Promise.resolve(true); } }; };
  W.page = '<script id="build">var PR_BUILD = \'b2\', PR_REV = {"tiles.png":"t2"};</script><script defer src="js/game.js?v=2"></script>';
  const ctx = { self: { location: { href: 'https://x.test/PokeRift/sw.js', origin: 'https://x.test' }, addEventListener: function (t, f) { on[t] = f; }, skipWaiting: function () { }, clients: { claim: function () { return Promise.resolve(); } } },
    caches: { open: function (n) { return Promise.resolve(open(n)); }, keys: function () { return Promise.resolve(Object.keys(stores)); }, delete: function (n) { delete stores[n]; return Promise.resolve(true); }, match: function (k) { const u = k.url || k; for (const n in stores) if (stores[n][u]) return Promise.resolve(stores[n][u]); return Promise.resolve(undefined); } },
    URL: URL, Promise: Promise, JSON: JSON, Response: { error: function () { return 'ERROR'; } }, setTimeout: function (f) { return setTimeout(f, 2); },
    fetch: function (r) { const u = r.url || r; W.fetched.push(u); if (W.hang) return new Promise(function () { }); return W.online ? Promise.resolve(res(u.split('?')[0] === 'https://x.test/PokeRift/' ? W.page : 'net:' + u)) : Promise.reject(new TypeError('offline')); } };
  vm.runInNewContext(src, ctx);
  W.build = /const BUILD = '([0-9a-f]*)'/.exec(src)[1]; W.res = res;
  W.ask = function (url, mode) { let p = null; on.fetch({ request: { method: 'GET', url: url, mode: mode || 'cors' }, respondWith: function (x) { p = x; }, waitUntil: function () { } }); return p; };
  return W;
}
const tick = function (ms) { return new Promise(function (ok) { setTimeout(ok, ms || 5); }); };
test('the service worker: network first for the page, kept copies for stamped files, and it leaves the art and version.json alone', async function () {
  const W = swWorld(), ask = W.ask, store = function () { return W.stores['pokerift-app-' + W.build] || {}; };
  assert.strictEqual(ask('https://x.test/PokeRift/sc/sprite/0025/Walk-Anim.png'), null, 'the art passes through');
  assert.strictEqual(ask('https://x.test/PokeRift/version.json?t=1'), null, 'version.json passes through');
  assert.strictEqual(ask('https://x.test/PokeRift/music/town.mp3?v=1'), null, 'the music passes through (the asset cache keeps it)');
  assert.strictEqual(ask('https://raw.githubusercontent.com/x.ogg'), null, 'other sites pass through');
  assert.strictEqual((await ask('https://x.test/PokeRift/?b=abc', 'navigate')).body, W.page, 'the page: from the network');
  await tick();
  assert.ok(store()['https://x.test/PokeRift/'], 'and kept under one key');
  await ask('https://x.test/PokeRift/js/game.js?v=1'); await tick();
  await ask('https://x.test/PokeRift/js/game.js?v=2'); await tick();
  assert.ok(store()['https://x.test/PokeRift/js/game.js?v=2'] && !store()['https://x.test/PokeRift/js/game.js?v=1'], 'a new stamp drops the old one');
  W.online = false; const n = W.fetched.length;
  assert.strictEqual((await ask('https://x.test/PokeRift/js/game.js?v=2')).body, 'net:https://x.test/PokeRift/js/game.js?v=2', 'a stamped file comes from the cache');
  assert.strictEqual(W.fetched.length, n, 'without asking the network');
  assert.strictEqual((await ask('https://x.test/PokeRift/?b=zzz', 'navigate')).body, W.page, 'offline, the kept page');
  W.online = true; W.hang = true;
  assert.strictEqual((await ask('https://x.test/PokeRift/', 'navigate')).body, W.page, 'a connection that hangs: the kept page, once NET_WAIT is up');
});
test('the service worker: a restarted worker reads its own release\'s cache at once, and installing keeps the release', async function () {
  // The browser stops an idle worker and starts it again for the next request: the first one must find the kept files.
  const W = swWorld(), cur = 'pokerift-app-' + W.build;
  W.stores[cur] = { 'https://x.test/PokeRift/js/main.js?v=9': W.res('kept main') }; W.online = false;
  assert.strictEqual((await W.ask('https://x.test/PokeRift/js/main.js?v=9')).body, 'kept main', 'the first request after a restart, offline');
  // Installing: the page, its stamped scripts and the fonts (copied from an older release's cache when it has them); pictures
  // only when an older release kept them. The rest of the pictures come when the page asks for them (v117: fill), so the
  // install doesn't hold up the first match on a slow line.
  const V = swWorld(); V.stores['pokerift-app-old'] = { 'https://x.test/PokeRift/img/tiles.png?v=t2': V.res('old copy') };
  let done = null; V.on.install({ waitUntil: function (p) { done = p; } }); await done;
  const c = V.stores['pokerift-app-' + V.build];
  assert.ok(c['https://x.test/PokeRift/'] && c['https://x.test/PokeRift/js/game.js?v=2'], 'the page and its scripts');
  assert.ok(c['https://x.test/PokeRift/fonts/silkscreen-400.woff2'], 'and the fonts');
  assert.strictEqual(c['https://x.test/PokeRift/img/tiles.png?v=t2'].body, 'old copy', 'a stamped file kept by an older release is copied over');
  assert.ok(V.fetched.indexOf('https://x.test/PokeRift/img/tiles.png?v=t2') < 0, 'not downloaded again');
  // Without an older release none is fetched until the page asks, and none at all of img/fx, which no move plays since v120
  // (each has a look of its own: the test above).
  const N = swWorld(), pic = 'https://x.test/PokeRift/img/tiles.png?v=t2', say = async function (X, d) { let p = null; X.on.message({ data: d, waitUntil: function (q) { p = q; } }); await p; };
  N.on.install({ waitUntil: function (p) { done = p; } }); await done; const nc = N.stores['pokerift-app-' + N.build];
  assert.ok(nc['https://x.test/PokeRift/js/game.js?v=2'] && !nc[pic], 'installed without the pictures');
  await say(N, { hold: 1 }); assert.ok(!nc[pic], 'a match starting fetches nothing');
  await say(N, { fill: 1 }); assert.ok(nc[pic], 'every picture the page names, once the page asks');
  assert.ok(!N.fetched.some(function (u) { return u.indexOf('/img/fx/') > 0; }), 'and none of img/fx');
  // (v137) what the page loaded before the worker looked after it is kept too; nothing from elsewhere is
  const K = swWorld(); K.on.install({ waitUntil: function (p) { done = p; } }); await done; await say(K, { have: [pic, 'https://other.test/img/x.png?v=1', 'https://x.test/PokeRift/img/tiles.png?v=t1', 7] });
  const kc = K.stores['pokerift-app-' + K.build]; assert.ok(kc[pic], 'kept'); assert.ok(!K.fetched.some(function (u) { return String(u).indexOf('other.test') > 0; }), 'nothing from another site'); assert.ok(!kc['https://x.test/PokeRift/img/tiles.png?v=t1'], 'nor another release\'s');
  K.hang = true; assert.strictEqual((await Promise.race([K.ask('https://x.test/PokeRift/fonts/silkscreen-400.woff2'), tick(30)])).body, 'net:https://x.test/PokeRift/fonts/silkscreen-400.woff2', 'a kept font comes at once, whatever the connection');

  done = null; V.on.activate({ waitUntil: function (p) { done = p; } }); await done;
  assert.deepStrictEqual(Object.keys(V.stores), ['pokerift-app-' + V.build], 'activating sweeps older releases');
});

// v130: the banners' pictures, and every banner whose words are fixed. The whole matches in tests/smoke.js check the ones that come up in play.
test('banners: the icons are whole, every icon named exists, and the titles fit a phone', function () {
  const K = require('./smoke'), rows = Array.from(K.icons.matchAll(/\[([^\]]*)\]/g)).map(function (m) { return m[1].match(/'([^']*)'/g).map(function (r) { return r.length - 2; }); });
  assert.ok(K.ICONS.length >= 12 && rows.length === K.ICONS.length, K.ICONS.join()); rows.forEach(function (r, i) { assert.ok(r.every(function (n) { return n === r[0]; }), K.ICONS[i] + ': rows of one width'); });
  ['js/game.js', 'js/main.js'].forEach(function (f) { const named = Array.from(fs.readFileSync(path.join(__dirname, '..', f), 'utf8').matchAll(/[{,] i: '([a-z]+)'/g)); assert.ok(named.length > 4, f + ': names icons'); named.forEach(function (m) { assert.ok(K.ICONS.includes(m[1]), f + ': icon ' + m[1]); }); });
  const E = load().get('EVENTS').kinds; Object.keys(E).forEach(function (k) { assert.strictEqual(K.bannerBad({ i: 'cloud', s: E[k].soon, d: '' }), ''); assert.strictEqual(K.bannerBad({ i: E[k].i || 'cloud', s: E[k].go, d: E[k].d }), ''); });
  assert.ok(K.bannerBad({ i: 'nope', s: 'Hi' }) && K.bannerBad({ i: 'star', s: 'A title that goes on for too long' }) && K.bannerBad({ i: 'star', s: 'undefined fell' }), 'the check itself catches a bad one');
});

test('a boss\'s doubled sprite keeps one dark pixel of its outline and no hole in it (v133)', function () {
  const src = fs.readFileSync(path.join(ROOT, 'js/assets.js'), 'utf8'), i = src.indexOf('\nfunction scThin('), c = {}; vm.runInNewContext(src.slice(i, src.indexOf('\n}', i) + 2) + ';this.scThin = scThin;', c);
  const W = 16, H = 16, K = 0xff101010, G = 0xff40c060, d = new Uint32Array(W * H); // a green box in an outline two pixels thick, as doubling leaves it
  for (let y = 3; y < 13; y++) for (let x = 3; x < 13; x++) d[y * W + x] = x < 5 || x > 10 || y < 5 || y > 10 ? K : G;
  c.scThin(d, W, H); const at = function (x, y) { return d[y * W + x] >>> 0; };
  assert.strictEqual(at(3, 8), K, 'the outer pixel stays dark'); assert.notStrictEqual(at(4, 8), K, 'the inner one takes the colour inside'); assert.ok((at(4, 8) >> 8 & 255) < 0xc0, 'darkened');
  assert.strictEqual(at(8, 8), G); assert.strictEqual(at(1, 1), 0); for (let y = 3; y < 13; y++) for (let x = 3; x < 13; x++) assert.strictEqual(at(x, y) >>> 24, 255, 'solid');
});
