// Music (v57): the track list and its files, and which music each moment of a match gets.
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const { load, picker, ROOT } = require('./load');
const FILES = ['js/data.js', 'js/learn.js', 'js/abilities.js', 'js/maps.js', 'js/game.js', 'js/music.js'];
const lines = function (G, n, from) { return G.BASES.slice(from || 0, (from || 0) + n).map(function (b) { return { base: b.dex }; }); };
function match(o) { const G = load(FILES), pk = picker(4), b = [], r = []; for (let i = 0; i < (o.n || 3); i++) { b.push(pk(G)); r.push(pk(G)); } const S = G.newMatch(Object.assign({ blue: b, red: r, human: 0, minutes: 10, seed: 5 }, o)); S.intro = 0; return { G: G, S: S, mood: G.get('musicMood') }; }

test('every track named by a mood has its file, and its loop fits inside it', function () {
  const G = load(FILES), T = G.get('TRACKS'), M = G.get('MOODS'), N = G.get('MUSIC_NEXT'), loop = G.get('musicLoop'), SR = G.get('MUSIC_SR'), PAD = G.get('MUSIC_PAD'), IN = G.get('MUSIC_IN');
  const used = new Set(); Object.keys(M).forEach(function (m) { assert.ok(M[m].length, m); M[m].forEach(function (k) { assert.ok(T[k], m + ': ' + k); used.add(k); }); });
  Object.keys(N).forEach(function (m) { assert.ok(M[m], m); N[m].forEach(function (k) { assert.ok(T[k], 'next ' + k); }); });
  Object.keys(T).forEach(function (k) {
    assert.ok(used.has(k), k + ' is played somewhere');
    const f = path.join(ROOT, 'music', k + '.mp3'); assert.ok(fs.existsSync(f), f);
    const kb = fs.statSync(f).size / 1024, t = T[k], secs = (t.s + t.l + (t.l ? PAD : 0)) / SR || 1;
    if (t.l) assert.ok(Math.abs(kb / secs - 16) < 1.5, k + ': about 128 kbit/s of the expected length (' + (kb / secs).toFixed(1) + ' KB/s)');
    const L = loop(k); if (!t.l) { assert.strictEqual(L, null); return; }
    assert.ok(Math.abs(L[1] - L[0] - t.l / SR) < 1e-9, k + ': the loop is the documented length');
    assert.ok(L[0] * SR >= t.s + IN - 1e-6 && L[1] * SR <= t.s + t.l + PAD, k + ': both points a little into the loop and its repeat');
  });
});

test('a Skirmish match: the opening, the battle, the last two minutes, then victory or defeat', function () {
  const { S, mood, G } = match({ map: 'skirmish', minutes: 10 });
  assert.strictEqual(mood(null), 'menu');
  assert.strictEqual(mood(S), 'early');
  S.t = 91 * 60; assert.strictEqual(mood(S), 'battle', 'a fifth of the match, at most 90 s');
  S.t = S.end - 121 * 60; assert.strictEqual(mood(S), 'battle');
  S.t = S.end - 119 * 60; assert.strictEqual(mood(S), 'final');
  S.over = { win: 0, why: 'time' }; assert.strictEqual(mood(S), 'win');
  S.over = { win: 1, why: 'time' }; assert.strictEqual(mood(S), 'lose');
  S.over = { win: -1, why: 'time' }; assert.strictEqual(mood(S), 'lose', 'a draw');
  // a core open to attack with an enemy at it is the last stretch too
  S.over = null; S.t = 4 * 60 * 60;
  const core = S.structs.find(function (s) { return s.k === 'core' && s.team === 1; });
  S.structs.forEach(function (s) { if (s.team === 1 && s.k !== 'core') s.dead = true; });
  assert.ok(G.get('exposed')(S, core)); assert.strictEqual(mood(S), 'battle', 'nobody at it yet');
  S.human.x = core.x + 300; S.human.y = core.y; assert.strictEqual(mood(S), 'final');
});

test('the Rift: a boss fight near the player, and only near', function () {
  const { S, mood } = match({ map: 'rift', n: 5, minutes: 15 });
  assert.strictEqual(mood(S), 'early'); S.t = 3.9 * 3600; assert.strictEqual(mood(S), 'early', 'four minutes');
  S.t = 6 * 3600; assert.strictEqual(mood(S), 'battle');
  const H = S.human, boss = { k: 'wild', boss: true, dead: false, x: S.map.W / 2, y: S.map.H / 2, lastHurt: -9999 }; S.units.push(boss); // a boss camp
  H.x = boss.x + 400; H.y = boss.y; assert.strictEqual(mood(S), 'battle', 'not hit: no fight');
  boss.lastHurt = S.t - 60; assert.strictEqual(mood(S), 'boss');
  boss.lastHurt = S.t - 300; assert.strictEqual(mood(S), 'battle', 'not hit for 5 s: the fight is over');
  boss.lastHurt = S.t; H.x = boss.x + 1200; assert.strictEqual(mood(S), 'battle', 'someone else\'s fight');
});

test('the other modes: Survival by wave, a boss wave, a duel one KO from the end, the hill at 75 points', function () {
  const G = load(FILES), mood = G.get('musicMood');
  const sv = G.newMatch({ map: 'skirmish', mode: 'survival', blue: lines(G, 2), red: [], human: 0, minutes: 30, seed: 3 });
  sv.hw = 1; assert.strictEqual(mood(sv), 'early'); sv.hw = 4; assert.strictEqual(mood(sv), 'battle');
  sv.units.push({ k: 'min', hb: true, dead: false, x: 0, y: 0 }); assert.strictEqual(mood(sv), 'boss', 'a boss wave'); sv.units.pop();
  sv.hw = G.MODES.survival.waves; assert.strictEqual(mood(sv), 'final', 'the last wave');
  const du = G.newMatch({ map: 'skirmish', mode: 'duel', blue: lines(G, 1), red: lines(G, 1, 5), human: 0, minutes: 5, seed: 3 });
  assert.strictEqual(mood(du), 'battle', 'a duel has no opening');
  du.score[1] = G.MODES.duel.kos - 1; assert.strictEqual(mood(du), 'final');
  const hl = G.newMatch({ map: 'skirmish', mode: 'hill', blue: lines(G, 2), red: lines(G, 2, 5), human: 0, minutes: 10, seed: 3 });
  hl.t = 5 * 3600; assert.strictEqual(mood(hl), 'battle'); hl.score[0] = 75; assert.strictEqual(mood(hl), 'final');
});

test('a boss fight or the last stretch holds for 8 s, a boss fight outranks the last stretch, and the menu clears both', function () {
  const G = load(FILES), hold = G.get('musicHold');
  assert.strictEqual(hold('boss', 0), 'boss');
  assert.strictEqual(hold('battle', 7999), 'boss', 'a lull in the fight');
  assert.strictEqual(hold('final', 4000), 'boss', 'the last stretch waits for the fight');
  assert.strictEqual(hold('final', 8001), 'final');
  assert.strictEqual(hold('battle', 12000), 'final', 'the last stretch holds too');
  assert.strictEqual(hold('boss', 12500), 'boss', 'a boss fight takes over at once');
  assert.strictEqual(hold('win', 13000), 'win'); assert.strictEqual(hold('battle', 13100), 'battle', 'the end clears the hold');
});

test('the everyday music waits 20 s after a boss fight, so short gaps between them don\'t flip it (v137)', function () {
  const G = load(FILES), hold = G.get('musicHold');
  hold('boss', 0); assert.strictEqual(hold('battle', 19999), 'boss'); assert.strictEqual(hold('battle', 20001), 'battle');
  hold('final', 30000); assert.strictEqual(hold('early', 45000), 'final'); assert.strictEqual(hold('menu', 45100), 'menu'); assert.strictEqual(hold('early', 45200), 'early', 'the menu clears it');
});

test('fetching ahead stays within the music budget: nothing fetched ahead is dropped and decoded again', function () {
  const G = load(FILES), N = G.get('MUSIC_NEXT'), M = G.get('MOODS'), MAX = G.get('MUSIC_MAX'), len = G.get('musicLen'), fits = G.get('musicFits'), trim = G.get('musicTrim'), mBuf = G.get('mBuf');
  const files = { battle1: 73.9, battle2: 64.4, calamity: 96.7, decisive: 108.2, defeat: 7.9, forest: 86.3, town: 98.1, victory: 41.0, winds: 67.2 };
  Object.keys(files).forEach(function (k) { if (G.get('TRACKS')[k].l) assert.ok(Math.abs(len(k) - files[k]) < 1, k + ': its length is known before it is decoded'); });
  const decodes = {}, mUsed = G.get('mUsed'); let clock = 0;
  ['menu', 'early', 'battle', 'final', 'boss', 'win'].forEach(function (mood) {
    G.get('mMood = ' + JSON.stringify(mood)); G.get('MU = { k: ' + JSON.stringify(M[mood][0]) + ' }');
    M[mood].forEach(function (k) { mUsed[k] = ++clock; if (!mBuf[k]) { mBuf[k] = { duration: files[k] }; decodes[k] = (decodes[k] || 0) + 1; trim(); } }); // what the mood plays
    for (let n = 0; n < 20; n++) (N[mood] || []).some(function (j) { if (mBuf[j] || !fits(j)) return false; mBuf[j] = { duration: files[j] }; mUsed[j] = ++clock; decodes[j] = (decodes[j] || 0) + 1; trim(); return true; });
    const tot = Object.keys(mBuf).reduce(function (a, k) { return a + mBuf[k].duration; }, 0);
    assert.ok(tot <= MAX + 1e-9, mood + ': ' + tot.toFixed(0) + ' s of decoded music kept');
    if (mood === 'battle' || mood === 'final' || mood === 'boss') assert.ok(mBuf.victory && mBuf.defeat, mood + ': the end music is ready');
  });
  Object.keys(decodes).forEach(function (k) { assert.ok(decodes[k] <= 1 || k === 'town', k + ' decoded ' + decodes[k] + ' times'); });
});
