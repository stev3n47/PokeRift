'use strict';
// ===== The living world, part two (v125) =====
// The hour of the day, the water's mirror and sparkle, light falling through the jungle canopy, butterflies, and tower
// crystals that answer their towers. Cosmetic only: Math.random, never the match. The camera, ctx, S, MAP, st and the
// water field (WAT, watMem, watAt) live in main.js; light, emit and the light buffer in fx.js.
//
// Ideas from how pixel-art games make a world feel lived in: a day that turns to evening with lights that matter more as
// it darkens (Graveyard Keeper's ambient gradient and its lights tinted at nightfall; Dwerve's warm torch glow, added on
// top and flickering); water that mirrors what stands in it, rippling (Wargroove); light in the scene rather than only on
// it; small life that keeps to itself until you come near. All of it in flat pixel colours on the art grid, so it stays
// as crisp as the sprites.

// ----- the hour -----
// A match on the Rift or Skirmish starts by day and ends at dusk, by its clock (S.t of S.end): the first two fifths are
// plain day, then the light warms to a golden hour and dims to a violet dusk. The hour's colour is laid over the world on
// the small art canvas (so it costs next to nothing) as an 'overlay' (v166): what the light reaches turns gold and brighter,
// what is dark stays dark, and black outlines and white faces keep. (Before, the world was multiplied by it, which can only
// darken: the dirt lanes went one flat brown, the grass a dull green.) The low sun glows in from the top left (the side the
// art is lit from) and throws long shadows (js/lowsun.js), and from the golden hour on the frame's lights are drawn over the graded world rather than under
// the Pokémon, stronger the darker it is, so lanterns, braziers, crystals and the moves themselves light the evening and
// whoever stands by them. The moves are drawn after the grade, so they never dim.
// Settings, Time of day: off, it stays day.
let TODK = 0, RFN = 0; // the hour: 0 day to 1 dusk, worked out once a frame (todFrame); RFN counts the frames drawn
const TODC = [[0, 128, 128, 128], [0.35, 158, 136, 104], [0.65, 176, 134, 92], [0.84, 156, 110, 108], [1, 88, 82, 122]]; // the colour along the way, laid over the world: 128 of each changes nothing
function todOn() { return !!(S && st.tod !== false && bg); }
function todFrame() {
  RFN++; if (!todOn() || !S.end) { TODK = 0; fldOff(); wxFrame(); return; } if (MAP.id === 'arena') { TODK = fldFrame(); wxFrame(); return; } // (js/floods.js)
  const p = S.mode === 'survival' ? 0.55 : S.t / S.end; TODK = clamp((p - 0.4) / 0.6, 0, 1); wxFrame(); // Survival: a warm late afternoon all through. Then the weather (js/weather.js)
}
function todCol(d) {
  for (let i = 1; i < TODC.length; i++) { const a = TODC[i - 1], b = TODC[i]; if (d <= b[0]) { const k = (d - a[0]) / (b[0] - a[0]); return [Math.round(a[1] + (b[1] - a[1]) * k), Math.round(a[2] + (b[2] - a[2]) * k), Math.round(a[3] + (b[3] - a[3]) * k)]; } }
  const z = TODC[TODC.length - 1]; return [z[1], z[2], z[3]];
}
// The hour's colour over the view, painted again only when it has moved by a shade, some seventy times a match (v137:
// worked out afresh every frame from the golden hour on, three fifths of a match, it cost as much as all the Pokémon).
let TODW = null;
function todWash(W, H, a, b, c) {
  const k = W + 'x' + H + a + '|' + b + '|' + c; if (TODW && TODW.k === k) return TODW; if (!TODW) TODW = document.createElement('canvas'); TODW.k = k; TODW.width = W; TODW.height = H; // a new size, or the same: blank
  const g = TODW.getContext('2d', { alpha: false }), gr = g.createLinearGradient(0, 0, W * 0.8, H); gr.addColorStop(0, 'rgb(' + a + ')'); gr.addColorStop(0.55, 'rgb(' + b + ')'); gr.addColorStop(1, 'rgb(' + c + ')'); g.fillStyle = gr; g.fillRect(0, 0, W, H); return TODW;
}
// Over the ground, the Pokémon and the trees: after the clouds, before the moves, the shots and the bars. One pass
// with the hour's colour graded from the top left (where the low sun is: brighter, warmer) to the bottom right (cooler); then, past the golden hour, the frame's lights, drawn here instead of under
// everyone (fx.js drawLights leaves them for now), stronger, so they light the Pokémon by them too.
function todGrade() {
  const d = TODK; if (d <= 0.002 && WX.a <= 0) return;
  const W = wv.width, H = wv.height; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
  if (WX.a > 0) { ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgb(' + wxTint([255, 255, 255], 1).join(',') + ')'; ctx.fillRect(0, 0, W, H); } // the weather's own
  if (d > 0.002) { const c = todCol(d), k = Math.min(1, d * 1.6), s = k * clamp((1 - d) / 0.25, 0, 1); // s: how much sun is left
    ctx.globalCompositeOperation = 'overlay'; ctx.drawImage(todWash(W, H, [Math.round(c[0] + 26 * s), Math.round(c[1] + 18 * s), Math.round(c[2] + 4 * s)].join(','), c.join(','), [Math.round(c[0] - 14 * k), Math.round(c[1] - 12 * k), Math.round(c[2] + 10 * k)].join(',')), 0, 0); }
  ctx.restore();
  const dk = TODL; if (lightLate) lightsAgain(1 + 0.8 * (dk - LIGHT_LATE) / (1 - LIGHT_LATE));
  // the lanterns by the cores light up, and those at Skirmish's stone crossings (js/ground.js)
  if (dk > 0.3 && MAP.decor) { const k = Math.min(1, (dk - 0.3) / 0.3), R = roadLamps(MAP), n = MAP.decor.length;
    for (let i = 0; i < n + R.length; i++) { const L = i < n ? MAP.decor[i] : R[i - n]; if (L.dec !== 'lan' || !seen(L.x, L.y, 60) || fogged(L.x, L.y)) continue;
      const fl = 0.85 + 0.15 * Math.sin(S.t * 0.23 + L.x) * Math.sin(S.t * 0.071 + L.y), X = Math.round(L.x / 2), Y = Math.round(L.y / 2) - 10;
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.9 * k * fl; pxBox(ctx, X - 2, Y - 2, 4, 4, '#ffb040'); pxBox(ctx, X - 1, Y - 1, 2, 2, '#fff0b0'); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      if (!paused) light(L.x, L.y - 20, 90, '255,180,90', 0.45 * k * fl); } }
}

// ----- the water's mirror -----
// A Pokémon on the water, or by it, shows upside down in it: its last drawn frame (drawUnit keeps it as u.rf), flipped
// about where it stands (a flier shows as far below as it flies above), each row nudged sideways by the ripples and a
// slow wobble, cut to the water cell by cell (a bank, a boardwalk and the bridge hide it), tinted the river's blue and
// fading with depth. The rows are moved, cut and tinted in one pass over the pixels on a canvas kept in memory (a draw
// call a row cost a slowed phone 8 ms a frame), and the cut is kept while the box doesn't move. At most RFL_N a frame,
// nearest the camera first.
const RFL_N = 5, RFL = { a: null, b: null };
function rflCanvas(k, w, h) {
  let c = RFL[k]; if (!c) { c = RFL[k] = document.createElement('canvas'); c.width = c.height = 8; c.g = c.getContext('2d', { willReadFrequently: true }); }
  if (c.width < w || c.height < h) { c.width = Math.max(c.width, w); c.height = Math.max(c.height, h); c.g = c.getContext('2d', { willReadFrequently: true }); }
  const g = c.g; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = false; g.clearRect(0, 0, w, h); return c;
}
function rflWet(cx, cy) { return watMem(cx, cy) > 0; }
function drawReflect(t) {
  if (QL > 0) return; // js/steady.js
  if (!bg.ter) return;
  const cand = [];
  for (let i = 0; i < S.units.length; i++) { const u = S.units[i];
    if (u.dead || !u.rf || u.rfT === undefined || RFN - u.rfT > 1 || isStruct(u) || !seen(u.x, u.y, 40)) continue;
    const cx = Math.floor(u.x / 2), cy = Math.floor(u.y / 2); if (!rflWet(cx, cy + 3) && !rflWet(cx, cy + 10) && !rflWet(cx, cy + 18)) continue;
    cand.push(u); }
  if (cand.length > RFL_N) cand.sort(function (a, b) { return Math.abs(a.x - camX) + Math.abs(a.y - camY) - Math.abs(b.x - camX) - Math.abs(b.y - camY); });
  for (let i = 0; i < cand.length && i < RFL_N; i++) rflOne(cand[i], t);
}
const RFT = [[24, 62, 108], [42, 44, 90]]; // the tint: the river's blue, and at dusk a violet
function rflOne(u, t) {
  const R = u.rf, P = scPick(R[0], R[1], R[2], R[3]), a = P.a, G = scGeo(a, R[0], R[4], R[5], R[6], R[7]);
  const ax = Math.floor(G.x / 2), ay = Math.floor(G.y / 2), aw = Math.ceil(G.w / 2) + 1, ah = Math.ceil(G.h / 2) + 1, fy = Math.round(R[8] / 2);
  const ty = 2 * fy - (ay + ah), W = aw + 4, Hh = Math.min(ah, 72), r0 = Math.max(0, fy - ty); if (r0 >= Hh) return;
  // the water, cell by cell, fading with depth (a box that hasn't moved keeps its cut)
  const x0 = ax - 2, key = x0 + ',' + ty + ',' + W + ',' + Hh; let M = u.rfM;
  if (!M || M.key !== key || M.map !== MAP.id) {
    M = u.rfM = { key: key, map: MAP.id, a: new Uint8Array(W * Hh), any: false };
    for (let r = r0; r < Hh; r++) { const al = r - r0 < 3 ? 255 : Math.max(64, Math.round(255 * (1 - 0.75 * (r - r0) / (Hh - r0)) / 32) * 32); for (let c = 0; c < W; c++) if (rflWet(x0 + c, ty + r)) { M.a[r * W + c] = al; M.any = true; } } }
  if (!M.any) return;
  // the sprite upside down: its row y lands on row ay + ah - y of the box
  const A = rflCanvas('a', W, ah), ga = A.g; ga.setTransform(1, 0, 0, -1, 0, ah); ga.drawImage(a.img, P.sx, P.sy, a.fw, a.fh, G.x / 2 - ax + 2, G.y / 2 - ay, G.w / 2, G.h / 2); ga.setTransform(1, 0, 0, 1, 0, 0);
  const src = ga.getImageData(0, 0, W, Hh).data, B = rflCanvas('b', W, Hh), out = B.g.createImageData(W, Hh), D = out.data, T = RFT[TODK > 0.6 ? 1 : 0], ma = M.a, calm = st.calm || paused;
  for (let r = r0; r < Hh; r++) { const k = (r - r0) / Hh, wob = calm ? 0 : Math.round(Math.sin(t * 0.09 + (ty + r) * 0.7) * (0.35 + k) + watAt(u.x, (ty + r) * 2) * 0.8), row = r * W;
    for (let c = 0; c < W; c++) { const m = ma[row + c]; if (!m) continue; const sc = c - wob; if (sc < 0 || sc >= W) continue; const i = (row + sc) * 4, al = src[i + 3]; if (!al) continue;
      const o = (row + c) * 4; D[o] = (src[i] + T[0]) >> 1; D[o + 1] = (src[i + 1] + T[1]) >> 1; D[o + 2] = (src[i + 2] + T[2]) >> 1; D[o + 3] = (al * m) >> 8; } }
  B.g.putImageData(out, 0, 0);
  ctx.globalAlpha = u.recall ? 0.3 : 0.55; ctx.drawImage(B, 0, 0, W, Hh, x0 * 2, ty * 2, W * 2, Hh * 2); ctx.globalAlpha = 1;
}

// ----- sun glints -----
// Now and then a cell of open water catches the sun: a pixel that swells to a little four-point star and goes. White by
// day, gold at the golden hour, rose and fewer at dusk.
const GLN = [];
function drawGlints(t) {
  if (QL > 0) return;
  if (!WAT.any || !WAT.m) { GLN.length = 0; return; }
  const d = TODK, cap = Math.round(18 - 10 * Math.max(0, d - 0.5) * 2);
  if (!paused && GLN.length < cap && Math.random() < 0.7) for (let k = 0; k < 5; k++) {
    const cx = WMG + ((Math.random() * (WAT.W - WMG * 2)) | 0), cy = WMG + ((Math.random() * (WAT.H - WMG * 2)) | 0);
    if (WAT.m[cy * WAT.W + cx] === 1 && !fogged((WAT.gx + cx) * 2, (WAT.gy + cy) * 2)) { GLN.push({ x: WAT.gx + cx, y: WAT.gy + cy, a: 0, n: 16 + ((Math.random() * 14) | 0) }); break; } }
  const c0 = d < 0.35 ? '#ffffff' : d < 0.8 ? '#ffe6a8' : '#ffc4cc', c1 = d < 0.35 ? '#fff6cc' : d < 0.8 ? '#ffc060' : '#e890b0';
  ctx.globalCompositeOperation = 'lighter';
  for (let i = GLN.length - 1; i >= 0; i--) { const g = GLN[i], k = g.a / g.n; if (k >= 1) { GLN.splice(i, 1); continue; } if (!paused) g.a++;
    const big = k > 0.25 && k < 0.75, peak = k > 0.4 && k < 0.6, X = g.x, Y = g.y;
    ctx.globalAlpha = big ? 1 : 0.7; pxBox(ctx, X, Y, 1, 1, c0);
    if (big) { ctx.globalAlpha = 0.75; pxBox(ctx, X - 1, Y, 3, 1, c1); pxBox(ctx, X, Y - 1, 1, 3, c1); ctx.globalAlpha = 1; pxBox(ctx, X, Y, 1, 1, c0); }
    if (peak) { ctx.globalAlpha = 0.45; pxBox(ctx, X - 2, Y, 1, 1, c1); pxBox(ctx, X + 2, Y, 1, 1, c1); pxBox(ctx, X, Y - 2, 1, 1, c1); pxBox(ctx, X, Y + 2, 1, 1, c1); } }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}

// ----- light through the canopy -----
// Where the forest opens beside its trees, sunlight comes down through gaps in the leaves (v149; until then one pale
// stripe on its own, often lying across the treetops): a few parallel beams of different widths, slanting down from the
// top left, each brightening and dimming in its own time as the leaves move, that land as dapples on the ground. Dust
// turns in it, and more of it rises where somebody walks through. Whole pixels, stepped and dithered, drawn added. It turns
// gold at the golden hour and is gone by dusk, when the fireflies take over.
const RAYL = 88, RAYSK = 0.5, RAYG = 300, RAYB = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const RAYS = [[[-15, 3], [-7, 8], [6, 4], [14, 2]], [[-13, 7], [-1, 3], [8, 5]], [[-16, 2], [-9, 4], [0, 9], [13, 3]]]; // each beam: how far to the side of the middle, how wide
const RAYC = Object.create(null); let RAYM = null, SHAFT = [], SH_N = 0;
function raySpr(key, W, H, wk, at) { // at(x, y): how bright, 0 to 1; drawn in four steps, dithered from one to the next
  key += wk; if (RAYC[key]) return RAYC[key]; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), im = g.createImageData(W, H), D = im.data, k = wk / 4;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = Math.floor(at(x, y) * 4 + (RAYB[((y & 3) << 2) | (x & 3)] + 0.5) / 16); if (v <= 0) continue; const o = (y * W + x) * 4; D[o] = 255; D[o + 1] = Math.round(232 - 52 * k); D[o + 2] = Math.round(142 - 66 * k); D[o + 3] = Math.min(255, v * 64); }
  g.putImageData(im, 0, 0); return (RAYC[key] = c);
}
function rayBeam(w, wk) { const W = w + 2 + Math.ceil(RAYL * RAYSK) + 2; return raySpr('b' + w + '|', W, RAYL, wk, function (x, y) { const x0 = Math.round(y * RAYSK), x1 = x0 + w + (y > RAYL * 0.55 && w > 2 ? 1 : 0); if (x < x0 || x >= x1) return 0; const e = w > 3 && (x === x0 || x === x1 - 1) ? 0.5 : 1; return e * Math.min(1, y / 34) * Math.min(1, 0.35 + (RAYL - y) / 26); }); }
function rayPool(v, wk) { // the dapples: one patch where each beam lands, a few smaller about them
  return raySpr('p' + v + '|', 56, 22, wk, function (x, y) { let m = 0; const R = RAYS[v]; for (let i = 0; i < R.length + 3; i++) { const b = R[i], px = b ? 28 + b[0] + b[1] / 2 : 8 + ((i * 17 + v * 11) % 40), py = b ? 10 + (i & 1) * 3 : 4 + ((i * 7 + v * 5) % 14), rx = b ? b[1] * 0.75 + 2 : 2.4, ry = b ? b[1] * 0.35 + 1.4 : 1.4, d = hyp((x + 0.5 - px) / rx, (y + 0.5 - py) / ry); if (d < 1) m = Math.max(m, Math.min(1, (1 - d) * 2.4) * (b ? 1 : 0.6)); } return m; });
}
// Where they stand on a map: at most one in each 300-unit square, on open ground with trees up the way the light comes.
function raySpots(M) {
  const L = []; if (!M.walls) return L; for (let b = 0; b * RAYG < M.H; b++) for (let a = 0; a * RAYG < M.W; a++) { let h = ((a * 73856093) ^ (b * 19349663)) >>> 0; if (h % 3 === 2) continue;
    for (let k = 0; k < 10; k++) { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; const x = a * RAYG + (h >>> 8) % RAYG, y = b * RAYG + (h >>> 18) % RAYG; if (!inJungle(M, x, y) || blockedAt(M, x, y) || blockedAt(M, x - 44, y) || blockedAt(M, x + 44, y) || blockedAt(M, x, y + 34)) continue;
      let up = 0; for (let s = 50; s <= 150; s += 20) if (blockedAt(M, x - s * RAYSK, y - s)) up++; if (up < 2) continue; L.push({ x: Math.round(x / 2), y: Math.round(y / 2), h: h, v: h % 3, stir: 0 }); break; } }
  return L;
}
// Petals and leaves coming down (v165): now and then one lets go of a wisteria, a maple or a birch in view and drifts to
// the ground, more of them in a wind. A giant and a willow keep theirs.
const FALLS = { wist: 1, maple: 1, birch: 0.5 };
function groveFall(t) {
  const Q = bg && bg.stkGrid; if (!Q || paused || st.calm || QL > 2 || (t & 3) || Math.random() > [0.8, 0.5, 0.25][QL] * (1 + Math.min(1, Math.abs(WX.wind)))) return;
  const x = camX + (Math.random() - 0.5) * vw / zoom, y = camY + (Math.random() - 0.5) * vh / zoom + 40, C = Q.cells[Math.floor(y / Q.G) * Q.cols + Math.floor(x / Q.G)]; if (!C || x < 0 || y < 0) return;
  for (let k = 0; k < 8; k++) { const p = C[(Math.random() * C.length) | 0], f = FALLS[p.m.k]; if (!f || Math.random() > f || !seen(p.x, p.y, 20)) continue; emit('leaf', p.x, p.y + 4, p.m.h * (0.9 + Math.random() * 0.7), 1, { spd: 0.35, up: -0.25, life: 170, s: 2.6, jx: p.m.wide * 1.3, c: p.m.leaf }); return; }
}
function drawShafts(t) {
  SH_N = 0; if (QL > 1) return; const d = TODK, fade = (d < 0.6 ? 1 : Math.max(0, 1 - (d - 0.6) / 0.3)) * wxRays(); if (fade <= 0) return; if (RAYM !== MAP) { RAYM = MAP; SHAFT = raySpots(MAP); } if (!SHAFT.length) return;
  const wk = Math.round(clamp((d - 0.25) / 0.3, 0, 1) * 4), hw = vw / 2 / zoom + 120, hh = vh / 2 / zoom + 40;
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < SHAFT.length; i++) { const s = SHAFT[i], X = s.x, Y = s.y, wx = X * 2, wy = Y * 2; if (Math.abs(wx - camX) > hw || wy < camY - hh || wy > camY + hh + RAYL * 2 || fogged(wx, wy)) continue; SH_N++;
    const R = RAYS[s.v]; let lit = 0;
    for (let k = 0; k < R.length; k++) { const br = st.calm ? 0.6 : 0.5 + 0.5 * Math.sin(t * 0.011 + (s.h & 63) + k * 2.1), S0 = rayBeam(R[k][1], wk); lit += br; ctx.globalAlpha = (0.09 + 0.14 * br) * fade; ctx.drawImage(S0, (X + R[k][0] - Math.round(RAYL * RAYSK)) * 2, (Y - RAYL + 2) * 2, S0.width * 2, S0.height * 2); }
    const P = rayPool(s.v, wk); ctx.globalAlpha = (0.16 + 0.12 * lit / R.length) * fade; ctx.drawImage(P, (X - 28) * 2, (Y - 9) * 2, P.width * 2, P.height * 2);
    if (st.calm) continue; let by = 0; for (let k = 0; k < S.units.length; k++) { const u = S.units[k]; if (!u.dead && u.moving && Math.abs(u.x - wx) < 56 && Math.abs(u.y - wy) < 40) { by = 1; break; } }
    if (!paused) s.stir += (by - s.stir) * (by ? 0.08 : 0.012);
    for (let k = 0; k < 14; k++) { const more = k > 4 ? s.stir * 1.5 - (k - 5) / 9 : 1; if (more <= 0) continue; const q = ((t * (k > 4 ? 0.22 : 0.11) + k * 23 + (s.h & 63)) % 80) / 80, r = R[(k + (s.h & 3)) % R.length], yy = Y - (k > 4 ? q * 40 : 72 * (1 - q)), xx = X + r[0] + r[1] / 2 - (Y - yy) * RAYSK + Math.round(Math.sin(t * 0.02 + k * 2 + (s.h & 255)) * 3); // drifting down in it, and up from underfoot
      ctx.globalAlpha = pxA(Math.min(1, more) * Math.min(1, q * 8, (1 - q) * 6) * 0.85 * fade); pxBox(ctx, Math.round(xx), Math.round(yy), 1, 1, '#fff2c8'); } }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}

// ----- butterflies -----
// A few over the open grass by day: they flutter about, settle on the ground with their wings slowly opening and closing,
// and take off and away from a Pokémon that comes near. None start after the golden hour, or with Fewer effects on.
const BFLY = [], BFC = [['#ffffff', '#c8cce0'], ['#ffe060', '#d8a020'], ['#ffa848', '#c86020'], ['#9ad8ff', '#4a90d0'], ['#ffb8e0', '#c870a8']];
function bflyTick(t, lp) {
  if (QL > 0) return;
  const hw = vw / 2 / zoom, hh = vh / 2 / zoom;
  if (TODK < 0.62 && !st.calm && wxDry() && BFLY.length < 6 && Math.random() < 0.025) { const x = camX + (Math.random() * 2 - 1) * hw, y = camY + (Math.random() * 2 - 1) * hh;
    if (x > 40 && y > 40 && x < MAP.W - 40 && y < MAP.H - 40 && groundAt(x, y) === 'grass' && !wallAt(MAP, x, y) && !fogged(x, y)) BFLY.push({ x: x, y: y, z: 0, tx: x, ty: y, land: 60 + Math.random() * 120, c: (Math.random() * BFC.length) | 0, ph: Math.random() * 6.28, fl: 0 }); }
  for (let i = BFLY.length - 1; i >= 0; i--) { const b = BFLY[i];
    if (Math.abs(b.x - camX) > hw + 160 || Math.abs(b.y - camY) > hh + 160) { BFLY.splice(i, 1); continue; }
    let near = null; for (let j = 0; j < lp.length; j++) { const u = lp[j]; if (Math.abs(u.x - b.x) < 60 && Math.abs(u.y - b.y) < 45) { near = u; break; } }
    if (near && b.fl <= 0) { const dx = b.x - near.x, dy = b.y - near.y, l = hyp(dx, dy) || 1; b.tx = b.x + dx / l * 220; b.ty = b.y + dy / l * 160; b.fl = 70; b.land = 0; } // up and away
    if (b.land > 0) { b.land--; b.z = Math.max(0, b.z - 1); if (b.land <= 0) { b.tx = b.x + (Math.random() - 0.5) * 240; b.ty = b.y + (Math.random() - 0.5) * 160; } continue; }
    const sp = b.fl > 0 ? 2.2 : 0.75, dx = b.tx - b.x, dy = b.ty - b.y, l = hyp(dx, dy); if (b.fl > 0) b.fl--;
    b.x += dx / (l || 1) * Math.min(sp, l) + Math.sin(t * 0.13 + b.ph) * 0.6; b.y += dy / (l || 1) * Math.min(sp, l) + Math.cos(t * 0.17 + b.ph) * 0.4;
    b.z += ((b.fl > 0 ? 40 : 14 + 8 * Math.sin(t * 0.05 + b.ph)) - b.z) * 0.08;
    if (l < 4 && b.fl <= 0) { if (groundAt(b.x, b.y) === 'grass' && Math.random() < 0.6) b.land = 90 + Math.random() * 160; else { b.tx = b.x + (Math.random() - 0.5) * 240; b.ty = b.y + (Math.random() - 0.5) * 160; } } }
}
function drawBflies(t) {
  if (QL > 0) return;
  for (let i = 0; i < BFLY.length; i++) { const b = BFLY[i]; if (!seen(b.x, b.y, 20) || fogged(b.x, b.y)) continue;
    const C = BFC[b.c], X = Math.round(b.x / 2), Y = Math.round((b.y - b.z) / 2), onG = b.land > 0 && b.z < 1;
    if (b.z > 2) { ctx.globalAlpha = 0.22; pxBox(ctx, X - 1, Math.round(b.y / 2), 2, 1, '#000'); ctx.globalAlpha = 1; }
    const w = onG ? (Math.sin(t * 0.05 + b.ph) > 0.4 ? 2 : 0) : [2, 1, 0, 1][((t * (b.fl > 0 ? 0.7 : 0.45) + b.ph * 3) | 0) & 3]; // wings: open, half, shut
    if (w === 2) { pxBox(ctx, X - 3, Y - 2, 3, 2, C[0]); pxBox(ctx, X + 1, Y - 2, 3, 2, C[0]); pxBox(ctx, X - 3, Y - 2, 1, 1, C[1]); pxBox(ctx, X + 3, Y - 2, 1, 1, C[1]); pxBox(ctx, X - 2, Y, 2, 1, C[1]); pxBox(ctx, X + 1, Y, 2, 1, C[1]); }
    else if (w === 1) { pxBox(ctx, X - 2, Y - 2, 2, 2, C[0]); pxBox(ctx, X + 1, Y - 2, 2, 2, C[0]); pxBox(ctx, X - 1, Y, 1, 1, C[1]); pxBox(ctx, X + 1, Y, 1, 1, C[1]); }
    else { pxBox(ctx, X - 1, Y - 3, 1, 2, C[0]); pxBox(ctx, X + 1, Y - 3, 1, 2, C[0]); }
    pxBox(ctx, X, Y - 2, 1, 3, '#2a2030'); }
}

// ----- crystals that answer their towers -----
// A tower's crystal flares as the tower fires (its shot is seen leaving it), and when a tower, an inhibitor or a core falls
// its crystal bursts into shards of its own colour that fall and bounce.
const TSHOT = new WeakSet();
function crysShots(t) {
  for (let i = 0; i < S.proj.length; i++) { const p = S.proj[i]; if (!p.tower || TSHOT.has(p)) continue; TSHOT.add(p); const s = p.src; if (s && isStruct(s) && seen(s.x, s.y, 60)) s.crF = t; }
}
function crysFlare(s, t) { return s.crF === undefined || st.calm ? 0 : clamp(1 - (t - s.crF) / 16, 0, 1); }
// (v137) a gust carries a few petals over the grass, tumbling, each with its shadow under it. It was a white curl from an
// art pack, a thin see-through line that read as a scratch on the lawn.
const LEAFC = [['#3e7a34', '#8cc84a', '#c4e878'], ['#8a5a1c', '#e0a030', '#ffdc6c'], ['#7a3a24', '#d8683a', '#ffa868']];
function leafFall(p) { // one leaf out of the wood: it rocks from side to side on its way down, rests a moment and is gone
  const C = LEAFC[Math.floor(p.vs === undefined ? (p.vs = Math.random() * 3) : p.vs)], up = Math.max(0, 24 - p.a * 0.24), k = up ? p.a * 0.085 : 100 * 0.085, sw = Math.sin(k), X = Math.round((p.x + sw * 14) / 2), G = Math.round(p.y / 2), Y = G - Math.round(up + Math.abs(sw) * 2 * (up ? 1 : 0)), f = !up ? 0 : sw > 0.5 ? 1 : sw < -0.5 ? 2 : 0; if (p.a > 138 && p.a & 2) return;
  if (up > 1) pxBox(ctx, X - 1, G + 1, 3, 1, 'rgba(20,40,40,.28)');
  if (f === 0) { pxBox(ctx, X - 2, Y, 5, 2, C[1]); pxBox(ctx, X - 1, Y - 1, 3, 1, C[2]); pxBox(ctx, X - 2, Y + 1, 5, 1, C[0]); pxBox(ctx, X + 3, Y, 1, 1, C[0]); }
  else { const q = f === 1 ? 1 : -1; pxBox(ctx, X - 1, Y - 1, 3, 3, C[1]); pxBox(ctx, X + q, Y - 2, 1, 2, C[2]); pxBox(ctx, X - q, Y + 1, 1, 2, C[0]); pxBox(ctx, X, Y, 1, 1, C[0]); }
}
const PETALC = [['#ffd0dc', '#e888a8'], ['#fff4d8', '#e0b868'], ['#d8f0a0', '#80b848']];
function gustPetals(p) {
  const C = PETALC[(p.vx * 977 | 0) % 3];
  for (let i = 0; i < 9; i++) { const h = gHash(i, p.vx * 977 | 0, 3), k = p.a - i * 2 - (h * 14 | 0); if (k < 0 || k > 62) continue; const X = Math.round((p.x - h * 70 + k * (2.2 + h)) / 2), up = 9 + 8 * Math.sin(k * 0.085 + i * 0.9) * (1 - k / 90), Y = Math.round((p.y + (i * 37 % 41) - 20) / 2 + Math.sin(k * 0.06 + i) * 3), f = (k >> 2) + i & 3;
    pxBox(ctx, X, Y + 3, 2, 1, 'rgba(20,40,40,.28)'); const y = Y - Math.round(up); pxBox(ctx, X, y, f === 1 ? 1 : 2 + (i & 1), f === 3 ? 1 : 2, C[0]); if (f !== 3) pxBox(ctx, X + (f === 2 ? 1 : 0), y + 1, 1, 1, C[1]); }
}
// (v137) a bridge's boards give a little under whoever walks on them: the board underfoot lies in the shade of the ones
// beside it, its seams open, and stepping on to the next knocks dust out from between. The boards are where GRD.paint laid them.
const BRDS = new WeakMap();
function drawBoards(pushers) {
  if (st.calm || !bg || !bg.deck || !bg.deck.length) return; const rift = !!MAP.river, pw = rift ? 7 : 6;
  for (let i = 0; i < pushers.length; i++) { const u = pushers[i]; if (groundAt(u.x, u.y) !== 'wood') { BRDS.delete(u); continue; }
    const X = Math.round(u.x / 2), Y = Math.round(u.y / 2), big = (u.r || 14) > 18, L = big ? 24 : 18, p = Math.floor((rift ? X - Y + 8192 : X) / pw), old = BRDS.get(u);
    if (old !== p) { BRDS.set(u, p); if (old !== undefined && !paused) emit('dust', u.x, u.y + 2, 0, big ? 3 : 1, { spd: 0.9, life: 16, s: big ? 4 : 3, jx: 8, c: '#d9ad74' }); }
    for (let k = big ? -1 : 0; k <= (big ? 1 : 0); k++) for (let y = Y - L; y <= Y + L; y++) { if (rift && Math.abs(y - Y) > L * 0.6) continue; const x = (rift ? (p + k) * pw - 8192 + y : (p + k) * pw), end = !rift && (y === Y - L || y === Y + L);
      if (groundAt(x * 2 + 6, y * 2) !== 'wood') continue; pxBox(ctx, x, y, pw, 1, end ? 'rgba(68,41,28,.6)' : 'rgba(68,41,28,.34)'); pxBox(ctx, x, y, 2, 1, 'rgba(48,26,18,.6)'); pxBox(ctx, x + pw, y, 1, 1, 'rgba(48,26,18,.75)'); } }
}
const SHARDC = [['#bfe0ff', '#5a92ee', '#2a4aa0'], ['#ffc8b4', '#ec5c48', '#90202e']];
function crysShatter(e) {
  if (!seen(e.x, e.y, 60)) return; const C = SHARDC[e.team === 1 ? 1 : 0], z = e.k === 'core' ? 132 : e.k === 'inhib' ? 68 : 95; // (where its crystal hangs: js/towers.js TWB)
  for (let i = 0; i < 3; i++) emit('debris', e.x, e.y, z, e.k === 'tow' ? 6 : 8, { spd: 4.6, up: 5.5, life: 60, s: 7 - i, c: C[i], jx: 16, jz: 20 });
  emit('spark', e.x, e.y, z, 10, { spd: 4, up: 3, life: 16 }); light(e.x, e.y - z, 220, e.team === 1 ? '255,120,100' : '120,180,255', 0.6);
}
