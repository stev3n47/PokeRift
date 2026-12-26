'use strict';
// ===== The Ultimate's call-out (v146) =====
// As an Ultimate goes off, a band shoots in across the fight: the Pokémon's portrait, its name, and the move's in the
// blocky letters of the match's other big moments (js/finale.js). Your team's comes from the left, the other's from the
// right, each edged in its team's colour; the band is the move's own colour, with streaks of light running through it. All
// of it is one small picture, drawn anew each frame and shown at a whole number of screen pixels. (Until v146: a smooth
// slanted gradient with the page's own bold letters.) Nothing waits for it, and it is gone in under a second.
const CTN = { inn: 7, hold: 40, out: 7, slant: 0.5, H: 32, tail: 34, side: 0.47, at: 0.36, team: [['#0f2a66', '#4aa3ff', '#d4ecff'], ['#5c1018', '#ff5a50', '#ffdcd4']] };
let cut = null;
// How far along its way the band is at frame f: 0 in its place, -1 out where it came from, 1 gone past.
function cutAt(f) { if (f < CTN.inn) { const q = 1 - Math.max(0, f) / CTN.inn; return -q * q * q; } f -= CTN.inn + CTN.hold; if (f <= 0) return 0; const q = Math.min(1, f / CTN.out); return q * q; }
// The size of its pixels, in screen pixels: two CSS pixels each, or fewer where the band would reach past CTN.side of a
// sideways screen, since you stand in the middle of it (v155: on a phone it lay across you as you used your Ultimate). An
// upright screen is too narrow for that: there it may go nearly across, and keeps clear of you by its height (cutRow).
function cutPx(w, wide, dpr, high) { const up = high > wide; return Math.max(1, Math.ceil(dpr * 0.75), Math.min(Math.round(2 * dpr), Math.floor(wide * dpr * (up ? 0.94 : CTN.side) / w + (up ? 0 : 0.15)))); }
// How far down it goes: near CTN.at of the screen, moved up or down to where it covers the fewest of those in the fight.
// w, h: its size; t: 1 from the right; L: who is on screen, { x, y (the feet), w, h, k: how much it matters }. In CSS pixels.
function cutRow(w, h, t, wide, high, L) {
  let best = 0, bc = 1e9; const x0 = t ? wide - w : 0, x1 = x0 + w;
  for (let i = 0; i < 15; i++) { const y = high * (CTN.at + (i & 1 ? 1 : -1) * Math.ceil(i / 2) * 0.03); if (y < high * 0.16 || y + h > high * 0.86) continue; let c = i * 0.045;
    for (let j = 0; j < L.length; j++) { const o = L[j], ox = Math.min(x1, o.x + o.w / 2) - Math.max(x0, o.x - o.w / 2), oy = Math.min(y + h, o.y) - Math.max(y, o.y - o.h); if (ox > 0 && oy > 0) c += o.k * ox * oy / (o.w * o.h); }
    if (c < bc - 1e-6) { bc = c; best = y; } }
  return best || high * CTN.at;
}
// Those it should not hide, where they stand on the screen now: you above all, then whoever it is about, then enemies.
function cutWho(u) {
  const L = []; for (let i = 0; i < S.mons.length; i++) { const m = S.mons[i]; if (m.dead || hidden(S, S.human.team, m) || !seen(m.x, m.y, 40)) continue; const s = unitSet(m), q = (s ? s.h : 30) * zoom; L.push({ x: (m.x - camX) * zoom + vw / 2, y: (m.y - camY) * zoom + vh / 2 + 6 * zoom, w: q, h: q * 1.1 + 22 * zoom, k: m === S.human ? 8 : m === u ? 3 : m.team === S.human.team ? 1 : 2 }); }
  return L;
}
function cutKo() { return $('battle').classList.contains('ko'); } // you are down: that card says what happened and when you are back, so nothing slides over it (v151)
function cutin(u) {
  if (cutKo()) return;
  let c = $('cutin'); if (!c) { c = el('canvas'); c.id = 'cutin'; c.setAttribute('aria-hidden', 'true'); $('battle').appendChild(c); }
  const t = u.team === S.human.team ? 0 : 1, word = blockWord(u.ultMv.n.toUpperCase(), '#ffd23f'), sub = u === S.human ? 'ULTIMATE' : u.M.name.toUpperCase(), W = 47 + word.width + CTN.tail, k = cutPx(W, vw, dpr, vh), col = TCOL[u.ultMv.t], f = function (a, b) { return kyMix(kyInt(col), a, b); };
  cut = { c: c, t: t, word: word, sub: sub, dex: u.M.dex, W: W, k: k, at: performance.now(), last: -1, R: [f(0xff140804, 0.78), f(0xff140804, 0.58), f(0xff140804, 0.36), f(0xff140804, 0.1), f(0xffffffff, 0.45)], E: CTN.team[t].map(kyInt) };
  c.width = W; c.height = CTN.H + 12; c.style.width = W * k / dpr + 'px'; c.style.height = c.height * k / dpr + 'px'; c.style.top = Math.round(cutRow(W * k / dpr, c.height * k / dpr, t, vw, vh, cutWho(u)) * dpr) / dpr + 'px'; c.style.left = t ? 'auto' : '0'; c.style.right = t ? '0' : 'auto'; c.className = ''; cut.im = c.getContext('2d').createImageData(W, c.height); cut.d = new Uint32Array(cut.im.data.buffer); cutTick();
}
function cutStop() { cut = null; const c = $('cutin'); if (c) c.className = 'hid'; }
// Once a drawn frame.
function cutTick() {
  if (!cut) return; const q = cut, f = Math.floor((performance.now() - q.at) * 0.06); if (f >= CTN.inn + CTN.hold + CTN.out || cutKo()) { cutStop(); return; } if (f === q.last) return; q.last = f; cutDraw(q, kyStill.matches ? CTN.inn + 6 : f);
}
function cutDraw(q, f) {
  const W = q.W, HH = q.c.height, D = q.d, R = q.R, E = q.E, top = 6, H = CTN.H, mir = q.t === 1, g = q.c.getContext('2d'), off = Math.round(cutAt(f) * W), hot = f >= CTN.inn && f < CTN.inn + 4, put = function (x, y, v) { x += off; if (x < 0 || x >= W) return; D[y * W + (mir ? W - 1 - x : x)] = v; }; D.fill(0);
  for (let y = 0; y < H; y++) {
    const L = W - 4 - Math.floor(y * CTN.slant), v = y / (H - 1), row = y >> 1, per = 90 + gHash(row, 1, 9) * 70, at = (gHash(row, 2, 9) * per + f * (5 + gHash(row, 3, 9) * 5)) % per, len = 10 + gHash(row, 4, 9) * 26, line = gHash(row, 5, 9) > 0.42;
    for (let x = -off > 0 ? -off : 0; x < L; x++) {
      const bay = KY.by[(y & 3) * 4 + (x & 3)] / 16, end = L - x; let c;
      if (y === 0 || y === H - 1) c = KYE; else if (y < 3 || y > H - 4) c = E[y === 1 ? 2 : y === H - 2 ? 0 : 1]; else if (y === 3 || y === H - 4) c = KYE;
      else { let t = Math.floor((0.5 - Math.abs(v - 0.42)) * 4.4 + bay * 0.9 - 0.2); t = t < 0 ? 0 : t > 2 ? 2 : t; if (line && ((x - at) % per + per) % per < len) t = Math.min(4, t + (row & 1 ? 1 : 2)); c = R[t]; }
      if (end <= 16) { if (end <= 3) c = E[2]; else if (end <= 5) c = E[1]; else if (end <= 7) c = KYE; } if (hot && y > 3 && y < H - 4 && bay < 0.75 - (f - CTN.inn) * 0.2) c = 0xffffffff; put(x, y + top, c);
    }
    for (let j = 1; j < 3; j++) if (gHash(row, 6, 9) > 0.35) for (let x = 0; x < 6 - j * 2; x++) put(L + j * 3 + x - 3, y + top, (E[1] & 0xffffff | (j < 2 ? 0xc0 : 0x70) << 24) >>> 0); // bits of it flying ahead
  }
  g.putImageData(q.im, 0, 0);
  // the portrait lands a frame or two late, a little too big, and the letters right behind it
  const p = miniIcon(q.dex), big = f < CTN.inn + 2 ? 1 : 0, wy = top + H - q.word.height - 2 + (f === CTN.inn + 1 ? 1 : 0), wx = 47 - Math.max(0, CTN.inn + 2 - f) * 12, ow = q.word.width; g.imageSmoothingEnabled = false;
  if (p) { const s = 38 - big * 4, x = (mir ? W - 41 : 3) + (mir ? -off : off) + big * 2, y = 2 + big * 2, C = [['#0a0f20', 3], [CTN.team[q.t][1], 2], ['#0a0f20', 1]]; // in a frame whose corners step, like the panels'
    C.forEach(function (e) { g.fillStyle = e[0]; g.fillRect(x - e[1], y - e[1] + 1, s + e[1] * 2, s + e[1] * 2 - 2); g.fillRect(x - e[1] + 1, y - e[1], s + e[1] * 2 - 2, s + e[1] * 2); });
    g.save(); if (mir) { g.translate(2 * x + s, 0); g.scale(-1, 1); } g.drawImage(p, 1, 1, p.width - 2, p.height - 2, x, y, s, s); g.restore(); g.fillStyle = CTN.team[q.t][2]; g.fillRect(x - 1, y - 2, s + 2, 1); }
  g.drawImage(q.word, (mir ? W - wx - ow : wx) + (mir ? -off : off), wy); const s = ptCanvas(q.sub, '#ffffff', 5, '#0a0f20'); g.drawImage(s, (mir ? W - wx - s.width : wx) + (mir ? -off : off), top + 4);
}
if (typeof module !== 'undefined') module.exports = { CTN: CTN, cutAt: cutAt, cutPx: cutPx, cutRow: cutRow };
