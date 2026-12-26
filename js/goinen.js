// Doc goi nen offline: MBTiles (SQLite) va ZIP thu muc z/x/y (QGIS "Generate XYZ tiles").
// Doc tung phan file (File.slice) nen khong can nap ca file vao bo nho.
var GoiNen = (function () {
  'use strict';
  var KHOI = 1 << 20;
  function BoDoc(blob) {
    var cache = new Map();
    function khoi(i) {
      var c = cache.get(i);
      if (c) { cache.delete(i); cache.set(i, c); return c; }
      c = blob.slice(i * KHOI, Math.min(blob.size, (i + 1) * KHOI)).arrayBuffer().then(function (b) { return new Uint8Array(b); });
      cache.set(i, c); if (cache.size > 24) cache.delete(cache.keys().next().value);
      return c;
    }
    this.size = blob.size;
    this.doc = function (off, n) {
      if (off < 0 || off + n > blob.size) return Promise.reject(new Error('File hỏng hoặc không đầy đủ'));
      var a = Math.floor(off / KHOI), b = Math.floor((off + n - 1) / KHOI);
      if (n <= 0) return Promise.resolve(new Uint8Array(0));
      if (a === b) return khoi(a).then(function (u) { return u.subarray(off - a * KHOI, off - a * KHOI + n); });
      var ps = []; for (var i = a; i <= b; i++) ps.push(khoi(i));
      return Promise.all(ps).then(function (us) {
        var out = new Uint8Array(n), p = 0;
        us.forEach(function (u, k) { var s = k === 0 ? off - a * KHOI : 0, e = Math.min(u.length, off + n - (a + k) * KHOI); out.set(u.subarray(s, e), p); p += e - s; });
        return out;
      });
    };
  }

  // ---------- SQLite ----------
  function varint(u, p) {
    var v = 0;
    for (var i = 0; i < 8; i++) { var b = u[p + i]; v = v * 128 + (b & 0x7f); if (!(b & 0x80)) return [v, p + i + 1]; }
    return [v * 256 + u[p + 8], p + 9];
  }
  function Sqlite(blob) {
    var rd = new BoDoc(blob), ps = 0, U = 0, me = this;
    this.mo = function () {
      return rd.doc(0, 100).then(function (h) {
        if (new TextDecoder().decode(h.subarray(0, 15)) !== 'SQLite format 3') throw new Error('Không phải file MBTiles (SQLite)');
        ps = (h[16] << 8) | h[17]; if (ps === 1) ps = 65536; U = ps - h[20];
        return me;
      });
    };
    function trang(n) { return rd.doc((n - 1) * ps, ps); }
    function payload(u, p, P) {
      var X = U - 35;
      if (P <= X) return Promise.resolve(u.subarray(p, p + P));
      var M = Math.floor((U - 12) * 32 / 255) - 23, K = M + ((P - M) % (U - 4)), L = K <= X ? K : M;
      var out = new Uint8Array(P); out.set(u.subarray(p, p + L));
      var tiep = ((u[p + L] << 24) >>> 0) + (u[p + L + 1] << 16) + (u[p + L + 2] << 8) + u[p + L + 3], dat = L;
      function buoc() {
        if (dat >= P || !tiep) return Promise.resolve(out);
        return trang(tiep).then(function (pg) {
          tiep = ((pg[0] << 24) >>> 0) + (pg[1] << 16) + (pg[2] << 8) + pg[3];
          var n = Math.min(U - 4, P - dat); out.set(pg.subarray(4, 4 + n), dat); dat += n; return buoc();
        });
      }
      return buoc();
    }
    function banGhi(u, rowid) {
      var h = varint(u, 0), H = h[0], p = h[1], loai = [];
      while (p < H) { var t = varint(u, p); loai.push(t[0]); p = t[1]; }
      var q = H, v = [], dv = new DataView(u.buffer, u.byteOffset, u.byteLength);
      loai.forEach(function (t) {
        if (t === 0) v.push(null);
        else if (t >= 1 && t <= 6) {
          var n = [0, 1, 2, 3, 4, 6, 8][t], x = 0;
          for (var i = 0; i < n; i++) x = x * 256 + u[q + i];
          if (u[q] & 0x80) x -= Math.pow(2, 8 * n);
          v.push(x); q += n;
        } else if (t === 7) { v.push(dv.getFloat64(q)); q += 8; }
        else if (t === 8) v.push(0); else if (t === 9) v.push(1);
        else if (t >= 12 && t % 2 === 0) { var nb = (t - 12) / 2; v.push(u.subarray(q, q + nb)); q += nb; }
        else if (t >= 13) { var nt = (t - 13) / 2; v.push(new TextDecoder().decode(u.subarray(q, q + nt))); q += nt; }
        else v.push(null);
      });
      v.rowid = rowid; return v;
    }
    // Duyet bang theo trang goc; cb(row) co the tra ve Promise
    this.duyet = function (goc, cb) {
      function tham(n) {
        return trang(n).then(function (pg) {
          var o = n === 1 ? 100 : 0, kieu = pg[o], so = (pg[o + 3] << 8) | pg[o + 4];
          var dau = o + (kieu === 0x05 || kieu === 0x02 ? 12 : 8), cells = [];
          for (var i = 0; i < so; i++) cells.push((pg[dau + 2 * i] << 8) | pg[dau + 2 * i + 1]);
          if (kieu === 0x05) {
            var phai = ((pg[o + 8] << 24) >>> 0) + (pg[o + 9] << 16) + (pg[o + 10] << 8) + pg[o + 11], i2 = 0;
            var con = cells.map(function (c) { return ((pg[c] << 24) >>> 0) + (pg[c + 1] << 16) + (pg[c + 2] << 8) + pg[c + 3]; }).concat([phai]);
            var lap = function () { if (i2 >= con.length) return Promise.resolve(); return tham(con[i2++]).then(lap); };
            return lap();
          }
          if (kieu !== 0x0D) return Promise.resolve();
          var j = 0;
          var lap2 = function () {
            if (j >= cells.length) return Promise.resolve();
            var c = cells[j++], a = varint(pg, c), b = varint(pg, a[1]);
            return payload(pg, b[1], a[0]).then(function (pl) { return cb(banGhi(pl, b[0])); }).then(lap2);
          };
          return lap2();
        });
      }
      return tham(goc);
    };
    this.bang = function () {
      var ds = [];
      return me.duyet(1, function (r) { ds.push({ loai: r[0], ten: r[1], goc: r[3], sql: r[4] || '' }); }).then(function () { return ds; });
    };
  }
  function cot(sql) {
    var m = /\(([\s\S]*)\)/.exec(sql || ''); if (!m) return [];
    var s = m[1], ds = [], sau = 0, cur = '';
    for (var i = 0; i < s.length; i++) { var c = s[i]; if (c === '(') sau++; if (c === ')') sau--; if (c === ',' && !sau) { ds.push(cur); cur = ''; } else cur += c; }
    ds.push(cur);
    return ds.map(function (d) { return d.trim(); }).filter(function (d) { return d && !/^(primary|unique|constraint|foreign|check)\b/i.test(d); })
      .map(function (d) { var a = d.replace(/^["'`\[]/, '').split(/["'`\]\s]/)[0]; return { ten: a.toLowerCase(), rowid: /integer\s+primary\s+key/i.test(d) }; });
  }
  function giaTri(row, c, i) { return c[i] && c[i].rowid && row[i] == null ? row.rowid : row[i]; }
  function mime(u) {
    if (u[0] === 0x89 && u[1] === 0x50) return 'image/png';
    if (u[0] === 0xff && u[1] === 0xd8) return 'image/jpeg';
    if (u[0] === 0x52 && u[1] === 0x49 && u[8] === 0x57) return 'image/webp';
    return '';
  }
  function docMbtiles(file, nhan) {
    var db = new Sqlite(file), info = { ten: file.name.replace(/\.[^.]+$/, ''), minz: 99, maxz: -1, so: 0 }, bd = null;
    return db.mo().then(function () { return db.bang(); }).then(function (bs) {
      function tim(t, l) { return bs.find(function (b) { return b.ten.toLowerCase() === t && (!l || b.loai === l); }); }
      var meta = tim('metadata', 'table'), kq = Promise.resolve();
      if (meta) kq = db.duyet(meta.goc, function (r) {
        var k = String(r[0] || '').toLowerCase(), v = r[1];
        if (k === 'name' && v) info.ten = String(v);
        if (k === 'bounds' && v) { var a = String(v).split(',').map(Number); if (a.length === 4 && a.every(isFinite)) bd = a; }
        if (k === 'format') info.format = String(v);
        if (k === 'attribution') info.banQuyen = String(v).replace(/<[^>]*>/g, '');
      });
      return kq.then(function () {
        var tl = tim('tiles', 'table');
        function ghi(z, x, yTms, data) {
          if (!(data instanceof Uint8Array) || !data.length) return;
          var y = Math.pow(2, z) - 1 - yTms; info.so++;
          if (z < info.minz) info.minz = z; if (z > info.maxz) info.maxz = z;
          return nhan(z, x, y, data, mime(data));
        }
        if (tl) {
          var c = cot(tl.sql), iz = c.findIndex(function (q) { return q.ten === 'zoom_level'; }), ix = c.findIndex(function (q) { return q.ten === 'tile_column'; }), iy = c.findIndex(function (q) { return q.ten === 'tile_row'; }), id = c.findIndex(function (q) { return q.ten === 'tile_data'; });
          if (iz < 0 || ix < 0 || iy < 0 || id < 0) { iz = 0; ix = 1; iy = 2; id = 3; }
          return db.duyet(tl.goc, function (r) { return ghi(giaTri(r, c, iz), giaTri(r, c, ix), giaTri(r, c, iy), r[id]); });
        }
        var mp = tim('map', 'table'), im = tim('images', 'table');
        if (!mp || !im) throw new Error('File MBTiles không có bảng tiles');
        var cm = cot(mp.sql), ci = cot(im.sql), vt = new Map();
        var mz = cm.findIndex(function (q) { return q.ten === 'zoom_level'; }), mx = cm.findIndex(function (q) { return q.ten === 'tile_column'; }), my = cm.findIndex(function (q) { return q.ten === 'tile_row'; }), mi = cm.findIndex(function (q) { return q.ten === 'tile_id'; });
        var ii = ci.findIndex(function (q) { return q.ten === 'tile_id'; }), idd = ci.findIndex(function (q) { return q.ten === 'tile_data'; });
        return db.duyet(mp.goc, function (r) {
          var k = String(giaTri(r, cm, mi)), a = vt.get(k); if (!a) { a = []; vt.set(k, a); }
          a.push([giaTri(r, cm, mz), giaTri(r, cm, mx), giaTri(r, cm, my)]);
        }).then(function () {
          return db.duyet(im.goc, function (r) {
            var a = vt.get(String(giaTri(r, ci, ii))); if (!a) return;
            var d = r[idd], p = Promise.resolve();
            a.forEach(function (q) { p = p.then(function () { return ghi(q[0], q[1], q[2], d); }); });
            return p;
          });
        });
      });
    }).then(function () { info.bounds = bd; return info; });
  }

  // ---------- ZIP (thu muc z/x/y.png) ----------
  function u32(u, p) { return (u[p] | (u[p + 1] << 8) | (u[p + 2] << 16)) + u[p + 3] * 16777216; }
  function u16(u, p) { return u[p] | (u[p + 1] << 8); }
  function u64(u, p) { return u32(u, p) + u32(u, p + 4) * 4294967296; }
  function docZip(file, nhan) {
    var rd = new BoDoc(file), n0 = Math.min(file.size, 65557), info = { ten: file.name.replace(/\.[^.]+$/, ''), minz: 99, maxz: -1, so: 0 };
    return rd.doc(file.size - n0, n0).then(function (t) {
      var e = -1; for (var i = t.length - 22; i >= 0; i--) if (u32(t, i) === 0x06054b50) { e = i; break; }
      if (e < 0) throw new Error('File ZIP hỏng');
      var soMuc = u16(t, e + 10), co = u32(t, e + 12), off = u32(t, e + 16);
      if (soMuc === 0xffff || off === 0xffffffff || co === 0xffffffff) {
        var l = e - 20; if (l < 0 || u32(t, l) !== 0x07064b50) throw new Error('ZIP64 không đọc được');
        var p64 = u64(t, l + 8);
        return rd.doc(p64, 56).then(function (z) { return { so: u64(z, 32), co: u64(z, 40), off: u64(z, 48) }; });
      }
      return { so: soMuc, co: co, off: off };
    }).then(function (cd) {
      return rd.doc(cd.off, cd.co).then(function (u) {
        var p = 0, ds = [];
        for (var k = 0; k < cd.so && p + 46 <= u.length; k++) {
          if (u32(u, p) !== 0x02014b50) break;
          var meth = u16(u, p + 10), cs = u32(u, p + 20), us = u32(u, p + 24), ln = u16(u, p + 28), lx = u16(u, p + 30), lc = u16(u, p + 32), lo = u32(u, p + 42);
          var ten = new TextDecoder().decode(u.subarray(p + 46, p + 46 + ln));
          if (cs === 0xffffffff || us === 0xffffffff || lo === 0xffffffff) {
            var x = p + 46 + ln, xe = x + lx;
            while (x + 4 <= xe) { var id = u16(u, x), sz = u16(u, x + 2), q = x + 4; if (id === 1) { if (us === 0xffffffff) { us = u64(u, q); q += 8; } if (cs === 0xffffffff) { cs = u64(u, q); q += 8; } if (lo === 0xffffffff) lo = u64(u, q); } x += 4 + sz; }
          }
          var m = /(?:^|\/)(\d{1,2})\/(\d+)\/(\d+)\.(png|jpe?g|webp)$/i.exec(ten);
          if (m) ds.push({ z: +m[1], x: +m[2], y: +m[3], meth: meth, cs: cs, lo: lo, duoi: m[4].toLowerCase() });
          p += 46 + ln + lx + lc;
        }
        if (!ds.length) throw new Error('ZIP không có ảnh dạng z/x/y.png');
        ds.sort(function (a, b) { return a.lo - b.lo; });
        var i = 0;
        function lap() {
          if (i >= ds.length) return Promise.resolve();
          var d = ds[i++];
          return rd.doc(d.lo, 30).then(function (h) {
            var st = d.lo + 30 + u16(h, 26) + u16(h, 28);
            return rd.doc(st, d.cs);
          }).then(function (data) {
            if (d.meth === 0) return data;
            if (d.meth !== 8) return null;
            return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer().then(function (b) { return new Uint8Array(b); });
          }).then(function (data) {
            if (!data || !data.length) return;
            info.so++; if (d.z < info.minz) info.minz = d.z; if (d.z > info.maxz) info.maxz = d.z;
            return nhan(d.z, d.x, d.y, data, mime(data) || (d.duoi === 'png' ? 'image/png' : d.duoi === 'webp' ? 'image/webp' : 'image/jpeg'));
          }).then(lap);
        }
        return lap();
      });
    }).then(function () { return info; });
  }
  function doc(file, nhan) { return /\.zip$/i.test(file.name) ? docZip(file, nhan) : docMbtiles(file, nhan); }
  return { doc: doc, docMbtiles: docMbtiles, docZip: docZip };
})();
if (typeof module !== 'undefined') module.exports = GoiNen;
