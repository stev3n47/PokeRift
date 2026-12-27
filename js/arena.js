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
// twice, seated (on the map) and on its feet (c.cheer, js/crowd.js: big hits, KOs, Ultimates, and of its own accord).
const ARENA = { x0: 260, y0: 300, x1: 1740, y1: 940, r: 140 }; // the field, as js/maps.js walls it in (map units)
// Signed distance (half-size pixels) from the field's edge, outward; the stands' depth stretched on the far side and
// squashed on the near one. Returns [distance, how much the edge there faces the camera (the north side: 1)].
function arenaSd(F, x, y) {
  const cx = (F.x0 + F.x1) / 4, cy = (F.y0 + F.y1) / 4, r = F.r / 2, qx = Math.abs(x - cx) - ((F.x1 - F.x0) / 4 - r), dy = Math.abs(y - cy) - ((F.y1 - F.y0) / 4 - r);
  const qy = dy > 0 ? dy / (y < cy ? 1.15 : 0.8) : dy, ox = Math.max(qx, 0), oy = Math.max(qy, 0), L = hyp(ox, oy);
  return [L + Math.min(Math.max(qx, qy), 0) - r, y < cy ? (L > 0 ? oy / L : qy > qx ? 1 : 0) : 0];
}
// What the field is made of: { T, E } as mapTer's, P (see GRD.paint: 3 and half tones up or down, 8 chalk, 64 mown the other way, 16 and 32 paint in
// blue's and red's colour) and for each pixel its distance from the edge (D) and how much the edge there faces us (N).
const PITCH = { track: 11, yard: 50, mow: 36, light: 150, mark: 38, arc: 30 };
// Each half's emblem, painted on its grass between the centre ring and the team's own (v147): blue's a bolt, red's a flame with
// a paler heart, inside a ring of chalk (of its colour it read as an attack's warning). Corners in art pixels from its middle; the flame's rounded off (pitchRound).
const EMBLEM = [{ a: [[9, -29], [-17, 4], [-3, 4], [-10, 28], [18, -8], [3, -8]] }, {
  a: [[1, -31], [7, -19], [14, -11], [14, -20], [22, -7], [24, 6], [20, 18], [11, 25], [0, 27], [-11, 25], [-20, 17], [-23, 5], [-18, -8], [-13, 0], [-9, -6], [-8, -18]],
  b: [[1, -7], [6, 3], [11, 11], [8, 19], [0, 22], [-8, 19], [-11, 11], [-6, 6], [-3, 0]] }];
function pitchRound(P) { for (let q = 0; q < 2; q++) { const O = []; P.forEach(function (a, i) { const b = P[(i + 1) % P.length]; O.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); }); P = O; } return P; }
// How far inside the shape P the point is (below 0: outside, and by how much).
function pitchIn(P, x, y) {
  let on = false, d = 1e9; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j], ex = b[0] - a[0], ey = b[1] - a[1]; if ((a[1] > y) !== (b[1] > y) && x < ex * (y - a[1]) / ey + a[0]) on = !on;
    const k = Math.max(0, Math.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / (ex * ex + ey * ey))); d = Math.min(d, hyp(x - a[0] - ex * k, y - a[1] - ey * k)); } return on ? d : -d;
}
// What is painted at x, y from the middle of team t's emblem: 0 nothing, 8 chalk, 16 or 32 its colour, -1 the heart (mown pale).
let emblemS = null;
function emblemAt(t, x, y) {
  const r = hyp(x, y), R = PITCH.mark; if (r > R) return 0; if (r > R - 1.6) return 8; if (!emblemS) emblemS = EMBLEM.map(function (e, i) { return i ? { a: pitchRound(e.a), b: pitchRound(e.b) } : e; });
  const e = emblemS[t], q = pitchIn(e.a, x, y); if (q < -1.5) return 0; if (q < 0) return 8; return e.b && pitchIn(e.b, x, y) > 0 ? -1 : 16 << t;
}
// The dais in the middle of the field (v150), in art pixels from its centre: a hub of stones laid in rings with an eight-pointed
// star set in it, eight spokes, and a rim round them, turf in between. It stands DAIS.lift pixels proud of the pitch. A
// channel is cut along the rim, the spokes and the hub's edge, and light runs in them for whoever holds the hill
// (js/dais.js). DAIS.r is the hill's own reach (js/game.js MODES.hill.r): the stone's edge is the edge of what counts.
const DAIS = { r: 90, rim: 74, hub: 48, spoke: 4.6, lift: 3 };
// What the pixel at dx, dy is: 0 turf, 1 stone, 2 channel, 3 the star's lit side, 4 its shaded one, 5 the stone's face, towards us.
function daisTop(dx, dy) {
  const r = hyp(dx, dy), D = DAIS; if (r > D.r) return 0; const ax = Math.abs(dx), ay = Math.abs(dy), g = Math.abs(dx - dy) * 0.7071, h = Math.abs(dx + dy) * 0.7071, w = Math.min(ax, ay, g, h);
  if (r >= D.hub && r < D.rim && w > D.spoke) return 0;
  const s1 = ax / 34 + ay / 9 < 1 || ax / 9 + ay / 34 < 1; if (s1 || g / 23 + h / 7 < 1 || g / 7 + h / 23 < 1) return (s1 ? (ax > ay ? dy * dx : -dy * dx) : (g > h ? (dx - dy) * (dx + dy) : -(dx - dy) * (dx + dy))) > 0 ? 4 : 3;
  return (r >= 84 && r < 87) || (r >= 42 && r < 45) || (r < 86 && w < 1) ? 2 : 1;
}
function daisAt(dx, dy) { const a = daisTop(dx, dy); if (a) return a; for (let i = 1; i <= DAIS.lift; i++) if (daisTop(dx, dy - i)) return 5; return 0; }
// Which stone it is on: long blocks round the rim, a kerb outside them, short ones along the spokes, rings in the hub.
function daisStone(dx, dy) {
  const r = hyp(dx, dy), a = Math.atan2(dy, dx) / 6.2832 + 0.5; if (r >= 85.5) return 9000 + Math.floor(a * 46); if (r >= DAIS.rim) return 8000 + Math.floor(a * 32); if (r >= DAIS.hub) return 7000 + Math.floor(a * 8 + 0.5) % 8 * 16 + Math.floor((r - DAIS.hub) / 9);
  if (r >= 43.5) return 6000 + Math.floor(a * 24); const k = Math.floor(r / 7), n = Math.max(1, Math.round(6.2832 * (k + 0.5) * 7 / 10)); return k * 512 + Math.floor((a + (k & 1) * 0.5 / n) * n) % n;
}
// Its colour: the tone of the ramp GRD.R.dais, or below 0 of GRD.R.groove (then 1 more than its tone, the other way).
function daisTone(dx, dy) {
  const k = daisAt(dx, dy); if (k === 5) { let i = 1; while (!daisTop(dx, dy - i)) i++; return 1.5 - i * 0.5; }
  if (k > 2) return k === 3 ? -4 : -3; if (k === 2) return -(daisTop(dx, dy - 1) !== 2 || daisTop(dx - 1, dy) !== 2 ? 1 : 2);
  const u = daisTop(dx, dy - 1), l = daisTop(dx - 1, dy), q = daisStone(dx, dy), h = gHash(q, 3, 41), b = h < 0.3 ? 2.5 : h > 0.75 ? 3.5 : 3;
  if (!u || !l) return 5; if (!daisTop(dx, dy + 1) || !daisTop(dx + 1, dy)) return b + 1; if (u === 2 || l === 2) return b + 1; // the edges catch the light, by the turf and past the channel
  return daisStone(dx + 1, dy) !== q || daisStone(dx, dy + 1) !== q ? 1.5 : daisStone(dx - 1, dy) !== q || daisStone(dx, dy - 1) !== q ? b + 0.5 : b;
}
function* arenaTer(M) {
  const W = M.W / 2, H = M.H / 2, F = M.field || ARENA, L = TE, T = new Uint8Array(W * H), E = new Uint8Array(W * H), P = new Uint8Array(W * H), D = new Float32Array(W * H), N = new Float32Array(W * H);
  const cx = (F.x0 + F.x1) / 4, cy = (F.y0 + F.y1) / 4, hw = (F.x1 - F.x0) / 4, hh = (F.y1 - F.y0) / 4, br = Math.round(M.baseR / 2), Q = PITCH;
  const w1 = gField(W, H, 17, function (x, y, i, j) { return gHash(i, j, 81) * 2 - 1; }), w2 = gField(W, H, 5, function (x, y, i, j) { return gHash(i, j, 82) * 2 - 1; }), A = new Float32Array(W), B = new Float32Array(W);
  const LT = [[-0.55, -0.45], [0.55, -0.45], [-0.55, 0.45], [0.55, 0.45]].map(function (q) { return [cx + hw * q[0], cy + hh * q[1]]; }), bs = M.bases.map(function (b) { return [b.x / 2, b.y / 2]; }), em = bs.map(function (b) { const s = b[0] < cx ? -1 : 1; return [Math.round(cx + s * (DAIS.r + Math.abs(b[0] - cx) - br) / 2), Math.round(b[1])]; });
  for (let y = 0; y < H; y++) { if (y % 90 === 89) yield; w1.row(y, A); w2.row(y, B);
    for (let x = 0, k = y * W; x < W; x++, k++) { const q = arenaSd(F, x + 0.5, y + 0.5), d = q[0], a = A[x], b = B[x]; D[k] = d; N[k] = q[1]; if (d >= 0) { T[k] = L.PAVE; P[k] = 3; continue; }
      let t = L.LAWN, n = 0, z = 0, bd = 1e9, bt = 0, up = 0; for (let i = 0; i < bs.length; i++) { const v = hyp(x - bs[i][0], y - bs[i][1]); if (v < bd) { bd = v; bt = i; } }
      if (bd < Q.yard) t = L.YARD; else if (d > -Q.track + b * 1.3) { t = L.DIRT; E[k] = Math.min(255, -d); }
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy, rc = hyp(dx, dy); if (rc < DAIS.r + 5 && daisAt(dx, dy)) t = L.YARD;
      if (t === L.LAWN) {
        if (rc < DAIS.r) n = Math.floor(Math.atan2(dy, dx) / 0.7854 + 8) & 1 ? 0 : -1; // the turf between the spokes
        else { const s = Math.floor((x - cx + Q.mow / 2) / Q.mow) & 1, c = Math.floor((y - cy + Q.mow / 2) / Q.mow) & 1; n = s ? 1 : -1; if (s ^ c) up = 64; } // stripes, and across them the other way of the mower: its blades lean back (GRD.paint draws them)
        const ax = Math.abs(dx), wr = rc > DAIS.r ? Math.max(0, 1 - Math.abs(rc - DAIS.r - 6) / 13) * (0.55 + 0.45 * Math.abs(dx) / rc) : 0, wb = ax < Math.abs(bs[bt][0] - cx) ? Math.max(0, 1 - Math.abs(bd - br - 9) / 11) * Math.max(0, 1 - Math.abs(dy) / 60) : 0, wear = wr + wb > 0.08 ? Math.max(wr, wb) * 0.62 + a * 0.34 + b * 0.3 : 0; // where feet have worn it: round the dais, and on the way out of a base
        if (wear > 0.52 && rc > DAIS.r + 3) { t = L.DIRT; E[k] = 4; } else if (wear > 0.4) n--;
        let li = 0; for (let j = 0; j < 4 && t === L.LAWN; j++) { const e = 1 - hyp(x - LT[j][0], (y - LT[j][1]) * 1.4) / Q.light; if (e > 0) li += e; }
        if (li + a * 0.07 + b * 0.03 > 0.42) n++; if (hyp((x - cx) / hw, (y - cy) / hh) + a * 0.05 + b * 0.02 > 1.04) n--;
        if ((d >= -Q.track - 4 && d < -Q.track - 2) || (Math.abs(dx) < 1 && rc > DAIS.r + 4)) z = 8; // the lines: round the edge, and halfway up to the dais
        if (rc < DAIS.r + 8 && daisTop(dx - 2, dy - DAIS.lift - 2)) n -= 2; // the dais's shadow
        if (bd < br + 1 && d < -Q.track - 3) z = bd > br - 1 ? 8 : bd > br - 5 && bd < br - 2 ? 16 << bt : z; // where a team is safe: chalk, and a band of its colour inside
        if (Math.abs(bd - br - Q.arc) < 1 && d < -Q.track - 6 && Math.abs(dx) < Math.abs(bs[bt][0] - cx) && (Math.atan2(y - bs[bt][1], Math.abs(x - bs[bt][0])) * 26 / Math.PI + 60) % 2 < 1.2) z = 8; // and a dashed arc in front of it
        const m = emblemAt(bt, x + 0.5 - em[bt][0], y + 0.5 - em[bt][1]); if (m > 0) z = m; else if (m < 0) n = 3;
      }
      if (q[1] > 0.1 && d > -10 * q[1] + b) n -= d > -6 * q[1] + b * 0.5 ? 3 : 1; // the far wall's shadow, shorter as the wall turns to the side
      T[k] = t; P[k] = Math.max(0, Math.min(6, n + 3)) | z | up; } }
  return { W: W, H: H, T: T, E: E, P: P, D: D, N: N, F: F, cx: cx, cy: cy, hw: hw, hh: hh };
}
// The boards along the far wall: five by five signs, and arrows that point at the middle.
const BOARD = [['..#..', '.###.', '#####', '.###.', '.#.#.'], ['...#.', '..##.', '.###.', '.##..', '.#...'], ['..#..', '.###.', '#####', '#####', '.###.'], ['...##', '.####', '###.#', '##.#.', '#.#..'], ['..#..', '.#.#.', '#.#.#', '.#.#.', '..#..']];
// The crowd (v143): people, nine pixels tall, seen from the front on the far side, from the side at the ends and from behind on
// the near side; and the same three on their feet, arms up. h, H: hair (or a cap) and its light, s, S: skin, e: an eye,
// m: a shout, c, C: shirt, w: a scarf or a collar, l: legs.
const FAN = {
  front: ['.hHHh.', 'hHhhhh', 'hssssh', 'sesses', '.sSSs.', 'cwwwwc', 'cccccc', 'sCccCs', '.CCCC.'],
  side: ['.hHHh.', 'hHhhhh', 'hhhsss', 'hhsese', '.hssS.', '.cwwwc', '.ccccc', '.cCcsC', '.CCCC.'],
  back: ['..HH..', '.hHhh.', '.hhhh.', '.hhhh.', 'cchhcc', 'cwwwwc', 'cCccCc', 'CCccCC'],
  front2: ['s......s', 's.hHHh.s', 'chHhhhhc', 'chsssshc', '.sesses.', '.ssmmss.', '.cwwwwc.', '..cccc..', '..cCCc..', '..l..l..', '..l..l..'],
  side2: ['s......s', 's.hHHh.s', 'chHhhhhc', 'chhhsssc', '.hhsese.', '..hsms..', '..cwwwc.', '..cccc..', '..cCCc..', '..l..l..', '..l..l..'],
  back2: ['s......s', 's..HH..s', 'c.hHhh.c', 'c.hhhh.c', 'cchhhhcc', '.cchhcc.', '.cwwwwc.', '..cccc..', '..cCCc..', '..l..l..'],
  scarf: ['wwwwwwww', 'swwwwwws'], // held up over the head instead of the first two rows
};
const FAN_W = 7, FAN_H = 10; // how far apart they sit, along a side and down an end
function pitchOpts(M, t) { return { W: t.W, H: t.H, T: t.T, E: t.E, P: t.P, yards: M.bases.map(function (b, i) { return { x: b.x / 2, y: b.y / 2, r: PITCH.yard, t: i }; }).concat({ x: t.cx, y: t.cy, r: DAIS.r + 4, t: 0, d: 1 }), side: function (x) { return x > t.cx ? 1 : 0; } }; } // how GRD.paint is to paint it
function* bakeArena() {
  const q0 = yield* layGround(MAP, BAKE && BAKE.map === MAP ? BAKE.br : null), t = q0.t, c = q0.c, g = q0.g, BW = t.W, BH = t.H, F = t.F, SDF = t.D, NY = t.N, cx = t.cx, cy = t.cy, hw = t.hw, hh = t.hh; yield; // the pitch: js/brush.js
  let sd = 9; const R = function () { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }, ri = function (n) { return (R() * n) | 0; };
  const rgb = function (h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }, mul = function (q, k) { return [q[0] * k, q[1] * k, q[2] * k]; }, un = function (v) { return [v & 255, (v >> 8) & 255, (v >> 16) & 255]; };
  const A = g.createImageData(BW, BH), B = g.createImageData(BW, BH), DA = A.data, DB = B.data, NI = g.createImageData(BW, BH), DN = NI.data; // NI: how dark each pixel gets by night (js/floods.js)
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
  // the seat a pixel is on: its place along the tier (FAN_W pixels on the sides, FAN_H down the ends, an arc's length round the corners) and how far into it;
  // every other tier moved along by half a seat, so nobody sits right behind anybody
  const ihw = hw - F.r / 2, ihh = hh - F.r / 2, seatOf = function (x, y, d, tr) {
    const qx = Math.abs(x - cx) - ihw, qy = Math.abs(y - cy) - ihh, v = qx <= 0 ? x : qy <= 0 ? y : Math.atan2(qy, qx) * (F.r / 2 + d), n = qx > 0 && qy <= 0 ? FAN_H : FAN_W, o = tr & 1 ? n >> 1 : 0, i = Math.floor((v + o) / n); return [(qx <= 0 ? 'h' : qy <= 0 ? 'v' : 'c') + i, v + o - i * n]; };
  for (let y = 0; y < BH; y++) { if (y % 100 === 99) yield; for (let x = 0; x < BW; x++) {
    const k = y * BW + x, d = SDF[k], ny = NY[k], wt = WT(ny); if (d < 0) { const v = 1.2 + 2.6 * clamp(hyp((x - cx) / hw, (y - cy) / hh) - 0.42, 0, 1), i = k * 4; DN[i] = 8; DN[i + 1] = 18; DN[i + 2] = 62; DN[i + 3] = [0, 26, 46, 64][Math.min(3, fldTone(v, x, y))]; continue; } let col; // (the pitch: brightest in the middle)
    if (d < wt) col = wallAt2(x, d, ny, wt);
    else { // the stands: a step's front (on the far side), then the seats; the upper tiers in the roof's shade
      const s = d - wt, tr = Math.floor(s / T), f = (s % T) / T, sh = (1 - Math.min(0.4, tr * 0.035)) * (ny > 0.5 && Math.floor((x - cx + 6060) / 120) % 2 ? 0.93 : 1);
      const am = Math.abs(((x - cx) % 120 + 120) % 120 - 60), aisle = ny > 0.5 && am < 3;
      if (x < 3 || y < 3 || x >= BW - 3 || y >= BH - 3) col = ROOF;
      else if (aisle) col = mul(AISLE, (f < 0.3 ? 0.7 : f < 0.42 ? 1.2 : 1) * sh);
      else if (ny > 0.3 ? f < 0.3 : f < 0.18) col = mul(RISER, sh * (ny > 0.5 && am < 4.2 ? 1.6 : 1));
      else col = mul(SEAT[side(x)], sh * (seatOf(x, y, d, tr)[1] < 1 ? 0.72 : f > 0.85 ? 0.82 : f < (ny > 0.3 ? 0.42 : 0.3) ? 1.16 : 1));
    }
    { const s = d - wt, v = s < 0 ? 0.6 : 1.4 + Math.min(4, Math.sqrt(s / 6.5)), n = Math.min(5, fldTone(v, x, y)), i = k * 4; DN[i] = 9; DN[i + 1] = 8; DN[i + 2] = 34; DN[i + 3] = [0, 46, 88, 124, 156, 184][n]; } // the pitch's light spills over its wall, tier by tier less
    put(DA, x, y, col); if (d >= wt) put(DB, x, y, col); // the cheering crowd's layer: the stands only
  } }
  yield;
  // the crowd: a fan on most seats, in their team's shirt on that team's end. Frame B: on their feet with their arms up.
  const SKIN = [['#f4cfa8', '#d49c70'], ['#dfab7c', '#b67c50'], ['#a86f48', '#814e30'], ['#75492c', '#54321e'], ['#ecbf98', '#c68f66']], HAIR = [['#33231a', '#5c4030'], ['#5e3c22', '#8a5c34'], ['#c08a42', '#e8bc6c'], ['#1c1a22', '#403c4c'], ['#8c4628', '#bc6a40'], ['#c8c0b4', '#ece8e0']];
  const SHIRT = [[['#3a68cc', '#28488f'], ['#5686e2', '#3a62ae'], ['#2d4ca2', '#1f3572'], ['#dfe2ea', '#a4abba']], [['#cc3c48', '#8f2834'], ['#e25a58', '#ac3e42'], ['#a42c3a', '#731f2a'], ['#ebe2de', '#b8a8a2']], [['#dcdcdc', '#a2a2aa'], ['#dcae44', '#a27a28'], ['#4a4c58', '#30323c'], ['#5c9658', '#3e6c42'], ['#9462ac', '#674280']]];
  const BAND = [['#f0f2f6', '#7ab0ff'], ['#fbeeea', '#ff9a86'], ['#f0f2f6', '#5a8af0', '#e85c5c']], pair = function (a) { return a.map(rgb); }, SK = SKIN.map(pair), HR = HAIR.map(pair), SR = SHIRT.map(function (a) { return a.map(pair); }), BD = BAND.map(pair), DARK = rgb('#241a20'), LEG = rgb('#262b3c');
  const seen = {}, seats = []; // seats: each fan's head and tier, in map units (the flashes and the flags, v119)
  for (let y = 10; y < BH - 4; y++) { if (y % 100 === 99) yield; for (let x = 4; x < BW - 9; x++) {
    const k = y * BW + x, d = SDF[k], ny = NY[k], wt = WT(ny); if (d < wt + 2) continue;
    const s = d - wt, tr = Math.floor(s / T), f = (s % T) / T, far = ny > 0.3, south = y > cy, f0 = far ? 0.62 : 0.4;
    if (f < f0 || f >= f0 + 0.16) continue; // feet on the seat's back half
    const key = tr + (x < cx ? 'w' : 'e') + (south ? 's' : 'n') + seatOf(x, y, d, tr)[0]; if (seen[key]) continue; seen[key] = 1;
    const am = ((x - cx) % 120 + 120) % 120; if (ny > 0.5 && am > 50 && am < 65) continue; // the aisles stay clear (six pixels of a fan stand right of x)
    if (R() < 0.14) continue; // an empty seat
    const sd2 = side(x), sk = SK[ri(5)], sp = SR[sd2], sr = sp[ri(R() < 0.75 ? Math.min(3, sp.length) : sp.length)], cap = R() < 0.18, hr = cap ? [sr[1], sr[0]] : HR[ri(6)], bd = R() < 0.3 ? BD[sd2][ri(BD[sd2].length)] : null, up2 = !!bd && R() < 0.6, sh = (1 - Math.min(0.42, tr * 0.04)) * (0.94 + R() * 0.08);
    const qx = Math.abs(x - cx) - ihw, qy = Math.abs(y - cy) - ihh, view = qx > 0 && qx > qy * 1.6 ? 'side' : south ? 'back' : 'front', mir = view === 'side' && x > cx, px = x + (view === 'side' ? 1 : 0), Q = { h: hr[0], H: hr[1], s: sk[0], S: sk[1], e: DARK, m: DARK, c: sr[0], C: sr[1], w: bd || sr[0], l: LEG };
    seats.push((px + 3) * 2, (y - 8) * 2, tr, south ? 1 : 0);
    [[DA, FAN[view], 0], [DB, FAN[view + '2'], -1]].forEach(function (fr) { const L = fr[1], n = L.length, w = L[0].length; for (let r = 0; r < n; r++) { const row = fr[2] && up2 && r < 2 ? FAN.scarf[r] : L[r]; for (let i = 0; i < w; i++) { const q = Q[row[mir ? w - 1 - i : i]]; if (q) put(fr[0], px + fr[2] + i, y - n + 1 + r, mul(q, sh)); } } });
  } }
  yield; const cb = document.createElement('canvas'); cb.width = BW; cb.height = BH; const h = cb.getContext('2d'); h.putImageData(A, 0, 0); g.drawImage(cb, 0, 0); h.putImageData(B, 0, 0); c.seats = seats; c.cheer = cb; yield; c.night = document.createElement('canvas'); c.night.width = BW; c.night.height = BH; c.night.getContext('2d').putImageData(NI, 0, 0); yield;
  // floodlight masts at the corners of the stands (js/floods.js), dark: whether they are lit is drawn each frame
  c.masts = [[cx - hw - 34, cy - hh - 12], [cx + hw + 34, cy - hh - 12], [cx - hw - 34, cy + hh + 40], [cx + hw + 34, cy + hh + 40]].map(function (q) { return [Math.round(q[0]), Math.round(q[1])]; });
  c.masts.forEach(function (m) { g.drawImage(fldMast(m[1] > cy, false), m[0] - 15, m[1] - 68); });
  // what grows: the lawn's tufts, thinned (it is mown), none on a line; flowers only along the track
  c.ter = t.T; c.grow = []; c.growW = Math.ceil(BW / CHK); const at = function (x, y) { return x < 0 || y < 0 || x >= BW || y >= BH ? TE.LEAF : t.T[y * BW + x]; };
  for (let j = 0; j * CHK < BH; j++) for (let i = 0; i < c.growW; i++) { const a = GRD.grows(i * CHK, j * CHK, CHK, at), o = [];
    for (let k = 0; k < a.length; k += 3) { const x = a[k], y = a[k + 1], s = a[k + 2] - GRD.TCN, m = Math.min(BH - 1, y + 3) * BW + Math.min(BW - 1, x + 2); if (s < GRD.FLOW ? gHash(x, y, 45) > 0.4 || t.P[m] & 56 || hyp(x - cx, y - cy) < DAIS.hub : SDF[m] < -30) continue; o.push(x, y, a[k + 2]); }
    c.grow.push(Int16Array.from(o)); }
  return c;
}
