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

function pngSize(f) { const b = fs.readFileSync(f); assert.strictEqual(b.toString('latin1', 1, 4), 'PNG', f); return [b.readUInt32BE(16), b.readUInt32BE(20)]; }

test('pixelfx: js/pixelfx.js matches its pictures, every effect main.js plays is in it, and the credits carry its licence', function () {
  const c = {}; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/pixelfx.js'), 'utf8') + ';this.PFX = PFX; this.PFX_TOP = PFX_TOP; this.PFX_IMG = PFX_IMG; this.PFX_GREY0 = PFX_GREY0;', c);
  const main = fs.readFileSync(path.join(ROOT, 'js/main.js'), 'utf8');
  assert.deepStrictEqual(Array.from(c.PFX_IMG), ['pixelfx.png', 'pixelfx-atk.png']);
  const size = c.PFX_IMG.map(function (f) { const [W, H] = pngSize(path.join(ROOT, 'img', f)); assert.ok(W <= 2048 && H <= 4096, 'small enough for any phone: ' + f + ' ' + W + 'x' + H); return [W, H]; });
  // the attacks' picture is in greys (PNG colour type 4: grey and alpha), its ramps running from PFX_GREY0 to white
  assert.strictEqual(fs.readFileSync(path.join(ROOT, 'img', c.PFX_IMG[1]))[25], 4, 'the attacks are in greys');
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
  used.forEach(function (k) { assert.ok(c.PFX[k] && c.PFX[k].s === 0, 'main.js plays ' + k); });
  grey.forEach(function (k) { assert.ok(c.PFX[k] && c.PFX[k].s === 1, 'main.js paints ' + k + ' off the grey picture'); });
  assert.ok(grey.has('beam') && grey.has('pop') && grey.has('warpin'));
  assert.ok(/<script defer src="js\/pixelfx\.js\?v=[^"]+"><\/script>\s*<script defer src="js\/main\.js/.test(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')), 'loaded just before main.js');
  const cr = fs.readFileSync(path.join(ROOT, 'img/CREDITS.md'), 'utf8');
  assert.ok(/## pixelfx\.png and pixelfx-atk\.png/.test(cr) && /Copyright \(c\) 2026 Patch/.test(cr) && /Copyright \(c\) 2026 Hugo Duprez/.test(cr) && /Permission is hereby granted, free of charge/.test(cr), 'the MIT notice');
});
test('pixelfx: the painted copies of crossover attacks are let go: the longest unused past the budget, and all as a match starts', function () {
  const main = fs.readFileSync(path.join(ROOT, 'js/main.js'), 'utf8'), a = main.indexOf('const xLuts = {}'), b = main.indexOf('\n', main.indexOf('function xClear('));
  assert.ok(a > 0 && b > a && /pfxs\.length = 0; xClear\(\);/.test(main), 'beginMatch clears them');
  // the cache's own code, painting into stand-in canvases of 8 MB each
  const canvas = function () { const c = { width: 0, height: 0, getContext: function () { return { drawImage: function () { }, putImageData: function () { }, getImageData: function () { return { data: new Uint8ClampedArray(c.width * c.height * 4) }; } }; } }; return c; };
  const PFX = {}; for (let i = 0; i < 8; i++) PFX['k' + i] = { s: 1, n: 1, f: [0, 0, 1000, 2000, 1, 0, 0] };
  const c = { PFX: PFX, XPAL: { red: ['#000000', '#ff0000'] }, ART: { pfxa: { ok: true } }, XLOOK: { Move: { k: 'k0', pal: 'red', ok: true } }, clamp: function (v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }, document: { createElement: canvas } };
  vm.runInNewContext(main.slice(a, b) + ';this.T = { xTint: xTint, xClear: xClear, tints: xTints, max: X_TINT_MAX, bytes: function () { return xTintB; } };', c);
  const T = c.T, paint = function (i) { return T.xTint('k' + i, 'f', 'red'); }, kept = function () { return Object.keys(T.tints).map(function (k) { return k.split('.')[0]; }).sort().join(' '); };
  assert.ok(T.max >= 32e6 && T.max <= 64e6, 'a budget a phone can hold');
  for (let i = 0; i < 5; i++) paint(i);
  assert.strictEqual(T.bytes(), 40e6); assert.strictEqual(kept(), 'k0 k1 k2 k3 k4');
  const k0 = paint(0); assert.strictEqual(paint(0), k0, 'kept while it is used');
  paint(5); // 48 MB: the longest unused go, down to three quarters of the budget
  assert.strictEqual(kept(), 'k0 k3 k4 k5'); assert.ok(T.bytes() <= T.max * 0.75);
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

test('the service worker: network first for the page, kept copies for stamped files, and it leaves the art and version.json alone', async function () {
  const src = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8'), on = {}, store = {};
  const res = function (body, ok) { return { ok: ok !== false, type: 'basic', body: body, clone: function () { return res(body, ok); }, text: function () { return Promise.resolve(body); } }; };
  let online = true; const fetched = [];
  const cache = { match: function (k) { return Promise.resolve(store[k.url || k]); }, put: function (k, r) { store[k.url || k] = r; return Promise.resolve(); }, keys: function () { return Promise.resolve(Object.keys(store).map(function (u) { return { url: u }; })); }, delete: function (k) { delete store[k.url]; return Promise.resolve(true); } };
  const ctx = { self: { location: { href: 'https://x.test/PokeRift/sw.js', origin: 'https://x.test' }, addEventListener: function (t, f) { on[t] = f; }, skipWaiting: function () { }, clients: { claim: function () { return Promise.resolve(); } } },
    caches: { open: function () { return Promise.resolve(cache); } }, URL: URL, Promise: Promise, JSON: JSON, Response: { error: function () { return 'ERROR'; } },
    fetch: function (r) { const u = r.url || r; fetched.push(u); return online ? Promise.resolve(res('net:' + u)) : Promise.reject(new TypeError('offline')); } };
  vm.runInNewContext(src, ctx);
  const ask = function (url, mode) { let p = null; on.fetch({ request: { method: 'GET', url: url, mode: mode || 'cors' }, respondWith: function (x) { p = x; } }); return p; };
  assert.strictEqual(ask('https://x.test/PokeRift/sc/sprite/0025/Walk-Anim.png'), null, 'the art passes through');
  assert.strictEqual(ask('https://x.test/PokeRift/version.json?t=1'), null, 'version.json passes through');
  assert.strictEqual(ask('https://x.test/PokeRift/music/town.mp3?v=1'), null, 'the music passes through (the asset cache keeps it)');
  assert.strictEqual(ask('https://raw.githubusercontent.com/x.ogg'), null, 'other sites pass through');
  assert.strictEqual((await ask('https://x.test/PokeRift/?b=abc', 'navigate')).body, 'net:https://x.test/PokeRift/?b=abc', 'the page: from the network');
  await new Promise(function (ok) { setTimeout(ok, 5); });
  assert.ok(store['https://x.test/PokeRift/'], 'and kept under one key');
  await ask('https://x.test/PokeRift/js/game.js?v=1'); await new Promise(function (ok) { setTimeout(ok, 5); });
  await ask('https://x.test/PokeRift/js/game.js?v=2'); await new Promise(function (ok) { setTimeout(ok, 5); });
  assert.ok(store['https://x.test/PokeRift/js/game.js?v=2'] && !store['https://x.test/PokeRift/js/game.js?v=1'], 'a new stamp drops the old one');
  online = false; const n = fetched.length;
  assert.strictEqual((await ask('https://x.test/PokeRift/js/game.js?v=2')).body, 'net:https://x.test/PokeRift/js/game.js?v=2', 'a stamped file comes from the cache');
  assert.strictEqual(fetched.length, n, 'without asking the network');
  assert.strictEqual((await ask('https://x.test/PokeRift/?b=zzz', 'navigate')).body, 'net:https://x.test/PokeRift/?b=abc', 'offline, the kept page');
});
