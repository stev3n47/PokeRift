'use strict';
// Keeps a match smooth (v128): warms up behind the VS screen what a match would otherwise make in the frame it is first
// needed, and, on a device that can't hold 60 drawings a second, leaves out the finest decoration until it can.
// ----- the warm-up -----
// WQ: small jobs, a millisecond or two each on a slow phone: every bend of the 3D trees and stones standing on this map,
// the towers at each stage of damage, their crystals at each turn, the banners' icons, and the save's table of the game's own data. The moves' paint has its own queue
// (main.js mLookQ). frame() runs them for as long as warmMs() allows; the VS screen waits for them a moment (vsScreen).
// The jobs the first picture of the match needs come first, WQn of them, and it is drawn, still behind the VS screen, once
// they are done (vsDraw, v144). Before that it was drawn as the VS screen came up, with nothing made yet: every tower, statue
// and tree of the base in one go, and a slow phone stood still for over a second as you tapped Play. Most of them are made
// before that, in idle moments on the menu (menuWarm). vsRush: you tapped to skip the VS screen, so they take bigger bites.
let WQ = [], WQi = 0, WQn = 0, vsDrew = false, vsRush = false, MWQ = [];
// What stands within hw and hh of (x, y), where a match on map starts: its towers, statues, trees and stones, each tree at the lean it has from there.
function viewJobs(map, stk, x, y, hw, hh, add, later) {
  const near = function (o) { return Math.abs(o.x - x) < hw && Math.abs(o.y - y) < hh; }; towersWarm(map, near, add, later); if (!stackOn() || !stk) return;
  const had = {}, want = function (m, k) { k = clamp(k, -STK.MAXT, STK.MAXT); const id = m.id + ':' + k; if (!had[id]) { had[id] = 1; add(function () { STK.render(m, k); }); } };
  if (map.structDefs[0].length) crysSets(0).slice(0, CRYS_SZ.length).forEach(function (q) { add(function () { STK.render(STK.crysFrame(q[0], q[1], q[2], 0), 0); }); });
  stk.forEach(function (p) { if (near(p)) want(p.m, Math.round((p.x - x) * 0.5 * p.m.h * STK_LEAN + (p.ln || 0))); });
}
// Do the first job of Q, or a part of it (AGAIN). False: it can only wait for another thread (WAIT), and goes to the back.
function jobNext(Q) { const j = Q[0], r = j(); if (r === AGAIN) return true; Q.shift(); if (r === WAIT) Q.push(j); return r !== WAIT; }
// On the menu, once the chosen map is painted: the same, in idle moments, a job or a few at a time.
function menuWarm(map, B) {
  const b = map.bases[0], Q = MWQ = []; viewJobs(map, B.stk, b.x, b.y, 1300, 900, function (j) { Q.push(j); }, function () { });
  const idle = function (d) { if (S || MWQ !== Q) return; const t0 = performance.now(), ms = d && d.timeRemaining ? Math.min(10, d.timeRemaining()) : 6; while (Q.length && jobNext(Q) && performance.now() - t0 < ms); if (Q.length) next(); };
  const next = function () { if (typeof requestIdleCallback === 'function') requestIdleCallback(idle, { timeout: 1200 }); else setTimeout(idle, 40); }; if (Q.length) next();
}
function warmStart() {
  const late = [], add = function (j) { WQ.push(j); }, H = S.human || MAP.bases[0]; vsDrew = false; WQ = []; WQi = 0; WQ.push(padsStart);
  viewJobs(MAP, bg && bg.stk, H.x, H.y, vw / 2 / zoom + 260, vh / 2 / zoom + 340, add, function (j) { late.push(j); });
  WQn = WQ.length; WQ.push(function () { snapReg(); }); fxWarm(add); if (S) S.mons.forEach(function (u) { dropWarm(u, add); }); ['#ffd23f', '#8fd0ff', '#ff8a8a'].forEach(function (c) { Object.keys(BICO).forEach(function (k) { WQ.push(function () { bico(k, c); }); }); }); // the banners' icons (v130)
  // every tower's picture, whole and with each stage of its damage, the braziers' fire and the banners' cloth (js/towers.js):
  // each was made as it first came into view, a freeze of 20 to 130 ms on a computer, and the longest single one in a match
  late.forEach(add);
  if (!stackOn() || !bg) return;
  const ms = new Set(), half = scW / PXN / 2; (bg.stk || []).forEach(function (p) { ms.add(p.m); });
  if (S.units.some(isStruct)) for (let i = 0; i < STK.CFR; i++) crysSets(S.human.team).forEach(function (q) { WQ.push(function () { STK.render(STK.crysFrame(q[0], q[1], q[2], i), 0); }); });
  // the smallest leans first: they are the ones in the middle of the screen
  for (let k = 0; k <= STK.MAXT; k++) ms.forEach(function (m) { if (k > Math.ceil(half * m.h * STK_LEAN) + (m.sway ? 3 : 0)) return; WQ.push(function () { STK.render(m, k); }); if (k) WQ.push(function () { STK.render(m, -k); }); });
}
// Behind the VS screen: is this frame's picture to be drawn? Once, as soon as what it needs is made, and now and then after.
function vsDraw() { if (vsDrew) return !(++coverN % 40); if (WQi < WQn) return false; vsDrew = true; coverN = 0; return true; }
function warmLeft() { return WQ.length - WQi + (typeof mLookQ === 'undefined' ? 0 : mLookQ.length); }
function warmRun(ms) {
  const t0 = performance.now(), vs = paused && !$('vs').classList.contains('hid');
  do { if (vs && !vsDrew) { if (WQi < WQn) { const r = WQ[WQi](); if (r === WAIT) return; if (r !== AGAIN) WQi++; continue; } return; } // the first picture's own, then the picture, by itself in its frame
    const n = mLookQ.length; if (n) mLookWarm(); if (mLookQ.length < n) continue; // a layer painted; none, if their pictures aren't in yet
    if (WQi >= WQ.length) { if (WQ.length) { WQ = []; WQi = 0; } return; } const r = WQ[WQi](); if (r === AGAIN) continue; if (r === WAIT) { WQ.push(WQ[WQi++]); return; } WQi++; } while (performance.now() - t0 < ms);
}
// ----- the map, painted ahead -----
// Painting the Rift takes a computer half a second and a slow phone some seconds, and until v128 the page stood still for
// it between Play and the VS screen. Now it is painted in slices: on the menu, in idle moments, for the map chosen there;
// and whatever is left of it behind the VS screen, which comes up at once.
let BAKE = null, bakeT = 0, bakeAgain = false; // bakeAgain: 3D trees switched during a match, so its map is painted again
function* bakeGen(map) { while (STK.one()) yield; return map.id === 'arena' ? yield* bakeArena() : yield* bakeLand(); } // the models first, one at a time
function bakeFor(map) { const sk = stackOn(); if (!BAKE || BAKE.map !== map || BAKE.sk !== sk) { if (BAKE) brushStop(BAKE.br); BAKE = { map: map, sk: sk, it: bakeGen(map), c: null, br: bakeNow ? null : brushStart(map) }; if (bakeNow) masonMore(); else masonStart(map); } return BAKE; } // br: the ground, on a thread of its own (js/brush.js)
// Paint for ms (at least one slice). The painters read the map from MAP, which on the menu may be the last match's.
function bakeStep(B, ms) {
  const was = MAP, t0 = performance.now(); MAP = B.map; bakeNow = ms === Infinity;
  try { while (!B.c) { const r = B.it.next(); if (r.done) { B.c = r.value; B.c.map = B.map.id; } else if (r.value === WAIT) { waitJob(B, t0, ms); break; } else if (performance.now() - t0 >= ms) break; } } finally { MAP = was; bakeNow = false; }
  return !!B.c;
}
// While the ground is still being painted on its thread (js/brush.js), the page makes what the match's first pictures need and
// that doesn't stand on it: the towers near where it starts and their crystals, then every other tower (v146: it only waited).
function waitJob(B, t0, ms) {
  if (!B.jobs) { const Q = B.jobs = [], late = [], b = B.map.bases[0]; viewJobs(B.map, [], b.x, b.y, 1300, 900, function (j) { Q.push(j); }, function (j) { late.push(j); }); late.forEach(function (j) { Q.push(j); }); }
  while (B.jobs.length && performance.now() - t0 < ms && jobNext(B.jobs));
}
function bakeUse(B) { bg = B.c; BAKE = null; }
function bakeGo(ms) { // the match's map
  const B = bakeFor(MAP); if (!bakeStep(B, ms)) return false; bakeUse(B); warmStart(); return true;
}
function bakeSwap(ms) { const B = bakeFor(MAP); if (bakeStep(B, ms)) { bakeAgain = false; bakeUse(B); if (paused) warmStart(); } }
function bakeSoon() { clearTimeout(bakeT); bakeT = setTimeout(bakeAhead, 500); } // the map chosen on the menu, once the choice has settled
function bakeAhead() {
  if (S || typeof mode !== 'function') return; const M = mode(), map = MAPS[hasOwn(MODE_MAP, M.mode || '') && M.map !== 'rift' ? MODE_MAP[M.mode] : M.map]; if (!map || bg && bg.map === map.id) return;
  const B = bakeFor(map), idle = function (d) { if (S || BAKE !== B) return; if (bakeStep(B, d && d.timeRemaining ? Math.min(12, d.timeRemaining()) : 8)) { bakeUse(B); menuWarm(map, bg); } else later(); };
  const later = function () { if (typeof requestIdleCallback === 'function') requestIdleCallback(idle, { timeout: 1200 }); else setTimeout(idle, 40); }; later();
}
// ----- automatic quality -----
// QL: 0 everything. 1: no reflections, glints, butterflies or drifting motes; slower waves and minimap. 2: also no cloud
// shadows, light shafts or birds, half the particles and grass blades, no glow on the moves. 3: also no waves.
// What tells you something (outlines, bars, aims, zones, the moves themselves) is never touched.
const QMAX = 3, QWIN = 90; let QL = 0, QS = null, qIv = [], qWk = 0, qLast = 0;
function qNew(lv) { return { lv: lv || 0, n: 0, bad: 0, up: false, fail: 0, probe: 0, from: 0, cap: false }; }
// Judge one stretch of QWIN drawings: iv the mean time between them, wk the page's own share of it, jit how uneven they
// were (the 90th hundredth less the 10th), all in ms. Two slow stretches in a row take a step down; a long good one, with
// time to spare, a step back up, and each time that turns out too much the next try waits twice as long. Slow yet even,
// with little work: a battery saver holding the screen to 30, or a graphics chip at its limit. Leaving everything out
// once tells which: if it was no faster, all of it comes back and stays.
function qJudge(Q, iv, wk, jit) {
  Q.n++; const slow = iv > 19.6;
  if (Q.probe) { if (iv > Q.probe * 0.87) { Q.lv = Q.from; Q.cap = true; } Q.probe = 0; Q.n = 0; return Q.lv; }
  if (!slow) { Q.bad = 0; if (Q.lv > 0 && iv < 17.6 && wk < 7.5 && Q.n >= 12 << Q.fail) { Q.lv--; Q.up = true; Q.n = 0; } return Q.lv; }
  if (wk < 9 && jit < 5) { if (!Q.cap && Q.lv < QMAX) { Q.probe = iv; Q.from = Q.lv; Q.lv = QMAX; Q.n = 0; } return Q.lv; }
  if (++Q.bad >= 2 && Q.lv < QMAX) { Q.bad = 0; if (Q.up && Q.n <= 6) Q.fail = Math.min(4, Q.fail + 1); Q.up = false; Q.lv++; Q.n = 0; }
  return Q.lv;
}
function qStart() { QS = qNew(st.agfx === false ? 0 : Math.min(QMAX, st.ql || 0)); QL = QS.lv; qReset(); } // a device starts where its last match ended
function qEnd() { if (QS && st.agfx !== false && !QS.probe && st.ql !== QS.lv) { st.ql = QS.lv; save(); } }
function qReset() { qIv.length = 0; qWk = 0; qLast = 0; }
// After each drawing of a match being played: when it began, and the ms it took. A gap (the page was away, a pause) starts
// the stretch again, and the match's first seconds don't count.
function qFrame(now, work) {
  if (st.agfx === false) { QL = 0; return; } if (!QS) qStart();
  if (S.t < 180 || !qLast || now - qLast > 400) { qReset(); qLast = now; return; }
  qIv.push(now - qLast); qWk += work; qLast = now; if (qIv.length < QWIN) return;
  let sum = 0; for (let i = 0; i < QWIN; i++) sum += qIv[i]; qIv.sort(function (a, b) { return a - b; });
  QL = qJudge(QS, sum / QWIN, qWk / QWIN, qIv[Math.floor(QWIN * 0.9)] - qIv[Math.floor(QWIN * 0.1)]); qIv.length = 0; qWk = 0;
}
// Is this a quiet moment, when a frame a few milliseconds longer goes unseen? You are down, or no enemy is near.
function calmNow() {
  const H = S.human; if (H.dead) return true; if (H.cast || H.dash || H.air) return false;
  for (let i = 0; i < S.mons.length; i++) { const u = S.mons[i]; if (u.team !== H.team && !u.dead && Math.abs(u.x - H.x) < 520 && Math.abs(u.y - H.y) < 420) return false; } return true;
}
if (typeof module !== 'undefined') module.exports = { qNew: qNew, qJudge: qJudge, QMAX: QMAX };
