'use strict';
// ===== The ground, painted on another thread (v145) =====
// Working out what each pixel of a map is and painting its ground (js/ground.js mapTer and GRD.paint; js/arena.js arenaTer)
// is more than half of the work of making a map, and none of it needs the page. So it runs in a worker, which sends the
// ground back in strips; meanwhile the page builds the trees and stones, and nothing on it waits. Where there is no worker,
// or it has gone quiet, or the map is needed this very moment, the page paints it itself, as it did before: the same code,
// so the same picture.
const BRUSH = { quiet: 5000 }, WAIT = 'wait', AGAIN = 'again'; // what a painter or a job answers when it can only wait, or has more to do (js/steady.js)
let bakeNow = false; // the map is needed at once (bakeStep with no end to its time)
// Runs in the worker: e.data { src: the scripts, id: the map }. Sends { y, h, a } a strip, then { t } what the ground is made of.
function brushWork(e) {
  try {
    if (e.data.src) importScripts.apply(null, e.data.src);
    if (e.data.tw) { e.data.tw.forEach(function (k) { const q = k === 'g' ? guardPaint() : towerPaint(+k[0], +k[2]); postMessage({ k: k, q: q }, [q.m.buffer, q.n.buffer]); }); return postMessage({ done: e.data.last }); }
    const M = MAPS[e.data.id], run = function (it) { let r; do r = it.next(); while (!r.done); return r.value; }, t = run(groundTer(M));
    run(GRD.paint(Object.assign(groundOpts(M, t), { g: { createImageData: function (w, h) { return { data: new Uint8ClampedArray(w * h * 4), width: w, height: h }; }, putImageData: function (im, x, y, a, b, w, h) { const q = im.data.slice(0, w * h * 4); postMessage({ y: y, h: h, a: q }, [q.buffer]); } } })));
    postMessage({ t: t }, Object.keys(t).map(function (k) { return t[k] && t[k].buffer; }).filter(Boolean));
  } catch (err) { postMessage({ bad: String(err) }); }
}
function groundTer(M) { return M.id === 'arena' ? arenaTer(M) : mapTer(M); }
function groundOpts(M, t) { return M.id === 'arena' ? pitchOpts(M, t) : landOpts(M, t); }
function groundCanvas(M) { const c = document.createElement('canvas'); c.width = M.W / 2; c.height = M.H / 2; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return { c: c, g: g }; }
// Where the scripts a worker needs are, or null where there can be none.
function brushSrc(L) { if (typeof Worker !== 'function' || !window.URL || !URL.createObjectURL) return null; const src = L.map(function (f) { const s = document.querySelector('script[src*="js/' + f + '.js"]'); return s && s.src; }); return src.every(Boolean) && /^https?:/.test(src[0]) ? src : null; }
function brushStart(M) {
  const src = brushSrc(['maps', 'ground', 'arena', 'brush']); if (!src) return null;
  const B = Object.assign(groundCanvas(M), { t: null, bad: false, at: performance.now(), u: '', w: null });
  try { B.u = URL.createObjectURL(new Blob(['onmessage=' + brushWork.toString()], { type: 'text/javascript' })); B.w = new Worker(B.u); } catch (e) { brushStop(B); return null; }
  B.w.onerror = function () { B.bad = true; brushStop(B); masonMore(); };
  B.w.onmessage = function (e) { const d = e.data; B.at = performance.now(); if (d.bad) { B.bad = true; brushStop(B); masonMore(); } else if (d.t) { B.t = d.t; brushStop(B); masonMore(); } else B.g.putImageData(new ImageData(d.a, B.c.width, d.h), 0, d.y); };
  B.w.postMessage({ src: src, id: M.id }); return B;
}
function brushStop(B) { if (!B) return; if (B.w) B.w.terminate(); if (B.u) URL.revokeObjectURL(B.u); B.w = null; B.u = ''; }
// ----- the mason: the towers' and the guardians' pictures, on a thread of their own (v146) -----
// Each is a tenth of a second's work on a phone, and a map has some twenty: its kinds of tower at each stage of damage, and
// their ruins. The whole ones, which the first picture needs, come first; the rest wait until the ground is painted, so as not to slow it. What it sends is laid by where the page's own painting would leave it (js/towers.js
// TWG, js/guard.js GDP), so whoever wants one before it is in simply paints it, as before. A picture is named 'kind:stage', the guardian 'g'.
let MSN = null;
function masonList(M) {
  const lv = {}, L = []; [0, 1].forEach(function (t) { M.structDefs[t].forEach(function (d) { lv[towerLv(d)] = 1; }); });
  for (let g = 0; g < 5; g++) { Object.keys(lv).forEach(function (l) { const k = l + ':' + g; if (!TWG[k] && !(TWK['0:' + k] && TWK['1:' + k])) L.push(k); }); if (!g && !GDP && !TWK.g1 && M.decor.some(function (d) { return d.dec === 'tot'; })) L.push('g'); }
  return L;
}
function masonStart(M) {
  const L = masonList(M); if (!L.length || MSN && L.every(function (k) { return MSN.left.has(k); })) return; brushStop(MSN); MSN = null; const src = brushSrc(['maps', 'ground', 'arena', 'towers', 'guard', 'brush']); if (!src) return; const B = { w: null, u: '', at: performance.now(), left: new Set(L), more: [] }, end = function () { brushStop(B); if (MSN === B) MSN = null; };
  try { B.u = URL.createObjectURL(new Blob(['onmessage=' + brushWork.toString()], { type: 'text/javascript' })); B.w = new Worker(B.u); } catch (e) { end(); return; }
  B.w.onerror = end; B.w.onmessage = function (e) { const d = e.data, k = d.k; B.at = performance.now(); if (d.bad || d.done) { end(); return; } B.left.delete(k); if (k === 'g') { if (!GDP && !TWK.g1) { GDP = d.q; GDJ = null; } } else if (!TWG[k] && !(TWK['0:' + k] && TWK['1:' + k])) { TWG[k] = d.q; delete TWJ[k]; } };
  const now = L.filter(function (k) { return k === 'g' || k[2] === '0'; }); B.more = L.filter(function (k) { return now.indexOf(k) < 0; });
  B.w.postMessage({ src: src, tw: now, last: !B.more.length }); MSN = B; if (!BAKE || !BAKE.br || !BAKE.br.w) masonMore();
}
function masonMore() { const B = MSN; if (!B || !B.more.length) return; B.at = performance.now(); B.w.postMessage({ tw: B.more, last: true }); B.more = []; }
// Is picture k on its way? Not once the mason has gone quiet: then the page paints it.
function masonHas(k) { if (!MSN || !MSN.left.has(k)) return false; if (MSN.more.indexOf(k) >= 0 || performance.now() - MSN.at < BRUSH.quiet / 2) return true; brushStop(MSN); MSN = null; return false; }
// The painted ground of map M: { c: its canvas, g: that to paint on, t: what it is made of }. B: its worker, or null.
function* layGround(M, B) {
  while (B && !B.t && !B.bad) { if (bakeNow || performance.now() - B.at > BRUSH.quiet) { B.bad = true; brushStop(B); masonMore(); break; } yield WAIT; }
  if (B && B.t) return { c: B.c, g: B.g, t: B.t };
  const t = yield* groundTer(M), q = groundCanvas(M); yield; yield* GRD.paint(Object.assign(groundOpts(M, t), { g: q.g })); return { c: q.c, g: q.g, t: t };
}
if (typeof module !== 'undefined') module.exports = { brushWork: brushWork };
