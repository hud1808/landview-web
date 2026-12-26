// Ghi ban ve ra DXF (R2004), DWG (R2000) va DGN (V7). Dau vao: doi tuong cua LandView (doiTuong + hinh ve them).
// Dinh dang DWG doi chieu theo tai lieu ODA va thu vien acad-ts (MIT, Albert Domenech, Jochen Kuhner).
var GHI = (function () {
  'use strict';
  // ---------------------------------------------------------- chuan hoa doi tuong
  var DUNG = 0.0012; // sai so nhan lai duong tron: toa do goi lam tron mm
  function r4(v) { return Math.round(v * 1e4) / 1e4; }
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
  function boTrung(p) { var n = p.length; return n >= 4 && Math.abs(p[0] - p[n - 2]) + Math.abs(p[1] - p[n - 1]) < 1e-6 ? p.slice(0, n - 2) : p; }
  // vung to -> cac tu giac [x1,y1,x2,y2,x3,y3,x4,y4] theo vong
  function tuGiac(R) {
    var out = [], i, j;
    if (R.length === 1) {
      var p = R[0], n = p.length / 2, dau = 0, loi = true, tong = 0;
      if (n < 3) return out;
      for (i = 0; i < n && loi; i++) {
        var a = 2 * i, b = 2 * ((i + 1) % n), c = 2 * ((i + 2) % n), ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], vx = p[c] - p[b], vy = p[c + 1] - p[b + 1], q = ux * vy - uy * vx;
        tong += Math.atan2(q, ux * vx + uy * vy);
        if (Math.abs(q) > 1e-9) { if (dau && (q > 0) !== (dau > 0)) loi = false; dau = q; }
      }
      if (loi && Math.abs(Math.abs(tong) - 2 * Math.PI) < 0.01) {
        for (i = 1; i + 1 < n; i += 2) { j = Math.min(i + 2, n - 1); out.push([p[0], p[1], p[2 * i], p[2 * i + 1], p[2 * i + 2], p[2 * i + 3], p[2 * j], p[2 * j + 1]]); }
        return out;
      }
    }
    // cat theo dai ngang giua cac tung do dinh (dung ca vung lom, vung co lo)
    var ys = [], E = [];
    R.forEach(function (r) { for (var k = 0, m = r.length; k < m; k += 2) { ys.push(r[k + 1]); var x2 = r[(k + 2) % m], y2 = r[(k + 3) % m]; if (r[k + 1] !== y2) E.push(r[k + 1] < y2 ? [r[k], r[k + 1], x2, y2] : [x2, y2, r[k], r[k + 1]]); } });
    ys.sort(function (x, y) { return x - y; });
    ys = ys.filter(function (y, k) { return !k || y - ys[k - 1] > 1e-6; });
    if (ys.length > 3000) return out;
    for (i = 0; i + 1 < ys.length; i++) {
      var y0 = ys[i], y1 = ys[i + 1], ym = (y0 + y1) / 2, X = [];
      E.forEach(function (e) { if (e[1] < ym && e[3] > ym) { var s = (e[2] - e[0]) / (e[3] - e[1]); X.push([e[0] + s * (ym - e[1]), e[0] + s * (y0 - e[1]), e[0] + s * (y1 - e[1])]); } });
      X.sort(function (x, y) { return x[0] - y[0]; });
      for (j = 0; j + 1 < X.length; j += 2) out.push([X[j][1], y0, X[j + 1][1], y0, X[j + 1][2], y1, X[j][2], y1]);
    }
    return out;
  }
  // mau gach -> cac doan thang da cat theo vung
  function gachRa(o, R) {
    var p = o.p, x0 = p[0], y0 = p[1], out = [];
    (o.ho || []).forEach(function (f) {
      var ca = Math.cos(f.a), sa = Math.sin(f.a), nx = -sa, ny = ca, dn = f.ox * nx + f.oy * ny, du = f.ox * ca + f.oy * sa;
      if (Math.abs(dn) < 1e-5) return;
      if (dn < 0) { dn = -dn; du = -du; }
      var t0 = Infinity, t1 = -Infinity;
      R.forEach(function (r) { for (var k = 0; k < r.length; k += 2) { var t = (r[k] - x0) * nx + (r[k + 1] - y0) * ny; if (t < t0) t0 = t; if (t > t1) t1 = t; } });
      var i0 = Math.ceil(t0 / dn), i1 = Math.floor(t1 / dn);
      if (i1 - i0 > 4000) return;
      var chuky = 0; (f.n || []).forEach(function (v) { chuky += Math.abs(v); });
      for (var i = i0; i <= i1 && out.length < 20000; i++) {
        var t = i * dn, U = [];
        R.forEach(function (r) {
          for (var k = 0, m = r.length; k < m; k += 2) {
            var ax = r[k] - x0, ay = r[k + 1] - y0, bx = r[(k + 2) % m] - x0, by = r[(k + 3) % m] - y0, ta = ax * nx + ay * ny - t, tb = bx * nx + by * ny - t;
            if ((ta > 0) === (tb > 0)) continue;
            var s = ta / (ta - tb); U.push((ax + (bx - ax) * s) * ca + (ay + (by - ay) * s) * sa);
          }
        });
        U.sort(function (a, b) { return a - b; });
        for (var q = 0; q + 1 < U.length; q += 2) {
          var u0 = U[q], u1 = U[q + 1];
          if (!(chuky > 0) || (u1 - u0) / chuky > 2000) { them(u0, u1); continue; }
          var u = i * du + Math.floor((u0 - i * du) / chuky) * chuky;
          while (u < u1 && out.length < 20000) for (var w = 0; w < f.n.length; w++) { var L = Math.abs(f.n[w]); if (f.n[w] >= 0) { var a = Math.max(u, u0), b = Math.min(u + (L || 0.01), u1); if (b > a) them(a, b); } u += L; }
        }
      }
      function them(a, b) { out.push([x0 + nx * t + ca * a, y0 + ny * t + sa * a, x0 + nx * t + ca * b, y0 + ny * t + sa * b]); }
    });
    return out;
  }
  // do rong chu Arial (phan nghin em) cho ma 32..126
  var RONG = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];
  function daiChu(s, o) {
    var t = 0; s = (s.normalize ? s.normalize('NFD') : s).replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
    for (var i = 0; i < s.length; i++) t += RONG[s.charCodeAt(i) - 32] || 556;
    var k = o.ff === 's' ? 0.9 / 0.662 : o.fn === 'n' ? 0.82 / 0.716 : 1 / 0.716;
    return t / 1000 * k * o.h * (o.bd ? 1.05 : 1);
  }
  // ds: [{ds, lop, goc}] cac nhom doi tuong; tu: nguon goc ban ve (dgn, dwg, dxf, trong)
  function chuan(nhom, tu) {
    var E = [], lop = [], ten = {}, K = [Infinity, Infinity, -Infinity, -Infinity], bo = 0;
    nhom.forEach(function (N) {
      var gx = N.goc[0], gy = N.goc[1], doi = [];
      function lopSo(l) {
        if (doi[l] !== undefined) return doi[l];
        var t = String(N.lop[l] === undefined ? '0' : N.lop[l]).replace(/[<>\/\\":;?*|=`,\u0000-\u001f]/g, '_').trim().slice(0, 120) || '0', k = t.toLowerCase();
        if (ten[k] === undefined) { ten[k] = lop.length; lop.push({ ten: t, mau: {}, n: 0 }); }
        return (doi[l] = ten[k]);
      }
      function T(p) { var a = new Array(p.length); for (var i = 0; i < p.length; i += 2) { a[i] = r4(gx + p[i]); a[i + 1] = r4(gy + p[i + 1]); } return a; }
      function khung(p) { for (var i = 0; i < p.length; i += 2) { if (p[i] < K[0]) K[0] = p[i]; if (p[i] > K[2]) K[2] = p[i]; if (p[i + 1] < K[1]) K[1] = p[i + 1]; if (p[i + 1] > K[3]) K[3] = p[i + 1]; } }
      N.ds.forEach(function (o) {
        var p = o.p, i;
        if (!p || !p.length || o.k === 'vp') return;
        for (i = 0; i < p.length; i++) if (!isFinite(p[i]) || p[i] === null) { bo++; return; }
        if (o.f === 3) return;
        var c = String(o.c || '#FFFFFF').toUpperCase(), l = lopSo(o.l); if (!/^#[0-9A-F]{6}$/.test(c)) c = '#FFFFFF';
        function ra(t, x) { x.t = t; x.l = l; x.c = c; if (o.w) x.w = o.w; if (o.ls) x.ls = o.ls; if (o.ww) x.ww = o.ww; lop[l].n++; lop[l].mau[c] = (lop[l].mau[c] || 0) + 1; E.push(x); }
        function duong(q, dong) {
          var tr = laTron(q, dong);
          if (tr) { ra(tr.a0 === undefined ? 'tron' : 'cung', tr); khung([tr.x - tr.r, tr.y - tr.r, tr.x + tr.r, tr.y + tr.r]); return; }
          if (dong || q.length > 6) { var q2 = boTrung(q); if (q2 !== q) { dong = true; q = q2; } }
          if (dong && q.length < 6) dong = false;
          if (q.length < 4) return;
          khung(q); if (q.length === 4 && !o.ww) ra('l', { p: q }); else ra('pl', { p: q, dong: dong });
        }
        if (o.k === 't') {
          var s = String(o.t || '').replace(/[\u0000-\u001f]/g, ' '); if (!s.trim() || !(o.h > 0)) return;
          var a = T(p), g = (o.a || 0) * Math.PI / 180, tn = daiChu(s, o), L, rg;
          if (tu === 'dwg' || tu === 'dxf') { rg = o.L ? o.L / (s.length * o.h * 0.6) : 1; L = tn * rg; }
          else { rg = o.L ? o.L / tn : 1; rg = Math.max(0.4, Math.min(2.5, rg)); if (Math.abs(rg - 1) < 0.03) rg = 1; L = tn * rg; }
          if (!(rg > 0)) rg = 1;
          var fx = o.al === 'r' ? 1 : o.al === 'c' ? 0.5 : 0, fy = o.vb === 't' ? 1 : o.vb === 'm' ? 0.5 : 0, cs = Math.cos(g), sn = Math.sin(g);
          khung(a);
          ra('chu', { p: a, s: s, h: o.h, g: g, L: L, rg: Math.round(rg * 1e4) / 1e4, fx: fx, fy: fy, q: [r4(a[0] - cs * fx * L + sn * fy * o.h), r4(a[1] - sn * fx * L - cs * fy * o.h)], bd: o.bd ? 1 : 0, it: o.it ? 1 : 0, ff: o.ff === 's' ? 's' : o.fn === 'n' ? 'n' : 'a' });
          return;
        }
        if (o.k === 'p') { var pp = T(p); khung(pp); ra('p', { p: pp, z: o.z || 0 }); return; }
        if (o.k === 'c') { var tt = T(p); khung([tt[0] - o.r, tt[1] - o.r, tt[0] + o.r, tt[1] + o.r]); ra('tron', { x: tt[0], y: tt[1], r: o.r }); return; }
        if (o.k === 'l' && o.r && o.r.length === 1 && o.r[0] === 0) { var d = T(p); for (i = 0; i + 3 < d.length; i += 4) duong(d.slice(i, i + 4), false); return; }
        var P = T(p), st = o.r && o.r.length ? o.r : [o.k === 'h' ? 2 : 0], R = st.map(function (a0, k) { return P.slice(a0, k + 1 < st.length ? st[k + 1] : P.length); });
        if (o.k === 'h') {
          R = R.map(boTrung).filter(function (r) { return r.length >= 6; });
          var G2 = gachRa({ p: P, ho: o.ho }, R);
          G2.forEach(function (q) { q = q.map(r4); khung(q); ra('l', { p: q }); }); return;
        }
        if (o.f === 1) { R = R.map(boTrung).filter(function (r) { return r.length >= 6; }); if (!R.length) return; R.forEach(khung); ra('to', { R: R }); return; }
        R.forEach(function (r) { if (r.length >= 4) duong(r, o.k === 'v'); });
      });
    });
    lop = lop.map(function (x) { var c = '#FFFFFF', n = -1; Object.keys(x.mau).forEach(function (k) { if (x.mau[k] > n) { n = x.mau[k]; c = k; } }); return { ten: x.ten, c: c, n: x.n }; });
    if (!isFinite(K[0])) K = [0, 0, 100, 100];
    return { E: E, lop: lop, khung: K, bo: bo };
  }

  // ---------------------------------------------------------- mau, net, kieu chu dung chung cho DXF va DWG
  var nhoAci = {};
  function aci(c) {
    if (nhoAci[c]) return nhoAci[c];
    if (c === '#FFFFFF' || c === '#000000') return (nhoAci[c] = 7);
    var A = (typeof DWGC !== 'undefined' ? DWGC : self.DWGC).ACI, v = parseInt(c.slice(1), 16), r = v >> 16, g = v >> 8 & 255, b = v & 255, best = 7, bd = Infinity;
    for (var i = 1; i < 256; i++) {
      var w = parseInt(A[i].slice(1), 16), dr = (w >> 16) - r, dg = (w >> 8 & 255) - g, db = (w & 255) - b, d = dr * dr * 3 + dg * dg * 4 + db * db * 2;
      if (d < bd) { bd = d; best = i; if (!d) break; }
    }
    return (nhoAci[c] = best);
  }
  function dungAci(c, i) { return c === '#FFFFFF' || c === '#000000' || (typeof DWGC !== 'undefined' ? DWGC : self.DWGC).ACI[i] === c; }
  var LW = [0, 5, 9, 13, 15, 18, 20, 25, 30, 35, 40, 50, 53, 60, 70, 80, 90, 100, 106, 120, 140, 158, 200, 211];
  function netDay(w) { if (!w) return -1; var b = 0; for (var i = 1; i < LW.length; i++) if (Math.abs(LW[i] - w * 14) < Math.abs(LW[b] - w * 14)) b = i; return b; }
  // ls cua LandView: 1 cham, 2 gach, 4 gach cham, 6 gach hai cham (don vi met)
  var LT = { 1: ['LV_CHAM', '. . . .', [0, -0.5]], 2: ['LV_GACH', '__ __ __', [1, -0.5]], 4: ['LV_GACHCHAM', '__ . __ .', [1, -0.4, 0, -0.4]], 6: ['LV_GACH2CHAM', '__ . . __', [1, -0.3, 0, -0.3, 0, -0.3]] };
  function kieu(e) {
    var d = e.bd, i = e.it;
    if (e.ff === 's') return ['LV_TIMES' + (d ? '_BOLD' : '') + (i ? '_ITALIC' : ''), 'times' + (d && i ? 'bi' : d ? 'bd' : i ? 'i' : '') + '.ttf'];
    if (e.ff === 'n') return ['LV_ARIALN' + (d ? '_BOLD' : '') + (i ? '_ITALIC' : ''), 'arialn' + (d ? 'b' : '') + (i ? 'i' : '') + '.ttf'];
    return ['LV_ARIAL' + (d ? '_BOLD' : '') + (i ? '_ITALIC' : ''), 'arial' + (d && i ? 'bi' : d ? 'bd' : i ? 'i' : '') + '.ttf'];
  }
  function maChu(s) { return String(s).replace(/%%/g, '% %').replace(/[^\x20-\x7e]/g, function (c) { return '\\U+' + ('000' + c.charCodeAt(0).toString(16).toUpperCase()).slice(-4); }); }
  function dsDung(m) {
    var lt = [], st = [], kt = {}, coLt = {};
    m.E.forEach(function (e) { if (e.ls && LT[e.ls] && !coLt[e.ls]) { coLt[e.ls] = 1; lt.push(e.ls); } if (e.t === 'chu') { var k = kieu(e); if (!kt[k[0]]) { kt[k[0]] = 1; st.push(k); } } });
    return { lt: lt, st: st };
  }

  // ---------------------------------------------------------- DXF R2004
  // vung to: tam giac, tu giac loi -> SOLID; con lai -> mot HATCH dac
  function laSolid(R) { if (R.length !== 1 || R[0].length > 8) return null; var q = tuGiac(R); return q.length === 1 ? q[0] : null; }
  function dxf(m) {
    var mau = typeof DXF_MAU !== 'undefined' ? DXF_MAU : self.DXF_MAU, D = dsDung(m), so = 0x40, o = [], khoi = '17', tam = {};
    function H() { return (so++).toString(16).toUpperCase(); }
    function w() { for (var i = 0; i < arguments.length; i++) o.push(arguments[i]); }
    function f(v) { return String(Math.round(v * 1e6) / 1e6); }
    function lay() { var s = o.join('\n'); o = []; return s; }
    D.lt.forEach(function (k) {
      var L = LT[k], t = 0; L[2].forEach(function (v) { t += Math.abs(v); });
      w(0, 'LTYPE', 5, H(), 330, 2, 100, 'AcDbSymbolTableRecord', 100, 'AcDbLinetypeTableRecord', 2, L[0], 70, 0, 3, L[1], 72, 65, 73, L[2].length, 40, f(t));
      L[2].forEach(function (v) { w(49, f(v), 74, 0); });
    });
    tam.LTYPE = lay();
    m.lop.forEach(function (l) {
      if (l.ten === '0' || /^defpoints$/i.test(l.ten)) return;
      var i = aci(l.c); w(0, 'LAYER', 5, H(), 330, 1, 100, 'AcDbSymbolTableRecord', 100, 'AcDbLayerTableRecord', 2, maChu(l.ten), 70, 0, 62, i); if (!dungAci(l.c, i)) w(420, parseInt(l.c.slice(1), 16)); w(6, 'Continuous', 370, -3, 390, 13);
    });
    tam.LAYER = lay();
    D.st.forEach(function (k) { w(0, 'STYLE', 5, H(), 330, 5, 100, 'AcDbSymbolTableRecord', 100, 'AcDbTextStyleTableRecord', 2, k[0], 70, 0, 40, 0, 41, 1, 50, 0, 71, 0, 42, 1, 3, k[1], 4, ''); });
    tam.STYLE = lay();
    function dau(loai, e) {
      var l = m.lop[e.l], i = aci(e.c), rieng = e.c !== l.c || l.ten === '0' || /^defpoints$/i.test(l.ten);
      w(0, loai, 5, H(), 330, khoi, 100, 'AcDbEntity', 8, maChu(l.ten)); if (e.ls && LT[e.ls]) w(6, LT[e.ls][0]);
      if (rieng) { w(62, i); if (!dungAci(e.c, i)) w(420, parseInt(e.c.slice(1), 16)); }
      var n = netDay(e.w); if (n >= 0) w(370, LW[n]);
    }
    m.E.forEach(function (e) {
      var p = e.p, i;
      if (e.t === 'l') { dau('LINE', e); w(100, 'AcDbLine', 10, f(p[0]), 20, f(p[1]), 30, 0, 11, f(p[2]), 21, f(p[3]), 31, 0); }
      else if (e.t === 'pl') { dau('LWPOLYLINE', e); w(100, 'AcDbPolyline', 90, p.length / 2, 70, e.dong ? 1 : 0, 43, f(e.ww || 0)); for (i = 0; i < p.length; i += 2) w(10, f(p[i]), 20, f(p[i + 1])); }
      else if (e.t === 'tron') { dau('CIRCLE', e); w(100, 'AcDbCircle', 10, f(e.x), 20, f(e.y), 30, 0, 40, f(e.r)); }
      else if (e.t === 'cung') { dau('ARC', e); w(100, 'AcDbCircle', 10, f(e.x), 20, f(e.y), 30, 0, 40, f(e.r), 100, 'AcDbArc', 50, f(do360(e.a0)), 51, f(do360(e.a1))); }
      else if (e.t === 'p') { dau('POINT', e); w(100, 'AcDbPoint', 10, f(p[0]), 20, f(p[1]), 30, f(e.z)); }
      else if (e.t === 'to') {
        var q = laSolid(e.R);
        if (!q) {
          dau('HATCH', e); w(100, 'AcDbHatch', 10, 0, 20, 0, 30, 0, 210, 0, 220, 0, 230, 1, 2, 'SOLID', 70, 1, 71, 0, 91, e.R.length);
          e.R.forEach(function (r, j) { w(92, j ? 2 : 3, 72, 0, 73, 1, 93, r.length / 2); for (i = 0; i < r.length; i += 2) w(10, f(r[i]), 20, f(r[i + 1])); w(97, 0); });
          w(75, 0, 76, 1, 98, 1, 10, 0, 20, 0); return;
        }
        dau('SOLID', e); w(100, 'AcDbTrace', 10, f(q[0]), 20, f(q[1]), 30, 0, 11, f(q[2]), 21, f(q[3]), 31, 0, 12, f(q[6]), 22, f(q[7]), 32, 0, 13, f(q[4]), 23, f(q[5]), 33, 0);
      }
      else if (e.t === 'chu') {
        var giua = e.fx || e.fy;
        dau('TEXT', e); w(100, 'AcDbText', 10, f(giua ? e.q[0] : p[0]), 20, f(giua ? e.q[1] : p[1]), 30, 0, 40, f(e.h), 1, maChu(e.s)); if (e.g) w(50, f(do360(e.g))); if (e.rg !== 1) w(41, f(e.rg)); w(7, kieu(e)[0]);
        if (giua) w(72, e.fx === 1 ? 2 : e.fx ? 1 : 0, 11, f(p[0]), 21, f(p[1]), 31, 0);
        w(100, 'AcDbText'); if (giua) w(73, e.fy === 1 ? 3 : e.fy ? 2 : 0);
      }
    });
    tam.ENT = lay();
    var k = m.khung; tam.X0 = f(k[0]); tam.Y0 = f(k[1]); tam.X1 = f(k[2]); tam.Y1 = f(k[3]); tam.CX = f((k[0] + k[2]) / 2); tam.CY = f((k[1] + k[3]) / 2); tam.VH = f(Math.max(k[3] - k[1], (k[2] - k[0]) / 1.34, 1) * 1.05); tam.SEED = H();
    var s = mau.replace(/@([A-Z0-9]+)@(\n?)/g, function (x, t, n) { return tam[t] === '' ? '' : tam[t] + n; });
    if (m.ktt) s = '999\nLV_KTT=' + m.ktt + '\n' + s;
    return new TextEncoder().encode(s.replace(/\n/g, '\r\n') + (/\n$/.test(s) ? '' : '\r\n'));
  }
  function do360(g) { var d = g * 180 / Math.PI % 360; return d < 0 ? d + 360 : d; }

  // ---------------------------------------------------------- DWG R2000 (AC1015)
  var BANG = (function () { var t = new Uint16Array(256); for (var i = 0; i < 256; i++) { var c = i; for (var k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xA001 : c >>> 1; t[i] = c; } return t; })();
  function crc16(u, a, b, s) { for (var i = a; i < b; i++) s = (s >>> 8) ^ BANG[(s ^ u[i]) & 255]; return s; }
  var F8 = new Float64Array(1), B8 = new Uint8Array(F8.buffer), G8 = new Float64Array(1), C8 = new Uint8Array(G8.buffer);
  function Bit(n) { this.u = new Uint8Array(n || 256); this.n = 0; }
  Bit.prototype = {
    co: function (k) { if ((this.n + k) >> 3 >= this.u.length - 1) { var v = new Uint8Array(Math.max(this.u.length * 2, ((this.n + k) >> 3) + 64)); v.set(this.u); this.u = v; } },
    lai: function () { this.u.fill(0, 0, (this.n >> 3) + 1); this.n = 0; },
    B: function (v) { this.co(1); if (v) this.u[this.n >> 3] |= 128 >> (this.n & 7); this.n++; },
    BB: function (v) { this.B(v & 2); this.B(v & 1); },
    RC: function (v) { this.co(8); v &= 255; var i = this.n >> 3, s = this.n & 7; this.u[i] |= v >> s; if (s) this.u[i + 1] |= v << (8 - s); this.n += 8; },
    RS: function (v) { this.RC(v); this.RC(v >> 8); },
    RL: function (v) { this.RC(v); this.RC(v >> 8); this.RC(v >> 16); this.RC(v >> 24); },
    RD: function (v) { F8[0] = v; for (var i = 0; i < 8; i++) this.RC(B8[i]); },
    BS: function (v) { v &= 65535; if (v === 0) this.BB(2); else if (v === 256) this.BB(3); else if (v < 256) { this.BB(1); this.RC(v); } else { this.BB(0); this.RS(v); } },
    BL: function (v) { if (v === 0) this.BB(2); else if (v > 0 && v < 256) { this.BB(1); this.RC(v); } else { this.BB(0); this.RL(v); } },
    BD: function (v) { if (v === 0) this.BB(2); else if (v === 1) this.BB(1); else { this.BB(0); this.RD(v); } },
    BD3: function (a, b, c) { this.BD(a); this.BD(b); this.BD(c || 0); },
    RD2: function (a, b) { this.RD(a); this.RD(b); },
    DD: function (v, md) {
      if (v === md) { this.BB(0); return; }
      F8[0] = v; G8[0] = md; var i;
      if (B8[7] === C8[7] && B8[6] === C8[6]) {
        if (B8[5] === C8[5] && B8[4] === C8[4]) { this.BB(1); for (i = 0; i < 4; i++) this.RC(B8[i]); return; }
        this.BB(2); this.RC(B8[4]); this.RC(B8[5]); for (i = 0; i < 4; i++) this.RC(B8[i]); return;
      }
      this.BB(3); for (i = 0; i < 8; i++) this.RC(B8[i]);
    },
    BT: function () { this.B(1); }, BE: function () { this.B(1); },
    TV: function (s) { s = maTho(s); this.BS(s.length); for (var i = 0; i < s.length; i++) this.RC(s.charCodeAt(i)); },
    H: function (ma, h) { var b = []; while (h) { b.unshift(h & 255); h = Math.floor(h / 256); } this.RC(ma << 4 | b.length); for (var i = 0; i < b.length; i++) this.RC(b[i]); },
    noi: function (x) { this.co(x.n + 8); var k = x.n >> 3, i; for (i = 0; i < k; i++) this.RC(x.u[i]); for (i = k << 3; i < x.n; i++) this.B(x.u[i >> 3] >> (7 - (i & 7)) & 1); },
    bytes: function () { return this.u.subarray(0, (this.n + 7) >> 3); }
  };
  function maTho(s) { return String(s).replace(/[^\x01-\x7e]/g, function (c) { return '\\U+' + ('000' + c.charCodeAt(0).toString(16).toUpperCase()).slice(-4); }); }
  function moc(a) { return Uint8Array.from(a); }
  var MOC = {
    anh: [moc([0x1F, 0x25, 0x6D, 0x07, 0xD4, 0x36, 0x28, 0x28, 0x9D, 0x57, 0xCA, 0x3F, 0x9D, 0x44, 0x10, 0x2B]), moc([0xE0, 0xDA, 0x92, 0xF8, 0x2B, 0xC9, 0xD7, 0xD7, 0x62, 0xA8, 0x35, 0xC0, 0x62, 0xBB, 0xEF, 0xD4])],
    dau: [moc([0xCF, 0x7B, 0x1F, 0x23, 0xFD, 0xDE, 0x38, 0xA9, 0x5F, 0x7C, 0x68, 0xB8, 0x4E, 0x6D, 0x33, 0x5F]), moc([0x30, 0x84, 0xE0, 0xDC, 0x02, 0x21, 0xC7, 0x56, 0xA0, 0x83, 0x97, 0x47, 0xB1, 0x92, 0xCC, 0xA0])],
    lop: [moc([0x8D, 0xA1, 0xC4, 0xB8, 0xC4, 0xA9, 0xF8, 0xC5, 0xC0, 0xDC, 0xF4, 0x5F, 0xE7, 0xCF, 0xB6, 0x8A]), moc([0x72, 0x5E, 0x3B, 0x47, 0x3B, 0x56, 0x07, 0x3A, 0x3F, 0x23, 0x0B, 0xA0, 0x18, 0x30, 0x49, 0x75])],
    tep: moc([0x95, 0xA0, 0x4E, 0x28, 0x99, 0x82, 0x1A, 0xE5, 0x5E, 0x41, 0xE0, 0x5F, 0x9D, 0x3A, 0x4D, 0x00])
  };
  function noiBytes(ds) { var n = 0, k = 0; ds.forEach(function (x) { n += x.length; }); var u = new Uint8Array(n); ds.forEach(function (x) { u.set(x, k); k += x.length; }); return u; }
  // phan co moc dau, do dai, CRC, moc cuoi
  function phanMoc(M, d) {
    var u = new Uint8Array(4 + d.length + 2); u[0] = d.length; u[1] = d.length >> 8; u[2] = d.length >> 16; u[3] = d.length >> 24; u.set(d, 4);
    var c = crc16(u, 0, 4 + d.length, 0xC0C1); u[4 + d.length] = c; u[5 + d.length] = c >> 8;
    return noiBytes([M[0], u, M[1]]);
  }
  function ngayJ(d) { var t = d.getTime(), j = Math.floor(t / 864e5 + 2440587.5); return [j, Math.round(t - (j - 2440587.5) * 864e5)]; }

  function dwg(m) {
    var D = dsDung(m), k = m.khung, so = 0x40, OBJ = [], vt = 0, MAP = [], a = new Bit(4096), h = new Bit(512), cao = Math.max(k[3] - k[1], (k[2] - k[0]) / 1.34, 1) * 1.05, nay = ngayJ(new Date());
    // handle co dinh theo thoi quen cua AutoCAD
    var C = { khoi: 1, lop: 2, chu: 3, net: 5, view: 6, ucs: 7, vport: 8, app: 9, dim: 0xA, vpent: 0xB, goc: 0xC, nhom: 0xD, LOP0: 0x10, STD: 0x11, ACAD: 0x12, BYBLOCK: 0x14, BYLAYER: 0x15, CONT: 0x16, tdMl: 0x17, ML: 0x18, tdLayout: 0x1A, giay: 0x1B, giayB: 0x1C, giayE: 0x1D, giayL: 0x1E, mo: 0x1F, moB: 0x20, moE: 0x21, moL: 0x22, DIMSTD: 0x27, VP: 0x29 };
    var hLop = m.lop.map(function (l) { return l.ten === '0' ? C.LOP0 : so++; }), hLt = {}, hSt = {};
    D.lt.forEach(function (x) { hLt[x] = so++; }); D.st.forEach(function (x) { hSt[x[0]] = so++; });
    // dem truoc doi tuong ve de biet handle dau, cuoi
    var ve = []; m.E.forEach(function (e) { if (e.t === 'to') { var q = laSolid(e.R); ve.push(q ? { t: 'sl', l: e.l, c: e.c, q: q } : e); } else ve.push(e); });
    var h0 = so, hN = so + ve.length; so = hN;
    var hieu = 0, tu = 0, viTriCo = 0;
    function mo(loai, hd) { a.lai(); h.lai(); hieu = hd; a.BS(loai); viTriCo = a.n; a.RL(0); a.H(0, hd); a.BS(0); }
    function xong() {
      var n = a.n; // so bit phan du lieu, ghi lai vao cho da chua san
      var g = a.n; a.n = viTriCo; for (var i = 0; i < 4; i++) a.RC(n >> (8 * i)); a.n = g;
      a.noi(h); var d = a.bytes(), L = d.length, cs = L >= 0x8000 ? 4 : 2, u = new Uint8Array(cs + L + 2);
      if (cs === 4) { u[0] = L; u[1] = (L >> 8 & 127) | 128; u[2] = L >> 15; u[3] = L >> 23; } else { u[0] = L; u[1] = L >> 8; }
      u.set(d, cs); var c = crc16(u, 0, cs + L, 0xC0C1); u[cs + L] = c; u[cs + L + 1] = c >> 8;
      MAP.push([hieu, vt]); OBJ.push(u); vt += u.length;
    }
    // doi tuong khong ve: chu, so phan ung, tu dien mo rong
    function dt(loai, hd, chu) { mo(loai, hd); h.H(4, chu); a.BL(0); h.H(3, 0); }
    function bangDk(loai, hd, ds, sau) { dt(loai, hd, 0); a.BL(ds.length); if (loai === 68) a.RC(0); ds.forEach(function (x) { h.H(2, x); }); if (sau) sau.forEach(function (x) { h.H(3, x); }); xong(); }
    function muc(loai, hd, chu, ten) { dt(loai, hd, chu); a.TV(ten); a.B(0); a.BS(0); a.B(0); }
    // ---- bang
    var lop = [], tenLop = {}; if (hLop.indexOf(C.LOP0) < 0) lop.push([C.LOP0, '0', 7]);
    m.lop.forEach(function (l, i) { lop.push([hLop[i], l.ten, aci(l.c)]); });
    bangDk(48, C.khoi, [], [C.mo, C.giay]);
    bangDk(50, C.lop, lop.map(function (l) { return l[0]; }));
    lop.forEach(function (l) { muc(51, l[0], C.lop, l[1]); a.BS(31 << 5 | 16); a.BS(l[2]); h.H(5, 0); h.H(5, 0); h.H(5, C.CONT); xong(); });
    var st = [[C.STD, 'Standard', 'arial.ttf']].concat(D.st.map(function (x) { return [hSt[x[0]], x[0], x[1]]; }));
    bangDk(52, C.chu, st.map(function (x) { return x[0]; }));
    st.forEach(function (x) { muc(53, x[0], C.chu, x[1]); a.B(0); a.B(0); a.BD(0); a.BD(1); a.BD(0); a.RC(0); a.BD(1); a.TV(x[2]); a.TV(''); h.H(5, 0); xong(); });
    var lt = [[C.CONT, 'Continuous', 'Solid line', []]].concat(D.lt.map(function (x) { return [hLt[x], LT[x][0], LT[x][1], LT[x][2]]; }));
    bangDk(56, C.net, lt.map(function (x) { return x[0]; }), [C.BYBLOCK, C.BYLAYER]);
    [[C.BYBLOCK, 'ByBlock', '', []], [C.BYLAYER, 'ByLayer', '', []]].concat(lt).forEach(function (x) {
      var t = 0; x[3].forEach(function (v) { t += Math.abs(v); });
      muc(57, x[0], C.net, x[1]); a.TV(x[2]); a.BD(t); a.RC(65); a.RC(x[3].length);
      x[3].forEach(function (v) { a.BD(v); a.BS(0); a.RD(0); a.RD(0); a.BD(1); a.BD(0); a.BS(0); });
      for (var i = 0; i < 256; i++) a.RC(0);
      h.H(5, 0); x[3].forEach(function () { h.H(5, 0); }); xong();
    });
    bangDk(60, C.view, []); bangDk(62, C.ucs, []);
    bangDk(64, C.vport, [C.VP]);
    muc(65, C.VP, C.vport, '*Active');
    a.BD(cao); a.BD(cao * 1.34); a.RD2((k[0] + k[2]) / 2, (k[1] + k[3]) / 2); a.BD3(0, 0, 0); a.BD3(0, 0, 1); a.BD(0); a.BD(50); a.BD(0); a.BD(0);
    a.B(0); a.B(0); a.B(0); a.B(0); a.RC(0); a.RD2(0, 0); a.RD2(1, 1); a.B(0); a.BS(1000); a.B(1); a.B(1); a.B(1); a.B(0); a.RD2(10, 10); a.B(0); a.B(0); a.BS(0); a.BD(0); a.RD2(0, 0); a.RD2(10, 10);
    a.B(0); a.B(1); a.BD3(0, 0, 0); a.BD3(1, 0, 0); a.BD3(0, 1, 0); a.BD(0); a.BS(0); h.H(5, 0); h.H(5, 0); h.H(5, 0); xong();
    bangDk(66, C.app, [C.ACAD]); muc(67, C.ACAD, C.app, 'ACAD'); a.RC(0); h.H(5, 0); xong();
    bangDk(68, C.dim, [C.DIMSTD]);
    muc(69, C.DIMSTD, C.dim, 'Standard');
    a.TV(''); a.TV(''); kichThuoc(a, 1);
    [0.18, 0.09, 0, 25.4, 1, 0, 1, 0.09, 0].forEach(function (v) { a.BD(v); });
    a.B(0); a.BS(2); a.B(0); a.B(0); a.B(0); a.B(0); a.BS(0); a.BS(0); a.BS(0); kichThuocSo(a); a.BS(65534); a.BS(65534);
    a.B(0); h.H(5, 0); h.H(5, C.STD); h.H(5, 0); h.H(5, 0); h.H(5, 0); h.H(5, 0); xong();
    bangDk(70, C.vpent, []);
    // ---- khoi model va giay
    function khoi(hd, ten, b, e, layout, dau, cuoi) {
      dt(49, hd, C.khoi); a.TV(ten); a.B(0); a.BS(0); a.B(0); a.B(0); a.B(0); a.B(0); a.B(0); a.B(0); a.BD3(0, 0, 0); a.TV(''); a.RC(0); a.TV(''); a.BL(0);
      h.H(5, 0); h.H(3, b); h.H(4, dau); h.H(4, cuoi); h.H(3, e); h.H(5, layout); xong();
    }
    khoi(C.mo, '*Model_Space', C.moB, C.moE, C.moL, ve.length ? h0 : 0, ve.length ? hN - 1 : 0);
    khoi(C.giay, '*Paper_Space', C.giayB, C.giayE, C.giayL, 0, 0);
    // dau doi tuong ve: kieu khoi (1 giay, 2 model), lien ke truoc sau
    function thucThe(loai, hd, che, lk, tr, sa, ci, hl, ls, lw) {
      mo(loai, hd); a.B(0); a.BB(che); a.BL(0); h.H(3, 0); a.B(lk); if (!lk) { h.H(4, tr); h.H(4, sa); }
      a.BS(ci); a.BD(1); h.H(5, hl); if (ls) { a.BB(3); h.H(5, ls); } else a.BB(0); a.BB(0); a.BS(0); a.RC(lw < 0 ? 29 : lw);
    }
    function khoiDau(b, e, che, ten) { thucThe(4, b, che, 0, 0, 0, 256, C.LOP0, 0, -1); a.TV(ten); xong(); thucThe(5, e, che, 0, 0, 0, 256, C.LOP0, 0, -1); xong(); }
    khoiDau(C.moB, C.moE, 2, '*Model_Space');
    ve.forEach(function (e, i) {
      var hd = h0 + i, dau = i === 0, cuoi = i === ve.length - 1, l = m.lop[e.l], p = e.p, j;
      function T(loai) { thucThe(loai, hd, 2, !dau && !cuoi ? 1 : 0, dau ? 0 : hd - 1, cuoi ? 0 : hd + 1, e.c === l.c ? 256 : aci(e.c), hLop[e.l], e.ls && hLt[e.ls] || 0, netDay(e.w)); }
      if (e.t === 'l') { T(19); a.B(1); a.RD(p[0]); a.DD(p[2], p[0]); a.RD(p[1]); a.DD(p[3], p[1]); a.BT(); a.BE(); }
      else if (e.t === 'pl') {
        T(77); a.BS((e.dong ? 0x200 : 0) | (e.ww ? 4 : 0)); if (e.ww) a.BD(e.ww); a.BL(p.length / 2); a.RD2(p[0], p[1]);
        for (j = 2; j < p.length; j += 2) { a.DD(p[j], p[j - 2]); a.DD(p[j + 1], p[j - 1]); }
      } else if (e.t === 'tron' || e.t === 'cung') { T(e.t === 'tron' ? 18 : 17); a.BD3(r6(e.x), r6(e.y), 0); a.BD(r6(e.r)); a.BT(); a.BE(); if (e.t === 'cung') { a.BD(duong(e.a0)); a.BD(duong(e.a1)); } }
      else if (e.t === 'p') { T(27); a.BD3(p[0], p[1], e.z); a.BT(); a.BE(); a.BD(0); }
      else if (e.t === 'sl') { var q = e.q; T(31); a.BT(); a.BD(0); a.RD2(q[0], q[1]); a.RD2(q[2], q[3]); a.RD2(q[6], q[7]); a.RD2(q[4], q[5]); a.BE(); }
      else if (e.t === 'to') {
        T(78); a.BD(0); a.BD3(0, 0, 1); a.TV('SOLID'); a.B(1); a.B(0); a.BL(e.R.length);
        e.R.forEach(function (r, j) { a.BL(j ? 2 : 3); a.B(0); a.B(1); a.BL(r.length / 2); for (var z = 0; z < r.length; z++) a.RD(r[z]); a.BL(0); });
        a.BS(0); a.BS(1); a.BL(1); a.RD2(0, 0);
      } else {
        var giua = e.fx || e.fy, x = giua ? e.q[0] : p[0], y = giua ? e.q[1] : p[1], g = duong(e.g), ha = e.fx === 1 ? 2 : e.fx ? 1 : 0, va = e.fy === 1 ? 3 : e.fy ? 2 : 0;
        T(1); a.RC(1 | (giua ? 0 : 2) | 4 | (g ? 0 : 8) | (e.rg === 1 ? 16 : 0) | 32 | (ha ? 0 : 64) | (va ? 0 : 128));
        a.RD2(x, y); if (giua) { a.DD(p[0], x); a.DD(p[1], y); } a.BE(); a.BT(); if (g) a.RD(g); a.RD(e.h); if (e.rg !== 1) a.RD(e.rg); a.TV(e.s.replace(/%%/g, '% %')); if (ha) a.BS(ha); if (va) a.BS(va);
        h.H(5, hSt[kieu(e)[0]]);
      }
      xong();
    });
    khoiDau(C.giayB, C.giayE, 1, '*Paper_Space');
    // ---- tu dien, layout
    function tuDien(hd, chu, ds) { dt(42, hd, chu); a.BL(ds.length); a.BS(1); a.RC(0); ds.forEach(function (x) { a.TV(x[0]); h.H(2, x[1]); }); xong(); }
    tuDien(C.goc, 0, [['ACAD_GROUP', C.nhom], ['ACAD_LAYOUT', C.tdLayout], ['ACAD_MLINESTYLE', C.tdMl]]);
    tuDien(C.nhom, C.goc, []);
    tuDien(C.tdMl, C.goc, [['STANDARD', C.ML]]);
    dt(73, C.ML, C.tdMl); a.TV('STANDARD'); a.TV(''); a.BS(0); a.BS(256); a.BD(Math.PI / 2); a.BD(Math.PI / 2); a.RC(2); a.BD(0.5); a.BS(256); a.BS(32767); a.BD(-0.5); a.BS(256); a.BS(32767); xong();
    tuDien(C.tdLayout, C.goc, [['Layout1', C.giayL], ['Model', C.moL]]);
    function layout(hd, ten, thuTu, khoiH, co, vp) {
      dt(500, hd, C.tdLayout);
      a.TV(''); a.TV('none_device'); a.BS(co); a.BD(7.5); a.BD(20); a.BD(7.5); a.BD(20); a.BD(210); a.BD(297); a.TV('ISO_A4_(210.00_x_297.00_MM)'); a.BD(0); a.BD(0); a.BS(1); a.BS(0); a.BS(ten === 'Model' ? 0 : 5);
      a.BD(0); a.BD(0); a.BD(0); a.BD(0); a.TV(''); a.BD(1); a.BD(1); a.TV(''); a.BS(ten === 'Model' ? 0 : 16); a.BD(1); a.BD(0); a.BD(0);
      a.TV(ten); a.BL(thuTu); a.BS(1); a.BD3(0, 0, 0); a.RD2(0, 0); a.RD2(420, 297); a.BD3(0, 0, 0); a.BD3(1, 0, 0); a.BD3(0, 1, 0); a.BD(0); a.BS(0);
      if (ten === 'Model') { a.BD3(k[0], k[1], 0); a.BD3(k[2], k[3], 0); } else { a.BD3(0, 0, 0); a.BD3(0, 0, 0); }
      h.H(4, khoiH); h.H(4, vp); h.H(5, 0); h.H(5, 0); xong();
    }
    layout(C.moL, 'Model', 0, C.mo, 1712, C.VP);
    layout(C.giayL, 'Layout1', 1, C.giay, 688, 0);
    // ---- bien dau ve
    var v = new Bit(4096), t = new Bit(512), SEED = so;
    // R2000: handle nam lan trong dong du lieu cua phan HEADER
    v.BD(412148564080); v.BD(1); v.BD(1); v.BD(1); v.TV('m'); v.TV(''); v.TV(''); v.TV(''); v.BL(24); v.BL(0); v.H(5, 0);
    [1, 1, 0, 0, 1, 1, 0, 1, 0, 1, 0, 0, 0, 0, 1, 1, 0, 1, 0, 0].forEach(function (x) { v.B(x); });
    [1, 3020, 2, 4, 0, 4, 1, 0, 0, 0, 0, 0, 0, 8, 6, 6, 6, 6, 6, 6, 3, 70, 0, 64, 4, 0, 50].forEach(function (x) { v.BS(x); });
    [1, 1, 0.05, 0.1, 0.5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.5, 1, 1].forEach(function (x) { v.BD(x); });
    v.TV('.'); v.BL(nay[0]); v.BL(nay[1]); v.BL(nay[0]); v.BL(nay[1]); v.BL(0); v.BL(0); v.BL(0); v.BL(0); v.BS(256); v.H(0, SEED); v.H(5, C.LOP0); v.H(5, C.STD); v.H(5, C.BYLAYER); v.H(5, C.DIMSTD); v.H(5, C.ML); v.BD(0);
    function ucs() { v.H(5, 0); v.H(5, 0); v.BS(0); v.H(5, 0); for (var i = 0; i < 6; i++) v.BD3(0, 0, 0); }
    v.BD3(0, 0, 0); v.BD3(1e20, 1e20, 1e20); v.BD3(-1e20, -1e20, -1e20); v.RD2(0, 0); v.RD2(420, 297); v.BD(0); v.BD3(0, 0, 0); v.BD3(1, 0, 0); v.BD3(0, 1, 0); ucs();
    v.BD3(0, 0, 0); v.BD3(k[0], k[1], 0); v.BD3(k[2], k[3], 0); v.RD2(k[0], k[1]); v.RD2(k[2], k[3]); v.BD(0); v.BD3(0, 0, 0); v.BD3(1, 0, 0); v.BD3(0, 1, 0); ucs();
    v.TV(''); v.TV(''); kichThuoc(v, 1); [0.18, 0.09, 0, 25.4, 1, 0, 1, 0.09, 0].forEach(function (x) { v.BD(x); });
    v.B(0); v.BS(2); v.B(0); v.B(0); v.B(0); v.B(0); v.BS(0); v.BS(0); v.BS(0); kichThuocSo(v);
    v.H(5, C.STD); v.H(5, 0); v.H(5, 0); v.H(5, 0); v.H(5, 0); v.BS(65534); v.BS(65534);
    [C.khoi, C.lop, C.chu, C.net, C.view, C.ucs, C.vport, C.app, C.dim, C.vpent].forEach(function (x) { v.H(3, x); });
    v.H(5, C.nhom); v.H(5, C.tdMl); v.H(3, C.goc); v.BS(1); v.BS(70); v.TV(''); v.TV(''); v.H(5, C.tdLayout); v.H(5, 0); v.H(5, 0);
    v.BL(29 | 0x200 | 0x800 | 0x2000 | 0x4000); v.BS(6); v.BS(0); v.TV('{FDEAD576-A652-11D2-9A35-0060089B3A3F}'); v.TV('{B5A2F6C0-3B1D-4C6E-9E0B-4C616E645669}');
    v.H(5, C.giay); v.H(5, C.mo); v.H(5, C.BYLAYER); v.H(5, C.BYBLOCK); v.H(5, C.CONT); v.BS(65535); v.BS(65535); v.BS(65535); v.BS(65535);
    var phanDau = phanMoc(MOC.dau, v.bytes().slice());
    var c = new Bit(256); c.BS(500); c.BS(0); c.TV('ObjectDBX Classes'); c.TV('AcDbLayout'); c.TV('LAYOUT'); c.B(0); c.BS(0x1F3);
    var phanLop = phanMoc(MOC.lop, c.bytes().slice());
    var x = new Bit(256); x.RC(0xFF); x.RC(0x77); x.RC(1); x.RS(23); x.RS(0); x.RL(1); x.RL(-1); x.RS(1); x.RS(0); x.RL(0); x.RS(23); x.RS(0); x.RS(23); x.RS(0); x.RS(5); x.RS(2195); x.RS(5); x.RS(2195); x.RS(0); x.RS(1);
    for (var i = 0; i < 5; i++) x.RL(0); x.RL(nay[0]); x.RL(nay[1]); x.RL(nay[0]); x.RL(nay[1]); x.RL(SEED); x.RL(0); x.RS(0); x.RS(1); x.RL(0); x.RL(0); x.RL(0); x.RL(1); for (i = 0; i < 4; i++) x.RL(0);
    var phu = x.bytes().slice();
    var anh = noiBytes([MOC.anh[0], moc([1, 0, 0, 0, 0]), MOC.anh[1]]);
    var DAU = 0x61, vPhu = DAU, vAnh = vPhu + phu.length, vDau = vAnh + anh.length, vLop = vDau + phanDau.length, vObj = vLop + phanLop.length, vMap = vObj + vt;
    // bang handle -> vi tri
    MAP.sort(function (p, q) { return p[0] - q[0]; });
    var B = [], cu = 0, cuV = 0, dauKhoi = 0;
    function dongKhoi() { var L = B.length - dauKhoi; B[dauKhoi] = L >> 8; B[dauKhoi + 1] = L & 255; var cr = crc16(B, dauKhoi, B.length, 0xC0C1); B.push(cr >> 8, cr & 255); }
    function moKhoi() { dauKhoi = B.length; B.push(0, 0); cu = 0; cuV = 0; }
    function MC(n, dau) { var am = n < 0; n = Math.abs(n); var o = []; if (!dau) { while (n >= 128) { o.push(n & 127 | 128); n = Math.floor(n / 128); } o.push(n); } else { while (n >= 64) { o.push(n & 127 | 128); n = Math.floor(n / 128); } o.push(n | (am ? 64 : 0)); } return o; }
    moKhoi();
    MAP.forEach(function (q) {
      var o = MC(q[0] - cu).concat(MC(vObj + q[1] - cuV, true));
      if (B.length - dauKhoi + o.length > 2032) { dongKhoi(); moKhoi(); o = MC(q[0]).concat(MC(vObj + q[1], true)); }
      for (var j = 0; j < o.length; j++) B.push(o[j]); cu = q[0]; cuV = vObj + q[1];
    });
    dongKhoi(); moKhoi(); dongKhoi();
    var banDo = Uint8Array.from(B), y = new Bit(128); y.RL(0); y.RL(MAP.length); y.RL(nay[0]); y.RL(nay[1]); y.RL(vObj); y.RC(4); [0x32, 0, 0x64, 0, 0x200, 0, -1, 0].forEach(function (q) { y.RL(q); });
    var trong = y.bytes().slice(), mauM = moc([0, 0, 1, 0]), vTrong = vMap + banDo.length, vMau = vTrong + trong.length;
    var z = new Bit(256); 'AC1015'.split('').forEach(function (q) { z.RC(q.charCodeAt(0)); }); [0, 0, 0, 0, 0, 15, 1].forEach(function (q) { z.RC(q); }); z.RL(vAnh); z.RC(0x1B); z.RC(0x19); z.RS(30); z.RL(6);
    [[0, vDau, phanDau.length], [1, vLop, phanLop.length], [2, vMap, banDo.length], [3, vTrong, trong.length], [4, vMau, 4], [5, vPhu, phu.length]].forEach(function (q) { z.RC(q[0]); z.RL(q[1]); z.RL(q[2]); });
    var zu = z.bytes().slice(), cz = crc16(zu, 0, zu.length, 0xC0C1);
    return noiBytes([zu, moc([cz & 255, cz >> 8]), MOC.tep, phu, anh, phanDau, phanLop].concat(OBJ, [banDo, trong, mauM]));
  }
  function r6(v) { return Math.round(v * 1e6) / 1e6; }
  function duong(g) { g = g % (2 * Math.PI); return g < 0 ? g + 2 * Math.PI : g; }
  // bien kich thuoc mac dinh (chung cho phan dau ve va kieu Standard)
  function kichThuoc(b, tl) {
    [tl, 0.18, 0.0625, 0.38, 0.18, 0, 0, 0, 0].forEach(function (v) { b.BD(v); });
    b.B(0); b.B(0); b.B(1); b.B(1); b.B(0); b.B(0); b.BS(0); b.BS(0); b.BS(0);
  }
  function kichThuocSo(b) {
    [0, 4, 4, 2, 2, 0, 0, 2, 46, 0, 0].forEach(function (v) { b.BS(v); }); b.B(0); b.B(0); [1, 0, 0, 0].forEach(function (v) { b.BS(v); }); b.B(0); b.BS(3);
  }

  // ---------------------------------------------------------- DGN V7 (MicroStation V8i mo thang)
  function dgn(m) {
    var K = m.khung, OX = 500000, OY = 1000000, GH = 2.1e6;
    // goc toa do nhu file GCADAS: X 500000, Y 1000000; ban ve nam ngoai tam so nguyen thi lay goc giua ban ve
    if (Math.max(Math.abs(K[0] - OX), Math.abs(K[2] - OX), Math.abs(K[1] - OY), Math.abs(K[3] - OY)) > GH) { OX = Math.round((K[0] + K[2]) / 2000) * 1000; OY = Math.round((K[1] + K[3]) / 2000) * 1000; }
    function X(v) { return Math.round((v - OX) * 1000); } function Y(v) { return Math.round((v - OY) * 1000); }
    var ra = [], tong = 0;
    function day(u) { ra.push(u); tong += u.length; }
    function i32(u, o, v) { v = v | 0; u[o + 2] = v; u[o + 3] = v >> 8; u[o] = v >> 16; u[o + 1] = v >> 24; }
    function i16(u, o, v) { u[o] = v; u[o + 1] = v >> 8; }
    function gh(u, o, v) { i32(u, o, (v | 0) ^ 0x80000000); }
    function vax(u, o, v) {
      if (!v) return; G8[0] = v; var d = new DataView(G8.buffer), lo = d.getUint32(0, true), hi = d.getUint32(4, true), s = hi & 0x80000000, ex = ((hi >>> 20) & 2047) - 1023 + 129;
      if (ex <= 0) return; if (ex > 255) ex = 255;
      var h2 = (s | ex << 23 | (hi & 0xfffff) << 3 | lo >>> 29) >>> 0, l2 = lo << 3 >>> 0;
      u[o + 2] = h2; u[o + 3] = h2 >>> 8; u[o] = h2 >>> 16; u[o + 1] = h2 >>> 24; u[o + 6] = l2; u[o + 7] = l2 >>> 8; u[o + 4] = l2 >>> 16; u[o + 5] = l2 >>> 24;
    }
    function pt(loai, lv, dai) { var u = new Uint8Array(dai); u[0] = lv; u[1] = loai; i16(u, 2, dai / 2 - 2); return u; }
    // ---- bang mau: giu bang mac dinh cua MicroStation, mau la thi thay cac o cuoi
    var goc = (typeof DGN !== 'undefined' ? DGN : self.DGN).MAU.slice(), viTri = {}, dung = new Uint8Array(256), dem = {};
    goc[255] = m.nen || '#000000'; for (var i = 254; i >= 0; i--) viTri[goc[i].toUpperCase()] = i;
    m.E.forEach(function (e) { dem[e.c] = (dem[e.c] || 0) + 1; });
    var mauDs = Object.keys(dem).sort(function (p, q) { return dem[q] - dem[p]; }), la = [];
    mauDs.forEach(function (c) { if (viTri[c] !== undefined) dung[viTri[c]] = 1; else la.push(c); });
    var o9 = 254; la.forEach(function (c) { while (o9 > 7 && dung[o9]) o9--; if (o9 > 7) { goc[o9] = c; viTri[c] = o9; dung[o9] = 1; o9--; } });
    function mau(c) {
      if (viTri[c] !== undefined && goc[viTri[c]].toUpperCase() === c) return viTri[c];
      var v = parseInt(c.slice(1), 16), b = 0, bd = Infinity; for (var j = 0; j < 255; j++) { var w = parseInt(goc[j].slice(1), 16), d = Math.pow((w >> 16) - (v >> 16), 2) + Math.pow((w >> 8 & 255) - (v >> 8 & 255), 2) + Math.pow((w & 255) - (v & 255), 2); if (d < bd) { bd = d; b = j; } } return (viTri[c] = b);
    }
    // ---- lop: "Level 17" giu so 17, ten khac nhan so trong
    var coLv = {}, lv = m.lop.map(function (l) { var q = /^(?:level|lv)?[ _]*(\d{1,2})$/i.exec(l.ten); q = q ? +q[1] : 0; if (q >= 1 && q <= 63 && !coLv[q]) { coLv[q] = 1; return q; } return 0; }), ganLv = [];
    lv = lv.map(function (q, j) { if (q) return q; for (q = 1; q <= 63 && coLv[q]; q++); if (q > 63) q = 63; coLv[q] = 1; ganLv.push([q, m.lop[j].ten]); return q; });
    // ---- phan dau file
    var T = pt(9, 8, 1536), kx = X((K[0] + K[2]) / 2), ky = Y((K[1] + K[3]) / 2), rg = Math.max((K[2] - K[0]) * 1.1, (K[3] - K[1]) * 1.1 * 1.29, 10) * 1000, ca = rg / 1.29;
    T[28] = 0x20; T[30] = 0x7a; T[31] = 0x45; T[40] = 0xe8; T[41] = 3; T[42] = 0x0a; T[44] = 1; T[45] = 5;
    for (i = 0; i < 8; i++) {
      var o = 46 + i * 118; i16(T, o, i ? 0xb07c : 0xb0dc); for (var j = 0; j < 8; j++) T[o + 2 + j] = 255;
      i32(T, o + 10, kx - rg / 2); i32(T, o + 14, ky - ca / 2); i32(T, o + 18, 0); i32(T, o + 22, rg); i32(T, o + 26, ca); i32(T, o + 30, 1040); vax(T, o + 34, 1); vax(T, o + 58, 1); vax(T, o + 106, 1279 / rg);
    }
    TCB_CHUNG.forEach(function (q) { for (var j = 0; j < q[1].length; j += 2) T[q[0] + j / 2] = parseInt(q[1].substr(j, 2), 16); });
    i32(T, 1112, 1000); i32(T, 1116, 1); T[1120] = 109; T[1122] = 109; T[1123] = 109; T[1214] = 0x10;
    vax(T, 1240, -OX * 1000); vax(T, 1248, -OY * 1000);
    day(T);
    var S = pt(8, 0, 356); [[30, 1], [34, 1], [45, 128], [49, 128], [53, 128], [80, 2], [92, 96], [93, 234], [94, 255], [95, 127], [96, 255], [97, 255], [218, 2], [230, 96], [231, 234], [232, 255], [233, 127], [234, 255], [235, 255]].forEach(function (q) { S[q[0]] = q[1]; }); day(S);
    day(pt(10, 0, 156));
    var M = pt(5, 1, 872); for (i = 16; i < 28; i++) M[i] = 255; i16(M, 30, 420); M[33] = 4; M[35] = 1;
    [goc[255]].concat(goc.slice(0, 255)).forEach(function (c, j) { var v = parseInt(c.slice(1), 16); M[38 + 3 * j] = v >> 16; M[39 + 3 * j] = v >> 8; M[40 + 3 * j] = v; }); day(M);
    // ---- doi tuong
    var KN = { 0: 0, 1: 1, 2: 3, 4: 4, 6: 6 };
    function dau(loai, e, dai, x0, y0, x1, y1, attr, phuc) {
      var u = pt(loai, lv[e.l] | (phuc ? 128 : 0), dai);
      gh(u, 4, x0); gh(u, 8, y0); gh(u, 12, -2147483648); gh(u, 16, x1); gh(u, 20, y1); gh(u, 24, 2147483647);
      u[12] = u[13] = u[14] = u[15] = 0; u[24] = u[25] = u[26] = u[27] = 255;
      i16(u, 30, (dai - attr - 32) / 2); u[33] = attr ? 0x0a : 2; u[34] = (KN[e.ls || 0] || 0) | Math.min(31, e.w || 0) << 3; u[35] = mau(e.c); return u;
    }
    function net(e, q, loai, phuc, to) {
      // q: [x,y..] so nguyen
      var n = q.length / 2, x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, j; for (j = 0; j < q.length; j += 2) { x0 = Math.min(x0, q[j]); x1 = Math.max(x1, q[j]); y0 = Math.min(y0, q[j + 1]); y1 = Math.max(y1, q[j + 1]); }
      var u;
      if (loai === 3) { u = dau(3, e, 52, x0, y0, x1, y1, 0, phuc); for (j = 0; j < 4; j++) i32(u, 36 + 4 * j, q[j]); return u; }
      u = dau(loai, e, 38 + n * 8 + (to ? 16 : 0) + ((38 + n * 8) & 1), x0, y0, x1, y1, to ? 16 : 0, phuc); i16(u, 36, n); for (j = 0; j < q.length; j++) i32(u, 38 + 4 * j, q[j]);
      if (to) { var b = u.length - 16;[7, 16, 65, 0, 2, 8, 1, 0, u[35]].forEach(function (v, z) { u[b + z] = v; }); }
      return u;
    }
    function nguyen(p) { var q = new Array(p.length); for (var j = 0; j < p.length; j += 2) { q[j] = X(p[j]); q[j + 1] = Y(p[j + 1]); } return q; }
    function dai(e, q, dong) {
      if (dong) q = q.concat(q[0], q[1]);
      var n = q.length / 2;
      if (n === 2) return day(net(e, q, 3));
      if (n <= 101) return day(net(e, q, dong ? 6 : 4));
      var ph = [], tu = 5, x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (var j = 0; j + 1 < n; j += 100) { var u = net(e, q.slice(2 * j, 2 * Math.min(n, j + 101)), Math.min(n, j + 101) - j === 2 ? 3 : 4, true); ph.push(u); tu += u.length / 2; }
      for (j = 0; j < q.length; j += 2) { x0 = Math.min(x0, q[j]); x1 = Math.max(x1, q[j]); y0 = Math.min(y0, q[j + 1]); y1 = Math.max(y1, q[j + 1]); }
      if (tu > 65000) { ph.forEach(function (u) { u[0] &= 63; day(u); }); return; }
      var d = dau(dong ? 14 : 12, e, 48, x0, y0, x1, y1, 8); i16(d, 36, tu); i16(d, 38, ph.length); day(d); ph.forEach(day);
    }
    m.E.forEach(function (e) {
      if (e.t === 'l') dai(e, nguyen(e.p)); else if (e.t === 'pl') dai(e, nguyen(e.p), e.dong);
      else if (e.t === 'p') { var q = nguyen(e.p); day(net(e, q.concat(q), 3)); }
      else if (e.t === 'to') {
        if (e.R.length === 1 && e.R[0].length <= 200) { var r = nguyen(e.R[0]); r.push(r[0], r[1]); day(net(e, r, 6, false, true)); }
        else tuGiac(e.R).forEach(function (q) { q = nguyen(q); q.push(q[0], q[1]); day(net(e, q, 6, false, true)); });
      } else if (e.t === 'tron' || e.t === 'cung') {
        var x = X(e.x), y = Y(e.y), rr = Math.ceil(e.r * 1000), c = e.t === 'tron', u = dau(c ? 15 : 16, e, c ? 72 : 80, x - rr, y - rr, x + rr, y + rr, 0), b = c ? 36 : 44;
        if (!c) { var a0 = duong(e.a0), sw = duong(e.a1 - e.a0); i32(u, 36, Math.round(a0 * 180 / Math.PI * 360000)); i32(u, 40, Math.round(sw * 180 / Math.PI * 360000)); }
        vax(u, b, e.r * 1000); vax(u, b + 8, e.r * 1000); vax(u, b + 20, (e.x - OX) * 1000); vax(u, b + 28, (e.y - OY) * 1000); day(u);
      } else if (e.t === 'chu') chu(e);
    });
    function chu(e) {
      // chu Viet ma TCVN3 voi bo font GCADAS, chu hoa co dau dung font VH
      var F = e.ff === 's' ? [160, 161, 162, 163, 165, 166, 167, 168] : e.ff === 'n' ? [153, 153, 154, 154, 158, 158, 158, 158] : [150, 151, 152, 186, 155, 156, 157, 157], kq = tcvn(e.s), b = kq.b.slice(0, 255), n = b.length;
      var f = F[e.bd + 2 * e.it + (kq.hoa ? 4 : 0)], L = e.L, c = Math.cos(e.g), s = Math.sin(e.g), x = X(e.q[0]), y = Y(e.q[1]), H = e.h * 1000, W = L * 1000;
      // MicroStation ghi khung chu cao 2 lan co chu: tu -0.5h den 1.5h
      var xs = [], ys = []; [[0, -0.5], [W, -0.5], [0, 1.5], [W, 1.5]].forEach(function (z) { xs.push(z[0] * c - z[1] * H * s); ys.push(z[0] * s + z[1] * H * c); });
      var u = dau(17, e, 60 + n + (n & 1), x + Math.floor(Math.min.apply(null, xs)), y + Math.floor(Math.min.apply(null, ys)), x + Math.ceil(Math.max.apply(null, xs)), y + Math.ceil(Math.max.apply(null, ys)), 0);
      u[34] = 0; u[36] = f; u[37] = (e.fx === 1 ? 12 : e.fx ? 6 : 0) + (e.fy === 1 ? 0 : e.fy ? 1 : 2);
      var hm = Math.round(H * 1000 / 6); i32(u, 38, Math.round(hm * e.rg)); i32(u, 42, hm); i32(u, 46, Math.round(duong(e.g) * 180 / Math.PI * 360000)); i32(u, 50, x); i32(u, 54, y); u[58] = n; for (var j = 0; j < n; j++) u[60 + j] = b[j];
      day(u);
    }
    ra.push(moc([255, 255])); tong += 2; if (tong % 512) ra.push(new Uint8Array(512 - tong % 512));
    var kq = noiBytes(ra); kq.ganLv = ganLv; return kq;
  }
  // cai dat mac dinh cua MicroStation trong phan dau file V7
  var TCB_CHUNG = [[998, 'a0c0008000000080'], [1012, 'ff7fffffff7fffffffffffff8040'], [1036, '8040'], [1048, '8040'], [1056, '8040'], [1072, '8040'], [1088, '8040'], [1132, '8040'], [1140, '734033333333303373403333333330330040'], [1164, '8040'], [1174, '2003000020030000e803ff07a00057000200'], [1358, '8080c67a']];
  var MA = null;
  function tcvn(s) {
    if (!MA) { MA = {}; var g = typeof DGN !== 'undefined' ? DGN : self.DGN; for (var i = 128; i < 256; i++) { var c = g.tcvnToUni(String.fromCharCode(i)); if (c.charCodeAt(0) !== i || c.charCodeAt(0) > 191) if (MA[c] === undefined) MA[c] = i; } }
    s = s.normalize ? s.normalize('NFC') : s;
    var hoaDau = false, thuong = false, j, c;
    for (j = 0; j < s.length; j++) { c = s[j]; if (c.charCodeAt(0) > 127 && MA[c] === undefined && c.toLowerCase() !== c && MA[c.toLowerCase()] !== undefined) hoaDau = true; if (c.toUpperCase() !== c) thuong = true; }
    var hoa = hoaDau && !thuong, b = [];
    for (j = 0; j < s.length; j++) {
      c = hoa ? s[j].toLowerCase() : s[j]; var k = c.charCodeAt(0);
      if (k < 128) b.push(k); else if (MA[c] !== undefined) b.push(MA[c]); else if (MA[c.toLowerCase()] !== undefined) b.push(MA[c.toLowerCase()]); else if (k >= 160 && k < 256 && '²°±'.indexOf(c) < 0) b.push(k);
      else { var g0 = c.normalize ? c.normalize('NFD').charCodeAt(0) : 63; if (c === '²') b.push(50); else if (c === '°') b.push(94, 111); else if (c === '⌀') b.push(68); else if (c === '±') b.push(43, 45); else if (c === '–' || c === '—') b.push(45); else if (c === '“' || c === '”') b.push(34); else if (c === '’' || c === '‘') b.push(39); else b.push(g0 < 128 ? g0 : 63); }
    }
    return { b: b, hoa: hoa };
  }
  return { chuan: chuan, dxf: dxf, dwg: dwg, dgn: dgn, aci: aci, laTron: laTron, tuGiac: tuGiac, tcvn: tcvn };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = GHI;
if (typeof self !== 'undefined') self.GHI = GHI;
