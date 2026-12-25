'use strict';
// ===== Music (v57) =====
// The soundtrack is "16-bit Fantasy & Adventure" by Marllon Silva (xDeviruchi),
// https://xdeviruchi.itch.io/16-bit-fantasy-adventure-music-pack. Its license lets games use it, asks for the credit
// "Original music by Marllon Silva (xDeviruchi)" (in Settings, Credits and the README) and does not allow passing the
// tracks on as music in their own right.
// Each file in music/ is a track's intro and loop, then the loop's first half second again (tools/music.js makes them from
// the pack's loopable .ogg files, all at one loudness). A Web Audio buffer loops between two points with no gap. Both
// points sit a quarter second into the loop and into its repeat, which hold the same sound, so a decoder that adds or
// drops a few milliseconds at the start (MP3 decoders differ) moves both points together and the seam stays seamless.
// Nothing here runs until main.js calls musicInit(); musicMood() reads only the simulation, so tests can run it.
const MUSIC_V = 1, MUSIC_SR = 44100, MUSIC_PAD = 22050, MUSIC_IN = 11025;
// f: the pack's file. s: where its loop starts and l: how long the loop is, in samples at 44.1 kHz, from the pack's
// documentation (l 0: it plays once). Three files end a few samples before their documented loop end (Where The Winds Roam
// 9, Victory! 13, Battle 2 1): their loops end where the file does, as RPG Maker, which the pack is made for, plays them.
// n: the title.
const TRACKS = {
  town: { f: '03 - Definitely Our Town', s: 1018967, l: 3284690, n: 'Definitely Our Town' },
  winds: { f: '19 - Where The Winds Roam', s: 28168, l: 2912014, n: 'Where The Winds Roam' },
  forest: { f: '04 - Silent Forest', s: 0, l: 3784103, n: 'Silent Forest' },
  battle1: { f: '05 - Battle 1', s: 474525, l: 2761026, n: 'Battle 1' },
  battle2: { f: '09 - Battle 2', s: 27783, l: 2790581, n: 'Battle 2' },
  decisive: { f: '13 - Decisive Battle 1 - Don\'t Be Afraid', s: 7348, l: 4740840, n: 'Decisive Battle 1 - Don\'t Be Afraid' },
  calamity: { f: '17 - Decisive Battle 2 - The Calamity', s: 610622, l: 3629774, n: 'Decisive Battle 2 - The Calamity' },
  victory: { f: '06 - Victory!', s: 374894, l: 1411187, n: 'Victory!' },
  defeat: { f: '18 - Never Give Up', s: 0, l: 0, n: 'Never Give Up' }
};
// What plays when. A mood with two tracks plays them in turn, two loops each.
// menu: the menus. early: a match's opening. battle: the rest of it. final: the last stretch (the last two minutes, a
// core under siege, one KO or wave from the end). boss: a boss fight the player is near (Survival: a boss wave). win, lose.
const MOODS = { menu: ['town'], early: ['winds', 'forest'], battle: ['battle1', 'battle2'], final: ['decisive'], boss: ['calamity'], win: ['victory'], lose: ['defeat'] };
// The tracks a mood may lead to, fetched while it plays so the change is not late; the first are fetched first and kept
// longest. A mood's own other track is listed too, where it ranks (v117): in the opening, the one whose turn is over gives
// way to the battle music, which until v117 it pushed out in the Rift's four minutes (the change then came 2 s late).
const MUSIC_NEXT = { menu: ['winds'], early: ['battle1', 'defeat', 'winds', 'forest', 'decisive'], battle: ['victory', 'defeat', 'battle2', 'battle1', 'decisive', 'calamity'], final: ['victory', 'defeat', 'calamity'], boss: ['victory', 'defeat', 'decisive'], win: ['town'], lose: ['town'] };

// ----- which music fits the match (S null: the menus) -----
function musicMood(S) {
  if (!S) return 'menu';
  const H = S.human || null;
  if (S.over) return S.over.win === (H ? H.team : 0) ? 'win' : 'lose'; // a draw is not a win
  if (musicBoss(S, H)) return 'boss';
  if (musicFinal(S)) return 'final';
  return musicEarly(S) ? 'early' : 'battle';
}
// Survival: a boss wave's leader is up. Elsewhere: a boss within 900 of the player was hit in the last 4 seconds.
function musicBoss(S, H) {
  for (let i = 0; i < S.units.length; i++) {
    const u = S.units[i]; if (u.dead) continue;
    if (u.hb) return true;
    if (u.boss && u.k === 'wild' && S.t - u.lastHurt < 240 && (!H || Math.hypot(u.x - H.x, u.y - H.y) < 900)) return true;
  }
  return false;
}
function musicFinal(S) {
  if (S.mode === 'survival') return S.hw >= MODES.survival.waves;
  if (S.mode === 'duel' && Math.max(S.score[0], S.score[1]) >= MODES.duel.kos - 1) return true;
  if (S.mode === 'hill' && Math.max(S.score[0], S.score[1]) >= MODES.hill.win * 0.75) return true;
  if (S.end - S.t <= Math.min(120 * 60, S.end * 0.25)) return true;
  // a core open to attack, with an enemy Pokémon at it
  return S.structs.some(function (s) { return s.k === 'core' && !s.dead && exposed(S, s) && S.mons.some(function (m) { return m.team !== s.team && !m.dead && Math.hypot(m.x - s.x, m.y - s.y) < 900; }); });
}
// The opening: the Rift's first 4 minutes, Survival's first three waves, a fifth of anything else (at most 90 s); a duel has none.
function musicEarly(S) {
  if (S.mode === 'survival') return S.hw <= 3;
  if (S.mode === 'duel') return false;
  return S.t < (rift(S) ? 4 * 3600 : Math.min(90 * 60, S.end * 0.2));
}
// A track's loop, in seconds of its file: [start, end], or null for one that plays once.
function musicLoop(k) { const T = TRACKS[k]; return T.l ? [(T.s + MUSIC_IN) / MUSIC_SR, (T.s + T.l + MUSIC_IN) / MUSIC_SR] : null; }

// ----- the player -----
// MU: the track playing { k, s (its source), g (its level), t0 (when its second 0 was) }. A track fades out over a second
// and a new one fades in over the same second; one left within 90 s picks up where it was. Paused, the music is muffled;
// while the player's Pokémon is knocked out, a little less so.
let MU = null, mIn = null, mOut = null, mMood = '', mHoldK = '', mHoldT = 0, mHoldL = 0, mWarm = 0, mSoon = '', mEndNo = 0;
const mBuf = {}, mLoad = {}, mUsed = {}, mLeft = {}, mTurn = {};
function musicLevel() { return 0.42 * (st.mquiet ? 0.5 : 1); }
function musicOn() { return !!(st.snd && st.music !== false); }
function musicBus() {
  if (!mIn) { mIn = AC.createBiquadFilter(); mIn.type = 'lowpass'; mIn.frequency.value = 20000; mIn.Q.value = 0.5; mOut = AC.createGain(); mOut.gain.value = musicLevel(); mIn.connect(mOut); mOut.connect(bus('mus')); }
  return mIn;
}
function musicSet() { if (!AC) return; if (mOut) mOut.gain.setTargetAtTime(musicOn() ? musicLevel() : 0, AC.currentTime, 0.1); if (!musicOn() && MU) { musicStop(MU, 0.4); MU = null; } }
// A decoded track, or null while it downloads (one at a time, and not while the Pokémon pictures are still coming).
// now: a track wanted now, fetched beside another, but it too waits for the pictures (v117): on a slow connection the
// first match's music (1 MB) was what held its VS screen to the full 8 s. What played before plays on meanwhile.
function musicGet(k, now) {
  if (mBuf[k]) { mUsed[k] = Date.now(); return mBuf[k]; }
  if (mLoad[k] || mFail[k] > Date.now() || (!now && Object.keys(mLoad).some(function (j) { return mLoad[j] === 1; })) || scBusy || scQ.length) return null;
  mLoad[k] = 1;
  getAsset('music/' + k + '.mp3?v=' + MUSIC_V, true).then(function (r) { return r.arrayBuffer(); }).then(decodeBuf).then(function (b) { mBuf[k] = b; mDur[k] = b.duration; mUsed[k] = Date.now(); delete mLoad[k]; musicTrim(); },
    function (e) { mLoad[k] = e && e.missing ? 2 : 0; if (!mLoad[k]) { delete mLoad[k]; mFail[k] = Date.now() + 30000; } }); // missing: not asked for again; else tried again in 30 s, or when the connection is back
  return null;
}
// (v122) Offline, a failed track was asked for again on every tick, four times a second, for the whole match.
const mFail = {};
if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('online', function () { Object.keys(mFail).forEach(function (k) { delete mFail[k]; }); });
// Decoded music takes about 0.4 MB a second: keep at most MUSIC_MAX seconds of it (about 80 MB). The track the mood wants
// now always stays, and what plays until that one is in; then the tracks the mood may lead to, in MUSIC_NEXT's order (the
// end music first); what played longest ago goes first. Fetching ahead (musicTick) only takes a track that fits beside
// those and the next tracks before it, so nothing it fetched is dropped to make room for another: until v114 a battle's
// five next tracks overflowed and were decoded over and over (8 decodes of 14-38 MB in 45 s). A track counts only once
// decoded (v117): v114 counted the mood's other track from the start, so the battle music never fitted beside the
// opening's and every change of mood waited 2-2.5 s for a 26-38 MB decode.
const MUSIC_MAX = 200, mDur = {};
function musicLen(k) { if (mDur[k]) return mDur[k]; const T = TRACKS[k]; return T.l ? (T.s + T.l + MUSIC_IN + MUSIC_PAD) / MUSIC_SR : 10; } // before its first decode, from the loop points
function musicWant() { if (mSoon) return mSoon; const L = MOODS[mMood] || []; return L.length ? L[(mTurn[mMood] || 0) % L.length] : ''; }
function musicKeep() { const keep = {}, w = musicWant(); if (w) keep[w] = 1; if (MU && !(w && mBuf[w])) keep[MU.k] = 1; return keep; }
function musicFits(j) {
  const keep = musicKeep(), next = MUSIC_NEXT[mMood] || []; let t = musicLen(j);
  Object.keys(keep).forEach(function (k) { if (k !== j && mBuf[k]) t += musicLen(k); });
  next.slice(0, Math.max(0, next.indexOf(j))).forEach(function (k) { if (!keep[k] && mBuf[k]) t += musicLen(k); });
  return t <= MUSIC_MAX;
}
function musicTrim() {
  let tot = Object.keys(mBuf).reduce(function (a, k) { return a + mBuf[k].duration; }, 0);
  const keep = musicKeep(), next = MUSIC_NEXT[mMood] || [], nx = function (k) { const i = next.indexOf(k); return i < 0 ? 0 : next.length - i; };
  Object.keys(mBuf).filter(function (k) { return !keep[k]; }).sort(function (a, b) { return nx(a) - nx(b) || (mUsed[a] || 0) - (mUsed[b] || 0); }).forEach(function (k) { if (tot > MUSIC_MAX) { tot -= mBuf[k].duration; delete mBuf[k]; } });
}
// How far into its file the track is, in seconds, and how many times it has looped.
function musicAt(m) {
  const e = AC.currentTime - m.t0, L = musicLoop(m.k); if (!L || e < L[1]) return { at: e, loops: 0 };
  const n = L[1] - L[0], over = e - L[1]; return { at: L[0] + over % n, loops: 1 + Math.floor(over / n) };
}
function musicPlay(k, from, fade) {
  const L = musicLoop(k), now = AC.currentTime, s = AC.createBufferSource(), g = AC.createGain(), at = Math.max(0, from || 0);
  s.buffer = mBuf[k]; if (L) { s.loop = true; s.loopStart = L[0]; s.loopEnd = L[1]; }
  g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(1, now + (at > 0 ? 1 : fade));
  s.connect(g); g.connect(musicBus()); s.start(now, at);
  MU = { k: k, s: s, g: g, t0: now - at };
}
function musicStop(m, fade) {
  const now = AC.currentTime; if (musicLoop(m.k)) mLeft[m.k] = { at: musicAt(m).at, t: Date.now() };
  try { m.g.gain.cancelScheduledValues(now); m.g.gain.setValueAtTime(m.g.gain.value, now); m.g.gain.linearRampToValueAtTime(0, now + fade); m.s.stop(now + fade + 0.05); } catch (e) { }
}
// A boss fight outranks the last stretch, which outranks the rest of a match. Either holds for 8 s after it stops
// applying, so a lull in a fight doesn't flip the music back and forth; 20 s before the everyday music comes back (v137):
// in a Skirmish, whose lane runs past the bosses, it changed 17 times in ten minutes, and 6 of those tracks lasted under 15 s.
const MUSIC_RANK = { early: 1, battle: 1, final: 2, boss: 3 };
function musicHold(mood, now) {
  const R = MUSIC_RANK; if (!R[mood]) { mHoldT = mHoldL = 0; return mood; }
  if (now < (R[mood] === 1 ? mHoldL : mHoldT) && R[mHoldK] > R[mood]) return mHoldK;
  if (R[mood] > 1) { mHoldK = mood; mHoldT = now + 8000; mHoldL = now + 20000; }
  return mood;
}
// The last stretch begins on the clock (musicFinal's time rule) unless something else brings it first, so its track is
// fetched in the battle's last 10 s before it, past the budget if need be: what plays is then let go (it plays on from
// memory to its fade), as it would be at the change (v117).
function musicSoon(S, mood) {
  if (mood !== 'battle' || !S || S.over || S.mode === 'survival') return '';
  const left = S.end - S.t - Math.min(120 * 60, S.end * 0.25); return left > 0 && left <= 600 ? MOODS.final[0] : '';
}
let mWake = 0;
function musicTick() {
  // the system can stop the sound (a phone call, another app's audio, iOS's 'interrupted'): ask for it back every 2 s
  if (AC && st.snd && !document.hidden && AC.state !== 'running' && AC.state !== 'closed' && Date.now() - mWake > 2000) { mWake = Date.now(); AC.resume().catch(function () { }); }
  if (!AC || AC.state !== 'running') return;
  if (!musicOn()) { if (MU) { musicStop(MU, 0.4); MU = null; } return; }
  const mood = musicHold(musicMood(S), Date.now()), list = MOODS[mood], end = mood === 'win' || mood === 'lose';
  if (mood !== mMood) {
    if (mood === 'menu') { Object.keys(mTurn).forEach(function (j) { mTurn[j] = 0; }); Object.keys(mLeft).forEach(function (j) { if (j !== 'town') delete mLeft[j]; }); } // the next match starts afresh
    mMood = mood; mSoon = ''; musicTrim();
  }
  if (!end) mEndNo = 0;
  const soon = musicSoon(S, mood); if (soon !== mSoon) { mSoon = soon; if (soon && mBuf[soon]) musicTrim(); }
  if (mSoon && !mBuf[mSoon]) musicGet(mSoon, true);
  let i = mTurn[mood] || 0;
  if (!mSoon && MU && list.length > 1 && MU.k === list[i % list.length] && musicAt(MU).loops >= 2) mTurn[mood] = ++i; // its turn is over
  const k = list[i % list.length];
  if ((!MU || MU.k !== k) && !(mSoon && !mBuf[k])) { // with the last stretch due, what plays (a boss fight's music) plays on rather than decode a track for 10 s
    if (!(end && mEndNo) && musicGet(k, true)) {
      const was = mLeft[k]; if (MU) musicStop(MU, end ? 0.5 : 1);
      musicPlay(k, !end && was && Date.now() - was.t < 90000 ? was.at : 0, end || !MU ? 0.03 : 1);
    } else if (MU && end && MU.k !== 'victory' && MU.k !== 'defeat') { musicStop(MU, 0.8); MU = null; } // the match is over: its music stops while the end music loads (or for good: mEndNo)
  }
  // muffled while paused or knocked out
  const H = S && S.human, lp = !S || S.over ? 20000 : paused ? 700 : H && H.dead ? 1600 : 20000;
  if (mIn) mIn.frequency.setTargetAtTime(lp, AC.currentTime, lp < 20000 ? 0.12 : 0.3);
  // fetch what may come next, one file at a time; the mood's other track only once this one is on its second loop (v117):
  // fetched sooner, a boss fight in between let it go unheard, a 23 MB decode wasted
  const near = MU && list.indexOf(MU.k) >= 0 && musicAt(MU).loops >= 1;
  if (++mWarm % 4 === 0) (MUSIC_NEXT[mood] || []).some(function (j) { return !mBuf[j] && mLoad[j] !== 2 && (near || list.indexOf(j) < 0) && musicFits(j) && !musicGet(j); });
}
// Whether the end of a match has music ready (main.js then leaves out its own short fanfare). A draw gets the defeat music.
// When it hasn't, main.js plays its fanfare and the end music is left out of that match (mEndNo): until v117 it started
// whenever it arrived, a second fanfare 1-2 s after the first.
function musicEnd(win) { const r = musicOn() && !!AC && AC.state === 'running' && !!mBuf[win ? 'victory' : 'defeat']; if (!r) mEndNo = 1; return r; }
// Called once by main.js: the music follows the game four times a second, and stops while the page is hidden.
function musicInit() {
  setInterval(musicTick, 250);
  // browsers start sound only after a tap or a key: any of them anywhere starts it, so the menus have their music too
  ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'].forEach(function (t) { document.addEventListener(t, function () { if (st.snd) audio(); }, { capture: true, passive: true }); });
  document.addEventListener('visibilitychange', function () { if (!AC) return; if (document.hidden) { if (AC.state === 'running') AC.suspend().catch(function () { }); } else if (st.snd) AC.resume().catch(function () { }); });
}
