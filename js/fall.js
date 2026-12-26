'use strict';
// ===== Going down (v161) =====
// Whoever is beaten is knocked off their feet by the blow that did it: up and away from it, a minion spinning, down with a
// thump and a puff of the ground it lands on, then it comes apart pixel by pixel into light in its team's colour, which
// drifts up. Until v161 a minion stood where it was, went white and faded away, a wave of six like six lamps put out.
// Drawing only: the match has already taken them off the field. With "Fewer effects" on, nobody flies or spins.
const FALL = { min: { far: 40, up: 30, air: 17, bounce: 6, lie: 5, go: 20, motes: 5 }, mon: { far: 22, up: 18, air: 15, bounce: 5, lie: 10, go: 26, motes: 14 }, boss: { far: 0, up: 0, air: 0, bounce: 0, lie: 14, go: 44, motes: 34 } };
const FALLC = ['#a8d4ff', '#ffb8ae', '#ffe6a0']; // blue's, red's, a wild one's
let dying = [];
// Which way the last blow on somebody at (x, y) went: the shot or strike that landed there just now, or away from the
// nearest of the other side.
function fallWay(u, x, y) {
  let b = 70, w = null; for (let i = 0; i < IMPS.length; i++) { const q = IMPS[i], d = hyp(q.x - x, q.y - y), v = hyp(q.vx || 0, q.vy || 0); if (S.t - q.t < 12 && d < b && v > 0.5) { b = d; w = [q.vx / v, q.vy / v]; } } if (w) return w;
  b = 420; let n = null; S.units.forEach(function (m) { if (m.team === u.team || m.dead || m === u) return; const d = hyp(m.x - x, m.y - y) * (m.k === 'mon' ? 0.6 : 1); if (d < b && d > 1) { b = d; n = m; } });
  if (!n) return [-(u.fx || 0), -(u.fy || 0)]; const l = hyp(x - n.x, y - n.y) || 1; return [(x - n.x) / l, (y - n.y) / l];
}
function dieFx(e) {
  const u = unitById(e.id); if (!u || isStruct(u) || !seen(u.x, u.y) || hidden(S, S.human.team, u)) return; const set = unitSet(u); if (!set) return;
  const big = u.boss || u.ram || u.hb, K = big ? FALL.boss : u.k === 'mon' ? FALL.mon : FALL.min, x = Math.round(e.x / 2) * 2, y = Math.round(e.y / 2) * 2; let w = st.calm ? [0, 0] : fallWay(u, x, y), far = st.calm ? 0 : K.far;
  while (far > 4 && MAP.walls && blockedAt(MAP, x + w[0] * far, y + w[1] * far)) far -= 12; if (far < 4) far = 0; // not into the trees
  const air = st.calm ? 0 : K.air, faint = set.an.Faint ? Math.round(set.an.Faint.tot) : 0;
  dying.push({ dy: true, set: set, x: x, y: y, x0: x, y0: y, wx: w[0] * far, wy: w[1] * far * 0.75, up: air ? K.up : 0, air: air, K: K, row: u.row || 0, t0: S.t, big: big, c: FALLC[u.k === 'wild' ? 2 : u.team], spin: K === FALL.min && air > 0, at: air + Math.max(faint, st.calm ? 8 : K.bounce) + K.lie, lt: -1, T: 0, down: false, pn: undefined, pic: null });
  const d = dying[dying.length - 1]; d.T = d.at + K.go; if (dying.length > 24) dying.shift();
}
// Eight stages of coming apart: a mask of what is gone by then, in clumps of a few pixels.
const FALLN = 8, FALLW = 128, FALLM = [], FALLP = []; let fallA = null; // FALLP: pictures to use again
let fallV = null; // when each pixel goes, 0 to 1
function fallMask(n) {
  if (FALLM[n]) return FALLM[n]; const c = document.createElement('canvas'), W = c.width = c.height = FALLW, g = c.getContext('2d'), I = g.createImageData(W, W), D = I.data, m = 0.12 + 0.76 * (n + 1) / FALLN;
  if (!fallV) { fallV = new Float32Array(W * W); for (let y = 0, i = 0; y < W; y++) for (let x = 0; x < W; x++) fallV[i++] = gHash(x >> 1, y >> 1, 611) * 0.62 + gHash(x, y, 612) * 0.38; }
  for (let i = 0; i < W * W; i++) if (fallV[i] < m) D[i * 4 + 3] = 255; g.putImageData(I, 0, 0); return (FALLM[n] = c);
}
function fallCut(c, w, h) { if (!c) c = document.createElement('canvas'); if (c.width < w || c.height < h) { c.width = Math.max(c.width, w); c.height = Math.max(c.height, h); } else c.getContext('2d').clearRect(0, 0, w, h); return c; }
// d's frame with n of FALLN stages gone, what goes next already alight. Each stage is made once and kept (d.pic) while it
// lasts, three frames or more: made afresh on each, three minions coming apart cost more than all their team's sprites.
function fallApart(g, d, name, time, x, y, n) {
  const P = scPick(d.set, name, time, d.row), a = P.a, G = scGeo(a, d.set, x, y, 2), w = a.fw, h = a.fh;
  if (d.pn !== n) { d.pn = n; d.pic = fallCut(d.pic || FALLP.pop(), w, h); const o = d.pic.getContext('2d'); fallA = fallCut(fallA, w, h); const q = fallA.getContext('2d');
    for (let k = 0; k < 2; k++) { if (k) { q.clearRect(0, 0, w, h); q.drawImage(a.img, P.sx, P.sy, w, h, 0, 0, w, h); } else q.drawImage(scSil(a, P.sx, P.sy, d.c), 0, 0, w, h, 0, 0, w, h);
      if (n - 1 + k > 0) { q.globalCompositeOperation = 'destination-out'; const M = fallMask(n - 2 + k); for (let Y = 0; Y < h; Y += FALLW) for (let X = 0; X < w; X += FALLW) q.drawImage(M, X, Y); q.globalCompositeOperation = 'source-over'; }
      o.drawImage(fallA, 0, 0, w, h, 0, 0, w, h); } }
  g.drawImage(d.pic, 0, 0, w, h, G.x, G.y, G.w, G.h);
}
// Those whose time is up go, and leave their picture for the next.
function dyingLeft(t) { if (!dying.length) return dying; return (dying = dying.filter(function (d) { if (t - d.t0 < d.T && t >= d.t0) return true; if (d.pic && FALLP.length < 8) FALLP.push(d.pic); d.pic = null; return false; })); }
function drawDying(d, t) {
  const e = t - d.t0, K = d.K; if (e < 0 || e >= d.T) return; const fresh = !paused && d.lt !== t; d.lt = t;
  let z = 0, k = 1; if (e < d.air) { k = e / d.air; z = 4 * d.up * k * (1 - k); k = 1 - (1 - k) * (1 - k); } else if (d.air && e < d.air + K.bounce) { const b = (e - d.air) / K.bounce; z = 4 * d.up * 0.16 * b * (1 - b); }
  d.x = d.x0 + Math.round(d.wx * k / 2) * 2; d.y = d.y0 + Math.round(d.wy * k / 2) * 2; z = Math.round(z / 2) * 2; const x = d.x, y = d.y, F = d.set.an.Faint, g = ctx;
  if (fresh && d.air && e >= d.air && !d.down) { d.down = true; const n = K === FALL.min ? 4 : 7; if (groundAt(x, y) === 'water') emit('water', x, y, 3, n * 2, { spd: 1.8, up: 3, life: 26, s: 3.4, c: '#bfe6ff' }); else emit('dust', x, y + 2, 1, n, { spd: 1.8, up: 0.25, life: 20, s: 4.5 }); mdRing(x, y, 36, 1.2); } // a thump, or a splash
  const n = e < d.at ? 0 : 1 + Math.floor((e - d.at) / K.go * (FALLN - 0.001)); // the stage it is in, 1 to 8 g.globalAlpha = 0.3 * (1 - n / FALLN); g.fillStyle = '#000'; pxOval(g, x, y + 2, d.big ? 18 : 10, d.big ? 7 : 4); g.globalAlpha = 1;
  if (fresh && n && !st.calm && (e - d.at) % Math.max(1, Math.round(K.go / K.motes)) === 0) emit('magic', x, y, 4 + Math.random() * d.set.h * 1.2, 1, { spd: 0.35, up: 1.1, life: 30, s: 3.4, jx: d.set.h, c: d.c });
  const up = d.air && e < d.air, name = up || !F ? 'Hurt' : 'Faint', tm = up ? Math.min(e, 12) : F ? Math.min(e - d.air, F.tot - 1) : 20, row = up && d.spin ? (d.row + (e >> 1)) & 7 : d.row;
  if (n) fallApart(g, d, name, tm, x, y + 2, n); else scDraw(g, d.set, name, tm, row, x, y + 2 - z, 2, e < 4 ? '#ffffff' : e < 7 ? 'rgba(255,255,255,.45)' : null);
}
