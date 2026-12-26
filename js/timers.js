'use strict';
// ===== The timers under the score (v144) =====
// What the match has coming: each boss, the weather, the other team's buffs, the hill's flag or the next wave, every one a
// small chip with its picture and how long. What is up or going on comes first, edged in gold (red for theirs), then the
// soonest. A chip hops as its boss comes up, and its numbers jump at each of the last ten seconds. (Before v144 they were a line of
// words, 'Snorlax is up · Sandstorm 56 s · Dragonite 0:29', two rows of it on a phone and right over the fight.)
const TK = { soon: 10, gap: 10, w: [62, 84], face: [20, 28] }; // the last seconds, each marked; a chip's width and its picture's side (screen pixels), on a phone and on a wide screen
const tk = { S: null, C: {}, key: '', say: '' };
function tkReset() { tk.S = null; tk.C = {}; tk.key = tk.say = ''; const b = $('boss'); b.textContent = ''; b.classList.add('hid'); }
// A boss's timer is worth showing: not Snorlax once Rayquaza has taken its den (or will before it returns), and Rayquaza
// only from two minutes before it comes.
function campShown(cp) { const b = cp.c.boss; if (cp.c.sz !== 'boss' || cp.gone) return false;
  if ((b === 'snorlax' || !b) && S.legendAt && cp.alive <= 0 && cp.at >= S.legendAt) return false;
  if (b === 'legend' && cp.alive <= 0 && cp.at - S.t > legOf(S).warn * 2) return false;
  return true; }
function tkTime(n) { return Math.floor(n / 60) + ':' + ('0' + n % 60).slice(-2); }
// The chips to show, the most pressing first: { id, dex or ico and c: its picture, n: for the order, b: what it reads,
// cl: its edge, say: in words, for a screen reader }.
function tkList() {
  const me = S.human.team, L = [], sec = function (t) { return Math.ceil((t - S.t) / 60); };
  if (S.mode === 'survival') { const n = S.hclear && S.hw < MODES.survival.waves ? Math.max(0, sec(S.hwAt)) : -1, nx = S.hw + 1, bs = HORDE.boss[nx];
    return [n >= 0 ? { id: 'w' + (bs || ''), dex: bs, ico: 'swords', c: '#ffd23f', n: n, b: tkTime(n), em: 'NEXT', cl: '', say: 'Wave ' + nx + (bs ? ' (' + BYDEX[bs].name + ')' : '') + ' in ' + n + ' s' } : { id: 'h', ico: 'ko', c: '#ff7a6a', n: -1, b: S.hleft + ' LEFT', cl: 'foe', say: S.hleft + ' left in wave ' + S.hw }]; }
  if (S.mode === 'hill') { const h = S.hill, o = h.own === me ? 0 : h.own === 1 - me ? 1 : h.own === 2 ? 2 : 3;
    return [{ id: 'f' + o, ico: 'flag', c: ['#58b0ff', '#ff5a4a', '#ffd23f', '#9aa6c8'][o], n: -1, b: ['YOURS', 'RED\'S', 'FIGHT!', 'OPEN'][o], em: 'TO ' + MODES.hill.win, last: true, cl: ['mine', 'foe', 'up', ''][o], say: 'Hill: ' + ['yours', 'red holds it', 'contested', 'nobody on it'][o] + ', first to ' + MODES.hill.win }]; }
  S.camps.forEach(function (cp, i) { if (!campShown(cp)) return; const nm = BYDEX[cp.c.dex].name, up = cp.alive > 0, n = up ? -1 : sec(cp.at); if (n > 90 && S.t < 60) return;
    L.push({ id: 'b' + i + cp.c.dex, dex: cp.c.dex, n: n, b: up ? 'UP' : tkTime(n), cl: up ? 'up' : '', say: nm + (up ? ' is up' : ' in ' + tkTime(n)) }); });
  const bc = MAP.camps.filter(function (c) { return c.sz === 'boss' && c.boss !== 'dragon'; })[0], eb = S.buff[1 - me] > S.t ? sec(S.buff[1 - me]) : 0, el2 = S.legend && S.legend[1 - me] > S.t ? sec(S.legend[1 - me]) : 0;
  if (eb && bc) L.push({ id: 'eb', dex: bc.dex, n: eb, b: tkTime(eb), cl: 'foe', say: 'Red has ' + BYDEX[bc.dex].name + '\'s buff for ' + eb + ' s' });
  if (el2) L.push({ id: 'el', dex: legOf(S).dex, n: el2, b: tkTime(el2), cl: 'foe', say: 'Red has ' + BYDEX[legOf(S).dex].name + '\'s blessing for ' + el2 + ' s' });
  const E = S.event; if (E) { const K = EVENTS.kinds[E.k], n = Math.max(0, sec(E.on ? E.until : E.at)); L.push({ id: 'e' + E.k, ico: E.k === 'payday' ? 'coin' : E.k, c: K.c, n: E.on ? -0.5 : n, b: tkTime(n), cl: E.on ? 'up' : '', say: K.n + (E.on ? ', ' + n + ' s left' : ' in ' + n + ' s') }); }
  return L.sort(function (a, b) { return a.n - b.n; });
}
// How many fit: between your panel and the minimap, or under the minimap when the phone is upright.
function tkFit() { const wide = vw >= 1000 && vh >= 560 ? 1 : 0, room = vw <= 700 && vh > vw ? Math.min(170, vw * 0.42) : Math.max(140, vw - 2 * Math.min(262, vw * 0.44) - 24); return Math.max(1, Math.floor((room + TK.gap) / (TK.w[wide] + TK.gap))); }
// A chip's picture, in whole screen pixels: a face cut from the middle of its portrait, or a small icon. dim: not here yet.
function tkPic(C, q) {
  const side = TK.face[vw >= 1000 && vh >= 560 ? 1 : 0], N = Math.round(side * dpr), c = C.pic, g = c.getContext('2d'), dim = !q.cl; c.width = c.height = N; g.imageSmoothingEnabled = false;
  g.fillStyle = '#1a2344'; g.fillRect(0, 0, N, N);
  if (q.dex) { const im = miniIcon(q.dex); C.wait = !im; if (im) { const k = Math.max(1, Math.round(N / 34)), w = im.width * k; g.drawImage(im, Math.round((N - w) / 2), Math.round((N - w) / 2), w, w); } }
  else { const im = bico(q.ico, q.c), k = Math.max(1, Math.floor(N / im.width)), w = im.width * k; g.drawImage(im, (N - w) >> 1, (N - im.height * k) >> 1, w, im.height * k); }
  if (dim) { g.fillStyle = 'rgba(16,22,48,.26)'; g.fillRect(0, 0, N, N); }
}
// Called with the rest of the HUD, a few times a second (main.js updateHud).
function drawBoss() {
  if (tk.S !== S) { tkReset(); tk.S = S; }
  const L = tkList().slice(0, tkFit()), b = $('boss'), key = L.map(function (q) { return q.id; }).join() + '|' + vw + 'x' + vh + dpr;
  if (tk.key !== key) { const old = tk.C; tk.C = {}; tk.key = key; hudBox = null; goalObs = null; // what the numbers, the camera and the arrows keep off is measured again
    L.forEach(function (q) { let C = old[q.id]; delete old[q.id]; if (!C) { C = { e: el('span', 'tk'), pic: document.createElement('canvas'), t: el('b'), em: null, cl: null, b: '' }; C.pic.setAttribute('aria-hidden', 'true'); C.e.appendChild(C.pic); C.e.appendChild(C.t); if (q.em) { C.em = el('em'); C.e.insertBefore(C.em, q.last ? null : C.t); } } else C.cl = null; tk.C[q.id] = C; b.appendChild(C.e); });
    Object.keys(old).forEach(function (k) { old[k].e.remove(); }); b.classList.toggle('hid', !L.length); }
  L.forEach(function (q) { const C = tk.C[q.id], s = q.cl === '' && q.n >= 0 && q.n <= TK.soon ? ' soon' : '';
    if (C.cl !== q.cl) { const was = C.cl; C.cl = q.cl; C.wait = true; if (q.cl && (was === '' || (was === null && S.mode === 'hill' && S.t > 300))) C.go = S.t; }
    if (C.wait) { C.wait = false; tkPic(C, q); }
    if (C.b !== q.b) { C.b = q.b; C.t.textContent = q.b; C.odd = !C.odd; } if (C.em && C.emt !== q.em) { C.emt = q.em; C.em.textContent = q.em; }
    const cn = 'tk' + (q.cl ? ' ' + q.cl : '') + s + (C.go && S.t - C.go < 60 ? ' go' : '') + (s && C.odd ? ' tick' : ''); if (C.cn !== cn) { C.cn = cn; C.e.className = cn; } });
  const say = L.map(function (q) { return q.say; }).join('. '); if (tk.say !== say) { tk.say = say; b.setAttribute('aria-label', say); }
}
// The arrow in a chip at the screen's edge (main.js edgePtr): it points one of sixteen ways, in whole pixels, and nudges that way.
function edgeArrow(c, key, a, col) {
  const d = Math.round(a / Math.PI * 8) & 15, nud = !st.calm && !kyStill.matches && (S.t >> 4) & 1, k = d + col + nud + dpr; if (hc[key + 'A'] === k) return; hc[key + 'A'] = k; const N = 15, n = Math.max(1, Math.round(dpr * 1.2)), g = c.getContext('2d'), t = d * Math.PI / 8, ux = Math.cos(t), uy = Math.sin(t), T = kyRamp(col), P = [];
  if (c.width !== N) c.width = c.height = N; c.style.width = c.style.height = N * n / dpr + 'px'; const im = g.createImageData(N, N), D = new Uint32Array(im.data.buffer);
  const on = function (x, y) { const dx = x - 7 - (nud ? ux : 0), dy = y - 7 - (nud ? uy : 0), f = dx * ux + dy * uy, s = Math.abs(dy * ux - dx * uy); return f > -4.6 + (s < 4.6 ? (4.6 - s) * 0.45 : 0) && s < (5.2 - f) * 0.52 + 0.1; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (on(x, y)) P.push(x, y);
  for (let i = 0; i < P.length; i += 2) for (let j = -1; j < 2; j++) for (let q = -1; q < 2; q++) { const X = P[i] + q, Y = P[i + 1] + j; if (X >= 0 && Y >= 0 && X < N && Y < N) D[Y * N + X] = KYE; }
  for (let i = 0; i < P.length; i += 2) { const x = P[i], y = P[i + 1]; D[y * N + x] = !on(x, y - 1) ? T[4] : !on(x, y + 1) ? T[1] : T[y < 7 ? 3 : 2]; } g.putImageData(im, 0, 0);
}
if (typeof module !== 'undefined') module.exports = { TK: TK, tkTime: tkTime };
