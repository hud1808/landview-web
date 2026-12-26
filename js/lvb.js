// Goi ban ve nhi phan LVB1: dau JSON nho + thuoc tinh doi tuong JSON + thua JSON + so dem + toa do (Int32 mm hoac Float64)
// Thay cho goi JSON nen gzip (HDG1): mo lai khong can giai nen, khong phai doc chuoi JSON 8 MB.
var LVB = (function () {
  'use strict';
  var MAGIC = [76, 86, 66, 49]; // "LVB1"
  var BO = { p: 1, _e: 1, _s: 1, _an: 1, _b: 1 };
  var te = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null, td = typeof TextDecoder !== 'undefined' ? new TextDecoder() : null;
  function r3(v) { return Math.round(v * 1000) / 1000; }
  function laLvb(u) { return u && u.length >= 32 && u[0] === 76 && u[1] === 86 && u[2] === 66 && u[3] === 49; }
  function laGzip(u) { return u && u.length > 2 && u[0] === 0x1f && u[1] === 0x8b; }
  function len8(n) { return (n + 7) & ~7; }

  // ds: doi tuong; lech = [gx, gy] khi toa do con tuyet doi (worker, lam tron mm nhu goi cu), null khi da la goi tuong doi
  function giaTri(ds, lech) {
    var n = ds.length, dem = new Int32Array(n), tong = 0, i, k;
    for (i = 0; i < n; i++) { var p = ds[i].p; dem[i] = Array.isArray(p) ? p.length : -1; if (dem[i] > 0) tong += dem[i]; }
    var gx = lech ? lech[0] : 0, gy = lech ? lech[1] : 0, I = new Int32Array(tong), j = 0;
    // thu so nguyen mm truoc (gan nhu luon dung); gap so khong tron mm hoac qua lon thi chuyen Float64
    for (i = 0; i < n; i++) {
      var q = ds[i].p, c = dem[i]; if (c <= 0) continue;
      for (k = 0; k < c; k++) {
        var v = q[k], m;
        if (lech) { m = Math.round((v - (k & 1 ? gy : gx)) * 1000); if (!(m <= 2147483647 && m >= -2147483648)) return giaTriF(ds, lech, dem, tong); }
        else { if (v === null || v === undefined) return giaTriF(ds, lech, dem, tong); m = Math.round(v * 1000); if (!(m / 1000 === v) || m > 2147483647 || m < -2147483648) return giaTriF(ds, lech, dem, tong); }
        I[j++] = m;
      }
    }
    return { dem: dem, I: I, nguyen: true, nc: tong };
  }
  function giaTriF(ds, lech, dem, tong) {
    var F = new Float64Array(tong), j = 0, gx = lech ? lech[0] : 0, gy = lech ? lech[1] : 0;
    for (var i = 0; i < ds.length; i++) {
      var q = ds[i].p, c = dem[i]; if (c <= 0) continue;
      for (var k = 0; k < c; k++) { var v = q[k]; if (lech) v = r3(v - (k & 1 ? gy : gx)); else if (v === null || v === undefined) v = NaN; F[j++] = v; }
    }
    return { dem: dem, F: F, nguyen: false, nc: tong };
  }
  function thuocTinh(ds, lech) {
    var a = new Array(ds.length);
    for (var i = 0; i < ds.length; i++) {
      var d = ds[i], o = {};
      for (var key in d) { if (!Object.prototype.hasOwnProperty.call(d, key) || BO[key]) continue; o[key] = d[key]; }
      if (lech && d.m) o.m = [r3(d.m[0] - lech[0]), r3(d.m[1] - lech[1])];
      a[i] = o;
    }
    return a;
  }
  // dau: cac truong cua goi tru doiTuong, thua
  function dong(dau, ds, thua, lech) {
    var g = giaTri(ds, lech), aJ = te.encode(JSON.stringify(thuocTinh(ds, lech))), hJ = te.encode(JSON.stringify(dau)), tJ = te.encode(JSON.stringify(thua || []));
    return ghep(hJ, aJ, tJ, g);
  }
  function ghep(hJ, aJ, tJ, g) {
    var n = g.dem.length, nguyen = g.nguyen, sz = g.nc * (nguyen ? 4 : 8);
    var oH = 32, oA = len8(oH + hJ.length), oT = len8(oA + aJ.length), oC = len8(oT + tJ.length), oP = len8(oC + n * 4), het = oP + sz;
    var buf = new ArrayBuffer(het), u = new Uint8Array(buf), v = new DataView(buf);
    u.set(MAGIC, 0); v.setUint32(4, nguyen ? 0 : 1, true); v.setUint32(8, hJ.length, true); v.setUint32(12, aJ.length, true); v.setUint32(16, tJ.length, true); v.setUint32(20, n, true); v.setUint32(24, g.nc, true);
    u.set(hJ, oH); u.set(aJ, oA); u.set(tJ, oT);
    new Int32Array(buf, oC, n).set(g.dem);
    if (g.nc) { if (nguyen) new Int32Array(buf, oP, g.nc).set(g.I); else new Float64Array(buf, oP, g.nc).set(g.F); }
    return u;
  }
  function phan(u) {
    if (!laLvb(u)) throw new Error('Không phải gói LVB1');
    if (u.byteOffset & 7) u = u.slice();
    var v = new DataView(u.buffer, u.byteOffset, u.byteLength);
    var f64 = v.getUint32(4, true) & 1, lh = v.getUint32(8, true), la = v.getUint32(12, true), lt = v.getUint32(16, true), n = v.getUint32(20, true), nc = v.getUint32(24, true);
    var oH = 32, oA = len8(oH + lh), oT = len8(oA + la), oC = len8(oT + lt), oP = len8(oC + n * 4);
    if (oP + nc * (f64 ? 8 : 4) > u.byteLength) throw new Error('Gói bản vẽ bị hỏng');
    return { u: u, f64: f64, n: n, nc: nc, h: u.subarray(oH, oH + lh), a: u.subarray(oA, oA + la), t: u.subarray(oT, oT + lt), oC: oC, oP: oP };
  }
  function moRa(u) {
    var s = phan(u), pk = JSON.parse(td.decode(s.h)), A = JSON.parse(td.decode(s.a)), T = JSON.parse(td.decode(s.t));
    var dem = new Int32Array(s.u.buffer, s.u.byteOffset + s.oC, s.n), j = 0, i, k;
    if (s.f64) {
      var F = new Float64Array(s.u.buffer, s.u.byteOffset + s.oP, s.nc);
      for (i = 0; i < s.n; i++) { var c = dem[i]; if (c < 0) continue; var p = new Array(c); for (k = 0; k < c; k++) { var x = F[j++]; p[k] = isFinite(x) ? x : null; } A[i].p = p; }
    } else {
      var I = new Int32Array(s.u.buffer, s.u.byteOffset + s.oP, s.nc);
      for (i = 0; i < s.n; i++) { var c2 = dem[i]; if (c2 < 0) continue; var p2 = new Array(c2); for (k = 0; k < c2; k++) p2[k] = I[j++] / 1000; A[i].p = p2; }
    }
    pk.doiTuong = A; pk.thua = T;
    return pk;
  }
  function docDau(u) { return JSON.parse(td.decode(phan(u).h)); }
  // doi dau va/hoac thua, giu nguyen phan doi tuong (khong phai doc lai toa do)
  function sua(u, doiDau, thua) {
    var s = phan(u), dau = JSON.parse(td.decode(s.h));
    if (doiDau) Object.keys(doiDau).forEach(function (k) { dau[k] = doiDau[k]; });
    var hJ = te.encode(JSON.stringify(dau)), tJ = thua ? te.encode(JSON.stringify(thua)) : s.t;
    var dem = new Int32Array(s.u.buffer, s.u.byteOffset + s.oC, s.n), sz = s.nc * (s.f64 ? 8 : 4);
    var oH = 32, oA = len8(oH + hJ.length), oT = len8(oA + s.a.length), oC = len8(oT + tJ.length), oP = len8(oC + s.n * 4), het = oP + sz;
    var buf = new ArrayBuffer(het), o = new Uint8Array(buf), v = new DataView(buf);
    o.set(s.u.subarray(0, 32), 0); v.setUint32(8, hJ.length, true); v.setUint32(16, tJ.length, true);
    o.set(hJ, oH); o.set(s.a, oA); o.set(tJ, oT); new Int32Array(buf, oC, s.n).set(dem); o.set(s.u.subarray(s.oP, s.oP + sz), oP);
    return o;
  }
  // goi tuong doi (pk) -> LVB1
  function tuGoi(pk) {
    var dau = {}; Object.keys(pk).forEach(function (k) { if (k !== 'doiTuong' && k !== 'thua') dau[k] = pk[k]; });
    return dong(dau, pk.doiTuong || [], pk.thua || [], null);
  }
  return { dong: dong, tuGoi: tuGoi, moRa: moRa, docDau: docDau, sua: sua, laLvb: laLvb, laGzip: laGzip, r3: r3 };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = LVB;
if (typeof self !== 'undefined') self.LVB = LVB;
