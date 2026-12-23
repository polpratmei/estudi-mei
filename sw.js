/* Estudi MEI: keeps the app and everything the webs use working without internet. */
var CACHE = 'estudi-mei-2026-12-23c';
var LOCAL = [
  './', 'index.html', 'manifest.webmanifest',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'webs/meta.json', 'webs/mht.enc', 'webs/estructures.enc', 'webs/diam.enc',
  'webs/instrumentacio.enc', 'webs/dee.enc', 'webs/installacions.enc'
];
var FONTS = ['AMS-Regular','Caligraphic-Bold','Caligraphic-Regular','Fraktur-Bold','Fraktur-Regular','Main-Bold','Main-BoldItalic','Main-Italic','Main-Regular','Math-BoldItalic','Math-Italic','SansSerif-Bold','SansSerif-Italic','SansSerif-Regular','Script-Regular','Size1-Regular','Size2-Regular','Size3-Regular','Size4-Regular','Typewriter-Regular'];
var JSD = 'https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/';
var CDNJS = 'https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/';
var REMOTE = [
  JSD + 'katex.min.css', JSD + 'katex.min.js', JSD + 'contrib/auto-render.min.js',
  CDNJS + 'katex.min.css', CDNJS + 'katex.min.js',
  'https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600;700&family=Sofia+Sans+Condensed:wght@600;800&display=swap'
].concat(FONTS.map(function (f) { return JSD + 'fonts/KaTeX_' + f + '.woff2'; }))
 .concat(FONTS.map(function (f) { return CDNJS + 'fonts/KaTeX_' + f + '.woff2'; }));

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(LOCAL).then(function () {
      return Promise.all(REMOTE.map(function (u) {
        return fetch(u, { mode: 'cors' }).then(function (r) { if (r.ok) return c.put(u, r); }).catch(function () {});
      }));
    });
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    /* the mei-plain-* caches belong to the page (decrypted webs): leave them */
    return Promise.all(keys.filter(function (k) { return k.indexOf('estudi-mei-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (!/^https?:$/.test(url.protocol)) return;
  var same = url.origin === self.location.origin;
  if (same && url.pathname.indexOf('/webs/_/') > -1) {
    /* decrypted webs: only ever served from this device's cache */
    e.respondWith(caches.match(req, { ignoreSearch: true }).then(function (hit) {
      return hit || new Response('Obre aquesta assignatura des de l\'app.', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    }));
    return;
  }
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(req, { ignoreSearch: same }).then(function (hit) {
      var net = fetch(req).then(function (r) {
        if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone());
        return r;
      });
      if (hit) {
        if (same) net.catch(function () {}); /* refresh in the background */
        return hit;
      }
      return net.catch(function () {
        if (req.mode === 'navigate') return c.match('index.html');
        return new Response('', { status: 504 });
      });
    });
  }));
});
