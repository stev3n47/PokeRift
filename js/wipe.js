'use strict';
// ===== From one screen to the next (v140) =====
// Leaving the results used to swap the whole screen for the menu between two frames, and the results used to appear over
// the last blow just as suddenly. Now a cloth of pixel diamonds closes over the old screen, corner to corner, the screens
// change under it, and it opens on the new one. The slow part of the change (the menu's stage and list, a page of
// results) happens while everything is covered, so nobody sees it hitch.
//   wipeTo(change, color)   color: the cloth's, the page's own dark blue if none
// With Fewer effects the change is made at once, as it always was. If the browser stops drawing (another tab), a timer
// makes the change anyway: a screen can never stay covered.
const WIPE = { on: false, CLOSE: 210, OPEN: 270, PX: 4, D: 10 }; // times in ms, CSS pixels to one of its pixels, pixels to a diamond
// When each pixel of a w x h cloth is covered, 0 to 255: the diamonds grow from their middles, those at the top left first.
function wipeMap(w, h, D) {
  const o = new Uint8Array(w * h), far = w + h * 0.6;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const row = Math.floor(y / (D / 2)), lit = function (r, sh) { const cy = r * (D / 2) + D / 4, c = Math.floor((x - sh) / D), cx = c * D + sh + D / 2; return [Math.abs(x + 0.5 - cx) + Math.abs(y + 0.5 - cy), cx, cy]; };
    let b = [1e9, 0, 0]; for (let r = row - 1; r <= row + 1; r++) { const q = lit(r, (r & 1) * D / 2); if (q[0] < b[0]) b = q; } // the diamond whose middle is nearest: every other row half a one along
    o[y * w + x] = Math.max(0, Math.min(255, Math.round((b[1] + b[2] * 0.6) / far * 165 + Math.floor(b[0]) / (D * 0.5) * 90))); }
  return o;
}
function wipeTo(change, color) {
  if (WIPE.on || (typeof st !== 'undefined' && st.calm) || document.hidden) { change(); return false; } // (one already under way covers this change too)
  const c = document.createElement('canvas'), W = c.width = Math.max(1, Math.ceil(innerWidth / WIPE.PX)), H = c.height = Math.max(1, Math.ceil(innerHeight / WIPE.PX)), g = c.getContext('2d'), M = wipeMap(W, H, WIPE.D), I = g.createImageData(W, H), P = new Uint32Array(I.data.buffer);
  const q = /^#(..)(..)(..)$/.exec(color || '#0c1020'), base = ((255 << 24) | (parseInt(q[3], 16) << 16) | (parseInt(q[2], 16) << 8) | parseInt(q[1], 16)) >>> 0, mix = function (a, k) { return Math.round((a & 255) + (k - (a & 255)) * 0.42); }, edge = ((255 << 24) | (mix(base >> 16, 255) << 16) | (mix(base >> 8, 176) << 8) | mix(base, 110)) >>> 0; // each diamond has a lighter rim
  c.id = 'wipe'; c.setAttribute('aria-hidden', 'true'); c.style.width = W * WIPE.PX + 'px'; c.style.height = H * WIPE.PX + 'px'; document.body.appendChild(c); WIPE.on = true;
  let t0 = 0, done = false, end = false; const now = function () { return performance.now(); };
  const finish = function () { if (end) return; end = true; clearTimeout(guard); c.remove(); WIPE.on = false; }, swap = function () { if (done) return; done = true; try { change(); } finally { t0 = 0; } };
  const guard = setTimeout(function () { swap(); finish(); }, WIPE.CLOSE + WIPE.OPEN + 1600);
  const paint = function (from, to) { for (let i = 0; i < P.length; i++) { const m = M[i]; P[i] = m >= from && m < to ? (from && m < from + 19) || (to < 256 && m >= to - 19) ? edge : base : 0; } g.putImageData(I, 0, 0); };
  let wait = 0; const step = function () { if (end) return; const n = now(); if (!t0) t0 = n; const k = (n - t0) / (done ? WIPE.OPEN : WIPE.CLOSE);
    if (!done) { if (k < 1) paint(0, Math.max(1, Math.round(k * k * (3 - 2 * k) * 256))); else { paint(0, 257); if (wait++ > 0) { swap(); wait = -2; } } } // covered for a frame before the change, and two after it
    else if (wait < 0) { wait++; t0 = 0; } else if (k < 1) paint(Math.round((1 - (1 - k) * (1 - k)) * 256), 300); else { finish(); return; }
    requestAnimationFrame(step); };
  requestAnimationFrame(step); return true;
}
if (typeof module !== 'undefined') module.exports = { wipeMap: wipeMap, WIPE: WIPE };
