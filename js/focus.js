'use strict';
// ===== Keeping the fight in the clear (v143) =====
// On a phone the buttons, the stick and the panels lie over the battle, and at arm's length to the right of a Pokémon that
// shoots is just where the buttons stand: whoever you were fighting was behind them. So with touch controls the camera
// moves over while there is a fight, only as far as it takes to bring you and whoever you fight out from under them, and
// back when it is done. The view is tried a little way off to every side, a few times a second, and the best is where the
// least of anyone is hidden; staying put counts for something, so it doesn't hunt about.
const FC = { every: 6, near: 430, mx: 0.24, my: 0.2, nx: 8, ny: 5, w: 26, up: 74, dn: 8, me: 2.2, tgt: 3, foe: 1, far: 0.0006, turn: 0.003, ease: 0.1 }; // up: to the top of the health bar
let fcX = 0, fcY = 0, fcTX = 0, fcTY = 0, fcN = 0; // how far it has moved over and is to (screen pixels), and frames to the next look
// How much of the box l, t, r, b (0 to 1) is off a W x Hh screen or under the rectangles O.
function fcHid(O, W, Hh, l, t, r, b) {
  const all = (r - l) * (b - t); let a = all - Math.max(0, Math.min(r, W) - Math.max(l, 0)) * Math.max(0, Math.min(b, Hh) - Math.max(t, 0));
  for (let i = 0; i < O.length; i++) { const o = O[i], w = Math.min(r, o[2]) - Math.max(l, o[0]), h = Math.min(b, o[3]) - Math.max(t, o[1]); if (w > 0 && h > 0) a += w * h; } return Math.min(1, a / all);
}
// The best move over, [x, y] in screen pixels. L: who matters, { x, y (map), w: how much }; O: what is in the way; V: the
// view { W, H, z: its scale, x, y: its middle if it stays, x0, x1, y0, y1: how far that may go }; now: where it is moved to.
function fcBest(L, O, V, now) {
  let best = [0, 0], bs = 1e9; const look = function (sx, sy) {
    let c = Math.hypot(sx, sy) * FC.far + Math.hypot(sx - now[0], sy - now[1]) * FC.turn; if (c >= bs) return; const cx = Math.max(V.x0, Math.min(V.x1, V.x + sx / V.z)), cy = Math.max(V.y0, Math.min(V.y1, V.y + sy / V.z));
    for (let k = 0; k < L.length && c < bs; k++) { const u = L[k], x = (u.x - cx) * V.z + V.W / 2, y = (u.y - cy) * V.z + V.H / 2; c += u.w * fcHid(O, V.W, V.H, x - FC.w * V.z, y - FC.up * V.z, x + FC.w * V.z, y + FC.dn * V.z); }
    if (c < bs - 1e-9) { bs = c; best = [sx, sy]; }
  };
  look(0, 0); look(now[0], now[1]); // first where it would be and where it is: most of the rest cost more before anyone is counted
  for (let i = -FC.nx; i <= FC.nx; i++) for (let j = -FC.ny; j <= FC.ny; j++) look(i / FC.nx * FC.mx * V.W, j / FC.ny * FC.my * V.H);
  return best;
}
// Where you stand on the screen (v158): in the middle of what is clear. From the top of the screen to the bottom, down its
// middle, that is from the foot of the clock and the timers to the top of the buttons, if they reach that far in (they do
// on a phone held upright), or of the panel that offers a new move, while it is open. Before, you stood a tenth of a sideways phone's screen above its middle, to be clear of the
// thumbs, and whoever came at you from above was behind the clock. raw: the panels, [l, t, r, b]; W by H: the screen.
function fcBand(raw, W, H) {
  const e = H > W ? 0.32 : 0.4; let a = 0, b = H; for (let i = 0; i < raw.length; i++) { const r = raw[i], m = (r[1] + r[3]) / 2; if (r[2] < W * e || r[0] > W * (1 - e)) continue; if (m < H * 0.4) a = Math.max(a, r[3]); else if (m > H * 0.5) b = Math.min(b, r[1]); }
  return [a, b];
}
let fcL = 0, fcLOn = false; const FCB = [0, 0];
// How far below you the middle of the view is, in map units (less than 0: above). It slides when a panel comes or goes.
function fcLift() {
  const Q = fcBand(ctlRects().raw, vw, vh), to = (vh - Q[0] - Q[1]) / 2 / zoom; FCB[0] = Q[0]; FCB[1] = Q[1]; fcL += (to - fcL) * (fcLOn ? 0.06 : 1); fcLOn = true; return fcL;
}
// Each frame, from js/main.js render(): (bx, by) is where the camera is bound without it, its lean ahead of you included.
function fcStep(H, bx, by) {
  const on = document.body.classList.contains('touch') && !S.over && !H.dead && !H.air; if (paused) return;
  if (!on) fcTX = fcTY = 0;
  else if (!aimUI && --fcN <= 0) { fcN = FC.every; const L = []; // (while you aim, it holds still)
    S.mons.forEach(function (u) { if (u.team === H.team || u.dead || u === tgtMark || hidden(S, H.team, u)) return; const d = Math.hypot(u.x - H.x, u.y - H.y); if (d < FC.near) L.push({ x: u.x, y: u.y, w: FC.foe * (1 - 0.6 * d / FC.near) }); });
    if (tgtMark && !tgtMark.dead) L.push({ x: tgtMark.x, y: tgtMark.y, w: tgtMark.k === 'mon' || tgtMark.boss ? FC.tgt : FC.foe * 0.7 });
    if (!L.length) fcTX = fcTY = 0; else { L.push({ x: H.x, y: H.y, w: FC.me }); const R = camRoom();
      const q = fcBest(L, ctlRects().raw, { W: vw, H: vh, z: zoom, x: bx, y: by, x0: R.x0, x1: R.x1, y0: R.y0, y1: R.y1 }, [fcTX, fcTY]); fcTX = q[0]; fcTY = q[1]; } }
  fcX += (fcTX - fcX) * FC.ease; fcY += (fcTY - fcY) * FC.ease;
}
function fcReset() { fcX = fcY = fcTX = fcTY = fcN = 0; fcLOn = false; }
if (typeof module !== 'undefined') module.exports = { FC: FC, fcBand: fcBand, fcBest: fcBest, fcHid: fcHid };
