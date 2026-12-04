// Skirmish must play exactly as recorded: the same events in the same ticks and the same final state for fixed seeds.
'use strict';
const test = require('node:test'), assert = require('node:assert');
const fs = require('fs');
const { CASES, digest, FILE } = require('./golden/digest');
const want = JSON.parse(fs.readFileSync(FILE, 'utf8'));
test('the golden master covers every case', function () { assert.deepStrictEqual(want.map(function (w) { return w.case; }), CASES); });
CASES.forEach(function (c, i) {
  test('skirmish ' + c.size + 'v' + c.size + ' seed ' + c.seed + ' ' + c.diff + (c.diffRed ? '/' + c.diffRed : '') + ' plays as recorded', function () {
    assert.strictEqual(digest(c).hash, want[i].hash);
  });
});
