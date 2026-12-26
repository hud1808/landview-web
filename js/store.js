// Luu tru cuc bo tren may (IndexedDB): goi ban ve, ghi chu, hinh ve, diem khong che, lop KML
var Kho = (function () {
  'use strict';
  var TEN = 'landview', PB = 3, db = null;
  var BANG = ['goi', 'ghi', 've', 'ds', 'kml', 'diem', 'goiNen', 'nenO', 'sua'];
  var KHONG_CHI_MUC = { goi: 1, goiNen: 1, nenO: 1 };
  function mo() {
    if (db) return Promise.resolve(db);
    return new Promise(function (ok, loi) {
      var r = indexedDB.open(TEN, PB);
      r.onupgradeneeded = function () {
        var d = r.result;
        BANG.forEach(function (b) {
          if (!d.objectStoreNames.contains(b)) {
            var s = d.createObjectStore(b, { keyPath: 'id' });
            if (!KHONG_CHI_MUC[b]) s.createIndex('goi', 'goi');
          }
        });
      };
      r.onsuccess = function () { db = r.result; db.onversionchange = function () { db.close(); db = null; }; ok(db); };
      r.onerror = function () { loi(r.error); };
    });
  }
  function tx(bang, kieu, f) {
    return mo().then(function (d) {
      return new Promise(function (ok, loi) {
        var t = d.transaction(bang, kieu), s = t.objectStore(bang), kq;
        var r = f(s);
        if (r) r.onsuccess = function () { kq = r.result; };
        t.oncomplete = function () { ok(kq); };
        t.onerror = function () { loi(t.error); };
        t.onabort = function () { loi(t.error || new Error('Hủy ghi dữ liệu')); };
      });
    });
  }
  function id() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  return {
    id: id,
    luu: function (bang, v) { if (!v.id) v.id = id(); return tx(bang, 'readwrite', function (s) { return s.put(v); }).then(function () { return v; }); },
    luuNhieu: function (bang, ds) { return tx(bang, 'readwrite', function (s) { ds.forEach(function (v) { if (!v.id) v.id = id(); s.put(v); }); return null; }); },
    xoaKhoang: function (bang, a, b) { return tx(bang, 'readwrite', function (s) { return s.delete(IDBKeyRange.bound(a, b)); }); },
    lay: function (bang, k) { return tx(bang, 'readonly', function (s) { return s.get(k); }); },
    xoa: function (bang, k) { return tx(bang, 'readwrite', function (s) { return s.delete(k); }); },
    tatCa: function (bang) { return tx(bang, 'readonly', function (s) { return s.getAll(); }); },
    theoGoi: function (bang, g) { return tx(bang, 'readonly', function (s) { return s.index('goi').getAll(g); }); },
    xoaGoi: function (g) {
      var ps = ['ghi', 've', 'ds', 'kml', 'diem', 'sua'].map(function (b) {
        return tx(b, 'readwrite', function (s) {
          var r = s.index('goi').openCursor(g);
          r.onsuccess = function () { var c = r.result; if (c) { c.delete(); c.continue(); } };
          return null;
        });
      });
      return Promise.all(ps).then(function () { return tx('goi', 'readwrite', function (s) { return s.delete(g); }); });
    }
  };
})();
