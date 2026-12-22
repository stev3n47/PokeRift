'use strict';
// ===== Controllers and vibration (v127) =====
// Any controller the browser knows (navigator.getGamepads, the 'standard' layout: Xbox, PlayStation, Switch Pro and most
// others), in a match and in every menu. In a match it writes to the same `held` the keys and the touch buttons do, so the
// match itself can't tell them apart. In a menu, the D-pad or the left stick moves the focus to the nearest button that way.
//   Left stick   move                          A (or RT)  attack; with the right stick, the enemy that way
//   X, Y, B      move 1, move 2, Ultimate      LB, RB, LT the same three, held to aim with the right stick
//   D-pad        up shop, left item, right Smite, down recall; while a new move is offered, it chooses
//   Start pause · View the scoreboard, held · press the right stick to ping
const PADB = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, VIEW: 8, START: 9, L3: 10, R3: 11, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 };
const PADNAME = { xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'LS', 'RS', '↑', '↓', '←', '→'], ps: ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options', 'L3', 'R3', '↑', '↓', '←', '→'], nin: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '−', '+', 'LS', 'RS', '↑', '↓', '←', '→'] };
// The button for each of the keyboard's actions, for the labels on the buttons and in tips.
const PADK = { q: PADB.LB, e: PADB.RB, r: PADB.LT, f: PADB.RT, b: PADB.DOWN, v: PADB.RIGHT, t: PADB.LEFT, i: PADB.UP, p: PADB.START, g: PADB.R3 };
let padOn = false, padKind = 'xbox', padAt = -1, padN = 0, padLast = null, padRun = false, padAimed = false;
const padAim = { x: 0, y: 0, m: 0 }, padHold = [null, null, null]; // the right stick, and the moves being held to aim: { a: whether it has aimed }
let padScopeWas = null, padScopeAt = 0, padRep = 0, padDir = '', padWas = [];
function padName(i) { return PADNAME[padKind][i]; }
function padKey(a) { return padOn && a in PADK ? padName(PADK[a]) : ''; }
function padList() { try { return Array.prototype.filter.call(navigator.getGamepads ? navigator.getGamepads() : [], function (g) { return g && g.connected && g.buttons.length >= 10; }); } catch (e) { return []; } }

// In use: labels name its buttons, the on-screen stick goes, and the mouse no longer aims. A key, a click or a touch ends it.
function padUse(on, g) {
  if (on && g) { const k = /sony|playstation|dualsense|dualshock|054c/i.test(g.id) ? 'ps' : /nintendo|switch|joy-?con|pro controller|057e/i.test(g.id) ? 'nin' : 'xbox'; if (k !== padKind) { padKind = k; if (padOn) padLabels(); } }
  if (on === padOn) return; padOn = on; document.body.classList.toggle('pad', on);
  if (on) { useMouse = false; mouseAim = null; lastIn = 'pad'; audio(); } else { padDrop(); if (S) { held.sx = held.sy = 0; } }
  padLabels();
}
// Everything it holds down, let go of without casting.
function padDrop() { padHold.fill(null); padAim.m = 0; if (aimUI && aimUI.pad) aimUI = null; if (S) { held.basic = false; if (padAimed) held.focus = 0; } padAimed = false; }
function padLabels() {
  [['m0', 'q'], ['m1', 'e'], ['m2', 'r'], ['basic', 'f'], ['itb', 't']].forEach(function (p) { const b = $(p[0]), k = b && b.querySelector('.key'); if (k) k.textContent = padKey(p[1]) || (p[0] === 'basic' ? 'SPACE' : K(p[1])); });
  keyHints(); [['vyes', '←', 'Y'], ['vno', '→', 'N']].forEach(function (p) { const k = $(p[0]).querySelector('.kh'); if (k) k.textContent = padOn ? p[1] : p[2]; });
  hc.pend = null; hc.shop = ''; // drawn again with the new labels
}

// ----- each frame -----
function padPoll(now) {
  if (now === padAt) return; padAt = now; const L = padList(); padN = L.length; if (!padN) { if (padOn) padUse(false); return; }
  // the one pressed most recently is the player's
  let g = padLast !== null && L.find(function (x) { return x.index === padLast; }); const busy = function (x) { return x.buttons.some(function (b) { return b.pressed || b.value > 0.4; }) || Math.hypot(x.axes[0] || 0, x.axes[1] || 0) > 0.5 || Math.hypot(x.axes[2] || 0, x.axes[3] || 0) > 0.5; };
  if (!g || !busy(g)) { const o = L.find(busy); if (o && (!g || o !== g)) { g = o; if (padLast !== o.index) { padLast = o.index; padWas = []; } } } if (!g) return;
  if (busy(g)) padUse(true, g); if (!padOn || document.hidden) return;
  const dn = function (i) { const b = g.buttons[i]; return !!b && (b.pressed || b.value > 0.4); }, was = padWas, hit = function (i) { return dn(i) && !was[i]; }, up = function (i) { return !dn(i) && !!was[i]; };
  const dz = function (x, y, z) { const m = Math.hypot(x, y); return m < z ? [0, 0, 0] : [x / m, y / m, Math.min(1, (m - z) / (0.94 - z))]; }, ls = dz(g.axes[0] || 0, g.axes[1] || 0, 0.18), rs = dz(g.axes[2] || 0, g.axes[3] || 0, 0.28);
  const sc = padScope(); if (sc !== padScopeWas) { padScopeWas = sc; padScopeAt = now; padDir = ''; padRep = now + 320; if (sc) { padDrop(); held.sx = held.sy = 0; } }
  if (sc) padMenu(sc, now, hit, dn, ls); else if (S && !S.over) padPlay(hit, up, dn, ls, rs);
  for (let i = 0; i < 16; i++) padWas[i] = dn(i);
}
// The panel that has the controller: the topmost of what is open, or null in a match.
function padScope() {
  const on = function (id) { const e = $(id); return e && !e.classList.contains('hid') ? e : null; }, o = openSheets(); if (o.length) return $(o[o.length - 1]);
  if (!S) return document.body; // the menu, whose Play bar is outside #menu
  return on('coach') || on('vs') || keyScope();
}

// ----- in a match -----
function padPlay(hit, up, dn, ls, rs) {
  const H = S.human; held.sx = ls[0] * ls[2]; held.sy = ls[1] * ls[2]; padAim.x = rs[0]; padAim.y = rs[1]; padAim.m = rs[2]; const aim = rs[2] > 0;
  const at = function (s) { return aim ? { x: rs[0], y: rs[1], d: aimDist(s, Math.max(0.1, rs[2])) } : padWay(H, s, ls); };
  if (hit(PADB.START)) { togglePause(); return; }
  // moves: the face buttons at once; the shoulders on release, so the right stick can aim first (at once if it already is)
  [PADB.X, PADB.Y, PADB.B].forEach(function (b, s) { if (!hit(b)) return; if (b === PADB.B && padHold.some(Boolean)) { padHold.fill(null); aimUI = null; return; } press(s, at(s)); }); // B while aiming: never mind
  [PADB.LB, PADB.RB, PADB.LT].forEach(function (b, s) {
    if (hit(b)) padHold[s] = { x: 0, y: 0, k: 0 };
    const h = padHold[s]; if (!h) return; if (aim) { h.x = rs[0]; h.y = rs[1]; h.k = Math.max(0.1, rs[2]); }
    if (up(b)) { padHold[s] = null; press(s, h.k ? { x: h.x, y: h.y, d: aimDist(s, h.k) } : padWay(H, s, ls)); }
  });
  const hs = padHold.findIndex(function (h) { return h && h.k; }); if (hs >= 0) aimUI = { s: hs, x: padHold[hs].x, y: padHold[hs].y, k: padHold[hs].k, cancel: false, pad: true }; else if (aimUI && aimUI.pad) aimUI = null;
  // attack, and with the right stick the enemy that way
  const atk = dn(PADB.A) || dn(PADB.RT); if (hit(PADB.A) || hit(PADB.RT)) tapAttack(); if (!atk && (up(PADB.A) || up(PADB.RT))) held.basic = false;
  if ((atk || st.auto) && aim && hs < 0) { const f = padFoe(H, rs); if (f) { held.focus = f.id; padAimed = true; } } else if (padAimed && !atk) { padAimed = false; held.focus = 0; }
  // the D-pad answers a vote, then a new move, then does its own jobs
  const upg = !$('upg').classList.contains('hid') && $('upg'), D = [PADB.LEFT, PADB.UP, PADB.RIGHT, PADB.DOWN].findIndex(hit);
  if (D >= 0) {
    if (voteOpen() && (D === 0 || D === 2)) { if (S.t - S.vote.t > 50) answerVote(D === 0); }
    else if (upg) { const b = D === 3 ? upg.querySelector('button.keep') : upg.querySelectorAll('button:not(.keep)')[D]; if (b) b.click(); }
    else if (D === 0) held.item = 1; else if (D === 1) showShop(true); else if (D === 2) held.smite = 1; else held.recT = 8;
  }
  if (hit(PADB.VIEW)) showBoard(true); if (up(PADB.VIEW)) showBoard(false);
  if (hit(PADB.R3) && MAP.river) held.ping = aim ? { x: clamp(H.x + rs[0] * 420, 0, MAP.W), y: clamp(H.y + rs[1] * 420, 0, MAP.H) } : { x: H.x, y: H.y };
}
// Not aimed: a dash, leap, blink, Fly or Dig goes the way you walk, like the keyboard's; anything else picks its own target.
function padWay(H, s, ls) { const mv = aimMove(s); return mv && MOBK[mv.k] && ls[2] > 0.2 ? { x: ls[0], y: ls[1], d: mv.q.reach || 200 } : null; }
// The enemy the right stick points at: Pokémon before the rest, then the straightest and nearest.
function padFoe(H, rs) {
  let best = null, bs = 1e9; for (let i = 0; i < S.units.length; i++) { const w = S.units[i]; if (w.dead || w.team === H.team || !targetable(w) || hidden(S, H.team, w)) continue;
    const dx = w.x - H.x, dy = w.y - H.y, d = Math.hypot(dx, dy); if (d > H.range + w.r + 220 || d < 1) continue; const c = (dx * rs[0] + dy * rs[1]) / d; if (c < 0.77) continue; // 40 degrees either way
    const q = d * (2.4 - 1.4 * c) - (w.k === 'mon' ? 160 : 0) - (w.id === held.focus ? 40 : 0); if (q < bs) { bs = q; best = w; } }
  return best;
}

// ----- in the menus -----
const PADF = 'button,a[href],input:not([type=hidden]):not([type=file]),select,textarea,[tabindex="0"],[role="button"]';
function padAll(sc) { return Array.prototype.filter.call(sc.querySelectorAll(PADF), function (x) { if (x.disabled || x.closest('.hid,[inert]') || x.id === 'skip') return false; const r = x.getClientRects()[0]; return !!r && r.width > 3 && r.height > 3; }); }
function padFocus(x) { if (!x) return; x.focus({ preventScroll: true }); x.scrollIntoView({ block: 'nearest', inline: 'nearest' }); const r = x.getBoundingClientRect(), H = window.innerHeight; if (r.bottom > H - 90 || r.top < 70) x.scrollIntoView({ block: 'center' }); } // clear of what is fixed to the top and foot of the screen
function padMenu(sc, now, hit, dn, ls) {
  const id = sc === document.body ? 'menu' : sc.id, a = document.activeElement, cur = a && a !== document.body && sc.contains(a) && a !== sc ? a : null, green = now - padScopeAt > (id === 'over' ? 900 : 250); // a match's last mashed press is not a Play again
  if (id === 'coach') { if (green && (hit(PADB.A) || hit(PADB.B) || hit(PADB.START))) dismissCoach(); return; }
  if (hit(PADB.B) && green) { const o = openSheets(); if (o.length) closeSheet(o[o.length - 1]); else if (id === 'shop') showShop(false); else if (id === 'paused') { if ($('frow').classList.contains('hid')) togglePause(); else ffAsk(false); } else if (id === 'over') $('back').click(); return; }
  if (hit(PADB.START) && green) { if (id === 'menu') $('go').click(); else if (id === 'paused') togglePause(); else if (id === 'over') $('again').click(); else if (id === 'shop') showShop(false); else if (id === 'vs') padTap(sc); return; }
  if (id === 'shop' && hit(PADB.UP) && !cur) { padFocus(padAll(sc)[0]); return; }
  if (hit(PADB.LB) || hit(PADB.RB)) { const t = Array.prototype.slice.call(sc.querySelectorAll('.tabs button')); if (t.length) { const i = t.findIndex(function (x) { return x.classList.contains('on'); }), n = t[(i + (hit(PADB.RB) ? 1 : t.length - 1)) % t.length]; if (n) n.click(); } return; }
  if (hit(PADB.A) && green) { if (cur) { if (cur.matches('input[type=text],input[type=search],textarea')) cur.focus(); else cur.click(); } else if (id === 'vs') padTap(sc); else padFocus(padFirst(sc)); return; }
  // one step at once, then after a pause a run of them
  const D = dn(PADB.UP) ? 'u' : dn(PADB.DOWN) ? 'd' : dn(PADB.LEFT) ? 'l' : dn(PADB.RIGHT) ? 'r' : ls[2] > 0.5 ? (Math.abs(ls[0]) > Math.abs(ls[1]) ? (ls[0] > 0 ? 'r' : 'l') : ls[1] > 0 ? 'd' : 'u') : '';
  if (!D) { padDir = ''; return; } if (D === padDir) { if (now < padRep) return; padRep = now + 95; } else { padDir = D; padRep = now + 340; }
  if (cur && cur.matches('input[type=range]') && (D === 'l' || D === 'r')) { cur[D === 'r' ? 'stepUp' : 'stepDown'](); cur.dispatchEvent(new Event('input', { bubbles: true })); return; }
  padFocus(cur ? padNext(sc, cur, D) : padFirst(sc));
}
function padTap(v) { if (v.onpointerdown) v.onpointerdown({ preventDefault: function () { } }); }
function padFirst(sc) { const id = { over: 'again', paused: 'resume' }[sc.id] || (sc === document.body ? 'go' : ''), f = id && $(id); return f && !f.closest('.hid') ? f : padAll(sc)[0]; }
// The nearest one that way: straight ahead counts for more than near, and overlapping it sideways counts as straight ahead.
function padNext(sc, cur, D) {
  const r = cur.getBoundingClientRect(), v = D === 'u' || D === 'd', sg = D === 'd' || D === 'r' ? 1 : -1; let best = null, bs = 1e9;
  padAll(sc).forEach(function (x) { if (x === cur || cur.contains(x) || x.contains(cur)) return; const q = x.getBoundingClientRect();
    const ahead = v ? (sg > 0 ? q.top - r.bottom : r.top - q.bottom) : (sg > 0 ? q.left - r.right : r.left - q.right), mid = sg * (v ? q.top + q.height / 2 - r.top - r.height / 2 : q.left + q.width / 2 - r.left - r.width / 2);
    if (mid <= 2 || ahead < -Math.min(v ? r.height : r.width, v ? q.height : q.width) * 0.5) return;
    const gap = v ? Math.max(0, q.left - r.right, r.left - q.right) : Math.max(0, q.top - r.bottom, r.top - q.bottom), off = Math.abs(v ? q.left + q.width / 2 - r.left - r.width / 2 : q.top + q.height / 2 - r.top - r.height / 2);
    const s = Math.max(0, ahead) + gap * 3 + off * 0.25; if (s < bs) { bs = s; best = x; } });
  return best;
}

// ----- vibration -----
// A phone's motor (Android; iPhones have none for web pages) or the controller's: strong 0 to 1, and how long in ms.
let buzAt = 0, buzP = 0; const buz = { S: null, hp: 0, dead: false, kos: 0, ult: 0 };
function buzz(p, ms, twice) {
  if (!st.vib || document.hidden) return; const now = performance.now(); if (now - buzAt < 90 && p <= buzP) return; buzAt = now; buzP = p;
  if (padOn) { const g = padList().find(function (x) { return x.index === padLast; }), v = g && g.vibrationActuator; if (v && v.playEffect) { try { const r = v.playEffect('dual-rumble', { duration: ms, strongMagnitude: Math.min(1, p), weakMagnitude: Math.min(1, p * 0.7) }); if (r && r.catch) r.catch(function () { }); } catch (e) { } } return; }
  if (lastIn === 'touch' && navigator.vibrate) { try { const m = Math.max(6, Math.round(ms * (0.25 + p * 0.45))); navigator.vibrate(twice ? [m, 45, m] : m); } catch (e) { } }
}
// Once a frame in a match: big hits you take, your knock-outs, your fall, and your Ultimate coming ready and going off.
function buzzFrame(H) {
  const B = buz, u = H.ultOn ? H.ult : 0; if (B.S !== S) { B.S = S; B.hp = H.hp; B.dead = H.dead; B.kos = H.kos; B.ult = u; return; } // a new match
  if (H.dead !== B.dead) { if (H.dead) buzz(1, 420); B.dead = H.dead; B.hp = H.hp; } else if (H.hp > B.hp) B.hp = H.hp;
  if (!H.dead && H.hp < B.hp) { const f = (B.hp - H.hp) / H.mhp; if (f > 0.045) buzz(Math.min(0.9, 0.2 + f * 2.6), 70 + f * 500); B.hp = H.hp; }
  if (H.kos > B.kos) { B.kos = H.kos; buzz(0.7, 170, true); }
  if (u >= 100 && B.ult < 100) buzz(0.3, 90); else if (u < 40 && B.ult >= 100) buzz(0.85, 260); B.ult = u;
}

// ----- turned on -----
function padLoop(now) { if (!padRun) return; requestAnimationFrame(padLoop); padPoll(now); }
window.addEventListener('gamepadconnected', function () { if (!padRun) { padRun = true; requestAnimationFrame(padLoop); } });
window.addEventListener('gamepaddisconnected', function () { if (padList().length) return; const was = padOn; padRun = false; padUse(false); padLast = null; padWas = []; if (was && S && !S.over && !paused) { togglePause(); toast('Controller disconnected', 200); } }); // a dead battery pauses the match
window.addEventListener('pointerdown', function (e) { if (e.isTrusted && padOn) padUse(false); }, true);
window.addEventListener('keydown', function (e) { if (e.isTrusted && padOn) padUse(false); }, true);
