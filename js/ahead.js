'use strict';
// ===== The next match, made ready on the menu (v137) =====
// Until v137 nothing of a match was fetched before Play was pressed, so on a phone's connection the VS screen waited for
// the Pokémon and the match began before its effects and icons were in, while the line had stood idle all the time you
// spent choosing. Now, once the choice has settled, the menu draws the teams the next match will have and fetches at low
// priority what it will need: the pictures every match uses, the teams' sheets, the minions and the camps, then the teams'
// evolutions. Play then takes those teams, drawn the same way as ever, so nothing about a match is different but the wait.
// It also means that once the menu has been open a little while, a whole match is kept on the device for playing offline.
// With the browser's data saver on, nothing is fetched ahead.
const AHEAD_PFX = ['hit', 'charge', 'land', 'crit', 'heal', 'poof', 'lvlup', 'beam0', 'beam1', 'sleep'], AHEAD_MAX = 5; // the effects any match plays; and how many times teams are drawn between two matches, so trying every mode costs little
let AHEAD = null, aheadT = 0, aheadN = 0, aheadQ = [], aheadB = 0;
// The choice the teams are drawn for. Your own Pokémon isn't part of it: trying another keeps the rest of the match.
function aheadKey(M) { return [M.map, M.mode || '', M.size, M.role || '', M.brawl ? 'brawl' : ''].join('|'); }
// Teams drawn but not played are remembered per choice, so opening the menu again fetches nothing new and, offline, the
// match that was made ready is the one you get.
const AHEAD_KEY = 'pokerift-ahead';
function aheadKept() { try { return JSON.parse(localStorage.getItem(AHEAD_KEY)) || {}; } catch (e) { return {}; } }
function aheadKeep(key, T) { try { const K = aheadKept(); if (T) K[key] = T; else delete K[key]; localStorage.setItem(AHEAD_KEY, JSON.stringify(K)); } catch (e) { } }
function aheadFits(T, M) { // the right sizes, lines that exist, none of them yours
  const ok = function (a, n) { return Array.isArray(a) && a.length === n && a.every(function (p) { const L = p && LBYDEX[p.base]; return !!L && !!L.paths[p.path]; }); };
  if (!T || !ok(T.blue, M.size) || !ok(T.red, M.mode === 'survival' ? 0 : M.size)) return false; if (M.brawl) return true;
  T.blue[0] = st.pick; return !T.blue.slice(1).concat(T.red).some(function (p) { return p.base === st.pick.base; });
}
function aheadTake(M) { // the teams drawn for this choice, or null
  const A = AHEAD, key = aheadKey(M); aheadStop(); if (!A || A.key !== key || !aheadFits(A.teams, M)) return null; aheadKeep(key, null); return A.teams;
}
function aheadStop() { clearTimeout(aheadT); aheadQ = []; AHEAD = null; aheadN = 0; }
function aheadSoon() { clearTimeout(aheadT); if (!S) aheadT = setTimeout(aheadGo, 1500); }
function dataSaver() { const c = navigator.connection; return !!(c && c.saveData); }
function aheadGo() {
  if (S || typeof mode !== 'function') return;
  if (document.readyState !== 'complete' || document.hidden || scBusy || scQ.length) { aheadSoon(); return; } // the menu's own pictures come first
  const M = mode(), key = aheadKey(M); if (AHEAD && AHEAD.key === key && aheadFits(AHEAD.teams, M)) return;
  const old = aheadKept()[key], had = aheadFits(old, M);
  if (cutOff()) { keptScan().then(function () { if (S || aheadKey(mode()) !== key) return; AHEAD = { key: key, teams: had ? keptOnly(old, M) : drawTeams(M) }; }); return; }
  if (dataSaver() || (!had && aheadN >= AHEAD_MAX)) { AHEAD = null; return; }
  if (!had) aheadN++; AHEAD = { key: key, teams: had ? old : drawTeams(M) }; aheadKeep(key, AHEAD.teams); aheadQ = [];
  const add = function (dex) { if (dex && !(SC[dex] && SC[dex].st === 1)) aheadQ.push(function () { return scKeepSix(dex); }); }, T = AHEAD.teams, all = T.blue.concat(T.red).map(function (p) { const L = LBYDEX[p.base]; return L ? L.paths[p.path] || L.paths[0] : []; });
  aheadQ.push(function () { icoLoad(); }); AHEAD_PFX.forEach(function (k) { if (PFX[k]) aheadQ.push(function () { return aheadPic(PFX_IMG[PFX[k].s]); }); });
  all.forEach(function (pa) { if (pa[0]) add(pa[0][0]); }); if (M.mode !== 'duel' && M.mode !== 'hill') { const m = {}; if (M.mode !== 'survival') MINION.forEach(function (l) { l.forEach(function (d) { m[d] = 1; }); }); (MAPS[M.map].camps || []).forEach(function (c) { m[c.dex] = 1; }); Object.keys(m).forEach(function (d) { add(+d); }); }
  all.forEach(function (pa) { pa.slice(1).forEach(function (e) { add(e[0]); }); });
  while (aheadB < 3 && aheadQ.length) { aheadB++; aheadNext(); }
}
function aheadNext() {
  if (S || !aheadQ.length) { aheadB--; return; }
  Promise.resolve(aheadQ.shift()()).catch(function () { }).then(function () { if (scQ.length) setTimeout(aheadNext, 400); else aheadNext(); });
}
function aheadPic(f) { return new Promise(function (ok) { const im = new Image(); im.fetchPriority = 'low'; im.onload = im.onerror = function () { ok(); }; im.src = 'img/' + f + (window.PR_REV && PR_REV[f] ? '?v=' + PR_REV[f] : ''); }); }
// A Pokémon's AnimData.xml and the sheets a match starts with, into the cache, not unpacked (4.5 MB of memory each).
function scKeepSix(dex) { const dir = spDir(dex), v = spV(dex); return Promise.all(['AnimData.xml'].concat(scFiles(dex).map(function (f) { return f + '-Anim.png'; })).map(function (f) { return scAsset(dir + f + v, true); }).concat(scAsset(portrait(dex), true))); }

// ----- the teams of a match -----
function drawTeams(M) {
  const n = M.size, taken = new Set(M.brawl ? [] : [st.pick.base]), roles = M.rift ? (ROLES[n] || ROLES[5]) : null;
  const T = M.mode === 'survival' ? { blue: [st.pick].concat(cpuPicks(n - 1, taken)), red: [] } : M.brawl ? { blue: cpuPicks(n, taken), red: cpuPicks(n, taken) } : { blue: [st.pick].concat(cpuPicks(n - 1, taken, roles && roles.filter(function (r) { return r !== M.role; }))), red: cpuPicks(n, taken, roles) };
  return cutOff() ? keptOnly(T, M) : T;
}
// Offline (or when this site's downloads have begun to fail), the CPU's Pokémon are picked from those whose art this device
// keeps, as far as they go: until v137 an offline match drew its teams from all 500 lines, and they showed as coloured discs.
let KEPT = null, keptP = null; // the folders with sheets in the cache
function cutOff() { return navigator.onLine === false || netBack[location.host] > 0; }
function keptScan() {
  if (!keptP) keptP = assetCache().then(function (c) { return c ? c.keys() : []; }).then(function (ks) { KEPT = new Set(); ks.forEach(function (k) { const m = /\/((?:sc|cross)\/sprite\/.+\/)(?:Walk|Idle)-Anim\.png/.exec(k.url); if (m) KEPT.add(m[1]); }); }).catch(function () { }).then(function () { keptP = null; });
  return keptP;
}
function keptOnly(T, M) { return KEPT ? keptTeams(T, LINES, lineKept, M.brawl ? 0 : 1, Math.random) : T; }
function lineKept(path) { return path.every(function (e) { return KEPT.has(spDir(e[0])); }); }
// T with each pick from the from-th blue one on that isn't kept swapped for one that is, no line twice; a match short of kept ones leaves the rest.
function keptTeams(T, lines, kept, from, rand) {
  const by = {}, taken = {}, pool = []; lines.forEach(function (L) { by[L.m.dex] = L; });
  const has = function (p) { const L = by[p.base]; return !!L && kept(L.paths[p.path] || L.paths[0]); };
  T.blue.concat(T.red).forEach(function (p, i) { if (i < from || has(p)) taken[p.base] = 1; });
  lines.forEach(function (L) { const ok = L.paths.map(function (p, i) { return i; }).filter(function (i) { return kept(L.paths[i]); }); if (ok.length && !taken[L.m.dex]) pool.push({ base: L.m.dex, path: ok[(rand() * ok.length) | 0] }); });
  const swap = function (a, f) { return a.map(function (p, i) { return i < f || has(p) || !pool.length ? p : pool.splice((rand() * pool.length) | 0, 1)[0]; }); };
  return { blue: swap(T.blue, from), red: swap(T.red, 0) };
}
if (typeof window !== 'undefined' && window.addEventListener) {
  if (navigator.onLine === false) keptScan();
  window.addEventListener('offline', function () { aheadStop(); keptScan().then(aheadSoon); });
  window.addEventListener('online', function () { aheadStop(); aheadSoon(); });
}
if (typeof module !== 'undefined') module.exports = { keptTeams: keptTeams };
