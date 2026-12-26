'use strict';
// ===== Weight: feet on the ground, and a body that is hit (v137) =====
// What a Pokémon's own movement does to the ground under it, in that ground's colour (puff, js/blast.js): a puff off each
// footfall, on the very frame its walk puts the foot down, more under a big one; a skid when it turns on its heel or pulls
// up; a kick of dust as a dash goes off, a line of it behind and a longer skid where it stops; a ring of it and a shiver in
// the grass where one comes down. Until v137 a runner left one faint dot every ten ticks and a leap ended without a mark.
// Drawing only: it reads the unit and keeps its own notes in u.ws.
//
// rx: half its shadow's width in art pixels, which goes by its size. From HEAVY up it lands and treads like it.
const HEAVY = 15;
function stepFx(u, x, y, t, rx, set) {
  const q = u.ws, fly = u.M.lo === 'f' || u.M.lo === 'h', A = u.air, D = u.dash, W = set.an.Walk, ph = W ? Math.floor((u.wph || 0) / (W.tot / 2)) : 0, big = rx >= HEAVY;
  if (!q || t < q.t || t - q.t > 12) { u.ws = { t: t, ph: ph, air: A ? A.k : '', dash: !!D, run: 0, hx: u.fx, hy: u.fy, mv: u.moving }; return; } // new, or back in the picture
  if (t === q.t) return; q.t = t; // held by a hit-stop
  const s = 3 + Math.min(20, rx) * 0.16, gk = groundAt(x, y), wet = gk === 'water', back = Math.atan2(-u.fy, -u.fx);
  const dust = function (px, py, n, o) { if (!wet) { o.s = (o.s || 1) * s; emit('dust', px, py, 0, n, o); } else emit('water', px, py, 2, n, { spd: 1.4, up: 2, life: 18, s: 3, c: '#e8f6ff', dir: o.dir, arc: o.arc }); };
  if (D && !q.dash) { q.dx = D.dx; q.dy = D.dy; if (!fly) { dust(x, y + 4, big ? 7 : 5, { dir: Math.atan2(-D.dy, -D.dx), arc: 0.7, spd: 2.8, up: 0.5, life: 24, s: 1.35 }); mdRing(x, y, 40 + rx * 2, 1.4); } }
  else if (D && t % 3 === 0 && !st.calm) dust(x - D.dx * 0.8, y + 4, 1, { spd: 0.4, up: 0.3, life: 20, s: 1.15 });
  else if (!D && q.dash && !u.dead && !A) { const a = Math.atan2(q.dy || 0, q.dx || 1); dust(x, y + 4, big ? 6 : 4, { dir: a, arc: 0.55, spd: 2.4, up: 0.3, life: 22, s: 1.2 }); if (!wet) emit('debris', x, y + 4, 2, 2, { dir: a, arc: 0.6, spd: 2.4, up: 1.8, life: 18, s: 2, c: GBITS[gk][1] }); }
  if (D) q.ult = D.mv && D.mv.ult && u.udr && u.udr.D === D ? u.udr.q : null; else if (q.dash && q.ult) { if (!u.dead) ultStop(q.ult, x, y, q.dx || 1, q.dy || 0); q.ult = null; } // js/ults.js
  q.dash = !!D;
  if (A && !q.air && A.k !== 'burrow') { if (A.k !== 'pad') dust(x, y + 4, 5, { spd: 1.9, up: 0.2, life: 20, s: 1.2 }); }
  else if (!A && q.air && q.air !== 'burrow' && q.air !== 'pad' && !u.dead) { // back on the ground (a launch pad's landing has its own picture)
    if (wet) dust(x, y, 10, {}); else { spr('dust', x, y + 4, rx < 11 ? 0.7 : big ? 1.3 : 0.9); emit('debris', x, y + 2, 3, big ? 6 : 3, { spd: 2.2, up: 2.6, life: 24, s: 2.5, jx: 14, c: GBITS[gk][1] }); }
    mdRing(x, y, 60 + rx * 3, big ? 2.4 : 1.6); if (st.shake && big) trauma = Math.max(trauma, 0.2); }
  q.air = A ? A.k : '';
  if (A || D || fly) { q.ph = ph; q.run = 0; q.mv = u.moving; q.hx = u.fx; q.hy = u.fy; return; }
  if (u.moving) {
    if (q.run > 8 && u.fx * q.hx + u.fy * q.hy < -0.3) { dust(x + q.hx * 6, y + 4 + q.hy * 4, 3, { dir: Math.atan2(q.hy, q.hx), arc: 0.5, spd: 1.7, up: 0.2, life: 20 }); q.run = 0; } // turned on its heel
    q.hx += (u.fx - q.hx) * 0.3; q.hy += (u.fy - q.hy) * 0.3; q.run++;
    if (ph !== q.ph && !wet && !st.calm) { // a foot comes down, left and right by turns
      const sd = ph & 1 ? 1 : -1, px = x - u.fx * 5 - u.fy * sd * rx * 0.5, py = y + 3 - u.fy * 3 + u.fx * sd * rx * 0.25;
      if (gk === 'grass' || gk === 'turf') { emit('leaf', px, py, 1, big ? 3 : 2, { dir: back, arc: 0.8, spd: 0.9, up: 1.5, life: 15, s: 2.4, c: GBITS[gk][ph & 1] }); if (big) dust(px, py, 1, { dir: back, arc: 0.4, spd: 0.5, up: 0.1, life: 17 }); }
      else { dust(px, py, 1, { dir: back, arc: 0.4, spd: 0.6, up: 0.15, life: 18 }); if (big) { dust(px, py, 1, { spd: 0.8, up: 0.1, life: 18, s: 0.8 }); emit('debris', px, py, 1, 1, { dir: back, arc: 0.9, spd: 1.2, up: 1.6, life: 14, s: 2, c: GBITS[gk][1] }); } } }
  } else { if (q.mv && q.run > 14) dust(x + q.hx * 7, y + 4 + q.hy * 4, 2, { dir: Math.atan2(q.hy, q.hx), arc: 0.5, spd: 1.1, up: 0.1, life: 17, s: 0.9 }); q.run = 0; } // pulled up
  q.ph = ph; q.mv = u.moving;
}
// A dash move under way: a bow wave in the move's colours pushed ahead of the body, two shapes by turns, and hard streaks
// torn off behind it. (Until v137 it wore the ball of light a beam gathers, which hung by its head like a shot to dodge.)
function rushFx(u, x, y, t, rx) {
  if (u.dash.mv.ult && typeof ultRush === 'function' && !XLOOK[u.dash.mv.n]) return ultRush(u, x, y, t, rx); // an Ultimate has a shape of its own (js/ults.js)
  const D = u.dash, l = Math.hypot(D.dx, D.dy) || 1, c = D.dx / l, s = D.dy / l, ty = D.mv.t, r = Math.max(13, Math.min(24, rx * 1.15)) * (D.mv.ult ? 1.3 : 1) * (t & 2 ? 1 : 1.12), X = x + c * r * 0.9, Y = y - 14 + s * r * 0.7;
  const P = function (g, col, k, o, a) { const q = []; for (let i = 0; i < a.length; i += 2) { const u = a[i] * r * k + o * r, v = a[i + 1] * r * k; q.push(X + c * u - s * v, Y + s * u + c * v); } g.fillStyle = col; pxPoly(g, q); }, W = [0.95, 0, 0.7, 0.75, -0.1, 1.35, -1.1, 1.8, -0.15, 0.95, 0.3, 0, -0.15, -0.95, -1.1, -1.8, -0.1, -1.35, 0.7, -0.75];
  P(gA, TDK[ty], 1.12, 0, W); P(gA, xCol(D.mv), 1, 0, W); P(gA, TLT[ty], 0.82, 0.14, W); P(gL, '#ffffff', 0.62, 0.32, W); light(x, y, 90, TRGB[ty], 0.35);
  for (let i = 0; i < 4; i++) { const o = (i - 1.5) * r * 0.62, h = (t * 5 + i * 17) % 23, b = r * 0.9 + h, e = b + 20 + (i * 13 + t * 3) % 24; gA.fillStyle = i & 1 ? TLT[ty] : xCol(D.mv); pxSeg(gA, x - c * b - s * o, y - 14 - s * b + c * o, x - c * e - s * o, y - 14 - s * e + c * o, i & 1 ? 1 : 2); }
}
// A body struck: solid white for WHITE frames, then paler as it recoils, so you see the Pokémon take it. A blow's hit-stop
// used to hold the whole white shape for all of its frames, and a beam, which hurts every five ticks, kept its target a
// white cut-out from start to finish: a blow within HITGAP ticks of the last one only pales it, steadily. So does one
// within WHITEGAP of the last white (v149): a boss with a team on it was blinking white four times a second, a third of
// the screen at once. Nobody now flashes more than two and a half times in one, and the big ones never turn solid white,
// nor does anyone with "Fewer effects" on or reduced motion asked for. And in a crowd only two at a time do (v159), you and
// whoever you attack always among those who may: a blast that caught five left five white holes in the picture.
const WHITE = 3, HITGAP = 14, WHITEGAP = 24, WHITES = 2, WHN = [];
function whiteRoom(u, t) { // room for one more white body at this moment?
  if ((typeof S !== 'undefined' && S && u === S.human) || (typeof tgtMark !== 'undefined' && u === tgtMark && u)) return true; while (WHN.length && (t - WHN[0] > 5 || WHN[0] > t)) WHN.shift(); if (WHN.length >= WHITES) return false; WHN.push(t); return true;
}
function hitWash(u, t) {
  const f = u.flash || 0, was = u.wf || 0; if (f > was || (f && t < u.wt)) { const soft = (u.wt !== undefined && t >= u.wt && t - u.wt < HITGAP && f >= 5) || (u.wb !== undefined && t >= u.wb && t - u.wb < WHITEGAP) || st.calm, full = !soft && !u.boss && !u.ram && !u.hb && !whiteRoom(u, t); u.wn = soft ? WHITE + 3 : full ? WHITE : 0; if (!soft && !full) u.wb = t; u.wt = t; } u.wf = f; if (f < 2) return null; if (!paused) u.wn++;
  return u.wn <= WHITE && f > 3 ? u.boss || u.ram || u.hb ? 'rgba(255,255,255,.5)' : '#ffffff' : u.wn <= WHITE + 3 ? u.boss || u.ram || u.hb ? 'rgba(255,255,255,.22)' : 'rgba(255,255,255,.55)' : f > 4 ? 'rgba(255,255,255,.22)' : null;
}
