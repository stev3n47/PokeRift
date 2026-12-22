'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), read = function (f) { return fs.readFileSync(path.join(ROOT, f), 'utf8'); };
const files = Array.from(read('index.html').matchAll(/<script defer src="(js\/[^"?]+)/g)).map(function (m) { return m[1]; });

test('no two scripts on the page declare the same name (the second would not load at all)', function () {
  assert.ok(files.includes('js/pad.js') && files.includes('js/main.js') && files.length > 15);
  const all = files.map(function (f) { return read(f).replace(/^\s*'use strict';/, ''); }).join('\n;\n');
  assert.doesNotThrow(function () { new Function(all); }); // const, let and function in one scope, as they are in the browser
});

test('controllers: every action of the keyboard that is not a direction or a hold has a button, and every button has a name', function () {
  const src = read('js/pad.js'), P = new Function(src.slice(src.indexOf('const PADB'), src.indexOf('let padOn')) + 'return { PADB, PADNAME, PADK };')();
  const keys = Array.from(/const KEYACT = \[(.*)\];/.exec(read('js/main.js'))[1].matchAll(/\['(.)', '/g)).map(function (m) { return m[1]; });
  keys.filter(function (k) { return !'wasdzxc'.includes(k); }).forEach(function (k) { assert.ok(k in P.PADK, 'no button for ' + k); });
  assert.strictEqual(new Set(Object.values(P.PADK)).size, Object.keys(P.PADK).length, 'one button, two jobs');
  Object.values(P.PADNAME).forEach(function (n) { assert.strictEqual(n.length, 16); assert.strictEqual(new Set(n).size, 16); });
});
