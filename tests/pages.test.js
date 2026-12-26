// The results and a Pokémon's page (js/pages.js): what trainer levels unlock and how far off it is, and that the page's
// script and the How to play page are put together as the code expects. Run: node --test tests/
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const read = function (f) { return fs.readFileSync(path.join(__dirname, '..', f), 'utf8'); };
// The page's script asks for a document as it loads, so it gets one that only listens (tests/load.js has none).
const ctx = vm.createContext({ console: console, clamp: function (v, a, b) { return Math.max(a, Math.min(b, v)); }, /* js/game.js's */  module: { exports: {} }, document: { addEventListener: function () { } } });
['js/progress.js', 'js/pages.js'].forEach(function (f) { vm.runInContext(read(f), ctx, { filename: f }); });
const G = vm.runInContext('({ TRAINER, STYLES, TRAILS, TITLES, levelOf, pgXpTo, pgUnlocks, STYLEC, LOOKFX, TRAILG, HEART, heartPx, trStage, trParty, BOND })', ctx);

test('pages: the way to a level is exactly the XP that reaches it', function () {
  [0, 40, 300, 1150, 2600, 9000].forEach(function (xp) {
    const L = G.levelOf(xp).lvl;
    for (let to = L + 1; to < L + 8 && to <= G.TRAINER.max; to++) { const d = G.pgXpTo(xp, to); assert.ok(d > 0); assert.strictEqual(G.levelOf(xp + d).lvl, to, xp + ' to ' + to); assert.strictEqual(G.levelOf(xp + d - 1).lvl, to - 1, 'one XP short of ' + to); }
    assert.strictEqual(G.pgXpTo(xp, 1), 0);
  });
});

test('pages: the road of unlocks has every style, trail and title once, in order of level', function () {
  const all = G.pgUnlocks(), n = function (a) { return a.filter(function (x) { return x.id !== '' && x.lvl > 1; }).length; };
  assert.strictEqual(all.length, n(G.STYLES) + n(G.TRAILS) + n(G.TITLES));
  all.forEach(function (u, i) { assert.ok(!i || all[i - 1].lvl <= u.lvl); assert.ok(u.n && u.lvl > 1); });
  // the ones a match unlocks are the ones progress.js names in the award
  const by = {}; all.forEach(function (u) { by[u.n] = u.lvl; }); G.STYLES.concat(G.TRAILS).forEach(function (s) { if (s.id) assert.strictEqual(by[s.n], s.lvl); });
});

test('pages: every style and trail a level unlocks has its own colours to be shown in', function () {
  G.STYLES.forEach(function (s) { assert.ok(G.STYLEC[s.id], s.id); if (s.id) assert.ok(G.LOOKFX[s.id].length, s.id); });
  G.TRAILS.forEach(function (t) { if (t.id) assert.ok(t.id in G.TRAILG && t.c.length, t.id); });
});

test('pages: loaded before main.js, and How to play is a short version and rows that open', function () {
  const h = read('index.html'), at = function (f) { return h.indexOf('src="js/' + f + '.js'); };
  assert.ok(at('progress') > 0 && at('pages') > at('stage') && at('pages') < at('main'));
  const how = h.slice(h.indexOf('<div id="how"'), h.indexOf('id="howx"'));
  assert.strictEqual((how.match(/<ol class="quick">.*?<\/ol>/)[0].match(/<li>/g) || []).length, 5);
  assert.ok((how.match(/<details>/g) || []).length >= 25); assert.strictEqual((how.match(/<details>/g) || []).length, (how.match(/<\/details>/g) || []).length);
  assert.ok(how.indexOf('Trainer level and styles') > how.indexOf('<h3>Every match</h3>'), 'the trainer level is not a rule of the Rift');
  assert.ok(h.indexOf('id="howb"') < h.indexOf('id="setrow"'), 'help is above the settings, not under seventeen of them');
});

test('pages: your trainer page brings your own Pokémon, the one you picked in front, and never one twice', function () {
  // Each line's forms are numbered line * 1000 + form, so the test can tell whose form is walking.
  ctx.LBYDEX = {}; [25, 4, 7, 1, 133, 152].forEach(function (b) { ctx.LBYDEX[b] = { paths: [[0, 1, 2].map(function (f) { return [b * 1000 + f]; })] }; });
  const L = { 25: { g: 2 }, 4: { g: 30 }, 7: { g: 0 }, 1: { g: 15 }, 133: { g: 6 }, 999: { g: 50 } }, who = function (base, lines, n) { return Array.from(G.trParty({ lines: lines }, { base: base, path: 0 }, n), function (o) { return o.dex; }); };
  assert.deepStrictEqual(who(25, L, 4), [25000, 4002, 1002, 133002], 'the picked one leads, then the ones played most, grown by their bond; a line the game no longer has stays home');
  assert.deepStrictEqual(who(25, {}, 4), [25000], 'nobody yet: only the one you picked'); assert.deepStrictEqual(who(4, L, 3), [4002, 1002, 133002], 'the picked one is not also a follower');
});
test('pages: a partner grows with your bond, and stops at the last form it has', function () {
  assert.strictEqual(G.trStage(0, 3), 0); assert.strictEqual(G.trStage(1, 3), 0); assert.strictEqual(G.trStage(2, 3), 1); assert.strictEqual(G.trStage(3, 3), 2); assert.strictEqual(G.trStage(G.BOND.length, 3), 2); assert.strictEqual(G.trStage(5, 1), 0);
});
test('pages: hearts are whole pixels, and a dark one is one flat colour', function () {
  assert.strictEqual(new Set(G.HEART.map(function (r) { return r.length; })).size, 1); const draw = function (on) { const c = new Set(), g = { fillRect: function (x, y, w, h) { assert.ok([x, y, w, h].every(Number.isInteger)); c.add(this.fillStyle); } }; G.heartPx(g, 9, 0, on); return c.size; };
  assert.strictEqual(draw(false), 1); assert.ok(draw(true) >= 3);
});
test('pages: portraits are drawn at a whole number of screen pixels on every screen', function () {
  const m = read('js/main.js'), i = m.indexOf('function faceW('), faceW = new Function(m.slice(i, m.indexOf('\n', i)) + ' return faceW;')();
  [1, 1.25, 1.5, 2, 2.625, 3, 3.5].forEach(function (d) { [20, 28, 32, 40, 60, 80].forEach(function (w) { const k = faceW(w, d) * d / 40; assert.ok(Math.abs(k * 2 - Math.round(k * 2)) < 1e-9 && k >= 0.5, w + ' at ' + d); if (k > 0.5) assert.ok(Math.abs(k - Math.round(k)) < 1e-9, w + ' at ' + d); assert.ok(faceW(w, d) > w * 0.62 && faceW(w, d) < w * 1.61, w + ' at ' + d + ' is ' + faceW(w, d)); }); });
});
