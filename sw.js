// Service worker: luu san giao dien de dung khi mat mang. Anh nen ban do khong luu.
var BAN = 'landview-2.3.0-1';
var VO = ['./', 'index.html', 'app.css', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png',
  'js/vn2000.js', 'js/lvb.js', 'js/dgn-core.js', 'js/dwg-core.js', 'js/store.js', 'js/view.js', 'js/nmea.js', 'js/goinen.js', 'js/app.js', 'js/dgn-worker.js', 'js/dwg-worker.js'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(BAN).then(function (c) { return c.addAll(VO.map(function (u) { return new Request(u, { cache: 'reload' }); })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== BAN; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (r) {
    if (r) return r;
    return fetch(e.request).then(function (res) {
      if (res.ok && /\/vendor\//.test(u.pathname)) { var c2 = res.clone(); caches.open(BAN).then(function (c) { c.put(e.request, c2); }); }
      return res;
    });
  }));
});
