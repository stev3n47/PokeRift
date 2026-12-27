'use strict';
// ===== Move icons (v126) =====
// A picture for each move, on its button, its card and the upgrade picker: the move's own effect in the game, so the button
// shows what pressing it does. For a Pokémon's move or basic attack that is its Mystery Dungeon effect (v142, v143, further
// down); for a crossover fighter's, and until that art is in, its look in js/crossmoves.js or js/movefx.js. Those pictures are
// cut once by tools/build-moveicons.cjs into img/moveicons.webp, 32 pixels square: those from a grey effect are painted
// here in the move's colours, as the effect is (main.js xLut), over a dark ground in the same colours.
// ICO_K: the effects in the picture, in order, ICO_COLS to a row (written by the tool).
const ICO_K = 'orb fire disc bolt lance beam breath charge slash xslash spin claw upper thrust flurry hit punch pop slam burst dark pillar strike twist warpin warpout splash jet wave geyser frost shatter flake spikes zap clap fbreath flame fring vine leaves bloom thorns acid gas quake spike dirt tendril feather bless confused rage hammer cleave whip reap sweep drain rune shield smite stars spore', ICO_COLS = 10, ICO_PX = 32;
const ICO_AT = {}; ICO_K.split(' ').forEach(function (k, i) { ICO_AT[k] = i; });
// Which part of a look stands for a move of each kind, the first it has.
const ICO_ROLE = { shot: ['shot', 'hit'], multi: ['shot', 'hit'], hex: ['hex', 'shot'], hook: ['shot', 'hit'], melee: ['blow', 'hit'], flurry: ['blow', 'hit'], dash: ['dash', 'hit'], beam: ['beam', 'shot'], cone: ['cone', 'area'],
  nova: ['area', 'zone'], rally: ['self', 'area'], air: ['land', 'area'], leap: ['land', 'area'], burrow: ['land', 'area'], rain: ['zone', 'area'], erupt: ['zone', 'area'], heal: ['self'], power: ['self'], guard: ['self'], haste: ['self'], blink: ['hit', 'blow'], wall: ['wall', 'land'] };
const icoIm = { im: null, ok: false, wait: [] }, icoC = {};
function icoLoad() {
  if (icoIm.im) return; const im = icoIm.im = new Image(), f = 'moveicons.webp';
  im.onload = function () { icoIm.ok = true; const w = icoIm.wait; icoIm.wait = []; w.forEach(function (x) { x(); }); }; im.onerror = function () { icoIm.im = null; };
  im.src = 'img/' + f + (window.PR_REV && PR_REV[f] ? '?v=' + PR_REV[f] : '');
}
// What a picture shows, in a word: two with the same one look alike, whatever their colours (v144). A fist is a fist, whether
// it is cut from the archive or from our own.
function icoShape(P) { if (!P) return ''; const n = P.n ? P.n.split(':')[1] : P.L ? P.L.map(function (E) { return MDF[E.f].n; }).join('+') : P.k; return /Feint_Hit|Fist|Punch|^punch$/.test(n) ? 'fist' : n; }
// Other pictures a fighter's move can wear when another of its buttons shows the usual one: the nearest in feel first.
const ICO_ALT = { punch: ['upper', 'thrust', 'hit', 'slam'], hit: ['thrust', 'clap', 'upper'], upper: ['thrust', 'hit'], orb: ['charge', 'burst', 'pop'], fire: ['breath', 'charge', 'burst'], disc: ['spin', 'whip', 'twist'], bolt: ['lance', 'thrust', 'beam'], lance: ['bolt', 'thrust'], beam: ['breath', 'pillar', 'lance'], breath: ['beam', 'burst'], spin: ['twist', 'sweep', 'whip'], twist: ['spin', 'whip'], slash: ['cleave', 'sweep', 'xslash', 'reap'], xslash: ['claw', 'sweep', 'slash'], claw: ['xslash', 'slash'], thrust: ['lance', 'hit'], strike: ['smite', 'pillar', 'burst'], pop: ['burst', 'slam', 'charge'], burst: ['pop', 'slam', 'charge'], slam: ['hammer', 'burst'], dark: ['burst', 'rune'], pillar: ['smite', 'strike'], charge: ['rune', 'burst'], warpin: ['warpout', 'rune'], warpout: ['warpin', 'rune'] };
// The picture for mv, clear of the shapes no: cut from the archive, or our own when that has nothing else to show and ours
// has. An Ultimate keeps its best even so: its rays set it apart.
function icoPick(mv, no) {
  const M = mv && !(mv.ico && !mv.mb) ? icmOf(mv, no) : null, I = icoOf(mv, no); return M && I && !mv.ult && no.indexOf(icoShape(M)) >= 0 && no.indexOf(icoShape(I)) < 0 ? { M: null, I: I } : { M: M, I: I };
}
// The shapes already on the buttons before this one, from their moves in order: each keeps clear of all before it.
function icoNots(L) { const no = []; (Array.isArray(L) ? L : [L]).forEach(function (mv) { if (!mv) return; const q = icoPick(mv, no), P = q.M || q.I; if (P) no.push(icoShape(P)); }); return no; }
function icoClear(c, not) { const no = !not ? [] : Array.isArray(not) ? not : [icoShape(not)]; return (no.length && c.find(function (x) { return no.indexOf(icoShape(x)) < 0; })) || c[0] || null; }
// The effect that stands for mv: { k, pal, g } (g: the ramp of its ground), or null. not: the shapes to stay clear of (or a
// picture), so that no two of a Pokémon's buttons look the same when there is another part to show.
function icoOf(mv, not) {
  if (!mv || typeof PFX === 'undefined' || typeof XPAL === 'undefined') return null;
  const alts = function (q) { return icoClear([q.k].concat(ICO_ALT[q.k] || []).map(function (k) { return { k: k, pal: q.pal, g: q.g || q.pal }; }), not); }; if (mv.ico) return alts(mv.ico);
  const X = XLOOK[mv.n]; if (X) { const D = ICO_AT[X.k] === undefined ? null : alts(X), w = dropWhat(mv.n); return D && w ? icoClear([{ n: w, k: X.k, pal: X.pal, g: w.split(':')[2] }, D], not) : D; } // what it throws or calls down, where that is a thing (js/drops.js, v169)
  const L = mLook(mv.n); if (!L) return null; const c = [], add = function (r) { const R = L[r]; if (R && ICO_AT[R.k] !== undefined) c.push({ k: R.k, pal: R.pal, g: PFX_GREY[PFX[R.k].s] ? R.pal : L.pal }); };
  let rs = ICO_ROLE[mv.k] || []; if (mv.k === 'dash' && L.dash && L.dash.k === 'charge') rs = ['hit', 'dash']; // most charges wear the same aura: what they do to whoever they hit says more
  rs.forEach(add); if (!c.length) ['hit', 'shot', 'blow', 'area', 'self'].forEach(add);
  return icoClear(c, not);
}
// The basic attack of a Pokémon of type t, which strikes up close or (far) shoots: its type's own swing or shot.
function icoBasic(t, far) {
  if (typeof MFX_TYPE === 'undefined' || !MFX_TYPE[t]) return null; const pal = /pal=(\w+)/.exec(MFX_TYPE[t])[1], L = mfxParse(MFX_TYPE[t], pal), R = far ? L.shot : L.blow;
  return R && ICO_AT[R.k] !== undefined ? { n: '', t: t, mb: MDB[t][far ? 's' : 'k'], ico: { k: R.k, pal: R.pal, g: PFX_GREY[PFX[R.k].s] ? R.pal : pal } } : null; // mb: Mystery Dungeon's (v143)
}
// An Ultimate's ground (v144): its light breaks into rays, so the big one looks it, and never like the plain move it grew from.
function icoRay(x, y, w) { return (Math.floor((Math.atan2(y, x) / 3.14159265 + 1) * 6 + 0.25) & 1) ? 0.95 * w : -0.75 * w; }
function icoPic(I, ult) {
  const key = (I.n || I.k + ':' + I.pal) + ':' + I.g + (ult ? ':u' : ''); if (icoC[key]) return icoC[key]; if (!icoIm.ok) return null;
  const N = ICO_PX, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), n = ICO_AT[I.k]; if (I.n) dropIcon(g, I.n); else g.drawImage(icoIm.im, (n % ICO_COLS) * N, Math.floor(n / ICO_COLS) * N, N, N, 0, 0, N, N);
  try {
    const im = g.getImageData(0, 0, N, N), a = im.data, lut = !I.n && PFX_GREY[PFX[I.k].s] && XPAL[I.pal] ? xLut(I.pal, false) : null, R = (XPAL[I.g] || XPAL.cream || XPAL.white).slice(0, 4).map(function (h) { const v = parseInt(h.slice(1), 16); return [v >> 16, (v >> 8) & 255, v & 255]; }), BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4, d = hyp(x - 15.5, y - 13) / 21, q = clamp(2.7 - d * 2.7 + (ult ? icoRay(x - 15.5, y - 13, Math.min(1, d * 3)) : 0) + (BY[(y & 3) * 4 + (x & 3)] / 16 - 0.5) * 0.9, 0, 3) | 0, B = R[q], al = a[i + 3] / 255; // the ground: the ramp's dark steps, dithered, lit from the middle
      let r = a[i], gg = a[i + 1], b = a[i + 2]; if (lut) { const j = r * 3; r = lut[j]; gg = lut[j + 1]; b = lut[j + 2]; }
      if (!I.n) { r = Math.max(B[0], r); gg = Math.max(B[1], gg); b = Math.max(B[2], b); } a[i] = r * al + B[0] * (1 - al); a[i + 1] = gg * al + B[1] * (1 - al); a[i + 2] = b * al + B[2] * (1 - al); a[i + 3] = 255; }
    g.putImageData(im, 0, 0);
  } catch (e) { return null; } // opened from disk: no icons, the names stay
  return (icoC[key] = c);
}
// Draws mv's icon on canvas c, now or once its picture is in; then() says each time it is there. first: the move on the
// button beside it, or all those before it in order, to look different from. False: it has none. The move's own art (below) comes over the network, so the
// icon the game has of its own stands in if that takes more than a moment.
function icoDraw(c, mv, first, then) {
  const q = icoPick(mv, first ? icoNots(first) : []), I = q.I, M = !S && typeof dataSaver === 'function' && dataSaver() ? null : q.M; if (!M && !I) return null;
  const ult = !!(mv && mv.ult), key = c.ico = (M ? M.key : I.k + I.pal) + '#' + (++icoN), put = function (p) { if (c.ico !== key || !p) return; c.width = c.height = p.width; c.getContext('2d').drawImage(p, 0, 0); if (then) then(); };
  let own = false; const old = function () { if (own || !I || c.ico !== key) return; const go = function () { if (!own) put(icoPic(I, ult)); }; if (icoIm.ok) go(); else { icoIm.wait.push(go); icoLoad(); } };
  c.width = c.height = ICO_PX; if (!M) { old(); return I; } const have = icmC[icmKey(M, mv)]; if (have) { own = true; put(have); return M; }
  setTimeout(old, 350); mdWhen(M.L, c, function (ok) { if (c.ico !== key) return; const p = ok && icmPic(M, mv); if (p) { own = true; put(p); } else old(); }); return M;
}
let icoN = 0;

// ----- cut from the move's own Mystery Dungeon effect (v142) -----
// Since v141 a move plays the effect drawn for it (js/mdfx.js), so its icon is cut from that: the part that says most about
// the move, in the frame with the most to see, an art pixel to a pixel, over the same dithered ground in its type's
// colours. The icon above stands in until the picture is here, and where it can't be had.
const ICM_PX = 40, icmC = Object.create(null), ICM_OX = 2; // ICM_OX: the middle of the art sits this much above the icon's, clear of the name
// The parts that can stand for a move of each kind, the first it has: its own before one lent it.
const ICM_ROLE = { shot: 'tsahxk', multi: 'tshxak', hex: 'tshxak', hook: 'tshxak', melee: 'khxatc', flurry: 'khxatc', blink: 'khxac', dash: 'khxatc', beam: 'b', cone: 'tsahxk', nova: 'axzkhs', rally: 'axzkhs', rain: 'azxkhs', erupt: 'axzkhs', air: 'xkahz', leap: 'xkahz', burrow: 'xkahz', heal: 'caxkh', power: 'caxkh', guard: 'caxkh', haste: 'caxkh', wall: 'caxkh' };
// Chosen by eye where that isn't the best: the part, or another move's that says it better.
const ICM_PICK = { 'Earth Power': 'a', 'Hammer Arm': 'k', 'Rapid Spin': 'c', 'Leaf Tornado': 'a', Brine: 'Muddy Water.h', Tackle: 'Headbutt.h', 'Meteor Mash': 'a', 'Bolt Beak': 'h', 'Razor Leaf': 'Leaf Storm.s', Bubble: 'a',
  // (v157) whose own art is a murk, or nearly nothing, at a button's size
  'Rock Slide': 'Smack Down.t', 'Dragon Rush': 'Megahorn.h', 'Dragon Ascent': 'Sky Attack.h', 'Glaive Rush': 'X-Scissor.k', 'Dark Void': 'Shadow Ball.t', Astonish: 'Glare.h', 'Cross Poison': 'X-Scissor.k', 'Shadow Sneak': 'Shadow Claw.k', 'Brutal Swing': 'Slash.k', Toxic: 'Sludge Bomb.t', Sludge: 'Sludge Bomb.t', 'Phantom Force': 'Ominous Wind.h', 'Shadow Force': 'Hex.h', 'Scorching Sands': 'Lava Plume.a' };
// The frame of a picture that shows it best, and the pictures shown whole at half size (a pane, a pillar, a ring).
const ICM_AT = { Bite: 0, Shadow_Force_Front: 21, Crunch: 1, Fire_Fang_Fang: 2, Ice_Fang_Fang: 2, Iron_Head: 3, Megahorn_Front: 1, Head_Smash_Front: 7, Fire_Column_Ranger: 2, Rock_Slide_Front: 12, Dragon_Rush_Front: 1, Earth_Power_Front: 6, Screen_RSE_Yellow: 1, Screen_RSE_Blue: 1, Earthquake_Ranger: 8, Hammer_Arm_Fist: 10, Cross_Poison: 5, Metal_Claw: 3 }, ICM_HALF = /^(Screen_RSE_|Fire_Column_|Earthquake_Ranger|Mega_Background)/, ICM_DULL = /^(Smoke|Puff)_/;
// What stands for mv: { L: its pictures, r: which part, key }, or null. not: an icon to stay clear of, as in icoOf.
function icmOf(mv, not) {
  if (mv && mv.mb) return mdOk() && mv.mb.every(function (E) { return mdIm[E.f] !== false; }) ? { L: mv.mb, r: 'k', key: 'mb' + mv.mb[0].f + '.' + mv.mb[0].s + ':' + mv.t } : null;
  const P = mv && typeof mdHas === 'function' && mdHas(mv) && mdOf(mv); if (!P) return null; const c = [], dull = [], rs = ICM_ROLE[mv.k] || 'caxkh', add = function (r, L) { if (L && L.length) (ICM_DULL.test(MDF[L[0].f].n) ? dull : c).push({ L: L, r: r, key: r + L.map(function (E) { return E.f + '.' + E.s; }).join() + ':' + mv.t }); };
  const K = ICM_PICK[mv.n], q = K && K.split('.'); if (K) add(q[q.length - 1], q[1] ? MDM[q[0]][q[1]] : P[K]);
  if (rs === 'b') add('r', P.run || [MD_GATHER[mv.t]]); for (let i = 0; i < rs.length; i++) if (rs[i] !== 'b') add(rs[i], P[rs[i]]); add('t', P.fly); add('a', P.fill || P.pour); 'hxkac'.split('').forEach(function (r) { add(r, P[r]); });
  return icoClear(c.length ? c : dull, not); // smoke only for a move with nothing else
}
function icmKey(I, mv) { return I.key + (mv.ult ? ':u' : ''); }
function icmHex(h) { const v = parseInt(h.slice(1), 16); return [v >> 16, (v >> 8) & 255, v & 255]; }
function icmPic(I, mv) {
  const key = icmKey(I, mv); if (icmC[key]) return icmC[key]; const N = ICM_PX, T = icmHex(TCOL[mv.t]), c = document.createElement('canvas'), k = document.createElement('canvas'), rope = I.r === 'r', F0 = MDF[I.L[I.L.length - 1].f], wide = mdWide(I.L), half = ICM_HALF.test(F0.n), z = half ? 0.25 : 0.5;
  let W = 64; if (!rope) I.L.forEach(function (E) { const v = MDF[E.f].v, q = Math.max(v[0], v[1]) * (v[2] === 1 ? 1.45 : 1) * z * 2; W = Math.max(W, Math.min(160, Math.ceil((q + (q <= 20 ? 40 : q <= 48 ? 24 : 4)) / 4) * 4)); }); // no more to look over than the art needs
  c.width = c.height = W; const g = c.getContext('2d', { willReadFrequently: true }), C = W / 2 / z; let three = !rope && wide <= 20, n = 1, best = null;
  I.L.forEach(function (E) { n = Math.max(n, E.n * E.ft); });
  const draw = function (t, w) { // the whole effect t ticks in, its middle at the canvas's; small pieces in threes, w apart
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, W); g.setTransform(z, 0, 0, z, 0, 0); g.imageSmoothingEnabled = half; if (rope) icmRope(g, C, mv);
    const one = function (E, x, y, q) { const F = MDF[E.f], im = mdIm[E.f], f = E.s + Math.floor(q / E.ft) % E.n; mdBlit(g, F, im, f, x, y, F.v[2] === 1 ? 0 : /^(Bite|Crunch)$/.test(F.n) ? 1.5708 : -0.7854, E.d); };
    if (rope) { const d = wide < 20 ? 24 : 26; for (let i = 0; i < 3; i++) { const E = I.L[i % I.L.length]; if (wide < 20 || i !== 1) one(E, C + (i - 1) * d, C - (i - 1) * d, t + i * 3 * E.ft); } }
    else if (three) [[-1, 0.75], [1, 0.1], [0.05, -0.9]].forEach(function (s, i) { const E = I.L[i % I.L.length]; one(E, C + s[0] * w, C + s[1] * w, t + i * E.ft); });
    else I.L.forEach(function (E) { one(E, C, C, t); });
  }, see = function (t, w) { draw(t, w); return icmSee(g.getImageData(0, 0, W, W).data, W, N); }, E0 = I.L[I.L.length - 1], at = ICM_AT[F0.n], st0 = E0.ft * Math.max(1, Math.ceil(n / E0.ft / 14)), sp = clamp(wide * 0.8, 10, 22);
  if (at !== undefined) { best = see(at * E0.ft, sp); if (best) best.t = at * E0.ft; } else for (let t = 0; t < n; t += st0) { const w = see(t, sp); if (w && (!best || w.s > best.s)) { best = w; best.t = t; } }
  if (!best) return null; let w = sp; if (!three && !rope && Math.max(best.w, best.h) < 21) { three = true; w = Math.max(best.w, best.h) * 0.95; best = Object.assign(see(best.t, w), { t: best.t }); }
  if (rope) best.x = best.y = (W - N) / 2;
  const M = rope ? N : clamp(Math.ceil(Math.max(best.w, best.h) * 1.12 / 2) * 2, 26, N), x0 = Math.round(best.x + (N - M) / 2), y0 = Math.round(best.y + (N - M) / 2) - (M < N ? 1 : ICM_OX); // small art is cropped closer, to fill the button
  draw(best.t, w); const A = g.getImageData(x0, y0, M, M), a = A.data, BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], lit = best.l < 70, near = new Uint8Array(M * M); // near: how close to the art, 5 beside it to 0
  for (let i = 0; i < M * M; i++) if (a[i * 4 + 3] > 40) near[i] = 6; for (let q = 5; q > 0; q--) for (let i = 0; i < M * M; i++) if (!near[i] && ((i % M && near[i - 1] === q + 1) || ((i + 1) % M && near[i + 1] === q + 1) || near[i - M] === q + 1 || near[i + M] === q + 1)) near[i] = q;
  const R = [0.17, 0.3, 0.45, 0.6, 0.76].map(function (m) { return T.map(function (v) { return Math.min(240, (v * 0.92 + 10) * m * (lit ? 1.3 : 1) + (lit ? 30 : 4)); }); }); // the type's colour, lit from the middle and by the art; dark art goes over a lighter one
  for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) { const i = (y * M + x) * 4, d = hyp(x + 0.5 - M / 2, y + 0.5 - M * 0.44) / M, q = clamp(2.5 - d * 3.6 + near[i >> 2] * 0.36 + (mv.ult ? icoRay(x + 0.5 - M / 2, y + 0.5 - M * 0.44, Math.min(1, d * 3.4)) : 0) + (BY[(y & 3) * 4 + (x & 3)] / 16 - 0.5) * 0.9, 0, 4) | 0, al = Math.pow(a[i + 3] / 255, 0.6); for (let j = 0; j < 3; j++) a[i + j] = a[i + j] * al + R[q][j] * (1 - al); a[i + 3] = 255; }
  k.width = k.height = M; k.getContext('2d').putImageData(A, 0, 0); return (icmC[key] = k);
}
// How much there is to see in a frame (detail over flat colour, and most of it within N x N), and the N x N that shows
// most: { s, x, y, w, h: how big it all is, l: how light }.
function icmSee(D, W, N) {
  const row = new Float32Array((W + 1) * (W + 1)), L = function (i) { return D[i + 3] > 40 ? D[i] * 0.3 + D[i + 1] * 0.59 + D[i + 2] * 0.11 : 30; }; let x0 = W, x1 = -1, y0 = W, y1 = -1, lum = 0, cnt = 0;
  for (let y = 0; y < W; y++) { let q = 0; for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (D[i + 3] > 40) { const M = Math.max(D[i], D[i + 1], D[i + 2]), m = Math.min(D[i], D[i + 1], D[i + 2]), l = L(i), k = Math.max(x ? Math.abs(l - L(i - 4)) : 0, y ? Math.abs(l - L(i - W * 4)) : 0); q += 0.2 + (M - m) / 255 * 0.35 + Math.min(1, k / 80); lum += l; cnt++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } row[(y + 1) * (W + 1) + x + 1] = row[y * (W + 1) + x + 1] + q; } }
  if (!cnt) return null; const sum = function (x, y) { return row[(y + N) * (W + 1) + x + N] - row[y * (W + 1) + x + N] - row[(y + N) * (W + 1) + x] + row[y * (W + 1) + x]; }, span = function (a, b) { if (b - a + 1 <= N) { const v = clamp(Math.round((a + b + 1 - N) / 2), 0, W - N); return [v, v]; } return [Math.max(0, a), Math.min(W - N, b + 1 - N)]; }, X = span(x0, x1), Y = span(y0, y1), mx = (x0 + x1 + 1 - N) / 2, my = (y0 + y1 + 1 - N) / 2, tot = row[(W + 1) * (W + 1) - 1]; let b = null, bs = -1;
  for (let y = Y[0]; y <= Y[1]; y += 2) for (let x = X[0]; x <= X[1]; x += 2) { const q = sum(x, y), v = q * (1 - 0.006 * (Math.abs(x - mx) + Math.abs(y - my))); if (v > bs) { bs = v; b = { s: v * Math.pow(q / tot, 0.7), x: x, y: y, w: x1 - x0 + 1, h: y1 - y0 + 1, l: lum / cnt }; } }
  return b;
}
function icmRope(g, C, mv) { // a beam: the same light as in the match (js/beam.js), corner to corner
  const L = bmLook(mv), im = bmStrip(L[0], L[1], 9, 0), w = 88, h = im.height; g.save(); g.translate(C, C); g.rotate(-0.7854); const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.drawImage(im, 4, 0, w, h, -w, -h, w * 2, h * 2); g.imageSmoothingEnabled = sm; g.restore();
}
function icoEl(mv, first) { const c = document.createElement('canvas'); c.className = 'mico'; c.width = c.height = ICO_PX; c.setAttribute('aria-hidden', 'true'); return icoDraw(c, mv, first) ? c : null; }

// ----- the banners' icons (v130) -----
// Small pixel pictures, 11 x 11: '#' the banner's colour, '+' a light of it, '-' a shade of it. A dark outline is added.
const BICO = {
  tower: ['#.#.#.#.#', '#########', '-#######-', '..#####..', '..##+##..', '..#+++#..', '..##+##..', '..#####..', '.#######.', '---------'],
  crown: ['.........', '#...+...#', '##.###.##', '#########', '#+#####+#', '#########', '.........', '---------', '.#######.'],
  star: ['....#....', '...###...', '...#+#...', '#########', '.##+++##.', '..#####..', '..#####..', '.###.###.', '.#-...-#.'],
  clock: ['..#####..', '.#+++++#.', '#++++-++#', '#+++-+++#', '#+++-+++#', '#+++---+#', '#+++++++#', '.#+++++#.', '..#####..'],
  swords: ['#.......#', '##.....##', '.##...##.', '..##.##..', '...###...', '..##+##..', '-##...##-', '.-.....-.', '-.-...-.-'],
  up: ['....#....', '...###...', '..##+##..', '.##+++##.', '####+####', '...#+#...', '...#+#...', '...###...', '...---...'],
  flag: ['-#####...', '-########', '-#++#####', '-########', '-#####...', '-........', '-........', '-........', '---......'],
  coin: ['..#####..', '.#++###-.', '#+##-###-', '#+#-+-##-', '###-+-##-', '###-+-##-', '####-###-', '.######-.', '..-----..'],
  cloud: ['...###...', '..#+++#..', '.#+++++##', '#++++++++', '#########', '.........', '.-..-..-.', '-..-..-..'],
  gem: ['....#....', '...###...', '..#+###..', '.#++####.', '#+######-', '.######-.', '..####-..', '...##-...', '....-....'],
  ko: ['#.......#', '##.....##', '.##...##.', '..##.##..', '...+++...', '..##.##..', '.##...##.', '##.....##', '#.......#'],
  rain: ['....#....', '...##....', '...###...', '..##+##..', '.##+####.', '.#+####-.', '.#+####-.', '..####-..', '...--....'],
  sun: ['....#....', '.#.....#.', '...###...', '..#+++#..', '#.#+++#.#', '..#+++#..', '...###...', '.#.....#.', '....#....'],
  sand: ['..#####..', '.#++####-', '..####-..', '...-.....', '#####-...', '.++###-..', '...-.....', '.####-...', '..--.....'],
  fog: ['.........', '..#####..', '-........', '.#######.', '.......--', '#####+++.', '-........', '..######.', '.....--..'],
  gear: ['....#....', '.#.###.#.', '..#####..', '.###.###.', '###...###', '.###.###.', '..#####..', '.-.###.-.', '....-....'],
  shut: ['##...##', '###.###', '.#####.', '..###..', '.#####.', '###.###', '--...--'],
  find: ['..####....', '.#++..#...', '#+.....#..', '#+.....#..', '#......#..', '#......#..', '.#....#...', '..####-#..', '.......##-', '........-#'],
  evo: ['....+....', '....#....', '.#..#..#.', '..#...#..', '+##.#.##+', '..#...#..', '.#..#..#.', '....#....', '....+....']
};
const BICO_AT = Object.create(null);
function bico(k, c) {
  const id = k + c; let cv0 = BICO_AT[id]; if (cv0) return cv0; // one banner shows at a time, so each picture is kept and used again
  const G = BICO[k] || BICO.star, w = G[0].length, h = G.length;
  cv0 = document.createElement('canvas'); cv0.width = w + 2; cv0.height = h + 2; cv0.className = 'bico'; cv0.style.setProperty('--w', w + 2); const g = cv0.getContext('2d'), n = parseInt(c.slice(1).replace(/^(.)(.)(.)$/, '$1$1$2$2$3$3'), 16), q = [n >> 16, (n >> 8) & 255, n & 255];
  const tone = { '#': c, '+': 'rgb(' + q.map(function (v) { return Math.round(v + (255 - v) * 0.65); }) + ')', '-': 'rgb(' + q.map(function (v) { return Math.round(v * 0.62); }) + ')' };
  g.fillStyle = '#0b0f1d'; G.forEach(function (r, y) { for (let x = 0; x < w; x++) if (tone[r[x]]) { g.fillRect(x, y + 1, 3, 1); g.fillRect(x + 1, y, 1, 3); } });
  G.forEach(function (r, y) { for (let x = 0; x < w; x++) if (tone[r[x]]) { g.fillStyle = tone[r[x]]; g.fillRect(x + 1, y + 1, 1, 1); } });
  return (BICO_AT[id] = cv0);
}
// One of its own for a button that keeps it (the gear, a page's close button), where bico's is moved from banner to banner (v148).
function bicoEl(k, c) { const q = bico(k, c), o = document.createElement('canvas'); o.width = q.width; o.height = q.height; o.className = 'bico'; o.style.setProperty('--w', q.width); o.setAttribute('aria-hidden', 'true'); o.getContext('2d').drawImage(q, 0, 0); return o; }
