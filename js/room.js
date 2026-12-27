'use strict';
// ===== Elbow room (v149) =====
// In a brawl the match lets bodies stand closer than their sprites are wide, and never pushes Pokémon and minions off each
// other, so a fight on one spot was one heap: whose face, whose bar? Here everybody is drawn a few pixels aside until their
// neighbours can be told apart, minions giving way before Pokémon. You are drawn exactly where you are, always, and so are
// towers and anything in the air; a boss steps aside a little. Only the picture moves: the match keeps its own positions
// (roomIn puts the drawn ones in for the length of one drawing, roomOut puts the true ones back), so nothing about aim,
// reach or damage changes.
const ROOMK = {
  wide: 2.4,   // a body's half width, in its shadow's (js/main.js drawUnit). 1.6 until v168: two thirds of what it is, no more than the match keeps clear anyway
  tall: 15, vast: 22, // the widest a shadow counts for: a tall fighter is no wider for it, a boss is
  push: 0.25,  // how much of an overlap is made up each drawing
  home: 0.08,  // how much of the way back to the true place is made up each drawing
  step: 5,     // the most a body is moved in one, world units
  mon: 28, min: 40, boss: 16, // the furthest a Pokémon, a minion or a wild one, and a boss are drawn from where they are (14, 20 and 8 art pixels)
};
let ROOM = new WeakMap(), ROOMQ = [], ROOMT = [];
function roomR(h, big) { return Math.max(6, Math.min(big ? ROOMK.vast : ROOMK.tall, h * 0.42)) * ROOMK.wide; }
// One drawing's worth of making room. Q: bodies { x, y: true place, dx, dy: how far aside so far, r: half width, h: height, w:
// how readily it gives way (0: never), cap, n: any number of its own }. A body stands up from its feet, so whoever is in front
// hides as much of the ground behind it as it is tall. Two that overlap part whichever way clears sooner (v168): two of a
// size, as they stand; but a tall one steps to the side of a small one behind it, which no step forward would uncover.
function roomPush(Q) {
  const K = ROOMK, n = Q.length;
  for (let i = 0; i < n; i++) { const a = Q[i]; a.px = a.dx; a.py = a.dy; a.dx *= 1 - K.home; a.dy *= 1 - K.home; }
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = Q[i], b = Q[j], W = a.w + b.w; if (!W) continue;
    let x = b.x + b.dx - a.x - a.dx, y = b.y + b.dy - a.y - a.dy; const ox = a.r + b.r - Math.abs(x), oy = (y > 0 ? b.h : a.h) - Math.abs(y); if (ox <= 0 || oy <= 0) continue; // how far it is to the side, and to the front or back, until they are clear
    if (Math.abs(x) < 1) x = (a.n * 7 + b.n * 13) & 1 ? 1 : -1; if (Math.abs(y) < 1) y = a.n < b.n ? 1 : -1; // right on top of each other: any way will do, as long as it stays the same one
    const X = ox * ox, Y = oy * oy, k = K.push / (X + Y) / W, px = (x < 0 ? -ox : ox) * Y * k, py = (y < 0 ? -oy : oy) * X * k; a.dx -= px * a.w; a.dy -= py * a.w; b.dx += px * b.w; b.dy += py * b.w; }
  for (let i = 0; i < n; i++) { const a = Q[i]; let mx = a.dx - a.px, my = a.dy - a.py, m = hyp(mx, my); if (m > K.step) { a.dx = a.px + mx * K.step / m; a.dy = a.py + my * K.step / m; } m = hyp(a.dx, a.dy); if (m > a.cap) { a.dx *= a.cap / m; a.dy *= a.cap / m; } }
}
// The nearest whole art pixel, kept until the true value is well past half way to the next, so nobody trembles between two.
function roomSnap(was, v) { return Math.abs(v - was) > 1.5 ? Math.round(v / 2) * 2 : was; }
function roomIn(still) {
  const H = S.human, U = S.units; ROOMQ.length = 0; ROOMT.length = 0;
  for (let i = 0; i < U.length; i++) { const u = U[i]; if (u.dead || isStruct(u) || u.air || !seen(u.x, u.y, 90)) continue; const set = unitSet(u), mon = u.k === 'mon';
    let q = ROOM.get(u); if (!q) ROOM.set(u, q = { x: 0, y: 0, dx: 0, dy: 0, sx: 0, sy: 0, r: 0, h: 0, w: 0, cap: 0, n: u.id, u: u, f: 0 }); if (Math.abs(q.x - u.x) + Math.abs(q.y - u.y) > 80) { q.dx = q.dy = q.sx = q.sy = 0; } // a jump: it lands where it is
    q.x = u.x; q.y = u.y; const big = u.boss || u.ram || u.hb; q.r = roomR(set ? set.h : 20, big); q.h = (set ? set.h : 20) * 2; q.w = u === H ? 0 : big ? 0.3 : u.dash ? 0.2 : mon ? 1 : 3; q.cap = big ? ROOMK.boss : mon ? ROOMK.mon : ROOMK.min; ROOMQ.push(q); }
  if (!still) roomPush(ROOMQ);
  for (let i = 0; i < ROOMQ.length; i++) { const q = ROOMQ[i], u = q.u; if (!q.w) { q.dx = q.dy = q.sx = q.sy = 0; continue; }
    if (MAP.walls && (q.dx || q.dy) && blockedAt(MAP, u.x + q.dx, u.y + q.dy) && !blockedAt(MAP, u.x, u.y)) { q.dx *= 0.5; q.dy *= 0.5; } // not into the trees
    q.sx = roomSnap(q.sx, q.dx); q.sy = roomSnap(q.sy, q.dy); if (!q.sx && !q.sy) continue; ROOMT.push(q); u.x += q.sx; u.y += q.sy; }
}
function roomOut() { for (let i = 0; i < ROOMT.length; i++) { const q = ROOMT[i]; q.u.x = q.x; q.u.y = q.y; } }
// What happened to somebody is shown on them where they are drawn: a blow's sparks, a fall, a pick-up.
const ROOME = { burst: 1, impact: 1, die: 1, ko: 1, smite: 1, swing: 1, item: 1, orb: 0 };
function roomEv(e) {
  if (!ROOMT.length || !ROOME[e.t] || e.x === undefined || e.miss) return; let w = null, b = 34;
  for (let i = 0; i < ROOMT.length; i++) { const q = ROOMT[i], d = hyp(q.x - e.x, q.y - e.y); if (d < b) { b = d; w = q; } }
  if (w) { e.x += w.sx; e.y += w.sy; }
}
