'use strict';
// ===== The builders' work (v137): the towers, the cores, the inhibitors, their ruins, and the banners =====
// Until v136 the towers were a pre-rendered 3D pack shrunk to size and cut to fewer colours: smooth domes, the one thing on
// the map with no stones, no leaves and no hard light of its own. Now they are built here from the ground's own stone, one
// art pixel at a time.
//
// A tower is a stack of round solids (TWB): a stepped foot, a shaft of coursed stone, an apron of roof tiles in its
// team's colour, a gallery with merlons, claws that hold the crystal. Each pixel looks along the game's own angle (a pixel up
// the screen is one up or one back) for the first solid it meets, and takes its tone from what it met: which stone of which
// course, which tile, how near an edge. A stone is lit as a whole, never as a smooth ramp, so the round of a tower is made
// of flat facets, like hand-set pixels. Damage is carved out of the same solids: merlons go, tiles slide off, bites open to
// the rubble inside, and a fallen tower is its own foot with the shaft broken off short.
// towerPaint is plain arithmetic with no page in it (tests/ground.test.js runs it); the rest draws.
const TWSQ = 0.7; // a round thing on the ground is 0.7 as deep as it is wide, as the trees' crowns are
// the ramps, dark to light: a team's stone (the paving's greys, cool or warm), its enamel (the crystals' colours), its tiles
const TWR = {
  stone: [['#1e2740', '#36435c', '#4f5f78', '#6b7c94', '#8b9db0', '#b1c1cd', '#dde8ea'], ['#2c1c28', '#4f363c', '#6f5450', '#8d6f63', '#ad917d', '#ccb49b', '#eddcc2']],
  tile: [['#14204a', '#1d3372', '#28509f', '#3872cb', '#5b98ea', '#93c4fb', '#d4ebff'], ['#380f20', '#621829', '#8f2632', '#bd3c3b', '#de6049', '#f79468', '#ffd2a6']],
  gold: [['#3a2418', '#6e4720', '#a8752a', '#d9a53a', '#f5cf5c', '#ffeb9e', '#fffbe0'], ['#3a2418', '#6e4720', '#a8752a', '#d9a53a', '#f5cf5c', '#ffeb9e', '#fffbe0']],
  dark: [['#0f1428', '#171e36', '#212b48', '#2e3a5a', '#3d4b6c', '#4f5f80', '#647592'], ['#1a0f1a', '#271825', '#382430', '#4a323c', '#5e434a', '#735659', '#8b6c69']],
  glow: [['#8a4a1e', '#c4701e', '#eb9a2c', '#ffc34a', '#ffdd78', '#fff0b0', '#fffbe4'], ['#8a4a1e', '#c4701e', '#eb9a2c', '#ffc34a', '#ffdd78', '#fff0b0', '#fffbe4']],
  moss: [['#1d4438', '#2a5e44', '#3b7a4c', '#55984f', '#78b658', '#a4d068', '#d0e68c'], ['#1d4438', '#2a5e44', '#3b7a4c', '#55984f', '#78b658', '#a4d068', '#d0e68c']]
};
const TWM = Object.keys(TWR); // a pixel's material is its place in this list
// Each kind of tower, from the ground up. A part: [what, z0, z1, radius at z0, radius at z1, more]. what: 'slab' a step of
// the foot, 'wall' coursed stone, 'roof' an apron of tiles, 'band' a belt of enamel, 'corb' the teeth under a gallery,
// 'rail' the gallery's wall (more: its inner radius), 'merl' merlons on it (more: inner radius, how many), 'claw' the claws
// (more: how many, how thick). floor: [z, r] the gallery's floor. crys: the height the crystal hangs at, h how tall it is;
// top: where the health bar goes. door, win: [x, z, half width, height] openings in the front. flag: masts, [x, z].
const TWB = [
  { r: 24, crys: 40, top: 55, floor: [27, 13], cloth: [0, 9, 5, 15], win: [], flag: [[-15, 34]], parts: [
    ['slab', 0, 3, 24, 24, 15], ['slab', 3, 5, 20.4, 20.4, 13], ['wall', 5, 21, 17, 13.6], ['band', 21, 23, 14.6, 14.6], ['corb', 23, 26, 14.4, 17.6], ['rail', 26, 31, 18, 18, 13.4], ['merl', 31, 35, 18, 18, 13.4, 9]] },
  { r: 25, crys: 55, top: 72, floor: [43, 11], door: [0, 5, 3.4, 9], win: [[-9, 10, 0.8, 5], [9, 10, 0.8, 5], [0, 33, 1.1, 5]], flag: [[-13, 51], [13, 51]], parts: [
    ['slab', 0, 3, 25.5, 25.5, 16], ['slab', 3, 5, 21.8, 21.8, 14], ['wall', 5, 21, 18.4, 16.4], ['roof', 21, 30, 22.5, 12.8], ['wall', 30, 39, 12.4, 11.8], ['corb', 39, 41, 12, 14.6], ['rail', 41, 46, 15.2, 15.2, 11], ['claw', 44, 63, 13.4, 9.5, 4, 2.3]] },
  { r: 32, crys: 66, top: 88, floor: [50, 13], door: [0, 7, 5, 13], win: [[-14, 12, 1.2, 6], [14, 12, 1.2, 6], [-6, 36, 1.1, 5], [6, 36, 1.1, 5]], flag: [[-16, 60], [16, 60]], parts: [
    ['slab', 0, 3, 32, 32, 20], ['slab', 3, 6, 28.4, 28.4, 18], ['wall', 6, 22, 24.5, 22.8], ['butt', 6, 20, 28.5, 23.5, 6], ['roof', 22, 33, 28.5, 16.4], ['wall', 33, 44, 15.8, 14.6], ['band', 44, 46, 15.6, 15.6], ['corb', 46, 48, 15.2, 17.6], ['rail', 48, 53, 18.4, 18.4, 13.6], ['claw', 51, 78, 16.4, 12.5, 6, 2.6]] },
  { r: 27, crys: 34, top: 52, floor: [14, 14.8], win: [], flag: [], parts: [ // an inhibitor (v138): no tower, a low round altar that cradles the lane's great crystal
    ['slab', 0, 3, 27, 27, 17], ['slab', 3, 5, 23.4, 23.4, 15], ['wall', 5, 11, 19.4, 18], ['band', 11, 13, 18.6, 18.6], ['rail', 13, 17, 19, 19, 15], ['claw', 13, 43, 17.2, 10, 4, 3.1]] }
];
// The picture of a kind of tower (0 outer, 1 inner, 2 core) at a stage of damage (0 to 3; 4 the ruin): w, h, the ground
// point (ax, ay), and a byte a pixel: m the material + 1 (0: nothing), n its tone 0 to 6. The teams share it: only the ramps
// differ. sh: the shadow's outline on the ground.
function towerPaint(lv, stage) { const it = towerCast(lv, stage); let r; do r = it.next(); while (!r.done); return r.value; }
// the same, resting after every tenth of the picture: whole, one takes a phone a tenth of a second
function* towerCast(lv, stage) {
  const D = TWB[lv], ruin = stage > 3, P = D.parts, W = 2 * Math.ceil(D.r) + 9, ax = W >> 1, Zt = P[P.length - 1][2] + 1, ay = Zt + Math.ceil(D.r * TWSQ) + 1, H = ay + Math.ceil(D.r * TWSQ) + 3, N = W * H, m = new Uint8Array(N), n = new Int8Array(N), dep = new Float32Array(N).fill(-99);
  const hash = function (a, b, c) { return gHash(a | 0, b | 0, (c | 0) + 31 + lv * 7); }, TAU = 6.283185307, HP = 1.570796327;
  // the bites a fight has taken: [angle, height, radius], the same each time, more at each stage
  const BT = [[2.3, 0.62, 5], [0.75, 0.78, 4.4], [1.1, 0.36, 4.6], [1.95, 0.9, 5.6], [0.35, 0.5, 5.4], [2.75, 0.3, 4.6]].slice(0, ruin ? 0 : [0, 0, 3, 6][stage]), zs = P[2][1], ze = P[P.length - 1][1];
  const rAt = function (z) { let r = 0; for (let i = 0; i < P.length; i++) if (P[i][0] !== 'claw' && z >= P[i][1] && z < P[i][2]) r = P[i][3] + (P[i][4] - P[i][3]) * (z - P[i][1]) / (P[i][2] - P[i][1]); return r; };
  const bite = BT.map(function (b) { const z = zs + (ze - zs) * b[1], r = rAt(z) + 0.5; return [Math.cos(b[0]) * r, Math.sin(b[0]) * r, z, b[2] * (lv === 2 ? 1.35 : lv ? 1.1 : 1)]; });
  // how far out anything reaches at each height, so most of the empty air is never looked into
  const far = new Float32Array(Zt + 2); P.forEach(function (p) { for (let z = p[1]; z < p[2]; z++) far[z] = Math.max(far[z], p[0] === 'claw' ? p[3] + p[6] + 2 : Math.max(p[3], p[4]) + 0.5); });
  let hp = null, hr = 0, ha = 0, hin = false, hcut = 0; // the last solid met: its part, how far out, at what angle, whether on its inner side, how deep a bite
  const solid = function (x, y, z) { // y: map depth, already unsquashed
    if (z < 0 || z > Zt || x * x + y * y > far[z] * far[z]) return false; const r = Math.sqrt(x * x + y * y), at = Math.atan2(y, x); hp = null; hin = false; hcut = 0;
    for (let i = 0; i < P.length; i++) { const p = P[i]; if (z < p[1] || z >= p[2]) continue; const k = p[0], f = (z - p[1]) / Math.max(1, p[2] - p[1] - 1), R = p[3] + (p[4] - p[3]) * f; const a = at; let in_ = r <= R;
      if (k === 'claw') { const c = p[5], hf = c === 4 ? 0.5 : 0, q = Math.round(a / TAU * c - hf) + hf, ca = q / c * TAU, Rc = p[3] + (f < 0.45 ? 1.6 * Math.sin(f / 0.45 * HP) : 1.6 - (f - 0.45) / 0.55 * (p[3] - p[4] + 1.6)), th = p[6] * (1 - f * 0.62), id = (Math.round(q - hf) + c) % c; in_ = hyp(x - Math.cos(ca) * Rc, y - Math.sin(ca) * Rc) <= th; if (in_ && !ruin && stage > 1 && hash(id, 3, 91) < (stage - 1) * 0.3 && f > 0.3 + hash(id, 4, 91) * 0.3) in_ = false; }
      else if (k === 'butt') { const c = p[5], ca = Math.round(a / TAU * c) / c * TAU; in_ = r <= R && r * Math.abs(Math.sin(a - ca)) < 3.6 && Math.cos(a - ca) > 0; }
      else if (k === 'rail' || k === 'merl') { in_ = r <= R && r > p[5]; if (k === 'merl') { const q = (a / TAU + 1) * p[6] + 0.25, id = Math.floor(q) % p[6]; if (q - Math.floor(q) > 0.58) in_ = false; else if (stage && hash(id, 1, 90) < stage * 0.26 && z >= p[1] + hash(id, 2, 90) * 2 - 0.4) in_ = false; }
        else if (stage > 1 && in_) { const id = Math.floor((a / TAU + 1) * 11); if (hash(id, 5, 90) < (stage - 1) * 0.17 && z >= p[1] + 2 + hash(id, 6, 90) * 2) in_ = false; } if (in_ && r < p[5] + 1.6) hin = true; }
      else if (k === 'corb') { if (in_ && r > p[3] - 0.3) { const q = (a / TAU + 1) * Math.round(R * 1.2); if (q - Math.floor(q) > 0.55) in_ = false; } }
      if (!in_) continue;
      if (ruin && (k === 'roof' || k === 'claw')) continue;
      if (ruin && z > 2) { const q = a * 1.6 + 7, lim = p[1] < 6 && k === 'slab' ? (hash(Math.floor(a * 2.4 + 9), 2, 60) < 0.3 ? 2 : 9) : 7 + (lv === 2 ? 5 : lv ? 3 : 1) + noise1(q, 60) * 13 - (y > 0 ? 4 : 0); if (z >= lim) continue; const wall = P[2][3] - 4.5; if (k !== 'slab' && r < wall && z > 4 + noise2(x / 4, y / 4, 61) * 5) continue; if (k !== 'slab' && r < wall) hin = true; }
      hp = p; hr = r; ha = a; for (let j = 0; j < bite.length; j++) { const b = bite[j], d = Math.hypot(x - b[0], (y - b[1]), (z - b[2]) * 1.15) + (hash(Math.floor(x / 2) + 40, Math.floor(z / 2), Math.floor(y / 2) + 40) - 0.5) * 2; if (d < b[3] && k !== 'slab') { hp = null; break; } if (d < b[3] + 2.2 && k !== 'slab') hcut = 1; } }
    if (!hp && !ruin && z < D.floor[0] && z >= D.floor[0] - 2 && r <= D.floor[1]) { hp = FLOOR; hr = r; ha = at; }
    return !!hp;
  };
  const FLOOR = ['floor'];
  function noise1(v, s) { const i = Math.floor(v), f = v - i, u = f * f * (3 - 2 * f); return hash(i, 0, s) * (1 - u) + hash(i + 1, 0, s) * u; }
  function noise2(u, v, s) { const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j; return (hash(i, j, s) * (1 - a) + hash(i + 1, j, s) * a) * (1 - b) + (hash(i, j + 1, s) * (1 - a) + hash(i + 1, j + 1, s) * a) * b; }
  const lamp = function (u) { const d = u + 0.45; return d > 0 ? 4.7 - d * 2.5 : 4.7 + d * 2; }; // how the round of a wall is lit, across it: brightest left of the middle
  const M = {}; TWM.forEach(function (k, i) { M[k] = i + 1; });
  for (let sy = 0; sy < H; sy++) { if (sy && sy % Math.ceil(H / TWCUT) === 0) yield; for (let sx = 0; sx < W; sx++) { const x = sx - ax, g = sy - ay, i = sy * W + sx; // the pixel's line: height z over map row g + z
    for (let z = Zt; z >= 0; z--) { const y = (g + z) / TWSQ; if (x * x + y * y > far[z] * far[z] || !solid(x, y, z)) continue;
      const p = hp, k = p[0], r = hr, a = ha, inn = hin, cut = hcut, fy = (g + z + 1) / TWSQ, wall = solid(x, y, z + 1), front = solid(x, fy, z), rim = !wall && !front, u = Math.cos(a) * (inn ? -1 : 1), face = wall || (z + 1 < p[2] && k !== 'slab' && k !== 'rail'); // face: a wall, though it leans back a little (its steps are not ledges)
      let mt = 'stone', t = 3; dep[i] = g + z;
      if (k === 'floor') { mt = r < D.floor[1] * 0.42 ? 'tile' : 'stone'; t = r < D.floor[1] * 0.42 ? (r < D.floor[1] * 0.2 ? 5 : 4) : 2.5 + (hash(Math.floor((a / TAU + 1) * 8), r > D.floor[1] * 0.75 ? 1 : 0, 4) > 0.5 ? 0.5 : 0); }
      else if (k === 'slab') { const c = p[5], q = (a / TAU + 1) * c + (p[1] ? 0.5 : 0), id = Math.floor(q), ed = Math.min(q - id, 1 - q + id) * TAU * r / c, h = hash(id, p[1], 3); t = wall ? lamp(u) - 1.1 : 4.2 + (h < 0.3 ? -0.5 : h > 0.7 ? 0.5 : 0); if (rim) t += 0.9; if (ed < 0.55 && Math.abs(Math.sin(a)) > 0.12) t -= 1.5; if (noise2(x / 5 + 40, (g + z) / 4 + 40, 8) > 0.74) { mt = 'moss'; t = wall ? 2 : hash(x + 60, g + z + 60, 8) < 0.3 ? 5 : 4; } }
      else if (k === 'wall' || k === 'butt') { const ch = 5, zz = z - p[1], row = Math.floor(zz / ch), oz = zz - row * ch, c = Math.max(5, Math.round(TAU * (p[3] + p[4]) / 2 / (k === 'butt' ? 99 : 9))), q = (a / TAU + 1) * c + (row & 1) * 0.5, id = Math.floor(q), off = (q - id) * TAU * r / c, len = TAU * r / c, h = hash(id % c, row, 5), ub = k === 'butt' ? u : Math.cos(((id + 0.5 - (row & 1) * 0.5) / c - 1) * TAU);
        t = lamp((ub + u) / 2) + (h < 0.24 ? -0.7 : h > 0.76 ? 0.7 : 0) - (1 - zz / (p[2] - p[1])) * 0.5; if (!face) t = rim ? 5 : 4; else if (oz === 0) t -= 1.1; else if (oz === ch - 1) t += 0.4; if (face && oz && off < 1 && Math.abs(Math.sin(a)) > 0.35) t -= 1.1;
        if (zz < 3 && p[1] < 8 && hash(Math.floor(x / 2) + 50, lv, 9) < 0.42 - zz * 0.12) { mt = 'moss'; t = lamp(u) - 0.6 + (zz === 2 ? 0.8 : 0); } }
      else if (k === 'roof') { let lo = z - 1, hi = z + 1.5; for (let q = 0; q < 7; q++) { const zq = (lo + hi) / 2; if (hyp(x, (g + zq) / TWSQ) > p[3] + (p[4] - p[3]) * (zq - p[1]) / (p[2] - p[1])) hi = zq; else lo = zq; }
        const a = Math.atan2((g + lo) / TWSQ, x), kr = Math.max(0, Math.min(0.999, (lo - p[1]) / (p[2] - p[1]))), L = (p[2] - p[1]) + (p[3] - p[4]) * TWSQ, rows = Math.round(L / 5), c = Math.round(TAU * (p[3] + p[4]) / 2 / 8); mt = 'tile';
        const c0 = kr * rows, r0 = Math.floor(c0), qa = (a / TAU + 1) * c + (r0 & 1) * 0.5, fx = qa - Math.floor(qa) - 0.5, c1 = c0 + fx * fx * 1.7, rw = Math.floor(c1), q2 = (a / TAU + 1) * c + (rw & 1) * 0.5, id = Math.floor(q2) % c, fr = c1 - rw, h = hash(id, rw, 6), gone = stage && hash(id, rw, 61) < [0, 0.1, 0.24, 0.42][stage]; // scales: each row overlaps the one below it, its lower edge round
        const ub = Math.cos(((Math.floor(q2) + 0.5 - (rw & 1) * 0.5) / c - 1) * TAU); t = lamp(ub) + (h < 0.22 ? -0.6 : 0); const f2 = q2 - Math.floor(q2) - 0.5; if (fr < 0.22) t -= 1.6; else if (fr < 0.46 && Math.abs(f2) < 0.33) t += 1; else if (f2 > 0.3) t -= 0.5; if (gone) { mt = 'dark'; t = fr < 0.3 ? 1 : 2 + (fx > 0 ? 0 : 1); }
        if (z - p[1] < 1) { mt = 'gold'; t = lamp(u) - 0.3; } }
      else if (k === 'band') { const c = Math.round(p[3] * 1.1), q = (a / TAU + 1) * c, st = q - Math.floor(q); mt = st < 0.24 ? 'gold' : 'tile'; t = lamp(u) + (z > p[1] ? 0.5 : -0.5); }
      else if (k === 'corb') { t = lamp(u) - 0.7; if (!front && !wall) t += 0.5; }
      else if (k === 'rail' || k === 'merl') { if (!wall) t = rim ? 5.4 : 4.6; else { const c = Math.round(TAU * p[3] / 9), q = (a / TAU + 1) * c, st = (q - Math.floor(q)) * TAU * p[3] / c; t = lamp(u) + (inn ? -1.4 : 0.1); if (!inn && k === 'rail' && z === p[1]) { mt = 'gold'; t = lamp(u) - 0.6; } else if (st < 1 && k === 'rail') t -= 1.1; } }
      else if (k === 'claw') { const f = (z - p[1]) / (p[2] - p[1]); mt = f > 0.72 ? 'gold' : 'stone'; const w0 = solid(x - 1, y, z), w1 = solid(x + 1, y, z); t = (f > 0.72 ? 3.6 : 3.4) + (!w0 ? 1.4 : 0) - (!w1 ? 1.4 : 0) - (y < 0 ? 0.6 : 0); if (z === Math.round(p[1] + 0.72 * (p[2] - p[1]))) t += 0.8; }
      if (wall && k !== 'claw' && k !== 'floor' && k !== 'roof') { // shade: under whatever hangs over it, and at the foot of a wall where it meets a ledge
        if (solid(x, y + 3.6, z + 3) || solid(x - 1, y + 2.2, z + 2)) t -= 1.1; else if (solid(x, y + 5.2, z + 6)) t -= 0.5; if (solid(x, fy, z - 1)) t -= 0.7; }
      if (k === 'roof') { if (z > p[2] - 4 || solid(x - 2, y, z + 7)) t -= 0.8; } else if (!wall && k !== 'claw' && solid(x - 3, y, z + 4)) t -= 1; // and on a ledge, right of what stands on it
      if (k === 'wall' && y > 0 && !cut && !(ruin && inn)) { // the openings in the front, cut where the wall faces you
        const zz = z, O = D.door; if (O && z < 28 && p[1] < 10) { const dx = Math.abs(x - O[0]), dz = zz - O[1], top = O[3] - (dx > O[2] - 1 ? 2 : dx > O[2] - 2 ? 1 : 0); if (dz >= 0 && dz < top && dx < O[2]) { mt = ruin ? 'dark' : 'glow'; t = ruin ? 1.4 : 4.6 - dz * 0.32 - (dx > O[2] - 1.5 ? 1 : 0); if (dx < 0.6) t -= 1.6; } else if (dz >= 0 && dz < top + 1.6 && dx < O[2] + 1.6) { mt = 'gold'; t = lamp(u) - 0.5 + (dz >= top ? 0.8 : 0); } }
        D.win.forEach(function (O) { if ((O[1] > 28) !== (p[1] > 28)) return; const dx = Math.abs(x - O[0]), dz = zz - O[1]; if (dx <= O[2] && dz >= 0 && dz < O[3]) { mt = ruin ? 'dark' : 'glow'; t = ruin ? 1 : 4.4 - dz * 0.35; } else if (dx <= O[2] + 1 && dz >= -1 && dz <= O[3]) { mt = 'dark'; t = dz === O[3] ? 4 : 1; } });
        const C = D.cloth; if (C && stage < 3) { const dx = x - C[0], dz = zz - C[1], hw = C[2], tail = Math.abs(dx) < 1 ? 3 : Math.abs(dx) < 2 ? 2 : Math.abs(dx) < 4 ? 1 : 0; if (Math.abs(dx) <= hw && dz >= tail && dz < C[3]) { const st = Math.abs(dx), cz = Math.abs(dz - 8), star = (st < 1 && cz < 4) || (cz < 1 && st < 4) || (st < 2 && cz < 2), edge = st > hw - 1 || dz < tail + 1; mt = edge ? 'gold' : 'tile'; t = edge ? 3 - dx * 0.12 : (star ? (st + cz < 2 ? 6 : dx > 0 || dz < 8 ? 4.4 : 5.6) : 2.4 - dx * 0.14 + (dx === -2 || dx === 3 ? 0.7 : 0)); if (dz > C[3] - 2) { mt = 'gold'; t = 4; } } else if (dx === hw + 1 && dz >= 0 && dz < C[3]) t -= 1.4; } }
      if (cut) { mt = 'dark'; const h = hash((sx >> 1) + 70, sy >> 1, 11); if (h > 0.84) { mt = 'stone'; t = h > 0.92 ? 3.4 : 2.4; } else t = h < 0.3 ? 1 : 2; if (!wall) t += 1; } // the rubble a bite opens
      if (ruin) { t -= z > 5 ? 0.9 : 0.4; if (k !== 'slab' && inn) { mt = 'dark'; t = wall ? 1.6 : 2.6; } if (!wall && k !== 'slab' && !inn) t += 0.9; if (k === 'roof') mt = 'dark'; }
      m[i] = M[mt]; n[i] = Math.max(1, Math.min(6, Math.round(t))); break; } } }
  // where something stands well in front of what is behind it, the one behind darkens beside it: the parts come apart
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (!m[i]) continue; const d = dep[i]; if (dep[i + 1] > d + 7 || dep[i - 1] > d + 7 || dep[i + W] > d + 8) n[i] = Math.max(1, n[i] - 2); }
  // cracks: each stage adds to the last
  if (stage && !ruin) { let sd = 131 + lv * 977; const R = function () { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }, zb = ay - P[2][1], h = P[2][2] - P[2][1];
    for (let c = 0; c < stage * 3; c++) { let cx = ax + (R() * 1.5 - 0.75) * P[2][3], cy = zb - h * (0.35 + R() * 0.6) + P[2][3] * TWSQ, a = 1.57 + (R() - 0.5) * 1.6; for (let j = 0, L = 7 + R() * 9; j < L; j++) { if (j % 3 === 0) a += (R() - 0.5) * 1.8; cx += Math.cos(a); cy += Math.sin(a); const q = Math.round(cy) * W + Math.round(cx); if (cx < 1 || cy < 1 || cx >= W - 1 || cy >= H - 1 || (m[q] !== 1 && m[q] !== M.moss)) continue; m[q] = 1; n[q] = 0; if (m[q + 1] === 1 && n[q + 1]) n[q + 1] = Math.min(6, n[q + 1] + 1); } } }
  // the outline: each part's own darkest tone, outside it
  const o = m.slice(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (o[i]) continue; const q = (x && o[i - 1]) || (x < W - 1 && o[i + 1]) || (y && o[i - W]) || (y < H - 1 && o[i + W]); if (q) { m[i] = q; n[i] = 0; } }
  return { w: W, h: H, ax: ax, ay: ay, m: m, n: n };
}

// ----- drawn -----
const TWA = new WeakMap(); // what the picture of a tower remembers (its jolt, that it was seen standing, when it fell): never on the match's own state
function twMem(s) { let m = TWA.get(s); if (!m) TWA.set(s, m = { j: 0, stood: -1e9, ruin: -1e9, fell: undefined }); return m; }
const TWCUT = 14, TWJ = {}; // a picture is cast in so many slices; the ones begun
function towerSlice(lv, stage) { const k = lv + ':' + stage; if (TWG[k]) return true; const it = TWJ[k] || (TWJ[k] = towerCast(lv, stage)), r = it.next(); if (r.done) { TWG[k] = r.value; delete TWJ[k]; } return r.done; }
const TWK = Object.create(null), TWG = Object.create(null); // pictures by team, kind and stage; the bare painting, kept until both teams have theirs
function towerLv(s) { return s.k === 'inhib' ? 3 : s.k === 'core' ? 2 : s.o === 0 ? 0 : 1; }
function twCanvas(q, team) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = q.w; c.height = q.h; const im = g.createImageData(q.w, q.h), d = new Uint32Array(im.data.buffer), pal = TWM.map(function (k) { return TWR[k][team].map(function (h) { return GRD.pk(GRD.hx(h)); }); });
  for (let i = 0; i < d.length; i++) if (q.m[i]) d[i] = pal[q.m[i] - 1][q.n[i]];
  g.putImageData(im, 0, 0); return c;
}
function towerPic(team, lv, stage) {
  const k = team + ':' + lv + ':' + stage; if (TWK[k]) return TWK[k];
  const gk = lv + ':' + stage, had = TWG[gk] && TWK[(1 - team) + ':' + gk]; while (!towerSlice(lv, stage)); const q = TWG[gk]; if (had) delete TWG[gk]; // (both teams have it)
  return (TWK[k] = { c: twCanvas(q, team), w: q.w, h: q.h, ax: q.ax, ay: q.ay });
}
// Its shadow on the ground: each height of it carried along the sun, as the trees' are (js/stack.js), low for a ruin.
function towerShade(lv, ruin) {
  const k = 's' + lv + (ruin ? 'r' : ''); if (TWK[k]) return TWK[k]; const D = TWB[lv], P = D.parts, Zt = ruin ? 10 : P[P.length - 1][2], R = Math.ceil(D.r), W = R * 2 + Math.ceil(Zt * 0.33) + 4, H = Math.ceil(R * 1.4 + Zt * 0.28) + 4, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = H; g.fillStyle = '#141a30';
  for (let z = 0; z < Zt; z++) { let r = 0; P.forEach(function (p) { if (z >= p[1] && z < p[2]) r = p[3] + (p[4] - p[3]) * (z - p[1]) / (p[2] - p[1]); }); const cx = R + 1 + z * 0.33, cy = R * TWSQ + 1 + z * 0.276, ry = r * TWSQ; for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) { const w = r * Math.sqrt(Math.max(0, 1 - (y - cy) * (y - cy) / (ry * ry))); g.fillRect(Math.round(cx - w), y, Math.round(w * 2), 1); } }
  return (TWK[k] = { c: c, w: W, h: H, ax: R + 1, ay: Math.round(R * TWSQ) + 1 });
}
function twPut(P, X, Y) { ctx.drawImage(P.c, (X - P.ax) * 2, (Y - P.ay) * 2, P.w * 2, P.h * 2); }
function twShadow(lv, X, Y, ruin) { ctx.globalAlpha = 0.26; twPut(towerShade(lv, ruin), X, Y); ctx.globalAlpha = 1; }
// how far on in its flap a cloth is, and how hard the wind is on it: the gust that bends the grass and the trees
function twGust(x, y, t) { const p = Math.sin(t * 0.035 - (x + y * 0.5) * 0.011); return p > 0.3 ? (p - 0.3) / 0.7 : 0; }
// A pennant on a mast, its foot at (X, Y) art pixels: it streams downwind, further and faster in a gust.
function twPennant(X, Y, team, t, ph) {
  const R = TWR.tile[team], G = TWR.gold[0], gu = st.calm ? 0 : twGust(X * 2, Y * 2, t), T = st.calm ? 0 : t * (0.11 + 0.02 * gu) + ph, L = 11;
  pxBox(ctx, X, Y - 13, 1, 13, '#4a3324'); pxBox(ctx, X, Y - 14, 1, 1, G[4]);
  for (let i = 0; i < L; i++) { const w = Math.sin(T - i * 0.75), sag = Math.round(i * 0.28 * (1 - gu)), y = Y - 13 + Math.round(w * Math.min(1.6, i * 0.3)) + sag, h = Math.max(1, Math.round(6 - i * 0.5)), s = Math.cos(T - i * 0.75); pxBox(ctx, X + 1 + i, y + ((6 - h) >> 1), 1, h, R[s > 0.35 ? 4 : s < -0.4 ? 2 : 3]); if (h > 2) pxBox(ctx, X + 1 + i, y + ((6 - h) >> 1), 1, 1, R[s > 0.35 ? 5 : 4]); }
}
// A tower or a core as it stands: its shadow, its stones at their stage of damage, the crystal in its gallery, its pennants
// and its lit windows. A hard blow makes it jolt a pixel; the crystal takes the blow on its own (stkCrystal).
function drawTower(s, t, prot) {
  const core = s.k === 'core', lv = towerLv(s), D = TWB[lv], stage = towerWear(s, lv, t), P = towerPic(s.team, lv, stage), X = Math.round(s.x / 2), Y = Math.round(s.y / 2), f = s.flash > 0, mem = twMem(s); let jx = 0; mem.stood = t;
  if (mem.fell !== undefined) { mem.fell = undefined; mem.rise = st.calm || t - mem.ruin > 12 ? undefined : t; } // an inhibitor that rebuilds before your eyes: its stones climb back out of the rubble
  const ra = mem.rise === undefined ? TWFALL : t - mem.rise; if (ra >= 0 && ra < TWFALL) { towerRise(s, lv, P, X, Y, ra); s.top = undefined; return; }
  if (mem.j > 0) { if (!st.calm) jx = (mem.j >> 1) & 1 ? 1 : -1; if (!paused) mem.j--; }
  twShadow(lv, X, Y); twPut(P, X + jx, Y); mem.pic = [P, X + jx, Y];
  if (f) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.3; twPut(P, X + jx, Y); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
  const x = X * 2, cy = (Y - D.crys) * 2, inh = lv === 3, bob = Math.round(Math.sin(t * 0.05 + s.id) * (inh && !st.calm ? 1.6 : 1)) * 2; // the crystal, over the light in the gallery's floor
  if (inh) { ctx.globalAlpha = 0.34; ctx.fillStyle = '#141a30'; pxOval(ctx, x, s.y - 28, 7 - (bob >> 1), 4); ctx.globalAlpha = 1; }
  stkCrystal(s, x, cy + bob, core ? 7 : inh ? 6 : 5, core ? 26 : inh ? 22 : 18, t, f);
  if (inh && !st.calm && stage < 3) for (let i = 0; i < 3; i++) { const a = t * 0.03 + i * 2.1 + s.id, sy = Math.sin(a), q = TWR.tile[s.team], X1 = X + Math.round(Math.cos(a) * 12), Y1 = Y - D.crys + Math.round(sy * 5 + Math.sin(t * 0.05 + i * 2) * 2); if (sy < -0.15) continue; pxBox(ctx, X1 - 1, Y1 - 2, 3, 5, q[1]); pxBox(ctx, X1, Y1 - 3, 1, 7, q[1]); pxBox(ctx, X1, Y1 - 2, 1, 5, q[5]); pxBox(ctx, X1 - 1, Y1 - 1, 1, 3, q[4]); } // three slivers of it circle, seen as they pass before it
  for (let i = 0; i < D.flag.length; i++) if (stage < 3 || i) twPennant(X + jx + D.flag[i][0], Y - D.flag[i][1], s.team, t, s.id + i * 2.1);
  towerSmoke(s, lv, t);
  light(x, cy, core ? 150 : inh ? 120 : 100, TEAMRGB[s.team], (prot ? 0.2 : 0.4) * (1 - 0.45 * TODK)); // (less at dusk, when lights count for more: the pale stone round it washed out)
  if (!paused && TODK > 0.3) { const k = Math.min(1, (TODK - 0.3) / 0.3), fl = 0.9 + 0.1 * Math.sin(t * 0.13 + s.id); if (D.door) light(x, s.y + (core ? 24 : 14), core ? 80 : 60, '255,186,84', 0.36 * k * fl); D.win.forEach(function (q) { if (q[1] > 28) light(x + q[0] * 2, s.y - q[1] * 2 + 16, 30, '255,196,100', 0.2 * k * fl); }); }
  if (prot) { const r = core ? 19 : inh ? 17 : 14, C = TWR.tile[s.team]; ctx.globalAlpha = 0.14; ctx.fillStyle = C[6]; pxOval(ctx, x, cy, r, r); ctx.globalAlpha = 0.8; ctx.fillStyle = C[6]; pxCircle(ctx, x, cy, r * 2, 1); ctx.globalAlpha = 1; }
  s.top = s.y - D.top * 2;
}
// ----- towers wear their damage (moved here from js/scars.js) -----
// Three stages as it loses health, each adding to the last (towerPaint). It smokes from under 40% health and burns under
// 18%; reaching a new stage breaks stones off it, and every hit knocks a chip or two loose.
function towerStage(s) { const f = s.hp / s.mhp; return f > 0.7 ? 0 : f > 0.4 ? 1 : f > 0.18 ? 2 : 3; }
function towerWear(s, lv, t) {
  const stage = towerStage(s), x = s.x, y = s.y, D = TWB[lv], R = D.parts[2][3] * 1.9, zt = D.floor[0] * 2, vis = seen(x, y, 0), mem = twMem(s);
  if (!paused) {
    if (s.hpSeen !== undefined && s.hp < s.hpSeen && vis) { const d = (s.hpSeen - s.hp) / s.mhp; if (d > 0.012) mem.j = d > 0.04 ? 8 : 5; if (d > 0.012 || Math.random() < 0.7) emit('debris', x + (Math.random() - 0.5) * R * 1.6, y + 8, 14 + Math.random() * zt * 0.8, d > 0.03 ? 4 : 1, { spd: 1.6, up: 1.8, life: 26, s: 3, c: TWR.stone[s.team][3 + ((Math.random() * 3) | 0)] }); }
    if (stage > (s.wear || 0) && vis) { // a new stage: stones break away
      for (let i = 0; i < 3; i++) emit('debris', x, y + 8, zt * 0.8, 5, { spd: 2.6, up: 3, life: 34, s: 4, jx: R * 1.6, c: TWR.stone[s.team][2 + i] });
      if (lv) emit('debris', x, y + 12, zt * 0.6, 8, { spd: 2.2, up: 2, life: 34, s: 3, jx: R * 2, c: TWR.tile[s.team][3] }); // and tiles off its roof
      emit('dust', x, y + 18, 4, 9, { spd: 1.8, up: 0.5, life: 30, s: 8, jx: 76, c: TWR.stone[s.team][4] }); emit('dust', x, y + 14, zt * 0.7, 5, { spd: 1.2, up: 0.3, life: 28, s: 7, jx: 44, c: TWR.stone[s.team][5] }); // dust off its foot and out of the break
      mem.j = 12; trauma = Math.min(1, trauma + 0.15); sfx('crumble');
    }
    s.wear = stage; s.hpSeen = s.hp;
  }
  return stage;
}
// Smoke and fire over a damaged tower, drawn after its art: out of the bites its walls have lost.
function towerSmoke(s, lv, t) {
  const stage = s.wear || 0, x = s.x, y = s.y, D = TWB[lv], R = D.parts[2][3] * 1.5, zt = D.floor[0] * 2, vis = seen(x, y, 0); if (stage < 2) return;
  const pl = stage === 3 ? [[-R, zt * 0.62], [R * 0.9, zt * 0.8]] : [[-R, zt * 0.62]];
  if (ART.vfx.ok) { // a column of smoke, two once it burns, and flames licking the stone
    ctx.imageSmoothingEnabled = false;
    if (stage === 3) [[-R * 0.55, zt * 0.5, 0], [R * 0.6, zt * 0.62, 7]].forEach(function (q) { fxFrame2('v_flame', (Math.floor(t / 4) + q[2] + s.id) % 16, x + q[0], y - q[1] + 14, 2); });
    for (let i = 0; i < pl.length; i++) fxFrame2('smoke', (Math.floor(t / 6) + i * 9 + s.id * 5) % FXS.smoke.n, x + pl[i][0], y - pl[i][1], stage === 3 && !i ? 0.9 : 0.7); // the ruin's own painted smoke (js/blast.js)
    ctx.globalAlpha = 1;
  }
  if (stage === 3) { // it burns: embers and a flickering glow
    const fx = x + Math.sin(t * 0.07 + s.id) * 12, fz = zt * 0.7;
    light(x, y - fz, 70, '255,120,40', 0.22 + 0.08 * Math.sin(t * 0.4) + 0.05 * Math.random());
    if (!paused && vis) { if (Math.random() < 0.55) emit('fire', fx, y + 2, fz, 1, { spd: 0.35, up: 1, life: 22, s: 5, jx: 12, ty: T_FIRE }); if (Math.random() < 0.06) emit('spark', fx, y + 2, fz, 1, { spd: 1.2, up: 2.2, life: 16 }); }
  } else if (!paused && vis && Math.random() < 0.012) emit('debris', x + (Math.random() - 0.5) * R * 2, y + 4, zt * 0.8, 1, { spd: 0.5, up: 0.6, life: 30, s: 3, c: TWR.stone[s.team][3] }); // loose stones trickle down
}
// ----- a tower comes down -----
// Seen falling, it goes down into its own dust: it shudders, then drops floor by floor behind its foot, faster and
// faster, while the ruin comes up out of the cloud. After that, or if you were not there, only the ruin stands.
const TWFALL = 46;
function towerRise(s, lv, P, X, Y, a) { // the ruin, and the whole one climbing out of it
  const k = a / TWFALL, up = Math.round((1 - (1 - k) * (1 - k)) * P.ay), h = Math.min(P.h, up + P.h - P.ay - Math.round(4 * (1 - k))), jx = a < TWFALL - 8 && (a >> 1) & 1 ? 1 : 0; twShadow(lv, X, Y); twPut(towerPic(s.team, lv, 4), X, Y);
  if (h > 0) ctx.drawImage(P.c, 0, 0, P.w, h, (X - P.ax + jx) * 2, (Y - up) * 2, P.w * 2, h * 2);
  if (paused) return; light(s.x, s.y - up, 130, TEAMRGB[s.team], 0.5 * k); if (a % 3 === 0) emit('dust', s.x, s.y + 14, 4, 3, { spd: 2, up: 0.6, life: 30, s: 7, jx: TWB[lv].r * 3 }); if (a % 4 === 0) emit('debris', s.x, s.y + 6, 8, 2, { spd: 1.6, up: 3, life: 30, s: 4, jx: TWB[lv].r * 2.6, c: TWR.stone[s.team][4] });
}
function drawFallen(s, t) {
  const lv = towerLv(s), X = Math.round(s.x / 2), Y = Math.round(s.y / 2), D = TWB[lv], mem = twMem(s);
  if (mem.fell === undefined) mem.fell = t - mem.stood <= 12 && !st.calm ? t : -1e9; mem.ruin = t; // (it falls only for who was looking: not in a match picked up again, or when you come back to it later)
  const a = t - mem.fell; twShadow(lv, X, Y, true); twPut(towerPic(s.team, lv, 4), X, Y);
  if (a >= 0 && a < TWFALL) { const P = towerPic(s.team, lv, 3), k = Math.max(0, (a - 8) / (TWFALL - 8)), dn = Math.round(k * k * P.ay), h = P.ay + 6 - dn, jx = (a >> 1) & 1 ? 1 : -1;
    if (h > 0) ctx.drawImage(P.c, 0, 0, P.w, h, (X - P.ax + jx) * 2, (Y - P.ay + dn) * 2, P.w * 2, h * 2);
    if (!paused) { if (a % 3 === 0) emit('dust', s.x, s.y + 14, 4, 4, { spd: 2.4, up: 0.7, life: 34, s: 9, jx: D.r * 3 }); if (a % 4 === 0) emit('debris', s.x, s.y + 6, Math.max(10, (P.ay - dn) * 1.2), 3, { spd: 2.4, up: 2, life: 34, s: 4, jx: D.r * 2, c: (a & 4) && lv ? TWR.tile[s.team][3] : TWR.stone[s.team][3] }); trauma = Math.max(trauma, 0.32); } }
  const R = TWR.stone[s.team], Q = TWR.tile[s.team]; for (let i = 0; i < 9; i++) { // what rolled clear of it: cut stones of its own, and a tile or two
    const h = gHash(s.id, i, 70), q = i * 0.7 + h * 0.5, d = D.r * (1.12 + 0.34 * gHash(s.id, i, 71)), w = 4 + (h * 4 | 0), v = lv && i % 4 === 1 ? Q : R, sx = X + Math.round(Math.cos(q) * d), sy = Y + Math.round(Math.sin(q) * d * TWSQ);
    pxBox(ctx, sx - 1, sy - 4, w + 2, 6, v[0]); pxBox(ctx, sx, sy - 3, w, 4, v[2]); pxBox(ctx, sx, sy - 3, w, 2, v[4]); pxBox(ctx, sx, sy - 3, w - 1, 1, v[5]); }
  ctx.globalAlpha = 0.8; fxFrame2('smoke', Math.floor(t / 6 + s.id * 5) % FXS.smoke.n, X * 2 + 4, Y * 2 - 14, lv === 2 ? 0.9 : 0.7); ctx.globalAlpha = 1;
  if (lv === 3) { s.top = undefined; const n = Math.max(0, Math.ceil((s.back - S.t) / 60)); ptext(ctx, Math.floor(n / 60) + ':' + ('0' + n % 60).slice(-2), X * 2, Y * 2 - 46, TEAMC[s.team], 7, '#101624'); } // when it will stand again
}
// ----- what stands about a base: the fire its guardians carry (js/guard.js) and the banners behind it -----
// The fire is painted here in its team's colours, and the banner is a long cloth with the yard's star on it.
const BZFIRE = [['#12307a', '#1f5cc0', '#3a96ee', '#7ed4ff', '#d8f8ff', '#ffffff'], ['#7a1c1c', '#c8401e', '#f07a24', '#ffb83c', '#ffe88a', '#fffbe0']], BZN = 12;
// The fire, BZN frames that run round: a bed of heat with rounded licks climbing out of it, that narrow and break off.
function bzFlame(team, f) {
  const k = 'f' + team + f; if (TWK[k]) return TWK[k]; const W = 23, H = 30, c = document.createElement('canvas'), g = c.getContext('2d'), C = BZFIRE[team], T = f / BZN * 6.283185; c.width = W; c.height = H;
  const V = new Float32Array(W * H), ball = function (cx, cy, r, h) { for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(H - 1, cy + r); y++) for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(W - 1, cx + r); x++) { const q = hyp(x - cx, (y - cy) * 0.86) / r; if (q < 1) V[y * W + x] = Math.max(V[y * W + x], (1 - q * q) * h); } };
  for (let i = 0; i < 3; i++) ball(11 + (i - 1) * 4.2, 24.5 - (i === 1 ? 1.5 : 0) + 0.6 * Math.sin(T + i * 2), i === 1 ? 7 : 5, i === 1 ? 1.25 : 1); // the bed of it
  for (let i = 0; i < 9; i++) { const p = (f / BZN + i * 0.377) % 1, sd = i % 3 - 1, e = 1 - p; ball(11 + sd * 4.4 * e + Math.sin(i * 2.4 + p * 5) * (1 + 1.6 * p), 24 - p * (sd ? 15 : 22), 5.4 * Math.pow(e, 0.75) + 0.7, 0.5 + 0.62 * e); } // licks that climb, narrow and let go
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = V[y * W + x]; if (v <= 0.06) continue; g.fillStyle = C[v > 1.02 ? 5 : v > 0.82 ? 4 : v > 0.56 ? 3 : v > 0.34 ? 2 : v > 0.17 ? 1 : 0]; g.fillRect(x, y, 1, 1); }
  return (TWK[k] = { c: c, w: W, h: H, ax: 11, ay: H - 2 });
}
const BNN = 16;
// The banner's cloth, BNN frames of a slow wave running down it: a sheet hung from a yard, a border, the yard's star, a split tail.
function bnCloth(team, f) {
  const k = 'b' + team + f; if (TWK[k]) return TWK[k]; const W = 27, H = 42, c = document.createElement('canvas'), g = c.getContext('2d'), R = TWR.tile[team], G = TWR.gold[0], T = f / BNN * 6.283185, w = 19; c.width = W; c.height = H;
  const cell = function (i, j) { const mx = Math.abs(i - 9), tail = 33 - Math.max(0, 5 - mx) + (mx > 7 ? 1 : 0); if (j > tail) return null; if (mx === 9 || j > tail - 1.5) return G; const cy = Math.abs(j - 13), d1 = Math.abs(i - 9 - (j - 13)), d2 = Math.abs(i - 9 + (j - 13)); if (mx / 6.5 + cy / 1.8 < 1 || cy / 8.5 + mx / 1.8 < 1) return 6; if (d1 / 2 + d2 / 8 < 1 || d2 / 2 + d1 / 8 < 1) return 4; return j === 2 || j === 25 ? G : 2; };
  for (let j = 0; j < H - 6; j++) { const a = T - j * 0.21, k2 = Math.min(1, j / 14), dx = Math.round(Math.sin(a) * 1.7 * k2), sl = Math.cos(a) * k2; for (let i = 0; i < w; i++) { const b = T - j * 0.21 - i * 0.12, q = cell(i, j); if (q === null) continue; const s = Math.cos(b) * k2, n = q === G ? 3 : q, m = Math.max(0, Math.min(6, n + (s > 0.45 ? 1 : s < -0.5 ? -1 : 0) - (j < 2 ? 1 : 0))); g.fillStyle = (q === G ? G : R)[m]; g.fillRect(4 + i + dx, 5 + j, 1, 1); } }
  const S0 = c.getContext('2d').getImageData(0, 0, W, H), d = S0.data, on = function (x, y) { return x >= 0 && y >= 0 && x < W && y < H && d[(y * W + x) * 4 + 3] > 0; }; g.fillStyle = TWR.tile[team][0]; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) g.fillRect(x, y, 1, 1);
  return (TWK[k] = { c: c, w: W, h: H, ax: 13, ay: 0 });
}
// A statue's or a banner's bare shape, for whoever is behind it to show through (js/xray.js).
function decShape(d, t) {
  const X = Math.round(d.x / 2), Y = Math.round(d.y / 2), T = st.calm ? 0 : t; if (d.dec === 'tot') return twPut(guardPic(d.team), X, Y);
  pxBox(ctx, X - 2, Y - 65, 5, 65, '#000'); pxBox(ctx, X - 12, Y - 56, 25, 4, '#000'); twPut(bnCloth(d.team, Math.floor(T / (st.calm || twGust(d.x, d.y, t) <= 0.4 ? 6 : 4) + d.y) % BNN), X, Y - 58);
}
function drawDecor(d, t) {
  const X = Math.round(d.x / 2), Y = Math.round(d.y / 2), T = st.calm ? 0 : t, gu = st.calm ? 0 : twGust(d.x, d.y, t);
  if (d.dec === 'tot') return drawGuard(d, t); // a guardian with the fire between its horns (js/guard.js)
  // a banner: its mast on a stone foot, the cloth over it
  const M = ['#2c2330', '#46322c', '#61452f', '#805c38', '#a07846'], G = TWR.gold[0], St = TWR.stone[d.team];
  ctx.globalAlpha = 0.26; for (let i = 0; i < 26; i++) pxBox(ctx, X + 1 + Math.round(i * 0.33), Y + Math.round(i * 0.276), 3, 1, '#141a30'); pxBox(ctx, X - 4, Y + 2, 12, 2, '#141a30'); ctx.globalAlpha = 1;
  pxBox(ctx, X - 5, Y - 3, 11, 5, St[0]); pxBox(ctx, X - 4, Y - 3, 9, 4, St[3]); pxBox(ctx, X - 4, Y - 3, 9, 1, St[5]); pxBox(ctx, X + 3, Y - 2, 2, 3, St[2]);
  pxBox(ctx, X - 2, Y - 60, 5, 58, M[0]); pxBox(ctx, X - 1, Y - 60, 3, 58, M[2]); pxBox(ctx, X - 1, Y - 60, 1, 58, M[4]);
  const C = bnCloth(d.team, Math.floor(T / (gu > 0.4 ? 4 : 6) + d.y) % BNN); twPut(C, X, Y - 58);
  pxBox(ctx, X - 12, Y - 56, 25, 4, M[0]); pxBox(ctx, X - 11, Y - 55, 23, 2, M[3]); pxBox(ctx, X - 11, Y - 55, 23, 1, M[4]); [[-13, -56], [11, -56]].forEach(function (q) { pxBox(ctx, X + q[0], Y + q[1], 3, 4, G[1]); pxBox(ctx, X + q[0], Y + q[1], 2, 3, G[4]); });
  pxBox(ctx, X - 2, Y - 64, 5, 5, G[0]); pxBox(ctx, X - 1, Y - 65, 3, 6, G[3]); pxBox(ctx, X - 1, Y - 64, 1, 3, G[5]);
}
// Behind the VS screen: every picture a match can need (js/steady.js warmStart), one small job each. add: those near where
// it starts, whole; later: the rest, with every stage of damage, the ruins, the fire and the banners' cloth.
function towersWarm(map, near, add, later) {
  const had = {}, first = {}, all = []; [0, 1].forEach(function (team) { map.structDefs[team].forEach(function (d) { const lv = towerLv(d); all.push([team, lv]); if (near(d)) first[lv] = 1; }); });
  all.forEach(function (q) { const team = q[0], lv = q[1], id = team + ':' + lv, put = first[lv] ? add : later; if (had[id]) return; had[id] = 1; put(function () { towerShade(lv); });
    for (let g = 0; g < 5; g++) { const to = g ? later : put, k = lv + ':' + g; to(function () { if (TWK[team + ':' + k]) return; if (masonHas(k)) return WAIT; if (!towerSlice(lv, g)) return AGAIN; towerPic(team, lv, g); }); } }); // a slice of it at a time, or all of it from its own thread (js/brush.js)
  const D = map.decor.filter(function (d) { return d.dec === 'tot' || d.dec === 'ban'; }), tot = D.filter(function (d) { return d.dec === 'tot'; }), done = {}; if (tot.length && !TWK.g1) guardWarm(tot.some(near) ? add : later);
  D.forEach(function (d) { const k = d.dec + d.team; if (done[k]) return; done[k] = 1; const n = d.dec === 'tot' ? BZN : BNN; for (let f = 0; f < n; f++) later(function () { if (d.dec === 'tot') bzFlame(d.team, f); else bnCloth(d.team, f); }); });
}
if (typeof module !== 'undefined') module.exports = { towerPaint: towerPaint, TWB: TWB, TWR: TWR, TWM: TWM };
