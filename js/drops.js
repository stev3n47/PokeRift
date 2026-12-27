'use strict';
// ===== What the crossover fighters call down and throw (v169) =====
// A Pokémon's falling Ultimate drops a thing of its own (js/ults.js UFL); the crossover fighters' 18 all dropped the same
// small blurred dot, whether it was a bomb, a bolt or a piece of a chess set. Each has its own now, in whole art pixels and
// the colours of its move (js/crossmoves.js XPAL). Only looks: where and when it lands is js/game.js's.
//   UXF   what falls, move: 'what:ramp' and, after a comma, a second ramp every other one comes in
//   UXS   what is thrown, the same way, where the move throws a thing: a knife was a lance of light as long as the thrower
// cloud, gale, snow and eye are js/ults.js's own. The pieces in DROPG are drawn by hand, the ball, flower, crystal, bomb and
// chessmen worked out pixel by pixel once (dropPic) and kept; the lance, rocket, shell and serpent are drawn as they fly.
const UXF = {
  'Kirin': 'drake:ki', 'Thunder Lance Tempo': 'lance:volt', 'Zeus Breeze Tempo': 'cloud:volt', 'Kuuha Tornado': 'gale:wind', "Snow Woman's Blizzard": 'snow:ice', 'Vision Eye Barrage': 'eye:ki',
  'Super Ghost Kamikaze Attack': 'ghost:ghost', 'Zenki and Goki': 'oni:violet,red', 'Checkmate': 'chess:white,shadow', 'Planet Burst': 'orb:pink', 'Mil Fleur': 'bloom:violet', 'Hyoten Hyakkaso': 'bloom:ice', 'Tsukishiro': 'flake:ice',
  'Caramel Bomb Rain': 'bomb:gold', 'Chao Bomb': 'bomb:rose', 'Take No Prisoner': 'bomb:lime', 'Tornado Bombardment': 'shell:fire', 'Full Lock-On Barrage': 'rocket:red',
};
const UXS = {
  'Knife Throw': 'knife:white', 'Stinger': 'knife:white', 'Swords of Revealing Light': 'sword:gold', 'Shuriken': 'star:white', 'Bad Stone': 'stone:earth', 'Recorder Note': 'note:volt', 'Heart Kiss': 'heart:rose', 'Fan Kiss': 'heart:pink',
  'Egg Missile': 'rocket:red', 'Homing Missile': 'rocket:gold', 'Caramel Missile': 'rocket:ki', 'Dummy Ring Bomb': 'hoop:gold', 'Kamikaze Ghost': 'ghost:ghost', 'Zenki Spirit': 'oni:violet', 'Goki Spirit': 'oni:red',
  'Nano Feather Shot': 'feather:gold', 'Toy Robot': 'robot:white', 'Strong Right': 'fist:white', 'Stretch Arm': 'fist:green',
};
const DROPT = 30; // the fall, in ticks (the last of a rain used to hang in the air for more than a second)
// 0 to 7 a step of the ramp, y a yellow eye, w white, k black
const DROPG = {
  ghost: ['........1', '.......161', '......1761', '......1771', '.....17761', '.....177761', '....1777761', '....17777761', '...177777761', '..17777777761', '..17777777761', '.1777777777761', '.1777777777761', '17k7777777k761', '17kk77777kk761', '177kk777kk7761', '1777777777761', '16177kkk776161', '151677k7776151', '.1.1667766.1.1', '....111111'],
  oni: ['1.................1', '11...............11', '131.............131', '1531...........1351', '.15311111111111351', '.1553333333333551', '..13555555555531', '.1355555555555531', '.135yy5555555yy31', '.1355yyy555yyy531', '.13555yy555yy5531', '.1335555111555331', '..135551333155531', '..133w1111111w331', '...13w1w1w1w1w31', '....13111111131', '.....133333331', '......1111111'],
  note: ['', '......77', '......777', '......7766', '......77.66', '......77..66', '......77..66', '......77..6', '......77', '...55577', '..567777', '..566677', '..556665', '...5555', ''],
  robot: ['', '.......r', '.......5', '....77666655', '....7k6666k5', '....7k6666k5', '....76666665', '....6kwkwk54', '......4444', '..r776666655r', '..r7rr6yy655r', '..3766666654.3', '....66666554', '.....55..55', '....444..444', ''],
};
const DROPE = { note: 1, robot: 1 }; // these get their edge when painted
const DROPC = Object.create(null); // the pictures, by what:ramp:frame
function dropPic(k, pal, f) {
  const key = k + pal + f; let c = DROPC[key]; if (c) return c; const C = uRamp(pal), q = dropPx(k, C, pal, f), w = q.w, h = q.h, A = q.a; c = DROPC[key] = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = A[y * w + x]; if (!v && q.edge && (x > 0 && A[y * w + x - 1] || x < w - 1 && A[y * w + x + 1] || y > 0 && A[y * w + x - w] || y < h - 1 && A[y * w + x + w])) v = q.edge; if (v) { g.fillStyle = v; g.fillRect(x, y, 1, 1); } } // whatever has no edge of its own gets one
  return c;
}
// Its pixels: { w, h, a: a colour or nothing for each, edge: the colour round it }.
function dropPx(k, C, pal, f) {
  const at = function (R, fn) { const w = R * 2 + 3, a = []; for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) a.push(fn(x - R - 1, y - R - 1) || ''); return { w: w, h: w, a: a, edge: C[1] }; }, deg = Math.PI / 180;
  if (DROPG[k]) { const G = DROPG[k], w = 21, a = []; G.forEach(function (r, j) { const sh = k === 'ghost' ? Math.round(Math.sin(f * 1.571 + j * 0.45) * 2.2 * Math.max(0, 1 - j / 13)) : 0; for (let i = 0; i < w; i++) { const v = r[i - 1 - sh]; a.push(!v || v === '.' ? '' : v === 'y' ? '#ffe45c' : v === 'r' ? '#e8402c' : v === 'w' ? '#ffffff' : v === 'k' ? '#141024' : C[+v]); } }); return { w: w, h: G.length, a: a, edge: DROPE[k] ? C[k === 'note' ? 1 : 0] : '' }; } // a ghost's tail waves
  if (k === 'orb') return at(14, function (x, y) { const d = hyp(x, y) / 14; if (d > 1.02) return ''; const an = Math.atan2(y, x), b = Math.sin(an * 2 + d * 6 - f * 1.571), t = 5.2 - (x + y) / 14 * 1.7 - d * d * 1.6 + (b > 0.55 ? 1.4 : b < -0.75 ? -1 : 0); return d < 0.3 ? '#ffffff' : C[Math.max(2, Math.min(7, Math.round(t)))]; });
  if (k === 'bloom') return at(13, function (x, y) { const d = hyp(x, y), an = Math.atan2(y, x), pet = function (off, R) { let m = ((an / deg - f * 15 - off) % 60 + 90) % 60 - 30; m = Math.abs(m) / 30; const e = R * (pal === 'ice' ? 1 - m * 0.62 : Math.sqrt(Math.max(0, 1 - m * m * 0.86))); return d > e + 0.3 ? 0 : d > e - 1 ? 1 : m < 0.13 && d > R * 0.35 ? 2 : 3; };
    if (d < 1.6) return '#ffffff'; if (d < 3.4) return pal === 'ice' ? C[6] : '#ffd23f'; const i = pet(30, 8.4); if (i) return C[i === 1 ? 3 : i === 2 ? 7 : 6]; const o = pet(0, 13.4), l = -(x + y) / 13; return o ? C[o === 1 ? 2 : o === 2 ? 6 : l > 0.2 ? 5 : 4] : ''; });
  if (k === 'flake') return at(14, function (x, y) { const d = hyp(x, y); let m = ((Math.atan2(y, x) / deg - f * 15) % 60 + 90) % 60 - 30; m = Math.abs(m) * deg; const u = d * Math.cos(m), v = d * Math.sin(m), br = function (u0, l, th) { const s = (u - u0) * 0.5 + v * 0.866, n = Math.abs(-(u - u0) * 0.866 + v * 0.5); return s > 0 && s < l && n < th; };
    return u < 3 ? '#ffffff' : u < 5 ? C[5] : u < 14.4 && v < 0.75 ? '#ffffff' : br(6, 5, 0.75) || br(9.6, 3.6, 0.75) ? C[6] : u < 13 && v < 1.6 ? C[5] : ''; });
  if (k === 'heart') return at(9, function (x, y) { const X = x / 6.6, Y = 0.15 - y / 6.6, b = X * X + Y * Y - 1; if (b * b * b - X * X * Y * Y * Y > 0) return ''; const l = -(x + y) / 9; return x < -2 && x > -5 && y < -1 && y > -5 ? '#ffffff' : C[l > 0.35 ? 6 : l > -0.15 ? 5 : l > -0.7 ? 4 : 3]; });
  if (k === 'stone') return at(9, function (x, y) { const d = hyp(x, y), an = Math.atan2(y, x) + f * 1.571, R = 7.4 + Math.sin(an * 3 + 0.6) * 0.8 + Math.sin(an * 5) * 0.7; if (d > R) return ''; const l = -(x * 0.8 + y) / 9; return Math.sin(an * 2 + d * 0.9) > 0.93 ? C[2] : C[l > 0.45 ? 6 : l > 0.05 ? 5 : l > -0.45 ? 4 : 3]; });
  if (k === 'star') return at(9, function (x, y) { const d = hyp(x, y), m = (((Math.atan2(y, x) / deg - f * 22.5) % 90) + 135) % 90 - 45, u = d * Math.cos(m * deg), v = Math.abs(d * Math.sin(m * deg)); return d < 1.5 ? C[0] : v < (9.4 - u) * 0.36 + 0.2 ? C[m > 0 ? 6 : 4] : ''; }); // four blades round a hole, each bright on one side
  if (k === 'bomb') { const a = (f === 1 ? 14 : f === 3 ? -14 : 0) * deg, c = Math.cos(a), s = Math.sin(a), R = 9; return at(14, function (X, Y) { Y -= 3; const x = X * c + Y * s, y = Y * c - X * s, d = hyp(X, Y); if (d <= R + 0.3) { const l = (-X * 0.5 - Y * 0.62 + Math.sqrt(Math.max(0, R * R - d * d)) * 0.6) / R; let t = Math.max(1, Math.min(6, Math.round(1.4 + l * 4.2)));
        if (pal === 'lime' && ((Math.round(x) + 22) % 4 === 0 || (Math.round(y) + 22) % 4 === 0)) t = Math.max(1, t - 2); // a grenade's grooves, a heart, or a band
        if (pal === 'rose') { const hx = Math.abs(x) - 1.6, hy = y; if (hx * hx + (hy + 1) * (hy + 1) < 4.6 || hy > -1 && Math.abs(x) + hy < 3.8) return '#ffffff'; } if (pal === 'gold' && Math.abs(y - 2) < 1.1) t = Math.min(7, t + 2); return X < -2 && X > -6 && Y < -3 && Y > -7 && d < 7.6 ? '#ffffff' : C[t]; }
      if (Math.abs(x) < 3.4 && y < -7 && y > -11.4) return x < -1 ? '#d4deec' : x < 1.4 ? '#8e9cb4' : '#4a5870'; if (pal === 'lime' && x > 2.4 && x < 4.6 && y < -4 && y > -11.4) return '#8e9cb4'; return pal !== 'lime' && Math.abs(x - (y + 11) * (y + 11) * 0.12) < 0.8 && y <= -11 && y > -15.4 ? '#e8d8b0' : ''; }); }
  // the chessmen: turned on a lathe, half their width at each row, t the rows that are teeth, lit from the left
  const M = [{ p: [1, 1, 0, 5, 6, 5, 4, 3, 5, 3, 2, 2, 2, 3, 3, 3, 4, 4, 5, 6, 7, 8, 8], t: [3] }, { p: [6, 6, 6, 6, 5, 4, 4, 4, 4, 4, 4, 4, 5, 5, 6, 7, 8, 8], t: [0, 1] }, { p: [1, 1, 2, 3, 4, 4, 4, 4, 3, 2, 5, 3, 2, 2, 3, 3, 4, 4, 5, 6, 7, 7], t: [], cut: 1 }][f % 3], w = 19, a = [], T = pal === 'white' ? [7, 6, 5, 4, 3] : [5, 3, 2, 2, 1];
  M.p.unshift(-1); M.p.push(-1); M.p.forEach(function (hw, j) { for (let i = 0; i < w; i++) { const x = i - 9; a.push(Math.abs(x) > hw || M.t.indexOf(j - 1) >= 0 && (Math.abs(x) + (hw & 1)) % 3 === 1 ? '' : M.cut && x > 0 && x === 8 - j ? C[1] : C[T[Math.max(0, Math.min(4, Math.floor((x + hw) / (2 * hw + 1) * 5)))]]); } }); return { w: w, h: M.p.length, a: a, edge: pal === 'white' ? '#1c2438' : '#b9a7d6' };
}
function dropPut(c, x, y) { gA.imageSmoothingEnabled = false; gA.drawImage(c, (Math.round(x / 2) - (c.width >> 1)) * 2, (Math.round(y / 2) - (c.height >> 1)) * 2, c.width * 2, c.height * 2); }
function dropRocket(F, C, v) { const G = uRamp('white'), H = uRamp('fire');
  F.p(gA, H[3], [-26, 6, -40, 8, -62 - v * 16, 0, -40, -8, -26, -6], H[1]); F.p(gA, H[6], [-26, 4, -44 - v * 8, 0, -26, -4]); F.p(gA, C[4], [-12, 5, -22, 14, -32, 14, -27, 0, -32, -14, -22, -14, -12, -5], C[0]); F.p(gA, G[5], [8, 7, -26, 7, -26, -7, 8, -7], G[0]); F.p(gA, G[7], [8, 5, -24, 5, -24, 1, 8, 1]); F.p(gA, C[4], [8, 7, 15, 5, 21, 0, 15, -5, 8, -7], C[0]); F.p(gA, C[6], [9, 5, 14, 3, 16, 1, 9, 1]); F.p(gA, C[4], [-8, 7, -12, 7, -12, -7, -8, -7]);
}
// Over a strike yet to land, in place of js/ults.js ultFall: z, how far along it is (0 to 1) and the clock.
function dropFall(z, k, t) {
  const w = UXF[z.mv.n]; if (!w) return false; const q = w.split(':'), P = q[1].split(','), s = Math.abs(Math.round(z.x * 0.7 + z.y)), pal = P[s % P.length], n = q[0], f = t >> 1;
  if (n === 'cloud' || n === 'gale' || n === 'snow' || n === 'eye') return ultFall(z, k, t, n, pal);
  const e = 1 - z.t / Math.min(z.t0, DROPT); if (e < 0) return true; const C = uRamp(pal), rgb = xRgb(pal), h = (1 - Math.pow(e, 1.35)) * 300, lean = n === 'chess' ? 0 : 0.42, X = z.x - h * lean, Y = z.y - h - 8, F = uFrame(X, Y, lean, 1, 1);
  light(z.x, z.y, 30 + e * 60, rgb, 0.35 * e); light(X, Y + 12, 70, rgb, 0.35);
  if (n !== 'drake' && n !== 'lance' && n !== 'rocket' && !z.ico) for (let i = -1; i < 2; i++) { const l = 26 + uRnd(i + 5, f) * 34; F.s(gA, i ? C[5] : '#ffffff', -26 - (i ? 0 : 8), i * 11, -26 - l, i * 11, i ? 1 : 2); } // the air it cuts
  if (n === 'lance') { const v = f & 1 ? 1 : -1; // a spear of lightning, and what jumps off it
    F.p(gA, C[4], [22, 0, 4, 9, -2, 4, -74, 3, -96, 0, -74, -3, -2, -4, 4, -9], C[1]); F.p(gA, '#ffffff', [18, 0, 5, 5, 0, 2, -70, 1, -70, -1, 0, -2, 5, -5]); F.p(gL, C[4], [20, 0, 4, 7, -70, 2, -70, -2, 4, -7]);
    for (let i = 0; i < 3; i++) { const a = -10 - i * 24 - uRnd(i, f) * 10, b = (i & 1 ? 1 : -1) * v; F.line(gA, i & 1 ? C[6] : '#ffffff', [a, b * 3, a - 7, b * 10, a - 4, b * 13, a - 14, b * 21], 1); } return true; }
  if (n === 'drake') { const L = [], N = 9; for (let i = 0; i <= N; i++) L.push(-8 - i * 15, Math.sin(i * 1.15 - f * 0.55) * (4 + i * 2.1) + (uRnd(i, f >> 1) - 0.5) * 9); // a horned serpent of lightning, winding down out of the sky
    for (let m = 0; m < 3; m++) for (let i = 2; i < L.length; i += 2) F.s(m === 2 ? gL : gA, m === 0 ? C[1] : C[4], L[i - 2], L[i - 1], L[i], L[i + 1], Math.max(1, (m === 0 ? 8 : 5) - (i >> 2))); F.line(gA, '#ffffff', L, 1); for (let i = 1; i < 4; i++) { const a = L[i * 4], b = L[i * 4 + 1], g = i & 1 ? 1 : -1; F.line(gA, C[5], [a, b, a - 4, b + g * 9, a - 13, b + g * 13], 1); }
    F.p(gA, C[4], [22, 3, 10, 11, -4, 9, -14, 17, -12, 5, -12, -5, -14, -17, -4, -9, 10, -11, 22, -3, 12, 0], C[1]); F.p(gA, C[6], [17, 4, 8, 8, -4, 6, -4, -6, 8, -8, 17, -4, 8, 0]); F.d(gA, '#ffffff', 4, 5, 2); F.d(gA, '#ffffff', 4, -5, 2); return true; }
  if (n === 'rocket') { const v = f & 1, u = 1 - e, R = 15 + u * 34, col = f % 4 < 2 ? C[6] : C[4]; // the lock closing on the place, then the rocket
    if (!z.ico) for (let sx = -1; sx < 2; sx += 2) for (let sy = -1; sy < 2; sy += 2) for (let m = 0; m < 2; m++) { gA.fillStyle = m ? col : C[0]; const o = m ? 0 : 2, cx = z.x + sx * R, cy = z.y + sy * R * 0.6 + o; pxSeg(gA, cx, cy, cx - sx * 10, cy, 2); pxSeg(gA, cx, cy, cx, cy - sy * 8, 2); }
    dropRocket(F, C, v);
    if (!paused && f % 2) emit('dust', X - 18, z.y, Math.max(0, z.y - Y) + 34, 1, { spd: 0.4, up: 0.2, life: 16, s: 4 }); return true; }
  if (n === 'shell') { const G = uRamp('white'), O = uRamp('lime'), H = uRamp('gold'); // a fat bomb with a box of fins
    F.p(gA, G[3], [-20, 10, -34, 11, -34, -11, -20, -10], G[0]); F.p(gA, G[6], [-22, 8, -32, 9, -32, 4, -22, 4]); F.p(gA, O[2], [20, 0, 15, 7, 6, 10, -12, 9, -24, 4, -24, -4, -12, -9, 6, -10, 15, -7], O[0]); F.p(gA, O[4], [15, 4, 6, 8, -12, 7, -20, 3, 6, 3]); F.p(gA, H[4], [6, 10, 1, 10, 1, -10, 6, -10]); F.p(gA, H[6], [6, 8, 1, 8, 1, 3, 6, 3]); F.s(gA, '#ffffff', 11, 4, 14, 3, 1); return true; }
  const slow = n === 'ghost' ? f >> 1 : n === 'bloom' || n === 'flake' ? f : f >> 1, c = dropPic(n, pal, n === 'chess' ? s % 3 : n === 'oni' ? 0 : slow & 3); // four pictures, turning
  if (n === 'oni') { const v = f & 1 ? 6 : 0; F.p(gA, C[2], [4, 17, -18, 15, -44 - v, 20, -36, 7, -66 + v, 0, -36, -7, -44 + v, -20, -18, -15, 4, -17], C[0]); F.p(gA, C[4], [0, 11, -22, 9, -34 - v, 10, -28, 0, -34 + v, -10, -22, -9, 0, -11]); }
  if (n === 'orb') { F.p(gA, C[3], [4, 27, -26, 20, -78 - (f & 1) * 12, 0, -26, -20, 4, -27], C[1]); F.p(gA, C[5], [2, 20, -26, 13, -56, 0, -26, -13, 2, -20]); F.d(gL, C[4], 0, 0, 24); }
  if (n === 'ghost') F.p(gL, C[3], [6, 10, -30, 5, -30, -5, 6, -10]);
  dropPut(c, X, Y); if (n === 'chess') return true;
  if (n === 'bomb' && pal !== 'lime') { const a = (slow & 3) === 1 ? 7 : (slow & 3) === 3 ? -7 : 0, x = X + 4 + a, y = Y - 24, r = f & 1 ? 9 : 6; gA.fillStyle = '#ff9a2a'; pxDisc(gA, x, y, 5); gA.fillStyle = '#fff6b0'; for (let i = 0; i < 4; i++) { const an = i * 1.571 + (f & 1) * 0.785; pxSeg(gA, x, y, x + Math.cos(an) * r, y + Math.sin(an) * r, 1); } light(x, y + 12, 34, '255,190,90', 0.5); } // the fuse
  return true;
}
// A thing thrown, on its way: turned the way it flies, or upright where it has a face. Whether it had one to draw.
function dropShot(p, t) {
  const w = UXS[p.mv.n]; if (!w) return false; const q = w.split(':'), n = q[0], C = uRamp(q[1]), f = t >> 1, h = hyp(p.vx, p.vy) || 1, x = p.x, y = p.y, F = uFrame(x, y, p.vx / h, p.vy / h, n === 'rocket' ? 0.62 : 1), G = uRamp('white');
  if (!p.ico) { light(x, y + 12, 50, xRgb(q[1]), 0.28); gA.globalAlpha = 0.22; gA.fillStyle = '#000'; pxOval(gA, x, y + 13, 7, 3); gA.globalAlpha = 1; }
  if (n === 'fist') { const s = p.src; // on its chain, or at the end of an arm that stretches
    if (p.hook && s && !s.dead) { if (q[1] === 'white') chain(s.x, s.y - 14, x, y, G[5]); else for (let m = 0; m < 3; m++) { gA.fillStyle = C[m === 0 ? 1 : m === 1 ? 4 : 6]; pxSeg(gA, s.x, s.y - 14 - (m === 2 ? 3 : 0), x, y - (m === 2 ? 3 : 0), m === 0 ? 6 : m === 1 ? 4 : 1); } }
    const M = q[1] === 'white' ? uRamp('gold') : C; F.p(gA, M[4], [-6, 8, -14, 9, -14, -9, -6, -8], M[1]); F.p(gA, C[5], [10, 9, 13, 5, 13, -6, 10, -10, -4, -10, -7, -6, -7, 6, -4, 9], C[1]); F.p(gA, C[6], [9, 8, 12, 4, -4, 4, -4, 8]); for (let i = -1; i < 2; i++) F.s(gA, C[2], 4, i * 5 - 1, 12, i * 5 - 1, 1); return true; }
  if (n !== 'ghost' && n !== 'oni' && !p.ico) for (let i = -1; i < 2; i++) { const l = 12 + uRnd(i + p.id, f) * 14, b = i * (n === 'knife' ? 3 : 7); F.s(gA, i ? C[5] : '#ffffff', -18, b, -18 - l, b, 1); }
  if (n === 'knife') { const W = uRamp('earth'); F.p(gA, G[6], [24, 0, 12, 5, -4, 5, -4, -4, 14, -4], G[0]); F.p(gA, G[4], [22, -1, -4, -1, -4, -4, 14, -4]); F.p(gA, G[3], [-4, 8, -7, 8, -7, -8, -4, -8], G[0]); F.p(gA, W[3], [-7, 3, -17, 4, -17, -4, -7, -3], W[0]); if (f % 5 === p.id % 5) F.d(gA, '#ffffff', 12, 2, 3); return true; }
  if (n === 'sword') { F.p(gL, C[4], [32, 0, 20, 8, -10, 8, -10, -8, 20, -8]); F.p(gA, C[5], [32, 0, 23, 5, -6, 5, -6, -5, 23, -5], C[1]); F.p(gA, '#ffffff', [28, 0, 21, 2, -6, 2, -6, -2, 21, -2]); F.p(gA, C[4], [-6, 13, -10, 13, -10, -13, -6, -13], C[1]); F.p(gA, C[3], [-10, 3, -20, 3, -20, -3, -10, -3], C[1]); F.d(gA, C[6], -22, 0, 4); return true; }
  if (n === 'rocket') { dropRocket(F, C, f & 1); if (!paused && f % 2) emit('dust', x - F.c * 24, y + 8 - F.s * 24, 10, 1, { spd: 0.4, up: 0.3, life: 14, s: 3 }); return true; }
  if (n === 'feather') { F.p(gA, C[5], [20, 0, 10, 6, -8, 7, -14, 2, -14, -2, -8, -5, 10, -5], C[1]); F.p(gA, C[6], [17, 0, 8, 5, -7, 5, -11, 0]); F.s(gA, '#ffffff', 16, 0, -20, 0, 1); F.s(gA, C[2], -2, 1, -7, 6, 1); F.s(gA, C[2], 5, -1, 1, -5, 1); return true; }
  if (n === 'hoop') { const R = 12, k = Math.max(6, Math.abs(Math.cos(f * 0.4)) * R); gA.fillStyle = C[1]; pxBand(gA, x, y, k + 2, R + 2, 5); gA.fillStyle = C[4]; pxBand(gA, x, y, k, R, 3); gA.fillStyle = C[6]; pxBand(gA, x, y, k, R, 1); gA.fillStyle = f % 4 < 2 ? '#ff4a30' : '#7a1410'; pxDisc(gA, x, y - R, 5); if (f % 4 < 2) light(x, y, 40, '255,90,60', 0.4); return true; } // turning on its edge, the bomb in it blinking
  if (n === 'ghost' || n === 'oni') { F.p(gA, pxTone(C[4], 6), [-2, 12, -22, 9, -40 - (f & 1) * 8, 2, -24, -4, -2, -12]); if (n === 'ghost') F.d(gL, C[3], 0, 0, 14); }
  dropPut(dropPic(n, q[1], n === 'oni' || n === 'robot' || n === 'heart' ? 0 : n === 'star' ? f & 3 : n === 'note' ? 0 : f >> 1 & 3), x, y - (n === 'note' ? Math.abs(Math.sin(f * 0.5)) * 8 : 0)); return true;
}
// ----- on the move's button (js/icons.js) -----
// What move mn throws or calls down, 's' or 'f' (thrown, falling):what:ramp, or '' where that is no single thing.
function dropWhat(mn) { const f = UXF[mn], w = UXS[mn]; return w ? 's:' + w : f && !/^(cloud|gale|snow|eye):/.test(f) ? 'f:' + f.split(',')[0] : ''; }
// Drawn on an icon's canvas g, 32 pixels square, by the same code as in the match with the match's canvases lent out.
function dropIcon(g, w) {
  const q = w.split(':'), T = q[0] === 's' ? UXS : UXF, n = Object.keys(T).find(function (k) { return T[k].split(',')[0] === q[1] + ':' + q[2]; }), A = gA, L = gL, ln = lightsNext.length, k = document.createElement('canvas'), x = 32, y = q[1] === 'drake' || q[1] === 'lance' ? 36 : 27; k.width = k.height = 1;
  gA = g; gL = k.getContext('2d'); g.save(); g.setTransform(0.5, 0, 0, 0.5, 0, 0);
  try { if (q[0] === 's') { const u = /^(fist|robot|note|heart)$/.test(q[1]) ? 0 : -1; dropShot({ mv: { n: n }, x: x + (q[1] === 'knife' ? -5 : q[1] === 'sword' ? -4 : q[1] === 'rocket' ? 3 : 0), y: y + (q[1] === 'knife' ? 4 : q[1] === 'sword' ? 3 : q[1] === 'rocket' ? -4 : 0), vx: 1, vy: u, id: 1, ico: true }, 0); }
    else { const h = 20.1; dropFall({ mv: { n: n }, x: x + (q[1] === 'chess' ? 0 : h * 0.42) + (q[1] === 'rocket' ? 4 : q[1] === 'shell' ? 2 : 0), y: y + h + 8 + (q[1] === 'rocket' ? 8 : q[1] === 'shell' ? 4 : 0), t: 1.5, t0: 30, ico: true }, 0.95, 0); } }
  finally { g.restore(); gA = A; gL = L; lightsNext.length = ln; }
}
// Painted before the match rather than as the first of them is thrown (js/steady.js): what Pokémon u's moves need.
function dropWarm(u, add) {
  (u.mv || []).concat(u.ultMv ? [u.ultMv] : []).forEach(function (m) { const w = m && (UXF[m.n] || UXS[m.n]); if (!w) return; const q = w.split(':'), k = q[0]; if (!DROPG[k] && !/^(orb|bloom|flake|bomb|chess|heart|stone|star)$/.test(k)) return;
    q[1].split(',').forEach(function (pal) { for (let f = 0; f < (k === 'oni' || k === 'note' || k === 'robot' || k === 'heart' ? 1 : k === 'chess' ? 3 : 4); f++) add(function () { dropPic(k, pal, f); }); }); });
}
