// Release numbering (tools/stamp.js): the version shown in Settings goes up by one for each new build, and stays put when
// the stamp runs again on the same build (as --check does in CI). index.html and version.json name the same release.
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const { release } = require('../tools/stamp.js');

test('stamp: a new build gets the next number and today\'s date; the same build keeps both', function () {
  assert.deepStrictEqual(release({ version: 26, build: 'aaaa', date: '2026-12-04' }, 'bbbb', 40, '2026-12-05'), { version: 27, build: 'bbbb', date: '2026-12-05' });
  assert.deepStrictEqual(release({ version: 26, build: 'aaaa', date: '2026-12-04' }, 'aaaa', 40, '2026-12-09'), { version: 26, build: 'aaaa', date: '2026-12-04' });
});

test('stamp: with no numbered release yet, the count starts after the commits so far', function () {
  assert.strictEqual(release({ build: 'aaaa' }, 'bbbb', 25, '2026-12-04').version, 26);
  assert.strictEqual(release(null, 'bbbb', 0, '2026-12-04').version, 1);
});

test('stamp: index.html and version.json name the same release', function () {
  const root = path.join(__dirname, '..'), v = JSON.parse(fs.readFileSync(path.join(root, 'version.json'), 'utf8'));
  const m = fs.readFileSync(path.join(root, 'index.html'), 'utf8').match(/PR_BUILD = '([0-9a-f]+)', PR_VERSION = (\d+), PR_DATE = '([\d-]+)'/);
  assert.ok(m, 'index.html is stamped with a version');
  assert.deepStrictEqual({ build: m[1], version: +m[2], date: m[3] }, { build: v.build, version: v.version, date: v.date });
  // and the service worker carries the same build, so a release reinstalls it (sw.js caches the release's files on install)
  const w = fs.readFileSync(path.join(root, 'sw.js'), 'utf8').match(/^const BUILD = '([0-9a-f]+)'/m);
  assert.ok(w && w[1] === v.build, 'sw.js is stamped with the build');
});
