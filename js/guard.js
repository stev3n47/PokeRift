'use strict';
// ===== The carver's work (v138): the guardians at each base's gate =====
// Until v138 a bare stone bowl with a flame in it. Now a beast of the yard's own stone sits there, horned, paws before it,
// the team's fire between its horns and its star on its chest. Its eyes follow whoever comes near.
//
// A tower is round, so it can be cast from rings (js/towers.js). A beast is not: it is carved from rounded lumps (GDB) that
// melt a little into each other, seen from the game's own angle as the towers are. Each art pixel looks along that angle for
// the first stone it meets; which way the stone faces there gives its tone, in a few flat facets and never a smooth ramp, and
// its hollows are darker. What is too fine for a lump (nostrils, claws, the star, cracks) is set by hand, pixel by pixel.
// guardPaint is plain arithmetic with no page in it (tests/ground.test.js runs it); the rest draws.
//
// A lump: [what, material, soft, ...]. x is across (every lump is doubled left and right by its |x|), y toward you, z up, in
// art pixels from the middle of its foot. 'e' an ellipsoid: x, y, z, rx, ry, rz. 'c' a rounded rod: x, y, z, x, y, z, r, r2.
// 'd' a round step: z0, z1, r. 'b' the same, set back: z0, z1, r, y.
const GDB = [
  ['d', 'stone', 0, 0, 3, 13.4], ['d', 'stone', 0, 3, 5, 11.4],
  ['e', 'stone', 0.8, 0, -2, 11, 8.2, 6.6, 8.6], // the body, sitting
  ['e', 'stone', 0.7, 7.4, 0.2, 8, 3.6, 5.4, 4.8], // haunches
  ['c', 'stone', 0.5, 3.9, 4, 13, 4.3, 6.4, 7, 2.6, 2.3], ['c', 'stone', 0.3, 4.3, 6.6, 6.4, 4.6, 8.8, 6.2, 2.8, 2.6], // forelegs and paws
  ['e', 'stone', 0.4, 0, 0.6, 27, 10.8, 8, 7.8], // the head
  ['e', 'stone', 0.7, 7.8, 3.4, 23.6, 4.2, 4.4, 4], // cheeks
  ['e', 'stone', 0.5, 0, 8.2, 22.8, 5, 3.8, 3.4], // the muzzle
  ['c', 'stone', 0.3, 1.6, 8.6, 28.4, 8.8, 5, 31.4, 1.7, 2], // a heavy brow
  ['c', 'horn', 0, 8.4, -1, 31, 13, -1.6, 34.4, 3.1, 2.8], ['c', 'horn', 0, 13, -1.6, 34.4, 14.2, -2, 40, 2.8, 2.1], ['c', 'horn', 0, 14.2, -2, 40, 11.6, -2, 45.6, 2.1, 0.6], // horns, up and in about the fire
  ['e', 'stone', 0.4, 11, 0.6, 27, 2.6, 1.6, 2.6], // ears, under the horns
  ['b', 'gold', 0, 33, 36, 6.2, -4], ['b', 'dark', 0, 36, 37, 5, -4] // a bowl behind its brow, for the fire
];
const GDW = 37, GDH = 66, GDX = 18, GDY = 54; // its picture's size and its foot in it
function guardPaint() { const it = guardCast(); let r; do r = it.next(); while (!r.done); return r.value; }
function* guardCast() {
  const W = GDW, H = GDH, N = W * H, m = new Uint8Array(N), n = new Int8Array(N), dep = new Float32Array(N).fill(-99), M = {}; TWM.forEach(function (k, i) { M[k] = i + 1; });
  let hm = null; // the material of the nearest lump
  const F = function (x, y, z) { let d = 99; hm = null; const ax = Math.abs(x);
    for (let i = 0; i < GDB.length; i++) { const L = GDB[i]; let q;
      if (L[0] === 'e') { const a = (ax - L[3]) / L[6], b = (y - L[4]) / L[7], c = (z - L[5]) / L[8], k = Math.sqrt(a * a + b * b + c * c); q = (k - 1) * Math.min(L[6], L[7], L[8]); }
      else if (L[0] === 'c') { const vx = L[6] - L[3], vy = L[7] - L[4], vz = L[8] - L[5], t = Math.max(0, Math.min(1, ((ax - L[3]) * vx + (y - L[4]) * vy + (z - L[5]) * vz) / (vx * vx + vy * vy + vz * vz))); q = Math.hypot(ax - L[3] - vx * t, y - L[4] - vy * t, z - L[5] - vz * t) - (L[9] + (L[10] - L[9]) * t); }
      else q = Math.max(Math.hypot(x, y - (L[6] || 0)) - L[5], L[3] - z, z - L[4]);
      const s = L[2]; if (q < d) hm = L[1]; if (s && d < 90) { const h = Math.max(0, Math.min(1, 0.5 + (d - q) / (2 * s))); d = d * (1 - h) + q * h - s * h * (1 - h); } else d = Math.min(d, q); }
    return d; };
  const LX = -0.52, LY = 0.42, LZ = 0.74;
  for (let sy = 0; sy < H; sy++) { if (sy && sy % 2 === 0) yield; for (let sx = 0; sx < W; sx++) { const x = sx - GDX, g = sy - GDY, i = sy * W + sx;
    for (let z = Math.min(48, 14 * TWSQ - g), d = 0; z >= 0 && g + z > -13 * TWSQ; z -= Math.max(0.5, d * 0.34)) { let y = (g + z) / TWSQ; d = F(x, y, z); if (d > 0) continue; while (F(x, (g + z + 0.5) / TWSQ, z + 0.5) <= 0) z += 0.5; d = F(x, y = (g + z) / TWSQ, z); const mt = hm, e = 0.7, d0 = d; // (as far on, each time, as the nearest stone allows)
      let nx = F(x + e, y, z) - F(x - e, y, z), ny = F(x, y + e, z) - F(x, y - e, z), nz = F(x, y, z + e) - F(x, y, z - e); const q = Math.hypot(nx, ny, nz) || 1; nx /= q; ny /= q; nz /= q;
      const fx = Math.round(nx * 2.4) / 2.4, fy = Math.round(ny * 2.4) / 2.4, fz = Math.round(nz * 2.4) / 2.4, fl = Math.hypot(fx, fy, fz) || 1, lit = (fx * LX + fy * LY + fz * LZ) / fl; // flat facets
      const oc = Math.max(0, Math.min(1, (F(x + nx * 3, y + ny * 3, z + nz * 3) - d0) / 3)); // how open the air is before it: a hollow is dark
      let t = 2.2 + 2.9 * lit - 2.2 * (1 - oc), mat = mt === 'horn' ? 'stone' : mt; dep[i] = g + z;
      if (mt === 'horn') { const h = z + Math.abs(x) * 0.3; if (z > 40.5) { mat = 'gold'; t += 0.7; } else if (z > 39.5) t -= 1.4; else t += (Math.floor(h / 2.6) & 1 ? 0.5 : -0.5) + 0.4; } // ringed, their tips of gold
      else if (mt === 'gold') t += 0.6; else if (mt === 'dark') { mat = gHash(sx >> 1, sy, 12) < 0.4 ? 'dark' : 'glow'; t = mat === 'dark' ? 2 : 3 + gHash(sx, sy, 13) * 2; }
      else { const c = gHash(Math.floor((x + 40) / 3), Math.floor((sy + 5) / 3), 14); t += c < 0.16 ? -0.5 : c > 0.88 ? 0.5 : 0; // hewn, not cast
        if (z < 5) { const a = (Math.atan2(y, x) / 6.283185 + 1) * 11 + (z < 3 ? 0 : 0.5), o = a - Math.floor(a); if (nz < 0.6 && (o < 0.12)) t -= 1.3; if (nz > 0.6) t = 4.4 + (oc < 0.8 ? -1.8 : 0); else if (z === 0 || z === 3) t -= 0.6; }
        const w = GRD.noise(x / 5 + 40, (g + z * 0.4) / 5 + 40, 15); if (w > (z < 6 ? 0.62 : nz > 0.6 ? 0.72 : 0.9) && z < 33 && (y < 3 || z < 5)) { mat = 'moss'; t = 1.6 + 2.6 * Math.max(0, lit) + (gHash(sx, sy, 16) < 0.25 ? 1 : 0); } }
      m[i] = M[mat]; n[i] = Math.max(1, Math.min(6, Math.round(t))); break; } } }
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (!m[i]) continue; const d = dep[i]; if (dep[i + 1] > d + 4 || dep[i - 1] > d + 4 || dep[i + W] > d + 5) n[i] = Math.max(0, n[i] - 2); } // what stands before another part darkens it at the edge
  // by hand, over the stone: rows of a picture, each letter a material and a tone; x across from the middle, z up
  const ink = { '#': ['stone', 0], 'd': ['stone', 1], 's': ['stone', 2], 'l': ['stone', 5], 'w': ['stone', 6], 'g': ['gold', 3], 'G': ['gold', 5], 'o': ['gold', 1], 't': ['tile', 2], 'T': ['tile', 4], 'W': ['tile', 6], 'b': ['dark', 0] };
  const set = function (x, z, rows) { rows.forEach(function (r, j) { for (let k = 0; k < r.length; k++) { const c = ink[r[k]], i = (GDY - z + j) * W + GDX + x + k; if (c && m[i]) { m[i] = M[c[0]]; n[i] = c[1]; } } }); };
  guardFace(set);
  const o = m.slice(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (o[i]) continue; const q = (x && o[i - 1]) || (x < W - 1 && o[i + 1]) || (y && o[i - W]) || (y < H - 1 && o[i + W]); if (q) { m[i] = q === M.moss ? M.stone : q; n[i] = 0; } }
  return { w: W, h: H, ax: GDX, ay: GDY, m: m, n: n };
}
function guardFace(set) {
  set(-8, 25, ['##...........##', '####.......####', '.#####...#####.', '.####.....####.', '..dd.......dd..']); // the hollows of its eyes (the light in them is drawn live: guardEyes)
  set(-2, 20, ['dl.ld', '#####', '.###.']); set(-4, 17, ['d...d...d', '.#######.', '..wd.dw..']); // nose; mouth and fangs
  set(-3, 13, ['ooooooo', 'ogtTtgo', 'gtTWTtg', 'ogTWTgo', 'gttTttg', '.ogtgo.', '..ogo..']); // the star on its chest
  set(-7, 1, ['d.d.d', 'd.d.d']); set(3, 1, ['d.d.d', 'd.d.d']); // claws
}
// ----- drawn -----
// The fire is drawn in slices, each a little further downwind than the one below, so it leans; a blaze (k over 1) is taller.
const GDFIRE = 37; // where its fire sits, up from the foot
function guardFire(team, X, Y, f, lean, k) {
  const F = bzFlame(team, f), n = 6, h = F.h / n; let y1 = Y + 2; const W = F.w * 2;
  for (let i = 0; i < n; i++) { const sy = F.h - (i + 1) * h, y0 = Y + 2 - Math.round((i + 1) * h * k), dx = Math.round(lean * i * i * 0.22); ctx.drawImage(F.c, 0, sy, F.w, h, (X - F.ax + dx) * 2, y0 * 2, W, (y1 - y0) * 2); y1 = y0; }
}
// What a guardian remembers, never on the match's own state: how far its fire blazes and leans, where it looks, its next blink.
const GDA = new WeakMap(); let gdCheer = [-1e9, -1e9]; // when each team last had something to roar about
function guardCheer(team) { if (team === 0 || team === 1) gdCheer[team] = S.t; }
function drawGuard(d, t) {
  const X = Math.round(d.x / 2), Y = Math.round(d.y / 2), C = BZFIRE[d.team], H = S.human; let a = GDA.get(d); if (!a) GDA.set(d, a = { k: 1, lean: 0, ex: 0, ey: 0, hot: 0, blink: 200 + (X * 7 + Y) % 240, t: t });
  const T = st.calm ? 0 : t, gu = st.calm ? 0 : twGust(d.x, d.y, t), since = t - gdCheer[d.team], roar = since >= 0 && since < 90 ? 1 - since / 90 : 0;
  if (!paused && t !== a.t) { // who is near: it watches the closest, an enemy first; one rushing past drags the fire after it
    a.t = t; let bd = 1e9, w = null, pull = 0; for (let i = 0; i < S.mons.length; i++) { const u = S.mons[i]; if (u.dead || (u.team !== H.team && hidden(S, H.team, u))) continue; const q = Math.hypot(u.x - d.x, u.y - d.y); if (q < 340) { const e = q - (u.team !== d.team ? 200 : 0); if (e < bd) { bd = e; w = u; } if (q < 130 && (u.moving || u.dash)) pull += (u.dash ? 3.4 : 1.9) * Math.sign(u.fx || 0) * (1 - q / 170); } }
    a.ex = w ? clamp(Math.round((w.x - d.x) / 70), -1, 1) : 0; a.ey = w ? (w.y - d.y > 60 ? 1 : 0) : 0; const foe = w && w.team !== d.team;
    a.hot += ((foe ? 1 : 0) - a.hot) * 0.08; a.lean += ((st.calm ? 0 : clamp(0.9 * gu + pull, -2.6, 2.6)) - a.lean) * 0.14; const kt = 1 + 0.1 * gu + 0.22 * a.hot + 0.75 * roar; a.k += (kt - a.k) * (kt > a.k ? 0.3 : 0.07); if (--a.blink < -7) a.blink = 170 + Math.random() * 260;
    if (!st.calm && Math.random() < 0.03 + 0.1 * gu + 0.15 * a.hot + 0.7 * roar) emit('spark', d.x + a.lean * 6, d.y, 92, roar ? 2 : 1, { spd: 0.4 + roar, up: 1.6 + roar, life: 28, jx: 12, c: C[3] });
    if (since === 0) emit('fire', d.x, d.y, 86, 10, { spd: 1.2, up: 2.2, life: 30, s: 5, jx: 14, c: C[3] }); }
  const P = guardPic(d.team); twPut(guardShade(), X, Y);
  twPut(P, X, Y); guardFire(d.team, X, Y - GDFIRE, Math.floor(T / (roar ? 3 : 4) + X) % BZN, a.lean, a.k);
  guardEyes(X, Y, C, a, roar);
  if (!paused) light(d.x + a.lean * 6, d.y - 92, 96 + 46 * (a.k - 1), d.team ? '255,150,60' : '90,200,255', 0.3 + 0.05 * Math.sin(t * 0.3 + d.y) + 0.12 * gu + 0.3 * roar);
}
// Its eyes: coals in their hollows that turn to whoever is near, narrow at a foe, close now and then, and blaze when its team roars.
function guardEyes(X, Y, C, a, roar) {
  const shut = a.blink < 0 && !roar ? (a.blink > -2 || a.blink < -5 ? 1 : 2) : 0, thin = a.hot > 0.5 && !roar; if (shut === 2) return;
  [[-6, 0], [3, 1]].forEach(function (e) { const x = X + e[0], y = Y - 23, h = shut || thin ? 1 : 2, c0 = roar || thin ? C[4] : C[3], px = x + 1 + a.ex + (e[1] ? 0 : 0); pxBox(ctx, x, y + (h === 1 ? 1 : 0), 4, h, C[2]); pxBox(ctx, px, y + (h === 1 ? 1 : a.ey), 2, h === 1 ? 1 : h - a.ey, c0); pxBox(ctx, px + (a.ex > 0 ? 1 : 0), y + (h === 1 ? 1 : a.ey), 1, 1, C[5]); });
  if (!paused && (TODK > 0.3 || roar || thin)) light(X * 2, (Y - 22) * 2, 34, C === BZFIRE[1] ? '255,150,60' : '90,200,255', 0.1 + 0.12 * Math.max(TODK, roar));
}
let GDP = null; // the carving, kept until both teams have theirs
let GDJ = null; function guardSlice() { if (GDP) return true; if (!GDJ) GDJ = guardCast(); const r = GDJ.next(); if (r.done) { GDP = r.value; GDJ = null; } return r.done; }
function guardPic(team) { const k = 'g' + team; if (TWK[k]) return TWK[k]; while (!guardSlice()); return (TWK[k] = { c: twCanvas(GDP, team), w: GDP.w, h: GDP.h, ax: GDP.ax, ay: GDP.ay }); }
// Its shadow, carried along the sun a height at a time, as a tower's is.
function guardShade() {
  if (TWK.gs) return TWK.gs; const W = 46, H = 34, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = H; g.fillStyle = '#141a30';
  for (let z = 0; z < 44; z++) { const r = z < 5 ? 13.4 : z < 19 ? 10 : z < 33 ? 11 : 0, cx = 15 + z * 0.33, cy = 11 + z * 0.276, sq = z < 5 ? TWSQ : 0.5; if (r) for (let y = Math.ceil(cy - r * sq); y <= cy + r * sq; y++) { const w = r * Math.sqrt(Math.max(0, 1 - (y - cy) * (y - cy) / (r * r * sq * sq))); g.fillRect(Math.round(cx - w), y, Math.round(w * 2), 1); } else { g.fillRect(Math.round(cx - 14), Math.round(cy), 3, 1); g.fillRect(Math.round(cx + 12), Math.round(cy), 3, 1); } }
  const q = document.createElement('canvas'), G = q.getContext('2d'); q.width = W; q.height = H; G.globalAlpha = 0.26; G.drawImage(c, 0, 0); return (TWK.gs = { c: q, w: W, h: H, ax: 15, ay: 11 });
}
function guardWarm(add) { add(function () { if (!TWK.g0 || !TWK.g1) { if (masonHas('g')) return WAIT; if (!guardSlice()) return AGAIN; } guardPic(0); guardPic(1); GDP = null; guardShade(); }); }

// ===== The wild places (v138): the boss dens' seals and the camps' nests =====
// Until v138 a den was a blank patch of paving and a camp a bare patch of earth, with only a number on them to say when
// something would come. A den's rock now has a great seal cut into it, eight runes round a ring. They light one after
// another as its boss's time comes, burn while it is there and go out as it falls: from the edge of the screen you can see
// how near it is. A camp has a nest of woven straw, trodden earth with claw marks, and tracks in and out; the straw stirs a
// few seconds before its Pokémon are back. Both are painted once into the map (js/ground.js); only what moves is drawn live.
const RUNES = ['..#..,.###.,#.#.#,..#..,..#..,..#..,.###.', '#.#.#,#.#.#,#.#.#,.#.#.,.....,#####,..#..', '..#..,.#.#.,#...#,.#.#.,..#..,.#.#.,#...#', '.#...,#.#.#,...#.,.....,.#...,#.#.#,...#.', '#.#.#,#.#.#,.###.,..#..,..#..,..#..,..#..', '.###.,#..#.,#.#..,#.#..,#.#..,#..#.,.###.', '#...#,.#.#.,..#..,.#.#.,#...#,#####,.....', '..#..,.##..,.###.,##.##,#...#,##.##,.###.'].map(function (r) { return r.split(','); });
const DENR = [45, 38, 33, 17], DENY = 0.82; // its ring's edge, its runes' ring, the inner ring, the hearth; how round it lies
function denRune(i) { const a = i / 8 * 6.283185 - 1.570796; return [Math.round(Math.cos(a) * 39.5), Math.round(Math.sin(a) * 39.5 * DENY)]; }
function denPaint(g, cx, cy) { // cut into the rock: a groove is dark, darkest on the side the sun can't reach, with a lit lip beyond it
  const R = 50, cut = new Uint8Array((R * 2 + 1) * (R * 2 + 1)), W = R * 2 + 1, at = function (x, y) { return x < -R || y < -R || x > R || y > R ? 0 : cut[(y + R) * W + x + R]; };
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const r = Math.hypot(x, y / DENY), a = Math.atan2(y / DENY, x) / 6.283185 * 16 + 16.5, f = Math.abs(a - Math.floor(a) - 0.5) * 6.283185 * r / 16, odd = Math.floor(a) & 1; if ((r >= 45 && r < 47) || (r >= 32.5 && r < 33.6) || (r >= 16 && r < 18) || (odd && r > 20 && r < 30 && f < 1.4 * (30 - r) / 10 + 0.3) || (odd && r > 35.5 && r < 43 && f < 0.6)) cut[(y + R) * W + x + R] = 1; }
  for (let i = 0; i < 8; i++) { const p = denRune(i); RUNES[i].forEach(function (r, j) { for (let k = 0; k < 5; k++) if (r[k] === '#') cut[(p[1] - 3 + j + R) * W + p[0] - 2 + k + R] = 1; }); }
  // the seal's own dressed stone under it: wedges between the spokes, each a tone of its own, worn, with moss at its edge
  const S5 = ['#4b4e60', '#5c6072', '#6d7284', '#7e8493', '#9096a2', '#a6abb2'], MO = ['#3b7a4c', '#55984f', '#78b658'];
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const r = Math.hypot(x, y / DENY); if (r >= 48) continue; const a = Math.atan2(y / DENY, x) / 6.283185 * 8 + 8.5, band = r < 16 ? 0 : r < 33 ? 1 : r < 45 ? 2 : 3, id = gHash(Math.floor(a), band, 22), nz = GRD.noise((cx + x) / 6, (cy + y) / 5, 23), h = gHash(x + cx, y + cy, 24);
    let t = (band === 0 ? 1.9 : band === 3 ? 3.7 : 2.7) + (id < 0.3 ? -0.5 : id > 0.7 ? 0.5 : 0) + (nz - 0.5) * 1.7 + (h < 0.05 ? -1 : h > 0.96 ? 1 : 0); const ms = GRD.noise((cx + x) / 9 + 30, (cy + y) / 8, 25) + (r > 40 ? 0.1 : r > 30 ? 0.03 : -0.2);
    if (r >= 47) { if (x + y < 0) continue; g.fillStyle = '#3c3f52'; } else g.fillStyle = ms > 0.74 ? MO[h < 0.3 ? 0 : h > 0.8 ? 2 : 1] : S5[Math.max(0, Math.min(5, Math.round(t)))]; g.fillRect(cx + x, cy + y, 1, 1); }
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const c = at(x, y), l = at(x - 1, y - 1) || at(x, y - 1), w = gHash(x + cx, y + cy, 21);
    if (c && w > 0.05) { g.fillStyle = l ? 'rgba(34,36,56,.62)' : 'rgba(20,22,40,.82)'; g.fillRect(cx + x, cy + y, 1, 1); } else if (!c && l) { g.fillStyle = 'rgba(236,238,232,.34)'; g.fillRect(cx + x, cy + y, 1, 1); } }
}
const STRAW = ['#3c2a1e', '#63472a', '#8a6634', '#b08c46', '#d0b05c', '#e8d086', '#f6eab0'];
function nestPaint(g, cx, cy, rx, ry, seed) { // a ring of straw woven over and under, a hollow in it lined with leaves
  for (let y = -ry - 3; y <= ry + 4; y++) for (let x = -rx - 3; x <= rx + 3; x++) { const a = Math.atan2(y / ry, x / rx), rag = (gHash(Math.floor((a + 4) * 7), 1, seed) - 0.5) * 0.12, r = Math.hypot(x / rx, y / ry) + rag; if (r > 1.16) continue; const X = cx + x, Y = cy + y;
    if (r > 1) { if (x + y > 0) { g.fillStyle = 'rgba(40,24,30,.36)'; g.fillRect(X, Y, 1, 1); } continue; }
    let t, C = STRAW; const h = gHash(x + 60, y + 60, seed);
    if (r < 0.56) { t = r > 0.44 && x + y * 1.4 < 0 ? 1 : 2 + (GRD.noise(X / 3, Y / 2.4, seed) > 0.55 ? 1 : 0); if (h < 0.09) { C = h < 0.05 ? ['', '#2f6b3c', '#3f8344', '#62a24c'] : ['', '#8a4a24', '#b06a2c', '#d08a3a']; t = Math.min(3, t); } } // the lining, darker under the near lip of the rim
    else { const q = (r - 0.56) / 0.44, wv = Math.sin(a * 15 + seed) * 0.5, k = Math.floor(q * 4 + wv * 0.7 + 1), s = (a / 6.283185 + 1) * (17 + k * 3) + gHash(k, 2, seed) * 5, id = Math.floor(s), f = s - id, up = gHash(id, k, seed + 1); // strands, each a little over or under its neighbours
      const slope = Math.cos(q * 3.1416), sun = -(Math.cos(a) * 0.6 + Math.sin(a) * 0.8) * -slope; t = 3.4 + sun * 1.3 + (up < 0.3 ? -0.8 : up > 0.72 ? 0.9 : 0) - (f < 0.13 ? 1.5 : 0) - (q > 0.9 ? 0.9 : 0); }
    g.fillStyle = C[Math.max(C === STRAW ? 0 : 1, Math.min(C.length - 1, Math.round(t)))]; g.fillRect(X, Y, 1, 1); }
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + gHash(i, 3, seed), x = Math.round(cx + Math.cos(a) * (rx + 1)), y = Math.round(cy + Math.sin(a) * (ry + 1)), o = Math.cos(a) < 0 ? -1 : 1, L = 3 + (gHash(i, 4, seed) * 4 | 0), v = gHash(i, 5, seed) - 0.6; for (let k = 0; k < L; k++) { g.fillStyle = STRAW[k < 2 ? 3 : 5 - (i & 1)]; g.fillRect(x + o * k, y + Math.round(k * v), 1, 1); } } // loose ends
}
// The ground about a nest: three claws drawn through the earth, here and there, and prints that lead away over the grass.
function campPaint(g, cx, cy, w, big, seed) {
  for (let i = 0; i < 3; i++) { const a = [2.55, 0.35, -0.7][i] + gHash(i, 6, seed) * 0.4, x0 = cx + Math.cos(a) * w * 0.78, y0 = cy + Math.sin(a) * w * 0.52, s = i & 1 ? -1 : 1; for (let c = 0; c < 3; c++) for (let k = 0; k < (big ? 9 : 7) - (c === 1 ? 0 : 2); k++) { const x = Math.round(x0 + c * 3 + s * k * 0.6), y = Math.round(y0 + k + (c === 1 ? -1 : 0)); g.fillStyle = 'rgba(66,38,34,.7)'; g.fillRect(x, y, 1, 1); g.fillStyle = 'rgba(255,226,170,.4)'; g.fillRect(x + 1, y, 1, 1); } }
  [0.9, 3.7].forEach(function (a0, j) { let a = a0 + (gHash(j, 7, seed) - 0.5), x = cx + Math.cos(a) * w * 0.62, y = cy + Math.sin(a) * w * 0.42; for (let k = 0; k < 9; k++) { a += (gHash(j * 9 + k, 8, seed) - 0.5) * 0.4; x += Math.cos(a) * 6.5; y += Math.sin(a) * 5; const s = k & 1 ? 1 : -1, X = Math.round(x - Math.sin(a) * 2.5 * s), Y = Math.round(y + Math.cos(a) * 2 * s); g.fillStyle = 'rgba(38,34,30,' + (0.4 - k * 0.03).toFixed(2) + ')'; g.fillRect(X, Y, 3, 2); g.fillRect(X, Y - 2, 1, 1); g.fillRect(X + 2, Y - 2, 1, 1); if (big) g.fillRect(X + 1, Y - 3, 1, 1); } });
  nestPaint(g, Math.round(cx), Math.round(cy), big ? 23 : 18, big ? 15 : 12, seed);
}
// A river crab's burrow (v155), on its sandbar: the hole with the sand it threw up round it, the little balls of sand a crab
// rolls and leaves in rings about its door, its prints down to the water, and what the river washed up.
const CRSAND = ['#5a3f36', '#8c6846', '#b98f5c', '#dcb97e', '#f0d8a2', '#fff0cc'];
function crabPaint(g, cx, cy, seed) {
  const dot = function (x, y, c, w, h) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w || 1, h || 1); }, S5 = CRSAND;
  for (let j = 0; j < 2; j++) { let a = j ? 3.5 : 0.35, x = cx + Math.cos(a) * 12, y = cy + Math.sin(a) * 7; for (let k = 0; k < 5; k++) { a += (gHash(j * 9 + k, 3, seed) - 0.5) * 0.5; x += Math.cos(a) * 3; y += Math.sin(a) * 2; const nx = -Math.sin(a) * 2.6, ny = Math.cos(a) * 2; dot(x + nx, y + ny, 'rgba(90,60,44,.55)'); dot(x - nx, y - ny, 'rgba(90,60,44,.55)'); dot(x + nx * 0.5 + 1, y + ny * 0.5, 'rgba(90,60,44,.4)'); } } // side by side, as it walks
  for (let q = 0; q < 2; q++) for (let i = 0, n = q ? 17 : 11; i < n; i++) { const a = i / n * 6.283 + gHash(i, q, seed) * 0.35, r = q ? 1 : 0.72, h = gHash(i, 5 + q, seed); if (h < 0.24 || Math.sin(a) > 0.86) continue; const x = cx + Math.cos(a) * 18 * r, y = cy + 1 + Math.sin(a) * 11 * r; dot(x, y + 1, S5[1], 2, 1); dot(x, y, S5[3], 2, 1); dot(x, y, S5[5]); }
  for (let y = -7; y <= 7; y++) for (let x = -10; x <= 10; x++) { const r = Math.hypot(x / 9.6, y / 6.4) + (gHash((Math.atan2(y, x) + 4) * 4 | 0, 1, seed) - 0.5) * 0.14, d = Math.hypot(x / 5.4, (y - 0.5) / 3.3); if (r > 1) { if (r < 1.18 && x + y > 1) dot(cx + x, cy + y, 'rgba(90,60,44,.5)'); continue; }
    if (d < 1) { dot(cx + x, cy + y, d > 0.72 && y > 0.5 ? '#6e4a3c' : y < -1 || d < 0.6 ? '#1c1424' : '#34222e'); continue; } // the hole, a little light on its far lip
    const slope = (x * 0.6 + y * 0.9) / 7 * (r > 0.78 ? 1 : -0.7), t = 3.4 - slope * 2.6 + (gHash(x + 40, y + 40, seed) - 0.5) * 0.9; dot(cx + x, cy + y, S5[Math.max(1, Math.min(5, Math.round(t)))]); }
  [[-17, 7, 0], [15, -8, 1], [19, 5, 2]].forEach(function (p) { const x = cx + p[0], y = cy + p[1]; dot(x, y + 2, 'rgba(90,60,44,.5)', 4, 1); // a scallop, a whelk, a pebble
    if (p[2] === 0) { dot(x, y, '#ffd9d0', 4, 2); dot(x + 1, y - 1, '#fff4ec', 2, 1); dot(x + 1, y, '#e88f86'); dot(x + 3, y, '#e88f86'); dot(x + 1, y + 1, '#c9645e', 2, 1); } else if (p[2] === 1) { dot(x, y, '#f4e2c0', 3, 2); dot(x + 1, y - 1, '#fff8e4', 2, 1); dot(x + 3, y + 1, '#b98a5a'); dot(x + 1, y, '#c99a66'); } else { dot(x, y, '#7e8493', 3, 2); dot(x, y - 1, '#b4bac2', 2, 1); } });
}
// ----- what moves there -----
const DENC = { gold: ['#8a4a1e', '#ffb83c', '#fff0b0', '255,190,80'], dragon: ['#1c4a9a', '#5ab4ff', '#dcf6ff', '110,190,255'], legend: ['#1a6a4a', '#5cf0a0', '#e4ffe8', '110,255,170'] }, DENM = new WeakMap();
function runePic(k, i, lv) { // a lit rune, a glow of its deepest tone about it
  const id = 'r' + k + i + lv; if (TWK[id]) return TWK[id]; const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 7; c.height = 9; [0, lv].forEach(function (q) { g.fillStyle = DENC[k][q]; RUNES[i].forEach(function (r, j) { for (let x = 0; x < 5; x++) if (r[x] === '#') { if (q) g.fillRect(x + 1, j + 1, 1, 1); else { g.fillRect(x, j + 1, 3, 1); g.fillRect(x + 1, j, 1, 3); } } }); }); return (TWK[id] = { c: c, w: 7, h: 9, ax: 3, ay: 4 }); }
// ----- back to the nest (v156) -----
// A camp's Pokémon climbs out of its straw and hops onto it (until v156 it was simply there from one moment to the next).
// A boss comes down onto its stone circle, its shadow growing under it: most drop out of the sky and shake the ground,
// Dragonite and Rayquaza glide.
const RISE = { camp: 24, drop: 34, glide: 58, apart: 5 }, GLIDE = { dragon: 1, legend: 384 }, LANDED = new WeakSet(), CAMPIN = new WeakMap(); // CAMPIN: when each camp last came back
// How far below (more than 0) or above (less) where it stands a Pokémon h tall is, q ticks after it set out.
function riseAt(kind, q, h) {
  const k = clamp(q / RISE[kind], 0, 1), e = 1 - k; if (kind === 'glide') return -Math.round(h * 2.6 * e * e / 2) * 2; if (kind === 'drop') return -Math.round(520 * (1 - k * k) / 2) * 2;
  if (k < 0.5) return Math.round((h - (h + 24) * (1 - (1 - k * 2) * (1 - k * 2))) / 2) * 2; const j = k * 2 - 1; return -Math.round(24 * (1 - j * j) / 2) * 2;
}
// How a wild Pokémon is arriving, or null: [which way, how many ticks ago it set out]
const DRQ = ['', 0];
function denWay(u, t) {
  const cp = u.k === 'wild' && u.camp !== undefined ? S.camps[u.camp] : null, at = cp ? CAMPIN.get(cp) : undefined; if (at === undefined || t - at > 90 || u.dead || st.calm || cp.c.sz === 'crab') return null;
  DRQ[0] = !u.boss ? 'camp' : cp.c.boss === 'dragon' || GLIDE[cp.c.boss] === u.M.dex ? 'glide' : 'drop'; DRQ[1] = t - at - (u.boss ? 0 : (u.id % 3) * RISE.apart); return DRQ;
}
function denLate(u, t) { const w = denWay(u, t); return !!w && w[1] < RISE[w[0]] * (u.boss ? 1 : 0.5); } // not all there yet: its bar waits
// How far off its place it is drawn now, h tall in world units: 0 once it has landed, in the dust it throws up.
function denRise(u, t, h) {
  const w = denWay(u, t); if (!w) return 0; const kind = w[0], q = w[1]; if (q < RISE[kind]) { if (kind === 'camp' && q === 5 && !paused) foStraw(u.x); return riseAt(kind, q, h); }
  if (paused || LANDED.has(u)) return 0; LANDED.add(u); if (q > RISE[kind] + 12) return 0; const n = kind === 'camp' ? 6 : 16, r = kind === 'camp' ? 14 : 44, hard = kind === 'drop'; u.sq = hard ? 0.3 : kind === 'glide' ? 0.12 : 0.24;
  for (let k = 0; k < n; k++) { const a = k * 6.2832 / n; emit('dust', u.x + Math.cos(a) * r, u.y + 4 + Math.sin(a) * r * 0.6, 1, 1, { dir: a, arc: 0.2, spd: hard ? 5 : kind === 'glide' ? 3 : 2, life: n > 6 ? 34 : 22, s: n > 6 ? 7 : 5 }); }
  if (hard) { trauma = Math.max(trauma, 0.42); emit('debris', u.x, u.y + 4, 6, 14, { spd: 4.4, up: 4.6, life: 46, s: 5, jx: 70, c: '#6e6a78' }); vfxPush({ k: 'ripple', x: u.x, y: u.y + 4, r: 120, life: 18, max: 18 }); sfx('crumble'); } else if (kind === 'glide') trauma = Math.max(trauma, 0.12);
  return 0;
}
// ----- a wave sets out (v157) -----
// Minions leap out of their base's core one after another, white for a moment as they leave it, and land in a puff of
// whatever they land on, while its crystal flares (until v157 a wave was simply there). Only the drawing: they are on
// their way by the rules from the first tick, so each comes down where it has got to.
const MARCH = { hop: 24, apart: 5, high: 52, door: 26 }, MINOUT = new WeakMap(), MARCHN = { S: null, n: 0 }, MOF = { x: 0, y: 0, z: 0, k: 0 };
function marchFrame() { // every frame: has a wave set out?
  if (MARCHN.S !== S) { MARCHN.S = S; MARCHN.n = S.wave; } if (MARCHN.n === S.wave) return; MARCHN.n = S.wave; const at = S.nextWave - WAVE_EVERY, C = [], I = {}; if (st.calm || S.t - at > 20 || S.t < at) return;
  for (let i = 0; i < S.structs.length; i++) { const s = S.structs[i]; if (s.k === 'core' && !s.dead) { C[s.team] = s; s.crF = S.t; } }
  for (let i = 0; i < S.units.length; i++) { const u = S.units[i]; if (u.k !== 'min' || u.dead || !C[u.team] || MINOUT.has(u) || dist(u, C[u.team]) > 420) continue; const l = u.team + ':' + (u.ln || 0), n = I[l] = (I[l] || 0) + 1; MINOUT.set(u, { t: at + (n - 1) * MARCH.apart, c: C[u.team], in: false }); }
}
function marchLate(u, t) { const m = MINOUT.get(u); return !!m && !m.in && t - m.t < MARCH.hop; } // still in the air: its bar waits
// Where a minion on its way out is drawn, from where it stands: { x, y, z (up), k (0 to 1; below 0: still inside) }, or null once it has landed
function marchOff(u, t) {
  const m = MINOUT.get(u); if (!m || m.in || u.dead) return null; const k = (t - m.t) / MARCH.hop; if (k >= 1 || k < -4) { if (paused) return null; m.in = true; if (k > 1.6 || k < 0) return null; u.sq = u.big ? 0.3 : 0.22; const n = u.big ? 8 : 5; for (let i = 0; i < n; i++) { const a = i * 6.2832 / n + 0.4; emit('dust', u.x + Math.cos(a) * u.r * 0.8, u.y + 3 + Math.sin(a) * u.r * 0.45, 1, 1, { dir: a, arc: 0.25, spd: u.big ? 2.8 : 1.9, life: 20, s: u.big ? 6 : 4 }); } foHop(u.x, u.y, u.big); return null; }
  const e = 1 - Math.max(0, k); MOF.x = Math.round((m.c.x - u.x) * e / 2) * 2; MOF.y = Math.round((m.c.y + 10 - u.y) * e / 2) * 2; MOF.z = Math.round((MARCH.high * 4 * k * e + MARCH.door * e) / 2) * 2; MOF.k = k; return MOF;
}
function strawUp(c, n, spd, up) { for (let k = 0; k < n; k++) emit('straw', c.x, c.y + 6, 4, 1, { spd: spd, up: up, life: 62, s: 3, jx: 34, jy: 16, c: STRAW[3 + k % 3] }); }
function drawDens(t) {
  for (let i = 0; i < S.camps.length; i++) { const cp = S.camps[i], c = cp.c, vis = seen(c.x, c.y, 120); let m = DENM.get(cp); // (who comes and goes is kept track of out of sight too)
    if (!m) DENM.set(cp, m = { from: S.t < cp.at && cp.at < 1e11 ? clamp(cp.at - (c.boss && rift(S) ? RIFT.boss[c.boss] : wildOf(S, c)).again, 0, S.t) : S.t, up: cp.alive > 0, out: -1e9 }); // a match picked up again: the wait began one respawn before it ends
    const up = cp.alive > 0; if (up !== m.up) { m.up = up; if (up) CAMPIN.set(cp, S.t); if (!up) { m.from = m.out = S.t; } else if (vis && !paused && c.sz === 'crab') { for (let k = 0; k < 7; k++) emit('dust', c.x + Math.cos(k * 0.9) * 18, c.y + 8 + Math.sin(k * 0.9) * 11, 0, 1, { dir: k * 0.9, arc: 0.3, spd: 4.2, life: 24, s: 5 }); for (let k = 0; k < 14; k++) emit('debris', c.x, c.y, 8, 1, { spd: 2.8, up: 4.4, life: 40, s: 4.6, jx: 14, c: CRSAND[1 + k % 3] }); trauma = Math.max(trauma, 0.12); } else if (vis && !paused && c.sz !== 'boss') { strawUp(c, 22, 2.8, 3.6); for (let k = 0; k < 6; k++) emit('dust', c.x + Math.cos(k * 1.05) * 26, c.y + 8 + Math.sin(k * 1.05) * 14, 0, 1, { dir: k * 1.05, arc: 0.3, spd: 2.6, life: 24, s: 5 }); } }
    if (!vis) continue; const left = cp.at > 1e11 ? -1 : cp.at - S.t;
    if (c.sz === 'crab') { if (!up && left > 0 && left < 300 && !paused && !st.calm && Math.random() < 0.05 + 0.3 * (1 - left / 300)) { emit('debris', c.x, c.y + 2, 5, 1, { spd: 1.3, up: 2.9, life: 28, s: 4, jx: 8, c: CRSAND[1 + (Math.random() * 2 | 0)] }); if (left < 90 && Math.random() < 0.3) emit('dust', c.x, c.y + 4, 2, 1, { spd: 1.2, up: 0.5, life: 24, s: 6, jx: 12 }); } continue; } // it is digging its way up
    if (c.sz !== 'boss') { if (!up && left > 0 && left < 240 && !paused && !st.calm) { if (Math.random() < 0.06 + 0.3 * (1 - left / 240)) { strawUp(c, left < 60 ? 2 : 1, 1.1, 2.6); if (left < 90 && Math.random() < 0.25) emit('dust', c.x, c.y + 6, 2, 1, { spd: 1, up: 0.4, life: 24, s: 5, jx: 40 }); } } continue; } // something is stirring under the straw
    if (!up && (cp.at > 1e11 || !campShown(cp)) && t - m.out > 90) continue; const X = Math.round(c.x / 2), Y = Math.round(c.y / 2) + 6, K = c.boss === 'legend' ? 'legend' : c.boss === 'dragon' ? 'dragon' : 'gold', gone = t - m.out, soon = !up && left > 0 && left < 600;
    const n = up ? 8 : gone < 90 ? 8 - gone / 11 : left < 0 ? 0 : clamp(1 - left / Math.max(1, cp.at - m.from), 0, 1) * 8;
    for (let k = 0; k < 8; k++) { if (k >= n) break; const p = denRune(k), fresh = !up && k === Math.floor(n), beat = st.calm ? 0.5 : 0.5 + 0.5 * Math.sin(t * (soon ? 0.25 : 0.07) - k * 0.785); if (fresh && (t >> 3) & 1) continue; twPut(runePic(K, k, beat > 0.72 || (soon && beat > 0.4) ? 2 : 1), X + p[0], Y + p[1]); if (!paused) light((X + p[0]) * 2, (Y + p[1]) * 2, 34, DENC[K][3], (0.14 + 0.16 * beat) * (up || soon ? 1.5 : 1)); }
    if ((up || soon) && !paused && !st.calm && Math.random() < 0.1) { const p = denRune(Math.random() * 8 | 0); emit('spark', (X + p[0]) * 2, (Y + p[1]) * 2, 2, 1, { spd: 0.2, up: 1.1, life: 30, c: DENC[K][1] }); } }
}
if (typeof module !== 'undefined') Object.assign(module.exports, { guardPaint: guardPaint, denPaint: denPaint, campPaint: campPaint, crabPaint: crabPaint, RUNES: RUNES, denRune: denRune, RISE: RISE, riseAt: riseAt, MARCH: MARCH, MINOUT: MINOUT, marchFrame: marchFrame, marchOff: marchOff, marchLate: marchLate });
