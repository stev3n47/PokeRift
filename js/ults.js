'use strict';
// ===== Ultimates that look like themselves (v140) =====
// Every charging Ultimate, 136 of the 468 lines, used to wear the same small crescent in another colour;
// every beam was one rope recoloured; whatever fell from the sky, a thunderbolt or Draco Meteor, was the same glowing dot.
// Each has its own shape now: Giga Impact a spinning lance of gold, Close Combat a storm of fists, Outrage a dragon's head
// of light, Wave Crash the breaker it rides, Solar Blade the blade. All of it is drawn here, in whole art pixels, in ramps
// of eight from dark to bright (XPAL in js/crossmoves.js, MFX_PAL in js/movefx.js). Only looks: where and when a move
// hurts is js/game.js's, and its warning on the ground js/warn.js's.
//   UDR   a charge's dress: 'shape:ramp' for a move, UDT its type's for the rest
//   UBM   what a beam has over its rope; UFL what a falling attack drops
const UDR = {
  'Giga Impact': 'comet:gold', 'Double-Edge': 'comet:red', 'Thrash': 'fists:red', 'Close Combat': 'fists:brawl', 'Superpower': 'flame:red', 'Flare Blitz': 'flame:fire', 'Outrage': 'dragon:red',
  'Wave Crash': 'wave:aqua', 'Liquidation': 'comet:aqua', 'Aqua Tail': 'tail:aqua', 'Crabhammer': 'fists:aqua', 'Solar Blade': 'blade:gold', 'Kowtow Cleave': 'blade:night', 'Head Smash': 'ram:rock', 'Foul Play': 'jaws:night',
  'Play Rough': 'puff:fairy', 'Iron Tail': 'tail:white', 'Megahorn': 'horn:lime', 'Headlong Rush': 'plough:earth', 'Volt Tackle': 'volt:volt', 'Double Shock': 'volt:volt', 'Gigaton Hammer': 'hammer:rose', 'Glaive Rush': 'horn:dragon',
};
const UDT = ['comet:gold', 'fists:brawl', 'comet:sky', 'comet:toxic', 'plough:earth', 'ram:rock', 'horn:lime', 'jaws:ghost', 'ram:white', 'flame:fire', 'wave:aqua', 'blade:green', 'volt:volt', 'comet:pink', 'ram:ice', 'dragon:dragon', 'jaws:night', 'puff:fairy'];
const UBM = { 'Hydro Pump': 'jets', 'Hydro Cannon': 'slugs', 'Hyper Beam': 'rings', 'Steel Beam': 'rails', 'Bug Buzz': 'buzz', 'Moonblast': 'moon', 'Solar Beam': 'sun', 'Psychic': 'waves', 'Focus Blast': 'slugs', 'Zap Cannon': 'arcs' };
const UFL = { 'Future Sight': 'eye', 'Thunder': 'cloud', 'Blizzard': 'snow', 'Meteor Beam': 'rock', 'Rock Wrecker': 'rock', 'Rock Slide': 'rock', 'Ancient Power': 'rock', 'Draco Meteor': 'meteor', 'Hurricane': 'gale', 'Icicle Crash': 'icicle' };
const UFT = { 5: 'rock', 12: 'cloud', 13: 'eye', 14: 'icicle', 15: 'meteor', 2: 'gale', 9: 'meteor' };

// Little pictures: a fist and a paw's worth of what flies out of a brawl. '1' the outline to '4' the brightest; they face right.
const UPIX = {
  fist: ['...1111111..', '..134434431.', '.13443443431', '134434434431', '133333333431', '111122222331', '133443333331', '.13333333321', '..122222221.', '...1111111..'],
  star: ['...1...', '..131..', '1113111', '1344331', '.13431.', '.13131.', '.11.11.'],
  heart: ['.11.11.', '1441331', '1443331', '1333321', '.13321.', '..121..', '...1...'],
  rock: ['..1111..', '.144331.', '14433321', '14333221', '13332221', '.122221.', '..1111..'],
};
function uPix(g, n, x, y, C, flip) { const B = UPIX[n], w = B[0].length, X = Math.round(x / 2) - (w >> 1), Y = Math.round(y / 2) - (B.length >> 1), c = [0, C[0], C[3], C[5], C[7]]; for (let j = 0; j < B.length; j++) { const r = B[j]; for (let i = 0; i < w; i++) { const v = +r[flip ? w - 1 - i : i]; if (!v) continue; let e = i; while (e + 1 < w && +r[flip ? w - 2 - e : e + 1] === v) e++; g.fillStyle = c[v]; g.fillRect((X + i) * 2, (Y + j) * 2, (e - i + 1) * 2, 2); i = e; } } }
function uRnd(i, s) { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); }

// A drawing frame turned the way a move goes: along (a) and across (b, up on the screen where that means anything) from
// (x, y), in units of r. p fills a shape, ring one with a hole in it, both with a dark edge a pixel wide if asked.
function uFrame(x, y, dx, dy, r) {
  const l = hyp(dx, dy) || 1, c = dx / l, s = dy / l, up = c < -0.05 ? 1 : -1;
  const at = function (a, b) { return [x + (c * a - s * b * up) * r, y + (s * a + c * b * up) * r]; }, F = { r: r, c: c, s: s, left: c < 0, at: at,
    pts: function (q) { const o = []; for (let i = 0; i < q.length; i += 2) { const v = at(q[i], q[i + 1]); o.push(v[0], v[1]); } return o; },
    p: function (g, col, q, dk) { const o = F.pts(q); if (dk) { g.fillStyle = dk; for (let k = 0; k < 4; k++) { const m = o.slice(), X = k === 0 ? 2 : k === 1 ? -2 : 0, Y = k === 2 ? 2 : k === 3 ? -2 : 0; for (let i = 0; i < m.length; i += 2) { m[i] += X; m[i + 1] += Y; } pxPoly(g, m); } } g.fillStyle = col; pxPoly(g, o); },
    ring: function (g, col, out, hole, dk) { const n = hole.length, q = out.concat([out[0], out[1], hole[0], hole[1]]); for (let i = n - 2; i >= 0; i -= 2) q.push(hole[i], hole[i + 1]); F.p(g, col, q, dk); },
    s: function (g, col, a0, b0, a1, b1, th) { const u = at(a0, b0), v = at(a1, b1); g.fillStyle = col; pxSeg(g, u[0], u[1], v[0], v[1], th || 1); },
    line: function (g, col, q, th) { for (let i = 2; i < q.length; i += 2) F.s(g, col, q[i - 2], q[i - 1], q[i], q[i + 1], th); },
    d: function (g, col, a, b, R) { const u = at(a, b); g.fillStyle = col; pxDisc(g, u[0], u[1], R); } };
  F.move = function (d) { x += c * d; y += s * d; }; return F;
}
function uRamp(n) { return XPAL[n] || XPAL.gold; }
function uDress(mv) { const q = (UDR[mv.n] || UDT[mv.t] || 'comet:gold').split(':'); return { k: q[0], C: uRamp(q[1]), pal: q[1] }; }

// ----- the charges -----
const UD = {
  // a lance of light: a shell round the body with a point, and three bands of light winding back along it
  comet: function (F, C, f) {
    const w = f & 1 ? 0.07 : 0, out = [2.05 + w, 0, 1.35, 0.44, 0.5, 0.92, -0.6, 1.12 + w, -1.8, 0.98, -2.6, 0.62, -2.6, -0.62, -1.8, -0.98, -0.6, -1.12 - w, 0.5, -0.92, 1.35, -0.44], hole = [1.0, 0, 0.6, 0.44, -0.1, 0.74, -1.0, 0.8, -1.9, 0.56, -2.1, 0, -1.9, -0.56, -1.0, -0.8, -0.1, -0.74, 0.6, -0.44];
    for (let i = 0; i < 5; i++) { const b = (i - 2) * 0.4, l = 1.5 + 1.5 * uRnd(i, f >> 1) + (i === 2 ? 0.9 : 0); F.p(gA, i & 1 ? C[3] : C[4], [-2.0, b + 0.26, -2.5 - l, b * 0.8, -2.0, b - 0.26], C[1]); } // its tail, in five
    F.p(gA, pxTone(C[4], 5), hole); F.ring(gA, C[4], out, hole, C[1]); F.p(gA, C[6], [1.85, 0.06, 1.3, 0.38, 0.5, 0.82, -0.5, 1.0, -1.5, 0.92, -0.5, 0.86, 0.35, 0.64, 1.0, 0.26]);
    for (let i = 0; i < 2; i++) { let l = null; for (let k = 0; k <= 16; k++) { const s = k / 16, a = 1.35 - s * 4.4, ph = s * 9 - f * 0.8 + i * 3.1416, b = Math.sin(ph) * (0.35 + 0.9 * Math.min(1, s * 2.4)) * (s > 0.6 ? 1.5 - s * 0.85 : 1), z = Math.cos(ph); if (l && z > 0) { F.s(gA, C[2], l[0], l[1] - 0.08, a, b - 0.08, 3); F.s(gA, z > 0.55 ? '#ffffff' : C[6], l[0], l[1], a, b, z > 0.35 ? 3 : 2); if (z > 0.6) F.s(gL, C[4], l[0], l[1], a, b, 2); } l = [a, b]; } }
    F.p(gA, '#ffffff', [2.05 + w, 0, 1.4, 0.26, 1.15, 0, 1.4, -0.26]); F.p(gL, C[6], [2.2, 0, 1.3, 0.4, 1.5, 0, 1.3, -0.4]); for (let i = 0; i < 4; i++) { const h = (f * 0.55 + i * 1.3) % 5, b = (i - 1.5) * 0.7; F.s(gA, i & 1 ? '#ffffff' : C[5], -1.9 - h, b, -2.7 - h, b, 1); }
  },
  // tongues of flame, three deep, streaming back off the body
  flame: function (F, C, f) {
    const L = function (k, o, sd) { const q = [1.75 * k + o, 0], n = 6; for (let sg = 1; sg > -2; sg -= 2) for (let j = 0; j <= n * 2; j++) { const i = sg > 0 ? j : n * 2 - j, s = i / (n * 2), a = 1.2 * k + o - s * 4.6 * k, w = (0.72 + 0.62 * Math.sin(Math.min(1, s * 2.2) * 1.57) - s * 1.15) * k, tg = i & 1 ? 0.12 : 0.34 + 0.4 * uRnd(i + (sg > 0 ? 0 : 40) + sd, f >> 1); if (j || sg > 0) q.push(a - (i & 1 ? 0 : 0.5), sg * Math.max(0.04, w + tg * k * (1 - s * 0.5))); } return q; };
    const hole = [0.85, 0, 0.45, 0.5, -0.5, 0.72, -1.5, 0.45, -1.9, 0, -1.5, -0.45, -0.5, -0.72, 0.45, -0.5]; F.ring(gA, C[3], L(1, 0, 0), hole, C[1]); F.ring(gA, C[5], L(0.82, 0.18, 9), hole); F.ring(gA, C[6], L(0.6, 0.42, 21), hole);
    F.p(gL, '#ffffff', [1.7, 0, 0.9, 0.55, 1.15, 0, 0.9, -0.55]); for (let i = 0; i < 6; i++) { const h = (f * 0.5 + i * 0.9) % 4.4, b = Math.sin(i * 2.4 + f * 0.3) * 1.1; F.d(gA, i & 1 ? C[6] : C[4], -1.2 - h, b, h > 3 ? 1 : 2); }
  },
  // the breaker it rides: a wall of water that curls over in front, white along the lip, and its wash on either side
  wave: function (F, C, f) {
    const q = [], h = [], w = f & 1 ? 0.05 : -0.05; for (let i = 0; i <= 12; i++) { const v = -1.75 + i * 3.5 / 12, a = 1.45 - v * v * 0.62 + Math.sin(i * 2.1 + f) * 0.05; q.push(a, v); } for (let i = 12; i >= 0; i--) { const v = -1.75 + i * 3.5 / 12; q.push(1.45 - v * v * 0.62 - 0.95 + Math.abs(v) * 0.36 + w, v * 0.96); }
    F.p(gA, C[3], q, C[1]); for (let i = 0; i <= 12; i++) { const v = -1.75 + i * 3.5 / 12, a = 1.45 - v * v * 0.62; h.push(a - 0.42, v * 0.97); } F.line(gA, C[4], h, 3); for (let i = 1; i < 12; i++) { const v = -1.75 + i * 3.5 / 12, a = 1.2 - v * v * 0.62; F.s(gA, i + f & 1 ? C[5] : C[2], a, v, a - 0.5, v * 0.95, 1); }
    for (let i = 0; i <= 14; i++) { const v = -1.8 + i * 3.6 / 14, a = 1.5 - v * v * 0.62; F.d(gA, i + (f >> 1) & 1 ? '#ffffff' : C[7], a + Math.sin(i * 1.7 + f * 0.9) * 0.1, v, 2 + (i * 7 + f) % 3); } F.line(gL, C[4], h, 1);
    for (let sg = -1; sg < 2; sg += 2) { const g = Math.sin(f * 0.6 + sg) * 0.08; F.p(gA, C[4], [-0.2, sg * 1.55, -1.0, sg * (1.98 + g), -1.9, sg * (2.0 - g), -3.0, sg * (1.62 + g), -1.9, sg * (1.72 - g), -1.0, sg * (1.6 + g), -0.4, sg * 1.2], C[2]); F.p(gA, C[6], [-0.6, sg * 1.72, -1.2, sg * (1.9 + g), -1.9, sg * (1.88 - g), -1.1, sg * (1.76 + g)]); for (let i = 0; i < 6; i++) { const u = (f * 0.4 + i * 0.75) % 4.2; F.d(gA, '#ffffff', -0.3 - u, sg * (1.9 - Math.pow(Math.max(0, u - 1.2), 1.3) * 0.16 + Math.sin(i * 3 + f * 0.4) * 0.16), u < 2.6 ? 3 : 2); } }
    for (let i = 0; i < 5; i++) { const k = (f * 0.16 + uRnd(i, 5)) % 1, v = (uRnd(i, 7) - 0.5) * 3, u = F.at(1.6 - v * v * 0.5 + k * 0.7, v); gA.fillStyle = i & 1 ? '#ffffff' : C[6]; pxDisc(gA, u[0], u[1] - Math.sin(k * 3.14) * 22, 2); }
  },
  // a dragon's head of light, its jaws working, and the scales of its neck streaming behind
  dragon: function (F, C, f) {
    const j = [0.1, 0.26, 0.42, 0.26][f >> 1 & 3], n = []; for (let i = 0; i <= 9; i++) { const s = i / 9, a = -0.3 - s * 4.2, b = Math.sin(s * 5 - f * 0.55) * 0.42 * s + 0.1; n.push([a, b, 0.92 * (1 - s) + 0.1]); }
    const e = [], g2 = []; n.forEach(function (v) { e.push(v[0], v[1] + v[2]); }); n.slice().reverse().forEach(function (v) { e.push(v[0], v[1] - v[2]); }); n.forEach(function (v) { g2.push(v[0] - 0.05, v[1] + v[2] * 0.62); }); n.slice().reverse().forEach(function (v) { g2.push(v[0] - 0.05, v[1] + v[2] * 0.3); });
    F.ring(gA, C[3], e, [-0.5, 0.78, -1.5, 0.62, -2.1, 0.1, -1.5, -0.42, -0.5, -0.6], C[1]); n.forEach(function (v, i) { if (i > 0 && i < 8) F.p(gA, C[5], [v[0] + 0.22, v[1] + v[2] * 0.9, v[0] - 0.05, v[1] + v[2] + 0.42, v[0] - 0.34, v[1] + v[2] * 0.85], C[1]); }); F.p(gA, C[5], g2);
    F.p(gA, C[3], [0.1, -0.2, 0.75, -0.3 - j, 1.7, -0.32 - j * 1.5, 2.15, -0.12 - j * 1.4, 1.5, -0.08 - j * 0.6, 0.7, 0], C[1]); // the jaw
    F.p(gA, C[4], [-0.55, 0.15, -0.35, 0.85, 0.25, 1.08, 0.85, 0.86, 1.35, 0.72, 2.0, 0.62, 2.45, 0.34, 2.3, 0.08, 1.5, 0.12, 0.8, 0.04, 0.2, -0.15], C[1]); F.p(gA, C[5], [-0.2, 0.75, 0.25, 0.94, 0.85, 0.74, 1.4, 0.6, 2.1, 0.46, 2.2, 0.34, 1.3, 0.42, 0.6, 0.5, 0, 0.5]);
    F.p(gA, C[6], [0, 0.9, -0.5, 1.35, -1.35, 1.62, -0.75, 1.15, -0.45, 0.7], C[1]); F.p(gA, C[6], [0.45, 0.95, 0.15, 1.45, -0.45, 1.85, -0.05, 1.3, 0.05, 0.95], C[1]); // two horns
    for (let i = 0; i < 4; i++) { const a = 1.0 + i * 0.36; F.p(gA, '#ffffff', [a, 0.14, a + 0.24, 0.12, a + 0.1, -0.12]); if (i < 3) F.p(gA, '#ffffff', [a + 0.12, -0.2 - j, a + 0.34, -0.22 - j * 1.1, a + 0.26, 0.02 - j * 0.8]); }
    F.p(gA, C[0], [0.55, 0.42, 0.75, 0.72, 1.15, 0.58, 0.95, 0.44]); F.p(gA, '#fff6c0', [0.68, 0.48, 0.8, 0.64, 1.02, 0.56]); F.p(gL, C[5], [0.6, 0.4, 0.8, 0.74, 1.2, 0.55]); F.d(gA, C[1], 2.12, 0.4, 2);
  },
  // the blade itself, as long as three Pokémon, swung down through the whole charge, and the light it leaves
  blade: function (F, C, f, k) {
    const A = 1.15 - 2.0 * (1 - Math.pow(1 - k, 2)), rot = function (q, an) { const o = [], c = Math.cos(an), s = Math.sin(an); for (let i = 0; i < q.length; i += 2) o.push(q[i] * c - q[i + 1] * s, q[i] * s + q[i + 1] * c); return o; };
    const tr = [], L = 3.7; for (let i = 0; i <= 8; i++) { const an = A + i * 0.12 * Math.min(1, k * 5); tr.push(Math.cos(an) * L, Math.sin(an) * L); } for (let i = 8; i >= 0; i--) { const an = A + i * 0.12 * Math.min(1, k * 5), q = 1.4 + i * 0.26; tr.push(Math.cos(an) * q, Math.sin(an) * q); }
    if (k > 0.04) { F.p(gA, pxTone(C[5], 9), tr); gL.globalAlpha = 0.5; F.p(gL, C[3], tr); gL.globalAlpha = 1; }
    F.p(gA, C[4], rot([0.85, 0.3, 2.9, 0.34, 3.85, 0, 2.9, -0.34, 0.85, -0.3], A), C[1]); F.p(gA, C[6], rot([0.9, 0.28, 2.85, 0.3, 3.7, 0.02, 0.9, 0.04], A)); F.line(gA, '#ffffff', rot([1.0, 0.02, 3.5, 0.02], A), 1); F.p(gA, C[5], rot([0.66, 0.66, 0.9, 0.66, 0.96, -0.66, 0.66, -0.66], A), C[1]); F.p(gA, C[2], rot([0.2, 0.12, 0.7, 0.12, 0.7, -0.12, 0.2, -0.12], A), C[1]);
    const g = 1.1 + (f * 0.45) % 2.6; F.p(gL, '#ffffff', rot([g, 0.3, g + 0.3, 0.3, g + 0.1, -0.3, g - 0.2, -0.3], A)); const T = F.at(Math.cos(A) * 3.8, Math.sin(A) * 3.8); gA.fillStyle = '#ffffff'; const z = f & 1 ? 8 : 4; pxSeg(gA, T[0] - z, T[1], T[0] + z, T[1], 1); pxSeg(gA, T[0], T[1] - z, T[0], T[1] + z, 1); light(T[0], T[1] + 12, 60, '255,240,170', 0.3);
  },
  // a storm of fists: two or three out at a time, never the same ones, each with the lines of its own speed
  fists: function (F, C, f) {
    for (let m = 0; m < 2; m++) { const q = [], R = 1.35 + m * 0.42 + (f + m & 1) * 0.12; for (let i = -5; i <= 5; i++) { const an = i / 5 * (1.25 - m * 0.3); q.push(Math.cos(an) * R, Math.sin(an) * R); } F.line(gA, C[2], q, 4); F.line(gA, m ? C[4] : C[6], q, 2); }
    const S = [[1.9, 0.1], [1.4, 1.0], [1.45, -0.9], [2.5, 0.66], [2.45, -0.5], [1.15, 1.6], [1.2, -1.5]]; for (let i = 0; i < 7; i++) { const q = (f + i * 5) % 14; if (q > 6) continue; const o = [-0.9, -0.2, 0.28, 0.42, 0.34, 0.2, 0][q], b = S[i][1], a = S[i][0] + o, v = F.at(a, b); for (let j = -1; j < 2; j++) F.s(gA, j ? C[5] : '#ffffff', a - 0.4, b + j * 0.2, a - 1.5 - q * 0.12 + Math.abs(j) * 0.5, b * 0.9 + j * 0.2, j ? 2 : 1);
      uPix(gA, 'fist', v[0], v[1], C, F.left); if (q === 2 || q === 3) { const z = q === 2 ? 1 : 1.5, X = v[0] + F.c * 16, Y = v[1] + F.s * 16; for (let j = 0; j < 8; j++) { const an = j * 0.785 + i; gA.fillStyle = j & 1 ? '#ffffff' : C[6]; pxSeg(gA, X + Math.cos(an) * 7 * z, Y + Math.sin(an) * 7 * z, X + Math.cos(an) * 15 * z, Y + Math.sin(an) * 15 * z, j & 1 ? 1 : 2); } gL.fillStyle = C[5]; pxDisc(gL, X, Y, 6); } }
  },
  // a wedge of rock (or steel, or ice) held out in front, faced where the light catches it, shedding chips
  ram: function (F, C, f) {
    const s = f & 1 ? 0.04 : 0; F.p(gA, C[3], [2.25 + s, 0.05, 1.7, 0.72, 0.95, 1.18, 0.2, 1.3, 0.42, 0.62, 0.2, 0.02, 0.42, -0.6, 0.15, -1.2, 0.95, -1.12, 1.75, -0.66], C[0]); F.p(gA, C[5], [2.2 + s, 0.05, 1.68, 0.68, 0.95, 1.12, 0.3, 1.22, 0.9, 0.62, 1.4, 0.2]); F.p(gA, C[6], [1.62, 0.62, 0.95, 1.06, 0.45, 1.14, 1.0, 0.7]); F.p(gA, C[2], [2.2 + s, 0, 1.4, -0.06, 0.8, -0.5, 0.26, -1.12, 0.95, -1.06, 1.72, -0.62]);
    F.line(gA, C[1], [1.4, 0.2, 0.95, 0.05, 0.75, -0.35, 0.4, -0.5], 1); F.line(gA, C[1], [0.95, 0.05, 0.6, 0.3], 1); F.p(gL, '#ffffff', [2.3, 0.05, 1.9, 0.4, 2.05, 0.05]);
    for (let i = 0; i < 7; i++) { const h = (f * 0.42 + i * 0.83) % 4.6, sg = i & 1 ? 1 : -1, v = F.at(0.6 - h, sg * (1.1 + h * 0.16 + uRnd(i, 3) * 0.4)); if (h < 2.4) uPix(gA, 'rock', v[0], v[1], C, i & 2); else { gA.fillStyle = C[1]; pxDisc(gA, v[0], v[1] + 1, 4); gA.fillStyle = C[5]; pxDisc(gA, v[0], v[1], 3); } }
    for (let sg = -1; sg < 2; sg += 2) F.p(gA, pxTone(C[6], 8), [0.2, sg * 1.2, -1.4, sg * 1.5, -3.2, sg * 1.35, -1.6, sg * 1.15]);
  },
  // shadows of itself on either hand, and a pair of jaws made of night that close over and over
  jaws: function (F, C, f) {
    const j = [1.15, 0.95, 0.5, 0.1, 0.05, 0.4, 0.9][f % 7]; for (let sg = -1; sg < 2; sg += 2) { const o = sg * j, P = [-0.35, sg * 0.95 + o * 0.25, 0.4, sg * 1.25 + o * 0.6, 1.3, sg * 1.1 + o * 0.8, 2.15, sg * 0.34 + o, 1.9, sg * 0.12 + o, 1.2, sg * 0.42 + o * 0.75, 0.4, sg * 0.62 + o * 0.45]; F.p(gA, C[2], P, C[5]); F.p(gA, C[3], [0.2, sg * 1.05 + o * 0.5, 0.6, sg * 1.16 + o * 0.62, 1.3, sg * 1.0 + o * 0.8, 1.9, sg * 0.42 + o, 1.25, sg * 0.75 + o * 0.78, 0.5, sg * 0.92 + o * 0.5]);
      for (let i = 0; i < 4; i++) { const a = 0.75 + i * 0.36, m = 0.45 + i * 0.16, b = sg * (0.55 - i * 0.1) + o * m * 1.05; F.p(gA, '#f4eefc', [a - 0.14, b, a + 0.16, b - sg * 0.02, a + 0.04, b - sg * 0.44]); } }
    F.p(gA, C[1], [-0.6, 0.9, -1.6, 1.15, -3.0, 0.8, -2.2, 0.55, -3.9, 0.2, -2.4, -0.05, -3.4, -0.6, -2.0, -0.55, -1.4, -1.05, -0.6, -0.9, -1.0, 0], C[4]); for (let i = 0; i < 5; i++) { const h = (f * 0.4 + i) % 5; F.d(gA, i & 1 ? C[5] : C[2], -1.4 - h, Math.sin(i * 2.6 + f * 0.25) * 1.2, h > 3 ? 2 : 4); }
    const y = f % 7 > 2 ? C[6] : '#ff5a6a'; F.p(gA, y, [0.35, 1.32 + j * 0.5, 0.75, 1.62 + j * 0.5, 0.85, 1.3 + j * 0.5]); F.p(gL, y, [0.35, 1.32 + j * 0.5, 0.75, 1.62 + j * 0.5, 0.85, 1.3 + j * 0.5]);
  },
  // a brawl's cloud, as in the funnies: puffs that jostle, with stars, hearts and now and then a fist
  puff: function (F, C, f) {
    const N = 11, o = []; for (let i = 0; i < N; i++) { const an = i / N * 6.283 + (f >> 2) * 0.35, b = 1.0 + 0.24 * uRnd(i, f >> 1); o.push([Math.cos(an) * b * 1.15 + 0.15, Math.sin(an) * b, 0.44 + 0.2 * uRnd(i, (f >> 1) + 9)]); } const r = F.r;
    o.forEach(function (q) { F.d(gA, C[2], q[0], q[1], q[2] * r + 2); }); o.forEach(function (q) { F.d(gA, C[6], q[0], q[1], q[2] * r); }); o.forEach(function (q) { const v = F.at(q[0], q[1]); gA.fillStyle = '#ffffff'; pxDisc(gA, v[0] - 2, v[1] - 3, q[2] * r * 0.62); });
    for (let i = 0; i < 6; i++) { const k = ((f * 0.09 + i / 6) % 1), an = i * 2.4 + 0.5, v = F.at(Math.cos(an) * (1.1 + k * 1.3) - k * 0.8, Math.sin(an) * (1.1 + k * 1.1)); uPix(gA, i % 3 ? 'star' : 'heart', v[0], v[1] - Math.sin(k * 3.14) * 12, i % 3 ? uRamp('gold') : uRamp('rose')); }
    if (f % 6 < 3) { const v = F.at(1.75, (f / 6 | 0) & 1 ? 0.5 : -0.4); uPix(gA, 'fist', v[0], v[1], C, F.left); } for (let i = 0; i < 4; i++) { const h = (f * 0.5 + i * 1.1) % 4; F.d(gA, h > 2.5 ? C[6] : '#ffffff', -1.6 - h, (i - 1.5) * 0.6, h > 2.5 ? 3 : 5); }
  },
  // a great tail whipped right round it, link by link, with the arc it cuts
  tail: function (F, C, f, k) {
    const A = -2.4 + k * 6.4, L = 11, q = []; for (let i = 0; i < L; i++) { const s = i / (L - 1), an = A - (1 - s) * 1.5, rr = 0.55 + s * 1.95; q.push([Math.cos(an) * rr, Math.sin(an) * rr * 0.86, 1 - s]); }
    const T = [], m = Math.min(1.9, 0.3 + k * 4); for (let i = 0; i <= 10; i++) { const an = A - i / 10 * m; T.push(Math.cos(an) * 2.75, Math.sin(an) * 2.36); } for (let i = 10; i >= 0; i--) { const an = A - i / 10 * m, z = 1.7 + i / 10 * 0.95; T.push(Math.cos(an) * z, Math.sin(an) * z * 0.86); } F.p(gA, pxTone(C[6], 9), T); gL.globalAlpha = 0.45; F.p(gL, C[4], T); gL.globalAlpha = 1;
    q.forEach(function (v) { F.d(gA, C[1], v[0], v[1], F.r * (0.3 + v[2] * 0.34) + 4); }); q.forEach(function (v) { const w = F.r * (0.3 + v[2] * 0.34), u = F.at(v[0], v[1]); gA.fillStyle = C[4]; pxDisc(gA, u[0], u[1], w); gA.fillStyle = C[6]; pxDisc(gA, u[0] - 1, u[1] - 2, w * 0.56); });
    const e = q[L - 1], c = Math.cos(A), s = Math.sin(A), tp = function (a, b) { return [e[0] + c * a - s * b, e[1] + s * a + c * b]; }; F.p(gA, C[5], [].concat(tp(-0.2, 0.3), tp(0.3, 0.62), tp(0.55, 0.1), tp(0.75, -0.75), tp(0.1, -0.35)), C[1]); F.p(gA, '#ffffff', [].concat(tp(0.2, 0.42), tp(0.42, 0.1), tp(0.6, -0.5), tp(0.3, 0)));
    F.p(gL, '#ffffff', [].concat(tp(0.3, 0.5), tp(0.55, 0.1), tp(0.7, -0.6), tp(0.45, 0.05)));
  },
  // one long horn, ridged, turning as it goes in
  horn: function (F, C, f) {
    F.p(gA, C[4], [3.5, 0.02, 2.2, 0.3, 1.0, 0.56, 0.3, 0.72, 0.15, 0, 0.3, -0.7, 1.0, -0.54, 2.2, -0.28], C[1]); F.p(gA, C[6], [3.35, 0.04, 2.2, 0.26, 1.0, 0.5, 0.35, 0.64, 0.4, 0.26, 1.6, 0.14]); F.p(gA, C[2], [2.9, -0.06, 2.2, -0.24, 1.0, -0.48, 0.35, -0.62, 0.35, -0.36, 1.6, -0.2]);
    for (let i = 0; i < 6; i++) { const u = ((i + (f % 4) / 4) / 6), a = 0.4 + u * 2.7, w = 0.66 * (1 - u * 0.86); F.line(gA, C[1], [a - 0.16, w, a + 0.1, 0, a + 0.2, -w], 1); F.s(gA, '#ffffff', a - 0.02, w * 0.8, a + 0.1, w * 0.2, 1); }
    F.p(gL, '#ffffff', [3.6, 0.02, 2.7, 0.18, 2.9, 0.02, 2.7, -0.16]); for (let sg = -1; sg < 2; sg += 2) { F.p(gA, C[5], [1.9, sg * 0.75, 0.6, sg * 1.15, -1.2, sg * 1.42, -3.3, sg * 1.3, -1.2, sg * 1.2, 0.5, sg * 0.98], C[2]); F.s(gA, C[7], 1.2, sg * 0.96, -0.9, sg * 1.3, 1); }
    for (let i = 0; i < 3; i++) { const h = (f * 0.6 + i * 1.5) % 4.5; F.s(gA, C[6], -1.2 - h, (i - 1) * 0.6, -2.2 - h, (i - 1) * 0.6, 1); }
  },
  // the ground turned up on both sides like a furrow, stones and all
  plough: function (F, C, f) {
    for (let i = 6; i >= 0; i--) for (let sg = -1; sg < 2; sg += 2) { const s = i / 6, j = uRnd(i * 2 + (sg > 0 ? 1 : 0), f >> 1), a = 1.5 - s * 3.6, b = sg * (0.22 + 1.25 * Math.pow(s, 0.7)), h = (0.95 - s * 0.62) * (0.7 + j * 0.5), w = 0.42 - s * 0.14; // slabs of ground on end, highest at the front
      F.p(gA, i & 1 ? C[3] : C[4], [a - w, b - sg * w * 0.6, a + w * 0.6, b - sg * w * 0.9, a + w + h * 0.35, b + sg * h * 0.4, a + h * 0.2, b + sg * h, a - w * 0.9, b + sg * h * 0.5], C[1]); F.p(gA, i & 1 ? C[5] : C[6], [a - w * 0.5, b + sg * h * 0.42, a + w * 0.7, b + sg * h * 0.3, a + h * 0.2, b + sg * h * 0.86]); }
    F.p(gA, C[4], [1.95, 0, 1.45, 0.42, 1.0, 0.3, 1.1, -0.1, 1.45, -0.42], C[1]); F.p(gA, C[6], [1.85, 0.02, 1.42, 0.34, 1.2, 0.1]);
    for (let i = 0; i < 12; i++) { const k = (f * 0.085 + i / 12) % 1, sg = i & 1 ? 1 : -1, v = F.at(1.1 - k * 2.6, sg * (0.7 + k * 1.5 + uRnd(i, 2) * 0.4)), z = Math.sin(k * 3.14) * (14 + uRnd(i, 4) * 16); if (i % 3 === 0) uPix(gA, 'rock', v[0], v[1] - z, uRamp('rock'), i & 2); else { gA.fillStyle = C[1]; pxDisc(gA, v[0], v[1] - z + 1, 4); gA.fillStyle = i & 2 ? C[4] : C[5]; pxDisc(gA, v[0], v[1] - z, 3); } }
    for (let sg = -1; sg < 2; sg += 2) F.line(gA, C[1], [-1.4, sg * 0.3, -2.3, sg * 0.42, -3.6, sg * 0.3, -4.6, sg * 0.36], 1);
  },
  // a hammer as big as its owner, brought over and down
  hammer: function (F, C, f, k) {
    const A = 1.9 - 2.15 * Math.pow(Math.min(1, k * 1.25), 1.6), G = uRamp('white'), rot = function (q) { const o = [], c = Math.cos(A), s = Math.sin(A); for (let i = 0; i < q.length; i += 2) o.push(q[i] * c - q[i + 1] * s, q[i] * s + q[i + 1] * c); return o; }, T = [], m = Math.min(1.2, k * 3); for (let i = 0; i <= 8; i++) T.push(Math.cos(A + i / 8 * m) * 3.2, Math.sin(A + i / 8 * m) * 3.2); for (let i = 8; i >= 0; i--) T.push(Math.cos(A + i / 8 * m) * (1.7 + i * 0.16), Math.sin(A + i / 8 * m) * (1.7 + i * 0.16)); if (k > 0.05) F.p(gA, pxTone(C[6], 8), T);
    F.p(gA, G[2], rot([0.3, 0.13, 2.0, 0.13, 2.0, -0.13, 0.3, -0.13]), C[1]); F.p(gA, C[4], rot([1.75, 1.05, 3.0, 1.05, 3.15, 0.85, 3.15, -0.85, 3.0, -1.05, 1.75, -1.05]), C[1]); F.p(gA, C[6], rot([1.85, 0.95, 2.95, 0.95, 3.05, 0.4, 1.85, 0.4])); F.p(gA, C[2], rot([1.85, -0.55, 3.05, -0.55, 2.95, -0.98, 1.85, -0.98])); F.p(gA, G[5], rot([1.7, 1.25, 3.05, 1.25, 3.05, 0.98, 1.7, 0.98]), G[1]); F.p(gA, G[4], rot([1.7, -0.98, 3.05, -0.98, 3.05, -1.25, 1.7, -1.25]), G[1]);
    F.p(gL, '#ffffff', rot([1.9, 0.9, 2.3, 0.9, 2.1, 0.1, 1.9, 0.1])); if (k > 0.7) { const v = F.at(Math.cos(A) * 3.3, Math.sin(A) * 3.3); for (let j = 0; j < 8; j++) { const an = j * 0.785 + f; gA.fillStyle = j & 1 ? '#ffffff' : C[6]; pxSeg(gA, v[0] + Math.cos(an) * 8, v[1] + Math.sin(an) * 8, v[0] + Math.cos(an) * 20, v[1] + Math.sin(an) * 20, 1); } }
  },
  // a cage of lightning round the body, struck anew every other frame, forking off behind
  volt: function (F, C, f) {
    const e = f >> 1, J = function (i, w) { return (uRnd(i, e) - 0.5) * w; }; for (let sg = -1; sg < 2; sg += 2) for (let m = 0; m < 2; m++) { const q = [1.95, 0]; for (let i = 1; i <= 7; i++) { const s = i / 7, a = 1.9 - s * (4.4 + m), b = sg * (Math.sin(Math.min(1, s * 2) * 1.57) * (1.15 - m * 0.45) - Math.max(0, s - 0.5) * 0.7); q.push(a + J(i + m * 20 + sg * 7, 0.35), b + J(i + m * 31 + sg * 3, 0.62)); } F.line(gA, C[2], q, 4); F.line(gA, m ? C[4] : C[5], q, 2); F.line(gA, '#ffffff', q, 1); if (!m) F.line(gL, C[4], q, 3); }
    F.p(gA, C[5], [2.3, 0, 1.5, 0.42, 1.75, 0.1, 1.2, 0.05, 1.2, -0.05, 1.75, -0.1, 1.5, -0.42], C[2]); F.d(gA, '#ffffff', 1.75, 0, 6); F.d(gL, C[4], 1.75, 0, 14); for (let i = 0; i < 4; i++) { const an = uRnd(i, e + 5) * 6.283, a = Math.cos(an) * 1.3, b = Math.sin(an) * 1.3; F.line(gA, i & 1 ? '#ffffff' : C[5], [a, b, a + J(i, 0.7) + Math.cos(an) * 0.4, b + J(i + 9, 0.7), a + Math.cos(an) * 1.0, b + Math.sin(an) * 1.0], 1); }
  },
};
// Worn through the charge (called from js/weight.js rushFx, in the crescent's place). k runs 0 to 1 over it.
function ultRush(u, x, y, t, rx) {
  const D = u.dash, w = u.udr && u.udr.D === D ? u.udr : (u.udr = { D: D, T: D.t + 1, q: uDress(D.mv) }), H = Math.max(28, Math.min(92, y - (u.top || y - 40) - 6)), r = Math.max(20, Math.min(36, rx * 1.35, H * 0.62)), k = Math.max(0, Math.min(1, 1 - D.t / w.T)), sh = w.q.k === 'dragon' ? r * 0.55 : w.q.k === 'comet' || w.q.k === 'flame' ? r * 0.3 : 0, F = uFrame(x, y - Math.max(16, H * 0.44), D.dx, D.dy, r); if (sh) F.move(sh);
  UD[w.q.k](F, w.q.C, t >> 1, k); const c = xRgb(w.q.pal); light(x + D.dx, y + D.dy, 130, c, 0.4); light(x - F.c * r * 2, y - F.s * r * 2, 90, c, 0.22);
}

// Where the charge ends: what it wore bursts off it, on ahead.
function ultStop(q, x, y, dx, dy) {
  const C = q.C, a = Math.atan2(dy, dx); vfxPush({ k: 'shock', x: x, y: y + 4, r: 62, life: 14, max: 14, c: C[6], dk: C[1], rgb: xRgb(q.pal), dim: true });
  for (let i = 0; i < 10; i++) emit('debris', x, y, 14, 1, { dir: a, arc: 1.1, spd: 4.2, up: 2.2, life: 20, s: 3, c: C[4 + i % 4] }); emit('spark', x, y, 12, 6, { dir: a, arc: 0.7, spd: 5, up: 1.6, life: 12 });
}

// ----- the beams -----
// Round the rope (js/main.js xBeam): on = 0 what lies behind it, or all of it where that returns true; on = 1 what goes
// over. From (X, Y) along (F.c, F.s) for len, w wide.
function ultBeam(B, L, X, Y, t, on) {
  const k = UBM[B.mv.n]; if (!k) return false; const C = uRamp(L.pal), f = t >> 1, w = B.w, n = B.len, F = uFrame(X, Y, B.ax, B.ay, 1), c = xRgb(L.pal), end = F.at(n, 0);
  const arc = function (g, col, a, R, wd, th) { const q = []; for (let i = -4; i <= 4; i++) { const an = i / 4 * wd; q.push(a + Math.cos(an) * R - R, Math.sin(an) * R * 1.0); } F.line(g, col, q, th); }, hoop = function (g, col, a, R, th) { const q = []; for (let i = 0; i <= 8; i++) { const an = (i / 8 - 0.5) * 3.1416; q.push(a + (on ? 1 : -1) * Math.cos(an) * R * 0.36, Math.sin(an) * R); } F.line(g, col, q, th); }; // its near half over the beam, its far half behind
  if (k === 'buzz') { if (on) return true; // sound: arc after arc of it, wider as it goes, shaking
    const N = 13; for (let i = 0; i < N; i++) { const a = (f * 9 + i * n / N) % n, s = a / n, R = w * (0.75 + s * 0.95), j = f & 1 ? 1.5 : -1.5, col = i % 3 ? C[5] : '#ff6a5a'; arc(gA, i % 3 ? C[1] : '#5a1420', a + 2, R + j, 1.15, 6); arc(gA, col, a, R + j, 1.15, 4); arc(gA, '#ffffff', a - 3, R * 0.92 + j, 0.8, 1); arc(gL, col, a, R + j, 1.0, 1); }
    for (let sg = -1; sg < 2; sg += 2) { const q = []; for (let i = 0; i <= 16; i++) q.push(i / 16 * n, sg * w * (0.5 + 0.35 * i / 16) + ((i + f) & 1 ? 4 : -4)); F.line(gA, C[4], q, 1); } for (let i = 0; i < 2; i++) { const R = w * (0.35 + ((f * 0.12 + i * 0.5) % 1) * 0.7); gA.fillStyle = i ? C[6] : C[4]; pxBand(gA, X, Y, R, R, 1); } F.d(gA, C[7], 0, 0, 6); light(X, Y + 12, 80, c, 0.35); light(end[0], end[1] + 12, 110, c, 0.4); return true; }
  if (k === 'jets' || k === 'slugs') { const S = k === 'slugs', W = L.pal === 'aqua'; // two jets winding round the first, or great slugs of it one after another
    if (!S) for (let j = 0; j < 2; j++) { let l = null; for (let i = 0; i <= 26; i++) { const s = i / 26, ph = s * 15 - f * 0.9 + j * 3.1416, b = Math.sin(ph) * w * (0.75 + s * 0.4), z = Math.cos(ph); if (l && (z > 0) === !!on) { F.s(gA, C[2], l[0], l[1] + 1, s * n, b + 1, 4); F.s(gA, z > 0.3 ? C[6] : C[4], l[0], l[1], s * n, b, 3); if (z > 0.5) F.s(gA, '#ffffff', l[0], l[1] - 1, s * n, b - 1, 1); } l = [s * n, b]; } }
    else if (!on) for (let i = 0; i < 4; i++) hoop(gA, W ? '#ffffff' : C[7], (f * 13 + i * n / 4) % n - w * 1.6, w * (1.2 + 0.6 * ((f * 13 + i * n / 4) % n) / n), 2);
    else for (let i = 0; i < 4; i++) { const a = (f * 13 + i * n / 4) % n, R = w * (0.95 + 0.5 * a / n); F.p(gA, C[4], [a + R * 1.3, 0, a + R * 0.8, R * 0.85, a, R * 1.12, a - R * 1.1, R * 0.8, a - R * 2.2, 0, a - R * 1.1, -R * 0.8, a, -R * 1.12, a + R * 0.8, -R * 0.85], C[2]); F.p(gA, C[6], [a + R * 1.05, R * 0.1, a + R * 0.6, R * 0.7, a - R * 0.1, R * 0.86, a - R * 0.9, R * 0.5, a, R * 0.35]); F.d(gA, '#ffffff', a + R * 0.5, R * 0.42, 4); hoop(gA, W ? '#ffffff' : C[7], a - w * 1.6, R * 1.25, 2); }
    if (on) for (let i = 0; i < 9; i++) { const an = uRnd(i, f) * 6.283, d = 10 + uRnd(i, f + 3) * 26; gA.fillStyle = i & 1 ? '#ffffff' : C[6]; pxDisc(gA, end[0] + Math.cos(an) * d, end[1] + Math.sin(an) * d * 0.8 - 4, i % 3 ? 2 : 4); } return false; }
  if (k === 'rings') { // the kick of it: hoops of force run down the beam, and it stands in a ring where it starts
    for (let i = 0; i < 5; i++) { const a = (f * 12 + i * n / 5) % n, R = w * (1.2 + 0.7 * a / n); hoop(gA, C[2], a + 2, R, 4); hoop(gA, C[5], a, R, 2); hoop(gA, '#ffffff', a - 2, R * 0.9, 1); } if (!on) for (let i = 0; i < 6; i++) { const an = i * 1.047 + f * 0.22, R = w * 1.6; F.p(gA, i & 1 ? C[7] : C[5], [Math.cos(an) * R * 0.5, Math.sin(an) * R * 0.9, Math.cos(an + 0.16) * R * 1.35, Math.sin(an + 0.16) * R * 1.35, Math.cos(an + 0.34) * R * 0.5, Math.sin(an + 0.34) * R * 0.9]); }
    else for (let i = 0; i < 8; i++) { const an = i * 0.785 + (f & 1) * 0.39, z = 14 + (f + i) % 3 * 9; gA.fillStyle = i & 1 ? '#ffffff' : C[5]; pxSeg(gA, end[0] + Math.cos(an) * 12, end[1] + Math.sin(an) * 12, end[0] + Math.cos(an) * (12 + z), end[1] + Math.sin(an) * (12 + z), 2); } return false; }
  if (k === 'rails') { if (!on) return false; // two rails of steel either side, plates flying along them, and the bolts that jump between
    for (let sg = -1; sg < 2; sg += 2) { const b = sg * w * 1.25; F.s(gA, C[1], 0, b + 2, n, b + 2, 3); F.s(gA, C[5], 0, b, n, b, 2); F.s(gA, '#ffffff', 0, b - 1, n, b - 1, 1); for (let i = 0; i < 5; i++) { const a = (f * 14 + i * n / 5 + (sg > 0 ? n / 10 : 0)) % n; F.p(gA, C[4], [a + 12, b, a + 4, b + 7, a - 10, b + 7, a - 5, b, a - 10, b - 7, a + 4, b - 7], C[1]); F.p(gA, C[7], [a + 9, b + 1, a + 3, b + 5, a - 6, b + 5, a - 3, b + 1]); } }
    for (let i = 0; i < 4; i++) { const a = uRnd(i, f) * n, q = [a, -w * 1.2]; for (let j = 1; j < 4; j++) q.push(a + (uRnd(i + j, f + 2) - 0.5) * 22, (-1.2 + j * 0.8) * w); F.line(gA, i & 1 ? '#bfe6ff' : '#ffffff', q, 1); } return false; }
  if (k === 'moon') { if (!on) { // a moon risen behind it, its light down the beam in stars
    const m = [X - F.c * 34, Y - 78 - Math.abs(F.s) * 10]; gA.fillStyle = C[2]; pxDisc(gA, m[0], m[1], 31); gA.fillStyle = '#fff3d6'; pxDisc(gA, m[0], m[1], 27); gA.fillStyle = '#f2d7b0'; pxDisc(gA, m[0] - 5, m[1] + 4, 7); pxDisc(gA, m[0] + 6, m[1] - 5, 5); pxDisc(gA, m[0] + 4, m[1] + 7, 3); gA.fillStyle = '#ffffff'; pxDisc(gA, m[0] - 6, m[1] - 7, 5); light(m[0], m[1] + 12, 120, '255,226,240', 0.45); return false; }
    for (let i = 0; i < 9; i++) { const a = (f * 7 + i * n / 9) % n, b = Math.sin(i * 2.4 + f * 0.2) * w * 1.5, v = F.at(a, b); if (i % 3 === 0) uPix(gA, 'star', v[0], v[1], uRamp('rose')); else { const z = (f + i) % 4 < 2 ? 6 : 3; gA.fillStyle = i & 1 ? '#ffffff' : '#ffc4e6'; pxSeg(gA, v[0] - z, v[1], v[0] + z, v[1], 1); pxSeg(gA, v[0], v[1] - z, v[0], v[1] + z, 1); } } return false; }
  if (k === 'sun') { if (!on) { // the sun it drank, let go: rays at the mouth, leaves winding down the light
    for (let i = 0; i < 12; i++) { const an = i * 0.5236 + f * 0.09, a0 = w * 1.1, a1 = w * (i & 1 ? 1.9 : 2.7); F.p(gA, i & 1 ? '#ffe27a' : '#fff6c8', [Math.cos(an - 0.1) * a0, Math.sin(an - 0.1) * a0, Math.cos(an) * a1, Math.sin(an) * a1, Math.cos(an + 0.1) * a0, Math.sin(an + 0.1) * a0], i & 1 ? '' : '#c8781e'); } F.d(gA, '#fff6c8', 0, 0, w * 1.05); return false; } const G = uRamp('green');
    for (let i = 0; i < 12; i++) { const a = (f * 8 + i * n / 12) % n, ph = a * 0.05 - f * 0.4 + i, b = Math.sin(ph) * w * 1.5; F.p(gA, G[i & 1 ? 5 : 4], [a + 9, b, a, b + 5, a - 9, b + 1, a, b - 4], G[1]); F.s(gA, G[7], a - 5, b, a + 5, b, 1); } return false; }
  if (k === 'waves') { for (let i = 0; i < 7; i++) { const a = (f * 8 + i * n / 7) % n, R = w * (1.1 + Math.sin(a * 0.04 + f * 0.3) * 0.35 + a / n * 0.5); hoop(gA, i & 1 ? C[3] : C[5], a, R, 2); hoop(gA, '#ffffff', a + 3, R * 0.8, 1); } return false; }
  if (k === 'arcs') { if (on) for (let j = 0; j < 3; j++) { const q = [0, 0]; for (let i = 1; i <= 10; i++) q.push(i / 10 * n, i < 10 ? (uRnd(i + j * 17, f) - 0.5) * w * 3.4 : 0); F.line(gA, C[2], q, 4); F.line(gA, C[5], q, 2); F.line(gA, '#ffffff', q, 1); F.line(gL, C[4], q, 2); } const a = Math.min(n, (f * 16) % (n * 1.3)); if (on) { F.d(gA, C[2], a, 0, w * 1.25 + 4); F.d(gA, C[5], a, 0, w * 1.25); F.d(gA, '#ffffff', a, 0, w * 0.7); } return false; }
  return false;
}

// ----- what falls -----
// Over a strike that has yet to land: z where, k how far along (0 to 1). It comes down slanting from the upper left, as the
// light does, and is there as k reaches 1.
function ultFall(z, k, t, own, pal) { // own, pal: what and in which ramp, for js/drops.js
  const n = own || UFL[z.mv.n] || UFT[z.mv.t] || '', C = uRamp(pal || /pal=(\w+)/.exec(MFX_TYPE[z.mv.t])[1]), f = t >> 1, x = z.x, y = z.y, e = Math.max(0, (k - 0.1) / 0.9), h = (1 - e) * 230, X = x - h * 0.42, Y = y - h, s = z.x * 0.7 + z.y; if (!n) return false;
  const seen2 = k > 0.1, F = uFrame(X, Y, 0.42, 1, 1);
  if (n === 'eye') { // an eye opens in the air over the place, in its ring, and looks down a line of light
    const o = Math.min(1, k * 2.2), Q = y - 84, w = Math.round(25 * o), hh = Math.round(12 * Math.min(1, Math.max(0, (k - 0.15) * 3))); gA.fillStyle = C[1]; pxBand(gA, x, Q, w + 8, (w + 8) * 0.55, 3); gA.fillStyle = C[5]; pxBand(gA, x, Q, w + 6, (w + 6) * 0.55, 1); for (let i = 0; i < 6; i++) { const an = i * 1.047 + f * 0.1; gA.fillStyle = i & 1 ? C[7] : C[5]; pxDisc(gA, x + Math.cos(an) * (w + 7), Q + Math.sin(an) * (w + 7) * 0.55, 3); }
    if (hh > 1) { const A = [x - 24, Q, x - 12, Q - hh * 0.8, x, Q - hh, x + 12, Q - hh * 0.8, x + 24, Q, x + 12, Q + hh * 0.8, x, Q + hh, x - 12, Q + hh * 0.8]; gA.fillStyle = C[1]; pxPoly(gA, A.map(function (v, i) { return i & 1 ? v + (v < Q ? -2 : v > Q ? 2 : 0) : v + (v < x ? -4 : v > x ? 4 : 0); })); gA.fillStyle = '#fff2fb'; pxPoly(gA, A); gA.fillStyle = C[4]; pxDisc(gA, x, Q, Math.min(hh * 1.7, 18)); gA.fillStyle = C[1]; pxDisc(gA, x, Q, Math.min(hh, 9)); gA.fillStyle = '#ffffff'; pxDisc(gA, x - 4, Q - 3, 3); }
    if (k > 0.45) { const q = (k - 0.45) / 0.55; gA.fillStyle = pxTone(C[5], 3 + q * 7); pxPoly(gA, [x - 5, Q + 14, x + 5, Q + 14, x + 8 + q * 12, y, x - 8 - q * 12, y]); gL.fillStyle = C[4]; pxPoly(gL, [x - 2, Q + 14, x + 2, Q + 14, x + 3 + q * 4, y, x - 3 - q * 4, y]); } light(x, Q + 12, 80, xRgb(pal || 'pink'), 0.4 * o); return true; }
  if (n === 'cloud') { // a small black cloud draws together over the place and flickers from inside
    const o = Math.min(1, k * 2.2), Q = Math.round((y - 112) / 2) * 2, W0 = [[-22, 0, 8], [-10, -5, 13], [6, -8, 15], [20, -1, 10]], q = function (d, col, m) { gA.fillStyle = col; W0.forEach(function (v, i) { const R = v[2] * o + d; if (R > 1) pxDisc(gA, x + v[0] * (1.6 - 0.6 * o) + m, Q + v[1] * o + Math.sin(f * 0.2 + i) + m, R); }); }; q(3, '#12142a', 0); q(0, '#343a5c', 0); q(-5, (f + (s | 0)) % 7 < 2 ? '#fff3b0' : '#5a628c', -3);
    if (k > 0.35 && f % 3) { let lx = x + (uRnd(f, 2) - 0.5) * 24, ly = Q + 12; const E = ly + (k - 0.35) / 0.65 * 70; for (let i = 0; i < 5 && ly < E; i++) { const nx = lx + (uRnd(i, f) - 0.5) * 20, ny = ly + 14; gA.fillStyle = '#c88a10'; pxSeg(gA, lx, ly, nx, ny, 3); gA.fillStyle = '#fff6b0'; pxSeg(gA, lx, ly, nx, ny, 1); lx = nx; ly = ny; } light(x, Q + 20, 80, '255,226,120', 0.35); } return true; }
  if (!seen2) return true;
  if (n === 'meteor' || (n === 'rock' && z.mv.n === 'Meteor Beam')) { const D = n === 'meteor' && z.mv.t === 15, G = uRamp(D ? 'dragon' : 'rock'), H = uRamp(n === 'rock' ? 'gold' : 'fire'), w = f & 1, a = f * 0.3 + s, q = [], q2 = []; // a rock on fire, wrapped in it from the front, with a tail as long as its fall
    F.p(gA, H[3], [17, 0, 12, 12, 0, 18, -26, 15, -52 - w * 14, 9, -44, 3, -92 + w * 14, -1, -50, -5, -66 - w * 10, -11, -26, -16, 0, -18, 12, -12], H[1]); F.p(gA, H[5], [14, 0, 10, 10, 0, 14, -22, 11, -56 + w * 12, 1, -24, -9, 0, -14, 10, -10]); F.p(gA, H[6], [11, 0, 0, 11, -34 - w * 8, 1, 0, -11]);
    for (let i = 0; i < 7; i++) { const an = a + i * 0.898, R = 11 * (0.84 + 0.32 * uRnd(i, s | 0)); q.push(X + Math.cos(an) * R, Y + Math.sin(an) * R); q2.push(X - 2 + Math.cos(an) * R * 0.55, Y - 3 + Math.sin(an) * R * 0.55); } gA.fillStyle = G[2]; pxPoly(gA, q); gA.fillStyle = G[D ? 4 : 3]; pxPoly(gA, q2); for (let i = 0; i < 2; i++) { const c = Math.cos(a + i * 2.2), v = Math.sin(a + i * 2.2); gA.fillStyle = H[6]; pxSeg(gA, X + c * 2, Y + v * 2, X + c * 9, Y + v * 9, 1); }
    if (!paused && f % 2) emit('fire', X - 8, y, Math.max(0, y - Y) + 10, 1, { spd: 0.8, up: 0.6, life: 20, s: 4 }); light(X, Y + 12, 70, xRgb(n === 'rock' ? 'gold' : 'fire'), 0.4); light(x, y, 40 + e * 50, '255,120,60', 0.3 * e); return true; }
  if (n === 'rock') { const G = uRamp('rock'), a = f * 0.35 + s, q = [], q2 = []; for (let i = 0; i < 8; i++) { const an = a + i * 0.785, R = 17 * (0.8 + 0.34 * uRnd(i, s | 0)); q.push(X + Math.cos(an) * R, Y + Math.sin(an) * R); q2.push(X - 3 + Math.cos(an) * R * 0.62, Y - 4 + Math.sin(an) * R * 0.62); } // a boulder, turning over
    gA.fillStyle = G[0]; [[2, 0], [-2, 0], [0, 2], [0, -2]].forEach(function (o) { pxPoly(gA, q.map(function (v, i) { return v + o[i & 1]; })); }); gA.fillStyle = G[3]; pxPoly(gA, q); gA.fillStyle = G[5]; pxPoly(gA, q2); gA.fillStyle = G[1]; pxSeg(gA, X + Math.cos(a) * 4, Y + Math.sin(a) * 4, X + Math.cos(a) * 13, Y + Math.sin(a) * 13, 1); for (let i = 0; i < 3; i++) F.s(gA, i & 1 ? '#fff8e6' : G[5], -24 - i * 5, (i - 1) * 9, -48 - i * 9, (i - 1) * 9, 1);
    return true; }
  if (n === 'icicle') { const G = uRamp('ice'), Q = y - (1 - e * e * e) * 210, o = Math.min(1, (k - 0.1) * 5), j = k < 0.5 ? (f & 1 ? 1 : -1) : 0; // it hangs, shivers, and drops point first
    const P = function (w, l, col, ox) { gA.fillStyle = col; pxPoly(gA, [X0 - w + ox, Q - l, X0 + w + ox, Q - l, X0 + w * 0.6 + ox, Q - l * 0.4, X0 + ox * 0.3, Q, X0 - w * 0.7 + ox, Q - l * 0.45]); }, X0 = x + j * 2; P(15, 66 * o, G[1], 0); P(12, 62 * o, G[4], 0); P(5, 58 * o, G[6], -5); P(2, 46 * o, '#ffffff', -6); P(3, 56 * o, G[2], 8); if (k > 0.6) for (let i = -1; i < 2; i++) { gA.fillStyle = i ? G[6] : '#ffffff'; pxSeg(gA, x + i * 8, Q - 72, x + i * 8, Q - 72 - e * 40, 1); } light(x, Q, 60, '170,230,255', 0.3); return true; }
  if (n === 'snow') { const G = uRamp('ice'); for (let i = 0; i < 11; i++) { const q = (k * 1.7 + uRnd(i, s)) % 1, a = (uRnd(i, 3) - 0.5) * 110, px = x + a - (1 - q) * 90, py = y - (1 - q) * 150 + (uRnd(i, 5) - 0.5) * 44; gA.fillStyle = i & 1 ? '#ffffff' : G[6]; pxSeg(gA, px, py, px - 14, py - 22, i % 3 ? 1 : 2); if (i % 3 === 0) { gA.fillStyle = G[2]; pxDisc(gA, px, py + 1, 7); gA.fillStyle = '#ffffff'; pxDisc(gA, px, py, 5); } } light(x, y - 30, 90, '190,235,255', 0.3); return true; } // driven snow, hard and slanting
  if (n === 'gale') { const G = uRamp(pal || 'sky'), o = Math.min(1, (k - 0.1) * 3); // a funnel let down out of the sky, a band at a time
    for (let i = 5; i >= 0; i--) { const u = i / 5, yy = y - 6 - u * 104 - (1 - o) * 40, R = (9 + u * 27) * (0.6 + o * 0.4), ph = f * 0.9 - i * 1.1, ox = Math.sin(f * 0.25 + i * 0.7) * 7 * u, q = []; for (let j = 0; j <= 6; j++) { const an = ph + j * 0.52; q.push(x + ox + Math.cos(an) * R, yy + Math.sin(an) * R * 0.34); } gA.fillStyle = pxTone(G[5], 5); pxOval(gA, x + ox, yy, R, R * 0.34);
      for (let m = 0; m < 2; m++) for (let j = 2; j < q.length; j += 2) { gA.fillStyle = m ? (i & 1 ? '#ffffff' : G[6]) : G[4]; pxSeg(gA, q[j - 2], q[j - 1] + (m ? 0 : 3), q[j], q[j + 1] + (m ? 0 : 3), m && j > 4 && j < 10 ? 3 : 2); } }
    for (let i = 0; i < 3; i++) { const an = f * 0.7 + i * 2.1, u = uRnd(i, 6), R = 14 + u * 28; gA.fillStyle = G[3]; pxSeg(gA, x + Math.cos(an) * R, y - 10 - u * 90 + Math.sin(an) * R * 0.34, x + Math.cos(an + 0.3) * R, y - 12 - u * 90 + Math.sin(an + 0.3) * R * 0.34, 2); } return true; }
  return false;
}
