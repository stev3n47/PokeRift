'use strict';
// ===== Move animations: each move's own animation from Pokémon Showdown, played on the map =====
// js/moveanims.js holds Showdown's animation for each move (built by tools/build-moveanims.js). They are written for
// Showdown's battle screen: the user in front, the target behind, effect pictures moved between the two, and the two
// Pokémon nudged about. Here a stand-in for that screen records what an animation does, once per move, and the game
// replays the recording on the map: Showdown's line from user to target is laid along the line from the Pokémon to
// where its move is going, and the clock is set so that Showdown's moment of impact lands when the hit really lands.
// It is all drawing: nothing here touches the match.
const MA_FX = 'img/fx/'; // the effect pictures (CC0), copied from Showdown's fx folder
const MA_FX_REMOTE = srcParam('fx', 'https://raw.githubusercontent.com/smogon/pokemon-showdown-client/master/play.pokemonshowdown.com/fx/');
// pictures that are not CC0 (GPL or CC BY-SA) are not shipped with the game; they are fetched from Showdown's repository
const MA_REMOTE = { 'icicle.png': 1, 'icicle-pink.png': 1, 'lightning.png': 1, 'bone.png': 1, 'rocks.png': 1, 'rock1.png': 1, 'rock2.png': 1 };
const MA_K = 0.5;             // world units per Showdown pixel: Showdown's Pokémon are about twice the size of ours
const MA_SIZE = 1.25 * MA_K;  // effect pictures are drawn at Showdown's mid-field size
const MA_Y0 = 20;             // Showdown places effects on a Pokémon's middle; ours stand this far above their feet
const MA_MAX = 10;            // animations playing at once
// Background flashes that use a picture: the colour that stands in for it
const MA_BGC = { 'weather-sunnyday': '#ffd27a', 'weather-raindance': '#5a78b0', 'weather-sandstorm': '#c8a060', 'weather-hail': '#d8ecff', 'weather-psychicterrain': '#c27af0', 'weather-electricterrain': '#f8e060', 'weather-grassyterrain': '#70c050', 'weather-mistyterrain': '#f0b0e0', 'bg-space': '#120f2e' };
const MA_EASE = {
  linear: function (p) { return p; }, swing: function (p) { return 0.5 - Math.cos(p * Math.PI) / 2; },
  accel: function (p) { return p * p; }, decel: function (p) { return 1 - (1 - p) * (1 - p); },
};
const maRec = {}, maImg = {}, maLive = [], maOff = {};
let maLastT = -1;
function maId(n) { return typeof XMOVES !== 'undefined' && XMOVES[n] ? '' : String(n || '').toLowerCase().replace(/[^a-z0-9]/g, ''); } // a crossover fighter's move (js/crossmoves.js) is drawn by js/main.js, not by a Pokémon move of the same name
// js/moveanims.js is a fifteenth of the scripts' parsing and a tenth of their download, and the menu needs none of it: it is
// fetched once the menu is up, or as a match starts (v137). Until it is in, a move plays without its nudges.
let maGot = 0;
function maFetch() {
  const l = document.getElementById('madata'); if (maGot || !l || typeof SDX !== 'undefined') return; maGot = 1;
  const s = document.createElement('script'); s.dataset.later = '1'; s.src = l.href; s.onload = function () { if (typeof S !== 'undefined' && S) maPreload(S); }; s.onerror = function () { maGot = 0; s.remove(); }; document.head.appendChild(s);
}
window.addEventListener('load', function () { setTimeout(maFetch, 1200); });
function maHas(n) { return typeof SDX !== 'undefined' && !!SDX.moves[maId(n)]; }

// --- recording: run Showdown's animation against stand-ins and keep what it asked for ---
function maSprite(front) {
  return {
    x: 0, y: 0, z: front ? 200 : 0, isFrontSprite: front, isMissedPokemon: false, sp: { w: 96, h: 96, self: front ? 2 : 1 }, q: [], at: 0,
    behindx: function (o) { return this.x + (front ? 1 : -1) * o; }, behindy: function (o) { return this.y + (front ? -1 : 1) * o; },
    leftof: function (o) { return this.x + (front ? 1 : -1) * o; }, behind: function (o) { return this.z + (front ? 1 : -1) * o; },
    delay: function (t) { this.at += t || 0; return this; },
    anim: function (end, tr) { const e = Object.assign({ x: this.x, y: this.y, z: this.z, scale: 1, opacity: 1, time: 500 }, end); this.q.push({ t0: this.at, t1: this.at + e.time, e: e, tr: tr }); this.at += e.time; return this; },
  };
}
function maColor(b) {
  const m = /#[0-9a-f]{6}\b|#[0-9a-f]{3}\b|rgba?\([^)]*\)/i.exec(b); if (m) return m[0];
  const u = /fx\/([a-z0-9-]+)\./i.exec(b); return u ? MA_BGC[u[1]] || null : null;
}
function maRecord(n) {
  const id = maId(n); if (id in maRec) return maRec[id]; if (typeof SDX === 'undefined') return null; // not in yet: asked again
  const entry = SDX.moves[id]; if (!entry) return (maRec[id] = null);
  const A = maSprite(false), D = maSprite(true), fx = [], bg = []; let shake = 0;
  const sc = {
    timeOffset: 0, acceleration: 1, animating: true, battle: { gen: 9, mySide: { x: 0, y: 0, z: 0 } },
    showEffect: function (eff, s, e, tr, after) { return this.animateEffect(null, eff, s, e, tr, after); },
    animateEffect: function (prev, eff, s, e, tr, after) {
      if (typeof eff === 'string') eff = SDX.fx[eff];
      s = Object.assign({}, s); e = Object.assign({}, e);
      if (!s.time) s.time = 0; if (!e.time) e.time = s.time + 500;
      s.time += this.timeOffset; e.time += this.timeOffset;
      ['scale', 'xscale', 'yscale'].forEach(function (k) { if (!e[k] && e[k] !== 0 && s[k]) e[k] = s[k]; });
      e = Object.assign({}, s, e);
      const f = { url: eff && eff.url, self: eff && eff.self, w: eff ? eff.w : 0, h: eff ? eff.h : 0, oy: eff && eff.y || 0, s: s, e: e, tr: tr, after: after };
      if (prev && prev.e) prev.cut = s.time;
      if (f.url || f.self) fx.push(f);
      return f;
    },
    backgroundEffect: function (b, dur, op, delay) { const c = maColor(b); if (c) bg.push({ c: c, t0: delay || 0, t1: (delay || 0) + dur + 250, op: op === undefined ? 1 : op }); },
    wait: function (t) { this.timeOffset += t; },
    // a few moves (Earthquake and the like) shake Showdown's whole background: kept as a screen shake
    $bg: { animate: function (o, d) { shake += d || 0; return this; }, delay: function () { return this; } },
  };
  try { entry.anim(sc, [A, D]); } catch (err) { return (maRec[id] = null); }
  let T = 0, hit = -1;
  fx.forEach(function (f) { T = Math.max(T, f.e.time + (f.after === 'fade' ? 100 : f.after === 'explode' ? 200 : 0)); });
  [A, D].forEach(function (s) { if (s.q.length) T = Math.max(T, s.q[s.q.length - 1].t1); });
  bg.forEach(function (b) { T = Math.max(T, b.t1); });
  // the moment of impact: when the target is first knocked back; failing that, halfway through
  for (let i = 0; i < D.q.length && hit < 0; i++) { const e = D.q[i].e; if (Math.abs(e.x) + Math.abs(e.y) + Math.abs(e.z - 200) > 1) hit = D.q[i].t0; }
  if (hit < 0) hit = Math.min(T * 0.5, 500);
  const files = {}; fx.forEach(function (f) { if (f.url) files[f.url] = 1; });
  return (maRec[id] = { fx: fx, bg: bg, A: A.q, D: D.q, T: Math.max(T, shake), hit: hit, shake: shake, files: Object.keys(files) });
}
// Each picture shrunk once to the art-pixel grid at its usual size, with a few alpha steps and fewer shades, then drawn
// unsmoothed and snapped to whole art pixels: Showdown's soft paintings take the sprites' pixel grain (v115: drawn
// smoothed, they looked blurry beside the crossover effects).
const maPxC = {};
function maPx(file, im) {
  let c = maPxC[file]; if (c) return c;
  const w = Math.max(1, Math.round(im.naturalWidth * MA_SIZE / 2)), h = Math.max(1, Math.round(im.naturalHeight * MA_SIZE / 2));
  c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, w, h);
  try { const D = g.getImageData(0, 0, w, h), d = D.data; for (let i = 0; i < d.length; i += 4) { const a = d[i + 3]; d[i + 3] = a >= 190 ? 255 : a >= 110 ? 170 : a >= 45 ? 90 : 0; for (let k = 0; k < 3; k++) d[i + k] = Math.min(255, Math.round(d[i + k] / 20) * 20); } g.putImageData(D, 0, 0); } catch (er) { }
  return (maPxC[file] = c);
}
function maPic(file) {
  let im = maImg[file]; if (im) return im;
  im = maImg[file] = new Image(); im.ok = false;
  im.onload = function () { im.ok = true; };
  if (!MA_REMOTE[file]) im.src = MA_FX + file;
  else getAsset(MA_FX_REMOTE + file).then(function (r) { return r.blob(); }).then(function (b) { im.src = URL.createObjectURL(b); }).catch(function () { });
  return im;
}
// Load the pictures a match's moves will need before they are first used.
// A move js/main.js draws with pixelfx (js/movefx.js) needs none of its pictures, only how it moves the Pokémon.
function maOwn(n) { return typeof mLook === 'function' && !!mLook(n) && !mTintBad; } // (every one of the 937 has since v120; without, the page can't read pictures back: opened from disk)
function maPreload(S) { maFetch(); S.mons.forEach(function (u) { (u.mv || []).concat(u.ultMv ? [u.ultMv] : []).forEach(function (m) { const r = m && !maOwn(m.n) && maRecord(m.n); if (r) r.files.forEach(maPic); }); }); }

// --- playing ---
// A cast starts the animation. Its clock is run up to twice as fast, and its start skipped, so the impact lands on time.
function maCast(e) {
  const u = byId(S, e.id); if (!u || !u.cast) return;
  const rec = maRecord(e.mn); if (!rec) return;
  const q = u.cast.mv.q, k = e.k, tick = 1000 / 60, self = moveRange(u.cast.mv) > 5000;
  let ms = e.w; // ticks from the start of the cast to the hit
  if (k === 'air' || k === 'leap' || k === 'burrow') ms += q.T; else if (k === 'rain' || k === 'erupt') ms += 18; else if (k === 'dash') ms += q.t >> 1;
  else if (k === 'shot' || k === 'multi' || k === 'hex') ms += Math.hypot(e.tx - u.x, e.ty - u.y) / q.spd;
  ms *= tick;
  const rate = clamp(rec.hit / Math.max(ms, 1), 1, 2), t0 = Math.max(0, rec.hit - ms * rate);
  const tg = e.tg ? byId(S, e.tg) : null;
  let tx = e.tx, ty = e.ty; if (k === 'erupt') { tx = u.x + e.ax * 250; ty = u.y + e.ay * 250; }
  if (maLive.length >= MA_MAX) { const i = maLive.findIndex(function (a) { return a.u !== S.human; }); maLive.splice(i < 0 ? 0 : i, 1); }
  maLive.push({ rec: rec, u: u, tg: self ? null : (k === 'rain' || k === 'erupt' || k === 'nova' || k === 'cone' ? null : tg), self: self, ax: u.x, ay: u.y, tx: tx, ty: ty, fx: e.ax, fy: e.ay,
    t: t0, rate: rate, k: k, shot: k === 'shot' || k === 'multi' || k === 'hex', pid: 0, fixA: k === 'shot' || k === 'multi' || k === 'hex' || k === 'rain' || k === 'erupt',
    own: maOwn(e.mn), lite: typeof mLite === 'function' && mLite(e.mn, e.k) }); // drawn with pixelfx: only its moves of the Pokémon and its shake are kept
}
function maShot(e) { for (let i = maLive.length - 1; i >= 0; i--) { const a = maLive[i]; if (a.u.id === e.id && a.shot && !a.pid) { a.pid = e.pid; a.ax = a.u.x; a.ay = a.u.y; return; } } }
// A single shot that Showdown's animation follows is drawn faintly by the game (main.js), so the two do not double up.
function maTracks(pid) { for (let i = 0; i < maLive.length; i++) if (maLive[i].pid === pid && maLive[i].k !== 'multi') return true; return false; }
function maImpact(e) {
  if (!e.pid) return;
  for (let i = 0; i < maLive.length; i++) { const a = maLive[i]; if (a.pid === e.pid) { a.tg = null; a.tx = e.x; a.ty = e.y + 14; a.t = Math.max(a.t, a.rec.hit); a.rate = 1; a.pid = -1; } }
}
// Showdown's (x, y, z) to the map: z runs from the user (0) to the target (200), x runs across that line, y is height.
function maFrame(a) {
  const u = a.u; let ax = a.ax, ay = a.ay;
  if (!a.fixA && !u.dead) { ax = a.ax = u.x; ay = a.ay = u.y; }
  let tx = a.tx, ty = a.ty;
  if (a.self) { tx = ax; ty = ay; } else if (a.tg && !a.tg.dead) { tx = a.tx = a.tg.x; ty = a.ty = a.tg.y; }
  let dx = tx - ax, dy = ty - ay, len = Math.hypot(dx, dy);
  if (len < 30) { dx = a.fx || 1; dy = a.fy || 0; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; len = a.self ? 0 : 60; } else { dx /= len; dy /= len; }
  return { ax: ax, ay: ay, ux: dx, uy: dy, nx: -dy, ny: dx, len: len };
}
function maMap(F, x, y, z) { const al = z / 200 * F.len, ac = x * MA_K; return { x: F.ax + F.ux * al + F.nx * ac, y: F.ay + F.uy * al + F.ny * ac, h: y * MA_K }; }
function maEase(tr) { return tr === 'swing' ? MA_EASE.swing : tr === 'accel' ? MA_EASE.accel : tr === 'decel' ? MA_EASE.decel : MA_EASE.linear; }
// A thrown effect ('ballistic') arcs up on its way; 'ballisticUnder' dips.
function maArc(tr) { return tr === 'ballistic' || tr === 'ballistic2' || tr === 'ballistic2Back' ? 1 : tr === 'ballisticUnder' || tr === 'ballistic2Under' ? -1 : 0; }
function lerp(a, b, k) { return a + (b - a) * k; }
function maFxAt(f, t) {
  if (f.cut !== undefined && t >= f.cut) return null;
  const s = f.s, e = f.e; if (t < s.time) return null;
  const d = e.time - s.time, p = d > 0 ? Math.min(1, (t - s.time) / d) : 1, k = maEase(f.tr)(p);
  const sc0 = s.scale === undefined ? 1 : s.scale, sc1 = e.scale === undefined ? sc0 : e.scale;
  const o = { x: lerp(s.x || 0, e.x || 0, k), y: lerp(s.y || 0, e.y || 0, k), z: lerp(s.z || 0, e.z || 0, k), arc: maArc(f.tr) * 4 * p * (1 - p),
    xs: lerp(s.xscale === undefined ? sc0 : s.xscale, e.xscale === undefined ? sc1 : e.xscale, k), ys: lerp(s.yscale === undefined ? sc0 : s.yscale, e.yscale === undefined ? sc1 : e.yscale, k),
    op: lerp(s.opacity === undefined ? 1 : s.opacity, e.opacity === undefined ? 1 : e.opacity, k), arcLen: Math.hypot((e.x || 0) - (s.x || 0), (e.z || 0) - (s.z || 0)) };
  const over = t - e.time;
  if (over > 0) {
    if (f.after === 'fade') { if (over > 100) return null; o.op *= 1 - over / 100; }
    else if (f.after === 'explode') { if (over > 200) return null; const q = over / 200; o.xs *= 1 + 2 * q; o.ys *= 1 + 2 * q; o.op *= 1 - q; }
  }
  return o;
}
// Where a Pokémon's sprite has been moved to, in Showdown's terms, at time t.
function maSprAt(q, base, t) {
  let p = base;
  for (let i = 0; i < q.length; i++) {
    const a = q[i]; if (t < a.t0) break;
    const d = a.t1 - a.t0, k = d > 0 ? maEase(a.tr)(Math.min(1, (t - a.t0) / d)) : 1;
    p = { x: lerp(p.x, a.e.x, k), y: lerp(p.y, a.e.y, k), z: lerp(p.z, a.e.z, k), opacity: lerp(p.opacity, a.e.opacity, k) };
    if (t < a.t1) break;
  }
  return p;
}
// How far, in world units, it carries the caster and the one it hits. The ring and shadow under a body stay where the game
// has it, so it must not stray far or long (v137: before, up to 40 each way for the whole animation, so a fighter was drawn
// on top of its foe for up to a second after the blow). A move that the game itself carries the Pokémon through (MA_MOVES)
// adds only a small hop, and one that strikes from afar a lean. All of it is over MA_BACK ms after the hit.
const MA_LUNGE = 24, MA_LEAN = 10, MA_FLINCH = 12, MA_BACK = 170, MA_MOVES = { dash: 1, leap: 1, air: 1, burrow: 1, blink: 1, flurry: 1 };
function maNudge(F, q, base, t, id, max, env) {
  if (!id || !q.length || env <= 0) return;
  const p = maSprAt(q, base, t), P = maMap(F, p.x, p.y, p.z), B = maMap(F, base.x, base.y, base.z);
  let dx = P.x - B.x, dy = P.y - B.y; const l = Math.hypot(dx, dy); const k = l > max ? max / l * env : env;
  maOff[id] = { x: Math.round(dx * k / 2) * 2, y: Math.round(dy * k / 2) * 2, h: Math.round(clamp(P.h - B.h, -6, max > MA_LEAN ? 16 : 8) * env / 2) * 2, a: 1 - (1 - clamp(p.opacity, 0.3, 1)) * env };
}
// Each frame: advance the clocks, nudge the Pokémon, and draw every effect.
function drawMoveAnims() {
  for (const k in maOff) delete maOff[k];
  const dt = maLastT < 0 ? 0 : (S.t - maLastT) * 1000 / 60; maLastT = S.t;
  if (!maLive.length) return;
  ctx.imageSmoothingEnabled = false;
  for (let i = maLive.length - 1; i >= 0; i--) {
    const a = maLive[i], r = a.rec;
    if (!paused) {
      if (a.pid > 0) { // while the shot flies, Showdown's target is the shot itself, so its effects travel the shot's real path
        const p = S.proj.find(function (p) { return p.id === a.pid; });
        if (p) { a.tg = null; a.tx = p.x; a.ty = p.y + 14; } else a.pid = -1; // gone without a reported hit
      }
      a.t += dt * a.rate;
      if (a.t >= r.hit && a.rate > 1) a.rate = 1;
      if (a.pid > 0) a.t = Math.min(a.t, r.hit - 1); // the shot is still flying: hold the impact back until it lands
    }
    if (a.t > r.T || (a.u.dead && a.t < r.hit)) { maLive.splice(i, 1); continue; }
    const F = maFrame(a), t = a.t;
    if (!seen((F.ax + a.tx) / 2, (F.ay + a.ty) / 2, F.len / 2 + 200)) continue;
    if (r.shake && !a.shook && t >= r.hit) { a.shook = true; if (st.shake) trauma = Math.min(1, trauma + 0.3); }
    // background flashes: a soft wash of colour around the target
    for (let j = 0; j < r.bg.length && !st.calm && !a.lite; j++) { // Fewer effects: no washes
      const b = r.bg[j]; if (t < b.t0 || t > b.t1) continue;
      const env = Math.min(1, (t - b.t0) / 250, (b.t1 - t) / 250), cx = F.ax + F.ux * F.len * 0.6, cy = F.ay + F.uy * F.len * 0.6, R = 150 + F.len * 0.5;
      const gr = ctx.createRadialGradient(cx, cy, 0, cx, cy, R); gr.addColorStop(0, b.c); gr.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.35 * b.op * env; ctx.fillStyle = gr; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
    }
    for (let j = 0; j < r.fx.length; j++) {
      const f = r.fx[j]; if (f.self ? f.self === 1 && MA_MOVES[a.k] : a.lite || a.own) continue; /* a move the game carries it through leaves its own after-images (main.js), behind it: these ran ahead. own: Showdown's pictures aren't fetched to stand in for its effect's for the second those may take (v137) */ const o = maFxAt(f, t); if (!o || o.op <= 0.01) continue;
      const P = maMap(F, o.x, o.y, o.z), h = P.h + o.arc * (o.arcLen * MA_K * 0.35);
      if (f.self) { // a copy of the Pokémon itself, for after-images
        const v = f.self === 1 ? a.u : a.tg; const set = v && v.M && unitSet(v);
        if (set) { ctx.globalAlpha = o.op * 0.6; scDraw(ctx, set, 'Idle', S.t, v.row, P.x, P.y + 2 - h, 2 * Math.min(o.xs, 1.5), null); }
        continue;
      }
      const im = maPic(f.url); if (!im.ok) continue;
      const w = f.w * o.xs * MA_SIZE, hh = f.h * o.ys * MA_SIZE; if (w < 1 || hh < 1) continue;
      ctx.globalAlpha = Math.min(1, o.op); const dw = Math.max(2, Math.round(w / 2) * 2), dh = Math.max(2, Math.round(hh / 2) * 2);
      ctx.drawImage(maPx(f.url, im), Math.round((P.x - dw / 2) / 2) * 2, Math.round((P.y - MA_Y0 - h - dh / 2 + f.oy * o.ys * MA_SIZE) / 2) * 2, dw, dh);
    }
    const env = clamp(1 - (t - r.hit - 60) / MA_BACK, 0, 1);
    maNudge(F, r.A, { x: 0, y: 0, z: 0, opacity: 1 }, t, a.u.id, MA_MOVES[a.k] ? 0 : a.k === 'melee' || a.k === 'nova' ? MA_LUNGE : MA_LEAN, env);
    if (a.tg && a.tg !== a.u) maNudge(F, r.D, { x: 0, y: 0, z: 200, opacity: 1 }, t, a.tg.id, MA_FLINCH, clamp(1 - (t - r.hit - 200) / MA_BACK, 0, 1));
  }
  ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = false;
}
function maReset() { maLive.length = 0; maLastT = -1; for (const k in maOff) delete maOff[k]; }
