'use strict';
// ===== The ground (v134) =====
// Skirmish's and the Rift's ground, painted a pixel at a time from our own colour ramps, in the way of IsleMon's island
// (github.com/stev3n47/IsleMon, js/royale/ground.js). Until v133 it was laid with 16 x 16 tiles from an art pack, a flat
// green and a flat brown with a hard edge between them.
//
// It is made in two steps. mapTer() says what each art pixel is: water, sand, lawn, jungle, tall grass, dirt, paving, a
// boardwalk, rock, or the floor under the trees (map.ter, one byte a pixel; the waves, the footprints and the meadow read
// it too, so they meet the banks where they are drawn). Every edge is bent by noise, so no road or bank is ruled.
// GRD.paint() then colours it. A ramp is one material in eleven tones, dark to light, its shadows leaning blue and its
// lights yellow. A pixel takes its ground's middle tone, moved a step or two by slow noise (patches), by the ground's own
// pattern (blades, ripples, cobbles, planks) and by what lies beside it: grass stands a little above bare ground, so its
// blade tips poke up over the edge above it and it throws a short shadow on the ground below; sand darkens where the
// river wets it; the water turns pale and foams along its banks. Then small stamps (pebbles, leaves, shells) are dropped on
// a jittered grid. What grows (the tufts, the flowers, the clumps of tall grass) is not in this picture: GRD.grows() says
// where each stands, and the meadow (js/meadow.js) draws them on top, moving. Only looks: nothing here touches a match.
const TE = { DEEP: 0, SHAL: 1, SAND: 2, LAWN: 3, TALL: 4, WOOD: 5, ROCK: 6, DIRT: 7, PAVE: 8, PLANK: 9, LEAF: 10, FORD: 11, YARD: 12 };
// The hash everything is scattered by: a number from 0 to 1 for a place and a seed, the same on every device.
function gHash(x, y, s) { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1440662683)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
// A field of numbers over the map, kept every st pixels and read a row at a time, blended between: noise (a random number
// at each corner), or anything slow to work out that changes slowly (the distance to a lane).
function gField(W, H, st, fn) {
  const w = Math.ceil(W / st) + 2, h = Math.ceil(H / st) + 2, a = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) a[j * w + i] = fn(i * st, j * st, i, j);
  const U = new Float64Array(W), K = new Uint16Array(W), L = new Float64Array(w); for (let x = 0; x < W; x++) { K[x] = x / st; U[x] = x / st - K[x]; }
  return { row: function (y, out) { const fy = y / st, j = Math.floor(fy), v = fy - j, o = j * w; for (let i = 0; i < w; i++) L[i] = a[o + i] + (a[o + w + i] - a[o + i]) * v; for (let x = 0; x < W; x++) { const k = K[x], p = L[k]; out[x] = p + (L[k + 1] - p) * U[x]; } return out; } }; // between the two rows of corners first, then along (v145: two blends a pixel fewer)
}
const GRD = (function () {
  const hx = function (s) { return [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)]; };
  const pk = function (c) { return ((255 << 24) | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0; }; // a colour as one word of ImageData
  // six tones, with a half step between each: eleven
  const rp = function (a) { const c = a.map(hx), o = []; for (let i = 0; i < 6; i++) { o.push(pk(c[i])); if (i < 5) o.push(pk([0, 1, 2].map(function (j) { return Math.round((c[i][j] + c[i + 1][j]) / 2); }))); } return Uint32Array.from(o); };
  const R = {
    grass: rp(['#24533f', '#2f6c47', '#40874f', '#57a257', '#76bb5f', '#a0d36e']),
    tall: rp(['#173d33', '#1f5239', '#2b6b41', '#3f874a', '#5ca553', '#8cc65f']),
    wood: rp(['#1c4236', '#275a3f', '#357347', '#488c4f', '#62a558', '#8ac163']), // the jungle's grass: a step darker and bluer than the lawn
    leaf: rp(['#12302f', '#183d35', '#1f4a39', '#28593f', '#376b45', '#50824c']), // the floor under the trees
    dirt: rp(['#5a3d2c', '#79553b', '#96704a', '#b0895a', '#c9a26d', '#dfbe88']),
    sand: rp(['#a3844f', '#bea06a', '#d5ba82', '#e5cd96', '#f1dfb0', '#fbf0d2']),
    rock: rp(['#3f4350', '#565c69', '#6f7580', '#8a8f96', '#a5a9ab', '#c4c6c2']),
    blue: rp(['#3c4860', '#535f7a', '#6a7992', '#8595ab', '#a2b0c0', '#c6d1d9']), // the paving, by whose half it is: cool on blue's, warm on red's
    red: rp(['#583e40', '#765a57', '#937669', '#ad9280', '#c5ac96', '#ddc9b0']),
    dais: rp(['#463e4c', '#685d66', '#8d827f', '#afa496', '#ccc2ab', '#ebe1c6']), groove: rp(['#23243a', '#33354e', '#4a4c66', '#5d607a', '#74778e', '#8f93a6']), // the Stadium's dais, and what is cut into it
    ink: [rp(['#16397c', '#1d4c9a', '#2561b4', '#3a86da', '#62aaf0', '#a8dcff']), rp(['#6a1f2a', '#8f2b33', '#b53d3b', '#d65a4b', '#ec8468', '#ffc4a2'])], // the inlay of a base's yard, by team
    river: rp(['#16397c', '#1d4c9a', '#2561b4', '#2f79cf', '#4d98e4', '#8ecaf6']),
    plank: rp(['#44291c', '#643f27', '#835632', '#a27041', '#be8d57', '#d9ad74']),
    grey: rp(['#3e3430', '#5a4d44', '#76675a', '#918270', '#ab9c86', '#c6b99f']), fresh: rp(['#5a3a22', '#7e5632', '#a47645', '#c4955a', '#dbb376', '#f0d29a']), iron: rp(['#262a36', '#383e4c', '#4e5565', '#697184', '#8b94a6', '#b6bfcc']) // a bridge's old boards, its new ones and its straps
  };
  const CHALK = rp(['#64866f', '#8fab87', '#b9cba9', '#dce6c9', '#f1f5e2', '#fdfdf6']);
  const K = {}; [['w', '#f7f4ec'], ['y', '#f3c544'], ['p', '#ee8db0'], ['q', '#fff1a6'], ['b', '#88b0ec'], ['r', '#e0574f'], ['l', '#5f5230'], ['o', '#857538'], ['m', '#4d6330'], ['s', '#f3e7d2'], ['t', '#d9a789'], ['f', '#eef8ff'], ['n', '#f2944e'], ['v', '#b48ce4'], ['g', '#d2bd7c'], ['h', '#a08a4c'], ['i', '#8a63c4']].forEach(function (e) { K[e[0]] = pk(hx(e[1])); });
  const RP = [R.river, R.river, R.sand, R.grass, R.tall, R.wood, R.rock, R.dirt, R.blue, R.plank, R.leaf, R.river, R.blue];
  const CL = Uint8Array.of(0, 0, 1, 2, 2, 2, 1, 1, 1, 3, 2, 0, 1); // 0 water, 1 bare ground, 2 what grows, 3 a boardwalk
  const SN = new Float32Array(4096); for (let i = 0; i < 4096; i++) SN[i] = Math.sin(i * Math.PI / 2048);
  const fs = function (a) { return SN[(a * 651.8986469) & 4095]; }; // a sine from a table: plenty for wobbles and ripples
  const H = gHash;
  // ----- the stamps -----
  // Small pictures: a digit is a tone of the ground's own ramp, a letter a colour of K, '.' leaves the ground as it is.
  // TC: the clumps of tall grass. LAWN: what grows on the lawn and in the jungle, [how often, rows], the tufts first; the
  // flowers from FLOW on, in order of their colour, so a patch of ground grows one kind (grows).
  const TC = [['...5....', '.4.4..5.', '.434.44.', '43332434', '33233333', '32223223', '.211122.'], ['..5....', '.44.5..', '4343.4.', '3332343', '3222332', '.21112.'], ['.5...5', '.4..4.', '434.43', '332433', '.2122.'],
    ['....5...', '.5..4...', '.4.44.5.', '.4.43.4.', '.434344.', '43433434', '33433333', '32323323', '22223222', '.211122.'], // (v163) a tall one, one gone to seed, and one in flower
    ['...g...', '..gg...', '..gh.g.', '..gh.gg', '...h.gh', '...4.h.', '.4.4.4.', '.434.4.', '4343434', '3333433', '3222323', '.21122.'], ['..v...', '.vv...', '.vi.v.', '..v.vv', '.v4.i.', '..4.4.', '.434.4', '434343', '332332', '322232', '.2112.']], TCN = TC.length * 2;
  const LAWN = [['.4..4', '.3.4.', '4332.', '.21..'], ['4...4', '.4.3.', '.343.', '..2..'], ['.5.', '43.', '32.'], ['.4.4.', '4.34.', '.323.'], ['.4.4', '4344', '.42.'],
    ['.w.', 'wyw', '.w2'], ['.w..w.', 'wyw.wy', '.w2.2w', '..w...', '.wyw..', '..w2..'], ['.p.', 'pqp', '.p2'], ['.p....', 'pqp...', '.p2.p.', '...pqp', '....p2'], ['.y.', 'yny', '.y2'], ['.y..y.', 'yny.yn', '.y2.2y'],
    ['.b.', 'bwb', '.b2'], ['.b...b', 'bwb.bw', '.b2.2b', '..b...', '.bwb..', '..b2..'], ['.n.', 'nyn', '.n2'], ['v..', 'vv.', 'v4v', '.42', '.2.'], ['.r.', 'ryr', '.r2']];
  const FLOW = 5, KIND = [[5, 6], [7, 8], [9, 10], [11, 12], [13, 9], [14, 11], [15, 7]];
  const ST = {};
  ST[TE.LEAF] = [[4, ['l.', '.o']], [3, ['o.', 'lm']], [3, ['..l', '.l.', 'l..']], [3, ['.4.', '434', '.2.']], [3, ['m.', '.l', 'o.']], [1, ['.t.', 'tst', '.2.']]];
  ST[TE.DIRT] = [[5, ['5.', '42']], [3, ['.5', '42', '1.']], [3, ['54.', '321']], [2, ['4', '2']], [2, ['.54.', '5432', '.211']], [1, ['1..', '.11']]];
  ST[TE.SAND] = [[3, ['s.', 'st']], [2, ['.s.', 'sts', '.2.']], [3, ['5', '2']], [1, ['..t..', 'ttttt', '.ttt.', '.t.t.']]];
  ST[TE.ROCK] = [[4, ['.5.', '543', '.21']], [4, ['54', '31']], [2, ['5.4', '3.2', '.1.']], [2, ['4', '1']]];
  ST[TE.WOOD] = [[2, ['l.', '.o']], [2, ['..l', '.l.']], [2, ['.5.', '543', '.1.']]];
  ST[TE.DEEP] = [[3, ['.45.', '3433', '.22.']], [3, ['45', '32']], [2, ['.455.', '34443', '23332', '.222.']], [2, ['5', '3']]]; // stones on the bed of the Rift's shallow river
  const STP = { 0: 0.16, 2: 0.4, 5: 0.12, 6: 0.5, 7: 0.34, 10: 0.7 }; // the share of 9-pixel squares that get one, by ground
  const PICK = {}; for (const t in ST) { let s = 0; ST[t].forEach(function (e) { s += e[0]; }); PICK[t] = { a: ST[t], s: s }; }
  function pickOf(p, h) { let r = h * p.s; for (let i = 0; i < p.a.length; i++) { r -= p.a[i][0]; if (r < 0) return i; } return p.a.length - 1; }
  // ----- patterns -----
  function plate(bx, by) { // plates split by cracks: [how near a crack, the plate's own number, whether the crack is below or right]
    const gx = Math.floor(bx / 11), gy = Math.floor(by / 9); let d1 = 1e9, d2 = 1e9, h1 = 0, dx1 = 0, dy1 = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const cx = gx + i, cy = gy + j, px = cx * 11 + H(cx, cy, 21) * 11, py = cy * 9 + H(cx, cy, 22) * 9, dd = (bx - px) * (bx - px) + (by - py) * (by - py);
      if (dd < d1) { d2 = d1; d1 = dd; h1 = H(cx, cy, 23); dx1 = bx - px; dy1 = by - py; } else if (dd < d2) d2 = dd; }
    PL[0] = Math.sqrt(d2) - Math.sqrt(d1); PL[1] = h1; PL[2] = dx1 + dy1 > 0 ? 1 : 0;
  }
  const PL = [0, 0, 0];
  // a course of stones 8 x 6 pixels, each course half a stone along: lit top and left, shaded bottom and right, a joint between.
  // A quarter tone apart, not a whole one, so whoever stands on it still stands out.
  function course(bx, by) {
    const ry = Math.floor(by / 6), oy = by - ry * 6, sx = bx + (ry & 1) * 4 + Math.floor(H(ry, 0, 4) * 3), rx = Math.floor(sx / 8), ox = sx - rx * 8, h = H(rx, ry, 5), b = h < 0.25 ? 2.5 : h > 0.8 ? 3.5 : 3;
    return ox === 7 || oy === 5 ? 1.5 : (ox === 0 && oy === 0) || (ox === 6 && oy === 4) ? b - 0.5 : oy === 0 || ox === 0 ? b + 0.5 : oy === 4 || ox === 6 ? b - 0.5 : b;
  }
  // a base's yard: stones laid in rings about its middle (dx, dy), one id a stone
  function ring(dx, dy) { const r = hyp(dx, dy), k = Math.floor(r / 7), n = Math.max(1, Math.round(6.2832 * (k + 0.5) * 7 / 10)); return k * 512 + Math.floor((Math.atan2(dy, dx) / 6.2832 + 0.5 + (k & 1) * 0.5 / n) * n) % n; }
  // the same for the pixel x, y of a yard, worked out once: each stone looks at its neighbours for its edges
  function ringAt(Y, x, y) { if (!Y.rg) { Y.rn = 2 * Math.ceil(Y.r) + 20; Y.rx = Math.floor(Y.x - Y.r) - 9; Y.ry = Math.floor(Y.y - Y.r) - 9; Y.rg = new Int32Array(Y.rn * Y.rn).fill(-1); } const i = x - Y.rx, j = y - Y.ry; if (i < 0 || j < 0 || i >= Y.rn || j >= Y.rn) return ring(x - Y.x, y - Y.y); const k = j * Y.rn + i, v = Y.rg[k]; return v >= 0 ? v : (Y.rg[k] = ring(x - Y.x, y - Y.y)); }
  // ----- the painter -----
  // o: W, H, T (the ground, one byte a pixel), E (how far in from its own edge a pixel lies, for the water and the roads),
  // yards [{x, y, r, t}], side(x, y) (whose half: 0 or 1), g (the canvas to paint on). Paints 48 rows at a time, resting every 16. P, if given
  // (the Stadium's pitch, js/arena.js): a byte a pixel, 3 and the half tones to move it, up or down; 8: a line of chalk; 16
  // and 32: painted blue's or red's colour; 64: mown the other way. Mown grass is smoother than a meadow's: less of the slow noise shows in it.
  function* paint(o) {
    const W = o.W, HH = o.H, T = o.T, E = o.E, P = o.P, g = o.g, B = 48, im = g.createImageData(W, B), d = new Uint32Array(im.data.buffer), M = new Float32Array(W), Z = new Float64Array(W + 2), HW = (W >> 1) + 1; let h7 = new Float64Array(W), g7 = new Float64Array(W);
    const m1 = gField(W, HH, 26, function (x, y, i, j) { return H(i, j, 61); }), m2 = gField(W, HH, 9, function (x, y, i, j) { return H(i, j, 62); }), A = new Float32Array(W), C = new Float32Array(W), at = function (x, y) { return x < 0 || y < 0 || x >= W || y >= HH ? TE.LEAF : T[y * W + x]; };
    // One pixel of each kind of ground: its tone, n; rmp its colours where they aren't its own kind's; col a colour outright. Each
    // kind is a function of its own, as a browser compiles a function whole and again whenever it meets something new in it: all
    // in one, the first map spent most of its time on that (v146: its ground now takes under two thirds as long to paint).
    let rmp = null, col = 0;
    const grow = function (x, y, t, r, m, up, dn, lf, rt, up2, xl2, h0, h1) { let n = 3;
        if (t === TE.TALL) { const h = H(x, y >> 1, 7); n = h < 0.3 ? 0.5 : h > 0.8 ? 1.5 : 1; } // the dark at the roots: the clumps stand over it
        else {
          n = t === TE.LEAF ? (m > 0.56 ? 3 : m < 0.4 ? 2 : 2.5) : m > 0.66 ? 4 : m > 0.57 ? 3.5 : m < 0.36 ? 2.5 : 3;
          if (h0 < 0.06) n -= 1; else if (h1 < 0.06) n += 1; // a blade: a lit tip over a dark base
          else if (H(x, y, 8) > 0.996) n = 5;
          if (E[r + x] && E[r + x] < 3) { const w = E[r + x]; n = Math.min(4.5, n + 0.5); if (H(x >> 1, y, 18) < (w > 1 ? 0.34 : 0.1)) { rmp = R.dirt; n = H(x, y, 9) < 0.3 ? 2 : 3; } } // trodden by whoever uses the track (mapTer)
          if (t !== TE.LEAF) { if (up === TE.TALL || lf === TE.TALL) n = 1; else if (up2 === TE.TALL || T[r + xl2] === TE.TALL) n = Math.min(n, 2); // tall grass throws a short shadow, away from the sun
            if (up === TE.LEAF || lf === TE.LEAF) n = 1; else if (up2 === TE.LEAF || T[r + xl2] === TE.LEAF) n = Math.min(n, 2); } }
        const cd = CL[dn], cu = CL[up];
        if (cd < 2) n = 1; else if (cu < 2) n = Math.min(5, n + 1); else if (CL[lf] < 2 || CL[rt] < 2) n = Math.max(1, n - 1); // it stands over the ground below: a dark foot, a sunlit top edge
      return n; };
    // Mown grass (the Stadium's, v154): no speckle, but the cut blades themselves, short strokes in staggered rows that lean one
    // way where the mower went out (q & 64) and the other where it came back, thick in some places and lost in others, as a
    // painter leaves room between marks. Its wheels left a line of longer blades between one stripe and the next.
    const mown = function (x, y, r, q, m, c) {
        const lf = P[r + (x > 0 ? x - 1 : x)], bk = q & 64, j = Math.floor((y + 4096) / 5), X = x + (j & 1) * 4, i = X >> 3, h = H(i, j, 21), ox = (X & 7) - (h * 3 | 0), oy = y + 4096 - j * 5; let n = m > 0.55 ? 3.5 : m < 0.4 ? 2.5 : 3;
        if ((lf ^ q) & 64 && !((lf | q) & 56)) { const e = H(x, y >> 1, 22); return n + (e < 0.45 ? -1 : e > 0.8 ? 0.5 : -0.5); }
        if (H(i, j, 24) > 0.9 - Math.abs(c - 0.5) * 1.5) return n; const w = bk ? ox : 3 - ox; // the stroke rises to the right, or to the left
        if (oy + w === 3 && w > 0 && w < 4) n += w > 1 ? 1 : 0.5; else if (oy + w === 4 && w > 0 && w < 4) n -= w === 1 ? 1 : 0.5;
        return n; };
    const yard = function (x, y, up, dn, lf, rt) { let n = 3;
        let Y = o.yards[0], bd = 1e9; for (let i = 0; i < o.yards.length; i++) { const q = o.yards[i], ex = x - q.x, ey = y - q.y; if (ex > q.r + 6 || ex < -q.r - 6 || ey > q.r + 6 || ey < -q.r - 6) continue; const v = Math.sqrt(ex * ex + ey * ey) - q.r; if (v < bd && (!q.p || v < 6)) { bd = v; Y = q; } } // the yard it lies in; two may touch
        if (Y.d) { const q = daisTone(x + 0.5 - Y.x, y + 0.5 - Y.y); rmp = q < 0 ? R.groove : R.dais; return q < 0 ? -q - 1 : q; } // js/arena.js
        const dx = x - Y.x, dy = y - Y.y, q = ringAt(Y, x, y), rr = hyp(dx, dy), h = H(q, Y.t, 41), b = h < 0.3 ? 2.5 : h > 0.75 ? 3.5 : 3; rmp = Y.t ? R.red : R.blue;
        n = ringAt(Y, x + 1, y) !== q || ringAt(Y, x, y + 1) !== q ? 1.5 : ringAt(Y, x - 1, y) !== q || ringAt(Y, x, y - 1) !== q ? b + 0.5 : b;
        const ax = Math.abs(dx), ay = Math.abs(dy), dg = Math.abs(dx - dy) * 0.7071, dh = Math.abs(dx + dy) * 0.7071, s1 = ax / 27 + ay / 7 < 1 || ax / 7 + ay / 27 < 1, s2 = dg / 19 + dh / 5.5 < 1 || dg / 5.5 + dh / 19 < 1;
        if (Y.p) { // a tower's place: one thin ring of its team's colour, and stones gone from the rim where the road's earth shows
          if (rr > Y.r - 13 && rr < Y.r - 9) { rmp = R.ink[Y.t]; n = rr < Y.r - 12 ? 1 : n - 0.5; } else if (rr > Y.r - 9 && h > 0.86 - Math.max(0, rr - Y.r + 7) * 0.04) { rmp = R.dirt; n = ringAt(Y, x, y - 1) !== q || ringAt(Y, x - 1, y) !== q ? 1.5 : 2.5; }
          if (up !== TE.YARD || lf !== TE.YARD) n = Math.min(5, n + 1); else if (dn !== TE.YARD || rt !== TE.YARD) n = 0.5; }
        else { if (rr > 33 && rr < 40) { rmp = R.ink[Y.t]; n = rr < 34 || rr > 39 ? 1 : n; } else if (s1 || s2) { rmp = R.ink[Y.t]; const sd = s1 ? (ax > ay ? dy * dx : -dy * dx) : (dg > dh ? (dx - dy) * (dx + dy) : -(dx - dy) * (dx + dy)); n = rr < 5 ? 5 : sd > 0 ? 2 : 4; } // each point lit on one side, shaded on the other
        if (rr > Y.r - 9) n = rr > Y.r - 2 ? 0.5 : rr > Y.r - 3 ? 5 : n + 0.5; else if (rr > Y.r - 10) n = 1; } // a kerb round it
      return n; };
    const bare = function (x, y, t, r, m, c, up, dn, lf, rt, up2, xl2, rd2) { let n = 3;
        if (t === TE.SAND) { const w0 = fs(x * 0.09) * 3 + m * 5, s = fs(y * 0.6 + w0), s2 = fs((y + 1) * 0.6 + w0); n = s > 0.92 ? 2 : s2 > 0.92 ? 4 : 3; if (n !== 3 && fs(x * 0.12 + fs(y * 0.09) * 2.5 + m * 3) < -0.15) n = 3; if (H(x, y, 9) > 0.997) n = 5; }
        else if (t === TE.DIRT) { // packed earth: paler where feet and wheels keep to the middle of the road, a faint rut either side of it
          const e = E[r + x] + (c - 0.5) * 9; n = m > 0.64 ? 3.5 : m < 0.36 ? 2.5 : 3; if (e > 17) n += e < 20 ? -0.5 : 0.5; const h = H(x, y, 9); if (h < 0.025) n -= 1; else if (h > 0.985) n += 0.5; if (fs(x * 0.31 + y * 0.12 + m * 9) > 0.985) n -= 0.5; }
        else if (t === TE.ROCK) { plate(x, y); const v = PL[0], h = PL[1], b = PL[2]; plate(x - 1, y - 1); n = v < 1.1 ? 1 : PL[0] < 1.1 ? 4 : v < 2.2 && b ? 2.5 : h < 0.3 ? 2.5 : h > 0.75 ? 3.5 : 3; }
        else if (t === TE.YARD) n = yard(x, y, up, dn, lf, rt);
        else { rmp = o.side(x, y) ? R.red : R.blue; n = course(x, y); if (m < 0.38) n -= 0.5; }
        const gd = CL[dn] === 2, gu = CL[up] === 2;
        if (t === TE.PAVE && (up === TE.DIRT || lf === TE.DIRT || rt === TE.DIRT || dn === TE.DIRT) && H(x, y, 12) < 0.55) { rmp = R.dirt; n = 2.5; } // earth in the joints where the paving breaks up
        if (gd && t !== TE.YARD && H(x, y, 11) < 0.5) { rmp = RP[dn]; n = 4; } // blade tips of the grass below poke up over the ground
        else if (gu) n = Math.max(0, n - 2); else if (CL[up2] === 2) n = Math.max(0, n - 1); // the grass above throws a short shadow
        else if (CL[lf] === 2 || CL[rt] === 2) n = Math.max(0, n - 1);
        if (t === TE.PAVE && (gu || CL[lf] === 2 || CL[rt] === 2 || gd) && H(x, y, 12) < 0.4) { rmp = R.grass; n = 3; }
        if (t !== TE.YARD) { const wd = !CL[up] || !CL[dn] || !CL[lf] || !CL[rt] ? 1 : !CL[up2] || !CL[T[rd2 + x]] || !CL[T[r + xl2]] ? 2 : 0; if (wd && rmp === RP[t]) n = wd === 1 ? 1 : Math.min(n, 2); } // wet by the river
      return n; };
    const river = function (x, y, t, r, m, up, dn, lf, rt, up2, ru2) { let n = 3;
        const e = E[r + x], dz = ([0, 0.5, 0.75, 0.25][(x & 1) | ((y & 1) << 1)] - 0.375) * 5, land = CL[up] === 1 || CL[up] === 2 || CL[dn] === 1 || CL[dn] === 2 || CL[lf] === 1 || CL[lf] === 2 || CL[rt] === 1 || CL[rt] === 2;
        if (t === TE.FORD) { n = m > 0.6 ? 4.5 : 4; if (fs(y * 0.7 + fs(x * 0.12) * 2.4) > 0.94) n = 3.5; } // ankle deep: the bed lightens it
        else { n = e + dz < 5 ? 4.5 : e + dz < 12 ? 4 : e + dz < 21 ? 3.5 : 3; if (o.deep) n -= e + dz > 12 ? 1.5 : 1; if (m > 0.52 && fs(y * 0.34 + fs(x * 0.054) * 4) > 0.95) n += 0.5; }
        const ov = up === TE.PLANK || up2 === TE.PLANK || T[(y > 3 ? r - 4 * W : ru2) + x] === TE.PLANK;
        if (ov) n = 1; // the boardwalk's shade
        else if (land) { if (H(x >> 1, y >> 1, 14) < 0.86) col = K.f; else n = 5; } // foam along the bank
        else if (e < 3 && dn !== TE.PLANK && lf !== TE.PLANK && rt !== TE.PLANK) n = 5;
      return n; };
    const plank = function () { return 3; }; // (deckWork lays the boards over it)
    for (let y0 = 0; y0 < HH; y0 += B) { const ye = Math.min(HH, y0 + B);
      for (let y = y0; y < ye; y++) { if (y > y0 && (y - y0) % 16 === 0) yield; m1.row(y, A); m2.row(y, C); for (let x = 0; x < W; x++) M[x] = A[x] * 0.72 + C[x] * 0.28; if (P) for (let x = 0; x < W; x++) M[x] = 0.47 + (M[x] - 0.47) * 0.5;
        if (!(y & 1) || y === y0) for (let i = 0; i < HW; i++) Z[i] = H(i, y >> 1, 17); // two hashes most pixels share with their neighbours
        if (!y) for (let x = 0; x < W; x++) h7[x] = H(x, 0, 7); else { const q = h7; h7 = g7; g7 = q; } for (let x = 0; x < W; x++) g7[x] = H(x, y + 1, 7);
        const r = y * W, ru = y > 0 ? r - W : r, rd = y < HH - 1 ? r + W : r, ru2 = y > 1 ? r - 2 * W : ru, rd2 = y < HH - 2 ? r + 2 * W : rd, od = (y - y0) * W;
        for (let x = 0; x < W; x++) {
          const t = T[r + x], cl = CL[t], xl = x > 0 ? x - 1 : 0, xr = x < W - 1 ? x + 1 : x, xl2 = x > 1 ? x - 2 : xl, up = T[ru + x], dn = T[rd + x], lf = T[r + xl], rt = T[r + xr], up2 = T[ru2 + x], m = M[x] + (CL[t] === 2 ? (Z[x >> 1] - 0.5) * 0.1 : 0);
          rmp = RP[t]; col = 0; let n = P && t === TE.LAWN ? cl === 2 && CL[dn] === 2 && CL[up] === 2 && CL[lf] === 2 && CL[rt] === 2 ? mown(x, y, r, P[r + x], m, C[x]) : grow(x, y, t, r, m, up, dn, lf, rt, up2, xl2, h7[x], g7[x]) : cl === 2 ? grow(x, y, t, r, m, up, dn, lf, rt, up2, xl2, h7[x], g7[x]) : cl === 1 ? bare(x, y, t, r, m, C[x], up, dn, lf, rt, up2, xl2, rd2) : cl === 0 ? river(x, y, t, r, m, up, dn, lf, rt, up2, ru2) : plank(x, y, r, up, dn, lf, rt, up2, xl2);
          if (P) { const q = P[r + x]; n += ((q & 7) - 3) / 2; if (q & 56 && h7[x] < 0.9) { rmp = q & 8 ? CHALK : R.ink[q >> 5 & 1]; n += 0.5; } }
          d[od + x] = col || rmp[n < 0 ? 0 : n > 5 ? 10 : Math.round(n * 2)];
        } }
      // the stamps, on a jittered grid of 9-pixel squares, where all of one lies on its own ground
      for (let cy = Math.floor((y0 - 8) / 9); cy <= Math.floor(ye / 9); cy++) for (let cx = -1; cx <= W / 9; cx++) {
        const ax = cx * 9 + Math.floor(H(cx, cy, 32) * 7), ay = cy * 9 + Math.floor(H(cx, cy, 33) * 7), t = at(ax, ay), p = PICK[t]; if (!p || H(cx, cy, 31) > STP[t] || (t === TE.DEEP && o.deep)) continue;
        const rows = p.a[pickOf(p, H(cx, cy, 34))][1], sh = rows.length, sw = rows[0].length, ramp = RP[t]; if (!clear(at, t, ax, ay, sw, sh)) continue;
        for (let j = 0; j < sh; j++) { const yy = ay + j; if (yy < y0 || yy >= ye) continue; for (let i = 0; i < sw; i++) { const xx = ax + i, ch = rows[j].charCodeAt(i); if (xx < 0 || xx >= W || ch === 46) continue; d[(yy - y0) * W + xx] = ch < 58 ? ramp[(ch - 48) * 2] : K[rows[j][i]]; } } }
      g.putImageData(im, 0, y0, 0, 0, W, ye - y0); yield;
    }
  }
  function clear(at, t, ax, ay, sw, sh) { for (let j = -1; j <= sh; j += sh + 1) for (let i = -1; i <= sw; i += 2) if (at(ax + i, ay + j) !== t) return false; return at(ax - 1, ay + (sh >> 1)) === t && at(ax + sw, ay + (sh >> 1)) === t; }
  // What grows in the square of n pixels from (bx0, by0): [left, top, stamp] in turn. First the clumps of tall grass (0 to
  // TCN - 1: TC's, plain and mirrored), then the lawn's (from TCN on, in LAWN's order). Flowers come in drifts: slow noise says
  // where the ground flowers and which kind it grows there. A stamp's number holds more: 32, it grows in the jungle; 64 and
  // up, how the light falls on a clump (js/meadow.js MDSH). A patch of tall grass was one even green disc until v163: now it
  // rises and falls, sunlit towards the top left and dark towards the bottom right, taller at the back, with seed heads and
  // spikes of flowers in drifts.
  function tallOne(cx, cy, at) { const h = H(cx, cy, 5), x = cx * 6 + 3, y = cy * 4 + 3, front = at(x, y + 8) !== TE.TALL; if (!front) { const g = H(cx, cy, 16); if (g < (noise(x / 26, y / 20, 74) > 0.6 ? 0.17 : 0.015)) return 4; if (g > (noise(x / 24, y / 19, 75) > 0.66 ? 0.86 : 0.993)) return 5; } return h < 0.3 ? 0 : h < 0.56 ? 1 : h < 0.72 || front ? 2 : 3; }
  function tallLit(x, y, at) { const v = (noise(x / 21, y / 14, 73) - 0.5) * 3 + (at(x - 15, y - 10) !== TE.TALL ? 1 : 0) - (at(x + 13, y + 9) !== TE.TALL ? 1.1 : 0); return v > 0.95 ? 2 : v > 0.25 ? 1 : v < -0.55 ? 3 : 0; }
  function grows(bx0, by0, n, at) {
    const out = [], bx1 = bx0 + n, by1 = by0 + n;
    for (let cy = Math.floor((by0 - 13) / 4); cy <= Math.floor(by1 / 4); cy++) for (let cx = Math.floor((bx0 - 8) / 6); cx <= Math.floor(bx1 / 6); cx++) {
      if (at(cx * 6 + 5, cy * 4 + 8) !== TE.TALL && at(cx * 6 + 5, cy * 4 + 4) !== TE.TALL) continue; const k = tallOne(cx, cy, at), sh = TC[k], ax = cx * 6 + Math.floor(H(cx, cy, 6) * 4), ry = cy * 4 + 6 + Math.floor(H(cx, cy, 14) * 3), rx = ax + (sh[0].length >> 1), ay = ry - sh.length + 1; // (each stands where its root is, however tall)
      if (rx < bx0 || rx >= bx1 || ry < by0 || ry >= by1 || at(rx, ry) !== TE.TALL) continue; out.push(ax, ay, k * 2 + (H(cx, cy, 15) < 0.5 ? 0 : 1) + tallLit(rx, ry, at) * 64); }
    for (let cy = Math.floor((by0 - 8) / 9); cy <= Math.floor(by1 / 9); cy++) for (let cx = Math.floor((bx0 - 8) / 9); cx <= Math.floor(bx1 / 9); cx++) {
      const ax = cx * 9 + Math.floor(H(cx, cy, 32) * 7), ay = cy * 9 + Math.floor(H(cx, cy, 33) * 7); if (ax < bx0 || ax >= bx1 || ay < by0 || ay >= by1) continue;
      const t = at(ax, ay); if (t !== TE.LAWN && t !== TE.WOOD) continue; const q = H(cx, cy, 31); if (q > (t === TE.LAWN ? 0.62 : 0.72) && !(q < 0.97 && (at(ax, ay - 9) === TE.TALL || at(ax, ay + 12) === TE.TALL || at(ax - 10, ay) === TE.TALL || at(ax + 13, ay) === TE.TALL))) continue; // (thicker round the tall grass)
      const f = noise(ax / 58, ay / 46, 71), kd = KIND[Math.floor(noise(ax / 130, ay / 110, 72) * 6.99)], fl = f > 0.6 ? (t === TE.LAWN ? 0.62 : 0.34) : 0.05, h = H(cx, cy, 34);
      const i = H(cx, cy, 35) < fl ? kd[h < 0.6 ? 0 : 1] : Math.floor(h * FLOW), rows = LAWN[i]; if (clear(at, t, ax, ay, rows[0].length, rows.length)) out.push(ax, ay, TCN + i + (t === TE.WOOD ? 32 : 0)); }
    return out;
  }
  function noise(x, y, s) { const ix = Math.floor(x), iy = Math.floor(y), u = x - ix, v = y - iy, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (H(ix, iy, s) * (1 - a) + H(ix + 1, iy, s) * a) * (1 - b) + (H(ix, iy + 1, s) * (1 - a) + H(ix + 1, iy + 1, s) * a) * b; }
  return { R: R, K: K, RP: RP, CL: CL, fs: fs, noise: noise, paint: paint, grows: grows, TC: TC, TCN: TCN, LAWN: LAWN, FLOW: FLOW, pk: pk, hx: hx, rp: rp };
})();

// ----- Skirmish's road (v140) -----
// The lane was one flat brown strip with ruled edges, 900 art pixels of it from tower to tower. It is an old paved road
// now: a worn causeway of flat stones wanders down its middle, grass has crept in from the sides and between the ruts, and
// on each half a brook runs out of the woods, under the road by a stone culvert, paved over, and on to the other side. Only looks: the
// brook is ankle deep, and nothing of it is in js/maps.js. Red's half is blue's turned about the map's middle.
const BROOK = [[498, 30], [500, 62], [507, 96], [520, 128], [540, 158], [548, 172], [550, 250], [548, 328], [541, 352], [548, 384], [566, 414], [570, 446], [562, 480]], BRW = 7.5, CULV = { x: 549, hw: 17 }; // its bends in art pixels, half its width; the culvert's middle and half its length along the road
function brookX(y) { const B = BROOK; if (y <= B[0][1]) return B[0][0]; for (let i = 1; i < B.length; i++) if (y <= B[i][1]) { const k = (y - B[i - 1][1]) / (B[i][1] - B[i - 1][1]), q = k * k * (3 - 2 * k); return B[i - 1][0] + (B[i][0] - B[i - 1][0]) * q; } return B[B.length - 1][0]; }
// how far a tower's round place reaches, in art pixels: a core's further, the Rift's no wider than its road
function plazaR(M, d) { return d.k === 'core' ? 50 : M.river ? 37 : 42; }
// What the road is made of at an art pixel: how far the grass has crept in from its edge, whether a stone of the old
// causeway lies there, and the grass that grew between the ruts. Thicker near the towers, gone where armies met.
function roadWork(M) {
  const W = M.W / 2, LY = M.LY / 2, N = GRD.noise, half = function (x) { return x > W / 2 ? W - x : x; }, sg = function (x) { return x > W / 2 ? -1 : 1; };
  const mid = function (x, s) { return Math.sin(x / 71) * 7 + Math.sin(x / 29 + 1) * 3; }; // how the causeway wanders
  return {
    creep: function (x, y) { const s = y < LY ? 1 : 2; return N(x / 46, s, 101) * 15 - 3 + N(x / 13, s, 102) * 4; },
    stone: function (x, y, b) { const h = half(x), v = (y - LY) * sg(x) - mid(h); if (Math.abs(v) > 19) return false; const war = Math.max(0, Math.min(1, (h - 690) / 90)); // toward the river it is trampled away
      return N(x / 34, y / 25, 103) * 0.75 + N(x / 9, y / 9, 104) * 0.35 - Math.max(0, Math.abs(v) - 11) * 0.045 - war * 0.5 > 0.44; },
    tuft: function (x, y, b) { const h = half(x), v = Math.abs((y - LY) * sg(x) - mid(h)), war = Math.max(0, Math.min(0.2, (h - 690) / 260)); if (v < 21 || v > 58) return false; return N(x / 34, y / 15, 105) * 0.72 + N(x / 8, y / 6, 106) * 0.28 - Math.abs(v - 39) * 0.009 - war > 0.56; }
  };
}
// ----- the Rift's roads and tracks (v160) -----
// Its lanes were bare brown bands with ruled edges, and nothing led from them to the camps. They are old roads too now:
// paved down the middle near the towers, broken up and trampled away toward the river, grass coming in at the sides and
// between the ruts. And feet have worn tracks through the jungle, from the lanes to every camp and on to the dens, so you
// can see which way it is to the next one. d: how far from the road's middle, w: from the river's, in art pixels.
function riftRoad() {
  const N = GRD.noise, war = function (w) { return Math.max(0, Math.min(1, (190 - w) / 110)); };
  return {
    creep: function (x, y) { return N(x / 38, y / 38, 141) * 9 - 2 + N(x / 11, y / 11, 142) * 3; }, // never past 10
    stone: function (x, y, d, w) { if (d > 19 || w < 80) return false; return N(x / 32, y / 32, 143) * 0.75 + N(x / 9, y / 9, 144) * 0.35 - Math.max(0, d + (N(x / 44, y / 44, 145) - 0.5) * 9 - 8) * 0.05 - war(w) * 0.5 > 0.43; },
    tuft: function (x, y, d, w) { if (d < 11 || d > 27) return false; return N(x / 25, y / 25, 146) * 0.74 + N(x / 7, y / 6, 147) * 0.26 - Math.abs(d - 19) * 0.013 - war(w) * 0.22 > 0.6; }
  };
}
// The tracks of blue's half, in world units, each from one place to the next (red's are reflected in the river, as its camps are).
const PATHS = [
  [[330, 1720], [560, 1745], [820, 1700]], [[820, 1700], [905, 1830], [965, 2010], [1100, 2160]], [[1100, 2160], [930, 2235], [830, 2340], [660, 2380]], [[660, 2380], [500, 2320], [330, 2230]],
  [[1100, 2160], [1240, 2180], [1370, 2230]], [[820, 1700], [960, 1590], [1090, 1470], [1100, 1300], [1150, 1160]], [[1440, 2500], [1330, 2400], [1240, 2360]],
  [[1440, 2500], [1310, 2590], [1228, 2700], [1220, 2940]], [[1220, 2940], [1165, 3080], [1190, 3270]], [[1440, 2500], [1550, 2640], [1720, 2700], [1900, 2780]],
  [[1900, 2780], [2030, 2650], [2210, 2600], [2330, 2520], [2440, 2450]], [[1900, 2780], [1860, 2930], [1930, 3090], [1900, 3270]]
];
// Every track as points two art pixels apart, blue's then red's: [[x, y], ...] each, bent smoothly through its places.
function trackPts() {
  const out = []; PATHS.forEach(function (P) { const L = []; for (let i = 0; i < P.length - 1; i++) { const a = P[i - 1] || P[i], b = P[i], c = P[i + 1], d = P[i + 2] || c, n = Math.ceil(hyp(c[0] - b[0], c[1] - b[1]) / 4);
    for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t, f = function (j) { return (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3) / 4; }; L.push([f(0), f(1)]); } } out.push(L); });
  return out.concat(out.map(function (L) { return L.map(function (p) { return [p[1], p[0]]; }); }));
}
// ----- what each art pixel of a map is -----
// Returns (at the end of the generator) { W, H, T, E }: T the ground (TE), E how far a pixel lies in from the edge of its
// water, road or boardwalk, at most 255. Painted in slices, as the rest of the map is (js/steady.js).
function* mapTer(M) {
  const W = M.W / 2, H = M.H / 2, T = new Uint8Array(W * H), E = new Uint8Array(W * H), rift = !!M.river, L = TE;
  const w1 = gField(W, H, 19, function (x, y, i, j) { return gHash(i, j, 81) * 2 - 1; }), w2 = gField(W, H, 7, function (x, y, i, j) { return gHash(i, j, 82) * 2 - 1; }), pv = gField(W, H, 23, function (x, y, i, j) { return gHash(i, j, 83); });
  yield; const hl = rift ? M.laneW / 4 : 78, cores = rift ? M.structDefs.map(function (D, t) { const q = D.filter(function (d) { return d.k === 'core'; })[0], b = M.bases[t], L = hyp(b.x - q.x, b.y - q.y); return [q.x / 2, q.y / 2, (b.x - q.x) / L, (b.y - q.y) / L, L / 2]; }) : []; // hl: how far a road reaches either side of its middle
  const dl = gField(W, H, 6, function (x, y) { let v = laneNear(M, x * 2, y * 2) / 2; for (let i = 0; i < cores.length; i++) { const c = cores[i], ex = x - c[0], ey = y - c[1], s = Math.max(0, Math.min(c[4], ex * c[2] + ey * c[3])); v = Math.min(v, hyp(ex - c[2] * s, ey - c[3] * s), hyp(ex, ey) - hl * 1.3); } return v; }); // the Rift's roads meet in a yard round each nexus, and go on to its fountain
  yield;
  // the paving: a yard's worth round every tower, inhibitor and nexus, all of the road near a base, breaking up between them
  const ST = []; M.structDefs.forEach(function (D) { D.forEach(function (d) { ST.push([d.x / 2, d.y / 2, d.k === 'core' ? 62 : d.k === 'inhib' ? 44 : rift ? 40 : 58]); }); });
  const st = gField(W, H, 6, function (x, y) { let v = -1; for (let i = 0; i < ST.length; i++) v = Math.max(v, 1 - hyp(x - ST[i][0], (y - ST[i][1]) * 1.15) / ST[i][2]); for (let i = 0; i < 2; i++) { const b = M.bases[i], q = hyp(x - b.x / 2, y - b.y / 2); v = Math.max(v, 1.1 - q / (M.baseR / 2 + (rift ? 60 : 110))); } return v; });
  yield;
  // the forest: a cell of it blocked is 1, blended between the cells' middles, so its outline runs round their corners
  const Q = M.walls, C = Q.C / 2, wall = gField(W, H, C, function (x, y, i, j) { const a = i - 0.5, b = j - 0.5; let s = 0; [[Math.floor(a), Math.floor(b)], [Math.ceil(a), Math.floor(b)], [Math.floor(a), Math.ceil(b)], [Math.ceil(a), Math.ceil(b)]].forEach(function (q) { const cx = Math.max(0, Math.min(Q.cols - 1, q[0])), cy = Math.max(0, Math.min(Q.rows - 1, q[1])); s += Q.g[cy * Q.cols + cx]; }); return s / 4; });
  const boss = M.camps.filter(function (c) { return c.sz === 'boss'; }), camps = M.camps.filter(function (c) { return c.sz !== 'boss' && c.sz !== 'crab'; }), RX = rift ? 0 : M.RX / 2, LY = rift ? 0 : M.LY / 2, D = M.deep;
  const RD = rift ? riftRoad() : roadWork(M); // (v140, the Rift's v160)
  const bend = new Float64Array(rift ? W + H : 0); for (let i = 0; i < bend.length; i++) bend[i] = 12 * Math.sin(i / 140); // the Rift's river winds: how far at each step along it
  const A = new Float32Array(W), B = new Float32Array(W), P = new Float32Array(W), DL = new Float32Array(W), SQ = new Float32Array(W), WL = new Float32Array(W);
  for (let y = 0; y < H; y++) { if (y % 90 === 89) yield; w1.row(y, A); w2.row(y, B); pv.row(y, P); dl.row(y, DL); st.row(y, SQ); wall.row(y, WL);
    for (let x = 0, k = y * W; x < W; x++, k++) {
      const a = A[x], b = B[x], d = DL[x] + a * 2.6 + b * 1.6; let t, e = 0;
      // the lawn by the roads and the river; the jungle beyond
      const dr = rift ? Math.abs(x - y - bend[x + y]) * Math.SQRT1_2 : Math.abs(x - RX), rw = rift ? M.riverW / 4 : D.w / 2, r = dr + a * 2 + b * 1.2;
      const far = rift ? Math.min(d - hl - 46, r - rw - 38) : d - hl - 22;
      t = far + a * 12 + b * 5 > 0 ? L.WOOD : L.LAWN;
      if (WL[x] + (a * (rift ? 7 : 4) + b * (rift ? 4 : 2.5)) * 0.5 / C > 0.5) t = L.LEAF;
      // the river: water, and a beach that comes and goes along it
      const wet = r < rw - 1;
      if (wet) { e = Math.min(255, rw - 1 - r); t = e < 4 ? L.SHAL : L.DEEP; if (!rift && y * 2 > D.fn - 8 && y * 2 < D.fs + 8 + a * 6) t = L.FORD; }
      else if (r < rw + 3 + P[x] * P[x] * 17 + b * 1.5) t = L.SAND;
      if (d < hl && (d < hl - 10 && rift || d < hl - RD.creep(x, y))) { e = Math.min(255, hl - d); t = L.DIRT; if (SQ[x] + (P[x] - 0.5) * 0.7 + b * 0.12 > 0.16 || (rift ? RD.stone(x, y, d, dr) : RD.stone(x, y, b))) t = L.PAVE; else if (rift ? RD.tuft(x, y, d, dr) : RD.tuft(x, y, b)) { t = L.LAWN; e = 0; } }
      T[k] = t; E[k] = e; } }
  yield;
  // round places, each written over what is there: the camps' trodden earth, the dens' rock, tall grass, the boardwalks, the yards
  const blob = function (cx, cy, rx, ry, rag, t, over) { const seed = Math.round(cx * 7 + cy * 13), x0 = Math.max(0, Math.floor(cx - rx * 1.3)), x1 = Math.min(W - 1, Math.ceil(cx + rx * 1.3)), y0 = Math.max(0, Math.floor(cy - ry * 1.3)), y1 = Math.min(H - 1, Math.ceil(cy + ry * 1.3));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, k = y * W + x, q = Math.sqrt(dx * dx + dy * dy) + (GRD.noise(x / 13, y / 11, seed) - 0.5) * rag * 2 + (gHash(x >> 1, y >> 1, seed) - 0.5) * 0.03; if (q < 1 && (!over || over(T[k], x, y))) { T[k] = t; E[k] = 0; } } };
  // the tracks: a way worn to bare earth, wider here and narrower there. Where it is grown over it thins to a thread or to
  // trodden grass (E 1 at the verge, 2 in the middle: the painter lays it paler, with the earth showing through), and comes
  // back; until v163 it stopped dead, so a track looked like a broken plank.
  if (rift) trackPts().forEach(function (pts) { for (let i = 0; i < pts.length; i += 2) { const cx = pts[i][0], cy = pts[i][1], w = 6 + GRD.noise(cx / 30, cy / 30, 151) * 4, ov = Math.max(0, Math.min(1, (GRD.noise(cx / 24, cy / 21, 153) - 0.5) * 5)), wd = w * (1 - ov * 0.95); for (let y = Math.max(0, Math.floor(cy - 13)); y <= Math.min(H - 1, cy + 13); y++) for (let x = Math.max(0, Math.floor(cx - 13)); x <= Math.min(W - 1, cx + 13); x++) {
    const k = y * W + x, q = T[k], ex = x + 0.5 - cx, ey = (y + 0.5 - cy) * 1.1; if ((q !== L.LAWN && q !== L.WOOD && (q !== L.DIRT || E[k] !== 9)) || ex * ex + ey * ey > (w + 5) * (w + 5)) continue; const d = Math.sqrt(ex * ex + ey * ey) + (GRD.noise(x / 8, y / 7, 152) - 0.5) * 5 + (gHash(x >> 1, y >> 1, 154) - 0.5) * 1.6; if (d > w + 2.5) continue;
    if (q !== L.DIRT) { if (d > wd) { if (E[k] < 2) E[k] = d < w - 1.5 ? 2 : Math.max(E[k], 1); continue; } T[k] = L.DIRT; E[k] = 9; } if (d < wd - 4 && E[k] === 9) E[k] = 24; } } });
  camps.forEach(function (c) { const w = c.sz === 'big' ? 46 : 38; blob(c.x / 2, c.y / 2, w, w * 0.68, 0.2, L.DIRT, function (t) { return t !== L.PAVE; }); });
  boss.forEach(function (c) { blob(c.x / 2, c.y / 2 + 6, 62, 52, 0.12, L.ROCK, function (t, x, y) { return t !== L.LEAF && (rift || y * 2 > D.n + gHash(x >> 2, 0, 5) * 6 || (t !== L.DEEP && t !== L.SHAL)); }); }); // (the deep water above Skirmish's den stays water: nobody can walk there)
  // a sandbar out in the river, the water deepening away from it as it does from a bank (v155: a flat ring of the palest blue)
  const bar = function (cx, cy, rx, ry, rag) { const seed = Math.round(cx * 7 + cy * 13), R = Math.ceil(rx + 22), V = Math.ceil(ry + 22); for (let y = Math.max(0, Math.round(cy) - V); y <= Math.min(H - 1, cy + V); y++) for (let x = Math.max(0, Math.round(cx) - R); x <= Math.min(W - 1, cx + R); x++) { const k = y * W + x; if (T[k] !== L.DEEP && T[k] !== L.SHAL) continue;
    const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, r = hyp(dx, dy), q = r + (GRD.noise(x / 13, y / 11, seed) - 0.5) * rag * 2 + (gHash(x >> 1, y >> 1, seed) - 0.5) * 0.03; if (q < 1) { T[k] = L.SAND; E[k] = 0; continue; } const d = (q - 1) * hyp(x + 0.5 - cx, y + 0.5 - cy) / r; if (d < E[k]) { E[k] = d; T[k] = d < 4 ? L.SHAL : L.DEEP; } } };
  // a berry bush out in the river stands on one of its own
  (M.berries || []).forEach(function (b) { const x = b.x / 2, y = b.y / 2 + 2, k = Math.round(y) * W + Math.round(x); if (T[k] !== L.DEEP && T[k] !== L.SHAL) return; bar(x, y, 20, 13, 0.12); blob(x, y - 1, 14, 8, 0.12, L.LAWN); });
  // and so does each river crab's burrow (v155)
  M.camps.forEach(function (c) { if (c.sz !== 'crab') return; bar(c.x / 2, c.y / 2 + 1, 25, 16, 0.13); });
  (M.brush || []).forEach(function (b) { blob(b.x / 2, b.y / 2, b.rx / 2 + 2, b.ry / 2 + 2, 0.09, L.TALL, function (t) { return t !== L.DEEP && t !== L.SHAL; }); });
  if (rift) M.lanes.forEach(function (Ln) { Ln.segs.forEach(function (q) { const den = q.ux - q.uy; if (Math.abs(den) < 1e-6) return; const t = (q.ay - q.ax) / den; if (t < 0 || t > q.len) return; // where it crosses the river
    const cx = (q.ax + q.ux * t) / 2, cy = (q.ay + q.uy * t) / 2, hu = M.riverW / 4 + 17, hv = hl + 4, R = Math.ceil(hu + hv);
    for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const u = Math.abs(x * q.ux + y * q.uy), v = Math.abs(x * q.nx + y * q.ny); if (u > hu || v > hv) continue; const k = Math.round(cy + y) * W + Math.round(cx + x); T[k] = L.PLANK; E[k] = Math.min(hv - v, 255); } }); });
  else for (let y = Math.round(LY - hl - 5); y <= LY + hl + 5; y++) for (let x = RX - 48; x < RX + 48; x++) { const k = y * W + x; T[k] = L.PLANK; E[k] = Math.min(255, y - (LY - hl - 5), LY + hl + 5 - y); }
  if (!rift) for (let s = 0; s < 2; s++) for (let y = 0; y < H; y++) { const Y = s ? H - 1 - y : y, bx = brookX(y), X = s ? W - 1 - bx : bx, w = BRW + GRD.noise(y / 17, s, 95) * 3 - 1.5, on = Math.abs(y - LY) <= hl + 1; // the brook, and the culvert's slabs over it
    for (let x = Math.floor(X - 22); x <= X + 22; x++) { const q = Math.abs(x + 0.5 - X), k = Y * W + x; if (on) { if (Math.abs(x + 0.5 - (s ? W - CULV.x : CULV.x)) < (Math.abs(y - LY) > hl - 12 ? CULV.hw + 3 : CULV.hw - 7 + gHash(y >> 3, x > X ? 1 : 0, 98) * 17)) T[k] = L.PAVE; continue; } if (T[k] === L.LEAF && y > 60 && y < H - 60) continue;
      if (q < w) { T[k] = L.FORD; E[k] = Math.min(255, w - q); } else if (q < w + 1.5 + GRD.noise(x / 9, Y / 9, 97) * 5) { T[k] = L.SAND; E[k] = 0; } } }
  // (v137) every tower and core stands on a round place of its own, laid in rings like a base's yard and worn at its rim
  M.structDefs.forEach(function (D) { D.forEach(function (d) { if (d.k === 'inhib') return; const r = plazaR(M, d); blob(d.x / 2, d.y / 2, r, r, 0.045, L.YARD, function (q) { return q !== L.DEEP && q !== L.SHAL && q !== L.PLANK; }); }); });
  M.bases.forEach(function (b) { const r = M.baseR / 2, cx = b.x / 2, cy = b.y / 2; for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(H - 1, cy + r); y++) for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(W - 1, cx + r); x++) if (hyp(x - cx, y - cy) < r) { T[y * W + x] = L.YARD; E[y * W + x] = 0; } });
  return { W: W, H: H, T: T, E: E };
}
// The ground at map point (x, y): one of TE, or -1 off the map.
function terAt(x, y) { const b = bg; if (!b || !b.ter) return -1; const i = Math.floor(x / 2), j = Math.floor(y / 2); return i < 0 || j < 0 || i >= b.width || j >= b.height ? -1 : b.ter[j * b.width + i] & 15; }

// ----- the bridges (v137) -----
// decks: where a road crosses the river, in art pixels: its middle (x, y), the way the road runs (ux, uy), and how far the
// boards reach along the road (hu) and across it (hv). mapTer lays the same boards.
function decks(M) {
  const out = [], hl = M.river ? M.laneW / 4 : 78; if (M.deep) out.push({ x: M.RX / 2, y: M.LY / 2, ux: 1, uy: 0, hu: 48, hv: hl + 5 });
  if (M.river) M.lanes.forEach(function (Ln) { Ln.segs.forEach(function (q) { const den = q.ux - q.uy; if (Math.abs(den) < 1e-6) return; const t = (q.ay - q.ax) / den; if (t < 0 || t > q.len) return; out.push({ x: (q.ax + q.ux * t) / 2, y: (q.ay + q.uy * t) / 2, ux: q.ux, uy: q.uy, hu: M.riverW / 4 + 17, hv: hl + 4 }); }); });
  return out;
}
// The carpentry on the painted boards. Until v137 a bridge was a brown rectangle with a line round it. Now it has a beam
// along each side with the boards' uneven ends under it, a face that shows its thickness where it looks at you, posts that
// go down into the river and the shade under it, and at each end a sill of flat stones, the road's earth trodden on to it.
// The boards (v164, boardAt): every board was the same brown. Each is now a length of timber of its own, brown, weathered
// grey or a fresh one put in as a repair, with its grain, its knots, its splits and its nails; they are polished where
// everyone walks, dark and mossy along the sides, held down by two iron straps, and here and there one has lost a piece and
// the river shows. In the middle, a badge in both teams' colours, worn by feet: this is where the two halves meet.
function boardAt(d, rift, x, y, u, v, hash, R, o) {
  const pw = rift ? 7 : 6, U = rift ? x - y + 8192 : x, V = rift ? x + y : y, p = Math.floor(U / pw), f = U - p * pw, h = hash(p, 3, 1), q = V + Math.floor(h * 58) + 4096, sg = Math.floor(q / 58), j = q - sg * 58, k = hash(p, sg, 2), k2 = hash(p, sg, 3), e = d.hv - Math.abs(v), av = Math.abs(v);
  o.r = k < 0.13 ? R.grey : k > 0.91 ? R.fresh : R.plank; let n = k2 < 0.3 ? 2.5 : k2 > 0.78 ? 3.5 : 3;
  if (e > 16 && e < 19.6) { // an iron strap, bolted to every other board
    const w = Math.floor(e - 16), b = f > 1 && f < 4 && (p & 1); o.r = R.iron; n = b ? (w === 1 ? (f === 2 ? 5 : 3) : w === 0 ? 3.5 : 2.5) : w === 0 ? 3 : w === 1 ? 2.5 : w === 2 ? 1.5 : 1; if (v < 0 && !b) n = [1.5, 2.5, 3, 3.5][w]; if (!b && hash(x >> 1, y, 4) < 0.1) { o.r = R.dirt; n = 1.5; } return n; }
  if (f === 0) return k2 > 0.5 ? 0 : 0.5; if (j < 2) return j ? n + 1 : 0.5; // the seams
  const gone = k2 < 0.075 && av > 20 && e > 22 ? 14 + Math.floor(hash(p, sg, 5) * 8) : 0; // it has lost a piece: the river below, in the shade of the deck
  if (gone && j >= 12 && j < 12 + gone + (f & 1) * 2 - (f === 3 ? 2 : 0)) { const a = j - 12; o.r = R.river; return a < 3 ? 0 : a > 6 && hash(f >> 1, V >> 1, 6) < 0.16 ? 3.5 : f === 1 ? 0 : 1; }
  if (gone && (j === 11 || j === 12 + gone + (f & 1) * 2 - (f === 3 ? 2 : 0))) return 4.5; // its broken ends, pale
  n += f === 1 ? 0.5 : f === pw - 1 ? -0.5 : 0; const gr = hash(p * 8 + f, V >> 3, 7); if (gr < 0.17) n -= 0.5; else if (gr > 0.93) n += 0.5; // rounded, and grained along its length
  if (k2 > 0.3 && k2 < 0.46) { const kj = 14 + Math.floor(k * 28), dj = Math.abs(j - kj), df = Math.abs(f - 3); if (dj + df === 2 || (dj === 2 && df < 2)) n -= 1; else if (dj + df < 2) n = dj + df ? n - 0.5 : 1; } // a knot
  else if (k2 > 0.88 && f === 3 + ((j >> 3) & 1) && j > 20 && j < 46) n = 1; // a split
  if ((f === 2 || f === pw - 2) && (j === 4 || j === 55)) n = 1; else if (f === 3 && e > 19 && Math.abs(av - 26) < 0.8) n = 1; // nails: at its ends, and to the beams below
  if (av < 30 + hash(p, 0, 8) * 12) n += 0.5; else if (e < 15) { n -= 0.5; if (hash(x >> 2, y >> 2, 9) * 0.6 + hash(x >> 1, y >> 1, 10) * 0.4 > 0.56 + e * 0.022) { o.r = R.grass; n = f === pw - 1 ? 1 : hash(x, y, 11) < 0.3 ? 3 : 2; return n; } } // polished in the middle, mossy at the sides
  const rr = hyp(u, v), B = Math.min(24, d.hv - 20.5), wn = hash(p * 4 + (f >> 1), V >> 2, 12); if (rr < B + 0.5 && gr > 0.1 && wn > 0.22) { const c = u < 0 ? 0 : 1; // the badge: paint left on the boards
    if (rr > B - B * 0.1) { o.r = R.sand; n = n + 0.5; } else if (rr > B * 0.84 || (Math.abs(u) < B * 0.1 && rr > B * 0.29) || (rr > B * 0.19 && rr < B * 0.29)) { o.r = R.plank; n = 1; } else if (rr <= B * 0.19) { o.r = R.sand; n = rr < 2 ? 5 : n + 0.5; } else { o.r = R.ink[c]; n = n - (u + v < -B * 0.6 ? 0.5 : u + v > B * 0.6 ? 1.5 : 1); if (wn < 0.34) { o.r = R.plank; n += 0.5; } } }
  return n;
}
function* deckWork(D, g, W, H, T, rift) {
  const bo = { r: null };
  const R = GRD.R; let im = null, X0 = 0, Y0 = 0; // painted in one buffer a bridge: a rectangle a pixel took a phone a third of a second
  const px = function (x, y, ramp, n) { if (x < 0 || y < 0 || x >= W || y >= H) return; im.d[(y - Y0) * im.w + x - X0] = ramp[Math.max(0, Math.min(10, Math.round(n * 2)))]; };
  for (let i = 0; i < D.length; i++) { const d = D[i], nx = -d.uy, ny = d.ux, B = Math.ceil(hyp(d.hu + 12, d.hv + 14)), at = function (x, y) { return x < 0 || y < 0 || x >= W || y >= H ? -1 : T[y * W + x]; }, water = function (t) { return t === TE.DEEP || t === TE.SHAL || t === TE.FORD; };
    const cx = Math.round(d.x), cy = Math.round(d.y), hash = function (a, b, k) { return gHash(a + 900, b + 900, k + 40 + i); };
    const bx = Math.min(B, Math.ceil(Math.abs(d.ux) * (d.hu + 10) + Math.abs(nx) * d.hv) + 2), by = Math.min(B, Math.ceil(Math.abs(d.uy) * (d.hu + 10) + Math.abs(ny) * d.hv) + 13); X0 = Math.max(0, cx - bx); Y0 = Math.max(0, cy - by); const X1 = Math.min(W - 1, cx + bx), Y1 = Math.min(H - 1, cy + by), L = document.createElement('canvas'); L.width = X1 - X0 + 1; L.height = Y1 - Y0 + 1; const I = L.getContext('2d').createImageData(L.width, L.height); im = { w: X1 - X0 + 1, d: new Uint32Array(I.data.buffer) };
    for (let y = Y0; y <= Y1; y++) { if ((y - Y0) % 24 === 23) yield; for (let x = X0; x <= X1; x++) { const t = at(x, y); if (t < 0 || t === TE.ROCK || t === TE.TALL || t === TE.LEAF) continue; const ex = x - d.x, ey = y - d.y, u = ex * d.ux + ey * d.uy, v = ex * nx + ey * ny, au = Math.abs(u), av = Math.abs(v);
      if (t === TE.PLANK) {
        const e = d.hv - av; // in from the side: the beam laid along it, pegged down every so often
        if (e < 5 && e >= 0) { const k = v < 0 ? Math.floor(e) : 4 - Math.floor(e), peg = ((Math.floor(u) + 500) % 17) < 2; px(x, y, R.plank, k <= 0 ? 4.5 : k === 1 ? 4 : k === 2 ? (peg ? 1 : 3) : k === 3 ? (peg ? 1 : 2.5) : 0.5); }
        else if (e < 6.5 && v < 0) px(x, y, R.plank, 1); // its shadow on the boards
        else { const n = boardAt(d, rift, x, y, u, v, hash, R, bo); px(x, y, bo.r, n);
          const f = d.hu - au, vq = v / 9 + 300, vi = Math.floor(vq), vr = vq - vi, vf = vr * vr * (3 - 2 * vr), sd = u > 0 ? 21 : 22, L = 11 * Math.pow(hash(vi, 0, sd) * (1 - vf) + hash(vi + 1, 0, sd) * vf, 1.6) + hash(Math.floor(v / 3), 1, sd) * 1.6 + GRD.noise(v / 3, 5, sd) * 2; // the road's earth, trodden on in tongues
          if (f < L) px(x, y, R.dirt, f > L - 1.2 ? 2 : hash(x, y, 4) < 0.07 ? 2 : 3); }
        continue; }
      if (au > d.hu && au <= d.hu + 8 && av <= d.hv - 1 && (t === TE.DIRT || t === TE.PAVE)) { // the sill: flat stones set across the road's end, some sunk under the earth
        const row = Math.floor(v / 10 + hash(u > 0 ? 1 : 0, 1, 8)), ov = v / 10 + hash(u > 0 ? 1 : 0, 1, 8) - row, w = 5 + Math.floor(hash(row, u > 0 ? 3 : 2, 9) * 4), a = au - d.hu; if (a < 1.2) px(x, y, R.dirt, 1); else if (a < w && hash(row, u > 0 ? 5 : 4, 10) > 0.1) { const el = u > 0 ? a < 2.2 : a > w - 1.2, er = u > 0 ? a > w - 1.2 : a < 2.2, h = hash(row, 7, 11); px(x, y, ov < 0.1 || ov > 0.96 ? R.dirt : R.rock, ov < 0.1 || ov > 0.96 ? 1.5 : er ? 2 : ov < 0.22 || el ? 4.5 : ov > 0.85 ? 2.5 : h > 0.6 ? 3.5 : 3); if (hash(x, y, 12) < 0.08) px(x, y, R.dirt, 3); }
        continue; }
      let up = 0; for (let k = 1; k <= 11; k++) if (at(x, y - k) === TE.PLANK) { up = k; break; } if (!up || (t !== TE.SAND && !water(t) && t !== TE.LAWN && t !== TE.WOOD)) continue; // what lies below the edge that faces you
      const post = ((Math.round(u) + 512) % 19), wet = water(t);
      if (post < 4 && up <= (wet ? 10 : 5)) { px(x, y, R.plank, up <= 1 ? 1 : post === 0 ? 3.5 : post === 3 ? 0.5 : 2); if (wet && up === 10) im.d[(y - Y0) * im.w + x - X0] = GRD.pk([238, 248, 255]); }
      else if (up <= 4) px(x, y, R.plank, up === 1 ? 2.5 : up === 4 ? 0 : 1.5 - (hash(Math.floor(x / 5), 0, 14) < 0.4 ? 0.5 : 0)); // its thickness
      else if (wet) px(x, y, R.river, up < 9 ? 0.5 : up === 9 || ((x + y) & 1) ? 1 : 1.5); else if (up < 7) px(x, y, t === TE.SAND ? R.sand : R.grass, 1); } }
    L.getContext('2d').putImageData(I, 0, 0); g.drawImage(L, X0, Y0); L.width = L.height = 0; yield; } // (laid over, never read back: that stalls a phone)
}
// ----- the whole map -----
// Skirmish and the Rift: the ground, then what stands on it. A generator, like the Stadium's painter: it stops at each
// yield, so the map can be painted a slice at a time (js/steady.js). It returns the map's canvas, with
// .ter   what each art pixel is (TE), and for water how deep: half its distance from the bank, up to 15, in the high four bits
// .grow  what grows on each CHK x CHK square of it, for the meadow (js/meadow.js)
// .stk   the props: 3D trees, bushes and stones (js/stack.js) and the drawn ones (js/props.js); .stkGrid the same by place
// .trees with 3D trees off, the forest, on a layer of its own that sways (js/main.js drawTrees)
const CHK = 90;
// How GRD.paint is to paint map M, made of t: whose half is whose, and the round places its towers and bases stand on.
function landOpts(M, t) {
  const rift = !!M.river;
  return { W: t.W, H: t.H, T: t.T, E: t.E, diag: rift, deep: !rift, yards: M.bases.map(function (b, i) { return { x: b.x / 2, y: b.y / 2, r: M.baseR / 2, t: i }; }).concat([].concat.apply([], M.structDefs.map(function (D, t) { return D.filter(function (d) { return d.k !== 'inhib'; }).map(function (d) { return { x: d.x / 2, y: d.y / 2, r: plazaR(M, d), t: t, p: 1 }; }); }))), side: rift ? function (x, y) { return x > y ? 1 : 0; } : function (x) { return x * 2 > M.RX ? 1 : 0; } };
}
// A prop: model m with its foot at art pixel (ax, ay). ph: where it is in its sway; ln: how far it leans; gl: the colour it
// glows. All are alike (v162: they were in eight layouts, some gaining fields as someone brushed past), 6,000 on the Rift.
function Prop(m, ax, ay, ph, ln, gl) { this.vox = 1; this.m = m; this.x = ax * 2; this.y = ay * 2; this.ax = ax; this.ay = ay; this.ph = ph; this.wob = 0; this.wv = 0; this.wd = 0; this.ps = 0; this.tx = 0; this.ln = ln; this.gl = gl; }
supple(new Prop(null, 0, 0, 0, 0, ''), 'ph wob wv ps tx');
// Whose wood it is (v165): what stands in the groves at art pixel (x, y). Blue's half has wisteria, red's maple and the
// middle birches, so the trees tell you how far you have come; willows keep to the water. '': no grove here.
function groveAt(M, x, y) {
  const a = M.bases[0], b = M.bases[1], dx = b.x - a.x, dy = b.y - a.y, s = ((x * 2 - a.x) * dx + (y * 2 - a.y) * dy) / (dx * dx + dy * dy), n = GRD.noise(x / 46, y / 38, 95);
  if (M.river ? riverDist(M, x * 2, y * 2) < M.riverW / 2 + 110 : M.deep && Math.abs(x * 2 - M.RX) < 230) return n < 0.62 ? 'willow' : '';
  if (s > 0.4 && s < 0.6) return n > 0.6 ? 'birch' : ''; return n > 0.61 ? (s < 0.5 ? 'wist' : 'maple') : n < 0.24 ? 'birch' : '';
}
// Which look the bush there has: what grows together looks alike (a slow wave picks a few of a kind), with one in four its
// own. i: the painter's draw, 0 to 4.
function shrubAt(M, x, y, i) { const h = gHash(x, y, 96); if (h < 0.26) return i; const v = GRD.noise(x / 34, y / 28, 97), K = v < 0.36 ? [5, 8, 3] : v < 0.47 ? [6, 4, 8] : v < 0.56 ? [0, 7, 2] : v < 0.66 ? [10, 1, 3] : [groveAt(M, x, y) === 'wist' ? 9 : 6, 8, 5]; return K[i % 3]; }
function* bakeLand() {
  const SK = stackOn();
  const M = MAP, rift = !!M.river, q0 = yield* layGround(M, BAKE && BAKE.map === M ? BAKE.br : null), t = q0.t, W = t.W, H = t.H, T = t.T, E = t.E, c = q0.c, g = q0.g; yield; // the ground: js/brush.js
  c.deck = decks(M); yield* deckWork(c.deck, g, W, H, T, rift); yield;
  const at = function (x, y) { x = Math.round(x); y = Math.round(y); return x < 0 || y < 0 || x >= W || y >= H ? TE.LEAF : T[y * W + x]; };
  let sd = rift ? 7 : 5; const R = function () { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }, ri = function (n) { return (R() * n) | 0; };
  const near = function (list, x, y, d) { return list.some(function (p) { return hyp(p.x / 2 - x, p.y / 2 - y) < d; }); }, boss = M.camps.filter(function (q) { return q.sz === 'boss'; });
  // put(k, i, x, y): a prop of kind k, look i, its foot at art pixel (x, y). With 3D off the trees, bushes and stones are
  // painted into the map as they stand, the trees on a layer over the Pokémon; the drawn props are models either way.
  c.stk = []; const MO = STK.models(), flat = [], tall = [], still = { oak: tall, oakS: tall, pine: tall, giant: tall, wist: tall, maple: tall, birch: tall, willow: tall, bush: flat, rock: flat, boulder: flat };
  const put = function (k, i, x, y) { x = Math.round(x); y = Math.round(y); const L = MO[k], m = L[(k === 'bush' ? shrubAt(M, x, y, i) : i) % L.length];
    if (!SK && still[k]) { still[k].push([y, m, x]); return; }
    c.stk.push(new Prop(m, x, y, gHash(x, y, 3) * 6.28, 0, '')); };
  // the colours grow in groves: a slow wave over the map picks which greens stand together, so a wood has patches of each
  // (v165) and in some a kind of its own stands: groveAt. big: 2 where there is room even for a giant
  const tree = function (x, y, big) { const v = GRD.noise(x / 62, y / 48, 91), h = gHash(Math.round(x), Math.round(y), 92), q = gHash(Math.round(x), Math.round(y), 93), w = gHash(Math.round(x), Math.round(y), 94), gr = groveAt(M, x, y);
    const wide = big && gr === 'willow' && w < 0.5 || big === 2 && w > 0.9;
    if (wide) put(w < 0.5 ? 'willow' : 'giant', h < 0.5 ? 0 : 1, x, y); else if (big && gr && gr !== 'willow' && w < 0.72) put(gr, h < 0.62 ? 0 : 1, x, y);
    else if (q < 0.16 + (v < 0.4 ? 0.3 : 0)) put('pine', Math.floor(h * 3), x, y); else if (big) put('oak', Math.floor(Math.max(0, Math.min(0.999, v + (h - 0.5) * 0.3)) * 4) * 2 + (h < 0.5 ? 0 : 1), x, y); else put('oakS', Math.floor(Math.max(0, Math.min(0.999, v)) * 4), x, y); return wide; }; // wide: it wants room about it
  yield* (rift ? landRift : landSkirm)({ M: M, g: g, W: W, H: H, at: at, R: R, ri: ri, near: near, boss: boss, put: put, tree: tree });
  // (v137) past the map's edges the view runs on a little (main.js CAM_MG): woods there too, where there was a flat pattern
  // cut off by a ruled line, so a base sits in a clearing
  if (SK) { for (let k = 0; k < 2; k++) for (let x = -44; x < W + 46; x += 18 + ri(8)) { tree(x + k * 9, -7 - k * 17 + ri(4), R() > 0.2 ? 2 : 0); tree(x + k * 9, H + 31 + k * 18 + ri(4), R() > 0.2 ? 2 : 0); }
    for (let k = 0; k < 3; k++) for (let y = 8 + k * 5; y < H + 24; y += 13 + k * 3 + ri(5)) { tree(-9 - k * 15 - ri(4), y, R() > 0.2 ? 2 : 0); tree(W + 9 + k * 15 + ri(4), y, R() > 0.2 ? 2 : 0); } yield; }
  // the boss dens: boulders and broken blocks behind, stones about; the camps: stones round the trodden earth; the buff
  // camps' ring of glowing stones
  boss.forEach(function (b) { const x = b.x / 2, y = b.y / 2 + 6; denPaint(g, Math.round(x), Math.round(y)); [[-34, -40, 'boulder', 0], [22, -45, 'boulder', 1], [-6, -47, 'block', 0], [48, -22, 'rock', 0], [-54, -14, 'rock', 2], [-40, 38, 'rock', 1], [36, 41, 'rock', 2]].forEach(function (q) { put(q[2], q[3], x + q[0], y + q[1]); }); });
  M.camps.forEach(function (q) { if (q.sz === 'crab') crabPaint(g, Math.round(q.x / 2), Math.round(q.y / 2), Math.round(q.x / 2) % 97); if (q.sz === 'boss' || q.sz === 'crab') return; const x = q.x / 2, y = q.y / 2, w = q.sz === 'big' ? 46 : 38; campPaint(g, x, y, w, q.sz === 'big', Math.round(x + y) % 97);
    for (let i = 0; i < 5; i++) { const a = i * 1.257 + R() * 0.8; const X = x + Math.cos(a) * (w + 7), Y = y + Math.sin(a) * (w * 0.7 + 6) + 5, b = ri(5); if (at(X, Y - 2) !== TE.FORD && at(X, Y - 2) !== TE.SAND) put(i === 1 ? 'bush' : 'rock', b, X, Y); }
    if (q.buff) { const tm = q.buff === 'blue' ? 0 : 1, chip = tm ? ['#7a2030', '#d8584a', '#ff9c84'] : ['#22408c', '#4a86e0', '#a4d4ff']; // its shards, in clusters that grow outward from the ground in the buff's colour (v137: a ring of small flat squares)
      const put2 = function (sx, sy, r, h, ln, gl) { const m = STK.shard(tm, r, h, gHash(sx, sy, 5) * 3 | 0); c.stk.push(new Prop(m, sx, sy, sx, ln, gl)); };
      for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.55 + gHash(x, i, 6) * 0.35, co = Math.cos(a), sx = Math.round(x + co * 38), sy = Math.round(y + 4 + Math.sin(a) * 23), o = co < 0 ? -1 : 1, big = i % 2 === 0;
        g.fillStyle = 'rgba(40,28,40,.4)'; g.fillRect(sx - 6, sy, 17, 2); g.fillRect(sx - 3, sy + 2, 12, 1); g.fillStyle = '#6b4a34'; g.fillRect(sx - 7, sy - 2, 14, 3); g.fillRect(sx - 5, sy + 1, 10, 1); g.fillStyle = '#c9a26d'; g.fillRect(sx - 6, sy - 2, 6, 1);
        put2(sx, sy - 1, big ? 4 : 3, big ? 20 : 14, Math.round(co * 3), big ? (tm ? '255,120,90' : '90,170,255') : ''); put2(sx + o * 5, sy, 3, big ? 12 : 9, o * 4, ''); put2(sx - o * 4, sy + 1, 2, big ? 8 : 6, -o * 2, '');
        for (let k = 0; k < 4; k++) { const cx = sx + Math.round((gHash(sx, k, 7) - 0.5) * 30), cy = sy + 3 + Math.round(gHash(sy, k, 8) * 8); g.fillStyle = chip[0]; g.fillRect(cx, cy + 1, 3, 1); g.fillStyle = chip[1]; g.fillRect(cx, cy, 2, 1); g.fillStyle = chip[2]; g.fillRect(cx, cy, 1, 1); } } } });
  // the lanterns by each core and the dens' standing stones, where the simulation keeps Pokémon out of them (js/maps.js buildProps)
  M.decor.forEach(function (d) { if (d.dec === 'lan') put('lantern', 0, d.x / 2, d.y / 2); else if (d.dec === 'rune') put('rune', d.team, d.x / 2, d.y / 2); });
  yield; yield* stkShadowsG(c, g, flat.concat(tall)); yield;
  const spr = function (q, p) { STK.draw(q, p[1], p[2], p[0], 0, 1); };
  flat.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (p) { spr(g, p); }); treeLayer(c, tall, spr); yield;
  for (let i = 0, k = 0; i < T.length; i++) { const v = T[i]; if (v === TE.DEEP || v === TE.SHAL || v === TE.FORD) T[i] = v | Math.min(15, E[i] >> 1) << 4; if (++k > 900000) { k = 0; yield; } }
  c.ter = T; c.grow = []; c.growW = Math.ceil(W / CHK); const lo = function (x, y) { return x < 0 || y < 0 || x >= W || y >= H ? TE.LEAF : T[y * W + x] & 15; };
  for (let j = 0; j * CHK < H; j++) { for (let i = 0; i < c.growW; i++) c.grow.push(Int16Array.from(GRD.grows(i * CHK, j * CHK, CHK, lo))); yield; }
  return c;
}
// Skirmish: a wood along the top and bottom edges, thickets of bushes in the jungle, stepping stones over the ford.
function* landSkirm(o) {
  const M = o.M, W = o.W, H = o.H, R = o.R, ri = o.ri, at = o.at, put = o.put, RX = M.RX / 2, LY = M.LY / 2, D = M.deep, g = o.g, bx = o.boss[0].x / 2, by = o.boss[0].y / 2;
  const nearBoss = function (x, y, d) { return Math.abs(x - bx) < 60 + d && y < by + 46 + d; }, clear = function (x, y) { return Math.abs(x - RX) < 54 || nearBoss(x, y, 10); };
  for (let y = Math.round(D.fn / 2) + 6; y < D.fs / 2 - 4; y += 13) { const x = RX + ri(9) - 4; if (at(x, y - 3) !== TE.FORD || at(x, y + 7) !== TE.FORD) continue; g.fillStyle = '#1d4c9a'; g.fillRect(x - 7, y + 2, 14, 6); g.fillStyle = '#565c69'; g.fillRect(x - 6, y, 12, 6); g.fillRect(x - 5, y + 6, 10, 1); g.fillStyle = '#8a8f96'; g.fillRect(x - 6, y - 1, 12, 5); g.fillRect(x - 5, y - 2, 10, 1); g.fillStyle = '#a5a9ab'; g.fillRect(x - 5, y - 1, 9, 3); g.fillStyle = '#c4c6c2'; g.fillRect(x - 4, y - 1, 5, 1); }
  // the forest stands on the walls along the top and bottom edges (js/maps.js edgeN, edgeS): its front trunks at their line
  const eN = M.edgeN / 2, eS = M.edgeS / 2, tree = function (x, y) { if (!clear(x, y)) o.tree(x, y, R() > 0.14 ? (y < eN - 10 || y > eS + 34 ? 2 : 1) : 0); };
  for (let x = -8; x < W + 16; x += 15 + ri(8)) { tree(x, eN - 31 + ri(6)); tree(x + 7, eN - 17 + ri(6)); if (R() < 0.6) tree(x + 3, eN - 2 + ri(3)); tree(x, H + 8 - ri(4)); tree(x + 7, eS + 40 + ri(6)); if (R() < 0.6) tree(x + 3, eS + 26 + ri(4)); }
  for (let x = 4; x < W; x += 9 + ri(14)) { if (!clear(x, eN)) put(R() < 0.3 ? 'fern' : 'bush', ri(5), x, eN + 1 + ri(3)); const x2 = x + 5; if (!clear(x2, eS)) put(R() < 0.3 ? 'fern' : 'bush', ri(5), x2, eS + 14 + ri(5)); }
  yield;
  // thickets low enough to walk through, and single bushes, ferns, stones, stumps and mushrooms
  const free = function (x, y, d) { const q = at(x, y); return (q === TE.LAWN || q === TE.WOOD) && Math.abs(x - RX) > 62 && !o.near(M.camps, x, y, d) && !o.near(M.solid, x, y, 26) && !o.near(M.bases, x, y, M.baseR / 2 + 24) && !nearBoss(x, y, 8); };
  for (let k = 0; k < 28; k++) { const x = 130 + ri(W - 260), y = k % 2 ? H - 50 - ri(60) : 92 + ri(60); if (!free(x, y, 74)) continue; const n = 3 + ri(4); for (let i = 0; i < n; i++) { const X = x + ri(44) - 22, Y = y + ri(24) - 12; if (free(X, Y, 50)) put(R() < 0.7 ? 'bush' : 'fern', ri(5), X, Y); } }
  for (let i = 0; i < 110; i++) { const x = 40 + ri(W - 80), y = R() < 0.5 ? LY - 98 - ri(100) : LY + 100 + ri(100); if (!free(x, y, 56)) continue; const q = R(); put(q < 0.42 ? 'bush' : q < 0.62 ? 'fern' : q < 0.8 ? 'rock' : q < 0.87 ? 'stump' : q < 0.93 ? 'log' : 'mushrooms', ri(5), x, y); }
  for (let i = 0; i < 26; i++) { const x = 170 + ri(W - 340), s = i % 2 ? 1 : -1, y = LY + s * (92 + ri(5)); if (free(x, y, 60)) put(i % 5 === 0 ? 'pillar' : i % 5 === 1 ? 'block' : i % 5 === 2 ? 'fern' : 'bush', ri(4), x, y); } // ruins of the old road along its edges
  yield; roadPaint(o); roadSide(o); yield; landBanks(o, 26);
}
// ----- the road's own things (v140) -----
// Each is laid for blue's half and again for red's, turned about the map's middle: tw(s, x, y) is where (x, y) goes. What
// has a face looks at you on both halves.
function tw(o, s, x, y) { return s ? [o.W - x, o.H - y] : [x, y]; }
// On the ground: the ruts of carts either side of the causeway, slabs that have come loose, and toward the river, where
// the armies meet, craters, puddles and arrows left standing. Then the culverts.
// roadKit: what both maps' roads have lying on them, each at an art pixel.
function roadKit(o) {
  const g = o.g, D = GRD.R.dirt, K = GRD.R.rock, at = o.at, H = gHash, css = function (c) { return 'rgb(' + (c & 255) + ',' + (c >> 8 & 255) + ',' + (c >> 16 & 255) + ')'; }, box = function (x, y, w, h, c) { g.fillStyle = typeof c === 'number' ? css(c) : c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  const bare = function (x, y) { return at(x, y) === TE.DIRT; }, ell = function (cx, cy, rx, ry, c) { for (let j = -ry; j <= ry; j++) { const w = Math.round(rx * Math.sqrt(1 - j * j / (ry * ry + 0.5))); if (w > 0) box(cx - w, cy + j, w * 2, 1, c); } };
  return { box: box, bare: bare,
    slab: function (x, y, w) { if (!bare(x - 1, y - 1) || !bare(x + w, y + 4)) return; box(x, y + 1, w + 1, 4, D[2]); box(x, y, w, 4, K[5]); box(x, y, w, 1, K[8]); box(x, y + 3, w, 1, K[2]); box(x + w - 1, y + 1, 1, 2, K[3]); },
    crater: function (x, y, rx, i) { const ry = Math.round(rx * 0.55); if (!bare(x, y)) return; // a lit lip, a dark hollow, the thrown earth about it
      ell(x + 1, y + 2, rx + 3, ry + 2, D[4]); ell(x, y, rx + 3, ry + 2, D[9]); ell(x + 1, y + 1, rx + 2, ry + 1, D[7]); ell(x, y, rx, ry, D[1]); ell(x + 1, y + 1, rx - 1, ry - 1, D[6]); ell(x, y, rx - 2, ry - 2, D[3]); if (i & 1) { ell(x + 1, y + 1, rx - 5, Math.max(1, ry - 4), '#2f5f94'); box(x - rx / 3, y + 1, rx * 0.7 | 0, 1, '#6aa6da'); box(x, y, 3, 1, '#cfeaff'); } // every other one holds rain
      for (let k = 0; k < 9; k++) { const a = k * 0.7 + H(k, i, 115), e = rx + 5 + H(k, i, 116) * 9, X = x + Math.cos(a) * e, Y = y + Math.sin(a) * e * 0.55; if (bare(X, Y)) { box(X, Y + 1, 2, 1, D[1]); box(X, Y, 2, 1, D[k & 1 ? 9 : 5]); } } },
    arrow: function (x, y, d, l, f) { if (!bare(x, y) || !bare(x - d * 6, y - 6)) return; // shot from the other side and still standing
      for (let k = 0; k < l; k++) { box(x + d * Math.round(k * 0.7), y - k, 1, 1, k < 2 ? '#3a2416' : '#6a4428'); box(x + d * k * -0.2 + 2 + k * 0.7, y + 1, 1, 1, 'rgba(38,26,34,.35)'); } const X = x + d * Math.round(l * 0.7), Y = y - l; box(X - 1, Y, 3, 1, '#f1f5e2'); box(X, Y - 1, 1, 2, '#f1f5e2'); box(X + d, Y - 1, 1, 2, f); } };
}
function roadPaint(o) {
  const W = o.W, LY = o.M.LY / 2, D = GRD.R.dirt, H = gHash, q0 = roadKit(o), box = q0.box, bare = q0.bare, rd = Math.round;
  for (let s = 0; s < 2; s++) {
    for (let x = 250; x < 846; x++) for (let i = 0; i < 2; i++) { const v = (i ? 29 : -27) + Math.sin(x / 71) * 7 + Math.sin(x / 23 + i) * 1.6, n = GRD.noise(x / 17, i, 111 + s); if (n < 0.52) continue; const q = tw(o, s, x, LY + v), y = Math.round(q[1]); if (!bare(q[0], y) || !bare(q[0], y + 2)) continue; box(q[0], y, 1, n > 0.58 ? 2 : 1, D[H(x, i, 110) < 0.3 ? 3 : 4]); if (n > 0.58 && x % 5 < 4) box(q[0], y + 2, 1, 1, D[8]); }
    for (let i = 0; i < 26; i++) { const q = tw(o, s, 280 + H(i, s, 112) * 560, LY + (H(i, s, 113) - 0.5) * 70); q0.slab(rd(q[0]), rd(q[1]), 4 + (H(i, s, 114) * 4 | 0)); }
    [[738, -36, 13], [806, 18, 16], [768, 47, 10], [826, -50, 9]].forEach(function (c, i) { const q = tw(o, s, c[0], LY + c[1]); q0.crater(rd(q[0]), rd(q[1]), c[2], i); });
    for (let i = 0; i < 9; i++) { const q = tw(o, s, 712 + H(i, s, 117) * 126, LY - 58 + H(i, s, 118) * 116); q0.arrow(rd(q[0]), rd(q[1]), s ? -1 : 1, 6 + (H(i, s, 119) * 3 | 0), s ? '#d65a4b' : '#3a86da'); }
    culvert(o, box, s ? W - CULV.x : CULV.x, s); }
}
// The brook goes under the road: a lip it slips beneath on the side away from you, and on the side
// toward you the culvert's own face, an arch with the water coming out of it; between them the paving over it.
function culvert(o, box, X, s) {
  const R = s ? GRD.R.red : GRD.R.blue, V = GRD.R.river, LY = o.M.LY / 2, hw = CULV.hw, H = gHash, yN = LY - 79, yS = LY + 79, wx = function (y) { return Math.round(s ? o.W - brookX(o.H - y) : brookX(y)); };
  // paving, not a wall: its sides are ragged and level with the road, and what crosses it has worn two tracks and left dirt
  const D = GRD.R.dirt, at = o.at; for (let i = 0; i < 2; i++) for (let x = -hw - 10; x < hw + 10; x++) { const v = LY + (i ? 28 : -27) * (s ? -1 : 1) + Math.sin((X + x) / 23) * 2, n = H(X + x >> 1, i, 121 + s); if (at(X + x, v) !== TE.PAVE) continue; if (n > 0.16) box(X + x, v, 1, 2, R[3]); if (n > 0.6) box(X + x, v + 2, 1, 1, R[7]); if (n < 0.3) box(X + x, v - 1, 1, 1, D[6]); }
  for (let k = 0; k < 90; k++) { const e = H(k, 1, 122 + s) < 0.5 ? -1 : 1, x = Math.round(X + e * (hw + 7 - H(k, 2, 122) * H(k, 3, 122) * 26)), y = Math.round(LY - 66 + H(k, 4, 122 + s) * 132); if (at(x, y) === TE.PAVE && at(x + 2, y) === TE.PAVE) { box(x, y, 2 + (k & 1), 1, D[k & 2 ? 6 : 7]); if (k % 3 === 0) box(x + 1, y + 1, 1, 1, D[5]); if (k % 9 === 0) { box(x, y - 1, 1, 2, GRD.R.grass[6]); box(x + 2, y - 1, 1, 1, GRD.R.grass[8]); } } }
  // away from you: the lip, and its shade on the water
  const a = wx(yN - 3), L = 13; box(a - 8, yN - 5, 16, 5, V[1]); box(a - 7, yN - 6, 14, 1, V[3]); for (let k = 0, x = X - L - 5; x < X + L + 4; k++) { const w = 6 + (H(k, 5, 124 + s) * 3 | 0); box(x, yN - 1, w, 5, R[1]); box(x, yN - 2, w - 1, 5, R[6]); box(x, yN - 2, w - 1, 1, R[9]); box(x, yN + 2, w - 1, 1, R[4]); x += w; }
  // toward you: the cap, the face in courses, the arch and what comes out of it
  const b = wx(yS + 9); box(X - 21, yS + 11, 42, 2, 'rgba(24,40,46,.4)'); box(X - 21, yS, 42, 11, R[1]); for (let j = 0; j < 3; j++) for (let k = 0, x = X - 20 - (j & 1) * 3; x < X + 20; k++) { const w = 6 + (H(k, j, 126 + s) * 3 | 0), x0 = Math.max(X - 20, x), x1 = Math.min(X + 20, x + w - 1), y = yS + 2 + j * 3; if (x1 > x0) { box(x0, y, x1 - x0, 2, R[H(k, j, 127) > 0.7 ? 5 : 4]); box(x0, y, x1 - x0, 1, R[5]); } x += w; }
  for (let k = 0, x = X - 22; x < X + 20; k++) { const w = 7 + (H(k, 7, 128 + s) * 3 | 0), w2 = Math.min(w, X + 23 - x); box(x, yS - 2, w2, 4, R[1]); box(x, yS - 3, w2 - 1, 4, R[7]); box(x, yS - 3, w2 - 1, 1, R[10]); box(x, yS, w2 - 1, 1, R[5]); x += w; }
  [[5, 2], [7, 3], [8, 4], [9, 7]].forEach(function (q, i) { if (i < 3) box(b - q[0], yS + q[1], q[0] * 2, 1, R[8]); }); box(b - 9, yS + 5, 2, 6, R[8]); box(b + 7, yS + 5, 2, 6, R[6]); // the ring of the arch
  [[4, 3], [6, 4], [7, 5]].forEach(function (q) { box(b - q[0], yS + q[1], q[0] * 2, 1, '#0f1c33'); }); box(b - 7, yS + 6, 14, 2, '#142a4e'); box(b - 7, yS + 8, 14, 3, V[3]); box(b - 5, yS + 9, 4, 1, V[8]); box(b + 1, yS + 10, 5, 1, V[8]); box(b - 7, yS + 11, 14, 2, V[2]); for (let k = 0; k < 7; k++) box(b - 7 + k * 2 + (H(k, 8, 129) > 0.5 ? 1 : 0), yS + 13 + (k & 1), 2, 1, '#eef8ff');
}
// The lanterns at the four corners of each culvert (world units), which js/life.js lights at dusk with the cores' own.
function roadLamps(M) { if (!M.lamps) { M.lamps = []; if (M.id === 'skirmish') [CULV.x, M.W / 2 - CULV.x].forEach(function (x) { [-1, 1].forEach(function (e) { M.lamps.push({ dec: 'lan', x: (x + e * 21) * 2, y: M.LY - 154 }, { dec: 'lan', x: (x + e * 24) * 2, y: M.LY + 180 }); }); }); else if (M.river) decks(M).forEach(function (d) { [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { const u = q[0] * (d.hu + 9), v = q[1] * (d.hv + 4), x = d.x + d.ux * u - d.uy * v, y = d.y + d.uy * u + d.ux * v; if (!blockedAt(M, x * 2, y * 2)) M.lamps.push({ dec: 'lan', x: Math.round(x) * 2, y: Math.round(y + 4) * 2 }); }); }); } return M.lamps; } // (and at the ends of the Rift's bridges, v160)
// Beside it: a well and a wayside shrine near the core, picket fences, lanterns at the culvert's corners, a signpost, stores
// behind the front tower, and in front of it barricades and what broke down on the way. Along the brook reeds and stones.
function roadSide(o) {
  // rope rails along both sides of the bridge, with your team's pennants on your half (v164)
  if (o.M.deep) decks(o.M).forEach(function (d) { [[d.y - d.hv + 3], [d.y + d.hv + 1]].forEach(function (r) { for (let i = 0; i < 4; i++) o.put(i === 1 ? 'railblue' : i === 2 ? 'railred' : 'rail', 0, d.x - 36 + i * 24, r[0]); o.put('bollard', 0, d.x + 49, r[0]); }); });
  roadLamps(o.M).forEach(function (q) { o.put('lantern', 0, q.x / 2, q.y / 2); });
  const LY = o.M.LY / 2, put = o.put, R = o.R, at = o.at, has = STK.models(), N = -1, S = 1;
  const L = [['well', 0, 326, N], ['fence', 0, 356, N], ['fence', 2, 383, N], ['shrine', 0, 322, S], ['fence', 2, 352, S], ['fence', 0, 380, S], ['signpost', 0, 597, N], ['crates', 0, 636, S], ['crates', 2, 716, N], ['stakes', 0, 748, N], ['stakes', 2, 778, N], ['stakes', 2, 742, S], ['stakes', 0, 790, S], ['cart', 0, 812, N], ['wheel', 0, 817, S], ['wheel', 2, 612, S]];
  for (let s = 0; s < 2; s++) { L.forEach(function (q) { if (!has[q[0]]) return; const p = tw(o, s, q[2], 0), up = (q[3] === N) !== !!s; put(q[0], q[1] + s, p[0], up ? LY - 82 : LY + 96); });
    for (let y = 58; y < o.H - 40; y += 7 + R() * 9) { if (Math.abs(y - LY) < 96) continue; const e = R() < 0.5 ? -1 : 1, q = tw(o, s, brookX(y) + e * (BRW + 3 + R() * 5), y), k = at(q[0], q[1]); if (k !== TE.SAND && k !== TE.LAWN && k !== TE.WOOD) continue; const h = R(); put(h < 0.3 ? 'cattails' : h < 0.55 ? 'reeds' : h < 0.75 ? 'fern' : 'rock', R() * 4 | 0, q[0], q[1] + 2); }
    [[84, 3], [424, 3]].forEach(function (c) { const y = c[0]; for (let i = 0; i < c[1]; i++) { const q = tw(o, s, brookX(y) - 8 + i * 8, y + i * 2), x = Math.round(q[0]), Y = Math.round(q[1]), g = o.g; g.fillStyle = '#1d4c9a'; g.fillRect(x - 3, Y + 1, 7, 4); g.fillStyle = '#565c69'; g.fillRect(x - 3, Y, 6, 4); g.fillStyle = '#8a8f96'; g.fillRect(x - 3, Y - 1, 6, 4); g.fillStyle = '#c4c6c2'; g.fillRect(x - 2, Y - 1, 4, 1); } }); }
}
// Reeds and cattails along the river's banks, and stones and lotus in it, where nothing else is.
function landBanks(o, n) {
  const M = o.M, rift = !!M.river, W = o.W, H = o.H, R = o.R, at = o.at, water = function (q) { return q === TE.DEEP || q === TE.SHAL; };
  for (let i = 0, k = 0; i < n && k < n * 14; k++) { let x, y; const s = R() < 0.5 ? -1 : 1, off = (rift ? M.riverW / 4 : M.deep.w / 2) - 1 + R() * 3; if (rift) { const u = R() * W * 2, d = 12 * Math.sin(u / 140) + s * off * Math.SQRT2; x = (u + d) / 2; y = (u - d) / 2; } else { x = M.RX / 2 + s * off; y = R() * H; }
    if (x < 6 || y < 20 || x > W - 6 || y > H - 6 || laneNear(M, x * 2, y * 2) < (rift ? M.laneW / 2 : 156) + 60 || o.near(o.boss, x, y, 84) || o.near(M.solid, x, y, 20)) continue; const a = at(x - 9, y), b = at(x + 9, y); if (!(water(a) || water(b)) || (water(a) && water(b))) continue; if (fordAt(M, x * 2, y * 2 + 40) || fordAt(M, x * 2, y * 2 - 40)) continue;
    const m = 1 + (R() * 3 | 0); for (let j = 0; j < m; j++) o.put(R() < 0.55 ? 'cattails' : 'reeds', R() * 4 | 0, x + (R() - 0.5) * 9, y + j * 5 + R() * 3); i++; }
  for (let i = 0, k = 0; i < n * 0.7 && k < n * 14; k++) { let x, y; const off = (R() * 2 - 1) * ((rift ? M.riverW / 4 : M.deep.w / 2) - 11); if (rift) { const u = R() * W * 2, d = 12 * Math.sin(u / 140) + off * Math.SQRT2; x = (u + d) / 2; y = (u - d) / 2; } else { x = M.RX / 2 + off; y = R() * H; }
    if (at(x, y) !== TE.DEEP || at(x - 9, y) !== TE.DEEP || at(x + 9, y) !== TE.DEEP || laneNear(M, x * 2, y * 2) < (rift ? M.laneW / 2 : 156) + 70 || o.near(o.boss, x, y, 90) || (rift && Math.abs(off) < 14)) continue; o.put(rift || R() < 0.6 ? 'lotus' : 'rocks', R() * 4 | 0, x, y); i++; }
}
// The Rift: thickets on the walls (js/maps.js buildWalls), each tree only where the whole of it stands on blocked cells (a
// few art pixels of leaves may hang over), so where the forest is drawn is where nobody can walk. Where a tall tree would
// hang over open ground a smaller one stands, or a bush. Undergrowth lines the open edges; ferns, stumps and old stones
// lie along the paths.
function* landRift(o) {
  const M = o.M, W = o.W, H = o.H, R = o.R, ri = o.ri, at = o.at, put = o.put, C = M.walls.C / 2, Q = M.walls, op = function (cx, cy) { return cx >= 0 && cy >= 0 && cx < Q.cols && cy < Q.rows && !Q.g[cy * Q.cols + cx]; }, taken = {};
  const solid = function (x0, y0, x1, y1) { const b = function (x, y) { return blockedAt(M, x * 2, y * 2); }; return b(x0 + 4, y0 + 4) && b(x1 - 4, y0 + 4) && b(x0 + 4, y1 - 1) && b(x1 - 4, y1 - 1) && b((x0 + x1) / 2, y1 - 1); };
  for (let y = 4, n = 0; y < H + 20; y += 11) { if (++n % 12 === 0) yield; for (let x = ri(13) - 13; x < W + 12; x += 11 + ri(5)) {
    const jx = x + ri(9) - 4, jy = y + ri(7) - 3, q = R(); if (!blockedAt(M, jx * 2, jy * 2) || o.near(M.bases, jx, jy, M.baseR / 2 + 24)) continue;
    const big = solid(jx - 16, jy - 26, jx + 16, jy + 14); if (big || solid(jx - 13, jy - 20, jx + 13, jy + 8)) { const Y = jy + (big ? 14 : 8), kx = Math.round(jx / 15), ky = Math.round(Y / 10.7), key = kx + ',' + ky; if (taken[key]) continue; taken[key] = 1; const wide = o.tree(jx, Y, big && q > 0.1 ? (solid(jx - 20, jy - 36, jx + 20, jy + 15) ? 2 : 1) : 0); if (wide) for (let k = -1; k < 2; k++) for (let j = 0; j < 3; j++) taken[kx + k + ',' + (ky + j)] = 1; } // (nobody beside it or just in front, so its trunk and its size show)
    else if (solid(jx - 7, jy - 10, jx + 7, jy + 4)) put('bush', ri(5), jx, jy + 4); } }
  for (let cy = 0; cy < Q.rows; cy++) for (let cx = 0; cx < Q.cols; cx++) { if (op(cx, cy)) continue; const x = cx * C, y = cy * C, sides = [[op(cx, cy + 1), 9], [op(cx - 1, cy), 11], [op(cx + 1, cy), 11], [op(cx, cy - 1), 15]];
    // the wood's edge comes and goes (v160: it ran along the cells' sides, so a thicket was a clipped hedge): set back here,
    // spilling out over the grass there in low growth you walk through, rounded where two sides meet
    for (let k = 0; k < 4; k++) { if (!sides[k][0]) continue; const flat = k === 0 || k === 3, c0 = sides[flat ? 1 : 3][0], c1 = sides[flat ? 2 : 0][0]; for (let u = 2 + R() * 6; u < C - 1; u += sides[k][1] + R() * 5) { const v = GRD.noise((x + (flat ? u : 0)) / 17, (y + (flat ? 0 : u)) / 17, 161 + k), rnd = Math.max(0, c0 ? 9 - u : 0, c1 ? 9 - (C - u) : 0), j = R() * 2 + Math.max(0, v - 0.45) * 16 + rnd * 0.7;
      const X = flat ? x + u : k === 1 ? x + 5 + j : x + C - 5 - j, Y = k === 0 ? y + C - 3 - j : k === 3 ? y + 5 + j : y + u; if (o.near(M.bases, X, Y, M.baseR / 2 + 24)) continue; put(R() < 0.26 ? 'fern' : 'bush', ri(5), X, Y);
      if (v < 0.4 && R() < 0.75) { const e = 5 + (0.4 - v) * 26 + R() * 4, X2 = k === 1 ? x - e : k === 2 ? x + C + e : X, Y2 = k === 0 ? y + C + e * 0.8 : k === 3 ? y - e * 0.6 : Y, q = at(X2, Y2), h = R(); if (q === TE.LAWN || q === TE.WOOD || q === TE.LEAF) put(h < 0.5 ? 'fern' : h < 0.86 ? 'bush' : h < 0.95 ? 'mushrooms' : 'rock', ri(5), X2, Y2); } } } }
  yield; riftPaint(o); yield;
  const free = function (x, y) { const q = at(x, y); return (q === TE.LAWN || q === TE.WOOD) && !blockedAt(M, x * 2, y * 2) && laneNear(M, x * 2, y * 2) > M.laneW / 2 + 16 && riverDist(M, x * 2, y * 2) > M.riverW / 2 + 40 && !o.near(M.camps, x, y, 62) && !o.near(M.bases, x, y, M.baseR / 2 + 40) && !o.near(M.solid, x, y, 24) && at(x, y + 12) !== TE.TALL && at(x, y - 12) !== TE.TALL && at(x - 16, y) !== TE.TALL && at(x + 16, y) !== TE.TALL && at(x - 8, y) !== TE.DIRT && at(x + 8, y) !== TE.DIRT && !placeNear(x, y, 52); };
  for (let i = 0; i < 620; i++) { const x = ri(W), y = ri(H); if (!free(x, y)) continue; const q = R(), edge = laneNear(M, x * 2, y * 2) < M.laneW / 2 + 60; put(edge ? (q < 0.4 ? 'bush' : q < 0.6 ? 'fern' : q < 0.75 ? 'rock' : q < 0.88 ? 'block' : 'pillar') : q < 0.4 ? 'fern' : q < 0.6 ? 'bush' : q < 0.74 ? 'rock' : q < 0.83 ? 'mushrooms' : q < 0.92 ? 'stump' : 'log', ri(5), x, y);
    if (q >= 0.4 && q < 0.6 && !edge) for (let k = 0, n = 1 + ri(3); k < n; k++) { const X = x + (k & 1 ? -1 : 1) * (10 + ri(7)), Y = y + ri(13) - 6; if (free(X, Y)) put(k === 2 ? 'fern' : 'bush', ri(5), X, Y); } } // (v165: a clump, not one ball by itself)
  yield; riftSide(o); yield; landBanks(o, 64); // js/wayside.js
}
if (typeof module !== 'undefined') module.exports = { GRD: GRD, TE: TE, gHash: gHash, mapTer: mapTer };
