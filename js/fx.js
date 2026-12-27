'use strict';
// ===== Effects =====
// From the Pokémon Arena game. Effects are built from many small particles instead of drawn shapes, rendered at half
// size and scaled up without smoothing so they share the sprites' pixel grain. Light (fire, energy) is added on top.
// The camera (camX, camY, zoom, vw, vh), ctx and paused live in main.js.
const TCOL = ['#9a9c7a', '#c8442c', '#8a9af0', '#a044a8', '#d8b050', '#b09a40', '#98b020', '#6a58a0', '#a8a8c0', '#f07828', '#4a8cf0', '#58b848', '#e8b818', '#f05088', '#70c8d8', '#6840e8', '#5a4a40', '#e888b0'];
function mix(hex, k) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255; if (k > 0) { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; } else { r *= 1 + k; g *= 1 + k; b *= 1 + k; } return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')'; }
const TLT = TCOL.map(function (c) { return mix(c, 0.55); }), TDK = TCOL.map(function (c) { return mix(c, -0.45); });
// Effects are built from many small particles instead of drawn shapes, rendered at half size and scaled up without
// smoothing so they share the sprites' pixel grain. Light (fire, energy) is added on top; smoke, dust and debris cover.
// style groups: 0 flame, 1 water, 2 spark, 3 leaf, 4 shard, 5 rock, 6 spirit, 7 mind, 8 wind, 9 venom, 10 force
const TSTY = [10, 10, 8, 9, 5, 5, 3, 6, 5, 0, 1, 3, 2, 7, 4, 7, 6, 7];
const PKIND = ['fire', 'water', 'spark', 'leaf', 'ice', 'debris', 'shade', 'magic', 'wind', 'water', 'spark'];
const SRAMP = TCOL.map(function (c, i) { return [TLT[i], c, TDK[i], '#1a1024', '#0c0814']; });
const BRT = 0.8; // how much added light the grass can take before it washes out
const TRGB = TCOL.map(function (c) { const n = parseInt(c.slice(1), 16); return (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255); });
const RAMP = { fire: ['#ffffff', '#fff3a0', '#ffd23f', '#ff9a2a', '#f0501a', '#a02a10', '#4a1a10'], ice: ['#ffffff', '#e4f8ff', '#a8dcf4', '#70b8e0', '#4a88c0'], elec: ['#ffffff', '#fffbd0', '#ffe860', '#e8b818'], elec2: ['#fffde0', '#ffd02a'], spark: ['#ffffff', '#fff3a0', '#ffb040', '#c85a1a'] };
const MRAMP = TCOL.map(function (c, i) { return ['#ffffff', TLT[i], c, c, TDK[i], TDK[i]]; });
const OBC = ['#a8adb6', '#6a6e78', '#d4d8e0'];
const PXS = 2; let fxA = null, fxL = null, gA = null, gL = null, fW = 0, fH = 0, vL = 0, vT = 0, lights = [], lightsNext = [];
function fxFrame() {
  if (!fxA) { fxA = document.createElement('canvas'); fxL = document.createElement('canvas'); gA = fxA.getContext('2d'); gL = fxL.getContext('2d'); }
  const w = Math.ceil(vw / zoom / PXS) + 6, h = Math.ceil(vh / zoom / PXS) + 6; if (w !== fW || h !== fH) { fW = w; fH = h; fxA.width = fxL.width = w; fxA.height = fxL.height = h; }
  vL = Math.floor((camX - vw / 2 / zoom) / PXS) * PXS - PXS * 2; vT = Math.floor((camY - vh / 2 / zoom) / PXS) * PXS - PXS * 2;
  [gA, gL].forEach(function (g) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, fW, fH); g.setTransform(1 / PXS, 0, 0, 1 / PXS, -vL / PXS, -vT / PXS); g.lineCap = 'butt'; g.setLineDash([]); });
}
// A finished match gives the buffers' memory back (v117): sized to nothing, they are made again at the next match's first frame.
function fxFree() { if (fxA) { fxA.width = fxA.height = fxL.width = fxL.height = 0; fW = fH = 0; } if (lightC) { lightC.width = lightC.height = 0; lW = lH = 0; } if (typeof TODW !== 'undefined' && TODW) { TODW.width = TODW.height = 0; TODW = null; } if (typeof sunFree !== 'undefined') sunFree(); fldFree(); }
function fxBlit(c, op, al) { ctx.globalAlpha = al || 1; ctx.globalCompositeOperation = op || 'source-over'; ctx.drawImage(c, vL, vT, fW * PXS, fH * PXS); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
function light(x, y, r, rgb, a) { if (lightsNext.length < 300) lightsNext.push(x, y, r, rgb, a * BRT); }
// Lights add into a small buffer (one pixel per 4 world units), on black, which can't pass full brightness however many
// stack: an Ultimate, a tower falling and a crowd of hits at once. The scene is then lit by it as a lamp lights things
// (v159, 'overlay'): what is dark or middling gets brighter in the light's colour, at most 1.7 times (LGAIN); black stays
// black and pale things go only part of what is left to white, so outlines, the grain of the ground, the plates of an ice
// sheet and the danger areas can still be read in the middle of it, and a red thing is a brighter red. Toward evening some is added
// on top as well, as a glow in the air (LDUSK): the ground is then too dark for a lamp to show by brightening it. Before,
// all of it was added: that put a milk-white pool on the ground by day, and toward evening and in the rain, when it falls
// on everyone too, turned a big fight and all in it to pastel. Each colour's glow is a cached sprite rather than a new
// gradient per light per frame.
const LK = 4, LGAIN = 0.35, LFULL = 0.34, LDUSK = 0.3; const LGREY = '#' + Math.round(127.5 / (1 - LGAIN)).toString(16).repeat(3); let lightC = null, lightG = null, lW = 0, lH = 0, lightSpr = Object.create(null), lightSprN = 0;
function lightSprite(rgb) {
  let c = lightSpr[rgb]; if (c) return c; if (++lightSprN > 64) { lightSpr = Object.create(null); lightSprN = 1; }
  c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(' + rgb + ',1)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return (lightSpr[rgb] = c);
}
// lightFresh: the buffer holds this frame's lights. Past LIGHT_LATE of the way to dusk (js/life.js) they are added later,
// over the Pokémon as well as the ground, and stronger (lightLate; todGrade calls lightsAgain).
const LIGHT_LATE = 0.25; let lightFresh = false, lightLate = false;
function drawLights() {
  lightFresh = lights.length > 0; lightLate = typeof TODL !== 'undefined' && TODL > LIGHT_LATE;
  if (lights.length) {
    if (!lightC) { lightC = document.createElement('canvas'); lightG = lightC.getContext('2d'); }
    const w = Math.ceil(fW * PXS / LK) + 2, h = Math.ceil(fH * PXS / LK) + 2, g = lightG; if (w !== lW || h !== lH) { lW = lightC.width = w; lH = lightC.height = h; }
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, lW, lH);
    g.setTransform(1 / LK, 0, 0, 1 / LK, -vL / LK, -vT / LK); g.globalCompositeOperation = 'lighter';
    const nb = Math.ceil(lH / LB); if (!lBand || lBand.length !== nb * 2) lBand = new Int32Array(nb * 2); for (let k = 0; k < nb; k++) { lBand[k * 2] = lW; lBand[k * 2 + 1] = 0; }
    for (let i = 0; i < lights.length; i += 5) { const x = lights[i], y = lights[i + 1], r = lights[i + 2], x0 = Math.max(0, Math.floor((x - r - vL) / LK) - 2), x1 = Math.min(lW, Math.ceil((x + r - vL) / LK) + 2), y0 = Math.max(0, Math.floor((y - r * 0.66 - vT) / LK) - 2), y1 = Math.min(lH, Math.ceil((y + r * 0.66 - vT) / LK) + 2); if (x0 >= x1 || y0 >= y1) continue; // out of the view
      for (let k = Math.floor(y0 / LB); k * LB < y1; k++) { if (x0 < lBand[k * 2]) lBand[k * 2] = x0; if (x1 > lBand[k * 2 + 1]) lBand[k * 2 + 1] = x1; }
      g.globalAlpha = Math.min(1, lights[i + 4] / LFULL); g.drawImage(lightSprite(lights[i + 3]), x - r, y - r * 0.66, r * 2, r * 1.32); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    if (lightLate) { lights = lightsNext; lightsNext = []; return; }
    lightBlit(1);
  }
  lights = lightsNext; lightsNext = [];
}
// The buffer added to the scene, smoothed: only as far as its lights reach (v137), in bands LB of its rows high, each as wide
// as the lights in it. Smoothing the whole view up was the dearest pass of a fight on a phone without a graphics chip to
// spare. Cut out by a clip, not taken as pieces, so what is smoothed is the same and no seam shows.
const LB = 16; let lBand = null;
function lightBlit(a) { // a: how strong, 1 by day, 1.8 at night
  const hz = LDUSK * Math.min(1, Math.max(0, a - 1) / 0.8), g = lightG; if (hz > 0.01) lightLay('lighter', hz);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1 - LGAIN; g.fillStyle = LGREY; g.fillRect(0, 0, lW, lH); g.globalAlpha = 1; lightLay('overlay', 1); // no light is now middle grey, which changes nothing, and full light LGAIN above it
}
function lightLay(op, a) {
  const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = true; ctx.globalCompositeOperation = op; ctx.globalAlpha = a;
  for (let q = 0, n = lBand.length / 2; q < n; q++) { const x0 = lBand[q * 2], x1 = lBand[q * 2 + 1]; if (x0 >= x1) continue; let e = q + 1; while (e < n && lBand[e * 2] === x0 && lBand[e * 2 + 1] === x1) e++;
    ctx.save(); ctx.beginPath(); ctx.rect(vL + x0 * LK, vT + q * LB * LK, (x1 - x0) * LK, (Math.min(lH, e * LB) - q * LB) * LK); ctx.clip(); ctx.drawImage(lightC, vL, vT, lW * LK, lH * LK); ctx.restore(); q = e - 1; }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.imageSmoothingEnabled = sm;
}
// The frame's lights, a times as strong (v125, js/life.js: in the evening, over everyone and stronger).
function lightsAgain(a) {
  if (a <= 0.01 || !lightFresh || !lightC || !lW) return;
  lightBlit(a);
}
function disc(g, x, y, r) { pxDisc(g, x, y, r); }
function P2(o) { if (parts.length < 720) parts.push(o); }
// n particles of one kind. o: dir/arc (aimed) or all round, spd, up (rise speed), life, s (size), jx/jy/jz (scatter), delay, ty (type), c (colour)
function emit(kind, x, y, z, n, o) {
  o = o || {}; if (typeof st !== 'undefined' && st.calm || typeof QL !== 'undefined' && QL > 1) n = Math.ceil(n / 2); // Fewer effects, or a device that can't keep up (js/steady.js)
  for (let i = 0; i < n; i++) { const a = o.dir !== undefined ? o.dir + (Math.random() * 2 - 1) * (o.arc || 0.4) : Math.random() * 6.2832, sp = (o.spd === undefined ? 2 : o.spd) * (0.35 + Math.random() * 0.85), life = (o.life || 24) * (0.6 + Math.random() * 0.7);
    P2({ k: kind, x: x + (o.jx ? (Math.random() - 0.5) * o.jx : 0), y: y + (o.jy ? (Math.random() - 0.5) * o.jy : 0), z: z + (o.jz ? Math.random() * o.jz : 0), vx: Math.cos(a) * sp + (o.vx || 0), vy: Math.sin(a) * sp * 0.7 + (o.vy || 0), vz: (o.up || 0) * (0.5 + Math.random()), life: life, max: life, s: (o.s || 3) * 0.8 * (0.7 + Math.random() * 0.6), ty: o.ty || 0, c: o.c, d: o.delay ? Math.floor(Math.random() * o.delay) : 0, f: undefined, g: undefined, v: undefined, gs: undefined }); }
}
function tickParts() {
  for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; if (p.d > 0) { p.d--; continue; }
    p.x += p.vx; p.y += p.vy; p.z += p.vz; const k = p.k;
    if (k === 'fire') { p.vz += 0.05; p.vx *= 0.92; p.vy *= 0.92; } else if (k === 'magic' || k === 'shade') { p.vx *= 0.94; p.vy *= 0.94; p.vz += 0.015; } else if (k === 'smoke' || k === 'mist') { p.vx *= 0.95; p.vy *= 0.95; p.vz = p.vz * 0.96 + 0.02; }
    else if (k === 'dust') { p.vx *= 0.88; p.vy *= 0.88; p.vz *= 0.9; } else if (k === 'spark') { p.vz -= 0.22; p.vx *= 0.97; p.vy *= 0.97; if (p.z < 0) { p.z = 0; p.vz *= -0.45; } } else if (k === 'elec') { p.x += (Math.random() - 0.5) * 3; p.z += (Math.random() - 0.5) * 3; }
    else if (k === 'water') { p.vz -= 0.34; if (p.z < 0) { p.z = p.vx = p.vy = p.vz = 0; p.k = 'plip'; p.life = p.max = 9; } } // it lands, and breaks
    else if (k === 'plip') { /* where it lies */ } else if (k === 'ice') { p.vz -= 0.3; if (p.z < 0) { p.z = 0; p.vz *= -0.3; p.vx *= 0.5; p.vy *= 0.5; } } else if (k === 'debris') { p.vz -= 0.36; if (p.z < 0) { p.z = 0; p.vz *= -0.38; p.vx *= 0.55; p.vy *= 0.55; } }
    else if (k === 'straw') { p.vz = p.vz * 0.96 - 0.17; p.vx *= 0.95; p.vy *= 0.95; if (p.z < 0) { p.z = p.vz = 0; p.vx *= 0.5; p.vy *= 0.5; } }
    else if (k === 'leaf') { p.vz = p.vz * 0.92 - 0.02; p.vx = p.vx * 0.96 + Math.sin(p.life * 0.35) * 0.1; p.vy *= 0.96; if (p.z < 0) { p.z = 0; p.vx *= 0.7; } } else if (k === 'amb' && p.z < 0) p.life = 0;
    if (--p.life <= 0) { if (k === 'fire' && Math.random() < 0.16) { p.k = 'smoke'; p.life = p.max = 26; p.vz = 0.5; p.s *= 1.4; } else parts.splice(i, 1); } }
}
// A stone (v153; before, a plain square): n art pixels across, cut in facets, lit from the top left whichever way up it is,
// with a dark edge. f: how far it has turned over, of 8; v: which stone. Each is painted once.
const RKC = new Map();
function rock(g, c, n, x, y, f, v) {
  f &= 7; v = v % 3; const k = c + n + '.' + f + v; let p = RKC.get(k); if (!p) { if (RKC.size > 500) RKC.clear(); p = document.createElement('canvas'); const W = p.width = p.height = n + 4, h = p.getContext('2d'), m = (W - 1) / 2, C = [mix(c, 0.5), mix(c, 0.14), mix(c, -0.24), mix(c, -0.45)], in1 = function (X, Y) { // which facet of the stone (X, Y) is in, or -1
      const dx = X - m, dy = Y - m, a = (Math.atan2(dy, dx) / 6.28319 + 2 - f / 8) % 1 * 6, i = a | 0, r0 = 0.8 + 0.2 * RKR[v][i], r1 = 0.8 + 0.2 * RKR[v][(i + 1) % 6], q = a - i; return hyp(dx, dy) <= n / 2 * (r0 + (r1 - r0) * q) * (1 - 0.1 * Math.sin(q * 3.1416)) + 0.2 ? i : -1; };
    for (let Y = 0; Y < W; Y++) for (let X = 0; X < W; X++) { const i = in1(X, Y); let col = null; if (i < 0) { if (n > 2 && (in1(X - 1, Y) >= 0 || in1(X + 1, Y) >= 0 || in1(X, Y - 1) >= 0 || in1(X, Y + 1) >= 0)) col = mix(c, -0.72); } else { const s = Math.cos((i + 0.5) / 6 * 6.28319 + f / 8 * 6.28319 + 2.2), d = hyp(X - m, Y - m) / n; col = n < 3 ? C[Y < m && X < m ? 0 : Y > m ? 2 : 1] : d < 0.13 ? C[1] : C[s > 0.55 ? 0 : s > -0.1 ? 1 : s > -0.75 ? 2 : 3]; } if (col) { h.fillStyle = col; h.fillRect(X, Y, 1, 1); } } RKC.set(k, p); }
  g.drawImage(p, Math.round((x - p.width) / 2) * 2, Math.round((y - p.height) / 2) * 2, p.width * 2, p.height * 2);
}
const RKR = [[0.9, 0.1, 1, 0.3, 0.8, 0.5], [0.2, 1, 0.5, 0.9, 0, 0.8], [1, 0.6, 0.1, 0.7, 1, 0.2]]; // how far out each corner of a stone is
// A leaf, or a strand of straw, turning over as it falls (v156; until then each was a plain square). l its lit side, c its
// own colour, d its shaded side, k a dark edge that shows it against ground of the same colour.
const LFSHP = [['.lc', 'lcd', 'cd.'], ['lcc', '.dd'], ['.l', 'cc', 'd.'], ['cc.', '.ld']], LEAFB = [['..ll.', '.lccd', 'lccd.', 'cdd..'], ['.lcc.', 'lccdd', '.dd..'], ['.l.', 'lcd', 'ccd', '.d.'], ['.cl..', 'dccl.', '.dccl', '..dd.']];
const STRW = [['lcccl', 'kkkkk'], ['...lk', '..ck.', '.ck..', 'lk...'], ['lk', 'ck', 'ck', 'lk'], ['lk...', '.ck..', '..ck.', '...lk']], LFPIC = new Map();
// Each kind in each colour is a strip of its four turns, all on one sheet (v162: each was a canvas of its own, made in the
// frame it was first needed: a gust through the trees cost a slow phone up to 40 ms).
const LFS = { c: null, g: null, n: 0 };
function leafPic(kd, c, big) {
  const id = kd + c + big; let P = LFPIC.get(id); if (P) return P; if (LFS.n >= 240) { LFPIC.clear(); LFS.n = 0; } if (!LFS.c) { LFS.c = document.createElement('canvas'); LFS.c.width = 240; LFS.c.height = 120; LFS.g = LFS.c.getContext('2d'); }
  if (c[0] !== '#') c = '#' + c.match(/\d+/g).slice(0, 3).map(function (v) { return (256 + Math.round(+v)).toString(16).slice(1); }).join(''); // (the paler and deeper tones are kept as rgb)
  const R = kd === 'straw' ? STRW : big ? LEAFB : LFSHP, C = { l: mix(c, 0.38), c: c, d: mix(c, -0.32), k: 'rgba(38,22,18,.72)' }, g = LFS.g; P = { x: LFS.n % 10 * 24, y: (LFS.n / 10 | 0) * 5, R: R }; LFS.n++; g.clearRect(P.x, P.y, 24, 5);
  R.forEach(function (F, f) { F.forEach(function (r, y) { for (let x = 0; x < r.length; x++) if (r[x] !== '.') { g.fillStyle = C[r[x]]; g.fillRect(P.x + f * 6 + x, P.y + y, 1, 1); } }); }); LFPIC.set(id, P); return P;
}
function leafDraw(p, i, k, y) {
  if (p.z > 0.5) p.f = (p.max - p.life) / (p.k === 'straw' ? 4 : 7) | 0; const P = leafPic(p.k, p.c || '#58a85a', p.s > 2.5), f = ((p.f | 0) + (p.max | 0)) & 3, w = P.R[f][0].length, h = P.R[f].length; // it lies as it fell
  gA.globalAlpha = pxA(k * 5); gA.drawImage(LFS.c, P.x + f * 6, P.y, w, h, (Math.round(p.x / 2) - (w >> 1)) * 2, (Math.round(y / 2) - (h >> 1)) * 2, w * 2, h * 2); gA.globalAlpha = 1;
}
function drawParts() {
  for (let i = 0; i < parts.length; i++) { const p = parts[i]; if (p.d > 0) continue; const k = p.life / p.max, kd = p.k, y = p.y - p.z;
    if (GRN[kd]) grain(p, k, kd, y); // js/grains.js
    else if (kd === 'spark') { gL.fillStyle = RAMP.spark[Math.min(3, Math.floor((1 - k) * 4))]; pxSeg(gL, p.x, y, p.x - p.vx * 2.2, y - p.vy * 2.2 + p.vz * 2.2); if (k > 0.4) { gA.fillStyle = k > 0.7 ? '#ffffff' : '#fff3a0'; pxSq(gA, p.x, y, 1); } } // a white-hot head
    else if (kd === 'wind') { gL.globalAlpha = pxA(0.5 * k); gL.fillStyle = '#ffffff'; pxSeg(gL, p.x, y, p.x - p.vx * 3.5, y - p.vy * 3.5); gL.globalAlpha = 1; }
    else if (kd === 'smoke' || kd === 'mist' || kd === 'dust') { if (!p.g) { p.g = kd !== 'dust' ? kd : p.c || groundAt(p.x, p.y); if (p.g === 'water') p.g = 'mist'; p.v = i & 1; } // dust is the colour of the ground it came off
      puff(gA, p.g, p.x, y, p.s * (2 - k * 0.9) / 2 + 0.6, k, p.v); } // js/blast.js
    else if (kd === 'debris' && p.s > 2.9) { if (p.z > 0.5) p.f = (p.max - p.life) / 3 | 0; gA.globalAlpha = pxA(k * 5); rock(gA, p.c || '#8c8478', pxN(p.s), p.x, y, (p.f | 0) + i, p.max | 0); gA.globalAlpha = 1; }
    else if (kd === 'leaf' || kd === 'straw') leafDraw(p, i, k, y);
    else { const n = pxN(p.s), X = Math.round((p.x - n) / 2) * 2, Y = Math.round((y - n) / 2) * 2; gA.globalAlpha = pxA(k * 4); gA.fillStyle = p.c || '#ffffff'; gA.fillRect(X, Y, n * 2, n * 2);
      if (kd === 'debris' && n > 1) { gA.fillStyle = 'rgba(0,0,0,.35)'; gA.fillRect(X, Y + n * 2 - 2, n * 2, 2); } gA.globalAlpha = 1; } }
}
const WATC = ['#bfe6ff', '#6ab4f0', '#3a80d0'];
function pcol(kind, ty, i) { return kind === 'water' ? (ty === T_POISON ? [TLT[3], TCOL[3], '#c060c8'][i % 3] : WATC[i % 3]) : kind === 'leaf' ? [TCOL[ty], TLT[ty], TDK[ty]][i % 3] : kind === 'debris' ? (i % 4 === 0 ? '#3a2c20' : OBC[i % 3]) : undefined; }
// A hit throws off whatever the move is made of.
function burstParts(ty, x, y, n) {
  const sty = TSTY[ty], kd = PKIND[sty]; emit('spark', x, y + 16, 16, 2, { spd: 4, up: 2, life: 9 });
  for (let i = 0; i < n; i++) { const c = pcol(kd, ty, i);
    if (GRN[kd] && i % 5 > 2) continue; // (v161) each is larger now, so fewer of them, thrown wider
    if (kd === 'fire') emit('fire', x, y + 16, 16, 1, { spd: 3, up: 1.2, life: 20, s: 4, ty: ty });
    else if (kd === 'magic' || kd === 'shade') emit(kd, x, y + 16, 16, 1, { spd: 3.4, up: 0.9, life: 24, s: 4, ty: ty });
    else if (kd === 'spark') { emit('spark', x, y + 16, 16, 1, { spd: 5, up: 2.4, life: 11 }); if (sty === 2 && i % 2) emit('elec', x, y + 16, 8, 1, { spd: 0.6, life: 6, jx: 24, jz: 24, s: 3 }); else if (i % 3 === 0) emit('dust', x, y + 18, 2, 1, { spd: 1.6, life: 18, s: 4 }); }
    else if (kd === 'water') emit('water', x, y + 16, 16, 1, { spd: 2.6, up: 3, life: 30, s: 3, c: c });
    else if (kd === 'ice') emit('ice', x, y + 16, 16, 1, { spd: 2.8, up: 2.8, life: 24, s: 3 });
    else if (kd === 'leaf') emit('leaf', x, y + 16, 16, 1, { spd: 2.2, up: 1.8, life: 36, s: 3, c: c });
    else if (kd === 'wind') { emit('wind', x, y + 16, 16, 1, { spd: 4, life: 12 }); if (i % 4 === 1) emit('leaf', x, y + 16, 18, 1, { spd: 2.4, up: 1.6, life: 34, s: 3, c: i & 4 ? '#ffffff' : '#dfe6ff' }); } // and a feather or two
    else { emit('debris', x, y + 16, 14, 1, { spd: 2.6, up: 3.2, life: 30, s: 3.5, c: c }); if (i % 2) emit('dust', x, y + 18, 2, 1, { spd: 1.8, life: 20, s: 4 }); } }
}
function trail(kd, ty, x, y, z, vx, vy) {
  if (kd === 'fire') { emit('fire', x, y, z, 1, { spd: 0.5, up: 0.5, life: 14, s: 4, jx: 5, jz: 5, vx: -vx * 0.15, vy: -vy * 0.15, ty: ty }); }
  else if (kd === 'magic' || kd === 'shade') emit(kd, x, y, z, 1, { spd: 0.6, up: 0.2, life: 16, s: 3.4, jx: 6, jz: 6, ty: ty });
  else if (kd === 'water') emit('water', x, y, z, 1, { spd: 0.8, up: 0.8, life: 16, s: 3, jx: 4, c: pcol('water', ty, (Math.random() * 3) | 0) });
  else if (kd === 'ice') emit('ice', x, y, z, 1, { spd: 0.6, up: 0.4, life: 14, s: 3, jx: 5, jz: 5 });
  else if (kd === 'spark') emit(TSTY[ty] === 2 ? 'elec' : 'spark', x, y, z, 1, { spd: 1.4, up: 0.6, life: 7, jx: 8, jz: 8, s: 3 });
  else if (kd === 'leaf') { if (Math.random() < 0.5) emit('leaf', x, y, z, 1, { spd: 0.8, up: 0.4, life: 22, s: 3, c: pcol('leaf', ty, (Math.random() * 3) | 0) }); }
  else if (kd === 'wind') emit('wind', x, y, z, 1, { spd: 1.2, life: 9, vx: vx * 0.3, vy: vy * 0.3, jx: 8, jz: 8 });
  else if (Math.random() < 0.6) emit('dust', x, y, z, 1, { spd: 0.5, life: 14, s: 3 });
}
const LEAF = [1.1, 0, 0.4, 0.4, -0.5, 0.35, -1.1, 0, -0.5, -0.35, 0.4, -0.4]; // a leaf's corners, in its shot's radii
function drawShot(p, t) {
  const ty = p.mv.t, sty = TSTY[ty], kd = PKIND[sty], x = p.x, y = p.y, c = p.hex ? p.c : TCOL[ty], lt = TLT[ty], dk = TDK[ty];
  const sp = hyp(p.vx, p.vy) || 1, ux = p.vx / sp, uy = p.vy / sp, nx = -uy, ny = ux, r = p.small ? 7 : Math.max(8, p.r * 1.15), fl = 1 + Math.sin(t * 1.3 + x * 0.1) * 0.18;
  light(x, y + 12, r * 5.5, TRGB[ty], p.small ? 0.22 : 0.34);
  gA.globalAlpha = 0.22; gA.fillStyle = '#000'; pxOval(gA, x, y + 13, Math.round(r / 2), Math.max(1, Math.round(r * 0.22))); gA.globalAlpha = 1;
  const poly = function (g, col, pts) { const q = []; for (let i = 0; i < pts.length; i += 2) q.push(x + ux * pts[i] + nx * pts[i + 1], y + uy * pts[i] + ny * pts[i + 1]); g.fillStyle = col; pxPoly(g, q); };
  if (p.hex) { gA.globalAlpha = 0.3; gA.fillStyle = dk; disc(gA, x, y, r * 1.35); gA.globalAlpha = 1; gA.fillStyle = c; disc(gA, x, y, r * 1.1 * fl); gA.fillStyle = '#ffffff'; disc(gA, x, y, r * 0.72); gL.globalAlpha = 0.4; gL.fillStyle = c; disc(gL, x, y, r * 1.5); gL.globalAlpha = 1; }
  else if (kd === 'fire') { // a comet: ragged flame tail behind a white-hot head
    poly(gA, dk, [r * 1.15, 0, 0, r * 1.2, -r * 3.8 * fl, r * 0.25, -r * 2.2, 0, -r * 3.4 / fl, -r * 0.3, 0, -r * 1.2]); poly(gA, c, [r, 0, 0, r * 0.95, -r * 2.7 * fl, 0, 0, -r * 0.95]); gA.fillStyle = c; disc(gA, x, y, r * 0.98);
    poly(gL, lt, [r * 0.8, 0, 0, r * 0.6, -r * 1.6 * fl, 0, 0, -r * 0.6]); gL.fillStyle = '#ffffff'; disc(gL, x + ux * r * 0.2, y + uy * r * 0.2, r * 0.44); }
  else if (kd === 'water') { // a pressurised slug of liquid with a glint on its nose
    poly(gA, dk, [r * 1.6, 0, r * 0.5, r * 1.05, -r * 3 * fl, 0, r * 0.5, -r * 1.05]); poly(gA, c, [r * 1.3, 0, r * 0.4, r * 0.78, -r * 2.1, 0, r * 0.4, -r * 0.78]); gA.fillStyle = lt; disc(gA, x + ux * r * 0.4, y + uy * r * 0.4, r * 0.52);
    gA.fillStyle = '#ffffff'; pxSq(gA, x + ux * r * 0.75 + nx * r * 0.3, y + uy * r * 0.75 + ny * r * 0.3, 1); gL.globalAlpha = 0.35; gL.fillStyle = lt; disc(gL, x, y, r * 1.2); gL.globalAlpha = 1; }
  else if (sty === 2) { // a bolt that re-forks every frame
    const pts = []; for (let k = 0; k < 6; k++) { const al = r * 1.5 - k * r * 0.95, of = k === 0 ? 0 : (k % 2 ? 1 : -1) * r * 0.6 * (0.5 + Math.random() * 0.8); pts.push(x + ux * al + nx * of, y + uy * al + ny * of); }
    const st = function (g, col, w) { g.fillStyle = col; for (let k = 2; k < pts.length; k += 2) pxSeg(g, pts[k - 2], pts[k - 1], pts[k], pts[k + 1], pxN(w)); };
    st(gA, dk, r * 0.95); st(gA, c, r * 0.6); st(gL, '#ffffff', PXS); gL.fillStyle = '#ffffff'; disc(gL, pts[0], pts[1], r * 0.5);
    if (Math.random() < 0.5) { gL.fillStyle = lt; pxSeg(gL, pts[4], pts[5], pts[4] + nx * r * 1.6 * (Math.random() - 0.5) * 2 - ux * r, pts[5] + ny * r * 1.6 * (Math.random() - 0.5) * 2 - uy * r); } }
  else if (kd === 'ice') { // a faceted shard, one face catching the light
    poly(gA, dk, [r * 2.1, 0, 0, r * 0.85, -r * 2, 0, 0, -r * 0.85]); poly(gA, c, [r * 1.8, 0, 0, r * 0.6, -r * 1.6, 0, 0, -r * 0.6]); poly(gA, '#ffffff', [r * 1.7, 0, 0, r * 0.55, -r * 0.3, 0]);
    if ((t >> 1) % 3 === 0) { gL.fillStyle = '#ffffff'; pxDisc(gL, x + ux * r * 1.9, y + uy * r * 1.9, 3); } }
  else if (kd === 'debris') rock(gA, c, Math.min(12, Math.round(r * 1.2)), x, y, t >> 2, 1); // a stone, turning over
  else if (kd === 'leaf') { for (let i = 0; i < 3; i++) { const an = t * 0.5 + i * 2.094; gA.fillStyle = i % 2 ? c : dk; const ca = Math.cos(an), sa = Math.sin(an), q = []; for (let j = 0; j < 6; j++) { const u = LEAF[j * 2] * r, v = LEAF[j * 2 + 1] * r; q.push(x + ca * (r * 0.7 + u) - sa * v, y + sa * (r * 0.7 + u) + ca * v); } pxPoly(gA, q); } gL.fillStyle = lt; disc(gL, x, y, r * 0.35); }
  else if (kd === 'shade') { // a dark heart dragging two wisps
    poly(gA, dk, [r * 1.3, 0, 0, r * 1.25, -r * 3.2 * fl, r * 0.7, -r * 1.3, 0, -r * 3.4 / fl, -r * 0.7, 0, -r * 1.25]); gA.fillStyle = dk; disc(gA, x, y, r * 1.25 * fl); gA.fillStyle = '#140a1e'; disc(gA, x, y, r * 0.92); gA.fillStyle = c; disc(gA, x + ux * r * 0.2, y + uy * r * 0.2, r * 0.5); gL.fillStyle = lt; disc(gL, x + ux * r * 0.3, y + uy * r * 0.3, r * 0.24); }
  else if (kd === 'magic') { // an orb with a ring turning round it
    gA.globalAlpha = 0.35; gA.fillStyle = c; disc(gA, x, y, r * 1.5); gA.globalAlpha = 1; gA.fillStyle = c; disc(gA, x, y, r); gA.fillStyle = lt; disc(gA, x, y, r * 0.62); gL.fillStyle = '#ffffff'; disc(gL, x, y, r * 0.36);
    gL.fillStyle = lt; for (let j = 0; j < 2; j++) { const c1 = Math.cos(t * 0.35 + j * 1.57), s1 = Math.sin(t * 0.35 + j * 1.57); let lx = 0, ly = 0; for (let i = 0; i <= 16; i++) { const u = Math.cos(i * 0.3927) * r * 1.8, v = Math.sin(i * 0.3927) * r * 0.55, qx = x + c1 * u - s1 * v, qy = y + s1 * u + c1 * v; if (i) pxSeg(gL, lx, ly, qx, qy); lx = qx; ly = qy; } } }
  else { // wind, normal and fighting: a crescent of force
    poly(gA, kd === 'wind' ? '#b8d4f0' : dk, [r * 1.5, 0, r * 0.6, r * 1.5, -r * 0.9, r * 2.1, r * 0, r * 1.0, r * 0.3, 0, 0, -r * 1.0, -r * 0.9, -r * 2.1, r * 0.6, -r * 1.5]);
    poly(gA, kd === 'wind' ? '#eef6ff' : lt, [r * 1.3, 0, r * 0.6, r * 1.2, -r * 0.3, r * 1.6, r * 0.5, r * 0.8, r * 0.75, 0, r * 0.5, -r * 0.8, -r * 0.3, -r * 1.6, r * 0.6, -r * 1.2]);
    poly(gL, '#ffffff', [r * 1.25, 0, r * 0.75, r * 0.8, r * 0.95, 0, r * 0.75, -r * 0.8]); }
  if (!paused && (t % 2 === 0 || (!p.small && !GRN[p.hex ? 'magic' : kd]))) trail(p.hex ? 'magic' : kd, ty, x - p.vx, y + 12 - p.vy, 12, p.vx, p.vy);
}
// What a shot does when it lands: a flash, a ground ring, and a burst of whatever it was made of, thrown mostly onward.
function impactFx(e) { // e.lite: the move has its own animation, so this is a smaller hit
  const ty = e.ty, sty = TSTY[ty], kd = PKIND[sty], m = (e.big ? (e.pw >= 90 ? 1.3 : 1) : 0.62) * (e.lite ? 0.5 : 1), x = e.x, y = e.y + 12, a = Math.atan2(e.vy, e.vx), z = 12, n = function (v) { return Math.round(v * m); };
  if (!e.lite) vfxPush({ k: 'flash', x: x, y: e.y, r: 34 * m, life: 7, max: 7, c: TLT[ty], a: a, rgb: TRGB[ty] }); vfxPush({ k: 'shock', x: x, y: y, r: 46 * m, life: 12, max: 12, c: TLT[ty], dk: TDK[ty], rgb: TRGB[ty] });
  if (e.lite === 2) emit('spark', x, y, z, e.big ? 7 : 3, { spd: 5, up: 2.6, life: 12 }); // Mystery Dungeon's own art (js/mdfx.js) is the rest
  else if (kd === 'fire') { emit('fire', x, y, z, n(13), { spd: 3.8, up: 1.5, life: 22, s: 5, ty: ty }); emit('fire', x, y, z, n(6), { dir: a, arc: 0.6, spd: 5.5, up: 1, life: 16, s: 4, ty: ty }); emit('spark', x, y, z, n(12), { spd: 4.6, up: 3.2, life: 15 }); emit('smoke', x, y, z + 8, n(5), { spd: 0.9, up: 0.8, life: 32, s: 6, delay: 8 }); }
  else if (kd === 'water') { for (let i = 0; i < n(15); i++) emit('water', x, y, 2, 1, { spd: 2.6, up: 4.8, life: 34, s: 3.5, c: pcol('water', ty, i) }); for (let i = 0; i < n(6); i++) emit('water', x, y, 8, 1, { dir: a, arc: 0.5, spd: 5, up: 2.6, life: 26, s: 3, c: pcol('water', ty, i) }); emit('mist', x, y, 6, n(5), { spd: 1.2, up: 0.5, life: 24, s: 6 }); vfxPush({ k: 'ripple', x: x, y: y, r: 54 * m, life: 22, max: 22 }); if (ty === T_POISON) emit('magic', x, y, z, n(7), { spd: 1.4, up: 0.9, life: 26, s: 4, ty: ty }); }
  else if (sty === 2) { vfxPush({ k: 'bolts', x: x, y: y, r: 56 * m, life: 7, max: 7, ty: ty }); emit('spark', x, y, z, n(20), { spd: 5.2, up: 2.8, life: 12 }); emit('elec', x, y, z, n(7), { spd: 0.6, life: 9, jx: 46 * m, jz: 30, s: 3 }); }
  else if (kd === 'ice') { emit('ice', x, y, z, n(14), { spd: 3.8, up: 3.2, life: 26, s: 3.5 }); emit('mist', x, y, 6, n(6), { spd: 1.2, up: 0.5, life: 26, s: 6 }); vfxPush({ k: 'frost', x: x, y: e.y, r: 38 * m, life: 14, max: 14, a: a }); }
  else if (kd === 'leaf') { for (let i = 0; i < n(20); i++) emit('leaf', x, y, z, 1, { spd: 3.2, up: 2.2, life: 38, s: 3, c: pcol('leaf', ty, i) }); emit('dust', x, y, 2, n(5), { spd: 1.8, life: 20, s: 5 }); }
  else if (kd === 'shade' || kd === 'magic') { emit(kd, x, y, z, n(14), { spd: 4.4, up: 0.9, life: 26, s: 5, ty: ty }); emit(kd, x, y, z, n(5), { dir: a, arc: 0.5, spd: 5.5, up: 0.5, life: 18, s: 4, ty: ty }); emit('spark', x, y, z, n(8), { spd: 4, up: 2.4, life: 12 }); }
  else if (kd === 'wind') { emit('wind', x, y, z, n(24), { spd: 5.5, life: 13 }); emit('dust', x, y, 2, n(9), { spd: 2.6, up: 0.4, life: 22, s: 6 }); }
  else if (kd === 'debris') { for (let i = 0; i < n(16); i++) emit('debris', x, y, z, 1, { spd: 3, up: 3.8, life: 30, s: 4, c: pcol('debris', 0, i) }); emit('dust', x, y, 2, n(10), { spd: 2.6, up: 0.5, life: 26, s: 6 }); emit('spark', x, y, z, n(6), { spd: 4, up: 2.6, life: 12 }); }
  else { emit('spark', x, y, z, n(20), { spd: 5.6, up: 2.8, life: 12 }); emit('dust', x, y, 2, n(7), { spd: 2.4, up: 0.4, life: 22, s: 6 }); }
  if (!e.quiet && !(e.mn && msndPlay(e.mn, 'hit')) && AC && st.snd && AC.state === 'running' && sfxN < 6) { sfxN++; try { tsfx(ty, 1, e.big ? 0.8 : 0.4); } catch (er) { } }
}
// A shock running out along the ground (v137): a hard front, white then its colour then a darker one, that breaks up as it
// goes, on a dark line that sets it into the ground, with a wake of its colour behind it in ever fewer pixels. Until v137
// it was three see-through ovals and, at its start, a filled white one that covered whoever was hit. A blast's (f.q 1) is
// round and runs right out to where it hurt, as its warning did; a hit's (0.6) lies flat.
function waveRing(f, k, R) {
  const q = f.q || 0.6, th = k > 0.6 ? 3 : k > 0.3 ? 2 : 1, gap = k > 0.45 ? 0 : (0.45 - k) * 2, w = Math.round(R * 0.22 * k / 2);
  if (R < 6) return; if (w > 1) { gA.fillStyle = pxTone(f.c, 2 + 7 * k); pxBand(gA, f.x, f.y, R - th * 2, (R - th * 2) * q, w); }
  gA.fillStyle = f.dk || '#2a2030'; brokenRing(gA, f.x, f.y + 2, R + 2, (R + 2) * q, 1, gap, f.max); gA.fillStyle = k > 0.72 ? '#ffffff' : f.c; brokenRing(gA, f.x, f.y, R, R * q, th, gap, f.max);
  if (k > 0.5 && !f.dim) { gL.fillStyle = f.c; brokenRing(gL, f.x, f.y, R, R * q, 1, 0, 0); }
}
// An oval's outline as pxBand's, with gap (0 to 1) of it missing in pieces, the same ones all the way out.
function brokenRing(g, x, y, rx, ry, th, gap, sd) {
  if (gap <= 0) return pxBand(g, x, y, rx, ry, th); const X = Math.round(x / 2), Y = Math.round(y / 2), a = rx / 2, b = ry / 2, n = Math.ceil(a * 6.6); let lx = 1e9, ly = 1e9; g.beginPath();
  for (let i = 0; i < n; i++) { const an = i / n * 6.2832, s1 = Math.sin(Math.floor(an * 5.1) * 12.99 + sd) * 43758.5, s2 = Math.sin(Math.floor(an * 14) * 78.23 + sd) * 24634.6; if ((s1 - Math.floor(s1)) * 0.6 + (s2 - Math.floor(s2)) * 0.4 < gap) continue;
    const px = X + Math.round(Math.cos(an) * a), py = Y + Math.round(Math.sin(an) * b); if (px === lx && py === ly) continue; lx = px; ly = py; g.rect(px * 2, py * 2, th * 2, th * 2); }
  g.fill();
}
let vfx = []; const VFX_MAX = 48;
function vfxPush(o) { if (vfx.length < VFX_MAX) vfx.push({ k: o.k, x: o.x, y: o.y, r: o.r, q: o.q, a: o.a, life: o.life, max: o.max, c: o.c, dk: o.dk, rgb: o.rgb, ty: o.ty, ult: o.ult, dim: o.dim, big: o.big, u: o.u, ik: o.ik, im: o.im, l: o.l }); } // one-stop gate: drops impacts beyond the frame budget so a teamfight can't stall rendering
// A blast erupts as particles in a wave from the centre outward, behind a fast shock ring, and lights the ground.
function novaFx(e) { // e.lite: the move has its own animation (js/moveanim.js), so this only marks the blast's reach
  const ty = e.ty, sty = TSTY[ty], kd = PKIND[sty], R = e.r, m = e.ult ? 1.6 : 1, x = e.x, y = e.y, L = e.lite ? 0.3 : 1; // an ultimate is made of the Pokemon's own element
  vfxPush({ k: 'shock', x: x, y: y, r: R, q: 1, life: 20, max: 20, c: TLT[ty], dk: TDK[ty], rgb: TRGB[ty], ult: e.ult, dim: e.ult || e.dim }); /* v117: an Ultimate's or a tower's shock is a ring in the type colour, half as bright (it whited out the view) */ if (e.ult) vfxPush({ k: 'pillar', x: x, y: y, life: 30, max: 30, ty: ty });
  const ring = function (kind, n, o) { n = Math.round(n * L); for (let i = 0; i < n; i++) { const a = Math.random() * 6.2832, q = Math.sqrt(Math.random()), rr = R * q * 0.92, sw = o.swirl || 0, lf = (o.life || 26) * (0.6 + Math.random() * 0.7); P2({ k: kind, x: x + Math.cos(a) * rr, y: y + Math.sin(a) * rr * 0.9, z: o.z || 2, vx: Math.cos(a) * (o.out || 0.6) - Math.sin(a) * sw, vy: (Math.sin(a) * (o.out || 0.6) + Math.cos(a) * sw) * 0.66, vz: (o.up || 2) * (0.5 + Math.random()), life: lf, max: lf, s: (o.s || 4) * (0.7 + Math.random() * 0.6), ty: ty, c: pcol(kind, ty, i), d: Math.floor(q * (o.wave || 9)), f: undefined, g: undefined, v: undefined, gs: undefined }); } };
  if (e.ult) ring('spark', 30, { up: 5, out: 4, life: 18 });
  if (e.lite === 2) { ring('spark', 30, { up: 3, out: 3, life: 14 }); return; }
  if (kd === 'fire') { ring('fire', Math.round(95 * m), { up: 2.2, life: 26, s: 5 }); ring('smoke', 14, { up: 0.8, life: 34, s: 6, wave: 22 }); ring('spark', 16, { up: 4, out: 3, life: 16 }); }
  else if (kd === 'water') { ring('water', Math.round(80 * m), { up: 4.6, out: 1.2, life: 34, s: 3.5 }); if (ty === T_POISON) ring('magic', 30, { up: 1, out: 0.6, life: 26, s: 4 }); ring('mist', 12, { up: 0.6, life: 26, s: 6 }); }
  else if (kd === 'spark' && sty === 2) { vfxPush({ k: 'bolts', x: x, y: y, r: R, life: 9, max: 9, ty: ty }); ring('spark', 46, { up: 3.4, out: 3.2, life: 14 }); ring('elec', 34, { up: 0.2, out: 0.2, life: 9, s: 3, z: 10 }); }
  else if (kd === 'spark') { ring('debris', 30, { up: 4.4, out: 1.8, life: 30, s: 3.5 }); ring('dust', 34, { up: 0.5, out: 2.2, life: 26, s: 6 }); ring('spark', 20, { up: 3.6, out: 3, life: 13 }); }
  else if (kd === 'ice') { ring('ice', 64, { up: 3.6, out: 1.4, life: 28, s: 3.5 }); ring('mist', 18, { up: 0.5, out: 1, life: 30, s: 7 }); }
  else if (kd === 'leaf') { ring('leaf', 64, { up: 2.4, out: 1, swirl: 2.2, life: 40, s: 3 }); ring('dust', 12, { out: 1.6, life: 22, s: 5 }); }
  else if (kd === 'wind') { ring('wind', 60, { up: 0.6, out: 1, swirl: 4, life: 16, z: 10 }); ring('dust', 30, { up: 0.6, out: 1.4, swirl: 2, life: 26, s: 6 }); }
  else if (kd === 'magic' || kd === 'shade') { ring(kd, Math.round(90 * m), { up: 1.5, out: 0.5, swirl: 1.6, life: 30, s: 5 }); ring('spark', 10, { up: 3, out: 2, life: 12 }); }
  else { ring('debris', 52, { up: 5, out: 1.8, life: 34, s: 4 }); ring('dust', 40, { up: 0.6, out: 2.4, life: 30, s: 7 }); ring('spark', 8, { up: 3, out: 3, life: 12 }); }
}
function sprayFx(e) { // a spray fills its whole cone, sweeping outward (e.lite: thinner, the move has its own animation)
  const ty = e.ty; if (e.lite === 2) { light(e.x + Math.cos(e.a) * e.r * 0.5, e.y + Math.sin(e.a) * e.r * 0.5, e.r * 0.9, TRGB[ty], 0.35); return; } const kd0 = PKIND[TSTY[ty]], kd = kd0 === 'spark' && TSTY[ty] !== 2 ? 'dust' : kd0, sp = e.r / 13;
  for (let i = 0, n = e.lite ? 40 : 110; i < n; i++) { const a = e.a + (Math.random() * 2 - 1) * e.h, q = Math.random(), d0 = 14 + q * e.r * 0.8, lf = 9 + Math.random() * 9;
    P2({ k: kd, x: e.x + Math.cos(a) * d0, y: e.y + Math.sin(a) * d0 * 0.8, z: 8 + Math.random() * 14, vx: Math.cos(a) * sp * (0.5 + Math.random() * 0.6), vy: Math.sin(a) * sp * 0.8 * (0.5 + Math.random() * 0.6), vz: kd === 'water' || kd === 'debris' || kd === 'ice' ? 1.4 : 0.25, life: lf, max: lf, s: 3 + Math.random() * 2, ty: ty, c: pcol(kd, ty, i), d: Math.floor(q * 7), f: undefined, g: undefined, v: undefined, gs: undefined }); }
  const mk = kd === 'fire' ? 'smoke' : kd === 'ice' || kd === 'water' ? 'mist' : kd === 'wind' || kd === 'leaf' ? 'dust' : null;
  if (mk) for (let i = 0; i < 12; i++) { const a = e.a + (Math.random() * 2 - 1) * e.h, d0 = e.r * (0.3 + Math.random() * 0.6); emit(mk, e.x + Math.cos(a) * d0, e.y + Math.sin(a) * d0 * 0.8, 12, 1, { spd: 0.8, up: 0.5, life: 26, s: 7, delay: 10 }); }
  light(e.x + Math.cos(e.a) * e.r * 0.5, e.y + Math.sin(e.a) * e.r * 0.5, e.r * 0.9, TRGB[ty], 0.4);
}
function drawVfx() {
  for (let i = vfx.length - 1; i >= 0; i--) { const f = vfx[i], k = f.life / f.max, e = 1 - k * k * k;
    if (f.k === 'pulse') light(f.x, f.y, f.r * (0.52 + 1.04 * e), f.rgb, k * k * (f.big ? 0.75 : 0.55)); // a flashbulb on the ground (until v137 also two flat discs of light over whoever stood there)
    else if (f.k === 'shock') { light(f.x, f.y, f.r * 1.4, f.rgb, (f.dim ? 0.24 : 0.4) * k); waveRing(f, k, f.r * e); }
    else if (f.k === 'bolts') { for (let j = 0; j < 9; j++) { const a = j * 0.698 + f.x, ex = f.x + Math.cos(a) * f.r * 0.95, ey = f.y + Math.sin(a) * f.r * 0.62; gL.fillStyle = j % 2 ? '#fffbd0' : TCOL[f.ty]; let lx = f.x, ly = f.y - 14; for (let q = 1; q <= 5; q++) { const X = q < 5 ? f.x + (ex - f.x) * q / 5 + (Math.random() - 0.5) * 22 : ex, Y = q < 5 ? f.y - 14 + (ey - f.y + 14) * q / 5 + (Math.random() - 0.5) * 16 : ey; pxSeg(gL, lx, ly, X, Y, j % 2 ? 1 : 2); lx = X; ly = Y; } } }
    else if (f.k === 'pillar') { light(f.x, f.y, 220, '255,230,150', 0.6 * k); if (!paused) { const kd = PKIND[TSTY[f.ty]], pk = kd === 'fire' || kd === 'ice' || kd === 'magic' || kd === 'shade' ? kd : kd === 'spark' && TSTY[f.ty] === 2 ? 'elec' : 'magic'; for (let q = 0; q < 9; q++) P2({ k: pk, x: f.x + (Math.random() - 0.5) * 70 * k, y: f.y + (Math.random() - 0.5) * 20, z: Math.random() * 40, vx: 0, vy: 0, vz: 7 + Math.random() * 6, life: 22, max: 22, s: 4, ty: f.ty, c: undefined, d: 0, f: undefined, g: undefined, v: undefined, gs: undefined }); emit('spark', f.x, f.y, 4, 2, { spd: 3, up: 6, life: 16 }); } }
    else if (f.k === 'flash') { const s = f.r * (1.25 - k * 0.55); light(f.x, f.y + 12, f.r * 4, f.rgb, 0.7 * k); gL.globalAlpha = pxA(k * 1.6) * BRT; gL.fillStyle = '#ffffff'; for (let j = 0; j < 4; j++) { const an = f.a + 0.785 + j * 1.5708, l2 = s * (j % 2 ? 1.7 : 1.1), c = Math.cos(an), q = Math.sin(an); pxSeg(gL, f.x + c * s * 0.3, f.y + q * s * 0.3, f.x + c * l2, f.y + q * l2, k > 0.5 ? 2 : 1); } gL.fillStyle = f.c; disc(gL, f.x, f.y, s * 0.62 * k); gL.fillStyle = '#ffffff'; disc(gL, f.x, f.y, s * 0.4 * k); gL.globalAlpha = 1; }
    else if (f.k === 'ripple') { gA.globalAlpha = pxA(k * 0.8); gA.fillStyle = '#e8f6ff'; pxBand(gA, f.x, f.y, f.r * e, f.r * e * 0.6, 1); pxBand(gA, f.x, f.y, f.r * e * 0.55, f.r * e * 0.33, 1); gA.globalAlpha = 1; }
    else if (f.k === 'frost') { gL.globalAlpha = pxA(k * 2); gL.fillStyle = '#e6f8ff'; for (let j = 0; j < 6; j++) { const an = f.a + j * 1.0472, l2 = f.r * e, bx = f.x + Math.cos(an) * l2 * 0.6, by = f.y + Math.sin(an) * l2 * 0.6; pxSeg(gL, f.x, f.y, f.x + Math.cos(an) * l2, f.y + Math.sin(an) * l2); pxSeg(gL, bx, by, bx + Math.cos(an + 0.8) * l2 * 0.3, by + Math.sin(an + 0.8) * l2 * 0.3); pxSeg(gL, bx, by, bx + Math.cos(an - 0.8) * l2 * 0.3, by + Math.sin(an - 0.8) * l2 * 0.3); } gL.globalAlpha = 1; }
    else if (f.k === 'item') { if (f.u && !f.u.dead) { f.x = f.u.x; f.y = f.u.y; }
      const a = f.max - f.life, up = Math.min(1, a / 9), al = f.life < 16 ? f.life / 16 : 1, bob = a > 9 && a < 24 ? Math.sin((a - 9) * 0.6) * (24 - a) * 0.4 : 0;
      const cx = Math.round(f.x / PXS) * PXS, cy = Math.round((f.y - 60 - 24 * (1 - (1 - up) * (1 - up)) - bob) / PXS) * PXS;
      if (a < 14) { gL.globalAlpha = pxA(1 - a / 14) * BRT; gL.fillStyle = '#ffffff'; pxCircle(gL, cx, cy, 10 + a * 3.2, 1); gL.globalAlpha = 1; }
      if (a < 4) light(cx, cy + 40, 120, '255,236,190', 0.7);
      gA.globalAlpha = al; gA.fillStyle = 'rgba(12,17,38,.5)'; pxOval(gA, cx, cy + 4, 15, 13);
      if (!f.im && typeof itemIm !== 'undefined') f.im = itemIm[f.ik] || null; /* arrived since */ if (f.im) { gA.imageSmoothingEnabled = false; gA.drawImage(f.im, cx - 30, cy - 30, 60, 60); if (a < 5) { gL.globalAlpha = (1 - a / 5) * BRT; gL.fillStyle = '#ffffff'; disc(gL, cx, cy, 22); gL.globalAlpha = 1; } }
      else { gA.fillStyle = f.c; disc(gA, cx, cy, 16); }
      for (let j = 0; j < 3; j++) { gA.fillStyle = '#16203a'; gA.fillRect(cx - 17 + j * 12, cy + 30, 10, 10); gA.fillStyle = j < f.l ? '#ffd23f' : '#4a5270'; gA.fillRect(cx - 15 + j * 12, cy + 32, 6, 6); }
      gA.globalAlpha = 1;
      if (!paused && a > 3 && a < 30 && a % 5 === 0) emit('spark', cx + (Math.random() - 0.5) * 50, f.y, f.y - cy + (Math.random() - 0.5) * 40, 2, { spd: 1.2, up: 1.6, life: 14 }); }
    else if (f.k === 'cut') { const L = f.r * Math.min(1, (1 - k) * 5 + 0.6), dx = Math.cos(f.a) * L, dy = Math.sin(f.a) * L * 0.7, al = pxA(k * 2); light(f.x, f.y + 16, 80, f.rgb, 0.5 * k);
      gA.globalAlpha = al; gA.fillStyle = f.c; pxSeg(gA, f.x - dx, f.y - dy, f.x + dx, f.y + dy, 3); gA.globalAlpha = 1;
      gL.globalAlpha = al * BRT; gL.fillStyle = '#ffffff'; pxSeg(gL, f.x - dx, f.y - dy, f.x + dx, f.y + dy, k > 0.5 ? 2 : 1); gL.globalAlpha = 1; }
    if (!paused && --f.life <= 0) vfx.splice(i, 1); }
}

let parts = [];
// A projectile cut out of the air by a melee fighter (v118): a straight white stroke across it, at full length at once
// and fading, the projectile's colour under it, a flick of sparks and a pop of light.
function cutFx(e) { const ty = e.ty < 0 || e.ty === undefined ? 0 : e.ty; vfxPush({ k: 'cut', x: e.x, y: e.y - 16, a: e.a, r: 38, life: 9, max: 9, c: TCOL[ty], rgb: TRGB[ty] }); emit('spark', e.x, e.y, 16, 6, { spd: 4.5, up: 2.6, life: 12 }); }
// A heal or a team-wide ultimate: a rising ring of green light.
function rallyFx(e) {
  vfxPush({ k: 'shock', x: e.x, y: e.y, r: e.r, q: 1, life: 24, max: 24, c: '#8ff0a8', dk: '#1f7a4a', rgb: '143,240,168', dim: 1 });
  for (let i = 0; i < 26; i++) { const a = Math.random() * 6.2832, rr = Math.sqrt(Math.random()) * e.r * 0.9; P2({ k: 'magic', x: e.x + Math.cos(a) * rr, y: e.y + Math.sin(a) * rr * 0.66, z: 2, vx: 0, vy: 0, vz: 1 + Math.random() * 1.5, life: 30, max: 30, s: 4, ty: T_GRASS, c: undefined, d: Math.floor(Math.random() * 12), f: undefined, g: undefined, v: undefined, gs: undefined }); }
}
// Evolution: a white column and a shower of sparkles.
function evoFx(x, y) { vfxPush({ k: 'pillar', x: x, y: y, life: 40, max: 40, ty: 17 }); vfxPush({ k: 'shock', x: x, y: y, r: 120, life: 24, max: 24, c: '#ffffff', rgb: '255,255,255' }); emit('spark', x, y, 20, 30, { spd: 4, up: 4, life: 24 }); }
// A held item bought (v121): its picture springs up over the buyer, one art pixel per sprite pixel, a white ring opens round it, glints fly off, and its tier shows under it as pips. It follows the buyer and fades after
// about a second, or as the next item bought takes its place. Before its picture has come, a disc in the item's colour.
// None for a buyer who is knocked out.
function itemPop(u, k, l) { if (u.dead) return; for (let i = 0; i < vfx.length; i++) if (vfx[i].k === 'item' && vfx[i].u === u) vfx[i].life = Math.min(vfx[i].life, 10); /* the one before it fades */ if (typeof itemIcoLoad === 'function') itemIcoLoad(k); /* (v122) its picture is fetched here too: it was only when the shop was opened, so with Buy for me the pop was a disc */ vfxPush({ k: 'item', u: u, ik: k, x: u.x, y: u.y, im: typeof itemIm !== 'undefined' && itemIm[k] || null, c: IBY[k].c, l: l, life: 66, max: 66 }); emit('spark', u.x, u.y, 70, 12, { spd: 3.4, up: 2.4, life: 18 }); }
// A goal: energy streaming up out of the ring.
function scoreFx(x, y, team) { const c = team ? '255,120,120' : '120,190,255'; vfxPush({ k: 'shock', x: x, y: y, r: 160, life: 26, max: 26, c: team ? '#ffb0b0' : '#b0dcff', rgb: c }); for (let i = 0; i < 34; i++) { const a = Math.random() * 6.2832, rr = Math.random() * 120; P2({ k: 'magic', x: x + Math.cos(a) * rr, y: y + Math.sin(a) * rr * 0.6, z: 4, vx: -Math.cos(a) * 1.2, vy: -Math.sin(a) * 0.8, vz: 3 + Math.random() * 4, life: 34, max: 34, s: 5, ty: team ? 9 : 10, c: undefined, d: Math.floor(Math.random() * 14), f: undefined, g: undefined, v: undefined, gs: undefined }); } }
// ----- melee slashes (v133) -----
// A crescent swept across the swing, worked out pixel by pixel at the size it is seen: a white leading edge, the type's
// light and own colour inside it, and a dithered tail that breaks up as it goes. Lying on the ground (0.7 as tall as
// wide). (Before: painted strips, scaled, turned and smoothed, the softest thing on the screen.) Each frame of each size,
// heading and colour is made once and kept.
const SLN = 8, SLF = 2, SLC = new Map(), slashes = []; // frames, ticks a frame
function slashFx(x, y, a, r, ty, flip) { mdMow(x, y + 8, a, Math.max(28, r)); /* it cuts the grass (js/meadow.js) */ if (slashes.length < 24) slashes.push({ x: x, y: y, a: a, r: Math.max(28, r), ty: ty < 0 || ty === undefined ? 0 : ty, d: flip ? -1 : 1, t0: S.t }); }
// Frame f (0 to SLN - 1) of a slash R art pixels in reach, heading q sixteenths of a turn round, swept d: a canvas 2R + 3 wide.
function slashPic(R, q, d, f, ty) {
  const key = R + '|' + q + '|' + d + '|' + f + '|' + ty; let c = SLC.get(key); if (c) { SLC.delete(key); SLC.set(key, c); return c; }
  if (SLC.size > 220) SLC.delete(SLC.keys().next().value);
  const w = R * 2 + 3, h = Math.ceil(R * 1.4) + 3; c = document.createElement('canvas'); c.width = w; c.height = h; slashFill(c.getContext('2d'), w, h, R, q, d, f, [TLT[ty], TCOL[ty], TDK[ty]]); SLC.set(key, c); return c;
}
const SLH = [-0.5, 0.75, 1.2, 1.35, 1.35, 1.35, 1.35, 1.35], SLT0 = [-1.35, -1.3, -1.05, -0.65, -0.15, 0.3, 0.7, 1]; // where its head and its tail are, frame by frame, from the middle of the swing
function slashFill(g, w, h, R, q, d, f, col) { // (v137: into the picture's own pixels; a box a pixel took a slow phone 2 ms, and a fight makes one or two a frame)
  const im = g.createImageData(w, h), D = new Uint32Array(im.data.buffer), W4 = 0xffffffff, C = col.map(slashCol), r0 = R * 0.45, r1 = R + 0.5;
  const a = q * 0.3927, hd = SLH[f], tl = SLT0[f], T = R * [0.3, 0.42, 0.42, 0.34, 0.26, 0.19, 0.13, 0.08][f], cx = w / 2, cy = h / 2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = x + 0.5 - cx, v = (y + 0.5 - cy) / 0.7, r = Math.sqrt(u * u + v * v); if (r > r1 || r < r0) continue;
    let b = Math.atan2(v, u) - a; b = Math.atan2(Math.sin(b), Math.cos(b)) * d; if (b < tl || b > hd) continue;
    const k = (b - tl) / (hd - tl), th = T * Math.pow(k, 0.8) * Math.min(1, (1 - k) * 6 + 0.25), i = R + 0.5 - r; // widest just behind its head, to nothing at the tail
    if (i > Math.max(1, th)) continue; const e = i / Math.max(1, th);
    if (k < 0.45 && f > 1 && (x + y & 1) && (f > 3 || k < 0.25)) continue; // the tail breaks up
    if (e > 0.82 && th > 3 && (x + y & 1)) continue; // and its inner edge is ragged
    D[y * w + x] = i <= 1.2 || e < 0.3 && k > 0.35 && f < 4 ? W4 : e < 0.55 ? C[0] : e < 0.85 ? C[1] : C[2];
  }
  g.putImageData(im, 0, 0);
}
function slashCol(c) { const m = /^rgb\((\d+),(\d+),(\d+)\)$/.exec(c), n = m ? +m[1] << 16 | +m[2] << 8 | +m[3] : parseInt(c.slice(1), 16); return (0xff000000 | (n & 255) << 16 | n & 0xff00 | n >> 16) >>> 0; } // '#rrggbb' or mix()'s 'rgb(r,g,b)', as the four bytes of a pixel
function drawSlashes() {
  for (let i = slashes.length - 1; i >= 0; i--) { const p = slashes[i], f = Math.floor((S.t - p.t0) / SLF); if (f >= SLN || f < 0) { slashes.splice(i, 1); continue; }
    const R = Math.round(p.r / 6) * 3, q = ((Math.round(Math.atan2(Math.sin(p.a) / 0.7, Math.cos(p.a)) / 0.3927) % 16) + 16) % 16, c = slashPic(R, q, p.d, f, p.ty); // sizes three art pixels apart
    light(p.x, p.y + 14, p.r * 1.5, TRGB[p.ty], 0.3 * (1 - f / SLN)); ctx.drawImage(c, Math.round(p.x / 2 - c.width / 2) * 2, Math.round(p.y / 2 - c.height / 2) * 2, c.width * 2, c.height * 2); }
}
