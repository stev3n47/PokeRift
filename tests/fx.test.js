// The effects layer (js/fx.js) is drawing code, run only in the browser, but its bookkeeping can be checked here: it loads
// without a page, so a mistake in it shows up as a failed test and not as a match that stops drawing at the first blast.
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');

function fx() {
  const c = vm.createContext({ Math: Math, console: console });
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'fx.js'), 'utf8'), c, { filename: 'fx.js' });
  return function (src) { return vm.runInContext(src, c); };
}

test('fx: effects queue up to the frame budget and no further', function () {
  const run = fx(), max = run('VFX_MAX');
  for (let i = 0; i < max + 12; i++) run('vfxPush({ k: "ripple", x: 0, y: 0, r: 10, life: 4, max: 4 })');
  assert.strictEqual(run('vfx.length'), max);
});
