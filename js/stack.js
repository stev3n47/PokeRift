'use strict';
// Sprite stacking (v123): the map's trees, bushes and rocks as small voxel models, built here in code, cut into
// horizontal slices one art pixel thick and drawn bottom to top, each a pixel higher than the last. Seen from the
// game's fixed three-quarter view they read as solid things with a top, sides and a shadow, in the palette and the dark
// outline of the village art they stand among (img/serene-village.png).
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
  const OUT = '#3a3a50';
  // Material ramps, darkest first, from the village sheet's own colours: its four tree greens (lime, green, teal, sea),
  // the trunk, its brown and grey stones with their moss, and the bushes' flowers.
  const RAMPS = {
    lime: ['#46465e', '#455c5b', '#4e6e61', '#568d61', '#7aae4a', '#9bc246', '#b8d040', '#d6e46a'],
    green: ['#46465e', '#45525c', '#4e6b6e', '#568d7d', '#4ea84e', '#5dc246', '#70d040', '#a6e070'],
    teal: ['#4c455c', '#4d5468', '#526a78', '#5b878e', '#5fa898', '#6bc2a3', '#7adbbe', '#b2f0da'],
    sea: ['#46405a', '#474e66', '#486478', '#4b8086', '#3fa886', '#46c296', '#50dbb2', '#9cf0d4'],
    pine: ['#3e3e58', '#3f5560', '#3f6a5c', '#448560', '#4fa25c', '#66bc5c', '#8ed468', '#bfe896'],
    trunk: ['#3a3a50', '#4f3a2c', '#6b4c2c', '#8a5e3a', '#a9764f', '#d09958', '#f2c27a'],
    rock: ['#3a3a50', '#4a3a3a', '#5e443d', '#7d6642', '#9e7c4c', '#a5944d', '#c2b468'],
    stone: ['#3a3a50', '#4c4048', '#5e4e50', '#7d6961', '#9e8277', '#a5907b', '#b5a07f', '#cbbd97'],
    moss: ['#3a3a50', '#3e5a3e', '#4f7a42', '#69ad59', '#8cc45a', '#b5cf62'],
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
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi, sm = function (t) { return t * t * (3 - 2 * t); }, u = sm(xf), v = sm(yf), w = sm(zf);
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
    const x0 = Math.floor(cx - rx - amp - 1), x1 = Math.ceil(cx + rx + amp + 1), y0 = Math.floor(cy - ry - amp - 1), y1 = Math.ceil(cy + ry + amp + 1), z0 = Math.floor(cz - rz - amp - 1), z1 = Math.ceil(cz + rz + amp + 1);
    for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, dz = (z + 0.5 - cz) / rz, r = Math.sqrt(dx * dx + dy * dy + dz * dz);
      const bump = amp ? (noise(x / sc, y / sc, z / sc, seed) - 0.5) * 2 * amp / Math.max(rx, rz) : 0;
      if (r <= 1 + bump && !(keep && this.at(x, y, z))) this.set(x, y, z, m);
    }
  };
  // a cylinder from z0 to z1 whose radius goes from r0 to r1 (a trunk, a cone)
  Box.prototype.cyl = function (cx, cy, z0, z1, r0, r1, m, sq, lean) {
    for (let z = z0; z < z1; z++) { const k = (z - z0) / Math.max(1, z1 - z0 - 1), r = r0 + (r1 - r0) * k, ox = (lean || 0) * k;
      for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) for (let x = Math.floor(cx + ox - r - 1); x <= cx + ox + r + 1; x++) { const dx = (x + 0.5 - cx - ox) / r, dy = (y + 0.5 - cy) / (r * (sq || 1)); if (dx * dx + dy * dy <= 1) this.set(x, y, z, m); } }
  };
  // Light each voxel and paint the slices. A voxel's normal is where the box is emptiest around it (the occupancy's
  // gradient over a 5-voxel neighbourhood); its light, how that faces the sun, less where a walk towards the sun meets
  // the model (its own shade) and where it is closed in; a voxel's tone (set by a shape) moves it along the ramp.
  function bake(B, opt) {
    opt = opt || {}; const w = B.w, d = B.d, h = B.h, lift = opt.lift || 0, shadeK = opt.shade === undefined ? 0.45 : opt.shade, dith = opt.dith === undefined ? 0.05 : opt.dith, leaf = opt.leaf || 0, seed = opt.seed || 1;
    const C = document.createElement('canvas'); C.width = w * h; C.height = d; const g = C.getContext('2d'), img = g.createImageData(w * h, d), px = img.data;
    const rgb = MAT.map(function (r) { return r.map(function (c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }); });
    let top = 0, minX = w, maxX = 0;
    const N = w * d * h, V = new Float32Array(N).fill(-9), base = opt.base === undefined ? 0.16 : opt.base, I = function (x, y, z) { return (z * d + y) * w + x; };
    // first the light at each voxel on the surface (-9: empty or inside)
    for (let z = 0; z < h; z++) for (let y = 0; y < d; y++) for (let x = 0; x < w; x++) {
      const m = B.at(x, y, z); if (!m) continue;
      top = Math.max(top, z); minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      // inside: closed in all round. (The eye looks along y and z at once, so a voxel whose six faces touch others is
      // still seen where the one in front and above it is empty; a lean shifts that a pixel sideways too.)
      let open = 0; for (let k = -1; k <= 1 && !open; k++) for (let j = -1; j <= 1 && !open; j++) for (let i = -1; i <= 1; i++) if (!B.at(x + i, y + j, z + k)) { open = 1; break; }
      if (!open) continue;
      let gx = 0, gy = 0, gz = 0, occ = 0;
      for (let k = -2; k <= 2; k++) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { if (!i && !j && !k) continue; if (B.at(x + i, y + j, z + k)) { const q = 1 / (i * i + j * j + k * k); gx -= i * q; gy -= j * q; gz -= k * q; if (Math.abs(i) < 2 && Math.abs(j) < 2 && Math.abs(k) < 2) occ++; } }
      const n = Math.hypot(gx, gy, gz) || 1, nx = gx / n, ny = gy / n, nz = gz / n;
      // wrapped light, so a side the sun only grazes is a middle tone, not black (as the art paints a crown's front)
      let lit = (nx * L[0] + ny * L[1] + nz * L[2] + 0.5) / 1.5; lit = lit < 0 ? 0 : lit;
      let sh = 0; for (let s = 2; s < 16; s++) if (B.at(Math.round(x + 0.5 - L[0] * s - 0.5), Math.round(y + 0.5 - L[1] * s - 0.5), Math.round(z + L[2] * s))) { sh = 1; break; }
      if (sh) lit *= 1 - shadeK;
      V[I(x, y, z)] = base + (1 - base) * lit - 0.01 * occ + lift * (z / h - 0.5);
    }
    // then each smoothed with its neighbours on the surface of the same material, a few times over, so the slices'
    // rounding does not show as rings or stripes; a faint unevenness; and its colour along the ramp
    for (let pass = 0, P = opt.smooth || 1; pass < P; pass++) {
      const U = V.slice();
      for (let z = 0; z < h; z++) for (let y = 0; y < d; y++) for (let x = 0; x < w; x++) {
        const i0 = I(x, y, z), v0 = U[i0]; if (v0 === -9) continue; const m = B.at(x, y, z);
        let sum = v0 * 2, wt = 2; for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { if (!i && !j && !k) continue; const X = x + i, Y = y + j, Z = z + k; if (B.at(X, Y, Z) !== m) continue; const q = U[I(X, Y, Z)]; if (q === -9) continue; sum += q; wt++; }
        V[i0] = sum / wt;
      }
    }
    for (let z = 0; z < h; z++) for (let y = 0; y < d; y++) for (let x = 0; x < w; x++) {
      const m = B.at(x, y, z); if (!m) continue; const o = (y * w * h + z * w + x) * 4, ramp = rgb[m - 1], n0 = ramp.length - 1, v0 = V[I(x, y, z)];
      if (v0 === -9) { const c = ramp[Math.max(1, Math.round(n0 * 0.35))]; px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2]; px[o + 3] = 255; continue; } // inside: seen only through a gap a lean opens
      const v = v0 + (noise(x / 3.5, y / 3.5, z / 3.5, seed) - 0.5) * 2 * dith + (leaf ? (noise(x / 1.6, y / 1.6, z / 1.6, seed + 3) - 0.5) * 2 * leaf : 0);
      let idx = Math.round(1 + v * (n0 - 1)) + B.tone[I(x, y, z)]; idx = idx < 1 ? 1 : idx > n0 ? n0 : idx;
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
    B.ell(cx, cy, CZ, RX * 0.92, RX * 0.66, RZ * 0.92, lf, 0.6, 3, seed);
    const n = Math.round(16 * s * s);
    for (let i = 0; i < n; i++) { const a = R() * 6.283, e = Math.asin(R() * 1.6 - 0.6), r = (3.3 + R() * 1.6) * s;
      B.ell(cx + Math.cos(a) * Math.cos(e) * RX * 0.85, cy + Math.sin(a) * Math.cos(e) * RX * 0.6, CZ + Math.sin(e) * RZ * 0.85, r, r * 0.8, r * 0.85, lf, 0.5, 2, seed + i); }
    for (let i = 0; i < B.v.length; i++) if (B.v[i] === tr) B.tone[i] = 1; // the trunk a tone up: the art's warm bark, though the crown shades it
    return bake(B, { lift: 0.26, seed: seed, shade: 0.3, sway: 1, ax: cx, ay: cy, base: 0.33, smooth: 2, dith: 0.035, leaf: 0.09, col: RAMPS[ramp][5] });
  }
  // a conifer: three or four cones, each narrower, on a short trunk
  function pine(seed, size) {
    const R = rng(seed), s = size || 1, W = Math.round(26 * s), D = Math.round(20 * s), H = Math.round(48 * s), B = new Box(W, D, H), cx = W / 2, cy = D / 2;
    B.cyl(cx, cy, 0, 10 * s, 2 * s, 1.5 * s, MID.trunk, 0.8);
    // tiers that droop at their rim, each over the next, so each rim shades the tier under it
    const tiers = 4; let z = 6 * s, r = 11.5 * s;
    for (let i = 0; i < tiers; i++) { const hh = (12 - i * 1.4) * s;
      for (let k = 0; k < hh; k++) { const f = k / hh, rr = r * (1 - f) * (k < 2 ? 1 : 0.92) + 0.7, wob = (noise(k / 2.5, i * 3, 0, seed) - 0.5) * 1.4; B.cyl(cx, cy, Math.round(z + k), Math.round(z + k) + 1, rr + wob, rr + wob, MID.pine, 0.74); }
      z += hh * 0.62; r *= 0.8; }
    if (z + 3 < H) B.cyl(cx, cy, Math.round(z), Math.round(z) + 3, 1.2, 0.6, MID.pine);
    return bake(B, { lift: 0.3, seed: seed, shade: 0.12, sway: 1.2, ax: cx, ay: cy, base: 0.28, smooth: 2, dith: 0.03, leaf: 0.06 });
  }
  // a bush, low and round, with flowers or berries on it
  function bush(seed, ramp, dots) {
    const R = rng(seed), W = 18, D = 14, H = 12, B = new Box(W, D, H), cx = W / 2, cy = D / 2;
    B.ell(cx, cy, 2, 7.5, 5.6, 7, MID[ramp], 1.6, 2.4, seed); for (let i = 0; i < 2; i++) B.ell(cx + (R() - 0.5) * 6, cy + (R() - 0.5) * 3, 3, 4.5, 3.4, 5, MID[ramp], 1.2, 2, seed + i + 1);
    if (dots) for (let i = 0; i < 7; i++) { const a = R() * 6.283, r = R() * 5, x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r * 0.75); let z = H - 1; while (z > 0 && !B.at(x, y, z)) z--; if (z > 2 && B.at(x, y, z) !== MID[dots]) { B.set(x, y, z + 1, MID[dots], 1); if (R() < 0.5) B.set(x + 1, y, z + 1, MID[dots], 0); } }
    return bake(B, { lift: 0.3, seed: seed, shade: 0.3, sway: 0.5, ax: cx, ay: cy, base: 0.36, smooth: 2, leaf: 0.08 });
  }
  // a stone: a lumpy ellipsoid, sunk a little into the ground, moss on its top
  function rock(seed, big, ramp) {
    const R = rng(seed), W = big ? 30 : 16, D = big ? 22 : 12, H = big ? 18 : 10, B = new Box(W, D, H), cx = W / 2, cy = D / 2, m = MID[ramp || 'stone'];
    const n = big ? 3 : 1 + (R() < 0.5 ? 1 : 0);
    for (let i = 0; i < n; i++) { const rx = (big ? 10 : 6) * (i ? 0.7 : 1) + R() * 2, ox = i ? (R() - 0.5) * W * 0.5 : 0, oy = i ? (R() - 0.3) * D * 0.4 : 0; B.ell(cx + ox, cy + oy, 0, rx, rx * 0.72, rx * (0.85 + R() * 0.3), m, big ? 2.2 : 1.4, big ? 3 : 2, seed + i); }
    for (let z = 2; z < H; z++) for (let y = 0; y < D; y++) for (let x = 0; x < W; x++) if (B.at(x, y, z) && !B.at(x, y, z + 1) && noise(x / 3, y / 3, 0, seed + 7) > 0.56) B.set(x, y, z, MID.moss, 0);
    return bake(B, { lift: 0.15, seed: seed, shade: 0.35, sway: 0, ax: cx, ay: cy, base: 0.24, smooth: 2 });
  }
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
  function crystal(team, r, H, a) {
    const FS = 0.7, ri = r * Math.cos(Math.PI / 6), zb = Math.round(H * 0.3), zt = H - Math.round(H * 0.3), w = Math.ceil(r * 2) + 3, d = Math.ceil(r * 2 * FS) + 3, cx = w / 2, cy = d / 2;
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
  // the camera do, and the cache never churns. A margin of the most it can move, and the outline round it all.
  const MAXT = 8;
  function render(m, tx) {
    const key = m.id * 100 + tx + MAXT;
    let c = cache.get(key); if (c) return c;
    const pad = MAXT + 2, W = m.w + pad * 2, Hh = m.d + m.h + 4; c = document.createElement('canvas'); c.width = W; c.height = Hh;
    const g = c.getContext('2d'), H = Math.max(1, m.h - 1);
    for (let z = 0; z < m.h; z++) g.drawImage(m.sl, z * m.w, 0, m.w, m.d, pad + Math.round(tx * Math.pow(z / H, 1.4)), 2 + m.h - z, m.w, m.d);
    // the outline: the silhouette grown a pixel each way, in the art's dark ink, under the model
    const o = document.createElement('canvas'); o.width = W; o.height = Hh; const og = o.getContext('2d');
    og.drawImage(c, -1, 0); og.drawImage(c, 1, 0); og.drawImage(c, 0, -1); og.drawImage(c, 0, 1);
    og.globalCompositeOperation = 'source-in'; og.fillStyle = OUT; og.fillRect(0, 0, W, Hh); og.globalCompositeOperation = 'source-over'; og.drawImage(c, 0, 0);
    o.ox = pad + m.ax; o.oy = 2 + m.h + m.ay; // where the model's foot is in the image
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
  function shadow(g, m, X, Y, k) { k = k || 1; g.drawImage(m.sh, (X - m.ax + m.sx0) * k, (Y - m.ay + m.sy0) * k, m.sh.width * k, m.sh.height * k); }
  function clampI(v, n) { v = Math.round(v); return v < -n ? -n : v > n ? n : v; }
  return { models: models, one: one, warm: warm, crystals: crystals, crysFrame: crysFrame, CFR: CFR, draw: draw, shadow: shadow, render: render, cache: cache, RAMPS: RAMPS, MAXT: MAXT };
})();
if (typeof module !== 'undefined') module.exports = STK;
