// PokeRift's service worker (since v50): once the game has been opened online it also starts without a connection, and it
// can be installed on a phone or computer (manifest.webmanifest).
// - The page and unstamped files: the network first, the copy kept here when there is none, or when the network hasn't
//   answered within NET_WAIT (a connection that hangs would otherwise leave a blank screen, though the game is kept).
// - Files stamped by tools/stamp.js (?v=...) never change, so a kept copy is used at once; a new stamp of a file drops the
//   older ones.
// - On install it keeps the page, its stamped scripts and stylesheet and the fonts, and fails if it can't (the last complete
//   release then stays). The pictures (the map and effect art in PR_REV) are copied over from an earlier release, or
//   fetched once the page asks (fill), so parts of the game not yet used are there offline too. A stamped file an earlier
//   release already kept is copied over, not downloaded again. (Until v137 Showdown's img/fx pictures, 460 KB, were kept
//   too, but since v120 every move has effects of its own, and no match on this site asks for one of them.)
// - What the page loaded before the worker looked after it (its first visit) is kept from the browser's own cache (keep).
// - The Pokémon art (sc/, and cross/ for the crossover fighters), the music (music/, since v57) and the sounds go through
//   the page's own cache (js/assets.js getAsset), and version.json must always be fresh (index.html checks it for a newer
//   release): those pass straight through.
'use strict';
// Written by tools/stamp.js. Each release changes this line, so browsers install the worker again and it keeps the
// release's files; its cache is named by the build, so a worker the browser stopped and started again (it does that to an
// idle worker after about 30 s) knows its cache at once.
const BUILD = '0ba97500';
const APP_PREFIX = 'pokerift-app-', CURRENT_APP = APP_PREFIX + BUILD, ROOT = new URL('./', self.location.href).href, NET_WAIT = 2500; // (v137: 4 s of blank screen before; a page kept from an older release looks for the newer one itself, index.html)
function named(html) {
  const out = [];
  html.replace(/(?:src|href)="([^"]+\?v=[^"]+)"/g, function (m, u) { out.push(u); return m; });
  const m = /PR_REV = (\{[^}]*\})/.exec(html);
  if (m) try { const r = JSON.parse(m[1]); Object.keys(r).forEach(function (f) { out.push('img/' + f + '?v=' + r[f]); }); } catch (e) { }
  return out.map(function (u) { return new URL(u, ROOT).href; });
}
// Older stamps of the same file go, except those the kept page names: a stale page fetched by an old tab must not throw out
// the current build's files (v117).
function drop(c, url) {
  const u = new URL(url);
  return c.match(ROOT).then(function (p) { return p ? p.text() : ''; }).then(function (html) {
    const keep = new Set(named(html));
    return c.keys().then(function (ks) { return Promise.all(ks.map(function (k) { const ku = new URL(k.url); return ku.pathname === u.pathname && ku.search !== u.search && !keep.has(k.url) ? c.delete(k) : null; })); });
  });
}
const FONTS = ['fonts/silkscreen-400.woff2', 'fonts/silkscreen-700.woff2', 'fonts/pressstart2p-400.woff2'];
function oldCopy(url) { return caches.match(url).catch(function () { return null; }); } // the same file in an earlier build's cache
// The install keeps what the game needs to start offline: the page, its scripts and stylesheet, and the fonts. If any of
// them can't be fetched or stored, the install fails, so the browser keeps the last complete release and tries again later
// (v117: a half-kept release took over and deleted the complete one). Pictures an earlier build kept are copied over; the
// rest are fetched after the page asks (fill below), two at a time, so they don't hold up the first match on a slow line.
self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CURRENT_APP).then(function (c) {
    return fetch(ROOT, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('page ' + r.status);
      return r.clone().text().then(function (html) {
        return c.put(ROOT, r).then(function () {
          const urls = named(html), core = urls.filter(function (u) { return !/\/img\//.test(u); }).concat(FONTS.map(function (f) { return ROOT + f; }));
          const pics = urls.filter(function (u) { return /\/img\//.test(u); });
          return Promise.all(core.map(function (url) { // needed: copied from an earlier build or fetched, else the install fails
            return oldCopy(url).then(function (hit) { return hit ? c.put(url, hit) : fetch(url).then(function (x) { if (!x.ok) throw new Error(url + ' ' + x.status); return c.put(url, x); }); });
          })).then(function () { return Promise.all(pics.map(function (url) { return oldCopy(url).then(function (hit) { return hit ? c.put(url, hit) : null; }).catch(function () { }); })); });
        });
      });
    });
  }));
});
// The pictures the install didn't have: fetched once the page says the menu is idle or a match is over, and left for later
// when it says a match is starting (hold), so they never share a slow line with it (v137).
// lite (the browser's data saver): the maps' art only, 0.4 MB of 2.8; the moves' effects are kept as they are played.
let filling = null, held = false;
function pics(c) { return c.match(ROOT).then(function (p) { return p ? p.text() : ''; }).then(function (html) { return named(html).filter(function (u) { return /\/img\//.test(u); }); }); }
function fill(lite) {
  held = false; if (filling) return filling;
  filling = caches.open(CURRENT_APP).then(function (c) {
    return pics(c).then(function (ps) {
      if (lite) ps = ps.filter(function (u) { return !/\/pfx\//.test(u); });
      ps.sort(function (a, b) { return /\/pfx\//.test(a) - /\/pfx\//.test(b); }); // the moves' effects last: a match asks for its own itself
      let i = 0;
      const next = function () {
        if (i >= ps.length || held) return null; const url = ps[i++];
        return c.match(url).then(function (hit) { return hit ? null : fetch(url, { priority: 'low' }).then(function (x) { return x.ok ? c.put(url, x) : null; }); }).catch(function () { }).then(next);
      };
      return Promise.all([next(), next()]);
    });
  }).catch(function () { }).then(function () { filling = null; });
  return filling;
}
// The pictures the page already has: put in the cache too, from the browser's own cache where they still are. Only those this
// release names: a page of an older one may still be open.
function keep(have) {
  return currentCache().then(function (c) {
    return pics(c).then(function (ps) {
      return Promise.all(ps.filter(function (u) { return have.indexOf(u) >= 0; }).map(function (u) {
        return c.match(u).then(function (hit) { return hit ? null : fetch(u, { cache: 'force-cache', priority: 'low' }).then(function (x) { return x.ok ? c.put(u, x) : null; }); }).catch(function () { });
      }));
    });
  }).catch(function () { });
}
self.addEventListener('message', function (e) {
  const d = e.data || {}; if (d.hold) held = true;
  if (d.have || d.fill) e.waitUntil((d.have ? keep(d.have) : Promise.resolve()).then(function () { return d.fill ? fill(d.lite) : null; }));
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
    // A page fetched through the browser's HTTP cache could be a release older than the one kept (GitHub Pages lets it
    // stay fresh for 10 minutes), so a navigation asks the server (v117).
    (r.mode === 'navigate' ? fetch(r.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(r)).then(function (x) {
      if (x.ok && x.type === 'basic') { const y = x.clone(); currentCache().then(function (c) { return c.put(key, y); }).catch(function () { }); fin(x); return; }
      if (x.ok) { fin(x); return; }
      kept().then(function (h) { fin(h || x); }); // a 404 or 500 from the server still starts the kept game (v117)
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
  // The fonts never change under their names: the kept copy at once, looked at again in the background (v137: each visit's
  // text waited a round trip for them, or up to NET_WAIT on a connection that hangs).
  if (/^fonts\//.test(path)) {
    const key = u.origin + u.pathname, kept = currentCache().then(function (c) { return c.match(key); });
    e.respondWith(kept.then(function (hit) { return hit || netFirst(r, key); }));
    e.waitUntil(kept.then(function (hit) { return hit ? fetch(r).then(function (x) { return x.ok ? currentCache().then(function (c) { return c.put(key, x); }) : null; }) : null; }).catch(function () { }));
    return;
  }
  e.respondWith(netFirst(r, r.mode === 'navigate' ? ROOT : u.origin + u.pathname)); // the page under one key, whatever its ?b= or ?sc=
});
