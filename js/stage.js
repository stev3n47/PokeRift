'use strict';
// The menu's stage (v132): your Pokémon walks through the map you chose, stops to look round, and shows what it evolves
// into. The maps are pictures taken from the game (tools/build-stage.cjs), so a match looks like what the menu promised.
// It draws 30 times a second (15 while your Pokémon stands), only while it can be seen: not in a match, under an open page, scrolled away or in the
// background. With "Calmer effects" (or the system's reduced motion) it is one still picture.
// Each walk is a loop over open ground, in the picture's own pixels, kept clear of trees, bushes and towers.
const STAGES = {
  skirmish: { f: 'stage-skirmish.webp', at: 18, P: [[72, 206], [130, 224], [178, 238], [215, 259], [330, 254], [430, 262], [560, 246], [680, 264], [776, 242], [806, 247], [850, 234], [900, 212], [985, 226], [900, 262], [846, 238], [830, 200], [784, 176], [738, 146], [650, 142], [560, 146], [478, 138], [400, 134], [340, 146], [318, 180], [300, 226], [250, 256], [180, 238], [130, 222]] },
  rift: { f: 'stage-rift.webp', at: 1, P: [[250, 548], [300, 496], [372, 425], [452, 344], [478, 296], [494, 268], [474, 220], [434, 178], [380, 112], [292, 74], [262, 150], [292, 250], [338, 320], [404, 322], [412, 350], [372, 420], [280, 508]] },
  arena: { f: 'stage-arena.webp', at: 0, P: [[170, 222], [290, 190], [370, 156], [470, 172], [572, 222], [470, 244], [370, 258], [270, 242]] }
};
const STG = { cv: null, wk: null, z: 0, id: '', im: {}, line: [], at: 0, i: 0, x: 0, y: 0, row: 0, f: 0, wait: 0, act: '', actF: 0, evo: 0, next: 420, ps: [], raf: 0, last: 0, drew: '', brawl: false };
// Which way a sprite faces (its sheet's row) walking dx, dy.
function stgRow(dx, dy) { return ((Math.round((Math.PI / 2 - Math.atan2(dy, dx)) / (Math.PI / 4)) % 8) + 8) % 8; }
// n frames along the loop P from where o (x, y, i: the point walked to) is, at v art pixels a frame.
function stgStep(o, P, v) {
  for (let left = v, n = 0; left > 0 && n < 9; n++) { const q = P[o.i], dx = q[0] - o.x, dy = q[1] - o.y, d = Math.hypot(dx, dy); if (d > left) { o.x += dx / d * left; o.y += dy / d * left; o.row = stgRow(dx, dy); return; } o.x = q[0]; o.y = q[1]; o.i = (o.i + 1) % P.length; left -= d; }
}
function stgPic(id) {
  let im = STG.im[id]; if (im) return im; const f = STAGES[id].f; im = STG.im[id] = new Image(); im.ok = false;
  im.onload = function () { im.ok = true; STG.drew = ''; stgGo(); }; im.onerror = function () { delete STG.im[id]; }; im.src = 'img/' + f + (window.PR_REV && PR_REV[f] ? '?v=' + PR_REV[f] : ''); return im;
}
// The menu's choice: the map, and the stages of the Pokémon's line (Brawl: a few Pokémon, one after the other).
function stgSet(cv, id, line, brawl) {
  const same = STG.id === id, key = line.join(); STG.cv = cv; if (!STG.wk) { STG.wk = document.createElement('canvas'); STG.wk.className = 'stg'; STG.wk.setAttribute('aria-hidden', 'true'); } cv.after(STG.wk); STG.brawl = !!brawl;
  if (!same) { STG.id = id; const G = STAGES[id], p = G.P[G.at]; STG.x = p[0]; STG.y = p[1]; STG.i = (G.at + 1) % G.P.length; STG.wait = 50; stgPic(id); }
  if (STG.key !== key) { const old = STG.line; STG.key = key; STG.line = line.slice(); STG.at = 0; STG.evo = 0; STG.next = 420; STG.wait = 110; STG.row = 0; STG.f = 0; if (old.length) { stgPoof(); STG.act = 'Attack'; STG.actF = -14; }
    if (!S) old.forEach(function (d) { if (line.indexOf(d) < 0 && SC[d] && SC[d].st !== 0) delete SC[d]; }); } // the last choice's sheets are let go: 4.5 MB each
  STG.drew = ''; stgGo();
}
function stgPose() { STG.act = 'Attack'; STG.actF = -34; STG.wait = 110; STG.row = 0; } // once it is in view
function stgSeen() { const c = STG.cv; if (!c || !c.isConnected || document.hidden || $('menu').classList.contains('hid') || document.querySelector('.sheet.open')) return false; const r = c.getBoundingClientRect(); return r.bottom > 40 && r.width > 0; }
function stgGo() { if (!STG.raf && !S) { STG.last = 0; STG.raf = requestAnimationFrame(stgTick); } }
function stgWait() { STG.raf = -1; setTimeout(function () { STG.raf = 0; if (!S) stgGo(); }, 300); } // looks again now and then, until a match starts
function stgTick(now) {
  STG.raf = 0; if (S) return; if (!stgSeen()) { stgWait(); return; }
  if (st.calm) { stgDraw(true); stgWait(); return; }
  if (!STG.last) STG.last = now - 63; const dt = now - STG.last; if (dt > (STG.wait > 0 && !STG.evo && !STG.act && !STG.ps.length ? 62 : 30)) { STG.last = now; stgMove(Math.min(5, dt / 16.67)); /* standing about, 15 frames a second will do */ stgDraw(false); }
  STG.raf = requestAnimationFrame(stgTick);
}
function stgPoof() { const c = ['#ffffff', '#fff3a0', '#ffd23f']; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.2832, v = 0.9 + (i % 3) * 0.45; STG.ps.push({ x: STG.x, y: STG.y - 10, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7, t: 0, T: 22 + i % 5 * 4, c: c[i % 3], s: i % 4 ? 1 : 2 }); } }
function stgMove(n) {
  const G = STAGES[STG.id]; STG.f += n; STG.t = (STG.t || 0) + n;
  for (let i = STG.ps.length - 1; i >= 0; i--) { const p = STG.ps[i]; p.t += n; if (p.t >= p.T) { STG.ps.splice(i, 1); continue; } p.x += p.vx * n; p.y += p.vy * n; p.vx *= 0.94; p.vy *= 0.94; }
  if (STG.act) { STG.actF += n; const set = SC[STG.line[STG.at]], a = set && set.st === 1 && set.an[STG.act]; if (STG.actF > (a ? a.tot : 40) + 12) { STG.act = ''; STG.f = 0; } return; }
  if (STG.evo) { STG.evo += n; if (STG.evo >= 70 && !STG.sw) { STG.sw = true; STG.at = (STG.at + 1) % STG.line.length; stgPoof(); } if (STG.evo > 100) { STG.evo = 0; STG.sw = false; STG.wait = 70; STG.f = 0; STG.next = STG.at === STG.line.length - 1 ? 620 : 420; stgMark(); } return; }
  if (STG.line.length > 1 && (STG.next -= n) <= 0) { const d = STG.line[(STG.at + 1) % STG.line.length]; if (scGet(d, true)) { STG.evo = 1; STG.row = 0; STG.f = 0; } else STG.next = 60; return; } // the next one's sheets are fetched when its turn comes
  if (STG.wait > 0) { STG.wait -= n; if (STG.wait <= 0) STG.f = 0; return; }
  stgStep(STG, G.P, 0.42 * n); if (Math.random() < 0.0035 * n) { STG.wait = 90 + Math.random() * 110; STG.row = 0; STG.f = 0; } // it stops and looks at you
}
function stgMark() { document.querySelectorAll('#pick .evs i').forEach(function (e, i) { e.classList.toggle('on', i === STG.at); }); } // the stage it shows, on the name plate
// Butterflies and drifting cloud shadows: soft life that costs next to nothing.
function stgLife(g, x0, y0, w, h) {
  const t = STG.t || 0; if (STG.id === 'arena') return; g.fillStyle = 'rgba(14,30,40,.13)';
  for (let i = 0; i < 3; i++) { const cx = ((i * 330 + t * 0.14) % (1200)) - 100 - x0, cy = 40 + i * 118 - y0; if (cx > w + 90 || cx < -90) continue; for (let k = 0; k < 5; k++) { const r = [58, 74, 80, 66, 40][k]; g.fillRect(Math.round(cx - r + (k % 2) * 9), Math.round(cy + k * 7), r * 2, 7); } }
  for (let i = 0; i < 4; i++) { const a = t * 0.013 + i * 1.7, bx = Math.round(((i * 97 + t * 0.09) % (w + 40)) - 20 + Math.sin(a * 2.1) * 9), by = Math.round(h * (0.22 + i * 0.14) + Math.sin(a * 3.3) * 7), up = (t / 5 + i | 0) % 2; stgBug(g, bx, by, up, ['#ffe36a', '#ffffff', '#8fd0ff', '#ff9ec0'][i], ['#d89a20', '#b8c4d8', '#3f78c8', '#c85a88'][i]); }
}
const STGB = [['WW.WW', 'WWbWW', 'SWbWS', '.SbS.'], ['.W.W.', '.WbW.', '.SbS.', '..b..']]; // a butterfly's wings open, and half shut
function stgBug(g, x, y, k, c, d) { STGB[k].forEach(function (r, j) { for (let i = 0; i < 5; i++) if (r[i] !== '.') { g.fillStyle = r[i] === 'W' ? c : r[i] === 'S' ? d : '#2a2030'; g.fillRect(x + i - 2, y + j, 1, 1); } }); }
// Two small canvases at the art's own size, which the screen scales up: the ground, moved a fraction of an art pixel at a
// time so it glides, and your Pokémon on its own, so it stays still over the ground as the view follows it. One canvas at
// the screen's full resolution kept a phone at a quarter speed 98% busy: it is about eighty times the pixels.
function stgDraw(still) {
  const cv = STG.cv, wk = STG.wk, im = STG.im[STG.id], dpr = Math.min(3, window.devicePixelRatio || 1), box = cv.parentNode, cw = box.clientWidth, ch = box.clientHeight; if (!cw || !ch) return;
  const dex = STG.line[STG.at], set = scGet(dex, true), big = Math.max(set ? set.h : 24, 24), z = Math.round((ch / big < 4.4 ? 2 : 3) * dpr) / dpr; // z: the size of an art pixel on the screen, a whole number of its own pixels; a tall one is seen from a little further away
  const key = still ? [cw, ch, z, STG.key, STG.at, STG.id, !!set, !!(im && im.ok)].join() : ''; if (still && key === STG.drew) return; STG.drew = key;
  const w = cw / z, h = ch / z, nw = Math.ceil(w) + 1, nh = Math.ceil(h) + 1, pl = box.querySelector('.pt'), low = clamp(((pl ? pl.offsetTop : ch) - 18) / ch, 0.4, 0.72); // its feet, just above the name plate
  let W = 88; if (set) ['Walk', 'Idle', 'Attack'].forEach(function (a) { const x = set.an[a]; if (x) W = Math.max(W, x.fw + 16, x.fh + 16); }); W = Math.min(192, Math.ceil(W / 2) * 2); const F = Math.round(W * 0.72); // your Pokémon's canvas: room for its poses and the sparkles, and how far down it stands
  if (cv.width !== nw || cv.height !== nh || wk.width !== W || STG.z !== z) { STG.z = z; cv.width = nw; cv.height = nh; wk.width = wk.height = W; cv.style.width = nw * z + 'px'; cv.style.height = nh * z + 'px'; wk.style.width = wk.style.height = W * z + 'px'; }
  const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.fillStyle = '#5aa04e'; g.fillRect(0, 0, nw, nh); if (!im || !im.ok) return;
  const snap = function (v) { return Math.round(v * z * dpr) / dpr; }; // on a whole pixel of the screen
  const vx = clamp(STG.x - w * (cw < 340 ? 0.36 : 0.5), 0, Math.max(0, im.width - w)), vy = clamp(STG.y - h * low, 0, Math.max(0, im.height - h)), x0 = Math.floor(vx), y0 = Math.floor(vy);
  const dw = Math.min(nw, im.width - x0), dh = Math.min(nh, im.height - y0); g.drawImage(im, x0, y0, dw, dh, 0, 0, dw, dh); if (!still) stgLife(g, x0, y0, nw, nh);
  cv.style.transform = 'translate(' + snap(x0 - vx) + 'px,' + snap(y0 - vy) + 'px)'; wk.style.transform = 'translate(' + snap(STG.x - vx - W / 2) + 'px,' + snap(STG.y - vy - F) + 'px)';
  const q = wk.getContext('2d'), X = W / 2, Y = F, sw = clamp(Math.round(big * 0.34), 7, 26); q.imageSmoothingEnabled = false; q.clearRect(0, 0, wk.width, wk.height);
  q.fillStyle = 'rgba(8,16,24,.3)'; for (let k = -2; k <= 2; k++) { const r = Math.round(sw * Math.sqrt(1 - k * k / 7)); q.fillRect(X - r, Y + k, r * 2, 1); }
  if (set) {
    const walking = !still && !STG.wait && !STG.act && !STG.evo, an = STG.act && STG.actF >= 0 ? STG.act : walking ? 'Walk' : 'Idle', f = still ? 0 : STG.act ? Math.max(0, STG.actF) : STG.f, row = STG.act || STG.evo || still ? 0 : STG.wait > 0 ? 0 : STG.row;
    let s = set, wash = null; if (STG.evo) { const e = STG.evo, other = SC[STG.line[(STG.at + (STG.sw ? STG.line.length - 1 : 1)) % STG.line.length]]; if (e < 70) { wash = '#ffffff'; if (e < 14) wash = 'rgba(255,255,255,' + (e / 14 * 0.98).toFixed(2) + ')'; else if (other && other.st === 1 && ((e - 14) * (0.05 + e * 0.0022) | 0) % 2) s = other; } else if (e < 90) wash = 'rgba(255,255,255,' + (0.98 * (1 - (e - 70) / 20)).toFixed(2) + ')'; }
    scDraw(q, s, an, f, row, X, Y, 1, wash);
  }
  STG.ps.forEach(function (p) { q.globalAlpha = Math.min(1, (p.T - p.t) / 10); q.fillStyle = p.c; q.fillRect(Math.round(p.x - STG.x + X), Math.round(p.y - STG.y + Y), p.s, p.s); }); q.globalAlpha = 1;
}
if (typeof module !== 'undefined') module.exports = { STAGES: STAGES, stgRow: stgRow, stgStep: stgStep };
