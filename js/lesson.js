'use strict';
// ===== The rules, shown (v139) =====
// The card before the first match of each kind, and How to play, used to be paragraphs to read. Each rule is now a small
// scene with a line under it: your own Pokémon, on the match's own ground, doing the thing. On a phone the controls are
// scenes too, with a thumb on the stick and the buttons; a keyboard's or a controller's are drawn as their keys.
// A scene is a function of its clock alone: draw(g, w, h, t) paints tick t of a loop L ticks long into w x h art pixels, and
// keeps nothing. So it can be drawn at any moment, and as one still picture (its tick `at`) with "Fewer effects" or the
// system's reduced motion. Everything lands on whole art pixels, and the screen scales the canvas up by whole pixels.
const LSC = { night: '#0b1020', me: '#4aa8ff', foe: '#ff5a5a', gold: '#ffd23f', en: '#3aa8d8', lane: '#a9824c', grass: '#4f9444' };
const LSA = { me: 1, foe: 25, team: [], foes: [], wild: [19], role: 'mid', evo: '' };
// Who is in the scenes: from the match about to start, or on the menu from the Pokémon chosen there.
function lsCast() {
  const A = LSA; A.team = []; A.foes = []; A.min = [MINION[0][0], MINION[1][0]];
  if (S && S.human) { const H = S.human; A.me = H.M.dex; S.mons.forEach(function (m) { (m.team === H.team ? A.team : A.foes).push(m.M.dex); }); A.role = H.role || 'mid'; A.wild = S.mode === 'survival' ? HORDE.melee[0].slice(0, 2) : [MINION[1][0]]; }
  else { A.me = STG.line.length ? STG.line[STG.at] : 1; A.team = [A.me]; A.foes = [25]; A.role = st.role || 'mid'; A.wild = [MINION[1][0]]; }
  A.foe = A.foes.length ? A.foes[0] : 25;
}
// ----- what the scenes are drawn with; all in whole art pixels -----
const lsMix = function (a, b, k) { return a + (b - a) * (k < 0 ? 0 : k > 1 ? 1 : k); };
const lsIn = function (t, a, n) { return t < a ? 0 : t > a + n ? 1 : (t - a) / n; }; // how far through the n ticks from a
const lsOut = function (k) { return 1 - (1 - k) * (1 - k); };
function lsOval(g, x, y, rx, ry, c) { x = Math.round(x); y = Math.round(y); g.fillStyle = c; for (let j = -ry; j <= ry; j++) { const h = ovalW(rx, ry, j); if (h >= 0) g.fillRect(x - h, y + j, h * 2 + 1, 1); } }
function lsRing(g, x, y, rx, ry, c, th) { x = Math.round(x); y = Math.round(y); th = th || 1; g.fillStyle = c; for (let j = -ry; j <= ry; j++) { const h = ovalW(rx, ry, j), i = rx > th && ry > th ? Math.min(h - 1, ovalW(rx - th, ry - th, j)) : -1; if (i < 0) g.fillRect(x - h, y + j, h * 2 + 1, 1); else { g.fillRect(x - h, y + j, h - i, 1); g.fillRect(x + i + 1, y + j, h - i, 1); } } }
function lsText(g, s, x, y, c, f, ol) { const p = ptCanvas(s, c, f || 7, ol || LSC.night); g.drawImage(p, Math.round(x) - (p.width >> 1), Math.round(y) - (p.height >> 1)); }
function lsPop(g, s, x, y, a, c, f) { if (a < 0 || a > 40) return; lsText(g, s, x, y - Math.round(lsOut(Math.min(1, a / 16)) * 12), a < 3 ? '#ffffff' : c, f); } // a number that jumps up, holds and goes
// The match's painted ground (the menu's pictures, js/stage.js), its middle at (x, y) of the picture.
function lsGround(g, w, h, id, x, y) {
  if (x === 611 && w > 100) x = 590; // a wide scene keeps clear of the tower past this stretch of road
  const im = stgPic(id); g.fillStyle = LSC.grass; g.fillRect(0, 0, w, h);
  if (!im.ok) { LSA.wait = true; if (id !== 'arena') { g.fillStyle = LSC.lane; g.fillRect(0, Math.round(h * 0.4), w, h); } return; }
  g.drawImage(im, Math.round(clamp(x - w / 2, 0, im.width - w)), Math.round(clamp(y - h / 2, 0, im.height - h)), w, h, 0, 0, w, h);
}
// A Pokémon, feet at (x, y). d: 1 facing right, -1 left, 0 the viewer, or a sheet's row as a string. o: { ring, wash, sq, up, big }.
function lsMon(g, dex, an, f, d, x, y, o) {
  x = Math.round(x); y = Math.round(y); o = o || {}; const set = scGet(dex, true, o.big ? 'big' : ''), sw = clamp(Math.round((set ? set.h : 18) * 0.32), 5, 16);
  if (o.ring) lsRing(g, x, y, sw + 2, Math.round(sw * 0.45) + 1, o.ring); lsOval(g, x, y, sw, Math.max(2, Math.round(sw * 0.4)), 'rgba(8,16,24,.32)'); if (!set) { LSA.wait = true; return 0; }
  scDraw(g, set, an, Math.max(0, f), typeof d === 'string' ? +d : d > 0 ? 2 : d < 0 ? 6 : 0, x, y - Math.round(o.up || 0), 1, o.wash || null, o.sq || undefined); return set.h;
}
// A blow by one on another: the swing begins at `at`, lands LSH ticks later. lsSwing gives the swing's own clock, or -1.
const LSH = 12;
function lsSwing(t, at) { return t >= at && t < at + 26 ? t - at : -1; }
function lsStruck(t, at) { const a = t - at - LSH; return a < 0 || a > 7 ? null : a < 4 ? '#ffffff' : 'rgba(255,255,255,.6)'; } // the flash of the one it hits
function lsSlash(g, t, at, x, y, d) { const f = Math.floor((t - at - LSH + 4) / 2); if (f < 0 || f >= SLN) return; const c = slashPic(12, d > 0 ? 0 : 8, 1, f, 0); g.drawImage(c, Math.round(x) - (c.width >> 1), Math.round(y) - (c.height >> 1)); }
function lsFx(g, k, x, y, a, s) { const d = FXS[k], f = Math.floor(a * d.fps / 60); if (a < 0 || f >= d.n) return; const c = fxAt(k, s || 0.6, f); g.drawImage(c, Math.round(x) - c.ox, Math.round(y) - c.oy); }
function lsBurst(g, x, y, a, cs, n, v) { if (a < 0 || a > 26) return; for (let i = 0; i < n; i++) { const T = 14 + i % 4 * 4, k = a / T, q = i / n * 6.2832 + i; if (k >= 1) continue; const r = v * lsOut(k) * (0.55 + i % 3 * 0.24), s = k < 0.45 && i % 2 ? 2 : 1; g.fillStyle = cs[i % cs.length]; g.fillRect(Math.round(x + Math.cos(q) * r), Math.round(y + Math.sin(q) * r * 0.75 + k * k * 7), s, s); } }
const LSGEM = [0, 1, 2, 3, 2, 1, 0];
function lsGem(g, x, y, c, l) { x = Math.round(x); y = Math.round(y); for (let j = -4; j <= 4; j++) { const w = 4 - Math.abs(j); g.fillStyle = LSC.night; g.fillRect(x - w, y + j, w * 2 + 1, 1); } for (let j = -3; j <= 3; j++) { const w = LSGEM[j + 3]; g.fillStyle = j < 0 ? l : c; g.fillRect(x - w, y + j, w * 2 + 1, 1); } g.fillStyle = '#ffffff'; g.fillRect(x - 1, y - 1, 1, 1); }
function lsShot(g, x, y, c, l) { lsOval(g, x, y, 3, 3, LSC.night); lsOval(g, x, y, 2, 2, c); lsOval(g, x, y, 1, 1, l); }
function lsCoin(g, x, y, f) { x = Math.round(x); y = Math.round(y); const w = [2, 1, 0, 1][Math.abs(Math.floor(f)) % 4]; g.fillStyle = '#6a3c08'; g.fillRect(x - w - 1, y - 2, w * 2 + 3, 5); g.fillRect(x - w, y - 3, w * 2 + 1, 7); g.fillStyle = LSC.gold; g.fillRect(x - w, y - 2, w * 2 + 1, 5); g.fillStyle = '#fff3a0'; g.fillRect(x - w, y - 2, 1, 4); }
// n things thrown from a to b in turn, in an arc: f(x, y, i) draws one in the air. Returns how many have arrived.
function lsFly(t, at, n, gap, T, a, b, hop, f) { let got = 0; for (let i = 0; i < n; i++) { const k = (t - at - i * gap) / T; if (k >= 1) got++; else if (k > 0) f(lsMix(a[0], b[0], k * k * (3 - 2 * k)), lsMix(a[1], b[1], k) - Math.sin(k * 3.1416) * hop, i); } return got; }
function lsBar(g, x, y, w, k, c) { x = Math.round(x - w / 2); y = Math.round(y); g.fillStyle = LSC.night; g.fillRect(x - 1, y - 1, w + 2, 4); g.fillStyle = '#3a4260'; g.fillRect(x, y, w, 2); const n = Math.round(w * (k < 0 ? 0 : k)); g.fillStyle = c; g.fillRect(x, y, n, 2); g.fillStyle = lit(c); g.fillRect(x, y, n, 1); }
// A tower with its ground point at (x, y); its picture is cast a slice at a time where none is ready (on the menu).
function lsTower(g, team, lv, stage, x, y, shake) { const k = team + ':' + lv + ':' + stage; if (!TWK[k] && !towerSlice(lv, stage)) { LSA.wait = true; return; } const P = towerPic(team, lv, stage), s = towerShade(lv, stage === 4); g.globalAlpha = 0.3; g.drawImage(s.c, Math.round(x) - s.ax, Math.round(y) - s.ay); g.globalAlpha = 1; g.drawImage(P.c, Math.round(x) - P.ax + (shake || 0), Math.round(y) - P.ay);
  if (stage < 4) { const c = LSCRY[lv], t = LSA.t || 0; STK.draw(g, STK.crysFrame(team, c[0], c[1], Math.floor(t / 7) % STK.CFR), Math.round(x) + (shake || 0), Math.round(y) - TWB[lv].crys + Math.round(Math.sin(t * 0.05)) + (c[1] >> 1), 0, 1); } } // its crystal, turning
const LSCRY = [[5, 18], [5, 18], [7, 26], [6, 22]]; // by kind of tower: a crystal's radius and height, as in a match
function lsConfetti(g, w, h, a) { if (a < 0) return; for (let i = 0; i < 26; i++) { const v = 0.35 + i % 5 * 0.09, y = (a - i % 7 * 5) * v - 4, q = a * 0.11 + i; if (y < -2 || y > h) continue; const f = Math.sin(q) > 0; g.fillStyle = [LSC.me, LSC.gold, '#ffffff', '#a8d4ff'][i % 4]; g.fillRect(Math.round((i * 37 % 100) / 100 * w + Math.sin(q * 0.5) * 3), Math.round(y), f ? 2 : 1, f ? 1 : 2); } }
// A thumb, its tip on (x, y), coming from below on the side s (-1 the left hand, 1 the right). down: it is pressing.
const LSNAIL = ['.nnn.', 'nwwwn', 'nwwwn', 'nwwwn', '.nnn.'], LSNP = { n: '#e8b45a', w: '#fff3d0' };
function lsThumb(g, x, y, s, down) {
  if (!down) { x += s * 2; y += 2; }
  for (let p = 0; p < 3; p++) for (let i = 10; i >= 0; i--) { const r = (i > 6 ? 6 : 5) + (p === 0 ? 1 : p === 2 ? -1 : 0), o = p === 2 ? -1 : 0; lsOval(g, x + s * i * 0.8 + o, y + 1 + i * 1.8 + o, r, r, p === 0 ? '#2a1608' : p === 1 ? '#dc9a3c' : '#ffd06a'); }
  lsBits(g, LSNAIL, Math.round(x) - 3, Math.round(y) - 3 + (down ? 1 : 0), LSNP);
}
// One of the battle's round buttons: r its radius, ico what is on it, lit while held.
function lsButton(g, x, y, r, ico, c, on) { lsOval(g, x, y + 1, r + 1, r + 1, '#05060c'); lsOval(g, x, y, r, r, on ? '#fff0b0' : c); lsOval(g, x, y + (on ? 1 : 0), r - 2, r - 2, on ? '#6a4a10' : '#1c2644'); const p = bico(ico, on ? '#ffffff' : c); g.drawImage(p, Math.round(x) - (p.width >> 1), Math.round(y) - (p.height >> 1) + (on ? 1 : 0)); }
function lsStick(g, x, y, dx, dy) { lsOval(g, x, y, 13, 13, 'rgba(11,16,32,.55)'); lsRing(g, x, y, 13, 13, '#aab5d8'); lsOval(g, x + dx, y + dy, 6, 6, '#05060c'); lsOval(g, x + dx, y + dy, 5, 5, '#7f8cb8'); }

// ----- the scenes -----
// L: the loop's length in ticks, at: the tick of the still picture, z: CSS pixels an art pixel if not 1.5. cut: its end does
// not lead back into its start (a core that fell stands again), so there it dips into a dither and back; the others run on.
const LES = {
  // your Pokémon and two minions walk up the lane together
  march: { L: 280, at: 128, draw: function (g, w, h, t) {
    lsGround(g, w, h, 'skirmish', 611, 138); const y = h * 0.7, x = lsMix(6, w + 48, t / 280);
    for (let i = 0; i < 3; i++) { const X = x - [0, 13, 38][i], Y = y + [-7, 8, 1][i]; lsMon(g, i < 2 ? LSA.min[0] : LSA.me, 'Walk', t + i * 7, 1, X, Y, { ring: LSC.me });
      for (let q = 0; q < 3; q++) { const a = (t + i * 5 + q * 6) % 18; g.fillStyle = a < 9 ? '#dcc48e' : '#b99a62'; g.fillRect(Math.round(X - 6 - a * 0.5 - q), Math.round(Y - a * 0.28), a < 7 ? 2 : 1, a < 7 ? 2 : 1); } } } },
  // two blows fell a minion; its energy flies over, and the experience fills a level
  farm: { L: 210, at: 92, draw: function (g, w, h, t) {
    const cx = w / 2, y = Math.round(h * 0.74), mx = cx - 15, a1 = 22, a2 = 58, dead = a2 + LSH, back = lsIn(t, 150, 44), ex = back ? lsMix(w + 14, cx + 13, back) : cx + 13 + (lsStruck(t, a1) ? 2 : 0); lsGround(g, w, h, 'skirmish', 611, 138);
    if (t < dead || back) lsMon(g, LSA.min[1], back && back < 1 ? 'Walk' : 'Idle', t, -1, ex, y, { ring: LSC.foe, wash: lsStruck(t, a1) }); if (t < dead) lsBar(g, ex, y - 24, 15, t < a1 + LSH ? 1 : 0.42, LSC.foe);
    const s = t < a2 ? lsSwing(t, a1) : lsSwing(t, a2), up = t > 118 ? 1 : 0; lsMon(g, LSA.me, s >= 0 ? 'Attack' : 'Idle', s >= 0 ? s : t, 1, mx, y, { ring: LSC.me, wash: up && t < 123 ? '#ffffff' : null });
    lsSlash(g, t, a1, cx + 10, y - 9, 1); lsSlash(g, t, a2, cx + 10, y - 9, 1); lsFx(g, 'dust', cx + 13, y, t - dead); lsBurst(g, cx + 13, y - 9, t - dead, ['#ffffff', '#ffd9a0', LSC.foe], 14, 17);
    const got = lsFly(t, dead + 6, 3, 7, 24, [cx + 13, y - 8], [mx, y - 12], 15, function (x, Y) { lsGem(g, x, Y, LSC.en, '#bff4ff'); }); if (t < 150) { lsBar(g, mx, y - 31, 21, up ? 0.12 : 0.55 + got * 0.15, LSC.gold); } lsPop(g, 'Lv up', mx + 3, y - 34, t - 119, LSC.gold, 7); if (up) lsFx(g, 'sparkle', mx, y, t - 119); } },
  // in the ring by the enemy's tower, the energy carried goes over one by one and comes back as points
  score: { L: 230, at: 104, draw: function (g, w, h, t) {
    const tx = w - 25, y = h - 11, inn = lsIn(t, 14, 46), mx = lsMix(-12, tx - 40, inn), on = inn > 0.8 && t < 206, my = y - 3, out = lsIn(t, 196, 30), n = 4; lsGround(g, w, h, 'skirmish', 611, 142);
    if (on) { g.globalAlpha = 0.22 + 0.1 * Math.sin(t * 0.16); lsOval(g, tx - 6, y, 48, 15, LSC.foe); g.globalAlpha = 1; } lsRing(g, tx - 6, y, 48, 15, on ? '#ffd0c8' : LSC.foe, on ? 2 : 1);
    const got = lsFly(t, 70, n, 13, 20, [mx, my - 26], [tx, y - 26], 9, function () { }), hit = t > 70 && [0, 1, 2, 3].some(function (i) { const a = t - 90 - i * 13; return a >= 0 && a < 5; }); lsTower(g, 1, 0, 0, tx, y, hit ? (t & 2) - 1 : 0);
    lsMon(g, LSA.me, inn < 1 ? 'Walk' : 'Idle', t, 1, mx - out * 46, my, { ring: LSC.me }); lsFly(t, 70, n, 13, 20, [mx, my - 26], [tx, y - 26], 9, function (x, Y) { lsGem(g, x, Y, LSC.en, '#bff4ff'); });
    const left = n - Math.ceil(lsIn(t, 70, n * 13) * n); for (let i = 0; i < left; i++) lsGem(g, mx - (left - 1) * 3.5 + i * 7, my - 27 - ((t / 14 + i | 0) % 2), LSC.en, '#bff4ff');
    for (let i = 0; i < n; i++) lsBurst(g, tx - 6, y - 24, t - 90 - i * 13, ['#ffffff', '#bff4ff', LSC.en], 8, 11); if (got === n) lsPop(g, '+10', tx - 27, y - 21, t - 131, LSC.gold, 7); } },
  // the core takes three blows and comes down
  core: { L: 270, at: 112, cut: true, z: 1, draw: function (g, w, h, t) { lsFall(g, w, h, t, w * 0.62, 2, 26); } },
  // an inhibitor, then the nexus behind it
  nexus: { L: 330, at: 176, cut: true, z: 1, draw: function (g, w, h, t) {
    lsGround(g, w, h, 'skirmish', 611, 142); const y = h - 14, b = [24, 60, 118, 150, 182], fell = [b[1] + LSH, b[4] + LSH], x1 = Math.max(48, w - 122), x2 = w - 33, mx = lsMix(x1 - 34, x2 - 41, lsIn(t, 84, 26));
    lsTower(g, 1, 2, t < b[2] + LSH ? 0 : t < b[3] + LSH ? 1 : t < fell[1] ? 3 : 4, x2, y, lsHitAny(t, b.slice(2))); lsTower(g, 1, 3, t < b[0] + LSH ? 0 : t < fell[0] ? 2 : 4, x1, y - 4, lsHitAny(t, b.slice(0, 2)));
    const s = b.map(function (q) { return lsSwing(t, q); }).find(function (q) { return q >= 0; }); lsMon(g, LSA.me, s !== undefined ? 'Attack' : t > 84 && t < 110 ? 'Walk' : t > fell[1] + 20 ? 'Pose' : 'Idle', s !== undefined ? s : t > fell[1] + 20 ? t - fell[1] - 20 : t, t > fell[1] + 20 ? 0 : 1, mx, y + 6, { ring: LSC.me });
    b.forEach(function (q, i) { const X = (i < 2 ? x1 : x2) - 20; lsSlash(g, t, q, X, y - 8, 1); lsBurst(g, X + 6, y - 12, t - q - LSH, ['#ffffff', '#c9c4d4', '#8a8698'], 9, 13); }); lsFx(g, 'boom', x1, y - 4, t - fell[0], 0.9); lsFx(g, 'boom', x2, y, t - fell[1], 1.3); lsConfetti(g, w, h, t - fell[1] - 14); } },
  // wild Pokémon come down the lane; your Pokémon meets them in front of its tower
  wave: { L: 170, at: 62, draw: function (g, w, h, t) {
    lsGround(g, w, h, 'skirmish', 611, 142); const y = h - 13, mx = w * 0.52, W = LSA.wild; lsTower(g, 0, 0, 0, 17, y - 2, 0); const hits = [26, 82, 138];
    for (let i = 0; i < 4; i++) { const hit = hits[i] === undefined ? 1e9 : hits[i] + LSH, x = mx + 17 + Math.max(0, (hit < 1e9 ? hit - 8 - t : 194 + LSH - 8 - t)) * 0.62, wash = hit < 1e9 ? lsStruck(t, hits[i]) : null; if (t > hit + 5 || x > w + 16) continue; const k = lsIn(t, hit, 6); lsMon(g, W[i % W.length], 'Walk', t + i * 9, -1, x + k * 7, y + (i % 2 ? 4 : -3), { ring: LSC.foe, wash: wash, up: Math.sin(k * 3.14) * 4 }); }
    const s = hits.map(function (q) { return lsSwing(t, q); }).find(function (q) { return q >= 0; }); lsMon(g, LSA.me, s !== undefined ? 'Attack' : 'Idle', s !== undefined ? s : t, 1, mx, y, { ring: LSC.me }); hits.forEach(function (q, i) { const Y = y + (i % 2 ? 4 : -3); lsSlash(g, t, q, mx + 17, y - 9, 1); lsFx(g, 'dust', mx + 22, Y, t - q - LSH - 3); lsBurst(g, mx + 22, Y - 9, t - q - LSH, ['#ffffff', '#ffd9a0', LSC.foe], 12, 15); }); } },
  // at base: coins go into the bag, and an item comes out
  shop: { L: 210, at: 112, cut: true, draw: function (g, w, h, t) {
    lsGround(g, w, h, 'skirmish', 86, 206); const mx = w * 0.36, y = h * 0.76, bx = w - 21, by = h - 17, press = t > 44 && t < 58; lsMon(g, LSA.me, t > 124 && t < 170 ? 'Pose' : 'Idle', t > 124 && t < 170 ? t - 124 : t, 0, mx, y, { ring: LSC.me, wash: t > 118 && t < 123 ? '#ffffff' : null });
    lsBag(g, bx, by, press); lsFly(t, 56, 5, 6, 26, [mx, y - 24], [bx, by - 4], 14, function (x, Y, i) { lsCoin(g, x, Y, t / 4 + i); }); if (t < 96) lsText(g, '₽450', mx, y - 32, LSC.gold); lsFly(t, 100, 1, 1, 20, [bx, by - 6], [mx, y - 14], 20, function (x, Y) { lsItem(g, x, Y); });
    if (t >= 120) { lsFx(g, 'sparkle', mx, y, t - 120); lsItem(g, mx, y - 32 - Math.round(lsOut(lsIn(t, 120, 12)) * 3)); lsPop(g, '+', mx + 11, y - 26, t - 122, '#8dff9a'); } if (LSA.thumb && t > 26 && t < 78) lsThumb(g, bx + lsMix(10, 0, lsIn(t, 26, 14)) + lsMix(0, 10, lsIn(t, 62, 14)), by + 1 + lsMix(12, 0, lsIn(t, 26, 14)) + lsMix(0, 12, lsIn(t, 62, 14)), 1, press); } },
  // a tower alone tickles; with you beside it, it hits hard
  stand: { L: 270, at: 172, cut: true, draw: function (g, w, h, t) {
    lsGround(g, w, h, 'skirmish', 611, 142); const y = h - 12, tx = 27, wx = w - 15, here = lsIn(t, 96, 34), shots = [16, 52, 136, 172, 206], dead = 206 + 16; lsTower(g, 0, 0, 0, tx, y - 3, 0); const last = shots.filter(function (q) { return t >= q + 16; }), a = last.length ? t - last[last.length - 1] - 16 : 99, big = last.length > 2;
    if (t < dead + 5) { lsMon(g, LSA.wild[0], t < 14 ? 'Walk' : 'Idle', t, -1, wx + Math.max(0, 14 - t), y, { ring: LSC.foe, wash: a < 4 ? big ? '#ffffff' : 'rgba(255,255,255,.6)' : null }); lsBar(g, wx, y - 24, 15, [1, 0.94, 0.88, 0.58, 0.28, 0][last.length], LSC.foe); }
    if (here) lsMon(g, LSA.me, here < 1 ? 'Walk' : 'Idle', t, 1, lsMix(-14, tx + 21, here), y + 3, { ring: LSC.me }); shots.forEach(function (q, i) { const k = (t - q) / 16, hard = i > 1; if (k > 0 && k < 1) { const x = lsMix(tx, wx, k), Y = lsMix(y - 36, y - 9, k * k); if (hard) lsOval(g, x, Y, 5, 5, 'rgba(120,190,255,.45)'); lsShot(g, x, Y, LSC.me, '#ffffff'); } lsPop(g, hard ? '98' : '6', wx - 2, y - 25, t - q - 16, hard ? LSC.gold : '#c3cde8', hard ? 7 : 5); lsBurst(g, wx, y - 9, t - q - 16, hard ? ['#ffffff', '#a8d4ff', LSC.me] : ['#c3cde8'], hard ? 12 : 4, hard ? 14 : 7); }); lsFx(g, 'dust', wx, y, t - dead - 3); } },
  // the last wave's boss goes down in front of your core
  last: { L: 250, at: 96, cut: true, z: 1, draw: function (g, w, h, t) {
    lsGround(g, w, h, 'skirmish', 611, 142); const y = h - 14, b = [30, 70, 110], fell = b[2] + LSH, bx = w - 30, mx = w - 66, boss = HORDE.boss[MODES.survival.waves], k = t - fell; lsTower(g, 0, 2, 0, 33, y - 2, 0); const hit = b.map(function (q) { return lsStruck(t, q); }).find(Boolean);
    if (k < 26 && (k < 8 || k & 2)) lsMon(g, boss, k > 0 ? 'Hurt' : 'Idle', k > 0 ? k : t, -1, bx + (hit ? 2 : 0), y, { ring: LSC.foe, wash: hit || null, big: !!SC[scKey(boss, 'big')] }); if (k < 0) lsBar(g, bx, y - 62, 32, 1 - b.filter(function (q) { return t > q + LSH; }).length * 0.34, LSC.foe);
    const s = b.map(function (q) { return lsSwing(t, q); }).find(function (q) { return q >= 0; }); lsMon(g, LSA.me, s !== undefined ? 'Attack' : k > 22 ? 'Pose' : 'Idle', s !== undefined ? s : k > 22 ? k - 22 : t, k > 22 ? 0 : 1, mx, y + 3, { ring: LSC.me }); b.forEach(function (q) { lsSlash(g, t, q, mx + 18, y - 9, 1); lsBurst(g, bx - 8, y - 18, t - q - LSH, ['#ffffff', '#ffd9a0', LSC.foe], 12, 16); }); lsFx(g, 'dust', bx, y, k - 16, 1.3); lsConfetti(g, w, h, k - 20); } },
  // two rivals trade blows in the middle of the Stadium
  duel: { L: 240, at: 44, cut: true, draw: function (g, w, h, t) {
    lsGround(g, w, h, 'arena', 370, 196); const cx = w / 2, y = Math.round(h * 0.76), b = [26, 66, 106, 146], out = 146 + LSH, A = [b[0], b[2], b[3]], F = [b[1]], near = lsIn(t, 0, 18), k = t - out;
    const mh = lsStruck(t, F[0]), fh = A.map(function (q) { return lsStruck(t, q); }).find(Boolean), s = A.map(function (q) { return lsSwing(t, q); }).find(function (q) { return q >= 0; }), f = lsSwing(t, F[0]), mx = cx - 14 - (1 - near) * 12 - (mh ? 2 : 0), fx = cx + 14 + (1 - near) * 12 + (fh ? 2 : 0) + Math.max(0, Math.min(k, 14));
    if (k < 24 && (k < 10 || k & 2)) lsMon(g, LSA.foe, k > 0 ? 'Hurt' : f >= 0 ? 'Attack' : near < 1 ? 'Walk' : 'Idle', k > 0 ? k : f >= 0 ? f : t, -1, fx, y, { ring: LSC.foe, wash: fh || null, up: k > 0 && k < 14 ? Math.sin(k / 14 * 3.14) * 7 : 0 });
    lsMon(g, LSA.me, s !== undefined ? 'Attack' : k > 26 ? 'Pose' : near < 1 ? 'Walk' : 'Idle', s !== undefined ? s : k > 26 ? k - 26 : t, k > 26 ? 0 : 1, mx, y, { ring: LSC.me, wash: mh }); A.forEach(function (q) { lsSlash(g, t, q, cx + 11, y - 10, 1); lsBurst(g, cx + 14, y - 10, t - q - LSH, ['#ffffff', '#ffd9a0', LSC.foe], 10, 13); }); F.forEach(function (q) { lsSlash(g, t, q, cx - 11, y - 10, -1); lsBurst(g, cx - 14, y - 10, t - q - LSH, ['#ffffff', '#a8d4ff', LSC.me], 10, 13); });
    lsBar(g, w * 0.25, 5, Math.round(w * 0.36), t > F[0] + LSH ? 0.62 : 1, LSC.me); lsBar(g, w * 0.75, 5, Math.round(w * 0.36), [1, 0.6, 0.28, 0][A.filter(function (q) { return t > q + LSH; }).length], LSC.foe); lsPop(g, 'KO', cx + 16, y - 18, k, LSC.gold); } },
  // a shot comes in; a swing breaks it
  cut: { L: 130, at: 46, draw: function (g, w, h, t) {
    lsGround(g, w, h, 'arena', 370, 196); const y = Math.round(h * 0.76), mx = 17, fx = w - 15, at = 40, hit = at + LSH, k = (t - 16) / (hit - 16), f = lsSwing(t, 6), s = lsSwing(t, at); lsMon(g, LSA.foe, f >= 0 ? 'Shoot' : 'Idle', f >= 0 ? f : t, -1, fx, y, { ring: LSC.foe }); lsMon(g, LSA.me, s >= 0 ? 'Attack' : 'Idle', s >= 0 ? s : t, 1, mx, y, { ring: LSC.me });
    if (k > 0 && k < 1) { const x = lsMix(fx - 9, mx + 17, k), Y = y - 10; for (let i = 1; i < 5; i++) { g.fillStyle = i < 3 ? '#ffb8a8' : LSC.foe; g.fillRect(Math.round(x + i * 4), Math.round(Y + Math.sin(t * 0.5 + i) * 1.4), i < 3 ? 2 : 1, i < 3 ? 2 : 1); } lsShot(g, x, Y, LSC.foe, '#ffffff'); } lsSlash(g, t, at, mx + 15, y - 10, 1); lsBurst(g, mx + 19, y - 10, t - hit, ['#ffffff', '#ffd0c8', LSC.foe], 14, 15); lsPop(g, 'cut!', mx + 22, y - 18, t - hit, '#ffffff'); } },
  // three KOs, three stars
  kos: { L: 250, at: 190, cut: true, draw: function (g, w, h, t) {
    lsGround(g, w, h, 'arena', 370, 196); const cx = w / 2, y = h - 7, at = [30, 70, 110], n = at.filter(function (q) { return t >= q; }).length, won = t - 118; lsMon(g, LSA.me, won > 0 ? 'Pose' : 'Idle', won > 0 ? won : t, 0, cx, y, { ring: LSC.me, up: won > 40 && won < 90 ? Math.abs(Math.sin((won - 40) / 50 * 6.2832)) * 4 : 0 });
    at.forEach(function (q, i) { const X = Math.round(cx + (i - 1) * 16), a = t - q, Y = 9 - (a >= 0 && a < 8 ? Math.round(Math.sin(a / 8 * 3.14) * 3) : 0), p = bico('ko', a >= 0 ? a < 4 ? '#ffffff' : LSC.gold : '#46507a'); lsOval(g, X, Y, 7, 7, LSC.night); g.drawImage(p, X - (p.width >> 1), Y - (p.height >> 1)); lsBurst(g, X, Y, a, ['#ffffff', '#fff3a0', LSC.gold], 10, 12); }); if (n === 3) lsConfetti(g, w, h, won - 6); } },
  // alone in the ring, a point a second
  hold: { L: 240, at: 100, cut: true, draw: function (g, w, h, t) { const n = Math.floor(t / 40); lsHill(g, w, h, LSC.me, t); lsMon(g, LSA.me, 'Idle', t, 0, w / 2, h * 0.72, { ring: LSC.me }); lsScore(g, w, 12 + n, 9, t % 40 < 5 && n); if (n) lsPop(g, '+1', w / 2 + 15, h * 0.72 - 14, t % 40, LSC.gold); } },
  // a rival steps in and the count stops, until it is knocked out
  stop: { L: 260, at: 82, cut: true, draw: function (g, w, h, t) {
    const cx = w / 2, y = Math.round(h * 0.72), b = [96, 134], out = b[1] + LSH, inn = lsIn(t, 26, 30), both = t > 46 && t < out, k = t - out, hit = lsStruck(t, b[0]) || lsStruck(t, b[1]), s = b.map(function (q) { return lsSwing(t, q); }).find(function (q) { return q >= 0; }); lsHill(g, w, h, both ? '#ffffff' : LSC.me, t, both);
    lsMon(g, LSA.me, s !== undefined ? 'Attack' : 'Idle', s !== undefined ? s : t, t > 26 && k < 20 ? 1 : 0, cx - 11, y, { ring: LSC.me }); if (inn && k < 24 && (k < 12 || k & 2)) lsMon(g, LSA.foe, k > 0 ? 'Hurt' : inn < 1 ? 'Walk' : 'Idle', k > 0 ? k : t, -1, lsMix(w + 14, cx + 16, inn) + (hit ? 2 : 0) + clamp(k, 0, 14) * 1.4, y, { ring: LSC.foe, wash: hit, up: k > 0 && k < 14 ? Math.sin(k / 14 * 3.14) * 8 : 0 });
    b.forEach(function (q) { lsSlash(g, t, q, cx + 11, y - 10, 1); lsBurst(g, cx + 16, y - 10, t - q - LSH, ['#ffffff', '#ffd9a0', LSC.foe], 11, 14); }); const m = k > 0 ? Math.floor(k / 34) : 0; lsScore(g, w, 27 + m, 9, k > 0 && k % 34 < 5 && m, both); if (m && k > 0) lsPop(g, '+1', cx + 4, y - 14, k % 34, LSC.gold); } },
  // the last points of a hundred
  count: { L: 250, at: 190, cut: true, draw: function (g, w, h, t) { const n = Math.min(4, Math.floor(t / 30)), won = t - 120; lsHill(g, w, h, LSC.me, t); lsMon(g, LSA.me, won > 0 ? 'Pose' : 'Idle', won > 0 ? won : t, 0, w / 2, h * 0.72, { ring: LSC.me, up: won > 40 && won < 90 ? Math.abs(Math.sin((won - 40) / 50 * 6.2832)) * 4 : 0 }); lsScore(g, w, MODES.hill.win - 4 + n, 61, t % 30 < 5 && n && won < 6); if (won > 0) { lsFx(g, 'sparkle', w / 2, h * 0.72, won); lsConfetti(g, w, h, won - 4); } } },
  // three of a team, their Pokémon drawn anew each time
  random: { L: 210, at: 30, draw: function (g, w, h, t) {
    lsGround(g, w, h, 'skirmish', 86, 206); const all = LSA.team.concat(LSA.foes), y = h * 0.78, r = Math.floor(t / 70), a = t % 70; for (let i = 0; i < 3; i++) { const q = a - 46 - i * 5, x = w / 2 + (i - 1) * Math.min(27, w * 0.3), who = all[(i + (r + (q >= 6 ? 1 : 0)) % 3 * 2) % all.length], Y = y + (i === 1 ? 3 : -2);
      lsMon(g, who, 'Idle', t + i * 11, 0, x, Y, { ring: LSC.me, wash: q >= 0 && q < 12 ? '#ffffff' : null, sq: q >= 0 && q < 12 ? Math.sin(q / 12 * 3.14) * -0.24 : 0 }); lsBurst(g, x, Y - 11, q - 6, ['#ffffff', '#fff3a0', LSC.gold], 12, 15); if (q < 0 || q > 14) lsText(g, '?', x, Y - 33 + (((t / 12 + i) | 0) % 2), LSC.gold, 7); } } },
  // the Rift from above: three lanes, and you on the way to yours
  lanes: { L: 260, at: 150, cut: true, draw: function (g, w, h, t) { lsMap(g, w, h, t); } },
  // the last hit on a minion pays
  lasthit: { L: 200, at: 62, draw: function (g, w, h, t) {
    lsGround(g, w, h, 'skirmish', 611, 138); const cx = w / 2, y = Math.round(h * 0.76), mx = cx - 15, fx = cx + 13, ax = cx + 27, m1 = 12, at = 34, dead = at + LSH, back = lsIn(t, 144, 44), n = lsFly(t, dead + 4, 4, 5, 24, [fx, y - 10], [18, 7], 12, function (x, Y, i) { lsCoin(g, x, Y, t / 4 + i); });
    lsMon(g, LSA.min[0], lsSwing(t, m1) >= 0 ? 'Attack' : t > 80 && t < 150 ? 'Walk' : 'Idle', lsSwing(t, m1) >= 0 ? t - m1 : t, 1, mx - 12, y - 10, { ring: LSC.me }); if (t < dead || back) { const x = back ? lsMix(w + 14, fx, back) : fx; lsMon(g, LSA.min[1], back && back < 1 ? 'Walk' : 'Idle', t, -1, x, y, { ring: LSC.foe, wash: lsStruck(t, m1) ? 'rgba(255,255,255,.6)' : null }); if (!back) lsBar(g, x, y - 24, 15, t < m1 + LSH ? 0.32 : 0.14, LSC.foe); }
    const s = lsSwing(t, at); lsMon(g, LSA.me, s >= 0 ? 'Attack' : 'Idle', s >= 0 ? s : t, 1, mx, y + 1, { ring: LSC.me }); lsSlash(g, t, at, cx + 10, y - 9, 1); lsBurst(g, fx, y - 9, t - dead, ['#ffffff', '#fff3a0', LSC.gold], 14, 17); lsFx(g, 'dust', fx, y, t - dead); lsPop(g, '+₽22', fx + 2, y - 20, t - dead, LSC.gold); g.fillStyle = 'rgba(11,16,32,.72)'; g.fillRect(3, 2, 32, 11); lsCoin(g, 9, 7, 0); lsText(g, String(128 + (n * 11 >> 1)), 23, 7, n && n < 4 ? '#ffffff' : LSC.gold, 7); } },
  // the tower shoots the minions, so you can hit it
  push: { L: 250, at: 100, cut: true, draw: function (g, w, h, t) {
    lsGround(g, w, h, 'skirmish', 611, 142); const tx = w - 25, y = h - 11, near = lsIn(t, 0, 34), b = [48, 86, 124, 162], sh = [40, 78, 116], s = b.map(function (q) { return lsSwing(t, q); }).find(function (q) { return q >= 0; }), n = b.filter(function (q) { return t > q + LSH; }).length, M = [tx - 34, y + 5], M2 = [tx - 47, y - 5]; lsTower(g, 1, 0, Math.min(3, n), tx, y - 3, lsHitAny(t, b));
    const off = (1 - near) * 40, up = t - 116 - 16; lsMon(g, LSA.min[0], near < 1 ? 'Walk' : 'Idle', t, 1, M2[0] - off, M2[1], { ring: LSC.me }); lsMon(g, LSA.me, s !== undefined ? 'Attack' : near < 1 ? 'Walk' : 'Idle', s !== undefined ? s : t, 1, tx - 27 - off, y - 1, { ring: LSC.me }); if (up < 4) lsMon(g, LSA.min[0], near < 1 ? 'Walk' : 'Idle', t + 9, 1, M[0] - off, M[1], { ring: LSC.me, wash: sh.some(function (q) { return t - q - 16 >= 0 && t - q - 16 < 4; }) ? '#ffffff' : null });
    sh.forEach(function (q) { const k = (t - q) / 16; if (k > 0 && k < 1) lsShot(g, lsMix(tx, M[0], k), lsMix(y - 38, M[1] - 8, k * k), LSC.foe, '#ffffff'); lsBurst(g, M[0], M[1] - 8, t - q - 16, ['#ffffff', '#ffd0c8', LSC.foe], 8, 10); }); lsFx(g, 'dust', M[0], M[1], up); b.forEach(function (q) { lsSlash(g, t, q, tx - 15, y - 10, 1); lsBurst(g, tx - 12, y - 13, t - q - LSH, ['#ffffff', '#c9c4d4', '#8a8698'], 9, 12); }); } },
  // ----- the controls on a phone -----
  stick: { L: 240, at: 30, hand: true, draw: function (g, w, h, t) {
    lsGround(g, w, h, 'skirmish', 611, 146); const leg = Math.floor(t / 60) % 4, k = (t % 60) / 60, D = [[1, 0], [0, 1], [-1, 0], [0, -1]], d = D[leg], p = D[(leg + 3) % 4], q = Math.min(1, k * 5), dx = lsMix(p[0], d[0], q) * 6, dy = lsMix(p[1], d[1], q) * 6, R = [clamp(w - 45, 10, 40), clamp(h - 34, 8, 22)], c = [[0, 0], [1, 0], [1, 1], [0, 1]][leg], X = w - 10 - R[0] + (c[0] + d[0] * k) * R[0], Y = h - 5 - R[1] + (c[1] + d[1] * k) * R[1];
    lsMon(g, LSA.me, 'Walk', t, ['2', '0', '6', '4'][leg], X, Y, { ring: LSC.me }); lsStick(g, 17, h - 16, dx, dy); lsThumb(g, 17 + dx, h - 15 + dy, -1, true); } },
  attack: { L: 156, at: 40, hand: true, draw: function (g, w, h, t) {
    lsGround(g, w, h, 'skirmish', 611, 138); const y = Math.round(h * 0.56), b = [18, 46, 74], down = t > 12 && t < 104, fx = Math.min(w - 12, 38), s = b.map(function (q) { return lsSwing(t, q); }).find(function (q) { return q >= 0; }), dead = b[2] + LSH, back = lsIn(t, 112, 36), n = b.filter(function (q) { return t > q + LSH; }).length, hit = b.map(function (q) { return lsStruck(t, q); }).find(Boolean);
    if (t < dead || back) { const x = back ? lsMix(w + 12, fx, back) : fx + (hit ? 1 : 0); lsMon(g, LSA.min[1], back && back < 1 ? 'Walk' : 'Idle', t, -1, x, y, { ring: LSC.foe, wash: hit || null }); if (!back) lsBar(g, x, y - 22, 13, 1 - n * 0.34, LSC.foe); } lsMon(g, LSA.me, s !== undefined ? 'Attack' : 'Idle', s !== undefined ? s : t, 1, 14, y, { ring: LSC.me }); b.forEach(function (q) { lsSlash(g, t, q, fx - 3, y - 9, 1); lsBurst(g, fx, y - 9, t - q - LSH, ['#ffffff', '#ffd9a0', LSC.foe], 9, 12); }); lsFx(g, 'dust', fx, y, t - dead);
    lsButton(g, w - 14, h - 13, 11, 'swords', LSC.gold, down); lsThumb(g, w - 12, h - 10, 1, down); } },
  aim: { L: 170, at: 62, hand: true, draw: function (g, w, h, t) {
    lsGround(g, w, h, 'skirmish', 611, 138); const y = h - 9, bx = w - 15, by = h - 13, tx = w - 13, ty = 21, drag = lsOut(lsIn(t, 24, 26)), held = t > 14 && t < 78, k = (t - 78) / 14, hit = 92, mx = 12; const back = lsIn(t, 128, 34); if (t < hit + 5 || back) lsMon(g, LSA.min[1], back && back < 1 ? 'Walk' : 'Idle', t, -1, back ? lsMix(w + 12, tx, back) : tx, ty, { ring: LSC.foe, wash: t >= hit && t < hit + 5 ? '#ffffff' : null });
    const ax = tx - mx, ay = ty - 8 - (y - 10); if (held && drag > 0.1) for (let i = 2; i < 10; i++) { const q = i / 10 * drag; g.fillStyle = (i + (t >> 2)) % 3 ? '#a8d4ff' : '#ffffff'; g.fillRect(Math.round(mx + ax * q) - 1, Math.round(y - 10 + ay * q) - 1, 2, 2); } const s = t >= 70 && t < 96 ? t - 70 : -1; lsMon(g, LSA.me, s >= 0 ? 'Shoot' : 'Idle', s >= 0 ? s : t, '3', mx, y, { ring: LSC.me });
    if (k > 0 && k < 1) { const x = mx + ax * k, Y = y - 10 + ay * k; lsOval(g, x, Y, 4, 4, 'rgba(120,190,255,.5)'); lsShot(g, x, Y, LSC.me, '#ffffff'); } lsBurst(g, tx, ty - 8, t - hit, ['#ffffff', '#a8d4ff', LSC.me], 14, 16); lsFx(g, 'dust', tx, ty, t - hit - 3); const ox = Math.round(-6 * (held ? drag : 0)), oy = Math.round(-5 * (held ? drag : 0)); lsButton(g, bx, by, 9, 'star', '#8fd0ff', held); if (held) { lsRing(g, bx, by, 12, 12, '#a8d4ff'); } lsThumb(g, bx + ox + 1, by + oy + 2, 1, held); } }
};
function lsHitAny(t, b) { for (let i = 0; i < b.length; i++) { const a = t - b[i] - LSH; if (a >= 0 && a < 6) return a & 2 ? 1 : -1; } return 0; }
// Three blows bring down a tower of kind lv at x.
function lsFall(g, w, h, t, x, lv, b0) {
  const y = h - 14, b = [b0, b0 + 38, b0 + 76], fell = b[2] + LSH, mx = x - 40, n = b.filter(function (q) { return t > q + LSH; }).length, s = b.map(function (q) { return lsSwing(t, q); }).find(function (q) { return q >= 0; }), won = t - fell - 20; lsGround(g, w, h, 'skirmish', 611, 142); lsTower(g, 1, lv, [0, 1, 3, 4][n], x, y - 2, lsHitAny(t, b));
  lsMon(g, LSA.me, s !== undefined ? 'Attack' : won > 0 ? 'Pose' : 'Idle', s !== undefined ? s : won > 0 ? won : t, won > 0 ? 0 : 1, mx, y + 4, { ring: LSC.me }); lsMon(g, LSA.min[0], 'Idle', t, 1, mx - 15, y - 5, { ring: LSC.me });
  b.forEach(function (q) { lsSlash(g, t, q, x - 22, y - 8, 1); lsBurst(g, x - 17, y - 13, t - q - LSH, ['#ffffff', '#c9c4d4', '#8a8698'], 10, 14); }); lsFx(g, 'boom', x, y, t - fell, 1.3); lsConfetti(g, w, h, won);
}
// The Stadium's ring in a colour; when nobody has it alone it is grey and broken.
function lsHill(g, w, h, c, t, off) { lsGround(g, w, h, 'arena', 370, 244 - Math.round(h * 0.18)); const y = Math.round(h * 0.7), rx = Math.min(37, (w >> 1) - 4); g.globalAlpha = off ? 0.1 : 0.2 + 0.07 * Math.sin(t * 0.157); lsOval(g, w / 2, y, rx, 15, c); g.globalAlpha = 1; lsRing(g, w / 2, y, rx, 15, off ? (t >> 3) % 2 ? '#ffffff' : '#9aa6c8' : c, 2); if (!off) { const k = t % 40 / 40; g.globalAlpha = 1 - k; lsRing(g, w / 2, y, Math.round(rx * k), Math.round(15 * k), '#ffffff'); g.globalAlpha = 1; } }
function lsScore(g, w, a, b, pop, off) { const c = w >> 1; g.fillStyle = 'rgba(11,16,32,.78)'; g.fillRect(c - 24, 1, 48, 11); g.fillStyle = LSC.me; g.fillRect(c - 24, 1, 2, 11); g.fillStyle = LSC.foe; g.fillRect(c + 22, 1, 2, 11); lsText(g, String(a), c - 11, 6, pop ? '#ffffff' : '#a8d4ff'); lsText(g, off ? '!' : ':', c, 6, off ? LSC.gold : '#aab5d8'); lsText(g, String(b), c + 11, 6, '#ffb8b0'); }
// The shop's bag, as on its button, and an item out of it.
const LSBAG = ['....oooo....', '...o....o...', '...o....o...', '.oooooooooo.', '.obbbbbbbbo.', 'obbbbbbbbbbo', 'obbbbccbbbbo', 'obbbccccbbbo', 'obbbccccbbbo', 'obbbbccbbbbo', 'odbbbbbbbbdo', '.oddddddddo.', '.oooooooooo.'], LSITM = ['...ooo...', '..owwwo..', '.owrrrwo.', '.orrrrro.', 'orrwrrrro', 'orwrrrrdo', 'orrrrrrdo', '.orrrrdo.', '..oddddo.', '...ooo...'];
const LSPAL = { o: '#1a0f08', b: '#c98a3a', c: '#ffe59a', d: '#8a5a20', w: '#ffd8e4', r: '#ff5a7a' };
function lsBits(g, R, x, y, P) { R.forEach(function (r, j) { for (let i = 0; i < r.length; i++) { const c = P[r[i]]; if (c) { g.fillStyle = c; g.fillRect(x + i, y + j, 1, 1); } } }); }
function lsBag(g, x, y, on) { lsOval(g, x, y + 1, 14, 14, '#05060c'); lsOval(g, x, y, 13, 13, on ? '#fff0b0' : LSC.gold); lsOval(g, x, y + (on ? 1 : 0), 11, 11, '#1c2644'); lsBits(g, LSBAG, Math.round(x) - 6, Math.round(y) - 7 + (on ? 1 : 0), LSPAL); }
function lsItem(g, x, y) { lsBits(g, LSITM, Math.round(x) - 4, Math.round(y) - 5, LSPAL); }
// The Rift in small: lanes along two sides and across, the river between, a camp here and there; yours lights up as you go.
function lsMap(g, w, h, t) {
  const n = h - 6, x0 = Math.round(w / 2 - n / 2), y0 = 3, P = function (u, v) { return [Math.round(x0 + u * n), Math.round(y0 + (1 - v) * n)]; }, role = LSA.role, lane = role === 'jungle' ? -1 : ROLE_LANE[role], in1 = 0.12, in2 = 0.88;
  const L = [[[in1, in1], [in1, in2], [in2, in2]], [[in1, in1], [in2, in2]], [[in1, in1], [in2, in1], [in2, in2]]], J = [[in1, in1], [0.27, 0.38], [0.24, 0.6], [0.44, 0.62], [0.27, 0.38]], line = function (p, q, c, s) { const a = P(p[0], p[1]), b = P(q[0], q[1]), k = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])); g.fillStyle = c; for (let i = 0; i <= k; i++) g.fillRect(Math.round(lsMix(a[0], b[0], i / k)) - (s >> 1), Math.round(lsMix(a[1], b[1], i / k)) - (s >> 1), s, s); };
  g.fillStyle = '#16301f'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 4) for (let x = (y >> 2) % 2 * 4; x < w; x += 8) { g.fillStyle = '#1d3d28'; g.fillRect(x, y, 3, 2); } g.fillStyle = '#05060c'; g.fillRect(x0 - 2, y0 - 2, n + 4, n + 4); g.fillStyle = '#2f6b3c'; g.fillRect(x0, y0, n, n); for (let i = 0; i < 60; i++) { g.fillStyle = i % 2 ? '#3a7d48' : '#265a33'; g.fillRect(x0 + i * 37 % (n - 2), y0 + i * 23 % (n - 2), 2, 2); }
  line([0.04, 0.96], [0.96, 0.04], '#2a6fb8', 5); line([0.04, 0.96], [0.96, 0.04], '#4a9ae0', 3); L.forEach(function (l, i) { for (let k = 1; k < l.length; k++) line(l[k - 1], l[k], '#6b4a26', 5); }); L.forEach(function (l, i) { for (let k = 1; k < l.length; k++) line(l[k - 1], l[k], i === lane && (t >> 4) % 2 ? '#ffe59a' : i === lane ? '#e8c06a' : '#a9824c', 3); });
  const camps = [[0.27, 0.38], [0.24, 0.6], [0.44, 0.62], [0.6, 0.27], [0.4, 0.22], [0.73, 0.62], [0.76, 0.4], [0.56, 0.38]]; camps.forEach(function (c, i) { const p = P(c[0], c[1]), on = lane < 0 && i < 3; g.fillStyle = '#05060c'; g.fillRect(p[0] - 2, p[1] - 2, 5, 5); g.fillStyle = on && (t >> 4) % 2 ? '#fff3a0' : on ? LSC.gold : '#8a9a5a'; g.fillRect(p[0] - 1, p[1] - 1, 3, 3); });
  [[in1, in1, 0], [in2, in2, 1]].forEach(function (b) { const p = P(b[0], b[1]); lsOval(g, p[0], p[1], 5, 5, '#05060c'); lsOval(g, p[0], p[1], 4, 4, b[2] ? LSC.foe : LSC.me); lsOval(g, p[0], p[1], 1, 1, '#ffffff'); }); [[in1, 0.5], [in1, 0.7], [0.34, 0.34], [0.43, 0.43], [0.5, in1], [0.7, in1]].forEach(function (q) { [[q[0], q[1], LSC.me], [1 - q[0], 1 - q[1], LSC.foe]].forEach(function (s) { const p = P(s[0], s[1]); g.fillStyle = '#05060c'; g.fillRect(p[0] - 2, p[1] - 2, 4, 4); g.fillStyle = s[2]; g.fillRect(p[0] - 1, p[1] - 1, 2, 2); }); });
  const R = lane < 0 ? J : [L[lane][0], lane === 1 ? [0.47, 0.47] : L[lane][1]], k = Math.min(1, lsIn(t, 20, 150)) * (R.length - 1), i = Math.min(R.length - 2, Math.floor(k)), q = P(lsMix(R[i][0], R[i + 1][0], k - i), lsMix(R[i][1], R[i + 1][1], k - i)), ping = t % 40 / 40;
  g.globalAlpha = 1 - ping; lsRing(g, q[0], q[1], Math.round(3 + ping * 7), Math.round(3 + ping * 7), '#ffffff'); g.globalAlpha = 1; lsOval(g, q[0], q[1], 4, 4, '#05060c'); lsOval(g, q[0], q[1], 3, 3, '#ffffff'); lsOval(g, q[0], q[1], 2, 2, LSC.me);
  if (w > n + 34) { const pt = x0 + n + (w - x0 - n) / 2; lsMon(g, LSA.me, 'Walk', t, 0, pt, h * 0.7, { ring: LSC.me }); }
}

function lsDraw(k, g, w, h, t) { LSA.t = t; LES[k].draw(g, w, h, t); }

// ----- the card -----
// Each kind of match: its title, and its rules as [scene, line]. Shown before its first match (Settings shows them again).
const LESSON = {
  skirmish: { t: 'Skirmish: one lane', s: [['march', 'Push up the lane with your minions'], ['farm', 'Beat minions and wild Pokémon for levels and ◆'], ['score', 'Stand in the ring to score your ◆'], ['core', 'Break the core, or lead when time is up']] },
  survival: { t: 'Survival: ' + MODES.survival.waves + ' waves', s: [['wave', 'Wild Pokémon come at your towers in waves'], ['shop', 'Spend coins (₽) in the shop at your base'], ['stand', 'Towers hit hard only with you beside them'], ['last', 'Beat the last wave before your core falls']] },
  duel: { t: 'Duel: one against one', s: [['duel', 'Just you and one rival'], ['cut', 'Fighting up close, your swings cut shots'], ['kos', 'First to ' + MODES.duel.kos + ' KOs wins']] },
  hill: { t: 'King of the hill', s: [['hold', 'Hold the ring alone to score'], ['stop', 'A rival inside stops the count'], ['count', 'First to ' + MODES.hill.win + ' points wins']] },
  brawl: { t: 'Brawl: random Pokémon', s: [['random', 'Three a side, everyone on a random Pokémon'], ['shop', 'Buy an item before you leave base'], ['score', 'Take ◆ to the ring by their tower to score'], ['core', 'Break the core, or lead after ' + BRAWL.mins + ' minutes']] },
  rift: { t: 'The Rift: three lanes', s: [['lanes', ''], ['lasthit', 'Last hits pay coins (₽) for the shop at base'], ['push', 'Towers shoot minions first: push with yours'], ['nexus', 'Break an inhibitor, then the nexus']] }
};
const LSROLE = { top: 'Start in the top lane', jungle: 'Start with the camps between the lanes', mid: 'Start in the middle lane', bot: 'Start in the bottom lane', support: 'Go to the bottom lane with your partner' };
const LSTOUCH = [['stick', 'Move'], ['attack', 'Hold to attack'], ['aim', 'Tap a move, or drag to aim']];
// The scenes of a list in a row or a grid. They are one picture each to a screen reader: the line under it says it all.
function lsGrid(list, cls) {
  const d = el('div', 'lsg ' + (cls || '')); d.dataset.n = list.length;
  list.forEach(function (x) { const f = el('figure'), b = el('div', 'lsb'), c = document.createElement('canvas'); c.setAttribute('aria-hidden', 'true'); c.dataset.ls = x[0]; b.appendChild(c); f.appendChild(b); f.appendChild(el('figcaption', '', x[1] || LSROLE[LSA.role] || LSROLE.mid)); d.appendChild(f); }); return d;
}
// Keys as keys: [[caps], what they do].
function lsKeys(list, cls) { const d = el('div', 'lsk ' + cls); list.forEach(function (x) { const s = el('span'); x[0].forEach(function (k) { s.appendChild(el('kbd', '', k)); }); s.appendChild(document.createTextNode(x[1])); d.appendChild(s); }); return d; }
function lsKeyboard(kind) { const rf = kind === 'rift', open = kind === 'duel' || kind === 'hill';  return lsKeys([[[K('w'), K('a'), K('s'), K('d')], 'move'], [['Mouse'], 'aim'], [['Click', 'Space'], 'hold to attack'], [[K('q'), K('e'), K('r')], 'moves']].concat(open ? [] : [[[K('z')], kind === 'survival' ? 'hit wild Pokémon' : 'hit minions']], open || kind === 'survival' ? [] : [[[K('x')], 'hit the tower']], [[[K('b')], 'go to base'], [[K('i')], 'shop']], rf ? [[[K('v')], 'Smite'], [[K('g')], 'ping']] : [], [[['Tab'], 'scores'], [['Esc'], 'pause']]), 'kb'); }
function lsPad(rf) { const N = padName; return lsKeys([[['Left stick'], 'move'], [[N(PADB.RT), N(PADB.A)], 'hold to attack'], [[N(PADB.LB), N(PADB.RB), N(PADB.LT)], 'moves: hold, and aim with the right stick'], [['↑'], 'shop'], [['←'], 'item'], [['↓'], 'go to base']].concat(rf ? [[['→'], 'Smite']] : [], [[[N(PADB.START)], 'pause']]), 'pd'); }
const LSGAP = 37; // how far apart their loops start
// Draws every scene under `root` for as long as live() says so.
function lsRun(root, live) {
  lsCast(); LSA.thumb = matchMedia('(pointer:coarse)').matches && !padOn; const cs = Array.prototype.slice.call(root.querySelectorAll('canvas[data-ls]')); if (!cs.length) return;
  pgRun(root.querySelector('h2,b') || root, live, function (t, n, still) {
    cs.forEach(function (cv, i) {
      if (cv.offsetParent === null) return; const R = cv.getBoundingClientRect(); if (R.bottom < 0 || R.top > innerHeight) return; const D = LES[cv.dataset.ls]; if (still && cv.still === R.width) return; // (a still picture is drawn again until all that is in it has loaded)
      pgFit(cv, D.z || 1.5); const g = cv.getContext('2d'), T = still ? D.at : (t + i * LSGAP) % D.L; g.imageSmoothingEnabled = false; g.globalAlpha = 1; LSA.wait = false; if (st.left && D.hand) g.setTransform(-1, 0, 0, 1, cv.width, 0); /* left-handed: the other way round */ lsDraw(cv.dataset.ls, g, cv.width, cv.height, T); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; cv.still = still && !LSA.wait ? R.width : 0;
      const e = Math.min(T, D.L - T); if (D.cut && !still && e < 6 && t > 12) { g.fillStyle = pxTone(LSC.night, 16 - Math.floor(e / 6 * 16)); g.fillRect(0, 0, cv.width, cv.height); }
    });
  });
}
function lsCard(box, kind) {
  const C = LESSON[kind], rf = kind === 'rift'; lsCast(); box.textContent = ''; box.appendChild(el('b', '', C.t)); box.appendChild(lsGrid(C.s)); box.appendChild(lsGrid(LSTOUCH, 'ph')); box.appendChild(lsKeyboard(kind)); box.appendChild(lsPad(rf));
  box.appendChild(el('em', '', padOn ? 'Press ' + padName(PADB.A) + ' to start' : matchMedia('(pointer:fine)').matches ? 'Click or press any key to start' : 'Tap anywhere to start'));
}
// How to play, as it opens: the same scenes at the head of its parts. They are taken down again when it shuts.
function lsHow() {
  const d = $('how'), S0 = S, box = d.querySelectorAll('[data-les]'); lsCast(); box.forEach(function (b) { b.textContent = ''; b.appendChild(b.dataset.les === 'touch' ? lsGrid(LSTOUCH, 'ph') : lsGrid(LESSON[b.dataset.les].s)); });
  lsRun(d, function () { if (S === S0 && d.classList.contains('open')) return true; box.forEach(function (b) { b.textContent = ''; }); return false; });
}
if (typeof module !== 'undefined') module.exports = { LES: LES, LESSON: LESSON, LSTOUCH: LSTOUCH, LSA: LSA };
