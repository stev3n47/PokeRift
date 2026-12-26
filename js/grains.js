'use strict';
// ===== What a hit throws off, drawn as what it is (v161) =====
// Flame, water, ice, lightning, magic and shadow left every blow as plain squares one or two art pixels wide: white dots
// for water, pale boxes for ice, black specks for a ghost's. Stones, leaves, straw and dust had pictures by then
// (js/fx.js, js/blast.js); these are the rest. A lick of flame starts as a hot bead, stretches, splits and leaves an ember;
// a drop has a round head and a tail and breaks into a little crown where it lands; ice is slivers with a lit side that
// tumble, lie and glint; lightning jumps from one crooked spark to the next; a fairy's magic twinkles as stars, a mind's
// spreads as rings, poison as bubbles, a dragon's burns; a ghost's flame is dark inside with a pale rim. js/fx.js moves
// them, as before, and asks grain() for their picture.
//
// Every shape is rows of digits, one an art pixel: which of its palette's colours, '.' for none. A set of shapes is painted
// once for each palette it is used with, each shape also turned the other way round, all on one shared sheet: hundreds are
// drawn a frame, and the browser draws them fastest from one picture. A particle looks its place up once and keeps it.
const GRNS = {
  flame: { // by size, then by age
    S: ['...|.1.|101|.1.|...', '.2.|.2.|212|202|.2.', '.3.|..3|.3.|323|.3.', '...|.4.|...|.4.|...', '...|...|.5.|...|...'],
    M: ['.....|.111.|10001|10001|10001|.111.|.....', '..2..|.22..|.212.|21012|20002|21012|.222.', '..3..|...3.|.323.|32123|32123|.323.|..3..', '.4...|..4..|..44.|.434.|.434.|..4..|.....', '..5..|.....|.4...|..5..|.....|.....|.....'],
    L: ['.......|..111..|.10001.|1000001|1000001|1000001|.10001.|..111..|.......', '...2...|..22...|..212..|.22112.|.210112|2100012|2100012|.21012.|..222..', '..3....|..33...|...33..|.3.323.|.33223.|3322123|3211123|.32123.|..333..', '...4...|..4....|..44...|.4.43..|.4334..|.43234.|.43334.|..444..|.......', '...5...|.......|..4....|..45...|.4..5..|.......|...5...|.......|.......'],
  },
  drop: { up: ['.1.|102|.23|.3.', '.11.|1022|1223|.223|..3.|..3.'], down: ['.2.|.12|102|.3.', '.2..|.12.|.122|1022|1223|.33.'], crown: ['.1.0.|2.1.2|.222.', '1...1|.....|2.2.2'] }, // small and larger
  ice: { S: ['0.|01|12|.3', '..0|012|23.', '.00.|1123', '0..|012|.23'], M: ['.0.|011|012|012|123|123|.3.', '....00|...012|..0123|.0123.|0123..|.33...', '..0001.|0111223|.22333.', '00....|011...|.0123.|..0123|...123|....33'], glint: ['.0.|000|.0.'] }, // upright, leaning, flat, leaning the other way
  bolt: { S: ['..0|.0.|001|.0.|1..', '0..|.0.|100|.0.|..1', '.0.|0..|.01|..0|.1.'], M: ['...0.|..01.|.01..|.0001|..01.|.01..|.1...', '.1...|.01..|..01.|1000.|.01..|..01.|...1.', '..1..|10...|.001.|...0.|.0011|1....|.....'] },
  star: { S: ['.1.|101|.1.', '1'], M: ['..2..|..1..|21012|..1..|..2..'], L: ['...2...|...1...|..202..|2100012|..202..|...1...|...2...'] },
  ring: { S: ['.1.|1.1|.1.', '.1.|101|.1.'], M: ['.212.|2...2|1.0.1|2...2|.212.', '.2.1.|2...2|.....|1...2|.2.2.'], L: ['..212..|.2...2.|2.....2|1..0..1|2.....2|.2...2.|..212..', '..2.2..|.2.....|2.....2|.......|2.....1|.....2.|..1.2..'] },
  bub: { S: ['.1.|1.2|.2.'], M: ['.11.|10.2|1..2|.22.'], L: ['..11..|.0..2.|10...2|1....2|.2..2.|..22..'], pop: ['1.1|...|2.2', '..1..|1...2|.....|2...1|..2..'] },
};
// Where each shape lies on its set's sheet: { x, w, h, m: rows }. A shape's mirror image is on the row below it.
const GRNP = {}, GRNC = new Map(), GRNW = 256, GRNH = 768; let grnA = null, grnG = null, grnX = 0, grnY = 0, grnR = 0, grnN = 0;
(function () {
  Object.keys(GRNS).forEach(function (k) { const S = GRNS[k], O = GRNP[k] = { w: 0, h: 0 }; Object.keys(S).forEach(function (q) { O[q] = S[q].map(function (s) { const m = s.split('|'), o = { x: O.w, w: m[0].length, h: m.length, m: m }; O.w += o.w; O.h = Math.max(O.h, o.h); return o; }); }); });
})();
// Where a set's shapes in palette C are on the sheet: { set, x, y, n: which sheet it is (a full one is started again) }.
function grainSheet(set, id, C) {
  const key = set + id; let q = GRNC.get(key); if (q) return q; const O = GRNP[set], H = O.h * 2;
  if (!grnA) { grnA = document.createElement('canvas'); grnA.width = GRNW; grnA.height = GRNH; grnG = grnA.getContext('2d'); }
  if (grnX + O.w > GRNW) { grnX = 0; grnY += grnR; grnR = 0; } if (grnY + H > GRNH) { grnG.clearRect(0, 0, GRNW, GRNH); GRNC.clear(); grnX = grnY = grnR = 0; grnN++; }
  q = { set: set, x: grnX, y: grnY, h: O.h, n: grnN }; grnX += O.w; grnR = Math.max(grnR, H); GRNC.set(key, q);
  Object.keys(GRNS[set]).forEach(function (k) { O[k].forEach(function (s) { s.m.forEach(function (r, y) { for (let x = 0; x < s.w; x++) if (r[x] !== '.') { grnG.fillStyle = C[r[x]]; grnG.fillRect(q.x + s.x + x, q.y + y, 1, 1); grnG.fillRect(q.x + s.x + s.w - 1 - x, q.y + O.h + y, 1, 1); } }); }); }); return q;
}
function grainPut(g, S, s, x, y, flip) { g.drawImage(grnA, S.x + s.x, flip ? S.y + S.h : S.y, s.w, s.h, (Math.round(x / 2) - (s.w >> 1)) * 2, (Math.round(y / 2) - (s.h >> 1)) * 2, s.w * 2, s.h * 2); }
// Palettes. Flame goes white, yellow, orange, red; a colour of its own (c) or a type's does the same in its hue. Shadow is
// the other way about: the dark is inside.
const GSHC = {}, GDRC = Object.create(null), GMAC = Object.create(null);
function hueRamp(c) { return ['#ffffff', mix(c, 0.62), mix(c, 0.25), c, mix(c, -0.3), mix(c, -0.55)]; }
function shadeRamp(ty) { return ty === 16 ? ['#120a18', '#2c1a34', '#5a3560', '#c79ad0', '#6d4478', '#2c1a34'] : ['#1a1024', mix(TCOL[ty], -0.55), TCOL[ty], mix(TCOL[ty], 0.6), TCOL[ty], mix(TCOL[ty], -0.4)]; }
const GRN = { fire: 1, water: 1, plip: 1, ice: 1, elec: 1, magic: 1, shade: 1, bub: 1 };
const GMAG = []; GMAG[T_POISON] = 'bub'; GMAG[13] = 'ring'; GMAG[15] = 'flame'; // what a type's magic looks like: stars, unless it says otherwise here
// The set and palette a particle is drawn with.
function hexOf(c) { return c[0] === '#' ? c : '#' + c.match(/\d+/g).slice(0, 3).map(function (v) { return (256 + Math.round(+v)).toString(16).slice(1); }).join(''); } // (the paler and deeper tones are kept as rgb)
function grainOf(p, kd) {
  const c = p.c && hexOf(p.c);
  if (kd === 'fire') return c ? grainSheet('flame', c, GMAC[c] || (GMAC[c] = hueRamp(c))) : grainSheet('flame', 'f', RAMP.fire);
  if (kd === 'shade') return grainSheet('flame', 's' + p.ty, GSHC[p.ty] || (GSHC[p.ty] = shadeRamp(p.ty)));
  if (kd === 'ice') return grainSheet('ice', 'i', RAMP.ice); if (kd === 'elec') return grainSheet('bolt', 'e', RAMP.elec2);
  const m = kd === 'water' || kd === 'plip' ? 'drop' : kd === 'bub' ? 'bub' : !c && GMAG[p.ty] || 'star', q = c || (m === 'drop' ? '#6ab4f0' : m === 'bub' ? hexOf(TLT[p.ty]) : TCOL[p.ty]);
  return m === 'drop' || m === 'bub' ? grainSheet(m, q, GDRC[q] || (GDRC[q] = ['#ffffff', mix(q, 0.45), q, mix(q, -0.38)])) : grainSheet(m, q, GMAC[q] || (GMAC[q] = hueRamp(q)));
}
function grain(p, k, kd, y) {
  const g = gA, n = p.max | 0, a = p.max - p.life | 0; let S = p.gs; if (!S || S.n !== grnN) S = p.gs = grainOf(p, kd); const m = S.set, O = GRNP[m], x = p.x;
  if (m === 'flame') return grainPut(g, S, (p.s < 2.6 ? O.S : p.s < 3.9 ? O.M : O.L)[Math.min(4, (1 - k) * 5 | 0)], x, y - 2, ((a >> 2) + n) & 1);
  if (m === 'drop') { if (kd !== 'plip') return grainPut(g, S, (p.vz > 0.3 ? O.up : O.down)[p.s > 2.3 ? 1 : 0], x, y, p.vx < 0); return grainPut(g, S, O.crown[k > 0.5 ? 0 : 1], x, p.y - 2, false); }
  if (m === 'ice') { if (p.z > 0.5 || p.f === undefined) p.f = (n + (a >> 2)) & 3; if (k < 0.3 && (a & 3) < 2) { if (k > 0.12 && n & 1) grainPut(g, S, O.glint[0], x, y, false); return; } return grainPut(g, S, (p.s > 2.5 ? O.M : O.S)[p.f], x, y, false); }
  if (m === 'bolt') return grainPut(g, S, (p.s > 2.3 ? O.M : O.S)[(n + (a >> 1)) % 3], x, y, n & 1);
  if (m === 'bub') { if (k < 0.12) return grainPut(g, S, O.pop[p.s < 3.6 ? 0 : 1], x, y, n & 1); return grainPut(g, S, (p.s < 2.6 ? O.S : p.s < 3.6 ? O.M : O.L)[0], x + Math.sin(a * 0.2 + n) * 2, y, false); }
  if (m === 'ring') return grainPut(g, S, (k > 0.8 ? O.S : k > 0.45 || p.s < 3.9 ? O.M : O.L)[k > 0.8 || k < 0.28 ? 1 : 0], x, y, n & 1);
  const w = (a + n) % 9, z = p.s < 2.7 ? 0 : p.s < 3.9 ? 1 : 2, t = k > 0.86 || k < 0.16 ? 0 : w >= 3 && w < 6 ? z - 1 : z; grainPut(g, S, k < 0.1 ? O.S[1] : t > 1 ? O.L[0] : t > 0 ? O.M[0] : O.S[0], x, y, false); // a star twinkles
}
