'use strict';
// ===== Trainer progress and styles =====
// Every match earns trainer XP, saved in the browser with the settings (main.js st.tr = { xp, lines }). Trainer levels
// unlock styles (how your Pokémon looks) and trails (what it leaves behind as it walks), chosen for each Pokémon line in
// its details. Only your own Pokémon is drawn in its style; the simulation never sees it. DOM-free, so
// tests/progress.test.js checks it in Node.

// XP for a match: perMin a minute played, ko a KO, assist an assist, and win more for a win (draw for a draw). A forfeit
// earns its minutes only. Level 1 to 2 takes first XP, and each level step more than the one before.
const TRAINER = { perMin: 10, ko: 5, assist: 2, win: 50, draw: 25, first: 100, step: 40, max: 50 };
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
  { id: 'rainbow', n: 'Rainbow', lvl: 12, c: ['#ff5a5a', '#ffb040', '#ffe860', '#58d848', '#4a8cf0', '#a070f0'] }
];
// r: { mins, kos, assists, win: 1 won, 0 lost, -1 drawn, ff: forfeited }
function matchXP(r) {
  const T = TRAINER, base = Math.round(T.perMin * Math.max(0, r.mins || 0));
  if (r.ff) return base;
  return base + T.ko * (r.kos || 0) + T.assist * (r.assists || 0) + (r.win === 1 ? T.win : r.win === -1 ? T.draw : 0);
}
// The level for total XP, with the XP into it and the XP it takes to reach the next.
function levelOf(xp) {
  let L = 1, need = TRAINER.first; xp = Math.max(0, xp | 0);
  while (L < TRAINER.max && xp >= need) { xp -= need; L++; need += TRAINER.step; }
  return { lvl: L, into: xp, need: need };
}
function trainerOf(tr) { if (!tr || typeof tr !== 'object') tr = {}; tr.xp = Math.floor(+tr.xp); if (!(tr.xp >= 0)) tr.xp = 0; if (!tr.lines || typeof tr.lines !== 'object') tr.lines = {}; return tr; }
function lineOf(tr, base) { const k = String(base); tr = trainerOf(tr); const v = tr.lines[k]; return v && typeof v === 'object' ? v : (tr.lines[k] = { g: 0, w: 0, style: '', trail: '' }); }
// The style and trail a line is drawn with: what was chosen, unless it is no longer unlocked (or no longer exists).
function lookOf(tr, base) {
  tr = trainerOf(tr); const L = levelOf(tr.xp).lvl, ln = tr.lines[String(base)] || {};
  const ok = function (list, id) { const s = list.find(function (x) { return x.id === id; }); return s && s.lvl <= L ? id : ''; };
  return { style: ok(STYLES, ln.style || ''), trail: ok(TRAILS, ln.trail || '') };
}
// XP for the matches played before trainer levels existed, from the saved record: about what each would have earned.
function startXP(rec) { rec = rec || {}; return 120 * (rec.w | 0) + 80 * (rec.l | 0) + 100 * (rec.d | 0); }
// Adds a match to the record: XP, and the line's games and wins. Returns what changed, with anything newly unlocked.
function award(tr, base, r) {
  tr = trainerOf(tr); const from = levelOf(tr.xp), xp = matchXP(r), ln = lineOf(tr, base);
  tr.xp += xp; ln.g++; if (r.win === 1 && !r.ff) ln.w++;
  const to = levelOf(tr.xp), now = function (s) { return s.lvl > from.lvl && s.lvl <= to.lvl; };
  const got = STYLES.filter(now).map(function (s) { return s.n + ' style'; }).concat(TRAILS.filter(now).map(function (s) { return s.n + ' trail'; }));
  return { xp: xp, from: from, to: to, unlocked: got };
}
if (typeof module !== 'undefined' && module.exports) Object.assign(module.exports, { TRAINER: TRAINER, STYLES: STYLES, TRAILS: TRAILS, matchXP: matchXP, startXP: startXP, levelOf: levelOf, lookOf: lookOf, award: award, lineOf: lineOf, trainerOf: trainerOf });
