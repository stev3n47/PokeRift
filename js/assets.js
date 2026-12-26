'use strict';
// ===== Downloads: every file goes through getAsset =====
// Taken from the Pokémon Arena game. GitHub only lets a browser keep a file for 5 minutes, so files are also kept in the
// page's own Cache Storage for 30 days. The cache name is the arena game's on purpose: both games are served from the same
// origin (stev3n47.github.io), so a Pokémon either game has already downloaded is not downloaded again.
// A rate limit (429) or a dropped connection pauses that site's downloads and retries with a growing wait; a 404 fails at
// once. Each site pauses on its own, so a blocked one doesn't hold up the others.
const $ = function (id) { return document.getElementById(id); };
const pad4 = function (n) { return ('000' + n).slice(-4); };
const ASSET_CACHE = 'pokemon-arena-assets-v1', ASSET_TTL = 30 * 864e5;
let assetCacheP = null; const inflight = {}, netPause = {}, netBack = {}; // per site
// Copies the browser refused to keep (its storage is full), and the ones still being written, so keeping every Pokémon can
// say when it ran out of room instead of claiming it kept them.
let assetPutBad = 0; const assetPuts = new Set();
function assetSettled() { return Promise.all(Array.from(assetPuts)); }
function assetCache() { if (!assetCacheP) assetCacheP = Promise.resolve().then(function () { return window.caches && window.isSecureContext ? caches.open(ASSET_CACHE) : null; }).catch(function () { return null; }); return assetCacheP; }
function wait(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
function siteOf(url) { try { return new URL(url, location.href).host; } catch (e) { return ''; } }
// lo: at low priority. Browsers fetch what a script asks for before any picture, so the music (1 MB a track) and the sounds
// held up the match's towers and effects on a slow line (v137).
function netFetch(url, tries, lo) {
  const h = siteOf(url), d = (netPause[h] || 0) - Date.now(); if (d > 0) return wait(Math.min(d, 1000)).then(function () { return netFetch(url, tries, lo); }); // checked each second, so coming back online resumes at once
  // A request that stalls (a connection that hangs, "lie-fi") is given up after 30 s and retried like any network error;
  // without it, four stalled files held every sprite slot for the session (v117).
  const ac = window.AbortController ? new AbortController() : null, to = ac ? setTimeout(function () { ac.abort(); }, 30000) : 0;
  return fetch(url, { signal: ac ? ac.signal : undefined, priority: lo ? 'low' : 'auto' }).then(function (r) { clearTimeout(to); if (r.ok) { netBack[h] = 0; if (artUrl(url)) netNote(false); return r; } const e = new Error('HTTP ' + r.status); e.missing = r.status === 404 || r.status === 410; throw e; }).catch(function (e) {
    clearTimeout(to); if (!e.missing && artUrl(url)) netNote(true);
    // Offline, waiting out the back-off would hold one of the four sprite slots for minutes while Pokémon already kept on
    // this device queue behind it (v117); a failed set is asked for again later, and the 'online' event lifts the pauses.
    if (e.missing || (tries | 0) >= 5 || navigator.onLine === false) throw e;
    if (Date.now() >= (netPause[h] || 0)) { netBack[h] = Math.min(240000, netBack[h] ? netBack[h] * 2 : 15000); netPause[h] = Date.now() + netBack[h]; }
    return netFetch(url, (tries | 0) + 1, lo);
  });
}
function getAsset(url, lo) {
  let p = inflight[url];
  if (!p) {
    p = inflight[url] = assetCache().then(function (c) {
      return (c ? c.match(url).catch(function () { }) : Promise.resolve()).then(function (hit) {
        if (hit && Date.now() - (+hit.headers.get('x-t') || 0) < ASSET_TTL) return hit;
        // Past its 30 days a kept copy is still used at once and refreshed in the background (v117: offline, it waited for
        // minutes of retries first, so a month-old "Keep every Pokémon" showed discs all session).
        if (hit) { if (navigator.onLine !== false && c) netFetch(url, 0, true).then(function (r) { return r.blob().then(function (b) { return c.put(url, new Response(b, { headers: { 'content-type': r.headers.get('content-type') || '', 'x-t': String(Date.now()) } })); }); }).catch(function () { }); return hit; }
        return netFetch(url, 0, lo).then(function (r) {
          if (!c) return r;
          return r.blob().then(function (b) { const res = new Response(b, { headers: { 'content-type': r.headers.get('content-type') || '', 'x-t': String(Date.now()) } }); const pp = c.put(url, res.clone()).catch(function () { assetPutBad++; }); assetPuts.add(pp); pp.then(function () { assetPuts.delete(pp); }); return res; });
        }, function (e) { if (hit && !e.missing) return hit; throw e; }); // offline or throttled: an expired copy beats nothing
      });
    });
    const clear = function () { delete inflight[url]; }; p.then(clear, clear);
  }
  return p.then(function (r) { return r.clone(); });
}

// When the art can't be downloaded (no connection, or a blocked site) Pokémon not kept yet are drawn as coloured discs. A
// note says why, at most once a minute, and goes when a download works again.
let netNoteAt = 0;
function artUrl(u) { return u.indexOf(SC_BASE) === 0 || u.indexOf(SC_ALT) === 0; }
function netNote(bad) {
  if (bad && !KEPT) keptScan(); // which Pokémon this device keeps, for the CPU's picks (js/ahead.js)
  const n = $('netmsg'); if (!n) return;
  if (!bad) { if (!n.classList.contains('hid')) n.classList.add('hid'); return; }
  if (!n.classList.contains('hid') || Date.now() - netNoteAt < 60000) return;
  netNoteAt = Date.now();
  n.textContent = navigator.onLine === false ? 'You\'re offline: Pokémon this device hasn\'t kept yet show as coloured discs. Settings can keep every Pokémon for offline play.' : 'Pokémon pictures aren\'t downloading, so some show as coloured discs until they do.';
  n.classList.remove('hid'); setTimeout(function () { n.classList.add('hid'); }, 9000);
}

// ===== SpriteCollab: the Pokémon art, by Pokédex number =====
// Since v50 it is hosted with the game in sc/: a copy of the PMD Sprite Collab files the game uses (the six sheets and the
// extras, shiny sheets, portraits, credits), losslessly squeezed, so the game no longer depends on GitHub's raw file server. A file
// missing there (a Pokémon added later) still comes from the Sprite Collab itself. ?sc= points the game at another copy.
const SC_ALT = 'https://raw.githubusercontent.com/PMDCollab/SpriteCollab/master/';
// A source named in the address (?sc=, ?cry=, ?mv=, ?fx=, for trying another copy) is used only from this site or GitHub's
// raw file server: from anywhere else it could swap the art or credits for good (the asset cache keeps what it fetched).
function srcParam(name, dflt) {
  const v = new URLSearchParams(location.search).get(name); if (!v) return dflt;
  try { const u = new URL(v, location.href); if ((u.protocol === 'https:' || u.protocol === 'http:') && (u.origin === location.origin || u.hostname === 'raw.githubusercontent.com')) return v; } catch (e) { }
  return dflt;
}
const SC_BASE = srcParam('sc', 'sc/');
function scAsset(url, lo) { return getAsset(url, lo).catch(function (e) { if (e && e.missing && SC_BASE !== SC_ALT && url.indexOf(SC_BASE) === 0) return getAsset(SC_ALT + url.slice(SC_BASE.length), lo); throw e; }); }
const SC_ANIMS = ['Walk', 'Idle', 'Attack', 'Shoot', 'Charge', 'Hurt']; // the six sheets every Pokémon is drawn from
// And the few that bring one to life, where the Sprite Collab has them (Sleep nearly always; the rest for about one in five):
// asleep, fainting, a pose and a nod to fidget with, and eating. Fetched after the six, when nothing else is waiting, so a
// Pokémon never waits on them; until they come, or where there are none, the game falls back as it did without them.
const SC_EXTRA = ['Sleep', 'Faint', 'Pose', 'Nod', 'Eat'];
const SC_FALL = { Walk: ['Walk', 'Idle'], Idle: ['Idle', 'Walk'], Attack: ['Attack', 'Shoot', 'Walk'], Shoot: ['Shoot', 'Attack', 'Walk'], Charge: ['Charge', 'Idle', 'Walk'], Hurt: ['Hurt', 'Idle', 'Walk'],
  Sleep: ['Sleep', 'Idle', 'Walk'], Faint: ['Faint', 'Hurt', 'Idle', 'Walk'], Pose: ['Pose', 'Idle', 'Walk'], Nod: ['Nod', 'Idle', 'Walk'], Eat: ['Eat', 'Idle', 'Walk'] };
const SC_ONCE = { Attack: 2, Shoot: 2, Hurt: 2, Faint: 1, Pose: 1, Nod: 1, Eat: 1 }; // played once, holding the last frame (1: only on its own sheet, not one it falls back to)
const SC = {}, scQ = [], scLow = []; let scBusy = 0;
const scTmp = document.createElement('canvas'), scTG = scTmp.getContext('2d', { willReadFrequently: true });
// SPRITE (data.js) points a few Pokémon elsewhere: Pyroar's sprites are under its female form, and an evolution the
// Sprite Collab has no sprites for is drawn as its previous stage, a size bigger.
function spSrc(dex) { return SPRITE[dex]; }
// Crossover fighters' files are in cross/ (tools/cross/build.py), laid out the same way; their addresses carry a hash of the
// files (CROSS_V) so a rebuilt sheet replaces the kept copy.
function spV(dex) { return XO[dex] ? '?v=' + CROSS_V : ''; }
function spDir(dex) { if (XO[dex]) return 'cross/sprite/' + dex + '/'; const sp = spSrc(dex); return SC_BASE + 'sprite/' + pad4(sp ? sp[0] : dex) + '/' + (sp && sp[1] ? sp[1] + '/' : ''); }
function portrait(dex) { if (XO[dex]) return 'cross/portrait/' + dex + '/Normal.png' + spV(dex); const sp = spSrc(dex); return SC_BASE + 'portrait/' + pad4(sp && sp[3] ? sp[0] : dex) + '/Normal.png'; }
// A set is keyed by dex, or dex:style for a style of progress.js (only the player's own Pokémon has one).
function scKey(dex, style) { return style ? dex + ':' + style : String(dex); }
function scGet(dex, urgent, style) {
  const k = scKey(dex, style); let set = SC[k];
  if (!set) { set = SC[k] = { st: 0, an: {}, h: 24, foot: 8, u: urgent ? 1 : 0 }; if (urgent) scQ.splice(scUrg(), 0, k); else scQ.push(k); scPump(); }
  else if (set.st === 0 && urgent && !set.u) { set.u = 1; const i = scQ.indexOf(k); if (i >= 0) { scQ.splice(i, 1); scQ.splice(scUrg(), 0, k); } scPump(); }
  return set.st === 1 ? set : null;
}
// Free the sheets a match no longer needs: each species holds about 4.5 MB of decoded pictures, and iOS closes apps that keep too much.
function scPrune(keep) { Object.keys(SC).forEach(function (d) { if (!keep[d] && SC[d].st !== 0) delete SC[d]; }); }
// The urgent ones (the hero on the menu, the Pokémon that start a match) stand first, in the order asked for, and up to ten
// load at once: they are small, so on a slow line it is the round trips that take the time, not the bytes (v137: four at a
// time, a 5 v 5 waited through three rounds of them). The rest, evolutions and wild Pokémon, still take four at most.
function scUrg() { let i = 0; while (i < scQ.length && SC[scQ[i]] && SC[scQ[i]].u) i++; return i; }
function scPump() {
  while (scQ.length && scBusy < (SC[scQ[0]] && SC[scQ[0]].u ? 10 : 4)) { scBusy++; scFetch(scQ.shift()); }
  const fin = function () { scBusy--; scPump(); };
  while (scBusy < 4 && !scQ.length && scLow.length) { scBusy++; scLow.shift()().then(fin, fin); } // the extra sheets, once no Pokémon waits
}
// Shiny sheets sit in the form folder's 0001 subfolder (sprite/0025/0000/0001/); a Pokémon without them gets a hue turn
// instead. The other styles recolour the usual sheets (scTint).
function shinyDir(dex) { const sp = spSrc(dex), f = (sp && sp[1] ? sp[1] : '0000').split('/'); f[1] = '0001'; return SC_BASE + 'sprite/' + pad4(sp ? sp[0] : dex) + '/' + f.join('/') + '/'; }
function scFetch(key) {
  const set = SC[key], ks = String(key).split(':'), dex = +ks[0], style = ks[1] || '';
  const done = function (ok, e) { set.st = ok ? 1 : -1; scBusy--; scPump(); if (!ok && !(e && e.missing)) setTimeout(function () { if (SC[key] === set) delete SC[key]; }, 20000); };
  const p = style === 'shiny' && XO[dex] ? scLoad(set, dex, spDir(dex), 'hue') : style === 'shiny' ? scLoad(set, dex, shinyDir(dex), '').catch(function (e) { if (!e || !e.missing) throw e; set.an = {}; return scLoad(set, dex, spDir(dex), 'hue'); }) : scLoad(set, dex, spDir(dex), style);
  p.then(function () { if (!set.an.Walk && !set.an.Idle) throw new Error('no sheets'); scMeasure(set, dex); done(true); }).catch(function (e) { done(false, e); });
}
function scMeta(xml) {
  const doc = new DOMParser().parseFromString(xml, 'text/xml'), meta = {}, list = doc.getElementsByTagName('Anim');
  for (let i = 0; i < list.length; i++) {
    const a = list[i], g = function (tag) { const e = a.getElementsByTagName(tag)[0]; return e ? e.textContent.trim() : ''; }, ds = a.getElementsByTagName('Duration'), dur = [];
    for (let j = 0; j < ds.length; j++) dur.push(Math.max(1, +ds[j].textContent || 1));
    meta[g('Name')] = { copy: g('CopyOf'), fw: +g('FrameWidth') || 0, fh: +g('FrameHeight') || 0, dur: dur, hit: +g('HitFrame') || 0 };
  }
  return meta;
}
function scSheet(meta, name) { // the sheet an animation is drawn from (CopyOf followed), or none
  let file = name, m = meta[name];
  for (let hop = 0; m && m.copy && hop < 4; hop++) { file = m.copy; m = meta[file]; }
  return m && m.fw && m.fh && m.dur.length ? { file: file, m: m } : null;
}
// A downloaded sheet as a picture to draw. An evolution brings about a dozen of them in the middle of a match, and until
// v131 each cost 9 to 14 ms of a frame (asking the browser for an address for it), and more when first drawn (decoding).
// Chrome and Firefox decode it away from the page instead. Safari keeps such pictures in memory another way, so there, and
// on every iPhone and iPad, it is loaded as before.
const SC_BMP = typeof createImageBitmap === 'function' && /Chrome\/|Firefox\//.test(navigator.userAgent);
function scPic(b) {
  const old = function () { return new Promise(function (res, no) { const im = new Image(), u = URL.createObjectURL(b); im.onload = function () { const go = function () { URL.revokeObjectURL(u); res(im); }; if (im.decode) im.decode().then(go, go); else go(); }; /* unpacked before it is handed over (v137), not in the frame that first draws it */ im.onerror = function () { URL.revokeObjectURL(u); no(new Error('bad picture')); }; im.src = u; }); };
  return SC_BMP ? createImageBitmap(b).catch(old) : old();
}
// Which sheets a Pokémon's folder holds, from js/scindex.js: its six are asked for along with AnimData.xml (v137: only once
// that was in and read, which behind the VS screen, with the map being painted, came a second and a half after it arrived).
let SCIX = null;
function scRanges(s, f) { s.split(' ').forEach(function (r) { const a = r.split('-'); if (a[0]) for (let d = +a[0]; d <= +(a[1] || a[0]); d++) f(d); }); }
function scIndex() {
  if (SCIX || typeof SC_SETS === 'undefined') return SCIX; SCIX = { any: '', of: {}, noUlt: {} };
  SC_SETS.split('|').forEach(function (g) { const q = g.split(':'); if (!q[1]) SCIX.any = q[0]; else scRanges(q[1], function (d) { SCIX.of[d] = q[0]; }); }); scRanges(SC_NOULT, function (d) { SCIX.noUlt[d] = 1; }); return SCIX;
}
function scFiles(dex) { if (XO[dex]) return SC_ANIMS; const X = SC_BASE === 'sc/' && scIndex(); return X ? (X.of[dex] || X.any).split('').filter(function (c) { return SC_EXTRA.indexOf(SC_LET[c]) < 0; }).map(function (c) { return SC_LET[c]; }) : []; }
function scLoad(set, dex, dir, tint) {
  const v = spV(dex), big = tint === 'big', lo = !set.u, early = {}, sheet = function (f) { return scAsset(dir + f + '-Anim.png' + v, lo).then(function (r) { return r.blob(); }); }; if (big) tint = '';
  if (dir === spDir(dex)) scFiles(dex).forEach(function (f) { early[f] = sheet(f); early[f].catch(function () { }); });
  return scAsset(dir + 'AnimData.xml' + v, lo).then(function (r) { return r.text(); }).then(function (xml) {
    const meta = scMeta(xml), from = {}; // from: sheet file -> the animation already drawn from it
    const one = function (name) {
      const sh = scSheet(meta, name); if (!sh) return null;
      const file = sh.file, m = sh.m; if (from[file]) { set.an[name] = set.an[from[file]]; return null; } from[file] = name;
      return (early[file] || sheet(file)).then(function (b) {
        return scPic(b).then(function (im) { let tot = 0, hit = 0; for (let j = 0; j < m.dur.length; j++) { if (j < m.hit) hit += m.dur[j]; tot += m.dur[j]; } if (!hit || hit >= tot) hit = Math.round(tot * 0.4); /* hit: when the blow lands (v133) */ const sp = SPRITE[dex], zf = (sp ? sp[2] : 1) * (big ? 2 : 1); if (zf !== 1) { set.an[name] = { src: tint ? scTint(im, tint) : im, thin: big, fw0: m.fw, fh0: m.fh, zf: zf, rows: Math.max(1, Math.round(im.height / m.fh)), fw: Math.round(m.fw * zf), fh: Math.round(m.fh * zf), dur: m.dur, tot: tot, hit: hit }; return; } set.an[name] = { img: tint ? scTint(im, tint) : im, fw: m.fw, fh: m.fh, dur: m.dur, tot: tot, hit: hit }; });
      }).catch(function () { });
    };
    return Promise.all(SC_ANIMS.map(one)).then(function () {
      const more = SC_EXTRA.filter(function (n) { return scSheet(meta, n); });
      if (more.length) scLow.push(function () { return SC[scKeyOf(set)] === set ? Promise.all(more.map(one)) : Promise.resolve(); }); // skipped if the set was let go meanwhile
    });
  });
}
function scKeyOf(set) { for (const k in SC) if (SC[k] === set) return k; return ''; }
// An evolution drawn with its previous stage's sprites is drawn bigger (SPRITE's size factor, 1.2 or 1.44). Pixel art scaled
// by that straight off gets uneven pixels, so each frame is doubled with Scale2x (which rounds off stair-steps the way an
// artist would) and sampled down from that to the new size. Then it is drawn one pixel to one art pixel like any other.
// A boss is twice the size (style 'big', v133: it was drawn with pixels twice as big as everyone else's); thin: doubling
// also doubles its outline, so the inner half of it takes the colour inside, darkened, as an artist shading that size would.
function scScale(im, fw, fh, f, thin) {
  const w = im.width, h = im.height, c0 = document.createElement('canvas'); c0.width = w; c0.height = h;
  const g0 = c0.getContext('2d', { willReadFrequently: true }); g0.drawImage(im, 0, 0);
  const src = new Uint32Array(g0.getImageData(0, 0, w, h).data.buffer), c2 = document.createElement('canvas'); c2.width = w * 2; c2.height = h * 2;
  const g2 = c2.getContext('2d'), out = g2.createImageData(w * 2, h * 2), dst = new Uint32Array(out.data.buffer);
  const P = function (x, y) { return src[(y < 0 ? 0 : y >= h ? h - 1 : y) * w + (x < 0 ? 0 : x >= w ? w - 1 : x)]; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const E = P(x, y), B = P(x, y - 1), D = P(x - 1, y), F = P(x + 1, y), H = P(x, y + 1), o = y * 2 * w * 2 + x * 2;
    const ok = B !== H && D !== F;
    dst[o] = ok && D === B ? D : E; dst[o + 1] = ok && B === F ? F : E; dst[o + w * 2] = ok && D === H ? D : E; dst[o + w * 2 + 1] = ok && H === F ? F : E;
  }
  if (thin) scThin(dst, w * 2, h * 2);
  g2.putImageData(out, 0, 0);
  if (f === 2) return { c: c2, fw: fw * 2, fh: fh * 2 };
  const FW = Math.round(fw * f), FH = Math.round(fh * f), cols = Math.round(w / fw), rows = Math.round(h / fh), c = document.createElement('canvas'); c.width = FW * cols; c.height = FH * rows;
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) g.drawImage(c2, k * fw * 2, r * fh * 2, fw * 2, fh * 2, k * FW, r * FH, FW, FH);
  return { c: c, fw: FW, fh: FH };
}
// An enlarged one's frames are made as each is first drawn, and the last 4 million pixels of them kept (16 MB): Rayquaza's
// whole sheets at twice the size were 88 MB, and half a second's work on a phone in the middle of a match. (v135: the
// evolutions' too. Each of their sheets, about a dozen, was enlarged whole as it arrived, a tenth of a second a sheet.)
const SCB = new Map(); let scBigPx = 0, scBigN = 0; const scB0 = document.createElement('canvas');
function scBig(a, col, row) {
  if (!a.bid) a.bid = ++scBigN; const k = a.bid + ':' + row + ':' + col; let F = SCB.get(k); if (F) { SCB.delete(k); SCB.set(k, F); return F; }
  scB0.width = a.fw0; scB0.height = a.fh0; scB0.getContext('2d', { willReadFrequently: true }).drawImage(a.src, col * a.fw0, row * a.fh0, a.fw0, a.fh0, 0, 0, a.fw0, a.fh0);
  F = { img: scScale(scB0, a.fw0, a.fh0, a.zf, a.thin).c, fw: a.fw, fh: a.fh }; SCB.set(k, F); scBigPx += a.fw * a.fh;
  while (scBigPx > 4e6 && SCB.size > 1) { const o = SCB.keys().next().value, f = SCB.get(o); SCB.delete(o); scBigPx -= f.fw * f.fh; }
  return F;
}
function scThin(d, w, h) {
  const n = w * h, s = new Uint32Array(d), dk = function (c) { return (c >>> 24) > 128 && (c & 255) + ((c >> 8) & 255) + ((c >> 16) & 255) < 150; }, cl = function (c) { return (c >>> 24) < 128; }, D = [1, -1, w, -w];
  for (let i = w * 2; i < n - w * 2; i++) { const c = s[i]; if (!dk(c) || cl(s[i + 1]) || cl(s[i - 1]) || cl(s[i + w]) || cl(s[i - w])) continue;
    for (let k = 0; k < 4; k++) { const v = D[k], q = s[i - v]; if (!cl(s[i + v * 2]) || cl(q) || dk(q)) continue; // clear two pixels out, colour one pixel in
      d[i] = (c & 0xff000000) | (((c >> 16 & 255) * 2 + (q >> 16 & 255) * 3) / 5 << 16) | (((c >> 8 & 255) * 2 + (q >> 8 & 255) * 3) / 5 << 8) | ((c & 255) * 2 + (q & 255) * 3) / 5; break; } }
}
// The recoloured styles (progress.js STYLES): each pixel's brightness, stretched over the sheet's own range, is looked up
// on a ramp, which keeps the outlines and shading. Shadow keeps a little of the colours; crystal is a little see-through.
// 'hue' turns colours a third of the way round the wheel, for a Pokémon the Sprite Collab has no shiny sheets for.
const TINT = { gold: [[34, 18, 2], [112, 70, 10], [206, 150, 34], [255, 220, 96], [255, 250, 220]], shadow: [[8, 2, 18], [36, 14, 58], [84, 42, 116], [146, 98, 178], [210, 180, 232]], crystal: [[14, 40, 84], [44, 116, 188], [116, 204, 242], [196, 244, 255], [255, 255, 255]] };
function scTint(im, tint) {
  const w = im.width, h = im.height, c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
  let d; try { d = g.getImageData(0, 0, w, h); } catch (e) { return im; }
  const p = d.data, R = TINT[tint];
  if (tint === 'hue') {
    const a = 2.44, co = Math.cos(a), si = Math.sin(a), M = [0.213 + co * 0.787 - si * 0.213, 0.715 - co * 0.715 - si * 0.715, 0.072 - co * 0.072 + si * 0.928, 0.213 - co * 0.213 + si * 0.143, 0.715 + co * 0.285 + si * 0.14, 0.072 - co * 0.072 - si * 0.283, 0.213 - co * 0.213 - si * 0.787, 0.715 - co * 0.715 + si * 0.715, 0.072 + co * 0.928 + si * 0.072];
    for (let i = 0; i < p.length; i += 4) { if (!p[i + 3]) continue; const r = p[i], gg = p[i + 1], b = p[i + 2]; p[i] = M[0] * r + M[1] * gg + M[2] * b; p[i + 1] = M[3] * r + M[4] * gg + M[5] * b; p[i + 2] = M[6] * r + M[7] * gg + M[8] * b; }
  } else if (R) {
    let lo = 255, hi = 0;
    for (let i = 0; i < p.length; i += 4) if (p[i + 3] > 128) { const l = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2]; if (l < lo) lo = l; if (l > hi) hi = l; }
    const span = Math.max(24, hi - lo), n = R.length - 1;
    for (let i = 0; i < p.length; i += 4) { if (!p[i + 3]) continue;
      const l = Math.min(1, Math.max(0, (0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2] - lo) / span)), f = l * n, j = Math.min(n - 1, f | 0), k = f - j, A = R[j], B = R[j + 1];
      let r = A[0] + (B[0] - A[0]) * k, gg = A[1] + (B[1] - A[1]) * k, b = A[2] + (B[2] - A[2]) * k;
      if (tint === 'shadow') { r = r * 0.75 + p[i] * 0.18; gg = gg * 0.75 + p[i + 1] * 0.12; b = b * 0.75 + p[i + 2] * 0.2; }
      p[i] = r; p[i + 1] = gg; p[i + 2] = b; if (tint === 'crystal') p[i + 3] = p[i + 3] * (0.72 + 0.28 * l);
    }
  }
  g.putImageData(d, 0, 0); return c;
}
// Sheets have wide empty margins: measure the visible body once so every Pokémon stands on its feet at a sensible size.
function scMeasure(set, dex) {
  const a = set.an.Idle || set.an.Walk; let top = a.fh * 0.25, bot = a.fh * 0.7;
  try {
    scTmp.width = a.fw; scTmp.height = a.fh; scTG.clearRect(0, 0, a.fw, a.fh); scTG.drawImage(a.src ? scBig(a, 0, 0).img : a.img, 0, 0, a.fw, a.fh, 0, 0, a.fw, a.fh);
    const d = scTG.getImageData(0, 0, a.fw, a.fh).data; let t0 = -1, b0 = -1;
    for (let y = 0; y < a.fh; y++) for (let x = 0; x < a.fw; x++) if (d[(y * a.fw + x) * 4 + 3] > 40) { if (t0 < 0) t0 = y; b0 = y; break; }
    if (t0 >= 0) { top = t0; bot = b0 + 1; }
  } catch (e) { }
  set.h = Math.max(8, bot - top); set.foot = bot - a.fh / 2; // drawn at the sheet's own size: one sprite pixel is one art pixel (main.js unitPx)
}
function scAnim(set, name) { const f = SC_FALL[name] || SC_FALL.Idle; for (let i = 0; i < f.length; i++) if (set.an[f[i]]) return set.an[f[i]]; return set.an.Walk || set.an.Idle; }
// One frame, feet at (x, y), sc world units per sprite pixel. Rows run: down, down-right, right, up-right, up, up-left, left, down-left.
const SCP = { a: null, sx: 0, sy: 0 }, SCG = { x: 0, y: 0, w: 0, h: 0 };
function scPick(set, name, time, row) { // which frame of which sheet
  const a = scAnim(set, name); let col = 0;
  let tm = time < 0 ? 0 : time; const o = SC_ONCE[name]; if (o === 2 || (o && a === set.an[name])) tm = Math.min(tm, a.tot - 0.01); else tm %= a.tot; while (col < a.dur.length - 1 && tm >= a.dur[col]) { tm -= a.dur[col]; col++; }
  if (a.src) { SCP.a = scBig(a, col, a.rows >= 8 ? row : 0); SCP.sx = SCP.sy = 0; return SCP; }
  const rows = Math.max(1, Math.round(a.img.height / a.fh)); SCP.a = a; SCP.sx = col * a.fw; SCP.sy = (rows >= 8 ? row : 0) * a.fh; return SCP;
}
// Where the frame lands, on the art-pixel grid. sq squashes (+) or stretches (-) the body, up to 30%, with the feet kept planted:
// squashed it is shorter and a little wider, stretched taller and narrower. Sizes stay whole art pixels so the pixels stay square.
function scGeo(a, set, x, y, sc, sq) {
  let w = a.fw * sc, h = a.fh * sc, top = y - set.foot * sc - h / 2;
  if (sq) { const k = sq < -0.3 ? -0.3 : sq > 0.3 ? 0.3 : sq, H2 = Math.max(2, Math.round(h * (1 - k) / 2) * 2), W2 = Math.max(2, Math.round(w * (1 + k * 0.6) / 2) * 2);
    top = y - (h / 2 + set.foot * sc) * H2 / h; w = W2; h = H2; }
  SCG.x = Math.round((x - w / 2) / 2) * 2; SCG.y = Math.round(top / 2) * 2; SCG.w = w; SCG.h = h; return SCG;
}
// Silhouettes: one frame of a sheet filled with one colour, its shape kept, made once and kept. The rim round every Pokémon
// and the hit flashes are then one draw each. (v115: each was recoloured every frame in a shared scratch canvas.) About 3
// million pixels are kept, the least recently drawn dropped first (v117: whole rows were kept and all dropped at once past
// the cap, which a ten-Pokémon teamfight passed every few seconds, so they were made again and again).
const SCS = new Map(); let scSilPx = 0, scSilN = 0;
function scSil(a, sx, sy, col) {
  if (!a.sid) a.sid = ++scSilN; const k = a.sid + ':' + sx + ':' + sy + col; let c = SCS.get(k);
  if (c) { SCS.delete(k); SCS.set(k, c); return c; }
  const w = a.fw, h = a.fh; c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.drawImage(a.img, sx, sy, w, h, 0, 0, w, h); g.globalCompositeOperation = 'source-atop'; g.fillStyle = col; g.fillRect(0, 0, w, h);
  scKeep1(k, c); return c;
}
// The same frame's silhouette moved a pixel each way: a sprite's rim, when the sprite is drawn over it.
function scRim(a, sx, sy, col) {
  if (!a.sid) a.sid = ++scSilN; const k = a.sid + ':' + sx + ':' + sy + col + 'r'; let c = SCS.get(k);
  if (c) { SCS.delete(k); SCS.set(k, c); return c; }
  const w = a.fw, h = a.fh; c = document.createElement('canvas'); c.width = w + 2; c.height = h + 2; const g = c.getContext('2d');
  [[0, 1], [2, 1], [1, 0], [1, 2]].forEach(function (o) { g.drawImage(a.img, sx, sy, w, h, o[0], o[1], w, h); }); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, w + 2, h + 2);
  scKeep1(k, c); return c;
}
function scKeep1(k, c) { SCS.set(k, c); scSilPx += c.width * c.height; while (scSilPx > 3e6 && SCS.size > 1) { const o = SCS.keys().next().value, oc = SCS.get(o); SCS.delete(o); scSilPx -= oc.width * oc.height; } }
function scSilClear() { SCS.clear(); scSilPx = 0; SCB.clear(); scBigPx = 0; } // a match's end frees them (v117)
// A wash with alpha ('rgba(255,255,255,.72)') is the sprite with its opaque colour's silhouette drawn over it at that alpha,
// so the three steps of a hit flash share one white silhouette instead of making three.
const WASH = Object.create(null);
function washOf(w) { let o = WASH[w]; if (!o) { const m = /^rgba\(([^,]+),([^,]+),([^,]+),([^)]+)\)$/.exec(w.replace(/\s/g, '')); o = WASH[w] = m ? { c: 'rgb(' + m[1] + ',' + m[2] + ',' + m[3] + ')', a: +m[4] } : { c: w, a: 1 }; } return o; }
function scDraw(g, set, name, time, row, x, y, sc, wash, sq) {
  const P = scPick(set, name, time, row), a = P.a, G = scGeo(a, set, x, y, sc, sq);
  if (!wash) { g.drawImage(a.img, P.sx, P.sy, a.fw, a.fh, G.x, G.y, G.w, G.h); return; }
  const W = washOf(wash), sil = scSil(a, P.sx, P.sy, W.c);
  if (W.a >= 1) { g.drawImage(sil, 0, 0, a.fw, a.fh, G.x, G.y, G.w, G.h); return; }
  g.drawImage(a.img, P.sx, P.sy, a.fw, a.fh, G.x, G.y, G.w, G.h); const ga = g.globalAlpha; g.globalAlpha = ga * W.a; g.drawImage(sil, 0, 0, a.fw, a.fh, G.x, G.y, G.w, G.h); g.globalAlpha = ga;
}
// A rim of colour one art pixel wide round the frame: its silhouette in that colour, drawn four times a pixel out. Draw the
// sprite over it afterwards. One recolour and four copies, so it costs about what a hit flash does.
// v128: at its own size, as nearly always, the rim is one picture made once (scRim); squashed or stretched, the four copies.
function scOutline(g, set, name, time, row, x, y, sc, col, sq) {
  const P = scPick(set, name, time, row), a = P.a, G = scGeo(a, set, x, y, sc, sq);
  if (G.w === a.fw * 2 && G.h === a.fh * 2) { g.drawImage(scRim(a, P.sx, P.sy, col), G.x - 2, G.y - 2, G.w + 4, G.h + 4); return; }
  const c = scSil(a, P.sx, P.sy, col);
  g.drawImage(c, 0, 0, a.fw, a.fh, G.x - 2, G.y, G.w, G.h); g.drawImage(c, 0, 0, a.fw, a.fh, G.x + 2, G.y, G.w, G.h);
  g.drawImage(c, 0, 0, a.fw, a.fh, G.x, G.y - 2, G.w, G.h); g.drawImage(c, 0, 0, a.fw, a.fh, G.x, G.y + 2, G.w, G.h);
}
// Keep a Pokémon's files (its sheets and portraits) in the cache without drawing them: Settings, Keep every Pokémon.
function scKeep(dex) {
  const dir = spDir(dex), v = spV(dex), got = function (r) { return r.arrayBuffer(); };
  return scAsset(dir + 'AnimData.xml' + v).then(function (r) { return r.text(); }).then(function (xml) {
    const meta = scMeta(xml), files = {};
    SC_ANIMS.concat(SC_EXTRA).forEach(function (name) { const sh = scSheet(meta, name); if (sh) files[sh.file] = 1; });
    return Promise.all(Object.keys(files).map(function (f) { return scAsset(dir + f + '-Anim.png' + v).then(got); }));
  }).then(function () { return scAsset(portrait(dex)).then(got); }).then(function () { if (!XO[dex] && !noUlt(dex)) return getAsset(ultFace(dex)).then(got, function () { }); }); // the Ult face, where there is one
}
let credNames = null;
function scCredit(dex) {
  if (XO[dex]) return Promise.resolve([]); // their credit is in CROSS (main.js openDetail)
  const get = function (u) { return scAsset(u).then(function (r) { return r.text(); }).catch(function () { return ''; }); };
  if (!credNames) credNames = get(SC_BASE + 'credit_names.txt').then(function (txt) { const n = {}; txt.split('\n').forEach(function (ln) { const c = ln.split('\t'); if (c.length >= 2) n[c[1].trim()] = c[0].trim(); }); return n; });
  return Promise.all([credNames, get(spDir(dex) + 'credits.txt')]).then(function (r) {
    const seen = {}, out = [];
    r[1].split('\n').forEach(function (ln) { const k = (ln.split('\t')[1] || '').trim(); if (!k || seen[k]) return; seen[k] = 1; out.push(r[0][k] || (k.charAt(0) === '<' ? 'SpriteCollab contributor' : k)); });
    return out;
  });
}
// Portraits: downloaded once and kept as object URLs. The menu's list fetches them a few rows ahead (main.js listMore).
const pURL = Object.create(null), pP = {};
function purl(dex) {
  if (!pP[dex]) pP[dex] = scAsset(portrait(dex)).then(function (r) { return r.blob(); }).then(function (b) { return (pURL[dex] = URL.createObjectURL(b)); }, function (e) { delete pP[dex]; throw e; });
  return pP[dex];
}
function pset(im, dex) { if (pURL[dex]) { im.src = pURL[dex]; im.style.visibility = ''; return; } purl(dex).then(function (u) { if (+im.dataset.dex === dex) im.src = u; }, function () { im.style.visibility = 'hidden'; }); }
function pimg(dex) { const im = document.createElement('img'); im.alt = ''; im.dataset.dex = dex; pset(im, dex); return im; }
// The fiercer face the Ultimate cut-in shows (v118): sc/portrait/<dex>/Ult.png, the Sprite Collab's Determined portrait,
// else its Shouting or Angry one (tools/build-sc.js). Fetched for a match's Pokémon as it starts (uWant), from the game's
// own copy only (a Pokémon without one would otherwise be asked of the Sprite Collab under a name it doesn't have).
// Without one, or before it is in, the cut-in shows the Normal portrait.
const uURL = {}, uP = {};
function ultFace(dex) { const sp = spSrc(dex); return SC_BASE + 'portrait/' + pad4(sp && sp[3] ? sp[0] : dex) + '/Ult.png'; }
function noUlt(dex) { const X = scIndex(); return !!(X && X.noUlt[dex]); } // (v137: a quarter have none, and each match asked the server for theirs again)
function uWant(dex) { if (XO[dex] || uP[dex] || noUlt(dex)) return; uP[dex] = getAsset(ultFace(dex), true).then(function (r) { return r.blob(); }).then(function (b) { uURL[dex] = URL.createObjectURL(b); }, function () { uURL[dex] = ''; }); }
function uimg(dex) { if (!uURL[dex]) return pimg(dex); const im = document.createElement('img'); im.alt = ''; im.dataset.dex = dex; im.src = uURL[dex]; return im; }
