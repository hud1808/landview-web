// Service worker: luu san giao dien de dung khi mat mang. Anh nen ban do khong luu.
var BAN = 'landview-2.11.0', KHO_DWG = 'landview-dwg-1'; // KHO_DWG: bo doc DWG 7,5 MB, giu qua cac ban; doi so khi thay thu vien
var VO = ['./', 'index.html', 'app.css', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png',
  'js/vn2000.js', 'js/lvb.js', 'js/dgn-core.js', 'js/dwg-core.js', 'js/dwg-lib.js', 'js/store.js', 'js/view.js', 'js/nmea.js', 'js/goinen.js', 'js/hinh.js', 'js/chon.js', 'js/sua.js', 'js/kml.js', 'js/cve.js', 'js/app.js', 'js/dgn-worker.js', 'js/dwg-worker.js', 'js/dxf-worker.js', 'js/dxf-doc.js', 'js/dxf-mau.js', 'js/ghi.js'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(BAN).then(function (c) { return c.addAll(VO.map(function (u) { return new Request(u, { cache: 'reload' }); })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    var cu = ks.filter(function (k) { return k !== BAN && k !== KHO_DWG; });
    // ban truoc de bo doc DWG chung kho voi giao dien: chuyen sang kho rieng, khoi tai lai
    return caches.open(KHO_DWG).then(function (d) {
      return Promise.all(cu.map(function (k) {
        return caches.open(k).then(function (c) { return c.keys().then(function (rs) { return Promise.all(rs.filter(function (r) { return /\/vendor\//.test(r.url); }).map(function (r) { return c.match(r).then(function (x) { return x && d.put(r, x); }); })); }); }).catch(function () { });
      }));
    }).then(function () { return Promise.all(cu.map(function (k) { return caches.delete(k); })); });
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (r) {
    if (r) return r;
    return fetch(e.request).then(function (res) {
      if (res.ok && /\/vendor\//.test(u.pathname)) { var c2 = res.clone(); e.waitUntil(caches.open(KHO_DWG).then(function (c) { return c.put(e.request, c2); })); }
      return res;
    });
  }));
});
