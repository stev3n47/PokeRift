'use strict';
// ===== Knocked out (v145) =====
// The card while you wait to come back: who did it, larger than the rest and in the colour of their team; the damage of your
// last ten seconds, a bar for each who dealt it, cut into their moves in the colours of the moves' types; and a meter that
// fills as you come back. (Until v145: a page of text in a box.)
const KO_ROWS = 3;
// The damage in log L in the ten seconds before tick t, by who dealt it, most first: { n: who, d: damage, mv: [[move, damage], ...] most first }.
function koTally(L, t) {
  const by = {}, out = []; L.forEach(function (e) { if (t && t - e.t > 600) return; let g = by[e.n]; if (!g) out.push(g = by[e.n] = { n: e.n, d: 0, m: {} }); g.d += e.d; const k = e.mn || ''; g.m[k] = (g.m[k] || 0) + e.d; });
  out.forEach(function (g) { g.mv = Object.keys(g.m).map(function (k) { return [k, g.m[k]]; }).sort(function (a, b) { return b[1] - a[1]; }); delete g.m; }); return out.sort(function (a, b) { return b.d - a.d; });
}
// The colour of a move: its type's.
function koCol(who, mn) {
  if (mn === 'Burn') return TCOL.fire; if (mn === 'Poison') return TCOL.poison; const u = S.mons.find(function (m) { return m.M.name === who; }), o = u && u.mv.concat([u.ultMv]).find(function (m) { return m && m.n === mn; }) || MOVES.find(function (m) { return m.n === mn; });
  return o && TCOL[o.t] || (u && mn === 'Attack' && TCOL[u.ty[0]]) || '#8d9bc4';
}
function koFace(n, tm) { const s = feedSide(n, tm); s.removeChild(s.lastChild); s.className = 'kof ' + s.className; return s; } // their portrait, or a small picture for a tower, minions and the wild
function drawRecap(H) {
  const ko = H.ko || {}, L = koTally(H.log, ko.t), r = $('recap'), top = L[0] && L[0].d || 1, tm = function (n) { const u = S.mons.find(function (m) { return m.M.name === n; }); return u ? u.team : n === 'Tower' || n === 'Enemy base' || n === 'Minions' ? 1 - H.team : 2; };
  const w = $('kow'); w.textContent = ''; w.appendChild(koFace(ko.n || 'Wild', tm(ko.n))); setTxt('deadby', ko.n ? 'by ' + ko.n : ''); r.textContent = '';
  L.slice(0, KO_ROWS).forEach(function (g) {
    const d = el('div'), bar = el('u'), f = g.d / top; d.title = g.n + ': ' + g.mv.map(function (m) { return (m[0] || 'Damage') + ' ' + m[1]; }).join(', '); d.appendChild(koFace(g.n, tm(g.n)));
    g.mv.slice(0, 4).forEach(function (m) { const i = el('i', '', f * m[1] / g.d > 0.3 ? m[0] : ''); i.style.width = (f * m[1] / g.d * 100).toFixed(1) + '%'; i.style.setProperty('--c', koCol(g.n, m[0])); bar.appendChild(i); });
    if (f < 0.55 && !bar.textContent && g.mv[0][0]) bar.appendChild(el('small', '', g.mv[0][0])); // a short bar has the name beside it
    d.appendChild(bar); d.appendChild(el('em', '', String(g.d))); r.appendChild(d); });
  setTxt('deadl', ko.lost ? 'Dropped ' + ko.lost + ' ◆' : ''); hc.kob = -1;
}
// A move's name that its piece of the bar has no room for (v165: it was cut off mid-word, "ENERGY BAL"): as many of its
// words as fit, or none. wide(s): whether s is too long for it.
function koWord(name, wide) { let w = name; while (w && wide(w)) w = w.indexOf(' ') < 0 ? '' : w.slice(0, w.lastIndexOf(' ')); return w.length > 2 ? w : ''; }
function koFit() { $('recap').querySelectorAll('i').forEach(function (i) { const n = i.textContent; if (n && i.clientWidth) i.textContent = koWord(n, function (s) { i.textContent = s; return i.scrollWidth > i.clientWidth; }); }); }
// Each time the HUD is brought up to date: the seconds left and the meter, in 20 steps.
function koTick(H) {
  const s = Math.ceil(H.respawn / 60), all = Math.max(1, H.ko && H.ko.wait || H.respawn), n = Math.max(0, Math.min(20, Math.round((1 - H.respawn / all) * 20))), e = $('deadt');
  if (hc.kos !== s) { hc.kos = s; e.textContent = s; e.classList.toggle('near', s <= 3); e.classList.remove('tick'); void e.offsetWidth; e.classList.add('tick'); } if (hc.kob !== n) { if (hc.kob === -1) koFit(); hc.kob = n; $('kom').style.setProperty('--n', n); }
}
if (typeof module !== 'undefined') module.exports = { koTally: koTally, koWord: koWord };
