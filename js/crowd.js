'use strict';
// The Stadium's crowd (v164). js/arena.js paints it twice, seated (on the map) and on its feet (bg.cheer); bg.seats holds
// four numbers a fan: its head (x, y) in map units, its tier, and 1 on the near side. Until v164 it sat like a photograph
// between one big hit and the next. Now it is never quite still: here and there somebody gets up, claps and sits down
// again; every minute or so a wave runs once round the ground; at each end a few fans swing big flags. And it takes sides:
// a KO, an Ultimate or the hill taken brings that team's half to its feet, with the neutrals in the middle.
let cheer = 0, cheerX = 1000, cheerS = -1; // how loud it is, 0 to 1: on its feet above 0.25; where the cause was (map x); whose half (-1: everyone)
function cheerUp(v, x, s) { if (cheer < v || v >= 1) { cheerX = x; cheerS = s === 0 || s === 1 ? s : -1; } cheer = Math.max(cheer, v); }
const CWD = { bg: null, ord: null, pos: null, at: 0, dir: 1, lap: -1, wait: 1500, up: [], fl: [], LAP: 440, BAND: 0.034 };
// Each fan's place round the ground, 0 to 1, clockwise from the right, and the fans in that order.
function crowdRing(Q, W, H) {
  const n = Q.length / 4, a = new Float32Array(n), o = new Uint16Array(n), pos = new Float32Array(n);
  for (let i = 0; i < n; i++) { a[i] = (Math.atan2((Q[i * 4 + 1] - H / 2) / H, (Q[i * 4] - W / 2) / W) / 6.283185 + 1) % 1; o[i] = i; }
  o.sort(function (p, q) { return a[p] - a[q]; }); for (let i = 0; i < n; i++) pos[i] = a[o[i]]; return { ord: o, pos: pos };
}
// Who swings a flag: five at each end, spread down it, a few rows back.
function crowdFlags(Q, W, H) {
  const out = []; for (let s = 0; s < 2; s++) for (let j = 0; j < 5; j++) { const ty = H * (0.27 + j * 0.125), tx = s ? W - 150 - (j & 1) * 60 : 150 + (j & 1) * 60; let b = -1, bd = 1e9; for (let i = 0; i < Q.length; i += 4) { const d = Math.abs(Q[i] - tx) + Math.abs(Q[i + 1] - ty); if (d < bd) { bd = d; b = i; } } if (b >= 0) out.push({ x: Q[b], y: Q[b + 1], team: s, ph: j * 1.9 + s * 0.8, k: j % 2 }); }
  return out;
}
// The fan with number i on its feet: its own bit of the second picture, less the row where the next tier's hands would show.
function fanUp(i) { const Q = bg.seats, x = Q[i * 4] / 2 - 4, y = Q[i * 4 + 1] / 2 - 2; ctx.drawImage(bg.cheer, x, y, 8, 9, x * 2, y * 2, 16, 18); }
// The crowd on its feet while it is loud. It jumps in columns, each a little after the one nearer the cause, so the cheer
// runs out from the hit or the KO round the stadium (v118: everyone jumping at once read as a switch, not as people; motion
// from a shared cause, after pixelcore). In calm mode it just stands.
function drawCheer(t, x0, y0, x1, y1) {
  if (!bg.cheer || cheer <= 0.25) return;
  if (!paused) cheer = Math.max(0, cheer - 0.004);
  const kb = bg.width / MAP.W, C = 64, h = y1 - y0; if (cheerS === 0) x1 = Math.min(x1, MAP.W / 2 + 100); else if (cheerS === 1) x0 = Math.max(x0, MAP.W / 2 - 100); if (x1 <= x0) return;
  if (st.calm) { ctx.drawImage(bg.cheer, x0 * kb, y0 * kb, (x1 - x0) * kb, h * kb, x0, y0, x1 - x0, h); return; }
  for (let x = Math.floor(x0 / C) * C; x < x1; x += C) {
    if (Math.floor((t - Math.abs(x + C / 2 - cheerX) / 40) / 8) & 1) continue;
    const a = Math.max(x, x0), b = Math.min(x + C, x1); if (b > a) ctx.drawImage(bg.cheer, a * kb, y0 * kb, (b - a) * kb, h * kb, a, y0, b - a, h);
  }
}
// What it does of its own accord, each frame.
function drawCrowd(t) {
  const Q = bg.seats; if (!Q || !Q.length) return; if (CWD.bg !== bg) { CWD.bg = bg; const r = crowdRing(Q, MAP.W, MAP.H); CWD.ord = r.ord; CWD.pos = r.pos; CWD.fl = crowdFlags(Q, MAP.W, MAP.H); CWD.up.length = 0; CWD.lap = -1; CWD.wait = 1200; }
  if (!st.calm) {
    const loud = cheer > 0.25, U = CWD.up, most = [20, 14, 7, 0][QL] | 0; // here and there
    if (!paused && !loud && U.length < most && Math.random() < 0.3) for (let k = 0; k < 6; k++) { const i = (Math.random() * Q.length / 4) | 0; if (!seen(Q[i * 4], Q[i * 4 + 1], 0)) continue; U.push({ i: i, t: 0, n: 30 + (Math.random() * 70 | 0) }); break; }
    for (let k = U.length - 1; k >= 0; k--) { const u = U[k]; if (!paused) u.t++; if (u.t > u.n || loud) { U[k] = U[U.length - 1]; U.pop(); continue; } if (u.n > 70 || (u.t >> 3) & 1) fanUp(u.i); }
    // the wave
    if (!paused) { if (CWD.lap >= 0) { if (++CWD.lap > CWD.LAP) { CWD.lap = -1; CWD.wait = 2400 + (Math.random() * 1800 | 0); } } else if (!loud && --CWD.wait <= 0) { CWD.lap = 0; CWD.at = Math.random(); CWD.dir = Math.random() < 0.5 ? -1 : 1; } }
    if (CWD.lap >= 0 && !loud) { const P = CWD.pos, O = CWD.ord, n = P.length, m = CWD.at + CWD.dir * CWD.lap / CWD.LAP, w = CWD.BAND * Math.min(1, CWD.lap / 40, (CWD.LAP - CWD.lap) / 40); let a = ((m - w) % 1 + 1) % 1, lo = 0, hi = n; while (lo < hi) { const q = (lo + hi) >> 1; if (P[q] < a) lo = q + 1; else hi = q; }
      for (let k = 0, j = lo; k < n; k++, j++) { if (j >= n) { j -= n; a -= 1; } if (P[j] - a > 2 * w) break; const i = O[j]; if (seen(Q[i * 4], Q[i * 4 + 1], 0)) fanUp(i); } }
  }
  for (let i = 0; i < CWD.fl.length; i++) if (seen(CWD.fl[i].x, CWD.fl[i].y, 50)) bigFlag(CWD.fl[i], t);
}
// A flag swung from side to side over the heads: the cloth trails behind its pole and flops over where that turns back.
function bigFlag(f, t) {
  const mad = cheer > 0.25 && (cheerS < 0 || cheerS === f.team), sp = st.calm ? 0.012 : mad ? 0.12 : 0.045, q = t * sp + f.ph, th = Math.sin(q) * 0.62, X = Math.round(f.x / 2), Y = Math.round(f.y / 2) + 3, L = 25, sx = Math.sin(th), cy = Math.cos(th), INK = GRD.R.ink[f.team], c = f.k ? [7, 9, 5] : [5, 7, 3];
  for (let k = 0; k <= L + 1; k++) { ctx.fillStyle = k > L ? '#fff4c8' : k & 7 ? '#c9b48a' : '#8e7a56'; ctx.fillRect(Math.round(X + sx * k) * 2, Math.round(Y - cy * k) * 2, 2, 2); }
  const ext = -Math.cos(q) * 23, n = Math.round(Math.abs(ext)), s = ext < 0 ? -1 : 1, tx = X + sx * L, ty = Y - cy * L;
  for (let i = 0; i <= n; i++) { const w = Math.sin(i * 0.62 - t * (mad ? 0.32 : 0.16) + f.ph), x = Math.round(tx + s * (i + 1)), y = Math.round(ty + w * Math.min(1.6, i / 9) + i * 0.1), cl = w > 0.4 ? c[1] : w < -0.5 ? c[2] : c[0];
    ctx.fillStyle = inkHex(INK[cl]); ctx.fillRect(x * 2, y * 2, 2, 30); ctx.fillStyle = f.k ? (w < -0.5 ? '#cfc8b4' : '#f7f0dc') : inkHex(INK[Math.min(10, cl + 2)]); ctx.fillRect(x * 2, (y + 5) * 2, 2, 10); ctx.fillStyle = inkHex(INK[1]); ctx.fillRect(x * 2, (y + 14) * 2, 2, 2); }
}
const HEXW = new Map(); // a ramp's packed colour as a CSS one
function inkHex(v) { let h = HEXW.get(v); if (!h) HEXW.set(v, h = '#' + [v & 255, (v >> 8) & 255, (v >> 16) & 255].map(function (q) { return ('0' + q.toString(16)).slice(-2); }).join('')); return h; }
if (typeof module !== 'undefined') module.exports = { crowdRing: crowdRing, crowdFlags: crowdFlags, CWD: CWD };
