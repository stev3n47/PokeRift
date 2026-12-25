// Sound (v137): the voices, the world's sounds (js/foley.js) and the move samples' levels, on a stand-in for Web Audio.
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const { load, picker, ROOT } = require('./load');
const src = function (f) { return fs.readFileSync(path.join(ROOT, f), 'utf8'); };
// The page's globals the sound code reads, and an audio context that only notes what is asked of it.
const PAGE = `
var st = { snd: true, cries: true, world: true }, camX = 0, camY = 0, zoom = 1, vw = 1280, vh = 720, paused = false, cheer = 0, TODK = 0, S = null, TE = { DEEP: 0, SHAL: 1, SAND: 2, LAWN: 3, TALL: 4, WOOD: 5, ROCK: 6, DIRT: 7, PAVE: 8, PLANK: 9, LEAF: 10, FORD: 11, YARD: 12 };
var srcParam = function (n, d) { return d; }, seen = function () { return true; }, fogged = function () { return false; }, unitById = function (id) { return S.units.find(function (u) { return u.id === id; }); }, buzz = function () { }, TERR = 3, terAt = function () { return TERR; }, groundAt = function () { return ['water', 'water', 'sand', 'grass', 'grass', 'grass', 'stone', 'dirt', 'stone', 'wood', 'grass', 'water', 'stone'][TERR]; };
var document = { hidden: false, createElement: function () { return { canPlayType: function () { return 'probably'; } }; } }, $ = function () { return { classList: { contains: function () { return true; } } }; }, performance = { now: function () { return Date.now(); } };
var MADE = [], par = function (v) { return { value: v, ev: [], setValueAtTime: function (x, t) { this.ev.push([t, x]); return this; }, linearRampToValueAtTime: function (x, t) { this.ev.push([t, x]); return this; }, exponentialRampToValueAtTime: function (x, t) { if (!(x > 0)) throw new Error('an exponential ramp to ' + x); this.ev.push([t, x]); return this; }, setTargetAtTime: function () { return this; }, cancelScheduledValues: function () { return this; } }; };
var node = function (k) { const n = { k: k, to: [], connect: function (x) { this.to.push(x); return x; }, disconnect: function () { }, start: function (t) { this.t0 = t || 0; }, stop: function (t) { if (this.t0 === undefined) throw new Error('InvalidStateError: stop before start'); this.t1 = t; }, gain: par(1), frequency: par(350), Q: par(1), pan: par(0), playbackRate: par(1), threshold: par(0), knee: par(0), ratio: par(0), attack: par(0), release: par(0) }; MADE.push(n); return n; };
var FAKE = { state: 'running', currentTime: 1, sampleRate: 8000, destination: {}, createBuffer: function (c, n, sr) { const d = new Float32Array(n); return { length: n, sampleRate: sr, duration: n / sr, numberOfChannels: 1, getChannelData: function () { return d; } }; } };
['Oscillator', 'Gain', 'BufferSource', 'BiquadFilter', 'StereoPanner', 'DynamicsCompressor'].forEach(function (k) { FAKE['create' + k] = function () { return node(k); }; });
0`;
function page() { const G = load(); G.get(PAGE); G.get(src('js/audio.js') + '\n0'); G.get(src('js/foley.js') + '\n0'); G.get('AC = FAKE; snd = function (f, a, b, c, d) { if (st.snd) f(a, b, c, d); }; 0'); return G; } // snd as in the page, but an error is not swallowed

test('every sound the game asks for by name exists', function () {
  const a = src('js/audio.js'), has = new Set(Array.from(a.matchAll(/n === '(\w+)'/g)).map(function (m) { return m[1]; })), asked = new Set();
  fs.readdirSync(path.join(ROOT, 'js')).forEach(function (f) { const s = src('js/' + f); Array.from(s.matchAll(/\bsfx\(([^()]*(?:\([^()]*\)[^()]*)*)\)/g)).forEach(function (m) { Array.from(m[1].matchAll(/(===? *)?'(\w+)'/g)).forEach(function (q) { if (!q[1]) asked.add(q[2]); }); }); });
  Array.from(src('js/game.js').matchAll(/t: 'snd', n: ([^,]+(?:\?[^,]+)?),/g)).forEach(function (m) { Array.from(m[1].matchAll(/(=== )?'(\w+)'/g)).forEach(function (q) { if (!q[1]) asked.add(q[2]); }); });
  assert.ok(asked.size > 25, 'found the calls'); asked.forEach(function (n) { assert.ok(has.has(n), 'sfx has no ' + n); });
});

test('a voice that starts late is silent until it does: one sample at full level was a click', function () {
  const G = page(), names = Array.from(new Set(Array.from(src('js/audio.js').matchAll(/n === '(\w+)'/g)).map(function (m) { return m[1]; })));
  G.get('MADE.length = 0; ' + JSON.stringify(names) + '.forEach(function (n) { sfxN = 0; sfx(n); sfx(n, 9); }); 0'); let late = 0;
  G.get('MADE').forEach(function (n) { if (!(n.t0 > 1) || n.to.length !== 1) return; const next = n.to[0], g = next.k === 'BiquadFilter' ? next.to[0] : next; if (g.k !== 'Gain' || !g.gain.ev.length || !(g.gain.ev[0][0] > 1)) return; late++; assert.ok(g.gain.value <= 0.001, n.k + ' starting at ' + n.t0 + ' waits at level ' + g.gain.value); });
  assert.ok(late > 30, 'late voices looked at: ' + late);
});

test('a move\'s sample is played however long it is, and a long one is let go in time', function () {
  const G = page(); G.get('MSND.Tackle = [0, 0]; 0');
  [0.4, 0.9, 1.5, 4].forEach(function (dur) { ['hit', 'pew'].forEach(function (n) {
    G.get('msnd[0] = { b: { duration: ' + dur + ' }, v: 1, on: 0, hit: 0.05 }; sfxN = 0; MADE.length = 0; 0'); assert.strictEqual(G.get('msndPlay("Tackle", "' + n + '")'), true);
    const s = G.get('MADE').filter(function (q) { return q.k === 'BufferSource'; }); assert.strictEqual(s.length, 1); assert.ok(s[0].t0 >= 1 && s[0].to.length, n + ' of ' + dur + ' s is heard'); assert.strictEqual(s[0].t1 !== undefined, dur > (n === 'hit' ? 1 : 1.85), n + ' of ' + dur + ' s: cut short only when long'); }); });
});
test('a move\'s sample: brought near one level, and a landing one starts at its hit', function () {
  const G = page(), info = G.get('smpInfo'), sr = 8000;
  const buf = function (vol, lead, slow) { const n = sr, d = new Float32Array(n); for (let i = Math.round(lead * sr); i < n; i++) { const t = i / sr - lead; d[i] = vol * Math.sin(i * 0.9) * (t < slow ? 0.12 : 1); } return { sampleRate: sr, length: n, duration: 1, numberOfChannels: 1, getChannelData: function () { return d; } }; };
  const lo = info(buf(0.1, 0, 0)), hi = info(buf(0.8, 0, 0)), late = info(buf(0.4, 0.1, 0.5)), none = info(buf(0, 0, 0));
  assert.ok(lo.v > hi.v, 'the quiet one is raised'); const apart = 20 * Math.log10(0.8 * hi.v / (0.1 * lo.v)); assert.ok(apart < 9 && apart > 0, '18 dB apart becomes ' + apart.toFixed(1));
  assert.ok(Math.abs(late.on - 0.1) < 0.02, 'silence skipped: ' + late.on); assert.ok(late.hit > 0.5 && late.hit < 0.6, 'starts just before the hit: ' + late.hit); assert.strictEqual(none.v, 1);
});

test('yours are at full level, others\' less the further they are, and a sound over and over sinks back', function () {
  const G = page(); G.get('S = { t: 100 }; 0'); const lev = G.get('foLevel'), H = { x: 500, y: 500 }, again = G.get('foAgain'), at = function (t) { G.get('S.t = ' + t + '; 0'); return again('boom'); };
  assert.strictEqual(lev(505, 500, H), 1); assert.ok(lev(560, 500, H) < 0.8); assert.ok(lev(900, 500, H) < lev(560, 500, H)); assert.ok(lev(3000, 500, H) >= 0.4, 'never gone');
  assert.strictEqual(at(200), 1); assert.strictEqual(at(201), 0, 'the same instant: left out'); const b = at(205), c = at(210), d = at(215); assert.ok(b < 1 && c < b && d < c && d >= 0.25); assert.strictEqual(at(500), 1, 'later it is itself again');
});

test('a match sounds and is not changed by it: the same end with the world\'s sounds as without', function () {
  const run = function (loud) {
    const G = page(), pk = picker(6), b = [], r = []; for (let i = 0; i < 3; i++) { b.push(pk(G)); r.push(pk(G)); }
    const S = G.newMatch({ map: 'skirmish', minutes: 10, blue: b, red: r, human: 0, seed: 11 }), H = S.human; G.get('(function (s) { S = s; MAP = s.map; FAKE.currentTime = 1; })')(S);
    const spot = G.get('evSpot'), ev = G.get('foEvent'), ko = G.get('koCue'), fr = G.get('foFrame'), amb = G.get('ambTick'), seen = {};
    for (let i = 0; i < 60 * 150; i++) { G.step(S, { human: { mx: Math.sin(i / 300) > 0 ? 1 : -1, my: 0, basic: true, cast: i % 200 === 0 ? 0 : i % 330 === 0 ? 1 : -1, aim: null } });
      if (loud) { G.get('camX = S.human.x; camY = S.human.y; TERR = ' + (i >> 9) % 13 + '; TODK = ' + i / 9000 + '; FAKE.currentTime += 1 / 60; if (MADE.length > 5000) MADE.length = 0; sfxN = 0; 0'); S.ev.forEach(function (e) { seen[e.t] = 1; spot(e, H); ev(e, H); if (e.t === 'ko') ko(e, H); }); fr(H); if (i % 12 === 0) amb(); }
      S.ev.length = 0; }
    if (loud) assert.ok(seen.txt && seen.pad && seen.snd, 'blows, pads and sounds came by: ' + Object.keys(seen));
    return JSON.stringify(G.snapshot(S));
  };
  assert.strictEqual(run(true), run(false));
});

test('a fight turns the world down, and it comes back within three seconds', function () {
  const G = page(), S = G.newMatch({ map: 'skirmish', minutes: 10, blue: [{ base: 4 }], red: [{ base: 1 }], human: 0, seed: 2 }); G.get('(function (s) { S = s; MAP = s.map; })')(S); const FO = G.get('FO'), ev = G.get('foEvent'), fr = G.get('foFrame'), H = S.human;
  fr(H); S.t = 100; ev({ t: 'txt', x: H.x, y: H.y, s: '80', c: '#ffffff', id: S.mons[1].id, me: 1 }, H); fr(H); assert.ok(FO.hot > 0.9); for (let i = 0; i < 180; i++) { S.t++; fr(H); } assert.strictEqual(FO.hot, 0);
  ev({ t: 'txt', x: H.x, y: H.y, s: '80', c: '#ffffff', id: S.mons[1].id, me: 0 }, H); S.t++; fr(H); assert.strictEqual(FO.hot, 0, 'someone else\'s blow');
});

test('the menus: which sound a button makes', function () {
  const G = page(), kind = G.get('uiKind'), el = function (o) { const c = (o.cls || '').split(' '), a = o.a || {}; return { id: o.id || '', disabled: !!o.off, getAttribute: function (k) { return a[k] === undefined ? null : a[k]; }, classList: { contains: function (k) { return c.indexOf(k) >= 0; } }, closest: function (s) { return (o.in || []).indexOf(s) >= 0 ? {} : null; } }; };
  assert.strictEqual(kind(el({ id: 'go' })), 'go'); assert.strictEqual(kind(el({ id: 'setx' })), 'back'); assert.strictEqual(kind(el({ cls: 'card' })), 'open');
  assert.strictEqual(kind(el({ a: { role: 'switch', 'aria-checked': 'true' } })), 'on'); assert.strictEqual(kind(el({ a: { role: 'switch', 'aria-checked': 'false' } })), 'off');
  assert.strictEqual(kind(el({ off: true })), '', 'a button that can\'t be pressed'); assert.strictEqual(kind(el({ id: 'm0', in: ['#btns'] })), '', 'a move sounds like the move'); assert.strictEqual(kind(el({ in: ['#shop'] })), '', 'buying has its own'); assert.strictEqual(kind(el({ in: ['#shop', '.tabs'] })), 'tap');
  const U = G.get('UIS'); Object.keys(U).forEach(function (k) { U[k](); });
});
