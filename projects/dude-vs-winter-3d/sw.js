/* Winter Survival 3D — Frostwilds · offline service worker
   Network-first for documents/scripts (always fresh when online), cache-first for static assets (icons, models, vendor libs). */
var CACHE = 'dvw-frostwilds-v3';

self.addEventListener('install', function () { self.skipWaiting(); });

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.map(function (k) { if (k !== CACHE) return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf('/api/') === 0) return; // never cache API / leaderboard responses
  var isDoc = req.mode === 'navigate' || /\.(html|js|webmanifest)$/.test(url.pathname);
  if (isDoc) {
    e.respondWith(fetch(req).then(function (res) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(req, copy); });
      return res;
    }).catch(function () { return caches.match(req, { ignoreSearch: true }); }));
  } else {
    e.respondWith(caches.open(CACHE).then(function (cache) {
      return cache.match(req).then(function (cached) {
        var net = fetch(req).then(function (res) {
          if (res && res.ok) cache.put(req, res.clone());
          return res;
        }).catch(function () { return cached; });
        return cached || net;
      });
    }));
  }
});
