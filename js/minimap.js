'use strict';
// ===== The minimap: the map in miniature (v145) =====
// A small painted model of the very ground you play on, not a diagram of it: every pixel takes the ground most of its patch
// is made of (bg.ter, as js/ground.js painted it) in that ground's own colours, with a dark bank along the water, a lit lip on
// the road's edge, boards on the bridges, and a wood of little canopies over the thickets. On it stand towers, inhibitors
// and cores a few pixels tall, the camps, and everyone's portrait in a ring of their team's colour. All of it is on one
// grid of small pixels but the portraits, which are at their own full detail. (Until v145: flat green with straight lines
// for lanes and squares for towers.)
const MM = {
  hit: 40, // a tower blinks for this many ticks after it is hurt
  tow: ['.o.o.o.', 'oLoLoMo', 'oLLMMDo', '.oLMDo.', '.oLMDo.', '.oLMDo.', 'oLLMMDo', 'ooooooo'],
  inhib: ['..o..', '.oLo.', 'oLLMo', 'oLMDo', '.oMo.', 'osssO', 'ooooo'],
  core: ['....o....', '...oLo...', '..oLLMo..', '.oLLMMDo.', '.oLMMDDo.', '..oMDDo..', '.oosssoo.', 'oSSsssddo', 'ooooooooo'],
  ruin: ['...o...', '.oosoo.', 'osSdsdo', 'ooooooo'],
  camp: ['.o.', 'oLo', '.o.'], min: ['MM.', 'MMo', 'ooo'],
  team: [{ L: '#b8e4ff', M: '#4aa3ff', D: '#1f5cc0' }, { L: '#ffc4b4', M: '#ff5a50', D: '#a8262e' }], stone: { o: '#0a0f20', O: '#0a0f20', S: '#aeb4c0', s: '#868c99', d: '#565c69', L: '#ffe27a' }, // o: the dark edge that sets it off the ground
  oak: [['#1d4a30', '#2f7040', '#4e9a4c', '#86c45c'], ['#234a2a', '#3c7a3a', '#68a844', '#a8d45a'], ['#173f38', '#245a48', '#388058', '#5fae6a']], // canopies: shade to light
  grove: { wist: ['#3a3366', '#6a5aa4', '#a08fd4', '#dcd0f4'], maple: ['#6a2c30', '#b24e2c', '#e47c34', '#fbc464'], birch: ['#3c5a34', '#6c9040', '#a2c050', '#dce884'], willow: ['#2a5442', '#4c8450', '#86b45a', '#c4dc80'] } // and where a grove stands (js/ground.js groveAt, v165)
};
let mmBase = null, mmLow = null, mmFog = null, mmTok = Object.create(null), lastSeen = {}; const mmHurt = new WeakMap();
// The size of its pixels, in device pixels: about one CSS pixel each.
function mmPx() { return Math.max(1, Math.round(dpr)); }
// The map C (its canvas, with .ter) as an mw by mh picture. Its water's pixels are kept (.wet), for the glints.
function mmPaint(C, map, mw, mh) {
  const W = C.width, H = C.height, T = C.ter, kx = W / mw, ky = H / mh, N = mw * mh, G = new Uint8Array(N), R = GRD.R, c = document.createElement('canvas'), n = new Uint16Array(16); c.width = mw; c.height = mh;
  const wt = [1.25, 1.25, 1, 1, 1, 1, 1, 1.35, 1.1, 1.7, 1, 1.25, 1.1]; // what is narrow counts for more, so that a lane or a bridge never breaks up
  for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) { n.fill(0); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const X = Math.min(W - 1, ((x + (i + 0.5) / 4) * kx) | 0), Y = Math.min(H - 1, ((y + (j + 0.5) / 4) * ky) | 0); n[T[Y * W + X] & 15]++; }
    let b = 0, v = 3; for (let k = 0; k < 13; k++) if (n[k] * wt[k] > b) { b = n[k] * wt[k]; v = k; } G[y * mw + x] = v; }
  const g = c.getContext('2d'), im = g.createImageData(mw, mh), D = new Uint32Array(im.data.buffer), wet = [], arena = map.id === 'arena', F = map.field || (typeof ARENA === 'undefined' ? null : ARENA);
  const at = function (x, y) { return x < 0 || y < 0 || x >= mw || y >= mh ? TE.LEAF : G[y * mw + x]; }, water = function (v) { return v === TE.DEEP || v === TE.SHAL || v === TE.FORD; }, bare = function (v) { return v === TE.DIRT || v === TE.PAVE || v === TE.YARD || v === TE.PLANK; };
  const near = function (x, y) { const X = x * kx * 2, Y = y * ky * 2, a = map.bases[0], b = map.bases[1]; return hyp(X - a.x, Y - a.y) < hyp(X - b.x, Y - b.y) ? 0 : 1; };
  for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) {
    const i = y * mw + x, v = G[i], h = gHash(x, y, 141), up = at(x, y - 1), dn = at(x, y + 1), lf = at(x - 1, y); let r = R.grass, t = 5;
    if (arena && F) { const d = arenaSd(F, x * kx, y * ky)[0]; if (d > 1) { const s = Math.abs(x * kx * 2 - map.W / 2) < 100 ? 2 : x * kx * 2 < map.W / 2 ? 0 : 1; D[i] = d < kx ? R.rock[8] : s === 2 ? R.rock[(d / kx / 2) & 1 ? 3 : 2] : R.ink[s][(d / kx / 2) & 1 ? 1 : 3 + (h > 0.66 ? 3 : h < 0.12 ? -1 : 0)]; continue; } }
    if (water(v)) { r = R.river; t = v === TE.DEEP ? 5 : 7; if (!water(up)) t = 2; else if (!water(dn)) t = 9; else if (h > 0.9) t += 2; wet.push(i); }
    else if (v === TE.SAND) { r = R.sand; t = 6; }
    else if (v === TE.PLANK) { r = R.plank; t = ((x + (map.river ? y : 0)) & 1) ? 8 : 6; if (water(up) || water(dn)) t = 3; }
    else if (v === TE.DIRT) { r = R.dirt; t = 7 + (h > 0.8 ? 1 : h < 0.12 ? -1 : 0); if (!bare(up)) t = 4; else if (!bare(dn)) t = 9; else if (!bare(lf)) t = 6; }
    else if (v === TE.PAVE || v === TE.YARD) { r = arena && hyp(x * kx - W / 2, y * ky - (F.y0 + F.y1) / 4) < DAIS.r + 6 ? R.dais : near(x, y) ? R.red : R.blue; t = 6 + ((x + y) & 1); if (!bare(up)) t = 3; }
    else if (v === TE.ROCK) { r = R.rock; t = !bare(up) && up !== TE.ROCK ? 8 : 5; }
    else if (v === TE.LEAF) { r = R.leaf; t = 3; }
    else { r = v === TE.WOOD ? R.wood : v === TE.TALL ? R.tall : R.grass; const q = GRD.noise(x / 9, y / 7, 77); t = v === TE.TALL ? 4 + (h > 0.5 ? 2 : 0) : Math.round(4.2 + q * 2.4 + (h > 0.86 ? 1 : h < 0.1 ? -1 : 0)); if (at(x, y - 1) === TE.LEAF) t = 2; /* the wood's shade */ }
    D[i] = r[Math.max(0, Math.min(10, t))];
  }
  // the woods: a canopy every few pixels, each a lit top on a dark foot, the near ones over the far
  const dab = function (x, y, q, L) { for (let j = 0; j < L.length; j++) for (let i = 0; i < L[j].length; i++) { const X = x + i - 2, Y = y + j - 3; if (L[j][i] !== '.' && X >= 0 && Y >= 0 && X < mw && Y < mh) D[Y * mw + X] = q[+L[j][i]]; } }, pal = function (q) { return q.map(function (z) { return GRD.pk(GRD.hx(z)); }); }, K = MM.oak.map(pal), GR = { }; for (const k in MM.grove) GR[k] = pal(MM.grove[k]);
  if (!arena) for (let y = 0; y < mh + 3; y += 2) for (let x = (y & 2) ? 0 : 2; x < mw + 2; x += 4) { const X = x + ((gHash(x, y, 5) * 3) | 0) - 1, Y = y + ((gHash(x, y, 6) * 2) | 0); if (at(Math.max(0, Math.min(mw - 1, X)), Math.min(mh - 1, Y)) !== TE.LEAF) continue; const v = GRD.noise(X / 13, Y / 10, 91), h = gHash(x, y, 7); dab(X, Y, h > 0.24 && GR[groveAt(map, X * kx, Y * ky)] || K[h < 0.2 ? 2 : v > 0.55 ? 1 : 0], h > 0.55 ? ['.323.', '33221', '32211', '.110.'] : ['.32.', '3221', '2110', '.00.']); }
  g.putImageData(im, 0, 0);
  c.wet = wet; return c;
}
// One of the small pictures above, its foot's middle at (x, y). Each is made once in each colour (v162: the Rift's sixty
// towers were put down pixel by pixel, 2,500 of them, every time: a slow phone's frame was 12 ms longer, eight times a second).
const mmPics = new Map();
function mmPic(L, team, tint) {
  let m = mmPics.get(L); if (!m) mmPics.set(L, m = Object.create(null)); const id = (team === undefined ? '-' : team) + tint; if (m[id]) return m[id];
  const w = L[0].length, P = team === undefined ? MM.stone : MM.team[team], c = document.createElement('canvas'), g = c.getContext('2d'); c.width = w; c.height = L.length;
  for (let j = 0; j < L.length; j++) for (let i = 0; i < w; i++) { const k = L[j][i]; if (k === '.') continue; g.fillStyle = tint && k !== 'o' && k !== 'O' ? tint : P[k] || MM.stone[k]; g.fillRect(i, j, 1, 1); }
  return (m[id] = c);
}
function mmPut(g, L, x, y, team, tint) { g.drawImage(mmPic(L, team, tint || ''), Math.round(x) - (L[0].length >> 1), Math.round(y) - L.length + 2); }
// A ring r pixels out from (x, y), a pixel wide.
function mmRing(g, x, y, r, col) { x = Math.round(x); y = Math.round(y); r = Math.max(1, Math.round(r)); g.fillStyle = col; let a = r, b = 0, e = 1 - r; while (a >= b) { for (let q = 0; q < 8; q++) { const u = q & 1 ? a : b, v = q & 1 ? b : a; g.fillRect(x + (q & 2 ? -u : u), y + (q & 4 ? -v : v), 1, 1); } b++; if (e < 0) e += 2 * b + 1; else { a--; e += 2 * (b - a) + 1; } } }
// A filled disc r pixels in radius, once made: what one pair of eyes takes out of the fog.
const mmDiscs = [];
function mmDisc(r) { if (mmDiscs[r]) return mmDiscs[r]; const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = r * 2 + 1; for (let j = -r; j <= r; j++) { const e = mmHalf(r, j); g.fillRect(r - e, r + j, e * 2 + 1, 1); } return (mmDiscs[r] = c); }
// How far a disc of radius r reaches to either side, j rows from its middle.
function mmHalf(r, j) { return Math.floor(Math.sqrt(Math.max(0, (r + 0.4) * (r + 0.4) - j * j))); }
// Someone's portrait, cut to a disc r pixels in radius, in a ring of colour ring with a dark edge; kept once made. Until the portrait is in: the disc and an initial.
function mmToken(dex, name, r, ring, base) {
  const im = miniIcon(dex), p = mmPx(), key = dex + '.' + r + '.' + ring + '.' + base + '.' + p + (im ? '' : '?'); if (mmTok[key]) return mmTok[key];
  const R = r + 2, n = R * 2 + 1, c = document.createElement('canvas'), g = c.getContext('2d'), disc = function (q, rr) { for (let j = -rr; j <= rr; j++) { const h = mmHalf(rr, j); q.fillRect((R - h) * p, (R + j) * p, (h * 2 + 1) * p, p); } }; c.width = c.height = n * p; const s = (r * 2 + 1) * p;
  const f = document.createElement('canvas'), q = f.getContext('2d'); f.width = f.height = n * p; q.fillStyle = base; disc(q, r); q.globalCompositeOperation = 'source-atop';
  if (im) { const w = im.width; if (s >= w * 0.8 && s <= w * 1.05) { q.imageSmoothingEnabled = false; const o = Math.round((n * p - w) / 2); q.drawImage(im, o, o); } else { q.imageSmoothingEnabled = s < w; q.imageSmoothingQuality = 'high'; q.drawImage(im, 2 * p, 2 * p, s, s); } } // whole pixels where it can be
  else { q.fillStyle = '#fff'; q.font = '400 ' + Math.round(s * 0.55) + 'px "Press Start 2P",monospace'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(name.charAt(0), n * p / 2 + p / 2, n * p / 2 + p); }
  g.fillStyle = '#0a0f20'; disc(g, R); g.fillStyle = ring; disc(g, r + 1); g.drawImage(f, 0, 0); return (mmTok[key] = c);
}
function mmMon(u, x, y, r, ring, a) { // x, y: in the miniature's pixels
  const p = mmPx(), c = mmToken(u.M.dex, u.M.name, r, ring, TEAMC[u.team]), n = c.width / p, e = n >> 1, X = Math.max(0, Math.min(Math.ceil(mini.width / p) - n, Math.round(x) - e)), Y = Math.max(0, Math.min(Math.ceil(mini.height / p) - n, Math.round(y) - e)); // whole, even at the map's edge
  mg.globalAlpha = a; mg.drawImage(c, X * p, Y * p); mg.globalAlpha = 1;
}
function mmFree() { mmTok = Object.create(null); mmBase = null; if (mmLow) mmLow.width = mmLow.height = 0; if (mmFog) mmFog.width = mmFog.height = 0; mmLow = mmFog = null; }
// Was s hurt a moment ago? Seen from its HP, so that nothing is added to the match's own state.
function mmHit(s) { let m = mmHurt.get(s); if (!m) mmHurt.set(s, m = { hp: s.hp, t: -1e9 }); if (s.hp < m.hp) m.t = S.t; m.hp = s.hp; return !s.dead && S.t - m.t < MM.hit; }
function mmMake() { const p = mmPx(), w = Math.ceil(mini.width / p), h = Math.ceil(mini.height / p); if (!bg || !w || !h) return false; if (!mmBase || mmBase.width !== w || mmBase.height !== h || mmBase.src !== bg) { mmBase = mmPaint(bg, MAP, w, h); mmBase.src = bg; mmLow = document.createElement('canvas'); mmLow.width = w; mmLow.height = h; mmFog = document.createElement('canvas'); mmFog.width = w; mmFog.height = h; mmFog.t = -99; } return true; }
// What your team can't see, dimmed: made in a frame of its own, halfway between two drawings of the map (main.js).
function mmFogged() {
  if (!S.fog || !mmMake()) return; const k = mini.width / mmPx() / MAP.W, q = mmFog.getContext('2d'), w = mmFog.width, h = mmFog.height; mmFog.t = S.t;
  q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, w, h); q.fillStyle = 'rgba(8,12,36,.52)'; q.fillRect(0, 0, w, h); q.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < FOGSRC.length; i += 3) { const r = Math.round(FOGSRC[i + 2] * k); q.drawImage(mmDisc(r), Math.round(FOGSRC[i] * k) - r, Math.round(FOGSRC[i + 1] * k) - r); }
}
function drawMini() {
  if (!mmMake()) return; const p = mmPx(), w = mmBase.width, h = mmBase.height, k = mini.width / p / MAP.W, g = mmLow.getContext('2d'), t = S.t, ht = S.human.team, u0 = S.units;
  g.drawImage(mmBase, 0, 0);
  if (!st.calm) { const L = mmBase.wet, D = L.length; g.fillStyle = '#d6f2ff'; for (let i = 0; i < 7 && D; i++) { const f = t / 34 + i / 7 * 5, n = Math.floor(f); if (f - n > 0.3) continue; const q = L[Math.floor(gHash(n, i, 17) * D)]; g.fillRect(q % w, (q / w) | 0, f - n < 0.15 ? 2 : 1, 1); } } // the sun on the water
  if (TODK > 0.02) { g.fillStyle = 'rgba(22,24,84,' + (0.34 * TODK).toFixed(3) + ')'; g.fillRect(0, 0, w, h); } // and dusk
  if (S.fog) { // what your team can't see is dim
    if (Math.abs(t - mmFog.t) >= 30) mmFogged();
    g.drawImage(mmFog, 0, 0); }
  if (MAP.pads) MAP.pads.forEach(function (q) { if (q.team === ht) mmRing(g, q.x * k, q.y * k, 2, MM.team[q.team].L); }); // your launch pads
  if (S.hill) { const q = S.hill, o = q.own; mmRing(g, q.x * k, q.y * k, Math.max(4, q.r * k), o === 0 || o === 1 ? MM.team[o].M : o === 2 ? '#ffd23f' : '#fff'); } // the hill
  S.shrines.forEach(function (q) { if (t < q.until) mmRing(g, q.x * k, q.y * k, SHRINE.r * k, MM.team[q.team].L); }); // crab shrines
  for (let i = 0; i < u0.length; i++) { const u = u0[i]; if (!isStruct(u)) continue; const L = u.dead ? MM.ruin : u.k === 'core' ? MM.core : u.k === 'inhib' ? MM.inhib : MM.tow; mmPut(g, L, u.x * k, u.y * k, u.dead ? undefined : u.team, mmHit(u) && t % 16 < 8 ? '#ffffff' : ''); }
  const boss = []; for (let i = 0; i < u0.length; i++) { const u = u0[i]; if (u.dead || isStruct(u) || u.k === 'mon' || (S.fog && hidden(S, ht, u))) continue; const x = Math.round(u.x * k), y = Math.round(u.y * k);
    if (u.k === 'min') mmPut(g, MM.min, x, y, u.team); else if (u.boss) boss.push(u); else mmPut(g, MM.camp, x, y + 1); }
  if (S.loot) S.loot.forEach(function (q) { g.fillStyle = '#0a0f20'; g.fillRect(Math.round(q.x * k) - 1, Math.round(q.y * k), 3, 2); g.fillStyle = '#ffd23f'; g.fillRect(Math.round(q.x * k) - 1, Math.round(q.y * k) - 1, 2, 2); }); // Pay Day's coins
  if (S.berries) S.berries.forEach(function (q) { if (t >= q.at) { g.fillStyle = '#7a1c3c'; g.fillRect(Math.round(q.x * k) - 1, Math.round(q.y * k), 3, 2); g.fillStyle = '#ff8ab0'; g.fillRect(Math.round(q.x * k) - 1, Math.round(q.y * k) - 1, 2, 2); } }); // ripe berries
  // what you see now: its corners, and a faint line between them
  const hw = vw / 2 / zoom, hh = vh / 2 / zoom, a = Math.max(0, Math.round((camX - hw) * k)), b = Math.max(0, Math.round((camY - hh) * k)), c = Math.min(w - 1, Math.round((camX + hw) * k)), d = Math.min(h - 1, Math.round((camY + hh) * k)), L = Math.min(5, (c - a) >> 2, (d - b) >> 1), box = function (l) { g.fillRect(a, b, l, 1); g.fillRect(c - l + 1, b, l, 1); g.fillRect(a, d, l, 1); g.fillRect(c - l + 1, d, l, 1); g.fillRect(a, b, 1, l); g.fillRect(a, d - l + 1, 1, l); g.fillRect(c, b, 1, l); g.fillRect(c, d - l + 1, 1, l); };
  g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(a, b, c - a + 1, 1); g.fillRect(a, d, c - a + 1, 1); g.fillRect(a, b, 1, d - b + 1); g.fillRect(c, b, 1, d - b + 1); g.fillStyle = '#fff'; box(L);
  const sc = scorerAt(ht), sf = sc && frontOf(S, ht); if (sf) { const r = 7 + 4 * ((t % 30) / 30); mmRing(g, sf.x * k, sf.y * k, r, '#ff5a5f'); mmRing(g, sf.x * k, sf.y * k, r + 1, '#ff5a5f'); } // an enemy scoring at your goal (v129)
  mg.setTransform(1, 0, 0, 1, 0, 0); mg.imageSmoothingEnabled = false; mg.drawImage(mmLow, 0, 0, w * p, h * p);
  boss.forEach(function (u) { mmMon(u, u.x * k, u.y * k, 4, '#ffd23f', 1); });
  const r = MAP.river ? 6 : 5;
  for (let i = 0; i < S.mons.length; i++) { const u = S.mons[i]; if (u.dead) { delete lastSeen[u.id]; continue; }
    if (hidden(S, ht, u)) { const q = lastSeen[u.id]; if (S.fog && q && t - q.t < 300) mmMon(u, q.x * k, q.y * k, r, TEAMC[u.team], 0.4); continue; } // where an enemy was last seen, for five seconds, faded
    if (u.team !== ht) { const q = lastSeen[u.id] || (lastSeen[u.id] = {}); q.x = u.x; q.y = u.y; q.t = t; }
    if (u !== S.human) mmMon(u, u.x * k, u.y * k, r, TEAMC[u.team], 1); }
  if (!S.human.dead) mmMon(S.human, S.human.x * k, S.human.y * k, r + 2, '#ffd23f', 1); // you: larger, gold, on top
  const pg = livePing(); if (pg) { const q = ((t - pg.t) % 40) / 40; g.clearRect(0, 0, w, h); const z = 3 + 9 * (1 - q); mmRing(g, pg.x * k, pg.y * k, z, PINGC[pg.k]); mmRing(g, pg.x * k, pg.y * k, z + 1, PINGC[pg.k]); mg.globalAlpha = 1 - q * 0.5; mg.drawImage(mmLow, 0, 0, w * p, h * p); mg.globalAlpha = 1; } // your team's ping, over everyone
}
if (typeof module !== 'undefined') module.exports = { MM: MM, mmHalf: mmHalf };
