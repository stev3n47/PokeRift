'use strict';
// ===== Notes and tips (v145) =====
// A line at the bottom of the screen during a match: a small picture of what it is about (your move, the item, the button to
// press), a few words in the game's lettering and, if need be, a few more under them. A tip lights up the button it speaks
// of. (Until v145: sentences in a grey box, two lines of them over the fight.)
// o: { d: the smaller words under it, i: the picture, tip: a tip, at: the button to light up }. The picture: { mv } a move,
// { item } a held item, { btn } what is on a button, { dex } a Pokémon, or the name of one of the banners' (js/icons.js BICO).
function toast(s, ticks, o) { TOASTQ.push(Object.assign({ s: s, ms: (ticks || 110) * 16 }, o)); }
let noteBtn = null, noteT = 0;
function notePic(i) {
  const s = el('i', 'ni'); if (typeof i === 'string') { const q = bico(i, i === 'gem' ? '#8fe3ff' : '#ffd23f'), c = q.cloneNode(); c.getContext('2d').drawImage(q, 0, 0); s.appendChild(c); }
  else if (i.mv) { const c = el('canvas'); s.appendChild(c); s.style.setProperty('--c', TCOL[i.mv.t]); icoDraw(c, i.mv, [], null); }
  else if (i.item) s.appendChild(itemIcon(i.item)); else if (i.dex) s.appendChild(pimg(i.dex));
  else if (i.btn) { const b = $(i.btn), q = b && b.querySelector('svg,.ic canvas,.ic img'); if (q) { const c = q.cloneNode(true); if (q.tagName === 'CANVAS') c.getContext('2d').drawImage(q, 0, 0); s.appendChild(c); } }
  return s.firstChild ? s : null;
}
function noteLight(id) { clearTimeout(noteT); if (noteBtn) noteBtn.classList.remove('here'); noteBtn = id ? $(id) : null; if (noteBtn) { noteBtn.classList.add('here'); noteT = setTimeout(noteLight, 4200); } }
function noteShow(b, x) {
  b.textContent = ''; const p = x.i && notePic(x.i), t = el('div'); if (p) b.appendChild(p); t.appendChild(el('b', '', x.s)); if (x.d) t.appendChild(el('span', '', x.d)); b.appendChild(t);
  b.classList.toggle('tip', !!x.tip); b.classList.remove('nin'); void b.offsetWidth; b.classList.add('nin'); noteLight(x.at || '');
}
// The move of yours called n, to show its picture.
function myMove(H, n) { return H.mv.concat([H.ultMv]).find(function (m) { return m && m.n === n; }) || MOVES.find(function (m) { return m.n === n; }) || null; }
// ----- tips while you play, at the moment they help -----
// Each is shown at most three times ever (the save counts them), one at a time and at least 25 s apart, never in the first 5 s.
let hintAt = 0, hintChk = 0;
function hint(k, s, d, i, at) { const c = st.hints || (st.hints = {}), n = c[k] | 0; if (n >= 3) return false; c[k] = n + 1; hintAt = S.t + 25 * 60; toast(s, 280, { d: d, i: i, tip: true, at: at }); save(); return true; }
function hints(H) {
  if (paused || S.over || S.t < hintChk || S.t < 5 * 60 || S.t < hintAt) return; hintChk = S.t + 30; const key = kbTips();
  const foe = S.mons.some(function (m) { return m.team !== H.team && !m.dead && !hidden(S, H.team, m) && hyp(m.x - H.x, m.y - H.y) < 560; });
  if (!H.dead && H.hp < H.mhp * 0.3 && !inBase(H, H.team) && !foe && hint('recall', 'Low on HP?', (key ? 'Press ' + K('b') : 'Tap the house') + ', then stand still for 3 s to go home', { btn: 'rec' }, 'rec')) return;
  if (!H.dead && !(H.biCd > 0) && H.hp < H.mhp * 0.5 && S.t - H.lastHurt < 60 && hint('item', BITEMS[H.bi].n + ' is ready', (key ? K('t') + ': ' : '') + BITEMS[H.bi].d, { btn: 'itb' }, 'itb')) return;
  if (!H.dead && S.structs.some(function (s) { return !s.dead && s.team !== H.team && s.tgt === H.id; }) && hint('tower', 'The tower is on you', 'Let your minions walk in first', 'tower')) return;
  if (H.ultOn && H.ult >= 100 && hint('ult', 'Ultimate ready', 'Your strongest move: save it for a fight', { mv: H.ultMv }, 'm2')) return;
  const cheap = ITEMS.some(function (it) { const c = itemCost(H, it.k); return c && c <= H.coin; });
  if (cheap && canShop(H, S) && !st.abuy && hint('shop', '₽' + H.coin + ' to spend', 'The shop sells at base and while you are out', 'coin', 'shopb')) return;
  if (!H.dead && S.t > 20 * 60 && hint('aim', key ? 'Aim your moves' : 'Drag a move to aim it', padOn ? 'Hold LB and push the right stick, then let go' : key ? 'Point the mouse where you want it, then press ' + K('q') : 'A quick tap fires at the nearest enemy', { mv: H.mv[0] }, 'm0')) return;
  if (MAP.river && H.role === 'jungle' && hint('smite', 'Finish it with Smite', (key ? K('v') + ': c' : 'C') + 'oins, and your companion grows', { btn: 'smb' }, 'smb')) return;
}
