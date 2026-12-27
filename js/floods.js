'use strict';
// ===== The night match (v167) =====
// The Stadium was the one place where the light never changed. Now a Duel or a Hill match kicks off in a low gold sun, the
// sun goes down, and just as the dusk gets deep the four floodlight masts come on, one bang after another, and the crowd
// roars. From then on it is night: the stands sink into the dark, less so by the pitch, where the light spills over, and a
// phone is held up here and there; the lawn goes a cool deep green toward its edges while whoever is on it stays as bright as by day,
// so the fight is what stands out; and everyone
// throws four crossed shadows, as footballers do, the darkest away from the nearest mast. Cosmetic only. When it happens
// is read off the match (a Duel's second round, or a Hill team well on its way), so a match taken up again is where it was.
// The dusk itself is the other maps' (js/life.js, js/lowsun.js); Settings, Time of day: off, it stays day here too.
const FLD = { duel: 75, hill: 120, score: 40, slew: 0.006, first: 24, gap: 26, up: 18, sx: 0.74, sy: 0.42, a: 1, most: 0.42, far: 240, px: 1e6, col: '#0a1030', glow: 0.12 };
// duel, hill: the seconds of play it takes to get dark; score: or a Hill team's points; slew: the most it darkens in a frame; first, gap: frames before the first mast and between
// them; up: how long one takes to warm up; sx, sy: how far a shadow falls for each pixel of height; a: how dark the four are together, most: and any one; far: how far a mast's light carries; px: how many
// pixels of shadows are kept; glow: how many of the fans hold up a phone
let fldS = null, fldQ = 0, fldT = -1, fldOn = 0, fldPx = 0, fldBg = null, fldPh = []; const fldP = new Map(), fldPic = Object.create(null);
// How late it is, 0 at the kick-off to 1 when the lamps are wanted.
function fldWant(S) {
  if (S.mode === 'duel') return S.round > 1 ? 1 : clamp(S.t / (FLD.duel * 60), 0, 1);
  if (S.mode === 'hill') return clamp(Math.max(S.t / (FLD.hill * 60), Math.max(S.score[0], S.score[1]) / FLD.score), 0, 1);
  return clamp(S.t / (S.end * 0.3), 0, 1);
}
// How bright mast i is, f frames after the first was called for: it flickers as it catches.
function fldLamp(i, f, calm) { const n = f - FLD.first - i * FLD.gap; if (n < 0) return 0; if (calm) return Math.min(1, n / FLD.up); return n < 3 ? 1 : n < 6 ? 0.15 : n < 8 ? 0.8 : n < 11 ? 0.3 : 1; }
// Once a frame, for js/life.js: moves the evening on and gives the hour (0 day to 1 dusk) as the other maps know it.
function fldFrame() {
  if (fldS !== S) { fldS = S; fldQ = fldWant(S); fldT = fldQ >= 1 ? 9999 : -1; }
  if (!paused) { fldQ += clamp(fldWant(S) - fldQ, 0, FLD.slew); if (fldT < 0) { if (fldQ >= 1) fldT = 0; } else if (fldT < 9999) { fldT++; const n = fldT - FLD.first;
    if (n >= 0 && n % FLD.gap === 0 && n / FLD.gap < 4) { sfx('lamp'); if (n / FLD.gap === 3) { cheerUp(0.6, camX, -1); sfx('stir'); flashes(70, camX); } } } }
  let a = 0; for (let i = 0; i < 4; i++) a += clamp((fldT - FLD.first - i * FLD.gap) / FLD.up, 0, 1) / 4; fldOn = fldT < 0 ? 0 : a * a * (3 - 2 * a);
  return (0.2 + 0.64 * fldQ) * (1 - fldOn);
}
function fldOff() { fldS = null; fldQ = fldOn = 0; fldT = -1; }
// A mast, seen from the front (the far ones) or from behind (the near ones: they face the pitch too); lit or not. 31 x 70, its foot at (15, 68).
function fldMast(back, lit) {
  const k = (back ? 'b' : 'f') + (lit ? 1 : 0); if (fldPic[k]) return fldPic[k]; const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 31; c.height = 70; const R = function (x, y, w, h, q) { g.fillStyle = q; g.fillRect(x, y, w, h); };
  R(10, 18, 11, 50, '#10141f'); R(11, 18, 2, 50, '#8d95a8'); R(12, 18, 1, 50, '#5d6577'); R(18, 18, 2, 50, '#6a7285'); R(19, 18, 1, 50, '#3e4556');
  for (let y = 18; y < 66; y++) { const j = (y - 18) % 10, x = 13 + (j < 5 ? j : 9 - j); R(x, y, 1, 1, '#7a8296'); if (j === 0) R(13, y, 5, 1, '#4a5163'); } // the lattice
  R(8, 65, 15, 4, '#10141f'); R(9, 65, 13, 3, '#4e5568'); R(9, 65, 13, 1, '#8d95a8');
  R(1, 0, 29, 19, '#0c101b'); R(0, 1, 31, 17, '#0c101b'); R(1, 1, 29, 17, back ? '#222938' : '#39404f');
  if (back) { for (let i = 0; i < 6; i++) { R(2 + i * 5, 2, 1, 15, '#343c4f'); R(3 + i * 5, 2, 1, 15, '#181d2a'); } R(1, 8, 29, 2, '#3f475b'); R(1, 10, 29, 1, '#151a26'); if (lit) { R(1, 0, 29, 1, '#fff2c4'); R(0, 1, 1, 17, '#c9d6f6'); R(30, 1, 1, 17, '#c9d6f6'); R(2, 1, 27, 1, '#8c93a8'); } else R(1, 1, 29, 1, '#4c5469'); }
  else for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) { const x = 3 + i * 5, y = 2 + j * 5; R(x, y, 5, 5, '#1a202e'); R(x, y, 4, 4, lit ? '#ffe9a6' : '#5a6377'); if (lit) { R(x, y, 3, 3, '#fffbe6'); R(x + 1, y + 1, 2, 2, '#ffffff'); } else { R(x, y, 2, 1, '#98a2b6'); R(x, y + 3, 4, 1, '#414a5d'); } }
  return (fldPic[k] = c);
}
const FLDB = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; // which of 16 pixels goes over to the next tone first
// Which flat tone the level v is at x, y: v's whole part, going over to the next in a checker across a narrow seam (all the way, it lay over the lawn like a sieve).
function fldTone(v, x, y) { const n = Math.floor(v); return n + ((v - n - 0.32) / 0.36 > (FLDB[(y & 3) * 4 + (x & 3)] + 0.5) / 16 ? 1 : 0); }
// A light painted in flat tones, each going over to the next in a checker: f(x, y) 0 to 1, C: colour and solidity from the faintest.
function fldGlow(k, w, h, C, f) {
  if (fldPic[k]) return fldPic[k]; const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = w; c.height = h; const im = g.createImageData(w, h), D = im.data, n = C.length;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = Math.min(n, fldTone(f(x, y) * n, x, y)); if (v < 1) continue; const q = C[v - 1], i = (y * w + x) * 4; D[i] = q[0]; D[i + 1] = q[1]; D[i + 2] = q[2]; D[i + 3] = q[3]; }
  g.putImageData(im, 0, 0); return (fldPic[k] = c);
}
function fldHalo() { return fldGlow('halo', 97, 97, [[120, 160, 255, 26], [150, 185, 255, 46], [205, 215, 255, 76], [255, 238, 196, 120], [255, 250, 230, 190]], function (x, y) { const d = hyp(x - 48, (y - 48) * 1.15) / 48; return d < 1 ? (1 - d) * (1 - d) * 1.1 : 0; }); }
// The light in the air: from the top left corner down to the right, spreading.
function fldBeam() { return fldGlow('beam', 210, 132, [[150, 185, 255, 16], [170, 200, 255, 32], [205, 220, 255, 50], [240, 236, 220, 78]], function (x, y) { const ux = 0.86, uy = 0.51, u = x * ux + y * uy, v = Math.abs(y * ux - x * uy); return u > 8 && u < 212 ? Math.max(0, 1 - v / (9 + u * 0.24)) * (1 - u / 212) * 1.15 : 0; }); }
// The stands by night, over the crowd and under everyone: js/arena.js keeps how dark each of its pixels gets (bg.night).
function drawStands(t, ix, iy) {
  if (!bg.masts) return; const dark = todOn() ? Math.max(0.42 * fldQ, fldOn) : 0, W = wv.width, H = wv.height, g = ctx; if (fldBg !== bg) { fldBg = bg; fldPh = []; for (let i = 0, Q = bg.seats; i < Q.length; i += 4) if (gHash(i, 5, 91) < FLD.glow) fldPh.push(Q[i] / 2, Q[i + 1] / 2, gHash(i, 6, 92) * 6.283, gHash(i, 7, 93)); }
  g.save(); g.setTransform(1, 0, 0, 1, -ix, -iy);
  if (dark > 0.01 && bg.night) { const w = bg.night.width, h = bg.night.height, x0 = Math.max(0, ix), y0 = Math.max(0, iy), x1 = Math.min(w, ix + W), y1 = Math.min(h, iy + H); g.globalAlpha = dark; if (x1 > x0 && y1 > y0) g.drawImage(bg.night, x0, y0, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0);
    g.fillStyle = 'rgba(9,8,34,.72)'; if (ix < 0) g.fillRect(ix, iy, -ix, H); if (ix + W > w) g.fillRect(w, iy, ix + W - w, H); if (iy < 0) g.fillRect(x0, iy, x1 - x0, -iy); if (iy + H > h) g.fillRect(x0, h, x1 - x0, iy + H - h); } // past the map's edge too (js/brink.js)
  g.globalAlpha = 1;
  if (fldOn > 0 && todOn() && QL < 3) { const mad = cheer > 0.25; // phones held up: they glimmer, sway together, and go up higher when there is something to cheer
    for (let i = 0; i < fldPh.length; i += 4) { const x = fldPh[i], y = fldPh[i + 1]; if (x < ix || y < iy || x > ix + W || y > iy + H) continue; const b = st.calm ? 0.4 : Math.sin(t * 0.031 + fldPh[i + 2]); if (b < -0.55) continue; const X = Math.round(x + (st.calm ? 0 : Math.sin(t * 0.026 + x * 0.02) * 1.6)), Y = Math.round(y) - (mad ? 4 : 1);
      g.globalAlpha = fldOn * (0.55 + 0.45 * Math.max(0, b)); g.fillStyle = fldPh[i + 3] < 0.3 ? '#a9d4ff' : '#fff3cf'; g.fillRect(X, Y, 1, 1); if (b > 0.2) { g.globalAlpha *= 0.4; g.fillRect(X - 1, Y, 3, 1); g.fillRect(X, Y - 1, 1, 3); } } g.globalAlpha = 1; }
  for (let i = 0; i < 4; i++) { const m = bg.masts[i]; if (m[0] + 16 < ix || m[0] - 16 > ix + W || m[1] + 3 < iy || m[1] - 70 > iy + H) continue; g.drawImage(fldMast(m[1] > bg.height / 2, todOn() && fldLamp(i, fldT, st.calm) > 0.5), m[0] - 15, m[1] - 68); }
  g.restore();
}
// Everyone's four shadows, on the ground under them all. list: what is about to be drawn.
function drawCrossed(list, ix, iy) {
  if (!bg.masts || QL > 1 || fldOn <= 0 || !todOn()) return; const g = ctx, M = bg.masts, w = [0, 0, 0, 0]; g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  for (let n = 0; n < list.length; n++) { const u = list[n], R = u.rf; if (!R || u.dead || u.dy || u.gf || u.pb || u.pf || u.rk || u.md || u.vox || u.dec || isStruct(u) || u.rfT === undefined || RFN - u.rfT > 1) continue;
    const P = scPick(R[0], R[1], R[2], R[3]), a = P.a, k = R[6] / 2, foot = Math.round(a.fh / 2 + R[0].foot), top = Math.max(0, foot - Math.ceil(R[0].h * 1.6)), up = (R[8] - R[5]) / 2; let sum = 0; if (foot - top < 2) continue;
    for (let j = 0; j < 4; j++) { const d = hyp(R[4] / 2 - M[j][0], (R[8] / 2 - M[j][1]) * 1.3) / FLD.far; w[j] = fldLamp(j, fldT, true) / ((1 + d * d) * (1 + d * d)); sum += w[j]; } if (sum <= 0) continue;
    for (let j = 0; j < 4; j++) { const al = Math.min(FLD.most, FLD.a * w[j] / sum) * fldOn; if (al < 0.03) continue; const vx = M[j][0] < bg.width / 2 ? FLD.sx : -FLD.sx, vy = M[j][1] < bg.height / 2 ? FLD.sy : -FLD.sy, c = fldCast(a, P.sx, P.sy, top, foot, k, j, vx, vy);
      g.globalAlpha = al; g.drawImage(c, Math.round((R[4] - a.fw * R[6] / 2) / 2 + up * vx) + c.ox - ix, Math.round(R[8] / 2 + up * vy) + c.oy - iy); } }
  g.restore();
}
function fldCast(a, sx, sy, top, foot, k, j, vx, vy) {
  if (!a.sid) a.sid = ++scSilN; const key = a.sid + ':' + sx + ':' + sy + ':' + k + ':' + j; let c = fldP.get(key); if (c) return c;
  if (fldPx > FLD.px) { fldP.clear(); fldPx = 0; } c = sunCast(a.img, sx, sy, a.fw, top, foot, k, vx, vy, FLD.col); fldPx += c.width * c.height; fldP.set(key, c); return c;
}
// The lamps' glare and the light in the air, over everyone, and the moths that come to it.
function drawFloods(t) {
  if (!bg.masts || fldT < 0 || !todOn()) return; const g = ctx, W = wv.width, H = wv.height; g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 4; i++) { const l = fldLamp(i, fldT, st.calm); if (l <= 0) continue; const m = bg.masts[i], X = m[0], Y = m[1] - 58, right = X > bg.width / 2, near = m[1] > bg.height / 2; if (Math.abs(X * 2 - camX) > W + 460 || Math.abs(Y * 2 - camY) > H + 300) continue;
    if (QL < 2) { const b = fldBeam(); g.globalAlpha = l; g.save(); g.translate(X * 2, Y * 2); g.scale(right ? -2 : 2, near ? -2 : 2); g.drawImage(b, 0, 0); g.restore(); }
    const h = fldHalo(); g.globalAlpha = (near ? 0.5 : 1) * l; g.drawImage(h, (X - 48) * 2, (Y - 48) * 2, 194, 194);
    if (!near && !st.calm && QL < 2) { g.globalAlpha = 0.9 * l; g.fillStyle = '#fff6dc'; for (let k = 0; k < 5; k++) { const q = t * (0.021 + k * 0.006) + k * 2.1 + i, r = 13 + k * 3 + Math.sin(t * 0.05 + k * 3) * 4; g.fillRect(Math.round(X + Math.cos(q) * r) * 2, Math.round(Y + 4 + Math.sin(q * 1.7) * r * 0.6) * 2, 2, 2); } } }
  g.restore();
}
function fldFree() { fldP.clear(); fldPx = 0; fldPh = []; fldBg = null; fldOff(); } // a match's end
if (typeof module !== 'undefined') module.exports = { FLD: FLD, fldWant: fldWant, fldLamp: fldLamp };
