'use strict';
// Sprite stacking (v123): the map's trees, bushes and rocks as small voxel models, built here in code, cut into
// horizontal slices one art pixel thick and drawn bottom to top, each a pixel higher than the last. Seen from the
// game's fixed three-quarter view they read as solid things with a top, sides and a shadow, in the colours of the ground
// they stand on (js/ground.js). v134: no navy outline any more: each is edged with a dark shade of its own colour.
//
// A model is a box of voxels w wide, d deep (the ground is already foreshortened: a round canopy is an ellipse about
// 0.7 as deep as it is wide) and h tall, each voxel a material. Each visible voxel is lit once, when the model is built:
// by how its surface faces the sun (top left, the art's light), by whether the model itself shades it from the sun,
// and by how enclosed it is; the light picks a colour along its material's ramp, so there are no blends, only the
// ramp's few colours. The slices are laid side by side on one canvas.
//
// Drawn, a model leans: each slice is moved sideways a little by its height, by a lean (the camera's parallax: tall
// things lean away from the middle of the view, as seen from a point above it, so the map moves in depth as the camera
// pans) and a sway (the wind, a hit). The slices for one bend are put together once, with the outline round them, and
// kept (STK.cache): a prop then costs one drawImage a frame. Bends are whole pixels at the top.
const STK = (function () {
  // Material ramps, darkest first: shadows lean blue, lights lean yellow. Four leaf greens (a sunny one, the meadow's own,
  // a deeper one, a bluer one), a conifer's, the trunk, a brown and a blue-grey stone with their moss, and the bushes' flowers.
  const RAMPS = {
    lime: ['#24453a', '#2f5a3c', '#43743c', '#5f9138', '#86b03c', '#a8c846', '#c8dc5c', '#e6ee8a'],
    green: ['#1f4038', '#28553f', '#357046', '#468a49', '#5fa64c', '#80c055', '#a6d566', '#d0e98a'],
    teal: ['#1a3a3a', '#214d42', '#2a644a', '#387e52', '#4e9a59', '#6cb463', '#92cc74', '#bfe294'],
    sea: ['#193640', '#1f474b', '#285e55', '#35785f', '#4a9469', '#68ae76', '#8ec88a', '#bae0a8'],
    pine: ['#183434', '#1e443c', '#265844', '#316f4a', '#43874f', '#5ea057', '#82ba62', '#b0d67e'],
    trunk: ['#2c2330', '#46322c', '#61452f', '#805c38', '#a07846', '#c09a5c', '#dcbc7c'],
    rock: ['#33303a', '#4a423c', '#63584f', '#7c6f62', '#968776', '#afa08b', '#c9bba3'],
    slab: ['#232c44', '#333f57', '#46546c', '#596982', '#6d7e96', '#8495aa', '#a4b3c1'], // the dais: the paving's own greys, so it doesn't outshine who stands by it
    stone: ['#26304a', '#3d4a62', '#56657c', '#738397', '#95a5b4', '#bccad2', '#e3ecec'],
    moss: ['#24533f', '#2f6c47', '#40874f', '#62a552', '#8cc65f', '#b9dc6a'],
    pink: ['#5a3050', '#a04870', '#e07898', '#ffb0c8'],
    blue: ['#384070', '#4870c0', '#78b0f0', '#c0e4ff'],
    gold: ['#6a4a20', '#c08a20', '#f0c840', '#fff0a0'],
    berry: ['#4a2030', '#902838', '#d84850', '#ff9a90']
  };
  const MAT = []; const MID = {}; Object.keys(RAMPS).forEach(function (k) { MID[k] = MAT.length + 1; MAT.push(RAMPS[k]); });
  const L = (function () { const x = -0.5, y = -0.42, z = 0.76, n = Math.hypot(x, y, z); return [x / n, y / n, z / n]; })(); // the sun: up, left and behind
  // value noise, so the leaves clump and the stones are uneven, the same on every device
  function hash(x, y, z, s) { let h = (x * 374761393 + y * 668265263 + z * 2147483647 + s * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
  function noise(x, y, z, s) {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
    let r = 0; for (let k = 0; k < 8; k++) { const a = k & 1, b = (k >> 1) & 1, c = k >> 2; r += hash(xi + a, yi + b, zi + c, s) * (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w); }
    return r;
  }
  function rng(seed) { let s = (seed * 9301 + 49297) % 233280 || 1; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  // A voxel box and the shapes it is built from. Each shape writes its material where it covers, with an optional
  // bumpiness (amp, in voxels, at the noise's scale sc) on its surface.
  function Box(w, d, h) { this.w = w; this.d = d; this.h = h; this.v = new Uint8Array(w * d * h); this.tone = new Int8Array(w * d * h); }
  Box.prototype.at = function (x, y, z) { return x < 0 || y < 0 || z < 0 || x >= this.w || y >= this.d || z >= this.h ? 0 : this.v[(z * this.d + y) * this.w + x]; };
  Box.prototype.set = function (x, y, z, m, t) { if (x < 0 || y < 0 || z < 0 || x >= this.w || y >= this.d || z >= this.h) return; const i = (z * this.d + y) * this.w + x; this.v[i] = m; this.tone[i] = t || 0; };
  Box.prototype.ell = function (cx, cy, cz, rx, ry, rz, m, amp, sc, seed, keep) {
    const x0 = Math.floor(cx - rx - amp - 1), x1 = Math.ceil(cx + rx + amp + 1), y0 = Math.floor(cy - ry - amp - 1), y1 = Math.ceil(cy + ry + amp + 1), z0 = Math.floor(cz - rz - amp - 1), z1 = Math.ceil(cz + rz + amp + 1), mb = (amp || 0) / Math.max(rx, rz);
    for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, dz = (z + 0.5 - cz) / rz, r = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (r > 1 + mb) continue; const bump = amp && r > 1 - mb ? (noise(x / sc, y / sc, z / sc, seed) - 0.5) * 2 * amp / Math.max(rx, rz) : 0; // (only near the surface can a bump decide it)
      if (r <= 1 + bump && !(keep && this.at(x, y, z))) this.set(x, y, z, m);
    }
  };
  // a cylinder from z0 to z1 whose radius goes from r0 to r1 (a trunk, a cone)
  Box.prototype.cyl = function (cx, cy, z0, z1, r0, r1, m, sq, lean) {
    for (let z = z0; z < z1; z++) { const k = (z - z0) / Math.max(1, z1 - z0 - 1), r = r0 + (r1 - r0) * k, ox = (lean || 0) * k;
      for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) for (let x = Math.floor(cx + ox - r - 1); x <= cx + ox + r + 1; x++) { const dx = (x + 0.5 - cx - ox) / r, dy = (y + 0.5 - cy) / (r * (sq || 1)); if (dx * dx + dy * dy <= 1) this.set(x, y, z, m); } }
  };
  // Leaves: the crown is seen as (x, y - z), so a pattern in those two is a pattern on the screen. It is a jittered grid of
  // little scallops, cw by ch pixels, each a cluster of leaves with a lit top, a shaded foot and a dark gap under it where the
  // next one starts. Returns how many tones to move a pixel along its ramp.
  function leaves(u, v, seed, cw, ch) {
    const gx = Math.floor(u / cw), gy = Math.floor(v / ch); let best = 1e9, bx = 0, by = 0, bh = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const X = gx + i, Y = gy + j, px = (X + 0.5 + (Y & 1) * 0.5 + (hash(X, Y, 1, seed) - 0.5) * 0.7) * cw, py = (Y + 0.5 + (hash(X, Y, 2, seed) - 0.5) * 0.6) * ch, dx = (u + 0.5 - px) / cw, dy = (v + 0.5 - py) / ch, d = dx * dx + dy * dy + dy * 0.35; if (d < best) { best = d; bx = dx; by = dy; bh = hash(X, Y, 3, seed); } }
    const e = Math.sqrt(bx * bx + by * by); let n = bh < 0.22 ? -0.6 : bh > 0.8 ? 0.7 : 0; if (by > 0.22 && e > 0.42) n -= 1.7; else if (by > 0.12) n -= 0.7; else if (by < -0.18 && bx < 0.3) n += 1.1; else if (by < 0) n += 0.4; return n;
  }
  // Light each voxel and paint the slices. A voxel's normal is where the box is emptiest around it (the occupancy's
  // gradient over a 5-voxel neighbourhood); its light, how that faces the sun, less where a walk towards the sun meets
  // the model (its own shade) and where it is closed in; a voxel's tone (set by a shape) moves it along the ramp.
  function bake(B, opt) {
    opt = opt || {}; const w = B.w, d = B.d, h = B.h, lift = opt.lift || 0, shadeK = opt.shade === undefined ? 0.45 : opt.shade, dith = opt.dith === undefined ? 0.05 : opt.dith, leaf = opt.leaf || 0, seed = opt.seed || 1;
    const C = document.createElement('canvas'); C.width = w * h; C.height = d; const g = C.getContext('2d'), img = g.createImageData(w * h, d), px = img.data;
    const rgb = MAT.map(function (r) { return r.map(function (c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }); });
    let top = 0, minX = w, maxX = 0;
    const N = w * d * h, V = new Float32Array(N).fill(-9), base = opt.base === undefined ? 0.16 : opt.base, I = function (x, y, z) { return (z * d + y) * w + x; };
    // the box again with an empty border two voxels wide, so its neighbours are read with no bounds to check (v134: half the
    // time); NB the 26 round a voxel, NW all 124 within two of it, with which way each pushes the surface's slope
    const pw = w + 4, pd = d + 4, Q = new Uint8Array(pw * pd * (h + 4)), J = function (x, y, z) { return ((z + 2) * pd + y + 2) * pw + x + 2; }, NB = [], NO = [], NX = [], NY = [], NZ = [], NC = [], NI = [];
    for (let z = 0; z < h; z++) for (let y = 0; y < d; y++) { const i = I(0, y, z); Q.set(B.v.subarray(i, i + w), J(0, y, z)); }
    for (let k = -2; k <= 2; k++) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { if (!i && !j && !k) continue; const q = 1 / (i * i + j * j + k * k), o = (k * pd + j) * pw + i, c = Math.abs(i) < 2 && Math.abs(j) < 2 && Math.abs(k) < 2; NO.push(o); NX.push(i * q); NY.push(j * q); NZ.push(k * q); NC.push(c ? 1 : 0); if (c) { NB.push(o); NI.push((k * d + j) * w + i); } }
    const SX = [], SY = [], SZ = []; for (let s = 2; s < 16; s++) { SX.push(Math.round(-L[0] * s)); SY.push(Math.round(-L[1] * s)); SZ.push(Math.round(L[2] * s)); } // the way to the sun
    // first the light at each voxel on the surface (-9: empty or inside)
    for (let z = 0; z < h; z++) for (let y = 0; y < d; y++) for (let x = 0, c = J(0, y, z); x < w; x++, c++) {
      if (!Q[c]) continue;
      top = Math.max(top, z); minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      // inside: closed in all round. (The eye looks along y and z at once, so a voxel whose six faces touch others is
      // still seen where the one in front and above it is empty; a lean shifts that a pixel sideways too.)
      let open = 0; for (let k = 0; k < 26; k++) if (!Q[c + NB[k]]) { open = 1; break; }
      if (!open) continue;
      let gx = 0, gy = 0, gz = 0, occ = 0;
      for (let k = 0; k < 124; k++) if (Q[c + NO[k]]) { gx -= NX[k]; gy -= NY[k]; gz -= NZ[k]; occ += NC[k]; }
      const n = Math.hypot(gx, gy, gz) || 1, nx = gx / n, ny = gy / n, nz = gz / n;
      // wrapped light, so a side the sun only grazes is a middle tone, not black (as the art paints a crown's front)
      let lit = (nx * L[0] + ny * L[1] + nz * L[2] + 0.5) / 1.5; lit = lit < 0 ? 0 : lit;
      let sh = 0; for (let s = 0; s < 14; s++) { const X = x + SX[s], Y = y + SY[s], Z = z + SZ[s]; if (X >= w || Y >= d || Z >= h) break; if (B.v[I(X, Y, Z)]) { sh = 1; break; } }
      if (sh) lit *= 1 - shadeK;
      V[I(x, y, z)] = base + (1 - base) * lit - 0.01 * occ + lift * (z / h - 0.5);
    }
    // then each smoothed with its neighbours on the surface of the same material, a few times over, so the slices'
    // rounding does not show as rings or stripes; a faint unevenness; and its colour along the ramp
    for (let pass = 0, P = opt.smooth || 1; pass < P; pass++) {
      const U = V.slice();
      for (let z = 0; z < h; z++) for (let y = 0; y < d; y++) for (let x = 0, c = J(0, y, z); x < w; x++, c++) {
        const i0 = I(x, y, z), v0 = U[i0]; if (v0 === -9) continue; const m = Q[c];
        let sum = v0 * 2, wt = 2; for (let k = 0; k < 26; k++) { if (Q[c + NB[k]] !== m) continue; const q = U[i0 + NI[k]]; if (q === -9) continue; sum += q; wt++; }
        V[i0] = sum / wt;
      }
    }
    for (let z = 0; z < h; z++) for (let y = 0; y < d; y++) for (let x = 0; x < w; x++) {
      const m = B.at(x, y, z); if (!m) continue; const o = (y * w * h + z * w + x) * 4, ramp = rgb[m - 1], n0 = ramp.length - 1, v0 = V[I(x, y, z)];
      if (v0 === -9) { const c = ramp[Math.max(1, Math.round(n0 * 0.35))]; px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2]; px[o + 3] = 255; continue; } // inside: seen only through a gap a lean opens
      const v = v0 + (noise(x / 3.5, y / 3.5, z / 3.5, seed) - 0.5) * 2 * dith + (leaf ? (noise(x / 1.6, y / 1.6, z / 1.6, seed + 3) - 0.5) * 2 * leaf : 0);
      let idx = Math.round(1 + v * (n0 - 1) + (opt.tuft && m === opt.tuft[0] ? leaves(x, y - z, seed, opt.tuft[1], opt.tuft[2]) : 0)) + B.tone[I(x, y, z)]; idx = idx < 1 ? 1 : idx > n0 ? n0 : idx;
      const c = ramp[idx]; px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2]; px[o + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    // its shadow on the ground: each voxel carried along the sun to the ground, kept as a mask the size of the footprint
    const sx0 = Math.floor(Math.min(0, -L[0] / L[2] * h * 0.5)) - 2, sw = w + Math.ceil(Math.abs(L[0] / L[2]) * h * 0.5) + 4, sy0 = -2, sd = d + Math.ceil(Math.abs(L[1] / L[2]) * h * 0.5) + 4;
    const SH = document.createElement('canvas'); SH.width = sw; SH.height = sd; const sg = SH.getContext('2d'), si = sg.createImageData(sw, sd), sp = si.data;
    for (let z = 0; z < h; z++) for (let y = 0; y < d; y++) for (let x = 0; x < w; x++) { if (!B.at(x, y, z)) continue; const X = Math.round(x - L[0] / L[2] * z * 0.5) - sx0, Y = Math.round(y - L[1] / L[2] * z * 0.5) - sy0; if (X < 0 || Y < 0 || X >= sw || Y >= sd) continue; const o = (Y * sw + X) * 4; sp[o] = 20; sp[o + 1] = 26; sp[o + 2] = 48; sp[o + 3] = 255; }
    sg.putImageData(si, 0, 0);
    return { w: w, d: d, h: top + 1, sl: C, ax: opt.ax === undefined ? w / 2 : opt.ax, ay: opt.ay === undefined ? d / 2 : opt.ay, sh: SH, sx0: sx0, sy0: sy0, id: 0, wide: maxX - minX + 1, sway: opt.sway === undefined ? 1 : opt.sway, leaf: opt.leaf ? opt.col : null };
  }
  // ----- the models -----
  // A broadleaf tree: a trunk with roots and two limbs, under a crown of leafy clumps, each clump's top a tone lighter.
  function oak(seed, ramp, size) {
    const R = rng(seed), s = size || 1, W = Math.round(34 * s), D = Math.round(26 * s), H = Math.round(40 * s), B = new Box(W, D, H), cx = W / 2, cy = D / 2, tr = MID.trunk, lf = MID[ramp];
    const th = Math.round((9 + R() * 3) * s), lean = (R() - 0.5) * 2;
    B.cyl(cx, cy, 0, th + 6, 2.6 * s, 1.7 * s, tr, 0.8, lean);
    for (let i = 0; i < 4; i++) { const a = i * 1.57 + R() * 0.6; B.cyl(cx + Math.cos(a) * 2 * s, cy + Math.sin(a) * 1.5 * s, 0, 2, 1.6 * s, 0.6, tr); } // roots
    // the crown: a core, then leafy clumps round its surface (more on top), each a bump the light picks out
    const RX = 11.5 * s, RZ = 7.5 * s, CZ = th + RZ * 1.15;
    B.ell(cx, cy, CZ, RX * 0.92, RX * 0.66, RZ * 0.92, lf, 1.1, 2.2, seed);
    const n = Math.round(17 * s * s);
    for (let i = 0; i < n; i++) { const a = R() * 6.283, e = Math.asin(R() * 1.6 - 0.6), r = (3.3 + R() * 1.6) * s;
      B.ell(cx + Math.cos(a) * Math.cos(e) * RX * 0.85, cy + Math.sin(a) * Math.cos(e) * RX * 0.6, CZ + Math.sin(e) * RZ * 0.85, r, r * 0.8, r * 0.85, lf, 1.2, 1.7, seed + i); }
    for (let i = 0; i < B.v.length; i++) if (B.v[i] === tr) B.tone[i] = 1; // the trunk a tone up: the art's warm bark, though the crown shades it
    return bake(B, { lift: 0.26, seed: seed, shade: 0.42, sway: 1, ax: cx, ay: cy, base: 0.27, smooth: 1, dith: 0.03, leaf: 0.05, col: RAMPS[ramp][5], tuft: [lf, 5.2, 4.2] });
  }
  // a conifer: three or four cones, each narrower, on a short trunk
  function pine(seed, size) {
    const R = rng(seed), s = size || 1, W = Math.round(26 * s), D = Math.round(20 * s), H = Math.round(50 * s), B = new Box(W, D, H), cx = W / 2, cy = D / 2;
    B.cyl(cx, cy, 0, 10 * s, 2 * s, 1.5 * s, MID.trunk, 0.8);
    // tiers that flare to a ragged rim, dark underneath, each standing out over the narrower foot of the next
    let z = 6 * s, r = 11.8 * s;
    for (let i = 0; i < 4; i++) { const hh = (13.5 - i * 1.7) * s, ph = R() * 6.28;
      for (let k = 0; k < hh; k++) { const f = k / hh; for (let y = 0; y < D; y++) for (let x = 0; x < W; x++) { const dx = x + 0.5 - cx, dy = (y + 0.5 - cy) / 0.74, a = Math.atan2(dy, dx), rr = r * (1 - f * 0.93) * (1 + 0.13 * Math.sin(a * 8 + ph) * (1 - f)) + 0.5; if (dx * dx + dy * dy <= rr * rr) B.set(x, y, Math.round(z + k), MID.pine, k < 1.2 ? -2 : k < 2.4 ? -1 : 0); } }
      z += hh * 0.7; r *= 0.76; }
    return bake(B, { lift: 0.3, seed: seed, shade: 0.3, sway: 1.2, ax: cx, ay: cy, base: 0.26, smooth: 1, dith: 0.03, leaf: 0.04, col: RAMPS.pine[5], tuft: [MID.pine, 3.6, 4.4] });
  }
  // a bush, low and round, with flowers or berries on it
  function bush(seed, ramp, dots) {
    const R = rng(seed), W = 18, D = 14, H = 12, B = new Box(W, D, H), cx = W / 2, cy = D / 2;
    B.ell(cx, cy, 2, 7.5, 5.6, 7, MID[ramp], 1.9, 1.7, seed); for (let i = 0; i < 2; i++) B.ell(cx + (R() - 0.5) * 6, cy + (R() - 0.5) * 3, 3, 4.5, 3.4, 5, MID[ramp], 1.2, 2, seed + i + 1);
    if (dots) for (let i = 0; i < 7; i++) { const a = R() * 6.283, r = R() * 5, x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r * 0.75); let z = H - 1; while (z > 0 && !B.at(x, y, z)) z--; if (z > 2 && B.at(x, y, z) !== MID[dots]) { B.set(x, y, z + 1, MID[dots], 1); if (R() < 0.5) B.set(x + 1, y, z + 1, MID[dots], 0); } }
    return bake(B, { lift: 0.3, seed: seed, shade: 0.3, sway: 0.5, ax: cx, ay: cy, base: 0.3, smooth: 1, leaf: 0.04, col: RAMPS[ramp][5], tuft: [MID[ramp], 4.4, 3.6] });
  }
  // a stone: a lumpy ellipsoid, sunk a little into the ground, moss on its top
  function rock(seed, big, ramp) {
    const R = rng(seed), W = big ? 30 : 16, D = big ? 22 : 12, H = big ? 18 : 10, B = new Box(W, D, H), cx = W / 2, cy = D / 2, m = MID[ramp || 'stone'];
    const n = big ? 3 : 1 + (R() < 0.5 ? 1 : 0);
    for (let i = 0; i < n; i++) { const rx = (big ? 10 : 6) * (i ? 0.7 : 1) + R() * 2, ox = i ? (R() - 0.5) * W * 0.5 : 0, oy = i ? (R() - 0.3) * D * 0.4 : 0; B.ell(cx + ox, cy + oy, 0, rx, rx * 0.72, rx * (0.85 + R() * 0.3), m, big ? 2.2 : 1.4, big ? 3 : 2, seed + i); }
    for (let z = 2; z < H; z++) for (let y = 0; y < D; y++) for (let x = 0; x < W; x++) if (B.at(x, y, z) && !B.at(x, y, z + 1) && noise(x / 3, y / 3, 0, seed + 7) > 0.56) B.set(x, y, z, MID.moss, 0);
    return bake(B, { lift: 0.15, seed: seed, shade: 0.35, sway: 0, ax: cx, ay: cy, base: 0.24, smooth: 2 });
  }
  // a round dais of cut slabs in two steps, for an inhibitor and a fallen nexus; broken: slabs sunk, chipped and gone
  function dais(seed, broken) {
    const W = 56, D = 42, B = new Box(W, D, 8), cx = W / 2, cy = D / 2;
    [[27, 0, 3, 14], [19.5, 3, 6, 10]].forEach(function (q, st) { for (let y = 0; y < D; y++) for (let x = 0; x < W; x++) { const dx = x + 0.5 - cx, dy = (y + 0.5 - cy) / 0.74, r = Math.hypot(dx, dy); if (r > q[0]) continue;
      const a = (Math.atan2(dy, dx) / 6.2832 + 1) * q[3], n = Math.floor(a), f = a - n, joint = r > 7 && Math.min(f, 1 - f) * 6.2832 * r / q[3] < 0.55, h = hash(n, st, 1, seed), gone = broken && h < 0.3 && r > 6, top = q[2] - (gone ? 2 : broken && h > 0.8 ? 1 : 0);
      for (let z = q[1]; z < top; z++) B.set(x, y, z, MID.slab, joint ? -2 : z === top - 1 && r > q[0] - 1.6 ? 1 : gone ? -1 : h > 0.55 ? 1 : 0);
      if (hash(x >> 1, y >> 1, 4, seed) < (broken ? 0.16 : 0.05) && top > q[1]) B.set(x, y, top - 1, MID.moss, 0); } });
    return bake(B, { lift: 0.3, seed: seed, shade: 0.2, sway: 0, ax: cx, ay: cy, base: 0.2, smooth: 0, dith: 0.03 });
  }
  // ----- drawn props (v134) -----
  // A prop drawn as a picture (js/props.js) made into a model one voxel deep: a slice for each of its rows, the bottom one
  // first, so it leans, sways and casts a shadow as the trees do. flip: mirrored.
  function flat(k, q, flip, sway) {
    const h = q.r.length, w = q.r[0].length, C = document.createElement('canvas'); C.width = w * h; C.height = 1; const g = C.getContext('2d'), sx0 = -2, sw = w + Math.ceil(Math.abs(L[0] / L[2]) * h * 0.5) + 4, sy0 = -2, sd = Math.ceil(Math.abs(L[1] / L[2]) * h * 0.5) + 5;
    const SH = document.createElement('canvas'); SH.width = sw; SH.height = sd; const sg = SH.getContext('2d'); sg.fillStyle = '#141a30';
    for (let z = 0; z < h; z++) { const r = q.r[h - 1 - z]; for (let x = 0; x < w; x++) { const c = r.charAt(flip ? w - 1 - x : x); if (c === '.') continue; g.fillStyle = q.p[c]; g.fillRect(z * w + x, 0, 1, 1); sg.fillRect(Math.round(x - L[0] / L[2] * z * 0.5) - sx0, Math.round(-L[1] / L[2] * z * 0.5) - sy0, 1, 1); if (z < 3) sg.fillRect(x - sx0, 1 - sy0, 1, 1); } }
    return { w: w, d: 1, h: h, sl: C, ax: w / 2, ay: 0, sh: SH, sx0: sx0, sy0: sy0, id: 0, wide: w, sway: sway, leaf: null, flat: true, glow: k === 'lantern' ? '255,196,92' : k === 'rune' ? '110,226,240' : '' };
  }
  const SWAY = { fern: 0.7, cattails: 1.3, reeds: 1.1 }; // the drawn props that bend in the wind
  // ----- crystals -----
  // The towers' crystals: a six-sided prism with a point at each end, in the team's colours. Its faces are flat, so each
  // takes one light, worked out exactly rather than from the voxels round it: the sun on the face, and a glint where
  // the face mirrors the sun into the eye (the eye looks down from the front, at the same 45 degrees as the map's depth).
  // It turns about its upright axis; having six sides, a sixth of a turn brings it back, so 12 frames over 60 degrees
  // make a smooth turn. Built when first wanted, the 12 frames of one size and team at once.
  const CRYS = {
    0: ['#141c3c', '#1e2f6a', '#2a4aa0', '#3a6ad0', '#5a92ee', '#86bcff', '#bfe0ff', '#ffffff'],
    1: ['#2c0e18', '#5a1426', '#90202e', '#c8343a', '#ec5c48', '#ff8e72', '#ffc8b4', '#ffffff']
  };
  const CFR = 12, crys = {};
  function crystal(team, r, H, a, foot) { // foot: it grows out of the ground, so only its top end is a point
    const FS = 0.7, ri = r * Math.cos(Math.PI / 6), zb = foot ? 0 : Math.round(H * 0.3), zt = H - Math.round(H * (foot ? 0.42 : 0.3)), w = Math.ceil(r * 2) + 3, d = Math.ceil(r * 2 * FS) + 3, cx = w / 2, cy = d / 2;
    const ramp = CRYS[team].map(function (c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }), n0 = ramp.length - 1;
    const C = document.createElement('canvas'); C.width = w * H; C.height = d; const g = C.getContext('2d'), img = g.createImageData(w * H, d), px = img.data;
    const ca = Math.cos(a), sa = Math.sin(a), V = [0, Math.SQRT1_2, Math.SQRT1_2];
    for (let z = 0; z < H; z++) { const zc = z + 0.5, sc = zc < zb ? zc / zb : zc > zt ? (H - zc) / (H - zt) : 1;
      for (let y = 0; y < d; y++) for (let x = 0; x < w; x++) {
        const u = x + 0.5 - cx, v = (y + 0.5 - cy) / FS, U = u * ca + v * sa, W2 = -u * sa + v * ca; // the voxel in the crystal's own frame
        let best = -1e9, k0 = 0; for (let k = 0; k < 6; k++) { const th = k * Math.PI / 3 + Math.PI / 6, p = U * Math.cos(th) + W2 * Math.sin(th); if (p > best) { best = p; k0 = k; } }
        if (best > ri * sc) continue;
        // its face's normal: upright on the prism, tipped up or down on the points; turned back into the map's frame
        const th = k0 * Math.PI / 3 + Math.PI / 6, tz = zc < zb ? -ri / zb : zc > zt ? ri / (H - zt) : 0;
        let nu = Math.cos(th), nv = Math.sin(th), nz = tz; const nn = Math.hypot(nu, nv, nz); nu /= nn; nv /= nn; nz /= nn;
        const nx = nu * ca - nv * sa, ny = nu * sa + nv * ca, dl = nx * L[0] + ny * L[1] + nz * L[2];
        const rx = 2 * dl * nx - L[0], ry = 2 * dl * ny - L[1], rz = 2 * dl * nz - L[2], sp = Math.max(0, rx * V[0] + ry * V[1] + rz * V[2]);
        const lv = 0.17 + 0.64 * Math.max(0, (dl + 0.35) / 1.35) + 1.0 * Math.pow(sp, 4) + 0.14 * (zc / H - 0.5);
        let idx = Math.round(1 + lv * (n0 - 1)); idx = idx < 1 ? 1 : idx > n0 ? n0 : idx;
        const c = ramp[idx], o = (y * w * H + z * w + x) * 4; px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2]; px[o + 3] = 255;
      } }
    g.putImageData(img, 0, 0);
    return { w: w, d: d, h: H, sl: C, ax: cx, ay: cy, sh: null, sx0: 0, sy0: 0, id: nid++, k: 'crystal', wide: w, sway: 0 };
  }
  // the frames of one crystal: crystals(team, r, H)[frame]. A set is built a frame at a time, so warm can spread one
  // over idle moments (on a phone a set takes most of a tenth of a second); one still unbuilt when wanted is finished.
  function crysSet(team, r, H) { const key = team + ':' + r + ':' + H; return crys[key] || (crys[key] = { f: [], team: team, r: r, H: H }); }
  function crysStep(q) { q.f.push(crystal(q.team, q.r, q.H, q.f.length / CFR * Math.PI / 3)); }
  function crystals(team, r, H) { const q = crysSet(team, r, H); while (q.f.length < CFR) crysStep(q); return q.f; }
  function shard(team, r, H, i) { const k = 's' + team + ':' + r + ':' + H + ':' + i; return crys[k] || (crys[k] = crystal(team, r, H, i * Math.PI / 9, true)); } // one still, rooted crystal, turned one of three ways (v137)
  function crysFrame(team, r, H, i) { const q = crysSet(team, r, H); while (q.f.length <= i) crysStep(q); return q.f[i]; } // one frame, building only up to it (v128)
  // ----- the cache of stacked renders -----
  // The models are built in a fixed order (so each has the same id on every device), one at a time: all at once when a
  // map is first painted (models), or a few in each idle moment on the menu before that (warm), as on a phone the set
  // takes most of a second.
  const cache = new Map(); let built = null, jobs = null, nid = 1; // the cache: at most 2 MAXT + 1 images a model, about 450 in all
  function plan() {
    if (jobs) return; built = {}; jobs = []; const add = function (k, f) { jobs.push([k, f]); };
    ['lime', 'green', 'teal', 'sea'].forEach(function (r, i) { add('oak', function () { return oak(11 + i * 7, r, 1); }); add('oak', function () { return oak(53 + i * 5, r, 1.08); }); add('oakS', function () { return oak(91 + i * 3, r, 0.8); }); });
    [[5, 1], [9, 1.1], [17, 0.9]].forEach(function (q) { add('pine', function () { return pine(q[0], q[1]); }); });
    [[3, 'lime'], [4, 'green', 'pink'], [6, 'lime', 'gold'], [8, 'green'], [10, 'lime', 'berry']].forEach(function (q) { add('bush', function () { return bush(q[0], q[1], q[2]); }); });
    [[2], [3, 'rock'], [5], [7, 'rock']].forEach(function (q) { add('rock', function () { return rock(q[0], false, q[1]); }); });
    [[4], [12, 'rock']].forEach(function (q) { add('boulder', function () { return rock(q[0], true, q[1]); }); });
    add('dais', function () { return dais(21, false); }); add('dais', function () { return dais(22, true); });
    if (typeof PROPS !== 'undefined') Object.keys(PROPS).forEach(function (k) { PROPS[k].forEach(function (q) { add(k, function () { return flat(k, q, false, SWAY[k] || 0); }); if (k !== 'rune') add(k, function () { return flat(k, q, true, SWAY[k] || 0); }); }); });
  }
  function step() { const j = jobs.shift(), m = j[1](); m.id = nid++; m.k = j[0]; (built[j[0]] = built[j[0]] || []).push(m); }
  function models() { plan(); while (jobs.length) step(); return built; }
  function one() { plan(); if (!jobs.length) return false; step(); return true; } // build one model; false once all are (v128)
  // sets: crystals to build after the models, each [team, r, H]
  let cq = [], warming = false;
  function warm(sets) {
    plan(); if (sets) sets.forEach(function (q) { const c = crysSet(q[0], q[1], q[2]); if (c.f.length < CFR) cq.push(c); });
    const later = typeof requestIdleCallback === 'function' ? function (f) { requestIdleCallback(f, { timeout: 1000 }); } : function (f) { setTimeout(f, 40); };
    const left = function () { while (cq.length && cq[0].f.length >= CFR) cq.shift(); return jobs.length || cq.length; };
    const go = function () { const t0 = performance.now(); while (left() && performance.now() - t0 < 8) { if (jobs.length) step(); else crysStep(cq[0]); } if (left()) later(go); else warming = false; };
    if (!warming && left()) { warming = true; later(go); }
  }
  // The stacked image of m bent tx whole pixels sideways at its top, the lean (the camera's parallax) and the sway (the
  // wind, a hit) together: slice z moves by tx times (z / h) to the power 1.4, so the foot stays put, a trunk barely
  // moves and the crown moves most. One number a model, so a model has at most 2 MAXT + 1 images, whatever the wind and
  // the camera do, and the cache never churns. The image is no wider than it needs: the model, the bend and a pixel each side for the outline.
  const MAXT = 8;
  function render(m, tx) {
    const key = m.id * 100 + tx + MAXT;
    let c = cache.get(key); if (c) return c;
    const pad = 1 + Math.max(0, -tx), W = m.w + Math.abs(tx) + 2, Hh = m.d + m.h + 1; c = document.createElement('canvas'); c.width = W; c.height = Hh;
    const g = c.getContext('2d'), H = Math.max(1, m.h - 1);
    for (let z = 0; z < m.h; z++) g.drawImage(m.sl, z * m.w, 0, m.w, m.d, pad + Math.round(tx * Math.pow(z / H, 1.4)), m.h - z, m.w, m.d);
    // the outline: the silhouette grown a pixel each way, darkened, under the model: each part's edge a dark shade of its own
    const o = document.createElement('canvas'); o.width = W; o.height = Hh; const og = o.getContext('2d');
    og.drawImage(c, -1, 0); og.drawImage(c, 1, 0); og.drawImage(c, 0, -1); og.drawImage(c, 0, 1);
    if (m.flat) { o.width = W; og.drawImage(c, 0, 0); } // (a drawn prop has its own edges)
    else { og.globalCompositeOperation = 'source-atop'; og.fillStyle = 'rgba(14,26,44,.66)'; og.fillRect(0, 0, W, Hh); og.globalCompositeOperation = 'source-over'; og.drawImage(c, 0, 0); }
    o.ox = Math.floor(pad + m.ax); o.oy = Math.floor(m.h + m.ay); // where the model's foot is in the image: a whole pixel, or it is drawn off the grid
    cache.set(key, o);
    return o;
  }
  // Draw m with its foot at art pixel (X, Y) on g, whose units are k to an art pixel (2 on the map, where a unit is
  // half an art pixel), bent tx pixels at the top. Its shadow is drawn apart (shadow), under everyone.
  function draw(g, m, X, Y, tx, k) {
    const c = render(m, clampI(tx, MAXT)); k = k || 1;
    g.drawImage(c, (X - c.ox) * k, (Y - c.oy) * k, c.width * k, c.height * k);
    return c;
  }
  // Could any of m, its foot at (X, Y) of a W by H canvas, show there, however far it is bent? (v137)
  function inView(m, X, Y, W, H) { return X - m.ax < W + MAXT + 2 && X - m.ax + m.w > -MAXT - 3 && Y - m.h - m.ay < H + 1 && Y - m.ay + m.d > -3; }
  function shadow(g, m, X, Y, k) { k = k || 1; g.drawImage(m.sh, (X - Math.floor(m.ax) + m.sx0) * k, (Y - Math.floor(m.ay) + m.sy0) * k, m.sh.width * k, m.sh.height * k); }
  function clampI(v, n) { v = Math.round(v); return v < -n ? -n : v > n ? n : v; }
  return { models: models, one: one, warm: warm, crystals: crystals, crysFrame: crysFrame, shard: shard, CFR: CFR, draw: draw, inView: inView, shadow: shadow, render: render, cache: cache, RAMPS: RAMPS, MAXT: MAXT };
})();
if (typeof module !== 'undefined') module.exports = STK;
