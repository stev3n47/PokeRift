'use strict';
// ===== The stadium (v118; painted again in v135) =====
// Duel and Hill are fought in a stadium of their own (js/maps.js MAPS.arena): a pitch walled in by stands, painted once at
// one pixel to an art pixel like the other maps.
//
// The pitch is laid by the same painter as Skirmish and the Rift (js/ground.js GRD.paint), from a map of what each art pixel
// is: mown lawn, a clay track along the wall, a stone yard at each end. A second map (P) says what was done to it: the mown
// stripes, the star cut into the grass of the centre circle, the pools of the floodlights and the wall's shadow each move a
// pixel along its own ramp by half tones, never by mixing colours; the lines are chalk, worn where blades stand through it.
// The map is kept (c.ter, c.grow), so the grass parts, burns and is cut here as it does in the meadows.
//
// The stands are tiers that follow the field's rounded edge outward, drawn as a camera looking down from the south sees
// them: on the far (north) side each step's front shows and the tiers stand taller, on the near side they are squashed and
// we see the backs of the crowd. Each end's seats and most of its fans are in that team's colour. The crowd is painted
// twice, seated (on the map) and on its feet (c.cheer, js/main.js drawCheer: big hits, KOs, Ultimates).
const ARENA = { x0: 260, y0: 300, x1: 1740, y1: 940, r: 140 }; // the field, as js/maps.js walls it in (map units)
// Signed distance (half-size pixels) from the field's edge, outward; the stands' depth stretched on the far side and
// squashed on the near one. Returns [distance, how much the edge there faces the camera (the north side: 1)].
function arenaSd(F, x, y) {
  const cx = (F.x0 + F.x1) / 4, cy = (F.y0 + F.y1) / 4, r = F.r / 2, qx = Math.abs(x - cx) - ((F.x1 - F.x0) / 4 - r), dy = Math.abs(y - cy) - ((F.y1 - F.y0) / 4 - r);
  const qy = dy > 0 ? dy / (y < cy ? 1.15 : 0.8) : dy, ox = Math.max(qx, 0), oy = Math.max(qy, 0), L = Math.hypot(ox, oy);
  return [L + Math.min(Math.max(qx, qy), 0) - r, y < cy ? (L > 0 ? oy / L : qy > qx ? 1 : 0) : 0];
}
// What the field is made of: { T, E } as mapTer's, P (see GRD.paint: 3 and half tones up or down, 8 chalk, 16 and 32 paint in
// blue's and red's colour) and for each pixel its distance from the edge (D) and how much the edge there faces us (N).
const PITCH = { track: 11, yard: 50, ring: 46, mow: 36, light: 150 };
function* arenaTer(M) {
  const W = M.W / 2, H = M.H / 2, F = M.field || ARENA, L = TE, T = new Uint8Array(W * H), E = new Uint8Array(W * H), P = new Uint8Array(W * H), D = new Float32Array(W * H), N = new Float32Array(W * H);
  const cx = (F.x0 + F.x1) / 4, cy = (F.y0 + F.y1) / 4, hw = (F.x1 - F.x0) / 4, hh = (F.y1 - F.y0) / 4, br = Math.round(M.baseR / 2), Q = PITCH;
  const w1 = gField(W, H, 17, function (x, y, i, j) { return gHash(i, j, 81) * 2 - 1; }), w2 = gField(W, H, 5, function (x, y, i, j) { return gHash(i, j, 82) * 2 - 1; }), A = new Float32Array(W), B = new Float32Array(W);
  const LT = [[-0.55, -0.45], [0.55, -0.45], [-0.55, 0.45], [0.55, 0.45]].map(function (q) { return [cx + hw * q[0], cy + hh * q[1]]; }), bs = M.bases.map(function (b) { return [b.x / 2, b.y / 2]; });
  for (let y = 0; y < H; y++) { if (y % 90 === 89) yield; w1.row(y, A); w2.row(y, B);
    for (let x = 0, k = y * W; x < W; x++, k++) { const q = arenaSd(F, x + 0.5, y + 0.5), d = q[0], a = A[x], b = B[x]; D[k] = d; N[k] = q[1]; if (d >= 0) { T[k] = L.PAVE; P[k] = 3; continue; }
      let t = L.LAWN, n = 0, z = 0, bd = 1e9, bt = 0; for (let i = 0; i < bs.length; i++) { const v = Math.hypot(x - bs[i][0], y - bs[i][1]); if (v < bd) { bd = v; bt = i; } }
      if (bd < Q.yard) t = L.YARD; else if (d > -Q.track + b * 1.3) { t = L.DIRT; E[k] = Math.min(255, -d); }
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy, rc = Math.hypot(dx, dy);
      if (t === L.LAWN) {
        if (rc < Q.ring - 1) { // the star: eight points, one half of each mown one way and the other against it
          const ax = Math.abs(dx), ay = Math.abs(dy), dg = Math.abs(dx - dy) * 0.7071, dh = Math.abs(dx + dy) * 0.7071, s1 = ax / 41 + ay / 11 < 1 || ax / 11 + ay / 41 < 1, s2 = dg / 29 + dh / 9 < 1 || dg / 9 + dh / 29 < 1;
          if (rc > 7.5 && (s1 || s2)) n = (s1 ? (ax > ay ? dy * dx : -dy * dx) : (dg > dh ? (dx - dy) * (dx + dy) : -(dx - dy) * (dx + dy))) > 0 ? -1 : 2;
        } else n = Math.floor((x - cx + Q.mow / 2 + (gHash(x, y >> 1, 44) - 0.5) * 3) / Q.mow) & 1; // mown up and down, the edge of a stripe as ragged as the blades
        let li = 0; for (let j = 0; j < 4; j++) { const e = 1 - Math.hypot(x - LT[j][0], (y - LT[j][1]) * 1.4) / Q.light; if (e > 0) li += e; }
        if (li + a * 0.07 + b * 0.03 > 0.42) n++; if (Math.hypot((x - cx) / hw, (y - cy) / hh) + a * 0.05 + b * 0.02 > 1.04) n--;
        if ((d >= -Q.track - 4 && d < -Q.track - 2) || (Math.abs(dx) < 1 && rc > Q.ring) || Math.abs(rc - Q.ring) < 1 || Math.abs(rc - 6) < 1 || rc < 1.5) z = 8; // the lines: round the edge, halfway, the centre ring and its spot
        if (bd < br + 1 && d < -Q.track - 3) z = bd > br - 1 ? 8 : bd > br - 5 && bd < br - 2 ? 16 << bt : z; // where a team is safe: chalk, and a band of its colour inside
      }
      if (q[1] > 0.1 && d > -10 * q[1] + b) n -= d > -6 * q[1] + b * 0.5 ? 3 : 1; // the far wall's shadow, shorter as the wall turns to the side
      T[k] = t; P[k] = Math.max(0, Math.min(6, n + 3)) | z; } }
  return { W: W, H: H, T: T, E: E, P: P, D: D, N: N, F: F, cx: cx, cy: cy, hw: hw, hh: hh };
}
// The boards along the far wall: five by five signs, and arrows that point at the middle.
const BOARD = [['..#..', '.###.', '#####', '.###.', '.#.#.'], ['...#.', '..##.', '.###.', '.##..', '.#...'], ['..#..', '.###.', '#####', '#####', '.###.'], ['...##', '.####', '###.#', '##.#.', '#.#..'], ['..#..', '.#.#.', '#.#.#', '.#.#.', '..#..']];
function* bakeArena() {
  const t = yield* arenaTer(MAP), BW = t.W, BH = t.H, F = t.F, SDF = t.D, NY = t.N, cx = t.cx, cy = t.cy, hw = t.hw, hh = t.hh, c = document.createElement('canvas'); c.width = BW; c.height = BH; yield;
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  yield* GRD.paint({ W: BW, H: BH, T: t.T, E: t.E, P: t.P, g: g, yards: MAP.bases.map(function (b, i) { return { x: b.x / 2, y: b.y / 2, r: PITCH.yard, t: i }; }), side: function (x) { return x > cx ? 1 : 0; } });
  let sd = 9; const R = function () { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }, ri = function (n) { return (R() * n) | 0; };
  const rgb = function (h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }, mul = function (q, k) { return [q[0] * k, q[1] * k, q[2] * k]; }, un = function (v) { return [v & 255, (v >> 8) & 255, (v >> 16) & 255]; };
  const A = g.createImageData(BW, BH), B = g.createImageData(BW, BH), DA = A.data, DB = B.data;
  const put = function (D, x, y, q) { if (x < 0 || y < 0 || x >= BW || y >= BH) return; const i = (y * BW + x) * 4; D[i] = q[0]; D[i + 1] = q[1]; D[i + 2] = q[2]; D[i + 3] = 255; };
  const INK = GRD.R.ink.map(function (r) { return Array.from(r).map(un); }), COPE = ['#5b6273', '#8d93a3', '#b4b9c6', '#d5d9e2', '#f0f2f6'].map(rgb), RISER = rgb('#3a3f4e'), AISLE = rgb('#767b89'), ROOF = rgb('#1b1e28'), BASE = rgb('#1a2134'), SIGN = rgb('#f7f0dc');
  const SEAT = [rgb('#2c4a86'), rgb('#86303c'), rgb('#5c5f6c')], WALL = 8, T = 9, side = function (x) { return x < cx - 50 ? 0 : x > cx + 50 ? 1 : 2; };
  // the wall round the field: d in from its foot, wt its whole depth. On the far side we see its face, eight pixels of boards
  // in each half's colour under a stone coping; elsewhere only its top, with a stripe of that colour along it.
  const wallAt2 = function (x, d, ny, wt) {
    const tm = x < cx ? 0 : 1, I = INK[tm], fh = Math.round(ny * 9), u0 = Math.abs(x + 0.5 - cx) | 0, bn = (u0 / 24) | 0, u = u0 % 24, r = d | 0;
    if (r < fh) { if (r === 0) return BASE; let n = bn % 2 ? 3 : 4; if (r === fh - 1) n += 3; else if (r === 1) n--; if (ny < 0.97) return I[n];
      if (u === 0) return I[1]; if (u === 1 && r < fh - 1) return I[n + 2];
      const j = 6 - r; if (j < 0 || j > 4) return I[n]; // the signs' rows, from the top
      if (bn % 2) { const G = BOARD[(bn >> 1) % 5]; if (u >= 10 && u < 15) return G[j][tm ? 14 - u : u - 10] === '#' ? SIGN : I[n]; return I[n]; }
      const v = u - Math.abs(j - 2); return v === 6 || v === 7 || v === 12 || v === 13 || v === 18 || v === 19 ? I[n + 3] : I[n]; }
    const s = d - fh, w = wt - fh; if (s < 1) return fh ? COPE[4] : BASE; if (!fh && s >= 2 && s < 4) return I[s < 3 ? 7 : 5]; return s > w - 1 ? COPE[0] : s > w - 2.2 ? COPE[1] : COPE[fh ? 3 : s < 2 ? 4 : 2]; };
  const WT = function (ny) { return WALL + 5 * ny; };
  for (let y = 0; y < BH; y++) { if (y % 100 === 99) yield; for (let x = 0; x < BW; x++) {
    const k = y * BW + x, d = SDF[k], ny = NY[k], wt = WT(ny); if (d < 0) continue; let col;
    if (d < wt) col = wallAt2(x, d, ny, wt);
    else { // the stands: a step's front (on the far side), then the seats; the upper tiers in the roof's shade
      const s = d - wt, tr = Math.floor(s / T), f = (s % T) / T, sh = (1 - Math.min(0.4, tr * 0.035)) * (ny > 0.5 && Math.floor((x - cx + 6060) / 120) % 2 ? 0.93 : 1);
      const am = Math.abs(((x - cx) % 120 + 120) % 120 - 60), aisle = ny > 0.5 && am < 3;
      if (x < 3 || y < 3 || x >= BW - 3 || y >= BH - 3) col = ROOF;
      else if (aisle) col = mul(AISLE, (f < 0.3 ? 0.7 : f < 0.42 ? 1.2 : 1) * sh);
      else if (ny > 0.3 ? f < 0.3 : f < 0.18) col = mul(RISER, sh * (ny > 0.5 && am < 4.2 ? 1.6 : 1));
      else col = mul(SEAT[side(x)], sh * (f > 0.85 ? 0.82 : f < (ny > 0.3 ? 0.42 : 0.3) ? 1.16 : 1));
    }
    put(DA, x, y, col); if (d >= wt) put(DB, x, y, col); // the cheering crowd's layer: the stands only
  } }
  yield;
  // the crowd: a fan on most seats, in their team's shirt on that team's end; on the far side we see their faces, on the
  // near side the backs of their heads. Frame B: on their feet with their arms up.
  const SKIN = ['#f1c8a0', '#d9a477', '#a86f48', '#6e4428', '#e8b890'].map(rgb), HAIR = ['#2a1c14', '#5a3a20', '#c89048', '#101010', '#8a4a2a', '#d8d0c0'].map(rgb);
  const SHIRT = [['#3a6ad8', '#5a8af0', '#2a4ab0', '#e8e8e8'], ['#d83a4a', '#f05a5a', '#b02a3a', '#e8e8e8'], ['#e8e8e8', '#f0c040', '#3a3a3a', '#60a060', '#a060c0']].map(function (a) { return a.map(rgb); });
  // One fan per seat: a seat is a tier and a step along it (4 pixels on the straights, 5 down the ends, an arc's length
  // round the corners), placed at the first pixel of the seat's back half that we meet.
  const seen = {}, ihw = hw - F.r / 2, ihh = hh - F.r / 2, seats = []; // seats: each fan's head and tier, in map units (the flashes and the flags, v119)
  for (let y = 4; y < BH - 4; y++) { if (y % 200 === 199) yield; for (let x = 3; x < BW - 5; x++) {
    const k = y * BW + x, d = SDF[k], ny = NY[k], wt = WT(ny); if (d < wt + 2) continue;
    const s = d - wt, tr = Math.floor(s / T), f = (s % T) / T, far = ny > 0.3, south = y > cy, f0 = far ? 0.62 : 0.5;
    if (f < f0 || f >= f0 + 0.16) continue; // feet on the seat's back half
    const qx = Math.abs(x - cx) - ihw, qy = Math.abs(y - cy) - ihh;
    const at = qx <= 0 ? 'h' + (x >> 2) : qy <= 0 ? 'v' + Math.floor(y / 5) : 'c' + Math.floor(Math.atan2(qy, qx) * (F.r / 2 + d) / 4);
    const key = tr + (x < cx ? 'w' : 'e') + (south ? 's' : 'n') + at; if (seen[key]) continue; seen[key] = 1;
    if (Math.abs(((x - cx) % 120 + 120) % 120 - 60) < 5 && ny > 0.5) continue; // the aisles stay clear
    if (R() < 0.2) continue; // an empty seat
    const sk = SKIN[ri(5)], hr = HAIR[ri(6)], sp = SHIRT[side(x)], sr = sp[ri(R() < 0.7 ? Math.min(3, sp.length) : sp.length)], sr2 = mul(sr, 0.75), sh = 1 - Math.min(0.4, tr * 0.035);
    const px = x + ri(2), py = y, P = function (D, dx, dy, q) { put(D, px + dx, py + dy, mul(q, sh)); }; seats.push((px + 1) * 2, (py - 4) * 2, tr, south ? 1 : 0);
    [[DA, 0], [DB, -1]].forEach(function (fr) { const D = fr[0], up = fr[1];
      for (let i = 0; i < 3; i++) { P(D, i, -4 + up, hr); P(D, i, -3 + up, south ? hr : sk); P(D, i, -2 + up, sr); P(D, i, -1 + up, sr2); }
      if (!south) P(D, 1, -3 + up, mul(sk, 0.8));
      if (up) { P(D, -1, -4 + up, sk); P(D, 3, -4 + up, sk); P(D, -1, -3 + up, sr); P(D, 3, -3 + up, sr); } });
  } }
  yield; const cb = document.createElement('canvas'); cb.width = BW; cb.height = BH; const h = cb.getContext('2d'); h.putImageData(A, 0, 0); g.drawImage(cb, 0, 0); h.putImageData(B, 0, 0); c.seats = seats; c.cheer = cb; yield;
  // floodlight masts at the corners of the stands, their lamps lit
  [[cx - hw - 34, cy - hh - 40], [cx + hw + 34, cy - hh - 40], [cx - hw - 30, cy + hh + 34], [cx + hw + 30, cy + hh + 34]].forEach(function (q) {
    const x = Math.round(q[0]), y = Math.round(q[1]);
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x - 1, y + 2, 4, 26); g.fillStyle = '#5a5f6c'; g.fillRect(x, y, 2, 26); g.fillStyle = '#8d93a3'; g.fillRect(x, y, 1, 26);
    g.fillStyle = '#101624'; g.fillRect(x - 9, y - 9, 20, 10); g.fillStyle = '#3a3f4e'; g.fillRect(x - 8, y - 8, 18, 8);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { g.fillStyle = '#fff7d0'; g.fillRect(x - 7 + i * 4, y - 7 + j * 4, 3, 3); g.fillStyle = '#ffffff'; g.fillRect(x - 7 + i * 4, y - 7 + j * 4, 1, 1); }
  });
  // what grows: the lawn's tufts, thinned (it is mown), none on a line or the star; flowers only along the track
  c.ter = t.T; c.grow = []; c.growW = Math.ceil(BW / CHK); const at = function (x, y) { return x < 0 || y < 0 || x >= BW || y >= BH ? TE.LEAF : t.T[y * BW + x]; };
  for (let j = 0; j * CHK < BH; j++) for (let i = 0; i < c.growW; i++) { const a = GRD.grows(i * CHK, j * CHK, CHK, at), o = [];
    for (let k = 0; k < a.length; k += 3) { const x = a[k], y = a[k + 1], s = a[k + 2] - 6, m = Math.min(BH - 1, y + 3) * BW + Math.min(BW - 1, x + 2); if (s < GRD.FLOW ? gHash(x, y, 45) > 0.4 || t.P[m] > 7 || Math.hypot(x - cx, y - cy) < PITCH.ring : SDF[m] < -30) continue; o.push(x, y, a[k + 2]); }
    c.grow.push(Int16Array.from(o)); }
  return c;
}
