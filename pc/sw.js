/* Dastavej PC companion service worker: offline after first load.
 * Bump CACHE when shipping a new PC version. */
var CACHE = 'dastavej-pc-v11';
var ASSETS = [
  './', './index.html', './styles.css', './pdf-studio.css', './logo.svg',
  './config.js', './qr-core.js', './drive-core.js',
  './app.js', './pdf-studio.js', './i18n.js', './manifest.webmanifest',
  './icons/logo.png', './icons/icon-192.png', './icons/icon-512.png',
  './vendor/qrcode.min.js', './vendor/jsQR.js',
  './vendor/JsBarcode.all.min.js', './vendor/pdf-lib.min.js',
  './vendor/jszip.min.js'
];
self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) { return cache.addAll(ASSETS); })
      .then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        return key === CACHE ? null : caches.delete(key);
      }));
    }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET') return;
  var url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return; // cloud API: network only
  event.respondWith(
    caches.match(event.request).then(function (cached) {
      return cached || fetch(event.request).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (cache) {
          cache.put(event.request, copy);
        });
        return res;
      });
    }));
});
