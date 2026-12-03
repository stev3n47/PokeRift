'use strict';
// ===== Downloads: every file goes through getAsset =====
// Taken from the Pokémon Arena game. GitHub only lets a browser keep a file for 5 minutes, so files are also kept in the
// page's own Cache Storage for 30 days. The cache name is the arena game's on purpose: both games are served from the same
// origin (stev3n47.github.io), so a Pokémon either game has already downloaded is not downloaded again.
// A rate limit (429) or a dropped connection pauses all downloads and retries with a growing wait; a 404 fails at once.
const $ = function (id) { return document.getElementById(id); };
const pad4 = function (n) { return ('000' + n).slice(-4); };
const ASSET_CACHE = 'pokemon-arena-assets-v1', ASSET_TTL = 30 * 864e5;
let assetCacheP = null, netPause = 0, netBack = 0; const inflight = {};
function assetCache() { if (!assetCacheP) assetCacheP = Promise.resolve().then(function () { return window.caches && window.isSecureContext ? caches.open(ASSET_CACHE) : null; }).catch(function () { return null; }); return assetCacheP; }
function wait(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
function netFetch(url, tries) {
  const d = netPause - Date.now(); if (d > 0) return wait(Math.min(d, 1000)).then(function () { return netFetch(url, tries); }); // checked each second, so coming back online resumes at once
  return fetch(url).then(function (r) { if (r.ok) { netBack = 0; return r; } const e = new Error('HTTP ' + r.status); e.missing = r.status === 404 || r.status === 410; throw e; }).catch(function (e) {
    if (e.missing || (tries | 0) >= 5) throw e;
    if (Date.now() >= netPause) { netBack = Math.min(240000, netBack ? netBack * 2 : 15000); netPause = Date.now() + netBack; }
    return netFetch(url, (tries | 0) + 1);
  });
}
function getAsset(url) {
  let p = inflight[url];
  if (!p) {
    p = inflight[url] = assetCache().then(function (c) {
      return (c ? c.match(url).catch(function () { }) : Promise.resolve()).then(function (hit) {
        if (hit && Date.now() - (+hit.headers.get('x-t') || 0) < ASSET_TTL) return hit;
        return netFetch(url).then(function (r) {
          if (!c) return r;
          return r.blob().then(function (b) { const res = new Response(b, { headers: { 'content-type': r.headers.get('content-type') || '', 'x-t': String(Date.now()) } }); c.put(url, res.clone()).catch(function () { }); return res; });
        }, function (e) { if (hit && !e.missing) return hit; throw e; }); // offline or throttled: an expired copy beats nothing
      });
    });
    const clear = function () { delete inflight[url]; }; p.then(clear, clear);
  }
  return p.then(function (r) { return r.clone(); });
}

// ===== SpriteCollab: all art comes straight from the PMD Sprite Collab repository by Pokédex number =====
const SC_BASE = new URLSearchParams(location.search).get('sc') || 'https://raw.githubusercontent.com/PMDCollab/SpriteCollab/master/';
const SC_ANIMS = ['Walk', 'Idle', 'Attack', 'Shoot', 'Charge', 'Hurt']; // six sheets per Pokémon is all this game draws
const SC_FALL = { Walk: ['Walk', 'Idle'], Idle: ['Idle', 'Walk'], Attack: ['Attack', 'Shoot', 'Walk'], Shoot: ['Shoot', 'Attack', 'Walk'], Charge: ['Charge', 'Idle', 'Walk'], Hurt: ['Hurt', 'Idle', 'Walk'] };
const SC = {}, scQ = []; let scBusy = 0;
const scTmp = document.createElement('canvas'), scTG = scTmp.getContext('2d', { willReadFrequently: true });
// SPRITE (data.js) points a few Pokémon elsewhere: Pyroar's sprites are under its female form, and an evolution the
// Sprite Collab has no sprites for is drawn as its previous stage, a size bigger.
function spSrc(dex) { return SPRITE[dex]; }
function spDir(dex) { const sp = spSrc(dex); return SC_BASE + 'sprite/' + pad4(sp ? sp[0] : dex) + '/' + (sp && sp[1] ? sp[1] + '/' : ''); }
function portrait(dex) { const sp = spSrc(dex); return SC_BASE + 'portrait/' + pad4(sp && sp[3] ? sp[0] : dex) + '/Normal.png'; }
function scGet(dex, urgent) {
  let set = SC[dex];
  if (!set) { set = SC[dex] = { st: 0, an: {}, h: 24, foot: 8 }; if (urgent) scQ.unshift(dex); else scQ.push(dex); scPump(); }
  else if (set.st === 0 && urgent) { const i = scQ.indexOf(dex); if (i > 0) { scQ.splice(i, 1); scQ.unshift(dex); } }
  return set.st === 1 ? set : null;
}
// Free the sheets a match no longer needs: each species holds about 4.5 MB of decoded pictures, and iOS closes apps that keep too much.
function scPrune(keep) { Object.keys(SC).forEach(function (d) { if (!keep[d] && SC[d].st !== 0) delete SC[d]; }); }
function scPump() { while (scBusy < 4 && scQ.length) { scBusy++; scFetch(scQ.shift()); } }
function scFetch(dex) {
  const set = SC[dex], dir = spDir(dex);
  const done = function (ok, e) { set.st = ok ? 1 : -1; scBusy--; scPump(); if (!ok && !(e && e.missing)) setTimeout(function () { if (SC[dex] === set) delete SC[dex]; }, 20000); };
  getAsset(dir + 'AnimData.xml').then(function (r) { return r.text(); }).then(function (xml) {
    const doc = new DOMParser().parseFromString(xml, 'text/xml'), meta = {}, list = doc.getElementsByTagName('Anim');
    for (let i = 0; i < list.length; i++) {
      const a = list[i], g = function (tag) { const e = a.getElementsByTagName(tag)[0]; return e ? e.textContent.trim() : ''; }, ds = a.getElementsByTagName('Duration'), dur = [];
      for (let j = 0; j < ds.length; j++) dur.push(Math.max(1, +ds[j].textContent || 1));
      meta[g('Name')] = { copy: g('CopyOf'), fw: +g('FrameWidth') || 0, fh: +g('FrameHeight') || 0, dur: dur };
    }
    return Promise.all(SC_ANIMS.map(function (name) {
      let file = name, m = meta[name];
      for (let hop = 0; m && m.copy && hop < 4; hop++) { file = m.copy; m = meta[file]; }
      if (!m || !m.fw || !m.fh || !m.dur.length) return null;
      return getAsset(dir + file + '-Anim.png').then(function (r) { return r.blob(); }).then(function (b) {
        return new Promise(function (res) {
          const im = new Image(), u = URL.createObjectURL(b);
          im.onload = function () { URL.revokeObjectURL(u); let tot = 0; for (let j = 0; j < m.dur.length; j++) tot += m.dur[j]; const sp = SPRITE[dex], z = sp && sp[2] !== 1 ? scScale(im, m.fw, m.fh, sp[2]) : null; set.an[name] = { img: z ? z.c : im, fw: z ? z.fw : m.fw, fh: z ? z.fh : m.fh, dur: m.dur, tot: tot }; res(); };
          im.onerror = function () { URL.revokeObjectURL(u); res(); };
          im.src = u;
        });
      }, function () { });
    }));
  }).then(function () { if (!set.an.Walk && !set.an.Idle) throw new Error('no sheets'); scMeasure(set, dex); done(true); }).catch(function (e) { done(false, e); });
}
// An evolution drawn with its previous stage's sprites is drawn bigger (SPRITE's size factor, 1.2 or 1.44). Pixel art scaled
// by that straight off gets uneven pixels, so each sheet is doubled once with Scale2x (which rounds off stair-steps the way an
// artist would) and each frame sampled down from that to the new size. Then it is drawn one pixel to one art pixel like any other.
function scScale(im, fw, fh, f) {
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
  g2.putImageData(out, 0, 0);
  const FW = Math.round(fw * f), FH = Math.round(fh * f), cols = Math.round(w / fw), rows = Math.round(h / fh), c = document.createElement('canvas'); c.width = FW * cols; c.height = FH * rows;
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) g.drawImage(c2, k * fw * 2, r * fh * 2, fw * 2, fh * 2, k * FW, r * FH, FW, FH);
  return { c: c, fw: FW, fh: FH };
}
// Sheets have wide empty margins: measure the visible body once so every Pokémon stands on its feet at a sensible size.
function scMeasure(set, dex) {
  const a = set.an.Idle || set.an.Walk; let top = a.fh * 0.25, bot = a.fh * 0.7;
  try {
    scTmp.width = a.fw; scTmp.height = a.fh; scTG.clearRect(0, 0, a.fw, a.fh); scTG.drawImage(a.img, 0, 0, a.fw, a.fh, 0, 0, a.fw, a.fh);
    const d = scTG.getImageData(0, 0, a.fw, a.fh).data; let t0 = -1, b0 = -1;
    for (let y = 0; y < a.fh; y++) for (let x = 0; x < a.fw; x++) if (d[(y * a.fw + x) * 4 + 3] > 40) { if (t0 < 0) t0 = y; b0 = y; break; }
    if (t0 >= 0) { top = t0; bot = b0 + 1; }
  } catch (e) { }
  set.h = Math.max(8, bot - top); set.foot = bot - a.fh / 2; // drawn at the sheet's own size: one sprite pixel is one art pixel (main.js unitPx)
}
function scAnim(set, name) { const f = SC_FALL[name] || SC_FALL.Idle; for (let i = 0; i < f.length; i++) if (set.an[f[i]]) return set.an[f[i]]; return set.an.Walk || set.an.Idle; }
// One frame, feet at (x, y), sc world units per sprite pixel. Rows run: down, down-right, right, up-right, up, up-left, left, down-left.
function scDraw(g, set, name, time, row, x, y, sc, wash) {
  const a = scAnim(set, name); let col = 0;
  let tm = time < 0 ? 0 : time; if (name === 'Attack' || name === 'Shoot' || name === 'Hurt') tm = Math.min(tm, a.tot - 0.01); else tm %= a.tot; while (col < a.dur.length - 1 && tm >= a.dur[col]) { tm -= a.dur[col]; col++; }
  const rows = Math.max(1, Math.round(a.img.height / a.fh)), r = rows >= 8 ? row : 0, sx = col * a.fw, sy = r * a.fh, w = a.fw * sc, h = a.fh * sc, dx = Math.round((x - w / 2) / 2) * 2, dy = Math.round((y - set.foot * sc - h / 2) / 2) * 2; // on the art-pixel grid
  if (!wash) { g.drawImage(a.img, sx, sy, a.fw, a.fh, dx, dy, w, h); return; }
  if (scTmp.width !== a.fw || scTmp.height !== a.fh) { scTmp.width = a.fw; scTmp.height = a.fh; }
  scTG.globalCompositeOperation = 'source-over'; scTG.clearRect(0, 0, a.fw, a.fh); scTG.drawImage(a.img, sx, sy, a.fw, a.fh, 0, 0, a.fw, a.fh);
  scTG.globalCompositeOperation = 'source-atop'; scTG.fillStyle = wash; scTG.fillRect(0, 0, a.fw, a.fh); scTG.globalCompositeOperation = 'source-over';
  g.drawImage(scTmp, 0, 0, a.fw, a.fh, dx, dy, w, h);
}
let credNames = null;
function scCredit(dex) {
  const get = function (u) { return getAsset(u).then(function (r) { return r.text(); }).catch(function () { return ''; }); };
  if (!credNames) credNames = get(SC_BASE + 'credit_names.txt').then(function (txt) { const n = {}; txt.split('\n').forEach(function (ln) { const c = ln.split('\t'); if (c.length >= 2) n[c[1].trim()] = c[0].trim(); }); return n; });
  return Promise.all([credNames, get(SC_BASE + 'sprite/' + pad4(spSrc(dex) ? spSrc(dex)[0] : dex) + '/credits.txt')]).then(function (r) {
    const seen = {}, out = [];
    r[1].split('\n').forEach(function (ln) { const k = (ln.split('\t')[1] || '').trim(); if (!k || seen[k]) return; seen[k] = 1; out.push(r[0][k] || (k.charAt(0) === '<' ? 'SpriteCollab contributor' : k)); });
    return out;
  });
}
// Portraits: downloaded once, kept as object URLs, and only fetched when a card scrolls into view.
const pURL = {}, pP = {};
function purl(dex) {
  if (!pP[dex]) pP[dex] = getAsset(portrait(dex)).then(function (r) { return r.blob(); }).then(function (b) { return (pURL[dex] = URL.createObjectURL(b)); }, function (e) { delete pP[dex]; throw e; });
  return pP[dex];
}
function pset(im, dex) { if (pURL[dex]) { im.src = pURL[dex]; im.style.visibility = ''; return; } purl(dex).then(function (u) { if (+im.dataset.dex === dex) im.src = u; }, function () { im.style.visibility = 'hidden'; }); }
const pObs = window.IntersectionObserver ? new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { pObs.unobserve(e.target); pset(e.target, +e.target.dataset.dex); } }); }, { rootMargin: '300px' }) : null;
function pimg(dex, eager) { const im = document.createElement('img'); im.alt = ''; im.dataset.dex = dex; if (eager || !pObs || pURL[dex]) pset(im, dex); else pObs.observe(im); return im; }
