'use strict';
globalThis.hyp = Math.hypot; // js/maps.js's, for the files required alone
// The menu's stage (js/stage.js, v132): the walk stays inside its picture, on open ground, and faces the way it goes.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), { STAGES, stgRow, stgStep } = require('../js/stage.js');
const IMG = path.join(__dirname, '..', 'img');
// A WebP's size, from its header (lossless VP8L, lossy VP8 or extended VP8X).
function size(f) { const b = fs.readFileSync(path.join(IMG, f)), k = b.toString('latin1', 12, 16); if (k === 'VP8L') { const v = b.readUInt32LE(21); return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1]; } if (k === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1]; return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]; }
Object.keys(STAGES).forEach(function (id) {
  const G = STAGES[id];
  test('the ' + id + ' walk stays inside its picture', function () {
    const s = size(G.f); assert.ok(G.at >= 0 && G.at < G.P.length); G.P.forEach(function (p) { assert.ok(p[0] > 40 && p[0] < s[0] - 40 && p[1] > 40 && p[1] < s[1] - 6, p + ' in ' + s); });
    const o = { x: G.P[G.at][0], y: G.P[G.at][1], i: (G.at + 1) % G.P.length, row: 0 }, seen = new Set(); let far = 0;
    for (let k = 0; k < 20000; k++) { const x = o.x, y = o.y; stgStep(o, G.P, 0.42); far = Math.max(far, Math.hypot(o.x - x, o.y - y)); seen.add(o.i); assert.ok(o.row >= 0 && o.row < 8); }
    assert.ok(far < 0.43, 'an even pace: ' + far); assert.strictEqual(seen.size, G.P.length, 'it goes all the way round');
  });
});
test('it faces the way it walks (the sheet\'s rows: down, down-right, right … clockwise from the back of the sheet)', function () {
  assert.deepStrictEqual([[0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1]].map(function (d) { return stgRow(d[0], d[1]); }), [0, 1, 2, 3, 4, 5, 6, 7]);
});
test('the maps\' own pictures are three side by side', function () { const s = size('maps.webp'); assert.strictEqual(s[0] % 3, 0); assert.ok(s[0] / 3 > s[1]); });
