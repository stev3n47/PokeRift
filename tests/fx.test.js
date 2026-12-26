// The effects layer (js/fx.js) is drawing code, run only in the browser, but its bookkeeping can be checked here: it loads
// without a page, so a mistake in it shows up as a failed test and not as a match that stops drawing at the first blast.
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');

function fx() {
  const c = vm.createContext({ hyp: Math.hypot, supple: function (o) { return o; }, Math: Math, console: console });
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'fx.js'), 'utf8'), c, { filename: 'fx.js' });
  return function (src) { return vm.runInContext(src, c); };
}

test('fx: effects queue up to the frame budget and no further', function () {
  const run = fx(), max = run('VFX_MAX');
  for (let i = 0; i < max + 12; i++) run('vfxPush({ k: "ripple", x: 0, y: 0, r: 10, life: 4, max: 4 })');
  assert.strictEqual(run('vfx.length'), max);
});

// ----- whole pixels (v133) -----
// Everything on the effects layer is filled in whole art pixels (two world units), so nothing on it is softer or finer
// than the world under it. These draw into a list instead of a canvas.
function px() {
  const c = vm.createContext({ hyp: Math.hypot, supple: function (o) { return o; }, Math: Math, console: console, R: [] });
  ['pixel.js', 'fx.js'].forEach(function (f) { vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), c, { filename: f }); });
  vm.runInContext('const G = { fillStyle: "", fillRect: function (x, y, w, h) { R.push([x, y, w, h, this.fillStyle]); }, beginPath: function () { }, fill: function () { } }; G.rect = G.fillRect;' +
    // a picture written pixel by pixel counts as a box for every pixel in it
    'G.createImageData = function (w, h) { return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; }; G.putImageData = function (im, x0, y0) { new Uint32Array(im.data.buffer).forEach(function (v, i) { if (v) R.push([x0 + i % im.width, y0 + Math.floor(i / im.width), 1, 1, v]); }); };', c);
  return function (src) { return vm.runInContext('R.length = 0; ' + src + '; R.slice()', c); };
}

test('fx: every effect shape is made of whole art pixels, none drawn twice', function () {
  const run = px(), shapes = ['pxSq(G, 101.3, 57.9, 3)', 'pxDisc(G, 101.3, 57.9, 17.2)', 'pxBand(G, 33.1, -20.7, 60, 27, 6)', 'pxSeg(G, 3.3, 4.1, 71.9, -38.2, 4)', 'pxSeg(G, 10, 10, 10, 10, 2)', 'pxPoly(G, [0.4, 0.2, 60.9, 14.1, 30.2, 51.7])'];
  shapes.forEach(function (s) {
    const L = run(s), seen = new Set(); assert.ok(L.length > 0, s + ' drew nothing');
    L.forEach(function (r) {
      for (let i = 0; i < 4; i++) assert.ok(Number.isInteger(r[i]) && r[i] % 2 === 0, s + ' is off the grid: ' + r);
      for (let y = r[1]; y < r[1] + r[3]; y += 2) for (let x = r[0]; x < r[0] + r[2]; x += 2) { const k = x + ',' + y; assert.ok(!seen.has(k), s + ' covers ' + k + ' twice, which shows when it is see-through'); seen.add(k); }
    });
  });
});

test('fx: a slash stays in its picture, faces the swing and is gone by the end', function () {
  const run = px(), R = 21, w = R * 2 + 3, h = Math.ceil(R * 1.4) + 3, n = fx()('SLN');
  for (let q = 0; q < 16; q++) for (let d = -1; d < 2; d += 2) {
    let big = 0, last = 0;
    for (let f = 0; f < n; f++) {
      const L = run('slashFill(G, ' + [w, h, R, q, d, f].join(',') + ', ["#aaa", "#888", "#444"])'); let sx = 0, sy = 0;
      assert.ok(L.length > 0, 'frame ' + f + ' is empty');
      L.forEach(function (r) { assert.ok(r[0] >= 0 && r[1] >= 0 && r[0] < w && r[1] < h, 'outside its picture'); sx += r[0] + 0.5 - w / 2; sy += (r[1] + 0.5 - h / 2) / 0.7; });
      if (f === 2) assert.ok(sx * Math.cos(q * 0.3927) + sy * Math.sin(q * 0.3927) > 0, 'heading ' + q + ' swings the wrong way');
      big = Math.max(big, L.length); last = L.length;
    }
    assert.ok(last < big * 0.3, 'it thins to nothing instead of stopping: ' + last + ' of ' + big);
  }
});

test('fx: only so many slashes at once, and a swing with no type is a plain one', function () {
  let cut = 0; const c = vm.createContext({ hyp: Math.hypot, supple: function (o) { return o; }, Math: Math, console: console, S: { t: 5 }, mdMow: function () { cut++; } }), run = function (s) { return vm.runInContext(s, c); };
  run(fs.readFileSync(path.join(__dirname, '..', 'js', 'fx.js'), 'utf8')); run('for (let i = 0; i < 60; i++) slashFx(0, 0, 0, 10, undefined, i & 1)');
  assert.strictEqual(cut, 60, 'every swing cuts the grass it passes (js/meadow.js)');
  assert.strictEqual(run('slashes.length'), 24); assert.strictEqual(run('slashes[0].ty'), 0); assert.ok(run('slashes[0].r') >= 28);
});
