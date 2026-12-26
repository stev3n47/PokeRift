'use strict';
// ===== Big letters, and how a match ends (v145) =====
// Letters cut like stone: the pixel font at twice its size with its corners rounded off, a lit upper lip, two tones of face,
// and a side three pixels deep under them. They say READY, a wave, an Ace, the last ten seconds, and who won.
//
// The end has a scene of its own over the battle: the light goes down, a ribbon in the winner's colours unrolls across it,
// and the letters drop on to it one after another, each with a knock and a puff of dust. Then a glint runs over them. For a
// victory there is a crown, turning rays and confetti; for a defeat the ribbon is frayed and ash comes down. It is painted
// on a canvas of its own as coarse as its pixels (some 200 across on a phone), so it costs little. (Until v145: the word, flat
// in one colour, in the middle of the grass.)
const FNL = { gap: 1, deep: 3, step: 4, fall: 8, rib: 24, bay: [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5] };
const FNK = { // what each ending wears: the letters' tones (side to lip), the ribbon's, its trim, the night over the scene, the rays
  win: { L: ['#7a3208', '#d98a16', '#ffc52e', '#ffe680', '#fffbe0'], R: ['#122a63', '#1d4c9a', '#2f74c8', '#5aa2ee'], T: ['#a8620f', '#ffd23f'], dark: 'rgba(8,12,44,.5)', ray: [255, 214, 96] },
  lose: { L: ['#4a1220', '#a8323a', '#e0605a', '#f79a88', '#ffdccc'], R: ['#1c1524', '#33273a', '#4a3a50', '#6a566c'], T: ['#3a2a34', '#8a7480'], dark: 'rgba(16,6,20,.62)', ray: null },
  draw: { L: ['#2a3350', '#8b9ac0', '#c3cee8', '#e8eefc', '#ffffff'], R: ['#1a2440', '#2c3a60', '#435583', '#6a7fb0'], T: ['#4a5674', '#c3cee8'], dark: 'rgba(8,12,34,.52)', ray: [170, 196, 255] }
};
const FNCROWN = ['o....o....o', 'yo..oyo..oy', 'yyo.oyo.oyy', 'yyyoyyyoyyy', 'YyyyYyyyYyy', 'YYrYYbYYrYY', 'dYYYYYYYYYd', 'odddddddddo', '.ooooooooo.'];
let blkC = new Map(), fnl = null;
// Twice the size, corners rounded where two edges meet (scale2x). M: rows of 0 and 1.
function twice(M) {
  const h = M.length, w = M[0].length, at = function (x, y) { return x < 0 || y < 0 || x >= w || y >= h ? 0 : M[y][x]; }, O = []; for (let y = 0; y < h; y++) { const a = [], b = []; for (let x = 0; x < w; x++) { const p = at(x, y), A = at(x, y - 1), B = at(x + 1, y), C = at(x - 1, y), D = at(x, y + 1); a.push(C === A && C !== D && A !== B ? A : p, A === B && A !== C && B !== D ? B : p); b.push(D === C && D !== B && C !== A ? C : p, B === D && B !== A && D !== C ? D : p); } O.push(a, b); } return O;
}
// The shape of a letter as rows of 0 and 1, seven high: the display font's, or before it has loaded the small built-in one.
function glyph(ch) {
  let ok = false; try { ok = document.fonts.check('8px "Press Start 2P"'); } catch (e) { }
  if (ok) { const c = document.createElement('canvas'); c.width = c.height = 8; const g = c.getContext('2d', { willReadFrequently: true }); g.font = '8px "Press Start 2P"'; g.textBaseline = 'alphabetic'; g.fillText(ch, 0, 8); const D = g.getImageData(0, 0, 8, 8).data, M = []; let l = 8, r = -1; for (let y = 0; y < 8; y++) { M.push([]); for (let x = 0; x < 8; x++) { const v = D[(y * 8 + x) * 4 + 3] > 120 ? 1 : 0; M[y].push(v); if (v) { l = Math.min(l, x); r = Math.max(r, x); } } } if (r >= l) { const q = M.map(function (row) { return row.slice(l, r + 1); }); return q[0].some(Boolean) ? q.slice(0, 7) : q.slice(1); } }
  const F = PF[7][ch] || PF[7]['?']; return F.rows.map(function (s) { return Array.from(s).map(function (c) { return c === '#' ? 1 : 0; }); });
}
// One letter, cut: { c: the picture, m: its face alone in white, w: how wide it stands }. K: five tones, its side to its lip.
function block(ch, K) {
  const key = ch + K.join(''); let q = blkC.get(key); if (q) return q; if (blkC.size > 90) blkC.clear();
  const M = twice(glyph(ch)), h = M.length, w = M[0].length, d = FNL.deep, c = document.createElement('canvas'), m = document.createElement('canvas'); c.width = m.width = w + 2; c.height = m.height = h + d + 2; const g = c.getContext('2d'), n = m.getContext('2d'), at = function (x, y) { return x >= 0 && y >= 0 && x < w && y < h && M[y][x]; }, dot = function (x, y, col) { g.fillStyle = col; g.fillRect(x + 1, y + 1, 1, 1); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (M[y][x]) { g.fillStyle = '#0a0f20'; g.fillRect(x, y, 3, d + 3); } // the dark edge round it and its side
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (M[y][x]) for (let k = 1; k <= d; k++) if (!at(x, y + k)) dot(x, y + k, K[0]);
  n.fillStyle = '#fff';
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (M[y][x]) { const v = y / (h - 1); dot(x, y, !at(x, y - 1) ? K[4] : !at(x, y + 1) ? K[1] : v < 0.42 || (v < 0.52 && (x + y) & 1) ? K[3] : v < 0.86 ? K[2] : K[1]); n.fillRect(x + 1, y + 1, 1, 1); }
  q = { c: c, m: m, w: w }; blkC.set(key, q); return q;
}
// A word in one picture, for what is said during a match.
function blockTones(col) { return [mix(col, -0.68), mix(col, -0.24), col, mix(col, 0.42), mix(col, 0.85)]; }
function blockWord(s, col) {
  const K = blockTones(col), L = Array.from(s).map(function (ch) { return ch === ' ' ? null : block(ch, K); }), c = document.createElement('canvas'); let w = 0; L.forEach(function (q) { w += (q ? q.w : 6) + FNL.gap + 1; }); c.width = Math.max(1, w + 1); c.height = 14 + FNL.deep + 2; const g = c.getContext('2d'); let x = 0; L.forEach(function (q) { if (q) g.drawImage(q.c, x, 0); x += (q ? q.w : 6) + FNL.gap + 1; }); return c;
}
// ----- the end -----
// How long until the results take over, in milliseconds.
function finWait(core) { return core ? 3300 : 2500; }
function finSub() { const w = S.over.why, me = S.human.team, win = S.over.win === me; return w === 'core' ? (win ? 'Red ' : 'Your ') + (MAP.river ? 'nexus' : 'core') + ' destroyed' : w === 'mercy' ? 'The red team surrendered' : w === 'surrender' ? 'Your team surrendered' : w === 'waves' ? 'Every wave beaten' : w === 'hill' ? 'The hill is held' : w === 'kos' ? S.score[me] + ' to ' + S.score[1 - me] : w === 'time' ? 'Time up' : ''; }
function finStart(word, kind, delay) {
  let c = $('fin'); if (!c) { c = el('canvas'); c.id = 'fin'; c.setAttribute('aria-hidden', 'true'); $('battle').appendChild(c); } const K = FNK[kind], L = Array.from(word).map(function (ch) { return block(ch, K.L); }), w = L.reduce(function (a, q) { return a + q.w + FNL.gap + 1; }, 0);
  const k = Math.max(2, Math.floor(Math.min(vw * 0.6 / w, vh * 0.2 / 19))); fnl = { K: K, kind: kind, L: L, w: w, k: k, W: Math.ceil(vw / k), H: Math.ceil(vh / k), f: -(delay || 0), at: 0, P: [], sub: finSub(), last: -1, ang: null }; c.width = fnl.W; c.height = fnl.H; c.style.width = fnl.W * k + 'px'; c.style.height = fnl.H * k + 'px'; c.className = kind;
  if (K.ray) { const n = fnl.W * fnl.H, A = fnl.ang = new Float32Array(n), D = fnl.dst = new Float32Array(n), cx = fnl.W / 2, cy = Math.round(fnl.H * 0.38); for (let y = 0, i = 0; y < fnl.H; y++) for (let x = 0; x < fnl.W; x++, i++) { A[i] = Math.atan2(y - cy, x - cx) / Math.PI * 9; D[i] = Math.max(0, 1 - Math.hypot(x - cx, (y - cy) * 1.25) / (fnl.W * 0.56)); } fnl.im = c.getContext('2d').createImageData(fnl.W, fnl.H); }
}
function finStop() { const c = $('fin'); fnl = null; if (c) c.remove(); }
// Where letter i is, f frames in: how far above its place (0: down), or null before it falls.
function finLetter(i, f) { const a = f - 12 - i * FNL.step; if (a < 0) return null; if (a < FNL.fall) { const q = a / FNL.fall; return -Math.round((1 - q * q) * 34); } return a < FNL.fall + 2 ? 2 : a < FNL.fall + 5 ? -1 : 0; }
function finRibbon(g, F, cx, y, half) { // half: how much of it is out
  const R = F.K.R, T = F.K.T, h = FNL.rib, x0 = Math.round(cx - half), x1 = Math.round(cx + half), box = function (x, yy, w, hh, c) { g.fillStyle = c; g.fillRect(x, yy, w, hh); }, tail = Math.min(26, Math.max(0, half - 24));
  [-1, 1].forEach(function (s) { if (tail < 4) return; const e = s < 0 ? x0 : x1; // the ends, folded behind and cut like a swallow's tail
    for (let j = 0; j < h; j++) { const v = Math.abs(j - (h - 1) / 2) / (h / 2), cut = F.kind === 'lose' ? Math.round(gHash(j >> 1, s + 2, 31) * 9) : Math.round((1 - v) * 9), len = tail + 6 - cut, X = s < 0 ? e - len + 8 : e - 8; if (len > 0) { box(X, y + 6 + j, len, 1, j === 0 || j === h - 1 ? '#0a0f20' : j < 3 || j > h - 4 ? T[0] : R[1]); box(s < 0 ? X : X + len - 1, y + 6 + j, 1, 1, '#0a0f20'); } }
    for (let j = 0; j < 6; j++) box(s < 0 ? e : e - 8 + j, y + h + j, 8 - j, 1, R[0]); }); // the fold's shadowed side
  box(x0 - 1, y - 1, x1 - x0 + 2, h + 2, '#0a0f20'); box(x0, y, x1 - x0, h, R[2]); box(x0, y, x1 - x0, 1, R[3]); box(x0, y + h - 6, x1 - x0, 6, R[1]); box(x0, y + 2, x1 - x0, 2, T[1]); box(x0, y + h - 4, x1 - x0, 2, T[1]); box(x0, y + 4, x1 - x0, 1, T[0]); box(x0, y + h - 2, x1 - x0, 1, T[0]);
  for (let x = x0 + 3; x < x1 - 2; x += 6) { box(x, y + 7, 1, 1, R[3]); box(x + 3, y + 10, 1, 1, R[1]); } // its weave
}
function finDraw() {
  const F = fnl; if (!F || !$('fin')) return; const now = performance.now(), dt = F.at ? Math.min(4, (now - F.at) / 16.67) : 1; F.at = now; if (paused) return; F.f += dt; const f = st.calm ? Math.max(F.f, 0) + 90 : F.f; if (F.f <= 0) return;
  const g = $('fin').getContext('2d'), W = F.W, H = F.H, K = F.K, cx = W / 2, cy = Math.round(H * 0.38), y = cy - (FNL.rib >> 1), n = F.L.length, up = Math.min(1, f / 10), wid = Math.min(F.w / 2 + 20, W / 2 - 23);
  g.clearRect(0, 0, W, H); if (F.ang) { const D = F.im.data, rot = st.calm ? 0 : f * 0.035, a = Math.max(0, Math.min(1, (f - 8) / 20)), B = FNL.bay; // rays, turning, in dots
    for (let i = 0, j = 3, yy = 0; yy < H; yy++) for (let x = 0; x < W; x++, i++, j += 4) { const v = F.ang[i] + rot, on = (Math.floor(v) & 1) && F.dst[i] * a * 13 > B[(yy & 3) * 4 + (x & 3)]; D[j] = on ? 104 : 0; if (on) { D[j - 3] = K.ray[0]; D[j - 2] = K.ray[1]; D[j - 1] = K.ray[2]; } } g.putImageData(F.im, 0, 0); g.globalCompositeOperation = 'destination-over'; }
  g.globalAlpha = up; g.fillStyle = K.dark; g.fillRect(0, 0, W, H); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  // confetti, or ash
  if (!st.calm) { const i0 = F.last | 0; if (F.kind === 'win' && f > 14 && i0 < 14) { F.last = 14; for (let i = 0; i < 70; i++) { const s = i % 2 ? 1 : -1; F.P.push({ x: cx + s * (wid + 4), y: y + 12, vx: s * -(0.2 + Math.random() * 2.4) * (Math.random() < 0.35 ? -0.5 : 1), vy: -1.4 - Math.random() * 2.6, g: 0.055, c: ['#ffd23f', '#ffffff', '#5aa2ee', '#ff8ab0', '#7ce0a0'][i % 5], r: Math.random() * 9, o: 1 }); } } else if (F.kind === 'lose' && Math.random() < 0.5 * dt) F.P.push({ x: Math.random() * W, y: -2, vx: 0.12, vy: 0.3 + Math.random() * 0.35, g: 0, c: Math.random() < 0.18 ? '#ff8a5a' : '#8a7a8c', r: Math.random() * 9, o: 0 }); }
  const bit = function (o) { F.P.forEach(function (q) { if (q.o !== o) return; const e = Math.abs(((f * 0.16 + q.r) % 4) - 2); g.fillStyle = q.c; g.fillRect(Math.round(q.x), Math.round(q.y), o === 1 ? (e > 1 ? 2 : 1) : 1, o === 1 ? (e > 1 ? 1 : 2) : 1); }); };
  F.P.forEach(function (q) { q.vy += q.g * dt; if (q.g) { q.vx *= 1 - 0.02 * dt; q.vy = Math.min(q.vy, 0.75); } q.x += (q.vx + (q.g ? 0 : Math.sin(f / 20 + q.r) * 0.1)) * dt; q.y += q.vy * dt; }); F.P = F.P.filter(function (q) { return q.y < H + 3 && !(q.l && (q.l -= dt) <= 0); }); bit(0);
  const e = Math.min(1, f / 13), half = wid * (1 - Math.pow(1 - e, 3)) + (e < 1 ? 0 : f < 17 ? 3 : 0); finRibbon(g, F, cx, y, half);
  // the letters
  let x = Math.round(cx - F.w / 2) + 1; const x0 = x, lost = F.kind === 'lose';
  for (let i = 0; i < n; i++) { const q = F.L[i], d = finLetter(i, f); if (d !== null) { const ly = y + 3 + d + (lost && i === n - 1 && f > 74 ? Math.min(3, (f - 74) >> 2) : 0); g.drawImage(q.c, x - 1, ly); // a defeat's last letter comes loose
        if (d === 2 && !st.calm && !(F.hit && F.hit[i])) { (F.hit = F.hit || {})[i] = 1; buzz(0.25, 30); for (let k = 0; k < 6; k++) F.P.push({ x: x + q.w / 2 + (k - 2.5) * 3, y: y + FNL.rib - 3, vx: (k - 2.5) * 0.32, vy: -0.5 - Math.random() * 0.5, g: 0.06, c: k % 2 ? '#ffffff' : K.L[3], r: k, o: 2, l: 16 }); } }
    x += q.w + FNL.gap + 1; }
  const sh = f - (12 + n * FNL.step + 14); if (sh > 0 && !lost) { const s = x0 - 12 + (sh * 5) % (F.w + 170); let lx = x0; for (let i = 0; i < n; i++) { const q = F.L[i]; for (let r = 0; r < 15; r++) { const a = Math.max(0, Math.round(s - r * 0.6 - lx)), b = Math.min(q.w + 2, Math.round(s - r * 0.6 - lx) + 6); if (b > a) g.drawImage(q.m, a, r, b - a, 1, lx - 1 + a, y + 3 + r, b - a, 1); } lx += q.w + FNL.gap + 1; } } // a glint runs over them
  g.fillStyle = '#fff'; F.P.forEach(function (q) { if (q.o === 2) { g.fillStyle = q.c; g.fillRect(Math.round(q.x), Math.round(q.y), 1, 1); } });
  if (F.kind === 'win') { const a = f - (12 + n * FNL.step + 4); if (a > 0) { const d = a < 8 ? -Math.round((1 - a * a / 64) * 26) : a < 11 ? 1 : 0, C = { o: '#0a0f20', y: '#ffe27a', Y: '#ffc02e', d: '#c77a1c', r: '#ff5a70', b: '#6fc0ff' }, X = Math.round(cx) - 5; FNCROWN.forEach(function (row, j) { for (let i = 0; i < row.length; i++) if (row[i] !== '.') { g.fillStyle = C[row[i]]; g.fillRect(X + i, y - 9 + j + d, 1, 1); } }); } }
  bit(1);
  if (F.sub && f > 12 + n * FNL.step + 8) { const c = ptCanvas(F.sub, lost ? '#e6c8cc' : '#ffffff', 7, '#0a0f20'); g.drawImage(c, Math.round(cx - c.width / 2), y + FNL.rib + 11); }
}
if (typeof module !== 'undefined') module.exports = { FNL: FNL, twice: twice, finLetter: finLetter };
