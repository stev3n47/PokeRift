// PokeRift's service worker (since v50): once the game has been opened online it also starts without a connection, and it
// can be installed on a phone or computer (manifest.webmanifest).
// - The page and unstamped files: the network first, the copy kept here when there is none, or when the network hasn't
//   answered within NET_WAIT (a connection that hangs would otherwise leave a blank screen, though the game is kept).
// - Files stamped by tools/stamp.js (?v=...) never change, so a kept copy is used at once; a new stamp of a file drops the
//   older ones.
// - On install it keeps the page, every stamped file the page names (scripts, the stylesheet, the map and effect art in
//   PR_REV) and the move animations' pictures (img/fx, FX below), so parts of the game not yet used are there offline too.
//   A stamped file an earlier release already kept is copied over, not downloaded again.
// - The Pokémon art (sc/, and cross/ for the crossover fighters), the music (music/, since v57) and the sounds go through
//   the page's own cache (js/assets.js getAsset), and version.json must always be fresh (index.html checks it for a newer
//   release): those pass straight through.
'use strict';
// Written by tools/stamp.js. Each release changes this line, so browsers install the worker again and it keeps the
// release's files; its cache is named by the build, so a worker the browser stopped and started again (it does that to an
// idle worker after about 30 s) knows its cache at once.
const BUILD = 'a3ab7b3e', FX = ["alpha.png","angry.png","blackwisp.png","bluefireball.png","bottombite.png","caltrop.png","electroball.png","energyball.png","feather.png","fireball.png","fist.png","fist1.png","flareball.png","foot.png","gear.png","greenmetal1.png","greenmetal2.png","heart.png","hitmarker.png","iceball.png","impact.png","leaf1.png","leaf2.png","leftchop.png","leftclaw.png","leftslash.png","mistball.png","moon.png","mudwisp.png","omega.png","petal.png","pointer.png","poisoncaltrop.png","pokeball.png","purplewisp.png","rainbow.png","rightchop.png","rightclaw.png","rightslash.png","rock3.png","shadowball.png","shell.png","shine.png","stare.png","sword.png","topbite.png","ultra.png","waterwisp.png","web.png","wisp.png","z-symbol.png"];
const APP_PREFIX = 'pokerift-app-', CURRENT_APP = APP_PREFIX + BUILD, ROOT = new URL('./', self.location.href).href, NET_WAIT = 4000;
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
  e.waitUntil(caches.open(CURRENT_APP).then(function (c) {
    const fx = Promise.all(FX.map(function (f) { const url = ROOT + 'img/fx/' + f; return fetch(url).then(function (x) { return x.ok ? c.put(url, x) : null; }).catch(function () { return caches.match(url).then(function (h) { return h ? c.put(url, h) : null; }); }).catch(function () { }); }));
    const page = fetch(ROOT, { cache: 'no-store' }).then(function (r) {
      if (!r.ok) return null;
      return r.clone().text().then(function (html) {
        return c.put(ROOT, r).then(function () {
          return Promise.all(named(html).map(function (url) { return caches.match(url).then(function (hit) { return hit ? c.put(url, hit) : fetch(url).then(function (x) { if (x.ok) return drop(c, url).then(function () { return c.put(url, x); }); return null; }); }).catch(function () { }); }));
        });
      });
    }).catch(function () { });
    return Promise.all([page, fx]);
  }).catch(function () { }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (names) {
    // Keep only the current build's cache; sweep every other pokerift-app-* so stale releases don't leak quota.
    return Promise.all(names.map(function (n) { return n.startsWith(APP_PREFIX) && n !== CURRENT_APP ? caches.delete(n) : null; }));
  }).then(function () { return self.clients.claim(); }));
});
function currentCache() { return caches.open(CURRENT_APP); }
// The network's answer, or the kept copy if the network fails or is slower than NET_WAIT; a late answer is still kept.
function netFirst(r, key) {
  return new Promise(function (res) {
    let done = false; const fin = function (x) { if (!done) { done = true; res(x); } };
    const kept = function () { return currentCache().then(function (c) { return c.match(key); }).catch(function () { return null; }); };
    fetch(r).then(function (x) {
      if (x.ok && x.type === 'basic') { const y = x.clone(); currentCache().then(function (c) { return c.put(key, y); }).catch(function () { }); }
      fin(x);
    }, function () { kept().then(function (h) { fin(h || Response.error()); }); });
    setTimeout(function () { kept().then(function (h) { if (h) fin(h); }); }, NET_WAIT);
  });
}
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
  e.respondWith(netFirst(r, r.mode === 'navigate' ? ROOT : u.origin + u.pathname)); // the page under one key, whatever its ?b= or ?sc=
});
