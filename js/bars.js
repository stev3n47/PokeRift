'use strict';
// ===== Where the health bars go in a crowd (v150) =====
// A Pokémon's bar (its level, its status chips and the energy it carries with it) sits just over its head. In a crowd that
// is on top of somebody else: until v150 bars kept off each other only, so in a tight fight they lay across the very
// faces they were about, and jumped a whole bar's height the moment two met. Now each takes the free place nearest its
// own head: off the bars already placed first of all, then off everybody's head and shoulders (yours most of all), and
// glides there. (v168: right beside a head too, not only above it.) Yours never moves; a boss's comes next, then whoever stands nearest the front.
const BARK = {
  up: 44, dn: 2, side: [0, -4, 4, -8, 8, -12, 12, -18, 18, -26, 26], // how far up, down and to the sides it may go, art pixels
  bar: 60, head: 4, me: 9, hud: 8, // what a pixel over another bar, over somebody's head, over yours and under the timers costs
  far: 4, far2: 0.3, aside: 3,       // what each pixel away from its own head costs, more and more the further it goes: whose it is matters most
  graze: 14,                         // so few pixels over somebody's head don't count
  glide: 4,                          // the most it moves in a frame
  pad: 2, hold: 4,                   // a bar goes only to a place clear by this much (once it has moved), and stays put unless the new one is so many pixels nearer: so none trembles as people shuffle
};
function barHit(x0, y0, x1, y1, r) { const w = Math.min(x1, r[2]) - Math.max(x0, r[0]), h = Math.min(y1, r[3]) - Math.max(y0, r[1]); return w > 0 && h > 0 ? w * h : 0; }
// B: bars in order of importance, each { b: [x0, y0, x1, y1] at its usual place, h: its owner's head and shoulders the same
// way, me, fix: never moves, was, wasX: how far aside it was last time } and gets dy, dx. hud: the timers' box, or null. All
// in art pixels.
function barFit(B, hud) {
  const K = BARK, put = [], SD = K.side;
  for (let i = 0; i < B.length; i++) { const q = B[i], b = q.b, keep = K.hold * (K.far + 2 * K.far2 * Math.abs(q.was)); let best = 0, bx = 0, bc = Infinity;
    if (q.fix) { q.dy = q.dx = 0; put.push(b); continue; }
    for (let k = 0; k <= K.up + K.dn; k++) { const dy = k <= K.dn ? k : K.dn - k, ad = Math.abs(dy), cy = ad * (K.far + ad * K.far2); if (cy - (dy === q.was ? keep : 0) >= bc) { if (k > K.dn && -dy > -q.was) break; continue; }
      for (let n = 0; n < SD.length; n++) { const dx = SD[n], same = dy === q.was && dx === q.wasX, p = same || (!q.was && !q.wasX) ? 0 : K.pad; let c = cy + Math.abs(dx) * K.aside - (same ? keep : 0); if (c >= bc) continue;
        const x0 = b[0] + dx - p, y0 = b[1] + dy - p, x1 = b[2] + dx + p, y1 = b[3] + dy + p;
        for (let j = 0; j < put.length && c < bc; j++) c += barHit(x0, y0, x1, y1, put[j]) * K.bar;
        for (let j = 0; j < B.length && c < bc; j++) if (B[j].h) c += Math.max(0, barHit(x0, y0, x1, y1, B[j].h) - K.graze) * (B[j].me ? K.me : K.head);
        if (hud && c < bc) c += barHit(x0, y0, x1, y1, hud) * K.hud;
        if (c < bc) { bc = c; best = dy; bx = dx; } }
      if (bc <= -keep) break; }
    q.dy = best; q.dx = bx; put.push([b[0] + bx, b[1] + best, b[2] + bx, b[3] + best]); }
  return B;
}
let BARS = new WeakMap(); const BARQ = [];
// A bar's box in art pixels: badge, chips, energy, a boss's bounty and, over yours, the gold marker included.
function barBox(u, dy) {
  const x = Math.round(u.x / 2), y = Math.round(u.top / 2) - 3 + dy; if (u.k !== 'mon') { const w = isStruct(u) ? u.k === 'core' ? 25 : 20 : 22; return [x - w, y - (u.bounty || u.boss ? 11 : 1), x + w, y + 4]; }
  let n = u.cutT > S.t || u.cutBT > S.t ? 1 : 0; if (u.sts) for (let k = 1; k < u.sts.length; k++) if (u.sts[k] > 0) n++;
  return [x - 13 - String(u.lvl).length * 4 - 4, y - (u.energy > 0 ? 11 : 4) - (u === S.human ? 6 : 0), x + 14 + n * 14, y + 7];
}
function barLayout(list, hud) {
  const H = S.human; BARQ.length = 0; let mons = 0;
  for (let i = 0; i < list.length; i++) { const u = list[i], s = isStruct(u); if (u.k !== 'mon' && !u.boss && !s) continue; if (u.dec || u.dead || u.top === undefined || (u.camp !== undefined && denLate(u, S.t)) || (u.air && u.air.k === 'burrow')) continue; const x = u.x / 2, t = u.top / 2 + 4, h = (u.y - u.top) / 2;
    let q = BARS.get(u); if (!q) BARS.set(u, q = { u: u, at: 0, ax: 0, was: 0, wasX: 0, rf: -9, z: 1e9 }); if (RFN - q.rf > 2) q.at = q.ax = q.was = q.wasX = 0; q.rf = RFN; if (Math.abs(u.top - q.z) > 16) q.z = u.top; q.b = barBox(u, 0); q.h = s ? null : [x - h * 0.24, t, x + h * 0.24, t + h * 0.42]; q.me = u === H; q.fix = s || q.me; q.o = s ? 0 : q.me ? 1 : u.boss ? 2 : 3; if (!s) mons++; BARQ.push(q); }
  if (mons > 1) { BARQ.sort(function (a, b) { return a.o - b.o || b.z - a.z || a.u.id - b.u.id; }); /* z: how near the front, with some give, so two who are level don't trade places at every step */ barFit(BARQ, hud); } else for (let i = 0; i < BARQ.length; i++) BARQ[i].dy = BARQ[i].dx = 0;
  for (let i = 0; i < BARQ.length; i++) { const q = BARQ[i]; q.was = q.dy; q.wasX = q.dx; if (!paused) { q.at += barStep(q.dy - q.at); q.ax += barStep(q.dx - q.ax); } q.u.barDy = q.at; q.u.barDx = q.ax; }
}
// A bar that has moved away hangs on a thread from its owner's head: straight up, and across to the bar's near end if it is off
// to the side (v168). x: the middle of the head, top: its top, mid, Y: the bar's middle and top edge, w, h: its size.
function barThread(g, x, top, mid, Y, w, h) {
  const e = x < mid - (w >> 1) - 9 ? mid - (w >> 1) - 9 : x > mid + (w >> 1) + 1 ? mid + (w >> 1) + 1 : 0, y = e ? Y + 1 : Y + h + 1; // 9: the level's badge
  if (e) pxBox(g, Math.min(x, e), y, Math.abs(e - x) + 1, 1, 'rgba(16,22,36,.7)'); if (top - y > 1) pxBox(g, x, y + (e ? 1 : 0), 1, top - y - 1, 'rgba(16,22,36,.7)');
}
function barStep(d) { return Math.sign(d) * Math.min(Math.abs(d), BARK.glide, Math.max(1, Math.round(Math.abs(d) * 0.35))); }
