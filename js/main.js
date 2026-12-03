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
  $('rand').onclick = function () { const L = LINES[(Math.random() * LINES.length) | 0]; st.pick = { base: L.m.dex, path: (Math.random() * L.paths.length) | 0 }; save(); drawPick(); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  $('go').onclick = function () { startMatch(false); };
  $('gear').onclick = function () { openSheet('settings'); };
  ['detail', 'settings', 'credits', 'how'].forEach(function (id) { const s = $(id); s.addEventListener('click', function (e) { if (e.target === s) closeSheet(id); }); });
  $('setx').onclick = function () { closeSheet('settings'); }; $('howb').onclick = function () { closeSheet('settings'); openSheet('how'); }; $('credb').onclick = function () { closeSheet('settings'); openSheet('credits'); };
  $('howx').onclick = function () { closeSheet('how'); }; $('credx').onclick = function () { closeSheet('credits'); };
  const sr = $('setrow'), mk = function (key, on, off) { const b = el('button', 'pill'); b.type = 'button'; const draw = function () { b.textContent = st[key] ? on : off; b.classList.toggle('on', !!st[key]); }; b.onclick = function () { st[key] = !st[key]; save(); draw(); if (key === 'snd') audio(); }; draw(); sr.appendChild(b); };
  mk('snd', 'Sound on', 'Sound off'); mk('shake', 'Screen shake on', 'Screen shake off'); mk('left', 'Left-handed controls', 'Right-handed controls');
  filter(); drawPick();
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
function openSheet(id) { const s = $(id); s.classList.remove('hid'); void s.offsetWidth; s.classList.add('open'); }
function closeSheet(id) { const s = $(id); s.classList.remove('open'); setTimeout(function () { if (!s.classList.contains('open')) s.classList.add('hid'); }, 260); }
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
  const acts = el('div', 'acts'), go = el('button', 'btn primary', 'Choose ' + L.m.name); go.type = 'button';
  go.onclick = function () { st.pick = { base: L.m.dex, path: pi }; save(); drawPick(); closeSheet('detail'); };
  acts.appendChild(go); box.appendChild(acts);
  if (!wasOpen) openSheet('detail');
}

// ----- the match -----
const cv = $('cv'), ctx = cv.getContext('2d'), mini = $('mini'), mg = mini.getContext('2d');
let S = null, vw = 0, vh = 0, dpr = 1, zoom = 1, camX = 0, camY = 0, bg = null, paused = false, raf = 0, last = 0, acc = 0, trauma = 0, mouseAim = null, useMouse = false, texts = [], lastTeams = null, wasDead = false;
const held = { up: 0, dn: 0, lf: 0, rt: 0, sx: 0, sy: 0, basic: false, basicT: 0, cast: -1, castT: 0, recT: 0, pick: null };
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
  preload();
  $('menu').classList.add('hid'); $('bar').classList.add('hid'); $('battle').classList.remove('hid'); $('over').classList.add('hid'); $('paused').classList.add('hid'); $('dead').classList.add('hid');
  $('battle').classList.toggle('lefty', !!st.left);
  resize(); bakeMap(); buildHud();
  camX = S.human.x; camY = S.human.y; trauma = 0; parts = []; vfx = []; texts = []; wasDead = false;
  Object.assign(held, { up: 0, dn: 0, lf: 0, rt: 0, sx: 0, sy: 0, basic: false, basicT: 0, cast: -1, castT: 0, recT: 0, pick: null });
  paused = !st.seen; $('coach').classList.toggle('hid', st.seen);
  if (vh > vw * 1.15) toast('Turn your phone sideways for a wider view', 200);
  last = performance.now(); acc = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
}
// The player's sprites come first, then everyone else on the field, then evolutions; sounds for the player's own moves.
function preload() {
  const H = S.human;
  scGet(H.M.dex, true); S.mons.forEach(function (m) { scGet(m.M.dex, true); });
  MINION.forEach(function (p) { p.forEach(function (d) { scGet(d); }); }); CAMPS.forEach(function (c) { scGet(c.dex); });
  S.mons.forEach(function (m) { m.path.forEach(function (e) { scGet(e[0]); }); });
  if (AC) { S.mons.forEach(function (m) { cryLoad(m.M.dex); }); H.path.forEach(function (e) { cryLoad(e[0]); }); msndWant([H.kit.a, H.kit.b].concat(H.kit.opts[0], H.kit.opts[1]).map(function (i) { return MOVES[i].n; }).concat([H.ultMv.n])); }
  pset($('mep'), H.M.dex); $('mep').dataset.dex = H.M.dex;
}
function endMatch() { cancelAnimationFrame(raf); S = null; $('battle').classList.add('hid'); $('menu').classList.remove('hid'); $('bar').classList.remove('hid'); drawPick(); }
function resize() {
  dpr = Math.min(2, window.devicePixelRatio || 1); vw = cv.clientWidth; vh = cv.clientHeight; cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr);
  zoom = clamp(Math.min(vw / 780, vh / 470), 0.5, 1.6);
  mini.width = Math.round(mini.clientWidth * dpr); mini.height = Math.round(mini.clientHeight * dpr);
}

// ----- the map, painted once at half size: one pixel there is two world units, the tiles' own pixel size -----
// Tiles: Kenney's Roguelike RPG Pack (kenney.nl), CC0 — 16×16 tiles with a 1-pixel gap between them.
// If the sheet has not loaded, the map is painted by hand instead and swapped for tiles once it arrives.
const TILES = new Image(); TILES.ok = false;
TILES.onload = function () { TILES.ok = true; if (bg && bg.proc) { bg = null; if (S) bakeMap(); } };
TILES.src = 'img/kenney-roguelike.png';
function tile(g, col, row, x, y) { g.drawImage(TILES, col * 17, row * 17, 16, 16, Math.round(x), Math.round(y), 16, 16); }
function pdisc(g, cx, cy, r) { g.beginPath(); for (let y = -r; y <= r; y++) { const h = Math.floor(Math.sqrt(r * r - y * y)); g.rect(cx - h, cy + y, h * 2 + 1, 1); } g.fill(); } // a disc with pixel edges
function bakeMap() { if (!bg) bg = TILES.ok ? bakeTiles() : bakeProc(); }
function bakeTiles() {
  const BW = MAP.W / 2, BH = MAP.H / 2, LY = MAP.LY / 2, RX = MAP.RX / 2, c = document.createElement('canvas'); c.width = BW; c.height = BH;
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  let sd = 5; const R = function () { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }, ri = function (n) { return (R() * n) | 0; };
  const T = function (col, row, x, y) { tile(g, col, row, x, y); };
  // a patch built from a 3×3 block of tiles (corners, edges, middle), w×h tiles, (c0, r0) its top-left tile
  const patch = function (c0, r0, x, y, w, h) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) T(c0 + (i === 0 ? 0 : i === w - 1 ? 2 : 1), r0 + (j === 0 ? 0 : j === h - 1 ? 2 : 1), x + i * 16, y + j * 16); };
  const camps = CAMPS.reduce(function (a, cp) { a.push([cp.x / 2, cp.y / 2]); if (cp.sz !== 'boss') a.push([BW - cp.x / 2, cp.y / 2]); return a; }, []);
  const nearCamp = function (x, y, d) { return camps.some(function (p) { return Math.abs(p[0] - x) < d && Math.abs(p[1] - y) < d * 0.8; }); };
  // grass everywhere; the jungle above and below the lane a shade darker, with a dithered edge
  for (let y = 0; y < BH; y += 16) for (let x = 0; x < BW; x += 16) T(5, ri(2), x, y);
  g.fillStyle = 'rgba(16,64,28,.2)';
  for (let x = 0; x < BW; x++) { const w = Math.round(Math.sin(x / 23) * 3 + Math.sin(x / 7.3) * 1.5), a = LY - 94 + w, b = LY + 94 - w; g.fillRect(x, 0, 1, a); g.fillRect(x, b, 1, BH - b); g.fillRect(x, a + (x % 2 ? 1 : 3), 1, 1); g.fillRect(x, b - (x % 2 ? 2 : 4), 1, 1); }
  for (let i = 0; i < 320; i++) { const x = ri(BW), y = ri(BH); if (Math.abs(y - LY) < 90 || Math.abs(x - RX) < 52 || nearCamp(x, y, 46)) continue; const k = R(); if (k < 0.45) T(22, 10 + ri(2), x - 8, y - 12); else if (k < 0.8) T(28 + ri(4), 9, x - 8, y - 12); else T(44, 23 + ri(2), x - 8, y - 12); }
  // the lane: a dirt road ten tiles wide that runs off both ends of the map
  const ly0 = LY - 80; patch(7, 9, -16, ly0, Math.ceil(BW / 16) + 2, 10);
  for (let i = 0; i < 24; i++) { const x = ri(BW), y = R() < 0.5 ? ly0 + 10 + ri(14) : ly0 + 136 + ri(14); if (Math.abs(x - RX) > 60) T(55, 19, x - 8, y - 12); }
  // the river: five tiles of water between grassy banks, with a few rocks, and a plank bridge where the lane crosses
  const rx0 = RX - 40;
  for (let y = 0; y < BH; y += 16) { T(2, 1, rx0, y); T(3, 1, rx0 + 16, y); T(3, 1, rx0 + 32, y); T(3, 1, rx0 + 48, y); T(4, 1, rx0 + 64, y); }
  [[1, 36], [3, 140], [2, 404], [1, 470]].forEach(function (q) { T(54 + ri(3), 23 + ri(2), rx0 + q[0] * 16, q[1]); });
  for (let y = ly0 + 8; y < ly0 + 152; y += 16) for (let x = rx0 - 8; x < rx0 + 88; x += 16) T(8, 2, x, y);
  for (let x = rx0 - 8; x < rx0 + 88; x += 16) { T(47, 23, x, ly0 - 4); T(47, 23, x, ly0 + 146); }
  // camps: trampled dirt; the boss stands on a stone platform in the river
  CAMPS.forEach(function (cp) { [cp.x, MAP.W - cp.x].forEach(function (wx, k) { if (k && cp.sz === 'boss') return; const x = wx / 2, y = cp.y / 2, boss = cp.sz === 'boss', w = boss ? 7 : cp.sz === 'big' ? 6 : 5, h = boss ? 5 : 4;
    if (boss) patch(7, 15, x - w * 8, y - h * 8, w, h); else patch(7, 9, x - w * 8, y - h * 8, w, h);
    for (let i = 0; i < 4; i++) { const a = R() * 6.28; T(54 + ri(3), 19 + ri(4), x + Math.cos(a) * w * 9 - 8, y + Math.sin(a) * h * 9 - 8); } }); });
  // bases: a cobbled plaza tinted in the team's colour, a ring round it and a spawn pad in the middle
  [0, 1].forEach(function (t) {
    const cx = Math.round(SPAWN[t].x / 2), cy = Math.round(SPAWN[t].y / 2), r = Math.round(MAP.baseR / 2), dk = t ? '#6a2030' : '#1e3c74', p = document.createElement('canvas'), pg = p.getContext('2d');
    p.width = p.height = r * 2 + 1;
    for (let y = 0; y < p.height; y += 16) for (let x = 0; x < p.width; x += 16) tile(pg, (x + y) % 32 ? 9 : 7, 0, x, y);
    pg.fillStyle = t ? 'rgba(255,90,90,.2)' : 'rgba(74,168,255,.2)'; pg.fillRect(0, 0, p.width, p.height);
    pg.globalCompositeOperation = 'destination-in'; pg.fillStyle = '#000'; pdisc(pg, r, r, r - 4);
    g.fillStyle = dk; pdisc(g, cx, cy, r + 1); g.fillStyle = TEAMC[t]; pdisc(g, cx, cy, r - 2); g.drawImage(p, cx - r, cy - r);
    g.fillStyle = dk; pdisc(g, cx, cy, 16); g.fillStyle = TEAMC[t]; pdisc(g, cx, cy, 14); g.fillStyle = 'rgba(255,255,255,.35)'; pdisc(g, cx, cy, 7);
  });
  // stone pads under every tower and core
  STRUCTS.forEach(function (d) { [d.x, MAP.W - d.x].forEach(function (wx) { const n = d.k === 'core' ? 5 : 4; patch(7, 15, wx / 2 - n * 8, LY - n * 8, n, n); }); });
  // trees and bushes, drawn back to front: forest along the top and bottom edges, thickets in the jungle
  const props = [], TREES = [13, 13, 13, 15, 16, 16, 18], BUSH = [[19, 9], [19, 9], [21, 9], [25, 9], [23, 9], [24, 9], [25, 11]];
  const tree = function (x, y) { if (Math.abs(x - RX) < 50) return; const col = TREES[ri(TREES.length)]; props.push([y, function () { T(col, 10, x - 8, y - 32); T(col, 11, x - 8, y - 16); }]); };
  const bush = function (x, y) { const b = BUSH[ri(BUSH.length)]; props.push([y, function () { T(b[0], b[1], x - 8, y - 15); }]); };
  for (let x = -6; x < BW + 8; x += 8 + ri(6)) { tree(x, 14 + ri(8)); tree(x + 4, 30 + ri(8)); if (R() < 0.5) tree(x + 2, 44 + ri(6)); tree(x, BH + 12 - ri(6)); tree(x + 4, BH - 4 - ri(6)); if (R() < 0.5) tree(x + 2, BH - 18 - ri(6)); }
  for (let k = 0; k < 26; k++) { const top = k % 2 === 0, x = 130 + ri(BW - 260), y = top ? 62 + ri(80) : BH - 62 - ri(80); if (Math.abs(x - RX) < 70 || nearCamp(x, y, 70)) continue; const n = 3 + ri(4); for (let i = 0; i < n; i++) tree(x + ri(36) - 18, y + ri(24) - 12); if (R() < 0.7) bush(x + ri(40) - 20, y + 16); }
  for (let i = 0; i < 90; i++) { const top = R() < 0.5, x = 40 + ri(BW - 80), y = top ? LY - 96 - ri(110) : LY + 96 + ri(110); if (Math.abs(x - RX) < 50 || nearCamp(x, y, 56) || Math.abs(x - SPAWN[0].x / 2) < 100 || Math.abs(x - SPAWN[1].x / 2) < 100) continue; bush(x, y); }
  props.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (p) { p[1](); });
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
  const inp = { mx: mx, my: my, basic: held.basic || held.basicT > 0, cast: held.castT > 0 ? held.cast : -1, aim: null, recall: held.recT > 0, pick: held.pick, target: 0 };
  if (held.basicT > 0) held.basicT--; if (held.recT > 0) held.recT--;
  if (held.castT > 0) { held.castT--; if (H.cast || H.dash || H.beam || H.air || H.flurry) held.castT = 0; }
  held.pick = null;
  if (useMouse && mouseAim && inp.cast >= 0) { const wx = (mouseAim.x - vw / 2) / zoom + camX, wy = (mouseAim.y - vh / 2) / zoom + camY, dx = wx - H.x, dy = wy - (H.y - 14), d = Math.hypot(dx, dy); if (d > 6) inp.aim = { x: dx / d, y: dy / d }; }
  return inp;
}
function press(s) { held.cast = s; held.castT = 24; }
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
    if (!S || e.target.tagName === 'INPUT') return; const k = e.key.toLowerCase();
    if (k === 'w' || k === 'arrowup') held.up = 1; else if (k === 's' || k === 'arrowdown') held.dn = 1; else if (k === 'a' || k === 'arrowleft') held.lf = 1; else if (k === 'd' || k === 'arrowright') held.rt = 1;
    else if (k in KM) { if (!e.repeat && !paused) press(KM[k]); } else if (k === ' ' || k === 'f') held.basic = true; else if (k === 'b') held.recT = 8; else if (k === 'p' || k === 'escape') togglePause(); else return;
    e.preventDefault();
  });
  window.addEventListener('keyup', function (e) { const k = e.key.toLowerCase(); if (k === 'w' || k === 'arrowup') held.up = 0; else if (k === 's' || k === 'arrowdown') held.dn = 0; else if (k === 'a' || k === 'arrowleft') held.lf = 0; else if (k === 'd' || k === 'arrowright') held.rt = 0; else if (k === ' ' || k === 'f') held.basic = false; });
  cv.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') { useMouse = true; mouseAim = { x: e.clientX, y: e.clientY }; } });
  cv.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse') { e.preventDefault(); audio(); useMouse = true; mouseAim = { x: e.clientX, y: e.clientY }; if (e.button === 2) press(0); else held.basic = true; } });
  window.addEventListener('pointerup', function (e) { if (e.pointerType === 'mouse' && e.button === 0) held.basic = false; });
  cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  window.addEventListener('resize', function () { if (S) resize(); });
  $('pz').addEventListener('pointerdown', function (e) { e.preventDefault(); togglePause(); });
  window.addEventListener('blur', function () { held.up = held.dn = held.lf = held.rt = 0; held.basic = false; held.sx = held.sy = 0; });
  $('resume').addEventListener('click', togglePause); $('quit').addEventListener('click', endMatch);
  $('again').addEventListener('click', function () { startMatch(true); }); $('back').addEventListener('click', endMatch);
  document.addEventListener('visibilitychange', function () { if (document.hidden && S && !S.over && !paused) togglePause(); });
  $('coach').addEventListener('pointerdown', function (e) { e.preventDefault(); audio(); $('coach').classList.add('hid'); st.seen = true; save(); paused = false; last = performance.now(); });
}
function togglePause() { if (!S || S.over || !$('coach').classList.contains('hid')) return; held.up = held.dn = held.lf = held.rt = 0; held.basic = false; paused = !paused; $('paused').classList.toggle('hid', !paused); last = performance.now(); }
function frame(now) {
  raf = requestAnimationFrame(frame); if (!S) return;
  let dt = now - last; last = now; if (dt > 100) dt = 100;
  if (!paused && !S.over) { acc += dt; let n = 0; while (acc >= 1000 / 60 && n < 4) { acc -= 1000 / 60; n++; step(S, { human: playerInput() }); if (S.over) { showOver(); break; } } if (n === 4) acc = 0; }
  if (!paused) trauma = Math.max(0, trauma - dt / 1000 * 1.2);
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
      case 'impact': if (vis) impactFx({ x: e.x, y: e.y, ty: e.ty < 0 ? 0 : e.ty, vx: e.vx, vy: e.vy, big: e.big, quiet: e.small || !seen(e.x, e.y, 0) }); break;
      case 'nova': if (vis) { novaFx(e); if (e.ult) trauma = Math.min(1, trauma + 0.35); } break;
      case 'spray': if (vis) sprayFx(e); break;
      case 'swing': if (vis) swingFx(e); break;
      case 'rally': if (vis) rallyFx(e); break;
      case 'txt': if (vis && texts.length < 70) texts.push({ x: e.x, y: e.y, s: e.s, c: e.c, big: e.big, life: 45 }); break;
      case 'die': if (vis) { emit('dust', e.x, e.y, 2, e.big ? 14 : 6, { spd: 1.6, up: 0.4, life: 20, s: 5 }); emit('spark', e.x, e.y, 14, 5, { spd: 3, up: 2, life: 12 }); } break;
      case 'lvl': if (e.id === H.id) { sfx('lvl'); toast('Level ' + e.lvl + (UNLOCK[e.lvl] === 'b' ? ': move 2 learned' : UNLOCK[e.lvl] === 'ult' ? ': ultimate unlocked' : '')); } break;
      case 'evo': { const u = unitById(e.id); if (u && seen(u.x, u.y)) { evoFx(u.x, u.y); cry(e.to, 1, 0.45); } scGet(e.to, true); if (e.id === H.id) { sfx('evo'); banner(BYDEX[e.from].name + ' evolved into ' + BYDEX[e.to].name + '!', '#ffffff'); pset($('mep'), e.to); $('mep').dataset.dex = e.to; } break; }
      case 'upg': if (e.id === H.id) toast('New move: ' + e.n); break;
      case 'ultgo': { const u = unitById(e.id); if (u && seen(u.x, u.y)) { cry(u.M.dex, 1, 0.5); trauma = Math.min(1, trauma + 0.2); } break; }
      case 'ko': if (seen(e.x, e.y)) { sfx('ko'); emit('spark', e.x, e.y, 14, 16, { spd: 4, up: 3, life: 18 }); } if (e.id === H.id) trauma = Math.min(1, trauma + 0.5); break;
      case 'score': if (seen(e.x, e.y)) { scoreFx(e.x, e.y, e.team); sfx('score'); } if (e.id === H.id) banner('Scored ' + e.pts + '!', '#8fe3ff'); break;
      case 'struct': if (seen(e.x, e.y)) { novaFx({ x: e.x, y: e.y, r: e.k === 'core' ? 260 : 190, ty: e.team ? 9 : 10, ult: true }); trauma = 1; } sfx('fall'); break;
      case 'banner': banner(e.s, e.c); break;
      case 'recalled': if (e.id === H.id) { camX = H.x; camY = H.y; } break;
    }
  }
  S.ev.length = 0;
}
let banT = 0;
function banner(s, c) { const b = $('banner'); b.textContent = s; b.style.color = c || '#fff'; b.classList.remove('hid', 'go'); void b.offsetWidth; b.classList.add('go'); clearTimeout(banT); banT = setTimeout(function () { b.classList.add('hid'); }, 2900); }
let toastT = 0;
function toast(s, ticks) { const b = $('toast'); b.textContent = s; b.classList.remove('hid'); clearTimeout(toastT); toastT = setTimeout(function () { b.classList.add('hid'); }, (ticks || 110) * 16); }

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
    const hz = u.M.lo === 'f' ? 6 + Math.sin(t * 0.12 + u.id) * 2 : u.M.lo === 'h' ? 4 + Math.sin(t * 0.07 + u.id) * 2.5 : 0;
    ctx.save(); if (u.dead) ctx.globalAlpha = 0.4; if (u.recall) ctx.globalAlpha = 0.75 + 0.25 * Math.sin(t * 0.3);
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
  if (u.beam) { const B = u.beam; drawBeam(x + B.ax * 16, y - 12 + B.ay * 16, x + B.ax * B.len, y - 12 + B.ay * B.len, B.w, B.mv.t, t); }
  // goal attempt and recall: rings filling around the feet
  if (u.scoring) { const need = 30 + 2 * u.energy, k = Math.min(1, u.scoring.t / need); ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(x, y - 18, 30, 0, 6.2832); ctx.stroke(); ctx.strokeStyle = '#8fe3ff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y - 18, 30, -1.5708, -1.5708 + 6.2832 * k); ctx.stroke(); }
  if (u.recall) { const k = u.recall.t / 180; ctx.strokeStyle = TEAMC[u.team]; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 26, -1.5708, -1.5708 + 6.2832 * k); ctx.stroke(); if (!paused && t % 3 === 0) emit('magic', x, y, 4, 1, { spd: 0.4, up: 2, life: 22, s: 4, jx: 30, ty: u.team ? 9 : 10 }); }
}
// A crystal in the tiles' pixel style, one per team and size (and a white one for the hit flash).
const CRYS = {};
function crystal(team, core, white) {
  const key = team + (core ? 'c' : 't') + (white ? 'w' : ''); if (CRYS[key]) return CRYS[key];
  const w = core ? 17 : 11, h = core ? 27 : 19, W = w + 2, HH = h + 2, cx = (W - 1) / 2, mid = Math.round(h * 0.4) + 1, c = document.createElement('canvas'); c.width = W; c.height = HH;
  const g = c.getContext('2d'), im = g.createImageData(W, HH), d = im.data, n = parseInt(TEAMC[team].slice(1), 16);
  const base = white ? [255, 255, 255] : [n >> 16, (n >> 8) & 255, n & 255], lt = base.map(function (v) { return Math.round(v + (255 - v) * 0.55); }), dk = white ? [214, 226, 240] : base.map(function (v) { return Math.round(v * 0.6); }), ol = white ? [190, 204, 228] : base.map(function (v) { return Math.round(v * 0.28); });
  const set = function (x, y, col) { const i = (y * W + x) * 4; d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255; }, on = function (x, y) { return x >= 0 && y >= 0 && x < W && y < HH && d[(y * W + x) * 4 + 3] === 255; };
  for (let y = 1; y <= h; y++) { const k = y <= mid ? y / mid : (h + 1 - y) / (h + 1 - mid), hw = Math.round(k * (w - 1) / 2); for (let x = cx - hw; x <= cx + hw; x++) set(x, y, y <= mid ? (x <= cx ? lt : base) : (x < cx ? base : dk)); }
  for (let y = 3; y < mid; y++) if (on(cx - 2, y)) set(cx - 2, y, [255, 255, 255]);
  const edge = []; for (let y = 0; y < HH; y++) for (let x = 0; x < W; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) edge.push(x, y);
  for (let i = 0; i < edge.length; i += 2) set(edge[i], edge[i + 1], ol);
  g.putImageData(im, 0, 0); return (CRYS[key] = c);
}
function drawStruct(s, t) {
  const x = s.x, y = s.y, core = s.k === 'core', col = TEAMC[s.team], rgb = TEAMRGB[s.team], H = S.human;
  if (s.dead) { if (TILES.ok) { const px = Math.round(x / 2) * 2, py = Math.round(y / 2) * 2; ctx.drawImage(TILES, 20 * 17, 18 * 17, 16, 16, px - 30, py - 30, 32, 32); ctx.drawImage(TILES, 21 * 17, 18 * 17, 16, 16, px - 2, py - 26, 32, 32); ctx.drawImage(TILES, 55 * 17, 21 * 17, 16, 16, px - 16, py - 16, 32, 32); if (core) ctx.drawImage(TILES, 54 * 17, 21 * 17, 16, 16, px + 18, py - 20, 32, 32); return; } for (let i = 0; i < 7; i++) { ctx.fillStyle = i % 2 ? '#5c6068' : '#7a8088'; ctx.beginPath(); ctx.arc(x + Math.cos(i * 2.4) * 18, y - 6 + Math.sin(i * 2.4) * 8, 9 + (i % 3) * 3, 0, 6.2832); ctx.fill(); } return; }
  const prot = !exposed(S, s);
  // the goal ring: brighter when it is the one you can score at
  const mine = s.team !== H.team && !prot; ctx.globalAlpha = mine ? 0.13 + (H.energy > 0 ? 0.08 * (1 + Math.sin(t * 0.12)) : 0) : 0.06; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, MAP.zoneR, 0, 6.2832); ctx.fill(); ctx.globalAlpha = 1;
  if (!prot) ring(x, y, MAP.zoneR, col, 3, [12, 8], 0.75);
  if (s.team !== H.team && !H.dead && dist(H, s) < towerRange(s) + 160) ring(x, y, towerRange(s), s.tgt === H.id ? '#ff3030' : 'rgba(255,90,90,.7)', s.tgt === H.id ? 3 : 2, [4, 8]);
  ctx.globalAlpha = 0.3; ctx.fillStyle = '#000'; ctx.beginPath(); if (TILES.ok) ctx.ellipse(x, y - 2, core ? 54 : 22, core ? 12 : 8, 0, 0, 6.2832); else ctx.ellipse(x, y + 4, s.r + 8, (s.r + 8) * 0.45, 0, 0, 6.2832); ctx.fill(); ctx.globalAlpha = 1;
  const f = s.flash > 0;
  if (TILES.ok) { // Kenney's stone pillar (a three-block plinth for the core) with a pixel crystal floating above
    const px = Math.round(x / 2) * 2, py = Math.round(y / 2) * 2, bob = Math.round(Math.sin(t * 0.05 + x) * 2) * 2; let top;
    if (core) { [20, 21, 23].forEach(function (cl, i) { ctx.drawImage(TILES, cl * 17, 17 * 17, 16, 16, px - 48 + i * 32, py - 32, 32, 32); ctx.drawImage(TILES, cl * 17, 16 * 17, 16, 16, px - 48 + i * 32, py - 64, 32, 32); }); ctx.fillStyle = col; ctx.fillRect(px - 40, py - 40, 80, 4); top = py - 64; }
    else { ctx.drawImage(TILES, 20 * 17, 20 * 17, 16, 16, px - 16, py - 32, 32, 32); ctx.drawImage(TILES, 20 * 17, 19 * 17, 16, 16, px - 16, py - 64, 32, 32); ctx.save(); ctx.translate(px - 16, py - 64); ctx.scale(1, -1); ctx.drawImage(TILES, 20 * 17, 20 * 17, 16, 16, 0, 0, 32, 32); ctx.restore(); ctx.fillStyle = col; ctx.fillRect(px - 10, py - 52, 20, 4); top = py - 96; }
    const cr = crystal(s.team, core, f), cw = cr.width * 2, ch = cr.height * 2, cy = top - 6 - ch / 2 + bob;
    light(px, cy, core ? 150 : 100, rgb, prot ? 0.2 : 0.4);
    ctx.drawImage(cr, px - cw / 2, cy - ch / 2, cw, ch);
    if (prot) { ctx.globalAlpha = 0.18; ctx.fillStyle = '#e8f4ff'; ctx.beginPath(); ctx.arc(px, cy, ch / 2 + 10, 0, 6.2832); ctx.fill(); ctx.globalAlpha = 0.7; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.globalAlpha = 1; }
    s.top = cy - ch / 2 - 8; return;
  }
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
function drawBars(list) {
  const H = S.human;
  ctx.textAlign = 'center';
  for (let i = 0; i < list.length; i++) {
    const u = list[i]; if (u.dead || u.top === undefined || (u.air && u.air.k === 'burrow')) continue;
    const isS = u.k === 'tow' || u.k === 'core', w = isS ? (u.k === 'core' ? 96 : 76) : u.k === 'mon' ? 50 : u.k === 'wild' ? (u.boss ? 84 : 44) : u.big ? 32 : 24, h = isS ? 7 : u.k === 'mon' ? 6 : 4, x = u.x - w / 2, y = u.top - h, f = clamp(u.hp / u.mhp, 0, 1);
    const col = u.k === 'wild' ? '#ffc83f' : u === H ? '#5ae06a' : TEAMC[u.team];
    ctx.fillStyle = 'rgba(10,14,30,.8)'; ctx.fillRect(x - 1, y - 1, w + 2, h + 2); ctx.fillStyle = col; ctx.fillRect(x, y, w * f, h);
    if (u.shield > 0) { ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(x + w * f, y, Math.min(w * (1 - f), w * u.shield / u.mhp), h); }
    if (u.k === 'mon') {
      for (let k = 1; k < 8; k++) { const tx = x + w * k / 8; ctx.fillStyle = 'rgba(10,14,30,.55)'; ctx.fillRect(tx, y, 1, h); }
      ctx.fillStyle = '#16203a'; ctx.fillRect(x - 15, y - 3, 14, 12); ctx.fillStyle = '#fff'; ctx.font = '800 9px system-ui,sans-serif'; ctx.fillText(u.lvl, x - 8, y + 6);
      if (u.energy > 0) { ctx.font = '800 10px system-ui,sans-serif'; ctx.fillStyle = '#8fe3ff'; ctx.strokeStyle = '#16203a'; ctx.lineWidth = 3; const s = '◆' + u.energy; ctx.strokeText(s, u.x, y - 4); ctx.fillText(s, u.x, y - 4); }
      if (u.st) { const s = STAT[u.st.k]; ctx.fillStyle = s.c; ctx.fillRect(x + w + 2, y - 3, 24, 11); ctx.fillStyle = '#16203a'; ctx.font = '800 8px system-ui,sans-serif'; ctx.fillText(s.n, x + w + 14, y + 5); }
    }
  }
}
function drawProj(p, t) {
  if (p.mv) { if (p.hex && !p.c) p.c = TCOL[p.mv.t]; drawShot(p, t); return; }
  const col = p.tower ? (p.team ? '#ff6a4a' : '#5ab8ff') : TCOL[p.ty || 0], r = p.tower ? 8 : p.r;
  light(p.x, p.y + 12, r * 5, p.tower ? TEAMRGB[p.team] : TRGB[p.ty || 0], p.tower ? 0.4 : 0.18);
  gA.fillStyle = col; disc(gA, p.x, p.y, r); gL.fillStyle = '#ffffff'; disc(gL, p.x, p.y, r * 0.5);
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
  fxFrame(); if (!paused) tickParts();
  drawLights();
  const list = [];
  for (let i = 0; i < S.units.length; i++) { const u = S.units[i]; if ((u.dead && u.k !== 'tow' && u.k !== 'core') || !seen(u.x, u.y, 200)) continue; list.push(u); }
  list.sort(function (a, b) { return a.y - b.y; });
  for (let i = 0; i < list.length; i++) { const u = list[i]; if (u.k === 'tow' || u.k === 'core') drawStruct(u, t); else drawUnit(u, t); }
  for (let i = 0; i < S.zones.length; i++) drawZone(S.zones[i]);
  for (let i = 0; i < S.proj.length; i++) { const p = S.proj[i]; if (seen(p.x, p.y, 60)) drawProj(p, t); }
  drawVfx(); drawParts();
  fxBlit(fxA); fxBlit(fxL, 'lighter', 0.45 + 0.55 * BRT);
  drawBars(list);
  ctx.textAlign = 'center';
  for (let i = texts.length - 1; i >= 0; i--) { const f = texts[i], k = f.life / 45, yy = f.y - (1 - k) * 24; ctx.globalAlpha = Math.min(1, k * 2.5); ctx.font = '800 ' + (f.big ? 17 : 12) + 'px system-ui,sans-serif'; ctx.lineWidth = 3.5; ctx.strokeStyle = '#16203a'; ctx.strokeText(f.s, f.x, yy); ctx.fillStyle = f.c; ctx.fillText(f.s, f.x, yy); if (!paused && --f.life <= 0) texts.splice(i, 1); }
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
  Object.keys(hc).forEach(function (k) { delete hc[k]; }); $('upg').classList.add('hid'); $('feed').textContent = ''; $('banner').classList.add('hid');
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
  const sk = H.st ? H.st.k : 0; if (hc.st !== sk) { hc.st = sk; const s = $('mes'); s.textContent = sk ? STAT[sk].n : ''; s.style.background = sk ? STAT[sk].c : ''; }
  for (let s = 0; s < 3; s++) moveBtn(s);
  const rf = H.recall ? Math.round(H.recall.t / 180 * 100) : 0; if (hc.rf !== rf) { hc.rf = rf; $('recf').style.width = rf + '%'; }
  // the upgrade picker
  const ps = H.pend.length && !H.dead ? H.pend[0] : -1;
  if (hc.pend !== ps) { hc.pend = ps; const u = $('upg'); u.textContent = ''; u.classList.toggle('hid', ps < 0);
    if (ps >= 0) { u.appendChild(el('b', '', 'Level ' + (ps ? 7 : 5) + ': choose a new move ' + (ps + 1)));
      H.kit.opts[ps].forEach(function (i, o) { const m = MOVES[i], b = el('button'); b.type = 'button'; b.style.setProperty('--c', TCOL[m.t]); b.appendChild(el('b', '', m.n)); b.appendChild(el('span', '', TY[m.t] + ' · ' + KLABEL[m.k] + (m.p ? ' · ' + m.p : ''))); b.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); held.pick = [ps, o]; }); u.appendChild(b); }); } }
  // knocked out
  if (H.dead !== wasDead) { wasDead = H.dead; $('dead').classList.toggle('hid', !H.dead); }
  if (H.dead) setTxt('deadt', 'Back in ' + Math.ceil(H.respawn / 60));
  if (S.t % 15 === 0) drawFeed();
}
function drawFeed() {
  const f = $('feed'), items = S.feed.filter(function (x) { return S.t - x.t < 420; }).slice(-4), key = items.map(function (x) { return x.t; }).join(',');
  if (hc.feed === key) return; hc.feed = key; f.textContent = '';
  items.forEach(function (x) { const d = el('div'); const a = el('span', x.at === 0 ? 'b' : x.at === 1 ? 'r' : 'n', x.a); const b = el('span', x.bt === 0 ? 'b' : x.bt === 1 ? 'r' : 'n', x.b); d.appendChild(a); d.appendChild(document.createTextNode(x.st ? ' destroyed ' : ' defeated ')); d.appendChild(b); f.appendChild(d); });
}
function showOver() {
  const H = S.human, w = S.over.win, win = w === 0, draw = w === -1;
  $('ot').textContent = draw ? 'Draw' : win ? 'Victory!' : 'Defeat'; $('ot').style.color = draw ? '#fff' : win ? '#ffd23f' : '#ff8a8a';
  if (!st.rec) st.rec = { w: 0, l: 0, d: 0 }; if (draw) st.rec.d = (st.rec.d || 0) + 1; else if (win) st.rec.w = (st.rec.w || 0) + 1; else st.rec.l = (st.rec.l || 0) + 1; save();
  const oi = $('oi'); oi.textContent = '';
  oi.appendChild(el('div', '', S.over.why === 'core' ? (win ? 'You destroyed the red core.' : 'Your core was destroyed.') : 'Time up. Points: blue ' + S.score[0] + ', red ' + S.score[1] + '.'));
  const g = el('div', 'stats'); ['Pokémon', '', 'KO / out / assist', 'Scored'].forEach(function (h) { g.appendChild(el('span', 'h', h)); });
  S.mons.slice().sort(function (a, b) { return a.team - b.team; }).forEach(function (m) { const c = m === H ? 'me' : m.team ? 'r' : 'b'; g.appendChild(el('span', c, m.M.name)); g.appendChild(el('span', '', 'Lv ' + m.lvl)); g.appendChild(el('span', '', m.kos + ' / ' + m.deaths + ' / ' + m.assists)); g.appendChild(el('span', '', m.scored)); });
  oi.appendChild(g);
  setTimeout(function () { if (S && S.over) $('over').classList.remove('hid'); }, 1300);
}

buildMenu(); bindInput();
