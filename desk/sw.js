/* CCChina Desk — service worker. Scope: /desk/.

   BUMP `VERSION` WITH EVERY DEPLOY. That is the whole update mechanism:
   - install precaches CORE atomically (one failure = install fails = the old worker keeps serving the old,
     complete set), then the optional files (faces, lunar-ext) one by one, tolerating 404s;
   - precached URLs are answered from THIS version's cache only, never refreshed piecemeal, so a display
     never runs a mixed set of old and new files;
   - the page calls registration.update() every 6 h and reloads itself when the new worker takes over.
   Everything else same-origin is stale-while-revalidate. On a local dev host all of it is network-first,
   so edits show on the first reload and the cache is only the offline fallback. Failures are never cached. */
'use strict';
var VERSION = 'ccdesk-v13';
var DEV = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(self.location.hostname) || /\.(localhost|test)$/.test(self.location.hostname);

var CORE = [
  './', 'tokens.css', 'shell.css', 'shell.js', 'almanac.js', 'manifest.webmanifest',
  'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  '../lunar-data.js', '../assets/moon-surface.jpg', '../assets/earth-surface.webp', '../assets/sun-surface.webp'
];
var OPTIONAL = ['lunar-ext.js', 'seasonal-data.js'].concat(['day', 'season', 'shichen', 'moon', 'lunisolar', 'xiaohan'].reduce(function (list, id) {
  return list.concat('faces/' + id + '.css', 'faces/' + id + '.js');
}, []));
var PRECACHED = {};
CORE.concat(OPTIONAL).forEach(function (u) { PRECACHED[new URL(u, self.location).href] = true; });
var PAGE = new URL('./', self.location).href;

function cacheable(res) { return res && res.status === 200 && res.type === 'basic'; }
function fresh(url) { return new Request(url, { cache: 'reload' }); }

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(VERSION).then(function (cache) {
      return cache.addAll(CORE.map(fresh)).then(function () {
        return Promise.all(OPTIONAL.map(function (url) {
          return fetch(fresh(url)).then(function (res) {
            if (cacheable(res)) return cache.put(url, res);
          }).catch(function () {});                      // not written yet / offline: skip, never reject
        }));
      });
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        if (k.indexOf('ccdesk-') === 0 && k !== VERSION) return caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.headers.has('range')) return;

  // The desk page itself is one document whatever its query (?t=, ?face=, …).
  var scopePath = new URL('./', self.location).pathname;
  var isPage = req.mode === 'navigate' && (url.pathname === scopePath || url.pathname === scopePath + 'index.html');
  if (req.mode === 'navigate' && !isPage) return;        // the calendar's own pages are not ours to serve

  var key = isPage ? PAGE : url.origin + url.pathname + url.search;
  var pinned = isPage || PRECACHED[url.origin + url.pathname] === true;
  if (pinned && !isPage) key = url.origin + url.pathname;

  event.respondWith(
    caches.open(VERSION).then(function (cache) {
      function network(store) {
        return fetch(req, isPage ? undefined : { cache: 'no-cache' }).then(function (res) {
          if (store && cacheable(res)) cache.put(key, res.clone()).catch(function () {});
          return res;
        });
      }
      return cache.match(key).then(function (hit) {
        if (DEV) return network(true).catch(function (err) { if (hit) return hit; throw err; });
        if (pinned) return hit || network(true);         // this version's copy, untouched until the next VERSION
        if (hit) { event.waitUntil(network(true).catch(function () {})); return hit; }
        return network(true);
      });
    })
  );
});
