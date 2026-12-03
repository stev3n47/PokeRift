'use strict';
// ===== PokeRift: the pick screen, controls, drawing and HUD =====
const SAVE = 'pokerift-v1';
let st = { pick: null, size: 3, diff: 'normal', mins: 10, snd: true, shake: true, left: false, seen: false, rec: { w: 0, l: 0, d: 0 } };
try { const o = JSON.parse(localStorage.getItem(SAVE) || 'null'); if (o && typeof o === 'object') st = Object.assign(st, o); } catch (e) { }
function save() { try { localStorage.setItem(SAVE, JSON.stringify(st)); } catch (e) { } }
function el(tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }
const KLABEL = { melee: 'strike', flurry: 'combo', dash: 'charge', shot: 'shot', multi: 'volley', beam: 'beam', cone: 'spray', nova: 'blast', air: 'fly', leap: 'leap', burrow: 'burrow', rain: 'barrage', erupt: 'eruption', hex: 'status', heal: 'heal', guard: 'shield', haste: 'speed up', power: 'power up', rally: 'team heal' };
const TEAMC = ['#4aa8ff', '#ff5a5a'], TEAMRGB = ['74,168,255', '255,90,90'];
const CLASSES = Object.keys(CLS);
const LINES = BASES.map(function (m) { const paths = linePaths(m.dex); return { m: m, paths: paths, cls: classOf(paths[0]) }; });
const LBYDEX = {}; LINES.forEach(function (L) { LBYDEX[L.m.dex] = L; });
if (!st.pick || !LBYDEX[st.pick.base]) st.pick = { base: LBYDEX[4] ? 4 : LINES[0].m.dex, path: 0 };
const finalOf = function (path) { return BYDEX[path[path.length - 1][0]]; };

// ----- menu -----
let fCls = '', fQ = '';
const cards = {};
function segRow(id, items, key) {
  const row = $(id); row.textContent = '';
  items.forEach(function (it) { const b = el('button', st[key] === it[0] ? 'on' : '', it[1]); b.type = 'button'; b.onclick = function () { st[key] = it[0]; save(); segRow(id, items, key); drawPick(); }; row.appendChild(b); });
}
function buildMenu() {
  segRow('sizerow', [[1, '1 v 1'], [2, '2 v 2'], [3, '3 v 3']], 'size');
  segRow('diffrow', [['easy', 'Easy'], ['normal', 'Normal'], ['hard', 'Hard']], 'diff');
  segRow('lenrow', [[5, '5 min'], [10, '10 min'], [15, '15 min']], 'mins');
  const chips = $('chips');
  [''].concat(CLASSES).forEach(function (c) { const b = el('button', 'chip' + (c === fCls ? ' on' : ''), c || 'All'); b.type = 'button'; if (c) b.style.setProperty('--c', CLS[c].c); b.onclick = function () { fCls = c; chips.querySelectorAll('.chip').forEach(function (x) { x.classList.toggle('on', x === b); }); filter(); }; chips.appendChild(b); });
  const grid = $('grid');
  LINES.forEach(function (L) {
    const c = el('div', 'card'), m = L.m; c.style.setProperty('--c', TCOL[m.ty[0]]);
    c.appendChild(el('em', '', '#' + m.dex)); c.appendChild(pimg(m.dex)); c.appendChild(el('span', '', m.name));
    const tg = el('i', 'ctag', L.cls); tg.style.setProperty('--c', CLS[L.cls].c); c.appendChild(tg);
    c.onclick = function () { openDetail(L, st.pick.base === m.dex ? st.pick.path : 0); };
    cards[m.dex] = c; grid.appendChild(c);
  });
  const q = $('q'); q.addEventListener('input', function () { fQ = q.value.trim().toLowerCase(); $('qx').classList.toggle('hid', !fQ); filter(); });
  $('qx').onclick = function () { q.value = ''; fQ = ''; $('qx').classList.add('hid'); filter(); };
  $('pick').onclick = function () { openDetail(LBYDEX[st.pick.base], st.pick.path); };
  $('rand').onclick = function () { const pool = LINES.filter(function (L) { return !cards[L.m.dex].classList.contains('hid'); }), from = pool.length ? pool : LINES, L = from[(Math.random() * from.length) | 0], ok = L.paths.map(function (p, i) { return i; }).filter(function (i) { return !fCls || classOf(L.paths[i]) === fCls; }); st.pick = { base: L.m.dex, path: ok.length ? ok[(Math.random() * ok.length) | 0] : (Math.random() * L.paths.length) | 0 }; save(); drawPick(); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  $('go').onclick = function () { startMatch(false); };
  $('gear').onclick = function () { openSheet('settings'); };
  ['detail', 'settings', 'credits', 'how'].forEach(function (id) { const s = $(id); s.addEventListener('click', function (e) { if (e.target === s) closeSheet(id); }); });
  $('setx').onclick = function () { closeSheet('settings'); }; $('howb').onclick = function () { swapSheet('settings', 'how'); }; $('credb').onclick = function () { swapSheet('settings', 'credits'); };
  $('howx').onclick = function () { closeSheet('how'); }; $('credx').onclick = function () { closeSheet('credits'); };
  setPills($('setrow')); setPills($('ppills'));
  filter(); drawPick();
}
// Sound, shake and handedness: in Settings and in the pause menu, which redraw each other.
const pills = [];
function setPills(row) {
  [['snd', 'Sound on', 'Sound off'], ['shake', 'Screen shake on', 'Screen shake off'], ['left', 'Left-handed controls', 'Right-handed controls']].forEach(function (d) {
    const key = d[0], b = el('button', 'pill'); b.type = 'button';
    b.draw = function () { b.textContent = st[key] ? d[1] : d[2]; b.classList.toggle('on', !!st[key]); };
    b.onclick = function () { st[key] = !st[key]; save(); pills.forEach(function (x) { x.draw(); }); if (key === 'snd') audio(); if (key === 'left') $('battle').classList.toggle('lefty', !!st.left); };
    b.draw(); pills.push(b); row.appendChild(b);
  });
}
function filter() {
  let n = 0;
  LINES.forEach(function (L) {
    let ok = !fCls || L.paths.some(function (p) { return classOf(p) === fCls; });
    if (ok && fQ) ok = L.paths.some(function (p) { return p.some(function (e) { const m = BYDEX[e[0]]; return m.name.toLowerCase().indexOf(fQ) >= 0 || m.ty.some(function (t) { return TY[t] === fQ; }); }); }) || String(L.m.dex) === fQ;
    cards[L.m.dex].classList.toggle('hid', !ok); if (ok) n++;
  });
  $('count').textContent = n + ' of ' + LINES.length + ' Pokémon lines';
}
function drawPick() {
  const L = LBYDEX[st.pick.base], path = L.paths[clamp(st.pick.path, 0, L.paths.length - 1)], cls = classOf(path), box = $('pick');
  box.textContent = ''; box.style.setProperty('--c', CLS[cls].c);
  box.appendChild(pimg(L.m.dex, true));
  const t = el('div', 'pt'); t.appendChild(el('b', '', L.m.name));
  const tg = el('span', 'ctag', cls); tg.style.setProperty('--c', CLS[cls].c); t.appendChild(tg);
  t.appendChild(el('small', '', path.length > 1 ? path.map(function (e, i) { return (i ? 'Lv ' + e[1] + ' ' : '') + BYDEX[e[0]].name; }).join(' → ') : 'Does not evolve; grows stronger to level 9'));
  t.appendChild(el('em', '', 'Tap for moves and evolution'));
  box.appendChild(t);
  Object.keys(cards).forEach(function (d) { cards[d].classList.toggle('in', +d === st.pick.base); });
  $('gosub').textContent = finalOf(path).name + ' line · ' + st.size + ' v ' + st.size + ' · ' + st.diff + ' · ' + st.mins + ' min';
  const r = st.rec || {}; $('recs').textContent = (r.w || r.l || r.d) ? 'Record: ' + (r.w || 0) + ' won, ' + (r.l || 0) + ' lost' + (r.d ? ', ' + r.d + ' drawn' : '') : 'One-lane test of a 5 v 5 Pokémon battle arena';
}
// Each open sheet and each match holds one history entry, so the phone's Back button closes the sheet or pauses the match
// instead of leaving the page.
function openSheet(id) { const s = $(id); if (!s.classList.contains('open')) history.pushState({ pr: 1, sheet: id }, ''); s.classList.remove('hid'); void s.offsetWidth; s.classList.add('open'); }
function swapSheet(a, b) { hideSheet(a); if (history.state && history.state.sheet === a) history.replaceState({ pr: 1, sheet: b }, ''); const s = $(b); s.classList.remove('hid'); void s.offsetWidth; s.classList.add('open'); }
function hideSheet(id) { const s = $(id); s.classList.remove('open'); setTimeout(function () { if (!s.classList.contains('open')) s.classList.add('hid'); }, 260); }
function closeSheet(id) { if (history.state && history.state.sheet === id) history.back(); else hideSheet(id); }
function openSheets() { return ['how', 'credits', 'settings', 'detail'].filter(function (id) { return $(id).classList.contains('open'); }); }
window.addEventListener('popstate', function () {
  const o = openSheets(); if (o.length) { o.forEach(hideSheet); return; }
  if (S && S.over) { endMatch(); return; }
  if (S && !S.over) { history.pushState({ pr: 1, match: 1 }, ''); if ($('vs').classList.contains('hid') && $('coach').classList.contains('hid')) togglePause(); }
});
function moveCard(mv, note) {
  const d = el('div'); d.style.setProperty('--c', TCOL[mv.t]);
  d.appendChild(el('b', '', mv.n)); d.appendChild(el('span', '', TY[mv.t] + ' · ' + KLABEL[mv.k] + (mv.p > 0 && !mv.ult ? ' · ' + mv.p : '') + (note ? ' · ' + note : '')));
  return d;
}
function openDetail(L, pi) {
  pi = clamp(pi | 0, 0, L.paths.length - 1);
  const path = L.paths[pi], cls = classOf(path), kit = makeKit(path), fin = finalOf(path), box = $('dbox'), wasOpen = !$('detail').classList.contains('hid');
  box.textContent = ''; box.appendChild(el('div', 'grab'));
  const top = el('div', 'dtop'); top.appendChild(pimg(L.m.dex, true));
  const tt = el('div'); tt.appendChild(el('h2', '', L.m.name)); const tg = el('span', 'ctag', cls); tg.style.setProperty('--c', CLS[cls].c); tt.appendChild(tg); tt.appendChild(el('p', '', CLS[cls].d)); top.appendChild(tt); box.appendChild(top);
  if (L.paths.length > 1) {
    box.appendChild(el('div', 'sub', 'Evolves into'));
    const pr = el('div', 'paths');
    L.paths.forEach(function (p, i) { const b = el('button', i === pi ? 'on' : ''); b.type = 'button'; b.appendChild(pimg(finalOf(p).dex, true)); b.appendChild(document.createTextNode(finalOf(p).name)); b.onclick = function () { openDetail(L, i); }; pr.appendChild(b); });
    box.appendChild(pr);
  }
  box.appendChild(el('div', 'sub', path.length > 1 ? 'Evolution' : 'Single stage'));
  const ev = el('div', 'evol');
  path.forEach(function (e, i) { if (i) ev.appendChild(el('i', '', '→')); const d = el('div'); d.appendChild(pimg(e[0], true)); d.appendChild(el('b', '', BYDEX[e[0]].name)); d.appendChild(el('span', '', i ? 'level ' + e[1] : 'start')); ev.appendChild(d); });
  if (path.length === 1) ev.appendChild(el('span', '', 'Starts a little weaker and catches up by level 9.'));
  box.appendChild(ev);
  box.appendChild(el('div', 'sub', 'Moves'));
  const ml = el('div', 'mvl');
  ml.appendChild(moveCard(MOVES[kit.a], 'move 1')); ml.appendChild(moveCard(MOVES[kit.b], 'move 2, level 2'));
  [0, 1].forEach(function (s) { const o = kit.opts[s]; if (!o.length) return; ml.appendChild(el('div', 'or', 'Level ' + (s ? 7 : 5) + ': move ' + (s + 1) + ' becomes ' + (o.length > 1 ? 'your choice of' : ''))); o.forEach(function (i) { ml.appendChild(moveCard(MOVES[i])); }); });
  const u = moveCard(kit.ult, 'ultimate, level 9'); u.className = 'ult'; ml.appendChild(u);
  box.appendChild(ml);
  box.appendChild(el('div', 'sub', fin.name + ' base stats'));
  const sw = el('div', 'col');
  ['HP', 'Attack', 'Defense', 'Sp. Atk', 'Sp. Def', 'Speed'].forEach(function (n, i) { const r = el('div', 'stat'); r.appendChild(el('span', '', n)); const bar = el('i'); const f = el('u'); f.style.width = Math.min(100, fin.st[i] / 1.6) + '%'; bar.appendChild(f); r.appendChild(bar); r.appendChild(el('b', '', fin.st[i])); sw.appendChild(r); });
  box.appendChild(sw);
  const cr = el('p', '', 'Sprites: loading credits…'); box.appendChild(cr);
  scCredit(L.m.dex).then(function (n) { cr.textContent = n.length ? 'Sprites by ' + n.join(', ') + ' (PMD Sprite Collab)' : ''; });
  const acts = el('div', 'acts'), go = el('button', 'btn primary', 'Choose ' + L.m.name + (L.paths.length > 1 ? ' → ' + fin.name : '')); go.type = 'button';
  go.onclick = function () { st.pick = { base: L.m.dex, path: pi }; save(); drawPick(); closeSheet('detail'); };
  acts.appendChild(go); box.appendChild(acts);
  if (!wasOpen) openSheet('detail');
}

// ----- the match -----
const cv = $('cv'), ctx = cv.getContext('2d'), mini = $('mini'), mg = mini.getContext('2d');
let drawAcc = 0, S = null, vw = 0, vh = 0, dpr = 1, zoom = 1, camX = 0, camY = 0, bg = null, paused = false, raf = 0, last = 0, acc = 0, trauma = 0, mouseAim = null, useMouse = false, texts = [], lastTeams = null, wasDead = false;
const held = { up: 0, dn: 0, lf: 0, rt: 0, sx: 0, sy: 0, basic: false, basicT: 0, casts: [], recT: 0, pick: null };
function cpuPicks(n, taken) {
  const out = [], have = {};
  for (let k = 0; k < n; k++) {
    let L, tries = 0;
    do { L = LINES[(Math.random() * LINES.length) | 0]; tries++; } while (tries < 80 && (taken.has(L.m.dex) || (have[L.cls] && tries < 50)));
    taken.add(L.m.dex); have[L.cls] = 1; out.push({ base: L.m.dex, path: (Math.random() * L.paths.length) | 0 });
  }
  return out;
}
function startMatch(again) {
  audio();
  let teams = again ? lastTeams : null;
  if (!teams) { const taken = new Set([st.pick.base]); teams = { blue: [st.pick].concat(cpuPicks(st.size - 1, taken)), red: cpuPicks(st.size, taken) }; }
  lastTeams = teams;
  S = newMatch({ blue: teams.blue, red: teams.red, human: 0, diff: st.diff, minutes: st.mins, seed: (Math.random() * 2e9) | 0 });
  const keep = {}; S.mons.forEach(function (m) { m.path.forEach(function (e) { keep[e[0]] = 1; }); }); MINION.forEach(function (p) { p.forEach(function (d) { keep[d] = 1; }); }); CAMPS.forEach(function (c) { keep[c.dex] = 1; }); scPrune(keep);
  preload(); maReset(); maPreload(S);
  $('menu').classList.add('hid'); $('bar').classList.add('hid'); $('battle').classList.remove('hid'); $('over').classList.add('hid'); $('paused').classList.add('hid'); $('dead').classList.add('hid'); $('board').classList.add('hid'); $('battle').classList.remove('ko');
  if (!history.state || !history.state.match) history.pushState({ pr: 1, match: 1 }, '');
  $('battle').classList.toggle('lefty', !!st.left);
  resize(); bakeMap(); buildHud();
  camX = S.human.x; camY = S.human.y; trauma = 0; parts = []; vfx = []; texts = []; wasDead = false;
  Object.assign(held, { up: 0, dn: 0, lf: 0, rt: 0, sx: 0, sy: 0, basic: false, basicT: 0, casts: [], recT: 0, pick: null });
  paused = true; $('coach').classList.add('hid'); vsScreen();
  last = performance.now(); acc = 0; drawAcc = 1e3; cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
}
// Both teams while the Pokémon download: the match starts once every sprite is in (or after 8 s), so nobody starts as a coloured disc.
let vsT = 0;
function vsScreen() {
  const v = $('vs'), H = S.human, t0 = performance.now(); v.textContent = ''; clearTimeout(vsT);
  const side = function (team) { const d = el('div', 'side'); S.mons.filter(function (m) { return m.team === team; }).forEach(function (m) { const c = el('div', m === H ? 'me' : ''); c.style.setProperty('--c', TEAMC[team]); c.appendChild(pimg(m.M.dex, true)); const tx = el('div'); tx.appendChild(el('b', '', m.M.name)); tx.appendChild(el('span', '', m === H ? 'You' : CLS[classOf(m.path)] ? classOf(m.path) : '')); c.appendChild(tx); d.appendChild(c); }); return d; };
  const mid = el('div', 'mid'); mid.appendChild(el('h3', '', 'VS')); mid.appendChild(el('span', '', st.size + ' v ' + st.size + ' · ' + st.diff + ' · ' + st.mins + ' min')); const l = el('span'); l.id = 'vsl'; mid.appendChild(l);
  v.appendChild(side(0)); v.appendChild(mid); v.appendChild(side(1)); v.classList.remove('hid');
  const go = function () { clearTimeout(vsT); if (v.classList.contains('hid')) return; v.classList.add('hid'); $('coach').classList.toggle('hid', !!st.seen); paused = !st.seen; last = performance.now(); if (vh > vw * 1.15) toast('Turn your phone sideways for a wider view', 200); };
  v.onpointerdown = function (e) { e.preventDefault(); audio(); if (performance.now() - t0 > 700) go(); };
  const tick = function () {
    if (!S || S.human !== H) return;
    const need = S.mons.map(function (m) { return m.M.dex; }), done = need.filter(function (d) { return SC[d] && SC[d].st !== 0; }).length, el2 = performance.now() - t0;
    $('vsl').textContent = done < need.length ? 'Loading Pokémon ' + done + ' of ' + need.length + '…' : 'Ready';
    if ((done === need.length && el2 > 1500) || el2 > 8000) go(); else vsT = setTimeout(tick, 120);
  };
  tick();
}
// The player's sprites come first, then everyone else on the field, then evolutions; sounds for the player's own moves.
function preload() {
  const H = S.human;
  scGet(H.M.dex, true); S.mons.forEach(function (m) { scGet(m.M.dex, true); });
  MINION.forEach(function (p) { p.forEach(function (d) { scGet(d); }); }); CAMPS.forEach(function (c) { scGet(c.dex); });
  S.mons.forEach(function (m) { m.path.forEach(function (e) { scGet(e[0]); }); });
  if (AC) { S.mons.forEach(function (m) { m.path.forEach(function (e) { cryLoad(e[0]); }); }); msndWant([H.kit.a, H.kit.b].concat(H.kit.opts[0], H.kit.opts[1]).map(function (i) { return MOVES[i].n; }).concat([H.ultMv.n])); }
  pset($('mep'), H.M.dex); $('mep').dataset.dex = H.M.dex;
}
function endMatch() { cancelAnimationFrame(raf); clearTimeout(vsT); S = null; $('vs').classList.add('hid'); if (history.state && history.state.match) history.back(); $('battle').classList.add('hid'); $('menu').classList.remove('hid'); $('bar').classList.remove('hid'); drawPick(); }
function resize() {
  dpr = Math.min(2, window.devicePixelRatio || 1); vw = cv.clientWidth; vh = cv.clientHeight; cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr);
  zoom = clamp(Math.min(vw / 780, vh / 470), 0.5, 1.6);
  mini.width = Math.round(mini.clientWidth * dpr); mini.height = Math.round(mini.clientHeight * dpr);
}

// ----- art: sources and licences are listed in img/CREDITS.md; tools/build-art.py cuts these files from the packs -----
// If the map sheets have not loaded, the map is painted by hand instead and swapped for the art once it arrives.
const ART = {};
['sv:serene-village.png', 'wv:serene-waves.png', 'cp:cainos-props.png', 'cs:cainos-stone.png', 'tw:towers.webp', 'fx:fx.webp', 'orb:orbs.webp', 'tot:totems.png', 'ban:banners.png','amb:ambient.png','sl:slashes.webp','ars:arsenal.png'].forEach(function (s) {
  const k = s.split(':')[0], im = new Image(); im.ok = false; ART[k] = im;
  im.onload = function () { im.ok = true; if (mapArt() && bg && bg.proc) { bg = null; if (S) bakeMap(); } };
  im.src = 'img/' + s.split(':')[1];
});
function mapArt() { return ART.sv.ok && ART.cp.ok && ART.cs.ok; }
// Fire totems at each base's gate and team banners at its back, drawn live so they can flicker and wave.
const DECOR = [];
[0, 1].forEach(function (t) { const sx = SPAWN[t].x, dir = t ? -1 : 1; [-1, 1].forEach(function (s) { DECOR.push({ dec: 'tot', team: t, x: sx + dir * 140, y: MAP.LY + s * (s < 0 ? 158 : 182) }, { dec: 'ban', team: t, x: sx - dir * 66, y: MAP.LY + s * (s < 0 ? 150 : 176) }); }); });
// The map, painted once at half size: one pixel there is two world units, the art's own pixel size.
function pdisc(g, cx, cy, r) { g.beginPath(); for (let y = -r; y <= r; y++) { const h = Math.floor(Math.sqrt(r * r - y * y)); g.rect(cx - h, cy + y, h * 2 + 1, 1); } g.fill(); } // a disc with pixel edges
function bakeMap() { if (!bg) bg = mapArt() ? bakeTiles() : bakeProc(); }
// Sprite rectangles [x, y, w, h] in the sheets
const SVR = { flowers: [[33, 194, 14, 13], [49, 194, 14, 13], [65, 194, 14, 13], [81, 194, 14, 13], [97, 194, 14, 13]], tiny: [[37, 211, 6, 7], [32, 224, 6, 7], [42, 225, 6, 7], [33, 232, 6, 7], [41, 233, 6, 7]],
  trees: [[144, 200, 32, 40], [176, 200, 32, 40], [208, 200, 32, 40], [240, 200, 32, 40]], small: [274, 212, 26, 28], bush: [113, 194, 14, 14],
  rocks: [[2, 242, 13, 12], [18, 242, 13, 12], [35, 269, 24, 19], [6, 270, 21, 18]], big: [[32, 296, 28, 23], [3, 298, 24, 22]], pebbles: [[5, 331, 8, 5], [20, 331, 10, 5]] };
const CPR = { altar: [353, 269, 94, 72], lantern: [453, 118, 22, 38], ring: [420, 359, 55, 49],
  rune: [[387, 2, 27, 61], [387, 98, 27, 61]], boulder: [3, 430, 57, 42], stones: [[68, 487, 24, 19], [100, 487, 24, 19], [130, 484, 27, 22]], rubble: [[289, 486, 31, 19], [231, 489, 18, 16], [263, 488, 19, 16]] };
function bakeTiles() {
  const BW = MAP.W / 2, BH = MAP.H / 2, LY = MAP.LY / 2, RX = MAP.RX / 2, c = document.createElement('canvas'); c.width = BW; c.height = BH;
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  let sd = 5; const R = function () { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }, ri = function (n) { return (R() * n) | 0; };
  const SV = ART.sv, CP = ART.cp, CS = ART.cs;
  const T = function (col, row, x, y) { g.drawImage(SV, col * 16, row * 16, 16, 16, Math.round(x), Math.round(y), 16, 16); };
  const P = function (im, r, x, y) { g.drawImage(im, r[0], r[1], r[2], r[3], Math.round(x - r[2] / 2), Math.round(y - r[3]), r[2], r[3]); }; // a sprite standing at (x, y)
  // a w×h patch of trodden dirt with grassy edges
  const DIRT = [[[5, 2], [7, 3], [3, 2]], [[5, 3], [10, 2], [3, 3]], [[5, 1], [7, 1], [3, 1]]];
  const dirt = function (x, y, w, h) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const q = DIRT[j === 0 ? 0 : j === h - 1 ? 2 : 1][i === 0 ? 0 : i === w - 1 ? 2 : 1]; T(q[0] + (q[0] === 7 && i % 2 ? 1 : 0), q[1], x + i * 16, y + j * 16); } };
  const nearCamp = function (x, y, d) { return CAMPS.some(function (cp) { return Math.abs(cp.x / 2 - x) < d && Math.abs(cp.y / 2 - y) < d * 0.8; }); };
  const nearBase = function (x, y, d) { return SPAWN.some(function (p) { return Math.hypot(p.x / 2 - x, p.y / 2 - y) < MAP.baseR / 2 + d; }); };
  const boss = CAMPS.filter(function (cp) { return cp.sz === 'boss'; })[0], bx = boss.x / 2, by = boss.y / 2;
  const nearBoss = function (x, y, d) { return Math.abs(x - bx) < 60 + d && y < by + 40 + d; };
  // grass; camps (below); then the jungle above and below the lane a shade darker with a dithered edge, and wild flowers
  const GRASS = [[3, 0], [4, 0], [5, 0], [4, 1], [4, 2], [4, 3]];
  for (let y = 0; y < BH; y += 16) for (let x = 0; x < BW; x += 16) { const q = GRASS[ri(GRASS.length)]; T(q[0], q[1], x, y); }
  // camps: trampled dirt ringed with rocks; the boss rests in a rocky den at the top of the river, between two old standing stones
  const props = [], push = function (im, r, x, y) { props.push([Math.round(y), im, r, x]); };
  CAMPS.forEach(function (cp) { const x = cp.x / 2, y = cp.y / 2;
    if (cp.sz === 'boss') { push(CP, CPR.rune[0], x - 70, y + 30); push(CP, CPR.rune[1], x + 72, y + 30); return; } // its den is drawn over the river, below
    const w = cp.sz === 'big' ? 6 : 5, h = 4; dirt(Math.round(x - w * 8), Math.round(y - h * 8), w, h);
    for (let i = 0; i < 4; i++) { const a = i * 1.57 + R(); push(SV, SVR.rocks[ri(4)], x + Math.cos(a) * (w * 8 + 10), y + Math.sin(a) * (h * 8 + 6) + 6); } });
  g.fillStyle = 'rgba(16,64,28,.16)';
  for (let x = 0; x < BW; x++) { const w = Math.round(Math.sin(x / 23) * 3 + Math.sin(x / 7.3) * 1.5), a = LY - 94 + w, b = LY + 94 - w; g.fillRect(x, 0, 1, a); g.fillRect(x, b, 1, BH - b); g.fillRect(x, a + (x % 2 ? 1 : 3), 1, 1); g.fillRect(x, b - (x % 2 ? 2 : 4), 1, 1); }
  for (let i = 0; i < 300; i++) { const x = ri(BW), y = ri(BH); if (Math.abs(y - LY) < 88 || Math.abs(x - RX) < 52 || nearCamp(x, y, 46) || nearBase(x, y, 4) || nearBoss(x, y, 8)) continue; P(SV, R() < 0.3 ? SVR.flowers[ri(5)] : SVR.tiny[ri(5)], x, y); }
  // the lane: a dirt road ten tiles wide that runs off both ends of the map, with a few pebbles
  const ly0 = LY - 80;
  for (let i = -1, n = Math.ceil(BW / 16) + 1; i < n; i++) { const x = i * 16, k = i & 1; T(7 + k, 3, x, ly0); for (let j = 1; j < 9; j++) T(10, 2, x, ly0 + j * 16); T(7 + k, 1, x, ly0 + 144); }
  for (let i = 0; i < 40; i++) { const x = ri(BW), y = ly0 + 20 + ri(124); if (Math.abs(x - RX) > 60 && !nearBase(x, y, 10)) P(SV, SVR.pebbles[ri(2)], x, y); }
  // the river: five tiles of water between sandy banks, and a plank bridge where the lane crosses
  const rx0 = RX - 40;
  for (let y = 0; y < BH; y += 16) { T(11, 1, rx0, y); T(12, 1, rx0 + 16, y); T(12, 1, rx0 + 32, y); T(12, 1, rx0 + 48, y); T(13, 1, rx0 + 64, y); }
  for (let x = rx0 - 8, i = 0; x < rx0 + 88; x += 16, i++) { const col = 13 + i % 2; T(col, 3, x, ly0 - 8); for (let j = 0; j < 9; j++) T(col, 4, x, ly0 + 8 + j * 16); T(col, 5, x, ly0 + 152); }
  try { // the tiles show water between the planks; over the lane's width they become the shadowed boards of a wide deck
    const d = g.getImageData(rx0 - 8, ly0 - 8, 96, 176), px = d.data;
    for (let i = 0; i < px.length; i += 4) if (px[i + 2] > px[i] + 40 && px[i + 2] > px[i + 1]) { const k = px[i + 2] / 255; px[i] = 70 * k + 18; px[i + 1] = 44 * k + 12; px[i + 2] = 30 * k + 8; }
    g.putImageData(d, rx0 - 8, ly0 - 8);
  } catch (e) { /* a page opened from a file cannot read its own canvas back; the planks keep their gaps */ }
  g.drawImage(SV, 0, 112, 96, 64, Math.round(bx - 47), Math.round(by - 38), 96, 64);
  // bases: a stone plaza tinted in the team's colour with a ring round it, and an old altar where Pokémon appear
  [0, 1].forEach(function (t) {
    const cx = Math.round(SPAWN[t].x / 2), cy = Math.round(SPAWN[t].y / 2), r = Math.round(MAP.baseR / 2), dk = t ? '#6a2030' : '#1e3c74', p = document.createElement('canvas'), pg = p.getContext('2d');
    p.width = p.height = r * 2 + 1;
    for (let y = 0; y < p.height; y += 32) for (let x = 0; x < p.width; x += 32) pg.drawImage(CS, 32, 32, 32, 32, x, y, 32, 32);
    pg.fillStyle = t ? 'rgba(255,90,90,.18)' : 'rgba(74,168,255,.18)'; pg.fillRect(0, 0, p.width, p.height);
    pg.globalCompositeOperation = 'destination-in'; pg.fillStyle = '#000'; pdisc(pg, r, r, r - 4);
    g.fillStyle = dk; pdisc(g, cx, cy, r + 1); g.fillStyle = TEAMC[t]; pdisc(g, cx, cy, r - 2); g.drawImage(p, cx - r, cy - r);
    const A = CPR.altar; g.drawImage(CP, A[0], A[1], A[2], A[3], cx - 47, cy - 34, A[2], A[3]);
    g.globalAlpha = 0.4; g.fillStyle = TEAMC[t]; pdisc(g, cx, cy - 1, 13); g.globalAlpha = 1;
  });
  // trees, bushes and stones, drawn back to front: forest along the top and bottom edges, thickets and boulders in the jungle
  const clear = function (x, y) { return Math.abs(x - RX) < 50 || nearBoss(x, y, 10); };
  const tree = function (x, y) { if (clear(x, y)) return; push(SV, R() < 0.1 ? SVR.small : SVR.trees[ri(4)], x, y); };
  for (let x = -8; x < BW + 16; x += 13 + ri(8)) { tree(x, 30 + ri(8)); tree(x + 7, 46 + ri(8)); if (R() < 0.45) tree(x + 3, 60 + ri(6)); tree(x, BH + 8 - ri(4)); tree(x + 7, BH - 8 - ri(6)); if (R() < 0.45) tree(x + 3, BH - 22 - ri(6)); }
  for (let k = 0; k < 28; k++) { const top = k % 2 === 0, x = 130 + ri(BW - 260), y = top ? 92 + ri(60) : BH - 50 - ri(60); if (Math.abs(x - RX) < 76 || nearCamp(x, y, 74) || nearBase(x, y, 30)) continue; const n = 3 + ri(4); for (let i = 0; i < n; i++) tree(x + ri(40) - 20, y + ri(22) - 11); if (R() < 0.7) push(SV, SVR.bush, x + ri(40) - 20, y + 18); }
  for (let i = 0; i < 80; i++) { const top = R() < 0.5, x = 40 + ri(BW - 80), y = top ? LY - 96 - ri(100) : LY + 98 + ri(100); if (Math.abs(x - RX) < 52 || nearCamp(x, y, 56) || nearBase(x, y, 40) || nearBoss(x, y, 6)) continue; const q = R(); push(q < 0.7 ? SV : CP, q < 0.55 ? SVR.bush : q < 0.7 ? SVR.big[ri(2)] : q < 0.94 ? CPR.stones[ri(3)] : CPR.boulder, x, y); }
  // by each core: a lantern either side of the lane
  STRUCTS.forEach(function (d) { if (d.k !== 'core') return; [d.x, MAP.W - d.x].forEach(function (wx) { push(CP, CPR.lantern, wx / 2, ly0 + 2); push(CP, CPR.lantern, wx / 2, ly0 + 168); }); });
  props.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (p) { P(p[1], p[2], p[3], p[0]); });
  return c;
}
function bakeProc() {
  const K = 0.5, c = document.createElement('canvas'); c.width = MAP.W * K; c.height = MAP.H * K;
  const g = c.getContext('2d'); g.scale(K, K);
  let sd = 11; const R = function () { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  const W = MAP.W, H = MAP.H, LY = MAP.LY, RX = MAP.RX;
  const blob = function (x, y, r, col) { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); };
  g.fillStyle = '#5aa84a'; g.fillRect(0, 0, W, H);
  // jungle: darker grass above and below the lane, with a ragged edge
  g.fillStyle = '#4b9441'; g.fillRect(0, 0, W, 300); g.fillRect(0, H - 300, W, 300);
  for (let x = 0; x < W; x += 22) { blob(x, 300 + R() * 26, 18 + R() * 12, '#4b9441'); blob(x, H - 300 - R() * 26, 18 + R() * 12, '#4b9441'); }
  for (let i = 0; i < 9000; i++) { const x = R() * W, y = R() * H, s = 2 + R() * 3; g.fillStyle = ['#66b455', '#519c43', '#6cbc5c', '#4e9440', '#43883a'][(R() * 5) | 0]; g.fillRect(x, y, s, s); }
  for (let i = 0; i < 500; i++) { const x = R() * W, y = 330 + R() * 340; g.fillStyle = R() < 0.5 ? '#f4f0d0' : '#ffd860'; g.fillRect(x, y, 3, 3); }
  // the river, crossing the middle of the map
  const riv = function (w, col) { g.fillStyle = col; g.beginPath(); for (let y = 0; y <= H; y += 20) g.lineTo(RX + Math.sin(y / 90) * 22 - w, y); for (let y = H; y >= 0; y -= 20) g.lineTo(RX + Math.sin(y / 90) * 22 + w, y); g.closePath(); g.fill(); };
  riv(82, '#c9b083'); riv(72, '#2f6fb0'); riv(62, '#3f8fd0');
  for (let i = 0; i < 90; i++) { const y = R() * H, x = RX + Math.sin(y / 90) * 22 + (R() - 0.5) * 100; g.fillStyle = 'rgba(160,215,250,.55)'; g.fillRect(x, y, 10 + R() * 18, 2); }
  // wild camps: trampled patches
  CAMPS.forEach(function (cp) { g.globalAlpha = 0.45; blob(cp.x, cp.y, cp.sz === 'boss' ? 95 : 70, '#8a7a54'); g.globalAlpha = 1; for (let i = 0; i < 30; i++) { const a = R() * 6.28, r = R() * 60; g.fillStyle = '#a8946a'; g.fillRect(cp.x + Math.cos(a) * r, cp.y + Math.sin(a) * r, 4, 3); } });
  // bushes across the jungle, kept clear of camps and the river
  for (let i = 0; i < 70; i++) { const x = 80 + R() * (W - 160), top = R() < 0.5, y = top ? 70 + R() * 210 : H - 70 - R() * 210; if (Math.abs(x - RX) < 130 || CAMPS.some(function (cp) { return Math.hypot(cp.x - x, cp.y - y) < 130; }) || x < 380 || x > W - 380) continue; for (let k = 0; k < 4; k++) blob(x + (R() - 0.5) * 30, y + (R() - 0.5) * 16, 14 + R() * 8, '#3d7f36'); blob(x - 4, y - 6, 9, '#58a852'); }
  // the lane: a dirt road with a wobbling edge and a bridge over the river
  const edge = function (x, s) { return LY + s * (MAP.LH + Math.sin(x / 120 + (s > 0 ? 1 : 0)) * 8); };
  g.fillStyle = '#a88f62'; g.beginPath(); for (let x = 0; x <= W; x += 20) g.lineTo(x, edge(x, -1) - 6); for (let x = W; x >= 0; x -= 20) g.lineTo(x, edge(x, 1) + 6); g.closePath(); g.fill();
  g.fillStyle = '#c9b083'; g.beginPath(); for (let x = 0; x <= W; x += 20) g.lineTo(x, edge(x, -1)); for (let x = W; x >= 0; x -= 20) g.lineTo(x, edge(x, 1)); g.closePath(); g.fill();
  for (let i = 0; i < 2600; i++) { const x = R() * W, y = LY - MAP.LH + R() * MAP.LH * 2; g.fillStyle = ['#b39c70', '#dcc89c', '#bfa678'][(R() * 3) | 0]; g.fillRect(x, y, 2 + R() * 4, 2 + R() * 3); }
  g.fillStyle = '#8a5a30'; g.fillRect(RX - 96, LY - MAP.LH - 10, 192, MAP.LH * 2 + 20);
  for (let x = RX - 96; x < RX + 96; x += 16) { g.fillStyle = (x / 16) % 2 ? '#a8723e' : '#9a6838'; g.fillRect(x + 1, LY - MAP.LH - 6, 14, MAP.LH * 2 + 12); }
  g.fillStyle = '#5a3a1e'; g.fillRect(RX - 100, LY - MAP.LH - 14, 200, 8); g.fillRect(RX - 100, LY + MAP.LH + 6, 200, 8);
  // bases
  [0, 1].forEach(function (t) {
    const p = SPAWN[t], dk = t ? '#5a1f2a' : '#1f3a6a', md = t ? '#8a2e3a' : '#2e5aa0', lt = TEAMC[t];
    blob(p.x, p.y, MAP.baseR + 10, '#6a6e78'); blob(p.x, p.y, MAP.baseR, dk);
    for (let r = MAP.baseR - 20; r > 20; r -= 34) { g.strokeStyle = md; g.lineWidth = 5; g.beginPath(); g.arc(p.x, p.y, r, 0, 6.2832); g.stroke(); }
    for (let a = 0; a < 12; a++) { g.strokeStyle = md; g.lineWidth = 3; g.beginPath(); g.moveTo(p.x + Math.cos(a * 0.5236) * 30, p.y + Math.sin(a * 0.5236) * 30); g.lineTo(p.x + Math.cos(a * 0.5236) * MAP.baseR, p.y + Math.sin(a * 0.5236) * MAP.baseR); g.stroke(); }
    g.strokeStyle = lt; g.lineWidth = 6; g.beginPath(); g.arc(p.x, p.y, MAP.baseR, 0, 6.2832); g.stroke(); blob(p.x, p.y, 26, lt);
  });
  // stone pads under every tower and core
  STRUCTS.forEach(function (d) { [d.x, W - d.x].forEach(function (x) { const r = d.k === 'core' ? 78 : 62; blob(x, LY, r + 6, '#5c6068'); blob(x, LY, r, '#9aa0aa'); for (let a = 0; a < 10; a++) { g.strokeStyle = '#7a8088'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, LY); g.lineTo(x + Math.cos(a * 0.628) * r, LY + Math.sin(a * 0.628) * r); g.stroke(); } blob(x, LY, r * 0.45, '#b8bec8'); }); });
  // trees along the top and bottom edges
  for (let x = -20; x < W + 40; x += 34) { [[24, 1], [H - 18, -1]].forEach(function (q) { const y = q[0] + R() * 10 * q[1]; blob(x, y, 34 + R() * 8, '#2b6230'); blob(x - 6, y - 8, 22 + R() * 6, '#3d8a3f'); blob(x - 10, y - 14, 9, '#58a852'); }); }
  c.proc = true; return c;
}

// ----- input -----
function playerInput() {
  const H = S.human;
  let mx = held.rt - held.lf, my = held.dn - held.up; const kl = Math.hypot(mx, my); if (kl > 1) { mx /= kl; my /= kl; }
  if (!kl) { mx = held.sx; my = held.sy; }
  // Pressed moves queue (two at most): each waits up to half a second for the one before it to finish, so Q then E fires both,
  // and leaves the queue once it has started or can't be used.
  const Q = held.casts; while (Q.length && (Q[0].t-- <= 0 || (Q[0].s === 2 ? !H.ultOn || H.ult < 100 : !H.mv[Q[0].s] || H.cds[Q[0].s] > 0))) Q.shift();
  const inp = { mx: mx, my: my, basic: held.basic || held.basicT > 0, cast: Q.length && !held.pick ? Q[0].s : -1, aim: null, recall: held.recT > 0, pick: held.pick, target: 0 };
  if (held.basicT > 0) held.basicT--; if (held.recT > 0) held.recT--;
  held.pick = null;
  if (useMouse && mouseAim && inp.cast >= 0) { const wx = (mouseAim.x - vw / 2) / zoom + camX, wy = (mouseAim.y - vh / 2) / zoom + camY, dx = wx - H.x, dy = wy - (H.y - 14), d = Math.hypot(dx, dy); if (d > 6) inp.aim = { x: dx / d, y: dy / d }; }
  return inp;
}
function press(s) { const Q = held.casts; if (Q.some(function (x) { return x.s === s; })) return; if (Q.length >= 2) Q.pop(); Q.push({ s: s, t: 30 }); if (Q.length > 1) Q[1].t = 60; }
function bindBtn(id, fn, up2) {
  const b = $(id);
  b.addEventListener('pointerdown', function (e) { e.preventDefault(); audio(); if (e.pointerType !== 'mouse') useMouse = false; b.classList.add('dn'); fn(); });
  const up = function () { b.classList.remove('dn'); if (up2) up2(); }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up);
}
function bindInput() {
  for (let i = 0; i < 3; i++) bindBtn('m' + i, function () { press(i); });
  bindBtn('basic', function () { held.basic = true; held.basicT = 6; }, function () { held.basic = false; });
  bindBtn('rec', function () { held.recT = 8; });
  const stick = $('stick'), knob = $('knob'); let sid = null;
  const mv = function (e) { const r = stick.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), d = Math.hypot(dx, dy), m = r.width / 2 - 14, k = d > m ? m / d : 1; knob.style.transform = 'translate(' + dx * k + 'px,' + dy * k + 'px)'; const dz = d < 8 ? 0 : Math.min(1, d / m); held.sx = d ? dx / d * dz : 0; held.sy = d ? dy / d * dz : 0; };
  stick.addEventListener('pointerdown', function (e) { e.preventDefault(); audio(); sid = e.pointerId; stick.setPointerCapture(sid); useMouse = false; mv(e); });
  stick.addEventListener('pointermove', function (e) { if (e.pointerId === sid) mv(e); });
  const end = function (e) { if (e.pointerId !== sid) return; sid = null; held.sx = held.sy = 0; knob.style.transform = ''; };
  stick.addEventListener('pointerup', end); stick.addEventListener('pointercancel', end);
  const KM = { q: 0, '1': 0, e: 1, '2': 1, r: 2, '3': 2 };
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && openSheets().length) { closeSheet(openSheets()[0]); e.preventDefault(); return; }
    if (!S || e.target.tagName === 'INPUT') return; const k = e.key.toLowerCase();
    if (!$('coach').classList.contains('hid')) { if (!e.repeat) dismissCoach(); e.preventDefault(); return; }
    if (!$('vs').classList.contains('hid')) return;
    if (k === 'tab') { e.preventDefault(); if (!e.repeat) showBoard(true); return; }
    if (k === 'w' || k === 'arrowup') held.up = 1; else if (k === 's' || k === 'arrowdown') held.dn = 1; else if (k === 'a' || k === 'arrowleft') held.lf = 1; else if (k === 'd' || k === 'arrowright') held.rt = 1;
    else if (k in KM) { if (!e.repeat && !paused) press(KM[k]); } else if (k === ' ' || k === 'f') held.basic = true; else if (k === 'b') held.recT = 8; else if (k === 'p' || k === 'escape') togglePause(); else return;
    e.preventDefault();
  });
  window.addEventListener('keyup', function (e) { const k = e.key.toLowerCase(); if (k === 'tab' && S) showBoard(false); if (k === 'w' || k === 'arrowup') held.up = 0; else if (k === 's' || k === 'arrowdown') held.dn = 0; else if (k === 'a' || k === 'arrowleft') held.lf = 0; else if (k === 'd' || k === 'arrowright') held.rt = 0; else if (k === ' ' || k === 'f') held.basic = false; });
  cv.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') { useMouse = true; mouseAim = { x: e.clientX, y: e.clientY }; } });
  cv.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse') { e.preventDefault(); audio(); useMouse = true; mouseAim = { x: e.clientX, y: e.clientY }; if (e.button === 2) press(0); else held.basic = true; } });
  window.addEventListener('pointerup', function (e) { if (e.pointerType === 'mouse' && e.button === 0) held.basic = false; });
  cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  window.addEventListener('resize', function () { if (S) resize(); });
  $('pz').addEventListener('pointerdown', function (e) { e.preventDefault(); togglePause(); });
  window.addEventListener('blur', function () { held.up = held.dn = held.lf = held.rt = 0; held.basic = false; held.sx = held.sy = 0; });
  $('resume').addEventListener('click', togglePause); $('quit').addEventListener('click', function () { ffAsk(true); });
  $('ffno').addEventListener('click', function () { ffAsk(false); }); $('ffyes').addEventListener('click', forfeit);
  $('score').addEventListener('pointerdown', function (e) { e.preventDefault(); showBoard($('board').classList.contains('hid')); }); $('board').addEventListener('pointerdown', function (e) { e.preventDefault(); showBoard(false); });
  $('again').addEventListener('click', function () { startMatch(true); }); $('back').addEventListener('click', endMatch);
  document.addEventListener('visibilitychange', function () { if (document.hidden && S && !S.over && !paused) togglePause(); });
  $('coach').addEventListener('pointerdown', function (e) { e.preventDefault(); dismissCoach(); });
  if (matchMedia('(pointer:fine)').matches) $('coachgo').textContent = 'Click or press any key to start';
  window.addEventListener('online', function () { netPause = 0; netBack = 0; }); // downloads waiting out a dropped connection retry at once
}
function dismissCoach() { audio(); $('coach').classList.add('hid'); st.seen = true; save(); paused = false; last = performance.now(); }
// Forfeit asks first and counts as a loss, so a losing match can't be dodged by quitting.
function ffAsk(on) { $('prow').classList.toggle('hid', on); $('frow').classList.toggle('hid', !on); $('ffq').classList.toggle('hid', !on); }
function forfeit() { if (!S || S.over) return; ffAsk(false); paused = false; $('paused').classList.add('hid'); S.over = { win: 1 - S.human.team, why: 'ff' }; showOver(); }
function togglePause() { if (!S || S.over || !$('coach').classList.contains('hid') || !$('vs').classList.contains('hid')) return; held.up = held.dn = held.lf = held.rt = 0; held.basic = false; held.sx = held.sy = 0; paused = !paused; ffAsk(false); $('paused').classList.toggle('hid', !paused); last = performance.now(); }
function frame(now) {
  raf = requestAnimationFrame(frame); if (!S) return;
  let dt = now - last; last = now; if (dt > 100) dt = 100;
  if (!paused && !S.over) { acc += dt; let n = 0; while (acc >= 1000 / 60 && n < 4) { acc -= 1000 / 60; n++; step(S, { human: playerInput() }); if (S.over) { showOver(); break; } } if (n === 4) acc = 0; }
  if (!paused) trauma = Math.max(0, trauma - dt / 1000 * 1.2);
  // Units move 60 times a second and every effect advances once per drawing, so a 90 or 120 Hz screen draws at 60 too:
  // effects keep their speed and the phone saves battery.
  drawAcc += dt; if (drawAcc < 1000 / 60 - 3) return; drawAcc = clamp(drawAcc - 1000 / 60, -3, 1000 / 60);
  drainEvents(); render(); updateHud();
}

// ----- events from the simulation: sound, effects and messages -----
function seen(x, y, m) { return Math.abs(x - camX) < vw / 2 / zoom + (m || 120) && Math.abs(y - camY) < vh / 2 / zoom + (m || 120); }
function unitById(id) { return byId(S, id); }
function drainEvents() {
  sfxN = 0; const H = S.human;
  for (let i = 0; i < S.ev.length; i++) {
    const e = S.ev[i], vis = e.x === undefined || seen(e.x, e.y);
    switch (e.t) {
      case 'snd': if (vis && seen(e.x, e.y, 0)) { if (!msndPlay(e.mn, e.n)) sfx(e.n, e.ty); } break;
      case 'burst': if (vis) burstParts(e.ty < 0 ? 0 : e.ty, e.x, e.y - 18, e.n); break;
      case 'impact': maImpact(e); if (vis && e.tw) spr('burst' + (e.tw - 1), e.x, e.y + 22, 0.62); if (vis && e.big && !maHas(e.mn) && (e.ty === T_FIRE || e.ty === T_WATER)) spr(e.ty === T_FIRE ? 'fburst' : 'wburst', e.x, e.y + 4, 1.5); if (vis) impactFx({ x: e.x, y: e.y, ty: e.ty < 0 ? 0 : e.ty, vx: e.vx, vy: e.vy, big: e.big, quiet: e.small || !seen(e.x, e.y, 0), lite: maHas(e.mn) }); break;
      case 'nova': if (vis) { novaFx(maHas(e.mn) ? Object.assign({}, e, { lite: true }) : e); if (e.zone && !maHas(e.mn) && (e.ty === T_FIRE || e.ty === T_WATER)) spr(e.ty === T_FIRE ? 'pillar' : 'geyser', e.x, e.y + 6, 2); if (e.ult) trauma = Math.min(1, trauma + 0.35); } break;
      case 'spray': if (vis) sprayFx(maHas(e.mn) ? Object.assign({}, e, { lite: true }) : e); break;
      case 'swing': if (vis && !maHas(e.mn) && !slashFx(e)) swingFx(e); break; // a move with its own animation needs no slash
      case 'cast': if (vis || seen(e.tx, e.ty)) maCast(e); break;
      case 'shot': maShot(e); break;
      case 'rally': if (vis) rallyFx(e); break;
      case 'txt': if (vis && texts.length < 70) texts.push({ x: e.x, y: e.y, s: e.s, c: e.c, big: e.big, life: 45 }); break;
      case 'die': if (vis) { emit('dust', e.x, e.y, 2, e.big ? 14 : 6, { spd: 1.6, up: 0.4, life: 20, s: 5 }); emit('spark', e.x, e.y, 14, 5, { spd: 3, up: 2, life: 12 }); } break;
      case 'lvl': { const u = unitById(e.id); if (u && u.k === 'mon' && seen(u.x, u.y)) spr('sparkle', u.x, u.y + 8, 0.9); } if (e.id === H.id) { sfx('lvl'); toast('Level ' + e.lvl + (UNLOCK[e.lvl] === 'b' ? ': move 2 learned' : UNLOCK[e.lvl] === 'ult' ? ': ultimate unlocked' : '')); } break;
      case 'evo': { const u = unitById(e.id); if (u && seen(u.x, u.y)) { evoFx(u.x, u.y); spr('sparkle', u.x, u.y + 10, 1.4); cry(e.to, 1, 0.45); } scGet(e.to, true); if (e.id === H.id) { sfx('evo'); banner(BYDEX[e.from].name + ' evolved into ' + BYDEX[e.to].name + '!', '#ffffff'); pset($('mep'), e.to); $('mep').dataset.dex = e.to; } break; }
      case 'upg': if (e.id === H.id) toast('New move: ' + e.n); break;
      case 'ultgo': { const u = unitById(e.id); if (u && seen(u.x, u.y)) { cry(u.M.dex, 1, 0.5); trauma = Math.min(1, trauma + 0.2); } break; }
      case 'ko': if (seen(e.x, e.y)) { sfx('ko'); emit('spark', e.x, e.y, 14, 16, { spd: 4, up: 3, life: 18 }); } if (e.id === H.id) trauma = Math.min(1, trauma + 0.5); break;
      case 'score': if (seen(e.x, e.y)) { scoreFx(e.x, e.y, e.team); sfx('score'); const u = unitById(e.id); if (u) spr('coins', u.x, u.y - 24, 1.3); } if (e.id === H.id) banner('Scored ' + e.pts + '!', '#8fe3ff'); break;
      case 'struct': if (seen(e.x, e.y)) { spr('boom', e.x, e.y + 14, e.k === 'core' ? 2.2 : 1.7); novaFx({ x: e.x, y: e.y, r: e.k === 'core' ? 260 : 190, ty: e.team ? 9 : 10, ult: true }); trauma = 1; } sfx('fall'); break;
      case 'banner': banner(e.s, e.c); break;
      case 'recalled': case 'spawn': { const u = unitById(e.id); if (u && seen(u.x, u.y)) spr('dust', u.x, u.y + 10, 0.7); } if (e.t === 'recalled' && e.id === H.id) { camX = H.x; camY = H.y; } break;
    }
  }
  S.ev.length = 0;
}
// Banners and toasts queue rather than overwrite each other: a waiting message cuts the one on screen short, never before it has been read.
function msgQ(id, long, short, anim) {
  const q = []; let tm = 0, at = 0;
  const next = function () { const b = $(id), x = q.shift(); clearTimeout(tm); if (!x) { b.classList.add('hid'); at = 0; return; } at = Date.now(); b.textContent = x[0]; b.style.color = x[1] || ''; b.classList.remove('hid'); if (anim) { b.classList.remove('go'); void b.offsetWidth; b.classList.add('go'); } tm = setTimeout(next, q.length ? short : x[2] || long); };
  return { push: function (s, c, ms) { q.push([s, c, ms]); if (q.length > 3) q.shift(); if (!at) next(); else if (q.length === 1) { clearTimeout(tm); tm = setTimeout(next, Math.max(0, at + short - Date.now())); } }, clear: function () { q.length = 0; next(); } };
}
const BANQ = msgQ('banner', 2900, 1300, true), TOASTQ = msgQ('toast', 1760, 1100, false);
function banner(s, c) { BANQ.push(s, c || '#fff'); }
function toast(s, ticks) { TOASTQ.push(s, '', (ticks || 110) * 16); }

// ----- drawing -----
function animOf(u, t) {
  let nm, once = false, fresh = false;
  if (u.st && (u.st.k === 2 || u.st.k === 3)) nm = 'Idle';
  else if (u.k !== 'mon' && u.flash > 7 && !u.moving) { nm = 'Hurt'; once = true; }
  else if (u.air) nm = 'Attack'; else if (u.cast) nm = 'Charge'; else if (u.beam) nm = 'Shoot'; else if (u.dash || u.flurry) nm = 'Attack';
  else nm = u.moving ? 'Walk' : 'Idle';
  if (u.sn !== u.snSeen) { u.snSeen = u.sn; if (u.sk && !u.air) { nm = u.sk === 'melee' || u.sk === 'flurry' || u.sk === 'dash' ? 'Attack' : 'Shoot'; once = true; fresh = true; } }
  const playing = u.once && u.an !== 'Hurt' && (t - u.at0) * 1.4 < u.alen;
  if (!fresh && playing && (nm === 'Walk' || nm === 'Idle')) nm = u.an; else if (fresh || nm !== u.an) { u.an = nm; u.at0 = t; u.once = once; }
  if (u.fx || u.fy) u.row = ((2 - Math.round(Math.atan2(u.fy, u.fx) / 0.7854)) % 8 + 8) % 8;
  return (t - u.at0) * (u.an === 'Attack' || u.an === 'Shoot' ? 1.4 : 1);
}
function ring(x, y, r, col, w, dash, a) { ctx.globalAlpha = a === undefined ? 1 : a; ctx.strokeStyle = col; ctx.lineWidth = w; if (dash) ctx.setLineDash(dash); ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; }
function reticle(x, y, r, k, foe, col) { ctx.globalAlpha = 0.08 + 0.16 * k; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill(); ctx.globalAlpha = 1; ring(x, y, r, foe ? '#ff4040' : '#8fd0ff', 2, foe ? null : [8, 6], 0.9); ring(x, y, r * k, foe ? '#ff4040' : '#8fd0ff', 1.5, null, 0.9); }
const USCALE = { mon: 1, min: 0.78, wild: 1 };
function unitScale(u) { return u.k === 'wild' ? (u.boss ? 1.35 : u.sz === 'big' ? 1.1 : 0.9) : u.k === 'min' ? (u.big ? 1 : 0.78) : 1; }
function drawUnit(u, t) {
  const A = u.air, x = u.x, y = u.y, foe = u.team !== 0, H = S.human;
  let z = 0, hidden = false;
  if (A) { const k = A.t / A.T; if (A.k === 'leap') z = 190 * k * (1 - k); else if (A.k === 'air') z = k < 0.25 ? 80 * k / 0.25 : k > 0.8 ? 80 * (1 - k) / 0.2 : 80; else hidden = A.t > 8 && A.t < A.T - 6; reticle(A.tx, A.ty, A.r, k, foe, TCOL[A.mv.t]); }
  if (hidden) { gA.fillStyle = '#6a5030'; gA.globalAlpha = 0.85; gA.beginPath(); gA.ellipse(x, y + 3, 20 + Math.sin(t * 0.5) * 2, 9, 0, 0, 6.2832); gA.fill(); gA.globalAlpha = 1; if (!paused) emit('debris', x, y, 2, 1, { spd: 1.6, up: 2.6, life: 20, s: 3, jx: 20, c: '#8a6a44' }); return; }
  const sc = unitScale(u), set = scGet(u.M.dex, u.k === 'mon'), time = animOf(u, t);
  ctx.globalAlpha = z > 0 ? 0.4 : 0.3; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(x, y + 2, 17 * sc, 7 * sc, 0, 0, 6.2832); ctx.fill(); ctx.globalAlpha = 1;
  if (u.k === 'mon') { ctx.globalAlpha = 0.85; ctx.strokeStyle = u === H ? '#ffd23f' : TEAMC[u.team]; ctx.lineWidth = u === H ? 2.5 : 2; ctx.beginPath(); ctx.ellipse(x, y + 2, 22, 10, 0, 0, 6.2832); ctx.stroke(); ctx.globalAlpha = 1; }
  else if (u.k === 'min') { ctx.globalAlpha = 0.6; ctx.strokeStyle = TEAMC[u.team]; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(x, y + 2, 15 * sc, 6 * sc, 0, 0, 6.2832); ctx.stroke(); ctx.globalAlpha = 1; }
  // telegraphs for a move being wound up
  if (u.cast) { const C = u.cast, mv = C.mv, q = mv.q, k = 1 - C.t / C.t0, tc = TCOL[mv.t], warn = foe ? '#ff4040' : '#8fd0ff', an = Math.atan2(C.ay, C.ax);
    ctx.lineWidth = 2.5; ctx.strokeStyle = warn; ctx.fillStyle = tc;
    if (mv.k === 'nova' || mv.k === 'rally') reticle(x, y, q.r, k, foe, tc);
    else if (mv.k === 'cone') { ctx.globalAlpha = 0.14 + 0.2 * k; ctx.beginPath(); ctx.moveTo(x, y - 10); ctx.arc(x, y - 10, q.range, an - q.half, an + q.half); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 0.9; ctx.stroke(); }
    else if (mv.k === 'beam' || mv.k === 'erupt') { ctx.globalAlpha = 0.3 + 0.5 * k; ctx.setLineDash([10, 8]); ctx.beginPath(); ctx.moveTo(x, y - 12); const L = mv.k === 'beam' ? q.len : 60 + q.n * 64; ctx.lineTo(x + C.ax * L, y - 12 + C.ay * L); ctx.stroke(); ctx.setLineDash([]); }
    else if (mv.k === 'dash') { ctx.globalAlpha = 0.3 + 0.5 * k; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + C.ax * q.spd * q.t, y + C.ay * q.spd * q.t); ctx.stroke(); ctx.setLineDash([]); }
    else if (mv.k === 'rain') reticle(C.tx, C.ty, 130, k, foe, tc);
    else if (mv.k === 'leap' || mv.k === 'air' || mv.k === 'burrow') { let tx = C.tx, ty = C.ty; const d = Math.hypot(tx - x, ty - y); if (d > q.reach) { tx = x + (tx - x) / d * q.reach; ty = y + (ty - y) / d * q.reach; } reticle(tx, ty, q.r, k, foe, tc); }
    ctx.globalAlpha = 0.35 + 0.4 * k; ctx.fillStyle = tc; ctx.beginPath(); ctx.arc(x + C.ax * 16, y - 14 + C.ay * 16, 4 + k * (mv.ult ? 14 : 8), 0, 6.2832); ctx.fill(); ctx.globalAlpha = 1;
    if (!paused && mv.ult) light(x, y, 60 + k * 80, '255,210,63', 0.2 + 0.3 * k); }
  const frozen = u.st && u.st.k === 3, wash = u.flash > 7 ? 'rgba(255,255,255,.6)' : frozen ? 'rgba(170,220,250,.7)' : u.power > 0 && (t >> 3) % 2 ? 'rgba(255,90,60,.3)' : null;
  if (set) {
    u.alen = scAnim(set, u.an).tot;
    let lx = 0, ly = 0; if (u.an === 'Attack' && u.once && !A) { const o = Math.sin(clamp(time / (u.alen || 30), 0, 1) * 3.1416) * 9; lx = u.fx * o; ly = u.fy * o * 0.8; }
    const mo = maOff[u.id]; if (mo) { lx += mo.x; ly += mo.y - mo.h; } // moved by its move's animation
    const hz = u.M.lo === 'f' ? 6 + Math.sin(t * 0.12 + u.id) * 2 : u.M.lo === 'h' ? 4 + Math.sin(t * 0.07 + u.id) * 2.5 : 0;
    ctx.save(); if (u.dead) ctx.globalAlpha = 0.4; if (u.recall) ctx.globalAlpha = 0.75 + 0.25 * Math.sin(t * 0.3); if (mo) ctx.globalAlpha *= mo.a;
    scDraw(ctx, set, u.an, u.an === 'Walk' ? time * clamp(u.spd / 2.3, 0.9, 1.5) : time, u.row, x + lx, y + 2 - z + ly - hz, set.s * sc, wash);
    ctx.restore();
    u.top = y - z - hz - set.h * set.s * sc - 6;
  } else { ctx.fillStyle = u.flash > 7 ? '#fff' : TCOL[u.ty[0] || 0]; ctx.beginPath(); ctx.arc(x, y - 14 * sc - z, 14 * sc, 0, 6.2832); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = 2; ctx.stroke(); u.top = y - z - 34 * sc; }
  if (u.shield > 0) { gA.globalAlpha = 0.22; gA.fillStyle = '#bfe6fa'; gA.beginPath(); gA.ellipse(x, y - 16, 28, 30, 0, 0, 6.2832); gA.fill(); gA.globalAlpha = 0.9; gA.strokeStyle = (t >> 2) % 2 ? '#ffffff' : '#8fd0ff'; gA.lineWidth = PXS; gA.stroke(); gA.globalAlpha = 1; }
  if (!paused) {
    if (u.st) { const k = u.st.k; if (k === 4 && t % 4 === 0) emit('fire', x, y, 8, 1, { spd: 0.3, up: 0.9, life: 16, s: 4, jx: 20, jz: 20 }); else if (k === 5 && t % 8 === 0) emit('magic', x, y, 14, 1, { spd: 0.2, up: 0.5, life: 22, s: 4, jx: 20, jz: 16, ty: T_POISON }); else if (k === 1 && t % 5 === 0) emit('elec', x, y, 6, 1, { spd: 0.5, life: 6, s: 3, jx: 26, jz: 28 }); else if (k === 3 && t % 6 === 0) emit('ice', x, y, 20, 1, { spd: 0.6, up: 0.5, life: 16, s: 3, jx: 22 }); }
    if (u.haste > 0 && u.moving && t % 2 === 0) emit('wind', x - u.fx * 14, y, 4 + Math.random() * 26, 1, { dir: Math.atan2(-u.fy, -u.fx), arc: 0.2, spd: 3, life: 9 });
    if (u.dash) { const dt2 = u.dash.mv.t; for (let q = 0; q < 3; q++) trail(PKIND[TSTY[dt2]], dt2, x + (Math.random() - 0.5) * 22, y, 6 + Math.random() * 26, u.dash.dx * 4, u.dash.dy * 4); }
    else if (u.moving && u.k === 'mon' && t % 10 === 0 && u.M.lo !== 'f' && u.M.lo !== 'h') emit('dust', x - u.fx * 6, y + 4, 0, 1, { spd: 0.3, up: 0.15, life: 14, s: 3 });
  }
  if (u.beam) { const B = u.beam; drawBeam(x + B.ax * 16, y - 12 + B.ay * 16, x + B.ax * B.len, y - 12 + B.ay * B.len, B.w, B.mv.t, t, maHas(B.mv.n)); }
  // goal attempt and recall: rings filling around the feet
  if (u.scoring) { const need = 30 + 2 * u.energy, k = Math.min(1, u.scoring.t / need); ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(x, y - 18, 30, 0, 6.2832); ctx.stroke(); ctx.strokeStyle = '#8fe3ff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y - 18, 30, -1.5708, -1.5708 + 6.2832 * k); ctx.stroke(); }
  if (u.recall) { const k = u.recall.t / 180; ctx.strokeStyle = TEAMC[u.team]; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 26, -1.5708, -1.5708 + 6.2832 * k); ctx.stroke(); if (!paused && t % 3 === 0) emit('magic', x, y, 4, 1, { spd: 0.4, up: 2, life: 22, s: 4, jx: 30, ty: u.team ? 9 : 10 }); }
}
// The towers and core: pre-rendered mage towers, one row per team and level (outer, inner, core), six frames of a turning crystal.
// TWF: frame size, the ground point under the tower, and the top of each level's crystal (in frame pixels).
const TWF = { w: 196, h: 214, ax: 76, ay: 152.7, top: [57.5, 10.5, 3], crys: [74, 44, 39] };
// Effects: one strip per row of fx.webp (frame size, frames, frames per second and the anchor point).
const FXS = { boom: { y: 0, w: 186, h: 163, n: 10, fps: 16, ax: 93.1, ay: 129.5 }, burst0: { y: 163, w: 163, h: 163, n: 9, fps: 16, ax: 81.5, ay: 126.5 }, burst1: { y: 326, w: 163, h: 163, n: 9, fps: 16, ax: 81.5, ay: 126.5 },
  sparkle: { y: 489, w: 140, h: 140, n: 10, fps: 14, ax: 69.8, ay: 117.8 }, coins: { y: 629, w: 64, h: 96, n: 12, fps: 16, ax: 32, ay: 84 }, dust: { y: 725, w: 186, h: 128, n: 8, fps: 14, ax: 93.1, ay: 98.9 }, smoke: { y: 853, w: 116, h: 186, n: 12, fps: 10, ax: 50.9, ay: 180.4 },
  // fire and water spells (arsenal.png, pixel art)
  fburst: { im: 'ars', y: 0, w: 100, h: 100, n: 11, fps: 20, ax: 50.5, ay: 50.5 }, pillar: { im: 'ars', y: 100, w: 100, h: 100, n: 13, fps: 16, ax: 50, ay: 86 },
  geyser: { im: 'ars', y: 200, w: 100, h: 100, n: 13, fps: 16, ax: 50, ay: 82 }, wburst: { im: 'ars', y: 300, w: 100, h: 100, n: 5, fps: 16, ax: 66, ay: 50 } };
const sprites = [];
function spr(k, x, y, s) { if (ART[FXS[k].im || 'fx'].ok && sprites.length < 48) sprites.push({ k: k, x: x, y: y, s: s || 1, a: 0 }); }
function fxFrame2(k, f, x, y, s) { const d = FXS[k]; if (d.im) { x = Math.round(x / 2) * 2; y = Math.round(y / 2) * 2; } ctx.drawImage(ART[d.im || 'fx'], f * d.w, d.y, d.w, d.h, x - d.ax * s, y - d.ay * s, d.w * s, d.h * s); }
function drawSprites() {
  ctx.imageSmoothingEnabled = true;
  for (let i = sprites.length - 1; i >= 0; i--) { const p = sprites[i], d = FXS[p.k], f = Math.floor(p.a * d.fps / 60); if (f >= d.n) { sprites.splice(i, 1); continue; } ctx.imageSmoothingEnabled = !d.im; fxFrame2(p.k, f, p.x, p.y, p.s); if (!paused) p.a++; }
  ctx.imageSmoothingEnabled = false;
}
// Melee slashes (slashes.webp): one strip per slash, turned to face the swing and squashed to lie on the ground.
// SLS: where each strip's brightest frame lies from the frame's centre (radians) and how far out its arc sits (frame pixels), as tools/build-art.py prints them.
// SLT: the strip for each type and, for types without a slash of their own, the colour it is tinted to.
const SLS = [{ a: 2.681, r: 48.7 }, { a: 2.712, r: 49.4 }, { a: 2.857, r: 45.4 }, { a: 2.488, r: 50.4 }, { a: -2.201, r: 39.5 }, { a: 0.668, r: 56.9 }];
const SL_FIRE = 0, SL_WATER = 1, SL_BOLT = 2, SL_POISON = 3, SL_WIND = 4, SL_GOLD = 5;
const SLT = [[SL_WIND, '#f4f4ec'], [SL_GOLD, '#e0482c'], [SL_WIND, '#a8d0f8'], [SL_POISON, null], [SL_GOLD, '#d8a850'], [SL_GOLD, '#b8a070'], [SL_WIND, '#a8c020'], [SL_POISON, '#7a58c0'], [SL_BOLT, '#c0c0d8'], [SL_FIRE, null],
  [SL_WATER, null], [SL_WIND, '#58c048'], [SL_BOLT, '#ffd820'], [SL_POISON, '#f05088'], [SL_BOLT, null], [SL_GOLD, '#7050f0'], [SL_POISON, '#4a3448'], [SL_WIND, '#f088c0']];
const slashes = []; let slC = null, slG = null;
function slashFx(e) { if (!ART.sl.ok) return false; if (slashes.length < 16) slashes.push({ x: e.x, y: e.y - 14, a: e.a, r: Math.max(46, e.r), ty: e.ty < 0 ? 0 : e.ty, f: 0 }); return true; }
function drawSlashes() {
  if (!slashes.length) return;
  ctx.imageSmoothingEnabled = true;
  for (let i = slashes.length - 1; i >= 0; i--) {
    const p = slashes[i], fr = p.f >> 1; if (fr >= 10) { slashes.splice(i, 1); continue; }
    const L = SLT[p.ty], D = SLS[L[0]], k = p.r / D.r; let src = ART.sl, sx = fr * 200, sy = L[0] * 150;
    if (L[1]) { // tint a copy of the frame: keep its light and shade, take the type's colour
      if (!slC) { slC = document.createElement('canvas'); slC.width = 200; slC.height = 150; slG = slC.getContext('2d'); }
      slG.globalCompositeOperation = 'copy'; slG.drawImage(ART.sl, sx, sy, 200, 150, 0, 0, 200, 150);
      slG.globalCompositeOperation = 'color'; slG.fillStyle = L[1]; slG.fillRect(0, 0, 200, 150);
      slG.globalCompositeOperation = 'destination-in'; slG.drawImage(ART.sl, sx, sy, 200, 150, 0, 0, 200, 150);
      src = slC; sx = 0; sy = 0;
    }
    light(p.x, p.y + 14, p.r * 1.5, TRGB[p.ty], 0.3 * (1 - fr / 10));
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(1, 0.7); ctx.rotate(Math.atan2(Math.sin(p.a) / 0.7, Math.cos(p.a)) - D.a);
    ctx.drawImage(src, sx, sy, 200, 150, -100 * k, -75 * k, 200 * k, 150 * k); ctx.restore();
    if (!paused) p.f++;
  }
  ctx.imageSmoothingEnabled = false;
}
function drawDecor(d, t) {
  const x = Math.round(d.x / 2) * 2, y = Math.round(d.y / 2) * 2;
  if (d.dec === 'tot') { if (!ART.tot.ok) return; const f = Math.floor(t / 7 + d.x) % 7; ctx.drawImage(ART.tot, f * 64, d.team * 96, 64, 96, x - 48, y - 134, 96, 144); if (!paused) light(x, y - 30, 70, d.team ? '255,150,60' : '90,200,255', 0.3 + 0.05 * Math.sin(t * 0.3 + d.y)); }
  else if (ART.ban.ok) { const f = Math.floor(t / 8 + d.y) % 6; ctx.drawImage(ART.ban, f * 32, d.team * 64, 32, 64, x - 24, y - 96, 48, 96); }
}
// The river's open water moves: its three middle columns are redrawn with the animated water tile (not under the bridge or the boss's den).
function drawRiver(t) {
  if (!ART.wv.ok) return;
  const f = Math.floor(t / 9) % 14, y0 = Math.max(0, Math.floor((camY - vh / 2 / zoom) / 32) * 32), y1 = Math.min(MAP.H, camY + vh / 2 / zoom + 32), x0 = MAP.RX - 48;
  if (Math.abs(x0 - camX) > vw / 2 / zoom + 96) return;
  ctx.globalAlpha = 0.45;
  for (let y = y0; y < y1; y += 32) { if (Math.abs(y + 16 - MAP.LY) < 196 || y < RIVER_DEN) continue; for (let i = 0; i < 3; i++) ctx.drawImage(ART.wv, f * 16, 0, 16, 16, x0 + i * 32, y, 32, 32); }
  ctx.globalAlpha = 1;
}
const RIVER_DEN = 224; // below the boss's den
// Ambient life: gusts of wind and leaves drifting down in the jungle. Cosmetic only, so it uses Math.random and never touches the match.
const AMB = [], AMBF = { wind: { y: 0, w: 64, n: 14, fps: 9, al: 0.6 }, leaf: { y: 32, w: 48, n: 14, fps: 7, al: 0.9 } };
function drawAmbient() {
  if (!ART.amb.ok) return;
  if (!paused && AMB.length < 4 && Math.random() < 0.012) {
    const leaf = Math.random() < 0.6, x = camX + (Math.random() * 2 - 1) * vw / 2 / zoom, y = camY + (Math.random() * 2 - 1) * vh / 2 / zoom;
    if (!leaf || (Math.abs(y - MAP.LY) > MAP.LH + 50 && Math.abs(x - MAP.RX) > 110)) AMB.push({ k: leaf ? 'leaf' : 'wind', x: x, y: y, a: 0, vx: leaf ? 0.3 : 0.5 + Math.random() * 0.4, vy: leaf ? 0.2 : 0 });
  }
  for (let i = AMB.length - 1; i >= 0; i--) {
    const p = AMB[i], d = AMBF[p.k], f = Math.floor(p.a * d.fps / 60); if (f >= d.n) { AMB.splice(i, 1); continue; }
    ctx.globalAlpha = d.al; ctx.drawImage(ART.amb, f * d.w, d.y, d.w, 32, Math.round(p.x / 2) * 2 - d.w, Math.round(p.y / 2) * 2 - 32, d.w * 2, 64);
    if (!paused) { p.a++; p.x += p.vx; p.y += p.vy; }
  }
  ctx.globalAlpha = 1;
}
function drawStruct(s, t) {
  const x = s.x, y = s.y, core = s.k === 'core', col = TEAMC[s.team], rgb = TEAMRGB[s.team], H = S.human;
  if (s.dead) { drawRuin(s, t); return; }
  const prot = !exposed(S, s);
  // the goal ring: brighter when it is the one you can score at
  const mine = s.team !== H.team && !prot; ctx.globalAlpha = mine ? 0.13 + (H.energy > 0 ? 0.08 * (1 + Math.sin(t * 0.12)) : 0) : 0.06; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, MAP.zoneR, 0, 6.2832); ctx.fill(); ctx.globalAlpha = 1;
  if (!prot) ring(x, y, MAP.zoneR, col, 3, [12, 8], 0.75);
  if (s.team !== H.team && !H.dead && dist(H, s) < towerRange(s) + 160) ring(x, y, towerRange(s), s.tgt === H.id ? '#ff3030' : 'rgba(255,90,90,.7)', s.tgt === H.id ? 3 : 2, [4, 8]);
  const f = s.flash > 0;
  if (ART.tw.ok) {
    const lv = core ? 2 : s.o === 0 ? 0 : 1, k = core ? 1.06 : 0.9, fr = Math.floor(t / 8 + s.id) % 6, sx = fr * TWF.w, sy = (s.team * 3 + lv) * TWF.h, dx = x - TWF.ax * k, dy = y - TWF.ay * k, dw = TWF.w * k, dh = TWF.h * k;
    ctx.imageSmoothingEnabled = true; ctx.drawImage(ART.tw, sx, sy, TWF.w, TWF.h, dx, dy, dw, dh);
    if (f) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.45; ctx.drawImage(ART.tw, sx, sy, TWF.w, TWF.h, dx, dy, dw, dh); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
    ctx.imageSmoothingEnabled = false;
    const cy = dy + TWF.crys[lv] * k;
    light(x, cy, core ? 150 : 100, rgb, prot ? 0.2 : 0.4);
    if (prot) { const r = core ? 40 : 30; ctx.globalAlpha = 0.16; ctx.fillStyle = '#e8f4ff'; ctx.beginPath(); ctx.arc(x, cy, r, 0, 6.2832); ctx.fill(); ctx.globalAlpha = 0.7; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.globalAlpha = 1; }
    s.top = dy + TWF.top[lv] * k - 6; return;
  }
  // hand-drawn fallback while the tower art loads
  ctx.globalAlpha = 0.3; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(x, y + 4, s.r + 8, (s.r + 8) * 0.45, 0, 0, 6.2832); ctx.fill(); ctx.globalAlpha = 1;
  const w = core ? 30 : 20, h = core ? 46 : 62;
  ctx.fillStyle = '#6a6e78'; ctx.beginPath(); ctx.moveTo(x - w, y); ctx.lineTo(x - w * 0.6, y - h); ctx.lineTo(x + w * 0.6, y - h); ctx.lineTo(x + w, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a909a'; ctx.beginPath(); ctx.moveTo(x - w, y); ctx.lineTo(x - w * 0.6, y - h); ctx.lineTo(x, y - h); ctx.lineTo(x, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#4a4e58'; ctx.fillRect(x - w - 3, y - 8, w * 2 + 6, 10);
  const cy = y - h - (core ? 34 : 24) + Math.sin(t * 0.05 + x) * 4, cw = core ? 22 : 13, ch = core ? 34 : 22;
  light(x, cy, core ? 150 : 100, rgb, prot ? 0.2 : 0.4);
  ctx.fillStyle = f ? '#ffffff' : col; ctx.beginPath(); ctx.moveTo(x, cy - ch); ctx.lineTo(x + cw, cy); ctx.lineTo(x, cy + ch); ctx.lineTo(x - cw, cy); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.moveTo(x, cy - ch); ctx.lineTo(x + cw * 0.5, cy - ch * 0.1); ctx.lineTo(x, cy + ch * 0.3); ctx.closePath(); ctx.fill();
  if (core) { ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.globalAlpha = 0.8; ctx.beginPath(); ctx.ellipse(x, cy, 40, 12, Math.sin(t * 0.02) * 0.3, 0, 6.2832); ctx.stroke(); ctx.globalAlpha = 1; }
  if (prot) { ctx.globalAlpha = 0.18; ctx.fillStyle = '#e8f4ff'; ctx.beginPath(); ctx.arc(x, cy, cw + 18, 0, 6.2832); ctx.fill(); ctx.globalAlpha = 0.7; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.globalAlpha = 1; }
  s.top = cy - ch - 10;
}
// A fallen tower: broken stones (a ruined ring for the core) with smoke drifting up.
function drawRuin(s, t) {
  const x = Math.round(s.x / 2) * 2, y = Math.round(s.y / 2) * 2, core = s.k === 'core';
  if (ART.cp.ok) {
    const R2 = function (r, ox, oy) { ctx.drawImage(ART.cp, r[0], r[1], r[2], r[3], x + ox - r[2], y + oy - r[3] * 2, r[2] * 2, r[3] * 2); };
    if (core) R2(CPR.ring, 0, 14);
    R2(CPR.rubble[1], -34, -4); R2(CPR.rubble[2], 36, 0); R2(CPR.rubble[0], 0, 16);
  } else for (let i = 0; i < 7; i++) { ctx.fillStyle = i % 2 ? '#5c6068' : '#7a8088'; ctx.beginPath(); ctx.arc(x + Math.cos(i * 2.4) * 18, y - 6 + Math.sin(i * 2.4) * 8, 9 + (i % 3) * 3, 0, 6.2832); ctx.fill(); }
  if (ART.fx.ok) { ctx.imageSmoothingEnabled = true; ctx.globalAlpha = 0.55; fxFrame2('smoke', Math.floor(t / 6 + s.id * 5) % 12, x + 4, y - 4, core ? 0.9 : 0.7); ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = false; }
}
// Bars and labels keep at least their nominal size on screen: on a phone the camera zooms out and they would shrink to 4 px.
function drawBars(list) {
  const H = S.human, K = Math.max(1, 1 / zoom), F = function (px) { return '800 ' + Math.round(px * K) + 'px system-ui,sans-serif'; };
  ctx.textAlign = 'center';
  for (let i = 0; i < list.length; i++) {
    const u = list[i]; if (u.dec || u.dead || u.top === undefined || (u.air && u.air.k === 'burrow')) continue;
    const isS = u.k === 'tow' || u.k === 'core', w = (isS ? (u.k === 'core' ? 96 : 76) : u.k === 'mon' ? 52 : u.k === 'wild' ? (u.boss ? 84 : 44) : u.big ? 32 : 24) * K, h = (isS ? 7 : u.k === 'mon' ? 7 : 5) * K, x = u.x - w / 2, y = u.top - h, f = clamp(u.hp / u.mhp, 0, 1);
    const col = u.k === 'wild' ? '#ffc83f' : u === H ? '#5ae06a' : TEAMC[u.team];
    ctx.fillStyle = 'rgba(10,14,30,.8)'; ctx.fillRect(x - 1, y - 1, w + 2, h + 2); ctx.fillStyle = col; ctx.fillRect(x, y, w * f, h);
    if (u.shield > 0) { ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(x + w * f, y, Math.min(w * (1 - f), w * u.shield / u.mhp), h); }
    if (u.k === 'mon') {
      for (let k = 1; k < 8; k++) { const tx = x + w * k / 8; ctx.fillStyle = 'rgba(10,14,30,.55)'; ctx.fillRect(tx, y, 1, h); }
      const bx = 15 * K, by = h / 2; ctx.fillStyle = '#16203a'; ctx.fillRect(x - bx - 1, y + by - 6.5 * K, bx, 13 * K); ctx.fillStyle = '#fff'; ctx.font = F(10); ctx.fillText(u.lvl, x - bx / 2 - 1, y + by + 3.5 * K);
      if (u.energy > 0) { ctx.font = F(11); ctx.fillStyle = '#8fe3ff'; ctx.strokeStyle = '#16203a'; ctx.lineWidth = 3 * K; const s = '◆' + u.energy; ctx.strokeText(s, u.x, y - 4 * K); ctx.fillText(s, u.x, y - 4 * K); }
      if (u.st) { const s = STAT[u.st.k]; ctx.fillStyle = s.c; ctx.fillRect(x + w + 2, y + by - 6 * K, 26 * K, 12 * K); ctx.fillStyle = '#16203a'; ctx.font = F(9); ctx.fillText(s.n, x + w + 2 + 13 * K, y + by + 3 * K); }
    }
  }
}
// Seconds until an empty camp comes back, written where it will appear.
function drawCampTimers() {
  const K = Math.max(1, 1 / zoom); ctx.textAlign = 'center'; ctx.font = '800 ' + Math.round(12 * K) + 'px system-ui,sans-serif'; ctx.lineWidth = 3 * K; ctx.strokeStyle = 'rgba(10,14,30,.8)';
  for (let i = 0; i < S.camps.length; i++) { const cp = S.camps[i], c = cp.c; if (cp.alive > 0 || cp.at > 1e11 || !seen(c.x, c.y, 40)) continue;
    const n = Math.ceil((cp.at - S.t) / 60); if (n <= 0) continue; const s = n >= 60 ? Math.floor(n / 60) + ':' + ('0' + n % 60).slice(-2) : String(n);
    ctx.globalAlpha = 0.85; ctx.fillStyle = c.sz === 'boss' ? '#ffd23f' : '#ffffff'; ctx.strokeText(s, c.x, c.y); ctx.fillText(s, c.x, c.y); }
  ctx.globalAlpha = 1;
}
function drawProj(p, t) {
  if (p.mv && maTracks(p.id)) { gA.globalAlpha = 0.35; gA.fillStyle = TCOL[p.mv.t]; disc(gA, p.x, p.y, Math.max(4, p.r * 0.6)); gA.globalAlpha = 1; return; } // the move's own animation draws it
  if (p.mv) { if (p.hex && !p.c) p.c = TCOL[p.mv.t]; drawShot(p, t); return; }
  const col = p.tower ? (p.team ? '#ff6a4a' : '#5ab8ff') : TCOL[p.ty || 0], r = p.tower ? 8 : p.r;
  light(p.x, p.y + 12, r * 5, p.tower ? TEAMRGB[p.team] : TRGB[p.ty || 0], p.tower ? 0.4 : 0.18);
  if (p.tower && ART.orb.ok) { ctx.imageSmoothingEnabled = true; ctx.drawImage(ART.orb, p.team * 64, 0, 64, 64, p.x - 18, p.y - 18, 36, 36); ctx.imageSmoothingEnabled = false; }
  else { gA.fillStyle = col; disc(gA, p.x, p.y, r); gL.fillStyle = '#ffffff'; disc(gL, p.x, p.y, r * 0.5); }
  if (!paused && (p.tower || p.boost)) emit(p.tower ? 'magic' : 'spark', p.x, p.y + 12, 12, 1, { spd: 0.3, up: 0.2, life: 10, s: 3, ty: p.ty || 0 });
}
function drawZone(z) { const k = 1 - z.t / z.t0, foe = z.team !== 0; reticle(z.x, z.y, z.r, k, foe, TCOL[z.mv.t]); if (z.k === 'rain' && k > 0.4) { const h = (1 - k) * 260; gL.fillStyle = TLT[z.mv.t]; disc(gL, z.x, z.y - h, 8); gA.fillStyle = TCOL[z.mv.t]; disc(gA, z.x, z.y - h, 11); } }
function render() {
  const H = S.human, t = S.t;
  if (!H.dead) { camX += (H.x - camX) * 0.16; camY += (H.y - 10 - camY) * 0.16; }
  const hw = vw / 2 / zoom, hh = vh / 2 / zoom;
  camX = MAP.W > hw * 2 ? clamp(camX, hw, MAP.W - hw) : MAP.W / 2; camY = MAP.H > hh * 2 ? clamp(camY, hh, MAP.H - hh) : MAP.H / 2;
  const sh = st.shake && !paused ? trauma * trauma * 14 : 0, ox = (Math.random() - 0.5) * sh, oy = (Math.random() - 0.5) * sh;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#21451f'; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.setTransform(zoom * dpr, 0, 0, zoom * dpr, (vw / 2 - camX * zoom + ox) * dpr, (vh / 2 - camY * zoom + oy) * dpr); ctx.imageSmoothingEnabled = false;
  ctx.drawImage(bg, 0, 0, MAP.W, MAP.H);
  drawRiver(t);
  fxFrame(); if (!paused) tickParts();
  drawLights();
  const list = [];
  for (let i = 0; i < S.units.length; i++) { const u = S.units[i]; if ((u.dead && u.k !== 'tow' && u.k !== 'core') || !seen(u.x, u.y, 200)) continue; list.push(u); }
  for (let i = 0; i < DECOR.length; i++) if (seen(DECOR[i].x, DECOR[i].y, 160)) list.push(DECOR[i]);
  list.sort(function (a, b) { return a.y - b.y; });
  for (let i = 0; i < list.length; i++) { const u = list[i]; if (u.dec) drawDecor(u, t); else if (u.k === 'tow' || u.k === 'core') drawStruct(u, t); else drawUnit(u, t); }
  for (let i = 0; i < S.zones.length; i++) drawZone(S.zones[i]);
  for (let i = 0; i < S.proj.length; i++) { const p = S.proj[i]; if (seen(p.x, p.y, 60)) drawProj(p, t); }
  drawAmbient(); drawSlashes(); drawMoveAnims(); drawSprites(); drawVfx(); drawParts();
  fxBlit(fxA); fxBlit(fxL, 'lighter', 0.45 + 0.55 * BRT);
  drawBars(list); drawCampTimers();
  ctx.textAlign = 'center';
  for (let i = texts.length - 1; i >= 0; i--) { const f = texts[i], k = f.life / 45, yy = f.y - (1 - k) * 24; ctx.globalAlpha = Math.min(1, k * 2.5); ctx.font = '800 ' + Math.round((f.big ? 17 : 12) * Math.max(1, 0.85 / zoom)) + 'px system-ui,sans-serif'; ctx.lineWidth = 3.5; ctx.strokeStyle = '#16203a'; ctx.strokeText(f.s, f.x, yy); ctx.fillStyle = f.c; ctx.fillText(f.s, f.x, yy); if (!paused && --f.life <= 0) texts.splice(i, 1); }
  ctx.globalAlpha = 1;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (H.cast && H.cast.mv.ult) { ctx.fillStyle = 'rgba(6,6,24,' + 0.35 * (1 - H.cast.t / H.cast.t0) + ')'; ctx.fillRect(0, 0, vw, vh); }
  if (S.intro > 0 && !paused) { ctx.font = '800 40px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 6; ctx.strokeStyle = '#16203a'; const s = S.intro > 50 ? 'READY' : 'GO!'; ctx.strokeText(s, vw / 2, vh * 0.36); ctx.fillStyle = '#ffd23f'; ctx.fillText(s, vw / 2, vh * 0.36); }
  drawMini();
}
function drawMini() {
  const w = mini.width, h = mini.height, k = w / MAP.W, g = mg;
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#3f7d38'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#b8a070'; g.fillRect(0, (MAP.LY - MAP.LH) * k, w, MAP.LH * 2 * k);
  g.fillStyle = '#3f8fd0'; g.fillRect((MAP.RX - 60) * k, 0, 120 * k, h);
  [0, 1].forEach(function (t) { g.fillStyle = TEAMC[t]; g.globalAlpha = 0.5; g.beginPath(); g.arc(SPAWN[t].x * k, SPAWN[t].y * k, MAP.baseR * k, 0, 6.2832); g.fill(); g.globalAlpha = 1; });
  const u0 = S.units;
  for (let i = 0; i < u0.length; i++) { const u = u0[i]; if (u.dead && u.k !== 'tow' && u.k !== 'core') continue; const x = u.x * k, y = u.y * k;
    if (u.k === 'tow' || u.k === 'core') { const s = (u.k === 'core' ? 9 : 7) * dpr; g.fillStyle = u.dead ? '#555' : TEAMC[u.team]; g.fillRect(x - s / 2, y - s / 2, s, s); g.strokeStyle = '#fff'; g.lineWidth = dpr; g.strokeRect(x - s / 2, y - s / 2, s, s); }
    else if (u.k === 'min') { g.fillStyle = TEAMC[u.team]; g.fillRect(x - dpr, y - dpr, 2 * dpr, 2 * dpr); }
    else if (u.k === 'wild') { g.fillStyle = '#ffc83f'; g.beginPath(); g.arc(x, y, (u.boss ? 4 : 2.5) * dpr, 0, 6.2832); g.fill(); } }
  for (let i = 0; i < S.mons.length; i++) { const u = S.mons[i]; if (u.dead) continue; g.fillStyle = TEAMC[u.team]; g.beginPath(); g.arc(u.x * k, u.y * k, 3.5 * dpr, 0, 6.2832); g.fill(); g.strokeStyle = u === S.human ? '#ffd23f' : '#fff'; g.lineWidth = (u === S.human ? 2 : 1) * dpr; g.stroke(); }
  const hw = vw / 2 / zoom, hh = vh / 2 / zoom; g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = dpr; g.strokeRect((camX - hw) * k, (camY - hh) * k, hw * 2 * k, hh * 2 * k);
}

// ----- HUD -----
const hc = {};
function setTxt(id, v) { if (hc[id] !== v) { hc[id] = v; $(id).textContent = v; } }
function buildHud() {
  for (let s = 0; s < 3; s++) { const b = $('m' + s); b.textContent = ''; if (s === 2) b.appendChild(el('div', 'fill')); b.appendChild(el('b')); b.appendChild(el('span')); b.appendChild(el('div', 'cdw')); b.appendChild(el('i', 'cdn')); b.appendChild(el('i', 'lk')); b.appendChild(el('i', 'key', ['Q', 'E', 'R'][s])); }
  Object.keys(hc).forEach(function (k) { delete hc[k]; }); $('upg').classList.add('hid'); $('feed').textContent = ''; BANQ.clear(); TOASTQ.clear(); $('buffs').textContent = ''; $('boss').classList.add('hid');
}
function moveBtn(s) {
  const H = S.human, b = $('m' + s), mv = s === 2 ? H.ultMv : H.mv[s], locked = s === 2 ? !H.ultOn : !mv, k = 'mb' + s;
  const key = (mv ? mv.n + mv.plus : '') + locked;
  if (hc[k] !== key) { hc[k] = key; b.querySelector('b').textContent = locked ? (s === 2 ? 'ULTIMATE' : 'MOVE ' + (s + 1)) : mv.n + (mv.plus ? '+' : ''); b.querySelector('b').classList.toggle('long', !locked && mv.n.length > 10); b.querySelector('span').textContent = locked ? '' : KLABEL[mv.k]; b.style.setProperty('--c', locked ? '#555' : s === 2 ? '#ffd23f' : TCOL[mv.t]); b.classList.toggle('lock', locked); b.querySelector('.lk').textContent = locked ? (s === 2 ? 'Ultimate at Lv 9' : 'Lv 2') : ''; }
  if (locked) return;
  if (s === 2) { const f = Math.floor(H.ult); if (hc.uf !== f) { hc.uf = f; b.querySelector('.fill').style.width = f + '%'; b.classList.toggle('full', f >= 100); if (f >= 100) { b.classList.remove('rdy'); void b.offsetWidth; b.classList.add('rdy'); } } return; }
  const cd = H.cds[s], full = Math.round(mv.q.cd * (mv.plus ? 0.85 : 1)), fr = cd > 0 ? cd / full : 0, sec = cd > 0 ? Math.ceil(cd / 60) : 0, ck = 'cd' + s;
  if (hc[ck] !== sec + ':' + Math.round(fr * 40)) { hc[ck] = sec + ':' + Math.round(fr * 40); b.querySelector('.cdw').style.height = fr * 100 + '%'; b.querySelector('.cdn').textContent = sec ? sec : ''; const was = b.dataset.cd === '1'; b.dataset.cd = sec ? '1' : '0'; if (was && !sec) { b.classList.remove('rdy'); void b.offsetWidth; b.classList.add('rdy'); } }
}
function updateHud() {
  const H = S.human;
  setTxt('sb', String(S.score[0])); setTxt('sr', String(S.score[1]));
  const left = Math.max(0, Math.ceil((S.end - S.t) / 60)); setTxt('clock', Math.floor(left / 60) + ':' + ('0' + left % 60).slice(-2));
  if (hc.str !== S.stretch) { hc.str = S.stretch; $('stretch').classList.toggle('hid', !S.stretch); }
  setTxt('men', H.M.name); setTxt('mel', 'Lv ' + H.lvl); setTxt('mee', '◆ ' + H.energy + (H.energy >= EN_MAX ? ' full' : '')); setTxt('mek', H.kos + ' / ' + H.deaths + ' / ' + H.assists);
  const hpw = Math.round(clamp(H.hp / H.mhp, 0, 1) * 100); if (hc.hp !== hpw) { hc.hp = hpw; $('meh').style.width = hpw + '%'; $('meh').style.background = hpw > 50 ? '#48d868' : hpw > 22 ? '#f0c030' : '#f05040'; }
  const xw = H.lvl >= MAXLV ? 100 : Math.round((H.xp - XP_AT[H.lvl]) / (XP_AT[H.lvl + 1] - XP_AT[H.lvl]) * 100); if (hc.xp !== xw) { hc.xp = xw; $('mex').style.width = xw + '%'; }
  drawBuffs(H); drawPips(); drawBoss();
  for (let s = 0; s < 3; s++) moveBtn(s);
  const rf = H.recall ? Math.round(H.recall.t / 180 * 100) : 0; if (hc.rf !== rf) { hc.rf = rf; $('recf').style.width = rf + '%'; }
  // the upgrade picker
  const ps = H.pend.length && !H.dead ? H.pend[0] : -1;
  if (hc.pend !== ps) { hc.pend = ps; const u = $('upg'); u.textContent = ''; u.classList.toggle('hid', ps < 0);
    if (ps >= 0) { u.appendChild(el('b', '', 'Level ' + (ps ? 7 : 5) + ': choose a new move ' + (ps + 1)));
      H.kit.opts[ps].forEach(function (i, o) { const m = MOVES[i], b = el('button'); b.type = 'button'; b.style.setProperty('--c', TCOL[m.t]); b.appendChild(el('b', '', m.n)); b.appendChild(el('span', '', TY[m.t] + ' · ' + KLABEL[m.k] + (m.p ? ' · ' + m.p : ''))); b.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); held.pick = [ps, o]; }); u.appendChild(b); }); } }
  // knocked out: the world goes grey and a recap says what did it
  const dd = H.dead && !S.over;
  if (dd !== wasDead) { wasDead = dd; $('dead').classList.toggle('hid', !dd); $('battle').classList.toggle('ko', dd); if (dd) drawRecap(H); }
  if (dd) setTxt('deadt', 'Back in ' + Math.ceil(H.respawn / 60) + ' s');
  if (S.t % 15 === 0) { drawFeed(); if (!$('board').classList.contains('hid')) drawBoard(); }
}
// Timed effects on the player, each with its seconds left.
function drawBuffs(H) {
  const b = [];
  if (H.st) b.push([STAT[H.st.k].n, STAT[H.st.k].c, H.st.t]);
  if (H.shield > 0 && H.shieldT > 0) b.push(['Shield', '#e8f2ff', H.shieldT]);
  if (H.haste > 0) b.push(['Speed', '#7ce0a0', H.haste]);
  if (H.power > 0) b.push(['Power', '#ffb070', H.power]);
  if (H.ccImm > 0) b.push(['Unstoppable', '#c8c0ff', H.ccImm]);
  const key = b.map(function (x) { return x[0] + Math.ceil(x[2] / 60); }).join(); if (hc.buffs === key) return; hc.buffs = key;
  const r = $('buffs'); r.textContent = ''; b.forEach(function (x) { const i = el('i', '', x[0] + ' ' + Math.ceil(x[2] / 60)); i.style.setProperty('--c', x[1]); r.appendChild(i); });
}
// Each side's outer tower, inner tower and core, next to its points.
function drawPips() {
  const key = S.structs.map(function (u) { return u.dead ? 0 : 1; }).join(''); if (hc.pips === key) return; hc.pips = key;
  [0, 1].forEach(function (t) { const p = $(t ? 'pr' : 'pb'); p.textContent = ''; S.structs.filter(function (u) { return u.team === t; }).sort(function (a, b) { return b.o - a.o; }).forEach(function (u) { p.appendChild(el('i', u.dead ? 'x' : '')); }); p.title = (t ? 'Red' : 'Blue') + ' towers left'; });
}
// The boss's timer under the score: a countdown while it is away, its name while it is up.
function drawBoss() {
  const cp = S.camps.find(function (c) { return c.c.sz === 'boss'; }); if (!cp) return;
  const nm = BYDEX[cp.c.dex].name, n = cp.alive > 0 ? -1 : Math.ceil((cp.at - S.t) / 60), s = n < 0 ? nm + ' is up' : n > 90 && S.t < 60 ? '' : nm + ' ' + Math.floor(n / 60) + ':' + ('0' + n % 60).slice(-2);
  if (hc.boss === s) return; hc.boss = s; const b = $('boss'); b.textContent = s; b.classList.toggle('hid', !s); b.classList.toggle('dim', n >= 0);
}
// The knocked-out panel: who did it, the damage of the last ten seconds by source and move, and the energy lost.
function drawRecap(H) {
  const ko = H.ko || {}, by = {}, list = [];
  H.log.forEach(function (e) { if (ko.t && ko.t - e.t > 600) return; let g = by[e.n]; if (!g) { g = by[e.n] = { n: e.n, d: 0, mv: {} }; list.push(g); } g.d += e.d; if (e.mn) g.mv[e.mn] = (g.mv[e.mn] || 0) + e.d; });
  list.sort(function (a, b) { return b.d - a.d; });
  const tot = list.reduce(function (a, g) { return a + g.d; }, 0) || 1, r = $('recap'); r.textContent = '';
  setTxt('deadby', ko.n ? 'by ' + ko.n : '');
  list.slice(0, 4).forEach(function (g) { const d = el('div'); d.appendChild(el('b', '', g.n)); d.appendChild(el('em', '', g.d + ' (' + Math.round(g.d / tot * 100) + '%)')); const u = el('u'), i = el('i'); i.style.width = Math.round(g.d / list[0].d * 100) + '%'; u.appendChild(i); d.appendChild(u);
    const mv = Object.keys(g.mv).sort(function (a, b) { return g.mv[b] - g.mv[a]; }).slice(0, 3).map(function (k) { return k + ' ' + g.mv[k]; }).join(' · '); if (mv) d.appendChild(el('small', '', mv)); r.appendChild(d); });
  setTxt('deadl', ko.lost ? 'Lost ' + ko.lost + ' ◆' : '');
}
// The scoreboard: tap the score (or hold Tab) for every Pokémon's level, KOs, energy, points and damage.
function showBoard(on) { if (!S || S.over) on = false; $('board').classList.toggle('hid', !on); if (on) { hc.board = ''; drawBoard(); } }
function drawBoard() {
  const b = $('board'), key = S.mons.map(function (m) { return [m.M.dex, m.lvl, m.kos, m.deaths, m.assists, m.energy, m.scored, Math.round(m.dealt / 100), m.dead ? Math.ceil(m.respawn / 60) : -1].join(); }).join('|');
  if (hc.board === key) return; hc.board = key; b.textContent = '';
  [0, 1].forEach(function (t) {
    const up = S.structs.filter(function (u) { return u.team === t && !u.dead; }).length;
    b.appendChild(el('div', 't ' + (t ? 'r' : 'b'), (t ? 'Red' : 'Blue') + ' team · ' + S.score[t] + ' points · ' + up + ' of 3 standing'));
    ['', 'Pokémon', 'KO / out / ast', '◆', 'Scored', 'Damage'].forEach(function (h) { b.appendChild(el('span', 'h', h)); });
    S.mons.filter(function (m) { return m.team === t; }).forEach(function (m) {
      const c = (m === S.human ? 'me' : t ? 'r' : 'b') + (m.dead ? ' dd' : ''), im = pimg(m.M.dex, true); if (m.dead) im.className = 'dd'; b.appendChild(im);
      b.appendChild(el('b', c, m.M.name + ' · Lv ' + m.lvl)); b.appendChild(el('span', c, m.kos + ' / ' + m.deaths + ' / ' + m.assists));
      b.appendChild(el('span', c, m.dead ? Math.ceil(m.respawn / 60) + ' s' : String(m.energy))); b.appendChild(el('span', c, String(m.scored))); b.appendChild(el('span', c, (m.dealt / 1000).toFixed(1) + 'k'));
    });
  });
}
function drawFeed() {
  const f = $('feed'), items = S.feed.filter(function (x) { return S.t - x.t < 420; }).slice(-4), key = items.map(function (x) { return x.t; }).join(',');
  if (hc.feed === key) return; hc.feed = key; f.textContent = '';
  items.forEach(function (x) { const d = el('div'); const a = el('span', x.at === 0 ? 'b' : x.at === 1 ? 'r' : 'n', x.a); const b = el('span', x.bt === 0 ? 'b' : x.bt === 1 ? 'r' : 'n', x.b); d.appendChild(a); d.appendChild(document.createTextNode(x.st ? ' destroyed ' : ' defeated ')); d.appendChild(b); f.appendChild(d); });
}
function showOver() {
  const H = S.human, w = S.over.win, win = w === 0, draw = w === -1;
  $('dead').classList.add('hid'); $('battle').classList.remove('ko'); $('board').classList.add('hid'); wasDead = false;
  $('ot').textContent = draw ? 'Draw' : win ? 'Victory!' : 'Defeat'; $('ot').style.color = draw ? '#fff' : win ? '#ffd23f' : '#ff8a8a';
  if (!st.rec) st.rec = { w: 0, l: 0, d: 0 }; if (draw) st.rec.d = (st.rec.d || 0) + 1; else if (win) st.rec.w = (st.rec.w || 0) + 1; else st.rec.l = (st.rec.l || 0) + 1; save();
  const oi = $('oi'); oi.textContent = '';
  oi.appendChild(el('div', '', S.over.why === 'ff' ? 'You forfeited. It counts as a loss.' : S.over.why === 'core' ? (win ? 'You destroyed the red core.' : 'Your core was destroyed.') : 'Time up. Points: blue ' + S.score[0] + ', red ' + S.score[1] + '.'));
  const g = el('div', 'stats'); ['Pokémon', '', 'KO / out / assist', 'Scored'].forEach(function (h) { g.appendChild(el('span', 'h', h)); });
  S.mons.slice().sort(function (a, b) { return a.team - b.team; }).forEach(function (m) { const c = m === H ? 'me' : m.team ? 'r' : 'b'; g.appendChild(el('span', c, m.M.name)); g.appendChild(el('span', '', 'Lv ' + m.lvl)); g.appendChild(el('span', '', m.kos + ' / ' + m.deaths + ' / ' + m.assists)); g.appendChild(el('span', '', m.scored)); });
  oi.appendChild(g);
  setTimeout(function () { if (S && S.over) $('over').classList.remove('hid'); }, S.over.why === 'ff' ? 200 : 1300);
}

buildMenu(); bindInput();
