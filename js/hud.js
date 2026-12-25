'use strict';
// ===== The match screen's feedback (v137) =====
// What the buttons say back when they can't do what you ask, where a held move would land, how far your attack reaches,
// who is knocked out and for how long, your health in numbers, and the red edge when it is low. main.js calls these from
// the press queue (press, playerInput), the drawing (drawAim) and the HUD (updateHud); nothing here touches the match.

// ----- buttons that answer -----
// A move pressed up to EARLY ticks before it is ready waits and fires the moment it is (before v137 it was thrown away, so
// a tap a twelfth of a second early did nothing and felt like a missed touch). Any other press that can't work shakes its
// button, with a dull knock: the seconds left jump, an Ultimate says how far it has charged.
const EARLY = 24;
function cantUse(s) { const H = S.human; return H.dead ? 'dead' : s === 2 ? (!H.ultOn ? 'lock' : H.ult < 100 ? 'ult' : '') : !H.mv[s] ? 'lock' : H.cds[s] > EARLY ? 'cd' : ''; }
function pressNo(id, tag) {
  const b = $(id), now = performance.now(); if (!b || now - (b.noAt || 0) < 90) return; b.noAt = now;
  if (tag) b.dataset.no = tag; else delete b.dataset.no;
  b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); buzz(0.1, 22); noSfx();
}
function noSfx() { if (!st.snd || !AC || AC.state !== 'running') return; try { tn(210, 130, 0.055, 'square', 0.05); tn(150, 95, 0.07, 'triangle', 0.11, 0.045); } catch (e) { } }
// The queue behind press(): the first press that can be used now goes ahead of one still waiting for its cooldown, and one
// that has waited out its time, or was used, leaves. A press waiting on a cooldown (w) isn't taken for one already used.
function castQueue(Q, H) {
  for (let i = 0; i < Q.length; i++) if (Q[i].w && !(H.cds[Q[i].s] > 0)) Q[i].w = false;
  if (Q.length > 1 && Q[0].w && !Q[1].w) Q.push(Q.shift());
  while (Q.length && (Q[0].t-- <= 0 || (Q[0].s === 2 ? !H.ultOn || H.ult < 100 : !H.mv[Q[0].s] || (H.cds[Q[0].s] > 0 && !Q[0].w)))) Q.shift();
  return Q.length && !Q[0].w ? Q[0] : null;
}

// ----- where it would go -----
// Hold a finger on a move without dragging, and after a moment the map shows what a tap would do: the same shape as when
// you aim, toward the enemy the move would pick by itself (game.js startCast), or the way you face when none is in reach.
let holdOn = null;
const HOLD_MS = 140;
function holdAim() {
  if (!holdOn || performance.now() - holdOn.at < HOLD_MS || paused) return null; const mv = aimMove(holdOn.s), H = S.human; if (!mv || H.dead) return null;
  const R = moveRange(mv), t = pickTarget(S, H, R + 30, true, true) || pickTarget(S, H, R + 30, false, true); let x = H.fx, y = H.fy, d = Math.min(R, 260);
  if (t) { d = dist(H, t) || 1; x = (t.x - H.x) / d; y = (t.y - H.y) / d; } const l = Math.hypot(x, y) || 1;
  return { s: holdOn.s, x: x / l, y: y / l, k: clamp(d / (mv.q.reach || mv.q.range || d), 0.08, 1), cancel: false, soft: true };
}
// Attack with nothing in reach: a ring at how far you hit, for as long as the button is down and a moment after.
let reachT = 0;
function drawReach() {
  const H = S.human; if (H.dead || H.air) { reachT = 0; return; }
  if (held.basic && !tgtMark && !held.lh && !held.tw) reachT = Math.max(reachT, 20); else if (tgtMark && reachT > 6) reachT = 6;
  if (reachT <= 0) return; if (!paused) reachT--; const a = Math.min(1, reachT / 12), R = H.range;
  ctx.globalAlpha = 0.5 * a; ctx.fillStyle = '#0c1424'; pxCircle(ctx, H.x, H.y + 2, R, 2, [10, 8, S.t >> 1]);
  ctx.globalAlpha = 0.9 * a; ctx.fillStyle = '#f4f8ff'; pxCircle(ctx, H.x, H.y, R, 2, [10, 8, S.t >> 1]); ctx.globalAlpha = 1;
}

// ----- the two teams, by the score -----
// Who is knocked out, on both sides, with the seconds until each is back: what decides whether to push, take a boss or
// back off, and until v137 it was only in the scoreboard. On a phone only those who are out show, so it is empty most of
// the time; on a wide screen everyone does, your team with its health and a gold corner when an Ultimate is ready.
const squad = { S: null, L: [], w: false, at: 0 };
function squadBuild() {
  let w = $('tms'); if (!w) { w = el('div'); w.id = 'tms'; w.setAttribute('aria-hidden', 'true'); }
  const wide = squad.w = vw >= 1000 && vh >= 560; w.className = wide ? 'wide' : ''; if (wide) $('score').appendChild(w); else $('battle').insertBefore(w, $('me')); // either side of the score, or a row by the pause button
  w.textContent = ''; squad.S = S; squad.L = []; if (S.mode === 'duel') return;
  (S.mode === 'survival' ? [0] : [0, 1]).forEach(function (k) { const mine = k === 0, tm = mine ? S.human.team : 1 - S.human.team, r = el('div', 'tm ' + (mine ? 'b' : 'r')); w.appendChild(r);
    S.mons.forEach(function (m) { if (m.team !== tm || m === S.human) return; const c = el('div', 'tc'), im = pimg(m.M.dex), n = el('b'), h = el('u'), f = el('i'); c.appendChild(im); c.appendChild(n); if (mine) { h.appendChild(f); c.appendChild(h); } r.appendChild(c); squad.L.push({ m: m, c: c, im: im, n: n, f: f, mine: mine, k: '' }); }); });
}
function squadDraw() {
  if (squad.S !== S || squad.w !== (vw >= 1000 && vh >= 560)) squadBuild(); let chg = false;
  for (let i = 0; i < squad.L.length; i++) { const q = squad.L[i], m = q.m, sec = m.dead ? Math.max(1, Math.ceil(m.respawn / 60)) : 0, hp = q.mine && !sec ? Math.ceil(m.hp / m.mhp * 20) : 0, u = q.mine && m.ultOn && m.ult >= 100 && !sec, k = sec + '|' + hp + '|' + u + '|' + m.M.dex;
    if (q.k === k) continue; const was = q.k !== '' && q.c.classList.contains('out'); q.k = k; chg = true;
    if (+q.im.dataset.dex !== m.M.dex) { q.im.dataset.dex = m.M.dex; pset(q.im, m.M.dex); }
    q.n.textContent = sec ? String(sec) : ''; q.c.classList.toggle('out', sec > 0); q.c.classList.toggle('soon', sec > 0 && sec <= 3); q.c.classList.toggle('ult', !!u); if (q.mine) { q.f.style.width = hp * 5 + '%'; q.f.className = hp <= 4 ? 'low' : ''; }
    if (was && !sec) { q.c.classList.remove('up'); void q.c.offsetWidth; q.c.classList.add('up'); } }
  if (chg) Array.prototype.forEach.call($('tms').children, function (r) { r.classList.toggle('any', !!r.querySelector('.out')); });
}

// ----- your panel -----
// Your health in numbers on its bar, what a hit just took as a pale chunk that then drains (as on the bars over the
// Pokémon), and a shield as a white stretch after it.
let meN = null, meG = null, meS = null;
function meHud(H) {
  if (!meN) { const p = $('meh').parentNode; meG = el('s', 'hg'); meS = el('s', 'hs'); meN = el('b', 'hn'); p.insertBefore(meG, p.firstChild); p.appendChild(meS); p.appendChild(meN); }
  const hp = Math.max(0, Math.ceil(H.hp)), t = hp + '/' + Math.round(H.mhp); if (hc.hpN !== t) { hc.hpN = t; meN.textContent = t; }
  const w = Math.round(clamp(H.hp / H.mhp, 0, 1) * 100); if (hc.hpG !== w) { const up = hc.hpG === undefined || w > hc.hpG; hc.hpG = w; meG.classList.toggle('go', !up); meG.style.width = w + '%'; }
  const s = H.shield > 0 && H.shieldT > 0 ? Math.min(100 - w, Math.ceil(H.shield / H.mhp * 100)) : 0, q = s + '|' + (s ? w : 0); if (hc.hpS !== q) { hc.hpS = q; meS.style.width = s + '%'; meS.style.left = w + '%'; }
}

// ----- low health -----
// The edge of the screen in the world's own pixels, dithered in from a deep red: until v137 it was a smooth blur of red.
let lowAt = '';
function lowEdge() {
  const px = PXN / dpr, W = Math.max(8, Math.round(vw / px)), Hh = Math.max(8, Math.round(vh / px)), k = W + 'x' + Hh; let c = $('lowv');
  if (!c) { c = document.createElement('canvas'); c.id = 'lowv'; c.setAttribute('aria-hidden', 'true'); $('battle').insertBefore(c, $('me')); }
  if (lowAt === k) return; lowAt = k; c.width = W; c.height = Hh; const g = c.getContext('2d'), I = g.createImageData(W, Hh), D = I.data, m = Math.min(W, Hh) * 0.22;
  for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) { // how near the edge, corners more, then dithered (js/scars.js dith) between clear and the red
    const ex = Math.max(0, 1 - Math.min(x, W - 1 - x) / m), ey = Math.max(0, 1 - Math.min(y, Hh - 1 - y) / m), v = Math.min(1, Math.hypot(ex, ey)), o = (y * W + x) * 4; if (!dith(x, y, v * v * 1.06 - 0.09)) continue;
    D[o] = v > 0.86 ? 92 : 138; D[o + 1] = v > 0.86 ? 8 : 14; D[o + 2] = v > 0.86 ? 18 : 24; D[o + 3] = 255; }
  g.putImageData(I, 0, 0);
}

// ----- the pause screen -----
// Where the match stands, under "Paused": the kind of match, the time left and the score.
function pauseInfo() {
  let p = $('pinfo'); if (!p) { p = el('div'); p.id = 'pinfo'; const h = $('paused').querySelector('h2'); h.parentNode.insertBefore(p, h.nextSibling); } p.textContent = '';
  const H = S.human, a = S.score[H.team], b = S.mode === 'survival' ? S.hleft : S.score[1 - H.team], left = Math.max(0, S.end - S.t);
  p.appendChild(pimg(H.M.dex)); const t = el('div'), k = el('b', '', (S.mode || S.brawl || rift(S) ? '' : 'Skirmish · ') + matchKind(S)); t.appendChild(k);
  const s = el('span'); s.appendChild(el('i', 'b', String(a))); s.appendChild(el('em', '', S.mode === 'survival' ? 'Wave ' + S.hw + '/' + MODES.survival.waves : mmss(left))); s.appendChild(el('i', 'r', String(b))); t.appendChild(s); p.appendChild(t);
  p.appendChild(el('span', 'kda', H.kos + ' / ' + H.deaths + ' / ' + H.assists));
}

// Once per HUD update (main.js updateHud), and at a match's start (buildHud).
function hudMore(H) { meHud(H); const full = H.energy >= EN_MAX && !MAP.river && !S.mode; if (hc.full !== full) { hc.full = full; $('mee').classList.toggle('full', full); } if (squad.S !== S) lowEdge(); /* painted as the match opens (11 ms on a slow phone), not in the middle of a fight */ if (squad.S !== S || S.t - squad.at >= 6 || S.t < squad.at) { squad.at = S.t; squadDraw(); } if (hc.low) lowEdge(); }
