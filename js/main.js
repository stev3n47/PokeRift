'use strict';
// ===== PokeRift: the pick screen, controls, drawing and HUD =====
// index.html names its release (tools/stamp.js) and keeps itself current; a page from before that is out of date: load the
// current one. At most once a minute, so a tab that was sent back to an old page later still recovers, and nothing can loop.
if (!window.PR_BUILD && location.protocol !== 'file:') { try { if (Date.now() - (+sessionStorage.getItem('pr-old') || 0) > 60000) { sessionStorage.setItem('pr-old', String(Date.now())); location.replace(location.pathname + '?b=' + Date.now().toString(36)); } } catch (e) { } }
const SAVE = 'pokerift-v1';
let st = { pick: null, map: 'skirmish', smode: '', size: 3, rsize: 5, role: 'mid', diff: 'normal', mins: 10, rmins: 15, snd: true, vib: true, agfx: true, quiet: false, cries: true, music: true, mquiet: false, shake: true, left: false, weak: false, big: false, thin: false, calm: false, abuy: true, stack: true, tod: true, seen: false, rec: { w: 0, l: 0, d: 0 }, tr: null };
try { if (!localStorage.getItem(SAVE)) { st.diff = 'easy'; st.easyStart = true; } } catch (e) { } // a new player starts on Easy
try { const raw = localStorage.getItem(SAVE); let o = null; try { o = JSON.parse(raw || 'null'); } catch (e) { try { localStorage.setItem(SAVE + '-bad', raw); } catch (e2) { } } if (o && typeof o === 'object') st = Object.assign(st, o); } catch (e) { } // a save that can't be read is kept aside, never just overwritten
// Respect the OS-level reduced-motion preference: while it is set, calm mode is on (no shake, dimmer impact-reactions)
// at every start, not just the first, unless the player has set Screen shake or Fewer effects themselves (st.mset).
try { if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches && !st.mset) { st.calm = true; st.shake = false; } } catch (e) { }
(function () { // a save edited by hand, or from an old or broken version: anything out of range goes back to its default
  const one = function (k, list, d) { if (list.indexOf(st[k]) < 0) st[k] = d; };
  one('map', ['skirmish', 'rift', 'brawl'], 'skirmish'); one('smode', ['', 'survival', 'duel', 'hill'], ''); one('size', [1, 2, 3], 3); one('rsize', [3, 4, 5], 5); one('mins', [5, 10, 15], 10); one('rmins', [10, 15, 20], 15);
  if (!hasOwn(DIFF, st.diff)) st.diff = 'normal'; // not 'constructor' or '__proto__' (v117)
  const r = st.rec && typeof st.rec === 'object' ? st.rec : {}; st.rec = { w: Math.max(0, r.w | 0), l: Math.max(0, r.l | 0), d: Math.max(0, r.d | 0) };
  if (!st.pick || typeof st.pick !== 'object') st.pick = null;
})();
st.tr = trainerOf(st.tr || { xp: startXP(st.rec) }); // trainer XP and each line's games, style and trail (progress.js); matches from before it count
let saveWarned = false;
// Another tab wrote the save (a win, a setting): this tab takes it in, so its next write doesn't undo it (v117).
window.addEventListener('storage', function (e) {
  if (e.key !== SAVE || !e.newValue) return; let o = null; try { o = JSON.parse(e.newValue); } catch (er) { return; }
  if (!o || typeof o !== 'object') return; st = Object.assign(st, o); st.tr = trainerOf(st.tr || { xp: startXP(st.rec) });
  try { if (!S) { drawPick(); drawResume(); } drawTrainer(); pills.forEach(function (b) { b.draw(); }); applyLook(); } catch (er) { }
});
function save() { try { localStorage.setItem(SAVE, JSON.stringify(st)); } catch (e) { if (!saveWarned) { saveWarned = true; setTimeout(function () { if (typeof toast === 'function') toast('Your progress could not be saved on this device', 240); }, 0); } } }
try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { } // ask the browser not to clear the save
// A button that is one of a set of choices: its look and what a screen reader hears change together.
function pressed(b, on) { b.classList.toggle('on', !!on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }
function el(tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }
const KLABEL = { melee: 'strike', flurry: 'combo', dash: 'charge', shot: 'shot', multi: 'volley', beam: 'beam', cone: 'spray', nova: 'blast', air: 'swoop', leap: 'leap', burrow: 'burrow', rain: 'barrage', erupt: 'eruption', hex: 'status', heal: 'heal', guard: 'shield', haste: 'speed up', power: 'power up', rally: 'team heal', hook: 'hook', wall: 'wall', blink: 'blink' };
const TEAMC = ['#4aa8ff', '#ff5a5a'], TEAMRGB = ['74,168,255', '255,90,90'];
const CLASSES = Object.keys(CLS);
const LINES = BASES.map(function (m) { const paths = linePaths(m.dex); return { m: m, paths: paths, cls: classOf(paths[0]) }; });
const LBYDEX = {}; LINES.forEach(function (L) { LBYDEX[L.m.dex] = L; });
if (!st.pick || !LBYDEX[st.pick.base]) st.pick = { base: LBYDEX[4] ? 4 : LINES[0].m.dex, path: 0 };
if (!(Number.isInteger(st.pick.path) && st.pick.path >= 0 && st.pick.path < LBYDEX[st.pick.base].paths.length)) st.pick.path = 0;
const finalOf = function (path) { return BYDEX[path[path.length - 1][0]]; };

// ----- menu -----
let fCls = '', fSet = '', fQ = '';
const cards = {};
function segRow(id, items, key, then) {
  const row = $(id); row.textContent = '';
  items.forEach(function (it) { const b = el('button', st[key] === it[0] ? 'on' : '', it[1]); b.type = 'button'; if (it[2]) b.title = it[2]; b.setAttribute('aria-pressed', st[key] === it[0] ? 'true' : 'false'); b.onclick = function () { const at = Array.prototype.indexOf.call(row.children, b); st[key] = it[0]; if (key === 'diff') delete st.easyStart; save(); if (then) then(); else segRow(id, items, key); drawPick(); const nb = $(id).children[at]; if (nb && !b.isConnected) nb.focus(); /* the row is rebuilt: keep the keyboard on the same choice */ }; row.appendChild(b); });
}
// The match chosen in the menu. Skirmish (one lane, 1 v 1 to 3 v 3) and the Rift (three lanes, 3 v 3 to 5 v 5, with a
// role) keep their own size and length, so switching maps does not lose either. Brawl is Skirmish's lane, always 3 v 3 for
// 6 minutes, with random Pokémon (game.js BRAWL) and the day's twist.
const ROLE_NAME = { top: 'Top', jungle: 'Jungle', mid: 'Mid', bot: 'Bottom', support: 'Support' };
function mode() {
  if (st.map === 'brawl') return { map: 'skirmish', brawl: true, rift: false, size: BRAWL.size, mins: BRAWL.mins, role: null };
  if (st.map !== 'rift' && st.smode && MODES[st.smode]) return { map: 'skirmish', rift: false, mode: st.smode, size: st.smode === 'duel' ? 1 : st.size, mins: st.smode === 'survival' ? 30 : st.smode === 'duel' ? 5 : st.mins, role: null };
  if (st.map !== 'rift') return { map: 'skirmish', rift: false, size: st.size, mins: st.mins, role: null };
  const roles = ROLES[st.rsize] || ROLES[5];
  return { map: 'rift', rift: true, size: st.rsize, mins: st.rmins, role: roles.indexOf(st.role) >= 0 ? st.role : roles[0] };
}
// Skirmish's other modes (game.js MODES), in a line each under the mode row.
const MODE_NOTE = { survival: 'Hold your lane against ten waves of wild Pokémon, with bosses on waves 5 and 10.', duel: 'One against one in the Stadium, in rounds: the first to three KOs wins.', hill: 'In the Stadium: stand in the ring in the middle, a point a second while only your team is on it. First to 100.' };
// The day's Brawl twist: the same for everyone on the same day, from the local date.
function todayMut() { const k = Object.keys(MUTATORS), n = Math.round(Date.parse(today() + 'T00:00:00Z') / 864e5) || 0; return k[((n % k.length) + k.length) % k.length]; }
function matchRows() {
  bakeSoon(); // paint the chosen map while the menu is up (js/steady.js)
  const rift = st.map === 'rift', brawl = st.map === 'brawl';
  segRow('maprow', [['skirmish', 'Skirmish'], ['rift', 'The Rift'], ['brawl', 'Brawl']], 'map', matchRows);
  $('maprow').style.setProperty('--pic', 'url(' + new URL('img/maps.webp' + (window.PR_REV && PR_REV['maps.webp'] ? '?v=' + PR_REV['maps.webp'] : ''), location.href).href + ')'); // v132: a picture of each map
  Array.prototype.forEach.call($('maprow').children, function (b, i) { b.appendChild(el('small', '', ['One lane', 'Three lanes', 'Random'][i])); });
  const sm = st.map === 'skirmish' ? st.smode : ''; $('moderow').classList.toggle('hid', st.map !== 'skirmish');
  if (st.map === 'skirmish') segRow('moderow', [['', 'Standard'], ['survival', 'Survival'], ['duel', 'Duel'], ['hill', 'Hill']], 'smode', matchRows);
  document.body.classList.toggle('brawl', brawl); $('sizerow').classList.toggle('hid', brawl || sm === 'duel'); $('lenrow').classList.toggle('hid', brawl || sm === 'survival' || sm === 'duel');
  if (brawl) { $('rolerow').classList.add('hid'); return; }
  if (rift) { segRow('sizerow', [[3, '3 v 3'], [4, '4 v 4'], [5, '5 v 5']], 'rsize', matchRows); segRow('lenrow', [[10, '10 min'], [15, '15 min'], [20, '20 min']], 'rmins'); st.role = mode().role; segRow('rolerow', (ROLES[st.rsize] || ROLES[5]).map(function (r) { return [r, ROLE_NAME[r]]; }), 'role'); }
  else { segRow('sizerow', sm === 'survival' ? [[1, 'Alone'], [2, 'Team of 2'], [3, 'Team of 3']] : [[1, '1 v 1'], [2, '2 v 2'], [3, '3 v 3']], 'size'); segRow('lenrow', [[5, '5 min'], [10, '10 min'], [15, '15 min']], 'mins'); }
  $('modenote').textContent = MODE_NOTE[sm] || ''; $('modenote').classList.toggle('hid', !MODE_NOTE[sm]);
  $('rolerow').classList.toggle('hid', !rift);
}
function buildMenu() {
  matchRows();
  segRow('diffrow', [['easy', 'Easy', 'Foes play Easy; your teammates play Normal'], ['normal', 'Normal'], ['hard', 'Hard']], 'diff'); /* game.js #78: Easy teammates play Normal */
  const chips = $('chips');
  // series row: Pokémon or one crossover franchise; it combines with the class chips below it
  const sets = $('sets');
  const setLbl = function (c) { const f = []; Object.keys(XO).forEach(function (d) { if (XO[d].set === c && f.indexOf(XO[d].from) < 0) f.push(XO[d].from); }); return f; }; // v117: 'Capcom' read as nothing to a player looking for Street Fighter
  ['', 'Pokémon'].concat(XSETS).forEach(function (c) { const fr = c && c !== 'Pokémon' ? setLbl(c) : [], b = el('button', 'chip' + (c === fSet ? ' on' : ''), c ? fr.length && fr.length <= 2 ? fr.join(' · ') : c : 'All series'); b.type = 'button'; if (fr.length) { b.title = c + ': ' + fr.join(', '); b.setAttribute('aria-label', b.title); } pressed(b, c === fSet); b.onclick = function () { fSet = c; sets.querySelectorAll('.chip').forEach(function (x) { pressed(x, x === b); }); filter(); }; sets.appendChild(b); });
  [''].concat(CLASSES).forEach(function (c) { const b = el('button', 'chip' + (c === fCls ? ' on' : ''), c || 'All classes'); b.type = 'button'; if (c && CLS[c]) b.style.setProperty('--c', CLS[c].c); pressed(b, c === fCls); b.onclick = function () { fCls = c; chips.querySelectorAll('.chip').forEach(function (x) { pressed(x, x === b); }); filter(); }; chips.appendChild(b); });
  document.addEventListener('scroll', listMore, { capture: true, passive: true }); window.addEventListener('resize', listMore); // the page scrolls, or in a wide window the list by itself
  const q = $('q'); // while typing on a phone the Play bar and the sticky header step aside, so results show above the keyboard (v117)
  q.addEventListener('focus', function () { if (matchMedia('(pointer:coarse)').matches) document.body.classList.add('srch'); }); q.addEventListener('blur', function () { document.body.classList.remove('srch'); });
  q.addEventListener('input', function () { fQ = q.value.trim().toLowerCase(); $('qx').classList.toggle('hid', !fQ); filter(); });
  $('qx').onclick = function () { q.value = ''; fQ = ''; $('qx').classList.add('hid'); filter(); };
  $('pick').onclick = function () { if (mode().brawl) return; openDetail(LBYDEX[st.pick.base], st.pick.path); };
  $('tolist').onclick = function () { $('find').previousElementSibling.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); if (lastIn !== 'touch') $('q').focus({ preventScroll: true }); }; // and the keyboard goes with it (v117)
  $('skip').onclick = function (e) { e.preventDefault(); $('go').focus(); };
  $('pick').tabIndex = 0; $('pick').setAttribute('role', 'button'); $('pick').addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('pick').click(); } });
  $('trn').onclick = openTrainer;
  $('rand').onclick = function () { const from = listOn.length ? listOn : LINES, L = from[(Math.random() * from.length) | 0], ok = L.paths.map(function (p, i) { return i; }).filter(function (i) { return !fCls || classOf(L.paths[i]) === fCls; }); st.pick = { base: L.m.dex, path: ok.length ? ok[(Math.random() * ok.length) | 0] : (Math.random() * L.paths.length) | 0 }; save(); drawPick(); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  // With a match in progress, Play asks first: a second tap counts that match as a forfeit (as its own Forfeit would), so a
  // losing match can't be dodged by starting another.
  let goArm = 0, goWas = '';
  $('go').onclick = function () {
    if (savedMatch() && Date.now() - goArm > 4000) { drawResume(); /* (v122: the card may have been hidden while another tab's mark ran) */ goArm = Date.now(); goWas = $('gosub').textContent; $('resm').classList.add('warn'); $('gosub').textContent = 'A match is in progress: tap Play again to forfeit it, or Resume it'; $('resm').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      setTimeout(function () { if (goArm && Date.now() - goArm >= 3900) { goArm = 0; $('resm').classList.remove('warn'); $('gosub').textContent = goWas; } }, 4000); return; }
    goArm = 0; $('resm').classList.remove('warn'); forfeitSaved(); startMatch(false);
  };
  $('gear').onclick = function () { openSheet('settings'); checkVersion(); };
  drawVersion(); $('verb').onclick = function () { if (newerBuild) loadBuild(newerBuild); else checkVersion(); };
  ['detail', 'settings', 'credits', 'how', 'trainer', 'backup'].forEach(function (id) { const s = $(id); s.addEventListener('click', function (e) { if (e.target === s) closeSheet(id); }); });
  $('setx').onclick = function () { closeSheet('settings'); }; $('howb').onclick = function () { swapSheet('settings', 'how'); }; $('credb').onclick = function () { swapSheet('settings', 'credits'); };
  $('tipsb').onclick = function () { st.seen = false; st.seenRift = false; st.seenM = {}; delete st.hints; save(); /* the in-match tips too (v117) */ $('tipsb').textContent = 'Tips will show at your next match'; };
  $('bakb').onclick = function () { swapSheet('settings', 'backup'); bkReset(); }; buildBackup();
  $('howx').onclick = function () { closeSheet('how'); }; $('credx').onclick = function () { closeSheet('credits'); };
  setPills($('setrow')); setPills($('ppills')); keyRows(); musicInit();
  filter(); drawPick();
}
// The version (tools/stamp.js numbers each release): shown in Settings and the pause menu. Opening Settings checks
// version.json for a newer release, and tapping the row then loads it.
let newerBuild = '';
function verDate(d) { return d ? new Date(d + 'T12:00:00Z').toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : ''; }
function drawVersion(status, cls) {
  const v = window.PR_VERSION, b = window.PR_BUILD;
  $('vern').textContent = v ? 'Version ' + v : 'Version (not stamped)';
  $('verd').textContent = [verDate(window.PR_DATE), b ? 'build ' + b : ''].filter(Boolean).join(' · ');
  $('pver').textContent = v ? 'Version ' + v + (window.PR_DATE ? ' · ' + verDate(window.PR_DATE) : '') : '';
  $('verst').textContent = status || ''; $('verst').className = cls || '';
}
// ----- backing up and restoring progress -----
// Everything is saved in this browser only (SAVE in localStorage). A backup is that save as a JSON file or text, marked so a
// restore can tell it from anything else; restoring replaces the save after a second tap, then reloads.
function backupText() { return JSON.stringify({ pokerift: 1, saved: new Date().toISOString(), st: st }); }
// A backup's save, or null: our own format, or a bare save that has the shape of one.
function readBackup(txt) {
  let o = null; try { o = JSON.parse(String(txt || '').trim()); } catch (e) { return null; }
  if (o && typeof o === 'object' && o.pokerift && o.st && typeof o.st === 'object') o = o.st;
  if (!o || typeof o !== 'object' || Array.isArray(o) || !(o.tr && typeof o.tr === 'object') && !(o.rec && typeof o.rec === 'object')) return null;
  return o;
}
let bkPend = null;
function bkReset() { bkPend = null; $('bktx').value = ''; $('bkmsg').textContent = ''; $('bkgo').disabled = true; $('bkgo').textContent = 'Restore'; $('bkgo').classList.remove('danger'); }
function bkCheck(txt) {
  const o = readBackup(txt), m = $('bkmsg'); bkPend = o; $('bkgo').textContent = 'Restore'; $('bkgo').classList.remove('danger');
  if (!String(txt || '').trim()) { m.textContent = ''; $('bkgo').disabled = true; return; }
  if (!o) { m.textContent = 'That is not a PokeRift backup.'; $('bkgo').disabled = true; return; }
  const tr = trainerOf(JSON.parse(JSON.stringify(o.tr || { xp: startXP(o.rec) }))), r = o.rec || {};
  m.textContent = 'Backup found: trainer level ' + levelOf(tr.xp).lvl + ', ' + (r.w | 0) + ' won and ' + (r.l | 0) + ' lost. Restoring it replaces your progress on this device.'; $('bkgo').disabled = false;
}
function buildBackup() {
  $('bkdl').onclick = function () {
    const a = document.createElement('a'), url = URL.createObjectURL(new Blob([backupText()], { type: 'application/json' }));
    a.href = url; a.download = 'pokerift-backup-' + today() + '.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    $('bkmsg').textContent = 'Backup downloaded.';
  };
  $('bkcp').onclick = function () {
    const t = backupText(), done = function () { $('bkmsg').textContent = 'Backup copied. Paste it somewhere safe, like a note or an email to yourself.'; };
    const fall = function () { const x = $('bktx'); x.value = t; x.select(); try { if (document.execCommand('copy')) { done(); return; } } catch (e) { } $('bkmsg').textContent = 'Copy the text in the box below.'; };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, fall); else fall();
  };
  $('bkl').onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('bkfile').click(); } }; // the label is the button: Enter and Space open the file picker
  $('bkfile').onchange = function () { const f = this.files && this.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = function () { $('bktx').value = String(rd.result || ''); bkCheck(rd.result); }; rd.readAsText(f); this.value = ''; };
  $('bktx').addEventListener('input', function () { bkCheck(this.value); });
  $('bkgo').onclick = function () {
    if (!bkPend) return;
    if (!this.classList.contains('danger')) { this.classList.add('danger'); this.textContent = 'Tap again to replace your progress'; return; }
    try { localStorage.setItem(SAVE, JSON.stringify(bkPend)); } catch (e) { $('bkmsg').textContent = 'This browser would not save it.'; return; }
    location.reload();
  };
  $('bkx').onclick = function () { closeSheet('backup'); };
}
function checkVersion() {
  newerBuild = '';
  if (location.protocol === 'file:' || !window.PR_BUILD) { drawVersion(''); return; }
  drawVersion('Checking…');
  const ac = window.AbortController ? new AbortController() : null; if (ac) setTimeout(function () { ac.abort(); }, 10000); // a hung check says so (v117)
  fetch('version.json?t=' + Date.now(), { cache: 'no-store', signal: ac ? ac.signal : undefined }).then(function (r) { return r.ok ? r.json() : null; }).then(function (v) {
    if (!v || !v.build) { drawVersion('Couldn\'t check'); return; }
    if (v.build === PR_BUILD || (v.version && window.PR_VERSION && v.version < PR_VERSION)) { drawVersion('Up to date', 'ok'); return; }
    newerBuild = v.build; drawVersion(v.version ? 'Get version ' + v.version : 'Get the update', 'new');
  }, function () { drawVersion('Couldn\'t check (offline?)'); });
}
function loadBuild(b) { const q = new URLSearchParams(location.search); q.set('b', b); location.replace(location.pathname + '?' + q + location.hash); }
// Keyboard keys. Each action has a default letter; st.keys holds the player's own choices (default letter -> chosen key),
// and a choice already used by another action swaps with it, so no key ever does two things. Arrow keys, Space, 1 2 3,
// Tab and Escape always keep their jobs.
const KEYACT = [['w', 'Move up'], ['s', 'Move down'], ['a', 'Move left'], ['d', 'Move right'], ['q', 'Move 1'], ['e', 'Move 2'], ['r', 'Ultimate'], ['f', 'Attack'], ['z', 'Attack minions'], ['x', 'Attack the tower'], ['c', 'Attack Pokémon only'], ['b', 'Recall'], ['v', 'Smite'], ['t', 'Use your item'], ['g', 'Ping the map'], ['i', 'Shop'], ['p', 'Pause']];
const KEYDEF = {}; KEYACT.forEach(function (a) { KEYDEF[a[0]] = 1; });
let KEYIN = {};
const KEYRES = 'hjklyn'; // (v122) the move picker's H J K L and a vote's Y N: bound to an action, they did that and picked nothing
const KEYOK = /^[a-z;,.\/'\[\]\-=`]$/; // letters and punctuation: 1 2 3 stay Move 1, Move 2 and the Ultimate (v117)
function curKey(a) { const u = st.keys && st.keys[a]; return typeof u === 'string' && KEYOK.test(u) && KEYRES.indexOf(u) < 0 ? u : a; } // (an older save's J or K: the action's own key again)
function keyMap() { KEYIN = {}; KEYACT.forEach(function (a) { KEYIN[curKey(a[0])] = a[0]; }); keyHints(); }
function K(a) { return padKey(a) || keyName(curKey(a)); } // the key for an action, as the player set it
// The letters on the buttons follow the player's keys (v117: only the move buttons did).
function keyHints() { [['lh', 'z'], ['tw', 'x'], ['rec', 'b'], ['smb', 'v']].forEach(function (p) { const b = $(p[0]), k = b && b.querySelector('.key'); if (k) { k.textContent = K(p[1]); b.setAttribute('aria-keyshortcuts', K(p[1])); } }); }
function keyOf(k) { return k in KEYIN ? KEYIN[k] : KEYDEF[k] ? '' : k; } // a default letter whose action moved does nothing
function keyName(k) { return k.toUpperCase(); }
// The key pressed, lower case; on a non-Latin layout a letter key reads as its place on the keyboard (v117: 'ц' did nothing).
function keyLow(e) { const k = (e.key || '').toLowerCase(); return k.length === 1 && k > '~' && /^Key[A-Z]$/.test(e.code || '') ? e.code.charAt(3).toLowerCase() : k; }
let keyWait = null, keyNote = '', lastIn = '';
function keyRows() {
  const g = $('keyrow'); if (!g) return; g.textContent = ''; keyMap();
  const top = el('button', 'row', 'Keyboard keys'); top.type = 'button'; top.setAttribute('aria-expanded', g.classList.contains('open') ? 'true' : 'false');
  top.onclick = function () { g.classList.toggle('open'); keyRows(); g.firstChild.focus(); }; g.appendChild(top);
  if (!g.classList.contains('open')) return;
  KEYACT.forEach(function (a) {
    const b = el('button', 'vrow'), tx = el('span', 'swt'); b.type = 'button'; tx.appendChild(el('b', '', a[1])); b.appendChild(tx);
    const em = el('em', 'kk', keyWait && keyWait.a === a[0] ? keyNote || 'Press a key' : keyName(curKey(a[0]))); b.appendChild(em);
    b.setAttribute('aria-label', a[1] + ': ' + em.textContent + '. Press to change');
    b.onclick = function () { keyWait = { a: a[0] }; keyRows(); const nb = g.querySelectorAll('.vrow')[KEYACT.indexOf(a)]; if (nb) nb.focus(); };
    g.appendChild(b);
  });
  const rs = el('button', 'row', 'Put every key back'); rs.type = 'button'; rs.onclick = function () { delete st.keys; keyWait = null; save(); keyRows(); g.lastChild.focus({ preventScroll: true }); }; g.appendChild(rs);
}
window.addEventListener('keydown', function (e) { // the next key pressed after choosing an action becomes its key
  if (e.key && e.key.length === 1) { lastIn = 'key'; if (!document.body.classList.contains('kbd')) document.body.classList.add('kbd'); } // a keyboard is here: show 'Keyboard keys' on a touch screen too (v117)
  if (!keyWait) return; if (!$('settings').classList.contains('open')) { keyWait = null; return; } if (e.key === 'Tab') { const a = keyWait.a, r = $('keyrow').querySelectorAll('.vrow')[KEYACT.findIndex(function (x) { return x[0] === a; })]; keyWait = null; keyNote = ''; if (r) r.querySelector('em').textContent = keyName(curKey(a)); return; } // Tab leaves, never trapped
  e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return;
  const k = keyLow(e), a = keyWait.a, at = KEYACT.findIndex(function (x) { return x[0] === a; }); keyWait = null;
  if (k === 'escape') keyNote = ''; else if (!KEYOK.test(k)) { keyNote = 'Use a letter key'; keyWait = { a: a }; say(keyNote); } else if (KEYRES.indexOf(k) >= 0) { keyNote = k.toUpperCase() + ' picks moves and answers votes: another key'; keyWait = { a: a }; say(keyNote); } else keyNote = '';
  if (KEYOK.test(k) && KEYRES.indexOf(k) < 0) {
    const was = curKey(a), other = KEYIN[k]; st.keys = st.keys || {};
    if (other && other !== a) st.keys[other] = was; st.keys[a] = k;
    Object.keys(st.keys).forEach(function (x) { if (st.keys[x] === x) delete st.keys[x]; }); save();
  }
  keyRows(); const nb = $('keyrow').querySelectorAll('.vrow')[at]; if (nb) nb.focus();
}, true);
// Sound, music, shake, handedness and targeting: switches in Settings and in the pause menu, which redraw each other.
const pills = [];
function setPills(row) {
  [['snd', 'Sound'], ['quiet', 'Quieter sound', 'Half the volume'], ['cries', 'Pokémon cries'], ['music', 'Music', 'Original music by Marllon Silva (xDeviruchi)'], ['mquiet', 'Quieter music', 'Half the music\'s volume'], ['shake', 'Screen shake'], ['vib', 'Vibration', 'Big hits, KOs and your Ultimate, on an Android phone or a controller'], ['left', 'Left-handed controls', 'Stick on the right, buttons on the left'], ['weak', 'Attack the weakest Pokémon', 'Instead of the nearest one in reach'],
    ['big', 'Bigger buttons', 'Larger battle buttons, for big thumbs or a tablet'], ['thin', 'See-through buttons', 'See more of the battle behind them'], ['stack', '3D trees, rocks and crystals', 'Trees, bushes and stones built in layers that lean as the camera moves and sway in the wind, and the towers\' crystals turning'], ['agfx', 'Automatic graphics', 'If your device can\'t hold 60 frames a second, the finest decoration (reflections, light shafts, waves) is left out until it can'], ['tod', 'Time of day', 'Matches on the Rift and Skirmish run from day into the evening: the light warms, then dims, and the lanterns and fireflies come out'], ['calm', 'Fewer effects', 'Fewer particles, and no slow motion, colour washes, Ultimate flashes, swaying trees or shaking ground'], ['auto', 'Auto-attack', 'Attack what is in reach without holding a button; the minion and tower buttons (Z, X) switch on and off'], ['abuy', 'Buy items for me', 'In a match, buy the next held item of your build whenever you can shop and have the coins']].forEach(function (d) {
    const key = d[0], b = el('button', 'sw'); b.type = 'button'; b.setAttribute('role', 'switch');
    const tx = el('span', 'swt'); tx.appendChild(el('b', '', d[1])); if (d[2]) tx.appendChild(el('small', '', d[2])); b.appendChild(tx); b.appendChild(el('i', 'swk'));
    b.draw = function () { b.setAttribute('aria-checked', st[key] ? 'true' : 'false'); };
    b.onclick = function () { st[key] = !st[key]; if (key === 'calm' || key === 'shake') st.mset = true; if (key === 'abuy' && S && !$('shop').classList.contains('hid')) { hc.shop = ''; drawShop(); } if (key === 'stack') { if (S) bakeAgain = true; else { bg = null; bakeSoon(); } } if (key === 'auto' && !st.auto) { held.lh = held.tw = held.mon = false; latchShow(); } save(); pills.forEach(function (x) { x.draw(); }); if (key === 'snd') soundSet(); if (key === 'quiet' || key === 'cries') mixSet(); if (key === 'snd' || key === 'music' || key === 'mquiet') musicSet(); if (key === 'left' || key === 'big' || key === 'thin') { applyLook(); if (S) layoutZone(); } };
    b.draw(); pills.push(b); row.appendChild(b);
  });
}
// The settings that change the battle screen's buttons.
function applyLook() { const b = $('battle'); b.classList.toggle('lefty', !!st.left); b.classList.toggle('big', !!st.big); b.classList.toggle('thin', !!st.thin); }
// The list of Pokémon (v132): only the rows near the screen are on the page, more are added just before they are scrolled
// to, and they go again back at the top. With all 561 there, every frame drawn above them had the browser look at each one.
let listOn = [], listN = 0, listT = 0;
function lineOk(L) {
  let ok = !fCls || L.paths.some(function (p) { return classOf(p) === fCls; });
  if (ok && fSet) ok = fSet === 'Pokémon' ? !XO[L.m.dex] : !!XO[L.m.dex] && XO[L.m.dex].set === fSet;
  if (ok && fQ) ok = L.paths.some(function (p) { return p.some(function (e) { const m = BYDEX[e[0]]; return m.name.toLowerCase().indexOf(fQ) >= 0 || m.ty.some(function (t) { return TY[t] === fQ; }); }); }) || String(L.m.dex) === fQ || (!!XO[L.m.dex] && ('crossover ' + XO[L.m.dex].from).toLowerCase().indexOf(fQ) >= 0);
  return ok;
}
function cardIn(c, d) { const on = +d === st.pick.base; c.classList.toggle('in', on); c.setAttribute('aria-pressed', on ? 'true' : 'false'); }
function cardOf(L) {
  const m = L.m; let c = cards[m.dex]; if (c) return c;
  c = cards[m.dex] = el('button', 'card'); c.type = 'button'; c.style.setProperty('--c', TCOL[m.ty[0]]); // a button, so Tab and a screen reader reach it
  c.appendChild(el('em', '', XO[m.dex] ? XO[m.dex].tag : '#' + m.dex)); c.appendChild(pimg(m.dex)); c.appendChild(el('span', '', m.name));
  const tg = el('i', 'ctag', L.cls); tg.style.setProperty('--c', CLS[L.cls].c); c.appendChild(tg); c.setAttribute('aria-label', m.name + ', ' + L.cls + (XO[m.dex] ? ', from ' + XO[m.dex].tag : '')); // a name for every card (v117)
  c.onclick = function () { openDetail(L, st.pick.base === m.dex ? st.pick.path : 0); }; cardIn(c, m.dex); return c;
}
function listMore() {
  const g = $('grid'); if (!g.offsetParent) return; // in a match, or Brawl
  while (listN < listOn.length && g.getBoundingClientRect().bottom < innerHeight + 900) for (let k = 0; k < 24 && listN < listOn.length; k++) {
    const L = listOn[listN]; if (XO[L.m.dex] && listN && !XO[listOn[listN - 1].m.dex]) g.appendChild(el('div', 'gsep', 'Crossover fighters, from other games')); // they come after every Pokémon: say where they start
    g.appendChild(cardOf(L)); listN++; }
  clearTimeout(listT); if (listN > 96) listT = setTimeout(function () { if (g.offsetParent && g.getBoundingClientRect().top > 0 && !g.contains(document.activeElement)) { listClear(); listMore(); } }, 700);
}
function listClear() { $('grid').textContent = ''; listN = 0; }
function filter() {
  listOn = LINES.filter(lineOk); listClear(); listMore();
  $('count').textContent = listOn.length + ' of ' + LINES.length + (fSet === 'Pokémon' ? ' Pokémon lines' : ' fighters');
}
// The top of the menu (v132, js/stage.js): your Pokémon out on the map you chose, over it a name plate like the one in a match.
const heroCv = document.createElement('canvas'); heroCv.className = 'stg'; heroCv.setAttribute('aria-hidden', 'true');
function stageOf() { const M = mode(); return M.rift ? 'rift' : M.mode === 'duel' || M.mode === 'hill' ? 'arena' : 'skirmish'; }
function heroPlate(c, name, tag) {
  const box = $('pick'), t = el('div', 'pt glass'), r = el('div', 'nm'), tg = el('span', 'ctag', tag); box.textContent = ''; box.style.setProperty('--c', c); tg.style.setProperty('--c', c);
  r.appendChild(el('b', '', name)); r.appendChild(tg); t.appendChild(r); box.appendChild(heroCv); box.appendChild(t); return t;
}
let brawlers = null; // the few random Pokémon that show Brawl on the stage
function drawPick() {
  if (mode().brawl) { drawBrawl(); return; }
  const L = LBYDEX[st.pick.base], path = L.paths[clamp(st.pick.path, 0, L.paths.length - 1)], cls = classOf(path), box = $('pick');
  const t = heroPlate(CLS[cls].c, L.m.name, cls);
  if (path.length > 1) { const ev = el('div', 'evs'); path.forEach(function (e, i) { const d = el('i', i ? '' : 'on'); d.appendChild(pimg(e[0])); if (i) d.appendChild(el('u', '', 'Lv ' + e[1])); ev.appendChild(d); }); ev.appendChild(el('em', '', 'Moves')); t.appendChild(ev); }
  else { t.appendChild(el('small', '', 'Does not evolve; grows stronger to level 9')); t.appendChild(el('em', '', 'Moves')); }
  box.setAttribute('aria-label', L.m.name + ', ' + cls + '. ' + (path.length > 1 ? 'Evolves: ' + path.slice(1).map(function (e) { return BYDEX[e[0]].name + ' at level ' + e[1]; }).join(', ') : 'Does not evolve') + '. Open its moves and evolution');
  stgSet(heroCv, stageOf(), path.map(function (e) { return e[0]; }));
  Object.keys(cards).forEach(function (d) { cardIn(cards[d], d); }); listMore();
  const M = mode(); $('gosub').textContent = finalOf(path).name + ' line · ' + (M.mode === 'survival' ? 'Survival' + (M.size > 1 ? ', team of ' + M.size : ', alone') + ' · ' + st.diff : M.mode === 'duel' ? 'Duel · ' + st.diff : (M.mode === 'hill' ? 'Hill ' : M.rift ? 'Rift ' : '') + M.size + ' v ' + M.size + (M.rift ? ' ' + ROLE_NAME[M.role].toLowerCase() : '') + ' · ' + st.diff + ' · ' + M.mins + ' min');
  drawTrainer();
  const r = st.rec || {}; $('recs').textContent = (r.w || r.l || r.d) ? 'Record: ' + (r.w || 0) + ' won, ' + (r.l || 0) + ' lost' + (r.d ? ', ' + r.d + ' drawn' : '') : 'Real-time Pokémon battles';
}
// The trainer chip: level and the way to the next. Tapping it opens your Pokémon's details, where styles are chosen.
function drawTrainer() {
  const L = levelOf(st.tr.xp), b = $('trn'); b.textContent = '';
  b.appendChild(el('b', '', 'Trainer ' + L.lvl + (L.stars ? ' ★' + L.stars : ''))); const i = el('i'), u = el('u'); u.style.width = Math.round(L.into / L.need * 100) + '%'; i.appendChild(u); b.appendChild(i);
  const dw = st.tr.day !== today(); b.classList.toggle('dly', dw); b.dataset.dly = TRAINER.daily + ' XP'; // v117: the day's first-win bonus shows on the menu, not only on the trainer page
  b.setAttribute('aria-label', 'Trainer level ' + L.lvl + (L.stars ? ' with ' + L.stars + ' stars' : '') + ', ' + titleOf(L.lvl) + ', ' + L.into + ' of ' + L.need + ' XP to the next ' + (L.lvl >= TRAINER.max ? 'star' : 'level') + (dw ? '. Your first win today earns ' + TRAINER.daily + ' XP more' : '') + '. Open your trainer page');
  b.title = dw ? 'First win today: +' + TRAINER.daily + ' XP' : '';
}
function today() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
// Brawl's card, where the pick would be: what it is and today's twist.
function drawBrawl() {
  const MU = MUTATORS[todayMut()], t = heroPlate('#ffd23f', 'Brawl', 'Today: ' + MU.n); $('pick').removeAttribute('aria-label');
  if (!brawlers) brawlers = cpuPicks(4, new Set()).map(function (p) { return finalOf(LBYDEX[p.base].paths[p.path] || LBYDEX[p.base].paths[0]).dex; }); stgSet(heroCv, 'skirmish', brawlers, true);
  t.appendChild(el('small', '', MU.d + '. 3 v 3 on the one lane for 6 minutes, with a random Pokémon (one reroll). Everyone starts at level ' + BRAWL.lvl + ' with ₽' + BRAWL.coin + ', and comes back sooner.'));
  $('gosub').textContent = 'Random Pokémon · Brawl 3 v 3 · ' + st.diff + ' · ' + BRAWL.mins + ' min';
  drawTrainer();
  const r = st.rec || {}; $('recs').textContent = (r.w || r.l || r.d) ? 'Record: ' + (r.w || 0) + ' won, ' + (r.l || 0) + ' lost' + (r.d ? ', ' + r.d + ' drawn' : '') : 'Real-time Pokémon battles';
}
// The trainer page: level, title and what the next level brings, the first win of the day, bonds and the last matches.
function openTrainer() {
  const tr = st.tr, L = levelOf(tr.xp), box = $('tbox'); box.textContent = ''; box.appendChild(el('div', 'grab'));
  const hd = el('div', 'tlvl'); hd.appendChild(el('h2', '', 'Trainer ' + L.lvl + (L.stars ? ' ★' + L.stars : ''))); hd.appendChild(el('b', '', titleOf(L.lvl))); box.appendChild(hd);
  const bar = el('i', 'tbar'), u = el('u'); u.style.width = Math.round(L.into / L.need * 100) + '%'; bar.appendChild(u); box.appendChild(bar);
  const nx = L.lvl + 1, next = STYLES.map(function (s) { return [s.lvl, s.n + ' style']; }).concat(TRAILS.map(function (s) { return [s.lvl, s.n + ' trail']; }), TITLES.map(function (s) { return [s.lvl, 'the title ' + s.n]; })).filter(function (q) { return q[0] === nx; }).map(function (q) { return q[1]; });
  box.appendChild(el('p', '', L.into + ' of ' + L.need + ' XP to ' + (L.lvl >= TRAINER.max ? 'the next star.' : 'level ' + nx + (next.length ? ', which unlocks ' + next.join(' and ') : '') + '.') + ' Every match earns XP; a good grade earns more.'));
  const done = tr.day === today(); box.appendChild(el('p', 'daily' + (done ? ' done' : ''), 'First win of the day: +' + TRAINER.daily + ' XP' + (done ? ', earned. Another tomorrow.' : ', ready.')));
  const lines = Object.keys(tr.lines).filter(function (k) { const ln = tr.lines[k]; return ln && ln.g > 0 && LBYDEX[k]; }).sort(function (a, b) { return tr.lines[b].g - tr.lines[a].g; }).slice(0, 6);
  if (lines.length) { box.appendChild(el('h3', '', 'Bond'));
    lines.forEach(function (k) { const ln = tr.lines[k], r = el('div', 'brow'), t = el('div'); r.appendChild(pimg(LBYDEX[k].m.dex)); t.appendChild(el('b', '', LBYDEX[k].m.name)); t.appendChild(el('span', '', ln.g + ' played · ' + (ln.w | 0) + ' won' + (ln.bk ? ' · best ' + ln.bk + ' KOs' : '') + (ln.bg ? ' · best grade ' + ln.bg : ''))); r.appendChild(t); r.appendChild(el('em', 'bond', 'Bond ' + bondOf(ln.g))); box.appendChild(r); }); }
  box.appendChild(el('h3', '', 'Recent matches'));
  const hist = tr.hist || []; if (!hist.length) box.appendChild(el('p', '', 'Your last 20 matches show here.'));
  hist.forEach(function (h) { const r = el('div', 'hrow'), L2 = LBYDEX[h.b], t = el('div'), res = h.ff ? ['l', 'Forfeit'] : h.r === 1 ? ['w', 'Win'] : h.r === -1 ? ['d', 'Draw'] : ['l', 'Loss'];
    r.appendChild(L2 ? pimg(L2.m.dex) : el('i')); t.appendChild(el('b', res[0], res[1] + (h.m === 'rift' ? ' · Rift' : h.m === 'skirmish' ? ' · Skirmish' : h.m === 'brawl' ? ' · Brawl' : h.m === 'survival' ? ' · Survival' : h.m === 'duel' ? ' · Duel' : h.m === 'hill' ? ' · Hill' : '')));
    t.appendChild(el('span', '', (L2 ? L2.m.name : '') + ' · ' + (h.k | 0) + ' / ' + (h.o | 0) + ' / ' + (h.a | 0) + ' · +' + (h.x | 0) + ' XP')); r.appendChild(t); r.appendChild(el('em', 'grd' + (h.g ? ' g' + h.g : ''), h.g || '–')); box.appendChild(r); });
  const acts = el('div', 'acts'), sb = el('button', 'btn', 'Styles and trails'), cx = el('button', 'btn primary', 'Close'); sb.type = cx.type = 'button';
  sb.onclick = function () { openDetail(LBYDEX[st.pick.base], st.pick.path, 'trainer'); }; cx.onclick = function () { closeSheet('trainer'); };
  acts.appendChild(sb); acts.appendChild(cx); box.appendChild(acts);
  openSheet('trainer');
}
// Each open sheet and each match holds one history entry, so the phone's Back button closes the sheet or pauses the match
// instead of leaving the page.
// A sheet is a modal dialog: opening one moves the keyboard into it, Tab stays inside it, and closing it gives the
// focus back to whatever opened it.
const SHEETN = { how: 'How to play', credits: 'Credits', settings: 'Settings', detail: 'Pokémon details', trainer: 'Trainer', backup: 'Back up or restore' }, sheetFrom = {};
function sheetIn(id, from) {
  const s = $(id), box = s.firstElementChild; s.setAttribute('role', 'dialog'); s.setAttribute('aria-modal', 'true'); s.setAttribute('aria-label', SHEETN[id] || id);
  if (from !== undefined) sheetFrom[id] = from;
  if (box) { box.tabIndex = -1; setTimeout(function () { if (s.classList.contains('open') && !s.contains(document.activeElement)) box.focus({ preventScroll: true }); }, 30); }
}
function openSheet(id) { const s = $(id), from = document.activeElement; if (!s.classList.contains('open')) history.pushState({ pr: 1, sheet: id }, ''); s.classList.remove('hid'); void s.offsetWidth; s.classList.add('open'); sheetIn(id, s.contains(from) ? undefined : from); }
function swapSheet(a, b) { const from = sheetFrom[a]; hideSheet(a, true); if (history.state && history.state.sheet === a) history.replaceState({ pr: 1, sheet: b }, ''); const s = $(b); s.classList.remove('hid'); void s.offsetWidth; s.classList.add('open'); sheetIn(b, from); }
function hideSheet(id, keep) {
  const s = $(id), had = s.contains(document.activeElement), from = sheetFrom[id]; delete sheetFrom[id]; s.classList.remove('open'); if (id === 'settings' && keyWait) { keyWait = null; keyRows(); } /* a row left on 'Press a key' (v117) */ setTimeout(function () { if (!s.classList.contains('open')) s.classList.add('hid'); }, 260);
  if (!keep && had && from && from.isConnected && from.focus) from.focus({ preventScroll: true });
}
document.addEventListener('keydown', function (e) { // Tab cycles inside the sheet on top
  if (e.key !== 'Tab') return; const o = openSheets(); if (!o.length) return;
  const s = $(o[o.length - 1]), f = Array.prototype.filter.call(s.querySelectorAll('button,input,select,textarea,a[href],[tabindex]:not([tabindex="-1"])'), function (x) { return !x.disabled && x.offsetParent !== null; });
  if (!f.length) return; const a = document.activeElement, i = f.indexOf(a);
  if (!s.contains(a) || (e.shiftKey && i <= 0) || (!e.shiftKey && i === f.length - 1)) { e.preventDefault(); (e.shiftKey ? f[f.length - 1] : f[0]).focus(); }
});
function closeSheet(id) { if (history.state && history.state.sheet === id) history.back(); else hideSheet(id); }
function openSheets() { return ['how', 'credits', 'settings', 'detail', 'trainer', 'backup'].filter(function (id) { return $(id).classList.contains('open'); }); }
window.addEventListener('popstate', function () {
  const o = openSheets(); if (o.length) { o.forEach(function (id) { hideSheet(id); }); return; }
  if (S && S.over) { endMatch(); return; }
  if (S && !S.over) { history.pushState({ pr: 1, match: 1 }, ''); if ($('vs').classList.contains('hid') && $('coach').classList.contains('hid')) togglePause(); }
});
// What a move does, in one line: type and shape, power and the stat it uses, cooldown, reach, and what else it does.
const AIL_TXT = { 1: 'to paralyse', 2: 'to put to sleep', 3: 'to freeze', 4: 'to burn', 5: 'to poison', 6: 'to slow' }, SUP_TXT = { heal: 'heals you 18% and allies near you 12%', guard: 'shields you for 22% of your max HP', haste: 'you move 30% faster', power: 'your attacks hit 25% harder', rally: 'heals allies 20%, shields 10% and speeds them up' };
function moveInfo(mv) {
  const q = mv.q || {}, p = [TY[mv.t] + ' ' + KLABEL[mv.k]];
  if (SUP_TXT[mv.k]) p.push(SUP_TXT[mv.k]); else if (mv.p > 0) p.push('power ' + Math.round(mv.p) + (mv.sp ? ', Sp. Atk' : ', Attack'));
  if (!mv.ult && q.cd) p.push(+(q.cd / 60).toFixed(1) + ' s cooldown');
  if (q.range && q.range < 9000 && !SUP_TXT[mv.k]) p.push('reach ' + q.range);
  if (mv.ail) p.push((mv.k === 'hex' ? 'sure ' : (mv.ch || 30) + '% chance ') + AIL_TXT[mv.ail]); else if (mv.k === 'hex') p.push('slows');
  if (mv.drain) p.push('heals you ' + mv.drain + '% of the damage');
  if (mv.k === 'hook') p.push('pulls the first enemy it hits to you');
  else if (mv.k === 'wall') p.push('raises rocks enemies can\'t pass for 3 s');
  else if (mv.k === 'blink') p.push('takes you there at once');
  return p.join(' · ');
}
function moveCard(mv, note, first) {
  const d = el('div'), ic = typeof icoEl === 'function' && icoEl(mv, first); d.style.setProperty('--c', TCOL[mv.t]); if (ic) { d.classList.add('wi'); d.appendChild(ic); }
  d.appendChild(el('b', '', mv.n)); d.appendChild(el('span', '', moveInfo(mv) + (note ? ' · ' + note : '')));
  return d;
}
// Battle items (game.js BITEMS): a pixel icon each, and the picker on a Pokémon's page. A line keeps its choice; with none,
// it carries the one suggested for its class.
const BICON = { potion: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="#16203a" d="M5 0h6v3h1v1h1v1h1v10h-1v1H3v-1H2V5h1V4h1V3h1z"/><path fill="#dff2ff" d="M6 1h4v3h1v1h1v1h1v8H3V6h1V5h1V4h1z"/><path fill="#c070e8" d="M3 8h10v6H3z"/><path fill="#c8925a" d="M6 1h4v2H6z"/><path fill="rgba(255,255,255,.7)" d="M4 9h1v4H4z"/></svg>', xspeed: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="#16203a" d="M5 0h6v3h1v1h1v1h1v10h-1v1H3v-1H2V5h1V4h1V3h1z"/><path fill="#dff2ff" d="M6 1h4v3h1v1h1v1h1v8H3V6h1V5h1V4h1z"/><path fill="#4a8cf0" d="M3 8h10v6H3z"/><path fill="#c8925a" d="M6 1h4v2H6z"/><path fill="rgba(255,255,255,.7)" d="M4 9h1v4H4z"/></svg>', xattack: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="#16203a" d="M5 0h6v3h1v1h1v1h1v10h-1v1H3v-1H2V5h1V4h1V3h1z"/><path fill="#dff2ff" d="M6 1h4v3h1v1h1v1h1v8H3V6h1V5h1V4h1z"/><path fill="#f05a3a" d="M3 8h10v6H3z"/><path fill="#c8925a" d="M6 1h4v2H6z"/><path fill="rgba(255,255,255,.7)" d="M4 9h1v4H4z"/></svg>', xdefense: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="#16203a" d="M5 0h6v3h1v1h1v1h1v10h-1v1H3v-1H2V5h1V4h1V3h1z"/><path fill="#dff2ff" d="M6 1h4v3h1v1h1v1h1v8H3V6h1V5h1V4h1z"/><path fill="#58b848" d="M3 8h10v6H3z"/><path fill="#c8925a" d="M6 1h4v2H6z"/><path fill="rgba(255,255,255,.7)" d="M4 9h1v4H4z"/></svg>', fullheal: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="#16203a" d="M5 0h6v3h1v1h1v1h1v10h-1v1H3v-1H2V5h1V4h1V3h1z"/><path fill="#dff2ff" d="M6 1h4v3h1v1h1v1h1v8H3V6h1V5h1V4h1z"/><path fill="#ffd23f" d="M3 8h10v6H3z"/><path fill="#c8925a" d="M6 1h4v2H6z"/><path fill="rgba(255,255,255,.7)" d="M4 9h1v4H4z"/></svg>', balloon: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="#16203a" d="M5 0h6v1h1v1h1v6h-1v1h-1v1H9v1H7v-1H5V9H4V8H3V2h1V1h1z"/><path fill="#ff6a8a" d="M5 1h6v1h1v6h-1v1H9v1H7V9H5V8H4V2h1z"/><path fill="#ffd0dc" d="M5 2h2v1H6v2H5z"/><path fill="#16203a" d="M7 11h2v1H8v4H7z"/></svg>' };
function biRow(L, cls, kit) {
  const sug = biSuggest(null, cls, kit), wrap = el('div', 'biw'), r = el('div', 'bis'), nt = el('small'), ln = lineOf(st.tr, L.m.dex), cur = function () { return hasOwn(BITEMS, ln.bi) ? ln.bi : sug; }; // v121: what a CPU of the line carries
  const note = function () { const k = cur(), B = BITEMS[k]; nt.textContent = B.d + '. Then ' + B.cd + ' s to recharge.' + (k === sug ? (sug === BI_CLS[cls] ? ' Suggested for ' + (/^[AE]/.test(cls) ? 'an ' : 'a ') + cls + '.' : ' Suggested: a melee fighter with no move to close in with.') + (sug === 'potion' ? ' In a match it becomes a Full Heal against a team that deals in statuses, unless you pick one here.' : '') : '') + (k === 'balloon' && !hasOwn(BITEMS, ln.bi) ? ' In a duel it brings a Potion instead, unless you pick the Balloon here.' : ''); }; /* game.js biOf */
  wrap.appendChild(el('div', 'sub', 'Battle item'));
  Object.keys(BITEMS).forEach(function (k) { const b = el('button', cur() === k ? 'on' : ''); b.type = 'button'; b.innerHTML = BICON[k]; b.appendChild(el('span', '', BITEMS[k].n)); pressed(b, cur() === k);
    b.onclick = function () { ln.bi = k; save(); Array.prototype.forEach.call(r.children, function (x) { pressed(x, x === b); }); note(); }; r.appendChild(b); });
  wrap.appendChild(r); wrap.appendChild(nt); note(); return wrap;
}
// Held items on a Pokémon's page (since v53): the build the shop lists first in a match (your own plan of up to three, or
// the suggested one), and every held item with what it does from tier 1 to 3. Those that can do nothing for the line say
// why and can't be planned.
function buildRow(L, path, kit, cls) {
  const wrap = el('div', 'hiw'), ln = lineOf(st.tr, L.m.dex), name = finalOf(path).name, chips = el('div', 'hic'), nt = el('small'), list = el('div', 'hil');
  const more = document.createElement('details'); more.appendChild(el('summary', '', 'Every held item, and what it does for ' + name)); more.appendChild(list);
  wrap.appendChild(el('div', 'sub', 'Held items')); wrap.appendChild(chips); wrap.appendChild(nt); wrap.appendChild(more);
  let msg = '';
  const draw = function () {
    const P = planOf(L.m.dex, path, kit, cls); chips.textContent = ''; list.textContent = '';
    for (let i = 0; i < ITEM_SLOTS; i++) { const k = P.ks[i], it = IBY[k], c = el('div', 'hcp' + (it ? '' : ' empty'));
      if (it) { const rg = itemRange(it); c.style.setProperty('--c', it.c); c.appendChild(itemIcon(k)); c.appendChild(el('b', '', (i + 1) + '. ' + it.n)); c.appendChild(el('span', '', rg[0])); c.appendChild(el('span', '', rg[1])); } else c.appendChild(el('span', '', 'Empty'));
      chips.appendChild(c); }
    nt.textContent = msg || ((P.own ? 'Your plan' : 'Suggested for ' + (/^[AE]/.test(cls) ? 'an ' : 'a ') + cls) + ': in a match the shop lists these first, and marks the next to buy. Each costs ₽200, ₽400 and ₽650 for its three tiers, bought at your base, while knocked out, or in a duel\'s countdown. ' + (P.own ? 'Tap an item below to take it out or add one.' : 'Open the list below to plan your own.'));
    msg = '';
    if (P.own) { const rs = el('button', 'reset', 'Back to the suggested build'); rs.type = 'button'; rs.onclick = function () { delete ln.build; save(); draw(); }; nt.appendChild(document.createTextNode(' ')); nt.appendChild(rs); }
    ITEMS.forEach(function (it) {
      const no = itemNoUse(path, kit, it.k), on = P.own && P.ks.indexOf(it.k) >= 0, b = el('button', 'hi' + (on ? ' on' : '') + (no ? ' nu' : '')); b.type = 'button'; b.style.setProperty('--c', it.c); b.disabled = !!no;
      const m = el('div'); m.appendChild(el('b', '', it.n + (on ? ' · in your plan' : ''))); m.appendChild(el('span', '', itemTxt(it, 1, 3))); if (no) m.appendChild(el('span', 'why', 'No use to ' + name + ': ' + no)); b.appendChild(itemIcon(it.k)); b.appendChild(m);
      b.onclick = function () {
        const cur = P.own ? P.ks.slice() : [], at = cur.indexOf(it.k);
        if (at >= 0) cur.splice(at, 1); else if (cur.length >= ITEM_SLOTS) { msg = 'Your plan already holds three: tap one of them to take it out first.'; draw(); return; } else cur.push(it.k);
        if (cur.length) ln.build = cur; else delete ln.build; save(); draw();
      };
      list.appendChild(b);
    });
  };
  draw(); return wrap;
}
// A line's style and trail (progress.js), with a live preview of its last stage. Locked ones name the trainer level that
// unlocks them.
let lookRaf = 0;
function looksRow(L, dex) {
  const lvl = levelOf(st.tr.xp).lvl, cur = lookOf(st.tr, L.m.dex), wrap = el('div', 'lookw'), row = el('div', 'looks'), cv = document.createElement('canvas'), side = el('div'), nt = el('small');
  wrap.appendChild(el('div', 'sub', 'Style and trail')); row.appendChild(cv); row.appendChild(side); wrap.appendChild(row);
  const note = function () {
    const s0 = STYLES.find(function (x) { return x.id === cur.style; }), next = STYLES.concat(TRAILS).filter(function (x) { return x.lvl > lvl; }).sort(function (a, b) { return a.lvl - b.lvl; })[0];
    nt.textContent = s0.d + '. ' + (next ? 'Trainer level ' + next.lvl + ' unlocks ' + next.n + (STYLES.indexOf(next) >= 0 ? ' style' : ' trail') + '; every match earns XP.' : 'Everything is unlocked.');
  };
  const group = function (list, key) {
    const r = el('div', 'row');
    list.forEach(function (it) {
      const b = el('button', cur[key] === it.id ? 'on' : '', it.lvl > lvl ? it.n + ' · Lv ' + it.lvl : it.n); b.type = 'button'; b.disabled = it.lvl > lvl; pressed(b, cur[key] === it.id);
      b.onclick = function () { lineOf(st.tr, L.m.dex)[key] = it.id; cur[key] = it.id; save(); Array.prototype.forEach.call(r.children, function (x, i) { pressed(x, list[i].id === it.id); }); note(); };
      r.appendChild(b);
    });
    return r;
  };
  side.appendChild(el('b', '', 'Style')); side.appendChild(group(STYLES, 'style')); side.appendChild(el('b', '', 'Trail')); side.appendChild(group(TRAILS, 'trail')); side.appendChild(nt); note();
  previewLook(cv, dex, cur);
  return wrap;
}
// The preview walks in place, turning every two seconds, with its style's sparkle and its trail drifting off behind it.
const LOOKFX = { shiny: ['#ffffff', '#fff3a0'], gold: ['#fff7c0', '#ffd23f'], shadow: ['#a070d0', '#6a3a9a', '#3a1a5a'], crystal: ['#ffffff', '#c8f0ff'] };
const TRAILG = { ember: -0.06, bubble: -0.035, sparkle: 0, petal: 0.012, frost: 0.025, rainbow: -0.025, spark: -0.02, leaf: 0.012, sand: 0.05, smoke: -0.04, star: -0.015, shade: -0.045, aurora: -0.025, legend: -0.03 };
function previewLook(cv, dex, cur) {
  cancelAnimationFrame(lookRaf);
  const dpr = Math.min(3, window.devicePixelRatio || 1), W = Math.round(112 * dpr), g = cv.getContext('2d'), ps = []; let f = 0;
  cv.width = cv.height = W;
  const add = function (x, y, vx, vy, life, c, s, k) { if (ps.length < 160) ps.push({ x: x, y: y, vx: vx, vy: vy, life: life, max: life, c: c, s: s, k: k }); };
  const tick = function () {
    if (!cv.isConnected || $('detail').classList.contains('hid')) { // closed: let go of the styled sheets the preview loaded, except those a match is using
      lookRaf = 0; if (!cv.isConnected) return; const keep = {}; if (S && look.style) S.human.path.forEach(function (e) { keep[scKey(e[0], look.style)] = 1; });
      Object.keys(SC).forEach(function (k) { if (k.indexOf(':') > 0 && !keep[k] && SC[k].st !== 0) delete SC[k]; }); return; }
    f++; g.clearRect(0, 0, W, W); g.imageSmoothingEnabled = false;
    let set = cur.style ? scGet(dex, true, cur.style) : null; const wait = cur.style && !set; if (!set) set = scGet(dex, true);
    const row = (f / 120 | 0) % 8, a = Math.PI / 2 - row * Math.PI / 4, fx = Math.cos(a), fy = Math.sin(a), X = W / 2, Y = Math.round(W * 0.8);
    const sc = set ? clamp(Math.floor(W * 0.5 / Math.max(set.h, 20)), 1, Math.round(4 * dpr)) : 2, px = Math.max(2, Math.round(sc * 1.2)), T = TRAILS.find(function (q) { return q.id === cur.trail; });
    if (T && T.c.length && f % 3 === 0) { const c = CYCLE[cur.trail] ? T.c[(f >> 2) % T.c.length] : T.c[(Math.random() * T.c.length) | 0];
      add(X - fx * 8 * sc + (Math.random() - 0.5) * 10 * sc, Y - Math.random() * 4 * sc, -fx * 0.6 * dpr + (Math.random() - 0.5) * 0.4 * dpr, -fy * 0.45 * dpr - 0.2 * dpr, 50, c, px, cur.trail); }
    const L = LOOKFX[cur.style]; if (L && (cur.style === 'shiny' ? f % 150 < 24 && f % 3 === 0 : f % (cur.style === 'shadow' ? 3 : 10) === 0)) {
      const h = set ? set.h * sc : 40 * dpr; add(X + (Math.random() - 0.5) * h * 0.9, Y - Math.random() * h, 0, cur.style === 'shadow' ? -0.5 * dpr : -0.15 * dpr, cur.style === 'shadow' ? 34 : 22, L[(Math.random() * L.length) | 0], cur.style === 'shadow' ? px * 1.5 : px, 'glint'); }
    g.globalAlpha = 0.3; g.fillStyle = '#000'; g.beginPath(); g.ellipse(X, Y + sc, 9 * sc, 3.5 * sc, 0, 0, 6.2832); g.fill(); g.globalAlpha = 1;
    for (let i = ps.length - 1; i >= 0; i--) { const p = ps[i], k = p.life / p.max; p.vy += (TRAILG[p.k] || 0) * dpr; p.x += p.vx + (p.k === 'petal' || p.k === 'leaf' ? Math.sin(p.life * 0.2) * 0.3 * dpr : 0); p.y += p.vy; if (--p.life <= 0) { ps.splice(i, 1); continue; }
      if (p.y < Y - 4 * sc || p.k !== 'glint') { g.globalAlpha = Math.min(1, k * 3); g.fillStyle = p.c; const s = p.k === 'glint' && k > 0.5 && p.c === '#ffffff' ? p.s * 1.5 : p.s; g.fillRect(Math.round(p.x - s / 2), Math.round(p.y - s / 2), Math.round(s), Math.round(s)); } }
    g.globalAlpha = wait ? 0.45 : 1;
    if (set) scDraw(g, set, 'Walk', f, row, X, Y, sc);
    g.globalAlpha = 1; lookRaf = requestAnimationFrame(tick);
  };
  lookRaf = requestAnimationFrame(tick);
}
function openDetail(L, pi, from) {
  pi = clamp(pi | 0, 0, L.paths.length - 1);
  const path = L.paths[pi], cls = classOf(path), kit = makeKit(path), fin = finalOf(path), box = $('dbox'), wasOpen = !$('detail').classList.contains('hid');
  const fm = wasOpen ? focusMark(box) : null; box.textContent = ''; box.appendChild(el('div', 'grab'));
  { const x = el('button', 'shx', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.onclick = function () { closeSheet('detail'); }; box.appendChild(x); } // v115: there was no way to close it but a swipe or the backdrop
  const top = el('div', 'dtop'); top.appendChild(pimg(L.m.dex));
  const tt = el('div'); tt.appendChild(el('h2', '', L.m.name)); const tg = el('span', 'ctag', cls); tg.style.setProperty('--c', CLS[cls].c); tt.appendChild(tg); tt.appendChild(el('p', '', CLS[cls].d)); const rec = st.tr.lines[String(L.m.dex)]; if (rec && rec.g) tt.appendChild(el('p', 'lrec', 'Bond ' + bondOf(rec.g) + ' · played ' + rec.g + ' · won ' + (rec.w | 0) + (rec.bk ? ' · best ' + rec.bk + ' KOs' : '') + (rec.bg ? ' · best grade ' + rec.bg : ''))); top.appendChild(tt); box.appendChild(top);
  // what it does first (its moves and ability), then how you dress and equip it: before v115 the moves began about 900 px down
  if (L.paths.length > 1) {
    box.appendChild(el('div', 'sub', 'Evolves into'));
    const pr = el('div', 'paths');
    L.paths.forEach(function (p, i) { const b = el('button', i === pi ? 'on' : ''); b.type = 'button'; b.appendChild(pimg(finalOf(p).dex)); b.appendChild(document.createTextNode(finalOf(p).name)); pressed(b, i === pi); b.onclick = function () { openDetail(L, i); }; pr.appendChild(b); });
    box.appendChild(pr);
  }
  box.appendChild(el('div', 'sub', path.length > 1 ? 'Evolution' : 'Single stage'));
  const ev = el('div', 'evol');
  path.forEach(function (e, i) { if (i) ev.appendChild(el('i', '', '→')); const d = el('div'); d.appendChild(pimg(e[0])); d.appendChild(el('b', '', BYDEX[e[0]].name)); d.appendChild(el('span', '', i ? 'level ' + e[1] : 'start')); ev.appendChild(d); });
  if (path.length === 1) ev.appendChild(el('span', '', 'Starts a little weaker and catches up by level 9.'));
  box.appendChild(ev);
  const A = AB_OF[fin.dex], ab2 = el('div', 'mvl abl');
  [[A.n, A.d + (A.own ? '' : ' (' + fin.name + '\'s own abilities aren\'t in the game, so it has its type\'s.)')], ['Boosted attack', 'Every third attack hits harder and ' + RIDE[fin.ty[0]].d + ' (' + TY[fin.ty[0]].charAt(0).toUpperCase() + TY[fin.ty[0]].slice(1) + ' type).']].forEach(function (r, i) {
    const d = el('div'); d.style.setProperty('--c', i ? TCOL[fin.ty[0]] : '#d8c070'); d.appendChild(el('b', '', r[0])); d.appendChild(el('span', '', r[1])); ab2.appendChild(d); });
  box.appendChild(el('div', 'sub', 'Ability')); box.appendChild(ab2);
  box.appendChild(el('div', 'sub', 'Moves'));
  const ml = el('div', 'mvl');
  ml.appendChild(moveCard(MOVES[kit.a], 'move 1')); ml.appendChild(moveCard(MOVES[kit.b], 'move 2, level 2', MOVES[kit.a]));
  [0, 1].forEach(function (s) { const o = kit.opts[s]; if (!o.length) return; ml.appendChild(el('div', 'or', 'Level ' + (s ? 7 : 5) + ': learn ' + (o.length > 1 ? 'one of these' : 'this') + ' for move ' + (s + 1) + ', or keep ' + MOVES[s ? kit.b : kit.a].n + ', which gets its + at once')); o.forEach(function (i) { ml.appendChild(moveCard(MOVES[i])); }); }); // v122: up to three, or keep
  const u = moveCard(kit.ult, 'ultimate, level 9'); u.classList.add('ult'); ml.appendChild(u);
  box.appendChild(ml);
  box.appendChild(looksRow(L, fin.dex));
  box.appendChild(biRow(L, cls, kit));
  box.appendChild(buildRow(L, path, kit, cls));
  box.appendChild(el('div', 'sub', fin.name + ' base stats'));
  const sw = el('div', 'col');
  ['HP', 'Attack', 'Defense', 'Sp. Atk', 'Sp. Def', 'Speed'].forEach(function (n, i) { const r = el('div', 'stat'); r.appendChild(el('span', '', n)); const bar = el('i'); const f = el('u'); f.style.width = Math.min(100, fin.st[i] / 1.6) + '%'; bar.appendChild(f); r.appendChild(bar); r.appendChild(el('b', '', fin.st[i])); sw.appendChild(r); });
  box.appendChild(sw);
  const cr = el('p', '', 'Sprites: loading credits…'); box.appendChild(cr);
  if (XO[L.m.dex]) cr.textContent = XO[L.m.dex].from + ' crossover fighter. ' + XO[L.m.dex].credit + '.';
  else scCredit(L.m.dex).then(function (n) { cr.textContent = n.length ? 'Sprites by ' + n.join(', ') + ' (PMD Sprite Collab)' : ''; });
  const acts = el('div', 'acts'), go = el('button', 'btn primary', 'Choose ' + L.m.name + (L.paths.length > 1 ? ' → ' + fin.name : '')); go.type = 'button';
  go.onclick = function () { st.pick = { base: L.m.dex, path: pi }; save(); drawPick(); closeSheet('detail'); if ($('pick').getBoundingClientRect().bottom < 120) setTimeout(function () { window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); stgPose(); }, 160); }; // v132: back up to the stage, where it strikes its pose (once the closed page's own scroll position is back)
  acts.appendChild(go); box.appendChild(acts);
  if (from) swapSheet(from, 'detail'); else if (!wasOpen) openSheet('detail'); else focusBack(box, fm);
}

// ----- the match -----
const cv = $('cv'), mini = $('mini'), mg = mini.getContext('2d');
// The world is drawn onto a small canvas with one pixel per art pixel (two world units), which the browser shows a whole
// number PXN of device pixels to each, so the map, the Pokémon, the towers and the effects all share the same square pixels.
// v128: that small canvas is the one on the page, scaled by its style (image-rendering: pixelated) and slid by its
// transform, both the graphics chip's work. Before, each frame was copied onto a second canvas as big as the screen, three
// million pixels on a phone, which was the most expensive thing in a frame.
const wv = cv, wg = cv.getContext('2d', { alpha: false }); let ctx = wg, PXN = 3, scW = 0, scH = 0, cvAt = '';
let overUp = false, coverN = 0, drawAcc = 0, S = null, vw = 0, vh = 0, dpr = 1, zoom = 1, camX = 0, camY = 0, bg = null, paused = false, raf = 0, last = 0, acc = 0, trauma = 0, mouseAim = null, useMouse = false, texts = [], lastTeams = null, wasDead = false;
// Game feel: stopT ticks the match holds still after a big hit (hit-stop), slowT drawings left of slow motion after a KO,
// the camera's lead ahead of where you walk, the enemy your attack would hit, and a move being aimed by dragging its button.
let stopT = 0, slowT = 0, leadX = 0, leadY = 0, tgtMark = null, aimUI = null;
// Impact-reaction state. recoil pushes the camera a few pixels in the strike's direction for a few frames; punch zooms the
// finished frame a hair before springing back (micro-zoom); flashO lays a brief type-colored tint over the whole screen for
// ults and crits. All are decremented every tick and ignored in calm mode.
let recoilVX = 0, recoilVY = 0, recoilT = 0, punchT = 0, punchK = 0, flashO = { life: 0, max: 1, c: '#fff' };
function shoveMotes(x, y, R, mag) { // kicks nearby motes outward from an impact so the stadium reacts physically
  if (typeof MOTES === 'undefined') return; const R2 = R * R;
  for (let i = 0; i < MOTES.length; i++) { const m = MOTES[i], dx = m.x - x, dy = m.y - y, d2 = dx * dx + dy * dy;
    if (d2 > R2) continue; const d = Math.sqrt(d2) || 1, k = 1 - d / R;
    m.vx += dx / d * mag * k; m.vy += dy / d * mag * k * 0.6; m.life = Math.min(m.life, 40); } // the shove hastens their fade
}
const held = { up: 0, dn: 0, lf: 0, rt: 0, sx: 0, sy: 0, basic: false, basicT: 0, basicN: 0, casts: [], recT: 0, pick: null, lh: false, tw: false, mon: false, focus: 0, buy: '', sell: -1, ping: null, smite: 0, item: 0 };
// CPU teams. Given roles (the Rift), each CPU is drafted for one: a line with a branch whose class suits it best, or well
// enough if none is left; otherwise the classes just vary (game.js draftPicks). avoid: classes not to draw.
function cpuPicks(n, taken, roles, avoid) { return draftPicks(n, taken, roles, Math.random, avoid); }
function vsInert(on) { Array.prototype.forEach.call($('battle').children, function (c) { if (c.id !== 'vs' && c.id !== 'cv') { if (on) c.setAttribute('inert', ''); else c.removeAttribute('inert'); } }); }
// Brawl's rerolls: one a match, on the VS screen.
let rolls = 0;
function startMatch(again, reroll) {
  window.PR_CRIT = 1; // an error before the match is running leaves a blank screen, so index.html shows it whenever it comes
  audio(); artLoad(); lastSeen = {}; if (!liveElse()) dropMatch();
  const M = mode();
  let teams = again && (!M.brawl || reroll) ? lastTeams : null; // a Brawl draws new Pokémon every match
  if (!teams || teams.blue.length !== M.size) { const n = M.size, taken = new Set(M.brawl ? [] : [st.pick.base]); const roles = M.rift ? (ROLES[n] || ROLES[5]) : null; teams = M.mode === 'survival' ? { blue: [st.pick].concat(cpuPicks(n - 1, taken)), red: [] } : M.brawl ? { blue: cpuPicks(n, taken), red: cpuPicks(n, taken) } : { blue: [st.pick].concat(cpuPicks(n - 1, taken, roles && roles.filter(function (r) { return r !== M.role; }))), red: cpuPicks(n, taken, roles) }; rolls = M.brawl ? 1 : 0; }
  lastTeams = teams;
  teams.blue[0] = Object.assign({}, teams.blue[0], { bi: lineOf(st.tr, teams.blue[0].base).bi || '' }); // the battle item chosen for the line
  S = newMatch({ blue: teams.blue, red: teams.red, human: 0, diff: st.diff, minutes: M.mins, map: M.map, role: M.role, mode: M.mode || '', brawl: !!M.brawl, mut: M.brawl ? todayMut() : '', seed: (Math.random() * 2e9) | 0 });
  beginMatch();
}
// A pinch zoom in the menus would carry into the battle, where pinching is off: the controls would sit off-screen with no
// way back (v117). Capping the zoom for a moment snaps the page back to its normal size.
function unzoom() { const vv = window.visualViewport, m = document.querySelector('meta[name=viewport]'); if (!vv || !m || vv.scale < 1.01) return; const c = m.content; m.content = c + ', maximum-scale=1'; setTimeout(function () { m.content = c; }, 400); }
function beginMatch() {
  unzoom(); artLoad(); hudBox = null; goalObs = null; broken = false; liveT = 0; held.lh = held.tw = held.mon = false; held.pickQ = null; hillBanT = -1e9; latchShow(); $('battle').classList.toggle('rift', rift(S)); $('battle').classList.toggle('arena', MAP.id === 'arena'); cheer = 0; $('battle').classList.toggle('jg', !!S.human.pet); // the jungler's Smite button
  { if (!hasOwn(BITEMS, S.human.bi)) S.human.bi = 'potion'; const B = BITEMS[S.human.bi], b = $('itb'); b.querySelector('.ic').innerHTML = BICON[S.human.bi] || ''; b.setAttribute('aria-label', B.n + '. ' + B.d + (kbTips() ? ' (' + K('t') + ')' : '')); b.title = B.n + ' (T)'; }
  look = lookOf(st.tr, S.human.path[0][0]);
  const keep = {}; S.mons.forEach(function (m) { m.path.forEach(function (e) { keep[e[0]] = 1; if (m === S.human && look.style) keep[scKey(e[0], look.style)] = 1; }); }); MINION.forEach(function (p) { p.forEach(function (d) { keep[d] = 1; }); }); wildSets().forEach(function (w) { keep[scKey(w[0], w[1])] = 1; }); scPrune(keep);
  preload(); maReset(); maPreload(S); mPreload(S);
  if (S.mons.some(function (m) { return m.ultMv && XLOOK[m.ultMv.n]; }) && xArt()) xWarm(); // a crossover fighter is in it: fetch its attacks' picture now, or have it ready
  if (ART.fx.ok) fxWarm();
  $('menu').classList.add('hid'); $('bar').classList.add('hid'); $('battle').classList.remove('hid'); $('over').classList.add('hid'); overUp = false; $('paused').classList.add('hid'); $('dead').classList.add('hid'); $('board').classList.add('hid'); $('battle').classList.remove('ko');
  if (!history.state || !history.state.match) history.pushState({ pr: 1, match: 1 }, '');
  applyLook();
  resize(); placeDecor(); bakeFrom = 0; bakeAgain = false; bakeMap(true); buildHud(); layoutZone();
  hintAt = hintChk = beatAt = 0;
  camX = S.human.x; camY = S.human.y; trauma = 0; parts = []; vfx = []; texts = []; dying = []; pfxs.length = 0; xClear(); clearScars(); wasDead = false; FLOCKS.length = 0; flockT = 200; GRS = null; WAT.map = ""; PADS = null; SHOCKS.length = 0; PRINTS.length = 0; FLASH.length = 0; CONF.length = 0; flashT = 0;
  recoilVX = recoilVY = 0; recoilT = 0; punchT = 0; punchK = 0; flashO = { life: 0, max: 1, c: '#fff' }; // the new v103 impact state must reset too, or a match-end mid-recoil bleeds into the next match
  endT = 0; endAt = null; crestNow = crestNext = null; multi = {}; cdLast = -1; $('battle').classList.remove('ending'); if ($('cutin')) $('cutin').className = '';
  Object.assign(held, { up: 0, dn: 0, lf: 0, rt: 0, sx: 0, sy: 0, basic: false, basicT: 0, basicN: 0, casts: [], recT: 0, pick: null, lh: false, tw: false, mon: false, focus: 0, buy: '', sell: -1, ping: null, smite: 0, item: 0, ff: false }); aimUI = null; showShop(false); shopArm = -1;
  msaveAt = S.t; voteDone = -1;
  paused = true; $('coach').classList.add('hid'); qStart(); if (bg) warmStart(); vsScreen();
  last = performance.now(); acc = 0; drawAcc = 1e3; cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  window.PR_CRIT = 0;
}
// Both teams while the Pokémon download: the match starts once every sprite is in (or after 8 s), so nobody starts as a coloured disc.
let vsT = 0, vsPick = null; // vsPick: a duel's two new moves, chosen on the VS screen (v117)
function vsScreen() {
  const v = $('vs'), H = S.human; let t0 = performance.now(), rb = null; v.textContent = ''; clearTimeout(vsT);
  const side = function (team) { const d = el('div', 'side'); S.mons.filter(function (m) { return m.team === team; }).forEach(function (m) { const c = el('div', m === H ? 'me' : ''); c.style.setProperty('--c', TEAMC[team]); c.appendChild(pimg(m.M.dex)); const tx = el('div'); tx.appendChild(el('b', '', m.M.name)); tx.appendChild(el('span', '', (m === H ? 'You' + (S.brawl ? ' · ' + classOf(m.path) : '') : CLS[classOf(m.path)] ? classOf(m.path) : '') + (XO[m.M.dex] ? (m === H || CLS[classOf(m.path)] ? ' · ' : '') + XO[m.M.dex].from : ''))); c.appendChild(tx); /* a crossover fighter says where it is from (v117) */ d.appendChild(c); }); return d; };
  { const f = STAGES[rift(S) ? 'rift' : MAP.id === 'arena' ? 'arena' : 'skirmish'].f; v.style.setProperty('--vp', 'url(' + new URL('img/' + f + (window.PR_REV && PR_REV[f] ? '?v=' + PR_REV[f] : ''), location.href).href + ')'); } // v132: each team's half of the screen is the map in its colour
  const mid = el('div', 'mid'); mid.appendChild(el('h3', '', 'VS')); mid.appendChild(el('span', '', matchKind(S)));
  if (S.pers) [1, 0].forEach(function (t) { const T = PERS[S.pers[t]]; if (T && T.n) { const p = el('span', 'pers'); p.appendChild(el('b', t ? 'r' : 'b', (t ? 'Red team' : 'Your team') + ': ' + T.n + '.')); p.appendChild(document.createTextNode(' It ' + T.d + '.')); mid.appendChild(p); } }); // how each team plays (v54)
  if (S.mut) { const MU = MUTATORS[S.mut]; mid.appendChild(el('span', 'mut', 'Today: ' + MU.n + '. ' + MU.d)); }
  const bar = el('i', 'vbar'), fill = el('u'); bar.appendChild(fill); mid.appendChild(bar); const l = el('span'); l.id = 'vsl'; mid.appendChild(l); let shown = 0, warm0 = 0;
  const hordeSide = function () { const d = el('div', 'side'); [HORDE.boss[5], HORDE.boss[10]].forEach(function (dex, i) { const c = el('div'); c.style.setProperty('--c', TEAMC[1]); c.appendChild(pimg(dex)); const tx = el('div'); tx.appendChild(el('b', '', BYDEX[dex].name)); tx.appendChild(el('span', '', 'Wave ' + (i ? 10 : 5) + ' boss')); c.appendChild(tx); d.appendChild(c); }); return d; };
  v.appendChild(side(0)); v.appendChild(mid); v.appendChild(S.mode === 'survival' ? hordeSide() : side(1)); v.classList.remove('hid');
  if (S.brawl && rolls > 0) { // a different random Pokémon, once
    rb = el('button', 'btn rr', 'Reroll ' + H.M.name); rb.type = 'button'; rb.setAttribute('aria-label', 'Reroll: swap ' + H.M.name + ' for another random Pokémon (once a match)');
    rb.onpointerdown = function (e) { e.stopPropagation(); };
    rb.onclick = function (e) { e.stopPropagation(); if (rolls <= 0 || v.classList.contains('hid')) return; rolls--; const taken = new Set(lastTeams.blue.concat(lastTeams.red).map(function (p) { return p.base; })); const old = lastTeams.blue[0], ops = linePaths(old.base), av = {}; av[classOf(ops[old.path] || ops[0])] = 1; // another Pokémon of another class (v62: it could be the same class again)
      lastTeams.blue[0] = cpuPicks(1, taken, null, av)[0]; sfx('swap'); startMatch(true, true); };
    mid.insertBefore(rb, bar); }
  setTimeout(function () { if (S && S.human === H && !v.classList.contains('hid')) { sfx('heavy'); buzz(0.5, 60); } }, 560); // VS lands
  vsPick = null; v.classList.toggle('duel', S.mode === 'duel' && H.pend.length > 0); v.classList.toggle('five', S.mons.length > 8);
  if (S.mode === 'duel' && H.pend.length) { // v117: a duel starts at level 9: both new moves are chosen here, not over the first fight
    const pk = el('div', 'vpk'); vsPick = {};
    H.pend.slice().sort().forEach(function (s) { const r = el('div', 'vpr'), bs = []; r.setAttribute('role', 'group'); r.setAttribute('aria-label', 'Level ' + (s ? 7 : 5) + ' move'); r.appendChild(el('b', '', 'Lv ' + (s ? 7 : 5)));
      const cur = H.mv[s], ch = H.kit.opts[s].map(function (i, o) { return [MOVES[i], o]; }); if (cur) ch.push([cur, -1]); // v122: or keep the move it has, which gets its + at once
      ch.forEach(function (c) { const m = c[0], o = c[1], b = el('button', o < 0 ? 'btn keep' : 'btn', o < 0 ? 'Keep ' + m.n + '+' : m.n); b.type = 'button'; b.style.setProperty('--c', TCOL[m.t]); b.title = o < 0 ? 'Keep ' + m.n + ': its + now, 20% more power and a 15% shorter cooldown' : moveInfo(m); b.dataset.o = o; pressed(b, o === 0); bs.push(b);
        b.onpointerdown = function (e) { e.stopPropagation(); }; b.onclick = function (e) { e.stopPropagation(); vsPick[s] = o; t0 = Math.max(t0, performance.now() - 3000); bs.forEach(function (x) { pressed(x, +x.dataset.o === o); }); }; r.appendChild(b); });
      vsPick[s] = 0; pk.appendChild(r); });
    pk.appendChild(el('small', '', 'You start with ₽' + H.coin + '. ' + (st.abuy ? 'Buy for me spends it in each round\'s countdown; to choose yourself, open the shop (the bag) first. The countdown waits.' : 'Spend it in the shop (the bag) in each round\'s countdown, which waits while the shop is open.')));
    mid.insertBefore(pk, bar); }
  // v117: the HUD behind the VS screen takes no focus, and the keyboard starts on Reroll (or on the screen itself)
  vsInert(true); if (rb && lastIn !== 'touch') rb.focus({ preventScroll: true }); else { v.tabIndex = -1; v.focus({ preventScroll: true }); }
  let skip = false; // tapped before the map was painted: it starts as soon as it is
  const go = function () { if (!bg) { skip = true; return; } clearTimeout(vsT); if (v.classList.contains('hid')) return; v.classList.add('hid'); vsInert(false); if (vsPick) { held.pickQ = Object.keys(vsPick).map(function (s) { return [+s, vsPick[s]]; }); vsPick = null; } if (v.contains(document.activeElement)) document.activeElement.blur(); const seenM = coachSeen(coachKind()); if (!seenM) coachFill(); $('coach').classList.toggle('hid', !!seenM); paused = !seenM; last = performance.now();
    if (seenM && document.hidden) togglePause(); // the VS screen ran out while the page was away: it starts paused (v117)
    // the sideways hint once, on a phone held upright (not a tablet); Brawl's shop reminder once its card has been read
    if (seenM && vh > vw * 1.15 && !st.rotTip && Math.min(screen.width, screen.height) < 600) { st.rotTip = true; save(); toast('Turn your phone sideways for a wider view', 200); } else if (S.brawl && seenM) toast('You start with ₽' + BRAWL.coin + ': buy an item in the shop before you leave base', 300); };
  v.onpointerdown = function (e) { e.preventDefault(); audio(); if (performance.now() - t0 > 700) go(); };
  const tick = function () {
    if (!S || S.human !== H) return;
    if (rb && document.activeElement === rb && lastIn === 'key' && performance.now() - t0 < 20000) t0 += 120; // a keyboard player on Reroll gets time to decide
    const need = S.mons.map(function (m) { return m.M.dex; }).concat(look.style ? [scKey(H.M.dex, look.style)] : []), done = need.filter(function (d) { return SC[d] && SC[d].st !== 0; }).length, el2 = performance.now() - t0;
    const wait = S.brawl && rolls > 0 ? 5000 : vsPick ? 7000 : 1500, warm = warmLeft() && el2 < wait + 2000; // wait: time to decide on the reroll, or a duel's moves. warm: up to two seconds more on a slow phone, to have the field and the moves painted before the first fight (v128)
    if (!warm0 || warmLeft() > warm0) warm0 = warmLeft(); shown = Math.max(shown, (done / need.length * 0.6 + (bg ? 0.2 : 0) + (bg ? 0.2 * (warm && warm0 ? 1 - warmLeft() / warm0 : 1) : 0)) * Math.min(1, (el2 + 250) / 900)); fill.style.width = Math.round(shown * 100) + '%'; // the bar fills with what is ready
    $('vsl').textContent = done < need.length ? 'Loading Pokémon ' + done + ' of ' + need.length + '…' : warm || !bg ? 'Painting the field…' : skip ? 'Starting…' : 'Ready';
    if (bg && (skip || (done === need.length && el2 > wait && !warm) || el2 > wait + 6500)) go(); else vsT = setTimeout(tick, 120);
  };
  tick();
}
// The player's sprites come first, then everyone else on the field, then evolutions; sounds for the player's own moves.
function hordeDex() { return HORDE.melee.reduce(function (a, b) { return a.concat(b); }, []).concat(HORDE.ranged, Object.keys(HORDE.boss).map(function (k) { return HORDE.boss[k]; })); }
// The wild Pokémon a match can bring, each with how it is drawn: bosses at twice the size (assets.js 'big').
function wildSets() {
  const out = MAP.camps.concat(S.camps.map(function (c) { return c.c; })).map(function (c) { return [c.dex, c.sz === 'boss' ? 'big' : '']; });
  if (S.mode === 'survival') { const B = Object.keys(HORDE.boss).map(function (k) { return HORDE.boss[k]; }); hordeDex().forEach(function (d) { out.push([d, B.indexOf(d) >= 0 ? 'big' : '']); }); }
  return out;
}
function preload() {
  const H = S.human;
  if (look.style) scGet(H.M.dex, true, look.style); scGet(H.M.dex, true); S.mons.forEach(function (m) { scGet(m.M.dex, true); });
  MINION.forEach(function (p) { p.forEach(function (d) { scGet(d); }); }); wildSets().forEach(function (w) { scGet(w[0], false, w[1]); });
  S.mons.forEach(function (m) { m.path.forEach(function (e) { scGet(e[0]); }); }); if (look.style) H.path.forEach(function (e) { scGet(e[0], false, look.style); });
  const dx = []; S.mons.forEach(function (m) { m.path.forEach(function (e) { dx.push(e[0]); }); }); dx.forEach(uWant); // the cut-in faces (js/assets.js)
  if (AC) { criesKeep(dx); dx.forEach(cryLoad); msndWant([H.kit.a, H.kit.b].concat(H.kit.opts[0], H.kit.opts[1]).map(function (i) { return MOVES[i].n; }).concat([H.ultMv.n]));
    S.mons.forEach(function (m) { if (m !== H && m.kit) msndWant([MOVES[m.kit.a].n, m.ultMv.n]); }); } // then everyone else's first move and Ultimate, so theirs don't start as the stand-in
  pset($('mep'), H.M.dex); $('mep').dataset.dex = H.M.dex;
}
// ----- keeping the match in progress (v49) -----
// The match is saved (game.js snapshot) every 30 s of play, on pause and whenever the page is hidden, so a phone that
// closes the browser, a reload or a crash costs at most half a minute. The menu then offers it: Resume, or Forfeit (a loss,
// as in a match). One from another release is dropped, since the game's tables may have changed. A match that ends, or a
// new one, leaves none.
// A tab keeps its id over a reload (sessionStorage, v122): with a new id each load, a reload took the tab's own mark for
// another tab's for 25 s, hid Resume, and let one tap on Play drop the match without a loss.
const MSAVE = 'pokerift-match', LIVE = 'pokerift-live', TAB = (function () { let t = ''; try { t = sessionStorage.getItem('pokerift-tab') || ''; if (!t) { t = Math.random().toString(36).slice(2); sessionStorage.setItem('pokerift-tab', t); } } catch (e) { } return t || Math.random().toString(36).slice(2); })();
let msaveAt = 0, broken = false, liveT = 0, pausedAt = 0;
// A match open in another tab writes LIVE every few seconds: this tab then neither offers its save nor forfeits it (v117).
function liveElse() { try { const L = JSON.parse(localStorage.getItem(LIVE) || 'null'); return !!(L && L.tab !== TAB && Date.now() - L.at < 25000); } catch (e) { return false; } }
function liveMark(on) { try { if (on) localStorage.setItem(LIVE, JSON.stringify({ tab: TAB, at: Date.now() })); else { const L = JSON.parse(localStorage.getItem(LIVE) || 'null'); if (L && L.tab === TAB) localStorage.removeItem(LIVE); } } catch (e) { } }
// An error once the match runs would otherwise be saved with it when the page closes, and come back on every Resume (v117).
window.addEventListener('error', function (e) { const tg = e.target; if (S && (!tg || tg === window) && (!e.filename || e.filename.indexOf(location.origin) === 0)) { broken = true; dropMatch(); } });
function matchKind(S) {
  const n = S.mons.filter(function (m) { return m.team === 0; }).length, dn = Object.keys(DIFF).filter(function (k) { return DIFF[k] === S.diff; })[0] || '';
  return S.mode === 'survival' ? 'Survival · ' + MODES.survival.waves + ' waves · ' + dn : S.mode === 'duel' ? 'Duel · first to ' + MODES.duel.kos + ' KOs · ' + dn : (rift(S) ? 'The Rift · ' : S.brawl ? 'Brawl · ' : S.mode === 'hill' ? 'King of the hill · ' : '') + n + ' v ' + n + ' · ' + dn + ' · ' + Math.round(S.end / 3600) + ' min';
}
function mmss(t) { const s = Math.floor(t / 60); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
function matchWhere(S) {
  return (S.mode === 'survival' ? 'wave ' + S.hw + ' of ' + MODES.survival.waves : mmss(S.t) + ' of ' + mmss(S.end)) + ' · ' +
    (S.mode === 'survival' ? S.score[0] + ' beaten' : rift(S) ? 'KOs ' + S.kills[0] + '–' + S.kills[1] : S.mode === 'duel' ? 'KOs ' + S.score[0] + '–' + S.score[1] : 'points ' + S.score[0] + '–' + S.score[1]);
}
function saveMatch() {
  if (!S || S.over || !S.human || S.t < 60 || broken) return;
  try { localStorage.setItem(MSAVE, JSON.stringify({ ver: window.PR_VERSION || 0, at: Date.now(), tab: TAB, teams: lastTeams, desc: { dex: S.human.M.dex, name: S.human.M.name, kind: matchKind(S), where: matchWhere(S) }, snap: snapshot(S) })); msaveAt = S.t; } catch (e) { msaveAt = S.t; if (!msaveWarned && e && (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED' || e.code === 22)) { msaveWarned = true; toast('This device\'s storage is full: the match can\'t be kept if the page closes', 240); } }
}
let msaveWarned = false; // said once a session
function dropMatch() { try { localStorage.removeItem(MSAVE); } catch (e) { } }
// A save from an earlier release is kept and tried (v117: each release dropped the match in progress without a word); one
// that can't be restored is dropped when Resume is tried, with a note.
function savedMatch() {
  let J = null; try { J = JSON.parse(localStorage.getItem(MSAVE) || 'null'); } catch (e) { }
  if (J && (!J.snap || !J.desc)) { dropMatch(); return null; }
  if (J && J.tab && J.tab !== TAB && liveElse()) return null; // being played in another tab
  return J;
}
function drawResume() {
  const r = $('resm'), J = savedMatch(); r.textContent = ''; r.classList.toggle('hid', !J); clearTimeout(drawResume.t);
  if (!J) { try { if (localStorage.getItem(MSAVE) && liveElse()) drawResume.t = setTimeout(function () { if (!S) drawResume(); }, 5000); } catch (e) { } return; } // (v122) offered once the other tab's mark runs out
  const d = J.desc, tx = el('div', 'pt'), bs = el('div', 'bs');
  r.appendChild(pimg(d.dex));
  tx.appendChild(el('b', '', 'Match in progress')); tx.appendChild(el('span', '', d.name + ' · ' + d.kind)); tx.appendChild(el('small', '', d.where)); r.appendChild(tx);
  const go = el('button', 'btn primary', 'Resume'), ff = el('button', 'btn', 'Forfeit'); go.type = ff.type = 'button';
  ff.setAttribute('aria-label', 'Forfeit the match in progress. It counts as a loss.');
  go.onclick = function () { resumeMatch(false); };
  let arm = 0; ff.onclick = function () { if (Date.now() - arm > 3000) { arm = Date.now(); ff.textContent = 'Tap again: a loss'; ff.classList.add('arm'); setTimeout(function () { if (Date.now() - arm >= 2900) { ff.textContent = 'Forfeit'; ff.classList.remove('arm'); } }, 3000); return; } resumeMatch(true); };
  bs.appendChild(go); bs.appendChild(ff); r.appendChild(bs);
}
function resumeMatch(ff) {
  const J = savedMatch(); let R = null;
  if (J) try { R = restore(J.snap); } catch (e) { R = null; }
  if (!R || R.over || !R.human) { dropMatch(); drawResume(); if (J && J.ver !== (window.PR_VERSION || 0)) toast('The match from the previous version could not be resumed', 240); return; }
  // A save that restores but can't be played (it throws as the match starts) would otherwise come back on every Resume:
  // it is dropped before the match begins, and kept again only by the match's own saves once it runs.
  dropMatch(); drawResume();
  window.PR_CRIT = 1; audio(); lastSeen = {};
  S = R; lastTeams = J.teams && J.teams.blue ? J.teams : null; rolls = 0;
  try { beginMatch(); } catch (e) { window.PR_CRIT = 0; endMatch(); return; } // back to the menu, without the broken save
  if (ff) { clearTimeout(vsT); $('vs').classList.add('hid'); forfeit(); }
}
// The match in progress, replaced by a new one: recorded as a forfeit, with no results screen.
function forfeitSaved() {
  const J = savedMatch(); let R = null; if (!J) return;
  try { R = restore(J.snap); } catch (e) { R = null; }
  dropMatch(); drawResume(); if (!R || R.over || !R.human) return;
  const H = R.human; if (!st.rec) st.rec = { w: 0, l: 0, d: 0 }; st.rec.l = (st.rec.l || 0) + 1;
  try { award(st.tr, H.path[0][0], { mins: R.t / 3600, kos: H.kos, deaths: H.deaths, assists: H.assists, win: 0, ff: true, diff: diffKey(R), act: actOf(H), day: today(), map: rift(R) ? 'rift' : R.brawl ? 'brawl' : R.mode || 'skirmish' }); } catch (e) { }
  save(); drawTrainer();
}
// The surrender vote: when the player's team is far behind (game.js MERCY) the game asks, for 20 s.
let voteDone = -1;
function voteOpen() { return !!(S && !S.over && S.human && S.vote && S.vote.team === S.human.team && S.t - S.vote.t < 20 * 60 && voteDone !== S.vote.t); }
function answerVote(yes) { if (!voteOpen()) return; voteDone = S.vote.t; $('vote').classList.add('hid'); blurIn('vote'); hc.vote = false; if (yes) held.ff = true; }
function swFill() { try { if (navigator.serviceWorker) navigator.serviceWorker.ready.then(function (r) { if (r.active) r.active.postMessage({ fill: 1 }); }).catch(function () { }); } catch (e) { } }
// The menu needs none of a match's canvases: outlines, fx and light buffers, fog, half-size sheets and crossover tints (v117).
function matchFree() { try { scSilClear(); xClear(); fxFree(); fogC.width = fogC.height = 0; fogKey = ''; for (const k in HALF) { HALF[k].width = HALF[k].height = 0; delete HALF[k]; } } catch (er) { } }
function endMatch() { qEnd(); swFill(); liveMark(false); cancelAnimationFrame(raf); clearTimeout(vsT); vsInert(false); S = null; matchFree(); overUp = false; $('vs').classList.add('hid'); if (history.state && history.state.match) history.back(); $('battle').classList.add('hid'); $('menu').classList.remove('hid'); $('bar').classList.remove('hid'); drawPick(); drawResume(); }
// n art pixels or a few more, so that they come to a whole number of CSS pixels: a browser may round the canvas's size to
// one, and a size a third of a pixel off leaves one column of art pixels thinner than the rest (v128).
function evenPx(n) { let b = n, be = 1; for (let i = n; i < n + 24 && be > 0.004; i++) { const w = i * PXN / dpr, e = Math.abs(w - Math.round(w)); if (e < be - 0.001) { be = e; b = i; } } return b; }
function resize() {
  const bt = $('battle'); dpr = window.devicePixelRatio || 1; vw = bt.clientWidth; vh = bt.clientHeight; scW = Math.round(vw * dpr); scH = Math.round(vh * dpr); // the screen, in device pixels
  PXN = Math.max(1, Math.round(clamp(Math.min(vw / 780, vh / 470), 0.5, 1.6) * 2 * dpr)); zoom = PXN / 2 / dpr; // the nearest whole number of device pixels per art pixel
  wv.width = evenPx(Math.ceil(scW / PXN) + 2); wv.height = evenPx(Math.ceil(scH / PXN) + 2); wv.style.width = Math.round(wv.width * PXN / dpr * 64) / 64 + 'px'; wv.style.height = Math.round(wv.height * PXN / dpr * 64) / 64 + 'px'; cvAt = ''; coverN = -1; // a resized canvas is blank: draw it at once, paused or not
  mini.width = Math.round(mini.clientWidth * dpr); mini.height = Math.round(mini.clientHeight * dpr); miniN = 3; hudBox = null; goalObs = null;
}

// ----- art: sources and licences are listed in img/CREDITS.md; tools/build-art.py cuts these files from the packs -----
// If the map sheets have not loaded, the map is painted by hand instead and swapped for the art once it arrives.
const ART = {};
['sv:serene-village.png', 'wv:serene-waves.png', 'cp:cainos-props.png', 'cs:cainos-stone.png', 'tw:towers.webp', 'fx:fx.webp', 'tot:totems.png', 'ban:banners.png','amb:ambient.png','ars:arsenal.png','vfx:vfx.png','pfx:pixelfx.png'].forEach(function (s) {
  const k = s.split(':')[0], im = new Image(); im.ok = false; ART[k] = im;
  im.onload = function () { im.ok = true; if (mapArt() && bg && bg.proc) { if (S) bakeAgain = true; else bg = null; } if (mapArt()) bakeSoon(); };
  im.f = s.split(':')[1];
});
// The battle's 12 pictures (1.1 MB) wait until the menu's own portraits have loaded, so they don't hold the menu up on a
// slow connection (v115: they started at boot, and the menu's portraits came 1.6 s later on Fast 3G); a match started
// before then asks for them at once.
let artGo = false;
// At low priority, so on a slow connection the match's Pokémon sheets come in first (v117: the battle pictures took up to
// 70% of what arrived during the first VS screen).
function artLoad() { if (artGo) return; artGo = true; Object.keys(ART).forEach(function (k) { const im = ART[k]; if (im.f && !im.src) { try { im.fetchPriority = 'low'; } catch (e) { } im.src = 'img/' + im.f + (window.PR_REV && PR_REV[im.f] ? '?v=' + PR_REV[im.f] : ''); } }); } // versioned by tools/stamp.js
window.addEventListener('load', function () { setTimeout(function () { if (window.requestIdleCallback) requestIdleCallback(artLoad, { timeout: 1500 }); else artLoad(); }, 600); });
// the 3D trees and rocks (js/stack.js) built in idle moments on the menu, so the first map is not slower to paint
// the towers' crystals (v124): [r, H] of a tower's, an inhibitor's and a core's; both teams', the first team's first
const CRYS_SZ = [[5, 18], [6, 22], [7, 26]];
function crysSets(tm) { const a = []; [tm, 1 - tm].forEach(function (k) { CRYS_SZ.forEach(function (q) { a.push([k, q[0], q[1]]); }); }); return a; }
window.addEventListener('load', function () { setTimeout(function () { if (stackOn() && !S) STK.warm(crysSets(0)); bakeSoon(); }, 2500); });
function mapArt() { return ART.sv.ok && ART.cp.ok && ART.cs.ok; }
// Fire totems at each base's gate and team banners at its back, drawn live so they can flicker and wave.
const DECOR = [];
// Fire totems either side of each base's way out and team banners behind it. On Skirmish the way out is along the lane;
// on the Rift it faces the middle of the map.
// Placed in the map's data (js/maps.js buildProps), where the simulation keeps Pokémon out of the totems.
function placeDecor() { DECOR.length = 0; MAP.decor.forEach(function (d) { if (d.dec === 'tot' || d.dec === 'ban') DECOR.push({ dec: d.dec, team: d.team, x: d.x, y: d.y }); }); }
// The map, painted once at half size: one pixel there is two world units, the art's own pixel size.
function pdisc(g, cx, cy, r) { g.beginPath(); for (let y = -r; y <= r; y++) { const h = Math.floor(Math.sqrt(r * r - y * y)); g.rect(cx - h, cy + y, h * 2 + 1, 1); } g.fill(); } // a disc with pixel edges
// lazy (a match starting): only take it if it is painted already; frame() paints it behind the VS screen (js/steady.js).
function bakeMap(lazy) {
  if (bg && bg.map !== MAP.id) bg = null; if (bg) return; // painted for the other map
  const B = bakeFor(MAP); if (lazy && !B.c) return; bakeStep(B, Infinity); bakeUse(B);
}
// Sprite rectangles [x, y, w, h] in the sheets
const SVR = { flowers: [[33, 194, 14, 13], [49, 194, 14, 13], [65, 194, 14, 13], [81, 194, 14, 13], [97, 194, 14, 13]], tiny: [[37, 211, 6, 7], [32, 224, 6, 7], [42, 225, 6, 7], [33, 232, 6, 7], [41, 233, 6, 7]],
  trees: [[144, 200, 32, 40], [176, 200, 32, 40], [208, 200, 32, 40], [240, 200, 32, 40]], small: [274, 212, 26, 28], bush: [113, 194, 14, 14],
  rocks: [[2, 242, 13, 12], [18, 242, 13, 12], [35, 269, 24, 19], [6, 270, 21, 18]], big: [[32, 296, 28, 23], [3, 298, 24, 22]], pebbles: [[5, 331, 8, 5], [20, 331, 10, 5]] };
const CPR = { altar: [353, 269, 94, 72], lantern: [453, 118, 22, 38], ring: [420, 359, 55, 49],
  rune: [[387, 2, 27, 61], [387, 98, 27, 61]], boulder: [3, 430, 57, 42], stones: [[68, 487, 24, 19], [100, 487, 24, 19], [130, 484, 27, 22]], rubble: [[289, 486, 31, 19], [231, 489, 18, 16], [263, 488, 19, 16]] };
// The bases (at half size): a stone plaza tinted in the team's colour with a ring round it, and an old altar where Pokémon appear.
function paintBases(g, CS, CP) {
  [0, 1].forEach(function (t) {
    const cx = Math.round(MAP.bases[t].x / 2), cy = Math.round(MAP.bases[t].y / 2), r = Math.round(MAP.baseR / 2), dk = t ? '#6a2030' : '#1e3c74', p = document.createElement('canvas'), pg = p.getContext('2d');
    p.width = p.height = r * 2 + 1;
    for (let y = 0; y < p.height; y += 32) for (let x = 0; x < p.width; x += 32) pg.drawImage(CS, 32, 32, 32, 32, x, y, 32, 32);
    pg.fillStyle = t ? 'rgba(255,90,90,.18)' : 'rgba(74,168,255,.18)'; pg.fillRect(0, 0, p.width, p.height);
    pg.globalCompositeOperation = 'destination-in'; pg.fillStyle = '#000'; pdisc(pg, r, r, r - 4);
    g.fillStyle = dk; pdisc(g, cx, cy, r + 1); g.fillStyle = TEAMC[t]; pdisc(g, cx, cy, r - 2); g.drawImage(p, cx - r, cy - r);
    const A = CPR.altar; g.drawImage(CP, A[0], A[1], A[2], A[3], cx - 47, cy - 34, A[2], A[3]);
    g.globalAlpha = 0.4; g.fillStyle = TEAMC[t]; pdisc(g, cx, cy - 1, 13); g.globalAlpha = 1;
  });
}
// ----- the forest sways (v119) -----
// The trees are painted on a layer of their own (c.trees, the size of the map, transparent where there is no forest), and
// drawn over the ground each frame in 16-pixel squares: where the gust that bends the tall grass is passing, a square is
// drawn a pixel downwind, so a ripple runs through the canopy with the wind. A square pushed over repeats its first column,
// so no gap opens behind it. c.treeM marks the squares with any forest in them; the rest cost nothing.
function treeLayer(c, list, draw) {
  if (!list.length) return;
  const T = document.createElement('canvas'); T.width = c.width; T.height = c.height; const q = T.getContext('2d');
  list.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (p) { draw(q, p); });
  const tw = Math.ceil(T.width / 16), th = Math.ceil(T.height / 16), M = new Uint8Array(tw * th);
  try { const d = q.getImageData(0, 0, T.width, T.height).data, W = T.width;
    for (let y = 0; y < T.height; y += 2) for (let x = 0; x < W; x += 2) if (d[(y * W + x) * 4 + 3]) M[(y >> 4) * tw + (x >> 4)] = 1; }
  catch (e) { M.fill(1); } // a page opened from a file cannot read its canvas back: every square is drawn
  c.trees = T; c.treeM = M; c.treeW = tw; c.treeH = th;
}
function drawTrees(t, x0, y0, x1, y1) {
  const T = bg.trees; if (!T) return;
  const M = bg.treeM, tw = bg.treeW, still = st.calm, a0 = Math.max(0, Math.floor(x0 / 32)), a1 = Math.min(tw - 1, Math.floor(x1 / 32)), b0 = Math.max(0, Math.floor(y0 / 32)), b1 = Math.min(bg.treeH - 1, Math.floor(y1 / 32));
  const run = function (a, b, ty, off) { const sx = a * 16, sw = (b - a) * 16, sy = ty * 16; if (off && sx > 0) ctx.drawImage(T, sx - 1, sy, sw + 1, 16, sx * 2, sy * 2, (sw + 1) * 2, 32); else ctx.drawImage(T, sx, sy, sw, 16, sx * 2, sy * 2, sw * 2, 32); };
  for (let ty = b0; ty <= b1; ty++) { let ra = -1, ro = 0;
    for (let tx = a0; tx <= a1 + 1; tx++) { const has = tx <= a1 && M[ty * tw + tx];
      const off = has && !still && Math.sin(t * 0.035 - (tx * 32 + 16 + (ty * 32 + 16) * 0.5) * 0.011) > 0.6 ? 1 : 0;
      if (ra >= 0 && (!has || off !== ro)) { run(ra, tx, ty, ro); ra = -1; }
      if (has && ra < 0) { ra = tx; ro = off; } } }
}
// ----- sprite stacking (v123, js/stack.js) -----
// With 3D trees and rocks on (st.stack, the default), the painters below hand the trees, bushes and stones they would
// paint to stkProp, which places them as voxel models (c.stk) instead: drawn each frame among the Pokémon, in the order
// of their feet, so whoever walks behind a tree is hidden by it and whoever walks in front stands over it. Their shadows
// are painted into the map (stkShadows). The painters' random draws are the same either way, so the maps keep their
// layout. Drawn (drawStk), a model leans away from the middle of the view by its height, as things seen from a camera
// above that middle would, so the forest moves in depth as the camera pans; it bends with the gusts that run through
// the tall grass; and it shakes when a big hit lands by it.
function stackOn() { return st.stack !== false && typeof STK !== 'undefined'; }
const STK_LEAN = 1 / 1500; // the lean at a model's top, in art pixels, per art pixel from the view's middle and per art pixel of its height
// r: the sprite rectangle the painter chose, standing at art pixel (x, y). True if it became a model (or was dropped).
// sp: the room between trees, checked on a grid that size (the Rift's thickets are planted closer than the models are
// wide); there one tree in seven is a pine.
function stkProp(c, r, x, y, sp) {
  let k = '', i = 0; const h = (Math.round(x) * 73856093 ^ Math.round(y) * 19349663) >>> 0;
  if (SVR.trees.indexOf(r) >= 0) { k = 'oak'; i = SVR.trees.indexOf(r) * 2 + (h & 1); }
  else if (r === SVR.small) { k = 'oakS'; i = h % 4; }
  else if (r === SVR.bush) { k = 'bush'; i = h % 5; }
  else if (SVR.rocks.indexOf(r) >= 0) { k = 'rock'; i = SVR.rocks.indexOf(r); }
  else if (SVR.big.indexOf(r) >= 0 || r === CPR.boulder) { k = 'boulder'; i = h & 1; }
  else return false;
  if (sp && (k === 'oak' || k === 'oakS')) { const g = c.stkG = c.stkG || {}, key = Math.round(x / sp) + ',' + Math.round(y / sp * 1.4); if (g[key]) return true; g[key] = 1; if (h % 7 === 0) { k = 'pine'; i = h % 3; } }
  const L = STK.models()[k]; (c.stk = c.stk || []).push({ vox: 1, m: L[i % L.length], x: Math.round(x) * 2, y: Math.round(y) * 2, ax: Math.round(x), ay: Math.round(y), ph: h % 628 / 100, wob: 0, wv: 0 });
  return true;
}
// the models' shadows, all on one mask laid on the map at once, so where two overlap the ground is no darker; then the
// models sorted in the order they are drawn in
function stkShadows(c, g) { const it = stkShadowsG(c, g); while (!it.next().done); }
function* stkShadowsG(c, g) {
  if (!c.stk) return; const M = document.createElement('canvas'); M.width = c.width; M.height = c.height; const q = M.getContext('2d');
  for (let i = 0; i < c.stk.length; i++) { const p = c.stk[i]; STK.shadow(q, p.m, p.ax, p.ay, 1); if (i % 1500 === 1499) yield; }
  g.globalAlpha = 0.26; g.drawImage(M, 0, 0); g.globalAlpha = 1; c.stk.sort(function (a, b) { return a.y - b.y; }); delete c.stkG;
  // v124: a grid of 256-unit cells, so a frame looks only at the props in the cells it can see (the Rift has 6,000)
  const G = 256, cols = Math.ceil(c.width * 2 / G) + 1, rows = Math.ceil(c.height * 2 / G) + 1, cells = new Array(cols * rows);
  c.stk.forEach(function (p) { const i = clamp(Math.floor(p.y / G), 0, rows - 1) * cols + clamp(Math.floor(p.x / G), 0, cols - 1); (cells[i] = cells[i] || []).push(p); });
  c.stkGrid = { G: G, cols: cols, rows: rows, cells: cells };
}
function drawStk(p, t) {
  const m = p.m; let tx = 0;
  if (!st.calm) {
    tx = (p.x - camX) * 0.5 * m.h * STK_LEAN + (p.ps || 0);
    if (m.sway) { const g = Math.sin(t * 0.035 - (p.x + p.y * 0.5) * 0.011), gust = g > 0.3 ? (g - 0.3) / 0.7 : 0; tx += m.sway * (gust * 2.2 + Math.sin(t * 0.021 + p.ph) * 0.6); }
    if (p.wob) { if (p.wd > 0) { if (!paused) p.wd--; } else { tx += p.wob * Math.sin(p.wv); if (!paused) { p.wv += 0.42; p.wob *= 0.94; if (Math.abs(p.wob) < 0.25) p.wob = 0; } } }
  }
  STK.draw(ctx, m, p.ax, p.ay, tx, 2);
}
// A big hit's shock (quake) running out through the trees and bushes: each, as the front reaches it, sways away from
// the hit and back, harder the nearer it stands, and a few of the trees shed leaves.
function stkShake(x, y, r, big) {
  const K = bg && bg.stk; if (!K) return; const R = r + 90; let leaves = big ? 4 : 2;
  for (let i = 0; i < K.length; i++) { const p = K[i], dx = p.x - x, dy = p.y - y; if (dx > R || dx < -R || dy > R || dy < -R || !p.m.sway) continue;
    const d = Math.hypot(dx, dy * 1.3); if (d > R) continue; const a = (big ? 4.5 : 3) * (1 - d / R) * (p.m.k === 'bush' ? 0.7 : 1); if (a < 0.6 || a < Math.abs(p.wob)) continue;
    p.wob = (dx < 0 ? -a : a); p.wv = 0; p.wd = Math.round(d / (big ? 6 : 5));
    if (leaves > 0 && p.m.leaf && Math.random() < 0.7 && seen(p.x, p.y, 0)) { leaves--; emit('leaf', p.x, p.y, p.m.h * 1.5, big ? 3 : 2, { spd: 0.6, up: 0.1, life: 80, s: 3, jx: p.m.wide * 1.2, jz: p.m.h * 0.5, delay: p.wd, c: p.m.leaf }); } }
}
// A bush someone walks into: it gives a shake, then leans away from them while they stand in it.
function stkBrush(p, lp) {
  let tg = 0; for (let j = 0; j < lp.length; j++) { const u = lp[j], dx = p.x - u.x, dy = p.y - u.y; if (dx * dx / 900 + dy * dy / 324 < 1) { tg = dx >= 0 ? 1.6 : -1.6; break; } }
  if (tg && !p.ps && !p.wob) { p.wob = tg * 1.3; p.wv = 0; p.wd = 0; }
  p.ps = (p.ps || 0) + (tg - (p.ps || 0)) * 0.2; if (Math.abs(p.ps) < 0.05) p.ps = 0;
}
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
  const nearCamp = function (x, y, d) { return MAP.camps.some(function (cp) { return Math.abs(cp.x / 2 - x) < d && Math.abs(cp.y / 2 - y) < d * 0.8; }); };
  const nearBase = function (x, y, d) { return MAP.bases.some(function (p) { return Math.hypot(p.x / 2 - x, p.y / 2 - y) < MAP.baseR / 2 + d; }); };
  const boss = MAP.camps.filter(function (cp) { return cp.sz === 'boss'; })[0], bx = boss.x / 2, by = boss.y / 2;
  const nearBoss = function (x, y, d) { return Math.abs(x - bx) < 60 + d && y < by + 40 + d; };
  // grass; camps (below); then the jungle above and below the lane a shade darker with a dithered edge, and wild flowers
  const GRASS = [[3, 0], [4, 0], [5, 0], [4, 1], [4, 2], [4, 3]];
  for (let y = 0; y < BH; y += 16) for (let x = 0; x < BW; x += 16) { const q = GRASS[ri(GRASS.length)]; T(q[0], q[1], x, y); }
  // camps: trampled dirt ringed with rocks; the boss rests in a rocky den at the top of the river, between two old standing stones
  const SK = stackOn(); // the trees, bushes and stones as models (stkProp)
  const props = [], push = function (im, r, x, y) { if (SK && stkProp(c, r, x, y)) return; props.push([Math.round(y), im, r, x]); }, tprops = [], pushT = function (im, r, x, y) { if (SK && stkProp(c, r, x, y)) return; tprops.push([Math.round(y), im, r, x]); }; // tprops: the forest, on a layer of its own that sways (drawTrees)
  MAP.camps.forEach(function (cp) { const x = cp.x / 2, y = cp.y / 2;
    if (cp.sz === 'boss') return; // its den is drawn over the river, below, and its standing stones with the other props
    const w = cp.sz === 'big' ? 6 : 5, h = 4; dirt(Math.round(x - w * 8), Math.round(y - h * 8), w, h);
    for (let i = 0; i < 4; i++) { const a = i * 1.57 + R(); push(SV, SVR.rocks[ri(4)], x + Math.cos(a) * (w * 8 + 10), y + Math.sin(a) * (h * 8 + 6) + 6); } });
  g.fillStyle = 'rgba(16,64,28,.16)';
  for (let x = 0; x < BW; x++) { const w = Math.round(Math.sin(x / 23) * 3 + Math.sin(x / 7.3) * 1.5), a = LY - 94 + w, b = LY + 94 - w; g.fillRect(x, 0, 1, a); g.fillRect(x, b, 1, BH - b); g.fillRect(x, a + (x % 2 ? 1 : 3), 1, 1); g.fillRect(x, b - (x % 2 ? 2 : 4), 1, 1); }
  for (let i = 0; i < 300; i++) { const x = ri(BW), y = ri(BH); if (Math.abs(y - LY) < 88 || Math.abs(x - RX) < 52 || nearCamp(x, y, 46) || nearBase(x, y, 4) || nearBoss(x, y, 8)) continue; P(SV, R() < 0.3 ? SVR.flowers[ri(5)] : SVR.tiny[ri(5)], x, y); }
  // the lane: a dirt road ten tiles wide that runs off both ends of the map, with a few pebbles
  const ly0 = LY - 80;
  for (let i = -1, n = Math.ceil(BW / 16) + 1; i < n; i++) { const x = i * 16, k = i & 1; T(7 + k, 3, x, ly0); for (let j = 1; j < 9; j++) T(10, 2, x, ly0 + j * 16); T(7 + k, 1, x, ly0 + 144); }
  for (let i = 0; i < 40; i++) { const x = ri(BW), y = ly0 + 20 + ri(124); if (Math.abs(x - RX) > 60 && !nearBase(x, y, 10)) P(SV, SVR.pebbles[ri(2)], x, y); }
  // the river: five tiles of water between sandy banks, deep (nobody can walk in it) but for a ford below the boss's den,
  // and a plank bridge where the lane crosses
  const rx0 = RX - 40, D = MAP.deep;
  for (let y = 0; y < BH; y += 16) { T(11, 1, rx0, y); T(12, 1, rx0 + 16, y); T(12, 1, rx0 + 32, y); T(12, 1, rx0 + 48, y); T(13, 1, rx0 + 64, y); }
  g.fillStyle = 'rgba(16,40,96,.18)'; g.fillRect(rx0 + 8, 0, 64, D.n / 2); g.fillRect(rx0 + 8, D.s / 2, 64, BH - D.s / 2); // the deep water a shade darker
  { const fy = Math.round(D.fn / 2) - 4, fh = Math.round((D.fs - D.fn) / 2) + 8; // the ford: a sandy bed under a hand's depth of water, stepping stones across
    g.fillStyle = '#d8c08a'; g.fillRect(rx0 + 6, fy, 68, fh); g.fillStyle = '#c4a86e'; for (let i = 0; i < 40; i++) g.fillRect(rx0 + 8 + ri(64), fy + ri(fh), 2, 1);
    g.globalAlpha = 0.5; for (let y = fy; y < fy + fh; y += 16) for (let x = rx0 + 16; x < rx0 + 64; x += 16) T(12, 1, x, y); g.globalAlpha = 1;
    for (let i = 0; i < 6; i++) P(SV, SVR.pebbles[ri(2)], rx0 + 14 + ri(52), fy + 6 + ri(fh - 8));
    for (let y = fy + 8; y < fy + fh - 4; y += 14) { const sx = RX + ri(9) - 4; g.fillStyle = '#7a7268'; g.fillRect(sx - 6, y, 12, 6); g.fillStyle = '#a49c8c'; g.fillRect(sx - 5, y, 10, 4); g.fillStyle = '#c8c0b0'; g.fillRect(sx - 4, y, 5, 1); } }
  for (let x = rx0 - 8, i = 0; x < rx0 + 88; x += 16, i++) { const col = 13 + i % 2; T(col, 3, x, ly0 - 8); for (let j = 0; j < 9; j++) T(col, 4, x, ly0 + 8 + j * 16); T(col, 5, x, ly0 + 152); }
  try { // the tiles show water between the planks; over the lane's width they become the shadowed boards of a wide deck
    const d = g.getImageData(rx0 - 8, ly0 - 8, 96, 176), px = d.data;
    for (let i = 0; i < px.length; i += 4) if (px[i + 2] > px[i] + 40 && px[i + 2] > px[i + 1]) { const k = px[i + 2] / 255; px[i] = 70 * k + 18; px[i + 1] = 44 * k + 12; px[i + 2] = 30 * k + 8; }
    g.putImageData(d, rx0 - 8, ly0 - 8);
  } catch (e) { /* a page opened from a file cannot read its own canvas back; the planks keep their gaps */ }
  g.drawImage(SV, 0, 112, 96, 64, Math.round(bx - 47), Math.round(by - 38), 96, 64);
  paintBases(g, CS, CP);
  // trees, bushes and stones, drawn back to front: forest along the top and bottom edges, thickets and boulders in the jungle
  const clear = function (x, y) { return Math.abs(x - RX) < 50 || nearBoss(x, y, 10); };
  const tree = function (x, y) { if (clear(x, y)) return; pushT(SV, R() < 0.1 ? SVR.small : SVR.trees[ri(4)], x, y); };
  // the forest stands on the walls along the top and bottom edges (js/maps.js edgeN, edgeS): its front trunks at their line
  const eN = MAP.edgeN / 2, eS = MAP.edgeS / 2;
  for (let x = -8; x < BW + 16; x += 13 + ri(8)) { tree(x, eN - 30 + ri(6)); tree(x + 7, eN - 16 + ri(6)); if (R() < 0.6) tree(x + 3, eN - 2 + ri(3)); tree(x, BH + 8 - ri(4)); tree(x + 7, eS + 40 + ri(6)); if (R() < 0.6) tree(x + 3, eS + 26 + ri(4)); }
  // the jungle: thickets of bushes and flowers, low enough to walk through, and a few small stones
  for (let k = 0; k < 28; k++) { const top = k % 2 === 0, x = 130 + ri(BW - 260), y = top ? 92 + ri(60) : BH - 50 - ri(60); if (Math.abs(x - RX) < 76 || nearCamp(x, y, 74) || nearBase(x, y, 30)) continue; const n = 3 + ri(4); for (let i = 0; i < n; i++) push(SV, R() < 0.75 ? SVR.bush : SVR.flowers[ri(5)], x + ri(40) - 20, y + ri(22) - 11); }
  for (let i = 0; i < 80; i++) { const top = R() < 0.5, x = 40 + ri(BW - 80), y = top ? LY - 96 - ri(100) : LY + 98 + ri(100); if (Math.abs(x - RX) < 52 || nearCamp(x, y, 56) || nearBase(x, y, 40) || nearBoss(x, y, 6)) continue; const q = R(); push(SV, q < 0.6 ? SVR.bush : q < 0.85 ? SVR.rocks[ri(2)] : SVR.flowers[ri(5)], x, y); }
  // lanterns by each core and the boss's standing stones, where the simulation keeps Pokémon out of them (js/maps.js buildProps)
  MAP.decor.forEach(function (d) { if (d.dec === 'lan') push(CP, CPR.lantern, d.x / 2, d.y / 2); else if (d.dec === 'rune') push(CP, CPR.rune[d.team], d.x / 2, d.y / 2); });
  if (SK) stkShadows(c, g);
  props.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (p) { P(p[1], p[2], p[3], p[0]); });
  treeLayer(c, tprops, function (q, p) { const r = p[2]; q.drawImage(p[1], r[0], r[1], r[2], r[3], Math.round(p[3] - r[2] / 2), Math.round(p[0] - r[3]), r[2], r[3]); });
  c.water = []; // the deep water the river animation draws over, in 32-unit cells
  for (let y = 0; y < MAP.H; y += 32) if (deepAt(MAP, MAP.RX, y + 16)) for (let i = 0; i < 3; i++) c.water.push(MAP.RX - 48 + i * 32, y);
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
  MAP.camps.forEach(function (cp) { g.globalAlpha = 0.45; blob(cp.x, cp.y, cp.sz === 'boss' ? 95 : 70, '#8a7a54'); g.globalAlpha = 1; for (let i = 0; i < 30; i++) { const a = R() * 6.28, r = R() * 60; g.fillStyle = '#a8946a'; g.fillRect(cp.x + Math.cos(a) * r, cp.y + Math.sin(a) * r, 4, 3); } });
  // bushes across the jungle, kept clear of camps and the river
  for (let i = 0; i < 70; i++) { const x = 80 + R() * (W - 160), top = R() < 0.5, y = top ? 70 + R() * 210 : H - 70 - R() * 210; if (Math.abs(x - RX) < 130 || MAP.camps.some(function (cp) { return Math.hypot(cp.x - x, cp.y - y) < 130; }) || x < 380 || x > W - 380) continue; for (let k = 0; k < 4; k++) blob(x + (R() - 0.5) * 30, y + (R() - 0.5) * 16, 14 + R() * 8, '#3d7f36'); blob(x - 4, y - 6, 9, '#58a852'); }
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
    const p = MAP.bases[t], dk = t ? '#5a1f2a' : '#1f3a6a', md = t ? '#8a2e3a' : '#2e5aa0', lt = TEAMC[t];
    blob(p.x, p.y, MAP.baseR + 10, '#6a6e78'); blob(p.x, p.y, MAP.baseR, dk);
    for (let r = MAP.baseR - 20; r > 20; r -= 34) { g.strokeStyle = md; g.lineWidth = 5; g.beginPath(); g.arc(p.x, p.y, r, 0, 6.2832); g.stroke(); }
    for (let a = 0; a < 12; a++) { g.strokeStyle = md; g.lineWidth = 3; g.beginPath(); g.moveTo(p.x + Math.cos(a * 0.5236) * 30, p.y + Math.sin(a * 0.5236) * 30); g.lineTo(p.x + Math.cos(a * 0.5236) * MAP.baseR, p.y + Math.sin(a * 0.5236) * MAP.baseR); g.stroke(); }
    g.strokeStyle = lt; g.lineWidth = 6; g.beginPath(); g.arc(p.x, p.y, MAP.baseR, 0, 6.2832); g.stroke(); blob(p.x, p.y, 26, lt);
  });
  // stone pads under every tower and core
  MAP.structDefs[0].forEach(function (d) { [d.x, W - d.x].forEach(function (x) { const r = d.k === 'core' ? 78 : 62; blob(x, LY, r + 6, '#5c6068'); blob(x, LY, r, '#9aa0aa'); for (let a = 0; a < 10; a++) { g.strokeStyle = '#7a8088'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, LY); g.lineTo(x + Math.cos(a * 0.628) * r, LY + Math.sin(a * 0.628) * r); g.stroke(); } blob(x, LY, r * 0.45, '#b8bec8'); }); });
  // trees along the top and bottom edges
  for (let x = -20; x < W + 40; x += 34) { [[24, 1], [H - 18, -1]].forEach(function (q) { const y = q[0] + R() * 10 * q[1]; blob(x, y, 34 + R() * 8, '#2b6230'); blob(x - 6, y - 8, 22 + R() * 6, '#3d8a3f'); blob(x - 10, y - 14, 9, '#58a852'); }); }
  c.proc = true; return c;
}
// ===== The stadium (v118) =====
// Duel and Hill are fought in a stadium of their own (js/maps.js MAPS.arena): a turf field walled in by stands. It is
// painted once at half size like the other maps, a pixel at a time. The stands are tiers that follow the field's rounded
// edge outward, drawn as a camera looking down from the south sees them: on the far (north) side each step's front shows
// and the tiers stand taller, on the near side they are squashed and we see the backs of the crowd. Each end's seats and
// most of its fans are in that team's colour. The crowd is painted twice, seated (on the map) and on its feet (bg.cheer,
// drawn over the stands while it cheers: big hits, KOs, Ultimates). Floodlights at the corners light four pools on the
// turf, in dithered steps so the pixels stay hard; the north wall throws a short shadow.
const ARENA = { x0: 260, y0: 300, x1: 1740, y1: 940, r: 140 }; // the field, as js/maps.js walls it in (map units)
let cheer = 0, cheerX = 1000; // how loud the crowd is, 0 to 1: on its feet while it is above 0.25; where the cause was (map x)
// Signed distance (half-size pixels) from the field's edge, outward; the stands' depth stretched on the far side and
// squashed on the near one. Returns [distance, how much the edge there faces the camera (the north side: 1)].
function arenaSd(F, x, y) {
  const cx = (F.x0 + F.x1) / 4, cy = (F.y0 + F.y1) / 4, r = F.r / 2, qx = Math.abs(x - cx) - ((F.x1 - F.x0) / 4 - r), dy = Math.abs(y - cy) - ((F.y1 - F.y0) / 4 - r);
  const qy = dy > 0 ? dy / (y < cy ? 1.15 : 0.8) : dy, ox = Math.max(qx, 0), oy = Math.max(qy, 0), L = Math.hypot(ox, oy);
  return [L + Math.min(Math.max(qx, qy), 0) - r, y < cy ? (L > 0 ? oy / L : qy > qx ? 1 : 0) : 0];
}
function* bakeArena(art) {
  const BW = MAP.W / 2, BH = MAP.H / 2, F = MAP.field || ARENA, c = document.createElement('canvas'); c.width = BW; c.height = BH;
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  const cx = (F.x0 + F.x1) / 4, cy = (F.y0 + F.y1) / 4, hw = (F.x1 - F.x0) / 4, hh = (F.y1 - F.y0) / 4, fx0 = F.x0 / 2;
  let sd = 9; const R = function () { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }, ri = function (n) { return (R() * n) | 0; };
  const rgb = function (h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }, mul = function (q, k) { return [q[0] * k, q[1] * k, q[2] * k]; };
  const A = g.createImageData(BW, BH), B = g.createImageData(BW, BH), DA = A.data, DB = B.data, SDF = new Float32Array(BW * BH), NY = new Float32Array(BW * BH);
  const put = function (D, x, y, q, a) { if (x < 0 || y < 0 || x >= BW || y >= BH) return; const i = (y * BW + x) * 4; D[i] = q[0]; D[i + 1] = q[1]; D[i + 2] = q[2]; D[i + 3] = a === undefined ? 255 : a; };
  const TURF = [rgb('#4c9638'), rgb('#56a442')], LINE = rgb('#eaf4e2'), WTOP = rgb('#c9ccd6'), WSIDE = rgb('#8d93a3'), RISER = rgb('#3a3f4e'), AISLE = rgb('#767b89'), ROOF = rgb('#1b1e28');
  const SEAT = [rgb('#2c4a86'), rgb('#86303c'), rgb('#5c5f6c')], PANEL = [[rgb('#2a4c9a'), rgb('#1e3a7a')], [rgb('#9a2a36'), rgb('#7a1e2a')]];
  const side = function (x) { return x < cx - 50 ? 0 : x > cx + 50 ? 1 : 2; }, WALL = 8, T = 9, LIGHT = [[cx - hw * 0.55, cy - hh * 0.45], [cx + hw * 0.55, cy - hh * 0.45], [cx - hw * 0.55, cy + hh * 0.45], [cx + hw * 0.55, cy + hh * 0.45]];
  for (let y = 0; y < BH; y++) { if (y % 100 === 99) yield; for (let x = 0; x < BW; x++) {
    const q = arenaSd(F, x + 0.5, y + 0.5), d = q[0], ny = q[1], k = y * BW + x; SDF[k] = d; NY[k] = ny;
    let col;
    if (d < 0) { // the field: mown stripes, lit by the floodlights, darker towards the edges and in the north wall's shadow.
      // The light comes in whole steps whose edges a slow wobble bends, not in dither: a dithered pool is a field of lone
      // pixels that reads as stipple (v118, after pixelcore's style rules). Tufts are two pixels wide for the same reason.
      col = TURF[Math.floor((x - fx0) / 32) & 1]; let L = 0;
      for (let j = 0; j < 4; j++) { const e = 1 - Math.hypot(x - LIGHT[j][0], (y - LIGHT[j][1]) * 1.4) / 150; if (e > 0) L += e; }
      const wob = 0.18 * Math.sin(x * 0.09 + 2 * Math.sin(y * 0.05)) * Math.cos(y * 0.11 - x * 0.03), v = Math.hypot((x - cx) / hw, (y - cy) / hh);
      let lum = 1 + 0.05 * Math.min(3, Math.floor(L * 2.2 + 0.25 + wob)) - 0.05 * Math.max(0, Math.min(2, Math.floor((v - 0.8) * 7 + wob)));
      if (y < cy && d > -12) lum -= d > -11 ? 0.12 : 0.06; // the wall's shadow, a half step on its edge
      if ((((x >> 1) * 73 + y * 151) % 41) === 0) lum -= 0.08;
      col = mul(col, lum);
      const rc = Math.hypot(x - cx, y - cy);
      if ((d >= -12 && d < -10) || (Math.abs(x - cx) < 1 && d < -10) || Math.abs(rc - 46) < 1 || rc < 2.5) col = mul(LINE, lum); // the lines: the edge, the halfway line, the centre circle and spot
    } else if (d < WALL) { // the wall round the field: its top, and on the far side its padded face, in each team's colour
      if (ny > 0.5 && d < 5) { const P = PANEL[x < cx ? 0 : 1], pn = Math.floor(x / 22); col = (d < 1 || pn % 2) ? P[1] : P[0]; if (d >= 3 && d < 4 && (x % 22) > 4 && (x % 22) < 17) col = mul(P[0], 1.35); }
      else col = d < 4 ? WTOP : WSIDE;
    } else { // the stands: a step's front (on the far side), then the seats; the upper tiers in the roof's shade
      const s = d - WALL, t = Math.floor(s / T), f = (s % T) / T, sh = 1 - Math.min(0.4, t * 0.035);
      const aisle = ny > 0.5 && Math.abs(((x - cx) % 120 + 120) % 120 - 60) < 3;
      if (x < 3 || y < 3 || x >= BW - 3 || y >= BH - 3) col = ROOF;
      else if (aisle) col = mul(AISLE, (f < 0.3 ? 0.75 : 1) * sh);
      else if (ny > 0.3 ? f < 0.3 : f < 0.18) col = mul(RISER, sh);
      else col = mul(SEAT[side(x)], sh * (f > 0.85 ? 0.85 : 1));
    }
    const i = k * 4; DA[i] = col[0]; DA[i + 1] = col[1]; DA[i + 2] = col[2]; DA[i + 3] = 255;
    if (d >= WALL) { DB[i] = col[0]; DB[i + 1] = col[1]; DB[i + 2] = col[2]; DB[i + 3] = 255; } // the cheering crowd's layer: the stands only
  } }
  yield;
  // the crowd: a fan on most seats, in their team's shirt on that team's end; on the far side we see their faces, on the
  // near side the backs of their heads. Frame B: on their feet with their arms up.
  const SKIN = ['#f1c8a0', '#d9a477', '#a86f48', '#6e4428', '#e8b890'].map(rgb), HAIR = ['#2a1c14', '#5a3a20', '#c89048', '#101010', '#8a4a2a', '#d8d0c0'].map(rgb);
  const SHIRT = [['#3a6ad8', '#5a8af0', '#2a4ab0', '#e8e8e8'], ['#d83a4a', '#f05a5a', '#b02a3a', '#e8e8e8'], ['#e8e8e8', '#f0c040', '#3a3a3a', '#60a060', '#a060c0']].map(function (a) { return a.map(rgb); });
  // One fan per seat: a seat is a tier and a step along it (4 pixels on the straights, 5 down the ends, an arc's length
  // round the corners), placed at the first pixel of the seat's back half that we meet.
  const seen = {}, ihw = hw - F.r / 2, ihh = hh - F.r / 2, seats = []; // seats: each fan's head and tier, in map units (the flashes and the flags, v119)
  for (let y = 4; y < BH - 4; y++) for (let x = 3; x < BW - 5; x++) {
    const k = y * BW + x, d = SDF[k]; if (d < WALL + 2) continue;
    const s = d - WALL, t = Math.floor(s / T), f = (s % T) / T, ny = NY[k], far = ny > 0.3, south = y > cy, f0 = far ? 0.62 : 0.5;
    if (f < f0 || f >= f0 + 0.16) continue; // feet on the seat's back half
    const qx = Math.abs(x - cx) - ihw, qy = Math.abs(y - cy) - ihh;
    const at = qx <= 0 ? 'h' + (x >> 2) : qy <= 0 ? 'v' + Math.floor(y / 5) : 'c' + Math.floor(Math.atan2(qy, qx) * (F.r / 2 + d) / 4);
    const key = t + (x < cx ? 'w' : 'e') + (south ? 's' : 'n') + at; if (seen[key]) continue; seen[key] = 1;
    if (Math.abs(((x - cx) % 120 + 120) % 120 - 60) < 5 && ny > 0.5) continue; // the aisles stay clear
    if (R() < 0.2) continue; // an empty seat
    const sk = SKIN[ri(5)], hr = HAIR[ri(6)], sp = SHIRT[side(x)], sr = sp[ri(R() < 0.7 ? Math.min(3, sp.length) : sp.length)], sr2 = mul(sr, 0.75), sh = 1 - Math.min(0.4, t * 0.035);
    const px = x + ri(2), py = y, P = function (D, dx, dy, q) { put(D, px + dx, py + dy, mul(q, sh)); }; seats.push((px + 1) * 2, (py - 4) * 2, t, south ? 1 : 0);
    [[DA, 0], [DB, -1]].forEach(function (fr) { const D = fr[0], up = fr[1];
      for (let i = 0; i < 3; i++) { P(D, i, -4 + up, hr); P(D, i, -3 + up, south ? hr : sk); P(D, i, -2 + up, sr); P(D, i, -1 + up, sr2); }
      if (!south) P(D, 1, -3 + up, mul(sk, 0.8));
      if (up) { P(D, -1, -4 + up, sk); P(D, 3, -4 + up, sk); P(D, -1, -3 + up, sr); P(D, 3, -3 + up, sr); } });
  }
  yield; g.putImageData(A, 0, 0);
  const cb = document.createElement('canvas'); cb.width = BW; cb.height = BH; cb.getContext('2d').putImageData(B, 0, 0); c.seats = seats;
  // the teams' yards at the ends (js/maps.js bases): the turf tinted in their colour inside a white line, a spawn pad at the middle
  [0, 1].forEach(function (t) {
    const b = MAP.bases[t]; if (!b) return; const x = Math.round(b.x / 2), y = Math.round(b.y / 2), r = Math.round(MAP.baseR / 2);
    g.globalAlpha = 0.1; g.fillStyle = TEAMC[t]; pdisc(g, x, y, r);
    [[r, '#eaf4e2', 0.9], [r - 2, TEAMC[t], 0.75], [r - 3, TEAMC[t], 0.75]].forEach(function (L) { // the white line, a band of team colour inside it
      g.globalAlpha = L[2]; g.fillStyle = L[1];
      for (let a = 0; a < 6.283; a += 0.5 / L[0]) { const px = Math.round(x + Math.cos(a) * L[0]), py = Math.round(y + Math.sin(a) * L[0]); if (arenaSd(F, px, py)[0] < -12) g.fillRect(px, py, 1, 1); }
    });
    g.globalAlpha = 1; g.fillStyle = '#101624'; pdisc(g, x, y, 15); g.fillStyle = '#eaf4e2'; pdisc(g, x, y, 14); g.fillStyle = TEAMC[t]; pdisc(g, x, y, 12); g.fillStyle = lit(TEAMC[t]); pdisc(g, x - 3, y - 3, 4);
  });
  // floodlight masts at the corners of the stands, their lamps lit
  [[cx - hw - 34, cy - hh - 40], [cx + hw + 34, cy - hh - 40], [cx - hw - 30, cy + hh + 34], [cx + hw + 30, cy + hh + 34]].forEach(function (L) {
    const x = Math.round(L[0]), y = Math.round(L[1]);
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x - 1, y + 2, 4, 26); g.fillStyle = '#5a5f6c'; g.fillRect(x, y, 2, 26); g.fillStyle = '#8d93a3'; g.fillRect(x, y, 1, 26);
    g.fillStyle = '#101624'; g.fillRect(x - 9, y - 9, 20, 10); g.fillStyle = '#3a3f4e'; g.fillRect(x - 8, y - 8, 18, 8);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { g.fillStyle = '#fff7d0'; g.fillRect(x - 7 + i * 4, y - 7 + j * 4, 3, 3); g.fillStyle = '#ffffff'; g.fillRect(x - 7 + i * 4, y - 7 + j * 4, 1, 1); }
  });
  c.cheer = cb; c.proc = !art; return c;
}
// The crowd on its feet: the second crowd frame over the stands while it is loud. It jumps in columns, each a little after
// the one nearer the cause, so the cheer runs out from the hit or the KO round the stadium (v118: the whole crowd
// jumping at once read as a switch, not as people; motion from a shared cause, after pixelcore). In calm mode it just stands.
function drawCheer(t, x0, y0, x1, y1) {
  if (!bg.cheer || cheer <= 0.25) return;
  if (!paused) cheer = Math.max(0, cheer - 0.004);
  const kb = bg.width / MAP.W, C = 64, h = y1 - y0;
  if (st.calm) { ctx.drawImage(bg.cheer, x0 * kb, y0 * kb, (x1 - x0) * kb, h * kb, x0, y0, x1 - x0, h); return; }
  for (let x = Math.floor(x0 / C) * C; x < x1; x += C) {
    if (Math.floor((t - Math.abs(x + C / 2 - cheerX) / 40) / 8) & 1) continue;
    const a = Math.max(x, x0), b = Math.min(x + C, x1); if (b > a) ctx.drawImage(bg.cheer, a * kb, y0 * kb, (b - a) * kb, h * kb, a, y0, b - a, h);
  }
}
// ----- the Stadium's extras (v119) -----
// Camera flashes: at a KO, and fewer at an Ultimate, bulbs go off round the stands near where it happened, a white star
// for a frame or two with a glow; at the end of a match, all round. Flags on poles along the back rows, each end's in its
// team's colour and gold between, fluttering in the wind. When a Duel or King of the hill is won, confetti falls over the
// whole view in the winner's colours, with gold and white, each piece turning as it falls.
let flashT = 0, flashX = 0, confN = 0; const FLASH = [], CONF = [];
function flashes(n, x) { if (!bg || !bg.seats || st.calm) return; /* (v122) Fewer effects: no camera flashes either */ flashT = Math.max(flashT, n); flashX = x; }
function drawFlags(t) {
  const Q = bg.seats; if (!Q) return;
  if (!bg.flags) { bg.flags = []; // at the foot of each aisle of the far stand (bakeArena keeps them clear), where the front row meets the wall
    const F = MAP.field || ARENA, mid = (F.x0 + F.x1) / 2;
    for (let ax = mid + 120 - 240 * 8; ax < MAP.W; ax += 240) { if (ax < 40) continue; let fy = -1; for (let i = 0; i < Q.length; i += 4) if (!Q[i + 3] && Math.abs(Q[i] - ax) < 24 && Q[i + 1] > fy) fy = Q[i + 1];
      if (fy > 0) bg.flags.push({ x: ax, y: fy + 10, team: ax < mid - 120 ? 0 : ax > mid + 120 ? 1 : 2, ph: Math.random() * 6 }); } }
  for (let i = 0; i < bg.flags.length; i++) { const f = bg.flags[i]; if (!seen(f.x, f.y, 30)) continue;
    const X = Math.round(f.x / 2), Y = Math.round(f.y / 2), c0 = f.team === 2 ? '#f0c040' : TEAMC[f.team], c1 = lit(c0), c2 = f.team === 2 ? '#b08820' : f.team ? '#7a1e2a' : '#1e3a7a', sp = st.calm ? 0.06 : 0.16;
    ctx.fillStyle = '#2a2e3a'; ctx.fillRect(X * 2, (Y - 16) * 2, 2, 32); ctx.fillStyle = '#c9ccd6'; ctx.fillRect(X * 2, (Y - 17) * 2, 2, 2); // the pole and its knob
    for (let c = 0; c < 9; c++) { const w = Math.sin(t * sp - c * 0.7 + f.ph), dy = Math.round(w * c / 8 * 1.5), x = (X + 1 + c) * 2, y = (Y - 16 + dy) * 2;
      ctx.fillStyle = w > 0.35 ? c1 : w < -0.45 ? c2 : c0; ctx.fillRect(x, y, 2, 10); ctx.fillStyle = c2; ctx.fillRect(x, y + 8, 2, 2); } }
}
function drawFlashes() {
  const Q = bg.seats; if (!Q) return;
  if (!paused && flashT > 0) { flashT--; const k = Math.min(3, Math.ceil(flashT / 30));
    for (let j = 0; j < k; j++) { if (Math.random() > 0.55) continue;
      for (let n = 0; n < 10; n++) { const i = ((Math.random() * Q.length / 4) | 0) * 4, x = Q[i], y = Q[i + 1]; // mostly near where it happened
        if ((Math.abs(x - flashX) > 520 && Math.random() < 0.85) || !seen(x, y, 0)) continue; FLASH.push({ x: x, y: y, t: 0 }); if (FLASH.length > 24) FLASH.shift(); break; } } }
  for (let i = FLASH.length - 1; i >= 0; i--) { const f = FLASH[i]; if (!paused) f.t++; if (f.t > 5) { FLASH.splice(i, 1); continue; }
    const X = Math.round(f.x / 2) * 2, Y = Math.round(f.y / 2) * 2; ctx.fillStyle = '#ffffff'; ctx.globalAlpha = f.t < 2 ? 1 : 0.5; ctx.fillRect(X, Y, 2, 2);
    if (f.t < 3) { ctx.globalAlpha = f.t < 2 ? 0.75 : 0.35; ctx.fillRect(X - 2, Y, 2, 2); ctx.fillRect(X + 2, Y, 2, 2); ctx.fillRect(X, Y - 2, 2, 2); ctx.fillRect(X, Y + 2, 2, 2); }
    if (f.t < 2) { ctx.globalAlpha = 0.35; ctx.fillRect(X - 4, Y, 2, 2); ctx.fillRect(X + 4, Y, 2, 2); light(f.x, f.y, 26, '255,255,240', 0.5); } }
  ctx.globalAlpha = 1;
}
function confetti(w) { CONF.length = 0; confN = 0; const C = [TEAMC[w], lit(TEAMC[w]), '#ffd23f', '#ffffff'];
  for (let i = 0; i < 160; i++) CONF.push({ x: Math.random(), y: 0.1 - Math.random() * 0.7, vx: (Math.random() - 0.5) * 0.0012, vy: 0.004 + Math.random() * 0.0035, c: C[i % 4], ph: Math.random() * 6.28, f: (Math.random() * 4) | 0 }); }
// Over the view, in its own pixels (like the weather): drawn with the canvas unscaled.
function drawConfetti() {
  if (!CONF.length) return; const W = wv.width, H = wv.height; confN++;
  for (let i = CONF.length - 1; i >= 0; i--) { const c = CONF[i]; if (!paused) { c.y += c.vy; c.x += c.vx + Math.sin(confN * 0.08 + c.ph) * 0.0008; if (confN % 5 === 0) c.f = (c.f + 1) & 3; }
    if (c.y > 1.03) { CONF.splice(i, 1); continue; } if (c.y < 0) continue;
    // turning as it falls: face on (3 by 2), tipping (2 by 2, a shade darker), edge on (1 by 2, darker still), tipping back
    const X = Math.round(c.x * W), Y = Math.round(c.y * H), w = c.f === 0 ? 3 : c.f === 2 ? 1 : 2; ctx.fillStyle = c.c; ctx.fillRect(X, Y, w, 2);
    if (c.f) { ctx.globalAlpha = c.f === 2 ? 0.45 : 0.25; ctx.fillStyle = '#000'; ctx.fillRect(X, Y, w, 2); ctx.globalAlpha = 1; } }
}
// The Rift, painted once at half size like the other map. Its lanes and river run on diagonals, so they are not laid as
// tiles: each is a mask (the shape, stroked along the map's polylines with a ragged edge), cut to hard pixels with an
// ordered dither, then filled with the sheet's own dirt, sand or water tile. Without the art sheets the same shapes are
// filled with flat colours, and the map is painted again once the sheets arrive.
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
// A fill's pixels as one number each, [w, h] of them repeating from the map's corner: a pattern made by fillOf, or a
// colour. Null where they can't be read back (a page opened from a file).
const FILLS = new WeakMap(); // a pattern -> the little canvas it repeats
function fillOf(g, t) { const p = g.createPattern(t, 'repeat'); FILLS.set(p, t); return p; }
function fillPx(fill) {
  let t = FILLS.get(fill); if (!t && typeof fill !== 'string') return null;
  try { if (!t) { t = document.createElement('canvas'); t.width = t.height = 1; const q = t.getContext('2d'); q.fillStyle = fill; q.fillRect(0, 0, 1, 1); } return { w: t.width, h: t.height, d: new Uint32Array(t.getContext('2d').getImageData(0, 0, t.width, t.height).data.buffer) }; } catch (e) { return null; }
}
// Where canvas m has anything drawn: boxes [x, y, w, h] of 32-pixel cells, a row of cells at a time. Found by halving it
// five times (each pixel of the last is the mean of a cell) and growing what is found by a cell each way.
function inkRuns(m) {
  let c = m, w = m.width, h = m.height; for (let k = 0; k < 5; k++) { const n = document.createElement('canvas'); n.width = Math.ceil(w / 2); n.height = Math.ceil(h / 2); const q = n.getContext('2d', { willReadFrequently: true }); q.imageSmoothingEnabled = true; q.drawImage(c, 0, 0, w, h, 0, 0, w / 2, h / 2); c = n; w = n.width; h = n.height; }
  const d = c.getContext('2d').getImageData(0, 0, w, h).data, out = [], ink = function (x, y) { for (let j = Math.max(0, y - 1); j <= Math.min(h - 1, y + 1); j++) for (let i = Math.max(0, x - 1); i <= Math.min(w - 1, x + 1); i++) if (d[(j * w + i) * 4 + 3]) return true; return false; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (!ink(x, y)) continue; let e = x + 1; while (e < w && (ink(e, y) || e + 1 < w && ink(e + 1, y))) e++; const X = x * 32, Y = y * 32; out.push([X, Y, Math.min(m.width, e * 32) - X, Math.min(m.height, Y + 32) - Y]); x = e; }
  return out;
}
// v128: a generator: it stops at each yield, so the map can be painted a slice at a time (js/steady.js bakeStep).
function* bakeRift(art) {
  if (stackOn()) while (STK.one()) yield; // the 3D trees' models, one at a time
  const BW = MAP.W / 2, BH = MAP.H / 2, c = document.createElement('canvas'); c.width = BW; c.height = BH;
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  let sd = 7; const R = function () { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }, ri = function (n) { return (R() * n) | 0; };
  const SV = ART.sv, CP = ART.cp, CS = ART.cs, H2 = function (v) { return v / 2; };
  // a 16 x 16 tile of the village sheet as a fill, or a flat colour without the art
  const tile = function (col, row, flat) { if (!art) return flat; const t = document.createElement('canvas'); t.width = t.height = 16; t.getContext('2d').drawImage(SV, col * 16, row * 16, 16, 16, 0, 0, 16, 16); return fillOf(g, t); };
  // A shape drawn by fn on a scratch canvas, its soft edge cut to whole pixels with the dither (or left soft where the
  // canvas cannot be read back, on a page opened from a file), filled with fill and laid on the map.
  // box: [x0, y0, x1, y1], the part of the map the shape can touch (the whole map if left out).
  // v128: only the parts the shape covers are read back and dithered (inkRuns), and the fill's own colours are written in
  // the same pass. Before, each layer read and filled the whole map, 2.4 million pixels, for a river or a road.
  const m = document.createElement('canvas'); m.width = BW; m.height = BH; const mg = m.getContext('2d', { willReadFrequently: true });
  const layer = function (fn, fill, alpha, box) { const it = layerG(fn, fill, alpha, box); while (!it.next().done); };
  const layerG = function* (fn, fill, alpha, box) {
    const x0 = box ? Math.max(0, Math.floor(box[0])) : 0, y0 = box ? Math.max(0, Math.floor(box[1])) : 0, x1 = box ? Math.min(BW, Math.ceil(box[2])) : BW, y1 = box ? Math.min(BH, Math.ceil(box[3])) : BH, w = x1 - x0, h = y1 - y0; if (w <= 0 || h <= 0) return;
    // a small shape gets a canvas of its own size: drawing any of the big one onto the map copies all of it first
    let M = m, q = mg, ox = 0, oy = 0; if (box) { M = document.createElement('canvas'); M.width = w; M.height = h; q = M.getContext('2d', { willReadFrequently: true }); ox = x0; oy = y0; } else { q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; q.globalAlpha = 1; q.clearRect(0, 0, BW, BH); }
    q.translate(-ox, -oy); q.fillStyle = q.strokeStyle = '#000'; q.lineCap = q.lineJoin = 'round'; fn(q); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; if (!box) yield;
    const F = fillPx(fill); let runs = null;
    if (F) try { runs = box ? [[x0, y0, w, h]] : inkRuns(m);
      let area = 0; for (const r of runs) { const d = q.getImageData(r[0] - ox, r[1] - oy, r[2], r[3]), u = new Uint32Array(d.data.buffer), n = r[2]; let i = 0;
        for (let y = r[1]; y < r[1] + r[3]; y++) { const by = (y & 3) * 4, fy = (y % F.h) * F.w; for (let x = r[0], e = x + n; x < e; x++, i++) { const v = u[i]; if (v) u[i] = v >>> 24 > BAYER4[(x & 3) + by] * 16 + 8 ? F.d[fy + x % F.w] : 0; } }
        q.putImageData(d, r[0] - ox, r[1] - oy); if ((area += n * r[3]) > 700000) { area = 0; yield; } }
    } catch (e) { runs = null; /* soft edges */ }
    if (!runs) { q.translate(-ox, -oy); q.globalCompositeOperation = 'source-in'; q.fillStyle = fill; q.fillRect(x0, y0, w, h); q.setTransform(1, 0, 0, 1, 0, 0); runs = [[x0, y0, w, h]]; }
    g.globalAlpha = alpha || 1; runs.forEach(function (r) { g.drawImage(M, r[0] - ox, r[1] - oy, r[2], r[3], r[0], r[1], r[2], r[3]); }); g.globalAlpha = 1;
  };
  // the lanes as strokes, w wide, with bites along their edges so the road is not ruler-straight
  const lanes = function (mg, w) {
    MAP.lanes.forEach(function (L) { mg.lineWidth = w; mg.beginPath(); L.pts.forEach(function (p) { mg.lineTo(H2(p[0]), H2(p[1])); }); mg.stroke();
      for (let s = 0; s < L.len; s += 26) { const p = lanePoint(L, s, 0), side = (s / 26) % 2 ? 1 : -1, o = w / 2 * (0.85 + R() * 0.2); mg.beginPath(); mg.arc(H2(p.x) + p.nx * o * side, H2(p.y) + p.ny * o * side, 2 + R() * 4, 0, 6.2832); mg.fill(); } });
    // each nexus stands in a yard where its three lanes meet, with a path back to the fountain
    MAP.structDefs.forEach(function (D, t) { D.forEach(function (d) { if (d.k !== 'core') return; const b = MAP.bases[t]; mg.lineWidth = w; mg.beginPath(); mg.moveTo(H2(b.x), H2(b.y)); mg.lineTo(H2(d.x), H2(d.y)); mg.stroke(); mg.beginPath(); mg.arc(H2(d.x), H2(d.y), w * 1.15, 0, 6.2832); mg.fill(); }); });
  };
  const river = function (mg, w) { mg.lineWidth = w; mg.beginPath(); for (let k = -40; k <= BW + 40; k += 30) { const wob = Math.sin(k / 70) * 6; mg.lineTo(k + wob, k - wob); } mg.stroke(); };
  const near = function (list, x, y, d) { return list.some(function (p) { return Math.hypot(H2(p.x) - x, H2(p.y) - y) < d; }); };
  const camps = MAP.camps, bosses = camps.filter(function (cp) { return cp.sz === 'boss'; });
  const clearOf = function (x, y, d) { const wx = x * 2, wy = y * 2; return laneNear(MAP, wx, wy) > MAP.laneW / 2 + d && riverDist(MAP, wx, wy) > MAP.riverW / 2 + d && !near(MAP.bases, x, y, MAP.baseR / 2 + d / 2 + 20) && !near(camps, x, y, 44 + d / 3); };
  // grass, then the jungle a shade darker away from the lanes and the river
  const GRASS = [[3, 0], [4, 0], [5, 0], [4, 1], [4, 2], [4, 3]];
  if (art) { for (let y = 0; y < BH; y += 16) { if (y % 512 === 496) yield; for (let x = 0; x < BW; x += 16) { const q = GRASS[ri(GRASS.length)]; g.drawImage(SV, q[0] * 16, q[1] * 16, 16, 16, x, y, 16, 16); } } }
  else { g.fillStyle = '#5aa84a'; g.fillRect(0, 0, BW, BH); for (let i = 0; i < 20000; i++) { g.fillStyle = ['#66b455', '#519c43', '#6cbc5c', '#4e9440'][ri(4)]; g.fillRect(ri(BW), ri(BH), 2, 2); } }
  yield; yield* layerG(function (mg) { mg.fillRect(0, 0, BW, BH); mg.globalCompositeOperation = 'destination-out'; lanes(mg, MAP.laneW / 2 + 90); river(mg, MAP.riverW / 2 + 80); MAP.bases.forEach(function (b) { mg.beginPath(); mg.arc(H2(b.x), H2(b.y), MAP.baseR / 2 + 70, 0, 6.2832); mg.fill(); }); }, 'rgb(16,64,28)', 0.16);
  yield; // wild flowers by the lanes and the river
  if (art) for (let i = 0; i < 900; i++) { const x = ri(BW), y = ri(BH), wx = x * 2, wy = y * 2, dl = laneNear(MAP, wx, wy); if (dl < MAP.laneW / 2 + 10 || dl > MAP.laneW / 2 + 160 || riverDist(MAP, wx, wy) < MAP.riverW / 2 + 20 || near(MAP.bases, x, y, MAP.baseR / 2 + 10)) continue; const r = R() < 0.3 ? SVR.flowers[ri(5)] : SVR.tiny[ri(5)]; g.drawImage(SV, r[0], r[1], r[2], r[3], x - (r[2] >> 1), y - r[3], r[2], r[3]); }
  yield; // camps: trampled dirt ringed with rocks
  const SK = art && stackOn(); // the trees, bushes and stones as models (stkProp), the thickets' trees at least 15 pixels apart
  const props = [], push = function (im, r, x, y, flip) { if (SK && stkProp(c, r, x, y)) return; props.push([Math.round(y), im, r, Math.round(x), flip]); }, tprops = [], pushT = function (im, r, x, y, flip) { if (SK && stkProp(c, r, x, y, 15)) return; tprops.push([Math.round(y), im, r, Math.round(x), flip]); }; // tprops: the thickets, on a layer of their own that sways (drawTrees)
  const dirtFill = tile(10, 2, '#c9b083');
  camps.forEach(function (cp) { if (cp.sz === 'boss' || cp.sz === 'crab') return; const x = H2(cp.x), y = H2(cp.y), w = cp.sz === 'big' ? 46 : 38;
    layer(function (mg) { mg.beginPath(); mg.ellipse(x, y, w, w * 0.7, 0, 0, 6.2832); mg.fill(); for (let i = 0; i < 9; i++) { const a = i * 0.7 + R(); mg.beginPath(); mg.arc(x + Math.cos(a) * w * 0.95, y + Math.sin(a) * w * 0.65, 4 + R() * 6, 0, 6.2832); mg.fill(); } }, dirtFill, 1, [x - w - 14, y - w - 14, x + w + 14, y + w + 14]);
    if (art) for (let i = 0; i < 4; i++) { const a = i * 1.57 + R(); push(SV, SVR.rocks[ri(4)], x + Math.cos(a) * (w + 8), y + Math.sin(a) * (w * 0.7 + 6) + 6); } });
  // the river: sandy banks, then water
  yield; yield* layerG(function (mg) { river(mg, MAP.riverW / 2 + 22); }, art ? '#d8c08a' : '#c9b083');
  yield; yield* layerG(function (mg) { river(mg, MAP.riverW / 2 + 12); }, '#b89c64', 0.5);
  yield; yield* layerG(function (mg) { river(mg, MAP.riverW / 2); }, tile(12, 1, '#3f8fd0'), art ? 0.62 : 0.8); // shallow: the sandy bed shows through, and anyone can wade across
  if (art) for (let i = 0; i < 260; i++) { const k = 60 + R() * (BW * 1.414 - 120), o = (R() - 0.5) * (MAP.riverW / 2 - 8), x = Math.round(k * 0.7071 + o * 0.7071), y = Math.round(k * 0.7071 - o * 0.7071); // pebbles on the bed, reeds by the banks
    if (!waterAt(MAP, x * 2, y * 2)) continue; if (R() < 0.7) { const r = SVR.pebbles[ri(2)]; g.globalAlpha = 0.8; g.drawImage(SV, r[0], r[1], r[2], r[3], x - (r[2] >> 1), y - r[3], r[2], r[3]); g.globalAlpha = 1; }
    else { g.fillStyle = '#4c8a3a'; g.fillRect(x, y - 4, 1, 4); g.fillRect(x + 2, y - 5, 1, 5); g.fillStyle = '#7cc062'; g.fillRect(x + 2, y - 5, 1, 1); } }
  // the lanes: a dark rim, then the road, with pebbles
  yield; yield* layerG(function (mg) { lanes(mg, MAP.laneW / 2 + 8); }, '#7a5c38');
  yield; yield* layerG(function (mg) { lanes(mg, MAP.laneW / 2); }, dirtFill);
  if (art) for (let i = 0; i < 160; i++) { const L = MAP.lanes[ri(3)], p = lanePoint(L, R() * L.len, (R() - 0.5) * MAP.laneW * 0.8); const r = SVR.pebbles[ri(2)]; g.drawImage(SV, r[0], r[1], r[2], r[3], Math.round(H2(p.x)), Math.round(H2(p.y)), r[2], r[3]); }
  // tall grass: a ragged patch of dark blades, lighter tips catching the light
  if (MAP.brush) { const tg = document.createElement('canvas'); tg.width = 12; tg.height = 10; const q = tg.getContext('2d'); q.fillStyle = '#2c6e30'; q.fillRect(0, 0, 12, 10);
    [[1, 2, 6], [4, 0, 7], [7, 3, 5], [10, 1, 6]].forEach(function (b) { q.fillStyle = '#1f5524'; q.fillRect(b[0] + 1, b[1] + 2, 1, b[2]); q.fillStyle = '#4c9a44'; q.fillRect(b[0], b[1], 1, b[2]); q.fillStyle = '#7cc062'; q.fillRect(b[0], b[1], 1, 1); });
    const fill = fillOf(g, tg);
    const bb = MAP.brush.reduce(function (q, b) { return [Math.min(q[0], H2(b.x - b.rx)), Math.min(q[1], H2(b.y - b.ry)), Math.max(q[2], H2(b.x + b.rx)), Math.max(q[3], H2(b.y + b.ry))]; }, [BW, BH, 0, 0]);
    yield; yield* layerG(function (mg) { MAP.brush.forEach(function (b) { mg.beginPath(); mg.ellipse(H2(b.x), H2(b.y), H2(b.rx), H2(b.ry), 0, 0, 6.2832); mg.fill(); for (let a = 0; a < 6.28; a += 0.5) { mg.beginPath(); mg.arc(H2(b.x + Math.cos(a) * b.rx), H2(b.y + Math.sin(a) * b.ry), 3 + R() * 4, 0, 6.2832); mg.fill(); } }); }, fill, 1, [bb[0] - 12, bb[1] - 12, bb[2] + 12, bb[3] + 12]); }
  yield; // boardwalks where the lanes cross the river, painted a pixel at a time: boards across the road, their ends shadowed (no
  // rails: the river is shallow, and anyone may step off into it)
  MAP.lanes.forEach(function (L) {
    for (let i = 0; i < L.segs.length; i++) { const q = L.segs[i], den = q.ux - q.uy; if (Math.abs(den) < 1e-6) continue; const t = (q.ay - q.ax) / den; if (t < 0 || t > q.len) continue; // where x = y on this segment
      const cx = H2(q.ax + q.ux * t), cy = H2(q.ay + q.uy * t), hl = (MAP.riverW / 2 + 30) / 2, hw = (MAP.laneW / 2 + 6) / 2, ext = Math.ceil(hl + hw);
      for (let y = -ext; y <= ext; y++) for (let x = -ext; x <= ext; x++) { const u = x * q.ux + y * q.uy, v = x * q.nx + y * q.ny; if (Math.abs(u) > hl || Math.abs(v) > hw) continue;
        const end = Math.abs(v) > hw - 1.5, k = Math.floor((u + hl) / 5), seam = ((u + hl) % 5) < 1;
        g.fillStyle = end ? '#6a4422' : seam ? '#4a2e16' : k % 2 ? '#a8723e' : '#9a6838'; g.fillRect(Math.round(cx + x), Math.round(cy + y), 1, 1); } } });
  // the boss dens: a rocky hollow on the river between two old standing stones
  bosses.forEach(function (b) { const x = Math.round(H2(b.x)), y = Math.round(H2(b.y));
    layer(function (mg) { mg.beginPath(); mg.arc(x, y + 6, 58, 0, 6.2832); mg.fill(); }, tile(10, 2, '#a8946a'), 1, [x - 62, y - 56, x + 62, y + 68]);
    if (art) g.drawImage(SV, 0, 112, 96, 64, x - 47, y - 38, 96, 64); });
  // the buff camps: a ring of glowing stones, blue or red
  MAP.camps.forEach(function (c) { if (!c.buff) return; const x = Math.round(H2(c.x)), y = Math.round(H2(c.y)), col = c.buff === 'blue' ? ['#2a5a9a', '#7cc8ff'] : ['#8a2a1a', '#ff7a5a'];
    for (let i = 0; i < 12; i++) { const a = i * 0.5236, sx = Math.round(x + Math.cos(a) * 34), sy = Math.round(y + 6 + Math.sin(a) * 20); g.fillStyle = '#3a3a3a'; g.fillRect(sx - 3, sy - 2, 6, 5); g.fillStyle = col[0]; g.fillRect(sx - 2, sy - 2, 4, 3); g.fillStyle = col[1]; g.fillRect(sx - 1, sy - 2, 2, 1); } });
  yield; if (art) paintBases(g, CS, CP); else MAP.bases.forEach(function (b, t) { g.fillStyle = t ? '#5a1f2a' : '#1f3a6a'; pdisc(g, Math.round(H2(b.x)), Math.round(H2(b.y)), Math.round(MAP.baseR / 2)); g.fillStyle = TEAMC[t]; pdisc(g, Math.round(H2(b.x)), Math.round(H2(b.y)), 12); });
  // forest: the thickets (js/maps.js buildWalls). Each blocked cell is first filled with deep shade, its edge darkened and
  // the open ground below it shadowed; then trees, each only where the whole of it stands on blocked cells (a few art
  // pixels of leaves may hang over), so where the forest is drawn is where nobody can walk. Where a tall tree would hang
  // over open ground a smaller one stands, or a bush, or a boulder; bushes alone grow on the open ground beside them.
  // v124: with the 3D trees (SK) the floor is leaf litter, not a flat fill, and each thicket's outer corners are rounded,
  // their soft edge cut to whole pixels by the dither, so a thicket is not a stack of squares; undergrowth lines its
  // open edges (below). Their own random numbers (Math.random, a hash), so the trees stand where they always did.
  const W = MAP.walls, C = W.C / 2, op = function (cx, cy) { return cx >= 0 && cy >= 0 && cx < W.cols && cy < W.rows && !W.g[cy * W.cols + cx]; };
  if (SK) {
    const RC = Math.round(C * 0.32);
    const shape = function (mg, e) { for (let cy = 0; cy < W.rows; cy++) for (let cx = 0; cx < W.cols; cx++) { if (op(cx, cy)) continue;
      const oL = op(cx - 1, cy), oR = op(cx + 1, cy), oT = op(cx, cy - 1), oB = op(cx, cy + 1), x0 = cx * C + (oL ? e : 0), y0 = cy * C + (oT ? e : 0), x1 = (cx + 1) * C - (oR ? e : 0), y1 = (cy + 1) * C - (oB ? e : 0), r = RC - e;
      const tl = oL && oT ? r : 0, tr = oR && oT ? r : 0, br = oR && oB ? r : 0, bl = oL && oB ? r : 0;
      mg.beginPath(); mg.moveTo(x0 + tl, y0); mg.lineTo(x1 - tr, y0); if (tr) mg.arcTo(x1, y0, x1, y0 + tr, tr); mg.lineTo(x1, y1 - br); if (br) mg.arcTo(x1, y1, x1 - br, y1, br);
      mg.lineTo(x0 + bl, y1); if (bl) mg.arcTo(x0, y1, x0, y1 - bl, bl); mg.lineTo(x0, y0 + tl); if (tl) mg.arcTo(x0, y0, x0 + tl, y0, tl); mg.closePath(); mg.fill(); } };
    const lit = document.createElement('canvas'); lit.width = lit.height = 24; const lq = lit.getContext('2d'); lq.fillStyle = '#1d4a24'; lq.fillRect(0, 0, 24, 24);
    for (let i = 0; i < 70; i++) { const v = Math.random(); lq.fillStyle = v < 0.45 ? '#183f1f' : v < 0.85 ? '#22522a' : '#2c6232'; lq.fillRect((Math.random() * 24) | 0, (Math.random() * 24) | 0, v < 0.85 ? 1 : 2, 1); }
    const box = [0, 0, BW, BH];
    // the shade they cast on the ground below (soft: a shadow), their dark rim (cut to pixels: the one pass over the whole
    // map that reads it back, the slow part on a phone), and the floor within it
    mg.setTransform(1, 0, 0, 1, 0, 0); mg.globalAlpha = 1; mg.globalCompositeOperation = 'source-over'; mg.clearRect(0, 0, BW, BH); mg.fillStyle = '#0a1e0c';
    mg.translate(0, 6); shape(mg, -1); mg.setTransform(1, 0, 0, 1, 0, 0); mg.globalCompositeOperation = 'destination-out'; shape(mg, 0); mg.globalCompositeOperation = 'source-over';
    g.globalAlpha = 0.24; g.drawImage(m, 0, 0); g.globalAlpha = 1;
    yield; yield* layerG(function (mg) { shape(mg, 0); }, '#163a1c', 1, box);
    g.fillStyle = g.createPattern(lit, 'repeat'); shape(g, 2);
  } else
    for (let cy = 0; cy < W.rows; cy++) for (let cx = 0; cx < W.cols; cx++) { if (op(cx, cy)) continue; const x = cx * C, y = cy * C;
      g.fillStyle = '#1d4a24'; g.fillRect(x, y, C, C); g.fillStyle = '#163a1c';
      if (op(cx, cy - 1)) g.fillRect(x, y, C, 2); if (op(cx - 1, cy)) g.fillRect(x, y, 2, C); if (op(cx + 1, cy)) g.fillRect(x + C - 2, y, 2, C);
      if (op(cx, cy + 1)) { g.fillRect(x, y + C - 2, C, 2); g.fillStyle = 'rgba(10,30,12,.28)'; g.fillRect(x, y + C, C, 4); g.fillStyle = 'rgba(10,30,12,.14)'; g.fillRect(x, y + C + 4, C, 3); } }
  const solid = function (x0, y0, x1, y1) { const lim = 4; return blockedAt(MAP, (x0 + lim) * 2, (y0 + lim) * 2) && blockedAt(MAP, (x1 - lim) * 2, (y0 + lim) * 2) && blockedAt(MAP, (x0 + lim) * 2, (y1 - 1) * 2) && blockedAt(MAP, (x1 - lim) * 2, (y1 - 1) * 2) && blockedAt(MAP, ((x0 + x1) / 2) * 2, (y1 - 1) * 2); };
  // v117: the thickets read as wallpaper (a 13 x 11 grid, ±3/±2 jitter, green and teal trees mixed at random). Each row now
  // starts at its own offset, the trees stray further, half are mirrored (the sheet lights them from above), and the
  // colours grow in groves: a slow wave over the map picks the green pair or the teal pair, so a thicket has a few
  // patches rather than confetti.
  const grove = function (x, y) { return Math.sin(x / 47 + 1.3) * Math.cos(y / 39 - 0.4) + Math.sin((x - y) / 83) * 0.6 > 0.15; };
  for (let y = 4, n = 0; y < BH + 20; y += 11) { if (++n % 12 === 0) yield; for (let x = ri(13) - 13; x < BW + 12; x += 11 + ri(5)) {
    const jx = x + ri(9) - 4, jy = y + ri(7) - 3, wall = blockedAt(MAP, jx * 2, jy * 2), q = R(), tr = SVR.trees[(grove(jx, jy) ? 2 : 0) + ri(2)], fl = R() < 0.5;
    if (wall) { if (!art) { g.fillStyle = '#2b6230'; pdisc(g, jx, jy, 9); g.fillStyle = '#3d8a3f'; pdisc(g, jx - 2, jy - 3, 6); continue; }
      if (near(MAP.bases, jx, jy, MAP.baseR / 2 + 24)) continue; // nothing over the base's plaza
      if (q > 0.1 && solid(jx - 16, jy - 26, jx + 16, jy + 14)) pushT(SV, tr, jx, jy + 14, fl);
      else if (solid(jx - 13, jy - 20, jx + 13, jy + 8)) pushT(SV, SVR.small, jx, jy + 8, fl);
      else if (q < 0.04 && solid(jx - 28, jy - 30, jx + 28, jy + 12)) pushT(CP, CPR.boulder, jx, jy + 12);
      else if (solid(jx - 7, jy - 10, jx + 7, jy + 4)) pushT(SV, SVR.bush, jx, jy + 4); }
    else if (art && q < 0.05 && clearOf(jx, jy, 40) && blockedAt(MAP, jx * 2 + 70, jy * 2) !== blockedAt(MAP, jx * 2 - 70, jy * 2)) push(SV, SVR.bush, jx, jy);
  } }
  // v124: undergrowth along each thicket's open edges, its foot a few pixels inside, so the bushes hang over the edge and
  // hide its line; at the bottom (in front) closest, at the top (behind the crowns) sparsest
  if (SK) { let hs = 91; const rr = function () { hs = (hs * 16807) % 2147483647; return hs / 2147483647; };
    for (let cy = 0; cy < W.rows; cy++) for (let cx = 0; cx < W.cols; cx++) { if (op(cx, cy)) continue; const x = cx * C, y = cy * C;
      const sides = [[op(cx, cy + 1), 0, 9], [op(cx - 1, cy), 1, 11], [op(cx + 1, cy), 2, 11], [op(cx, cy - 1), 3, 15]];
      for (let k = 0; k < 4; k++) { if (!sides[k][0]) continue; const sd = sides[k][1], gap = sides[k][2];
        for (let t = 2 + rr() * 6; t < C - 1; t += gap + rr() * 5) { const j = rr() * 2;
          const X = sd === 0 || sd === 3 ? x + t : sd === 1 ? x + 5 + j : x + C - 5 - j, Y = sd === 0 ? y + C - 3 - j : sd === 3 ? y + 5 + j : y + t;
          if (near(MAP.bases, X, Y, MAP.baseR / 2 + 24)) continue; push(SV, SVR.bush, X, Y); } } } }
  // the lanterns by each nexus and the dens' standing stones, where the simulation keeps Pokémon out of them (js/maps.js buildProps)
  if (art) MAP.decor.forEach(function (d) { if (d.dec === 'lan') push(CP, CPR.lantern, H2(d.x), H2(d.y)); else if (d.dec === 'rune') push(CP, CPR.rune[d.team], H2(d.x), H2(d.y)); });
  const drawP = function (q, p) { const r = p[2], X = Math.round(p[3] - r[2] / 2); if (p[4]) q.setTransform(-1, 0, 0, 1, 2 * X + r[2], 0); q.drawImage(p[1], r[0], r[1], r[2], r[3], X, Math.round(p[0] - r[3]), r[2], r[3]); if (p[4]) q.setTransform(1, 0, 0, 1, 0, 0); };
  yield; if (SK) yield* stkShadowsG(c, g); yield;
  props.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (p) { drawP(g, p); });
  yield; if (art) treeLayer(c, tprops, drawP);
  yield; // open water the river animation may draw over (js/main.js drawRiver), in 32-unit cells
  // The cells only need to cover the water: the waves are cut to the river's own wobbling outline (c.wclip, in map units),
  // so its banks run smooth along the diagonal instead of in 32-unit steps. Lanes and the dens still keep whole cells clear.
  c.water = []; const wh = (MAP.riverW / 2 - 6) / 2 * Math.SQRT1_2, dry = function (x, y) { return laneNear(MAP, x, y) < MAP.laneW / 2 + 24 || MAP.camps.some(function (q) { return q.sz === 'boss' && Math.hypot(q.x - x, q.y - y) < 150; }); };
  for (let y = 0; y < MAP.H; y += 32) for (let x = 0; x < MAP.W; x += 32) if (riverDist(MAP, x + 16, y + 16) < MAP.riverW / 2 + 40 && !dry(x, y) && !dry(x + 32, y) && !dry(x, y + 32) && !dry(x + 32, y + 32)) c.water.push(x, y);
  if (typeof Path2D === 'function') { const P = new Path2D(), L = [], Rt = []; for (let k = -40; k <= BW + 40; k += 30) { const wob = Math.sin(k / 70) * 6; L.push([(k + wob + wh) * 2, (k - wob - wh) * 2]); Rt.push([(k + wob - wh) * 2, (k - wob + wh) * 2]); } L.concat(Rt.reverse()).forEach(function (q, i) { if (i) P.lineTo(q[0], q[1]); else P.moveTo(q[0], q[1]); }); P.closePath(); c.wclip = P; }
  c.proc = !art; return c;
}

// ----- input -----
// What your attack hits, as in Wild Rift:
// - the Poké Ball button (Z) goes for the minion or wild Pokémon your hit would finish, else the weakest one near you;
// - the tower button (X) goes for the enemy's front tower;
// - on a computer, clicking a unit locks onto it, and holding C attacks only Pokémon;
// - otherwise the nearest enemy Pokémon in reach, or the weakest one if that setting is on, then the nearest anything.
// t: the unit, or null to leave it to the rules; only: what else the attack may hit; walk: walk to it when out of reach.
function attackTarget(H) {
  const R = H.range, fine = function (w) { return w && !w.dead && targetable(w) && w.team !== H.team && !hidden(S, H.team, w); }; // not an enemy hidden in tall grass
  if (held.lh) { let best = null, bk = 1e9; for (let i = 0; i < S.units.length; i++) { const w = S.units[i]; if (!fine(w) || (w.k !== 'min' && w.k !== 'wild')) continue; const d = dist(H, w) - w.r; if (d > R + 160) continue; const k = (w.hp <= basicMin(H, w) ? 0 : 1e5) + w.hp + d * 0.5; if (k < bk) { bk = k; best = w; } } return { t: best, only: 'pick', walk: true }; }
  if (held.tw) { const f = hittable(S, H)[0]; return { t: f && dist(H, f) - f.r < R + 260 ? f : null, only: 'pick', walk: true }; }
  if (held.focus) { const f = unitById(held.focus); if (fine(f) && dist(H, f) < 900) return { t: f, only: 'pick', walk: true }; held.focus = 0; }
  if (st.weak) { let best = null; for (let i = 0; i < S.mons.length; i++) { const w = S.mons[i]; if (fine(w) && dist(H, w) - w.r < R && (!best || w.hp / w.mhp < best.hp / best.mhp)) best = w; } if (best) return { t: best, only: held.mon ? 'mon' : '', walk: false }; }
  return { t: held.mon ? pickTarget(S, H, R, true, true) : null, only: held.mon ? 'mon' : '', walk: false };
}
function playerInput() {
  const H = S.human;
  let mx = held.rt - held.lf, my = held.dn - held.up; const kl = Math.hypot(mx, my); if (kl > 1) { mx /= kl; my /= kl; }
  if (!kl) { mx = held.sx; my = held.sy; }
  // Pressed moves queue (two at most): each waits up to half a second for the one before it to finish, so Q then E fires both,
  // and leaves the queue once it has started or can't be used.
  if (!held.pick && held.pickQ && held.pickQ.length) held.pick = held.pickQ.shift(); // the moves chosen on a duel's VS screen, one a frame
  const Q = held.casts; while (Q.length && (Q[0].t-- <= 0 || (Q[0].s === 2 ? !H.ultOn || H.ult < 100 : !H.mv[Q[0].s] || H.cds[Q[0].s] > 0))) Q.shift();
  if (held.basicT > 0 && H.basicN !== held.basicN) held.basicT = 0; // a tapped attack waits for the next swing, then stops
  const inp = { shop: S.mode === 'duel' && S.intro > 0 && !$('shop').classList.contains('hid'), mx: mx, my: my, basic: held.basic || held.basicT > 0 || held.lh || held.tw || (st.auto && !H.dead && !H.recall && held.recT <= 0), cast: Q.length && !held.pick ? Q[0].s : -1, aim: null, recall: held.recT > 0, pick: held.pick, target: 0, only: '', buy: held.buy, sell: held.sell, ping: held.ping }; held.buy = ''; held.sell = -1; held.ping = null;
  if (held.ff) { held.ff = false; inp.ff = true; } // agreed to surrender
  if (held.item) { held.item = 0; if (!H.dead && H.biCd > 0) toast(BITEMS[H.bi].n + ' recharges in ' + Math.ceil(H.biCd / 60) + ' s'); else inp.item = true; }
  if (held.smite) { held.smite = 0; const t = H.pet ? smiteTarget(S, H, false) : null; if (t) inp.smite = t.id; else if (H.pet && !(H.smiteCd > 0)) toast('Nothing in reach to Smite'); } // the best target in reach (game.js smiteTarget)
  if (inp.basic) { const T = attackTarget(H); inp.only = T.only; if (T.t) { inp.target = T.t.id; const d = dist(H, T.t) - T.t.r; if (T.walk && d > H.range && !mx && !my) { let gx = T.t.x, gy = T.t.y; if (MAP.walls) { WK.x = H.x; WK.y = H.y; WK.r = H.r; const p = route(S, WK, gx, gy); gx = p.x; gy = p.y; } const l = Math.hypot(gx - H.x, gy - H.y) || 1; inp.mx = (gx - H.x) / l; inp.my = (gy - H.y) / l; } } } // walk into reach, around thickets and deep water
  if (held.basicT > 0) held.basicT--;
  if (held.recT > 0) { if (mx || my || H.dead || H.recall) held.recT = 0; else if (!(H.cast || H.flurry || H.dash || H.beam || H.air)) held.recT--; } // a recall tapped mid-move waits for it to end; walking drops it
  held.pick = null;
  if (inp.cast >= 0 && Q[0].aim) inp.aim = Q[0].aim; // dragged on its button
  else if (useMouse && mouseAim && inp.cast >= 0) { const wx = (mouseAim.x - vw / 2) / zoom + camX, wy = (mouseAim.y - vh / 2) / zoom + camY, dx = wx - H.x, dy = wy - (H.y - 14), d = Math.hypot(dx, dy); if (d > 6) inp.aim = { x: dx / d, y: dy / d, d: d }; }
  else if (inp.cast >= 0) { const mv = inp.cast === 2 ? H.ultMv : H.mv[inp.cast], kx = (held.rt ? 1 : 0) - (held.lf ? 1 : 0), ky = (held.dn ? 1 : 0) - (held.up ? 1 : 0); // keyboard only: a dash, leap, blink, Fly or Dig goes the way you hold, so it can get you out (v117)
    if (mv && (kx || ky) && MOBK[mv.k]) { const l = Math.hypot(kx, ky); inp.aim = { x: kx / l, y: ky / l, d: mv.q.reach || 200 }; } }
  return inp;
}
const WK = { x: 0, y: 0, r: 0, way: null }; // where the walk to a target last found its path (game.js route)
const MOBK = { dash: 1, leap: 1, blink: 1, air: 1, burrow: 1 };
function press(s, aim) { const Q = held.casts, o = Q.find(function (x) { return x.s === s; }); if (o) { if (aim) o.aim = aim; return; } if (Q.length >= 2) Q.pop(); Q.push({ s: s, t: 30, aim: aim }); if (Q.length > 1) Q[1].t = 60; }
// Move buttons: a tap casts on release, aimed at the nearest enemy. Dragging aims instead, from wherever the thumb went down:
// past AIM_DZ pixels an arrow or circle on the map shows where the move will go, and letting go casts it there. How far you
// drag is how far a move that lands on a spot goes, and full reach is never further than the screen lets you drag in that
// direction, so a button by the edge aims as well as any other. Dragging back to where you started cancels.
const AIM_DZ = 16;
function tapAttack() { const H = S && S.human; held.basic = true; held.basicT = H ? Math.max(6, H.basicCd + 4) : 6; held.basicN = H ? H.basicN : 0; } // a tap between swings still swings
function bindAim(i) {
  const b = $('m' + i); let pid = null, x0 = 0, y0 = 0, A = null;
  const room = function (ux, uy) { const W = window.innerWidth, Hh = window.innerHeight; let t = 1e9; if (ux > 0.01) t = Math.min(t, (W - 2 - x0) / ux); if (ux < -0.01) t = Math.min(t, (x0 - 2) / -ux); if (uy > 0.01) t = Math.min(t, (Hh - 2 - y0) / uy); if (uy < -0.01) t = Math.min(t, (y0 - 2) / -uy); return t; };
  const upd = function (e) {
    const dx = e.clientX - x0, dy = e.clientY - y0, d = Math.hypot(dx, dy);
    if (!A) { if (d <= AIM_DZ) return; A = { s: i, x: 0, y: 0, k: 0, cancel: false }; }
    aimUI = A; A.cancel = d <= AIM_DZ;
    if (!A.cancel) { A.x = dx / d; A.y = dy / d; const full = clamp(room(A.x, A.y) - 12, AIM_DZ + 20, 90); A.k = clamp((d - AIM_DZ) / (full - AIM_DZ), 0.08, 1); }
    b.classList.toggle('aim', !A.cancel); b.classList.toggle('cancel', A.cancel);
  };
  b.addEventListener('pointerdown', function (e) { e.preventDefault(); audio(); if (pid !== null) finish(false); pid = e.pointerId; try { b.setPointerCapture(pid); } catch (err) { } if (e.pointerType !== 'mouse') useMouse = false; x0 = e.clientX; y0 = e.clientY; A = null; b.classList.add('dn'); }); // a press still open was never let go of: drop it
  b.addEventListener('pointermove', function (e) { if (e.pointerId === pid && e.pointerType !== 'mouse') upd(e); });
  const end = function (e, ok) { if (e.pointerId === pid) finish(ok); };
  const finish = function (ok) {
    if (pid === null) return; pid = null; b.classList.remove('dn', 'aim', 'cancel');
    const a = A; A = null; if (aimUI === a) aimUI = null; // another button's aim, if any, shows again when it next moves
    if (!ok || paused || (a && a.cancel)) return;
    if (!a) press(i); else press(i, { x: a.x, y: a.y, d: aimDist(i, a.k) });
  };
  b.addEventListener('pointerup', function (e) { end(e, true); }); b.addEventListener('pointercancel', function (e) { end(e, false); }); b.addEventListener('lostpointercapture', function (e) { end(e, true); });
  presses.push(finish);
}
function aimMove(i) { const H = S && S.human; return !H ? null : i === 2 ? (H.ultOn ? H.ultMv : null) : H.mv[i]; }
// How far a dragged move goes: moves that land on a spot go as far as the drag says, up to their reach; the rest only need a direction.
function aimDist(i, k) { const mv = aimMove(i); if (!mv) return 0; const q = mv.q, P = mv.k === 'leap' || mv.k === 'air' || mv.k === 'burrow' || mv.k === 'rain' || mv.k === 'blink' || mv.k === 'wall'; return P ? Math.max(40, k * (q.reach || q.range)) : 0; }
// The aim being dragged, drawn on the map with a dark pixel shadow so it shows on any ground: red while it would be cancelled.
function drawAim() {
  if (!aimUI || S.human.dead) return; const mv = aimMove(aimUI.s); if (!mv) return;
  const H = S.human, q = mv.q, k = mv.k, ax = aimUI.x, ay = aimUI.y, col = aimUI.cancel ? '#ff4a4a' : '#b8ecff';
  const D = aimDist(aimUI.s, aimUI.k), r = q.r || 120, a = Math.atan2(ay, ax), L = k === 'beam' ? q.len : k === 'erupt' ? 60 + q.n * 64 : k === 'dash' ? q.spd * q.t : q.range;
  const shape = function (x, y, fill) {
    if (q.range > 5000 || k === 'rally') pxCircle(ctx, x, y + 2, 44, 2, [8, 6, S.t]); // on itself
    else if (k === 'nova') { pxCircle(ctx, x, y, q.r, 2, [8, 6, S.t]); if (fill) { ctx.globalAlpha = 0.14; pxOval(ctx, x, y, Math.round(q.r / 2), Math.round(q.r / 2)); } }
    else if (k === 'wall') { // a row of rocks across the aim
      const tx = x + ax * D, ty = y + ay * D, al = ctx.globalAlpha;
      ctx.globalAlpha = al * 0.45; pxCircle(ctx, x, y, q.reach, 1, [4, 10]); ctx.globalAlpha = al; pxLine(ctx, x, y - 8, tx, ty, 2, [6, 6]);
      for (let i = 0; i < q.n; i++) { const o = (i - (q.n - 1) / 2) * q.gap; pxCircle(ctx, tx - ay * o, ty + ax * o, q.r, 2); }
    }
    else if (k === 'leap' || k === 'air' || k === 'burrow' || k === 'rain' || k === 'blink') {
      const tx = x + ax * D, ty = y + ay * D, al = ctx.globalAlpha;
      ctx.globalAlpha = al * 0.45; pxCircle(ctx, x, y, q.reach || q.range, 1, [4, 10]); ctx.globalAlpha = al;
      pxLine(ctx, x, y - 8, tx, ty, 2, [6, 6]); pxCircle(ctx, tx, ty, r, 2); if (fill) { ctx.globalAlpha = 0.18; pxOval(ctx, tx, ty, Math.round(r / 2), Math.round(r / 2)); }
    } else if (k === 'cone') { [a - q.half, a + q.half].forEach(function (b) { pxLine(ctx, x, y - 10, x + Math.cos(b) * q.range, y - 10 + Math.sin(b) * q.range, 2); }); pxCircle(ctx, x, y - 10, q.range, 2, null, a - q.half, a + q.half); }
    else { const ex = x + ax * L, ey = y - 12 + ay * L; pxLine(ctx, x + ax * 20, y - 12 + ay * 20, ex, ey, k === 'beam' || mv.ult ? 4 : 3); [a + 2.5, a - 2.5].forEach(function (b) { pxLine(ctx, ex, ey, ex + Math.cos(b) * 22, ey + Math.sin(b) * 22, 3); }); } // a line out to its reach, with an arrowhead
  };
  ctx.fillStyle = '#0c1424'; ctx.globalAlpha = 0.55; shape(H.x, H.y + 2, false); // the shadow, a pixel lower
  ctx.fillStyle = col; ctx.globalAlpha = 0.95; shape(H.x, H.y, true);
  ctx.globalAlpha = 1;
}
function bindBtn(id, fn, up2) {
  const b = $(id); let pid = null;
  const finish = function () { if (pid === null) return; pid = null; b.classList.remove('dn'); if (up2) up2(); }, up = function (e) { if (e.pointerId === pid) finish(); };
  b.addEventListener('pointerdown', function (e) { e.preventDefault(); audio(); if (pid !== null) finish(); pid = e.pointerId; try { b.setPointerCapture(pid); } catch (err) { } if (e.pointerType !== 'mouse') useMouse = false; b.classList.add('dn'); fn(); });
  b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
  presses.push(finish);
}
// Every button and the stick track the finger pressing them and wait for it to lift. Phones sometimes never say a finger
// lifted (a touch cut short by the system, two fingers lifted together), which used to leave a button pressed and deaf for
// the rest of the match. So a new press on a button replaces one it still thinks is held, a lost pointer capture counts as
// lifting, and shortly after no finger is on the screen, or when the page loses focus, everything still pressed is let go.
// With Auto-attack on, the minion and tower buttons stay lit while switched on.
function latchShow() { ['lh', 'tw'].forEach(function (k) { const b = $(k); if (!b) return; b.classList.toggle('lit', !!(st.auto && held[k])); if (st.auto) b.setAttribute('aria-pressed', held[k] ? 'true' : 'false'); else b.removeAttribute('aria-pressed'); }); }
const presses = [];
function releaseAll(ok) { presses.forEach(function (f) { f(ok); }); }
function bindInput() {
  for (let i = 0; i < 3; i++) bindAim(i);
  bindBtn('basic', tapAttack, function () { held.basic = false; });
  bindBtn('rec', function () { held.recT = 8; });
  bindBtn('smb', function () { held.smite = 1; });
  bindBtn('itb', function () { held.item = 1; });
  // with Auto-attack on, the minion and tower buttons switch on and off instead of being held
  const latch = function (k) { return [function () { if (st.auto) { held[k] = !held[k]; if (held[k]) { held[k === 'lh' ? 'tw' : 'lh'] = false; held.mon = false; } latchShow(); } else held[k] = true; }, function () { if (!st.auto) held[k] = false; }]; };
  bindBtn('lh', latch('lh')[0], latch('lh')[1]); bindBtn('tw', latch('tw')[0], latch('tw')[1]);
  // The stick: a thumb anywhere in the lower corner on its side (#szone, sized in layoutZone) moves it there, so a thumb that
  // lands a little off still steers; letting go sends it home.
  const stick = $('stick'), knob = $('knob'), zone = $('szone'); let sid = null, scx = 0, scy = 0;
  const mv = function (e) { const dx = e.clientX - scx, dy = e.clientY - scy, d = Math.hypot(dx, dy), m = stick.offsetWidth / 2 - 14, k = d > m ? m / d : 1; knob.style.transform = 'translate(' + dx * k + 'px,' + dy * k + 'px)'; const dz = d < 8 ? 0 : Math.min(1, d / m); held.sx = d ? dx / d * dz : 0; held.sy = d ? dy / d * dz : 0; };
  zone.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse') return canvasDown(e);
    e.preventDefault(); audio(); sid = e.pointerId; try { zone.setPointerCapture(sid); } catch (err) { } useMouse = false; // a new thumb takes the stick over, even if the last one was never seen to lift
    stick.style.transform = ''; const r = stick.getBoundingClientRect(), z = zone.getBoundingClientRect(), h = r.width / 2;
    scx = clamp(e.clientX, Math.max(z.left, 0) + h + 4, Math.min(z.right, window.innerWidth) - h - 4); scy = clamp(e.clientY, z.top + h, Math.min(z.bottom, window.innerHeight) - h - 4);
    stick.classList.add('on'); stick.style.transform = 'translate(' + (scx - (r.left + h)) + 'px,' + (scy - (r.top + h)) + 'px)'; mv(e);
  });
  zone.addEventListener('pointermove', function (e) { if (e.pointerId === sid) mv(e); else if (e.pointerType === 'mouse') canvasMove(e); });
  const stickOff = function () { if (sid === null) return; sid = null; held.sx = held.sy = 0; knob.style.transform = ''; stick.style.transform = ''; stick.classList.remove('on'); }, end = function (e) { if (e.pointerId === sid) stickOff(); };
  zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end); zone.addEventListener('lostpointercapture', end); presses.push(stickOff);
  // a quarter of a second after the last finger left the screen, anything still pressed missed its lift: let it go, without casting
  let nTouch = 0, healT = 0; const track = function (e) { nTouch = e.touches.length; if (!nTouch) { clearTimeout(healT); healT = setTimeout(function () { if (!nTouch) releaseAll(false); }, 250); } };
  ['touchstart', 'touchend', 'touchcancel'].forEach(function (t) { document.addEventListener(t, track, true); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) releaseAll(false); });
  // a touch anywhere shows the touch controls, even where the main pointer is a mouse or trackpad (a laptop with a touch screen)
  window.addEventListener('pointerdown', function (e) { lastIn = e.pointerType === 'touch' ? 'touch' : lastIn === 'touch' ? '' : lastIn; if (e.pointerType === 'touch' && !document.body.classList.contains('touch')) { document.body.classList.add('touch'); if (S) layoutZone(); } }, true);
  // a touch anywhere outside the open shop closes it, and still does what it touched (the stick, a move): v115
  window.addEventListener('pointerdown', function (e) { const sp = $('shop'); if (sp.classList.contains('hid') || sp.contains(e.target) || $('shopb').contains(e.target)) return; showShop(false); }, true);
  const KM = { q: 0, '1': 0, e: 1, '2': 1, r: 2, '3': 2 };
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && openSheets().length) { closeSheet(openSheets()[0]); e.preventDefault(); return; }
    if (e.key === 'Escape' && S && !$('shop').classList.contains('hid')) { showShop(false); e.preventDefault(); return; }
    if (!S || e.target.tagName === 'INPUT') return; const k = keyOf(keyLow(e));
    if (!$('coach').classList.contains('hid')) { if (!e.repeat) dismissCoach(); e.preventDefault(); return; }
    if (!$('vs').classList.contains('hid')) return;
    // With a panel open (the results, the pause menu, a surrender vote, the shop or an upgrade choice), Tab moves between its
    // buttons and Enter or Space presses the one Tab reached; otherwise Tab holds the scoreboard up.
    const sc = keyScope();
    if (k === 'tab' && sc) { e.preventDefault(); tabIn(sc, e.shiftKey); return; }
    if ((k === 'enter' || k === ' ') && sc && sc.contains(e.target) && e.target.matches('button:focus-visible')) return;
    if (S.over) return;
    if (k === 'tab') { e.preventDefault(); if (!e.repeat) showBoard(true); return; }
    const raw = keyLow(e), free = keyOf(raw) === raw && !KEYACT.some(function (a) { return a[0] === raw; }); // a key no action uses
    if (free && !e.repeat && voteOpen() && (raw === 'y' || raw === 'n')) { e.preventDefault(); audio(); answerVote(raw === 'y'); return; }
    if (free && !e.repeat && /^[jklh]$/.test(raw) && !$('upg').classList.contains('hid')) { const b = raw === 'h' ? $('upg').querySelector('button.keep') : $('upg').querySelectorAll('button:not(.keep)')['jkl'.indexOf(raw)]; e.preventDefault(); if (b) b.click(); return; } // v122: L, and H to keep
    if (k === 'i') { e.preventDefault(); if (!e.repeat) showShop($('shop').classList.contains('hid')); return; }
    if (k === 'w' || k === 'arrowup') held.up = 1; else if (k === 's' || k === 'arrowdown') held.dn = 1; else if (k === 'a' || k === 'arrowleft') held.lf = 1; else if (k === 'd' || k === 'arrowright') held.rt = 1;
    else if (k === 'g') { if (!e.repeat && !paused && MAP.river) { const H = S.human, at = useMouse && mouseAim ? { x: (mouseAim.x - vw / 2) / zoom + camX, y: (mouseAim.y - vh / 2) / zoom + camY } : { x: H.x, y: H.y }; held.ping = at; } } // ping where the cursor is
    else if (k in KM) { if (!e.repeat && !paused) press(KM[k]); } else if (k === ' ' || k === 'f') { if (!e.repeat && !paused) tapAttack(); } else if (k === 'z' || k === 'x' || k === 'c') { const h = { z: 'lh', x: 'tw', c: 'mon' }[k]; if (!st.auto) held[h] = true; else if (!e.repeat) { held[h] = !held[h]; if (held[h]) ['lh', 'tw', 'mon'].forEach(function (o) { if (o !== h) held[o] = false; }); latchShow(); /* one focus at a time, as the buttons do; C has no button, so it is said and shown (v117) */ if (h === 'mon') toast(held.mon ? 'Attacking Pokémon only' : 'Attacking anything in reach', 70); } } else if (k === 'b') { if (!paused) held.recT = 8; } else if (k === 'v') { if (!paused) held.smite = 1; } else if (k === 't') { if (!e.repeat && !paused) held.item = 1; } else if (k === 'p' || k === 'escape') togglePause(); else return;
    e.preventDefault();
  });
  window.addEventListener('keyup', function (e) { const k = keyOf(keyLow(e)); if (k === 'tab' && S) showBoard(false); if (k === 'w' || k === 'arrowup') held.up = 0; else if (k === 's' || k === 'arrowdown') held.dn = 0; else if (k === 'a' || k === 'arrowleft') held.lf = 0; else if (k === 'd' || k === 'arrowright') held.rt = 0; else if (k === ' ' || k === 'f') held.basic = false; else if (st.auto) return; else if (k === 'z') held.lh = false; else if (k === 'x') held.tw = false; else if (k === 'c') held.mon = false; });
  cv.addEventListener('pointermove', canvasMove); cv.addEventListener('pointerdown', canvasDown);
  // the Rift's minimap takes taps: a ping there (game.js ping)
  mini.addEventListener('pointerdown', function (e) { if (!S || paused || !MAP.river) return; e.preventDefault(); e.stopPropagation(); const r = mini.getBoundingClientRect(); held.ping = { x: (e.clientX - r.left) / r.width * MAP.W, y: (e.clientY - r.top) / r.height * MAP.H }; });
  window.addEventListener('pointerup', function (e) { if (e.pointerType === 'mouse' && e.button === 0) held.basic = false; });
  cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  window.addEventListener('resize', function () { if (S) { resize(); layoutZone(); if (!$('upg').classList.contains('hid')) upgPlace(); } });
  $('shopb').addEventListener('click', function () { showShop($('shop').classList.contains('hid')); });
  $('pz').addEventListener('click', togglePause); // on release, so a thumb brushing it on the way past does not pause
  window.addEventListener('blur', function () { keysUp(); releaseAll(false); }); // keys and fingers let go while the window is away may never say so
  $('resume').addEventListener('click', function (e) { if (!e.detail || performance.now() - pausedAt > 400) togglePause(); }); /* not the second tap of a double tap on Pause, which sits just above (v117) */ $('quit').addEventListener('click', function () { ffAsk(true); });
  $('ffno').addEventListener('click', function () { ffAsk(false); }); $('ffyes').addEventListener('click', forfeit);
  $('score').addEventListener('pointerdown', function (e) { e.preventDefault(); showBoard($('board').classList.contains('hid')); }); $('board').addEventListener('click', function () { showBoard(false); }); // on a tap, so a long board can be scrolled
  $('again').addEventListener('click', function () { startMatch(true); }); $('back').addEventListener('click', endMatch);
  document.addEventListener('visibilitychange', function () { if (document.hidden && S && !S.over && !paused) togglePause(); if (document.hidden) saveMatch(); });
  window.addEventListener('pagehide', function () { saveMatch(); liveMark(false); }); // (v122: the mark stayed, and the page that came back took it for another tab's)
  $('vyes').onclick = function () { audio(); answerVote(true); }; $('vno').onclick = function () { audio(); answerVote(false); };
  $('coach').addEventListener('click', dismissCoach); // on a tap, so tips taller than a small phone's screen can be scrolled
  // Safari on iPhone zooms on a quick second tap and pinches to zoom, whatever the viewport says. In a match, touches on the
  // controls and the map are taken over (their pointer events still arrive, which is all they use); the buttons that act on
  // click (pause, the upgrade choice, the pause and end menus) keep their taps, and a second tap within 350 ms on the same
  // button, close to the first, is stopped there: a quick tap on another button (ATTACK, then an upgrade) still counts.
  const bt = $('battle'); let lastEnd = 0, lastT = null, lastX = 0, lastY = 0;
  const clicky = function (t) { return t.closest && t.closest('#pz,#upg,#paused,#over,#board,#shopb,#shop,#coach,#vote,#vs .rr,#vs .vpr'); }, shopT = function (t) { return t.closest && t.closest('#shopb,#shop'); };
  bt.addEventListener('touchstart', function (e) { if (!clicky(e.target) && e.cancelable) e.preventDefault(); }, { passive: false }); // (v122: not when it can't be, which only warned)
  bt.addEventListener('touchend', function (e) { if (shopT(e.target)) return; /* quick taps to buy: touch-action stops the zoom there */ const now = Date.now(), c = e.changedTouches[0], x = c ? c.clientX : 0, y = c ? c.clientY : 0, on = clicky(e.target) && (e.target.closest('button') || clicky(e.target));
    if (on && on === lastT && now - lastEnd < 350 && Math.abs(x - lastX) + Math.abs(y - lastY) < 40 && e.cancelable) e.preventDefault();
    lastEnd = now; lastT = on; lastX = x; lastY = y; }, { passive: false });
  bt.addEventListener('dblclick', function (e) { e.preventDefault(); });
  // A tap with another finger down (the stick held) makes no click in phone browsers: the move picker, Pause, the shop bag,
  // the scoreboard and a vote ignored it (v122). Such a tap clicks on its own when it lifts on what it pressed, and a click
  // the browser sends after all is dropped.
  const fingers = new Set(); let tap = null, made = null;
  const tapEl = function (t) { return clicky(t) && (t.closest('button,#board,#coach') || null); };
  document.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'touch') return; tap = fingers.size && tapEl(e.target) ? { id: e.pointerId, el: tapEl(e.target), x: e.clientX, y: e.clientY } : tap; fingers.add(e.pointerId); }, true);
  document.addEventListener('pointerup', function (e) { if (e.pointerType !== 'touch') return; fingers.delete(e.pointerId); const q = tap; if (!q || q.id !== e.pointerId) return; tap = null;
    const on = document.elementFromPoint(e.clientX, e.clientY); if (Math.abs(e.clientX - q.x) + Math.abs(e.clientY - q.y) > 24 || !on || !q.el.contains(on) || q.el.disabled) return;
    made = { el: q.el, t: performance.now() }; q.el.click(); }, true);
  document.addEventListener('pointercancel', function (e) { fingers.delete(e.pointerId); if (tap && tap.id === e.pointerId) tap = null; }, true);
  document.addEventListener('click', function (e) { if (made && e.isTrusted && performance.now() - made.t < 600 && made.el.contains(e.target)) { e.stopImmediatePropagation(); e.preventDefault(); made = null; } }, true);
  ['gesturestart', 'gesturechange'].forEach(function (n) { document.addEventListener(n, function (e) { if (S && !paused) e.preventDefault(); }, { passive: false }); }); // paused, a pinch can still zoom out
  window.addEventListener('online', function () { Object.keys(netPause).forEach(function (h) { netPause[h] = 0; netBack[h] = 0; }); }); // downloads waiting out a dropped connection retry at once (each site's pause)
}
// The surrender vote and the upgrade choice pop up mid-fight, so Tab (the scoreboard) and Space (attack) never reach them
// (v117: holding Tab then Space surrendered or swapped a move); they have their own keys, Y or N and J or K.
function keyScope() { const ids = ['over', 'paused', 'shop']; for (let i = 0; i < ids.length; i++) { const p = $(ids[i]); if (!p.classList.contains('hid')) return p; } return null; }
function tabIn(p, back) {
  const f = Array.prototype.filter.call(p.querySelectorAll('button,[tabindex="0"]'), function (b) { return !b.disabled && b.getClientRects().length > 0 && !b.closest('.hid'); });
  if (!f.length) return; const i = f.indexOf(document.activeElement), n = f.length;
  f[i < 0 ? (back ? n - 1 : 0) : (i + (back ? n - 1 : 1)) % n].focus();
}
function blurIn(id) { const a = document.activeElement; if (a && a !== document.body && $(id).contains(a)) a.blur(); } // a hidden panel keeps no focus, so Space is an attack again
// Tips name keys for whoever last used a keyboard or mouse, and buttons for a thumb (v117: chosen by the mouse alone).
function kbTips() { return padOn || lastIn === 'key' || (lastIn !== 'touch' && useMouse); }
function canvasMove(e) { if (e.pointerType === 'mouse') { useMouse = true; mouseAim = { x: e.clientX, y: e.clientY }; } }
function canvasDown(e) { if (e.pointerType !== 'mouse' || !S) return; e.preventDefault(); audio(); useMouse = true; mouseAim = { x: e.clientX, y: e.clientY }; if (e.button === 2) press(0); else { tapAttack(); held.focus = unitAt(e.clientX, e.clientY); } }
function keysUp() { held.up = held.dn = held.lf = held.rt = 0; held.mon = false; if (useMouse) held.basic = false; }
// The stick's touch area: the lower part of the screen on the stick's side, up to the buttons.
function layoutZone() {
  const z = $('szone'), W = window.innerWidth, Hh = window.innerHeight; let L = W, R = 0;
  ['m0', 'm1', 'm2', 'basic', 'rec', 'lh', 'tw', 'smb', 'itb'].forEach(function (id) { const r = $(id).getBoundingClientRect(); if (!r.width) return; L = Math.min(L, r.left); R = Math.max(R, r.right); });
  const top = Math.max($('pz').getBoundingClientRect().bottom + 12, Hh * (Hh > W ? 0.5 : 0.36));
  const sk = $('stick').getBoundingClientRect(); // the zone always takes in the whole resting stick, or a thumb on its rim misses (the buttons sit above it where they meet)
  if (st.left) { z.style.left = Math.min(R + 10, sk.left - 6) + 'px'; z.style.right = '0px'; } else { z.style.left = '0px'; z.style.right = Math.min(W - L + 10, W - sk.right - 6) + 'px'; }
  z.style.top = top + 'px'; z.style.bottom = '0px';
}
// The enemy under the mouse (clicking it locks your attacks onto it), or 0.
function unitAt(cx, cy) {
  const wx = (cx - vw / 2) / zoom + camX, wy = (cy - vh / 2) / zoom + camY; let best = 0, bd = 1e9;
  for (let i = 0; i < S.units.length; i++) { const w = S.units[i]; if (w.dead || w.team === S.human.team || !targetable(w) || hidden(S, S.human.team, w)) continue; const isS = isStruct(w), d = Math.hypot(w.x - wx, (w.y - (isS ? 60 : 18)) - wy); if (d < (isS ? 70 : w.r + 22) && d < bd) { bd = d; best = w.id; } }
  return best;
}
// The first match on each map opens with a card of its rules and the controls for this device.
const COACH = {
  skirmish: { t: 'Skirmish: one lane', s: ['Push right along the lane with your minions. Hold ATTACK to fight.', 'Beat minions and wild Pokémon for experience and energy ◆.', 'Carry energy into the ring at the enemy tower to score; it hurts the tower too.', 'Destroy the enemy core, or lead on points at the end.'] },
  survival: { t: 'Survival: hold the lane', s: ['Waves of wild Pokémon come down the lane at your towers: ' + MODES.survival.waves + ' of them, with bosses leading waves 5 and 10. Hold ATTACK to fight.', 'Coins ₽ buy items in the shop (the bag) at your base.', 'Your towers hit the wild Pokémon hard only while one of your team is out there with them.', 'Beat the last wave to win. If your core falls, it\'s over.'] },
  duel: { t: 'Duel: one against one', s: ['No towers, minions or wild Pokémon: just you and one rival, in the Stadium. Hold ATTACK to fight.', 'Fighters who hit up close cut shots out of the air with their swings.', 'Each KO wins a round, and the next round starts from your sides. Bases neither heal nor hurt here.', 'The first to ' + MODES.duel.kos + ' KOs wins. If time runs out, the one ahead wins.'] },
  hill: { t: 'King of the hill', s: ['Stand in the ring in the middle of the Stadium. Each second your team holds it alone scores a point. Hold ATTACK to fight.', 'Any rival standing in it stops the count: knock them out or push them off.', 'The first team to ' + MODES.hill.win + ' points wins. If time runs out, the one ahead wins.'] },
  brawl: { t: 'Brawl: random Pokémon', s: ['Three against three on one lane, ' + BRAWL.mins + ' minutes, everyone on a random Pokémon. Hold ATTACK to fight.', 'You start at level ' + BRAWL.lvl + ' with ₽' + BRAWL.coin + ': buy an item in the shop (the bag) before you leave base.', 'Carry energy ◆ into the ring by the enemy tower to score. Destroy the enemy core, or lead on points when time runs out.'] },
  rift: { t: 'The Rift: three lanes and a jungle', s: ['Head for your role\'s lane, or the jungle between the lanes if you are the jungler. Hold ATTACK to fight.', 'Last hits on minions and wild Pokémon pay coins ₽ and experience. Spend coins in the shop (the bag) at your base.', 'Push with your minions: each lane has towers, then an inhibitor guarding the nexus.', 'Destroy the enemy nexus to win. Bosses and Rayquaza help a push, and tall grass hides you.'] }
};
// Each kind of match has its own card, shown before its first match (Settings, Tips, shows them all again).
function coachKind() { return MAP.river ? 'rift' : S.brawl ? 'brawl' : COACH[S.mode] ? S.mode : 'skirmish'; }
function coachSeen(k) { return k === 'rift' ? !!st.seenRift : k === 'skirmish' ? !!st.seen : !!(st.seenM && st.seenM[k]); }
function coachFill() {
  const rf = !!MAP.river, C = COACH[coachKind()], d = $('coachc'); d.textContent = '';
  d.appendChild(el('b', '', C.t));
  C.s.forEach(function (x, i) { const p = el('p'); p.appendChild(el('i', '', String(i + 1))); p.appendChild(document.createTextNode(x)); d.appendChild(p); });
  const ph = el('p', 'ph'); ph.appendChild(el('i', '', '☝')); ph.appendChild(document.createTextNode('Left thumb moves; hold ATTACK. Tap a move to fire at the nearest enemy, or drag it to aim.' + (rf ? ' Tap the minimap to ping.' : ''))); /* v115: shorter; it clipped on small phones */ d.appendChild(ph);
  const kb = el('p', 'kb'); kb.appendChild(el('i', '', '⌨')); kb.appendChild(document.createTextNode(K('w') + K('a') + K('s') + K('d') + ' or arrows move, the mouse aims. Hold left click or Space to attack, ' + K('z') + ' for minions, ' + K('x') + ' for the tower. ' + K('q') + ', ' + K('e') + ' and ' + K('r') + ' use moves, ' + K('b') + ' recalls' + (rf ? ', ' + K('v') + ' Smites, ' + K('g') + ' pings' : '') + ', Tab shows the scoreboard, Esc pauses.')); d.appendChild(kb);
  const pd = el('p', 'pd'), N = padName; pd.appendChild(el('i', '', '🎮')); pd.appendChild(document.createTextNode('Left stick moves. Hold ' + N(PADB.RT) + ' or ' + N(PADB.A) + ' to attack. ' + N(PADB.LB) + ', ' + N(PADB.RB) + ' and ' + N(PADB.LT) + ' use moves: hold one and push the right stick to aim. D-pad: ↑ shop, ← item, ↓ recall' + (rf ? ', → Smite' : '') + '. ' + N(PADB.START) + ' pauses.')); d.appendChild(pd);
  d.appendChild(el('em', '', padOn ? 'Press ' + padName(PADB.A) + ' to start' : matchMedia('(pointer:fine)').matches ? 'Click or press any key to start' : 'Tap anywhere to start'));
}
function dismissCoach() { audio(); $('coach').classList.add('hid'); const k = coachKind(); if (k === 'rift') st.seenRift = true; else if (k === 'skirmish') st.seen = true; else { st.seenM = st.seenM || {}; st.seenM[k] = 1; } save(); paused = false; last = performance.now(); }
// Forfeit asks first and counts as a loss, so a losing match can't be dodged by quitting.
function ffAsk(on) { const had = $('paused').contains(document.activeElement); $('prow').classList.toggle('hid', on); $('frow').classList.toggle('hid', !on); $('ffq').classList.toggle('hid', !on); if (had) $(on ? 'ffno' : 'quit').focus({ preventScroll: true }); } // focus stays in the panel, on the safe answer (v117)
function forfeit() { if (!S || S.over) return; ffAsk(false); paused = false; $('paused').classList.add('hid'); blurIn('paused'); S.over = { win: 1 - S.human.team, why: 'ff' }; showOver(); }
function togglePause() { if (!S || S.over || !$('coach').classList.contains('hid') || !$('vs').classList.contains('hid')) return; keysUp(); held.casts.length = 0; held.basicT = 0; paused = !paused; ffAsk(false); if (paused) showShop(false); /* (v122) it stayed open under the menu, and Escape closed it first */ $('paused').classList.toggle('hid', !paused); last = performance.now(); if (paused) { pausedAt = last; saveMatch(); $('resume').focus({ preventScroll: true }); say('Paused'); } else blurIn('paused'); }
function frame(now) {
  raf = requestAnimationFrame(frame); if (!S) return; if (padRun) { padPoll(now); if (!S) return; }
  if (now - liveT > 5000 && !S.over) { liveT = now; liveMark(true); }
  let dt = now - last; last = now; if (dt > 100) dt = 100;
  if (!bg && !bakeGo(36)) return; // the match's map, painted behind the VS screen (js/steady.js)
  if (!paused && !S.over) { acc += slowT > 0 && !st.calm ? dt * 0.35 : dt; let n = 0; while (acc >= 1000 / 60 && n < 4) { acc -= 1000 / 60; n++; snapPrev(); if (stopT > 0) { stopT--; if (!st.calm) continue; } step(S, { human: playerInput() }); if (S.over) { showOver(); break; } } if (n === 4) acc = 0; if (!S.over && S.t - msaveAt >= 30 * 60 && (S.t - msaveAt >= 45 * 60 || calmNow())) saveMatch(); }
  if (!paused) { trauma = Math.max(0, trauma - dt / 1000 * 1.2);
    if (recoilT > 0) { recoilT--; recoilVX *= 0.72; recoilVY *= 0.72; if (recoilT === 0) { recoilVX = recoilVY = 0; } }
    if (punchT > 0) punchT--; if (flashO.life > 0) flashO.life--;
  }
  // Units move 60 times a second and every effect advances once per drawing, so a 90 or 120 Hz screen draws at 60 too:
  // effects keep their speed and the phone saves battery.
  drawAcc += dt; if (drawAcc < 1000 / 60 - 3) return; drawAcc = clamp(drawAcc - 1000 / 60, -3, 1000 / 60);
  if (bakeAgain) bakeSwap(paused ? 24 : 4);
  if (warmLeft()) { if (paused) warmRun(12); else if (++coverN % 2) warmRun(0); } // js/steady.js: behind the VS screen, or a job every other frame
  if (slowT > 0 && !paused) slowT--;
  // Under the pause or results screen the battle is still, or nearly, and blurred: it is drawn 10 times a second, not 60,
  // since each drawing makes the browser blur the whole screen again (on the results screen that took a laptop to 25 fps),
  // and under the results not at all once what was still moving has had two and a half seconds to settle.
  if ((paused || overUp) && (++coverN % ($('vs').classList.contains('hid') ? 6 : 40) || // the VS screen covers it all
     overUp && coverN > 150)) return;
  lerpIn(paused || S.over ? 1 : clamp(acc / (1000 / 60), 0, 1)); fogFrame(); drainEvents(); render(); lerpOut(); updateHud(); if (!paused && !S.over) { buzzFrame(S.human); qFrame(now, performance.now() - now); } else qLast = 0;
}
// The simulation moves units 60 times a second, and a screen draws when it likes: between two ticks, units and shots are
// drawn part of the way from where they were to where they are, so movement is smooth whatever the screen's rate.
// Only for the drawing: the true positions are put back before anything else reads them. A jump (a recall, a respawn)
// is drawn as a jump.
const LERP = [];
function snapPrev() { for (let i = 0; i < S.units.length; i++) { const u = S.units[i]; u.ox = u.x; u.oy = u.y; } for (let i = 0; i < S.proj.length; i++) { const p = S.proj[i]; p.ox = p.x; p.oy = p.y; } }
function lerpIn(a) { LERP.length = 0; if (a >= 1) return; const one = function (u) { if (u.ox === undefined) return; const dx = u.x - u.ox, dy = u.y - u.oy; if (!dx && !dy || dx * dx + dy * dy > 1600) return; LERP.push(u, u.x, u.y); u.x = u.ox + dx * a; u.y = u.oy + dy * a; };
  for (let i = 0; i < S.units.length; i++) one(S.units[i]); for (let i = 0; i < S.proj.length; i++) one(S.proj[i]); }
function lerpOut() { for (let i = 0; i < LERP.length; i += 3) { const u = LERP[i]; u.x = LERP[i + 1]; u.y = LERP[i + 2]; } LERP.length = 0; }

// ----- fog of war (the Rift) -----
// What your team sees, gathered once a frame: a dark veil over the rest of the map, cut away around each of your
// Pokémon, minions, structures and shrines with a soft edge. The veil is worked out in blocks of FOGK art pixels, fixed to
// the map so they don't swim as the camera moves, and drawn up blocky like the rest of the art: at full size, on a phone
// held upright (where no one source sees the whole view), it took a third of each frame (v114).
const FOGSRC = [], fogC = document.createElement('canvas'), fogG = fogC.getContext('2d'), FOGK = 4;
function fogFrame() { if (S && S.fog) visionSources(S, S.human.team, FOGSRC); else FOGSRC.length = 0; }
function fogged(x, y) { return !!(S && S.fog) && !sees(FOGSRC, x, y); }
function drawFog(ix, iy) {
  if (!S.fog) return;
  const hw = vw / 2 / zoom + 8, hh = vh / 2 / zoom + 8; // nothing to veil when one source sees the whole view (the usual case)
  for (let i = 0; i < FOGSRC.length; i += 3) { const dx = Math.abs(FOGSRC[i] - camX) + hw, dy = Math.abs(FOGSRC[i + 1] - camY) + hh; if (dx * dx + dy * dy < FOGSRC[i + 2] * FOGSRC[i + 2]) return; }
  const fx = ((ix % FOGK) + FOGK) % FOGK, fy = ((iy % FOGK) + FOGK) % FOGK, w = Math.ceil((wv.width + fx) / FOGK) + 1, h = Math.ceil((wv.height + fy) / FOGK) + 1;
  // Redrawn only when the veil's grid or a source has moved by a few units (v117: every frame, 14% of a phone's teamfight).
  let key = (ix - fx) + ',' + (iy - fy) + ',' + w + ',' + h;
  for (let i = 0; i < FOGSRC.length; i += 3) if (seen(FOGSRC[i], FOGSRC[i + 1], FOGSRC[i + 2])) key += ';' + (FOGSRC[i] >> 2) + ',' + (FOGSRC[i + 1] >> 2) + ',' + (FOGSRC[i + 2] >> 2);
  if (key !== fogKey) { fogKey = key; drawFogVeil(fx, fy, w, h, ix, iy); }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(fogC, -fx, -fy, w * FOGK, h * FOGK); ctx.setTransform(0.5, 0, 0, 0.5, -ix, -iy);
}
let fogKey = '';
function drawFogVeil(fx, fy, w, h, ix, iy) {
  if (fogC.width !== w || fogC.height !== h) { fogC.width = w; fogC.height = h; }
  const g = fogG; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(6,10,26,0.62)'; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'destination-out'; g.setTransform(0.5 / FOGK, 0, 0, 0.5 / FOGK, -(ix - fx) / FOGK, -(iy - fy) / FOGK);
  for (let i = 0; i < FOGSRC.length; i += 3) { const x = FOGSRC[i], y = FOGSRC[i + 1], r = FOGSRC[i + 2]; if (!seen(x, y, r)) continue;
    const gr = g.createRadialGradient(x, y, r * 0.82, x, y, r); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); }
}

// The player's Pokémon in tall grass: an open eye while the other team can see it (it attacked in the last second, or one
// of theirs is in the same patch), and the first time in tall grass a note on how it works.
function grassEye(u, x, y) {
  if (!st.grassTip) { st.grassTip = true; save(); toast('Tall grass hides you from enemies, towers and wild Pokémon outside it, until you attack', 300); }
  if (hidden(S, 1 - u.team, u)) return;
  ctx.fillStyle = '#101624'; pxOval(ctx, x, y, 9, 6); ctx.fillStyle = '#ffffff'; pxOval(ctx, x, y, 7, 4); ctx.fillStyle = '#e8483a'; pxOval(ctx, x, y, 3, 3);
}
// ----- events from the simulation: sound, effects and messages -----
function seen(x, y, m) { return Math.abs(x - camX) < vw / 2 / zoom + (m || 120) && Math.abs(y - camY) < vh / 2 / zoom + (m || 120); }
function unitById(id) { return byId(S, id); }
// A healing move: green crosses rise over the healer's team mates in reach (the healer stands at the centre).
function healCrosses(e) {
  let c = null, cd = 1e9; for (let i = 0; i < S.mons.length; i++) { const m = S.mons[i], d = Math.hypot(m.x - e.x, m.y - e.y); if (!m.dead && d < cd) { cd = d; c = m; } }
  if (!c) return; let n = 0;
  for (let i = 0; i < S.mons.length && n < 5; i++) { const m = S.mons[i]; if (m.dead || m.team !== c.team || Math.hypot(m.x - e.x, m.y - e.y) > e.r || !seen(m.x, m.y, 0)) continue; n++; spr('v_heal', m.x + (Math.random() - 0.5) * 16, m.y - 34, 2); }
}
function drainEvents() {
  sfxN = 0; const H = S.human;
  for (let i = 0; i < S.ev.length; i++) {
    const e = S.ev[i], vis = e.x === undefined || (seen(e.x, e.y) && !fogged(e.x, e.y));
    PAN = e.x === undefined ? 0 : clamp((e.x - camX) * zoom / (vw / 2), -1, 1) * 0.6;
    switch (e.t) {
      case 'snd': if (vis && e.n === 'dash' && e.id !== undefined) xEvent(e); if (vis && seen(e.x, e.y, 0)) { if (!msndPlay(e.mn, e.n)) sfx(e.n, e.ty); } break;
      case 'burst': if (vis) { const xb = !!e.mn && xEvent(e); burstParts(e.ty < 0 ? 0 : e.ty, e.x, e.y - 18, xb ? Math.ceil(e.n / 3) : e.n); if (!xb) hitSpark(e.ty, e.x, e.y - 18, e.n <= 3); } break; // xb: a crossover fighter's blow, drawn as its own
      case 'impact': { IMPS.push({ x: e.x, y: e.y, vx: e.vx, vy: e.vy, t: S.t }); if (IMPS.length > 16) IMPS.shift(); maImpact(e); scarEvent(e); const xi = vis && xEvent(e); if (vis && e.tw) spr('burst' + (e.tw - 1), e.x, e.y + 22, 0.62); if (vis && e.big && !maHas(e.mn) && !xi && (e.ty === T_FIRE || e.ty === T_WATER)) spr(e.ty === T_FIRE ? 'fburst' : 'wburst', e.x, e.y + 4, 2); if (vis && !e.tw && !e.miss && !xi) hitSpark(e.ty, e.x, e.y - 4, e.small); if (vis) impactFx({ x: e.x, y: e.y, ty: e.ty < 0 ? 0 : e.ty, vx: e.vx, vy: e.vy, big: e.big, quiet: (e.small && !e.tw) || !seen(e.x, e.y, 0), lite: maHas(e.mn) || xi, mn: e.miss ? '' : e.mn });
        if (vis && e.big && !e.miss && seen(e.x, e.y, 0)) { if (cheer < 0.45) cheerX = e.x; cheer = Math.max(cheer, 0.45); } /* the arena's crowd jumps up */
        if (vis && WAT.any && waterAt(MAP, e.x, e.y)) { watPush(e.x, e.y, e.big ? 10 : 6, e.ty === T_WATER ? -3.2 : e.big ? -2.4 : -1.3); if (!e.big) emit('water', e.x, e.y, 3, 4, { spd: 1.2, up: 1.8, life: 18, s: 3, c: '#e8f6ff' }); } /* a ring runs out from a hit in the water */
        if (vis && e.big && !e.miss && !st.calm && seen(e.x, e.y, 0)) { // stadium reacts only to a real hit the camera actually sees
          const ty = e.ty < 0 ? 0 : e.ty; if (!xi) vfxPush({ k: 'pulse', x: e.x, y: e.y + 12, r: 90, life: 9, max: 9, rgb: TRGB[ty], c: TLT[ty] }); /* a pixel-art look brings its own light */ quake(e.x, e.y, 110, false);
          // Water-type move on an actual water tile: scars.js skips painting there, but the water should still react.
          // Push two ripples (slightly offset) and seed a half-dozen water particles so the strike feels wet.
          if (ty === T_WATER && waterAt(MAP, e.x, e.y)) emit('water', e.x, e.y, 4, 8, { spd: 1.6, up: 2.2, life: 22, s: 3, c: '#e8f6ff' });
          shoveMotes(e.x, e.y, 110, 1.8);
          const sp = Math.hypot(e.vx || 0, e.vy || 0); // melee/zone impacts carry no velocity, so skip recoil for those
          if (sp > 0.5) { recoilVX += (e.vx / sp) * 3.2 * 0.6; recoilVY += (e.vy / sp) * 2.2 * 0.6; recoilVX = clamp(recoilVX, -4.5, 4.5); recoilVY = clamp(recoilVY, -3.2, 3.2); recoilT = Math.max(recoilT, 7); }
          if (punchT < 5) { punchT = 5; punchK = 0.02; }
        } } break;
      case 'nova': scarEvent(e); if (vis && WAT.any) watPush(e.x, e.y, Math.min(40, e.r * 0.2), e.ult ? -1.6 : -0.9); if (vis) { const xn = xEvent(e); novaFx(maHas(e.mn) || xn ? Object.assign({}, e, { lite: true }) : e); if (e.zone && !maHas(e.mn) && !xn && (e.ty === T_FIRE || e.ty === T_WATER)) spr(e.ty === T_FIRE ? 'pillar' : 'geyser', e.x, e.y + 6, 2); if (e.ult) trauma = Math.min(1, trauma + 0.35);
          if (!st.calm) { const ty = e.ty < 0 ? 0 : e.ty; if (!xn) vfxPush({ k: 'pulse', x: e.x, y: e.y, r: Math.max(90, e.r * 1.1), life: 12, max: 12, rgb: TRGB[ty], c: TLT[ty], big: !!e.ult }); /* a blast with its own look needs no smooth ring */
            shoveMotes(e.x, e.y, Math.max(160, e.r * 1.2), e.ult ? 3.4 : 2.2); if (e.ult || e.r >= 120) quake(e.x, e.y, Math.max(150, e.r * 1.1), !!e.ult);
            if (e.ult) { flashO = { life: 5, max: 5, c: TLT[ty] }; punchT = 8; punchK = 0.035; }
          } } break;
      case 'spray': scarEvent(e); if (vis) sprayFx(xEvent(e) || maHas(e.mn) ? Object.assign({}, e, { lite: true }) : e); break;
      case 'cut': maImpact(e); if (vis) { /* a melee fighter cut a shot out of the air (v118): no impact follows. (x, y) is where the shot was drawn, 16 over the ground */ const u = unitById(e.id); cutFx({ x: e.x, y: e.y + 16, ty: e.ty, a: u ? Math.atan2(e.y + 16 - u.y, e.x - u.x) + 1.5708 : -0.6 }); if (seen(e.x, e.y, 0)) { sfx('cut'); if (e.id === H.id && texts.length < 70) texts.push({ x: e.x, y: e.y - 30, s: 'Cut!', c: '#ffffff', life: 45 }); } } break;
      case 'swing': if (vis && !xEvent(e) && !maHas(e.mn)) slashFx(e.x, e.y - 14, e.a, clamp(e.r, 46, 130), e.ty); break; // a move with its own look or animation needs no slash
      case 'cast': if (vis || (!S.fog && seen(e.tx, e.ty))) maCast(e); if (vis) xEvent(e); break; // in the fog, only casts you can see the caster of
      case 'shot': maShot(e); mShot(e); { // small visual kickback on the caster: 1-2 px opposite the projectile, springs out over 6 frames
        const u = unitById(e.id), p = S.proj.find(function (pj) { return pj.id === e.pid; });
        if (u && p && !st.calm) { const sp = Math.hypot(p.vx, p.vy) || 1; u.kick = { dx: -p.vx / sp, dy: -p.vy / sp, t: 6, max: 6 }; }
      } break;
      case 'rally': if (vis) { rallyFx(e); healCrosses(e); } break;
      case 'hook': { tethers.push({ id: e.id, to: e.to, T: e.T, t0: S.t, c: TCOL[e.ty] }); const b = unitById(e.to); if (b && seen(b.x, b.y) && !fogged(b.x, b.y)) { sfx('dash'); emit('dust', b.x, b.y, 2, 6, { spd: 1.4, up: 0.3, life: 16, s: 4 }); } break; }
      case 'blink': if ((vis || seen(e.tx, e.ty)) && !xEvent(e)) { emit('magic', e.x, e.y, 14, 12, { spd: 1.8, up: 0.8, life: 18, s: 4, jx: 20, ty: e.ty2 }); emit('magic', e.tx, e.ty, 14, 12, { spd: 2.4, up: 1, life: 16, s: 4, jx: 16, ty: e.ty2 }); spr('sparkle', e.tx, e.ty + 8, 1); } break;
      case 'wall': if (vis) { const xw = xEvent(e); for (let i = 0; i < e.n && !xw; i++) { const o = (i - (e.n - 1) / 2) * e.gap; emit('debris', e.x - e.ay * o, e.y + e.ax * o, 4, 3, { spd: 2, up: 3, life: 26, s: 4, jx: 20, c: OBC[i % 3] }); } if (!xw) spr('v_rocks', e.x, e.y - 24, 3); trauma = Math.min(1, trauma + 0.15); } break;
      case 'wave': crest('WAVE ' + e.n, e.boss ? '#ff8a8a' : '#ffd23f', 90, 1, 0, 44); sfx(e.boss ? 'bad' : 'tick'); break;
      case 'hill': sfx(e.own === H.team ? 'good' : e.own === 2 ? 'tick' : 'bad'); break;
      case 'berry': { const eu = unitById(e.id); if (eu) eu.eatAt = S.t; if (vis && !(eu && seen(eu.x, eu.y) && pfxAdd('heal', eu.x, eu.y, { id: eu.id, s: unitPx(eu) / 2 }))) { spr('v_heal', e.x, e.y - 24, 1.6); emit('magic', e.x, e.y, 16, 10, { spd: 1.4, up: 1, life: 20, s: 4, jx: 20, ty: T_GRASS, c: '#ffd86a' }); } } if (e.id === H.id) sfx('heal'); break;
      case 'pad': if (vis) { emit('wind', e.x, e.y, 2, 10, { spd: 2.4, up: 1.6, life: 16, jx: 20 }); spr('dust', e.x, e.y + 8, 0.8); } if (e.id === H.id) sfx('dash'); break;
      case 'land': if (vis) { const lu = unitById(e.id); if (!pfxAdd('land', e.x, e.y, { s: lu ? unitPx(lu) / 2 : 1 })) emit('dust', e.x, e.y + 2, 2, 8, { spd: 1.6, up: 0.4, life: 20, s: 5 }); } break; // off a launch pad
      case 'ram': if (seen(e.x, e.y)) { spr('boom', e.x, e.y + 14, 1.7); spr('v_rocks', e.x, e.y - 30, 3); for (let i = 0; i < 2; i++) emit('debris', e.x, e.y + 4, 30, 9, { spd: 3.2, up: 4.5, life: 36, s: 4.5, jx: 50, c: OBC[i] }); novaFx({ x: e.x, y: e.y, r: 170, ty: 5, ult: true }); trauma = Math.min(1, trauma + 0.6); } sfx(e.team === H.team ? 'good' : 'bad'); break;
      case 'aid': { const a = unitById(e.to); if (a && !a.dead && seen(a.x, a.y)) { spr('v_heal', a.x + (Math.random() - 0.5) * 12, a.y - 34, 1.6); } break; }
      case 'txt': if (vis && !txtMerge(e) && texts.length < 70) { let y = e.y, x = e.x, al = 0; if (e.id === H.id && !H.dead) { txtSide = -txtSide; x = H.x + txtSide * 22; y = H.y - 14; al = -txtSide; } /* numbers about you start beside you, not on your bar (v117) */ for (let i = 0; i < texts.length; i++) { const f = texts[i]; if (f.life > 33 && Math.abs(f.x - x) < 34 && Math.abs(f.y - y) < 16) y = f.y - 16; } texts.push({ x: x, y: y, s: e.s, c: e.c, big: e.big, life: 45, id: e.id, minor: e.id !== undefined && !e.me, al: al }); }
        if (vis) { if (e.hs && !st.calm) stopT = Math.max(stopT, e.hs); if (e.s && e.s.endsWith('!')) critFx(e);
        // Crit damage numbers end in '!' in game.js; on one that is big (2x), splash a brief gold edge flash so the hit reads
        // as punishing even if the camera isn't on it, but only for hits you dealt or took: other fights' crits just pop.
        if (e.s && e.s.endsWith('!') && e.big && e.me && !st.calm && flashO.life <= 0) {
          const crc = e.c === '#ff6050' ? '#ffb0a0' : '#fff4b0'; flashO = { life: 4, max: 4, c: crc };
        } } break; // stacked above any number just shown there; hs freezes the sim for impact weight
      case 'die': dieFx(e); if (vis) { emit('dust', e.x, e.y, 2, e.big ? 14 : 6, { spd: 1.6, up: 0.4, life: 20, s: 5 }); emit('spark', e.x, e.y, 14, 5, { spd: 3, up: 2, life: 12 }); } break;
      case 'lvl': { const u = unitById(e.id); if (u && u.k === 'mon' && seen(u.x, u.y) && !hidden(S, H.team, u) && !(u === H && pfxAdd('lvlup', u.x, u.y, { id: u.id, s: unitPx(u) / 2 }))) { spr('sparkle', u.x, u.y + 8, 0.9); spr('v_lvlup', u.x, u.y - 6, 2); } } // yours: a pillar of light (the toast says the level)
        if (e.id === H.id) { sfx('lvl'); toast('Level ' + e.lvl + (UNLOCK[e.lvl] === 'b' ? ': move 2 learned' : UNLOCK[e.lvl] === 'ult' ? ': ultimate unlocked' : '')); } break;
      case 'unlock': { const u = unitById(e.id); if (u && seen(u.x, u.y) && !hidden(S, H.team, u)) { spr('v_crit', u.x, u.y - 22, 1.6); spr('sparkle', u.x, u.y - 10, 1.2); emit('magic', u.x, u.y, 14, 18, { spd: 2, up: 2.4, life: 24, s: 4, jx: 24, ty: 17 }); } if (e.id === H.id) sfx('evo'); break; } // ult unlocked: a silent moment before; now a sparkle and a cry
      case 'rebuilt': { const s = unitById(e.id); if (s && seen(s.x, s.y)) { spr('v_tele', s.x, s.y + 4, 1.8); emit('spark', s.x, s.y, 20, 14, { spd: 3, up: 3, life: 22 }); } sfx(e.team === H.team ? 'good' : 'tick'); break; } // an inhibitor rebuilds: a little sparkle and a note
      case 'evo': { const u = unitById(e.id); if (u && seen(u.x, u.y) && !hidden(S, H.team, u)) { evoFx(u.x, u.y); spr('sparkle', u.x, u.y + 10, 1.4); if (e.heal > 0 && texts.length < 70) texts.push({ x: u.x, y: u.y - 40, s: '+' + e.heal, c: '#8ff0a8', big: true, life: 50 }); /* evolving heals 30% (v118) */ cry(e.to, 1, 0.45); } scGet(e.to, true); if (e.id === H.id) { if (look.style) scGet(e.to, true, look.style); sfx('evo'); banner(BYDEX[e.to].name + '!', '#ffffff', { d: BYDEX[e.from].name + ' evolved', i: 'evo', big: 1 }); pset($('mep'), e.to); $('mep').dataset.dex = e.to; } break; }
      case 'upg': if (e.id === H.id) toast((e.keep ? 'Kept: ' : 'New move: ') + e.n); break;
      case 'buy': if (e.id === H.id) { sfx('buy'); const au = shopAuto === e.k; shopAuto = '';
        // what Buy for me buys in a row is told in one toast, once it stops (the HUD, hc.abL)
        if (au) { hc.abL = (hc.abL || []).filter(function (x) { return x.k !== e.k; }); hc.abL.push({ k: e.k, t: IBY[e.k].n + (e.l > 1 ? ' (tier ' + e.l + ')' : '') }); hc.abT = S.t + 40; } /* (v122) an item raised twice is told once, at its last tier */ else toast(IBY[e.k].n + (e.l > 1 ? ' raised to tier ' + e.l : ' bought')); shopGot = { k: e.k, t: performance.now() }; const u = unitById(e.id); if (u && !u.dead) { spr('v_lvlup', u.x, u.y, 2); itemPop(u, e.k, e.l); } } break; // v121: the item itself rises over you
      case 'sell': if (e.id === H.id) { sfx('sell'); toast(IBY[e.k].n + ' sold'); } break;
      case 'ultgo': { const u = unitById(e.id); if (u && seen(u.x, u.y) && !hidden(S, H.team, u)) { cheer = Math.max(cheer, 0.8); cheerX = u.x; if (MAP.id === 'arena') { sfx('stir'); flashes(40, cheerX); } cry(u.M.dex, 1, 0.5); trauma = Math.min(1, trauma + 0.2); if (u.ultMv && !st.calm) cutin(u); } break; }
      case 'ko': dieFx(e); cheer = 1; { const ku = unitById(e.id); if (ku) cheerX = ku.x; } if (MAP.id === 'arena') { sfx('crowd'); flashes(90, cheerX); } if (e.first) { const k = unitById(e.by); if (k) banner('First KO!', k.team === H.team ? '#8fd0ff' : '#ff8a8a', { d: k === H ? 'By you' : 'By ' + (k.team === H.team ? 'your teammate ' : '') + k.M.name, i: 'ko' }); }
        koCall(e);
        if (seen(e.x, e.y)) { sfx('ko'); spr('v_crit', e.x, e.y - 22, 2); emit('spark', e.x, e.y, 14, 16, { spd: 4, up: 3, life: 18 }); stopT = Math.max(stopT, 3); } if (e.id === H.id) trauma = Math.min(1, trauma + 0.5);
        if (e.id === H.id || e.by === H.id) { stopT = Math.max(stopT, 6); slowT = 30; } break; // your KOs and your falls play in slow motion
      case 'jolt': stopT = Math.max(stopT, e.n); break;
      case 'orbs': if (vis) emit('spark', e.x, e.y, 14, 8, { spd: 2.4, up: 2, life: 14, ty: 0 }); break;
      case 'orb': if (e.id === H.id) { sfx('pick'); spr('v_ping', H.x, H.y - 26, 2); } else if (vis && seen(e.x, e.y, 0)) emit('spark', e.x, e.y, 10, 3, { spd: 1.4, up: 1.4, life: 10 }); break;
      case 'buff': sfx(e.team === H.team ? 'evo' : 'bad'); break;
      case 'legend': sfx(e.team === H.team ? 'evo' : 'bad'); trauma = Math.min(1, trauma + 0.3); break;
      case 'loot': if (seen(e.x, e.y)) { emit('spark', e.x, e.y, 14, 10, { spd: 2.6, up: 2.4, life: 14, c: '#ffd23f' }); if (e.id === H.id) sfx('pick'); } break;
      case 'campbuff': if (e.id === H.id) sfx('evo'); break;
      case 'item': if (e.k === 'potion') { const eu = unitById(e.id); if (eu) eu.eatAt = S.t; } if (vis) { const k = e.k, hu = k === 'potion' || k === 'fullheal' ? unitById(e.id) : null, c = k === 'potion' || k === 'fullheal' ? '#a8ffb8' : k === 'xattack' ? '#ffb090' : k === 'xdefense' ? '#c8f0ff' : '#cfe8ff';
        if (!(hu && pfxAdd('heal', hu.x, hu.y, { id: hu.id, s: unitPx(hu) / 2 }))) emit('magic', e.x, e.y, 20, 12, { spd: 1.6, up: 1.2, life: 22, s: 4, jx: 20, ty: k === 'xattack' ? T_FIRE : k === 'xspeed' || k === 'balloon' ? 2 : k === 'xdefense' ? T_ICE : T_GRASS, c: c });
        sfx(k === 'balloon' ? 'dash' : k === 'xspeed' ? 'swap' : k === 'xattack' ? 'charge' : k === 'xdefense' ? 'block' : 'heal'); } break;
      case 'smite': if (vis) { spr('sparkle', e.x, e.y + 6, 1.4); emit('spark', e.x, e.y, 30, 18, { spd: 4, up: 4, life: 16, c: '#c8ff7a' }); sfx('boom'); stopT = Math.max(stopT, 2); } break;
      case 'pet': if (e.id === H.id) { sfx('evo'); banner(e.st === 2 ? 'Your companion is fully grown' : 'Your companion grew', '#c8ff7a', { d: e.st === 2 ? 'Smite now hits enemy Pokémon and slows them' : 'You deal more to wild Pokémon and take less', i: 'up' }); } break;
      case 'ping': if (e.team === H.team) { sfx('pick'); const u = unitById(e.id); toast((e.id === H.id ? 'You' : u ? u.M.name : 'Ally') + ': ' + e.s); } break;
      case 'score': if (seen(e.x, e.y)) { scoreFx(e.x, e.y, e.team); sfx('score'); const u = unitById(e.id); if (u) spr('coins', u.x, u.y - 24, 1.3); } if (e.id === H.id) banner('Scored ' + e.pts + '!', '#8fe3ff', { d: e.bon ? 'With a bounty of +' + e.bon : '', i: 'gem' }); else if (e.bon && e.team !== H.team) banner('Red claimed a bounty', '#ff8a8a', { d: '+' + e.bon + ' points', i: 'gem' }); break;
      case 'struct': scarEvent(e); crysShatter(e); if (seen(e.x, e.y) || e.k === 'core') { spr('boom', e.x, e.y + 14, e.k === 'core' ? 2.2 : 1.7); for (let i = 0; i < 3; i++) emit('debris', e.x, e.y + 4, 40, 9, { spd: 3.4, up: 5, life: 42, s: 4.5, jx: 60, c: OBC[i] }); spr('v_rocks', e.x, e.y - 30, 4); novaFx({ x: e.x, y: e.y, r: e.k === 'core' ? 260 : 190, ty: e.team ? 9 : 10, ult: e.k === 'core', dim: 1 }); /* a tower is rubble and dust, not an Ultimate's pillar of light */ trauma = 1; stopT = Math.max(stopT, 6); slowT = 24; } sfx('fall'); sfx(e.team === H.team ? 'bad' : 'good'); break;
      case 'banner': if (/holds the hill$/.test(e.s)) { if (S.t - hillBanT < 20 * 60) break; hillBanT = S.t; } banner(e.s, e.c, e); break; // the hill changed hands every 11 s: a banner at most every 20 s, the line under the score says the rest (v117)
      case 'recalled': case 'spawn': { const u = unitById(e.id); // a puff where it left from, and a beam of its team's colour writes it in at home
        if (u && e.t === 'recalled' && u.rcT !== undefined && S.t - u.rcT < 6 && seen(u.rcX, u.rcY) && !fogged(u.rcX, u.rcY)) pfxAdd('poof', u.rcX, u.rcY, { s: unitPx(u) / 2 });
        if (u && seen(u.x, u.y)) { if (pfxAdd(u.team === 1 ? 'beam1' : 'beam0', u.x, u.y, { id: u.id, s: unitPx(u) / 2 })) u.beamIn = S.t; else { spr('dust', u.x, u.y + 10, 0.7); spr('v_tele', u.x, u.y - 18, 2); } } if (u === H) { if (look.trail) trailFx(look.trail, u.x, u.y, 16, 3, S.t); if (look.style === 'shiny') spr('sparkle', u.x, u.y - 10, 1.2); } } if (e.t === 'recalled' && e.id === H.id) { camX = H.x; camY = H.y; } break;
    }
  }
  S.ev.length = 0; PAN = 0;
}
// KO streaks: a Pokémon's KOs less than 10 s apart make a Double, Triple, Quadra or Penta KO; the last Pokémon of a
// team of three or more going down is an Ace (a team wipe, for the team it happens to).
function koCall(e) {
  const H = S.human, k = e.by && unitById(e.by), v = unitById(e.id);
  if (k && k.k === 'mon') {
    let m = multi[k.id]; if (!m || S.t - m.t > 600) m = multi[k.id] = { n: 0, t: 0 }; m.n++; m.t = S.t;
    const nm = ['', '', 'Double KO', 'Triple KO', 'Quadra KO', 'Penta KO'][Math.min(5, m.n)], c = k.team === H.team ? '#8fd0ff' : '#ff8a8a';
    if (m.n >= 4) { crest(nm.toUpperCase() + '!', c, 100, 2, 0, 0, 0, 'multi'); sfx(k.team === H.team ? 'win' : 'bad'); } else if (nm) banner(nm + '!', c, { d: k === H ? 'By you' : 'By ' + k.M.name, i: 'ko' });
  }
  if (v && v.k === 'mon' && S.mons.filter(function (m) { return m.team === v.team; }).length >= 3 && S.mons.every(function (m) { return m.team !== v.team || m.dead; })) {
    crest(v.team === H.team ? 'WIPED OUT' : 'ACE!', v.team === H.team ? '#ff8a8a' : '#8fd0ff', 100, 2, 20, 0, 0, 'ace'); sfx(v.team === H.team ? 'bad' : 'win');
  }
}
// Screen readers hear each banner and toast as it shows, through one polite live region (the banner itself is hidden
// and shown again, which some readers never announce).
// v117: messages queue instead of cancelling each other (3 of 44 were lost), a few at a time, at least 0.4 s apart.
let sayT = 0, sayAt = 0; const sayQ = [];
function say(s) { if (!s || sayQ.indexOf(s) >= 0) return; sayQ.push(s); if (sayQ.length > 8) sayQ.shift(); if (!sayT) sayT = setTimeout(sayFlush, Math.max(60, sayAt + 400 - Date.now())); }
function sayFlush() { sayT = 0; const r = $('say'); if (!r || !sayQ.length) { sayQ.length = 0; return; } const m = sayQ.splice(0, 3).join('. '); r.textContent = ''; sayAt = Date.now();
  setTimeout(function () { r.textContent = m; }, 40); if (sayQ.length) sayT = setTimeout(sayFlush, 400); }
// Banners and toasts queue rather than overwrite each other: a waiting message cuts the one on screen short, never before it has been read.
// A message: { s, d, c, i, big, ms }, its words, a detail under them, its colour, icon and whether it is a big moment. A big
// one goes ahead of the small ones that wait, and stays longer; past six waiting, a small one is dropped first (v130).
function msgQ(id, long, short, show) {
  const q = []; let tm = 0, at = 0, now = null;
  const least = function () { return now && (now.big || now.d) ? short + 700 : short; };
  const next = function () { const b = $(id), x = now = q.shift() || null; clearTimeout(tm); if (!x) { b.classList.add('hid'); at = 0; return; } at = Date.now(); say(x.s + (x.d ? '. ' + x.d : '')); show(b, x); b.classList.remove('hid'); tm = setTimeout(next, q.length ? Math.max(700, least() - 120 * (q.length - 1)) : x.ms || long + (x.d ? 900 : 0)); };
  return { push: function (x) { if (q.some(function (y) { return y.s === x.s; })) return; let k = q.length; if (x.big) while (k > 0 && !q[k - 1].big) k--; q.splice(k, 0, x);
    if (q.length > 6) { let n = q.findIndex(function (y) { return !y.big; }); q.splice(n < 0 ? 0 : n, 1); } if (!at) next(); else if (q.length === 1) { clearTimeout(tm); tm = setTimeout(next, Math.max(0, at + least() - Date.now())); } }, clear: function () { q.length = 0; next(); } };
}
const BANQ = msgQ('banner', 2900, 1300, function (b, x) {
  const c = x.c || '#ffffff', t = el('div', 'bt'); t.appendChild(el('b', '', x.s)); if (x.d) t.appendChild(el('span', '', x.d));
  b.textContent = ''; b.style.setProperty('--c', c); if (x.i) b.appendChild(bico(x.i, c)); b.appendChild(t); b.classList.toggle('big', !!x.big);
  b.style.animationDuration = x.d ? '3.7s' : ''; if (!b.classList.contains('hid')) { b.classList.remove('go'); void b.offsetWidth; } b.classList.add('go'); // one that was hidden starts its animation by itself, without a second layout
}), TOASTQ = msgQ('toast', 1760, 1100, function (b, x) { b.textContent = x.s; });
function banner(s, c, o) { BANQ.push(Object.assign({ s: s, c: c || '#ffffff' }, o)); }
function toast(s, ticks) { TOASTQ.push({ s: s, ms: (ticks || 110) * 16 }); }

// ----- drawing -----
// A strike (v133). The hurt lands on the very tick an attack starts, but the sheets show the blow landing about six ticks
// in (up to twenty), so it looked late, and a hit-stop froze the attacker still winding up. So the strike starts at the
// frame its sheet marks as the hit (AnimData's HitFrame), holds it for HOLD ticks, then plays out; and in the last WUP
// ticks before a basic attack that is about to come again, the frames before that one show, as its wind-up.
const HOLD = 5, WUP = 7;
function windUp(u, t) {
  const cd = u.k === 'mon' ? u.basicCd : u.cd; if (!(cd > 0 && cd <= WUP) || u.bsT === undefined || t - u.bsT > 130 || t < u.bsT || u.cast || u.recall) return 0;
  if (u === S.human && !(held.basic || held.basicT > 0 || held.lh || held.tw || st.auto)) return 0;
  if (u.wuT !== u.bsT) { u.wuT = u.bsT; u.wuOk = false; const R = (u.k === 'mon' ? u.range : u.ranged || u.rng ? 220 : 60) + 12; // is someone still there to hit?
    for (let i = 0; i < S.units.length && !u.wuOk; i++) { const w = S.units[i]; if (w.dead || w.team === u.team || hidden(S, u.team, w)) continue; const dx = w.x - u.x, dy = w.y - u.y, r = R + w.r; if (dx * dx + dy * dy < r * r) u.wuOk = true; } }
  return u.wuOk ? 1 - cd / (WUP + 1) : 0;
}
// A basic attack just struck: remembered for the next one's wind-up, and up close it cuts a crescent through the air, the
// other way each time, bigger and in the Pokémon's own colour on the boosted third.
function struck(u, t) {
  if (u.k === 'mon' && !(u.basicCd >= u.bint - 2) || u.sk !== 'melee' && u.sk !== 'shot') return; u.bsT = t; u.bsK = u.sk;
  if (u.sk !== 'melee' || u.k === 'min') return; const ax = u.ax !== undefined && u.k === 'mon' ? u.ax : u.fx, ay = u.ay !== undefined && u.k === 'mon' ? u.ay : u.fy, b = u.k === 'mon' && u.basicN % 3 === 0;
  slashFx(u.x + ax * 10, u.y - 14 + ay * 8, Math.atan2(ay, ax), u.boss ? 84 : b ? 56 : 42, b || u.k === 'wild' ? u.ty[0] : 0, u.sn & 1);
}
const FIDGET = { Pose: 1, Nod: 1, Eat: 1 }; // played once standing still; walking off cuts one short
function animOf(u, t, set) {
  let nm, once = false, fresh = false;
  if (u.sts && stunned(u)) nm = u.sts[2] > 0 && set && set.an.Sleep ? 'Sleep' : 'Idle'; // asleep, curled up where its sheets have it
  else if (u.k !== 'mon' && u.flash > 7 && !u.moving) { nm = 'Hurt'; once = true; }
  else if (u.air) nm = 'Attack'; else if (u.cast) nm = 'Charge'; else if (u.beam) nm = 'Shoot'; else if (u.dash || u.flurry) nm = 'Attack';
  else nm = u.moving ? 'Walk' : 'Idle';
  if (u.sn !== u.snSeen) { u.snSeen = u.sn; if (u.sk && !u.air) { nm = u.sk === 'melee' || u.sk === 'flurry' || u.sk === 'dash' ? 'Attack' : 'Shoot'; once = true; fresh = true; struck(u, t); } }
  const wu = u.wu = !fresh && nm === 'Idle' && !(u.sts && stunned(u)) ? windUp(u, t) : 0; if (wu) nm = u.bsK === 'melee' ? 'Attack' : 'Shoot';
  // Standing about: a bite of the berry or a swig of the potion it just had; or, after standing a while (5-9 s) with no foe
  // in sight and its health above a quarter, a pose or a nod, where its sheets have them. Pokémon and wild camps only.
  if (!fresh && nm === 'Idle' && set && (u.k === 'mon' || u.k === 'wild') && !u.dead && !(u.sts && stunned(u))) {
    if (u.eatAt !== undefined) { if (t - u.eatAt < 40 && t >= u.eatAt && set.an.Eat) { nm = 'Eat'; once = true; } if (nm === 'Eat' || t - u.eatAt >= 40 || t < u.eatAt) u.eatAt = undefined; }
    else if (u.an === 'Idle' && !u.lkFoe && !(u.sts && anySt(u)) && u.hp >= u.mhp * 0.25 && t - u.at0 > 300 + (u.id * 37) % 240) {
      const f = set.an.Pose && set.an.Nod ? ((u.fidN = (u.fidN || 0) + 1) & 1 ? 'Pose' : 'Nod') : set.an.Pose ? 'Pose' : set.an.Nod ? 'Nod' : '';
      if (f) { nm = f; once = true; } }
  }
  const playing = u.once && u.an !== 'Hurt' && !(FIDGET[u.an] && nm !== 'Idle') && t - u.at0 < u.aT;
  if (!fresh && playing && (nm === 'Walk' || nm === 'Idle')) nm = u.an; else if (fresh || nm !== u.an) { u.an = nm; u.at0 = t; u.once = once; const a = set && scAnim(set, nm); u.alen = a ? a.tot : 30; u.hit = a ? a.hit : 0; u.aT = nm === 'Attack' || nm === 'Shoot' ? HOLD + (u.alen - u.hit) / 1.4 : u.alen; } // aT: how many ticks it plays for
  if (fresh) { u.afx = u.ax !== undefined ? u.ax : u.fx; u.afy = u.ay !== undefined ? u.ay : u.fy; } // the way it struck
  const atk = u.once && (u.an === 'Attack' || u.an === 'Shoot') && t - u.at0 < u.aT;
  let fx = atk && u.afx !== undefined ? u.afx : u.fx, fy = atk && u.afx !== undefined ? u.afy : u.fy;
  if (u.an === 'Idle' && !atk && !u.moving && !u.dead && !(u.sts && stunned(u))) { const L = gazeOf(u, t); if (L) { fx = L.x; fy = L.y; } } // standing still, it looks at something
  if (fx || fy) { const a = Math.atan2(fy, fx), r = ((2 - Math.round(a / 0.7854)) % 8 + 8) % 8; // one of eight rows, held until the direction is well into the next
    if (u.row === undefined || atk) u.row = r; else if (r !== u.row) { let d = a - (2 - u.row) * 0.7854; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) > 0.3927 + 0.14) u.row = r; } }
  u.lfx = fx; u.lfy = fy;
  let tm = t - u.at0; const q = u.sts;
  if (wu) tm = u.hit * wu; else if (u.an === 'Attack' || u.an === 'Shoot') {
    if (!u.once) tm *= 1.4;
    else if (u.dash && u.an === 'Attack') { u.at0 = t; tm = u.hit; } // held through the whole dash
    else if (u.flurry) tm = tm < 3 ? u.hit : u.hit * Math.min(1, (tm - 3) / Math.max(1, u.flurry.gap - 3)); // blow after blow: back, and in again
    else tm = tm < HOLD ? u.hit : u.hit + (tm - HOLD) * 1.4; }
  // How a status holds the body: frozen solid in the frame it was caught in, asleep in a slow deep breath, paralysed seizing
  // up for a moment every so often, and a Pokémon down to a quarter of its health idling slower and heavier.
  if (q && q[3] > 0) { if (u.frzAt === undefined) u.frzAt = tm; return u.frzAt; }
  u.frzAt = undefined;
  if (q && q[2] > 0) return u.an === 'Sleep' ? t - u.at0 : (t - u.at0) * 0.35; // its own sleeping sheet breathes slowly already
  if (q && q[1] > 0 && parSeize(u, t)) { if (u.parAt === undefined) u.parAt = tm; return u.parAt; }
  u.parAt = undefined;
  if (u.an === 'Idle' && u.k === 'mon' && u.hp < u.mhp * 0.25) return (t - u.at0) * 0.7;
  return tm;
}
function parSeize(u, t) { return (t + u.id * 7) % 41 < 7; }
// Squash and stretch: a spring on each body, kicked by what it does. Stretched tall leaving the ground and squashed flat
// landing, stretched into a strike, crouched into a wind-up, squashed by a hit (more by a heavy one). Stepped once per sim
// tick, so it runs the same at any frame rate and holds still through hit-stop and pause. Read off the unit, not the sim.
const IMPS = []; // the last few impacts, so a hit knocks a body the way the blow travelled
function sqStep(u, t) {
  const air = !!(u.air && u.air.k !== 'burrow'), fl = u.flash || 0;
  if (u.sqT === undefined || t < u.sqT || t - u.sqT > 8) { u.sqT = t; u.sq = 0; u.sqv = 0; u.sqAir = air; u.sqAn = u.an; u.sqN = u.sn; u.sqFl = fl; return; } // new, or back on screen: start still
  let n = Math.min(4, t - u.sqT); u.sqT = t;
  if (air !== u.sqAir) { u.sqAir = air; u.sq += air ? -0.16 : 0.24; }
  if (u.sn !== u.sqN) { u.sqN = u.sn; u.sq -= 0.16; } // into the strike, from the crouch of its wind-up
  if (u.an !== u.sqAn) { u.sqAn = u.an; if (u.an === 'Charge' || u.wu) u.sq += 0.08; }
  if (fl > u.sqFl && !u.dead) { u.sq += fl >= 10 ? 0.13 : 0.06; u.hitDir = hitDirOf(u, t); }
  u.sqFl = fl; u.sq = clamp(u.sq, -0.3, 0.3);
  while (n-- > 0) { u.sq += u.sqv; u.sqv = u.sqv * 0.72 - u.sq * 0.22; }
  if (Math.abs(u.sq) < 0.005 && Math.abs(u.sqv) < 0.005) u.sq = u.sqv = 0;
}
// Which way a hit pushes: along the blow if an impact landed on it just now, else away from the nearest foe.
function hitDirOf(u, t) {
  for (let i = IMPS.length - 1; i >= 0; i--) { const m = IMPS[i]; if (t - m.t > 2 || m.t > t) break; // m.t > t: left over from the last match
    const dx = u.x - m.x, dy = u.y - m.y; if (dx * dx + dy * dy > 40 * 40) continue;
    let vx = m.vx || 0, vy = m.vy || 0; if (!vx && !vy) { vx = dx; vy = dy; } const d = Math.hypot(vx, vy); if (d > 0.01) return { x: vx / d, y: vy / d }; }
  let best = null, bd = 220 * 220;
  for (let i = 0; i < S.units.length; i++) { const w = S.units[i]; if (w.dead || w.team === u.team) continue;
    const dx = u.x - w.x, dy = u.y - w.y, d2 = dx * dx + dy * dy; if (d2 < bd && d2 > 1) { bd = d2; best = { x: dx, y: dy }; } }
  if (!best) return null; const d = Math.sqrt(bd); return { x: best.x / d, y: best.y / d };
}
// Awareness: a Pokémon standing still looks at what matters to it instead of staring the way it last walked. You look at
// what your attack would hit; everyone else at the nearest foe it can see within 300; a wild camp only at Pokémon, not the
// minions walking past. A foe hidden from either side (tall grass, fog) is never looked at, so where a Pokémon faces can't
// give away one in hiding. With nobody near it glances aside now and then and back. Re-aimed every 12 ticks, since it scans.
function gazeOf(u, t) {
  if (u.k !== 'mon' && u.k !== 'wild') return null;
  if (u.lkT === undefined) u.lkT = t - (u.id % 12);
  if (t - u.lkT >= 12 || t < u.lkT) { u.lkT = t; u.lk = gazeFind(u, t); }
  return u.lk;
}
function gazeFind(u, t) {
  const H = S.human; let best = null, bd = 300 * 300;
  if (u === H && tgtMark && !tgtMark.dead) best = tgtMark;
  else for (let i = 0; i < S.units.length; i++) { const w = S.units[i];
    if (w === u || w.dead || w.team === u.team || isStruct(w) || (u.k === 'wild' && w.k !== 'mon')) continue;
    if (hidden(S, u.team, w) || hidden(S, H.team, w) || (w.team !== H.team && fogged(w.x, w.y))) continue;
    const dx = w.x - u.x, dy = w.y - u.y, d2 = dx * dx + dy * dy; if (d2 < bd) { bd = d2; best = w; } }
  u.lkFoe = !!best;
  if (best) { u.gl = null; const dx = best.x - u.x, dy = best.y - u.y, d = Math.hypot(dx, dy) || 1; return { x: dx / d, y: dy / d }; }
  const g = u.gl; // nobody near: rest a few seconds, glance aside for a second, look back
  if (!g || t >= g.until) u.gl = g && !g.on ? { on: true, until: t + 40 + Math.random() * 50, s: Math.random() < 0.5 ? 1 : -1 } : { on: false, until: t + (g ? 150 + Math.random() * 200 : Math.random() * 300) };
  if (!u.gl.on) return null;
  const bx = u.fx || 0, by = u.fy || 0, a = (bx || by ? Math.atan2(by, bx) : 1.5708) + u.gl.s * 0.79; return { x: Math.cos(a), y: Math.sin(a) };
}
// Rings and target circles in whole art pixels (pixel.js). w: line width in world units; dash: [on, off, shift].
function ring(x, y, r, col, w, dash, a) { ctx.globalAlpha = a === undefined ? 1 : a; ctx.fillStyle = col; pxCircle(ctx, x, y, r, w >= 3 ? 2 : 1, dash); ctx.globalAlpha = 1; }
function reticle(x, y, r, k, foe, col) {
  const R = Math.round(r / 2), c = foe ? '#ff4040' : '#8fd0ff'; ctx.globalAlpha = 0.08 + 0.16 * k; ctx.fillStyle = col; pxOval(ctx, x, y, R, R); ctx.globalAlpha = 1;
  ring(x, y, r, c, 2, foe ? null : [8, 6, S.t * 0.5], 0.9); ring(x, y, r * k, c, 2, null, 0.9);
}
// World units per sprite pixel: a Pokémon is drawn at its own size in the Sprite Collab (one sprite pixel to one art pixel),
// and the jungle boss at twice that. (An evolution borrowing its previous stage's sprites has them enlarged on loading: assets.js.)
function unitPx(u) { return u.boss || u.ram || u.hb ? 4 : 2; }
// The sheets a unit is drawn from, at two world units a sprite pixel: a boss's are made twice the size (v133), so its
// pixels are the world's too. (unitPx still says how much bigger the effects on it are.)
function unitSet(u) {
  if (u === S.human && look.style) { const s = scGet(u.M.dex, true, look.style); if (s) return s; }
  return scGet(u.M.dex, u.k === 'mon', unitPx(u) > 2 ? 'big' : '');
}
// Your Pokémon's look (progress.js): its line's style and trail, fixed when the match starts. Styled sprites come from
// assets.js; here are the extras: a glint on gold, a smouldering aura on shadow, sparkles on crystal, and the trail.
let look = { style: '', trail: '' };
function styleFx(id, x, y, t) {
  if (id === 'gold' && t % 9 === 0) emit('magic', x, y, 8 + Math.random() * 30, 1, { spd: 0.1, up: 0.2, life: 14, s: 3, jx: 22, ty: T_ELEC });
  else if (id === 'shadow' && t % 2 === 0) emit('shade', x, y, 2 + Math.random() * 26, 1, { spd: 0.3, up: 0.8, life: 24, s: 6, jx: 24, ty: 7 });
  else if (id === 'crystal' && t % 8 === 0) emit('magic', x, y, 6 + Math.random() * 30, 1, { spd: 0.1, up: 0.3, life: 16, s: 3, jx: 22, ty: 14 });
}
const CYCLE = { rainbow: 1, aurora: 1, legend: 1 }; // trails whose colours take turns instead of mixing
function trailFx(id, x, y, n, sp, t) {
  const T = TRAILS.find(function (q) { return q.id === id; }); if (!T || !T.c.length) return;
  for (let i = 0; i < n; i++) { const c = CYCLE[id] ? T.c[((t >> 2) + i) % T.c.length] : T.c[(Math.random() * T.c.length) | 0];
    if (id === 'ember') emit('fire', x, y, 4, 1, { spd: 0.3 * sp, up: 0.8, life: 18, s: 5, jx: 14 * sp });
    else if (id === 'sparkle') emit('magic', x, y, 4 + Math.random() * 24, 1, { spd: 0.25 * sp, up: 0.5, life: 26, s: 5, jx: 18 * sp, ty: 17 });
    else if (id === 'frost') emit('ice', x, y, 8, 1, { spd: 0.6 * sp, up: 0.9, life: 20, s: 4, jx: 14 * sp });
    else if (id === 'petal' || id === 'leaf') emit('leaf', x, y, 8 + Math.random() * 12, 1, { spd: 0.6 * sp, up: 0.4, life: 36, s: 4, jx: 10 * sp, c: c });
    else if (id === 'spark') emit('elec', x, y, 4 + Math.random() * 14, 1, { spd: 0.4 * sp, life: 8, s: 3, jx: 16 * sp });
    else if (id === 'sand') emit('debris', x, y, 4, 1, { spd: 0.5 * sp, up: 1, life: 22, s: 3, jx: 12 * sp, c: c });
    else if (id === 'smoke') emit('smoke', x, y, 4, 1, { spd: 0.2 * sp, up: 0.4, life: 30, s: 6, jx: 12 * sp });
    else if (id === 'star' || (id === 'legend' && i % 2)) emit('magic', x, y, 6 + Math.random() * 24, 1, { spd: 0.2 * sp, up: 0.4, life: 24, s: 5, jx: 18 * sp, ty: T_ELEC });
    else if (id === 'shade') emit('shade', x, y, 2 + Math.random() * 20, 1, { spd: 0.3 * sp, up: 0.7, life: 24, s: 5, jx: 16 * sp, ty: T_GHOST });
    else emit('bub', x, y, 2 + Math.random() * 10, 1, { spd: 0.2 * sp, up: 0.7, life: 30, s: id === 'bubble' ? 5 : 4, jx: 16 * sp, c: c }); } // bubbles and the rainbow rise as coloured squares
}
// Units knocked out: drawn for DIE_T ticks more, flashing white, then sinking and fading where they fell. One whose sheets
// have a faint falls over instead, lies still a moment and fades (T: its own length).
let dying = []; const DIE_T = 24;
function dieFx(e) { const u = unitById(e.id); if (!u || isStruct(u) || !seen(u.x, u.y) || hidden(S, S.human.team, u)) return; const set = unitSet(u); if (!set) return;
  dying.push({ dy: true, set: set, x: Math.round(u.x / 2) * 2, y: Math.round(u.y / 2) * 2, row: u.row || 0, px: 2, t0: S.t, big: u.boss, T: set.an.Faint ? Math.max(DIE_T, Math.round(set.an.Faint.tot) + 18) : DIE_T }); if (dying.length > 24) dying.shift(); }
function drawDying(d, t) { const e = t - d.t0, T = d.T || DIE_T, k = e / T, F = d.set.an.Faint; if (k >= 1 || k < 0) return;
  ctx.globalAlpha = 0.3 * (1 - k); ctx.fillStyle = '#000'; pxOval(ctx, d.x, d.y + 2, 10, 4); ctx.save();
  if (F) { const f = Math.max(0, (e - F.tot) / (T - F.tot)); ctx.globalAlpha = 1 - f * f; scDraw(ctx, d.set, 'Faint', e, d.row, d.x, d.y + 2, d.px, e < 5 ? 'rgba(255,255,255,.75)' : null); }
  else { ctx.globalAlpha = 1 - k * k; scDraw(ctx, d.set, 'Hurt', Math.min(e, 20), d.row, d.x, d.y + 2 + Math.round(k * 10 / 2) * 2, d.px, k < 0.2 ? 'rgba(255,255,255,.75)' : null); }
  ctx.restore(); ctx.globalAlpha = 1; }
// A line move's warning, as wide as what it really hits (v115: before, a 2-pixel dashed line, narrower than the move):
// a band in the move's colour from a to b along (ax, ay), half as wide as hw, with its edges in the warning colour.
function laneTele(x, y, ax, ay, a, b, hw, k, tc, warn, ult) {
  const px = -ay * hw, py = ax * hw, x0 = x + ax * a, y0 = y + ay * a, x1 = x + ax * b, y1 = y + ay * b;
  ctx.globalAlpha = (ult ? 0.16 : 0.1) + 0.2 * k; ctx.fillStyle = tc; ctx.beginPath(); ctx.moveTo(x0 + px, y0 + py); ctx.lineTo(x1 + px, y1 + py); ctx.lineTo(x1 - px, y1 - py); ctx.lineTo(x0 - px, y0 - py); ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 0.35 + 0.5 * k; ctx.fillStyle = warn; pxLine(ctx, x0 + px, y0 + py, x1 + px, y1 + py, 1, ult ? null : [8, 6]); pxLine(ctx, x0 - px, y0 - py, x1 - px, y1 - py, 1, ult ? null : [8, 6]);
  if (ult) pxLine(ctx, x1 + px, y1 + py, x1 - px, y1 - py, 1); ctx.globalAlpha = 1;
}
function drawUnit(u, t) {
  const A = u.air, x = Math.round(u.x / 2) * 2, y = Math.round(u.y / 2) * 2, foe = u.team !== 0, H = S.human;
  let z = 0, under = false; // under: dug into the ground
  if (A) { const k = A.t / A.T; if (A.k === 'leap') z = 190 * k * (1 - k); else if (A.k === 'pad') z = 320 * k * (1 - k); else if (A.k === 'air') z = k < 0.25 ? 80 * k / 0.25 : k > 0.8 ? 80 * (1 - k) / 0.2 : 80; else under = A.t > 8 && A.t < A.T - 6; reticle(A.tx, A.ty, A.r || 34, k, foe, A.mv ? TCOL[A.mv.t] : TEAMC[u.team]); }
  if (under) { gA.fillStyle = '#6a5030'; gA.globalAlpha = 0.85; pxOval(gA, x, y + 3, 10 + Math.round(Math.sin(t * 0.5)), 4); gA.globalAlpha = 1; if (!paused) emit('debris', x, y, 2, 1, { spd: 1.6, up: 2.6, life: 20, s: 3, jx: 20, c: '#8a6a44' }); return; }
  const set = unitSet(u), px = 2, time = animOf(u, t, set);
  // a shadow as wide as the body, and under a Pokémon a ring in its team's colour (yellow for you)
  const rx = Math.round(clamp((set ? set.h : 20) * 0.21 * px, 6, 30)), ry = Math.max(2, Math.round(rx * 0.4));
  ctx.globalAlpha = z > 0 ? 0.22 : 0.3; ctx.fillStyle = '#000'; pxOval(ctx, x, y + 2, z > 0 ? rx - 2 : rx, z > 0 ? ry - 1 : ry); ctx.globalAlpha = 1;
  if (u.ram) { ctx.globalAlpha = 0.55 + 0.3 * Math.sin(t * 0.2); ctx.fillStyle = '#7cffb0'; pxCircle(ctx, x, y + 2, rx * 2 + 16, 1, [4, 4, -t * 0.8]); ctx.globalAlpha = 1; } // Terrakion, charging for a team
  if (S.legend && u.team < 2 && S.legend[u.team] > t && (u.k === 'mon' || u.k === 'min')) { ctx.globalAlpha = 0.5 + 0.3 * Math.sin(t * 0.12); ctx.fillStyle = '#7cffb0'; pxCircle(ctx, x, y + 2, rx * 2 + (u.k === 'min' ? 8 : 22), 1, [4, 4, -t * 0.6]); ctx.globalAlpha = 1; } // Rayquaza's blessing
  if (u.k === 'mon') { ctx.globalAlpha = 0.9; ctx.fillStyle = u === H ? '#ffd23f' : TEAMC[u.team]; pxRing(ctx, x, y + 2, rx + 3, ry + 2); if (u === H) pxRing(ctx, x, y + 2, rx + 4, ry + 3);
    // Low-HP tell under the human: a dashed red ring outside the team ring, pulsing in sync with the body's lowhp vignette.
    // Only draws under a fifth HP so it reads as "I'm in trouble", not as ambient warning.
    if (u === H && !u.dead && u.hp < u.mhp * 0.22) { const p = 0.55 + 0.35 * Math.sin(t * 0.3); ctx.globalAlpha = p; ctx.fillStyle = '#f05038'; pxCircle(ctx, x, y + 2, rx * 2 + 12, 2, [5, 4, t * 0.4]); ctx.globalAlpha = 1; }
    // Status-effect auras under the feet: one ring an active status, pulsed softly and colour-coded to the STAT codex in
    // game.js. Several at once stack concentrically so a Pokemon carrying burn+poison reads at a glance, like the chips on
    // the HP bar.
    if (u.sts && anySt(u)) { let idx = 0; for (let k = 1; k <= NST; k++) if (u.sts[k] > 0 && STAT[k]) {
      ctx.globalAlpha = (0.55 + 0.25 * Math.sin(t * 0.18 + idx * 0.7)) * Math.max(0.35, 1 - idx * 0.22);
      ctx.fillStyle = STAT[k].c; pxRing(ctx, x, y + 2, rx + 5 + idx * 2, ry + 3 + idx); idx++;
    } ctx.globalAlpha = 1; }
    if (S.buff[u.team] > t) { ctx.globalAlpha = 0.45 + 0.35 * Math.sin(t * 0.15); ctx.fillStyle = '#ffd23f'; pxCircle(ctx, x, y + 2, rx * 2 + 16, 1, [6, 6, t * 0.5]); } // the boss's buff
    if (u.bb > t || u.rb > t) { // a buff camp's buff: two orbs circling the feet, blue and red
      [['bb', '#7cc8ff', 0], ['rb', '#ff6a4a', 3.14]].forEach(function (q) { if (!(u[q[0]] > t)) return; const a = t * 0.06 + q[2]; ctx.globalAlpha = 0.95; ctx.fillStyle = q[1]; ctx.fillRect(Math.round(x + Math.cos(a) * (rx + 8)) - 3, Math.round(y + 2 + Math.sin(a) * (ry + 5)) - 3, 6, 6); }); }
    if (u.rbT > t) { ctx.globalAlpha = 0.5 + 0.3 * Math.sin(t * 0.4); ctx.fillStyle = '#ff6a4a'; pxRing(ctx, x, y + 2, rx + 1, ry + 1); } // burning from a red buff
    ctx.globalAlpha = 1; }
  else if (u.k === 'min') { ctx.globalAlpha = 0.55; ctx.fillStyle = TEAMC[u.team]; pxRing(ctx, x, y + 2, rx + 1, ry + 1); ctx.globalAlpha = 1; }
  // telegraphs for a move being wound up
  if (u.cast) { const C = u.cast, mv = C.mv, q = mv.q, k = 1 - C.t / C.t0, tc = xCol(mv), warn = foe ? '#ff4040' : '#8fd0ff', an = Math.atan2(C.ay, C.ax);
    if (mv.k === 'nova' || mv.k === 'rally') reticle(x, y, q.r, k, foe, tc);
    else if (mv.k === 'cone') { ctx.globalAlpha = 0.14 + 0.2 * k; ctx.fillStyle = tc; ctx.beginPath(); ctx.moveTo(x, y - 10); ctx.arc(x, y - 10, q.range, an - q.half, an + q.half); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 0.9; ctx.fillStyle = warn; [an - q.half, an + q.half].forEach(function (b) { pxLine(ctx, x, y - 10, x + Math.cos(b) * q.range, y - 10 + Math.sin(b) * q.range); }); pxCircle(ctx, x, y - 10, q.range, 1, null, an - q.half, an + q.half); }
    else if (mv.k === 'beam') laneTele(x, y - 12, C.ax, C.ay, 0, q.len, q.w + 8, k, tc, warn, mv.ult);
    else if (mv.k === 'erupt') laneTele(x, y, C.ax, C.ay, Math.max(0, 60 - q.r), 60 + (q.n - 1) * 64 + q.r, q.r, k, tc, warn, mv.ult);
    else if (mv.k === 'dash') laneTele(x, y, C.ax, C.ay, 0, q.spd * q.t, (u.r || 20) + 6, k, tc, warn, mv.ult);
    else if (mv.ult && (mv.k === 'shot' || mv.k === 'hex' || mv.k === 'hook')) laneTele(x, y - 14, C.ax, C.ay, 0, Math.min(900, q.spd * q.life), q.r + 12, k, tc, warn, true);
    else if (mv.ult && (mv.k === 'multi' || mv.k === 'flurry' || mv.k === 'melee')) { const R = mv.k === 'multi' ? Math.min(900, q.spd * q.life) : q.range, h = mv.k === 'multi' ? (q.count - 1) / 2 * 0.17 + 0.08 : q.arc;
      ctx.globalAlpha = 0.14 + 0.2 * k; ctx.fillStyle = tc; ctx.beginPath(); ctx.moveTo(x, y - 10); ctx.arc(x, y - 10, R, an - h, an + h); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 0.9; ctx.fillStyle = warn; [an - h, an + h].forEach(function (b) { pxLine(ctx, x, y - 10, x + Math.cos(b) * R, y - 10 + Math.sin(b) * R); }); pxCircle(ctx, x, y - 10, R, 1, null, an - h, an + h); }
    else if (mv.k === 'rain') reticle(C.tx, C.ty, 130, k, foe, tc);
    else if (mv.k === 'wall') { let tx = C.tx, ty = C.ty; const d = Math.hypot(tx - x, ty - y); if (d > q.reach) { tx = x + (tx - x) / d * q.reach; ty = y + (ty - y) / d * q.reach; } ctx.globalAlpha = 0.3 + 0.5 * k; ctx.fillStyle = warn; const h = (q.n - 1) / 2 * q.gap + q.r; pxLine(ctx, tx - C.ay * h, ty + C.ax * h, tx + C.ay * h, ty - C.ax * h, 3, [8, 6]); }
    else if (mv.k === 'leap' || mv.k === 'air' || mv.k === 'burrow' || mv.k === 'blink') { let tx = C.tx, ty = C.ty; const d = Math.hypot(tx - x, ty - y); if (d > q.reach) { tx = x + (tx - x) / d * q.reach; ty = y + (ty - y) / d * q.reach; } reticle(tx, ty, q.r, k, foe, tc); }
    const R = Math.round((4 + k * (mv.ult ? 14 : 8)) / 2); ctx.globalAlpha = 0.35 + 0.4 * k; ctx.fillStyle = tc; pxOval(ctx, x + C.ax * 16, y - 14 + C.ay * 16, R, R); ctx.globalAlpha = 1;
    if (!paused && mv.ult) light(x, y, 60 + k * 80, '255,210,63', 0.2 + 0.3 * k);
    // Pre-hit windup: type-colored motes orbit inward toward the caster during the charge, speeding up as the cast completes.
    // The caster gets a soft type-colored glow on the light layer so you can feel the energy gathering before the move.
    if (!paused && k > 0.15) { const nn = mv.ult ? 3 : 1; light(x, y - 10, 40 + k * 60, TRGB[mv.t], 0.18 + 0.35 * k);
      for (let q = 0; q < nn; q++) { const aa = t * 0.12 + q * 2.094 + u.id, r0 = (26 + 22 * (1 - k)) * (0.8 + Math.random() * 0.4);
        const sty = TSTY[mv.t], pk = sty === 2 ? 'elec' : (PKIND[sty] === 'fire' || PKIND[sty] === 'ice' || PKIND[sty] === 'magic' || PKIND[sty] === 'shade') ? PKIND[sty] : 'magic';
        emit(pk, x + Math.cos(aa) * r0, y - 10 + Math.sin(aa) * r0 * 0.7, 10, 1, { spd: 0.2 + k * 0.6, life: 10 + 6 * k, s: 3, ty: mv.t, vx: -Math.cos(aa) * (0.9 + k * 1.2), vy: -Math.sin(aa) * (0.9 + k * 1.2) * 0.7 });
      } }
  }
  if (u === tgtMark) { // your attack's target: red corner brackets round its feet
    const bx = rx + 5 + ((t >> 4) & 1), by = ry + 3 + ((t >> 4) & 1), X = Math.round(x / 2), Y = Math.round(y / 2) + 1;
    ctx.globalAlpha = 0.95; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (c) { const cx = X + c[0] * bx, cy = Y + c[1] * by; pxBox(ctx, c[0] < 0 ? cx : cx - 2, cy, 3, 1, '#ff3b3b'); pxBox(ctx, cx, c[1] < 0 ? cy : cy - 2, 1, 3, '#ff3b3b'); }); ctx.globalAlpha = 1; }
  // a hit flashes the sprite: first few frames a pure white silhouette like pokearena, then a decaying tint
  const frozen = u.sts && u.sts[3] > 0, wash = u.flash > 8 ? '#ffffff' : u.flash > 5 ? 'rgba(255,255,255,.72)' : u.flash > 1 ? 'rgba(255,255,255,.4)' : frozen ? 'rgba(170,220,250,.7)' : u.power > 0 && (t >> 3) % 2 ? 'rgba(255,90,60,.3)' : null;
  if (set) {
    let lx = 0, ly = 0; if (u.an === 'Attack' && !A && !u.dash && (u.once || u.wu)) { const e = t - u.at0, b = Math.max(0, 1 - Math.max(0, e - HOLD) / 9), o = u.wu ? -5 * u.wu : 12 * b * b; lx = (u.lfx || 0) * o; ly = (u.lfy || 0) * o * 0.8; } // drawn back, then thrown at what it struck and held there
    sqStep(u, t);
    if (u.flash > 1 && !u.dead) { const hd = u.hitDir, k = Math.min(1, u.flash / 8); if (hd) { lx += Math.round(hd.x * k * 3) * 2; ly += Math.round(hd.y * k * 2) * 2; } lx += u.flash & 2 ? 2 : -2; } // knocked back the way the hit went, and a shake
    if (u.sts && u.sts[1] > 0 && parSeize(u, t)) lx += t & 2 ? 2 : -2; // paralysed: a twitch while it seizes
    // Launch kickback: a projectile just left this caster, so the body recoils 1-2 px opposite the shot for a few frames.
    // kick is ticked down here (paused-aware); the offset falls off over its full life so the spring back looks clean.
    if (u.kick && u.kick.t > 0) { const kk = u.kick.t / u.kick.max; lx += u.kick.dx * kk * 2; ly += u.kick.dy * kk * 1.4; if (!paused) u.kick.t--; }
    const mo = maOff[u.id]; if (mo) { lx += mo.x; ly += mo.y - mo.h; } // moved by its move's animation
    // Flying and hovering mons keep their own bob. Ground mons and wilds get a quiet breath cycle (one art-pixel peak) while
    // standing still — nothing while moving, casting, firing a beam, dashing or hurt, so the idle looks lived-in without
    // competing with combat frames. Lot of (u.k === 'mon' || u.k === 'wild') so minions and structures stay rock-steady.
    const alive = !u.moving && !u.cast && !u.beam && !u.dash && !u.air && !u.dead && u.flash < 4 && (u.k === 'mon' || u.k === 'wild');
    const hz = u.M.lo === 'f' ? 6 + Math.sin(t * 0.12 + u.id) * 2 : u.M.lo === 'h' ? 4 + Math.sin(t * 0.07 + u.id) * 2.5 : alive ? Math.max(0, Math.sin(t * 0.055 + u.id * 0.7)) * 1.4 : 0;
    // Asleep (pixelfx): z's rising off its head, from the start of the loop when it drops off. Placed by the head (half the
    // sheet's frame up: it is lying down), out past the side of a wide one.
    const pk = pfxOk() && !u.dead && !A && u.sts && u.sts[2] > 0 && (u.k === 'mon' || u.k === 'wild') ? 'sleep' : null;
    if (pk !== u.pk) { u.pk = pk; u.pkT = t; }
    const ps = px / 2, pX = x + Math.max(0, rx - 12), pY = y + 2 - z - hz - set.h * px * 0.5 + PFX_TOP * 2 * ps, pf = pk ? pfxFrame(pk, u.pkT, t) : 0;
    if (pk) pfxDraw(pk, 'b', pf, pX, pY, ps, false);
    ctx.save(); if (u.dead) ctx.globalAlpha = 0.4; if (u.recall) ctx.globalAlpha = 0.75 + 0.25 * Math.sin(t * 0.3); if (mo) ctx.globalAlpha *= mo.a; if (u.k === 'mon' && u.brush >= 0 && hidden(S, 1 - u.team, u)) ctx.globalAlpha *= 0.6; // hidden in tall grass: see-through (seen, it is drawn solid)
    const wade = !z && !hz && wading(u.x, u.y), wl = wade ? clamp(Math.round(watAt(x, y - 2) * 0.7), -1, 3) * 2 : 0; if (wade) { ctx.beginPath(); ctx.rect(x - 400, y - 800, 800, 800 - 4 - wl); ctx.clip(); } // wading: the water hides its feet, and a wave passing climbs its legs
    // Beamed in (a respawn, a recall home): written in from the feet up under the beam's scan bar, as pixelfx times it
    // (still for 0.4 s, then 0.95 s to climb 40 art pixels), each row white as it lands.
    const wi = u.beamIn !== undefined && t >= u.beamIn ? (t - u.beamIn) / 60 : 9, wy = wi < 1.35 ? y + 2 - (1 - Math.cos(Math.PI * clamp((wi - 0.4) / 0.95, 0, 1))) / 2 * 80 * px / 2 : null;
    if (wy !== null) { ctx.beginPath(); ctx.rect(x - 400, wy, 800, 800); ctx.clip(); }
    const md = u.lx === undefined ? 0 : Math.hypot(u.x - u.lx, u.y - u.ly); u.lx = u.x; u.ly = u.y; if (md < 30 && !paused) u.wph = (u.wph || 0) + Math.min(md / 2.3, 1.8);
    // Dash afterimage: a dashing Pokémon leaves 3 fading silhouettes of where it was a few frames ago, tinted with its move's
    // type colour, so the trail reads as motion blur without blurring anything. Only drawn units get here, so a crowd of
    // dashes off screen costs nothing.
    if (u.dash && (u.k === 'mon' || u.k === 'wild') && !paused) { u.trailBuf = u.trailBuf || []; u.trailBuf.push({ x: x, y: y - z, row: u.row, an: u.an, t: time }); if (u.trailBuf.length > 3) u.trailBuf.shift(); }
    else if (u.trailBuf) u.trailBuf = null;
    if (u.trailBuf && u.trailBuf.length) { const tc = u.dash && u.dash.mv ? xCol(u.dash.mv) : TEAMC[u.team];
      for (let q = 0; q < u.trailBuf.length; q++) { const g = u.trailBuf[q]; ctx.save(); ctx.globalAlpha *= 0.18 + 0.12 * q;
        scDraw(ctx, set, g.an, g.t, g.row, g.x, g.y + 2 - hz, px, tc); ctx.restore(); }
    }
    const ft = u.an === 'Walk' ? u.wph || 0 : time, sy = y + 2 - z + ly - hz;
    // A rim in its team's colour (gold for you) round each Pokémon, so a crowd reads at a glance as two sides.
    if (u.k === 'mon' && !u.dead) { const ga = ctx.globalAlpha; ctx.globalAlpha = ga * 0.8; scOutline(ctx, set, u.an, ft, u.row, x + lx, sy, px, u === H ? '#ffd23f' : TEAMC[u.team], u.sq); ctx.globalAlpha = ga; }
    scDraw(ctx, set, u.an, ft, u.row, x + lx, sy, px, wash, u.sq); if (u === H) meGhost = [set, u.an, ft, u.row, x + lx, sy, px, u.sq];
    if (WAT.any && !u.dead) { u.rf = [set, u.an, ft, u.row, x + lx, sy, px, u.sq, wade ? y - 4 - wl : y + 2]; u.rfT = RFN; } // v125: kept for its reflection (js/life.js)
    if (wy !== null && wi > 0.4) { ctx.save(); ctx.beginPath(); ctx.rect(x - 400, wy, 800, 8); ctx.clip(); scDraw(ctx, set, u.an, ft, u.row, x + lx, sy, px, '#ffffff', u.sq); ctx.restore(); }
    ctx.restore();
    if (pk) { pfxDraw(pk, 'f', pf, pX, pY, ps, false); pfxDraw(pk, 'l', pf, pX, pY, ps, false); }
    if (wade) { ctx.fillStyle = '#e8f6ff'; ctx.globalAlpha = 0.55; pxRing(ctx, x, y - 2 - wl, rx + 2, Math.max(2, ry)); ctx.globalAlpha = 1; /* the rings that run out from it are the water's own (drawWater) */
      if (u.moving && !paused && t % 12 === 0) emit('water', x, y - 2, 4, 2, { spd: 1.2, up: 1.6, life: 16, s: 3, c: '#e8f6ff' }); }
    u.top = y - z - hz - set.h * px - 6;
    // Asleep: z's drift up beside its head (under its health bar), growing as they rise. Badly hurt: a bead of sweat runs down.
    if (!u.dead && !A) {
      if (u.sts && u.sts[2] > 0) { if (pk !== 'sleep') for (let i = 0; i < 2; i++) { const k = ((t + u.id * 11 + i * 32) % 64) / 64;
        ctx.globalAlpha = k < 0.15 ? k / 0.15 : k > 0.7 ? (1 - k) / 0.3 : 1; ptext(ctx, 'z', x + rx + 6 + k * 10, u.top + 32 - k * 20, '#eef2ff', k > 0.45 ? 7 : 5, '#30366a', 1); } ctx.globalAlpha = 1; }
      else if (u.k === 'mon' && u.hp < u.mhp * 0.25) { const c = (t + u.id * 13) % 64; if (c < 26) {
        const X = Math.round((x + rx + 4) / 2), Y = Math.round((u.top + 16) / 2) + (c >> 3), dk = '#1b3552';
        ctx.globalAlpha = c > 18 ? (26 - c) / 8 : 1; pxBox(ctx, X, Y - 1, 1, 1, dk); pxBox(ctx, X - 1, Y, 3, 1, dk); pxBox(ctx, X - 2, Y + 1, 5, 2, dk); pxBox(ctx, X - 1, Y + 3, 3, 1, dk); pxBox(ctx, X, Y + 4, 1, 1, dk);
        pxBox(ctx, X, Y, 1, 1, '#bfe8ff'); pxBox(ctx, X - 1, Y + 1, 3, 2, '#6fc0ff'); pxBox(ctx, X, Y + 3, 1, 1, '#6fc0ff'); pxBox(ctx, X - 1, Y + 1, 1, 1, '#ffffff'); ctx.globalAlpha = 1; } }
    }
  } else { ctx.fillStyle = u.flash > 7 ? '#fff' : TCOL[u.ty[0] || 0]; pxOval(ctx, x, y - 14 - z, 7, 7); u.top = y - z - 34; }
  if (u === H && !u.dead && u.brush >= 0) grassEye(u, x + 22, u.top + 12);
  if (u.shield > 0) { gA.globalAlpha = 0.22; gA.fillStyle = '#bfe6fa'; pxOval(gA, x, y - 16, 14, 15); gA.globalAlpha = 0.9; gA.fillStyle = (t >> 2) % 2 ? '#ffffff' : '#8fd0ff'; pxRing(gA, x, y - 16, 14, 15); gA.globalAlpha = 1; }
  // Shield break: we track shield from the last frame; if it was positive and just hit zero, throw an ice-shard shatter
  // burst so the break reads as a real moment instead of a silent recalc. No sim change -- pure render-side detection.
  if (u.shieldLast > 0 && (!u.shield || u.shield <= 0) && !paused && seen(u.x, u.y, 60)) {
    emit('ice', x, y - 14, 10, 12, { spd: 2.8, up: 2.6, life: 20, s: 3.5 });
    emit('spark', x, y - 14, 10, 4, { spd: 3.2, up: 2.4, life: 10 });
    vfxPush({ k: 'ripple', x: x, y: y + 2, r: 22, life: 14, max: 14 });
    sfx('block');
  }
  u.shieldLast = u.shield || 0;
  if (!paused) {
    if (u.sts && anySt(u)) { const q = u.sts; // each status its own particles, so two at once both show
      if (q[4] > 0 && t % 4 === 0) emit('fire', x, y, 8, 1, { spd: 0.3, up: 0.9, life: 16, s: 4, jx: 20, jz: 20 });
      if (q[5] > 0 && t % 8 === 0) emit('magic', x, y, 14, 1, { spd: 0.2, up: 0.5, life: 22, s: 4, jx: 20, jz: 16, ty: T_POISON });
      if (q[1] > 0 && t % 5 === 0) emit('elec', x, y, 6, 1, { spd: 0.5, life: 6, s: 3, jx: 26, jz: 28 });
      if (q[3] > 0 && t % 6 === 0) emit('ice', x, y, 20, 1, { spd: 0.6, up: 0.5, life: 16, s: 3, jx: 22 });
      if (q[6] > 0 && t % 7 === 0) emit('spark', x, y + 2, 2, 1, { spd: 0.3, up: 0.1, life: 14, s: 3, jx: 24, c: '#8fb8d8' }); }
    if ((u.haste > 0 || u.hg > S.t) && u.moving && t % 2 === 0) emit('wind', x - u.fx * 14, y, 4 + Math.random() * 26, 1, { dir: Math.atan2(-u.fy, -u.fx), arc: 0.2, spd: 3, life: 9 });
    if (u.dash && u.dash.mv) { const dt2 = u.dash.mv.t; for (let q = 0; q < 3; q++) trail(PKIND[TSTY[dt2]], dt2, x + (Math.random() - 0.5) * 22, y, 6 + Math.random() * 26, u.dash.dx * 4, u.dash.dy * 4); }
    else if (u.dash) emit('wind', x - u.dash.dx * 2, y, 4 + Math.random() * 24, 2, { dir: Math.atan2(-u.dash.dy, -u.dash.dx), arc: 0.5, spd: 2.5, life: 10 });
    else if (u.moving && u.k === 'mon' && t % 10 === 0 && u.M.lo !== 'f' && u.M.lo !== 'h') emit('dust', x - u.fx * 6, y + 4, 0, 1, { spd: 0.3, up: 0.15, life: 14, s: 3 });
    if (u.ram && u.moving && t % 2 === 0) emit('dust', x - u.fx * 22, y + 4, 2, 2, { spd: 1.2, up: 0.6, life: 18, s: 5, jx: 20, dir: Math.atan2(-u.fy, -u.fx), arc: 0.6 });
    if (u === H && !u.dead) { if (look.style) styleFx(look.style, x, y, t); if (look.trail && (u.moving || u.recall) && t % 2 === 0) trailFx(look.trail, x - u.fx * 10, y, 2, u.recall ? 2 : 1, t); }
  }
  if (u.beam) { const B = u.beam, L = xLook(B.mv.n) || mRole(B.mv.n, 'beam'); if (L && M_NOZ[L.k]) xBeam(u, B, L, x, y, t); else drawBeam(x + B.ax * 16, y - 12 + B.ay * 16, x + B.ax * B.len, y - 12 + B.ay * B.len, B.w, B.mv.t, t, maHas(B.mv.n)); }
  // goal attempt and recall: rings filling around the feet
  if (u.scoring) { const k = Math.min(1, u.scoring.t / scoreNeed(S, u)); ctx.globalAlpha = 0.5; ctx.fillStyle = '#101624'; pxCircle(ctx, x, y - 18, 30, 3); ctx.globalAlpha = 1; ctx.fillStyle = S.buff[u.team] > S.t ? '#ffd23f' : '#8fe3ff'; pxCircle(ctx, x, y - 18, 30, 2, null, -1.5708, -1.5708 + 6.2832 * k); }
  if (u.recall) { u.rcX = u.x; u.rcY = u.y; u.rcT = t; const k = u.recall.t / 180; ctx.fillStyle = TEAMC[u.team]; pxCircle(ctx, x, y, 26, 2, null, -1.5708, -1.5708 + 6.2832 * k); if (!paused && t % 3 === 0) emit('magic', x, y, 4, 1, { spd: 0.4, up: 2, life: 22, s: 4, jx: 30, ty: u.team ? 9 : 10 }); }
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
// Pixel VFX Essentials (vfx.png, 32×32 pixel art, one strip per row as tools/build-vfx.py prints them): [row, frames, frames per second, anchor x, anchor y].
// Drawn at scale 2 (or 4), so each of their pixels is one art pixel of the map.
[['hit', 0, 5, 18], ['punch', 1, 5, 18], ['pierce', 2, 6, 18], ['poison', 3, 10, 16], ['thud', 4, 9, 16], ['heavy', 5, 6, 18], ['slash', 6, 6, 18], ['parry', 7, 6, 18],
  ['fire', 8, 11, 16], ['ice', 9, 6, 18], ['shock', 10, 5, 18], ['weak', 11, 4, 20], ['crit', 12, 6, 18], ['hwater', 13, 5, 18], ['hgrass', 14, 5, 18], ['hghost', 15, 5, 18],
  ['hpsy', 16, 5, 18], ['hdragon', 17, 5, 18], ['hdark', 18, 5, 18], ['hfairy', 19, 5, 18], ['flame', 20, 16, 12, 16, 31], ['burn', 21, 16, 12, 16, 31], ['smoke', 22, 16, 10, 16, 31],
  ['rocks', 23, 10, 16], ['lvlup', 24, 9, 14, 17, 31], ['heal', 25, 7, 12], ['tele', 26, 10, 16], ['ping', 27, 8, 16]].forEach(function (v) {
  FXS['v_' + v[0]] = { im: 'vfx', y: v[1] * 32, w: 32, h: 32, n: v[2], fps: v[3], ax: v[4] || 16, ay: v[5] || 16 };
});
// The hit spark for each type (normal, fighting, flying, poison, ground, rock, bug, ghost, steel, fire, water, grass, electric, psychic, ice, dragon, dark, fairy).
const VHIT = ['v_hit', 'v_punch', 'v_pierce', 'v_poison', 'v_thud', 'v_heavy', 'v_slash', 'v_hghost', 'v_parry', 'v_fire', 'v_hwater', 'v_hgrass', 'v_shock', 'v_hpsy', 'v_ice', 'v_hdragon', 'v_hdark', 'v_hfairy'];
function hitSpark(ty, x, y, weak) { if (seen(x, y, 0)) spr(weak ? 'v_weak' : VHIT[ty < 0 || ty === undefined ? 0 : ty], x + (Math.random() - 0.5) * 12, y + (Math.random() - 0.5) * 10, 2); }
const sprites = [];
// The pixel ones are always drawn at 2, one of their pixels to one art pixel (v133: at 1.6 or 3 their pixels came out
// uneven): a bigger one is more of them, going off one after another round the first.
function spr(k, x, y, s) {
  const d = FXS[k]; if (!ART[d.im || 'fx'].ok || sprites.length >= 80) return;
  if (d.im === 'vfx') { if (s >= 3) for (let i = 0; i < (s >= 4 ? 4 : 2); i++) { const l = i & 1 ? 1 : -1; sprites.push({ k: k, x: x + l * (i < 2 ? 24 : 12), y: y + (i < 2 ? 8 : -20), s: 2, a: -4 * (i + 1) }); } s = 2; }
  sprites.push({ k: k, x: x, y: y, s: s || 1, a: 0 });
}
// The painted effects (fx.webp: blasts, smoke, dust, sparkles) are cut once for each size they are drawn at, from the full
// picture: shrunk smoothly, then given a few alpha steps and fewer shades, so one of their pixels is one art pixel and they
// share the world's grain. (Before v133 one half-size copy served every size, and at 1.7 or 0.62 its pixels came out uneven.)
const FXAT = {}, FXSZ = [0.6, 0.7, 0.9, 1.3, 1.7, 2.2];
function fxSz(s) { let b = FXSZ[0]; for (let i = 1; i < FXSZ.length; i++) if (Math.abs(FXSZ[i] - s) < Math.abs(b - s)) b = FXSZ[i]; return b; }
function fxAt(k, s0) {
  const s = fxSz(s0), key = k + s; let c = FXAT[key]; if (c) return c; const d = FXS[k], w = Math.round(d.w * s / 2), h = Math.round(d.h * s / 2);
  c = FXAT[key] = document.createElement('canvas'); c.width = w * d.n; c.height = h; c.fw = w; c.ox = Math.round(d.ax * s / 2); c.oy = Math.round(d.ay * s / 2);
  const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; for (let f = 0; f < d.n; f++) g.drawImage(ART.fx, f * d.w, d.y, d.w, d.h, f * w, 0, w, h);
  try { const D = g.getImageData(0, 0, c.width, h), q = D.data; for (let i = 0; i < q.length; i += 4) { const a = q[i + 3]; if (!a) continue; q[i + 3] = a >= 170 ? 255 : a >= 95 ? 170 : a >= 40 ? 85 : 0; for (let j = 0; j < 3; j++) q[i + j] = Math.min(255, Math.round(q[i + j] / 28) * 28); } g.putImageData(D, 0, 0); } catch (er) { }
  return c;
}
// Made while a match loads, a size at a time between frames, not on the first puff.
function fxWarm() {
  const L = [['dust', 0.7], ['dust', 0.9], ['sparkle', 0.9], ['sparkle', 1.3], ['burst0', 0.6], ['burst1', 0.6], ['coins', 1.3], ['smoke', 0.7], ['smoke', 0.9], ['boom', 1.7], ['boom', 2.2]];
  const go = function () { const e = L.shift(); if (!e || !ART.fx.ok) return; pixWarm(fxAt(e[0], e[1])); setTimeout(go, 30); }; go();
}
function fxFrame2(k, f, x, y, s) {
  const d = FXS[k];
  if (d.im) ctx.drawImage(ART[d.im], f * d.w, d.y, d.w, d.h, Math.round((x - d.ax * s) / 2) * 2, Math.round((y - d.ay * s) / 2) * 2, d.w * s, d.h * s); // pixel art: on the grid
  else { const c = fxAt(k, s); ctx.drawImage(c, f * c.fw, 0, c.fw, c.height, (Math.round(x / 2) - c.ox) * 2, (Math.round(y / 2) - c.oy) * 2, c.fw * 2, c.height * 2); }
}
function drawSprites() {
  ctx.imageSmoothingEnabled = false;
  for (let i = sprites.length - 1; i >= 0; i--) { const p = sprites[i], d = FXS[p.k], f = Math.floor(p.a * d.fps / 60); if (f >= d.n) { sprites.splice(i, 1); continue; } if (f >= 0) fxFrame2(p.k, f, p.x, p.y, p.s); if (!paused) p.a++; }
}
// pixelfx (img/pixelfx.png, laid out by js/pixelfx.js; tools/build-pixelfx.mjs bakes them from pixelfx, MIT, img/CREDITS.md):
// effects drawn frame by frame at one of their pixels per art pixel. Each has colour behind whoever it is on, colour in
// front, and light added on the light layer. They run on the fight's clock, so a pause or a hit-stop holds them too.
// pfxs: those playing where something happened (a crit, a landing, a respawn), sorted into the map with the units, the back
// just behind and the front just in front of whoever stands on that spot. A Pokémon's own (asleep) is drawn with it.
const pfxs = [];
function pfxOk() { return typeof PFX !== 'undefined' && ART.pfx.ok; }
// k at x, y (the feet of what it is on). o: id (follow that unit), fl (mirrored), s (scale: 2 on the big ones); for the
// attacks also pal (its ramp in XPAL), rot (turned, radians), h (raised that far off the ground), T (how long a loop
// plays, in ticks, fading out over the last ten), la (its light dimmed to that) and sx (stretched along its length).
function pfxAdd(k, x, y, o) { if (!pfxOk() || pfxs.length >= 32 || !PFX[k]) return false; o = o || {}; pfxs.push({ k: k, x: x, y: y, t0: S.t, f: 0, id: o.id, fl: !!o.fl, s: o.s || 1, pal: o.pal, rot: o.rot || 0, h: o.h || 0, T: o.T || 0, a: 1, la: o.la || 1, sx: o.sx || 0 }); return true; }
function pfxFrame(k, t0, t) { const d = PFX[k], f = Math.floor((t - t0) * d.fps / 60); return d.loop ? f % d.n : f; }
// Frame f of effect k's layer L (b: behind, f: in front, l: light) with the feet at X, Y. The light is kept at half size
// and drawn smoothed: it is glow. An effect from a grey picture is drawn from its copy painted in ramp pal (xTint), turned
// by rot about its pivot (or its feet) and stretched sx along its length; g: where its colour goes (the map's, by default).
function pfxDraw(k, L, f, X, Y, s, fl, a, pal, rot, sx, g0) {
  const d = PFX[k], q = d[L]; if (!q || f < 0 || f >= d.n) return; const lt = L === 'l'; if (lt && QL > 1) return; const g = lt ? gL : g0 || ctx, gr = PFX_GREY[d.s], c = xTint(k, L, gr ? pal : ''), src = c || (!gr && pfxSheet(d.s)); if (!src || (!c && !src.ok)) return;
  const w = lt ? q[2] / 2 : q[2], h = lt ? q[3] / 2 : q[3], fx = (f % q[4]) * (lt ? w + 1 : w) + (c ? 0 : q[0]), fy = Math.floor(f / q[4]) * (lt ? h + 1 : h) + (c ? 0 : q[1]);
  g.save(); g.globalAlpha = a === undefined ? 1 : a; g.imageSmoothingEnabled = lt; if (lt) g.globalCompositeOperation = 'lighter';
  g.translate(Math.round(X / 2) * 2, Math.round(Y / 2) * 2); if (rot) g.rotate(rot); if (fl) g.scale(-1, 1); if (sx) g.scale(sx, 1); if (d.piv) g.translate(-d.piv[0] * 2 * s, -d.piv[1] * 2 * s);
  g.drawImage(src, fx, fy, w, h, -q[5] * 2 * s, -q[6] * 2 * s, q[2] * 2 * s, q[3] * 2 * s); g.restore();
}
function pfxList(list, t) {
  for (let i = pfxs.length - 1; i >= 0; i--) { const p = pfxs[i]; p.f = pfxFrame(p.k, p.t0, t);
    if ((p.T ? t - p.t0 >= p.T : p.f >= PFX[p.k].n) || t < p.t0) { pfxs.splice(i, 1); continue; }
    if (p.T) p.a = Math.min(1, (p.T - (t - p.t0)) / 10);
    if (p.id !== undefined) { const u = unitById(p.id); if (!u || u.dead) { pfxs.splice(i, 1); continue; } if (hidden(S, S.human.team, u)) continue; p.x = u.x; p.y = u.y; }
    if (seen(p.x, p.y, 160) && !fogged(p.x, p.y)) list.push({ pb: p, y: p.y - 0.5 }, { pf: p, y: p.y + 0.5 });
  }
}
function pfxItem(o) { const p = o.pb || o.pf, Y = p.y + 2 - p.h; if (o.pb) pfxDraw(p.k, 'b', p.f, p.x, Y, p.s, p.fl, p.a, p.pal, p.rot, p.sx); else { pfxDraw(p.k, 'f', p.f, p.x, Y, p.s, p.fl, p.a, p.pal, p.rot, p.sx); pfxDraw(p.k, 'l', p.f, p.x, Y, p.s, p.fl, p.a * p.la, p.pal, p.rot, p.sx); } }
// ----- The crossover fighters' own attacks (js/crossmoves.js) -----
// Each of their moves has a look, 'effect:ramp': an effect from the grey picture (img/pixelfx-atk.png, fetched once a
// match has a fighter in it) painted in one of XPAL's ramps. The paint is done the first time a look plays: each layer's
// frames are copied off the picture and every grey turned to the colour at its place along the ramp (the light to the
// colour at its brightness, as bright as it was). What the effect stands in for (the type's particles, slashes and
// rings) is then drawn faint or not at all, as for a Pokémon move with its own animation.
const XLOOK = {};
if (typeof XMOVES !== 'undefined' && typeof XPAL !== 'undefined') Object.keys(XMOVES).forEach(function (n) { const l = XMOVES[n][4].split(':'); XLOOK[n] = { k: l[0], pal: l[1] }; });
const X_SHOT = { orb: 1, fire: 1, disc: 1, bolt: 1, lance: 1 }; // flown as a shot, turned the way it goes
const X_AREA = { pop: 1, slam: 1, burst: 1, dark: 1, pillar: 1, strike: 1, twist: 1 }; // sized to the blast
const X_BLOW = { punch: 1, hit: 1 }; // a blow that lands on whoever is hit
// The effects' pictures past the first (PFX_IMG): each fetched the first time a match needs it, and decoded as it arrives.
function pfxSheet(i) {
  if (!i) return ART.pfx; const key = i === 1 ? 'pfxa' : 'pfx' + i; let im = ART[key];
  if (!im) { const f = PFX_IMG[i]; im = ART[key] = new Image(); im.ok = false; im.onload = function () { im.ok = true; pixWarm(im); }; im.src = 'img/' + f + (window.PR_REV && PR_REV[f] ? '?v=' + PR_REV[f] : ''); }
  return im;
}
function xArt() { if (typeof PFX_IMG === 'undefined' || !PFX_IMG[1]) return false; return pfxSheet(1).ok && pfxOk(); }
// Reading one pixel of the picture back makes the browser decode all of it, about 30 ms: done when it arrives and as a
// match starts, rather than as the match's first crossover attack is painted.
// A one-pixel read makes the browser decode and paint a picture now (during the VS screen) rather than at its first use.
function pixWarm(src) { try { const c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('2d'); g.drawImage(src, 0, 0, 1, 1, 0, 0, 1, 1); g.getImageData(0, 0, 1, 1); } catch (er) { } }
function xWarm() { if (ART.pfxa && ART.pfxa.ok) pixWarm(ART.pfxa); }
// The look of move mn, once it can be drawn (its picture is in and painting it worked).
function xLook(mn) { const L = mn && XLOOK[mn]; if (!L || !xArt()) return null; if (L.ok === undefined) L.ok = !!(PFX[L.k] && PFX[L.k].s && xTint(L.k, 'f', L.pal)); return L.ok ? L : null; }
function xCol(mv, i) { const L = mv && XLOOK[mv.n]; return L && XPAL[L.pal] ? XPAL[L.pal][i === undefined ? 4 : i] : TCOL[mv ? mv.t : 0]; }
// Painted effects are kept while they are in use, up to about 44 MB, enough for ten crossover fighters at once (a match
// of them painted 52 MB in all, and once each match's were never let go): past that the longest unused go and are
// painted again if needed, and a match starts with none, so what one match painted is not kept through the next.
const xLuts = {}, xTints = {}, X_TINT_MAX = 44e6; let xTintB = 0, xUse = 0;
function xLut(pal, lt) {
  const key = pal + (lt ? '+' : ''); if (xLuts[key]) return xLuts[key];
  const R = XPAL[pal].map(function (c) { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }), o = new Uint8ClampedArray(768), g0 = typeof PFX_GREY0 !== 'undefined' ? PFX_GREY0 : 0;
  for (let v = 0; v < 256; v++) { const p = clamp(lt ? v / 255 : (v - g0) / (255 - g0), 0, 1) * (R.length - 1), i = Math.min(R.length - 2, Math.floor(p)), f = p - i, m = lt ? v / 255 : 1;
    for (let c = 0; c < 3; c++) o[v * 3 + c] = (R[i][c] * (1 - f) + R[i + 1][c] * f) * m; }
  return (xLuts[key] = o);
}
function xTint(k, L, pal) {
  const key = k + '.' + L + '.' + pal; if (key in xTints) { const h = xTints[key]; if (h) h.u = ++xUse; return h; }
  const d = PFX[k], q = d && d[L], pic = d && pfxSheet(d.s); let c = null; if (pic && !pic.ok) return null; // asked again once it is in
  if (q && (XPAL[pal] || !PFX_GREY[d.s])) try {
    const lt = L === 'l', fw = lt ? q[2] / 2 + 1 : q[2], fh = lt ? q[3] / 2 + 1 : q[3];
    c = document.createElement('canvas'); c.width = fw * Math.min(q[4], d.n); c.height = fh * Math.ceil(d.n / q[4]);
    const g = c.getContext('2d'); g.drawImage(pic, q[0], q[1], c.width, c.height, 0, 0, c.width, c.height);
    if (PFX_GREY[d.s]) { const im = g.getImageData(0, 0, c.width, c.height), a = im.data, lut = xLut(pal, lt);
    for (let i = 0; i < a.length; i += 4) if (a[i + 3]) { const j = a[i] * 3; a[i] = lut[j]; a[i + 1] = lut[j + 1]; a[i + 2] = lut[j + 2]; }
    g.putImageData(im, 0, 0); }
  } catch (er) { c = null; if (PFX_GREY[d.s]) mTintBad = true; } // a page opened from disk may not read pictures back: the moves keep their stand-in effects
  if (c) { c.u = ++xUse; c.b = c.width * c.height * 4; xTintB += c.b; if (xTintB > X_TINT_MAX) xTrim(); }
  return (xTints[key] = c);
}
function xFree(key) { const c = xTints[key]; if (c) { xTintB -= c.b; c.width = c.height = 0; } delete xTints[key]; } // a canvas sized to nothing gives its memory back at once
function xTrim() { Object.keys(xTints).filter(function (k) { return xTints[k]; }).sort(function (a, b) { return xTints[a].u - xTints[b].u; }).forEach(function (k) { if (xTintB > X_TINT_MAX * 0.75) xFree(k); }); }
function xClear() { Object.keys(xTints).forEach(xFree); xTintB = 0; for (const n in XLOOK) delete XLOOK[n].ok; }
// How big an effect is drawn: a blast as wide as what it hurts, a step of a quarter so its pixels stay near even.
function xSize(k, r) { const q = PFX[k].f || PFX[k].l; return Math.max(0.5, Math.round(r / (q[2] * 0.8) * 4) / 4); }
// One played where something happened, facing the way a was (mirrored rather than upside down when that is to the left).
// A blast's light is dimmed: spread that wide, it would wash the ground out.
function xAt(L, k, x, y, o) { o = o || {}; o.pal = L.pal; if (X_AREA[k] && !o.la) o.la = 0.55; if (o.a !== undefined) { const left = Math.cos(o.a) < 0; o.fl = left; o.rot = left ? o.a - Math.PI : o.a; } return pfxAdd(k, x, y, o); }
// A shot in flight: its effect turned the way it flies, looping, a size up on an ultimate.
function xShot(p, L, t) {
  const d = PFX[L.k], a = Math.atan2(p.vy, p.vx), left = Math.cos(a) < 0, f = Math.floor(t * d.fps / 60 + p.id * 3) % d.n, s = p.mv.ult ? 2 : p.small || p.hex ? 0.75 : 1;
  light(p.x, p.y + 12, 60 * s, xRgb(L.pal), 0.3);
  gA.globalAlpha = 0.22; gA.fillStyle = '#000'; pxOval(gA, p.x, p.y + 13, Math.round(4 * s), Math.max(1, Math.round(1.6 * s))); gA.globalAlpha = 1;
  if (p.hook && p.src && !p.src.dead) chain(p.src.x, p.src.y - 14, p.x, p.y, xCol(p.mv));
  pfxDraw(L.k, 'f', f, p.x, p.y, s, left, 1, L.pal, left ? a - Math.PI : a, 0, gA); pfxDraw(L.k, 'l', f, p.x, p.y, s, left, 1, L.pal, left ? a - Math.PI : a);
}
function xRgb(pal) { const n = parseInt(XPAL[pal][4].slice(1), 16); return (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255); }
// A beam: its effect from the hand (or mouth) the way it was fired, stretched to the beam's reach, as thick as the beam.
// L.k: the grey beam (PFX.beam), or a jet, a flame or a frost breath from the colour pictures (each from its nozzle).
function xBeam(u, B, L, x, y, t) {
  const k = L.k, d = PFX[k], q = d.f || d.l, pv = d.piv || [0, 0], a = Math.atan2(B.ay, B.ax), left = B.ax < 0, f = Math.floor(t * d.fps / 60) % d.n, s = clamp(B.w / 14, 1, 2), reach = (q[2] - q[5] - pv[0]) * 2 * s;
  const X = x + B.ax * 16, Y = y - 12 + B.ay * 16, sx = B.len / reach, c = xRgb(L.pal), r = left ? a - Math.PI : a;
  light(X, Y + 12, 50 * s, c, 0.35); light(x + B.ax * B.len * 0.5, y + B.ay * B.len * 0.5, B.len * 0.5, c, 0.2); light(x + B.ax * B.len, y + B.ay * B.len, 70 * s, c, 0.4);
  pfxDraw(k, 'b', f, X, Y, s, left, 1, L.pal, r, sx, gA); pfxDraw(k, 'f', f, X, Y, s, left, 1, L.pal, r, sx, gA); pfxDraw(k, 'l', f, X, Y, s, left, 1, L.pal, r, sx);
}
// What each kind of event plays, for a move with a look. Returns whether it did, so the stand-in can be drawn faint.
function xEvent(e) {
  const L = xLook(e.mn); if (!L) return mEvent(e); const k = L.k;
  switch (e.t) {
    case 'impact': if (e.miss) return false; // a shot that hits: a blast for an energy ball, a spark for a blade or a bolt
      if (k === 'orb' || k === 'fire') return xAt(L, 'pop', e.x, e.y + 14, { s: e.big ? 0.5 : 0.35, h: 14 });
      return xAt(L, X_BLOW[k] ? k : 'hit', e.x, e.y + 14, { a: Math.atan2(e.vy, e.vx), h: 14 });
    case 'swing': { const a = e.a, fx = Math.cos(a), fy = Math.sin(a), u = unitById(e.id), s = u && u.ultMv && u.ultMv.n === e.mn ? 1 : 0.75;
      if (X_BLOW[k] || X_AREA[k]) return e.n ? true : xAt(L, X_BLOW[k] ? k : 'hit', e.x + fx * e.r * 0.6, e.y + fy * e.r * 0.45, { fl: fx < 0 }); // a blow shows on whoever it hits
      return xAt(L, k, e.x + fx * 8, e.y + fy * 6, { id: e.id, fl: fx < 0, s: s }); }
    case 'burst': return xAt(L, X_AREA[k] ? k : X_BLOW[k] ? k : 'hit', e.x, e.y + 1, { fl: !!e.fl, s: X_AREA[k] ? 0.5 : 1 });
    case 'nova': { const a = X_AREA[k] ? k : 'burst'; return xAt(L, a, e.x, e.y, { s: xSize(a, e.r) }); } // a blast, a landing, a strike from above
    case 'spray': { const d = PFX.breath.f, s = clamp(e.r / ((d[2] - d[5]) * 2), 0.5, 1.5);
      return xAt(L, 'breath', e.x + Math.cos(e.a) * 14, e.y + Math.sin(e.a) * 14, { a: e.a, s: s, h: 12, T: 40 }); }
    case 'blink': xAt(L, 'warpout', e.x, e.y); return xAt(L, 'warpin', e.tx, e.ty);
    case 'snd': { const u = unitById(e.id); if (!u || (k !== 'spin' && k !== 'thrust' && k !== 'upper' && k !== 'slash' && k !== 'xslash' && k !== 'claw')) return false; // a dash: its blow goes with it
      return xAt(L, k, u.x, u.y, { id: u.id, fl: u.dash ? u.dash.dx < 0 : u.fx < 0, s: u.dash && u.dash.mv.ult ? 1 : 0.85 }); }
    case 'cast': { const u = unitById(e.id); if (!u) return false; const self = e.k === 'power' || e.k === 'haste' || e.k === 'guard' || e.k === 'heal' || e.k === 'rally';
      if (self) return xAt(L, k === 'charge' || k === 'burst' || k === 'warpout' ? k : 'charge', u.x, u.y, { id: u.id, fl: u.fx < 0, T: k === 'charge' ? Math.max(40, e.w + 30) : 0 });
      if (e.k === 'beam' || (u.cast && u.cast.s === 2)) return xAt(L, 'charge', u.x, u.y, { id: u.id, fl: e.ax < 0, T: e.w + 6 }); // gathering itself for a beam or an ultimate
      return false; }
  }
  return false;
}
// ----- Pokémon moves (js/movefx.js) -----
// Each Pokémon move is drawn with the effects its look names for each part of it: those from the pictures in colour as
// they are, those from the grey ones painted in a ramp, as a crossover attack's are. The move's Showdown animation then
// keeps only how it moves the Pokémon (a lunge, a recoil) and its shake of the screen (js/moveanim.js), and the type's
// particles, slashes and rings that stood in are drawn faint or not at all.
const M_NOZ = { breath: 1, fbreath: 1, flame: 1, frost: 1, jet: 1, beam: 1 }; // sprayed from the mouth, turned the way it goes
// A swing carried with whoever swings, from its front (drawn this much of its reach further ahead, for one drawn about
// its middle). Any other blow lands on whoever is hit.
const M_CARRY = { slash: 0, xslash: 0, claw: 0, upper: 0, thrust: 0, spin: 0, flurry: 0, whip: 0, vine: 0.1, reap: 0.45, sweep: 0.45 };
const M_TURN = { hit: 1, punch: 1, claw: 1, slash: 1, xslash: 1, thrust: 1, upper: 1, flurry: 1 }; // where it lands, turned the way the blow went
const M_LINE = { thorns: 1, spikes: 1 }; // a row standing up out of the ground, from where it starts out to one side
// How big an effect is drawn where something is hit (1: as baked); the light of one that spreads wide is dimmed.
const M_HITS = { pop: 0.4, dirt: 0.4, slam: 0.4, burst: 0.5, dark: 0.4, clap: 0.45, fring: 0.5, wave: 0.45, geyser: 0.5, spike: 0.45, quake: 0.4, leaves: 0.7, gas: 0.5, thorns: 0.55, spikes: 0.45, smite: 0.4, stars: 0.5, strike: 0.35, pillar: 0.4, twist: 0.5, sweep: 0.8, feather: 0.8, hammer: 0.8, spore: 0.55, hit: 1.3, punch: 1.25, claw: 1.5, cleave: 0.8 };
const M_WIDE = { pop: 1, slam: 1, burst: 1, dark: 1, pillar: 1, strike: 1, twist: 1, smite: 1, stars: 1, wave: 1, geyser: 1, clap: 1, fring: 1, quake: 1, spike: 1, dirt: 1, leaves: 1, gas: 1, thorns: 1, spikes: 1 };
const MLOOK = {}, mShooter = {}, mHits = []; let mByName = null, mTintBad = false;
function mMove(mn) { if (!mByName) { mByName = {}; MOVES.forEach(function (m) { mByName[m.n] = m; }); } return mByName[mn]; }
// Move mn's look: its type's, with what the move has of its own over it, each effect checked to be in js/pixelfx.js.
function mLook(mn) {
  if (!mn || typeof MFX_TYPE === 'undefined' || typeof XPAL === 'undefined' || typeof PFX === 'undefined') return null;
  if (MLOOK[mn] !== undefined) return MLOOK[mn];
  const m = mMove(mn); if (!m || XLOOK[mn] || !MFX_TYPE[m.t]) return (MLOOK[mn] = null);
  const pal = /pal=(\w+)/.exec(MFX_TYPE[m.t])[1], L = mfxParse(MFX_TYPE[m.t], pal); if (MFX_MOVE[mn]) Object.assign(L, mfxParse(MFX_MOVE[mn], pal));
  if (m.drain && !L.drain) L.drain = { k: 'drain', pal: pal };
  Object.keys(L).forEach(function (r) { const R = L[r]; if (r !== 'pal' && (!PFX[R.k] || (PFX_GREY[PFX[R.k].s] && !XPAL[R.pal]))) delete L[r]; });
  return (MLOOK[mn] = L);
}
// An effect that can be drawn now: its picture is in (asked for if not), and one from a grey picture could be painted.
function mReady(R) { const d = PFX[R.k]; if (!pfxOk() || !pfxSheet(d.s).ok) return false; return !PFX_GREY[d.s] || !!xTint(R.k, d.f ? 'f' : 'l', R.pal); }
function mRole(mn, r) { const L = mLook(mn), R = L && L[r]; return R && mReady(R) ? R : null; }
// Whether all of move mn's look can be drawn, so its Showdown animation can leave its own pictures out.
function mLite(mn, k) { const L = mLook(mn), m = mMove(mn), use = M_ROLES[k || (m && m.k)]; if (!L || mTintBad || !pfxOk()) return false; for (const r in L) if (r !== 'pal' && (!use || use.indexOf(r) >= 0) && !pfxSheet(PFX[L[r].k].s).ok) return false; return true; } // k: the kind it was cast as
// The pictures a match's moves need, asked for as it starts (0.4 to 0.9 MB each, kept by the service worker).
// The parts of a look each kind of move can play (mEvent): a match fetches and paints only those. A kind not here: all.
const M_ROLES = { shot: ['shot', 'hit', 'drain'], multi: ['shot', 'hit', 'drain'], hex: ['shot', 'hex'], hook: ['shot', 'hit'], melee: ['blow', 'hit', 'drain'], flurry: ['blow', 'hit', 'drain'],
  dash: ['dash', 'hit'], beam: ['beam'], cone: ['cone'], nova: ['area'], rally: ['area', 'self'], air: ['land'], leap: ['land'], burrow: ['land'], rain: ['zone'], erupt: ['zone'],
  heal: ['self'], power: ['self'], guard: ['self'], haste: ['self'], blink: ['hit'], wall: ['wall'] };
function mPreload(S) {
  for (const k in mShooter) delete mShooter[k]; mHits.length = 0; mLookQ.length = 0; if (typeof PFX_IMG === 'undefined') return;
  S.mons.forEach(function (u) { (u.mv || []).concat(u.ultMv ? [u.ultMv] : []).forEach(function (m) { const L = m && mLook(m.n), use = m && M_ROLES[m.k]; if (L) for (const r in L) if (r !== 'pal' && (!use || use.indexOf(r) >= 0)) {
    pfxSheet(PFX[L[r].k].s); [L[r]].concat(L[r].and ? [L[r].and] : []).forEach(mQueue); }
    if (L) (m.k === 'blink' ? ['warpout', 'warpin'] : m.k === 'beam' || m.ult ? ['charge'] : []).forEach(function (k) { pfxSheet(PFX[k].s); mQueue({ k: k, pal: L.pal }); }); }); }); // a beam's or an Ultimate's gathering, a blink's
  ['crit', 'heal', 'land', 'sleep', 'poof', 'lvlup'].forEach(function (k) { if (PFX[k]) mQueue({ k: k }); }); // every match's own, from the first picture
}
function mQueue(E) { ['b', 'f', 'l'].forEach(function (y) { if (PFX[E.k][y]) mLookQ.push([E.k, y, PFX_GREY[PFX[E.k].s] ? E.pal : '']); }); }
// The match's move looks, painted (or cut from their colour picture) one layer a frame as it starts, rather than in the
// frame an effect first plays: a layer is up to 15 ms on a slow phone, and the first from a picture decodes all of it.
// Only the parts the moves' kinds play (M_ROLES): about 22 MB for a Skirmish, 35 to 41 MB for the Rift. Stops once the
// paint cache is 85% full, so warming never pushes out what is in use.
const mLookQ = [];
function mLookWarm() {
  if (xTintB > X_TINT_MAX * 0.85) { mLookQ.length = 0; return; }
  for (let i = 0; i < mLookQ.length; i++) { const w = mLookQ[i]; if (!pfxSheet(PFX[w[0]].s).ok) continue; mLookQ.splice(i--, 1); if (!((w[0] + '.' + w[1] + '.' + w[2]) in xTints)) { xTint(w[0], w[1], w[2]); return; } }
}
// A drain move's shot: who fired it, for the life it draws back when it lands.
function mShot(e) { const p = S.proj.find(function (q) { return q.id === e.pid; }), L = p && p.mv && mLook(p.mv.n); if (L && L.drain) mShooter[e.pid] = e.id; }
function mAt(R, x, y, o) { o = o || {}; o.pal = R.pal; if (M_WIDE[R.k] && !o.la) o.la = 0.55; if (PFX[R.k].loop && !o.T) o.T = 45; /* a loop played where something happened stops */ if (o.a !== undefined) { const left = Math.cos(o.a) < 0; o.fl = left; o.rot = M_TURN[R.k] || M_NOZ[R.k] ? (left ? o.a - Math.PI : o.a) : 0; } return pfxAdd(R.k, x, y, o); }
function mHit(R, x, y, o) { o.s = (M_HITS[R.k] || 1) * (o.s || 1); return mAt(R, x, y, o); }
// Life drawn from (x, y) back to unit id: the stream runs from its far end (104 art pixels along, 24 up) to the feet.
function mDrain(mn, x, y, id) {
  const R = mRole(mn, 'drain'), u = id !== undefined && unitById(id); if (!R || !u || u.dead) return;
  const dx = x - u.x, dy = y - u.y, d = Math.hypot(dx, dy); if (d < 8) return; const a = Math.atan2(dy, dx), left = dx < 0;
  pfxAdd(R.k, u.x, u.y, { pal: R.pal, id: u.id, fl: left, rot: left ? a - Math.PI - 0.23 : a + 0.23, sx: clamp(d / 214, 0.35, 3), h: 6 });
}
// A blast as wide as r about (x, y). A crashing wave comes in from both sides; a row of thorns or spikes runs out both ways;
// a fissure ('quake+dirt') has its second effect bursting from the middle.
function mArea(R, x, y, r) {
  const q = PFX[R.k].f || PFX[R.k].l;
  if (R.k === 'wave') { const s = clamp(r / 230, 0.45, 1.3); mAt(R, x + r * 0.3, y, { s: s }); return mAt(R, x - r * 0.3, y, { s: s, fl: true }); }
  if (M_LINE[R.k]) { const s = clamp(r / ((q[2] - q[5]) * 2), 0.4, 1.4); mAt(R, x, y + 2, { s: s }); return mAt(R, x, y - 2, { s: s, fl: true }); }
  const ok = mAt(R, x, y, { s: xSize(R.k, r) }); if (R.and && mReady(R.and)) mAt(R.and, x, y + 1, { s: xSize(R.and.k, r * 0.6) }); // and one more at its heart
  return ok;
}
// What each kind of event plays for a Pokémon move: as xEvent for a crossover fighter's (it hands these on).
function mEvent(e) {
  const L = mLook(e.mn); if (!L) return false; const m = mMove(e.mn);
  switch (e.t) {
    case 'impact': { const sh = mShooter[e.pid]; delete mShooter[e.pid]; if (e.miss) return false;
      const R = (m.k === 'hex' && mRole(e.mn, 'hex')) || mRole(e.mn, 'hit'); if (!R) return false;
      if (L.drain) mDrain(e.mn, e.x, e.y + 14, sh);
      return mHit(R, e.x, e.y + 14, { a: Math.atan2(e.vy, e.vx), h: 14, s: e.big ? 1 : 0.7 }); }
    case 'burst': { // on whoever a blow, a dash or a blink hit: a blow that lands is drawn there, a carried swing's spark in the type's own
      const B = (m.k === 'melee' || m.k === 'flurry') && mRole(e.mn, 'blow'), R = B && M_CARRY[B.k] === undefined ? B : mRole(e.mn, 'hit'); if (!R) return false;
      if (L.drain) { if (mHits.length && mHits[0].t !== S.t) mHits.length = 0; if (mHits.length < 4) mHits.push({ x: e.x, y: e.y, mn: e.mn, t: S.t }); }
      return mHit(R, e.x, e.y + 1, { fl: !!e.fl, s: R === B ? 1 : 0.85 }); }
    case 'swing': { const R = mRole(e.mn, 'blow'); if (!R) return false; const fx = Math.cos(e.a), fy = Math.sin(e.a), u = unitById(e.id), ult = u && u.ultMv && u.ultMv.n === e.mn;
      if (L.drain && u) for (let i = 0; i < mHits.length; i++) if (mHits[i].mn === e.mn && mHits[i].t === S.t) mDrain(e.mn, mHits[i].x, mHits[i].y, u.id);
      const off = M_CARRY[R.k]; if (off === undefined) return e.n ? true : mHit(R, e.x + fx * e.r * 0.6, e.y + fy * e.r * 0.45, { fl: fx < 0 }); // a blow shows on whoever it hits
      return mAt(R, e.x + fx * (8 + off * e.r), e.y + fy * (6 + off * e.r * 0.6), { id: off ? undefined : e.id, fl: fx < 0, s: ult ? 1.2 : 1 }); }
    case 'nova': { // a blast, a landing, each strike of an ultimate's rain or eruption
      const R = (e.zone && mRole(e.mn, 'zone')) || ((m.k === 'leap' || m.k === 'air' || m.k === 'burrow') && mRole(e.mn, 'land')) || mRole(e.mn, 'area'); if (!R) return false;
      return mArea(R, e.x, e.y, e.r); }
    case 'spray': { const R = mRole(e.mn, 'cone'); if (!R) return false; const q = PFX[R.k].f || PFX[R.k].l, fx = Math.cos(e.a), fy = Math.sin(e.a);
      if (M_NOZ[R.k]) return mAt(R, e.x + fx * 14, e.y + fy * 14, { a: e.a, s: clamp(e.r / ((q[2] - q[5]) * 2), 0.5, 1.5), h: 12, T: 40 });
      if (M_LINE[R.k]) return mAt(R, e.x + fx * 10, e.y + fy * 8, { fl: fx < 0, s: clamp(e.r / ((q[2] - q[5]) * 2), 0.4, 1.4) });
      if (R.k === 'wave') return mAt(R, e.x + fx * e.r * 0.7, e.y + fy * e.r * 0.55, { fl: fx < 0, s: clamp(e.r / 300, 0.45, 1.2) });
      if (M_CARRY[R.k] !== undefined) return mAt(R, e.x + fx * e.r * 0.3, e.y + fy * e.r * 0.2, { fl: fx < 0, s: clamp(e.r / ((q[2] - q[5]) * 2.2), 0.6, 1.6) });
      return mAt(R, e.x + fx * e.r * 0.55, e.y + fy * e.r * 0.4, { fl: fx < 0, s: xSize(R.k, e.r * 0.6) }); }
    case 'cast': { const u = unitById(e.id); if (!u) return false; const self = e.k === 'power' || e.k === 'haste' || e.k === 'guard' || e.k === 'heal' || e.k === 'rally';
      if (self) { const R = mRole(e.mn, 'self'); return !!R && mAt(R, u.x, u.y, { id: u.id, fl: u.fx < 0, s: unitPx(u) / 2, T: PFX[R.k].loop ? 80 : 0 }); }
      if (e.k === 'beam' || (u.cast && u.cast.s === 2)) { const C = { k: 'charge', pal: L.pal }; return mReady(C) && mAt(C, u.x, u.y, { id: u.id, fl: e.ax < 0, T: e.w + 6 }); } // gathering itself for a beam or an ultimate
      return false; }
    case 'snd': { const u = unitById(e.id), R = u && u.dash && mRole(e.mn, 'dash'); if (!R) return false; // worn through a dash
      if (M_CARRY[R.k] !== undefined) return mAt(R, u.x, u.y, { id: u.id, fl: u.dash.dx < 0, s: u.dash.mv.ult ? 1 : 0.85 });
      return mAt(R, u.x, u.y, { id: u.id, fl: u.dash.dx < 0, s: unitPx(u) / 2, T: PFX[R.k].loop ? u.dash.t + 6 : 0 }); }
    case 'blink': { const C = { k: 'warpout', pal: L.pal }; if (!mReady(C)) return false; mAt(C, e.x, e.y); return mAt({ k: 'warpin', pal: L.pal }, e.tx, e.ty); }
    case 'wall': { const R = mRole(e.mn, 'wall'); if (!R) return false; // the ground bursting where each rock comes up
      for (let i = 0; i < e.n; i += 2) { const o = (i - (e.n - 1) / 2) * e.gap; mAt(R, e.x - e.ay * o, e.y + e.ax * o + 2, { s: (M_HITS[R.k] || 1) * 0.6, fl: i % 4 === 2 }); } return true; }
  }
  return false;
}
// A critical hit: the burst on whoever the number is over, its sparks flying the way the blow went.
function critFx(e) { let b = null, bd = 50 * 50;
  for (let i = 0; i < S.units.length; i++) { const u = S.units[i]; if (u.dead) continue; const dx = u.x - e.x, dy = u.y - (e.y + 36), d = dx * dx + dy * dy; if (d < bd) { bd = d; b = u; } }
  if (b) { const hd = hitDirOf(b, S.t); pfxAdd('crit', b.x, b.y, { fl: hd && hd.x < 0, s: isStruct(b) ? 1 : unitPx(b) / 2 }); } }
function drawDecor(d, t) {
  const x = Math.round(d.x / 2) * 2, y = Math.round(d.y / 2) * 2;
  if (d.dec === 'tot') { if (!ART.tot.ok) return; const f = Math.floor(t / 7 + d.x) % 7; ctx.drawImage(ART.tot, f * 64, d.team * 96, 64, 96, x - 64, y - 178, 128, 192); if (!paused) light(x, y - 70, 80, d.team ? '255,150,60' : '90,200,255', 0.3 + 0.05 * Math.sin(t * 0.3 + d.y)); }
  else if (ART.ban.ok) { const f = Math.floor(t / 8 + d.y) % 6; ctx.drawImage(ART.ban, f * 32, d.team * 64, 32, 64, x - 32, y - 128, 64, 128); }
}
// The river's open water moves: its three middle columns are redrawn with the animated water tile (not under the bridge or the boss's den).
// Waves over the open water the map's painter listed: Skirmish's deep river, and lightly over the Rift's shallow one.
function drawRiver(t) {
  if (!ART.wv.ok || !bg.water) return;
  const f = Math.floor(t / 9) % 14, W = bg.water, hw = vw / 2 / zoom + 32, hh = vh / 2 / zoom + 32; ctx.globalAlpha = MAP.river ? 0.2 : 0.45;
  if (bg.wclip) { ctx.save(); ctx.clip(bg.wclip); }
  for (let i = 0; i < W.length; i += 2) if (Math.abs(W[i] + 16 - camX) < hw && Math.abs(W[i + 1] + 16 - camY) < hh) ctx.drawImage(ART.wv, f * 16, 0, 16, 16, W[i], W[i + 1], 32, 32);
  if (bg.wclip) ctx.restore();
  ctx.globalAlpha = 1;
}
// Whether a unit at (x, y) is wading: in the Rift's shallow river or across Skirmish's ford.
function wading(x, y) { return MAP.river ? riverDist(MAP, x, y) < MAP.riverW / 2 - 6 && waterAt(MAP, x, y) : fordAt(MAP, x, y); }
// ----- ripple water (v119) -----
// The rivers' surface moves: a grid of wave heights, a cell to an art pixel, over the view and a margin round it, fixed to
// the map so it slides under the camera rather than swimming with it. Anyone wading lifts a crest ahead of it and drags a
// trough under it, so a V of wake opens behind a runner; a hit in the water, a shot skimming over it, a fish or a raindrop
// drops a ring. Waves bounce off the banks and the boardwalks and break into foam on the shallows beside them. It is drawn
// as a few flat tones over the painted water (a lit crest, a bright band, a dark trough, foam), so it stays as crisp as the
// art, and only over the box the waves have reached; once the water has settled, it sleeps. Cosmetic: Math.random, and
// only what your team can see makes waves.
const WAT = { map: '', W: 0, H: 0, gx: 0, gy: 0, h: null, v: null, m: null, r0: null, r1: null, img: null, u: null, cv: null, g: null, x0: 0, y0: 0, x1: -1, y1: -1, any: false, n: 0 }, WMG = 32;
const WCOL = (function () { const c = function (r, g, b, a) { return ((a << 24) | (b << 16) | (g << 8) | r) >>> 0; }; return { crest: c(226, 246, 255, 200), lit: c(150, 210, 244, 120), trough: c(14, 52, 110, 105), foam: c(255, 255, 255, 215) }; })();
// The water as painted: on the Rift, the river's wobbling outline (bakeRift's river(), cut to c.wclip), not the straight
// band the simulation wades in, so the waves meet the banks where you see them.
// WLN: a coarse map, 64 units to a square, of where a lane passes close enough to matter, so laneNear (the costly part)
// is asked only by the boardwalks.
let WLN = null;
function watWet(x, y) {
  if (!MAP.river) return waterAt(MAP, x, y);
  if (Math.abs(x - y - 24 * Math.sin((x + y) / 280)) * Math.SQRT1_2 > MAP.riverW / 2 - 6) return false;
  if (!WLN || WLN.id !== MAP.id) { const n = Math.ceil(MAP.W / 64), m = Math.ceil(MAP.H / 64), g = new Uint8Array(n * m); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) g[j * n + i] = laneNear(MAP, i * 64 + 32, j * 64 + 32) < MAP.laneW / 2 + 24 + 48 ? 1 : 0; WLN = { id: MAP.id, n: n, m: m, g: g, boss: MAP.camps.filter(function (c) { return c.sz === 'boss'; }) }; }
  const gi = Math.floor(x / 64), gj = Math.floor(y / 64); if (gi >= 0 && gj >= 0 && gi < WLN.n && gj < WLN.m && WLN.g[gj * WLN.n + gi] && laneNear(MAP, x, y) < MAP.laneW / 2 + 24) return false;
  for (let i = 0; i < WLN.boss.length; i++) { const c = WLN.boss[i], dx = c.x - x, dy = c.y - y; if (dx * dx + dy * dy < 22500) return false; }
  return true;
}
// Each cell's water, kept per map once worked out (0 not yet, else watCell + 1), and worked out ahead a little each frame
// (v122): a camera jump (a launch pad, a recall, a respawn) worked out a whole view afresh, a 25 to 74 ms hitch on the Rift.
let WMEM = null; const WARM_MS = 1; // at most a millisecond a frame: the Rift's is done in about 10 s on a computer
function watMemFor() { if (!WMEM || WMEM.id !== MAP.id) { const n = Math.ceil(MAP.W / 2) + 1, m = Math.ceil(MAP.H / 2) + 1; WMEM = { id: MAP.id, n: n, m: m, a: new Uint8Array(n * m), at: 0 }; } return WMEM; }
function watMem(cx, cy) {
  const M = WMEM && WMEM.id === MAP.id ? WMEM : watMemFor(); if (cx < 0 || cy < 0 || cx >= M.n || cy >= M.m) return 0; // (watCell: outside the map is dry)
  const i = cy * M.n + cx, v = M.a[i]; if (v) return v - 1;
  const c = watCell(cx, cy); M.a[i] = c + 1; return c;
}
function watWarm(ms) { const M = watMemFor(), a = M.a, N = a.length, n = M.n, t0 = performance.now(); let k = 0; while (M.at < N) { if (!a[M.at]) a[M.at] = watCell(M.at % n, (M.at / n) | 0) + 1; M.at++; if (++k === 64) { k = 0; if (performance.now() - t0 > ms) break; } } }
function watCell(cx, cy) { // 0 dry, 1 open water, 2 the shallows by a bank (waves break there and die sooner)
  const x = cx * 2 + 1, y = cy * 2 + 1; if (x < 0 || y < 0 || x > MAP.W || y > MAP.H || !watWet(x, y)) return 0;
  return watWet(x - 8, y) && watWet(x + 8, y) && watWet(x, y - 8) && watWet(x, y + 8) ? 1 : 2;
}
// Each row's water runs from r0 to r1 (none: W and -1): the waves are stepped and drawn only there, which on the Rift's
// diagonal river is about an eighth of the view. Kept as the view slides; worked out afresh now and then.
function watSpans(y0, y1) { const W = WAT.W, m = WAT.m; for (let y = y0; y <= y1; y++) { let a = W, b = -1; for (let x = 0, o = y * W; x < W; x++) if (m[o + x]) { if (a === W) a = x; b = x; } WAT.r0[y] = a; WAT.r1[y] = b; } }
function watCount() { watSpans(0, WAT.H - 1); let any = false; for (let y = 0; y < WAT.H; y++) if (WAT.r1[y] >= 0) { any = true; break; } WAT.any = any; }
function watSync(ix, iy) {
  if (!MAP.river && !MAP.deep) { WAT.any = false; WAT.map = MAP.id; return; }
  const W = wv.width + WMG * 2, H = wv.height + WMG * 2, gx = Math.floor((ix - WMG) / 8) * 8, gy = Math.floor((iy - WMG) / 8) * 8; // moved 8 cells at a time: sliding it every frame cost a phone 3 ms
  if (WAT.map !== MAP.id || WAT.W !== W || WAT.H !== H || Math.abs(gx - WAT.gx) >= W || Math.abs(gy - WAT.gy) >= H) {
    if (WAT.W !== W || WAT.H !== H || !WAT.h) { WAT.h = new Float32Array(W * H); WAT.v = new Float32Array(W * H); WAT.m = new Uint8Array(W * H); WAT.cv = document.createElement('canvas'); WAT.cv.width = W; WAT.cv.height = H; WAT.g = WAT.cv.getContext('2d'); WAT.img = WAT.g.createImageData(W, H); WAT.u = new Uint32Array(WAT.img.data.buffer); WAT.r0 = new Int16Array(H); WAT.r1 = new Int16Array(H); }
    else { WAT.h.fill(0); WAT.v.fill(0); }
    WAT.map = MAP.id; WAT.W = W; WAT.H = H; WAT.gx = gx; WAT.gy = gy; WAT.x1 = WAT.y1 = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) WAT.m[y * W + x] = watMem(gx + x, gy + y);
    watCount(); return;
  }
  const dx = gx - WAT.gx, dy = gy - WAT.gy; if (!dx && !dy) return;
  const N = W * H, off = dy * W + dx;
  (WAT.x1 >= WAT.x0 ? [WAT.h, WAT.v, WAT.m] : [WAT.m]).forEach(function (A) { if (off > 0) A.copyWithin(0, off, N); else A.copyWithin(-off, 0, N + off); }); // asleep, the heights are all 0: only the map of the water moves
  WAT.gx = gx; WAT.gy = gy;
  const fresh = function (x, y) { const i = y * W + x; WAT.h[i] = 0; WAT.v[i] = 0; WAT.m[i] = watMem(gx + x, gy + y); };
  if (dx > 0) for (let y = 0; y < H; y++) for (let x = W - dx; x < W; x++) fresh(x, y);
  else if (dx < 0) for (let y = 0; y < H; y++) for (let x = 0; x < -dx; x++) fresh(x, y);
  if (dy > 0) for (let y = H - dy; y < H; y++) for (let x = 0; x < W; x++) fresh(x, y);
  else if (dy < 0) for (let y = 0; y < -dy; y++) for (let x = 0; x < W; x++) fresh(x, y);
  // the rows' spans: moved with the rows, then across; the new rows worked out, the new columns added
  const r0 = WAT.r0, r1 = WAT.r1, fy0 = dy > 0 ? H - dy : 0, fy1 = dy > 0 ? H - 1 : dy < 0 ? -dy - 1 : -1;
  if (dy > 0) { r0.copyWithin(0, dy); r1.copyWithin(0, dy); } else if (dy < 0) { r0.copyWithin(-dy, 0, H + dy); r1.copyWithin(-dy, 0, H + dy); }
  const cx0 = dx > 0 ? W - dx : 0, cx1 = dx > 0 ? W - 1 : dx < 0 ? -dx - 1 : -1;
  for (let y = 0; y < H; y++) { if (y >= fy0 && y <= fy1) continue;
    if (r1[y] >= 0) { let a = Math.max(0, r0[y] - dx), b = Math.min(W - 1, r1[y] - dx); if (a > b) { a = W; b = -1; } r0[y] = a; r1[y] = b; }
    for (let x = cx0, o = y * W; x <= cx1; x++) if (WAT.m[o + x]) { if (x < r0[y]) r0[y] = x; if (x > r1[y]) r1[y] = x; } }
  if (fy1 >= fy0) watSpans(fy0, fy1);
  let any = false; for (let y = 0; y < H; y++) if (r1[y] >= 0) { any = true; break; } WAT.any = any; // water come into the view wakes it at once
  if (WAT.x1 >= WAT.x0) { WAT.x0 = Math.max(0, WAT.x0 - dx); WAT.x1 = Math.min(W - 1, WAT.x1 - dx); WAT.y0 = Math.max(0, WAT.y0 - dy); WAT.y1 = Math.min(H - 1, WAT.y1 - dy); if (WAT.x1 < WAT.x0 || WAT.y1 < WAT.y0) WAT.x1 = WAT.y1 = -1; }
  if (++WAT.n % 40 === 0) watCount();
}
// Push the water at (x, y) across a disc r map units wide: a < 0 drops it (a ring runs out), a > 0 lifts it.
function watPush(x, y, r, a) {
  if (!WAT.any || !WAT.h) return;
  const W = WAT.W, H = WAT.H, cx = Math.floor(x / 2) - WAT.gx, cy = Math.floor(y / 2) - WAT.gy, R = Math.max(1, Math.round(r / 2)), R2 = R * R + 1;
  if (cx < -R || cy < -R || cx >= W + R || cy >= H + R) return;
  const xa = Math.max(1, cx - R), xb = Math.min(W - 2, cx + R), ya = Math.max(1, cy - R), yb = Math.min(H - 2, cy + R); if (xa > xb || ya > yb) return;
  for (let yy = ya; yy <= yb; yy++) for (let xx = xa; xx <= xb; xx++) { const i = yy * W + xx, d2 = (xx - cx) * (xx - cx) + (yy - cy) * (yy - cy); if (d2 < R2 && WAT.m[i]) WAT.v[i] += a * (1 - d2 / R2); }
  if (WAT.x1 < WAT.x0) { WAT.x0 = xa; WAT.x1 = xb; WAT.y0 = ya; WAT.y1 = yb; }
  else { WAT.x0 = Math.min(WAT.x0, xa); WAT.x1 = Math.max(WAT.x1, xb); WAT.y0 = Math.min(WAT.y0, ya); WAT.y1 = Math.max(WAT.y1, yb); }
}
function watAt(x, y) { if (!WAT.any || WAT.x1 < WAT.x0) return 0; const cx = Math.floor(x / 2) - WAT.gx, cy = Math.floor(y / 2) - WAT.gy; return cx < 0 || cy < 0 || cx >= WAT.W || cy >= WAT.H ? 0 : WAT.h[cy * WAT.W + cx]; }
// One step of the waves, over the box they have reached: each cell is pulled toward its neighbours' level (a dry
// neighbour counts as level with it, so the bank throws the wave back), and loses a little; the box then shrinks to where
// the water still moves, and once it is still, the water sleeps.
function watStep() {
  if (WAT.x1 < WAT.x0) return;
  const W = WAT.W, h = WAT.h, v = WAT.v, m = WAT.m, x0 = Math.max(1, WAT.x0), x1 = Math.min(W - 2, WAT.x1), y0 = Math.max(1, WAT.y0), y1 = Math.min(WAT.H - 2, WAT.y1);
  const r0 = WAT.r0, r1 = WAT.r1;
  for (let y = y0; y <= y1; y++) for (let x = Math.max(x0, r0[y]), xb = Math.min(x1, r1[y]), i = y * W + x; x <= xb; x++, i++) { const k = m[i]; if (!k) continue; const c = h[i];
    const lap = (m[i - 1] ? h[i - 1] : c) + (m[i + 1] ? h[i + 1] : c) + (m[i - W] ? h[i - W] : c) + (m[i + W] ? h[i + W] : c) - 4 * c;
    v[i] = (v[i] + lap * 0.45) * (k === 2 ? 0.88 : 0.962); }
  let nx0 = 1e9, nx1 = -1, ny0 = 1e9, ny1 = -1;
  for (let y = y0; y <= y1; y++) for (let x = Math.max(x0, r0[y]), xb = Math.min(x1, r1[y]), i = y * W + x; x <= xb; x++, i++) { if (!m[i]) continue; const n = (h[i] + v[i]) * 0.996; h[i] = n;
    if (n > 0.03 || n < -0.03 || v[i] > 0.03 || v[i] < -0.03) { if (x < nx0) nx0 = x; if (x > nx1) nx1 = x; if (y < ny0) ny0 = y; if (y > ny1) ny1 = y; } }
  if (nx1 < 0) { h.fill(0); v.fill(0); WAT.x1 = WAT.y1 = -1; return; } // all of it, not just the box: asleep, watSync no longer carries the heights along
  WAT.x0 = Math.max(0, nx0 - 2); WAT.x1 = Math.min(W - 1, nx1 + 2); WAT.y0 = Math.max(0, ny0 - 2); WAT.y1 = Math.min(WAT.H - 1, ny1 + 2);
}
// What moves the water each frame: everyone wading that your team can see (a crest pushed ahead, a trough dragged under,
// and standing still a slow ring every so often), shots skimming over it, and in the rain, drops all over it.
function watSources(t) {
  const H = S.human;
  for (let i = 0; i < S.units.length; i++) { const u = S.units[i]; if (u.dead || u.air || isStruct(u) || !seen(u.x, u.y, 80)) { u.wwx = undefined; continue; }
    if (!wading(u.x, u.y) || hidden(S, H.team, u) || fogged(u.x, u.y)) { u.wwx = undefined; continue; }
    const px = u.wwx === undefined ? u.x : u.wwx, py = u.wwx === undefined ? u.y : u.wwy, sx = u.x - px, sy = u.y - py, s = Math.hypot(sx, sy); u.wwx = u.x; u.wwy = u.y;
    const r = Math.min(24, (u.r || 14) * 0.8);
    if (s > 0.4 && s < 30) { const k = Math.min(s, 4); watPush(u.x + sx / s * r * 0.8, u.y + sy / s * r * 0.5, 4, 0.05 * k); if ((t + u.id * 5) % 6 === 0) watPush(u.x - sx / s * 4, u.y - 2 - sy / s * 4, 6, -0.32 * k); } // a crest pushed ahead; a ring dropped at each stride
    else if ((t + u.id * 13) % 50 === 0) watPush(u.x, u.y - 2, 4, -0.9);
  }
  for (let i = 0; i < S.proj.length; i++) { const p = S.proj[i]; if (seen(p.x, p.y, 40) && waterAt(MAP, p.x, p.y) && !fogged(p.x, p.y)) watPush(p.x, p.y, 3, -0.18); }
  if (S.event && S.event.on && S.event.k === 'rain' && WAT.any) for (let k = 0; k < 6; k++) { const x = (WAT.gx + WMG + Math.random() * (WAT.W - WMG * 2)) * 2, y = (WAT.gy + WMG + Math.random() * (WAT.H - WMG * 2)) * 2; if (waterAt(MAP, x, y)) watPush(x, y, 2, -0.9); }
}
let watHalf = 0;
function drawWater(t, ix, iy) {
  watSync(ix, iy); if ((MAP.river || MAP.deep) && WMEM && WMEM.at < WMEM.a.length) watWarm(WARM_MS); // the rest of the map's water, a little a frame (v122)
  if (!WAT.any) return;
  if (QL > 2) { if (WAT.x1 >= WAT.x0) { WAT.h.fill(0); WAT.v.fill(0); WAT.x1 = WAT.y1 = -1; } return; } // js/steady.js: still water
  if (!paused && (QL < 1 || ++watHalf & 1)) { watSources(t); watStep(); }
  if (WAT.x1 < WAT.x0) return;
  const W = WAT.W, h = WAT.h, m = WAT.m, U = WAT.u, r0 = WAT.r0, r1 = WAT.r1, x0 = Math.max(1, WAT.x0), x1 = Math.min(W - 2, WAT.x1), y0 = Math.max(1, WAT.y0), y1 = Math.min(WAT.H - 2, WAT.y1), C = WCOL, ph = t >> 2;
  if (bg.wclip) { ctx.save(); ctx.clip(bg.wclip); }
  // in bands of 24 rows, each sent to the screen only as wide as the water in it: across the Rift's diagonal river the box
  // the waves fill can be the whole view, the water in it an eighth of that
  const B = WAT.B || (WAT.B = []); B.length = 0;
  for (let yb = y0; yb <= y1; yb += 24) { const ye = Math.min(y1, yb + 23); let bx0 = W, bx1 = -1;
    for (let y = yb; y <= ye; y++) { const a = Math.max(x0, r0[y]), b = Math.min(x1, r1[y]); if (a <= b) { if (a < bx0) bx0 = a; if (b > bx1) bx1 = b; } }
    if (bx1 < 0) continue;
    for (let y = yb; y <= ye; y++) { const o = y * W, xa = Math.max(bx0, r0[y]), xb = Math.min(bx1, r1[y]);
      if (xa > xb) { U.fill(0, o + bx0, o + bx1 + 1); continue; } if (xa > bx0) U.fill(0, o + bx0, o + xa); if (xb < bx1) U.fill(0, o + xb + 1, o + bx1 + 1);
      for (let x = xa, i = o + xa; x <= xb; x++, i++) { const k = m[i]; if (!k) { U[i] = 0; continue; } const c = h[i];
        // the light comes from the upper left: a slope facing it is lit, one facing away is in shadow
        const l = (m[i - 1] ? h[i - 1] : c) - (m[i + 1] ? h[i + 1] : c) + (m[i - W] ? h[i - W] : c) - (m[i + W] ? h[i + W] : c), a = c < 0 ? -c : c;
        U[i] = k === 2 && (a > 0.7 || (a > 0.3 && ((x + y * 3 + ph) & 3) === 0)) ? C.foam : l < -0.9 ? C.crest : l < -0.35 ? C.lit : l > 0.6 ? C.trough : 0; } }
    B.push(bx0, yb, bx1 - bx0 + 1, ye - yb + 1); }
  for (let i = 0; i < B.length; i += 4) WAT.g.putImageData(WAT.img, 0, 0, B[i], B[i + 1], B[i + 2], B[i + 3]); // all sent first, then all drawn: alternating them stalls
  for (let i = 0; i < B.length; i += 4) ctx.drawImage(WAT.cv, B[i], B[i + 1], B[i + 2], B[i + 3], (WAT.gx + B[i]) * 2, (WAT.gy + B[i + 1]) * 2, B[i + 2] * 2, B[i + 3] * 2);
  if (bg.wclip) ctx.restore();
}
// ----- things on the water (v119) -----
// Lily pads rooted in the shallows by the banks: each rides the waves (a pixel up on a crest), is shoved by them and by
// anyone wading through, and swings back to where it grows. Leaves the current carries down the river, turning as they
// go, until a bank or a boardwalk stops them. And now and then a fish jumps out of open water nobody is near, with a ring
// where it leaves and another where it lands. Drawn from little sprites made here, one pixel to an art pixel.
let PADS = null, fishT = 300, leafT = 0; const LEAVES = [], FISH = [];
const FLT = (function () {
  const mk = function (w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = f(x, y); if (k) { g.fillStyle = k; g.fillRect(x, y, 1, 1); } } return c; };
  const pad = function (rx, ry, th, fl) { const w = rx * 2 + 1, h = ry * 2 + 1, cx = rx, cy = ry;
    const inn = function (x, y) { const dx = x - cx, dy = y - cy, q = (dx / (rx + 0.5)) * (dx / (rx + 0.5)) + (dy / (ry + 0.5)) * (dy / (ry + 0.5)); if (q > 1) return false; let d = Math.atan2(dy * rx / ry, dx) - th; d = Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); return !(d < 0.34 && q > 0.05); };
    return mk(w, h, function (x, y) { if (!inn(x, y)) return null; if (fl && ((x === cx && y === cy - 1) || (x === cx + 1 && y === cy - 1) || (x === cx && y === cy))) return x === cx && y === cy - 1 ? '#fff0f6' : '#f08cb8';
      if (!inn(x - 1, y) || !inn(x + 1, y) || !inn(x, y - 1) || !inn(x, y + 1)) return y < cy ? '#3c7a34' : '#2a5a28'; return (x - cx) + (y - cy) * 1.6 < -rx * 0.5 ? '#94d070' : '#55a046'; }); };
  const P = []; [[4, 2], [3, 2], [5, 3]].forEach(function (s, i) { [0.5, 2.6, -0.9, 3.9].forEach(function (th, j) { P.push(pad(s[0], s[1], th, (i + j) % 4 === 1)); }); });
  const LC = [['#e0a038', '#a05a20'], ['#d8602c', '#8a3418'], ['#e8c850', '#9a7a24'], ['#7ab04a', '#3e6a28']];
  const LF = [[[0, 1, 1], [1, 1, 0], [2, 1, 0]], [[0, 0, 1], [1, 1, 0], [2, 2, 0]], [[1, 0, 1], [1, 1, 0], [1, 2, 0]], [[2, 0, 1], [1, 1, 0], [0, 2, 0]]]; // stem first, a pixel darker
  const L = LC.map(function (c) { return LF.map(function (f) { return mk(3, 3, function (x, y) { for (let i = 0; i < f.length; i++) if (f[i][0] === x && f[i][1] === y) return c[f[i][2]]; return null; }); }); });
  // a fish facing right, 7 pixels long; leaning head up, level and head down as it rises, tops out and dives
  const FB = ['t.sss..', 'tbbbbbo', 't.lll..'], FC = { t: '#2f6aa0', s: '#3a7ab4', b: '#94d0f4', l: '#ffffff', o: '#101828' };
  const F = [-1, 0, 1].map(function (tl) { return mk(7, 6, function (x, y) { const yy = y - 1 - Math.round((x - 3) * tl * 0.34); return yy >= 0 && yy < 3 && FB[yy][x] !== '.' ? FC[FB[yy][x]] : null; }); });
  return { P: P, L: L, F: F };
})();
function padsInit() {
  PADS = { id: MAP.id, L: [] }; if (!MAP.river && !MAP.deep) return;
  const n = MAP.river ? 60 : 22;
  for (let k = 0; k < 3000 && PADS.L.length < n; k++) {
    let x, y; if (MAP.river) { const u = 300 + Math.random() * (MAP.W * 2 - 600), s = Math.random() < 0.5 ? -1 : 1, d = 24 * Math.sin(u / 280) + s * (34 + Math.random() * 10) * Math.SQRT2; x = (u + d) / 2; y = (u - d) / 2; }
    else { x = MAP.RX + (Math.random() < 0.5 ? -1 : 1) * (36 + Math.random() * 14); y = Math.random() < 0.3 ? 20 + Math.random() * 70 : MAP.deep.s + 20 + Math.random() * (MAP.H - MAP.deep.s - 40); }
    if (!watWet(x, y) || !watWet(x + 10, y + 10) || !watWet(x - 10, y - 10) || (MAP.laneW && laneNear(MAP, x, y) < MAP.laneW / 2 + 70) || MAP.camps.some(function (c) { return Math.hypot(c.x - x, c.y - y) < 190; })) continue;
    const m = 1 + ((Math.random() * 3) | 0); // a few together
    for (let j = 0; j < m; j++) { const px = x + (Math.random() - 0.5) * 30, py = y + (Math.random() - 0.5) * 18; if (watWet(px, py)) PADS.L.push({ ax: px, ay: py, x: px, y: py, vx: 0, vy: 0, s: (Math.random() * FLT.P.length) | 0 }); }
  }
}
// ----- the ground answers (v119) -----
// A big hit, and more an Ultimate, shakes the ground: a ring runs out from it that lays the tall grass flat as it passes
// (drawGrass), and it throws up dust and bits of whatever it landed on, dirt, sand or turf. Pokémon walking on the sandy
// banks leave footprints that fade, darker while their feet are still wet from the river.
const SHOCKS = [], PRINTS = [];
function groundAt(x, y) {
  if (MAP.id === 'arena') return 'turf';
  if (waterAt(MAP, x, y)) return 'water';
  if (MAP.river) { const d = Math.abs(x - y - 24 * Math.sin((x + y) / 280)) * Math.SQRT1_2; if (d < MAP.riverW / 2 + 22 && laneNear(MAP, x, y) > MAP.laneW / 2 + 24) return 'sand'; return laneNear(MAP, x, y) < MAP.laneW / 2 ? 'dirt' : 'grass'; }
  if (MAP.deep && Math.abs(x - MAP.RX) < 80 && Math.abs(y - MAP.LY) > 160) return 'sand';
  return MAP.LY !== undefined && Math.abs(y - MAP.LY) < 150 ? 'dirt' : 'grass';
}
const GBITS = { dirt: ['#b08a5a', '#7e6040'], sand: ['#ead8a4', '#c4aa74'], turf: ['#6aa84a', '#3e7a34'], grass: ['#6aa84a', '#3e7a34'] };
function quake(x, y, r, big) {
  if (st.calm || !seen(x, y, 60)) return;
  SHOCKS.push({ x: x, y: y, r: 0, R: r, v: big ? 6 : 5 }); if (SHOCKS.length > 6) SHOCKS.shift();
  stkShake(x, y, r, big);
  const gk = groundAt(x, y); if (gk === 'water') return; const B = GBITS[gk];
  emit('dust', x, y, 2, big ? 12 : 7, { spd: big ? 3 : 2.2, life: 28, s: 6, jx: 18, c: gk === 'turf' || gk === 'grass' ? '#d8e4c0' : B[0] });
  emit('debris', x, y, 4, big ? 8 : 4, { spd: 2.2, up: 2.6, life: 24, s: 2.5, jx: 10, c: B[1] });
  if (big) for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832, px = x + Math.cos(a) * r * 0.55, py = y + Math.sin(a) * r * 0.4, g2 = groundAt(px, py); if (g2 !== 'water') emit('dust', px, py, 2, 1, { dir: a, arc: 0.3, spd: 2.4, life: 22, s: 5, delay: 6, c: g2 === 'turf' || g2 === 'grass' ? '#d8e4c0' : GBITS[g2][0] }); }
}
function tickShocks() { for (let i = SHOCKS.length - 1; i >= 0; i--) { const s = SHOCKS[i]; s.r += s.v; if (s.r > s.R + 60) SHOCKS.splice(i, 1); } } // the flattened band trails the front by 70
function drawPrints(t, pushers) {
  if (!MAP.river && !MAP.deep) return;
  if (!paused) for (let i = 0; i < pushers.length; i++) { const u = pushers[i]; if (u.k === 'minion' && PRINTS.length > 150) continue;
    if (wading(u.x, u.y)) { u.wetT = t; u.fpx = u.x; u.fpy = u.y; continue; }
    if (u.fpx === undefined) { u.fpx = u.x; u.fpy = u.y; continue; }
    const dx = u.x - u.fpx, dy = u.y - u.fpy, d = Math.hypot(dx, dy); if (d > 60) { u.fpx = u.x; u.fpy = u.y; continue; } if (d < 10) continue;
    u.fpx = u.x; u.fpy = u.y; if (groundAt(u.x, u.y) !== 'sand') continue;
    const sd = (u.fps = !u.fps) ? 1 : -1, nx = -dy / d, ny = dx / d, w = (u.r || 14) > 18 ? 5 : 3;
    PRINTS.push({ x: u.x + nx * w * sd, y: u.y + ny * w * sd, t: t, wet: t - (u.wetT === undefined ? -1e9 : u.wetT) < 300, big: w > 3 }); if (PRINTS.length > 220) PRINTS.shift(); }
  for (let i = 0; i < PRINTS.length; i++) { const p = PRINTS[i], a = t - p.t; if (a > 420 || !seen(p.x, p.y, 10)) continue;
    ctx.globalAlpha = (1 - a / 420) * (p.wet ? 0.75 : 0.55); ctx.fillStyle = p.wet ? '#6e5c3c' : '#a88c5c'; const X = Math.round(p.x / 2) * 2, Y = Math.round(p.y / 2) * 2; ctx.fillRect(X, Y, p.big ? 4 : 2, 2); }
  ctx.globalAlpha = 1;
}
// ----- cloud shadows (v119) -----
// A few clouds' shadows drift slowly across the map with the wind (east, a little south), over the ground and everyone on
// it. Each is a soft-cornered heap of ovals in two flat shades, a darker middle and a lighter rim, never blurred, and faint
// enough that nothing under one is hard to see.
const CLOUDS = { id: '', L: [] };
const CLOUDIM = (function () {
  const out = []; let seed = 7; const R = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let k = 0; k < 4; k++) { const w = 150 + ((R() * 90) | 0), h = 70 + ((R() * 40) | 0), B = [];
    for (let i = 0; i < 7 + ((R() * 4) | 0); i++) { const rx = 22 + R() * 34; B.push([rx + 4 + R() * (w - rx * 2 - 8), h * 0.5 + (R() - 0.5) * h * 0.3, rx, rx * (0.5 + R() * 0.25)]); }
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let f = 0; for (let i = 0; i < B.length; i++) { const b = B[i], dx = (x - b[0]) / b[2], dy = (y - b[1]) / b[3]; f = Math.max(f, 1 - dx * dx - dy * dy); }
      if (f > 0) { const j = (y * w + x) * 4; d[j] = 8; d[j + 1] = 20; d[j + 2] = 44; d[j + 3] = f > 0.4 ? 255 : 140; } }
    g.putImageData(im, 0, 0); out.push(c); }
  return out;
})();
function drawClouds() {
  if (QL > 1) return;
  if (CLOUDS.id !== MAP.id) { CLOUDS.id = MAP.id; CLOUDS.L = []; const n = Math.round(MAP.W * MAP.H / 1100000) + 2; for (let i = 0; i < n; i++) CLOUDS.L.push({ x: Math.random() * (MAP.W + 800) - 400, y: Math.random() * MAP.H, k: i % CLOUDIM.length }); }
  const hw = vw / 2 / zoom, hh = vh / 2 / zoom; ctx.globalAlpha = 0.11;
  for (let i = 0; i < CLOUDS.L.length; i++) { const c = CLOUDS.L[i], im = CLOUDIM[c.k], w = im.width * 2, h = im.height * 2;
    if (!paused) { c.x += 0.2; c.y += 0.05; if (c.x - w / 2 > MAP.W + 300) { c.x = -300 - w / 2; c.y = Math.random() * MAP.H; } if (c.y - h / 2 > MAP.H + 200) c.y = -200 - h / 2; }
    if (Math.abs(c.x - camX) > hw + w / 2 || Math.abs(c.y - camY) > hh + h / 2) continue;
    ctx.drawImage(im, (Math.round(c.x / 2) - (im.width >> 1)) * 2, (Math.round(c.y / 2) - (im.height >> 1)) * 2, w, h); }
  ctx.globalAlpha = 1;
}
// The waves' push at (x, y): down the slope of the surface.
function watSlope(x, y) { return [watAt(x - 4, y) - watAt(x + 4, y), watAt(x, y - 4) - watAt(x, y + 4)]; }
function drawFloat(t, pushers) {
  if (!MAP.river && !MAP.deep) return; if (!PADS || PADS.id !== MAP.id) { padsInit(); LEAVES.length = 0; FISH.length = 0; }
  const live = !paused, cur = MAP.river ? [0.16, 0.16] : [0, 0.2]; // the current: down the Rift's river to the south-east, down Skirmish's to the south
  for (let i = 0; i < PADS.L.length; i++) { const p = PADS.L[i]; if (!seen(p.x, p.y, 30)) continue;
    if (live) { const g = watSlope(p.x, p.y); p.vx += g[0] * 0.7 + (p.ax - p.x) * 0.012; p.vy += g[1] * 0.7 + (p.ay - p.y) * 0.012;
      for (let j = 0; j < pushers.length; j++) { const u = pushers[j], dx = p.x - u.x, dy = p.y - u.y, d2 = dx * dx + dy * dy; if (d2 < 500 && d2 > 0.01) { const d = Math.sqrt(d2); p.vx += dx / d * 0.5; p.vy += dy / d * 0.35; } }
      p.vx *= 0.88; p.vy *= 0.88; p.x += p.vx; p.y += p.vy; }
    const c = FLT.P[p.s], b = clamp(Math.round(watAt(p.x, p.y) * 0.8), -1, 1);
    ctx.drawImage(c, (Math.round(p.x / 2) - (c.width >> 1)) * 2, (Math.round(p.y / 2) - (c.height >> 1) - b) * 2, c.width * 2, c.height * 2); }
  // leaves: one now and then on open water in view, carried along until a bank or a boardwalk stops them
  if (live && WAT.any && LEAVES.length < 7 && --leafT <= 0) { leafT = 60 + Math.random() * 90;
    for (let k = 0; k < 8; k++) { const x = (WAT.gx + WMG + Math.random() * (WAT.W - WMG * 2)) * 2, y = (WAT.gy + WMG + Math.random() * (WAT.H - WMG * 2)) * 2; if (watWet(x, y) && watWet(x + cur[0] * 300, y + cur[1] * 300) && !fogged(x, y)) { LEAVES.push({ x: x, y: y, vx: cur[0], vy: cur[1], f: (Math.random() * 4) | 0, c: (Math.random() * 4) | 0, life: 0, T: 500 + Math.random() * 500, sp: 0 }); break; } } }
  for (let i = LEAVES.length - 1; i >= 0; i--) { const L = LEAVES[i];
    if (live) { const g = watSlope(L.x, L.y); L.vx += g[0] * 0.9 + (cur[0] - L.vx) * 0.04; L.vy += g[1] * 0.9 + (cur[1] - L.vy) * 0.04;
      for (let j = 0; j < pushers.length; j++) { const u = pushers[j], dx = L.x - u.x, dy = L.y - u.y, d2 = dx * dx + dy * dy; if (d2 < 400 && d2 > 0.01) { const d = Math.sqrt(d2); L.vx += dx / d * 0.4; L.vy += dy / d * 0.3; } }
      L.x += L.vx; L.y += L.vy; L.life++; L.sp += 0.012 + Math.min(0.2, Math.abs(g[0]) + Math.abs(g[1])); if (L.sp >= 1) { L.sp = 0; L.f = (L.f + 1) & 3; }
      if (!watWet(L.x, L.y) && L.T > L.life + 16) L.T = L.life + 16; }
    if (L.life >= L.T || !seen(L.x, L.y, 260)) { LEAVES.splice(i, 1); continue; }
    if (!seen(L.x, L.y, 10)) continue;
    ctx.globalAlpha = Math.min(1, L.life / 30, (L.T - L.life) / 16); ctx.drawImage(FLT.L[L.c][L.f], Math.round(L.x / 2 - 1) * 2, (Math.round(L.y / 2 - 1) - clamp(Math.round(watAt(L.x, L.y) * 0.8), -1, 1)) * 2, 6, 6); ctx.globalAlpha = 1; }
  // a fish: every 5 to 11 seconds, from open water in view that nobody is near
  if (live && WAT.any && --fishT <= 0) { fishT = 300 + Math.random() * 360;
    for (let k = 0; k < 40; k++) { const cx = WMG + ((Math.random() * (WAT.W - WMG * 2)) | 0), cy = WMG + ((Math.random() * (WAT.H - WMG * 2)) | 0); if (WAT.m[cy * WAT.W + cx] !== 1) continue;
      const x = (WAT.gx + cx) * 2, y = (WAT.gy + cy) * 2, dx = (Math.random() < 0.5 ? -1 : 1) * (26 + Math.random() * 18);
      if (!watWet(x + dx, y) || Math.abs(x - camX) > vw * 0.35 / zoom || Math.abs(y - camY) > vh * 0.35 / zoom || fogged(x, y) || S.units.some(function (u) { return !u.dead && Math.hypot(u.x - x, u.y - y) < 140; })) continue;
      FISH.push({ x: x, y: y, dx: dx, t: 0, T: 24 + ((Math.random() * 8) | 0) }); watPush(x, y, 4, -1.1); emit('water', x, y, 2, 4, { spd: 1, up: 2, life: 16, s: 3, c: '#e8f6ff' }); if (seen(x, y, 0)) sfx('plip'); break; } }
  for (let i = FISH.length - 1; i >= 0; i--) { const f = FISH[i]; if (live) f.t++;
    const k = f.t / f.T, X = f.x + f.dx * k, Z = Math.sin(k * Math.PI) * 28;
    if (f.t >= f.T) { watPush(X, f.y, 4, -1.4); emit('water', X, f.y, 2, 5, { spd: 1.2, up: 2.2, life: 18, s: 3, c: '#e8f6ff' }); if (seen(X, f.y, 0)) sfx('plip'); FISH.splice(i, 1); continue; }
    if (!seen(X, f.y, 20)) continue;
    ctx.globalAlpha = 0.22 * (1 - Z / 40); ctx.fillStyle = '#0c2440'; pxOval(ctx, X, f.y, 3, 1); ctx.globalAlpha = 1;
    const im = FLT.F[k < 0.36 ? 0 : k < 0.64 ? 1 : 2], X0 = Math.round(X / 2) - 3, Y0 = Math.round((f.y - Z) / 2) - 3;
    if (f.dx < 0) { ctx.save(); ctx.translate(X0 * 4 + 14, 0); ctx.scale(-1, 1); ctx.drawImage(im, X0 * 2, Y0 * 2, 14, 12); ctx.restore(); } else ctx.drawImage(im, X0 * 2, Y0 * 2, 14, 12); }
}
// Ambient life: gusts of wind and leaves drifting down in the jungle. Cosmetic only, so it uses Math.random and never touches the match.
const AMB = [], AMBF = { wind: { y: 0, w: 64, n: 14, fps: 9, al: 0.6 }, leaf: { y: 32, w: 48, n: 14, fps: 7, al: 0.9 } };
function drawAmbient() {
  if (!ART.amb.ok) return;
  if (!paused && AMB.length < 4 && Math.random() < 0.012) {
    const leaf = Math.random() < 0.6, x = camX + (Math.random() * 2 - 1) * vw / 2 / zoom, y = camY + (Math.random() * 2 - 1) * vh / 2 / zoom;
    if (!leaf || inJungle(MAP, x, y)) AMB.push({ k: leaf ? 'leaf' : 'wind', x: x, y: y, a: 0, vx: leaf ? 0.3 : 0.5 + Math.random() * 0.4, vy: leaf ? 0.2 : 0 });
  }
  for (let i = AMB.length - 1; i >= 0; i--) {
    const p = AMB[i], d = AMBF[p.k], f = Math.floor(p.a * d.fps / 60); if (f >= d.n) { AMB.splice(i, 1); continue; }
    ctx.globalAlpha = d.al; ctx.drawImage(ART.amb, f * d.w, d.y, d.w, 32, Math.round(p.x / 2) * 2 - d.w, Math.round(p.y / 2) * 2 - 32, d.w * 2, 64);
    if (!paused) { p.a++; p.x += p.vx; p.y += p.vy; }
  }
  ctx.globalAlpha = 1;
}
// A second ambient layer, independent of the leaves sheet: pollen motes drifting upward across any map, and fireflies
// clustering around ripe berry bushes. Both are pure Math.random so they never touch the match; both cap at MOTE_MAX so
// the particle budget stays small on a phone. Motes live only while they are near the camera (culled past ~a screen off).
const MOTES = [], MOTE_MAX = 36, FIRE_RANGE = 120;
function spawnMote(k, x, y) {
  if (MOTES.length >= MOTE_MAX) return;
  const life = k === 'firefly' ? 220 + Math.random() * 180 : 320 + Math.random() * 240;
  MOTES.push({ k: k, x: x, y: y, z: k === 'firefly' ? 6 + Math.random() * 28 : 4 + Math.random() * 22,
    vx: (Math.random() - 0.5) * (k === 'firefly' ? 0.28 : 0.12),
    vy: (Math.random() - 0.5) * (k === 'firefly' ? 0.2 : 0.06) - (k === 'pollen' ? 0.12 : 0),
    life: life, max: life, ph: Math.random() * 6.2832, hue: k === 'firefly' ? 0 : Math.random() < 0.6 ? 1 : Math.random() < 0.5 ? 2 : 0 });
}
function tickMotes(t) {
  if (QL > 0) return;
  if (paused) return;
  // Pollen across the viewable area, denser when flying through grass / jungle; keeps spawn rate low so a stationary camera
  // isn't choked. The actual spawn point is biased to the camera box but can land just off-screen for a drift-in feel.
  const hw = vw / 2 / zoom + 60, hh = vh / 2 / zoom + 60;
  if (MOTES.length < MOTE_MAX && Math.random() < 0.08 * (1 - TODK * 0.8)) {
    const x = camX + (Math.random() * 2 - 1) * hw, y = camY + (Math.random() * 2 - 1) * hh;
    if (x > 0 && x < MAP.W && y > 0 && y < MAP.H && !fogged(x, y)) spawnMote('pollen', x, y);
  }
  // v125: as the evening comes (js/life.js), fireflies rise all through the jungle
  if (TODK > 0.45 && MOTES.length < MOTE_MAX && Math.random() < 0.12 * TODK) {
    const x = camX + (Math.random() * 2 - 1) * hw, y = camY + (Math.random() * 2 - 1) * hh;
    if (x > 0 && x < MAP.W && y > 0 && y < MAP.H && inJungle(MAP, x, y) && !fogged(x, y)) spawnMote('firefly', x, y);
  }
  // Fireflies near ripe berry bushes: three to four per bush, spawned slowly so a bush close to the camera always has a
  // swarm around it. Cheap check: at most two bushes per tick.
  if (S.berries && Math.random() < 0.15) {
    const list = S.berries, lim = Math.min(list.length, 2);
    for (let i = 0; i < lim; i++) {
      const b = list[(Math.random() * list.length) | 0]; if (!b || S.t < b.at) continue;
      if (Math.abs(b.x - camX) > hw + 80 || Math.abs(b.y - camY) > hh + 80) continue;
      if (fogged(b.x, b.y)) continue;
      if (MOTES.filter(function (m) { return m.k === 'firefly' && Math.abs(m.x - b.x) < FIRE_RANGE && Math.abs(m.y - b.y) < FIRE_RANGE; }).length < 4) {
        spawnMote('firefly', b.x + (Math.random() - 0.5) * 60, b.y + (Math.random() - 0.5) * 36);
      }
    }
  }
  // Update positions; cull once they drift off-screen or expire.
  for (let i = MOTES.length - 1; i >= 0; i--) { const m = MOTES[i];
    m.x += m.vx; m.y += m.vy; m.z += (m.k === 'pollen' ? 0.04 : Math.sin(t * 0.04 + m.ph) * 0.05);
    m.ph += 0.03; m.life--;
    if (m.life <= 0 || Math.abs(m.x - camX) > hw + 80 || Math.abs(m.y - camY) > hh + 80) MOTES.splice(i, 1);
  }
}
const POL_C = ['#fffbd0', '#e8f4ff', '#fff0b0'];
function drawMotes(t) {
  if (QL > 0) return;
  if (!gA || !gL) return;
  for (let i = 0; i < MOTES.length; i++) { const m = MOTES[i], k = m.life / m.max, X = Math.round(m.x / 2) * 2, Y = Math.round((m.y - m.z) / 2) * 2;
    if (m.k === 'firefly') { const on = Math.sin(t * 0.14 + m.ph) > -0.2; if (!on) continue;
      gA.fillStyle = '#fff8a0'; gA.fillRect(X, Y, 2, 2); // crisp body on the ambient layer
      gL.globalAlpha = 0.5; gL.fillStyle = '#ffcf40'; disc(gL, m.x, m.y - m.z, 6); gL.globalAlpha = 1; // glow on the additive light layer
    } else { gA.globalAlpha = k > 0.3 ? 0.65 : k * 2.1; gA.fillStyle = POL_C[m.hue]; gA.fillRect(X, Y, 2, 2); gA.globalAlpha = 1; }
  }
}
// ----- Life that answers the Pokémon (v118, after pixelcore's checklist: things that give way to whoever walks through,
// a flock that flees and comes back, one wind). Cosmetic only (Math.random, never the match), and both answer only to
// what you can see: a foe hidden in tall grass or in the fog parts no blades and scares no birds, so neither gives it away.
// Who they answer to this frame: units you can see, on the ground.
function lifePushers() { const H = S.human, out = []; for (let i = 0; i < S.units.length; i++) { const u = S.units[i]; if (u.dead || isStruct(u) || u.air || !seen(u.x, u.y, 160) || hidden(S, H.team, u) || fogged(u.x, u.y)) continue; out.push(u); } return out; }
// Tall grass (the Rift's patches): taller blades over the painted grass, an art pixel wide. A gust running across the
// map leans them together, a Pokémon walking through bends them away from it (flatter right under it), and they spring
// back with a small overshoot. Their lean is in whole art pixels, so they step rather than shimmer. The blades just in
// front of a Pokémon in the grass are drawn again over its feet, so it stands in the grass, not on it.
let GRS = null; const GCOL = ['#2f6e2e', '#4c9a44', '#86c86a'];
function grassInit() {
  GRS = { id: MAP.id, P: [] }; if (!MAP.brush) return;
  MAP.brush.forEach(function (b) {
    const xs = [], ys = [];
    for (let y = b.y - b.ry; y <= b.y + b.ry; y += 8) for (let x = b.x - b.rx; x <= b.x + b.rx; x += 12) {
      const jx = x + (Math.random() - 0.5) * 10, jy = y + (Math.random() - 0.5) * 6, dx = (jx - b.x) / b.rx, dy = (jy - b.y) / b.ry;
      if (dx * dx + dy * dy < 0.9) { xs.push(Math.round(jx / 2) * 2); ys.push(Math.round(jy / 2) * 2); } }
    const n = xs.length, h = new Uint8Array(n); for (let i = 0; i < n; i++) h[i] = 4 + ((Math.random() * 4) | 0);
    GRS.P.push({ x0: b.x - b.rx - 6, y0: b.y - b.ry - 4, x1: b.x + b.rx + 6, y1: b.y + b.ry + 4, n: n, bx: Float32Array.from(xs), by: Float32Array.from(ys), h: h, pos: new Float32Array(n), vel: new Float32Array(n), vis: false });
  });
}
function drawGrass(t, pushers) {
  if (!MAP.brush) return; if (!GRS || GRS.id !== MAP.id) grassInit();
  const hw = vw / 2 / zoom + 40, hh = vh / 2 / zoom + 60;
  for (let p = 0; p < GRS.P.length; p++) { const P = GRS.P[p];
    P.vis = !(P.x1 < camX - hw || P.x0 > camX + hw || P.y1 < camY - hh || P.y0 > camY + hh); if (!P.vis) continue;
    if (!paused) { const near = pushers.filter(function (u) { return u.x > P.x0 - 36 && u.x < P.x1 + 36 && u.y > P.y0 - 20 && u.y < P.y1 + 20; }), sk = SHOCKS.filter(function (s) { return s.x + s.r + 20 > P.x0 && s.x - s.r - 20 < P.x1 && s.y + s.r + 20 > P.y0 && s.y - s.r - 20 < P.y1; });
      for (let i = 0; i < P.n; i += QL > 1 ? 2 : 1) { const bx = P.bx[i], by = P.by[i];
        let tg = !st.calm && Math.sin(t * 0.035 - (bx + by * 0.5) * 0.011) > 0.6 ? 1 : 0; // a gust passing, east
        for (let j = 0; j < near.length; j++) { const u = near[j], dx = bx - u.x, dy = by - u.y, q = (dx / 30) * (dx / 30) + (dy / 18) * (dy / 18);
          if (q < 1) { tg = (dx > 1 ? 1 : dx < -1 ? -1 : (i & 1 ? 1 : -1)) * (q < 0.35 ? 2.4 : 1.4); break; } }
        for (let j = 0; j < sk.length; j++) { const s = sk[j], dx = bx - s.x, d = Math.hypot(dx, (by - s.y) * 1.3) - s.r; if (d < 6 && d > -70) { tg = (dx > 0 ? 1 : -1) * 2.4; break; } } // a big hit's shock running out through the grass
        const v = (P.vel[i] + (tg - P.pos[i]) * 0.16) * 0.74; P.vel[i] = v; P.pos[i] += v; } }
    grassDraw(P, -1e9, 1e9, -1e9, 1e9);
  }
}
// Draw the blades of patch P whose bases lie in the box: three passes, one colour each (stem, blade, tip). A blade bent
// by L art pixels is L + 1 runs, each a pixel further over, so it stays joined; bent hard, it is a pixel shorter.
function grassDraw(P, xa, xb, ya, yb) {
  const g = ctx; // each colour is one path of rects, filled once: far fewer draw calls than a fillRect a run
  for (let c = 0; c < 3; c++) { g.beginPath();
    for (let i = 0; i < P.n; i += QL > 1 ? 2 : 1) { const bx = P.bx[i], by = P.by[i]; if (bx < xa || bx > xb || by < ya || by > yb) continue;
      const L = Math.max(-2, Math.min(2, Math.round(P.pos[i]))), a = L < 0 ? -L : L, sg = L < 0 ? -2 : 2, h = P.h[i] - (a > 1 ? 1 : 0);
      if (c === 2) { g.rect(bx + sg * a, by - h * 2, 2, 2); continue; }
      if (a === 0) { const lo = (h + 1) >> 1; if (c === 0) g.rect(bx, by - lo * 2, 2, lo * 2); else if (h - 1 > lo) g.rect(bx, by - (h - 1) * 2, 2, (h - 1 - lo) * 2); continue; }
      for (let j = c === 0 ? 0 : 1; j <= (c === 0 ? 0 : a); j++) { const r0 = Math.round(h * j / (a + 1)), r1 = Math.min(h - 1, Math.round(h * (j + 1) / (a + 1))); if (r1 > r0) g.rect(bx + sg * j, by - r1 * 2, 2, (r1 - r0) * 2); }
    }
    g.fillStyle = GCOL[c]; g.fill(); }
}
// Birds: a small flock flies in and lands on open ground near you, pecking and hopping about. A Pokémon you can see
// coming near, or a hit landing close by, puts it up (each bird a beat after the last), and it flies off away from the
// trouble; another comes a while later. A few pixels each: brown with a pale belly on the ground, a flapping V in the
// air over a shadow that fades the higher it flies.
const FLOCKS = []; let flockT = 0;
function flockSpot(hw, hh) {
  for (let k = 0; k < 12; k++) { const x = camX + (Math.random() * 1.6 - 0.8) * hw, y = camY + (Math.random() * 1.6 - 0.8) * hh;
    if (x < 80 || y < 80 || x > MAP.W - 80 || y > MAP.H - 80 || fogged(x, y) || waterAt(MAP, x, y) || blockedAt(MAP, x, y) || blockedAt(MAP, x + 30, y) || blockedAt(MAP, x - 30, y)) continue;
    if ((MAP.brush && brushAt(MAP, x, y) >= 0) || (MAP.laneW && laneNear(MAP, x, y) < MAP.laneW / 2 + 10) || MAP.bases.some(function (b) { return Math.hypot(b.x - x, b.y - y) < MAP.baseR + 40; })) continue;
    if (S.units.some(function (u) { return !u.dead && Math.hypot(u.x - x, u.y - y) < 240; })) continue; // only where nobody is, seen or not
    return [x, y]; }
  return null;
}
function flockNew(hw, hh) {
  const p = flockSpot(hw, hh); if (!p) return; const n = 4 + ((Math.random() * 4) | 0), a = Math.random() * 6.2832, B = [];
  for (let i = 0; i < n; i++) { const hx = p[0] + (Math.random() - 0.5) * 56, hy = p[1] + (Math.random() - 0.5) * 30, d = 620 + Math.random() * 160;
    B.push({ hx: hx, hy: hy, x: hx + Math.cos(a) * d, y: hy + Math.sin(a) * d * 0.6, z: 150 + Math.random() * 60, vx: 0, vy: 0, vz: 0, f: Math.cos(a) > 0 ? -1 : 1, ph: (Math.random() * 8) | 0, pk: 0, st: 0, dl: 0 }); }
  FLOCKS.push({ x: p[0], y: p[1], B: B, out: false, t: 0 });
}
function tickFlocks(t, pushers) {
  if (QL > 1) return;
  if (paused) return;
  const hw = vw / 2 / zoom, hh = vh / 2 / zoom;
  if (!S.over && ++flockT > 300 && FLOCKS.length < 2) { flockT = (Math.random() * 120) | 0; flockNew(hw, hh); }
  for (let k = FLOCKS.length - 1; k >= 0; k--) { const F = FLOCKS[k]; F.t++;
    if (F.out ? F.t > 160 : Math.abs(F.x - camX) > hw * 2.2 + 200 || Math.abs(F.y - camY) > hh * 2.2 + 200) { FLOCKS.splice(k, 1); continue; } // flown, or left far behind
    if (!F.out) { let tx = null, ty = 0; // what puts it up: a Pokémon you see coming near, or a hit close by
      for (let i = 0; i < pushers.length && tx === null; i++) { const u = pushers[i]; if (Math.hypot(u.x - F.x, u.y - F.y) < 130) { tx = u.x; ty = u.y; } }
      for (let i = IMPS.length - 1; i >= 0 && tx === null; i--) { const m = IMPS[i]; if (t - m.t < 8 && !fogged(m.x, m.y) && Math.hypot(m.x - F.x, m.y - F.y) < 220) { tx = m.x; ty = m.y; } }
      if (tx !== null) { F.out = true; F.t = 0;
        for (let i = 0; i < F.B.length; i++) { const b = F.B[i], a = Math.atan2(b.y - ty, b.x - tx) + (Math.random() - 0.5) * 1.2, v = 4.5 + Math.random() * 1.8;
          b.st = 2; b.dl = (Math.random() * 10) | 0; b.vx = Math.cos(a) * v; b.vy = Math.sin(a) * v * 0.7; b.vz = 2 + Math.random(); b.f = b.vx < 0 ? -1 : 1; }
        if (seen(F.x, F.y, -20)) sfx('flock'); } }
    for (let i = 0; i < F.B.length; i++) { const b = F.B[i];
      if (b.st === 0) { const dx = b.hx - b.x, dy = b.hy - b.y, d = Math.hypot(dx, dy), v = Math.min(d, d < 70 ? 1.6 : 4); // flying in
        if (d < 2) { b.st = 1; b.x = b.hx; b.y = b.hy; b.z = 0; } else { b.x += dx / d * v; b.y += dy / d * v; b.z = Math.min(b.z, d * 0.22); b.f = dx < 0 ? -1 : 1; } }
      else if (b.st === 1) { if (b.pk > 0) b.pk--; else if (Math.random() < 0.012) b.pk = 10; // pecking, now and then a hop
        if (Math.random() < 0.004) { b.x += (Math.random() < 0.5 ? -4 : 4); if (Math.random() < 0.5) b.f = -b.f; } }
      else if (b.dl > 0) b.dl--;
      else { b.x += b.vx; b.y += b.vy; b.z += b.vz; b.vz = Math.max(0.6, b.vz * 0.97); }
    } }
}
// Ground birds (pass 0) go under the Pokémon, flying ones (pass 1) over them. Art pixels, mirrored to face either way.
function drawFlocks(t, pass) {
  if (QL > 1) return;
  const g = ctx;
  for (let k = 0; k < FLOCKS.length; k++) { const F = FLOCKS[k];
    for (let i = 0; i < F.B.length; i++) { const b = F.B[i], air = b.st !== 1 && b.z > 0.5; if (air !== (pass === 1)) continue;
      const X = Math.round(b.x / 2) * 2, Y = Math.round(b.y / 2) * 2, f = b.f, P = function (c, dx, dy, w, h) { g.fillStyle = c; g.fillRect(X + (f > 0 ? dx : -dx - w + 1) * 2, Yb + dy * 2, w * 2, h * 2); };
      let Yb = Y;
      if (!air) { P('rgba(0,0,0,.28)', -1, 0, 4, 1); P('#7a5a3e', -1, -2, 3, 2); P('#4e3a2a', -1, -2, 2, 1); P('#4e3a2a', -2, -2, 1, 1); P('#e0cc9c', 0, -1, 2, 1);
        if (b.pk > 4) { P('#7a5a3e', 2, -2, 1, 1); P('#f0c050', 3, -1, 1, 1); } else { P('#7a5a3e', 1, -3, 2, 1); P('#f0c050', 3, -3, 1, 1); } continue; }
      g.globalAlpha = Math.max(0, 0.28 * (1 - b.z / 170)); g.fillStyle = '#000'; g.fillRect(X - 2, Y, 4, 2); g.globalAlpha = 1; // its shadow
      Yb = Math.round((b.y - b.z) / 2) * 2;
      if (((t + b.ph) >> 2) & 1) { P('#4e3a2a', -2, -2, 1, 1); P('#4e3a2a', -1, -1, 1, 1); P('#4e3a2a', 1, -1, 1, 1); P('#4e3a2a', 2, -2, 1, 1); P('#7a5a3e', 0, -1, 1, 1); P('#e0cc9c', 0, 0, 1, 1); }
      else { P('#4e3a2a', -2, 0, 1, 1); P('#4e3a2a', -1, -1, 1, 1); P('#4e3a2a', 1, -1, 1, 1); P('#4e3a2a', 2, 0, 1, 1); P('#7a5a3e', 0, -1, 1, 1); }
    } }
}
// The towers are pre-rendered 3D art. Each is shrunk once to the size it is drawn at, then given hard edges (every pixel
// solid or empty) and a dark outline, so it sits in the pixel-art map like everything else. One canvas per team and level.
const TWP = {};
function towerPal(row) {
  try { const c = document.createElement('canvas'); c.width = TWF.w * 6; c.height = TWF.h; const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(ART.tw, 0, row * TWF.h, TWF.w * 6, TWF.h, 0, 0, c.width, c.height); const d = g.getImageData(0, 0, c.width, c.height).data, n = new Map();
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] >= 200) { const k = (d[i] >> 3) << 10 | (d[i + 1] >> 3) << 5 | (d[i + 2] >> 3); n.set(k, (n.get(k) || 0) + 1); }
    const out = []; Array.from(n.entries()).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 32).forEach(function (e) { out.push((e[0] >> 10 & 31) * 8 + 4, (e[0] >> 5 & 31) * 8 + 4, (e[0] & 31) * 8 + 4); });
    return out; } catch (er) { return []; }
}
// Which of the six a tower or core is drawn with: its row of the art, its level and its size.
function towerLook(s) { const core = s.k === 'core', lv = core ? 2 : s.o === 0 ? 0 : 1; return { row: s.team * 3 + lv, lv: lv, k: core ? 1.06 : 0.9 }; }
function towerPx(row, k) {
  let P = TWP[row]; if (P) return P;
  const s = k / 2, w = Math.round(TWF.w * s), h = Math.round(TWF.h * s), W = w + 2, HH = h + 2, hw = Math.ceil(TWF.w / 2), hh = Math.ceil(TWF.h / 2);
  const m = document.createElement('canvas'); m.width = hw * 6; m.height = hh; const mg2 = m.getContext('2d'); mg2.imageSmoothingQuality = 'high';
  mg2.drawImage(ART.tw, 0, row * TWF.h, TWF.w * 6, TWF.h, 0, 0, m.width, m.height); // halve first: one big step would skip pixels
  const c = document.createElement('canvas'); c.width = W * 6; c.height = HH; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high';
  for (let f = 0; f < 6; f++) g.drawImage(m, f * hw, 0, hw, hh, f * W + 1, 1, w, h);
  const im = g.getImageData(0, 0, c.width, c.height), d = im.data, CW = c.width, N = CW * HH, solid = new Uint8Array(N);
  for (let i = 0; i < N; i++) solid[i] = d[i * 4 + 3] >= 120 ? 1 : 0;
  // sharpen (each pixel pushed away from the average of its solid neighbours), then fewer shades: shrinking left it soft
  const src = d.slice();
  for (let i = 0; i < N; i++) { if (!solid[i]) continue; const x = i % CW;
    const l = x > 0 && solid[i - 1], r = x < CW - 1 && solid[i + 1], u = i >= CW && solid[i - CW], b = i + CW < N && solid[i + CW], n = (l ? 1 : 0) + (r ? 1 : 0) + (u ? 1 : 0) + (b ? 1 : 0);
    for (let ch = 0; ch < 3; ch++) { const j = i * 4 + ch, sum = (l ? src[j - 4] : 0) + (r ? src[j + 4] : 0) + (u ? src[j - CW * 4] : 0) + (b ? src[j + CW * 4] : 0);
      const v = src[i * 4 + ch], sh = n ? v + (v - sum / n) * 0.7 : v; d[i * 4 + ch] = Math.max(0, Math.min(255, Math.round(sh / 12) * 12)); } }
  // then the art's own colours: each pixel snaps to the nearest of the 32 colours the full-size art uses most, so the
  // shrunk tower is flat-shaded pixel art rather than a smooth ramp (v115; steps of 12 per channel still left ~20 shades)
  const pal = towerPal(row), near = new Map(); // near: a colour's nearest, looked up once (v131)
  if (pal.length) for (let i = 0; i < N; i++) { if (!solid[i]) continue; const o = i * 4, ck = d[o] << 16 | d[o + 1] << 8 | d[o + 2]; let best = near.get(ck), bd = 1e9;
    if (best === undefined) { best = 0; for (let j = 0; j < pal.length; j += 3) { const dr = d[o] - pal[j], dg = d[o + 1] - pal[j + 1], db = d[o + 2] - pal[j + 2], e = dr * dr * 3 + dg * dg * 4 + db * db * 2; if (e < bd) { bd = e; best = j; } } near.set(ck, best); }
    d[o] = pal[best]; d[o + 1] = pal[best + 1]; d[o + 2] = pal[best + 2]; }
  for (let i = 0; i < N; i++) {
    const o = i * 4; if (solid[i]) { d[o + 3] = 255; continue; }
    const x = i % CW, y = (i / CW) | 0;
    if ((x > 0 && solid[i - 1]) || (x < CW - 1 && solid[i + 1]) || (y > 0 && solid[i - CW]) || (y < HH - 1 && solid[i + CW])) { d[o] = 18; d[o + 1] = 20; d[o + 2] = 34; d[o + 3] = 255; } else d[o + 3] = 0;
  }
  g.putImageData(im, 0, 0);
  return (TWP[row] = { c: c, w: W, h: HH, ax: Math.round(TWF.ax * s) + 1, ay: Math.round(TWF.ay * s) + 1 });
}
// An inhibitor: a ring of old stones with the team's crystal turning above it. While it is down, its rubble shows when it rebuilds.
// A tower's crystal (v124): a voxel model (js/stack.js STK.crystals) in the team's colours, turning a twelfth of a sixth
// of a turn every 7 frames (a whole turn in about 8 seconds), its faces catching the sun in turn; white for a moment
// when the tower is hit. Still with Fewer effects.
function stkCrystal(s, x, cy, r, H, t, f) {
  const F = STK.crystals(s.team, r, H), m = F[st.calm ? 0 : Math.floor((t + s.id * 13) / 7) % STK.CFR], X = Math.round(x / 2), Y = Math.round(cy / 2) + (H >> 1);
  STK.draw(ctx, m, X, Y, 0, 2);
  const fl = crysFlare(s, t); // v125: it flares as its tower fires (js/life.js)
  if (f || fl > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.max(f ? 0.6 : 0, 0.85 * fl); STK.draw(ctx, m, X, Y, 0, 2); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
  if (fl > 0 && !paused) light(x, cy, 70 + 60 * fl, TEAMRGB[s.team], 0.55 * fl);
}
function drawInhib(s, t) {
  const x = Math.round(s.x / 2) * 2, y = Math.round(s.y / 2) * 2, col = TEAMC[s.team], prot = !exposed(S, s);
  if (s.dead) { drawRuin(s, t); const n = Math.max(0, Math.ceil((s.back - S.t) / 60)); ptext(ctx, Math.floor(n / 60) + ':' + ('0' + n % 60).slice(-2), x, y - 46, col, 7, '#101624'); s.top = undefined; return; }
  if (ART.cp.ok) { const r = CPR.ring; ctx.drawImage(ART.cp, r[0], r[1], r[2], r[3], x - r[2], y - r[3] * 2 + 16, r[2] * 2, r[3] * 2); }
  else { ctx.fillStyle = '#5c6068'; pxOval(ctx, x, y, 30, 12); ctx.fillStyle = '#8a909a'; pxOval(ctx, x, y - 2, 24, 9); }
  const cy = y - 62 + Math.round(Math.sin(t * 0.05 + s.id) * 3) * 2, w = 6 + Math.round(Math.abs(Math.cos(t * 0.03 + s.id)) * 5), hh = 16, f = s.flash > 0; // the crystal turns: it narrows and widens
  light(x, cy, 110, TEAMRGB[s.team], prot ? 0.18 : 0.38);
  ctx.globalAlpha = 0.3; ctx.fillStyle = '#000'; pxOval(ctx, x, y + 2, 16, 5); ctx.globalAlpha = 1;
  const X = Math.round(x / 2), Y = Math.round(cy / 2), hw = w >> 1, hh2 = hh >> 1;
  if (stackOn()) stkCrystal(s, x, cy, 6, 22, t, f); // v124: a faceted crystal that turns (js/stack.js)
  else { for (let j = -hh2 - 1; j <= hh2 + 1; j++) { const k = Math.round((hw + 1) * (1 - Math.abs(j) / (hh2 + 1))); pxBox(ctx, X - k, Y + j, k * 2 + 1, 1, '#101624'); }
    for (let j = -hh2; j <= hh2; j++) { const k = Math.round(hw * (1 - Math.abs(j) / (hh2 + 1))); pxBox(ctx, X - k, Y + j, k * 2 + 1, 1, f ? '#ffffff' : j < 0 ? lit(col) : col); if (k > 0) pxBox(ctx, X - k, Y + j, 1, 1, lit(lit(col))); } }
  if (prot) { ctx.globalAlpha = 0.16; ctx.fillStyle = '#e8f4ff'; pxOval(ctx, x, cy, 20, 20); ctx.globalAlpha = 0.7; ctx.fillStyle = '#ffffff'; pxCircle(ctx, x, cy, 40, 1); ctx.globalAlpha = 1; }
  s.top = cy - hh - 14;
}
function drawStruct(s, t) {
  const x = s.x, y = s.y, core = s.k === 'core', col = TEAMC[s.team], rgb = TEAMRGB[s.team], H = S.human;
  if (s.k === 'inhib') { drawInhib(s, t); return; }
  if (s.dead) { drawRuin(s, t); return; }
  const prot = !exposed(S, s);
  // the goal ring (Skirmish): brighter when it is the one you can score at
  if (!MAP.river) { const mine = s.team !== H.team && !prot, ZR = Math.round(MAP.zoneR / 2); ctx.globalAlpha = mine ? 0.13 + (H.energy > 0 ? 0.08 * (1 + Math.sin(t * 0.12)) : 0) : 0.06; ctx.fillStyle = col; pxOval(ctx, x, y, ZR, ZR); ctx.globalAlpha = 1;
  if (!prot) ring(x, y, MAP.zoneR, col, 3, [12, 8, mine ? t * 0.6 : 0], 0.75);
  const gb = prot ? 0 : goalBounty(S, 1 - s.team); s.bounty = gb ? (s.team === H.team ? 'RED BOUNTY +' : 'BOUNTY +') + gb : ''; } // a team that is behind gets bonus points for its next score here
  if (s.team !== H.team && !H.dead && dist(H, s) < towerRange(s) + 160) ring(x, y, towerRange(s), s.tgt === H.id ? '#ff3030' : 'rgba(255,90,90,.7)', s.tgt === H.id ? 3 : 2, [4, 8]);
  const f = s.flash > 0;
  if (ART.tw.ok) {
    const L = towerLook(s), lv = L.lv, k = L.k, fr = Math.floor(t / 8 + s.id) % 6, P = towerPx(L.row, k), dx = (Math.round(x / 2) - P.ax) * 2, dy = (Math.round(y / 2) - P.ay) * 2;
    const C = towerWear(s, P, s.team * 3 + lv, lv, k, t); // cracked, smoking and burning as it loses health (js/scars.js)
    ctx.drawImage(C, fr * P.w, 0, P.w, P.h, dx, dy, P.w * 2, P.h * 2);
    if (f) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.45; ctx.drawImage(C, fr * P.w, 0, P.w, P.h, dx, dy, P.w * 2, P.h * 2); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
    const cy = y + (TWF.crys[lv] - TWF.ay) * k;
    if (stackOn()) stkCrystal(s, x, cy + Math.round(Math.sin(t * 0.05 + s.id)) * 2 - (core ? 6 : 4), core ? 7 : 5, core ? 26 : 18, t, f); // v124: over the art's own small crystal, a faceted one that turns
    else { const fl = crysFlare(s, t); if (fl > 0 && !paused) light(x, cy, 70 + 60 * fl, rgb, 0.55 * fl); }
    towerSmoke(s, lv, k, t);
    light(x, cy, core ? 150 : 100, rgb, prot ? 0.2 : 0.4);
    if (prot) { const r = core ? 20 : 15; ctx.globalAlpha = 0.16; ctx.fillStyle = '#e8f4ff'; pxOval(ctx, x, cy, r, r); ctx.globalAlpha = 0.7; ctx.fillStyle = '#ffffff'; pxCircle(ctx, x, cy, r * 2, 1); ctx.globalAlpha = 1; }
    s.top = y + (TWF.top[lv] - TWF.ay) * k - 6; return;
  }
  // hand-drawn fallback while the tower art loads
  ctx.globalAlpha = 0.3; ctx.fillStyle = '#000'; pxOval(ctx, x, y + 4, Math.round(s.r / 2) + 4, Math.round((s.r + 8) * 0.22)); ctx.globalAlpha = 1;
  const w = core ? 30 : 20, h = core ? 46 : 62;
  ctx.fillStyle = '#6a6e78'; ctx.beginPath(); ctx.moveTo(x - w, y); ctx.lineTo(x - w * 0.6, y - h); ctx.lineTo(x + w * 0.6, y - h); ctx.lineTo(x + w, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a909a'; ctx.beginPath(); ctx.moveTo(x - w, y); ctx.lineTo(x - w * 0.6, y - h); ctx.lineTo(x, y - h); ctx.lineTo(x, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#4a4e58'; ctx.fillRect(x - w - 3, y - 8, w * 2 + 6, 10);
  const cy = y - h - (core ? 34 : 24) + Math.sin(t * 0.05 + x) * 4, cw = core ? 22 : 13, ch = core ? 34 : 22;
  light(x, cy, core ? 150 : 100, rgb, prot ? 0.2 : 0.4);
  ctx.fillStyle = f ? '#ffffff' : col; ctx.beginPath(); ctx.moveTo(x, cy - ch); ctx.lineTo(x + cw, cy); ctx.lineTo(x, cy + ch); ctx.lineTo(x - cw, cy); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.moveTo(x, cy - ch); ctx.lineTo(x + cw * 0.5, cy - ch * 0.1); ctx.lineTo(x, cy + ch * 0.3); ctx.closePath(); ctx.fill();
  if (core) { ctx.fillStyle = col; ctx.globalAlpha = 0.8; pxRing(ctx, x, cy, 20, 6); ctx.globalAlpha = 1; }
  if (prot) { ctx.globalAlpha = 0.18; ctx.fillStyle = '#e8f4ff'; pxOval(ctx, x, cy, (cw >> 1) + 9, (cw >> 1) + 9); ctx.globalAlpha = 0.7; ctx.fillStyle = '#ffffff'; pxCircle(ctx, x, cy, cw + 18, 1); ctx.globalAlpha = 1; }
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
  if (ART.fx.ok) { ctx.globalAlpha = 0.55; fxFrame2('smoke', Math.floor(t / 6 + s.id * 5) % 12, x + 4, y - 4, core ? 0.9 : 0.7); ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = false; }
}
// Health bars in whole art pixels: a dark frame, a lighter top row, and a pale chunk for damage just taken that then drains away.
// Yours draws last, on top of any crowd and of the numbers (v117: a big hit on you hid it), with a gold marker over it.
let barMe = false, meGhost = null; // meGhost: how you were drawn this frame, to show you through whatever covers you
// In a crowd the Pokémon bars (with their level badges, status chips and carried energy) are laid out first: yours keeps
// its place, then the nearest the front of the screen, and a bar that would land on one already placed moves up above it
// (or, just in front of it, a little down below it). v117: a 3v3 on a phone at 0.5 zoom drew one block of bars,
// "BRN PS◆10". barBox: a bar's box in art pixels, badge, chips and energy included.
const barBox = function (u, dy) { const n = u.sts ? u.sts.reduce(function (a, v, k) { return a + (k && v > 0 ? 1 : 0); }, 0) + (u.cutT > S.t || u.cutBT > S.t ? 1 : 0) : 0, x = Math.round(u.x / 2), y = Math.round(u.top / 2) - 3 + dy;
  return [x - 13 - String(u.lvl).length * 4 - 4, y - (u.energy > 0 ? 11 : 4), x + 14 + n * 14, y + 7]; };
function barLayout(list) {
  const H = S.human, M = [], put = [];
  for (let i = 0; i < list.length; i++) { const u = list[i]; if (u.k === 'mon' && !u.dead && u.top !== undefined && !(u.air && u.air.k === 'burrow')) { u.barDy = 0; M.push(u); } }
  if (M.length < 2) return;
  M.sort(function (a, b) { return (b === H) - (a === H) || b.top - a.top; });
  for (let i = 0; i < M.length; i++) { const u = M[i]; let dy = 0, b = barBox(u, 0);
    for (let tries = 0; tries < 4; tries++) { let hit = null; for (let j = 0; j < put.length; j++) { const r = put[j]; if (b[0] < r[2] && b[2] > r[0] && b[1] < r[3] && b[3] > r[1]) { hit = r; break; } }
      if (!hit) break; const up = hit[1] - b[3] - 1, dn = hit[3] + 1 - b[1]; dy += dn <= 12 && dn < -up ? dn : up; b = barBox(u, dy); } /* a bar just in front of one steps down a little rather than over it */
    u.barDy = clamp(dy, -64, 12); put.push(barBox(u, u.barDy)); }
}
function drawBars(list) {
  const H = S.human; barMe = false; barLayout(list);
  for (let i = 0; i < list.length; i++) { const u = list[i]; if (u === H) barMe = true; else drawBar(u); }
}
function drawMyBar() {
  const H = S.human;
  if (barMe && drawBar(H) && !H.dead) { const Y = Math.round(H.top / 2) - 3 - (H.energy > 0 ? 13 : 8), X = Math.round(H.x / 2);
    for (let k = 0; k < 4; k++) pxBox(ctx, X - 4 + k, Y + k, 9 - k * 2, 2, '#101624');
    for (let k = 0; k < 3; k++) pxBox(ctx, X - 3 + k, Y + k, 7 - k * 2, 1, '#ffd23f'); }
}
function drawBar(u) {
  const H = S.human, g = ctx;
  {
    if (u.dec || u.dead || u.top === undefined || (u.air && u.air.k === 'burrow')) return false;
    const isS = isStruct(u), mon = u.k === 'mon', w = isS ? (u.k === 'core' ? 48 : 38) : mon ? 26 : u.k === 'wild' ? (u.boss ? 42 : 22) : u.big ? 16 : 12, h = isS || mon ? 3 : 2;
    const dy = mon ? u.barDy || 0 : 0, X = Math.round(u.x / 2) - (w >> 1), Y = Math.round(u.top / 2) - h + dy, fw = Math.ceil(w * clamp(u.hp / u.mhp, 0, 1));
    if (dy < -3) pxBox(g, Math.round(u.x / 2), Y + h + 1, 1, -dy - 2, 'rgba(16,22,36,.7)'); /* moved up out of a crowd: a thread back down to its owner */
    if (u.hpLag === undefined || u.hp > u.hpLag) u.hpLag = u.hp;
    if (!paused) { if (u.hp < u.hpWas) u.hpHold = 24; else if (u.hpHold > 0) u.hpHold--; else u.hpLag = Math.max(u.hp, u.hpLag - u.mhp * 0.015); }
    u.hpWas = u.hp;
    // A bar keeps its side's colour at any HP: yours green, allies blue, foes red, wild Pokémon gold. Before v115 every bar
    // turned yellow below half and red below a fifth, so an ally at 15% looked like a foe at full (and colour-blind players
    // lost the team entirely). Below a fifth the bar blinks instead. A darker 'shade' row sits at the bottom so the bar
    // reads as a well, not flat on the ground.
    const hpF = clamp(u.hp / u.mhp, 0, 1), blink = hpF <= 0.2 && (st.calm || (S.t >> 3) % 2 === 0); // calm (and reduced motion): lit, not blinking (v117)
    const base = u.k === 'wild' ? '#ffc83f' : u === H ? '#5ae06a' : TEAMC[u.team], col = blink ? lit(base) : base;
    const shade = u.k === 'wild' ? '#a87808' : u === H ? '#207830' : (u.team ? '#902a28' : '#1a4a90');
    const lw = Math.ceil(w * clamp(u.hpLag / u.mhp, 0, 1));
    const fin = (u.k === 'min' || u.k === 'wild') && u.team !== H.team && !H.dead && dist(H, u) < H.range + 140 && u.hp <= basicMin(H, u); // your next attack would finish it
    pxBox(g, X - 1, Y - 1, w + 2, h + 2, fin ? '#ffffff' : '#101624');
    if (lw > fw) pxBox(g, X + fw, Y, lw - fw, h, '#f4e4c0');
    if (fw > 0) { pxBox(g, X, Y, fw, h, col); pxBox(g, X, Y, fw, 1, lit(col)); if (h >= 3) pxBox(g, X, Y + h - 1, fw, 1, shade); }
    if (u.shield > 0 && fw < w) pxBox(g, X + fw, Y, Math.min(w - fw, Math.ceil(w * u.shield / u.mhp)), h, '#e8f4ff');
    if (isS && u.bounty) ptext(g, u.bounty, u.x, (Y - 8) * 2, u.team === H.team ? '#ff8a8a' : '#ffd23f', 5, '#101624');
    if (isS && u.team !== H.team && H.energy > 0 && !H.dead && !H.scoring && exposed(S, u)) ptext(g, 'SCORE ◆' + H.energy + ' HERE', u.x, (Y - (u.bounty ? 16 : 8)) * 2, (S.t >> 4) % 2 ? '#8fe3ff' : '#ffffff', 5, '#101624'); // where the energy you carry scores
    if (u.boss) { const bb = bossBounty(S, H.team), be = bossBounty(S, 1 - H.team); if (bb || be) ptext(g, bb ? 'BOUNTY +' + bb + '◆' : 'RED BOUNTY +' + be + '◆', u.x, (Y - 8) * 2, bb ? '#ffd23f' : '#ff8a8a', 5, '#101624'); }
    if (mon) {
      for (let k = 1; k < 4; k++) pxBox(g, X + Math.round(w * k / 4), Y + 1, 1, h - 1, 'rgba(16,22,36,.55)');
      const rb = !!MAP.river, sh = u.team !== H.team ? rb ? koBounty(S, u) : shutdown(S, u) : 0; if (sh >= (rb ? 40 : 3)) ptext(g, '+' + sh + (rb ? '₽' : ''), (X + w + 2) * 2, (Y - 6) * 2, '#ffd23f', 5, '#101624', 1, -1); // what a KO on it pays extra
      const lv = String(u.lvl), bw = lv.length * 4 + 1, OX = X - bw - 2; // the level, in a badge on the bar's left
      pxBox(g, OX, Y - 3, bw + 2, 9, '#101624'); pxBox(g, OX + 1, Y - 2, bw, 7, u === H ? '#3a4a20' : '#26365a'); ptext(g, lv, (OX + 2) * 2, (Y + 1) * 2, '#ffffff', 5, null, 1, -1);
      if (u.energy > 0) ptext(g, '◆' + u.energy, u.x, (Y - 7) * 2, '#8fe3ff', 5, '#101624');
      if (u.sts) { let cx = X + w + 1; const chip = function (q) { pxBox(g, cx, Y - 2, 13, 7, q.c); ptext(g, q.n, (cx + 1) * 2, (Y + 1) * 2, '#16203a', 5, null, 1, -1); cx += 14; }; // a chip a status, side by side
        for (let k = 1; k <= NST; k++) if (u.sts[k] > 0) chip(STAT[k]); if (u.cutT > S.t || u.cutBT > S.t) chip(STATUS.cut); }
    }
  }
  return true;
}
// The river crabs' shrines (game.js SHRINE): a slow ring in the team's colour where the crab fell, while it lasts.
// Berry bushes: a bush, with three golden berries while one is ripe. Launch pads: a ring in their team's colour with
// chevrons running the way they throw you; the other team's are dim (only their own team can use them).
const BERRYV = new WeakMap(); // each berry bush's 3D bush (kept off the simulation's own objects)
function drawBerries(t) {
  if (!S.berries) return;
  for (let i = 0; i < S.berries.length; i++) { const b = S.berries[i]; if (!seen(b.x, b.y, 40)) continue; const x = Math.round(b.x / 2) * 2, y = Math.round(b.y / 2) * 2, ripe = S.t >= b.at && !fogged(b.x, b.y);
    ctx.globalAlpha = 0.3; ctx.fillStyle = '#000'; pxOval(ctx, x, y + 4, 12, 4); ctx.globalAlpha = 1;
    if (stackOn() && bg.stk) { let v = BERRYV.get(b); if (!v) BERRYV.set(b, v = { m: STK.models().bush[0], x: b.x, y: b.y, ax: x / 2, ay: y / 2 + 2, ph: i, wob: 0, wv: 0 }); drawStk(v, t); } // the 3D bush (v123)
    else if (ART.sv.ok) { const q = SVR.bush; ctx.drawImage(ART.sv, q[0], q[1], q[2], q[3], x - q[2], y - q[3] * 2 + 6, q[2] * 2, q[3] * 2); }
    else { ctx.fillStyle = '#3a8a3a'; pxOval(ctx, x, y - 8, 12, 10); }
    if (ripe) { const bob = Math.round(Math.sin(t * 0.08 + i) * 1.5); [[-8, -14], [6, -18], [0, -6]].forEach(function (o) { ctx.fillStyle = '#16203a'; pxOval(ctx, x + o[0], y + o[1] + bob, 3, 3); ctx.fillStyle = '#ffc83a'; pxOval(ctx, x + o[0], y + o[1] + bob, 2, 2); ctx.fillStyle = '#fff6c0'; pxBox(ctx, Math.round((x + o[0]) / 2) - 1, Math.round((y + o[1] + bob) / 2) - 1, 1, 1, '#fff6c0'); });
      if (!paused) light(x, y - 12, 50, '255,210,90', 0.12 + 0.05 * Math.sin(t * 0.1)); } }
}
function drawPads(t) {
  const P = MAP.pads; if (!P) return;
  for (let i = 0; i < P.length; i++) { const p = P[i]; if (!seen(p.x, p.y, 60)) continue; const mine = p.team === S.human.team, dx = p.tx - p.x, dy = p.ty - p.y, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
    ctx.fillStyle = TEAMC[p.team]; ctx.globalAlpha = mine ? 0.28 : 0.12; pxOval(ctx, p.x, p.y, Math.round(PAD.r / 2), Math.round(PAD.r / 2 * 0.55)); ctx.globalAlpha = mine ? 0.9 : 0.35; pxRing(ctx, p.x, p.y, Math.round(PAD.r / 2), Math.round(PAD.r / 2 * 0.55));
    for (let j = 0; j < 3; j++) { const f = ((t * 0.04 + j / 3) % 1), cx = p.x + ux * (f * 40 - 18), cy = p.y + uy * (f * 22 - 10); ctx.globalAlpha = (mine ? 0.9 : 0.35) * Math.sin(f * 3.14);
      [1, -1].forEach(function (sg) { pxLine(ctx, cx, cy, cx - ux * 10 + uy * 9 * sg, cy - uy * 6 - ux * 9 * sg * 0.55, 2); }); }
    ctx.globalAlpha = 1; if (mine && !paused) light(p.x, p.y, 60, TEAMRGB[p.team], 0.18); }
}
function drawHill(t) {
  const h = S.hill; if (!h || !seen(h.x, h.y, h.r)) return;
  const c = h.own === 0 || h.own === 1 ? TEAMC[h.own] : h.own === 2 ? '#ffd23f' : '#ffffff', a = h.own === 2 ? 0.2 + 0.12 * Math.sin(t * 0.3) : h.own >= 0 ? 0.2 : 0.1;
  ctx.fillStyle = c; ctx.globalAlpha = a; pxOval(ctx, h.x, h.y, Math.round(h.r / 2), Math.round(h.r / 2 * 0.62));
  ctx.globalAlpha = h.own >= 0 ? 0.85 : 0.5; pxCircle(ctx, h.x, h.y, h.r, 2, [10, 8, t * 0.4]);
  ctx.globalAlpha = 0.6; pxRing(ctx, h.x, h.y, 16, 9); ctx.globalAlpha = 1;
  if (h.own === 0 || h.own === 1) { if (!paused) light(h.x, h.y, h.r, TEAMRGB[h.own], 0.16); }
}
function drawShrines(t) {
  for (let i = 0; i < S.shrines.length; i++) { const h = S.shrines[i]; if (S.t >= h.until || !seen(h.x, h.y, SHRINE.r)) continue; const fade = Math.min(1, (h.until - S.t) / 300);
    ctx.fillStyle = TEAMC[h.team]; ctx.globalAlpha = (0.25 + 0.15 * Math.sin(t * 0.08)) * fade; pxCircle(ctx, h.x, h.y, SHRINE.r, 2, [8, 6, t * 0.3]);
    ctx.globalAlpha = 0.5 * fade; pxRing(ctx, h.x, h.y, 14, 7); ctx.globalAlpha = 1; }
}
// Your team's last ping (game.js ping) for a few seconds: rings closing in on the spot and what it means.
const PINGC = { push: '#ff6a5a', defend: '#7cc8ff', boss: '#ffd23f', go: '#7ce0a0' };
function livePing() { const p = S.ping && S.ping[S.human.team]; return p && S.t - p.t < PING.show ? p : null; }
function drawPing() {
  const p = livePing(); if (!p || !seen(p.x, p.y, 60)) return; const a = S.t - p.t, c = PINGC[p.k];
  ctx.fillStyle = c; for (let i = 0; i < 2; i++) { const k = ((a + i * 30) % 60) / 60; ctx.globalAlpha = (1 - k) * 0.9; const rx = Math.round(110 - 80 * k), ry = Math.round(55 - 40 * k); pxRing(ctx, p.x, p.y, rx, ry); pxRing(ctx, p.x, p.y, rx + 1, ry + 1); }
  ctx.globalAlpha = 1; ptext(ctx, p.s, p.x, p.y - (p.k === 'go' ? 70 : 150) - Math.round(Math.sin(a * 0.15) * 3), c, 7, '#101624'); // above a tower or a boss
}
// Seconds until an empty camp comes back, written where it will appear.
function drawCampTimers() {
  for (let i = 0; i < S.camps.length; i++) { const cp = S.camps[i], c = cp.c; if (cp.alive > 0 || cp.at > 1e11 || !seen(c.x, c.y, 40) || (c.sz === 'boss' && !campShown(cp))) continue;
    const n = Math.ceil((cp.at - S.t) / 60); if (n <= 0) continue; const s = n >= 60 ? Math.floor(n / 60) + ':' + ('0' + n % 60).slice(-2) : String(n);
    ctx.globalAlpha = 0.9; ptext(ctx, s, c.x, c.y, c.sz === 'boss' ? '#ffd23f' : '#ffffff', 7, '#101624'); }
  ctx.globalAlpha = 1;
}
// A number on the same unit within a quarter second, in the same colour, adds to the one already shown instead of
// stacking another: a flurry or a burn reads as one rising total rather than a column of digits over the fight.
const TXTN = /^(\+?)(\d+)(!?)$/;
let txtSide = 1, hillBanT = -1e9;
function txtMerge(e) {
  if (e.id === undefined) return false; const m = TXTN.exec(e.s);
  if (!m) { for (let i = texts.length - 1; i >= 0; i--) { const f = texts[i]; if (f.id === e.id && f.s === e.s && f.life >= 30) { if (e.me) f.minor = false; return true; } } return false; } // five BLOCKs on one Pokémon read as one (v117)
  for (let i = texts.length - 1; i >= 0; i--) { const f = texts[i]; if (f.id !== e.id || f.c !== e.c || f.life < 30) continue;
    const n = TXTN.exec(f.s); if (!n) return false; const crit = n[3] || m[3];
    f.s = m[1] + (+n[2] + +m[2]) + crit; f.big = f.big || e.big; if (e.me) f.minor = false; return true; }
  return false;
}
// Damage and healing numbers: they pop in big, settle to their size and float up. Yours (dealt or taken) draw full size
// on top; other fights' numbers stay small and a little faded underneath, so the fight itself stays visible (v115).
// Text never rises under the scoreboard and clock at the top: there it stops just below them (v115: SHUTDOWN and
// bounties near the top edge were hidden under the clock).
let hudBox = null;
// Effectiveness is the number's colour (game.js hit()), and also an arrow beside it, up for super effective and down for
// not very, so it reads without telling the colours apart.
const EFFUP = { '#ff8830': 1, '#ff8660': 1 }, EFFDN = { '#a0a8b0': 1, '#ffa0a4': 1 }, EFFROW = [[2, 1], [1, 3], [0, 5]];
function effMark(x, y, w, c, sc, up) {
  const X = Math.round(x / 2) + (w >> 1) + 2, Y = Math.round(y / 2) - ((3 * sc) >> 1);
  for (let pass = 0; pass < 2; pass++) { ctx.fillStyle = pass ? c : '#16203a'; for (let r = 0; r < 3; r++) { const q = EFFROW[up ? r : 2 - r], o = pass ? 0 : 1; ctx.fillRect((X + (q[0] - o) * sc) * 2, (Y + (r - o) * sc) * 2, (q[1] + 2 * o) * sc * 2, (1 + 2 * o) * sc * 2); } }
}
function drawTexts(ax, ay) {
  if (!hudBox) { const r = $('score').getBoundingClientRect(); if (r.width) { hudBox = { l: r.left - 24, r: r.right + 24, b: r.bottom + 4 }; const bo = $('boss'); // and the boss line under it (v117)
    if (!bo.classList.contains('hid')) { const q = bo.getBoundingClientRect(); if (q.width && q.top < r.bottom + 40 && q.right > hudBox.l && q.left < hudBox.r) { hudBox.l = Math.min(hudBox.l, q.left - 24); hudBox.r = Math.max(hudBox.r, q.right + 24); hudBox.b = Math.max(hudBox.b, q.bottom + 4); } } } }
  const wk = 2 * dpr / PXN, hl = hudBox ? 2 * ax + hudBox.l * wk : 0, hr = hudBox ? 2 * ax + hudBox.r * wk : 0, hb = hudBox ? 2 * ay + hudBox.b * wk : -1e9;
  for (let pass = 0; pass < 2; pass++) for (let i = texts.length - 1; i >= 0; i--) {
    const f = texts[i]; if (!!f.minor !== (pass === 0)) continue;
    const age = 45 - f.life, e = 1 - Math.pow(1 - Math.min(1, age / 16), 3); let yy = f.y - 6 - 26 * e - Math.max(0, age - 16) * 0.3;
    if (f.x > hl && f.x < hr && yy < hb + 16) yy = hb + 16;
    // Crit numbers (end in '!') start big and settle: a short arcade pop so a crit reads before you parse the digits.
    // Nothing grows past 2x (v115: crits at 3-4x hid the units and their bars).
    const isCrit = f.s && f.s.charCodeAt(f.s.length - 1) === 33, pop = isCrit ? Math.max(0, 1 - age * 0.14) : 0;
    const sc = f.minor ? 1 : f.big ? 2 : age < 3 ? 2 : Math.min(2, Math.max(1, Math.round(1 + pop * 2)));
    ctx.globalAlpha = (f.life < 10 ? f.life / 10 : 1) * (f.minor ? 0.8 : 1); const w = ptext(ctx, f.s, f.x, yy, f.c, 7, '#16203a', sc, f.al);
    if (!f.minor && (EFFUP[f.c] || EFFDN[f.c])) effMark(f.x + (f.al ? -f.al * w : 0), yy, w, f.c, sc, !!EFFUP[f.c]); // al: yours start beside you and grow away from you
  }
  if (!paused) for (let i = texts.length - 1; i >= 0; i--) if (--texts[i].life <= 0) texts.splice(i, 1);
  ctx.globalAlpha = 1;
}
// A hook's chain: dark links with the move's colour on them.
function chain(x0, y0, x1, y1, c) { ctx.globalAlpha = 0.9; ctx.fillStyle = '#16203a'; pxLine(ctx, x0, y0 + 2, x1, y1 + 2, 2, [4, 2]); ctx.fillStyle = c; pxLine(ctx, x0, y0, x1, y1, 1, [4, 2]); ctx.globalAlpha = 1; }
// What a hook caught, dragged in on its chain, and the rocks of a wall: rising out of the ground, then crumbling.
let tethers = [];
function drawTethers() {
  tethers = tethers.filter(function (h) { return S.t - h.t0 < h.T; });
  tethers.forEach(function (h) { const a = unitById(h.id), b = unitById(h.to); if (a && b && !a.dead && !b.dead && (seen(b.x, b.y) || seen(a.x, a.y))) chain(a.x, a.y - 14, b.x, b.y - 14, h.c); });
}
const ROCKR = [SVR.big[0], SVR.rocks[2], SVR.big[1], SVR.rocks[3]];
function drawRock(r) {
  const up = Math.min(1, (r.T - r.t) / 8), dn = Math.min(1, r.t / 16), k = up * dn, x = Math.round(r.x / 2) * 2, y = Math.round(r.y / 2) * 2;
  ctx.globalAlpha = 0.35 * k; ctx.fillStyle = '#0c1424'; pxOval(ctx, x, y + 2, 15, 6); ctx.globalAlpha = dn;
  if (ART.sv.ok) { const q = ROCKR[r.i % 4], h = Math.round(q[3] * up); ctx.drawImage(ART.sv, q[0], q[1], q[2], h, x - q[2], y - h * 2 + 6, q[2] * 2, h * 2); }
  else { ctx.fillStyle = '#4a4038'; pxOval(ctx, x, y - 9 * up, 10, Math.max(1, Math.round(9 * up))); ctx.fillStyle = '#9a8a74'; pxOval(ctx, x, y - 10 * up, 9, Math.max(1, Math.round(8 * up))); } // no art yet: plain boulders
  ctx.globalAlpha = 1;
}
function drawProj(p, t) {
  const L = p.mv && (xLook(p.mv.n) || mRole(p.mv.n, 'shot')); if (L && X_SHOT[L.k]) { xShot(p, L, t); return; } // the move's own shot
  if (p.mv && maTracks(p.id)) { gA.globalAlpha = 0.35; gA.fillStyle = TCOL[p.mv.t]; disc(gA, p.x, p.y, Math.max(4, p.r * 0.6)); gA.globalAlpha = 1; return; } // the move's own animation draws it
  if (p.hook && p.src && !p.src.dead) chain(p.src.x, p.src.y - 14, p.x, p.y, xCol(p.mv));
  if (p.mv) { if (p.hex && !p.c) p.c = TCOL[p.mv.t]; drawShot(p, t); return; }
  const col = p.tower ? (p.team ? '#ff6a4a' : '#5ab8ff') : TCOL[p.ty || 0], r = p.tower ? 8 : p.r;
  light(p.x, p.y + 12, r * 5, p.tower ? TEAMRGB[p.team] : TRGB[p.ty || 0], p.tower ? 0.4 : 0.18);
  // a bead of energy (v133: a tower's was a small painting, smoothed): dark rim, the colour, its light, a white heart, and a
  // tail drawn out behind it, longer and beating on a tower's
  const v = Math.hypot(p.vx, p.vy) || 1, ux = p.vx / v, uy = p.vy / v, R = p.tower ? r + ((t >> 2) & 1) : r, L2 = R * (p.tower ? 3.4 : 2), dk = mix(col, -0.5), lt = mix(col, 0.6);
  gA.fillStyle = dk; pxPoly(gA, [p.x - uy * R, p.y + ux * R, p.x - ux * L2, p.y - uy * L2, p.x + uy * R, p.y - ux * R]); disc(gA, p.x, p.y, R + 2);
  gA.fillStyle = col; pxPoly(gA, [p.x - uy * R * 0.6, p.y + ux * R * 0.6, p.x - ux * L2 * 0.75, p.y - uy * L2 * 0.75, p.x + uy * R * 0.6, p.y - ux * R * 0.6]); disc(gA, p.x, p.y, R);
  if (R > 5) { gA.fillStyle = lt; disc(gA, p.x + ux, p.y + uy, R * 0.66); } gL.fillStyle = '#ffffff'; disc(gL, p.x + ux, p.y + uy, R * 0.45);
  if (!paused && (p.tower || p.boost)) emit(p.tower ? 'magic' : 'spark', p.x, p.y + 12, 12, 1, { spd: 0.3, up: 0.2, life: 10, s: 3, ty: p.ty || 0 });
}
// Energy orbs on the ground: small cyan gems that hop out where they fell, then bob. They blink in their last four seconds.
// Pay Day's coin piles: three gold coins bobbing a little, with a glow.
function drawLoot(t) {
  if (!S.loot) return;
  for (let i = 0; i < S.loot.length; i++) { const o = S.loot[i]; if (!seen(o.x, o.y, 40)) continue;
    const X = Math.round(o.x / 2), Y = Math.round((o.y - 6 + Math.sin(t * 0.1 + o.id) * 2) / 2);
    ctx.globalAlpha = 0.3; ctx.fillStyle = '#000'; pxOval(ctx, o.x, o.y + 2, 18, 4); ctx.globalAlpha = 1;
    [[-6, 2], [0, 3], [6, 2], [-3, -1], [3, -1], [0, -4]].forEach(function (c) { const cx = X + c[0], cy = Y + c[1]; // a heap of six coins
      pxBox(ctx, cx - 3, cy - 1, 7, 5, '#5a3c08'); pxBox(ctx, cx - 2, cy, 5, 3, '#e0a020'); pxBox(ctx, cx - 2, cy, 5, 1, '#ffe070'); pxBox(ctx, cx - 1, cy, 1, 1, '#ffffff'); });
    if ((t + o.id * 13) % 50 < 6) pxBox(ctx, X + 2, Y - 7, 1, 1, '#ffffff'); // a glint
    light(o.x, o.y - 8, 44, '255,210,63', 0.32); }
}
// The weather, over the whole view in screen space, fading in and out: rain streaks, a warm sun, blowing sand, white fog.
function drawWeather(t, ix, iy) {
  const k = S.event && S.event.on ? S.event.k : ''; if (!k || k === 'payday') return;
  const E = S.event, f = clamp(Math.min((S.t - E.at) / 90, (E.until - S.t) / 90), 0, 1), W = wv.width, Hh = wv.height;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (k === 'rain') { ctx.globalAlpha = 0.16 * f; ctx.fillStyle = '#1a2a50'; ctx.fillRect(0, 0, W, Hh); ctx.globalAlpha = 0.6 * f; ctx.fillStyle = '#b8d4ff';
    for (let i = 0; i < 90; i++) { const x = ((i * 97 + (i * i) % 53) - t * 2) % (W + 30), y = (i * 59 + t * 7) % (Hh + 20) - 10, X = (x < 0 ? x + W + 30 : x) | 0; ctx.fillRect(X, y | 0, 1, 2); ctx.fillRect(X - 1, (y | 0) + 2, 1, 2); } }
  else if (k === 'sun') { ctx.globalAlpha = 0.11 * f; ctx.fillStyle = '#ffb040'; ctx.fillRect(0, 0, W, Hh); }
  else if (k === 'sand') { ctx.globalAlpha = 0.22 * f; ctx.fillStyle = '#c89850'; ctx.fillRect(0, 0, W, Hh); ctx.globalAlpha = 0.55 * f; ctx.fillStyle = '#f0d8a0';
    for (let i = 0; i < 80; i++) { const x = (i * 131 + t * 6) % (W + 20) - 10, y = (i * 47 + (i * i) % 31 + Math.sin(t * 0.05 + i) * 3) % Hh; ctx.fillRect(x | 0, y | 0, 3, 1); } }
  else if (k === 'fog') { ctx.globalAlpha = 0.3 * f; ctx.fillStyle = '#dde4ee'; ctx.fillRect(0, 0, W, Hh); }
  ctx.globalAlpha = 1; ctx.setTransform(0.5, 0, 0, 0.5, -ix, -iy);
}
function drawOrbs(t) {
  for (let i = 0; i < S.orbs.length; i++) {
    const o = S.orbs[i]; if (!seen(o.x, o.y, 40) || (o.end - S.t < 240 && (t >> 3) % 2)) continue;
    const land = Math.min(1, (S.t - o.t) / 24), z = land < 1 ? Math.sin(land * 3.1416) * 22 : 2 + Math.sin(t * 0.1 + o.id) * 2, X = Math.round(o.x / 2), Y = Math.round((o.y - 6 - z) / 2), R = o.n >= 3 ? 3 : 2;
    ctx.globalAlpha = 0.3; ctx.fillStyle = '#000'; pxOval(ctx, o.x, o.y + 1, R * 2 + 2, 2); ctx.globalAlpha = 1;
    for (let j = -R - 1; j <= R + 1; j++) { const w = R + 1 - Math.abs(j); pxBox(ctx, X - w, Y + j, w * 2 + 1, 1, '#0c1830'); }
    for (let j = -R; j <= R; j++) { const w = R - Math.abs(j); pxBox(ctx, X - w, Y + j, w * 2 + 1, 1, j < 0 ? '#bff4ff' : j === 0 ? '#8fe3ff' : '#3aa8d8'); }
    pxBox(ctx, X - 1, Y - R + 1, 1, 1, '#ffffff');
    light(o.x, o.y - z, 34, '143,227,255', 0.22);
  }
}
function drawZone(z) { const k = 1 - z.t / z.t0, foe = z.team !== 0; reticle(z.x, z.y, z.r, k, foe, TCOL[z.mv.t]); if (z.k === 'rain' && k > 0.4) { const h = (1 - k) * 260; gL.fillStyle = TLT[z.mv.t]; disc(gL, z.x, z.y - h, 8); gA.fillStyle = TCOL[z.mv.t]; disc(gA, z.x, z.y - h, 11); } }
const CAM_MG = 90;
// The forest past the map's edges: a tile of treetops repeated in world space, one tile pixel to an art pixel.
let edgePat = null, edgeArena = null;
function edgeFill() {
  if (MAP.id === 'arena') return arenaEdge();
  if (edgePat) return edgePat;
  const c = document.createElement('canvas'); c.width = c.height = 48; const g = c.getContext('2d'); g.fillStyle = '#1d4a24'; g.fillRect(0, 0, 48, 48);
  const T = [[8, 10, 9], [30, 6, 8], [20, 28, 10], [42, 30, 7], [6, 40, 7], [36, 44, 6]], blob = function (x, y, r, col) { g.fillStyle = col; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let dy = -Math.floor(r); dy <= r; dy++) { const w = Math.floor(Math.sqrt(r * r - dy * dy)); g.fillRect(Math.round(x + i * 48) - w, Math.round(y + j * 48) + dy, w * 2 + 1, 1); } }; // round, wrapping at the tile's sides
  T.forEach(function (q) { blob(q[0] + 1, q[1] + 2, q[2], '#163a1c'); }); T.forEach(function (q) { blob(q[0], q[1], q[2] - 1, '#24572b'); blob(q[0] - 2, q[1] - 2, q[2] * 0.45, '#2d6a33'); });
  edgePat = ctx.createPattern(c, 'repeat'); if (edgePat.setTransform) edgePat.setTransform(new DOMMatrix([2, 0, 0, 2, 0, 0]));
  return edgePat;
}
// Past the stadium's edge: more of its roof, dark, with a row of lamps.
function arenaEdge() {
  if (edgeArena) return edgeArena;
  const c = document.createElement('canvas'); c.width = 32; c.height = 16; const g = c.getContext('2d'); g.fillStyle = '#1b1e28'; g.fillRect(0, 0, 32, 16);
  g.fillStyle = '#232735'; g.fillRect(0, 0, 32, 1); g.fillRect(0, 8, 32, 1); g.fillStyle = '#2c3142'; g.fillRect(4, 3, 2, 2); g.fillRect(20, 11, 2, 2);
  edgeArena = ctx.createPattern(c, 'repeat'); if (edgeArena.setTransform) edgeArena.setTransform(new DOMMatrix([2, 0, 0, 2, 0, 0]));
  return edgeArena;
}
// Big moments: the end of a match, crests (multi-KOs, aces, the countdown) and the Ultimate cut-in.
let endT = 0, endAt = null, crestNow = null, crestNext = null, multi = {}, cdLast = -1;
// A crest is big pixel text in the middle of the screen. One at a time: a new one replaces the one up when it matters
// more (the end of the match 3, a Quadra, Penta or Ace 2, the countdown 1), waits its turn when it matters as much (a
// Penta that is also an Ace shows both), and is dropped when it matters less. One of the same kind (k) takes over:
// a Quadra becomes a Penta.
function crest(s, c, life, pri, delay, h, y, k) {
  if (k && S.human.dead) { banner(s.charAt(0) + s.slice(1).toLowerCase().replace(/ ko\b/, ' KO'), c, { d: k !== 'ace' ? '' : s === 'ACE!' ? 'The whole red team is down' : 'Your whole team is down', i: 'ko', big: 1 }); return; } // v131: behind the knocked-out card it couldn't be read
  const C = { s: s, c: c, life: life, pri: pri, f: -(delay || 0), h: h || 44, y: y || 0.36, k: k || '' }, up = crestNow && crestNow.f <= crestNow.life;
  if (up && crestNow.pri > pri) return; if (up && crestNow.pri === pri && pri >= 2 && crestNow.k !== C.k) { if (!crestNext || crestNext.k === C.k || crestNext.pri <= pri) crestNext = C; return; }
  const same = up && crestNow.k === C.k; if (same) C.f = Math.max(C.f, 5); // the same kind takes over in place, with a smaller pop
  if (!same) crestNext = null; crestNow = C;
}
function drawCrest() {
  if (S.intro > 0 && !paused) { bigText(S.intro > 50 ? 'READY' : 'GO!', '#ffd23f', 44, 0.36, 1, 1); return; }
  const C = crestNow; if (!C) { bigText(''); return; } if (!paused) C.f++; if (C.f > C.life) { crestNow = crestNext; crestNext = null; return; } if (C.f <= 0) { bigText(''); return; }
  const p = Math.min(1, C.f / 9); bigText(C.s, C.c, C.h, C.y, p < 1 ? 0.5 + 0.62 * p : 1, 1 - clamp((C.f - C.life + 14) / 14, 0, 1)); // pops in a little past its size, fades out
}
// Big pixel lettering h high in the middle of the screen, y down it, at k of its size and a strong. Its own little canvas
// over the world's (#cvt), so it stands still while the view slides under it; the browser scales and fades it (v128).
let btKey = '', btAt = '';
function bigText(s, c, h, y, k, a) {
  const g = $('cvt'); if (!s) { if (btKey) { btKey = btAt = ''; g.className = 'hid'; } return; }
  const t = ptCanvas(s, c, 7, '#16203a'), key = s + c; if (key !== btKey) { btKey = key; btAt = ''; g.width = t.width; g.height = t.height; g.getContext('2d').drawImage(t, 0, 0); g.className = ''; }
  const n = Math.max(1, Math.round(Math.max(2, Math.round(h * dpr / t.height)) * k)), at = n + ',' + a + ',' + scW + ',' + scH; if (at === btAt) return; btAt = at;
  g.style.width = t.width * n / dpr + 'px'; g.style.height = t.height * n / dpr + 'px'; g.style.transform = 'translate(' + Math.round(scW / 2 - t.width * n / 2) / dpr + 'px,' + Math.round(scH * y - t.height * n / 2) / dpr + 'px)'; g.style.opacity = a;
}
// The Ultimate cut-in: a band with the Pokémon's fierce face and its move, from the left for your team, the right for the
// other (v118: under half a second, as fighting games do; css/style.css #cutin).
function cutin(u) {
  let b = $('cutin'); if (!b) { b = el('div'); b.id = 'cutin'; b.setAttribute('aria-hidden', 'true'); $('battle').appendChild(b); }
  b.textContent = ''; b.className = u.team === S.human.team ? '' : 'r'; b.appendChild(uimg(u.M.dex)); const t = el('div'); t.appendChild(el('small', '', u === S.human ? 'Ultimate' : u.M.name)); t.appendChild(el('b', '', u.ultMv.n)); b.appendChild(t);
  void b.offsetWidth; b.classList.add('go');
}
function render() {
  const H = S.human, t = S.t; todFrame(); crysShots(t); // v125: the hour, and the towers that just fired (js/life.js)
  if (S.over && endAt) { // the end: the camera goes to the core that fell, and it goes up in a few more blasts
    camX += (endAt.x - camX) * 0.09; camY += (endAt.y - 10 - camY) * 0.09;
    if (!paused) { endT++; if (endT === 16 || endT === 32 || endT === 50) { const j = endT % 3 - 1; spr('boom', endAt.x + j * 34, endAt.y + 12 - Math.abs(j) * 16, 1.6); emit('spark', endAt.x, endAt.y, 30, 14, { spd: 4, up: 4, life: 18 }); trauma = Math.min(1, trauma + 0.45); sfx('crumble'); } }
  } else if (!H.dead) { // the camera runs a little ahead of where you walk, so you see what you walk into
    const w = H.moving && !paused ? 1 : 0; leadX += (H.fx * 40 * w - leadX) * 0.04; leadY += (H.fy * 26 * w - leadY) * 0.04;
    // with touch controls on a landscape screen the stick and buttons fill the lower corners, so you stand a tenth of the
    // view above centre, where the fight in front of you isn't under a thumb (v115)
    const lift = vw > vh && document.body.classList.contains('touch') ? vh * 0.1 / zoom : 0;
    camX += (H.x + leadX - camX) * 0.16; camY += (H.y - 10 + leadY + lift - camY) * 0.16;
  }
  if (H.dead || H.air) tgtMark = null; else { const T = attackTarget(H); tgtMark = T.t || (T.only === 'pick' ? null : pickTarget(S, H, H.range, true, false)); } // what your attack would hit
  const hw = vw / 2 / zoom, hh = vh / 2 / zoom;
  // the view may run a little past the map's edges, painted as forest, so the controls never cover ground you can stand on
  camX = MAP.W + CAM_MG * 2 > hw * 2 ? clamp(camX, hw - CAM_MG, MAP.W - hw + CAM_MG) : MAP.W / 2; camY = MAP.H + CAM_MG * 2 > hh * 2 ? clamp(camY, hh - CAM_MG, MAP.H - hh + CAM_MG) : MAP.H / 2;
  const sh = st.shake && !paused ? trauma * trauma * 14 : 0, rk = recoilT > 0 && st.shake ? recoilT / 7 : 0, rx = -recoilVX * rk * 2.4, ry = -recoilVY * rk * 2.4;
  const ox = (Math.random() - 0.5) * sh + rx, oy = (Math.random() - 0.5) * sh + ry; // shake is random, recoil aims opposite the strike
  // the view's top-left corner in art pixels: its whole part places the world on the small canvas, the rest places that canvas on screen
  const ax = (camX + ox) / 2 - scW / PXN / 2, ay = (camY + oy) / 2 - scH / PXN / 2, ix = Math.floor(ax), iy = Math.floor(ay);
  ctx = wg; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#21451f'; ctx.fillRect(0, 0, wv.width, wv.height);
  ctx.setTransform(0.5, 0, 0, 0.5, -ix, -iy);
  if (ix < 0 || iy < 0 || (ix + wv.width) * 2 > MAP.W || (iy + wv.height) * 2 > MAP.H) { ctx.fillStyle = edgeFill(); ctx.fillRect(ix * 2, iy * 2, wv.width * 2, wv.height * 2); } // past the edge
  { // only the part of the painted map in view: copying all of it costs a phone a millisecond or more a frame
    const kb = bg.width / MAP.W, x0 = Math.max(0, ix * 2 - 4), y0 = Math.max(0, iy * 2 - 4), x1 = Math.min(MAP.W, (ix + wv.width) * 2 + 4), y1 = Math.min(MAP.H, (iy + wv.height) * 2 + 4);
    if (x1 > x0 && y1 > y0) { ctx.drawImage(bg, x0 * kb, y0 * kb, (x1 - x0) * kb, (y1 - y0) * kb, x0, y0, x1 - x0, y1 - y0); drawTrees(t, x0, y0, x1, y1); drawCheer(t, x0, y0, x1, y1); if (bg.seats) { drawFlags(t); drawFlashes(); } } }
  const lp = lifePushers(); drawRiver(t); drawReflect(t); drawWater(t, ix, iy); drawGlints(t); drawFloat(t, lp); drawPrints(t, lp); drawScars(t); drawShrines(t); drawPads(t); drawBerries(t); drawHill(t);
  fxFrame(); if (!paused) { tickParts(); tickShocks(); }
  drawLights();
  drawGrass(t, lp); tickFlocks(t, lp); drawFlocks(t, 0);
  const list = [];
  for (let i = 0; i < S.units.length; i++) { const u = S.units[i]; if ((u.dead && !isStruct(u)) || !seen(u.x, u.y, 200) || hidden(S, H.team, u)) continue; list.push(u); } // not enemies hidden in tall grass
  for (let i = 0; i < DECOR.length; i++) if (seen(DECOR[i].x, DECOR[i].y, 160)) list.push(DECOR[i]);
  if (bg.stkGrid) { const Q = bg.stkGrid, G = Q.G, hw = vw / 2 / zoom + 150, hh = vh / 2 / zoom + 150, a0 = Math.max(0, Math.floor((camX - hw) / G)), a1 = Math.min(Q.cols - 1, Math.floor((camX + hw) / G)), b0 = Math.max(0, Math.floor((camY - hh) / G)), b1 = Math.min(Q.rows - 1, Math.floor((camY + hh) / G)); // the trees, bushes and stones (v123), by the cells in view (v124)
    for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) { const K = Q.cells[b * Q.cols + a]; if (K) for (let i = 0; i < K.length; i++) { const p = K[i]; if (!seen(p.x, p.y, 150)) continue; list.push(p); if (p.m.k === 'bush' && !paused && !st.calm) stkBrush(p, lp); } } }
  for (let i = 0; i < S.rocks.length; i++) { const r = S.rocks[i]; if (seen(r.x, r.y, 60) && (r.team === H.team || !fogged(r.x, r.y))) list.push(r); }
  dying = dying.filter(function (d) { return t - d.t0 < (d.T || DIE_T) && t >= d.t0; }); for (let i = 0; i < dying.length; i++) list.push(dying[i]);
  if (mLookQ.length) mLookWarm(); pfxList(list, t);
  if (GRS && GRS.id === MAP.id) for (let i = 0, n = list.length; i < n; i++) { const u = list[i]; if (u.dead || u.air || u.dec || u.rk || u.dy || u.pb || u.pf || isStruct(u) || u.top === undefined) continue; // the blades in front of a Pokémon in the grass, drawn over its feet
    for (let p = 0; p < GRS.P.length; p++) { const P = GRS.P[p]; if (P.vis && u.x > P.x0 && u.x < P.x1 && u.y > P.y0 && u.y < P.y1) { list.push({ gf: P, x: u.x, y: u.y + 1, y0: u.y }); break; } } }
  list.sort(function (a, b) { return a.y - b.y; });
  meGhost = null; let iMe = -1;
  for (let i = 0; i < list.length; i++) { const u = list[i]; if (u === H) iMe = i; if (u.vox) drawStk(u, t); else if (u.gf) grassDraw(u.gf, u.x - 18, u.x + 18, u.y0 + 1, u.y0 + 13); else if (u.pb || u.pf) pfxItem(u); else if (u.dy) drawDying(u, t); else if (u.rk) drawRock(u); else if (u.dec) drawDecor(u, t); else if (isStruct(u)) drawStruct(u, t); else drawUnit(u, t); }
  if (meGhost && iMe >= 0) for (let i = iMe + 1; i < list.length; i++) { const u = list[i]; if (u.pb || u.pf || u.gf) continue; const big = isStruct(u) || u.dec || u.vox, dx = Math.abs(u.x - H.x), dy = u.y - H.y; // something drawn over you
    if (dx < (big ? 52 : 34) && dy > 0 && dy < (big ? 120 : 60)) { const G = meGhost, ga = ctx.globalAlpha; ctx.globalAlpha = 0.9; scOutline(ctx, G[0], G[1], G[2], G[3], G[4], G[5], G[6], '#ffd23f', G[7]); ctx.globalAlpha = 0.6; scDraw(ctx, G[0], G[1], G[2], G[3], G[4], G[5], G[6], null, G[7]); ctx.globalAlpha = ga; break; } } // v117: you show through, rimmed in gold
  drawClouds(); // over the ground and everyone on it, under the moves' light
  todGrade(); drawShafts(t); // v125: the hour's light over all of it, and light through the canopy (js/life.js)
  for (let i = 0; i < S.zones.length; i++) { const z = S.zones[i]; if (z.team === H.team || !fogged(z.x, z.y)) drawZone(z); }
  drawOrbs(t); drawLoot(t); drawTethers();
  for (let i = 0; i < S.proj.length; i++) { const p = S.proj[i]; if (seen(p.x, p.y, 60) && !fogged(p.x, p.y)) drawProj(p, t); }
  drawFlocks(t, 1); if (!paused) bflyTick(t, lp); drawBflies(t);
  drawAim();
  drawAmbient(); tickMotes(t); drawMotes(t); drawSlashes(); drawMoveAnims(); drawSprites(); drawVfx(); drawParts();
  fxBlit(fxA); fxBlit(fxL, 'lighter', 0.45 + 0.55 * BRT);
  drawFog(ix, iy); drawWeather(t, ix, iy); if (CONF.length) { ctx.setTransform(1, 0, 0, 1, 0, 0); drawConfetti(); ctx.setTransform(0.5, 0, 0, 0.5, -ix, -iy); }
  drawBars(list); drawCampTimers(); drawPing(); drawTexts(ax, ay); drawMyBar();
  // over all of it: an Ultimate's hush while it winds up, and a big hit's colour for a few frames
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (H.cast && H.cast.mv.ult) { ctx.fillStyle = 'rgba(6,6,24,' + 0.35 * (1 - H.cast.t / H.cast.t0) + ')'; ctx.fillRect(0, 0, wv.width, wv.height); }
  if (flashO.life > 0 && !st.calm) {
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.2 * (flashO.life / flashO.max); ctx.fillStyle = flashO.c; ctx.fillRect(0, 0, wv.width, wv.height);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  // Onto the screen: the canvas slid by the part of an art pixel the camera is into, in whole device pixels. A big hit jolts
  // the view by one art pixel for a few frames and back: a whole art pixel, so the grid stays crisp (v115: before, a 2-3%
  // zoom here resampled every pixel for 5-8 frames). Upward, into the canvas's spare row.
  const thump = punchT > 2 && !paused && !st.calm && st.shake ? -PXN : 0, at = 'translate(' + Math.round((ix - ax) * PXN) / dpr + 'px,' + (Math.round((iy - ay) * PXN) + thump) / dpr + 'px)';
  if (at !== cvAt) cv.style.transform = cvAt = at;
  drawCrest();
  if (++miniN >= (QL > 0 ? 8 : 4)) { miniN = 0; drawMini(); } // 15 times a second is plenty for a map that small (a resize draws it at once)
}
let miniBg = null, miniFog = null, lastSeen = {}, miniN = 0;
// Pokémon on the minimap (since v52): each one's portrait in a ring of its team's colour, yours larger, in gold and on top,
// so you can tell who is where. The portraits are the menu's (purl); until one has downloaded, a disc with its initial.
const miniPic = {};
function miniIcon(dex) {
  let p = miniPic[dex];
  if (!p) { p = miniPic[dex] = { im: null }; purl(dex).then(function (u) { const im = new Image(); im.onload = function () { p.im = im; }; im.src = u; }, function () { }); }
  return p.im;
}
function miniMon(g, u, x, y, r, ring, a) {
  const im = miniIcon(u.M.dex), e = r * 1.3; g.globalAlpha = a;
  x = Math.min(Math.max(x, e), g.canvas.width - e); y = Math.min(Math.max(y, e), g.canvas.height - e); // whole, even at the map's edge
  g.save(); g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fillStyle = TEAMC[u.team]; g.fill();
  if (im) { g.clip(); g.imageSmoothingEnabled = true; g.drawImage(im, x - r, y - r, 2 * r, 2 * r); }
  else { g.fillStyle = '#fff'; g.font = '800 ' + Math.round(r * 1.2) + 'px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(u.M.name.charAt(0), x, y + r * 0.08); }
  g.restore();
  g.lineWidth = Math.max(1.5, r * 0.28); g.strokeStyle = 'rgba(6,10,26,.85)'; g.beginPath(); g.arc(x, y, r + g.lineWidth * 0.9, 0, 6.2832); g.stroke(); // a dark edge, to stand out on any ground
  g.strokeStyle = ring; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.stroke();
  g.globalAlpha = 1;
}
function drawMini() {
  const w = mini.width, h = mini.height, k = w / MAP.W, g = mg;
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (MAP.river) { // the Rift: its lanes and river painted once for this size, then copied each frame
    if (!miniBg || miniBg.width !== w || miniBg.height !== h || miniBg.map !== MAP.id) {
      miniBg = document.createElement('canvas'); miniBg.width = w; miniBg.height = h; miniBg.map = MAP.id; const q = miniBg.getContext('2d');
      q.fillStyle = '#2f6a2c'; q.fillRect(0, 0, w, h); q.lineCap = q.lineJoin = 'round';
      if (MAP.walls) { const W = MAP.walls; q.fillStyle = '#1c4220'; for (let i = 0; i < W.g.length; i++) if (W.g[i]) { const x0 = Math.floor((i % W.cols) * W.C * k), y0 = Math.floor(((i / W.cols) | 0) * W.C * k); q.fillRect(x0, y0, Math.ceil(((i % W.cols) + 1) * W.C * k) - x0, Math.ceil((((i / W.cols) | 0) + 1) * W.C * k) - y0); } } // the thickets
      q.strokeStyle = '#3f8fd0'; q.lineWidth = MAP.riverW * k; q.beginPath(); q.moveTo(0, 0); q.lineTo(w, h); q.stroke();
      q.strokeStyle = '#b8a070'; q.lineWidth = Math.max(2 * dpr, MAP.laneW * k * 0.8); MAP.lanes.forEach(function (L) { q.beginPath(); L.pts.forEach(function (p) { q.lineTo(p[0] * k, p[1] * k); }); q.stroke(); });
      MAP.camps.forEach(function (c) { q.fillStyle = c.sz === 'boss' ? '#6a5a3a' : c.buff === 'blue' ? '#3a6aa8' : c.buff === 'red' ? '#a8483a' : '#4a7a3a'; q.beginPath(); q.arc(c.x * k, c.y * k, (c.sz === 'boss' ? 70 : 50) * k, 0, 6.2832); q.fill(); });
    }
    g.drawImage(miniBg, 0, 0);
  } else if (MAP.id === 'arena') { // the stadium: its stands round the field
    const F = MAP.field || ARENA, ky = h / MAP.H; g.fillStyle = '#3a3f4e'; g.fillRect(0, 0, w, h); g.fillStyle = '#4c9638';
    g.beginPath(); if (g.roundRect) g.roundRect(F.x0 * k, F.y0 * ky, (F.x1 - F.x0) * k, (F.y1 - F.y0) * ky, F.r * k); else g.rect(F.x0 * k, F.y0 * ky, (F.x1 - F.x0) * k, (F.y1 - F.y0) * ky); g.fill();
    g.fillStyle = 'rgba(234,244,226,.6)'; g.fillRect(MAP.W / 2 * k - dpr / 2, F.y0 * ky, dpr, (F.y1 - F.y0) * ky);
  } else {
    g.fillStyle = '#3f7d38'; g.fillRect(0, 0, w, h); g.fillStyle = '#1c4220'; g.fillRect(0, 0, w, MAP.edgeN * k); g.fillRect(0, MAP.edgeS * k, w, h - MAP.edgeS * k); // the forest along the edges
    g.fillStyle = '#3f8fd0'; g.fillRect((MAP.RX - 60) * k, 0, 120 * k, h); // the river, under the lane's bridge
    g.fillStyle = '#b8a070'; g.fillRect(0, (MAP.LY - MAP.LH) * k, w, MAP.LH * 2 * k);
  }
  [0, 1].forEach(function (t) { g.fillStyle = TEAMC[t]; g.globalAlpha = 0.5; g.beginPath(); g.arc(MAP.bases[t].x * k, MAP.bases[t].y * k, MAP.baseR * k, 0, 6.2832); g.fill(); g.globalAlpha = 1; });
  if (S.fog) { // the fog: dim what your team can't see
    if (!miniFog || miniFog.width !== w || miniFog.height !== h) { miniFog = document.createElement('canvas'); miniFog.width = w; miniFog.height = h; miniFog.t = -99; }
    if (Math.abs(S.t - miniFog.t) >= 6) { miniFog.t = S.t; // redrawn ten times a second
      const q = miniFog.getContext('2d'); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, w, h); q.fillStyle = 'rgba(6,10,26,0.5)'; q.fillRect(0, 0, w, h);
      q.globalCompositeOperation = 'destination-out'; q.fillStyle = '#000'; q.beginPath();
      for (let i = 0; i < FOGSRC.length; i += 3) { q.moveTo(FOGSRC[i] * k + FOGSRC[i + 2] * k, FOGSRC[i + 1] * k); q.arc(FOGSRC[i] * k, FOGSRC[i + 1] * k, FOGSRC[i + 2] * k, 0, 6.2832); }
      q.fill(); }
    g.drawImage(miniFog, 0, 0);
  }
  const u0 = S.units, ht = S.human.team;
  for (let i = 0; i < u0.length; i++) { const u = u0[i]; if ((u.dead && !isStruct(u)) || (S.fog && hidden(S, ht, u))) continue; const x = u.x * k, y = u.y * k;
    if (isStruct(u)) { const s = (u.k === 'core' ? 9 : u.k === 'inhib' ? 5 : MAP.river ? 6 : 7) * dpr; g.fillStyle = u.dead ? '#555' : TEAMC[u.team]; g.fillRect(x - s / 2, y - s / 2, s, s); g.strokeStyle = '#fff'; g.lineWidth = dpr; g.strokeRect(x - s / 2, y - s / 2, s, s); }
    else if (u.k === 'min') { g.fillStyle = TEAMC[u.team]; g.fillRect(x - dpr, y - dpr, 2 * dpr, 2 * dpr); }
    else if (u.k === 'wild') { g.fillStyle = '#ffc83f'; g.beginPath(); g.arc(x, y, (u.boss ? 4 : 2.5) * dpr, 0, 6.2832); g.fill(); } }
  if (S.loot) for (let i = 0; i < S.loot.length; i++) { g.fillStyle = '#ffd23f'; g.fillRect(S.loot[i].x * k - 1.5 * dpr, S.loot[i].y * k - 1.5 * dpr, 3 * dpr, 3 * dpr); } // Pay Day's coins
  if (S.hill) { const h = S.hill; g.strokeStyle = h.own === 0 || h.own === 1 ? TEAMC[h.own] : h.own === 2 ? '#ffd23f' : '#ffffff'; g.lineWidth = 1.5 * dpr; g.beginPath(); g.arc(h.x * k, h.y * k, Math.max(4 * dpr, h.r * k), 0, 6.2832); g.stroke(); } // the hill
  if (S.berries) S.berries.forEach(function (b) { if (S.t >= b.at) { g.fillStyle = '#ffc83a'; g.beginPath(); g.arc(b.x * k, b.y * k, 2 * dpr, 0, 6.2832); g.fill(); } }); // ripe berries
  if (MAP.pads) MAP.pads.forEach(function (p) { if (p.team === ht) { g.strokeStyle = TEAMC[p.team]; g.lineWidth = dpr; g.beginPath(); g.arc(p.x * k, p.y * k, 2.5 * dpr, 0, 6.2832); g.stroke(); } }); // your launch pads
  S.shrines.forEach(function (h) { if (S.t < h.until) { g.strokeStyle = TEAMC[h.team]; g.globalAlpha = 0.8; g.lineWidth = dpr; g.beginPath(); g.arc(h.x * k, h.y * k, SHRINE.r * k, 0, 6.2832); g.stroke(); g.globalAlpha = 1; } }); // crab shrines
  const mr = (MAP.river ? 6.5 : 5) * dpr; // a portrait's radius: 13 px across on the Rift, 10 on Skirmish's strip
  for (let i = 0; i < S.mons.length; i++) { const u = S.mons[i]; if (u.dead) { delete lastSeen[u.id]; continue; }
    if (hidden(S, ht, u)) { const L = lastSeen[u.id]; if (S.fog && L && S.t - L.t < 300) miniMon(g, u, L.x * k, L.y * k, mr, TEAMC[u.team], 0.4); continue; } // where an enemy was last seen, for five seconds, faded
    if (u.team !== ht) { const L = lastSeen[u.id] || (lastSeen[u.id] = {}); L.x = u.x; L.y = u.y; L.t = S.t; }
    if (u !== S.human) miniMon(g, u, u.x * k, u.y * k, mr, TEAMC[u.team], 1); }
  if (!S.human.dead) miniMon(g, S.human, S.human.x * k, S.human.y * k, mr * 1.25, '#ffd23f', 1); // you: larger, gold, on top
  const sc = scorerAt(ht), sf = sc && frontOf(S, ht); if (sf) { g.strokeStyle = '#ff5a5f'; g.lineWidth = 2 * dpr; g.beginPath(); g.arc(sf.x * k, sf.y * k, (7 + 4 * ((S.t % 30) / 30)) * dpr, 0, 6.2832); g.stroke(); } // an enemy scoring at your goal (v129)
  const pg = livePing(); if (pg) { const q = ((S.t - pg.t) % 40) / 40; g.strokeStyle = PINGC[pg.k]; g.lineWidth = 2 * dpr; g.globalAlpha = 1 - q * 0.6; g.beginPath(); g.arc(pg.x * k, pg.y * k, (4 + 10 * (1 - q)) * dpr, 0, 6.2832); g.stroke(); g.globalAlpha = 1; } // your team's ping
  const hw = vw / 2 / zoom, hh = vh / 2 / zoom; g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = dpr; g.strokeRect((camX - hw) * k, (camY - hh) * k, hw * 2 * k, hh * 2 * k);
}

// ----- HUD -----
const hc = {};
// Your Pokémon's name in the panel: a smaller size until it fits, then cut with a full stop (v117: the pixel font draws
// '…' as a low bar, so 'Charmander' read 'CHARMAND_'). False while the panel is not laid out yet.
function fitName(e, t) {
  e.textContent = t; e.style.fontSize = ''; if (!e.parentNode.clientWidth) return false;
  const f0 = parseFloat(getComputedStyle(e).fontSize) || 13;
  for (let f = f0; f >= 9; f--) { if (f < f0) e.style.fontSize = f + 'px'; if (e.scrollWidth <= e.clientWidth + 0.5) return true; }
  let n = t.length; while (n > 3 && e.scrollWidth > e.clientWidth + 0.5) e.textContent = t.slice(0, --n) + '.'; return true;
}
// v117: a panel rebuilt under the keyboard keeps focus on the same control (found by its text, else by its place)
// instead of dropping it on the page, where the next Tab started over.
function focusMark(box) { const a = document.activeElement; if (!a || a === document.body || !box.contains(a)) return null; const f = Array.prototype.slice.call(box.querySelectorAll('button,input,[tabindex]')); return { i: f.indexOf(a), t: a.textContent, l: a.getAttribute('aria-label') }; }
function focusBack(box, m) { if (!m || box.contains(document.activeElement)) return; const f = Array.prototype.slice.call(box.querySelectorAll('button,input,[tabindex]')).filter(function (e) { return !e.disabled && e.getClientRects().length; });
  const e = f.find(function (x) { return x.textContent === m.t && x.getAttribute('aria-label') === m.l; }) || f[Math.max(0, Math.min(m.i, f.length - 1))]; if (e) e.focus({ preventScroll: true }); }
function setTxt(id, v) { if (hc[id] !== v) { hc[id] = v; $(id).textContent = v; } }
function buildHud() {
  for (let s = 0; s < 3; s++) { const b = $('m' + s); b.textContent = ''; b.style.removeProperty('--cd'); b.style.removeProperty('--f'); b.classList.remove('ic'); b.appendChild(el('canvas', 'mico')); b.appendChild(el('div', 'cdw')); b.appendChild(el('b')); b.appendChild(el('span')); b.appendChild(el('i', 'cdn')); b.appendChild(el('i', 'key', K(['q', 'e', 'r'][s]))); }
  $('battle').classList.remove('upgon', 'upgm');
  Object.keys(hc).forEach(function (k) { delete hc[k]; }); $('upg').classList.add('hid'); $('feed').textContent = ''; BANQ.clear(); TOASTQ.clear(); $('buffs').textContent = ''; $('boss').classList.add('hid');
}
// A move button: its name and kind, a sweep that winds back as the cooldown runs out (or, on the ultimate, a gold ring that
// fills as it charges), and the level it unlocks at while locked.
// A move's name steps down a pixel at a time until it fits its button in two lines, measured, not guessed from its
// length (v117: a third of the names were clipped, "FLAMETHI"). False while the button is not laid out yet.
function fitLabel(n, one) {
  n.style.fontSize = ''; n.classList.remove('brk'); if (one) return true; if (!n.clientWidth) return false;
  const f0 = parseFloat(getComputedStyle(n).fontSize) || 10;
  for (let f = f0; f >= 6; f--) { if (f < f0) n.style.fontSize = f + 'px'; if (n.scrollWidth <= n.clientWidth + 1 && n.scrollHeight <= Math.ceil(f * 2.2) + 1) return true; }
  n.classList.add('brk'); return true; // still too long at 6 px: break inside the word rather than cut it
}
function moveBtn(s) {
  const H = S.human, b = $('m' + s), mv = s === 2 ? H.ultMv : H.mv[s], locked = s === 2 ? !H.ultOn : !mv, k = 'mb' + s;
  const key = (mv ? mv.n + mv.plus : '') + locked + vw + 'x' + vh; // a resize measures the name again
  if (hc[k] !== key) { hc[k] = key; const n = b.querySelector('b'); n.textContent = locked ? (s === 2 ? 'Ult' : 'Move 2') : mv.n + (mv.plus ? '+' : ''); n.classList.toggle('long', !locked && mv.n.length > 9); n.classList.toggle('one', locked); b.querySelector('span').textContent = locked ? 'Lv ' + (s === 2 ? 9 : 2) : mv.n.toLowerCase().indexOf(KLABEL[mv.k].toLowerCase()) >= 0 ? '' : KLABEL[mv.k]; /* no 'Shot' under Charge Shot (v115) */ b.querySelector('span').classList.toggle('long', !locked && KLABEL[mv.k].length > 6); b.style.setProperty('--c', locked ? '#59627e' : s === 2 ? '#ffd23f' : TCOL[mv.t]); b.classList.toggle('lock', locked); b.setAttribute('aria-label', locked ? (s === 2 ? 'Ultimate, unlocks at level 9' : 'Move 2, unlocks at level 2') : mv.n); moveBtnIco(b, locked ? null : mv, s === 1 ? H.mv[0] : null); if (!fitLabel(n, locked)) hc[k] = ''; }
  if (locked) return;
  if (s === 2) { const f = Math.floor(H.ult); if (hc.uf !== f) { hc.uf = f; b.style.setProperty('--f', (f / 100).toFixed(2)); b.classList.toggle('full', f >= 100); if (f >= 100) { b.classList.remove('rdy'); void b.offsetWidth; b.classList.add('rdy'); } } return; }
  const cd = H.cds[s], full = Math.round(mv.q.cd * (mv.plus ? 0.85 : 1)), fr = cd > 0 ? cd / full : 0, sec = cd > 0 ? Math.ceil(cd / 60) : 0, ck = 'cd' + s, q = Math.round(fr * 120);
  if (hc[ck] !== q) { hc[ck] = q; b.style.setProperty('--cd', (q / 120).toFixed(3)); }
  /* v117: the seconds text and data-cd change once a second, not on every sweep step */
  if (hc[ck + 's'] !== sec) { const was = hc[ck + 's'] > 0; hc[ck + 's'] = sec; b.querySelector('.cdn').textContent = sec ? sec : ''; b.dataset.cd = sec ? '1' : '0'; if (was && !sec) { b.classList.remove('rdy'); void b.offsetWidth; b.classList.add('rdy'); } }
}
// v126: the button's picture is the move's own effect (js/icons.js), the second move's another part of its look when the
// first already shows the same. Until the picture is in, and for a move with none, the button is its name and kind.
function moveBtnIco(b, mv, first) {
  const c = b.querySelector('.mico'); if (typeof icoDraw !== 'function') return; b.classList.remove('ic'); c.ico = '';
  if (mv) icoDraw(c, mv, first ? icoOf(first) : null, function () { b.classList.add('ic'); fitLabel(b.querySelector('b'), false); }); // the name is measured in its place under the picture
}
// The attack button wears the Pokémon's own basic attack, and glows when the next one is its boosted third.
function basicBtn(H) {
  const b = $('basic'), k = H.ty[0] + (H.range > 100 ? 'f' : 'n'), up = H.basicN % 3 === 2; if (hc.bsx !== up) { hc.bsx = up; b.classList.toggle('bst', up); }
  if (hc.bas === k || typeof icoBasic !== 'function') return; hc.bas = k; b.classList.remove('ic'); const c = b.querySelector('.mico'), m = icoBasic(H.ty[0], H.range > 100); b.style.setProperty('--c', TCOL[H.ty[0]]); c.ico = ''; if (m) icoDraw(c, m, null, function () { b.classList.add('ic'); });
}
// One minute left: who wins if it ends now, and on what.
function modeOverTxt(win) {
  const w = S.over.why, a = S.score[S.human.team], b = S.score[1 - S.human.team];
  if (S.mode === 'survival') return w === 'waves' ? 'You beat all ' + MODES.survival.waves + ' waves!' : w === 'time' ? 'Time ran out on wave ' + S.hw + '. Waves beaten: ' + S.score[0] + '.' : 'The horde destroyed your core on wave ' + S.hw + '. Waves beaten: ' + S.score[0] + '.';
  if (S.mode === 'duel') return (w === 'kos' ? (win ? 'You won the duel ' : 'You lost the duel ') : 'Time up. KOs ') + a + '–' + b + '.';
  if (w === 'hill') return (win ? 'Your team held the hill to ' : 'The red team held the hill to ') + MODES.hill.win + ' points (' + a + '–' + b + ').';
  if (w === 'core') return win ? 'You destroyed the red core.' : 'Your core was destroyed.';
  return 'Time up. Hill points: blue ' + S.score[0] + ', red ' + S.score[1] + '.';
}
function finalTxt() {
  const H = S.human;
  if (!MAP.river) { const a = S.score[H.team], b = S.score[1 - H.team], u = S.mode === 'duel' ? 'KOs' : 'points'; return 'One minute left: ' + (a === b ? 'level on ' + u + ', ' + a + ' each' : (a > b ? 'you lead ' : 'red leads ') + Math.max(a, b) + '–' + Math.min(a, b)); }
  const r = riftTieBreak(S), v = r.by === 'structures' ? S.fell : r.by === 'KOs' ? S.kills : null;
  return 'One minute left: ' + (r.win < 0 ? 'level on everything' : (r.win === H.team ? 'you lead' : 'red leads') + ' on ' + r.by + (v ? ' ' + Math.max(v[0], v[1]) + '–' + Math.min(v[0], v[1]) : ''));
}
// Tips while you play, at the moment they help. Each is shown at most three times ever (the save counts them), one at
// a time and at least 25 s apart, never in the first 5 s of a match.
let hintAt = 0, hintChk = 0, beatAt = 0;
// Sound cues for what you should notice: the Ultimate ready, a tower that starts shooting you, and a heartbeat below 25% HP.
function cues(H) {
  if (paused || S.over) return;
  const ready = !!(H.ultOn && H.ult >= 100 && !H.dead); if (hc.ultR !== ready) { if (ready && hc.ultR !== undefined) sfx('ready'); hc.ultR = ready; }
  let lock = 0; if (!H.dead) for (let i = 0; i < S.structs.length; i++) { const s = S.structs[i]; if (!s.dead && s.team !== H.team && s.tgt === H.id) lock = s.id; } if (hc.lock !== lock) { if (lock) sfx('lock'); hc.lock = lock; }
  if (!H.dead && H.hp < H.mhp * 0.25 && S.t >= beatAt) { sfx('beat'); beatAt = S.t + 54; }
}
function hint(k, s) { const c = st.hints || (st.hints = {}), n = c[k] | 0; if (n >= 3) return false; c[k] = n + 1; hintAt = S.t + 25 * 60; toast('Tip: ' + s, 280); save(); return true; }
function hints(H) {
  if (paused || S.over || S.t < hintChk || S.t < 5 * 60 || S.t < hintAt) return; hintChk = S.t + 30;
  const foe = S.mons.some(function (m) { return m.team !== H.team && !m.dead && !hidden(S, H.team, m) && Math.hypot(m.x - H.x, m.y - H.y) < 560; });
  if (!H.dead && H.hp < H.mhp * 0.3 && !inBase(H, H.team) && !foe && hint('recall', 'low on HP? ' + (kbTips() ? 'Press ' + K('b') : 'Tap the house button') + ' and stand still for 3 s to go back to base, where you heal fast.')) return;
  if (!H.dead && !(H.biCd > 0) && H.hp < H.mhp * 0.5 && S.t - H.lastHurt < 60 && hint('item', 'your battle item, ' + BITEMS[H.bi].n + ', is ready: ' + BITEMS[H.bi].d.charAt(0).toLowerCase() + BITEMS[H.bi].d.slice(1) + '. ' + (kbTips() ? 'Press ' + K('t') + '.' : 'Tap its button by the recall button.'))) return;
  if (!H.dead && S.structs.some(function (s) { return !s.dead && s.team !== H.team && s.tgt === H.id; }) && hint('tower', 'the enemy tower is shooting you. Let your minions walk in first: towers hit minions before Pokémon.')) return;
  if (H.ultOn && H.ult >= 100 && hint('ult', 'your Ultimate is ready. It is your strongest move: save it for a fight with enemy Pokémon.')) return;
  const cheap = ITEMS.some(function (it) { const c = itemCost(H, it.k); return c && c <= H.coin; });
  if (cheap && canShop(H, S) && !st.abuy && hint('shop', 'you have ₽' + H.coin + ' to spend. Open the shop (the bag) to buy a held item; you can only shop at base, while knocked out, or in a duel\'s countdown.')) return;
  if (!kbTips() && !H.dead && S.t > 20 * 60 && hint('aim', 'drag from a move button to aim it; a quick tap fires at the nearest enemy.')) return;
  if (MAP.river && H.role === 'jungle' && hint('smite', 'as the jungler, Smite ' + (kbTips() ? '(' + K('v') + ') ' : '') + 'finishes off a wild Pokémon for coins and grows your companion. Leave the lane minions to your laners.')) return;
}
function updateHud() {
  const H = S.human;
  setTxt('sb', String(S.score[0])); setTxt('sr', String(S.mode === 'survival' ? S.hleft : S.score[1]));
  if (S.mode === 'survival') { setTxt('clock', (vw < 500 ? 'W' : 'Wave ') + S.hw + '/' + MODES.survival.waves); /* 'Wave' ran into the panel on a phone (v117) */ hints(H); cues(H); }
  const left = S.mode === 'survival' ? 0 : Math.max(0, Math.ceil((S.end - S.t) / 60)); if (S.mode !== 'survival') setTxt('clock', Math.floor(left / 60) + ':' + ('0' + left % 60).slice(-2));
  const vo = voteOpen(); if (hc.vote !== vo) { hc.vote = vo; $('vote').classList.toggle('hid', !vo); if (vo) { sfx('tick'); say('Your team is far behind. Surrender? Press Y to surrender or N to keep playing'); } }
  const fin = left <= 60 && left > 0 && !S.over; if (hc.fin !== fin) { hc.fin = fin; $('clock').classList.toggle('fin', fin); if (fin) banner(finalTxt(), '#ffd23f'); }
  if (fin && left <= 10 && left !== cdLast) { cdLast = left; crest(String(left), left <= 3 ? '#ff8a8a' : '#ffd23f', 52, 1, 0, 30, 0.2); sfx(left <= 3 ? 'tickhi' : 'tick'); }
  if (hc.str !== S.stretch) { hc.str = S.stretch; $('stretch').textContent = MAP.river ? 'PUSH' : '×2'; $('stretch').classList.toggle('hid', !S.stretch); }
  hints(H); cues(H);
  setTxt('men', H.M.name); setTxt('mel', 'Lv ' + H.lvl); const nk = H.M.name + '|' + H.lvl + '|' + vw + 'x' + vh; if (hc.menFit !== nk) { hc.menFit = nk; if (!fitName($('men'), H.M.name)) hc.menFit = ''; } setTxt('mee', MAP.river || S.mode ? '' : '◆ ' + H.energy + (H.energy >= EN_MAX ? ' full' : '')); setTxt('mek', H.kos + ' / ' + H.deaths + ' / ' + H.assists);
  const hpw = Math.round(clamp(H.hp / H.mhp, 0, 1) * 100); if (hc.hp !== hpw) { hc.hp = hpw; const m = $('meh'); m.style.width = hpw + '%'; m.parentNode.setAttribute('aria-valuenow', hpw);
    // --hp-c and --hp-s drive the fill colour and its shade row (see css/style.css); keeps the DOM bar and the canvas bars
    // in js/main.js drawBars on the same three-stop ladder (green above half, yellow below, red below a fifth).
    if (hpw <= 20) { m.style.setProperty('--hp-c', 'var(--hp-red)'); m.style.setProperty('--hp-s', 'var(--hp-red-shade)'); }
    else if (hpw <= 50) { m.style.setProperty('--hp-c', 'var(--hp-yellow)'); m.style.setProperty('--hp-s', 'var(--hp-yellow-shade)'); }
    else { m.style.setProperty('--hp-c', 'var(--hp-green)'); m.style.setProperty('--hp-s', 'var(--hp-green-shade)'); }
  }
  // Low-HP vignette: red edge pulse on the match container when the human is critically hurt (css/style.css #battle.lowhp).
  const low = !H.dead && hpw > 0 && hpw <= 22; if (hc.low !== low) { hc.low = low; $('battle').classList.toggle('lowhp', low); }
  const xw = H.lvl >= MAXLV ? 100 : Math.round((H.xp - XP_AT[H.lvl]) / (XP_AT[H.lvl + 1] - XP_AT[H.lvl]) * 100); if (hc.xp !== xw) { hc.xp = xw; $('mex').style.width = xw + '%'; $('mex').parentNode.setAttribute('aria-valuenow', xw); }
  drawBuffs(H); drawPips(); drawBoss();
  goalPtr(H); goalWarn(H);
  { const sh = canShop(H, S), can = sh && ITEMS.some(function (it) { const c = itemCost(H, it.k); return c && H.coin >= c; }); setTxt('coin', '₽' + H.coin);
    // v121: Buy for me (on unless switched off, in the shop or Settings) buys the next of your plan the moment you can shop
    // and have the coins, as a CPU does at its base; and away from the shop, the button shows a coin when you could buy it
    const nx = S.t % 15 === 0 || sh ? shopNext(H, shopPlan(H)) : hc.nx, aff = !!nx && H.coin >= itemCost(H, nx); hc.nx = nx;
    // (a second after you can shop, so that one who opens the shop at once, as in a duel's countdown, chooses for themselves)
    if (sh !== hc.shOn) { hc.shOn = sh; hc.shT = S.t; }
    if (st.abuy && sh && aff && !S.over && S.t - hc.shT >= 60 && S.t >= (hc.abuyT || 0) && $('shop').classList.contains('hid')) { held.buy = nx; shopAuto = nx; hc.abuyT = S.t + 30; }
    if (hc.abL && S.t >= hc.abT) { const tip = !st.abuyTip; toast('Bought for you: ' + hc.abL.map(function (x) { return x.t; }).join(', ') + (tip ? '. Buy for me is on: ' + (document.body.classList.contains('touch') ? 'tap' : 'click') + ' ₽ for the shop and its switch' : ''), tip ? 260 : 150); hc.abL = null; if (tip) { st.abuyTip = true; save(); } }
    if (hc.aff !== (aff && !sh)) { hc.aff = aff && !sh; $('shopb').classList.toggle('aff', hc.aff); }
    if (hc.can !== can) { hc.can = can; $('shopb').classList.toggle('can', can); if (can && !hc.shopHint && !(st.abuy && aff) && $('shop').classList.contains('hid')) { hc.shopHint = 1; toast(document.body.classList.contains('touch') ? 'Tap ₽ to open the shop' : 'Click ₽ or press I to open the shop'); } } /* once a match, the first time something can be bought */ if (!$('shop').classList.contains('hid')) drawShop(); }
  if (H.energy > 0 && !st.tipEn) { st.tipEn = true; save(); toast("Bring ◆ to the enemy tower's ring to score", 260); } // once, the first time you carry energy
  // the Poké Ball and tower buttons dim when there is nothing for them to hit
  const farm = !H.dead && S.units.some(function (w) { return !w.dead && w.team !== H.team && (w.k === 'min' || w.k === 'wild') && dist(H, w) - w.r < H.range + 160; }), tf = hittable(S, H)[0], tow = !H.dead && !!tf && dist(H, tf) - tf.r < H.range + 260;
  { const cd = H.biCd > 0 ? Math.ceil(H.biCd / 60) : 0; if (hc.bi !== cd) { if (!cd && hc.bi) { const b = $('itb'); b.classList.remove('back'); void b.offsetWidth; b.classList.add('back'); } hc.bi = cd; $('itb').classList.toggle('cool', cd > 0); $('itb').querySelector('.cdn').textContent = cd ? String(cd) : ''; } }
  if (H.pet) { const cd = H.smiteCd > 0 ? Math.ceil(H.smiteCd / 60) : 0, fin = !cd && !H.dead && cpuSmite(S, H) ? 1 : 0, k = cd + ':' + fin; // Smite: seconds left, and a glow when it would finish a boss, a buff, a crab or a big one
    if (hc.sm !== k) { hc.sm = k; const b = $('smb'); b.classList.toggle('cool', cd > 0); b.classList.toggle('fin', !!fin); b.querySelector('.cdn').textContent = cd ? String(cd) : ''; } }
  if (hc.lh !== farm) { hc.lh = farm; $('lh').classList.toggle('off', !farm); } if (hc.tw !== tow) { hc.tw = tow; $('tw').classList.toggle('off', !tow); }
  for (let s = 0; s < 3; s++) moveBtn(s); basicBtn(S.human);
  const rf = H.recall ? Math.round(H.recall.t / 180 * 100) : 0; if (hc.rf !== rf) { hc.rf = rf; $('rec').style.setProperty('--rf', (rf / 100).toFixed(2)); $('rec').classList.toggle('going', rf > 0); }
  // the upgrade picker
  const ps = H.pend.length && !H.dead && !(held.pickQ && held.pickQ.length) ? H.pend[0] : -1;
  if (hc.pend !== ps) { hc.pend = ps; const u = $('upg'); u.textContent = ''; u.classList.toggle('hid', ps < 0);
    $('battle').classList.toggle('upgon', ps >= 0); if (ps < 0) $('battle').classList.remove('upgm');
    if (ps >= 0) upgPanel(u, H, ps); }
  // knocked out: the world goes grey and a recap says what did it
  const dd = H.dead && !S.over;
  if (dd !== wasDead) { wasDead = dd; $('dead').classList.toggle('hid', !dd); $('battle').classList.toggle('ko', dd); if (dd) { drawRecap(H); say('You were knocked out. Back in ' + Math.ceil(H.respawn / 60) + ' seconds'); } }
  if (dd) setTxt('deadt', 'Back in ' + Math.ceil(H.respawn / 60) + ' s');
  if (S.t % 15 === 0) { drawFeed(); if (!$('board').classList.contains('hid')) drawBoard(); }
}
// The upgrade picker (v122): up to three moves to learn (J, K, L), or keep the one you have (H), which gets its + at once.
// A move kept at level 5 or 7 is offered again at 11 or 13, the new moves then coming with their +. It waits for you, as
// LoL holds a skill point: the move you have works meanwhile.
// On a phone it is small and goes in the clear space under your Pokémon (v131): until then it covered the middle of the
// screen, your Pokémon and the fight with it, until you answered. The space is found from where the stick and the buttons
// are, so it follows the left-handed layout, bigger buttons and the phone being turned.
const UPG_KEYS = ['J', 'K', 'L'];
// The place itself: left, right and bottom of the largest clear space under your feet. O: what to keep clear of (left, top, right, bottom); sl, sr: the notch.
function upgSpot(O, W, Hh, sl, sr) {
  const top = Hh / 2 + 24, Ls = [8 + sl], Rs = [W - 8 - sr], Bs = [Hh - 8]; O.forEach(function (o) { Ls.push(o[2]); Rs.push(o[0]); Bs.push(o[1]); });
  let best = null, bs = -1; Bs.forEach(function (b) { if (b < top + 40 || b > Hh - 8) return; Ls.forEach(function (l) { if (l < 8 + sl) return; Rs.forEach(function (r) { const w = Math.min(r - l, 400), h = Math.min(b - top, 124); if (w < 150 || r > W - 8 - sr || O.some(function (o) { return o[0] < r && o[2] > l && o[1] < b && o[3] > top; })) return;
    const v = Math.min(w, 230) * h * 10 + w; if (v > bs) { bs = v; best = [l, r, b]; } }); }); }); // tall enough first, then wide
  return best || [8 + sl, W - 8 - sr, Hh - 8];
}
function upgPlace() {
  const u = $('upg'), bt = $('battle'), B = bt.getBoundingClientRect(), W = B.width, Hh = B.height, on = !u.classList.contains('hid') && Math.min(W, Hh) <= 520;
  bt.classList.toggle('upgm', on); u.style.cssText = ''; if (!on) { bt.style.setProperty('--upgh', u.offsetHeight + 'px'); return; }
  const O = []; ['basic', 'm0', 'm1', 'm2', 'smb', 'itb', 'rec', 'lh', 'tw', 'pz', 'shopb', 'stick'].forEach(function (id) { const e = $(id), r = e && e.getBoundingClientRect(); if (r && r.width) O.push([r.left - B.left - 7, r.top - B.top - 7, r.right - B.left + 7, r.bottom - B.top + 7]); });
  const cs = getComputedStyle(u), best = upgSpot(O, W, Hh, parseFloat(cs.getPropertyValue('--sal')) || 0, parseFloat(cs.getPropertyValue('--sar')) || 0);
  const w = Math.min(400, best[1] - best[0]), x = Math.max(best[0], Math.min(best[1] - w, W / 2 - w / 2)); u.classList.toggle('thin', w < 300); u.style.cssText = 'left:' + Math.round(x) + 'px;right:auto;width:' + Math.round(w) + 'px;bottom:' + Math.round(Hh - best[2]) + 'px'; bt.style.setProperty('--upgh', u.offsetHeight + 'px');
}
// The same facts in a few words, the ones that decide first.
function moveShort(mv) { const q = mv.q || {}, p = []; if (SUP_TXT[mv.k]) p.push(SUP_TXT[mv.k]); else if (mv.p > 0) p.push('Power ' + Math.round(mv.p)); if (!mv.ult && q.cd) p.push(+(q.cd / 60).toFixed(1) + 's'); p.push(TY[mv.t] + ' ' + KLABEL[mv.k]); return shEl(p[0], ' · ' + p.slice(1).join(' · ')); }
function shEl(a, more) { const s = el('span', 'sh', a); if (more) s.appendChild(el('i', '', more)); return s; } // more: left out where the buttons are narrow
function upgIco(b, m) { const c = typeof icoEl === 'function' && icoEl(m); if (c) { b.classList.add('wi'); b.appendChild(c); } }
function upgPanel(u, H, ps) {
  const t0 = performance.now(), cur = H.mv[ps], again = !!(H.kept && H.kept[ps] === 1), lv = again ? (ps ? 13 : 11) : (ps ? 7 : 5), plus = !!(cur && cur.plus);
  u.appendChild(el('b', '', 'Level ' + lv + ': ' + (again ? 'learn a new move ' + (ps + 1) + ' after all?' : 'a new move ' + (ps + 1) + '?')));
  const pick = function (b, o) { b.type = 'button'; b.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); });
    b.addEventListener('click', function () { if (performance.now() - t0 > 400) held.pick = [ps, o]; }); u.appendChild(b); }; // on release, and not a tap already on its way when the panel appeared
  H.kit.opts[ps].forEach(function (i, o) { const m = MOVES[i], b = el('button'), nb = el('b', '', m.n + (plus ? '+' : '')); b.style.setProperty('--c', TCOL[m.t]); upgIco(b, m); nb.appendChild(el('i', 'kh', padOn ? '←↑→'.charAt(o) : UPG_KEYS[o])); b.setAttribute('aria-keyshortcuts', UPG_KEYS[o]); b.appendChild(nb); b.appendChild(el('span', 'fl', moveInfo(m))); b.appendChild(moveShort(m)); b.setAttribute('aria-label', m.n + (plus ? '+' : '') + ': ' + moveInfo(m)); pick(b, o); });
  if (cur) { const b = el('button', 'keep'), nb = el('b', '', 'Keep ' + cur.n + '+'); b.style.setProperty('--c', TCOL[cur.t]); upgIco(b, cur); nb.appendChild(el('i', 'kh', padOn ? '↓' : 'H')); b.setAttribute('aria-keyshortcuts', 'H'); b.appendChild(nb);
    const kt = cur.plus ? 'it has its + already' : 'its + now: more power, shorter cooldown'; b.appendChild(el('span', 'fl', kt)); b.appendChild(cur.plus ? shEl('Has its +') : shEl('Stronger', ', shorter cooldown')); b.setAttribute('aria-label', 'Keep ' + cur.n + ': ' + kt); pick(b, -1); }
  upgPlace();
  say('Level ' + lv + ': a new move ' + (ps + 1) + '? ' + H.kit.opts[ps].map(function (i, o) { return UPG_KEYS[o] + ': ' + MOVES[i].n; }).join('. ') + (cur ? '. H: keep ' + cur.n : ''));
}
// The shop: what you hold, with a sell button each, and every item with what its next tier gives and costs.
function showShop(on) { if (!on) shopTab = 'you'; if (!S || S.over) on = false; $('shop').classList.toggle('hid', !on); if (on) { hc.shop = ''; shopWas = -1; drawShop(); } else { shopArm = -1; blurIn('shop'); } }
// An item's effect at a level; with a second level, the numbers change in place ("+10% → +17% chance of ...").
// With sh, in the shop's fewer words (it.ds, v121) where an item has them.
function itemTxt(it, l, l2, sh) {
  const num = function (k) { const v = it.t[k - 1]; if (it.u) return v + ' ' + it.u; return '+' + (v < 0.01 ? (v * 100).toFixed(1) : Math.round(v * 100)) + '%'; };
  const n = l2 ? num(l) + ' → ' + num(l2) : num(l), d = sh && it.ds || it.d;
  return it.u || !/^[a-z]/.test(d) ? d + ' ' + n : n + ' ' + d;
}
// ----- held items for your Pokémon (since v53) -----
// What a stat item's tier gives your Pokémon now, in its own numbers (v56): "+11 Sp. Atk".
const ITEM_STAT = { band: ['atk', 'Attack'], glasses: ['spa', 'Sp. Atk'], helmet: ['def', 'Defense'], vest: ['sdf', 'Sp. Def'], weight: ['mhp', 'max HP'] };
function itemNow(H, it, l) { const q = ITEM_STAT[it.k]; if (!q) return ''; const base = H[q[0]] / (1 + itemB(H, it.k)); return '+' + Math.round(base * it.t[l - 1]); }
function itemNowTxt(H, it, l) { const q = ITEM_STAT[it.k]; if (!q) return ''; return (l >= 3 ? itemNow(H, it, 3) : l ? itemNow(H, it, l) + ' → ' + itemNow(H, it, l + 1) : itemNow(H, it, 1)) + ' ' + q[1] + ' for ' + H.M.name; }
// Held items' pictures (v121): PokéAPI's 30×30 item sprites, fetched once through the asset cache as the cries are (the 21
// come to about 6 kB) and shown at a whole number of screen pixels per sprite pixel (--icz). Covert Cloak is there only as a
// 160 px render, so it is cut down to 28 px with a hard edge and a dark outline like the rest. Until a picture comes (or
// offline, before one ever has) the item shows its two-letter code on its colour.
const ITEM_ICO_BASE = srcParam('items', 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/'), itemIco = {}, itemIm = {};
function itemIcoLoad(k) {
  if (itemIco[k] !== undefined || !IBY[k]) return; itemIco[k] = null;
  const img = function (u) { return new Promise(function (ok, no) { const im = new Image(); im.onload = function () { ok(im); }; im.onerror = no; im.src = u; }); };
  getAsset(ITEM_ICO_BASE + IBY[k].n.toLowerCase().replace(/ /g, '-') + '.png').then(function (r) { return r.blob(); }).then(function (b) { return img(URL.createObjectURL(b)); })
    .then(function (im) { return im.naturalWidth > 32 ? img(itemPix(im)) : im; })
    .then(function (im) { itemIm[k] = im; itemIco[k] = im.src; document.querySelectorAll('.ico[data-ik="' + k + '"]').forEach(function (s) { s.firstChild.src = im.src; s.classList.add('ok'); }); },
      function () { setTimeout(function () { delete itemIco[k]; }, 20000); }); // tried again on a later shop visit
}
// A large render cut to a 30 px sprite: drawn small in two halvings, its edge made hard, and a dark line round it.
function itemPix(im) {
  const W = 30, s = 28 / Math.max(im.naturalWidth, im.naturalHeight), a = document.createElement('canvas'), b = document.createElement('canvas');
  a.width = Math.round(im.naturalWidth * s * 2); a.height = Math.round(im.naturalHeight * s * 2); const ga = a.getContext('2d'); ga.imageSmoothingQuality = 'high'; ga.drawImage(im, 0, 0, a.width, a.height);
  b.width = b.height = W; const gb = b.getContext('2d', { willReadFrequently: true }); gb.imageSmoothingQuality = 'high'; gb.drawImage(a, Math.round((W - a.width / 2) / 2), Math.round((W - a.height / 2) / 2), a.width / 2, a.height / 2);
  const d = gb.getImageData(0, 0, W, W), p = d.data, on = new Uint8Array(W * W);
  for (let i = 0; i < W * W; i++) on[i] = p[i * 4 + 3] >= 110 ? 1 : 0;
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const i = y * W + x, o = i * 4;
    if (on[i]) { p[o + 3] = 255; continue; }
    const edge = (x > 0 && on[i - 1]) || (x < W - 1 && on[i + 1]) || (y > 0 && on[i - W]) || (y < W - 1 && on[i + W]);
    if (edge) { p[o] = 20; p[o + 1] = 22; p[o + 2] = 34; p[o + 3] = 255; } else p[o + 3] = 0; }
  gb.putImageData(d, 0, 0); return b.toDataURL();
}
// An item's picture in a sunken square of its colour, for the shop and a Pokémon's page.
function itemIcon(k, cls) {
  const it = IBY[k], s = el('span', 'ico' + (cls ? ' ' + cls : '') + (itemIco[k] ? ' ok' : '')), im = document.createElement('img');
  s.dataset.ik = k; s.style.setProperty('--c', it.c); im.alt = ''; im.draggable = false; if (itemIco[k]) im.src = itemIco[k];
  s.appendChild(im); s.appendChild(el('span', 'fb', it.a)); itemIcoLoad(k); return s;
}
// The pictures' size: 30 sprite pixels at a whole number of screen pixels each, about 30 px on any screen.
function itemIcoSize() { const d = window.devicePixelRatio || 1; document.documentElement.style.setProperty('--icz', (30 * Math.max(1, Math.round(d)) / d).toFixed(3) + 'px'); }
itemIcoSize(); addEventListener('resize', itemIcoSize);
// An item in a few words, for the held slots and plans ("+14% Sp. Atk", "heal cut 2.5 s").
function itemShort(it, l) { const v = it.t[l - 1]; return it.u ? it.s + ' ' + v + ' ' + it.u : itemPct(v) + ' ' + it.s; }
function itemPct(v) { return '+' + (v < 0.01 ? (v * 100).toFixed(1) : Math.round(v * 100)) + '%'; }
// From tier 1 to tier 3 in a few words, for a plan's chips: ['+10% → +25%', 'crit chance'].
function itemRange(it) { return it.u ? [it.t[0] + ' → ' + it.t[2] + ' ' + it.u, it.s] : [itemPct(it.t[0]) + ' → ' + itemPct(it.t[2]), it.s]; }
// What a CPU of the class would buy (game.js cpuBuild, which swaps out an item that can do nothing for the line), for a
// line before any match.
function suggestedBuild(path, cls, kit) { const f = BYDEX[path[path.length - 1][0]]; return cpuBuild({ cls: cls, atk: f.st[1], spa: f.st[3], path: path, kit: kit }, null); }
// Your plan for a line: the items picked on its page (up to three, in order), or else the suggested ones.
// In a match (H, v121) the suggested build is the one a Normal CPU of your class takes against this other team (sw: what
// each answer took the place of; until v121 it was the build for no team at all, so a Defender on the Rift was told Rocky
// Helmet where CPU Defenders take Assault Vest), and your own plan leaves out what is of no use to you now (Eviolite once
// fully evolved, a Lucky Egg at the top level). A plan left with nothing gives way to the suggested build.
function planOf(base, path, kit, cls, H) {
  const ln = lineOf(st.tr, base), b = Array.isArray(ln.build) ? ln.build.filter(function (k, i, a) { return IBY[k] && a.indexOf(k) === i && !itemNoUse(path, kit, k, H); }).slice(0, ITEM_SLOTS) : [];
  if (b.length) return { own: true, ks: b, sw: {} };
  const sw = {}; return { own: false, ks: H && S ? cpuBuild(H, S, 1, sw) : suggestedBuild(path, cls, kit), sw: sw };
}
// The player's plan in a match, worked out again at most once a second or when what they hold, their form or their moves
// change (the HUD asks for it every frame, for Buy for me and the shop button).
let planC = null;
function shopPlan(H) {
  const k = [Math.floor(S.t / 60), H.items.map(function (x) { return x.k + x.l; }).join(), H.pi, H.up.join(), H.lvl >= MAXLV].join('|');
  if (!planC || planC.k !== k || planC.S !== S) planC = { k: k, S: S, P: planOf(H.path[0][0], H.path, H.kit, H.cls, H) };
  return planC.P;
}
// The next of your plan to buy (v56): the first you don't hold, else the lowest you can still raise. v121: never one of no
// use to you now (a plan's Eviolite was on Buy next once fully evolved, and bought).
function shopNext(H, P) {
  const nu = function (k) { return !!itemNoUse(H.path, H.kit, k, H); }, lv = function (k) { const o = H.items.filter(function (h) { return h.k === k; })[0]; return o ? o.l : 0; };
  const n = P.ks.filter(function (k) { return !lv(k) && !nu(k) && itemCost(H, k); })[0];
  return n || P.ks.filter(function (k) { return lv(k) && lv(k) < 3 && !nu(k); }).sort(function (a, c) { return lv(a) - lv(c); })[0] || '';
}
// Against this match's other team, each with why: a defense against the kind of damage most of them deal, the Poison Barb
// against healing, Covert Cloak against statuses, Expert Belt when your type hits most of them hard.
function counterItems(H) {
  const foes = S.mons.filter(function (m) { return m.team !== H.team; }), n = foes.length, out = [];
  if (!n) return out;
  const F = foeRead(S, H.team, false), weak = foes.filter(function (m) { return typeMul(H.ty[0], m.ty) > 1.05; }).length;
  // v121: the damage items only for the classes that deal it, as CPUs take them (Razor Claw and Expert Belt for Attackers,
  // Speedsters and All-Rounders; Poison Barb for Attackers and Speedsters); Defenders and Supporters were offered all three
  const dd = H.cls === 'Attacker' || H.cls === 'Speedster' || H.cls === 'All-Rounder', bb = H.cls === 'Attacker' || H.cls === 'Speedster';
  const of = function (k, what) { return n === 1 ? 'their Pokémon ' + what.replace(/^(hit|heal|use)/, '$1s') : k + ' of ' + n + ' ' + what; }, half = Math.max(1, Math.ceil(n / 2));
  if (F.ph >= half && F.ph > F.sp) out.push(['helmet', of(F.ph, 'hit mostly with Attack')]);
  if (F.sp >= half && F.sp > F.ph) out.push(['vest', of(F.sp, 'hit mostly with Sp. Atk')]);
  if (dd && F.tank * 2 >= n) out.push(['razor', n === 1 ? 'their Pokémon is a Defender or holds a defense item' : F.tank + ' of ' + n + ' are Defenders or hold a defense item']);
  if (bb && F.heal) out.push(['barb', of(F.heal, 'heal')]);
  if (F.sts >= half) out.push(['cloak', of(F.sts, 'use moves that cause statuses')]);
  if (dd && weak >= half) out.push(['belt', 'your ' + TY[H.ty[0]] + ' attacks hit ' + (n === 1 ? 'it' : weak + ' of ' + n) + ' super effectively']);
  return out;
}
// The shop's tabs: what suits your Pokémon (your plan, counters to this team and more that fit its class), then by kind.
const SHOP_TABS = [['you', 'For you'], ['atk', 'Attack'], ['def', 'Defense'], ['other', 'Other']];
let shopTab = 'you';
// The shop is built again only when what you hold or where you stand changes. As coins come in, its rows are only
// enabled in place, so a tap is never lost to a rebuild. Selling takes two taps: the first asks, the second sells.
let shopArm = -1, shopRows = [], shopCoin = null, shopGot = null, shopWas = -1, shopAuto = ''; // shopAuto: what Buy for me just asked for // shopGot: the item just bought, which flashes; shopWas: the coins last shown (v121)
// An item's tier as three small squares (v121; the ●○ marks were in a font without them), with words for screen readers.
// nx marks the tier the next purchase brings.
function tierPips(l, nx) { const s = el('span', 'tier'); for (let i = 0; i < 3; i++) s.appendChild(el('i', i < l ? 'on' : nx && i === l ? 'nx' : '')); s.appendChild(el('span', 'sr', ', tier ' + (nx ? l + 1 : l) + ' of 3')); return s; }
function drawShop() {
  const H = S.human, sh = canShop(H, S), key = [sh, H.items.map(function (x) { return x.k + x.l; }).join(), shopArm, shopTab, H.lvl >= MAXLV, H.pi].join('|');
  if (hc.shop !== key) { hc.shop = key; hc.shopc = -1;
    const b = $('shop'), old = b.querySelector('.list'), top = old ? old.scrollTop : 0, fm = focusMark(b), got = shopGot && performance.now() - shopGot.t < 700 ? shopGot.k : ''; b.textContent = ''; // keeping the list where it was scrolled
    const hd = el('div', 'hd'); hd.appendChild(el('b', '', 'Held items')); shopCoin = el('span', '', ''); hd.appendChild(shopCoin);
    const ab = el('button', 'abuy', 'Buy for me'); ab.type = 'button'; ab.setAttribute('role', 'switch'); ab.setAttribute('aria-checked', st.abuy ? 'true' : 'false'); ab.title = 'Buy the next item of your build whenever you can';
    ab.addEventListener('click', function () { st.abuy = !st.abuy; save(); pills.forEach(function (q) { q.draw(); }); hc.shop = ''; drawShop(); }); hd.appendChild(ab);
    const x = el('button', '', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.addEventListener('click', function () { showShop(false); }); hd.appendChild(x); b.appendChild(hd);
    if (!sh) b.appendChild(el('div', 'note', S.mode === 'duel' ? 'Buy during each round\'s countdown.' : 'Buy at your base, or while knocked out.')); // (v122: a duel has no base)
    const P = shopPlan(H), next = shopNext(H, P), name = H.M.name, nu = function (k) { return itemNoUse(H.path, H.kit, k, H); }, ctr0 = counterItems(H);
    const lvl = function (k) { const o = H.items.filter(function (h) { return h.k === k; })[0]; return o ? o.l : 0; };
    // v121: with every slot full and an item of your plan not held, the slot to sell for it: one of no use to you now, else
    // one outside your plan and this match's answers
    const miss = H.items.length >= ITEM_SLOTS ? P.ks.filter(function (k) { return !lvl(k) && !nu(k); })[0] : '';
    let sellAt = -1; if (miss) { sellAt = H.items.findIndex(function (h) { return nu(h.k); }); if (sellAt < 0) sellAt = H.items.findIndex(function (h) { return P.ks.indexOf(h.k) < 0 && !ctr0.some(function (q) { return q[0] === h.k; }); }); }
    const sl = el('div', 'slots');
    for (let i = 0; i < ITEM_SLOTS; i++) {
      const h = H.items[i];
      if (!h) { sl.appendChild(el('div', 'slot empty', 'Empty slot')); continue; }
      const it = IBY[h.k], d = el('div', 'slot' + (got === h.k ? ' got' : '')), top2 = el('div', 'st'); d.style.setProperty('--c', it.c);
      top2.appendChild(itemIcon(h.k)); const nm = el('b', '', it.n); nm.appendChild(tierPips(h.l)); top2.appendChild(nm); d.appendChild(top2);
      const nu1 = nu(h.k); d.appendChild(el('small', nu1 ? 'eff nu' : 'eff', nu1 ? 'No use now: ' + nu1 : itemShort(it, h.l)));
      if (i === sellAt) { d.classList.add('hint'); d.appendChild(el('small', 'eff hn', 'Sell to make room for ' + IBY[miss].n)); }
      if (sh) { const arm = shopArm === i, sb = el('button', arm ? 'arm' : '', (arm ? 'Sell? ₽' : 'Sell ₽') + itemRefund(h, H)); sb.type = 'button'; sb.setAttribute('aria-label', (arm ? 'Tap again to sell ' : 'Sell ') + it.n + ' for ' + itemRefund(h, H) + ' coins');
        sb.addEventListener('click', function () { if (shopArm === i) { held.sell = i; shopArm = -1; } else { shopArm = i; const k = i; setTimeout(function () { if (shopArm === k) { shopArm = -1; if (S) drawShop(); } }, 2500); } drawShop(); });
        d.appendChild(sb); }
      sl.appendChild(d);
    }
    b.appendChild(sl);
    const tb = el('div', 'tabs'); SHOP_TABS.forEach(function (q) { const t = el('button', shopTab === q[0] ? 'on' : '', q[1]); t.type = 'button'; t.setAttribute('aria-pressed', shopTab === q[0] ? 'true' : 'false'); t.addEventListener('click', function () { shopTab = q[0]; drawShop(); }); tb.appendChild(t); }); b.appendChild(tb);
    shopRows = [];
    if (next) { // one tap for the next of your plan (v56); v121: its picture, and a bar filling as the coins come in
      const c = itemCost(H, next), nb = el('button', 'buynext'), nm = el('b', '', IBY[next].n), em = el('em', '', '₽' + c), lb = el('span', 'lb', 'Buy next'); nb.type = 'button'; nb.style.setProperty('--c', IBY[next].c);
      if (lvl(next)) nm.appendChild(tierPips(lvl(next), true));
      nb.appendChild(itemIcon(next)); const tx = el('div'); tx.appendChild(lb); tx.appendChild(nm); nb.appendChild(tx); nb.appendChild(em);
      nb.addEventListener('click', function () { held.buy = next; }); b.appendChild(nb); shopRows.push({ r: nb, c: c, no: false, em: em, nb: true }); }
    const ls = el('div', 'list'); b.appendChild(ls);
    const row = function (it, tag, why) {
      const l = lvl(it.k), no = nu(it.k), r = el('button', 'it' + (l ? ' own' : '') + (no ? ' nouse' : '') + (got === it.k ? ' got' : '')); r.type = 'button'; r.style.setProperty('--c', it.c);
      r.appendChild(itemIcon(it.k)); const m = el('div'), nm = el('b', '', it.n); if (l) nm.appendChild(tierPips(l, l < 3)); if (tag) nm.appendChild(el('span', 'sug' + (tag === 'Next' ? ' nx' : ''), tag)); m.appendChild(nm);
      const now = itemNowTxt(H, it, l); m.appendChild(el('small', '', (l >= 3 ? itemTxt(it, 3, 0, 1) : l ? itemTxt(it, l, l + 1, 1) : itemTxt(it, 1, 0, 1)) + (now ? ' · ' + now : '')));
      if (no) m.appendChild(el('small', 'why nu', 'No use to ' + name + ': ' + no)); else if (why) m.appendChild(el('small', 'why', why));
      r.appendChild(m);
      const c = itemCost(H, it.k), em = el('em', '', no ? '' : l >= 3 ? 'Max' : !c ? 'Slots full' : '₽' + c); r.appendChild(em);
      r.addEventListener('click', function () { if (!nu(it.k)) held.buy = it.k; });
      ls.appendChild(r); shopRows.push({ r: r, c: c, no: !!no, em: c && !no && l < 3 ? em : null });
    };
    if (shopTab === 'you') {
      const shown = {}, sec = function (t) { ls.appendChild(el('div', 'sec', t)); };
      // v121: why, where the build answers this team (and what the answer replaced), and for the damage item
      const whyOf = function (k) { const q = ctr0.filter(function (c) { return c[0] === k; })[0]; if (P.sw[k]) return (q ? q[1].charAt(0).toUpperCase() + q[1].slice(1) + ': ' : 'Against this team: ') + 'instead of ' + IBY[P.sw[k]].n;
        if (!P.own && (k === 'band' || k === 'glasses')) return 'Most of ' + name + '\'s damage uses ' + (k === 'band' ? 'Attack' : 'Sp. Atk'); return ''; };
      sec(P.own ? 'Your build' : 'Suggested build'); P.ks.forEach(function (k) { shown[k] = 1; row(IBY[k], k === next ? 'Next' : '', whyOf(k)); });
      const ctr = ctr0.filter(function (q) { return !shown[q[0]] && !nu(q[0]); });
      if (ctr.length) { sec('Against this team'); ctr.forEach(function (q) { shown[q[0]] = 1; row(IBY[q[0]], '', q[1]); }); }
      const also = (ITEM_ALSO[H.cls] || []).filter(function (k) { return !shown[k] && !nu(k); }).slice(0, 4);
      if (also.length) { sec('Also good for ' + (/^[AE]/.test(H.cls) ? 'an ' : 'a ') + H.cls); also.forEach(function (k) { shown[k] = 1; row(IBY[k], '', ''); }); }
      const rest = H.items.filter(function (h) { return !shown[h.k]; });
      if (rest.length) { sec('Your other held items'); rest.forEach(function (h) { row(IBY[h.k], '', ''); }); }
      if (!P.own) ls.appendChild(el('div', 'tip', 'Plan your own build on ' + name + '\'s page in the menu.'));
    } else {
      const list = ITEMS.filter(function (it) { return it.g === shopTab; });
      list.filter(function (it) { return !nu(it.k); }).forEach(function (it) { row(it, P.ks.indexOf(it.k) >= 0 ? (it.k === next ? 'Next' : P.own ? 'Your build' : 'Suggested') : '', ''); });
      list.filter(function (it) { return nu(it.k); }).forEach(function (it) { row(it, '', ''); }); // those that can do nothing for you, last
    }
    ls.scrollTop = top; focusBack(b, fm);
  }
  // As coins come in: rows enabled in place, a price you can't pay yet says how much more it needs, and Buy next's bar fills.
  if (hc.shopc !== H.coin) { const dif = shopWas >= 0 ? H.coin - shopWas : 0; shopWas = hc.shopc = H.coin; shopCoin.textContent = '₽' + H.coin; if (Math.abs(dif) >= 20) { /* a purchase, a sale or a KO's coins: the count pops */ shopCoin.classList.remove('pop'); void shopCoin.offsetWidth; shopCoin.classList.add('pop'); }
    shopRows.forEach(function (q) { const off = q.no || !sh || !q.c || H.coin < q.c; q.r.disabled = off;
      if (q.nb) q.r.style.setProperty('--p', q.c ? Math.min(1, H.coin / q.c).toFixed(3) : '1');
      if (q.em) { const short = sh && H.coin < q.c ? q.c - H.coin : 0; if (q.em.dataset.s !== String(short)) { q.em.dataset.s = String(short); q.em.textContent = '₽' + q.c; if (short) q.em.appendChild(el('small', '', '₽' + short + ' more')); } } }); }
}
// While you carry energy and the ring you can score at is off screen, an arrow on the screen's edge points to it.
let goalObs = null; // what the goal arrow keeps off, measured once per layout
function goalPtr(H) {
  const f = H.dead || H.energy <= 0 || S.over ? null : frontOf(S, 1 - H.team), g = $('goal'), on = !!f && exposed(S, f) && offView(f);
  if (hc.goal !== on) { hc.goal = on; g.classList.toggle('hid', !on); }
  if (!on) return;
  const full = H.energy >= EN_MAX; if (hc.goalF !== full) { hc.goalF = full; g.classList.toggle('ready', full); }
  if (hc.goalN !== H.energy) { hc.goalN = H.energy; g.lastChild.textContent = '◆' + H.energy; }
  edgePtr(g, 'goal', f);
}
// While an enemy scores at your goal out of your sight, a red arrow points there with what it is about to bank (v129),
// with a sound as it starts; the minimap rings the goal too (drawMini).
function scorerAt(team) { let b = null; if (!rift(S) && !S.mode && !S.over) S.mons.forEach(function (m) { if (m.team !== team && !m.dead && m.scoring && m.energy > 0 && (!b || m.energy > b.energy)) b = m; }); return b; }
function goalWarn(H) {
  const e = scorerAt(H.team), f = e && frontOf(S, H.team), g = $('gwarn'), on = !!f && offView(f);
  if (e && hc.gwE !== e.id) sfx('warn'); hc.gwE = e ? e.id : 0;
  if (hc.gwarn !== on) { hc.gwarn = on; g.classList.toggle('hid', !on); }
  if (!on) return;
  if (hc.gwarnN !== e.energy) { hc.gwarnN = e.energy; g.lastChild.textContent = '◆' + e.energy + '!'; }
  edgePtr(g, 'gwarn', f);
}
function offView(f) { const hw = vw / 2 / zoom, hh = vh / 2 / zoom; return Math.abs(f.x - camX) > hw - 20 || Math.abs(f.y - camY) > hh - 20; }
// Puts the arrow g at the screen's edge, pointing at f.
function edgePtr(g, key, f) {
  // from the middle of the screen toward the ring, stopped at a rectangle clear of the score bar above and the buttons below
  // v117: clear of the notch, and pushed off any button, the panel or the minimap it would land on
  if (!goalObs) { const cr = $('battle').getBoundingClientRect(), sl = parseFloat(getComputedStyle($('me')).left) - 8, sr = parseFloat(getComputedStyle($('mini')).right) - 8; goalObs = { l: sl > 0 ? sl : 0, r: sr > 0 ? sr : 0, o: [] }; // the notch, from where the panel and minimap sit
    ['me', 'score', 'mini', 'boss', 'basic', 'm0', 'm1', 'm2', 'smb', 'itb', 'rec', 'lh', 'tw', 'pz', 'shopb', 'stick'].forEach(function (id) { const e = $(id); if (!e || e.classList.contains('hid')) return; const q = e.getBoundingClientRect(); if (q.width && q.height) goalObs.o.push([q.left - cr.left - 34, q.top - cr.top - 16, q.right - cr.left + 34, q.bottom - cr.top + 16]); }); }
  const dx = (f.x - camX) * zoom, dy = (f.y - camY) * zoom, L = 40 + goalObs.l, R = vw - 40 - goalObs.r, T = 110, B = Math.max(T + 40, vh - (vw > vh ? 120 : 210)), cx = vw / 2, cy = clamp(vh / 2, T, B);
  let k = 1e9; if (dx > 0) k = Math.min(k, (R - cx) / dx); if (dx < 0) k = Math.min(k, (L - cx) / dx); if (dy > 0) k = Math.min(k, (B - cy) / dy); if (dy < 0) k = Math.min(k, (T - cy) / dy);
  let x = Math.round(cx + dx * k), y = Math.round(cy + dy * k); const a = Math.atan2(dy, dx).toFixed(2);
  // on a button, it slides along its line toward the middle until it is clear of them all (v129: it went the shortest way out of one, and under the next)
  for (let q = 1; q > 0.3 && goalObs.o.some(function (o) { return x > o[0] && x < o[2] && y > o[1] && y < o[3]; }); q -= 0.03) { x = Math.round(cx + dx * k * q); y = Math.round(cy + dy * k * q); }
  if (hc[key + 'P'] !== x + ',' + y) { hc[key + 'P'] = x + ',' + y; g.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%,-50%)'; }
  if (hc[key + 'A'] !== a) { hc[key + 'A'] = a; g.firstChild.style.setProperty('--a', a + 'rad'); }
}
// Timed effects on the player, each with its seconds left.
function drawBuffs(H) {
  const b = [];
  for (let k = 1; k <= NST; k++) if (H.sts[k] > 0) b.push([STAT[k].f, STAT[k].c, H.sts[k]]);
  if (H.cutT > S.t || H.cutBT > S.t) b.push([STATUS.cut.f, STATUS.cut.c, Math.max(H.cutT, H.cutBT) - S.t]); // a Poison Barb's too (v121)
  if (H.weakT > S.t) b.push(['Weakened', '#f0a8d0', H.weakT - S.t]);
  if (H.shield > 0 && H.shieldT > 0) b.push(['Shield', '#e8f2ff', H.shieldT]);
  if (H.haste > 0) b.push(['Speed', '#7ce0a0', H.haste]);
  else if (H.hg > S.t && !H.dead) b.push(['Speed', '#7ce0a0', H.hg - S.t]); // out of base after a respawn or recall
  if (H.power > 0) b.push(['Power', '#ffb070', H.power]);
  if (H.ccImm > 0) b.push(['Stun-proof', '#c8c0ff', H.ccImm]);
  if (S.buff[H.team] > S.t) { const bc = MAP.camps.filter(function (c) { return c.sz === 'boss' && c.boss !== 'dragon'; })[0]; b.push([BYDEX[bc.dex].name + ' buff', '#ffd23f', S.buff[H.team] - S.t]); }
  if (S.legend && S.legend[H.team] > S.t) b.push(['Rayquaza', '#7cffb0', S.legend[H.team] - S.t]);
  if (H.bb > S.t) b.push(['Blue buff', '#7cc8ff', H.bb - S.t]);
  if (H.rb > S.t) b.push(['Red buff', '#ff7a5a', H.rb - S.t]);
  if (H.pet) { const st = petStage(H), nx = PET.at[st + 1]; b.push(['Companion ' + ['', '●', '●●'][st] + (nx ? ' ' + H.pet.n + '/' + nx : ' grown'), '#c8ff7a', -1]); } // the jungler's companion and its next stage
  if (S.stacks && S.stacks[H.team]) b.push(['Dragonite +' + Math.round(S.stacks[H.team] * RIFT.dragonK * 100) + '%', '#ff9a4a', -1]); // lasts the match
  const key = b.map(function (x) { return x[0] + Math.ceil(x[2] / 60); }).join(); if (hc.buffs === key) return; hc.buffs = key;
  const r = $('buffs'); r.textContent = ''; b.forEach(function (x) { const i = el('i', '', x[0] + (x[2] >= 0 ? ' ' + Math.ceil(x[2] / 60) : '')); i.style.setProperty('--c', x[1]); r.appendChild(i); });
}
// Each side's outer tower, inner tower and core, next to its points.
function drawPips() {
  const key = S.structs.map(function (u) { return u.dead ? 0 : 1; }).join(''); if (hc.pips === key) return; hc.pips = key;
  [0, 1].forEach(function (t) { const p = $(t ? 'pr' : 'pb'); p.textContent = ''; const mine = S.structs.filter(function (u) { return u.team === t; });
    if (MAP.river) { // the Rift: a column a lane (top, mid, bottom), inhibitor at the top and outer tower at the bottom
      p.classList.add('lanes'); [0, 1, 2].forEach(function (ln) { const c = el('span'); mine.filter(function (u) { return u.ln === ln; }).sort(function (a, b) { return b.o - a.o; }).forEach(function (u) { c.appendChild(el('i', u.dead ? 'x' : '')); }); p.appendChild(c); });
      p.title = (t ? 'Red' : 'Blue') + ': ' + mine.filter(function (u) { return !u.dead; }).length + ' of ' + mine.length + ' structures standing'; return; }
    p.classList.remove('lanes'); mine.sort(function (a, b) { return b.o - a.o; }).forEach(function (u) { p.appendChild(el('i', u.dead ? 'x' : '')); }); p.title = (t ? 'Red' : 'Blue') + ' structures standing'; });
}
// The boss's timer under the score: a countdown while it is away, its name while it is up.
// A boss's timer is worth showing: not Snorlax once Rayquaza has taken its den (or will before it returns), and Rayquaza
// only from two minutes before it comes.
function campShown(cp) { const b = cp.c.boss; if (cp.c.sz !== 'boss' || cp.gone) return false;
  if ((b === 'snorlax' || !b) && S.legendAt && cp.alive <= 0 && cp.at >= S.legendAt) return false;
  if (b === 'legend' && cp.alive <= 0 && cp.at - S.t > legOf(S).warn * 2) return false;
  return true; }
function drawBoss() {
  const eb = S.buff[1 - S.human.team] > S.t ? Math.ceil((S.buff[1 - S.human.team] - S.t) / 60) : 0;
  const me = S.human.team, el2 = S.legend && S.legend[1 - me] > S.t ? Math.ceil((S.legend[1 - me] - S.t) / 60) : 0, E = S.event;
  // v117: what is up first, then the soonest timer; a narrow screen shows only the first (it ran off a phone's edge)
  const P = S.camps.filter(campShown).map(function (cp) {
    const nm = BYDEX[cp.c.dex].name, n = cp.alive > 0 ? -1 : Math.ceil((cp.at - S.t) / 60);
    return { n: n, t: n < 0 ? nm + ' is up' : n > 90 && S.t < 60 ? '' : nm + ' ' + Math.floor(n / 60) + ':' + ('0' + n % 60).slice(-2) }; }).filter(function (p) { return p.t; });
  if (eb) P.push({ n: eb, t: 'red buff ' + eb + ' s' }); if (el2) P.push({ n: el2, t: 'red Rayquaza ' + el2 + ' s' });
  if (E) { const en = Math.ceil(((E.on ? E.until : E.at) - S.t) / 60); P.push({ n: E.on ? -0.5 : en, t: EVENTS.kinds[E.k].n + (E.on ? ' ' + en + ' s' : ' in ' + en + ' s') }); }
  P.sort(function (a, b) { return a.n - b.n; });
  const s = (vw < 600 ? P.slice(0, 1) : P).map(function (p) { return p.t; }).join(' · ');
  if (S.mode === 'survival') { const n = S.hclear && S.hw < MODES.survival.waves ? Math.max(0, Math.ceil((S.hwAt - S.t) / 60)) : -1, nx = S.hw + 1;
    const w = n >= 0 ? 'Wave ' + nx + (HORDE.boss[nx] ? ' (' + BYDEX[HORDE.boss[nx]].name + ')' : '') + ' in ' + n + ' s' : S.hleft + ' left in wave ' + S.hw; if (hc.boss !== w) { hc.boss = w; hudBox = null; const b = $('boss'); b.textContent = w; b.classList.remove('hid'); b.classList.toggle('dim', n >= 0); } return; }
  if (S.mode === 'hill') { const h = S.hill, me = S.human.team, w = 'Hill: ' + (h.own === me ? 'yours' : h.own === 1 - me ? 'red holds it' : h.own === 2 ? 'contested' : 'nobody on it') + ' · first to ' + MODES.hill.win;
    if (hc.boss !== w) { hc.boss = w; hudBox = null; const b = $('boss'); b.textContent = w; b.classList.remove('hid'); b.classList.toggle('dim', h.own < 0); } return; }
  const up = S.camps.some(function (c) { return c.c.sz === 'boss' && c.alive > 0; });
  if (hc.boss === s) return; hc.boss = s; hudBox = null; const b = $('boss'); b.textContent = s; b.classList.toggle('hid', !s); b.classList.toggle('dim', !up);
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
  const b = $('board'), key = S.mons.map(function (m) { return [m.M.dex, m.lvl, m.kos, m.deaths, m.assists, m.energy, m.scored, m.earned, Math.round(m.dealt / 100), m.dead ? Math.ceil(m.respawn / 60) : -1, m.items.map(function (h) { return h.k + h.l; }).join('')].join(); }).join('|') + (S.behind ? S.behind.join() : '');
  if (hc.board === key) return; hc.board = key; b.textContent = ''; b.setAttribute('role', 'table'); b.setAttribute('aria-label', 'Scoreboard');
  // v117: rows a screen reader can walk (each row is display:contents, so the grid is unchanged), and you named as you
  const row = function () { const r = el('div', 'rw'); r.setAttribute('role', 'row'); b.appendChild(r); return r; }, cell = function (r, e, rl) { e.setAttribute('role', rl || 'cell'); r.appendChild(e); return e; };
  [0, 1].forEach(function (t) {
    const all = S.structs.filter(function (u) { return u.team === t; }), up = all.filter(function (u) { return !u.dead; }).length, rf = !!MAP.river;
    const T = S.pers && PERS[S.pers[t]], pn = T && T.n ? ' · ' + T.n + (S.behind && S.behind[t] ? ', playing safe while behind' : '') : '';
    cell(row(), el('div', 't ' + (t ? 'r' : 'b'), (t ? 'Red' : 'Blue') + ' team' + pn + ' · ' + S.score[t] + (rf || S.mode === 'duel' ? ' KOs' : ' points') + (all.length ? ' · ' + up + ' of ' + all.length + ' standing' : ''))); // (v122: a duel, with no structures, read "0 of 0 standing")
    const hr = row(); ['', 'Pokémon', 'KO / out / ast', rf ? 'Role' : '◆', rf ? 'Coins' : 'Scored', 'Damage'].forEach(function (h, i) { cell(hr, el('span', i < 2 ? 'h hl' : 'h', h), 'columnheader'); });
    S.mons.filter(function (m) { return m.team === t; }).forEach(function (m) {
      const c = (m === S.human ? 'me' : t ? 'r' : 'b') + (m.dead ? ' dd' : ''), im = pimg(m.M.dex), r = row(), pc = cell(r, el('i', 'pi')); if (m.dead) im.className = 'dd'; pc.appendChild(im);
      const nm = el('b', c, m.M.name); nm.appendChild(el('small', '', 'Lv ' + m.lvl));
      if (m.items.length) { const its = el('span', 'its'); m.items.forEach(function (h) { const it = IBY[h.k], q = el('i', '', it.a + h.l); q.style.setProperty('--c', it.c); q.title = it.n + ', tier ' + h.l; its.appendChild(q); }); nm.appendChild(its); } // held items, for counter-building (v56)
      cell(r, nm).setAttribute('aria-label', m.M.name + (m === S.human ? ' (you)' : '') + ', level ' + m.lvl + (m.dead ? ', knocked out' : '')); cell(r, el('span', c, m.kos + ' / ' + m.deaths + ' / ' + m.assists));
      cell(r, el('span', c, m.dead ? Math.ceil(m.respawn / 60) + ' s' : rf ? ROLE_NAME[m.role] || '' : String(m.energy))); cell(r, el('span', c, rf ? '₽' + m.earned : String(m.scored))); cell(r, el('span', c, (m.dealt / 1000).toFixed(1) + 'k'));
    });
  });
}
// Why a Rift match that ran out of time went the way it did: structures destroyed, then KOs, then coins earned (ADR-0001).
function riftOverTxt() {
  const by = S.over.by, coins = [0, 1].map(function (t) { return S.mons.reduce(function (n, m) { return n + (m.team === t ? m.earned : 0); }, 0); });
  const v = by === 'structures' ? S.fell : by === 'KOs' ? S.kills : coins, unit = by === 'structures' ? ' structures destroyed' : by === 'KOs' ? ' KOs' : ' coins earned';
  return by ? 'Time up. Decided on ' + (by === 'coins' ? 'coins' : by) + ': blue ' + v[0] + ', red ' + v[1] + unit + '.' : 'Time up, and every tie-break was level: a draw.';
}
function drawFeed() {
  const f = $('feed'), items = S.feed.filter(function (x) { return S.t - x.t < 420; }).slice(vh < 460 ? -3 : -4), key = items.map(function (x) { return x.t; }).join(',');
  if (hc.feed === key) return; hc.feed = key; f.textContent = ''; const nw = items[items.length - 1]; if (nw && nw.t > (hc.feedSaid || -1)) { hc.feedSaid = nw.t; say(nw.a + (nw.st ? ' destroyed ' : ' defeated ') + nw.b); }
  items.forEach(function (x) { const d = el('div'); d.appendChild(feedSide(x.a, x.at)); d.appendChild(el('i', x.st ? 'fall' : '')); d.appendChild(feedSide(x.b, x.bt, x.st)); d.title = x.a + (x.st ? ' destroyed ' : ' defeated ') + x.b; if (x.at === S.human.team && x.a === S.human.M.name || x.bt === S.human.team && x.b === S.human.M.name) d.className = 'me'; f.appendChild(d); });
}
// v126: who did it and to whom, as their portraits in their team's colours (a tower, a Poké Ball for minions and the wild,
// a house for the base), with their names where there is room: on a phone the names ran under the minimap and were cut.
let nameDex = null;
function feedSide(n, tm, tower) {
  if (!nameDex) { nameDex = {}; Object.keys(BYDEX).forEach(function (d) { const m = BYDEX[d]; if (m && !(m.name in nameDex)) nameDex[m.name] = +d; }); }
  const s = el('span', tm === 0 ? 'b' : tm === 1 ? 'r' : 'n'), u = S.mons.find(function (m) { return m.M.name === n; }), dex = tower ? 0 : u ? u.M.dex : nameDex[n];
  if (dex) s.appendChild(pimg(dex)); else { const g = $(tower || n === 'Tower' ? 'tw' : n === 'Enemy base' ? 'rec' : 'lh').querySelector('svg'); if (g) s.appendChild(g.cloneNode(true)); }
  s.appendChild(el('b', '', n)); return s;
}
function showOver() {
  dropMatch(); $('vote').classList.add('hid'); hc.vote = false;
  const H = S.human, w = S.over.win, win = w === 0, draw = w === -1;
  const core = S.over.why === 'core' ? S.structs.filter(function (s) { return s.k === 'core' && s.dead; })[0] : null;
  endT = 0; endAt = core ? { x: core.x, y: core.y } : null; $('battle').classList.add('ending'); if (MAP.id === 'arena' && S.over.why !== 'ff' && !draw) { confetti(w); flashes(150, camX); cheer = 1; cheerX = camX; sfx('crowd'); } if ($('cutin')) $('cutin').className = '';
  if (S.over.why !== 'ff') { crestNow = crestNext = null; crest(draw ? 'DRAW' : win ? 'VICTORY!' : 'DEFEAT', draw ? '#ffffff' : win ? '#ffd23f' : '#ff8a8a', core ? 150 : 110, 3, core ? 36 : 0, 56); if (!musicEnd(win)) setTimeout(function () { sfx(draw ? 'tick' : win ? 'win' : 'lose'); }, core ? 600 : 0); } // the end music has its own fanfare
  $('dead').classList.add('hid'); $('battle').classList.remove('ko'); $('board').classList.add('hid'); wasDead = false; $('shop').classList.add('hid');
  $('ot').textContent = draw ? 'Draw' : win ? 'Victory!' : 'Defeat'; $('ot').style.color = draw ? '#fff' : win ? '#ffd23f' : '#ff8a8a';
  if (!st.rec) st.rec = { w: 0, l: 0, d: 0 }; if (draw) st.rec.d = (st.rec.d || 0) + 1; else if (win) st.rec.w = (st.rec.w || 0) + 1; else st.rec.l = (st.rec.l || 0) + 1;
  // A new player's Easy start lasts until they have won two matches on Easy (v115: it ended after any three, even three
  // losses), and quietly ends after eight however they went, so nobody is left on Easy without knowing.
  // v117: only team matches count (two solo Survival wins moved a player who had never won one), and after 8 without
  // two wins the start ends but the game stays on Easy, rather than calling that having the hang of it.
  const teamM = S.mode !== 'survival' && S.mode !== 'duel';
  if (st.easyStart && S.diff === DIFF.easy && teamM) { st.easyN = (st.easyN | 0) + 1; if (win) st.easyW = (st.easyW | 0) + 1; }
  const easyDone = st.easyStart && (st.easyW | 0) >= 2, easyStay = st.easyStart && !easyDone && (st.easyN | 0) >= 8;
  if (easyDone || easyStay) { delete st.easyStart; delete st.easyN; delete st.easyW; if (easyDone) st.diff = 'normal'; }
  const ranked = S.mons.slice().sort(function (a, b) { return mvpScore(b) - mvpScore(a); }), grade = gradeOf(ranked.indexOf(H), ranked.length);
  let A = null; try { A = award(st.tr, H.path[0][0], { mins: S.t / 3600, diff: diffKey(S), act: actOf(H), kos: H.kos, deaths: H.deaths, assists: H.assists, win: draw ? -1 : win ? 1 : 0, ff: S.over.why === 'ff', grade: grade, day: today(), map: MAP.river ? 'rift' : S.brawl ? 'brawl' : S.mode || 'skirmish' }); } catch (e) { } save(); drawTrainer(); // the results come up whatever the save holds
  const oi = $('oi'); oi.textContent = '';
  oi.appendChild(el('div', '', S.over.why === 'ff' ? 'You forfeited. It counts as a loss.' : S.over.why === 'surrender' ? 'Your team surrendered.' : S.over.why === 'mercy' ? 'The red team surrendered.' : S.mode ? modeOverTxt(win) : S.over.why === 'core' ? (win ? 'You destroyed the red ' + (MAP.river ? 'nexus.' : 'core.') : 'Your ' + (MAP.river ? 'nexus' : 'core') + ' was destroyed.') : MAP.river ? riftOverTxt() : 'Time up. Points: blue ' + S.score[0] + ', red ' + S.score[1] + '.'));
  const g = el('div', 'stats'), rf = !!MAP.river; ['Pokémon', '', 'KO / out / ast', rf ? 'Coins' : 'Scored', 'Damage'].forEach(function (h) { g.appendChild(el('span', 'h', h)); });
  S.mons.slice().sort(function (a, b) { return a.team - b.team; }).forEach(function (m) { const c = m === H ? 'me' : m.team ? 'r' : 'b'; const nm = el('span', c + ' nm'); nm.appendChild(pimg(m.M.dex)); nm.appendChild(el('b', '', m.M.name)); g.appendChild(nm); g.appendChild(el('span', '', 'Lv ' + m.lvl)); g.appendChild(el('span', '', m.kos + ' / ' + m.deaths + ' / ' + m.assists)); g.appendChild(el('span', '', rf ? '₽' + m.earned : String(m.scored))); g.appendChild(el('span', '', (m.dealt / 1000).toFixed(1) + 'k')); });
  let pod = null; try { pod = podium(H, w); } catch (e) { } if (pod) oi.appendChild(pod); // (v122) the podium is a nicety: a fault in it must not keep the results from showing
  oi.appendChild(g);
  // trainer XP: the bar fills from where it was once the screen is up; a level up names what it unlocked
  if (easyDone) oi.appendChild(el('div', 'tip', 'You have the hang of it: opponents are on Normal from now on. You can change this in the menu.'));
  const wait = S.over.why === 'ff' ? 200 : core ? 2600 : 1800;
  if (A) {
  const tr = el('div', 'tr'), up = A.to.lvl > A.from.lvl, star = A.to.stars > A.from.stars, bar = el('i'), fill = el('u');
  tr.appendChild(el('b', '', 'Trainer level ' + A.to.lvl + (A.to.stars ? ' ★' + A.to.stars : '') + ' · ' + titleOf(A.to.lvl))); tr.appendChild(el('span', '', '+' + A.xp + ' XP'));
  const chips = el('div', 'chips'); if (A.grade) chips.appendChild(el('em', 'g' + A.grade, 'Grade ' + A.grade + (A.gradeXP ? ' · +' + A.gradeXP + ' XP' : '')));
  if (A.daily) chips.appendChild(el('em', '', 'First win of the day · +' + A.daily + ' XP')); if (A.bond.to > A.bond.from) chips.appendChild(el('em', '', 'Bond ' + A.bond.to + ' with ' + (LBYDEX[H.path[0][0]] ? LBYDEX[H.path[0][0]].m.name : H.M.name))); // (v122: a line not in this release, from a saved match, threw here)
  if (chips.children.length) tr.appendChild(chips);
  if (A.grade) tr.appendChild(el('small', 'gw', gradeWhy(H, ranked, A.grade)));
  if (actOf(H) < TRAINER.act) tr.appendChild(el('small', 'gw', 'You were idle for much of the match, so it earned less XP.'));
  fill.style.width = (up || star ? 0 : A.from.into / A.from.need * 100) + '%'; bar.appendChild(fill); tr.appendChild(bar);
  const nu = nextUnlock(A.to.lvl); tr.appendChild(el('small', '', A.to.into + ' of ' + A.to.need + ' XP to ' + (A.to.lvl >= TRAINER.max ? 'the next star' : 'level ' + (A.to.lvl + 1)) + (nu ? '. Level ' + nu.lvl + ' unlocks ' + nu.n + '.' : '')));
  const styl = A.unlocked.some(function (s) { return / (style|trail)$/.test(s); });
  if (up) tr.appendChild(el('div', 'up', 'Level up!' + (A.unlocked.length ? ' Unlocked: ' + A.unlocked.join(', ') + '.' + (styl ? ' Choose it in your Pokémon\'s details.' : '') : '')));
  else if (star) tr.appendChild(el('div', 'up', 'A new star: ★' + A.to.stars + '!'));
  oi.appendChild(tr);
  setTimeout(function () { fill.style.width = (A.to.into / A.to.need * 100) + '%'; if (up || star) sfx('evo'); }, wait + 350);
  }
  setTimeout(function () { if (S && S.over) { $('over').classList.remove('hid'); overUp = true; coverN = 0; const ln = $('oi').querySelector('p,div'); say($('ot').textContent + (ln ? '. ' + ln.textContent.slice(0, 200) : '')); } }, wait);
}

// For the trainer XP (js/progress.js matchXP): the match's difficulty by name, and the share of it the player played
// (js/game.js counts u.act; a match saved before v116 has no count, and counts as played).
function diffKey(S) { return Object.keys(DIFF).find(function (k) { return DIFF[k] === S.diff; }) || 'normal'; }
function actOf(H) { return H.act && H.act[1] > 0 ? H.act[0] / H.act[1] : undefined; }
// What a grade means, and the one thing that would lift it most: the grade is the player's place on the match's MVP score.
function gradeWhy(H, ranked, g) {
  // v117: tips the mode allows (a duel has no team, towers or recall; Survival has no KOs or assists; the hill's time is not in
  // the grade), and 'on the match score', which no longer reads as leading every column.
  const n = ranked.length, i = ranked.indexOf(H), ord = i === 0 ? '1st' : i === 1 ? '2nd' : i === 2 ? '3rd' : (i + 1) + 'th', duel = S.mode === 'duel', surv = S.mode === 'survival';
  const why = 'Grade ' + g + ': ' + ord + ' of ' + n + ' on the match score (' + (surv ? 'damage' : 'KOs, assists, damage') + (MAP.river ? ' and coins' : S.mode === 'hill' || duel || surv ? '' : ' and points') + ', less falls).';
  if (g === 'S') return why;
  const avg = function (f) { let t = 0; ranked.forEach(function (m) { t += f(m); }); return t / n; };
  const fall = H.deaths - avg(function (m) { return m.deaths; }), dmg = H.dealt / Math.max(1, avg(function (m) { return m.dealt; })), kp = (H.kos + H.assists) / Math.max(0.5, avg(function (m) { return m.kos + m.assists; }));
  const tip = fall >= 1.5 ? (duel ? 'You were knocked out ' + H.deaths + ' times: step out of your rival\'s big moves, then hit back.' : 'You fell ' + H.deaths + ' times: back off ' + (surv ? '' : 'or recall ') + 'before a third of your HP is left.')
    : dmg < 0.8 ? 'Keep attacking between moves, and use each move as soon as it recharges.'
    : !duel && !surv && kp < 0.8 ? 'Stay near your team when a fight starts: KOs and assists count the most.'
    : duel ? 'Keep your strongest move until your rival has used theirs.' : surv ? 'Hit the biggest Pokémon in each wave first.'
    : 'Score more: ' + (MAP.river ? 'last-hit minions for coins.' : S.mode === 'hill' ? 'fight on the hill: KOs there count.' : 'take towers when your minions are there.');
  return why + ' ' + tip;
}
// The soonest style, trail or title a trainer level above lvl unlocks.
function nextUnlock(lvl) {
  let b = null; [[STYLES, ' style'], [TRAILS, ' trail'], [TITLES, '']].forEach(function (q) { q[0].forEach(function (x) { if (x.lvl > lvl && (!b || x.lvl < b.lvl)) b = { lvl: x.lvl, n: q[1] ? x.n + q[1] : 'the title ' + x.n }; }); });
  return b;
}
// The podium: the winners' MVP, the other team's best, and you. A Pokémon's score: 3 a KO, 1.5 an assist, −1 a fall,
// 1 per 1500 damage, and 1 per 8 points scored (on the Rift, per 800 coins).
function mvpScore(m) { return 3 * m.kos + 1.5 * m.assists - m.deaths + m.dealt / 1500 + (MAP.river ? m.earned / 800 : m.scored / 8); }
function podium(H, w) {
  if (S.mons.length < 2) return null;
  const best = function (t) { return S.mons.filter(function (m) { return m.team === t; }).sort(function (a, b) { return mvpScore(b) - mvpScore(a); })[0]; };
  const wt = w === 1 ? 1 : 0, A = best(wt), B = best(1 - wt), side = function (t) { return t === H.team ? 'your team' : 'red'; };
  // (v122: Survival has no red Pokémon, so one side can have nobody: it threw, and the results never showed)
  const cards = [A && [A, w === -1 ? 'Best on ' + side(A.team) : 'MVP', w !== -1], B && [B, 'Best on ' + side(B.team)]].filter(Boolean); if (H !== A && H !== B) cards.push([H, 'You']);
  const d = el('div', 'podium');
  cards.forEach(function (q) { const m = q[0], k = el('div', 'pc ' + (m.team === H.team ? 'b' : 'r') + (q[2] ? ' mvp' : '') + (m === H ? ' me' : '')); k.appendChild(pimg(m.M.dex)); k.appendChild(el('small', '', q[1])); k.appendChild(el('b', '', m.M.name)); k.appendChild(el('span', '', m.kos + ' / ' + m.deaths + ' / ' + m.assists)); d.appendChild(k); });
  return d;
}

// ----- installing the game and offline play (v50) -----
// sw.js keeps the game's own files, so it starts offline once opened online; manifest.webmanifest makes it installable.
// Settings offers the browser's install prompt where there is one (Chrome, Edge, Android), says how on an iPhone or iPad,
// and can keep every Pokémon's art for offline play (the ones already played with are kept anyway).
let instEv = null, offRun = false;
function installed() { return matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true; }
function drawInstall() {
  const b = $('instb'), s = $('instst'), d = $('instd'), ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  b.disabled = installed() || !instEv; s.className = '';
  if (installed()) { s.textContent = 'Installed'; s.className = 'ok'; d.textContent = 'You\'re playing the installed game'; }
  else if (instEv) { s.textContent = 'Install'; d.textContent = 'On your home screen, full screen, and it starts without a connection'; }
  else { s.textContent = ''; d.textContent = ios ? 'In Safari, tap Share, then Add to Home Screen' : 'From your browser\'s menu: Install app, or Add to Home screen'; }
}
function offlineDex() { return Object.keys(BYDEX).map(Number).filter(function (d) { return LEGEND.indexOf(d) < 0; }).concat([LEGENDARY.dex, LEGEND_SK.dex]); }
function drawOffline(done, all, bad, full) {
  const s = $('offst'), d = $('offd');
  if (offRun) { s.className = ''; s.textContent = done + ' of ' + all; d.textContent = 'Keeping every Pokémon on this device…'; return; }
  if (full) { s.className = ''; s.textContent = 'Storage full'; d.textContent = 'This device ran out of room, so not every Pokémon is kept. Free some space, then tap to try again'; return; }
  s.className = st.offline && !bad ? 'ok' : ''; s.textContent = bad ? bad + ' missed' : st.offline ? 'Kept' : 'Keep';
  d.textContent = bad ? 'Some couldn\'t download. Tap to try again' : st.offline ? 'Every Pokémon is kept on this device. Tap to check for new ones' : 'About 30 MB, once. Pokémon you\'ve played with are kept already';
}
function keepAll() {
  if (offRun) return;
  if (navigator.onLine === false) { const s = $('offst'); s.className = ''; s.textContent = 'Offline'; $('offd').textContent = 'This device is offline. Connect, then tap to keep every Pokémon'; return; } // (v117)
  offRun = true;
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () { }); // so the browser doesn't clear it to make room
  const all = offlineDex(), bad0 = assetPutBad; let i = 0, ok = 0, bad = 0, live = 0;
  const next = function () {
    if (assetPutBad - bad0 > 20 || navigator.onLine === false) i = all.length; // out of room, or the connection went: stop (v117)
    if (i >= all.length) { if (!live) assetSettled().then(function () { const full = assetPutBad > bad0; offRun = false; if (!bad && !full) { st.offline = 1; save(); } else if (full) { delete st.offline; save(); } drawOffline(ok, all.length, bad, full); }); return; }
    const d = all[i++]; live++;
    scKeep(d).then(function () { ok++; }, function () { bad++; }).then(function () { live--; if (offRun) drawOffline(ok + bad, all.length); next(); });
  };
  drawOffline(0, all.length); for (let k = 0; k < 6; k++) next();
}
function pwaInit() {
  // The worker keeps the pictures for offline play once the menu has been idle a while (or after a match), not while the
  // first match's Pokémon are loading on a slow connection (v117).
  if ('serviceWorker' in navigator && window.isSecureContext && location.protocol !== 'file:') { navigator.serviceWorker.register('sw.js').catch(function () { }); setTimeout(function () { if (!S) swFill(); }, 40000); }
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); instEv = e; drawInstall(); });
  window.addEventListener('appinstalled', function () { instEv = null; drawInstall(); });
  $('instb').onclick = function () { if (!instEv) return; const e = instEv; instEv = null; e.prompt(); Promise.resolve(e.userChoice).then(drawInstall, drawInstall); };
  $('offb').onclick = function () { keepAll(); };
  $('netmsg').onclick = function () { $('netmsg').classList.add('hid'); };
  drawInstall(); drawOffline();
}
buildMenu(); bindInput(); drawResume(); pwaInit();
