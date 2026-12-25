'use strict';
// ===== Move icons (v126) =====
// A picture for each move, on its button, its card and the upgrade picker: the move's own effect in the game (its look in
// js/movefx.js, or js/crossmoves.js for a crossover fighter), so the button shows what pressing it does. The pictures are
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
// The effect that stands for mv: { k, pal, g } (g: the ramp of its ground), or null. not: one to stay clear of, so that two
// moves on neighbouring buttons don't look the same when either has another part to show.
function icoOf(mv, not) {
  if (!mv || typeof PFX === 'undefined' || typeof XPAL === 'undefined') return null;
  if (mv.ico) return mv.ico;
  const X = XLOOK[mv.n]; if (X) return ICO_AT[X.k] === undefined ? null : { k: X.k, pal: X.pal, g: X.pal };
  const L = mLook(mv.n); if (!L) return null; const c = [], add = function (r) { const R = L[r]; if (R && ICO_AT[R.k] !== undefined) c.push({ k: R.k, pal: R.pal, g: PFX_GREY[PFX[R.k].s] ? R.pal : L.pal }); };
  let rs = ICO_ROLE[mv.k] || []; if (mv.k === 'dash' && L.dash && L.dash.k === 'charge') rs = ['hit', 'dash']; // most charges wear the same aura: what they do to whoever they hit says more
  rs.forEach(add); if (!c.length) ['hit', 'shot', 'blow', 'area', 'self'].forEach(add);
  return (not && c.find(function (x) { return x.k !== not.k || x.pal !== not.pal; })) || c[0] || null;
}
// The basic attack of a Pokémon of type t, which strikes up close or (far) shoots: its type's own swing or shot.
function icoBasic(t, far) {
  if (typeof MFX_TYPE === 'undefined' || !MFX_TYPE[t]) return null; const pal = /pal=(\w+)/.exec(MFX_TYPE[t])[1], L = mfxParse(MFX_TYPE[t], pal), R = far ? L.shot : L.blow;
  return R && ICO_AT[R.k] !== undefined ? { ico: { k: R.k, pal: R.pal, g: PFX_GREY[PFX[R.k].s] ? R.pal : pal } } : null;
}
function icoPic(I) {
  const key = I.k + ':' + I.pal + ':' + I.g; if (icoC[key]) return icoC[key]; if (!icoIm.ok) return null;
  const N = ICO_PX, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), n = ICO_AT[I.k]; g.drawImage(icoIm.im, (n % ICO_COLS) * N, Math.floor(n / ICO_COLS) * N, N, N, 0, 0, N, N);
  try {
    const im = g.getImageData(0, 0, N, N), a = im.data, lut = PFX_GREY[PFX[I.k].s] && XPAL[I.pal] ? xLut(I.pal, false) : null, R = (XPAL[I.g] || XPAL.cream || XPAL.white).slice(0, 4).map(function (h) { const v = parseInt(h.slice(1), 16); return [v >> 16, (v >> 8) & 255, v & 255]; }), BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4, d = Math.hypot(x - 15.5, y - 13) / 21, q = clamp(2.7 - d * 2.7 + (BY[(y & 3) * 4 + (x & 3)] / 16 - 0.5) * 0.9, 0, 3) | 0, B = R[q], al = a[i + 3] / 255; // the ground: the ramp's dark steps, dithered, lit from the middle
      let r = a[i], gg = a[i + 1], b = a[i + 2]; if (lut) { const j = r * 3; r = lut[j]; gg = lut[j + 1]; b = lut[j + 2]; }
      a[i] = Math.max(B[0], r) * al + B[0] * (1 - al); a[i + 1] = Math.max(B[1], gg) * al + B[1] * (1 - al); a[i + 2] = Math.max(B[2], b) * al + B[2] * (1 - al); a[i + 3] = 255; }
    g.putImageData(im, 0, 0);
  } catch (e) { return null; } // opened from disk: no icons, the names stay
  return (icoC[key] = c);
}
// Draws mv's icon on canvas c (32 pixels square), now or once the picture is in; then() says it is there. False: it has none.
function icoDraw(c, mv, not, then) {
  const I = icoOf(mv, not); if (!I) return null; c.width = c.height = ICO_PX; c.ico = I.k + I.pal;
  const go = function () { if (c.ico !== I.k + I.pal) return; const p = icoPic(I); if (!p) return; c.getContext('2d').drawImage(p, 0, 0); if (then) then(); };
  if (icoIm.ok) go(); else { icoIm.wait.push(go); icoLoad(); }
  return I;
}
function icoEl(mv, first) { const c = document.createElement('canvas'); c.className = 'mico'; c.width = c.height = ICO_PX; c.setAttribute('aria-hidden', 'true'); return icoDraw(c, mv, first ? icoOf(first) : null) ? c : null; }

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
  evo: ['....+....', '....#....', '.#..#..#.', '..#...#..', '+##.#.##+', '..#...#..', '.#..#..#.', '....#....', '....+....']
};
const BICO_AT = {};
function bico(k, c) {
  const id = k + c; let cv0 = BICO_AT[id]; if (cv0) return cv0; // one banner shows at a time, so each picture is kept and used again
  const G = BICO[k] || BICO.star, w = G[0].length, h = G.length;
  cv0 = document.createElement('canvas'); cv0.width = w + 2; cv0.height = h + 2; cv0.className = 'bico'; cv0.style.setProperty('--w', w + 2); const g = cv0.getContext('2d'), n = parseInt(c.slice(1).replace(/^(.)(.)(.)$/, '$1$1$2$2$3$3'), 16), q = [n >> 16, (n >> 8) & 255, n & 255];
  const tone = { '#': c, '+': 'rgb(' + q.map(function (v) { return Math.round(v + (255 - v) * 0.65); }) + ')', '-': 'rgb(' + q.map(function (v) { return Math.round(v * 0.62); }) + ')' };
  g.fillStyle = '#0b0f1d'; G.forEach(function (r, y) { for (let x = 0; x < w; x++) if (tone[r[x]]) { g.fillRect(x, y + 1, 3, 1); g.fillRect(x + 1, y, 1, 3); } });
  G.forEach(function (r, y) { for (let x = 0; x < w; x++) if (tone[r[x]]) { g.fillStyle = tone[r[x]]; g.fillRect(x + 1, y + 1, 1, 1); } });
  return (BICO_AT[id] = cv0);
}
