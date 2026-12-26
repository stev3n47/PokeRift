'use strict';
// ===== The shop's stall (v147) =====
// The held items' shop is a market stall: a striped awning in your team's colour, a counter with a bell and a lantern, goods
// on a shelf, and Kecleon, who waves as you walk up, hops when you buy, nods when you sell and says what you need to know
// (where you can buy, what the next item of your build is short of). Drawn in the world's own pixels, about 15 pictures a
// second and only while the shop is open. With reduced motion, or Fewer effects, it is one still picture.
// main.js drawShop builds the shop round it: stallBox() is its place, stallTick(...) runs each time the shop is looked at.
const STL = { dex: 352, awn: 9, top: 7, kx: 24, min: 26, max: 50, hop: 16, thank: 2600,
  wall: ['#1a121e', '#2a1c29', '#38262f'], wood: ['#3a2322', '#5a392d', '#7d5338', '#b27c48', '#dcab68'], cream: ['#fff6dc', '#f0e0b8', '#c6b086'], edge: '#120b14',
  // a potion, an orb and a berry for the shelf: o the outline, a A d w their colour, light, dark and shine, c cork, g leaf
  pics: { potion: ['..cc..', '..oo..', '.oAao.', 'oAwaao', 'oaaado', 'oaaddo', '.oooo.'], orb: ['.oooo.', 'oAAaao', 'oAwaao', 'oaaado', 'oaaddo', '.oooo.'], berry: ['...g..', '.oogo.', 'oAaaao', 'oAaado', 'oaaddo', '.oooo.'] },
  goods: [['potion', '#b06ae0'], ['berry', '#f0605a'], ['orb', '#4ab8f0'], ['potion', '#58c86a'], ['orb', '#f0a040'], ['berry', '#6a8cf0']],
  bell: ['..y..', '.yYy.', '.yyd.', 'yyydd', 'ooooo'] };
// How far up a hop is, `f` ticks in: a quick push off, a landing a little lower than it stood, and still again.
function stallHop(f) { if (f < 0 || f > STL.hop + 4) return 0; if (f > STL.hop) return -1; const k = f / STL.hop; return Math.round(4 * k * (1 - k) * 7); }
// A coin's place on the counter `f` ticks after it was paid: it drops, bounces twice, lower each time, and lies there.
function stallCoin(i, f) { f -= i * 3; if (f < 0) return null; const x = i * 5 + Math.min(12, f) * 0.35; let y = 0; if (f < 9) y = 15 * (1 - (f / 9) * (f / 9)); else if (f < 19) { const k = (f - 9) / 10; y = 4 * k * (1 - k) * 5; } else if (f < 25) { const k = (f - 19) / 6; y = 4 * k * (1 - k) * 2; } return [Math.round(x), Math.round(y)]; }
// What Kecleon says. o: { sh: you can buy here, duel, next: the next item's name, cost, coin, full: nothing left to buy }
function stallLine(o) {
  if (!o.sh) return o.duel ? 'I sell during each round\'s countdown.' : 'Buy at your base, or while knocked out.';
  if (o.next) return o.coin >= o.cost ? (o.first ? 'Welcome! ' : '') + 'The ' + o.next + ' would suit you.' : '₽' + (o.cost - o.coin) + ' more for the ' + o.next + '.';
  return 'You have the best I sell!';
}
let stl = null;
function stallBox() {
  if (!stl) { const b = el('div', 'stall'), c = el('canvas'), s = el('p', 'say'); c.setAttribute('aria-hidden', 'true'); b.appendChild(c); b.appendChild(s); stl = { b: b, c: c, g: c.getContext('2d'), s: s, line: '', W: 0, H: 0, k: 0, L: null, n: -1, an: 'Idle', at: 0, hop: -1e9, pay: -1e9, hush: 0, fly: null, col: '' }; }
  return stl.b;
}
function stallAct(an) { if (stl) { stl.an = an; stl.at = performance.now(); } }
// The shop opens (Kecleon waves), something is bought (k), or sold.
function stallOpen() { stallBox(); stl.first = true; stl.hush = 0; stallAct('Pose'); }
function stallSold() { if (!stl) return; stallAct('Nod'); stallSay('A deal!', true); }
function stallBuy(k, l) {
  if (!stl || $('shop').classList.contains('hid')) return; const now = performance.now(), q = ['Thank you!', 'A fine choice!', 'Come again!'][(stl.nth = (stl.nth | 0) + 1) % 3]; stl.first = false; stl.hop = stl.pay = now; stallAct('Pose'); stallSay(l > 1 ? 'Tier ' + l + ' now. ' + q : q, true);
  const from = Array.prototype.find.call($('shop').querySelectorAll('.buynext .ico, .list .ico'), function (e) { return e.dataset.ik === k; }); stl.fly = from ? { k: k, r: from.getBoundingClientRect(), t: now } : null; // it flies to its slot once the shop is drawn again
}
function stallSay(t, hold) { const now = performance.now(); if (!hold && now < stl.hush) return; if (hold) stl.hush = now + STL.thank; if (t === stl.line) return; stl.line = t; stl.s.textContent = t; stl.s.classList.remove('pop'); void stl.s.offsetWidth; stl.s.classList.add('pop'); }
function stallFly() {
  const f = stl.fly; stl.fly = null; if (!f || performance.now() - f.t > 400 || kyStill.matches || st.calm) return; const to = Array.prototype.find.call($('shop').querySelectorAll('.slots .ico'), function (e) { return e.dataset.ik === f.k; }); if (!to || !to.animate) return;
  const r = to.getBoundingClientRect(), c = itemIcon(f.k, 'fly'), dx = f.r.left - r.left, dy = f.r.top - r.top; c.style.left = r.left + 'px'; c.style.top = r.top + 'px'; $('battle').appendChild(c);
  const a = c.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px) scale(1)' }, { transform: 'translate(' + dx * 0.45 + 'px,' + (dy * 0.45 - 26) + 'px) scale(1.35)', offset: 0.55 }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.3,0,.6,1)' }); a.onfinish = a.oncancel = function () { c.remove(); };
}
function stallPx(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
function stallPic(g, P, x, y, C) { P.forEach(function (r, j) { for (let i = 0; i < r.length; i++) if (C[r[i]]) stallPx(g, x + i, y + j, 1, 1, C[r[i]]); }); }
function stallTone(h) { const a = kyInt(h), f = function (v) { return '#' + ((v & 255) << 16 | (v >> 8 & 255) << 8 | v >> 16 & 255 | 1 << 24).toString(16).slice(1); }; return { o: STL.edge, a: h, A: f(kyMix(a, 0xffffffff, 0.45)), d: f(kyMix(a, 0xff24101c, 0.45)), w: '#ffffff', c: '#c9a06a', g: '#6cc04a' }; }
// Its still parts, painted when its size or your team changes: what is behind Kecleon (twice, for the lantern's flicker), the
// counter, and the awning.
function stallPaint(W, H, col) {
  const mk = function (w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, D = STL.wood, cy = H - STL.top, bk = [0, 1].map(function (v) {
    const c = mk(W, H), g = c.getContext('2d'); stallPx(g, 0, 0, W, H, STL.wall[1]); for (let x = 3; x < W; x += 11) { stallPx(g, x, 0, 1, H, STL.wall[0]); stallPx(g, x + 1, 0, 1, H, STL.wall[2]); }
    const lx = 5, ly = STL.awn + 6; for (let y = 0; y < cy; y++) for (let x = 0; x < 40; x++) { const d = Math.hypot(x - lx, (y - ly) * 1.1), R = 13 + v; if (d < R * 0.55 || (d < R && ((x + y) & 1))) stallPx(g, x, y, 1, 1, d < R * 0.55 ? '#6e4636' : '#4a3030'); }
    stallPx(g, lx, STL.awn, 1, 4, STL.edge); stallPx(g, lx - 2, STL.awn + 3, 5, 1, D[2]); stallPx(g, lx - 2, STL.awn + 4, 5, 5, v ? '#ffc94a' : '#ffd96a'); stallPx(g, lx - 1, STL.awn + 5, 3, 3, v ? '#fff0b0' : '#fffbe0'); stallPx(g, lx - 2, STL.awn + 9, 5, 1, D[2]);
    stallPx(g, 0, STL.awn - 1, W, 3, STL.wall[0]);
    const sx = 140; if (W > sx + 12) { const sy = cy - 6; stallPx(g, sx, sy, W - sx, 1, D[3]); stallPx(g, sx, sy + 1, W - sx, 1, D[1]); stallPx(g, sx, sy + 2, W - sx, 1, STL.wall[0]); for (let i = 0, x = sx + 3; x + 6 < W; i++, x += 9) { const q = STL.goods[i % STL.goods.length], P = STL.pics[q[0]]; stallPic(g, P, x, sy - P.length, stallTone(q[1])); } }
    return c; });
  const ct = mk(W, STL.top), g = ct.getContext('2d'); stallPx(g, 0, 0, W, 1, D[4]); stallPx(g, 0, 1, W, 1, D[3]); stallPx(g, 0, 2, W, STL.top - 2, D[2]); stallPx(g, 0, 2, W, 1, D[1]); for (let x = 9; x < W; x += 17) { stallPx(g, x, 3, 1, STL.top - 3, D[1]); stallPx(g, x + 2, 4, 1, 1, D[0]); stallPx(g, x - 2, 4, 1, 1, D[0]); } stallPx(g, 0, STL.top - 1, W, 1, D[0]);
  const T = stallTone(col), aw = mk(W, STL.awn + 1), a = aw.getContext('2d'); for (let x = 0, i = 0; x < W; x += 6, i++) { const C = i & 1 ? STL.cream : [T.A, T.a, T.d]; stallPx(a, x, 1, 6, 6, C[1]); stallPx(a, x, 1, 6, 1, C[0]); stallPx(a, x, 1, 1, 5, C[0]); stallPx(a, x, 6, 6, 2, C[2]); stallPx(a, x + 1, 8, 4, 1, C[2]); stallPx(a, x, 8, 1, 1, STL.edge); stallPx(a, x + 5, 8, 1, 1, STL.edge); stallPx(a, x + 1, 9, 4, 1, STL.edge); } stallPx(a, 0, 0, W, 1, D[3]);
  return { bk: bk, ct: ct, aw: aw };
}
// o as for stallLine, and team.
function stallTick(o) {
  if (!stl) return; const q = stl, now = performance.now(), dpr = window.devicePixelRatio || 1; stallSay(stallLine(Object.assign({ first: q.first }, o))); if (q.fly) stallFly();
  const w = q.b.clientWidth, h = q.b.clientHeight; if (!w || h < 40) return; const k = Math.max(1, Math.round(2 * dpr)), W = Math.ceil(w * dpr / k), H = clamp(Math.ceil(h * dpr / k), STL.min, STL.max), col = TEAMC[o.team];
  if (W !== q.W || H !== q.H || k !== q.k || col !== q.col) { q.W = W; q.H = H; q.k = k; q.col = col; q.c.width = W; q.c.height = H; q.c.style.width = W * k / dpr + 'px'; q.c.style.height = H * k / dpr + 'px'; q.L = stallPaint(W, H, col); q.n = -1; }
  const still = kyStill.matches || st.calm, n = still ? -2 : Math.floor(now / 66), set = scGet(STL.dex, true); if (n === q.n && q.had === !!set) return; q.n = n; q.had = !!set;
  const g = q.g, t = (now - q.at) / 16.7, hf = (now - q.hop) / 16.7, pf = (now - q.pay) / 16.7, up = still ? 0 : stallHop(hf), cy = H - STL.top; let an = q.an, f = t;
  if (set && an !== 'Idle' && (!set.an[an] || t > set.an[an].tot + 24)) { an = q.an = 'Idle'; q.at = now; f = 0; } if (an === 'Idle' && t > 330 && !still) stallAct('Nod'); if (still) { an = 'Idle'; f = 0; }
  g.imageSmoothingEnabled = false; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(q.L.bk[still ? 0 : (n * 7 >> 3) % 5 === 0 ? 1 : 0], 0, 0);
  if (set) { g.setTransform(0.5, 0, 0, 0.5, 0, 0); scDraw(g, set, an, f, 0, STL.kx * 2, (cy + 4 - up) * 2, 2); g.setTransform(1, 0, 0, 1, 0, 0); }
  g.drawImage(q.L.ct, 0, cy); const ring = !still && hf > 0 && hf < 24 ? (n & 1 ? 1 : -1) : 0; stallPic(g, STL.bell, 38 + ring, cy - 5, { y: '#f0b830', Y: '#fff0b0', d: '#b87c18', o: STL.edge });
  if (!still && pf < 90) for (let i = 0; i < 4; i++) { const c = stallCoin(i, pf); if (!c || (pf > 70 && n & 1)) continue; const x = 47 + c[0], y = cy - 3 - c[1]; stallPx(g, x, y, 3, 3, '#ffd23f'); stallPx(g, x, y, 2, 1, '#fff6c0'); stallPx(g, x + 1, y + 2, 2, 1, '#b8860f'); }
  const aw = q.L.aw, ws = still ? 1e9 : hf < 40 ? hf : 1e9; for (let x = 0, i = 0; x < W; x += 6, i++) { const y = ws < 40 && Math.floor(ws / 2) - i >= 0 && Math.floor(ws / 2) - i < 3 ? 1 : !still && (n - i * 2) % 90 === 0 ? 1 : 0; if (y) { g.drawImage(aw, x, 0, 6, 7, x, 0, 6, 7); g.drawImage(aw, x, 6, 6, 4, x, 7, 6, 4); } else g.drawImage(aw, x, 0, 6, 10, x, 0, 6, 10); } // a gust, or a sale, runs along its edge
}
if (typeof module !== 'undefined' && module.exports) module.exports = { STL: STL, stallHop: stallHop, stallCoin: stallCoin, stallLine: stallLine };
