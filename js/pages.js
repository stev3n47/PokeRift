'use strict';
// ===== The results, a Pokémon's page (v137) and your trainer page (v148) =====
// The pages a player reads between matches, each with a small live scene drawn in the game's own pixels: the results are
// a medal ceremony in the Stadium, with the match's best and you on the blocks; a Pokémon's page has it walking the map you
// chose in the style and trail picked for it, so a choice shows at once; on your trainer page your partners walk in a row. A scene is a canvas at the art's own size which the
// screen scales up by a whole number of its pixels, drawn 30 times a second while it can be seen, and once in a while as a
// still picture with "Fewer effects" (or the system's reduced motion).
const PG = { n: 0 };
// Sizes cv to its box at about `want` CSS pixels an art pixel, a whole number of the screen's own pixels.
function pgFit(cv, want) {
  const dpr = Math.min(3, window.devicePixelRatio || 1), z = Math.max(1, Math.round(want * dpr)) / dpr, b = cv.parentNode, w = Math.ceil(b.clientWidth / z), h = Math.ceil(b.clientHeight / z);
  if (w && h && (cv.width !== w || cv.height !== h || cv.z !== z)) { cv.width = w; cv.height = h; cv.z = z; cv.style.width = w * z + 'px'; cv.style.height = h * z + 'px'; } return z;
}
// Draws while live() says so; draw(t, n, still): ticks (60 a second) since it was first seen, and since the last drawing.
function pgRun(cv, live, draw, done) {
  const me = ++PG.n; let last = 0, t = 0;
  const tick = function (now) {
    if (me !== PG.n || !cv.isConnected || !live()) { if (done) done(); return; }
    const seen = cv.offsetParent !== null; if (st.calm) { if (seen) draw(1e4, 0, true); setTimeout(function () { requestAnimationFrame(tick); }, 250); return; }
    if (!seen) last = 0; else if (!last || now - last > 30) { const n = last ? Math.min(5, (now - last) / 16.67) : 1; last = now; t += n; draw(t, n, false); }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
// Sparks in whole art pixels: x, y, their speed, life, colour, size and pull.
function pgSpark(ps, x, y, vx, vy, T, c, s, g) { if (ps.length < 220) ps.push({ x: x, y: y, vx: vx, vy: vy, t: 0, T: T, c: c, s: s || 1, g: g || 0 }); }
function pgSparks(g, ps, n) {
  for (let i = ps.length - 1; i >= 0; i--) { const p = ps[i]; p.t += n; if (p.t >= p.T) { ps.splice(i, 1); continue; } p.vy += p.g * n; p.x += p.vx * n; p.y += p.vy * n; if (p.T - p.t < 5 && p.s > 1) p.s = 1; g.fillStyle = p.c; g.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.w ? 1 : p.s); }
}
function pgBurst(ps, x, y, cs, n, v) { for (let i = 0; i < n; i++) { const a = i / n * 6.2832, k = v * (0.6 + i % 3 * 0.35); pgSpark(ps, x, y, Math.cos(a) * k, Math.sin(a) * k * 0.7, 18 + i % 5 * 4, cs[i % cs.length], i % 3 ? 1 : 2); } }

// ----- pictures of what trainer levels unlock: a gem in a style's colours, a trail's own specks, a crown for a title -----
const STYLEC = { '': '#aab5d8', shiny: '#ff9ccc', gold: '#ffd23f', shadow: '#8a58c8', crystal: '#7fdcf8' };
function pgSwatch(kind, id) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 16; c.className = 'swt16'; c.setAttribute('aria-hidden', 'true');
  if (kind === 'trail') { const T = TRAILS.find(function (x) { return x.id === id; }), C = T && T.c.length ? T.c : null; if (!C) { g.fillStyle = '#5a6690'; for (let i = 0; i < 8; i++) { g.fillRect(4 + i, 4 + i, 1, 1); g.fillRect(11 - i, 4 + i, 1, 1); } return c; }
    [[2, 11, 2], [5, 12, 1], [4, 8, 1], [7, 9, 2], [6, 6, 1], [10, 10, 1], [10, 6, 2], [9, 3, 1], [13, 7, 1], [13, 3, 2], [2, 7, 1], [12, 12, 1]].forEach(function (q, i) { g.fillStyle = '#0b0f1d'; g.fillRect(q[0] - 1, q[1] - 1, q[2] + 2, q[2] + 2); g.fillStyle = C[i % C.length]; g.fillRect(q[0], q[1], q[2], q[2]); }); return c; }
  const p = bico(kind === 'title' ? 'crown' : 'gem', kind === 'title' ? '#ffd23f' : STYLEC[id] || '#aab5d8'); g.drawImage(p, (16 - p.width) >> 1, (16 - p.height) >> 1); return c;
}
// Everything trainer levels unlock, in order: { lvl, kind, id, n }.
function pgUnlocks() { const o = []; STYLES.forEach(function (s) { if (s.id) o.push({ lvl: s.lvl, kind: 'style', id: s.id, n: s.n }); }); TRAILS.forEach(function (s) { if (s.id) o.push({ lvl: s.lvl, kind: 'trail', id: s.id, n: s.n }); }); TITLES.forEach(function (s) { if (s.lvl > 1) o.push({ lvl: s.lvl, kind: 'title', id: s.n, n: s.n }); }); return o.sort(function (a, b) { return a.lvl - b.lvl || (a.kind === 'title' ? 1 : -1); }); }
// XP from total xp to the start of level lvl.
function pgXpTo(xp, lvl) { let need = TRAINER.first, sum = 0; for (let L = 1; L < lvl; L++) { sum += need; need = Math.min(TRAINER.cap, need + TRAINER.step); } return Math.max(0, sum - xp); }
// The trainer page's road: the last thing earned, then what the next levels bring.
function pgRoad(lvl) {
  const all = pgUnlocks(), at = all.findIndex(function (u) { return u.lvl > lvl; }), from = at < 0 ? all.length - 6 : Math.max(0, at - 1), r = el('div', 'road'); let next = false;
  all.slice(from, from + 7).forEach(function (u) { const has = u.lvl <= lvl, d = el('div', has ? 'has' : next ? '' : 'nx'); if (!has) next = true;
    d.appendChild(el('small', '', has ? 'Yours' : 'Lv ' + u.lvl)); d.appendChild(pgSwatch(u.kind, u.id)); d.appendChild(el('b', '', u.n)); d.appendChild(el('span', '', u.kind)); r.appendChild(d); });
  return r;
}

// ----- the results: the ceremony -----
// cards: [{ m, lab, mvp }] left to right. Blocks rise out of the pitch, each Pokémon drops onto its own, the winners' best
// last with a crown and a burst of their colours; the stands bob and flash. After a loss the light is lower and the other
// team's colours fall.
const PODC = [['#a8d4ff', '#4a8cf0', '#2a58b0', '#1a3570'], ['#ffb8b0', '#e8584a', '#a82c28', '#641820']], PODLK = { style: '', trail: '', poof: 0 };
// How far a frame's highest pixel is above its feet (as a minus), for the crown: measured once a frame and kept on its sheet.
function pgTop(set, name, time) {
  const P = scPick(set, name, time, 0), a = P.a, k = P.sx + ':' + P.sy, m = a.tops || (a.tops = {}); if (m[k] !== undefined) return m[k]; let r = -set.h;
  try { const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); c.width = a.fw; c.height = a.fh; g.drawImage(a.img, P.sx, P.sy, a.fw, a.fh, 0, 0, a.fw, a.fh); const d = g.getImageData(0, 0, a.fw, a.fh).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) { r = ((i >> 2) / a.fw | 0) - Math.round(set.foot + a.fh / 2); break; } } catch (e) { }
  return m[k] = r;
}
function podiumScene(cv, cards, winT) {
  const ps = [], conf = [], N = cards.length, order = cards.map(function (c, i) { return i; }).sort(function (a, b) { return cards[a].mvp - cards[b].mvp; }), hit = [], H = S.human, S0 = S, flash = []; let went = 0;
  const cc = PODC[winT === 1 ? 1 : 0], im = stgPic('arena');
  pgRun(cv, function () { return S === S0 && !!S.over; }, function (t, n, still) {
    const box = cv.parentNode, want = box.clientHeight / 78; pgFit(cv, want < 2.4 ? 2 : Math.round(want)); const g = cv.getContext('2d'), w = cv.width, h = cv.height, fy = h - 7, cw = w / N; g.imageSmoothingEnabled = false;
    // the stands and the pitch; the crowd bobs in blocks of sixteen while it cheers
    const sx = Math.round(clamp(370 - w / 2 + (winT === 0 ? -60 : winT === 1 ? 60 : 0), 0, 740 - w)), sy = Math.max(0, 113 - fy); g.fillStyle = '#4f9444'; g.fillRect(0, 0, w, h);
    if (im.ok) { g.drawImage(im, sx, sy, w, h, 0, 0, w, h); if (!still) for (let x = 0; x < w; x += 16) if ((((x + sx) >> 4) + (t / 9 | 0)) % 3 === 0) g.drawImage(im, sx + x, sy, 16, Math.max(0, 66 - sy), x, -1, 16, Math.max(0, 66 - sy)); }
    if (!still && winT >= 0) { if (Math.random() < 0.09 * n) flash.push({ x: Math.random() * w | 0, y: Math.random() * Math.max(6, 56 - sy) | 0, t: 0 }); for (let i = flash.length - 1; i >= 0; i--) { const f = flash[i]; f.t += n; if (f.t > 7) { flash.splice(i, 1); continue; } const r = f.t < 4 ? 2 : 1; g.fillStyle = '#ffffff'; g.fillRect(f.x - r, f.y, r * 2 + 1, 1); g.fillRect(f.x, f.y - r, 1, r * 2 + 1); } }
    if (winT !== 0) { g.fillStyle = winT < 0 ? 'rgba(20,24,60,.3)' : 'rgba(20,14,60,.46)'; g.fillRect(0, 0, w, h); }
    order.forEach(function (i, k) {
      const c = cards[i], X = Math.round(cw * (i + 0.5)), full = c.mvp ? 16 : N > 2 && i === N - 1 ? 7 : 10, at = 4 + k * 13, up = still ? 1 : clamp((t - at) / 7, 0, 1), bh = Math.round(full * up), bw = Math.min(52, Math.floor(cw - 6)) & ~1, L = X - bw / 2, T = fy - bh, C = PODC[c.m.team]; if (!bh) return;
      g.fillStyle = 'rgba(8,16,24,.35)'; g.fillRect(L - 3, fy, bw + 6, 3); g.fillStyle = '#05060c'; g.fillRect(L - 1, T - 4, bw + 2, bh + 5); // the block: a lit top, a front in the team's colour, dithered where they meet
      g.fillStyle = c.mvp ? '#fff0b0' : C[0]; g.fillRect(L, T - 3, bw, 3); g.fillStyle = c.mvp ? '#ffd23f' : C[1]; g.fillRect(L, T, bw, bh); g.fillStyle = c.mvp ? '#c98a1a' : C[2]; const mid = T + Math.ceil(bh / 2); g.fillRect(L, mid, bw, fy - mid); for (let x = 0; x < bw; x += 2) g.fillRect(L + x, mid - 1, 1, 1);
      if (c.mvp && bh > 11) { const b = bico('star', '#ffffff'); g.drawImage(b, X - (b.width >> 1), T + 3); }
      const fall = still ? 1 : clamp((t - at - 6) / 9, 0, 1), land = at + 15; if (!fall) return;
      const me = c.m === H, sty = me ? PODLK.style : '', set = scGet(c.m.M.dex, true, sty) || scGet(c.m.M.dex, true); let Y = T - 1 - Math.round((1 - fall) * (1 - fall) * 46) * 2;
      if (fall >= 1 && !hit[i]) { hit[i] = 1; if (!still) { for (let q = 0; q < 10; q++) pgSpark(ps, X + (q - 4.5) * 3, T - 3, (q - 4.5) * 0.22, -0.3 - q % 3 * 0.12, 14 + q % 4 * 3, ['#f4e4b8', '#dcc48e', '#ffffff'][q % 3], q % 3 ? 1 : 2, 0.03); sfx(c.mvp ? 'pick' : 'tick'); if (c.mvp) { pgBurst(ps, X, T - 16, ['#ffffff', '#fff3a0', '#ffd23f'], 26, 1.7); buzz(0.4, 40); } } }
      const won = c.m.team === winT, tt = t - land, cyc = ((tt + i * 37) % 150 + 150) % 150, pose = !still && won && tt > 12 && cyc < 60 && set && set.an.Pose ? 'Pose' : 'Idle'; // the winners strike a pose now and then, and hop with the crowd
      if (!still && won && tt > 12 && cyc > 74 && cyc < 122) Y -= Math.round(Math.abs(Math.sin((cyc - 74) / 48 * 6.2832)) * 3) * 2; const sq = still || tt < 0 || tt > 8 ? 0 : (1 - tt / 8) * 0.24;
      g.fillStyle = 'rgba(8,16,24,.35)'; const sw = clamp(Math.round((set ? set.h : 20) * 0.3), 5, (bw >> 1) - 2); g.fillRect(X - sw, T - 2, sw * 2, 1);
      if (set) { let wash = null; if (!still && me && PODLK.poof > 0) { PODLK.poof -= n; wash = PODLK.poof > 6 ? '#ffffff' : 'rgba(255,255,255,.6)'; } scDraw(g, set, pose, pose === 'Idle' ? t : cyc, 0, X, Y, 1, wash, sq || undefined);
        if (c.mvp && tt > 4 || c.mvp && still) { const b = bico('crown', '#ffd23f'), cy = Math.max(1, Y + pgTop(set, pose, pose === 'Idle' ? t : cyc) - 11 - (still ? 0 : Math.round(Math.max(0, 9 - tt)) + (t / 24 | 0) % 2)); g.drawImage(b, X - (b.width >> 1), cy); } }
      else { const im2 = pURL[c.m.M.dex] && box.parentNode.querySelector('img[data-dex="' + c.m.M.dex + '"]'); g.fillStyle = C[1]; g.fillRect(X - 9, T - 22, 18, 18); if (im2 && im2.complete) g.drawImage(im2, X - 8, T - 21, 16, 16); }
      if (me && !still && tt > 0) { const T0 = TRAILS.find(function (q) { return q.id === PODLK.trail; }), s = LOOKFX[PODLK.style]; if (T0 && T0.c.length && Math.random() < 0.2 * n) pgSpark(ps, X + (Math.random() - 0.5) * 26, T - 2, (Math.random() - 0.5) * 0.2, -0.25, 34, T0.c[Math.random() * T0.c.length | 0], 1, (TRAILG[PODLK.trail] || 0) * 0.4); if (s && Math.random() < 0.07 * n) pgSpark(ps, X + (Math.random() - 0.5) * 24, Y - Math.random() * 24, 0, -0.1, 16, s[0], 1); }
    });
    if (still) return; if (!went && t > 4 + N * 13 + 9) went = t;
    if (went && winT >= 0 && conf.length < 46 && t - went < 420) for (let q = 0; q < 2; q++) conf.push({ x: Math.random() * w, y: -3 - Math.random() * 12, v: 0.28 + Math.random() * 0.35, a: Math.random() * 6, c: [cc[0], cc[1], '#ffd23f', '#ffffff'][conf.length % 4] });
    for (let i = conf.length - 1; i >= 0; i--) { const p = conf[i]; p.y += p.v * n; p.a += 0.11 * n; if (p.y > h) { conf.splice(i, 1); continue; } const f = Math.sin(p.a) > 0; g.fillStyle = p.c; g.fillRect(Math.round(p.x + Math.sin(p.a * 0.5) * 4), Math.round(p.y), f ? 2 : 1, f ? 1 : 2); }
    pgSparks(g, ps, n);
  });
}

// ----- the results page -----
// o: { H, w: the winning team or -1, ranked, grade, A: what the match earned (progress.js award), why: how it ended, tip }.
function resultsPage(oi, o) {
  const H = o.H, A = o.A, rf = !!MAP.river, base = H.path[0][0]; oi.textContent = ''; oi.appendChild(el('div', 'why', o.why)); PODLK.style = look.style; PODLK.trail = look.trail; PODLK.poof = 0;
  try { const p = podium(H, o.w); if (p) oi.appendChild(p); } catch (e) { } // (v122) a nicety: a fault in it must not keep the results from showing
  if (o.tip) oi.appendChild(el('div', 'tip', o.tip));
  let run = null; if (A) { const x = resultsXp(H, o, A, base); oi.appendChild(x.box); run = x.run; }
  // everyone's match, team by team, best first
  const g = el('div', 'stats'), top = Math.max.apply(null, S.mons.map(function (m) { return m.dealt; }).concat([1])); ['Pokémon', 'KO / out / ast', rf ? 'Coins' : 'Scored', 'Damage'].forEach(function (h) { g.appendChild(el('span', 'h', h)); });
  o.ranked.slice().sort(function (a, b) { return a.team - b.team; }).forEach(function (m, i, a) {
    const c = (m === H ? 'me ' : '') + (m.team ? 'r' : 'b') + (i && a[i - 1].team !== m.team ? ' tm' : ''), nm = el('span', c + ' nm'), f = el('i'), cell = function (v, k) { const s = el('span', c + (k || ''), v); g.appendChild(s); return s; };
    f.appendChild(pimg(m.M.dex)); f.appendChild(el('u', '', String(m.lvl))); nm.appendChild(f); nm.appendChild(el('b', '', m.M.name)); nm.setAttribute('aria-label', m.M.name + ', level ' + m.lvl); g.appendChild(nm);
    cell(m.kos + ' / ' + m.deaths + ' / ' + m.assists); cell(rf ? '₽' + m.earned : String(m.scored)); cell((m.dealt / 1000).toFixed(1) + 'k', ' dm').style.setProperty('--d', Math.round(m.dealt / top * 100) + '%'); });
  oi.appendChild(g); return run;
}
// The grade, stamped on; the XP counted up into the bar, over each level it passes; what a level unlocked, to wear on the
// spot; and what the next one brings. run() plays it, once the page is up.
function resultsXp(H, o, A, base) {
  const box = el('div', 'tr'), up = A.to.lvl > A.from.lvl, star = A.to.stars > A.from.stars, max = A.to.lvl >= TRAINER.max, bar = el('i'), fill = el('u'), lv = el('b', 'tl'), xp = el('span', 'xpn', '+' + A.xp + ' XP'), of = el('small', 'of'), x1 = st.tr.xp, x0 = x1 - A.xp;
  if (A.grade) { const s = el('div', 'gst g' + A.grade); s.appendChild(el('b', '', A.grade)); s.appendChild(el('small', '', 'Grade')); box.appendChild(s); } else box.classList.add('ng');
  const show = function (x) { const L = levelOf(x); lv.textContent = 'Trainer ' + L.lvl + (L.stars ? ' ★' + L.stars : ''); lv.dataset.t = titleOf(L.lvl); fill.style.width = L.into / L.need * 100 + '%'; of.textContent = L.into + ' of ' + L.need + ' XP to ' + (L.lvl >= TRAINER.max ? 'the next star' : 'level ' + (L.lvl + 1)); return L; };
  bar.appendChild(fill); [lv, xp, bar, of].forEach(function (e) { box.appendChild(e); }); show(x1);
  const chips = el('div', 'chips'); if (A.grade && A.gradeXP) chips.appendChild(el('em', 'g' + A.grade, 'Grade +' + A.gradeXP)); if (A.daily) chips.appendChild(el('em', 'dy', 'First win today +' + A.daily));
  if (A.bond.to > A.bond.from) { const e = el('em', 'bd', 'Bond ' + A.bond.to); e.title = 'Bond ' + A.bond.to + ' with ' + (LBYDEX[base] ? LBYDEX[base].m.name : H.M.name) + ', from the matches you have played with it'; chips.appendChild(e); } // (v122: a line not in this release, from a saved match, threw here)
  if (chips.children.length) box.appendChild(chips);
  if (up || star) box.appendChild(el('div', 'up', star ? 'A new star: ★' + A.to.stars + '!' : 'Level up! Trainer ' + A.to.lvl));
  pgUnlocks().filter(function (u) { return u.lvl > A.from.lvl && u.lvl <= A.to.lvl; }).forEach(function (u) {
    const r = el('div', 'unl'), t = el('div'); r.appendChild(pgSwatch(u.kind, u.id)); t.appendChild(el('small', '', 'New ' + u.kind)); t.appendChild(el('b', '', u.n)); r.appendChild(t);
    if (u.kind !== 'title' && LBYDEX[base]) { const b = el('button', 'btn', 'Wear it'), on = function () { return lineOf(st.tr, base)[u.kind] === u.id; }; b.type = 'button'; b.setAttribute('aria-label', 'Wear ' + u.n + ' on ' + LBYDEX[base].m.name); // straight onto the podium
      b.onclick = function () { lineOf(st.tr, base)[u.kind] = on() ? '' : u.id; save(); const k = lookOf(st.tr, base); PODLK.style = k.style; PODLK.trail = k.trail; if (k.style) scGet(H.M.dex, true, k.style); PODLK.poof = 14; sfx('evo'); box.querySelectorAll('.unl .btn').forEach(function (x) { x.draw(); }); }; b.draw = function () { pressed(b, on()); b.textContent = on() ? 'Wearing it' : 'Wear it'; }; b.draw(); r.appendChild(b); }
    box.appendChild(r); });
  if (A.grade) { const w = gradeWhy(H, o.ranked, A.grade), p = el('p', 'gw'); if (w[1]) p.appendChild(el('b', '', w[1])); p.appendChild(el('small', '', w[0])); box.appendChild(p); }
  if (actOf(H) < TRAINER.act) box.appendChild(el('p', 'gw', 'You were idle for much of the match, so it earned less XP.'));
  const nu = max ? null : pgUnlocks().filter(function (u) { return u.lvl > A.to.lvl && (u.kind !== 'title' || u.lvl === A.to.lvl + 1); })[0]; // the soonest look, or a title if the very next level has one
  if (nu) { const r = el('div', 'nxu'), t = el('div'), per = A.xp - A.daily, k = per > 25 ? Math.ceil(pgXpTo(x1, nu.lvl) / per) : 0; r.appendChild(pgSwatch(nu.kind, nu.id)); t.appendChild(el('small', '', 'Next, at level ' + nu.lvl + (k && k < 13 ? ' · about ' + (k === 1 ? 'one more match' : k + ' more matches') + ' like this' : ''))); t.appendChild(el('b', '', nu.kind === 'title' ? 'The title ' + nu.n : nu.n + ' ' + nu.kind)); r.appendChild(t); box.appendChild(r); }
  const run = function () {
    if (st.calm) return; const S0 = S, t0 = performance.now(), T = clamp(500 + A.xp * 4, 700, 1500); let was = levelOf(x0), tk = 0; box.classList.add('go'); show(x0); xp.textContent = '+0 XP';
    if (A.grade) setTimeout(function () { if (S === S0) { sfx('heavy'); buzz(0.5, 45); } }, 1010);
    const tick = function (now) { if (S !== S0 || !box.isConnected) return; const k = clamp((now - t0 - 1150) / T, 0, 1), e = 1 - (1 - k) * (1 - k), L = show(x0 + Math.round(A.xp * e)); xp.textContent = '+' + Math.round(A.xp * e) + ' XP';
      if (L.lvl > was.lvl || L.stars > was.stars) { sfx('evo'); buzz(0.7, 80); box.classList.remove('lvd'); void box.offsetWidth; box.classList.add('lvd'); } else if (k > 0 && k < 1 && now - tk > 90) { tk = now; sfx('tick'); } was = L; if (k < 1) requestAnimationFrame(tick); else box.classList.add('dn'); };
    requestAnimationFrame(tick);
  };
  return { box: box, run: run };
}

// ----- a Pokémon's page -----
// What each style leaves glinting on a Pokémon, and how a trail's specks fall or rise.
const LOOKFX = { shiny: ['#ffffff', '#fff3a0'], gold: ['#fff7c0', '#ffd23f'], shadow: ['#a070d0', '#6a3a9a', '#3a1a5a'], crystal: ['#ffffff', '#c8f0ff'] };
const TRAILG = { ember: -0.06, bubble: -0.035, sparkle: 0, petal: 0.012, frost: 0.025, rainbow: -0.025, spark: -0.02, leaf: 0.012, sand: 0.05, smoke: -0.04, star: -0.015, shade: -0.045, aurora: -0.025, legend: -0.03 };
// It walks the chosen map's own loop (js/stage.js STAGES) at the middle of the picture, wearing cur: { dex, style, trail, poof }.
function pkScene(cv, id, cur) {
  const G = STAGES[id], p = G.P[G.at], o = { x: p[0], y: p[1], i: (G.at + 1) % G.P.length, row: 1 }, ps = [], im = stgPic(id); let f = 0, was = '', wait = 40;
  pgRun(cv, function () { return $('detail').classList.contains('open') || !$('detail').classList.contains('hid'); }, function (t, n, still) {
    const box = cv.parentNode, set = scGet(cur.dex, true, cur.style) || scGet(cur.dex, true), tall = set ? set.h : 24, bh = box.clientHeight, plate = box.querySelector('.pt'); pgFit(cv, bh > 260 ? 3 : bh / Math.max(tall + 34, 58) >= 2.6 ? 3 : 2);
    const g = cv.getContext('2d'), w = cv.width, h = cv.height, up = !!plate && plate.offsetTop > 84, pl = plate ? Math.min(w - 34, (plate.offsetLeft + plate.offsetWidth) / cv.z) : 0, X = up ? Math.round(w * 0.6) : Math.round((pl + w) / 2), Y = up ? Math.min(Math.round(h * 0.6), Math.round(plate.offsetTop / cv.z) - 7) : Math.round(h * 0.7); g.imageSmoothingEnabled = false;
    if (!still) { if (wait > 0) wait -= n; else { stgStep(o, G.P, 0.42 * n); if (Math.random() < 0.002 * n) wait = 70; } f += n; }
    const vx = Math.round(clamp(o.x - X, 0, Math.max(0, im.width - w))), vy = Math.round(clamp(o.y - Y, 0, Math.max(0, im.height - h))), sx = Math.round(o.x - vx), sy = Math.round(o.y - vy); g.fillStyle = '#4f9444'; g.fillRect(0, 0, w, h); if (im.ok) g.drawImage(im, vx, vy, w, h, 0, 0, w, h);
    const key = cur.dex + cur.style + cur.trail; if (was && was !== key) { cur.poof = 14; pgBurst(ps, sx, sy - 12, ['#ffffff', '#fff3a0', '#ffd23f'], 24, 1.5); } was = key;
    const sw = clamp(Math.round(tall * 0.34), 7, 26), walk = !still && wait <= 0; g.fillStyle = 'rgba(8,16,24,.3)'; for (let k = -2; k <= 2; k++) { const r = Math.round(sw * Math.sqrt(1 - k * k / 7)); g.fillRect(sx - r, sy + k, r * 2, 1); }
    const T = TRAILS.find(function (q) { return q.id === cur.trail; }), L = LOOKFX[cur.style], a = Math.PI / 2 - o.row * Math.PI / 4;
    if (!still && T && T.c.length && Math.random() < 0.42 * n) pgSpark(ps, sx - (walk ? Math.cos(a) * 9 : 0) + (Math.random() - 0.5) * 14, sy - Math.random() * 4, walk ? -Math.cos(a) * 0.35 : (Math.random() - 0.5) * 0.3, -0.12, 46, CYCLE[cur.trail] ? T.c[(f / 4 | 0) % T.c.length] : T.c[Math.random() * T.c.length | 0], Math.random() < 0.4 ? 2 : 1, (TRAILG[cur.trail] || 0) * 0.35);
    let wash = null; if (cur.poof > 0) { cur.poof -= n; wash = cur.poof > 6 ? '#ffffff' : 'rgba(255,255,255,.6)'; }
    if (set) scDraw(g, set, walk ? 'Walk' : 'Idle', still ? 0 : f, walk ? o.row : 0, sx, sy, 1, still ? null : wash);
    if (!still && L && Math.random() < (cur.style === 'shadow' ? 0.3 : 0.12) * n) pgSpark(ps, sx + (Math.random() - 0.5) * tall * 0.9, sy - Math.random() * tall, 0, cur.style === 'shadow' ? -0.3 : -0.08, cur.style === 'shadow' ? 28 : 18, L[Math.random() * L.length | 0], cur.style === 'shadow' ? 2 : 1);
    if (!still) pgSparks(g, ps, n);
  }, function () { // closed: let go of the styled sheets it loaded, except those a match is using
    if (!$('detail').classList.contains('hid')) return; const keep = {}; if (S && look.style) S.human.path.forEach(function (e) { keep[scKey(e[0], look.style)] = 1; }); Object.keys(SC).forEach(function (k) { if (k.indexOf(':') > 0 && !keep[k] && SC[k].st !== 0) delete SC[k]; }); });
}
let pkTab = 'moves';
function openDetail(L, pi, from) {
  pi = clamp(pi | 0, 0, L.paths.length - 1);
  const path = L.paths[pi], cls = classOf(path), kit = makeKit(path), fin = finalOf(path), box = $('dbox'), wasOpen = !$('detail').classList.contains('hid'), fm = wasOpen ? focusMark(box) : null, cur = lookOf(st.tr, L.m.dex); cur.dex = L.m.dex; cur.poof = 0;
  if (!wasOpen || from) pkTab = from ? 'style' : 'moves'; box.textContent = ''; box.className = 'pkm';
  // the scene, with the name plate the menu has: a stage of the line, tapped, walks in its place
  const sc = el('div', 'pks'), cv0 = document.createElement('canvas'), pt = el('div', 'pt glass'), nm = el('div', 'nm'), tg = el('span', 'ctag', cls), ty = el('div', 'tys'); cv0.setAttribute('aria-hidden', 'true'); pt.style.setProperty('--c', CLS[cls].c); tg.style.setProperty('--c', CLS[cls].c);
  const h2 = el('h2', '', L.m.name); nm.appendChild(h2); pt.appendChild(nm); ty.appendChild(tg); const types = function (d) { ty.querySelectorAll('.ty').forEach(function (x) { x.remove(); }); BYDEX[d].ty.forEach(function (k) { if (!TY[k]) return; const s = el('span', 'ctag ty', TY[k]); s.style.setProperty('--c', TCOL[k]); ty.appendChild(s); }); }; types(L.m.dex); pt.appendChild(ty);
  if (path.length > 1) { const ev = el('div', 'evs'); path.forEach(function (e, i) { const b = el('button', i ? '' : 'on'); b.type = 'button'; b.appendChild(pimg(e[0])); b.appendChild(el('u', '', i ? 'Lv ' + e[1] : 'Start')); b.setAttribute('aria-label', BYDEX[e[0]].name + (i ? ', from level ' + e[1] : ', what you start as')); pressed(b, !i); b.onclick = function () { cur.dex = e[0]; h2.textContent = BYDEX[e[0]].name; types(e[0]); ev.querySelectorAll('button').forEach(function (x) { pressed(x, x === b); }); audio(); sfx('swap'); }; ev.appendChild(b); }); pt.appendChild(ev); }
  sc.appendChild(cv0); sc.appendChild(pt); box.appendChild(sc);
  // three pages, with the way out always in the same corner
  const bar = el('div', 'pkb'), seg = el('div', 'seg'), body = el('div', 'pkc'), x = el('button', 'shx'); x.appendChild(bicoEl('shut', '#eef1fa')); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.onclick = function () { closeSheet('detail'); }; seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'What to show'); body.tabIndex = -1;
  const show = function () { body.textContent = ''; body.scrollTop = 0; ({ moves: pkMoves, style: pkStyle, items: pkItems })[pkTab](body, L, path, kit, cls, fin, cur, pi); body.classList.remove('in'); void body.offsetWidth; body.classList.add('in'); };
  [['moves', 'Moves'], ['style', 'Style'], ['items', 'Items']].forEach(function (d) { const b = el('button', '', d[1]); b.type = 'button'; pressed(b, pkTab === d[0]); b.onclick = function () { if (pkTab === d[0]) return; pkTab = d[0]; seg.querySelectorAll('button').forEach(function (q) { pressed(q, q === b); }); audio(); sfx('tick'); show(); }; seg.appendChild(b); });
  bar.appendChild(seg); bar.appendChild(x); box.appendChild(bar); box.appendChild(body);
  const acts = el('div', 'acts'), go = el('button', 'btn primary', (st.pick.base === L.m.dex && st.pick.path === pi ? 'Keep ' : 'Choose ') + (L.paths.length > 1 ? fin.name : L.m.name)); go.type = 'button';
  go.onclick = function () { st.pick = { base: L.m.dex, path: pi }; save(); audio(); sfx('pick'); drawPick(); closeSheet('detail'); if ($('pick').getBoundingClientRect().bottom < 120) setTimeout(function () { window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); stgPose(); }, 160); }; // v132: back up to the stage, where it strikes its pose (once the closed page's own scroll position is back)
  acts.appendChild(go); box.appendChild(acts); show();
  if (from) swapSheet(from, 'detail'); else if (!wasOpen) openSheet('detail'); else focusBack(box, fm); pkScene(cv0, stageOf(), cur);
}
function pkSub(box, txt) { const s = el('div', 'sub', txt); box.appendChild(s); return s; }
// Its kit, by button: what it starts with, what each choice can put there, then the Ultimate, its ability and its numbers.
function pkMoves(box, L, path, kit, cls, fin, cur, pi) {
  const rec = st.tr.lines[String(L.m.dex)]; box.appendChild(el('p', 'lead', CLS[cls].d + (path.length > 1 ? '' : ' It does not evolve: it starts a little weaker and catches up by level 9.')));
  if (rec && rec.g) box.appendChild(el('p', 'lrec', 'Bond ' + bondOf(rec.g) + ' · played ' + rec.g + ' · won ' + (rec.w | 0) + (rec.bk ? ' · best ' + rec.bk + ' KOs' : '') + (rec.bg ? ' · best grade ' + rec.bg : '')));
  if (L.paths.length > 1) { pkSub(box, 'Evolves into'); const pr = el('div', 'paths'); L.paths.forEach(function (p, i) { const b = el('button', ''); b.type = 'button'; b.appendChild(pimg(finalOf(p).dex)); b.appendChild(document.createTextNode(finalOf(p).name)); pressed(b, i === pi); b.onclick = function () { openDetail(L, i); }; pr.appendChild(b); }); box.appendChild(pr); }
  [kit.a, kit.b].forEach(function (k, s) { const o = kit.opts[s], ml = el('div', 'mvl'), first = s ? [MOVES[kit.a]] : null; pkSub(box, 'Move ' + (s + 1)); ml.appendChild(moveCard(MOVES[k], s ? 'From level 2' : 'From the start', first)); // v122: up to three choices, or keep the one it has
    if (o.length) { ml.appendChild(el('div', 'or', 'At level ' + (s ? 7 : 5) + ', swap it for ' + (o.length > 1 ? 'one of these' : 'this') + ', or keep it and it grows stronger')); o.forEach(function (i) { ml.appendChild(moveCard(MOVES[i], '', first)); }); } box.appendChild(ml); });
  pkSub(box, 'Ultimate'); const ul = el('div', 'mvl'), u = moveCard(kit.ult, 'From level 9', [MOVES[kit.a], MOVES[kit.b]]); u.classList.add('ult'); ul.appendChild(u); box.appendChild(ul);
  const A = AB_OF[fin.dex], ab2 = el('div', 'mvl abl'); pkSub(box, 'Ability');
  [[A.n, A.d + (A.own ? '' : ' (' + fin.name + '\'s own abilities aren\'t in the game, so it has its type\'s.)')], ['Boosted attack', 'Every third attack hits harder and ' + RIDE[fin.ty[0]].d + ' (' + TY[fin.ty[0]].charAt(0).toUpperCase() + TY[fin.ty[0]].slice(1) + ' type).']].forEach(function (r, i) { const d = el('div'); d.style.setProperty('--c', i ? TCOL[fin.ty[0]] : '#d8c070'); d.appendChild(el('b', '', r[0])); d.appendChild(el('span', '', r[1])); ab2.appendChild(d); }); box.appendChild(ab2);
  pkSub(box, fin.name + '\'s stats'); const sw = el('div', 'col sts');
  ['HP', 'Attack', 'Defense', 'Sp. Atk', 'Sp. Def', 'Speed'].forEach(function (n, i) { const v = fin.st[i], r = el('div', 'stat'), b = el('i'), f = el('u'); r.appendChild(el('span', '', n)); f.style.width = Math.min(100, v / 1.6) + '%'; f.className = v >= 100 ? 'hi' : v < 60 ? 'lo' : ''; b.appendChild(f); r.appendChild(b); r.appendChild(el('b', '', v)); sw.appendChild(r); }); box.appendChild(sw);
  const cr = el('p', 'cred', 'Sprites: loading credits…'); box.appendChild(cr);
  if (XO[L.m.dex]) cr.textContent = XO[L.m.dex].from + ' crossover fighter. ' + XO[L.m.dex].credit + '.'; else scCredit(L.m.dex).then(function (n) { cr.textContent = n.length ? 'Sprites by ' + n.join(', ') + ' (PMD Sprite Collab)' : ''; });
}
// Style and trail: a tile each with its colours, worn by the Pokémon in the scene as soon as it is tapped. Locked ones name
// the trainer level that unlocks them.
function pkStyle(box, L, path, kit, cls, fin, cur) {
  const lvl = levelOf(st.tr.xp).lvl, nt = el('p', 'lead'), next = pgUnlocks().filter(function (u) { return u.lvl > lvl && u.kind !== 'title'; })[0];
  nt.textContent = (next ? 'Trainer level ' + next.lvl + ' unlocks ' + next.n + (next.kind === 'style' ? ' style' : ' trail') + '. Every match earns XP.' : 'Everything is unlocked.') + ' Only how it looks changes.'; box.appendChild(nt);
  [['Style', STYLES, 'style'], ['Trail', TRAILS, 'trail']].forEach(function (q) {
    pkSub(box, q[0]); const r = el('div', 'tiles'); q[1].forEach(function (it) { const lock = it.lvl > lvl, b = el('button', lock ? 'lk' : ''); b.type = 'button'; b.appendChild(pgSwatch(q[2], it.id)); b.appendChild(el('b', '', it.n)); if (lock) b.appendChild(el('small', '', 'Lv ' + it.lvl)); b.disabled = lock; if (it.d) b.title = it.d; pressed(b, cur[q[2]] === it.id);
      b.onclick = function () { lineOf(st.tr, L.m.dex)[q[2]] = it.id; cur[q[2]] = it.id; save(); audio(); sfx('swap'); Array.prototype.forEach.call(r.children, function (x, i) { pressed(x, q[1][i].id === it.id); }); }; r.appendChild(b); }); box.appendChild(r); });
}
function pkItems(box, L, path, kit, cls) { box.appendChild(biRow(L, cls, kit)); box.appendChild(buildRow(L, path, kit, cls)); }

// ----- the pop-up pages follow a finger -----
// Pulled down from its top, a page comes with the finger; let go past a quarter of its height, or with a flick, and it closes.
// Before v137 the handle at the top was only drawn.
(function () {
  let s = null, y0 = 0, x0 = 0, dy = 0, t0 = 0, on = false;
  const box = function () { return s.firstElementChild; }, top = function (e) { for (let q = e; q && q !== s; q = q.parentElement) if (q.scrollTop > 0 || q.tagName === 'TEXTAREA' || q.tagName === 'INPUT' || q.scrollWidth > q.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(q).overflowX)) return false; return true; };
  document.addEventListener('touchstart', function (e) { if (s && on) { box().style.transition = ''; box().style.transform = ''; } /* a second finger: it springs back */ s = null; on = false; const h = e.target.closest && e.target.closest('.sheet.open'); if (!h || e.touches.length > 1) return; s = h; if (!top(e.target)) { s = null; return; } y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; t0 = performance.now(); dy = 0; }, { passive: true });
  document.addEventListener('touchmove', function (e) { if (!s) return; dy = e.touches[0].clientY - y0; if (!on) { if (dy < -6 || Math.abs(e.touches[0].clientX - x0) > Math.max(12, dy)) { s = null; return; } if (dy < 12) return; on = true; y0 += 12; dy -= 12; box().style.transition = 'none'; } box().style.transform = 'translateY(' + Math.max(0, Math.round(dy)) + 'px)'; }, { passive: true });
  const end = function () { if (!s || !on) { s = null; return; } const b = box(), v = dy / Math.max(1, performance.now() - t0), q = s; s = null; on = false; b.style.transition = ''; b.style.transform = ''; if (dy > b.clientHeight * 0.25 || v > 0.6 && dy > 30) closeSheet(q.id); };
  document.addEventListener('touchend', end, { passive: true }); document.addEventListener('touchcancel', end, { passive: true });
})();

// ----- your trainer page (v148): you and your partners out for a walk -----
// The Pokémon you have picked leads, and up to three you have played most follow in its steps, each grown as far as your
// bond with it and in the style and trail you gave it. They stop now and then and look at you; tapped, one hops and calls.
const HEART = ['.##.##.', '#+#####', '#+#####', '#######', '.#####.', '..###..', '...#...'];
function heartPx(g, x, y, on) { HEART.forEach(function (r, j) { for (let i = 0; i < 7; i++) { const c = r[i]; if (c === '.') continue; g.fillStyle = !on ? '#131a34' : c === '+' ? '#ffd0e0' : j > 3 ? '#d83a72' : '#ff6a9a'; g.fillRect(x + i, y + j, 1, 1); } }); }
// A bond as hearts, one for each step of it: those reached are lit.
function pgHearts(n) { const c = document.createElement('canvas'), g = c.getContext('2d'), N = BOND.length; c.width = N * 9 - 2; c.height = 7; c.className = 'hrts'; c.setAttribute('aria-hidden', 'true'); for (let i = 0; i < N; i++) heartPx(g, i * 9, 0, i < n); return c; }
function trStage(bond, len) { return clamp(bond - 1, 0, len - 1); }
function trParty(tr, pick, n) {
  const g = function (k) { const ln = tr.lines[k]; return ln ? ln.g | 0 : 0; }, ks = Object.keys(tr.lines).filter(function (k) { return g(k) > 0 && LBYDEX[k] && +k !== pick.base; }).sort(function (a, b) { return g(b) - g(a); }).slice(0, n - 1);
  return [String(pick.base)].concat(ks).map(function (k) { const L = LBYDEX[k], p = L.paths[+k === pick.base ? pick.path : 0] || L.paths[0], o = lookOf(tr, +k); o.dex = p[trStage(bondOf(g(k)), p.length)][0]; return o; });
}
function trScene(cv, id, who) {
  const G = STAGES[id], P = G.P, p0 = P[G.at], lead = { x: p0[0], y: p0[1], i: (G.at + 1) % P.length, row: 1 }, H = [], ps = [], hs = [], im = stgPic(id), all = who.map(function (w, i) { return { w: w, x: lead.x, y: lead.y, row: 0, hop: 0, f: i * 17, b: 0 }; }); let Z = all, d = 0, wait = 0, next = 300, cx = null, cy = 0, at = null;
  const step = function (v) { stgStep(lead, P, v); d += v; H.push({ x: lead.x, y: lead.y, row: lead.row, d: d }); if (H.length > 900) H.splice(0, 300); }, back = function (k) { let i = H.length - 1; while (i > 0 && H[i].d > d - k) i--; return H[i]; };
  for (let i = 0; i < 220; i++) step(1); // they are under way: each has the steps of the one in front to walk in
  cv.addEventListener('pointerdown', function (e) { const r = cv.getBoundingClientRect(); at = [(e.clientX - r.left) / cv.z, (e.clientY - r.top) / cv.z]; audio(); });
  pgRun(cv, function () { return !$('trainer').classList.contains('hid'); }, function (t, n, still) {
    const box = cv.parentNode, bh = box.clientHeight; Z = bh > 340 ? all : all.slice(0, 3); const S1 = Z.map(function (z) { return scGet(z.w.dex, true, z.w.style) || scGet(z.w.dex, true); }); pgFit(cv, bh > 260 ? 3 : 2);
    const g = cv.getContext('2d'), w = cv.width, h = cv.height; g.imageSmoothingEnabled = false;
    if (!still) { if (wait > 0) { wait -= n; if (wait <= 0) next = 380 + Math.random() * 420; } else { step(0.42 * n); if ((next -= n) < 0) wait = 150; } }
    const walk = !still && wait <= 0; let off = 0, mx = 0, my = 0; Z.forEach(function (z, i) { const tall = S1[i] ? S1[i].h : 24, was = i && S1[i - 1] ? S1[i - 1].h : tall; if (i) off += Math.round(12 + (tall + was) * 0.36); const q = back(off); z.x = q.x; z.y = q.y; z.row = walk ? q.row : 0; z.tall = tall; z.f += n; if (z.hop > 0) z.hop -= n; mx += z.x; my += z.y; });
    mx /= Z.length; my /= Z.length; if (cx === null || still) { cx = mx; cy = my; } else { const k = 1 - Math.pow(0.94, n); cx += (mx - cx) * k; cy += (my - cy) * k; } // the view follows the middle of the row, softly round the corners
    const vx = Math.round(clamp(cx - w / 2, 0, Math.max(0, im.width - w))), vy = Math.round(clamp(cy - h * 0.62, 0, Math.max(0, im.height - h))); g.fillStyle = '#4f9444'; g.fillRect(0, 0, w, h); if (im.ok) g.drawImage(im, vx, vy, w, h, 0, 0, w, h);
    if (at) { let b = null, bd = 30; Z.forEach(function (z) { const q = Math.hypot(z.x - vx - at[0], z.y - vy - z.tall * 0.4 - at[1]); if (q < bd) { bd = q; b = z; } }); at = null; if (b) { cry(b.w.dex, 1, 0.4); if (!still) { b.hop = 22; for (let i = 0; i < 3; i++) hs.push({ x: b.x + (i - 1) * 9, y: b.y - b.tall * 0.8, t: -i * 5 }); } } }
    Z.map(function (z, i) { return i; }).sort(function (a, b) { return Z[a].y - Z[b].y || b - a; }).forEach(function (i) {
      const z = Z[i], set = S1[i], sx = Math.round(z.x - vx), sy = Math.round(z.y - vy), sw = clamp(Math.round(z.tall * 0.34), 7, 26), up = z.hop > 0 ? Math.round(Math.sin((22 - z.hop) / 22 * Math.PI) * 11) : 0; g.fillStyle = 'rgba(8,16,24,.3)'; for (let k = -2; k <= 2; k++) { const r = Math.round((sw - up * 0.3) * Math.sqrt(1 - k * k / 7)); g.fillRect(sx - r, sy + k, r * 2, 1); }
      const T = TRAILS.find(function (q) { return q.id === z.w.trail; }); if (walk && T && T.c.length && Math.random() < 0.25 * n) pgSpark(ps, z.x + (Math.random() - 0.5) * 12, z.y - Math.random() * 4, (Math.random() - 0.5) * 0.3, -0.12, 40, T.c[Math.random() * T.c.length | 0], Math.random() < 0.4 ? 2 : 1, (TRAILG[z.w.trail] || 0) * 0.35);
      if (set) scDraw(g, set, walk ? 'Walk' : 'Idle', still ? 0 : z.f, z.row, sx, sy - up, 1, null);
    });
    g.save(); g.translate(-vx, -vy); if (!still) pgSparks(g, ps, n); for (let i = hs.length - 1; i >= 0; i--) { const q = hs[i]; q.t += n; if (q.t > 46) { hs.splice(i, 1); continue; } if (q.t >= 0 && (q.t < 38 || (q.t | 0) % 4 < 2)) heartPx(g, Math.round(q.x - 3 + Math.sin(q.t * 0.2 + i) * 2), Math.round(q.y - q.t * 0.42), true); } g.restore();
  }, function () { // closed: let go of the sheets only it used
    if (S || !$('trainer').classList.contains('hid')) return; const keep = {}; STG.line.forEach(function (x) { keep[scKey(x)] = 1; }); who.forEach(function (w) { [scKey(w.dex, w.style), scKey(w.dex)].forEach(function (k) { if (!keep[k] && SC[k] && SC[k].st !== 0) delete SC[k]; }); });
  });
}
const RESN = { rift: 'Rift', skirmish: 'Skirmish', brawl: 'Brawl', survival: 'Survival', duel: 'Duel', hill: 'Hill' };
// Level, title and what the next level brings, the first win of the day, bonds and the last matches.
function openTrainer() {
  const tr = st.tr, L = levelOf(tr.xp), box = $('tbox'), sc = el('div', 'pks'), cv0 = document.createElement('canvas'), body = el('div', 'pkc'); box.textContent = ''; box.className = 'pkm trp'; cv0.setAttribute('aria-hidden', 'true'); sc.appendChild(cv0); box.appendChild(sc); box.appendChild(body); body.tabIndex = -1;
  const hd = el('div', 'tlvl'), bd = el('div', 'lvb'), bar = el('i', 'tbar'), u = el('u'); bd.setAttribute('aria-hidden', 'true'); bd.appendChild(el('small', '', 'Level')); bd.appendChild(el('b', '', String(L.lvl))); u.style.width = Math.round(L.into / L.need * 100) + '%'; bar.appendChild(u);
  hd.appendChild(bd); hd.appendChild(el('h2', '', 'Trainer ' + L.lvl + (L.stars ? ' ★' + L.stars : ''))); hd.appendChild(el('b', 'ttl', titleOf(L.lvl))); hd.appendChild(bar); hd.appendChild(el('small', 'txp', L.into + ' / ' + L.need + ' XP')); body.appendChild(hd);
  const nx = L.lvl + 1, next = STYLES.map(function (s) { return [s.lvl, s.n + ' style']; }).concat(TRAILS.map(function (s) { return [s.lvl, s.n + ' trail']; }), TITLES.map(function (s) { return [s.lvl, 'the title ' + s.n]; })).filter(function (q) { return q[0] === nx; }).map(function (q) { return q[1]; });
  body.appendChild(el('p', '', L.need - L.into + ' XP more for ' + (L.lvl >= TRAINER.max ? 'the next star.' : 'level ' + nx + (next.length ? ', which unlocks ' + next.join(' and ') : '') + '.') + ' Every match earns XP; a good grade earns more.'));
  const done = tr.day === today(); body.appendChild(el('p', 'daily' + (done ? ' done' : ''), 'First win of the day: +' + TRAINER.daily + ' XP' + (done ? ', earned. Another tomorrow.' : ', ready.'))); body.appendChild(el('h3', '', 'What levels bring')); body.appendChild(pgRoad(L.lvl));
  const lines = Object.keys(tr.lines).filter(function (k) { const ln = tr.lines[k]; return ln && ln.g > 0 && LBYDEX[k]; }).sort(function (a, b) { return tr.lines[b].g - tr.lines[a].g; }).slice(0, 6);
  body.appendChild(el('h3', '', 'Partners')); if (!lines.length) body.appendChild(el('p', '', 'Play with a Pokémon and your bond with it grows. The ones you play most walk with you here, and evolve as the bond does.'));
  lines.forEach(function (k) { const ln = tr.lines[k], r = el('div', 'brow'), t = el('div'), e = el('em', 'bond'), n = bondOf(ln.g); r.appendChild(pimg(LBYDEX[k].m.dex)); t.appendChild(el('b', '', LBYDEX[k].m.name)); t.appendChild(el('span', '', ln.g + ' played · ' + (ln.w | 0) + ' won' + (ln.bk ? ' · best ' + ln.bk + ' KOs' : '') + (ln.bg ? ' · best grade ' + ln.bg : ''))); r.appendChild(t); e.appendChild(pgHearts(n)); e.appendChild(document.createTextNode('Bond ' + n)); r.appendChild(e); body.appendChild(r); });
  body.appendChild(el('h3', '', 'Recent matches'));
  const hist = tr.hist || []; if (!hist.length) body.appendChild(el('p', '', 'Your last 20 matches show here.'));
  hist.forEach(function (h) { const L2 = LBYDEX[h.b], res = h.ff ? ['l', 'Forfeit'] : h.r === 1 ? ['w', 'Win'] : h.r === -1 ? ['d', 'Draw'] : ['l', 'Loss'], r = el('div', 'hrow ' + res[0]), t = el('div');
    r.appendChild(L2 ? pimg(L2.m.dex) : el('i')); t.appendChild(el('b', '', res[1] + (RESN[h.m] ? ' · ' + RESN[h.m] : '')));
    t.appendChild(el('span', '', (L2 ? L2.m.name : '') + ' · ' + (h.k | 0) + ' / ' + (h.o | 0) + ' / ' + (h.a | 0) + ' · +' + (h.x | 0) + ' XP')); r.appendChild(t); r.appendChild(el('em', 'grd' + (h.g ? ' g' + h.g : ''), h.g || '–')); body.appendChild(r); });
  const acts = el('div', 'acts'), sb = el('button', 'btn', 'Styles and trails'), cx = el('button', 'btn primary', 'Close'); sb.type = cx.type = 'button';
  sb.onclick = function () { openDetail(LBYDEX[st.pick.base], st.pick.path, 'trainer'); }; cx.onclick = function () { closeSheet('trainer'); };
  acts.appendChild(sb); acts.appendChild(cx); box.appendChild(acts); body.classList.add('in');
  openSheet('trainer'); trScene(cv0, stageOf(), trParty(tr, st.pick, 4));
}
