// Chon doi tuong goc cua ban ve: tim doi tuong duoi ngon tay va mo ta no. Khong dung giao dien.
var CHON = (function () {
  'use strict';
  var H = typeof HINH !== 'undefined' ? HINH : require('./hinh.js');
  function laDoan(o) { return o.k === 'l' && o.r && o.r.length === 1 && o.r[0] === 0; }
  // cac vong / chuoi dinh cua mot doi tuong net, vung to, vung gach
  function vong(o) {
    var p = o.p, n = p.length, d = [], i;
    if (laDoan(o)) { for (i = 0; i + 3 < n; i += 4) d.push(p.slice(i, i + 4)); return d; }
    var st = o.r && o.r.length ? o.r : [o.k === 'h' ? 2 : 0];
    for (i = 0; i < st.length; i++) { var q = p.slice(st[i], i + 1 < st.length ? st[i + 1] : n); if (q.length >= 4) d.push(q); }
    return d;
  }
  function kin(o) { return o.k === 'v' || o.k === 'h'; }
  function cach(o, x, y) {
    var m = Infinity, dong = kin(o);
    vong(o).forEach(function (q) { var s = H.doanCua(q, dong); for (var i = 0; i < s.length; i++) { var c = H.cachDoan(x, y, s[i]); if (c < m) m = c; } });
    return m;
  }
  function trong(o, x, y) { var t = false; vong(o).forEach(function (q) { if (q.length >= 6 && H.trong(q, x, y)) t = !t; }); return t; }
  function rongChu(o) { return o.L || String(o.t || '').length * o.h * 0.62; }
  // khung chu xoay theo goc: 4 dinh
  function khungChu(o, le) {
    var m = o.m || o.p, a = (o.a || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), w = rongChu(o) / 2 + (le || 0), h = o.h * 0.6 + (le || 0);
    return [[-w, -h], [w, -h], [w, h], [-w, h]].reduce(function (r, q) { r.push(m[0] + q[0] * c - q[1] * s, m[1] + q[0] * s + q[1] * c); return r; }, []);
  }
  // o: {md, lopAn, s (diem anh / m), tol (diem anh), chu (co hien chu)}
  // tra ve [trung chu va net (gan truoc), vung va anh (nho truoc)]
  function tim(ds, x, y, o) {
    var r = o.tol / o.s, g = [], v = [];
    for (var i = 0; i < ds.length; i++) {
      var d = ds[i], b = d._b;
      if (!b || d.k === 'vp' || d.f === 3 || (d.md || 0) !== o.md || o.lopAn[d.l]) continue;
      if (b[0] - r > x || b[2] + r < x || b[1] - r > y || b[3] + r < y) continue;
      if (d.k === 't') {
        if (!o.chu || d.h * o.s < 5) continue;
        var k = khungChu(d);
        if (H.trong(k, x, y)) g.push({ o: d, c: 0 });
        else { var ck = Infinity; H.doanCua(k, true).forEach(function (s) { ck = Math.min(ck, H.cachDoan(x, y, s)); }); if (ck < r * 0.6) g.push({ o: d, c: ck }); }
        continue;
      }
      if (d.k === 'a') { v.push({ o: d, c: (b[2] - b[0]) * (b[3] - b[1]) }); continue; }
      if (d.k !== 'l' && d.k !== 'v' && d.k !== 'h') continue;
      var to = d.f === 1 || d.k === 'h', nho = Math.max(b[2] - b[0], b[3] - b[1]) * o.s < 48;
      if (to && !nho) { if (trong(d, x, y)) v.push({ o: d, c: (b[2] - b[0]) * (b[3] - b[1]) }); continue; }
      var c = cach(d, x, y);
      if (nho && kin(d) && trong(d, x, y)) c = Math.min(c, r * 0.5);
      if (c < r) g.push({ o: d, c: c });
    }
    function xep(a, b) { return a.c - b.c; }
    return [g.sort(xep).map(function (t) { return t.o; }), v.sort(xep).map(function (t) { return t.o; })];
  }
  function dai(q, dong) { return H.doanCua(q, dong).reduce(function (t, s) { return t + Math.hypot(s[2] - s[0], s[3] - s[1]); }, 0); }
  function dt(q) { var s = 0, n = q.length; for (var i = 0; i < n; i += 2) { var j = (i + 2) % n; s += (q[i] - q[0]) * (q[j + 1] - q[1]) - (q[j] - q[0]) * (q[i + 1] - q[1]); } return Math.abs(s) / 2; }
  function boTrung(q) { var n = q.length; return n >= 8 && Math.abs(q[0] - q[n - 2]) + Math.abs(q[1] - q[n - 1]) < 1e-6 ? q.slice(0, n - 2) : q; }
  // {loai: chu | tron | cung | doan | duong | vung | kyHieu | anh, ten, ...}
  function moTa(o) {
    if (o.k === 't') return { loai: 'chu', ten: 'Chữ', t: o.t, h: o.h, a: o.a || 0, p: [o.p[0], o.p[1]] };
    if (o.k === 'a') return { loai: 'anh', ten: 'Ảnh trong bản vẽ', p: [(o._b[0] + o._b[2]) / 2, (o._b[1] + o._b[3]) / 2] };
    var R = vong(o), to = o.f === 1 ? 'Vùng tô' : o.k === 'h' ? 'Vùng gạch' : '', q = R[0] || [];
    if (R.length > 1 && !kin(o)) return { loai: 'kyHieu', ten: 'Ký hiệu', n: R.length, dai: R.reduce(function (t, s) { return t + dai(s); }, 0), p: [(o._b[0] + o._b[2]) / 2, (o._b[1] + o._b[3]) / 2] };
    if (R.length === 1) {
      var tr = H.laTron(q, kin(o));
      if (tr && tr.a0 === undefined) return { loai: 'tron', ten: to ? to + ' tròn' : 'Hình tròn', x: tr.x, y: tr.y, r: tr.r, p: [tr.x, tr.y] };
      if (tr) return { loai: 'cung', ten: 'Cung tròn', x: tr.x, y: tr.y, r: tr.r, dai: dai(q), v: q, p: q.slice(0, 2) };
    }
    var q2 = boTrung(q), dong = kin(o) || q2 !== q;
    if (dong && q2.length >= 6) return { loai: 'vung', ten: to || 'Đường khép kín', v: q2, dai: dai(q2, true), dt: Math.max(0, R.reduce(function (t, s, i) { return t + (i ? -dt(s) : dt(s)); }, 0)), lo: R.length - 1, p: q2.slice(0, 2) };
    return q.length === 4 ? { loai: 'doan', ten: 'Đoạn thẳng', v: q, dai: dai(q), p: q.slice(0, 2) } : { loai: 'duong', ten: 'Đường gấp khúc', v: q, dai: dai(q), p: q.slice(0, 2) };
  }
  // canh gan diem cham nhat. R: cac chuoi dinh, tol: khoang cach toi da (m)
  // tra ve {p: cac dinh cua canh, i, j: so dinh dau va cuoi, L, vg: vong thu may, n, cong: canh thuoc doan cong bi chia nho}
  function canhTai(R, dong, x, y, tol) {
    var b = null, m = tol;
    R.forEach(function (q0, vg) {
      var q = dong ? boTrung(q0) : q0;
      H.doanCua(q, dong).forEach(function (s, i) { var c = H.cachDoan(x, y, s); if (c <= m && Math.hypot(s[2] - s[0], s[3] - s[1]) > 1e-4 && (!b || c < m)) { m = c; b = { q: q, i: i, vg: vg }; } });
    });
    if (!b) return null;
    var q = b.q, n = q.length / 2, d = H.doanCua(q, dong), N = d.length, vong = N === n, a = b.i, z = b.i, k;
    function L(i) { var s = d[(i + N) % N]; return Math.hypot(s[2] - s[0], s[3] - s[1]); }
    // goc quay tu canh i sang canh i + 1
    function g(i) { var s = d[(i + N) % N], t = d[(i + 1 + N) % N], u = Math.atan2(t[3] - t[1], t[2] - t[0]) - Math.atan2(s[3] - s[1], s[2] - s[0]); return Math.atan2(Math.sin(u), Math.cos(u)); }
    function lien(i, g0) { var u = g(i); return Math.abs(u) > 0.01 && Math.abs(u) < 0.45 && Math.abs(L(i) - L(i + 1)) < L(i) * 0.01 + 0.002 && (g0 === null || Math.abs(u - g0) < 0.03); }
    var g0 = null;
    if ((vong || z + 1 < N) && lien(z, null)) g0 = g(z); else if ((vong || a > 0) && lien(a - 1, null)) g0 = g(a - 1);
    if (g0 !== null) {
      while (z - a + 1 < N && (vong || z + 1 < N) && lien(z, g0)) z++;
      while (z - a + 1 < N && (vong || a > 0) && lien(a - 1, g0)) a--;
    }
    if (z - a < 3) a = z = b.i;
    var p = [], l = 0; for (k = a; k <= z + 1; k++) { var h = ((k % n) + n) % n; p.push(q[2 * h], q[2 * h + 1]); if (k <= z) l += L(k); }
    if (z > a && vong && l > 0.9 * d.reduce(function (r, s) { return r + Math.hypot(s[2] - s[0], s[3] - s[1]); }, 0)) return null; // gan nhu ca vong la duong cong: khong tach canh
    return { p: p, i: ((a % n) + n) % n + 1, j: (((z + 1) % n) + n) % n + 1, L: l, vg: b.vg, n: n, cong: z > a };
  }
  // nhan cua thua (so thua, dien tich, loai dat va gach phan so): cham vao nhan thi hieu la cham vao thua
  function nhanThua(ds, t, md) {
    var chu = [], net = [], b = [Infinity, Infinity, -Infinity, -Infinity], i, d;
    t.v[0].forEach(function (z, k) { var c = k & 1; if (z < b[c]) b[c] = z; if (z > b[c + 2]) b[c + 2] = z; });
    function cua(w) { var v = parseFloat(w.replace(',', '.')); return w === String(t.so) || (t.md && w.toUpperCase() === String(t.md).toUpperCase()) || /^m[2²]$/i.test(w) || (/^[\d.,]+$/.test(w) && Math.abs(v - (t.dtN || t.dt)) < 0.6); }
    for (i = 0; i < ds.length; i++) {
      d = ds[i]; if (d.k !== 't' || (d.md || 0) !== md) continue;
      var m = d.m || d.p; if (m[0] < b[0] || m[0] > b[2] || m[1] < b[1] || m[1] > b[3] || !H.trong(t.v[0], m[0], m[1])) continue;
      var w = String(d.t || '').trim().split(/[\s\/]+/).filter(Boolean); if (w.length && w.every(cua)) chu.push(d);
    }
    if (chu.length) for (i = 0; i < ds.length; i++) {
      d = ds[i]; if (d.k !== 'l' || d.p.length !== 4 || !d._b || (d.md || 0) !== md) continue;
      var x = (d.p[0] + d.p[2]) / 2, y = (d.p[1] + d.p[3]) / 2, l = Math.hypot(d.p[2] - d.p[0], d.p[3] - d.p[1]);
      if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) continue;
      if (chu.some(function (c) { var m = c.m || c.p; return Math.hypot(m[0] - x, m[1] - y) < c.h * 1.8 && l < Math.max(rongChu(c) * 2.5, c.h * 6); })) net.push(d);
    }
    return chu.concat(net);
  }
  return { tim: tim, nhanThua: nhanThua, rongChu: rongChu, canhTai: canhTai, moTa: moTa, vong: vong, kin: kin, khungChu: khungChu };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = CHON;
