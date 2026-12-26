'use strict';
// The shop's stall (js/stall.js) and the Stadium's painted emblems (js/arena.js): what can be checked without a screen.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), ST = require('../js/stall.js');
const main = read('js/main.js'), css = read('css/style.css');

test('Kecleon says where you can buy, then what the next item is short of', () => {
  assert.match(ST.stallLine({ sh: false }), /base.*knocked out/); assert.match(ST.stallLine({ sh: false, duel: true }), /countdown/);
  assert.strictEqual(ST.stallLine({ sh: true, next: 'Life Orb', cost: 400, coin: 304 }), '₽96 more for the Life Orb.');
  assert.match(ST.stallLine({ sh: true, next: 'Life Orb', cost: 400, coin: 400 }), /Life Orb would suit you/);
  assert.match(ST.stallLine({ sh: true, next: '' }), /best/);
});
test('a hop starts and ends on the ground, and coins come to rest on the counter', () => {
  assert.strictEqual(ST.stallHop(-1), 0); assert.strictEqual(ST.stallHop(0), 0); assert.ok(ST.stallHop(8) >= 5); assert.strictEqual(ST.stallHop(60), 0);
  for (let i = 0; i < 4; i++) { assert.strictEqual(ST.stallCoin(i, i * 3 - 1), null); let was = 99; for (let f = i * 3; f < 90; f++) { const c = ST.stallCoin(i, f); assert.ok(c[1] >= 0 && c[1] <= 15, 'coin ' + i + ' at ' + f); was = c[1]; } assert.strictEqual(was, 0); }
});
test('the goods on the shelf are square pictures in letters that have a colour', () => {
  Object.keys(ST.STL.pics).forEach(k => ST.STL.pics[k].forEach(r => { assert.strictEqual(r.length, ST.STL.pics[k][0].length, k); assert.match(r, /^[.oaAdwcg]+$/, k); }));
  ST.STL.goods.forEach(g => { assert.ok(ST.STL.pics[g[0]]); assert.match(g[1], /^#[0-9a-f]{6}$/); });
});
test('the stall stands in the shop: opened, bought from and sold to', () => {
  ['stallOpen()', 'stallBox()', 'stallBuy(e.k, e.l)', 'stallSold()', 'stallTick({'].forEach(s => assert.ok(main.includes(s), s));
  assert.ok(!/#shop[^{]*\.note\b/.test(css), 'the old note is gone'); assert.match(css, /#shop \.stall\{/);
});
test('each half of the Stadium has its emblem, inside its ring', () => {
  const X = vm.createContext({ hyp: Math.hypot, supple: function (o) { return o; } }); vm.runInContext(read('js/arena.js') + ';this.emblemAt=emblemAt;this.PITCH=PITCH;', X); const R = X.PITCH.mark;
  [16, 32].forEach((paint, t) => { const n = {}; for (let y = -R - 4; y <= R + 4; y++) for (let x = -R - 4; x <= R + 4; x++) { const m = X.emblemAt(t, x + 0.5, y + 0.5); n[m] = (n[m] || 0) + 1; if (Math.hypot(x + 0.5, y + 0.5) > R) assert.strictEqual(m, 0); assert.ok([0, 8, paint].concat(t ? [-1] : []).includes(m), t + ': ' + m); }
    assert.ok(n[paint] > 300 && n[paint] < 2200, 'painted ' + n[paint]); assert.ok(n[8] > 250, 'chalk ' + n[8]); });
});
test('the scoreboard has a panel for each team, side by side on a phone on its side', () => {
  assert.match(css, /max-height:500px\)\{#board\{flex-direction:row/); assert.ok(main.includes("'tb ' + (t ? 'r' : 'b')"));
});
