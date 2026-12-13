'use strict';
// ===== Trainer progress and styles =====
// Every match earns trainer XP, saved in the browser with the settings (main.js st.tr = { xp, lines }). Trainer levels
// unlock styles (how your Pokémon looks) and trails (what it leaves behind as it walks), chosen for each Pokémon line in
// its details. Only your own Pokémon is drawn in its style; the simulation never sees it. DOM-free, so
// tests/progress.test.js checks it in Node.

// XP for a match: perMin a minute played, ko a KO, assist an assist, and win more for a win (draw for a draw), plus a bonus
// for a good grade and, once a day, for the first win. A forfeit earns its minutes only. Level 1 to 2 takes first XP,
// each level step more than the one before, up to cap a level. Past the top level, every cap XP earns a star.
// Since v115 (matchXP): the bonuses scale with the match's length, so a minute of any mode earns about the same (a
// one-minute duel had paid 54-89 XP a minute, a Skirmish 13-14); Hard pays more and Easy less (DIFFXP); and a player
// who was active for less than `act` of the match (js/game.js counts it: u.act) gets that share of it, so standing idle
// while the CPUs play earns nothing.
const TRAINER = { perMin: 10, ko: 5, assist: 2, win: 50, draw: 25, first: 100, step: 40, cap: 900, max: 50, daily: 100, grade: { S: 20, A: 10 }, act: 0.6 };
const DIFFXP = { easy: 0.8, normal: 1, hard: 1.25 };
const STYLES = [
  { id: '', n: 'Normal', lvl: 1, d: 'As it comes' },
  { id: 'shiny', n: 'Shiny', lvl: 2, d: 'Its rare colours' },
  { id: 'gold', n: 'Golden', lvl: 4, d: 'Cast in gold, with a glint' },
  { id: 'shadow', n: 'Shadow', lvl: 6, d: 'Dark, with a smouldering aura' },
  { id: 'crystal', n: 'Crystal', lvl: 8, d: 'Clear ice-blue, sparkling' }
];
const TRAILS = [
  { id: '', n: 'None', lvl: 1, c: [] },
  { id: 'sparkle', n: 'Sparkles', lvl: 3, c: ['#ffffff', '#ffd6ec', '#ff9ccc'] },
  { id: 'ember', n: 'Embers', lvl: 5, c: ['#fff3a0', '#ffb040', '#f0501a'] },
  { id: 'bubble', n: 'Bubbles', lvl: 7, c: ['#e4f8ff', '#a8dcf4', '#6ab4f0'] },
  { id: 'petal', n: 'Petals', lvl: 9, c: ['#ffe0ec', '#ffb0d0', '#f07aa8'] },
  { id: 'frost', n: 'Frost', lvl: 10, c: ['#ffffff', '#c8f0ff', '#70b8e0'] },
  { id: 'rainbow', n: 'Rainbow', lvl: 12, c: ['#ff5a5a', '#ffb040', '#ffe860', '#58d848', '#4a8cf0', '#a070f0'] },
  { id: 'spark', n: 'Sparks', lvl: 15, c: ['#ffffff', '#fffbd0', '#ffe860'] },
  { id: 'leaf', n: 'Leaves', lvl: 20, c: ['#9ee070', '#58b848', '#2f8a3a'] },
  { id: 'sand', n: 'Sand', lvl: 25, c: ['#f4e4b8', '#dcc48e', '#b89a60'] },
  { id: 'smoke', n: 'Smoke', lvl: 30, c: ['#b0a4bc', '#7a6c88', '#4a4052'] },
  { id: 'star', n: 'Stars', lvl: 35, c: ['#ffffff', '#fff3a0', '#ffd23f'] },
  { id: 'shade', n: 'Shadows', lvl: 40, c: ['#c8a0f0', '#8a58c8', '#4a2a7a'] },
  { id: 'aurora', n: 'Aurora', lvl: 45, c: ['#7cf0c0', '#58d8e8', '#7aa0f8', '#b080f0', '#f080c8'] },
  { id: 'legend', n: 'Legend', lvl: 50, c: ['#ffffff', '#fff3a0', '#ffd23f', '#ffb040'] }
];
// Titles: the highest one reached is shown with your trainer level. Between them and the trails, every level from 11 to 50
// unlocks something.
const TITLES = [[1, 'Rookie'], [11, 'Scout'], [13, 'Ranger'], [14, 'Pathfinder'], [16, 'Brawler'], [17, 'Tactician'], [18, 'Striker'],
  [19, 'Vanguard'], [21, 'Trailblazer'], [22, 'Duelist'], [23, 'Captain'], [24, 'Strategist'], [26, 'Veteran'], [27, 'Sharpshooter'],
  [28, 'Warden'], [29, 'Commander'], [31, 'Ace'], [32, 'Elite'], [33, 'Gladiator'], [34, 'Sentinel'], [36, 'Hero'], [37, 'Virtuoso'],
  [38, 'Master'], [39, 'Grandmaster'], [41, 'Mythic'], [42, 'Titan'], [43, 'Paragon'], [44, 'Conqueror'], [46, 'Sovereign'],
  [47, 'Legend'], [48, 'Immortal'], [49, 'Rift Master'], [50, 'Champion']].map(function (t) { return { lvl: t[0], n: t[1] }; });
function titleOf(lvl) { let n = TITLES[0].n; TITLES.forEach(function (t) { if (t.lvl <= lvl) n = t.n; }); return n; }
// Bond with a line grows with the matches played with it: bond 1 after the first, 7 after 28.
const BOND = [1, 3, 6, 10, 15, 21, 28];
function bondOf(g) { let b = 0; BOND.forEach(function (n) { if ((g | 0) >= n) b++; }); return b; }
// A match's grade, from where you placed among every Pokémon in it (rank 0 is the best of n): S for the best, then A for
// the top third or so, B for the middle and C for the rest. Alone (solo Survival) there is no one to place against, so no
// grade (v115: it was always S).
const GRADES = ['C', 'B', 'A', 'S'];
function gradeOf(rank, n) { if (!(n > 1)) return ''; const p = 1 - rank / (n - 1); return p >= 0.9 ? 'S' : p >= 0.6 ? 'A' : p >= 0.3 ? 'B' : 'C'; }
// r: { mins, kos, assists, win: 1 won, 0 lost, -1 drawn, ff: forfeited, grade, diff: 'easy'|'normal'|'hard', act: the share
// of the match played (0 to 1; left out, all of it) }. The win, draw and grade bonuses count len = mins / 10 times (from 0.1
// to 2: a 10-minute Skirmish as before), KOs and assists at most once.
function matchXP(r) {
  const T = TRAINER, mins = Math.max(0, +r.mins || 0), len = Math.min(2, Math.max(0.1, mins / 10));
  const k = (DIFFXP[r.diff] || 1) * (r.act === undefined ? 1 : Math.min(1, Math.max(0, +r.act || 0) / T.act));
  let xp = T.perMin * mins;
  if (!r.ff) xp += Math.min(1, len) * (T.ko * (r.kos || 0) + T.assist * (r.assists || 0)) + len * ((r.win === 1 ? T.win : r.win === -1 ? T.draw : 0) + (T.grade[r.grade] || 0));
  return Math.round(xp * k);
}
// The level for total XP, with the XP into it and the XP it takes to reach the next. At the top level, the stars earned
// past it, and the XP into the next star.
function levelOf(xp) {
  const T = TRAINER; let L = 1, need = T.first; xp = Math.max(0, Math.floor(+xp) || 0);
  while (L < T.max && xp >= need) { xp -= need; L++; need = Math.min(T.cap, need + T.step); }
  if (L < T.max) return { lvl: L, into: xp, need: need, stars: 0 };
  return { lvl: L, into: xp % T.cap, need: T.cap, stars: Math.floor(xp / T.cap) };
}
function trainerOf(tr) {
  if (!tr || typeof tr !== 'object') tr = {}; tr.xp = Math.floor(+tr.xp); if (!(tr.xp >= 0)) tr.xp = 0; if (!tr.lines || typeof tr.lines !== 'object') tr.lines = {};
  if (tr.hist !== undefined) { if (!Array.isArray(tr.hist)) tr.hist = []; tr.hist = tr.hist.filter(function (h) { return h && typeof h === 'object'; }).slice(0, HIST); }
  return tr;
}
const HIST = 20; // matches kept in the history
function lineOf(tr, base) { const k = String(base); tr = trainerOf(tr); const v = tr.lines[k]; return v && typeof v === 'object' ? v : (tr.lines[k] = { g: 0, w: 0, style: '', trail: '' }); }
// The style and trail a line is drawn with: what was chosen, unless it is no longer unlocked (or no longer exists).
function lookOf(tr, base) {
  tr = trainerOf(tr); const L = levelOf(tr.xp).lvl, ln = tr.lines[String(base)] || {};
  const ok = function (list, id) { const s = list.find(function (x) { return x.id === id; }); return s && s.lvl <= L ? id : ''; };
  return { style: ok(STYLES, ln.style || ''), trail: ok(TRAILS, ln.trail || '') };
}
// XP for the matches played before trainer levels existed, from the saved record: about what each would have earned.
function startXP(rec) { rec = rec || {}; return 120 * (rec.w | 0) + 80 * (rec.l | 0) + 100 * (rec.d | 0); }
// Adds a match to the record: XP, the line's games, wins, bond and bests, and the match history. r.day (the local date)
// gives the first win of each day its bonus. Returns what changed, with anything newly unlocked.
function award(tr, base, r) {
  tr = trainerOf(tr); r = r || {}; if (r.ff) r = Object.assign({}, r, { grade: '' }); // a forfeit has no grade
  const from = levelOf(tr.xp), ln = lineOf(tr, base), b0 = bondOf(ln.g), won = r.win === 1 && !r.ff;
  const daily = won && r.day && tr.day !== r.day && !(r.act < TRAINER.act) ? TRAINER.daily : 0; if (daily) tr.day = r.day; // not for a win stood through
  const xp = matchXP(r) + daily;
  tr.xp += xp; ln.g = (ln.g | 0) + 1; if (won) ln.w = (ln.w | 0) + 1;
  if (!r.ff && (r.kos | 0) > (ln.bk | 0)) ln.bk = r.kos | 0;
  if (r.grade && GRADES.indexOf(r.grade) > GRADES.indexOf(ln.bg || '')) ln.bg = r.grade;
  if (!tr.hist) tr.hist = [];
  tr.hist.unshift({ d: r.day || '', m: r.map || '', b: base, r: r.ff ? 0 : r.win | 0, ff: r.ff ? 1 : 0, k: r.kos | 0, o: r.deaths | 0, a: r.assists | 0, g: r.grade || '', x: xp });
  if (tr.hist.length > HIST) tr.hist.length = HIST;
  const to = levelOf(tr.xp), now = function (s) { return s.lvl > from.lvl && s.lvl <= to.lvl; };
  const got = STYLES.filter(now).map(function (s) { return s.n + ' style'; }).concat(TRAILS.filter(now).map(function (s) { return s.n + ' trail'; }))
    .concat(TITLES.filter(now).map(function (s) { return 'the title ' + s.n; }));
  return { xp: xp, from: from, to: to, unlocked: got, daily: daily, grade: r.grade || '', gradeXP: r.grade ? matchXP(r) - matchXP(Object.assign({}, r, { grade: '' })) : 0, bond: { from: b0, to: bondOf(ln.g) } };
}
if (typeof module !== 'undefined' && module.exports) Object.assign(module.exports, { TRAINER: TRAINER, STYLES: STYLES, TRAILS: TRAILS, TITLES: TITLES, titleOf: titleOf, BOND: BOND, bondOf: bondOf, gradeOf: gradeOf, matchXP: matchXP, DIFFXP: DIFFXP, startXP: startXP, levelOf: levelOf, lookOf: lookOf, award: award, lineOf: lineOf, trainerOf: trainerOf });
