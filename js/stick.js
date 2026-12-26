'use strict';
// ===== The thumbstick (v145) =====
// A real thing to push, in the game's own pixels: a metal rim set in the ground with a shallow well, an arrow cut at each
// side, and a stick with a dished cap that leans the way you push it. The rim and the well light up toward your thumb and
// the arrow there turns gold, brightest at a full push. (Until v145: two smooth translucent circles.) It is painted only when
// what it shows changes: 16 ways, two strengths.
const SKL = { px: 2, cap: ['#1b2444', '#34416e', '#57679c', '#8797c8', '#bccaf0', '#eef4ff'], rim: ['#1d2647', '#39466f', '#5d6b98', '#93a2cc', '#d3def8'], lit: ['#2f74c8', '#6fb4ff', '#c8e6ff'], gold: '#ffd23f', arrow: 'rgba(222,234,255,.5)' };
let skKey = '', skAt = [0, 0];
// Which of the 16 ways and how hard: [way or -1, 0 to 2].
function skWay(x, y) { const d = Math.hypot(x, y); return d < 0.12 ? [-1, 0] : [(Math.round(Math.atan2(y, x) / (Math.PI / 8)) + 16) % 16, d > 0.85 ? 2 : 1]; }
// The well and its rim, N pixels across.
function skBase(g, N, way, f) {
  const c = (N - 1) / 2, R = N / 2 - 1, a0 = way * Math.PI / 8, box = function (x, y, col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); }; g.clearRect(0, 0, N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = x - c, dy = y - c, d = Math.hypot(dx, dy); if (d > R + 0.4) continue; let q = 0; if (f) { let e = Math.abs(Math.atan2(dy, dx) - a0) % (2 * Math.PI); if (e > Math.PI) e = 2 * Math.PI - e; q = e < 0.86 ? 2 : e < 1.25 ? 1 : 0; }
    if (d > R - 0.7) box(x, y, '#0a0f20'); // the dark edge
    else if (d > R - 2.7) { const l = (-dx * 0.5 - dy) / d; box(x, y, q === 2 && f === 2 ? SKL.lit[2] : q ? SKL.lit[q === 2 ? 1 : 0] : SKL.rim[l > 0.75 ? 4 : l > 0.2 ? 3 : l > -0.5 ? 2 : 1]); } // the rim, lit from above
    else if (d > R - 3.7) box(x, y, 'rgba(8,12,28,.85)');
    else { const r = d / R, sh = dy < 0 && d > R - 6 ? 0.2 : 0; box(x, y, 'rgba(14,20,46,' + (0.42 + sh) + ')'); if (q && r > 0.5 && ((x + y) & 1 || (q === 2 && r > 0.66))) box(x, y, q === 2 && f === 2 ? 'rgba(120,190,255,.42)' : 'rgba(96,160,240,.26)'); else if (Math.abs(d - R * 0.56) < 0.5 && (x + y) & 1) box(x, y, 'rgba(210,224,255,.2)'); }
  }
  [[1, 0, 0], [0, 1, 4], [-1, 0, 8], [0, -1, 12]].forEach(function (A) { // the arrows
    const e = way < 0 ? 9 : Math.min((A[2] - way + 16) % 16, (way - A[2] + 16) % 16), on = f && e <= 2, rr = R - 6 + (on ? 1 : 0);
    for (let i = 0; i < 4; i++) for (let j = -i; j <= i; j++) { const u = rr - i, X = Math.round(c + A[0] * u - A[1] * j), Y = Math.round(c + A[1] * u + A[0] * j); box(X, Y + 1, 'rgba(8,12,28,.7)'); }
    for (let i = 0; i < 4; i++) for (let j = -i; j <= i; j++) { const u = rr - i; box(Math.round(c + A[0] * u - A[1] * j), Math.round(c + A[1] * u + A[0] * j), on ? SKL.gold : SKL.arrow); } });
}
// The stick itself, M pixels across: its foot, the cap over it leaning (lx, ly) pixels, pressed or not.
function skKnob(g, M, lx, ly, on) {
  const c = (M - 1) / 2, R = M / 2 - 4, K = SKL.cap; g.clearRect(0, 0, M, M);
  const disc = function (X, Y, r, f) { for (let y = Math.floor(Y - r); y <= Y + r + 1; y++) for (let x = Math.floor(X - r); x <= X + r + 1; x++) { const d = Math.hypot(x - X, y - Y); if (d <= r + 0.3) { const q = f(x - X, y - Y, d); if (q) { g.fillStyle = q; g.fillRect(x, y, 1, 1); } } } };
  disc(c, c + 3, R + 0.5, function () { return 'rgba(5,8,20,.45)'; }); // its shadow in the well
  disc(c, c + 1, R - 1, function () { return '#0a0f20'; }); disc(c, c + 1, R - 2, function (x, y) { return y > 2 ? K[0] : K[1]; }); // the neck
  const X = c + lx, Y = c - (on ? 0 : 1) + ly;
  disc(X, Y + 1.5, R, function () { return '#0a0f20'; }); disc(X, Y, R, function () { return '#0a0f20'; });
  disc(X, Y + 1.5, R - 1, function () { return K[1]; }); // the cap's side
  disc(X, Y, R - 1, function (x, y, d) { const l = (-x * 0.6 - y) / Math.max(1, d); if (d > R - 3) return K[l > 0.6 ? 5 : l > 0 ? 4 : l > -0.6 ? 3 : 2]; if (d > R - 4) return K[l > 0 ? 2 : 3]; if (d < 2.3) return on ? SKL.gold : K[4]; const v = (-x * 0.45 - y) / R; return K[v > 0.26 ? 2 : v > -0.3 ? 3 : 4]; }); // a lip that catches the light, and a dish that has it on the far side
  g.fillStyle = '#fff'; g.fillRect(Math.round(X - R * 0.5), Math.round(Y - R * 0.62), 2, 1); g.fillRect(Math.round(X - R * 0.62), Math.round(Y - R * 0.5), 1, 2);
}
// x, y: the push, -1 to 1 each way.
function stickPaint(x, y, on, again) {
  const s = $('stick'), k = $('knob'), w = s.clientWidth, kw = k.clientWidth; if (!w || !kw) return; const A = skWay(x, y), lx = Math.round(x * 2), ly = Math.round(y * 2), key = [w, kw, A, lx, ly, on].join(); if (key === skKey && !again) return; skKey = key;
  const N = Math.round(w / SKL.px), M = Math.round(kw / SKL.px); if (s.firstElementChild.width !== N) s.firstElementChild.width = s.firstElementChild.height = N; if (k.width !== M) k.width = k.height = M;
  skBase(s.firstElementChild.getContext('2d'), N, A[0], A[1]); skKnob(k.getContext('2d'), M, lx, ly, on);
}
if (typeof module !== 'undefined') module.exports = { SKL: SKL, skWay: skWay };
