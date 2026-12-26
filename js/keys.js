'use strict';
// ===== The battle buttons (v146) =====
// Each is a key you could press: a metal rim round a dished face with the move's picture set in it, standing on a side that
// shows until a finger pushes it down. It is drawn in whole pixels, like the thumbstick beside it (js/stick.js). The rim
// says how it stands: lit in the move's colour when ready, dark metal while it recharges and lit again bit by bit, clockwise
// from the top; a flash and a ring as it comes back; gold for the Ultimate; an empty socket before a move is learned. A key
// also dips when the keyboard, a controller or an automatic attack uses its move. (Until v146: see-through web circles with
// a soft glow.) The names and the seconds are the page's own text, over the picture. Each is painted only when what it
// shows changes.
const KY = { ids: ['m0', 'm1', 'm2', 'basic', 'smb', 'rec', 'itb', 'lh', 'tw'], side: 3, m: 5, by: [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5],
  steel: ['#1d2647', '#3a476f', '#6675a2', '#9dabd2', '#dfe8fb'], off: ['#121831', '#212a49', '#323d63', '#48547c', '#6b79a2'], edge: '#0a0f20', gold: '#ffd23f' };
// The five tones of a rim in colour c, darkest first.
const kyRampC = Object.create(null);
// Colours are signed whole numbers (v162): the same bits, and small enough that a browser keeps them where they are; as
// unsigned ones each was an object of its own, some 2,000 to a button.
function kyRamp(c) { return kyRampC[c] || (kyRampC[c] = [-0.72, -0.42, -0.06, 0.36, 0.8].map(function (k) { return kyMix(kyInt(c), k < 0 ? 0xff140804 : 0xffffffff, Math.abs(k)); })); }
function kyInt(h) { const n = parseInt(h.slice(1), 16); return (0xff000000 | (n & 255) << 16 | (n & 0xff00) | n >> 16) | 0; }
const KYS = KY.steel.map(kyInt), KYO = KY.off.map(kyInt), KYE = kyInt(KY.edge);
function kyMul(c, k) { return k === 1 ? c : (0xff000000 | Math.min(255, (c >> 16 & 255) * k) << 16 | Math.min(255, (c >> 8 & 255) * k) << 8 | Math.min(255, (c & 255) * k)) | 0; }
function kyMix(a, b, k) { const p = a >> 16 & 255, q = a >> 8 & 255, r = a & 255; return (0xff000000 | Math.round(p + ((b >> 16 & 255) - p) * k) << 16 | Math.round(q + ((b >> 8 & 255) - q) * k) << 8 | Math.round(r + ((b & 255) - r) * k)) | 0; }
function kyGrey(c, k) { const r = c & 255, g = c >> 8 & 255, b = c >> 16 & 255, l = r * 0.3 + g * 0.59 + b * 0.11; return (0xff000000 | Math.round(b + (l - b) * k) << 16 | Math.round(g + (l - g) * k) << 8 | Math.round(r + (l - r) * k)) | 0; }
const kyFaceC = Object.create(null); function kyFace(h, c) { return kyFaceC[h] || (kyFaceC[h] = [0.62, 0.72, 0.82].map(function (k) { return kyMix(c, 0xff180c08, k); })); } // a face's three tones
// How many screen pixels an art pixel of a key takes, for one D CSS pixels wide on a screen of density dpr: so that its face
// comes out as near as can be to the pictures' own size (40 pixels, or 16 on a small one), and never a fraction.
function kyScale(D, dpr, small) { return Math.max(1, Math.round(D * dpr / (small ? 34 : 46))); }
// The parts of a key N pixels wide: for each pixel of its disc what it is (0 nothing, 1 the edge, 2 to 4 the rim's rings, 5 the
// groove, 6 the face, 7 and 8 the shadow under the rim, 9 the glass's glint), the rim's tone there, and how far round it lies, from 0
// at the top clockwise to 1. half: the disc's half height in each column.
const kyShapes = {};
function kyShape(N) {
  if (kyShapes[N]) return kyShapes[N]; const c = (N - 1) / 2, R = N / 2, T = N >= 34 ? 3 : 2, P = new Uint8Array(N * N), L = new Uint8Array(N * N), A = new Float32Array(N * N), half = new Int16Array(N), Q = new Float32Array(N * N), F = new Uint8Array(N * N); // (Q: how far out the pixel is; F: which of the face's three tones it takes)
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = x - c, dy = y - c, d = hyp(dx, dy), i = y * N + x; if (d > R) continue; Q[i] = d; const fd = hyp(dx, y - c * 0.86) / N + KY.by[(y & 3) * 4 + (x & 3)] / 16 * 0.14; F[i] = fd < 0.24 ? 0 : fd < 0.4 ? 1 : 2; half[x] = Math.max(half[x], Math.floor(Math.abs(dy) + 0.5)); let a = Math.atan2(dx, -dy) / 6.28318; if (a < 0) a++; A[i] = a;
    const l = (-dx * 0.42 - dy * 0.92) / Math.max(1, d), e = R - d; // e: how far in from the edge; l: how much it faces the light, up and to the left
    if (e < 1) P[i] = 1; else if (e < 1 + T) { const r = e < 2 ? 2 : e < T ? 3 : 4; P[i] = r; L[i] = r === 2 ? (l > 0.62 ? 4 : l > 0.05 ? 3 : l > -0.6 ? 2 : 1) : r === 3 ? (l > 0.4 ? 3 : 2) : l > 0.35 ? 1 : l > -0.45 ? 2 : 3; }
    else if (e < 2 + T) P[i] = 5; else P[i] = e < 3.2 + T && l > 0.1 ? 7 : e < 4.4 + T && l > 0.35 ? 8 : e > 3.6 + T && e < 4.8 + T && a > 0.83 && a < 0.93 ? 9 : 6;
  }
  return (kyShapes[N] = { P: P, L: L, A: A, half: half, T: T, Q: Q, F: F });
}
// The page's small pictures (the house, the ball, an item) as pixels: a square of the drawing is on or off, never in between.
function kySvg(svg) {
  const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d'); svg.querySelectorAll('path').forEach(function (p) { const d = new Path2D(p.getAttribute('d')); g.fillStyle = p.getAttribute('fill'); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (g.isPointInPath(d, x + 0.5, y + 0.5)) g.fillRect(x, y, 1, 1); }); return c;
}
const kyB = {}; let kyFit = '';
// Measure the buttons again (a new match, a new size, bigger buttons): each key's canvas lies on the screen's own pixels.
function kyLay() {
  const dpr = window.devicePixelRatio || 1;
  KY.ids.forEach(function (id, i) {
    const b = $(id); let q = kyB[id]; if (!q) q = kyB[id] = { el: b, c: null, y: 0, t: 0, q: [], f: 0, key: '', was: 0, ic: null, iw: 0, ik: '' };
    if (!q.c || q.c.parentNode !== b) { q.c = document.createElement('canvas'); q.c.className = 'ky'; q.c.setAttribute('aria-hidden', 'true'); b.insertBefore(q.c, b.firstChild); }
    const D = b.offsetWidth; q.w = D; q.key = q.ik = ''; q.sy = -9; if (!D) return; q.k = kyScale(D, dpr, i > 3); q.N = Math.floor(D * dpr / q.k); q.px = q.k / dpr; q.W = q.N + KY.m * 2; q.H = q.W + KY.side; q.c.width = q.W; q.c.height = q.H;
    const r = b.getBoundingClientRect(), s = q.px, on = function (at, len, n) { return (Math.round((at + (len - n * s) / 2) * dpr) / dpr - at).toFixed(3) + 'px'; }; q.c.style.width = q.W * s + 'px'; q.c.style.height = q.H * s + 'px'; q.c.style.left = on(r.left, r.width, q.W); q.c.style.top = on(r.top, r.height, q.W);
    q.g = q.c.getContext('2d'); q.im = q.g.createImageData(q.W, q.H); q.d = new Int32Array(q.im.data.buffer);
  });
}
// What button id shows now. n: how much of the rim is lit (0 to 1), c: its colour, or null for steel.
function kyLook(id, H) {
  const o = { c: null, n: 1, face: '#26325c', off: false, lock: false, ult: false, hot: false };
  if (id === 'm0' || id === 'm1') { const s = +id[1], mv = H.mv[s]; if (!mv) { o.lock = true; return o; } o.c = o.face = TCOL[mv.t]; const cd = H.cds[s]; o.n = cd > 0 ? 1 - Math.min(1, cd / Math.max(1, Math.round(mv.q.cd * (mv.plus ? 0.85 : 1)))) : 1; }
  else if (id === 'm2') { if (!H.ultOn) { o.lock = true; return o; } o.c = KY.gold; o.face = TCOL[H.ultMv.t]; o.n = Math.min(1, H.ult / 100); o.ult = o.n >= 1; }
  else if (id === 'basic') { o.face = TCOL[H.ty[0]]; o.hot = H.basicN % 3 === 2; if (o.hot) o.c = o.face; }
  else if (id === 'itb') { o.n = H.biCd > 0 ? 1 - Math.min(1, H.biCd / (BITEMS[H.bi].cd * 60)) : 1; if (o.n < 1) o.c = '#9fe0ff'; }
  else if (id === 'smb') { o.n = H.smiteCd > 0 && H.pet ? 1 - Math.min(1, H.smiteCd / (SMITE.cd * PET.cd[petStage(H)])) : 1; o.hot = /\bfin\b/.test(kyB[id].el.className); if (o.n < 1 || o.hot) o.c = '#c8ff7a'; }
  else if (id === 'rec') { if (H.recall) { o.c = '#8fd0ff'; o.n = Math.min(1, H.recall.t / 180); } }
  else o.off = /\boff\b/.test(kyB[id].el.className);
  return o;
}
// The picture on a key: the move's own effect (js/icons.js), or the button's small drawing.
function kyIcon(q) {
  const b = q.el, m = b.querySelector('.mico'), k = m ? (b.classList.contains('ic') ? m.ico + m.width : '') : 's'; if (k === q.ik) return; q.ik = k; q.key = ''; q.ic = null; const c = m ? (k ? m : null) : b.querySelector('svg') && kySvg(b.querySelector('svg')); if (c && c.width) { q.ic = new Int32Array(c.getContext('2d').getImageData(0, 0, c.width, c.height).data.buffer); q.iw = c.width; }
}
// Once a frame, before the picture reaches the screen.
function kyTick(H) {
  const fit = vw + 'x' + vh + st.big + st.left + (window.devicePixelRatio || 1); if (fit !== kyFit) { kyLay(); kyFit = fit; }
  const still = st.calm || kyStill.matches;
  for (let i = 0; i < KY.ids.length; i++) {
    const id = KY.ids[i], q = kyB[id]; if (!q.w) continue; const cl = q.el.className, o = kyLook(id, H), down = /\b(dn|aim|cancel)\b/.test(cl), lit = /\blit\b/.test(cl), here = /\bhere\b/.test(cl) ? 1 + (Math.floor(S.t / 14) & 1) : 0, t = down || o.lock ? KY.side : lit ? KY.side - 1 : 0, used = id === 'basic' ? H.basicN : o.n; kyIcon(q);
    if (t !== q.t) { q.q = t > q.t ? [t - 1, t] : still ? [t] : [1, -1, -1, 0].map(function (v) { return v + t; }); q.t = t; if (q.lock && !o.lock) q.f = 12; }
    else if (down && !still && id === 'basic' && used !== q.was && !q.q.length) q.q = [2, 1, 2, 3]; // held down, it kicks with every attack
    else if (!t && !still && (id === 'basic' ? used !== q.was : used < q.was - 0.3 && id !== 'rec') && !q.q.length && S.t > 5) q.q = [2, 3, 3, 2, 1, 0]; // used some other way than by a finger
    if (used >= 1 && q.was < 1 && id !== 'basic' && id !== 'rec' && !o.lock && S.t > 5) q.f = 12; q.was = used; q.lock = o.lock; if (q.q.length) q.y = q.q.shift(); if (q.f > 0) q.f--; if (still && q.f) q.f = 0;
    const run = o.ult && !still ? Math.floor(S.t / 2) % 60 : -1, key = [o.c, Math.round(o.n * 120), o.face, o.off, o.lock, o.hot, q.y, q.f, run, H.dead, /\baim\b/.test(cl), /\bcancel\b/.test(cl), lit, here].join(); if (key === q.key) continue;
    if (q.y !== q.sy) { q.sy = q.y; q.el.style.setProperty('--ky', (q.y * q.px).toFixed(2) + 'px'); } q.key = key; kyPaint(q, o, { run: run, aim: /\baim\b/.test(cl), no: /\bcancel\b/.test(cl), lit: lit, dead: H.dead, here: here, go: id === 'rec' });
  }
}
const kyStill = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion:reduce)') : { matches: false };
function kyPaint(q, o, u) {
  const N = q.N, W = q.W, D = q.d, S0 = kyShape(N), P = S0.P, L = S0.L, A = S0.A, m = KY.m, c = (N - 1) / 2, y = q.y, col = u.no ? '#ff5a5a' : u.aim ? '#9fe0ff' : u.lit ? KY.gold : o.c, on = o.lock ? KYO : col ? kyRamp(col) : KYS, off = KYO, full = o.n >= 1, fl = q.f, I = q.ic, iw = q.iw, small = iw === 16, io = Math.floor((N - iw * (small && N >= 42 ? 2 : 1)) / 2), fc = kyInt(o.face), FC = kyFace(o.face, fc), big = small && N >= 42 ? 2 : 1, low = big > 1 && q.el.querySelector('.key') && q.el.querySelector('.key').offsetWidth ? 3 : 0, dim = u.dead ? 0.5 : 1; D.fill(0);
  // the ground's shadow, and the key's side: under each column of the cap down to where it stands
  const sd = kyMul(on[1], 0.8), sl = on[2], sk = on[0];
  for (let x = 0; x < N; x++) { const h = S0.half[x], a = Math.round(m + c + y + h), b = Math.round(m + c + KY.side + h); for (let j = a; j <= b; j++) D[j * W + x + m] = j === b ? KYE : x < N * 0.16 || x > N * 0.84 ? sk : x > N * 0.3 && x < N * 0.42 ? sl : sd; for (let j = 1; j < 3; j++) { const k = (b + j) * W + x + m; if (k < D.length && (j < 2 || Math.abs(x - c) < N * 0.36)) D[k] = j < 2 ? 0x73100806 : 0x40100806; } }
  for (let Y = 0; Y < N; Y++) for (let X = 0; X < N; X++) {
    const i = Y * N + X, p = P[i]; if (!p) continue; const at = (Y + m + y) * W + X + m, a = A[i], lit = full || a < o.n; let v;
    if (p === 1) v = KYE; else if (p < 5) { v = (lit ? on : off)[L[i]]; if (fl > 6) v = kyMix(v, 0xffffffff, (fl - 5) / 7); else if (u.run >= 0) { let e = Math.abs(a - u.run / 60); if (e > 0.5) e = 1 - e; if (e < 0.05) v = on[4]; if (e < 0.022) v = 0xffffffff; } if (dim < 1) v = kyMul(kyGrey(v, 0.6), 0.7); }
    else if (p === 5) v = on[0] === KYO[0] ? KYE : kyMul(on[0], 0.6);
    else { // the face
      const bx = KY.by[(Y & 3) * 4 + (X & 3)] / 16; let k = 1; const ix = Math.floor((X - io) / big), iy = Math.floor((Y - io - low) / big); v = FC[S0.F[i]]; if (I) { if (ix >= 0 && iy >= 0 && ix < iw && iy < iw && (small || S0.Q[i] + bx * 5 < iw / 2 + 1.5)) { const s = I[iy * iw + ix]; if (s >>> 24 > 200) v = s; else if (s >>> 24 > 20) v = kyMix(v, s, (s >>> 24) / 255); } if (!small) { const g = Math.floor(Math.max(0, Math.min(1, (Y / N - 0.5) / 0.34)) * 4 + bx * 0.9) / 4; k *= 1 - 0.76 * Math.min(1, g); } } // darker toward the name under the picture
      if (!full && small && !u.go) { v = kyGrey(v, 0.6); k *= lit ? 0.42 : 0.26; } else if (!full && !lit) { v = kyGrey(v, 0.55); k *= 0.42; } else if (!full) k *= 0.8; if (o.off) { v = kyGrey(v, 0.7); k *= 0.7; } if (o.lock) k *= 0.55; if (dim < 1) { v = kyGrey(v, 0.6); k *= 0.6; }
      if (!full && !small && a > o.n && (a - o.n) * 6.283 * S0.Q[i] < 1.1) { v = on[3]; k = 1; } // the hand that sweeps round
      if (u.no) v = kyMix(v, 0xff3c3cff, 0.45); if (p === 7) k *= 0.5; else if (p === 8) k *= 0.74; if (fl > 6) k *= 1 + (fl - 6) * 0.12; else if (y >= KY.side && !o.lock) k *= 1.16; v = kyMul(v, k); if (p === 9 && !o.lock) v = kyMix(v, 0xffffffff, full ? 0.42 : 0.2);
    }
    D[at] = v;
  }
  // coming back: a ring of light leaves the rim. The attack that hits harder, Smite that would finish and the key a tip speaks of keep one
  const rg = fl > 0 && fl < 11 ? (11 - fl) / 10 * (m - 0.5) : u.here ? u.here + 1 : o.hot && full ? 1 : 0;
  if (rg) { const R = N / 2 + rg, hot = !fl, t = (hot && u.here ? kyInt(KY.gold) : hot || fl > 5 ? on[4] : on[3]) & 0xffffff; for (let Y = 0; Y < q.H; Y++) for (let X = 0; X < W; X++) { const dx = X - m - c, dy = Y - m - c - y, d = Math.sqrt(dx * dx + dy * dy); if (Math.abs(d - R) < (u.here ? 1 : 0.5) && (hot || fl > 4 || (X + Y) & 1)) D[Y * W + X] = (t | (hot ? 0xff : Math.min(255, 60 + fl * 22)) << 24) | 0; } }
  q.g.putImageData(q.im, 0, 0);
}
if (typeof module !== 'undefined') module.exports = { KY: KY, kyScale: kyScale, kyShape: kyShape };
