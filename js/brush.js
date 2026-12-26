'use strict';
// ===== The ground, painted on another thread (v145) =====
// Working out what each pixel of a map is and painting its ground (js/ground.js mapTer and GRD.paint; js/arena.js arenaTer)
// is more than half of the work of making a map, and none of it needs the page. So it runs in a worker, which sends the
// ground back in strips; meanwhile the page builds the trees and stones, and nothing on it waits. Where there is no worker,
// or it has gone quiet, or the map is needed this very moment, the page paints it itself, as it did before: the same code,
// so the same picture.
const BRUSH = { quiet: 5000 }, WAIT = 'wait'; // WAIT: what a painter yields when it can only wait (js/steady.js bakeStep)
let bakeNow = false; // the map is needed at once (bakeStep with no end to its time)
// Runs in the worker: e.data { src: the scripts, id: the map }. Sends { y, h, a } a strip, then { t } what the ground is made of.
function brushWork(e) {
  try {
    importScripts.apply(null, e.data.src); const M = MAPS[e.data.id], run = function (it) { let r; do r = it.next(); while (!r.done); return r.value; }, t = run(groundTer(M));
    run(GRD.paint(Object.assign(groundOpts(M, t), { g: { createImageData: function (w, h) { return { data: new Uint8ClampedArray(w * h * 4), width: w, height: h }; }, putImageData: function (im, x, y, a, b, w, h) { const q = im.data.slice(0, w * h * 4); postMessage({ y: y, h: h, a: q }, [q.buffer]); } } })));
    postMessage({ t: t }, Object.keys(t).map(function (k) { return t[k] && t[k].buffer; }).filter(Boolean));
  } catch (err) { postMessage({ bad: String(err) }); }
}
function groundTer(M) { return M.id === 'arena' ? arenaTer(M) : mapTer(M); }
function groundOpts(M, t) { return M.id === 'arena' ? pitchOpts(M, t) : landOpts(M, t); }
function groundCanvas(M) { const c = document.createElement('canvas'); c.width = M.W / 2; c.height = M.H / 2; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return { c: c, g: g }; }
function brushStart(M) {
  if (typeof Worker !== 'function' || !window.URL || !URL.createObjectURL) return null; const url = function (f) { const s = document.querySelector('script[src*="js/' + f + '.js"]'); return s && s.src; }, src = ['maps', 'ground', 'arena', 'brush'].map(url); if (!src.every(Boolean) || !/^https?:/.test(src[0])) return null;
  const B = Object.assign(groundCanvas(M), { t: null, bad: false, at: performance.now(), u: '', w: null });
  try { B.u = URL.createObjectURL(new Blob(['onmessage=' + brushWork.toString()], { type: 'text/javascript' })); B.w = new Worker(B.u); } catch (e) { brushStop(B); return null; }
  B.w.onerror = function () { B.bad = true; brushStop(B); };
  B.w.onmessage = function (e) { const d = e.data; B.at = performance.now(); if (d.bad) { B.bad = true; brushStop(B); } else if (d.t) { B.t = d.t; brushStop(B); } else B.g.putImageData(new ImageData(d.a, B.c.width, d.h), 0, d.y); };
  B.w.postMessage({ src: src, id: M.id }); return B;
}
function brushStop(B) { if (!B) return; if (B.w) B.w.terminate(); if (B.u) URL.revokeObjectURL(B.u); B.w = null; B.u = ''; }
// The painted ground of map M: { c: its canvas, g: that to paint on, t: what it is made of }. B: its worker, or null.
function* layGround(M, B) {
  while (B && !B.t && !B.bad) { if (bakeNow || performance.now() - B.at > BRUSH.quiet) { B.bad = true; brushStop(B); break; } yield WAIT; }
  if (B && B.t) return { c: B.c, g: B.g, t: B.t };
  const t = yield* groundTer(M), q = groundCanvas(M); yield; yield* GRD.paint(Object.assign(groundOpts(M, t), { g: q.g })); return { c: q.c, g: q.g, t: t };
}
if (typeof module !== 'undefined') module.exports = { brushWork: brushWork };
