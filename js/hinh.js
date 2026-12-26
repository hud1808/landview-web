// Ham hinh hoc cho cong cu ve: bat diem, vuong goc, giao hoi, song song. Khong dung giao dien.
var HINH = (function () {
  'use strict';
  function chan(x, y, s) { var dx = s[2] - s[0], dy = s[3] - s[1], l = dx * dx + dy * dy, t = l ? ((x - s[0]) * dx + (y - s[1]) * dy) / l : 0; return { t: t, x: s[0] + dx * t, y: s[1] + dy * t }; }
  function cachDoan(x, y, s) { var c = chan(x, y, s), t = Math.max(0, Math.min(1, c.t)); return Math.hypot(s[0] + (s[2] - s[0]) * t - x, s[1] + (s[3] - s[1]) * t - y); }
  function giao(a, b) {
    var ax = a[2] - a[0], ay = a[3] - a[1], bx = b[2] - b[0], by = b[3] - b[1], d = ax * by - ay * bx;
    if (Math.abs(d) < 1e-9 * (Math.hypot(ax, ay) * Math.hypot(bx, by) || 1)) return null;
    var t = ((b[0] - a[0]) * by - (b[1] - a[1]) * bx) / d, u = ((b[0] - a[0]) * ay - (b[1] - a[1]) * ax) / d;
    return { t: t, u: u, x: a[0] + ax * t, y: a[1] + ay * t };
  }
  function doanCua(p, dong) { var a = [], n = p.length; for (var i = 0; i + 3 < n; i += 2) a.push([p[i], p[i + 1], p[i + 2], p[i + 3]]); if (dong && n >= 6) a.push([p[n - 2], p[n - 1], p[0], p[1]]); return a; }
  // bat diem: o = {kieu: {dinh, giao, giua, vuong, canh}, diem: [[x, y]], tu: [x, y] diem truoc, ngan: canh ngan nhat duoc lay trung diem}
  // uu tien dinh, giao diem, trung diem, chan vuong goc, roi moi toi diem tren canh
  function bat(x, y, r, ds, o) {
    var k = o.kieu, best = null, bd;
    function xet(px, py, rr, ten) { var d = Math.hypot(px - x, py - y); if (d <= rr && (!best || d < bd)) { bd = d; best = { x: px, y: py, kieu: ten }; } }
    var g = ds.filter(function (s) { return cachDoan(x, y, s) <= r; });
    if (k.dinh) { (o.diem || []).forEach(function (q) { xet(q[0], q[1], r, 'dinh'); }); g.forEach(function (s) { xet(s[0], s[1], r, 'dinh'); xet(s[2], s[3], r, 'dinh'); }); if (best) return best; }
    if (g.length > 40) g = g.slice(0, 40);
    if (k.giao) { for (var i = 0; i < g.length; i++) for (var j = i + 1; j < g.length; j++) { var q = giao(g[i], g[j]); if (q && q.t > -1e-6 && q.t < 1.000001 && q.u > -1e-6 && q.u < 1.000001) xet(q.x, q.y, r, 'giao'); } if (best) return best; }
    if (k.giua) { g.forEach(function (s) { if (Math.hypot(s[2] - s[0], s[3] - s[1]) >= (o.ngan || 0)) xet((s[0] + s[2]) / 2, (s[1] + s[3]) / 2, r * 0.8, 'giua'); }); if (best) return best; }
    if (k.vuong && o.tu) { g.forEach(function (s) { var c = chan(o.tu[0], o.tu[1], s); if (c.t >= 0 && c.t <= 1 && Math.hypot(c.x - o.tu[0], c.y - o.tu[1]) > 1e-6) xet(c.x, c.y, r * 0.8, 'vuong'); }); if (best) return best; }
    if (k.canh) g.forEach(function (s) { var c = chan(x, y, s); if (c.t >= 0 && c.t <= 1) xet(c.x, c.y, r * 0.6, 'canh'); });
    return best;
  }
  // ep vuong goc: a -> b la canh truoc, q la diem cham; tra ve diem thang hoac vuong goc voi canh truoc
  function epVuong(a, b, q) {
    var dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (!l) return q;
    dx /= l; dy /= l; var u = (q[0] - b[0]) * dx + (q[1] - b[1]) * dy, v = (q[1] - b[1]) * dx - (q[0] - b[0]) * dy;
    return Math.abs(u) >= Math.abs(v) ? [b[0] + dx * u, b[1] + dy * u] : [b[0] - dy * v, b[1] + dx * v];
  }
  // chu nhat tu canh a-b va 1 diem cho be rong
  function chuNhat(a, b, q) {
    var dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (!l) return null;
    var nx = -dy / l, ny = dx / l, h = (q[0] - b[0]) * nx + (q[1] - b[1]) * ny; if (Math.abs(h) < 1e-6) return null;
    return [a[0], a[1], b[0], b[1], b[0] + nx * h, b[1] + ny * h, a[0] + nx * h, a[1] + ny * h];
  }
  // giao hoi 2 canh tu A, B: tra ve [diem ben trai A->B, diem ben phai] hoac null
  function giaoHoi(A, B, da, db) {
    var dx = B[0] - A[0], dy = B[1] - A[1], d = Math.hypot(dx, dy); if (!d || !(da > 0) || !(db > 0) || da + db < d || Math.abs(da - db) > d) return null;
    var u = (da * da - db * db + d * d) / (2 * d), h = Math.sqrt(Math.max(0, da * da - u * u)), ex = dx / d, ey = dy / d, mx = A[0] + ex * u, my = A[1] + ey * u;
    return [[mx - ey * h, my + ex * h], [mx + ey * h, my - ex * h]];
  }
  // duong song song cach d (duong: ben trai theo chieu ve), noi goc nhon bang cach keo dai canh
  function songSong(p, dong, d) {
    var s = doanCua(p, dong).filter(function (e) { return Math.hypot(e[2] - e[0], e[3] - e[1]) > 1e-9; }).map(function (e) { var l = Math.hypot(e[2] - e[0], e[3] - e[1]), nx = -(e[3] - e[1]) / l * d, ny = (e[2] - e[0]) / l * d; return [e[0] + nx, e[1] + ny, e[2] + nx, e[3] + ny]; });
    var n = s.length, r = []; if (!n) return r;
    if (!dong) r.push(s[0][0], s[0][1]);
    for (var i = dong ? 0 : 1; i < n; i++) { var a = s[(i + n - 1) % n], b = s[i], q = giao(a, b); if (q && Math.hypot(q.x - b[0], q.y - b[1]) < Math.abs(d) * 20) r.push(q.x, q.y); else { r.push(a[2], a[3]); if (Math.hypot(a[2] - b[0], a[3] - b[1]) > 1e-6) r.push(b[0], b[1]); } }
    if (!dong) r.push(s[n - 1][2], s[n - 1][3]);
    return r;
  }
  // diem q nam ben trai (1) hay ben phai (-1) cua canh gan nhat
  function ben(p, dong, x, y) { var m = null, md = Infinity; doanCua(p, dong).forEach(function (s) { var d = cachDoan(x, y, s); if (d < md) { md = d; m = s; } }); if (!m) return 1; return (m[2] - m[0]) * (y - m[1]) - (m[3] - m[1]) * (x - m[0]) >= 0 ? 1 : -1; }
  function trong(p, x, y) { var k = false; for (var i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > y) !== (p[j + 1] > y) && x < (p[j] - p[i]) * (y - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) k = !k; return k; }
  // khoang cach tu diem toi net ve cua hinh
  function cachHinh(d, x, y) {
    if (d.loai === 'tron') return Math.abs(Math.hypot(x - d.p[0], y - d.p[1]) - d.r);
    if (d.loai === 'chu') return Math.hypot(x - d.p[0], y - d.p[1]);
    var m = Infinity; doanCua(d.p, d.dong).forEach(function (s) { m = Math.min(m, cachDoan(x, y, s)); }); return m;
  }
  // "90", "90,5", "90 30 15", "90°30'15" -> do
  function docGoc(s) {
    s = String(s).trim(); var am = /^-/.test(s), a = s.replace(/^-/, '').replace(/,/g, '.').split(/[^0-9.]+/).filter(Boolean).map(Number);
    if (!a.length || a.some(isNaN) || a[1] >= 60 || a[2] >= 60) return NaN;
    var v = a[0] + (a[1] || 0) / 60 + (a[2] || 0) / 3600; return am ? -v : v;
  }
  // diem cach b mot doan L theo huong: re = goc re phai (do) so voi huong a -> b
  function reTu(a, b, L, re) { var g = Math.atan2(b[1] - a[1], b[0] - a[0]) - re * Math.PI / 180; return [b[0] + L * Math.cos(g), b[1] + L * Math.sin(g)]; }
  function phuongVi(b, L, pv) { var g = pv * Math.PI / 180; return [b[0] + L * Math.sin(g), b[1] + L * Math.cos(g)]; }
  var DUNG = 0.0012; // sai so nhan lai duong tron: toa do goi lam tron mm
  // chuoi dinh -> {x,y,r} hoac cung tron {x,y,r,a0,a1}, null neu khong phai
  function laTron(p, vong) {
    var n = p.length / 2;
    if (n < 9) return null;
    var kin = Math.abs(p[0] - p[2 * n - 2]) + Math.abs(p[1] - p[2 * n - 1]) < 1e-6;
    if (kin) { n--; vong = true; }
    if (vong && n < 12) return null;
    var i, cx, cy, r;
    if (vong) {
      cx = 0; cy = 0; for (i = 0; i < n; i++) { cx += p[2 * i]; cy += p[2 * i + 1]; } cx /= n; cy /= n;
      r = 0; for (i = 0; i < n; i++) r += Math.hypot(p[2 * i] - cx, p[2 * i + 1] - cy); r /= n;
    } else {
      var m = n >> 1, ax = p[0], ay = p[1], bx = p[2 * m] - ax, by = p[2 * m + 1] - ay, dx = p[2 * n - 2] - ax, dy = p[2 * n - 1] - ay, d = 2 * (bx * dy - by * dx);
      if (Math.abs(d) < 1e-9) return null;
      var b2 = bx * bx + by * by, d2 = dx * dx + dy * dy, ux = (dy * b2 - by * d2) / d, uy = (bx * d2 - dx * b2) / d;
      cx = ax + ux; cy = ay + uy; r = Math.hypot(ux, uy);
      var day = Math.hypot(dx, dy), vong0 = Math.hypot(p[2 * m] - (ax + dx / 2), p[2 * m + 1] - (ay + dy / 2));
      if (vong0 < 0.01 || r > 1e5 || r > day * 200) return null;
    }
    if (!(r > 0.012)) return null;
    var c0 = Infinity, c1 = 0, k = vong ? n : n - 1, dau = 0;
    for (i = 0; i < n; i++) if (Math.abs(Math.hypot(p[2 * i] - cx, p[2 * i + 1] - cy) - r) > DUNG) return null;
    for (i = 0; i < k; i++) {
      var j = (i + 1) % n, c = Math.hypot(p[2 * j] - p[2 * i], p[2 * j + 1] - p[2 * i + 1]); if (c < c0) c0 = c; if (c > c1) c1 = c;
      var q = (p[2 * i] - cx) * (p[2 * j + 1] - cy) - (p[2 * i + 1] - cy) * (p[2 * j] - cx), h = q > 0 ? 1 : -1;
      if (c > 0.003) { if (dau && h !== dau) return null; dau = h; }
    }
    if (c1 - c0 > 0.0035) return null;
    if (vong) return { x: cx, y: cy, r: r };
    var a0 = Math.atan2(p[1] - cy, p[0] - cx), a1 = Math.atan2(p[2 * n - 1] - cy, p[2 * n - 2] - cx);
    return dau >= 0 ? { x: cx, y: cy, r: r, a0: a0, a1: a1 } : { x: cx, y: cy, r: r, a0: a1, a1: a0 };
  }
  return { chan: chan, cachDoan: cachDoan, giao: giao, doanCua: doanCua, bat: bat, epVuong: epVuong, chuNhat: chuNhat, giaoHoi: giaoHoi, songSong: songSong, ben: ben, trong: trong, cachHinh: cachHinh, docGoc: docGoc, reTu: reTu, phuongVi: phuongVi, laTron: laTron };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = HINH;
