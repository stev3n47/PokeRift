// PokeRift's service worker (since v50): once the game has been opened online it also starts without a connection, and it
// can be installed on a phone or computer (manifest.webmanifest).
// - The page and unstamped files: the network first, the copy kept here when there is none.
// - Files stamped by tools/stamp.js (?v=...) never change, so a kept copy is used at once; a new stamp of a file drops the
//   older ones.
// - On install it keeps the page and every stamped file the page names (scripts, the stylesheet, the map and effect art
//   in PR_REV), so parts of the game not yet used are there offline too.
// - The Pokémon art (sc/, and cross/ for the crossover fighters), the music (music/, since v57) and the sounds go through the page's own cache (js/assets.js
//   getAsset), and version.json must always be fresh (index.html checks it for a newer release): those pass straight
//   through.
'use strict';
// The cache key carries the build id so each release opens a fresh store; `activate` then sweeps any older
// `pokerift-app-*` cache this origin kept, so stale image versions and retired entries do not pile up when
// a device stays on the same tab across many releases.
const APP_PREFIX = 'pokerift-app-', FALLBACK_APP = APP_PREFIX + 'boot', ROOT = new URL('./', self.location.href).href;
let CURRENT_APP = FALLBACK_APP; // replaced once the HTML's PR_BUILD is read on install
// After an SW restart the module globals come back empty, so re-discover the live cache from storage and keep using it.
try { caches.keys().then(function (ks) { const live = ks.filter(function (n) { return n.startsWith(APP_PREFIX) && n !== FALLBACK_APP; }); if (live.length) CURRENT_APP = live[live.length - 1]; }).catch(function () { }); } catch (e) { }
function appNameFromHtml(html) { const m = /PR_BUILD\s*=\s*['"]([a-f0-9]+)['"]/.exec(html); return m ? APP_PREFIX + m[1] : FALLBACK_APP; }
function named(html) {
  const out = [];
  html.replace(/(?:src|href)="([^"]+\?v=[^"]+)"/g, function (m, u) { out.push(u); return m; });
  const m = /PR_REV = (\{[^}]*\})/.exec(html);
  if (m) try { const r = JSON.parse(m[1]); Object.keys(r).forEach(function (f) { out.push('img/' + f + '?v=' + r[f]); }); } catch (e) { }
  return out.map(function (u) { return new URL(u, ROOT).href; });
}
function drop(c, url) { // older stamps of the same file
  const u = new URL(url);
  return c.keys().then(function (ks) { return Promise.all(ks.map(function (k) { const ku = new URL(k.url); return ku.pathname === u.pathname && ku.search !== u.search ? c.delete(k) : null; })); });
}
self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(fetch(ROOT, { cache: 'no-store' }).then(function (r) {
    if (!r.ok) return null;
    return r.clone().text().then(function (html) {
      CURRENT_APP = appNameFromHtml(html);
      return caches.open(CURRENT_APP).then(function (c) {
        return c.put(ROOT, r).then(function () {
          return Promise.all(named(html).map(function (url) { return c.match(url).then(function (hit) { return hit || fetch(url).then(function (x) { if (x.ok) return drop(c, url).then(function () { return c.put(url, x); }); return null; }); }).catch(function () { }); }));
        });
      });
    });
  }).catch(function () { }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (names) {
    // Keep only the current build's cache; sweep every other pokerift-app-* so stale releases don't leak quota.
    return Promise.all(names.map(function (n) { return n.startsWith(APP_PREFIX) && n !== CURRENT_APP ? caches.delete(n) : null; }));
  }).then(function () { return self.clients.claim(); }));
});
function currentCache() { return caches.open(CURRENT_APP); }
self.addEventListener('fetch', function (e) {
  const r = e.request;
  if (r.method !== 'GET' || r.url.indexOf(ROOT) !== 0) return;
  const u = new URL(r.url), path = r.url.slice(ROOT.length);
  if (/^(sc\/|cross\/|music\/|version\.json|sw\.js)/.test(path)) return;
  if (u.searchParams.has('v')) {
    e.respondWith(currentCache().then(function (c) {
      return c.match(r).then(function (hit) {
        return hit || fetch(r).then(function (x) { if (x.ok) { const y = x.clone(); drop(c, r.url).then(function () { return c.put(r, y); }).catch(function () { }); } return x; });
      });
    }));
    return;
  }
  const key = r.mode === 'navigate' ? ROOT : u.origin + u.pathname; // the page under one key, whatever its ?b= or ?sc=
  e.respondWith(fetch(r).then(function (x) {
    if (x.ok && x.type === 'basic') { const y = x.clone(); currentCache().then(function (c) { return c.put(key, y); }).catch(function () { }); }
    return x;
  }).catch(function () { return currentCache().then(function (c) { return c.match(key); }).then(function (hit) { return hit || Response.error(); }); }));
});
