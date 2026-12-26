'use strict';
// ===== Foley (v137) =====
// What the world and your own hands sound like: the body of a blow, footsteps by ground, launch pads and landings, the
// river, birds by day and crickets at dusk, the Stadium's crowd, and the menus' buttons. All of it is synthesised here and
// goes through audio.js's mixer. Nothing here touches the match; it only reads S.
// How loud things are to you: evSpot() sets the level, the pan and a little pitch for each event before main.js plays it.
// What you do and what is done to you is at full level; anyone else's is 3 dB down beside you and 8 dB at the screen's edge,
// so in a five-a-side fight your own blows come through.
const FO = { S: null, pid: {}, rep: Object.create(null), w: 0, wk: 0, tk: 0, tt: 0, tw: 0, hot: 0, hitAt: 0, takeAt: 0, st: 0, x: 0, y: 0, ft: 0, wet: 0, tall: false, cds: [0, 0], bi: 0, coin: 0, coinAt: 0, low: {}, lowAt: -1e9, beats: 0, noAt: 0, rec: null, run: 0, gr: '', bn: undefined, px: 0, py: 0 };
function foNew() { FO.S = S; FO.pid = {}; FO.rep = {}; FO.w = FO.tw = FO.hot = FO.st = 0; const H = S.human; FO.x = H.x; FO.y = H.y; FO.cds = [H.cds[0], H.cds[1]]; FO.bi = H.biCd; FO.coin = H.coin; FO.low = {}; FO.lowAt = S.t; FO.beats = 0; FO.bn = undefined; chanStop(); }
// The same sound again within a third of a second (a zone's blast 12 times a second, a volley landing) is a texture, not
// a row of blows: each repeat is quieter, down to a quarter, and one in the same instant is left out.
function foAgain(k) {
  const r = FO.rep[k] || (FO.rep[k] = { t: -1e9, n: 0 }), d = S.t - r.t; if (d >= 0 && d < 2) return 0;
  r.n = d < 20 ? Math.min(6, r.n + 1) : Math.max(0, r.n - Math.floor(d / 20)); r.t = S.t; return Math.max(0.25, Math.pow(0.72, r.n));
}
function foLevel(x, y, H) { const d = hyp(x - H.x, y - H.y); return d < 16 ? 1 : Math.max(0.4, 0.72 - Math.max(0, d - 80) * 0.0008); }
function evSpot(e, H) {
  if (FO.S !== S) foNew();
  if (e.x === undefined) { spot(0, 1, 1); return; }
  let k = foLevel(e.x, e.y, H);
  if (e.t === 'shot' && e.id === H.id) FO.pid[e.pid] = 1; // your own shots, so where they land is yours too
  else if (e.t === 'impact') { if (FO.pid[e.pid]) { k = 1; delete FO.pid[e.pid]; } else k *= foAgain('i' + e.ty) || 0.25; }
  else if (e.t === 'ko' || e.t === 'cut') { if (e.id === H.id || e.by === H.id) k = 1; }
  else if (e.t === 'pad' || e.t === 'land') { if (e.id === H.id) k = 1; }
  else if (e.t === 'snd') {
    if (e.n === 'tshot') { let s = null; for (let i = 0; i < S.structs.length; i++) if (Math.abs(S.structs[i].x - e.x) < 2 && Math.abs(S.structs[i].y - e.y) < 2) s = S.structs[i]; k = s && s.tgt === H.id ? 1.7 : 0.6; } // the tower that is shooting you, over the ones that aren't
    k *= foAgain(e.n + (e.mn || e.ty)); // 0: left out (main.js)
  }
  spot(clamp((e.x - camX) * zoom / (vw / 2), -1, 1) * 0.6, k, 0.95 + Math.random() * 0.1);
}
// ----- blows -----
// Every number you deal or take is a blow with a body: how hard is what share of the target's health it took, how deep is
// the target's size, and what it is made of is what it is: stone for a tower, otherwise flesh. A super-effective blow cracks, a
// resisted one is dull, a critical one rings. One frame's blows make one sound, the hardest.
function foHit(e, H) {
  if (!e.me || e.id === undefined) return; const m = /^(\d+)(!?)$/.exec(e.s); if (!m) { if (e.s === 'miss' && seen(e.x, e.y, 0)) FO.wk = 2; return; }
  const u = unitById(e.id); if (!u || !seen(e.x, e.y, 0)) return; const f = +m[1] / Math.max(1, u.mhp), took = e.id === H.id;
  const w = Math.min(1, (took ? 0.3 : 0.38) + f * (took ? 3.2 : isStruct(u) ? 6 : 1.6)); if (f < 0.012 && !m[2]) return; // a burn's or poison's ticks have their own colour, not a blow
  if (took) { if (w > FO.tw) FO.tw = w; return; }
  if (w + (m[2] ? 0.3 : 0) > FO.w) { FO.w = Math.min(1.15, w + (m[2] ? 0.2 : 0)); FO.wk = m[2] ? 3 : e.c === '#ff8830' ? 2.5 : e.c === '#a0a8b0' ? 1 : 1.5; FO.tk = isStruct(u) ? 1 : 0; FO.tt = isStruct(u) ? 60 : u.boss || u.hb ? 40 : u.k === 'mon' ? u.M.h || 8 : u.k === 'wild' ? 14 : 6; FO.px = e.x; FO.py = e.y; }
}
function foBlows() {
  const now = S.t;
  if (FO.w && now - FO.hitAt >= 3) { FO.hitAt = now; spot(clamp((FO.px - camX) * zoom / (vw / 2), -1, 1) * 0.5, 1, 0.94 + Math.random() * 0.12); snd(thud, FO.w, FO.tt, FO.tk, FO.wk); FO.hot = 1; } FO.w = 0;
  if (FO.tw && now - FO.takeAt >= 5) { FO.takeAt = now; spot(0, 1, 0.95 + Math.random() * 0.1); snd(ouch, FO.tw); FO.hot = 1; } FO.tw = 0; spot();
}
function snd(f, a, b, c, d) { if (!st.snd || !AC || AC.state !== 'running') return; try { f(a, b, c, d); } catch (e) { } }
// w how hard (0 to 1), h how big the target is (decimetres), stone, kind (1 dull, 1.5 plain, 2.5 cracking, 3 critical).
function thud(w, h, stone, kind) {
  const p = 1.5 - Math.min(0.75, Math.log2(1 + h / 5) * 0.24), v = 0.1 + 0.13 * w, L = 0.055 + w * 0.06;
  if (stone) { nz(0.06, v * 1.9, 'bandpass', 2300, 1300, 1.2); tn(610, 420, 0.07, 'triangle', v * 1.2); tn(170, 85, L + 0.04, 'triangle', v * 1.1); return; }
  tn(120 * p, 52 * p, L + 0.05, 'sine', v * 1.25); tn(520 * p, 170 * p, L, 'triangle', v * (kind === 1 ? 0.9 : 1.5)); // the body: the lower voice for speakers that have it, the upper for a phone's
  nz(0.05 + w * 0.03, v * (kind === 1 ? 0.7 : 1.7), 'bandpass', kind === 1 ? 700 : 1700, kind === 1 ? 300 : 600, 0.7);
  if (kind >= 2.5) { nz(0.07, v * 1.1, 'bandpass', 3600, 1700, 0.9, 0.004); if (kind === 3) { tn(1750, 1180, 0.15, 'triangle', v * 0.55, 0.006); tn(2620, 2100, 0.1, 'sine', v * 0.3, 0.01); } }
}
// A blow to you: lower and closer than one you deal, with no brightness to it.
function ouch(w) { const v = 0.11 + 0.17 * w; tn(360, 120, 0.1 + w * 0.08, 'triangle', v * 1.25); tn(90, 42, 0.14 + w * 0.1, 'sine', v * 1.15); nz(0.08 + w * 0.06, v * 1.1, 'bandpass', 800, 300, 0.7); if (w > 0.6) nz(0.16, v * 0.5, 'bandpass', 420, 180, 1.2, 0.02); }
// ----- the events that were silent, or shared a sound -----
function foEvent(e, H) {
  switch (e.t) {
    case 'txt': foHit(e, H); break;
    case 'pad': if (seen(e.x, e.y, 0) && !fogged(e.x, e.y)) { snd(spring); if (e.id === H.id) buzz(0.35, 45); } break;
    case 'land': if (seen(e.x, e.y, 0) && !fogged(e.x, e.y)) { const u = unitById(e.id); snd(landing, u && u.M ? u.M.h || 8 : 8, foGround(e.x, e.y)); if (e.id === H.id) buzz(0.5, 70); } break;
    case 'spawn': if (e.id === H.id && S.t > 120) snd(home, 1); break;
    case 'recalled': if (e.id === H.id) { chanStop(); snd(home, 0.8); } break;
    case 'weather': if (e.k) snd(gust, 1); break;
  }
}
// A launch pad: a coil let go, its wobble dying as you rise. A landing: weight, then what it lands on.
function spring() { tn(130, 520, 0.2, 'triangle', 0.17, 0, 23, 46); tn(260, 980, 0.16, 'sine', 0.07, 0.01, 23, 70); nz(0.34, 0.1, 'bandpass', 500, 2600, 1.1, 0.02); }
function landing(h, g) { const p = 1.35 - Math.min(0.7, Math.log2(1 + h / 5) * 0.22); tn(170 * p, 52 * p, 0.17, 'triangle', 0.24); tn(80 * p, 38, 0.22, 'sine', 0.2); nz(0.16, 0.16, 'lowpass', 1500, 220, 0.7); if (g !== 'wood' && g !== 'stone') nz(0.24, 0.05, 'bandpass', g === 'water' ? 1500 : 2600, 900, 0.8, 0.03); }
function home(k) { [523, 784, 1047, 1568].forEach(function (f, i) { tn(f, f, 0.22 + i * 0.05, 'sine', 0.026 * k, i * 0.055); }); nz(0.5, 0.018 * k, 'highpass', 3500, 7500, 0.8, 0.05); }
function gust(k) { nz(1.6, 0.07 * k, 'bandpass', 300, 900, 0.6); nz(1.9, 0.045 * k, 'bandpass', 900, 380, 0.7, 0.35); }
// Three knock-outs, told apart with your eyes shut: yours lands and rings upward; an ally's falls away; your own drops out from under you.
function koCue(e, H) {
  const by = e.by === H.id, me = e.id === H.id, u = unitById(e.id);
  if (by) { musicDip(0.45, 0.7); snd(function () { tn(150, 48, 0.3, 'sine', 0.3); tn(300, 110, 0.16, 'triangle', 0.2); nz(0.12, 0.2, 'lowpass', 3200, 400, 0.7); [784, 1175, 1568].forEach(function (f, i) { tn(f, f, 0.2 + i * 0.05, 'triangle', 0.075, 0.05 + i * 0.065); }); }); }
  else if (me) { musicDip(0.3, 1.2); snd(function () { tn(330, 48, 0.75, 'triangle', 0.24); tn(247, 41, 0.85, 'sine', 0.22, 0.04, 5, 9); nz(0.5, 0.2, 'lowpass', 1300, 120, 0.7); }); }
  else if (u && u.team === H.team) { spot(PAN, seen(e.x, e.y) ? 0.9 : 0.5, 1); snd(function () { tn(523, 392, 0.2, 'triangle', 0.12); tn(392, 247, 0.34, 'triangle', 0.12, 0.14); }); } // heard wherever it is: one of yours is down
  else if (seen(e.x, e.y)) sfx('ko');
}
// ----- cues for your own Pokémon, once a frame (main.js cues) -----
function foFrame(H) {
  if (FO.S !== S) foNew(); foBlows();
  if (H.basicN !== FO.bn) { if (H.range > 100 && FO.bn !== undefined && !H.dead) { spot(0, 1, 0.94 + Math.random() * 0.12); snd(loose, H.ty[0], H.basicN % 3 === 0); spot(); } FO.bn = H.basicN; } // a ranged basic attack left without a sound
  if (FO.hot > 0) FO.hot = Math.max(0, FO.hot - 0.006);
  // a move is back: a soft wooden tick, one pitch for each button. Only moves worth waiting for (5 s or more).
  for (let i = 0; i < 2; i++) { const c = H.cds[i]; if (c <= 0 && FO.cds[i] > 0 && !H.dead && H.mv[i] && H.mv[i].q.cd >= 300) snd(tock, i); FO.cds[i] = c; }
  if (!(H.biCd > 0) && FO.bi > 0 && !H.dead) snd(tock, 2); FO.bi = H.biCd;
  if (H.coin - FO.coin >= 8 && S.t - FO.coinAt > 14) { FO.coinAt = S.t; snd(chink, H.coin - FO.coin); } FO.coin = H.coin; // the trickle of 2s and 3s says nothing
  chan(H); steps(H);
  if (S.t % 20 === 0) allyLow(H);
}
// A ranged basic attack leaving: a flick of air and a hint of your type.
function loose(ty, boost) { nz(0.08, boost ? 0.16 : 0.12, 'bandpass', 900, 3200, 0.9); tn(boost ? 620 : 540, 230, 0.07, 'triangle', boost ? 0.13 : 0.09); if (ty) tsfx(ty, 0, 0.2, boost ? 1.1 : 0.6); }
function tock(i) { const f = [880, 1175, 1480][i]; tn(f, f * 0.97, 0.07, 'triangle', 0.19); tn(f * 2.76, f * 2.7, 0.04, 'sine', 0.09); }
function chink(n) { const k = Math.min(1, 0.55 + n / 120); spot(0, k, 0.97 + Math.random() * 0.06); tn(2093, 2093, 0.05, 'sine', 0.035); tn(2794, 2794, 0.13, 'sine', 0.032, 0.035); spot(); }
// A teammate within reach of your help drops under 30% while being hit: two soft notes from its side. Once until it has
// recovered, and at most every 8 s.
function allyLow(H) {
  for (let i = 0; i < S.mons.length; i++) { const m = S.mons[i]; if (m.team !== H.team || m === H) continue; const f = m.hp / m.mhp;
    if (m.dead || f > 0.5) { FO.low[m.id] = 0; continue; }
    if (f < 0.3 && !FO.low[m.id] && !H.dead && S.t - m.lastHurt < 60 && S.t - FO.lowAt > 480 && hyp(m.x - H.x, m.y - H.y) < 900) { FO.low[m.id] = 1; FO.lowAt = S.t; spot(clamp((m.x - camX) * zoom / (vw / 2), -1, 1) * 0.8, 1, 1); snd(function () { [0, 0.13].forEach(function (d) { tn(988, 932, 0.1, 'triangle', 0.075, d); tn(494, 466, 0.1, 'triangle', 0.05, d); }); }); spot(); } }
}
// A press that cannot work (js/hud.js pressNo): a dull double knock, so it was heard.
function foStraw(x) { spot(clamp((x - camX) * zoom / (vw / 2), -1, 1) * 0.7, 0.8, 0.94 + Math.random() * 0.12); snd(function () { for (let i = 0; i < 4; i++) nz(0.07, 0.09 - i * 0.015, 'bandpass', 3200 - i * 300, 1700, 1.1, i * 0.045); }); spot(); } // straw thrown aside: a camp's Pokémon is back (v156)
function foHop(x, y, big) { spot(clamp((x - camX) * zoom / (vw / 2), -1, 1) * 0.7, foLevel(x, y, S.human) * 0.8, 0.94 + Math.random() * 0.14); snd(function () { tn(big ? 150 : 230, big ? 70 : 120, 0.07, 'triangle', 0.09); nz(0.05, 0.05, 'lowpass', big ? 500 : 900); }); spot(); } // a minion lands outside its base
function foNo() { const n = performance.now(); if (n - FO.noAt < 180) return; FO.noAt = n; snd(function () { tn(196, 165, 0.05, 'triangle', 0.13); tn(185, 147, 0.07, 'triangle', 0.13, 0.07); }); }
// The heartbeat below 25% health is loud at first and settles, so a long fight at low health isn't a drum.
function foBeat(H, low) { if (!low) { FO.beats = 0; return; } spot(0, [1, 1, 0.85, 0.7, 0.6][Math.min(4, FO.beats++)], 1); sfx('beat'); spot(); }
// ----- channels: going home and scoring, a rising hum that stops when you do -----
function chan(H) { const k = H.dead ? '' : H.recall ? 'home' : H.scoring ? 'score' : ''; if (k === (FO.rec ? FO.rec.k : '')) return; chanStop(); if (k) snd(chanGo, k); }
function chanGo(k) {
  const a = AC, t = a.currentTime, g = a.createGain(), o = a.createOscillator(), p = a.createOscillator(), l = a.createOscillator(), lg = a.createGain(), T = k === 'home' ? 3 : 2.2, f = k === 'home' ? 196 : 294;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.008, t + 0.15); g.gain.linearRampToValueAtTime(0.022, t + T); o.type = 'triangle'; p.type = 'sine';
  o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 2, t + T); p.frequency.setValueAtTime(f * 1.5, t); p.frequency.linearRampToValueAtTime(f * 3, t + T);
  l.frequency.setValueAtTime(5, t); l.frequency.linearRampToValueAtTime(13, t + T); lg.gain.value = f * 0.03; l.connect(lg); lg.connect(o.frequency); lg.connect(p.frequency); o.connect(g); p.connect(g); g.connect(bus('sfx')); [o, p, l].forEach(function (x) { x.start(t); x.stop(t + T + 6); }); FO.rec = { k: k, g: g, L: [o, p, l] };
}
function chanStop() { const r = FO.rec; FO.rec = null; if (!r || !AC) return; try { const t = AC.currentTime; r.g.gain.cancelScheduledValues(t); r.g.gain.setTargetAtTime(0, t, 0.04); r.L.forEach(function (x) { x.stop(t + 0.3); }); } catch (e) { } }
// ----- footsteps -----
// Yours only, by the ground under you and your size, quiet enough to vanish in a fight. You walk for two thirds of a match,
// so they are clearest as you set off and for a step or two on new ground, then settle to half that; the left foot is a
// little softer and lower than the right. What flies or hovers has no feet.
function foGround(x, y) { const k = terAt(x, y); return k === TE.TALL || k === TE.LEAF ? 'tall' : groundAt(x, y); }
function steps(H) {
  const dx = H.x - FO.x, dy = H.y - FO.y, d = hyp(dx, dy); FO.x = H.x; FO.y = H.y;
  if (H.dead || H.air || H.dash || d > 14 || !H.moving || st.world === false) { FO.st = 14; if (!H.moving) FO.run = 0; return; }
  const h = H.M.h || 8, L = clamp(30 + h * 0.8, 32, 64); FO.st += d; if (FO.st < L) return; FO.st -= L; FO.ft = 1 - FO.ft;
  const g = foGround(H.x, H.y), fly = H.M.lo === 'f' || H.M.lo === 'h'; FO.run = g !== FO.gr ? Math.min(FO.run, 4) : FO.run + 1; FO.gr = g; if (fly && g !== 'tall') return;
  spot(FO.ft ? 0.07 : -0.07, (fly ? 0.6 : 1) * (FO.ft ? 1 : 0.82) * clamp(1.3 - FO.run * 0.08, 0.5, 1) * (1 - FO.hot * 0.55), (FO.ft ? 1 : 0.94) * (0.94 + Math.random() * 0.12)); snd(footstep, g, h); spot();
}
function footstep(g, h) {
  const w = Math.min(1, h / 22), v = 0.1 + w * 0.03;
  if (g === 'water') { nz(0.1, v * 0.65, 'bandpass', 1500, 600, 1.1); tn(420, 760, 0.05, 'sine', v * 0.55, 0.02); }
  else if (g === 'tall') { nz(0.12, v * 0.34, 'bandpass', 4600, 2600, 0.8); nz(0.07, v * 0.24, 'bandpass', 3000, 5200, 1, 0.05); }
  else if (g === 'sand') { nz(0.09, v * 1.15, 'bandpass', 2300, 1300, 0.7); }
  else if (g === 'stone') { nz(0.035, v * 1.7, 'bandpass', 2500, 1700, 1.4); tn(330, 240, 0.045, 'triangle', v * 1.6); }
  else if (g === 'wood') { tn(235, 175, 0.07, 'triangle', v * 1.3); tn(560, 470, 0.035, 'sine', v * 0.6); nz(0.02, v * 0.8, 'lowpass', 1800, 700, 0.7); }
  else if (g === 'dirt') { nz(0.05, v * 1.9, 'bandpass', 900, 350, 0.7); tn(170, 95, 0.055, 'triangle', v * 1.2); }
  else { nz(0.07, v * 1.5, 'bandpass', 1600, 800, 0.7); tn(150, 90, 0.055, 'triangle', v); } // grass and turf: soft, a little blade in it
  if (w > 0.6 && g !== 'water') tn(105, 48, 0.09, 'sine', v * 0.6 * w);
}
// ----- the world's quiet life -----
// Beds that run on (the river, the air, the Stadium's crowd) and small voices now and then (a bird, a cricket, a bubble).
// Five times a second (foleyInit), never by the frame: each bed's level goes toward what the place and the hour call for.
// A fight turns all of it down by 12 dB within a second and lets it back over three; the pause, the results and the menu
// silence it, and beds silent for two seconds are stopped, so they cost nothing.
// Each bed is a loop made once, off the main thread, from noises through filters that breathe slowly: running those filters
// live took the audio thread 28 ms of every second (rendered on the test machine), the loops take 6.
const BED = { on: null, off: 0, next: 0, cr: 0, buf: Object.create(null) };
// A bed's noises: filter, its frequency and width, the noise's speed, how fast and how deep its level breathes, how far that moves the filter, its share.
const BEDS = {
  river: [['bandpass', 520, 0.7, 0.8, 0.31, 0.22, 90, 1], ['bandpass', 1900, 0.9, 1.1, 0.83, 0.4, 420, 0.45]],
  air: [['lowpass', 420, 0.5, 0.55, 0.17, 0.5, 160, 1], ['bandpass', 3600, 0.6, 0.9, 0.34, 0.65, 500, 0.3]],
  rain: [['bandpass', 4800, 0.45, 1.3, 0.21, 0.12, 400, 0.7], ['bandpass', 1500, 0.5, 0.9, 0.13, 0.16, 140, 0.55], ['lowpass', 420, 0.5, 0.6, 0.09, 0.2, 60, 0.5]],
  storm: [['bandpass', 640, 0.9, 0.8, 0.27, 0.5, 330, 1], ['bandpass', 2700, 0.7, 1.1, 0.61, 0.5, 800, 0.35]],
  crowd: [['bandpass', 720, 0.7, 0.7, 0.37, 0.18, 80, 1], ['bandpass', 1500, 0.9, 1.3, 1.1, 0.25, 160, 0.4]]
};
function bedBuf(k) {
  if (BED.buf[k] !== undefined) return BED.buf[k]; BED.buf[k] = null; // null: on its way, or not to be had
  const O = typeof OfflineAudioContext !== 'undefined' ? OfflineAudioContext : typeof webkitOfflineAudioContext !== 'undefined' ? webkitOfflineAudioContext : null; if (!O) return null;
  try {
    const sr = AC.sampleRate, n = Math.round(sr * 5.5), e = Math.round(sr * 0.5), a = new O(1, n + e, sr), N = Math.round(sr * 2.7), b = a.createBuffer(1, N, sr), d = b.getChannelData(0); for (let i = 0; i < N; i++) d[i] = Math.random() * 2 - 1;
    BEDS[k].forEach(function (q) { const s = a.createBufferSource(), F = a.createBiquadFilter(), g = a.createGain(), l = a.createOscillator(), lg = a.createGain(), lf = a.createGain();
      s.buffer = b; s.loop = true; s.playbackRate.value = q[3]; F.type = q[0]; F.frequency.value = q[1]; F.Q.value = q[2]; g.gain.value = q[7]; l.frequency.value = q[4]; lg.gain.value = q[5] * q[7]; lf.gain.value = q[6]; l.connect(lg); lg.connect(g.gain); l.connect(lf); lf.connect(F.frequency); s.connect(F); F.connect(g); g.connect(a.destination); s.start(); l.start(); });
    a.oncomplete = function (ev) { const x = ev.renderedBuffer.getChannelData(0), o = AC.createBuffer(1, n, sr), y = o.getChannelData(0); y.set(x.subarray(0, n)); for (let i = 0; i < e; i++) { const t = i / e * 1.5708; y[i] = x[i] * Math.sin(t) + x[n + i] * Math.cos(t); } BED.buf[k] = o; }; // its end runs into its start
    const p = a.startRendering(); if (p && p.catch) p.catch(function () { });
  } catch (err) { }
  return null;
}
function ambOn() { return st.snd && st.world !== false && S && !S.over && !paused && AC && AC.state === 'running' && !document.hidden && $('vs').classList.contains('hid'); }
// A bed playing, at level 0 to begin with; null while it is being made.
function bedOn(k) {
  const L = BED.on || (BED.on = {}); if (L[k]) return L[k]; const b = bedBuf(k); if (!b) return null; const a = AC, s = a.createBufferSource(), g = a.createGain(), p = k === 'river' && a.createStereoPanner ? a.createStereoPanner() : null;
  s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g); if (p) { g.connect(p); p.connect(bus('amb')); } else g.connect(bus('amb')); s.start(0, Math.random() * 5); return L[k] = { g: g.gain, p: p ? p.pan : null, s: s, n: p || g };
}
function ambStop() { const B = BED.on; BED.on = null; if (B) for (const k in B) { try { B[k].s.stop(); B[k].n.disconnect(); } catch (e) { } } }
// How near the river is (0 to 1) and which side: the ground sampled at eight points on three rings.
function ambWater(x, y) { let n = 0, sx = 0; for (let r = 0; r < 3; r++) for (let i = 0; i < 8; i++) { const a = i * 0.7854 + r * 0.26, R = 70 + r * 120, c = Math.cos(a), k = terAt(x + c * R, y + Math.sin(a) * R); if (k === TE.DEEP || k === TE.SHAL || k === TE.FORD) { const w = 1 - r * 0.28; n += w; sx += c * w; } } return [Math.min(1, n / 5), n ? sx / n : 0]; }
function ambTick() {
  if (!AC) return; const on = ambOn(), t = AC.currentTime;
  if (!on) { if (BED.on) { if (!BED.off++) for (const k in BED.on) BED.on[k].g.setTargetAtTime(0, t, 0.2); else if (BED.off > 10) { ambStop(); BED.off = 0; } } chanGone(); return; }
  BED.off = 0; const H = S.human, dk = typeof TODK === 'number' ? TODK : 0, q = 1 - 0.75 * FO.hot, go = function (k, v, pan) { const b = v > 0.002 || BED.on && BED.on[k] ? bedOn(k) : null; if (!b) return; b.g.setTargetAtTime(v, t, 0.35); if (b.p) b.p.setTargetAtTime(pan, t, 0.4); };
  if (MAP.id === 'arena') { go('crowd', (0.025 + Math.max(0, Math.min(1, cheer)) * 0.038) * (0.5 + 0.5 * q)); return; } // the crowd's murmur swells with its cheer
  const W = ambWater(camX, camY); go('river', W[0] * 0.062 * q, W[1] * 0.6); go('air', (foGround(H.x, H.y) === 'tall' ? 0.034 : 0.023) * q);
  const wx = typeof WX === 'object' ? WX : { a: 0, k: '' }, fair = wx.a > 0.2 && wx.k !== 'sun' ? 0 : 1; go('rain', wx.k === 'rain' ? wx.a * 0.06 * q : 0); go('storm', wx.k === 'sand' ? wx.a * 0.07 * q : wx.k === 'rain' ? wx.a * 0.012 * q : 0); // js/weather.js; the birds and crickets wait for it to pass
  if (t > BED.next) { BED.next = t + (dk < 0.5 ? 2.2 + Math.random() * 5.5 : 5 + Math.random() * 8); if (dk < 0.72 && FO.hot < 0.5 && fair) ambVoice(bird, 0.8); }
  if (dk > 0.35 && fair && t > BED.cr) { BED.cr = t + 0.75 + Math.random() * 1.1 / (0.4 + dk); if (FO.hot < 0.5) ambVoice(cricket, Math.min(1, (dk - 0.3) * 1.6)); }
  if (W[0] > 0.35 && Math.random() < 0.09 && FO.hot < 0.5) ambVoice(bubble, W[0], W[1]);
}
function chanGone() { if (FO.rec && (!S || S.over || paused)) chanStop(); }
// One small voice, somewhere to the side, through the world's level.
function ambVoice(f, k, x) { const a = AC, g = a.createGain(), p = a.createStereoPanner ? a.createStereoPanner() : a.createGain(); g.gain.value = k; if (p.pan) p.pan.value = x === undefined ? (Math.random() * 1.6 - 0.8) : x * 0.8; g.connect(p); p.connect(bus('amb')); SPOT = g; VAR = 1; try { f(); } catch (e) { } spot(); }
// Four songs, each a few notes that slide: made up, not any real bird's.
function bird() {
  const f = 2500 + Math.random() * 1500, k = (Math.random() * 4) | 0, v = 0.02 + Math.random() * 0.018;
  if (k === 0) for (let i = 0; i < 3; i++) tn(f, f * 1.28, 0.08, 'sine', v, i * 0.13);
  else if (k === 1) { tn(f * 1.2, f * 0.92, 0.17, 'sine', v); tn(f * 0.95, f * 0.8, 0.24, 'sine', v * 0.9, 0.22); }
  else if (k === 2) for (let i = 0; i < 6; i++) tn(f * (i % 2 ? 1.16 : 1), f * (i % 2 ? 1.1 : 1.05), 0.045, 'sine', v * 0.8, i * 0.058);
  else { tn(f * 0.8, f * 1.1, 0.11, 'sine', v); tn(f * 1.1, f * 1.45, 0.09, 'sine', v, 0.16); tn(f * 1.3, f * 0.9, 0.2, 'sine', v * 0.8, 0.29); }
}
// Three to five quick pulses, high and dry.
function cricket() { const f = 4100 + Math.random() * 500, n = 3 + ((Math.random() * 3) | 0), v = 0.018 + Math.random() * 0.012; for (let i = 0; i < n; i++) tn(f, f * 0.99, 0.034, 'sine', v, i * 0.047); }
function bubble() { const f = 380 + Math.random() * 380; tn(f, f * 1.7, 0.06, 'sine', 0.035); if (Math.random() < 0.5) tn(f * 1.2, f * 2, 0.05, 'sine', 0.025, 0.09); }
// ----- the menus -----
// Every button answers: a soft wooden tap; opening and closing a page, a switch on and off, and Play each have their own.
// Heard on the click, after the button has done its work, so a switch sounds like what it became. The battle's own
// buttons (moves, attack, shop purchases) have the sounds of what they do.
const UIS = {
  tap: function () { tn(620, 540, 0.06, 'triangle', 0.2); tn(1240, 1100, 0.03, 'sine', 0.08); nz(0.03, 0.1, 'bandpass', 2600, 1800, 1.2); },
  open: function () { tn(440, 660, 0.09, 'triangle', 0.08); tn(660, 990, 0.1, 'sine', 0.045, 0.03); nz(0.12, 0.03, 'bandpass', 1400, 3200, 0.8); },
  back: function () { tn(600, 420, 0.1, 'triangle', 0.15); nz(0.1, 0.06, 'bandpass', 2600, 1200, 0.8); },
  on: function () { tn(587, 587, 0.05, 'triangle', 0.09); tn(880, 880, 0.1, 'triangle', 0.07, 0.05); },
  off: function () { tn(587, 587, 0.05, 'triangle', 0.09); tn(392, 392, 0.1, 'triangle', 0.07, 0.05); },
  go: function () { tn(140, 60, 0.2, 'sine', 0.26); tn(280, 140, 0.1, 'triangle', 0.16); nz(0.05, 0.12, 'lowpass', 3000, 700, 0.7); [523, 784, 1047].forEach(function (f, i) { tn(f, f, 0.14 + i * 0.08, 'triangle', 0.085, i * 0.06); }); }
};
function uiKind(b) {
  const id = b.id || ''; if (b.disabled || b.getAttribute('aria-disabled') === 'true' || b.closest('#btns') || (b.closest('#shop') && !b.closest('.tabs') && !/^Close$/.test(b.getAttribute('aria-label') || ''))) return '';
  if (b.getAttribute('role') === 'switch') return b.getAttribute('aria-checked') === 'true' ? 'on' : 'off';
  if (id === 'go' || id === 'again') return 'go';
  if (id === 'back' || id === 'resume' || id === 'ffno' || b.classList.contains('shx') || /x$/.test(id) || b.getAttribute('aria-label') === 'Close') return 'back';
  if (id === 'gear' || id === 'trn' || id === 'pick' || id === 'howb' || id === 'credb' || id === 'bakb' || id === 'pz' || id === 'shopb' || b.classList.contains('card')) return 'open';
  return 'tap';
}
function uiSound(b, again) { const k = uiKind(b); if (!k || !st.snd || !AC) return; if (AC.state !== 'running' && !again) { setTimeout(function () { uiSound(b, true); }, 120); return; } spot(); snd(UIS[k]); } // the first tap of a visit is also what starts the sound: a moment's grace
// Choosing a Pokémon: its own cry, as soon as it is in (within a second and a half; later would answer nothing).
function crySoon(dex) { const t = Date.now(); if (!st.snd || st.cries === false || !AC) return; cryLoad(dex); const go = function () { if (cries[dex] || cries[dex] === false) cry(dex, 1, 0.42); else if (Date.now() - t < 1500) setTimeout(go, 60); }; go(); }
function foleyInit() {
  setInterval(ambTick, 200);
  document.addEventListener('click', function (e) { const b = e.target && e.target.closest && e.target.closest('button,[role=button],[role=switch],summary'); if (!b || !AC) return; const pick = b.closest('#detail .acts') || b.id === 'rand'; setTimeout(function () { uiSound(b); if (pick && st.pick) { const L = LBYDEX[st.pick.base]; if (L) crySoon(L.m.dex); } }, 0); }, true);
}
