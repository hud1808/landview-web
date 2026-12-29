// Sua thang doi tuong goc cua ban ve. Goi ban ve da luu khong bi doi: phan sua nam rieng (theo so thu tu doi tuong), mo lai thi ap len.
// pk._sua = {tat: moi doi tuong, goc: trang thai goc, m: {so: trang thai moi | {x: 1}}, ls: cac buoc de lui, thua0: thua luc nhap}
var SUA = (function () {
  'use strict';
  var H = typeof HINH !== 'undefined' ? HINH : require('./hinh.js'), CH = typeof CHON !== 'undefined' ? CHON : require('./chon.js');
  var TRUONG = ['t', 'h', 'L'], TOL = 0.015, TOI_DA = 80;
  function r3(v) { return Math.round(v * 1000) / 1000; }
  function tron(p) { return p.map(r3); }
  function gan(ax, ay, bx, by, e) { return Math.abs(ax - bx) <= e && Math.abs(ay - by) <= e && Math.hypot(ax - bx, ay - by) <= e; }
  function chup(o) {
    var s = { p: o.p.slice() }; if (o.m) s.m = o.m.slice(); if (o.r) s.r = o.r.slice();
    TRUONG.forEach(function (k) { if (o[k] !== undefined) s[k] = o[k]; }); if (o.k === 't') s.a = o.a || 0; return s;
  }
  function dat(o, s) {
    o.p = s.p.slice(); if (s.m) o.m = s.m.slice(); if (s.r) o.r = s.r.slice();
    TRUONG.forEach(function (k) { if (s[k] !== undefined) o[k] = s[k]; }); if (s.a !== undefined) o.a = s.a; delete o._b;
  }
  function nap(pk, rec) {
    Object.defineProperty(pk, '_sua', { value: { tat: pk.doiTuong, goc: {}, m: (rec && rec.m) || {}, ls: (rec && rec.ls) || [], thua0: pk.thua, so: null }, enumerable: false, configurable: true });
    var ks = Object.keys(pk._sua.m); if (ks.length) ap(pk, ks);
    return ks.length;
  }
  function ghiRa(pk, id) { return { id: id, goi: id, m: pk._sua.m, ls: pk._sua.ls }; }
  function soCua(pk, o) { var S = pk._sua; if (!S.so) { S.so = new Map(); S.tat.forEach(function (d, i) { S.so.set(d, i); }); } return S.so.get(o); }
  function ap(pk, ks) {
    var S = pk._sua, co = false, k;
    ks.forEach(function (i) {
      var o = S.tat[i]; if (!o) { delete S.m[i]; return; }
      if (!S.goc[i]) S.goc[i] = chup(o);
      var s = S.m[i]; if (!s || !s.x) dat(o, s || S.goc[i]);
      if (s && !s.x && JSON.stringify(s) === JSON.stringify(S.goc[i])) delete S.m[i];
    });
    for (k in S.m) if (S.m[k].x) { co = true; break; }
    pk.doiTuong = co ? S.tat.filter(function (o, i) { return !(S.m[i] && S.m[i].x); }) : S.tat;
  }
  // mot buoc sua: ch = {so: trang thai | {x: 1} | null (ve goc)}
  function doi(pk, ten, ch) {
    var S = pk._sua, b = { luc: Date.now(), ten: ten, t: {} }, ks = Object.keys(ch);
    ks.forEach(function (i) { b.t[i] = S.m[i] || null; if (ch[i]) S.m[i] = ch[i]; else delete S.m[i]; });
    S.ls.push(b); if (S.ls.length > TOI_DA) S.ls.shift();
    ap(pk, ks); return b;
  }
  function lui(pk) {
    var S = pk._sua, b = S.ls.pop(); if (!b) return null;
    Object.keys(b.t).forEach(function (i) { if (b.t[i]) S.m[i] = b.t[i]; else delete S.m[i]; });
    ap(pk, Object.keys(b.t)); return b;
  }
  function dem(pk) { return pk && pk._sua ? Object.keys(pk._sua.m).length : 0; }

  // ---------- hinh de sua bang tay (giong hinh tu ve trong cve.js), _o tro ve doi tuong goc ----------
  function dongTrung(q) { var n = q.length; return n >= 8 && gan(q[0], q[1], q[n - 2], q[n - 1], 1e-6); }
  function cacVong(o) { return CH.vong(o); }
  function vo(o, x, y, kv) {
    var c = /^#[0-9a-f]{6}$/i.test(o.c || '') ? o.c : '#ffffff';
    if (o.k === 't') return { _o: o, ten: 'Chữ', loai: 'chu', p: (o.m || o.p).slice(0, 2), t: o.t, h: o.h, a: o.a || 0, c: c };
    var m = CH.moTa(o), R = cacVong(o);
    if (m.loai === 'tron') return { _o: o, ten: m.ten, loai: 'tron', p: [r3(m.x), r3(m.y)], r: m.r, c: c };
    if (m.loai === 'cung' || m.loai === 'kyHieu' || m.loai === 'anh' || !R.length || o.p.length > 800) return { _o: o, ten: m.ten, loai: 'khoi', p: o.k === 'h' ? o.p.slice(2) : o.p.slice(), c: c };
    if (kv === undefined) { kv = 0; var md = Infinity; if (R.length > 1) R.forEach(function (q, i) { H.doanCua(q, CH.kin(o)).forEach(function (s) { var d = H.cachDoan(x, y, s); if (d < md) { md = d; kv = i; } }); }); }
    var q = R[kv], tr = dongTrung(q);
    return { _o: o, ten: m.ten, p: tr ? q.slice(0, -2) : q.slice(), dong: tr || CH.kin(o), kv: kv, tr: tr, c: c };
  }
  function doiCho(s, dx, dy, bo) { for (var i = bo || 0; i + 1 < s.p.length; i += 2) { s.p[i] = r3(s.p[i] + dx); s.p[i + 1] = r3(s.p[i + 1] + dy); } if (s.m) s.m = [r3(s.m[0] + dx), r3(s.m[1] + dy)]; return s; }
  function rong(t, h, L) { return L || String(t || '').length * h * 0.62; }
  // trang thai moi cua doi tuong goc theo hinh dang sua d
  function trangThai(d) {
    var o = d._o, s = chup(o), v0 = vo(o, 0, 0, d.kv), i;
    if (d.loai === 'chu') {
      doiCho(s, d.p[0] - v0.p[0], d.p[1] - v0.p[1]);
      if (d.t !== o.t || d.h !== o.h) {
        var n0 = String(o.t).length || 1, w0 = rong(o.t, o.h, o.L), w1 = o.L ? o.L * (d.t.length / n0) * (d.h / o.h) : rong(d.t, d.h), g = (o.a || 0) * Math.PI / 180;
        var ng = (o.al === 'r' ? -1 : o.al === 'c' ? 0 : 1) * (w1 - w0) / 2, dg = (o.vb === 't' ? -1 : o.vb === 'm' ? 0 : 1) * (d.h - o.h) / 2;
        if (s.m) s.m = [r3(s.m[0] + ng * Math.cos(g) - dg * Math.sin(g)), r3(s.m[1] + ng * Math.sin(g) + dg * Math.cos(g))];
        if (o.L) s.L = r3(w1);
        s.t = d.t; s.h = d.h;
      }
      return s;
    }
    if (d.loai === 'khoi') return doiCho(s, d.p[0] - v0.p[0], d.p[1] - v0.p[1]);
    if (d.loai === 'tron') {
      if (Math.abs(d.r - v0.r) < 5e-4) return doiCho(s, d.p[0] - v0.p[0], d.p[1] - v0.p[1]);
      var m = CH.moTa(o), i0 = o.k === 'h' ? 2 : 0, n = (o.p.length - i0) / 2, tr = dongTrung(o.p.slice(i0)), nn = tr ? n - 1 : n;
      var a0 = Math.atan2(o.p[i0 + 1] - m.y, o.p[i0] - m.x), ch = (o.p[i0] - m.x) * (o.p[i0 + 3] - m.y) - (o.p[i0 + 1] - m.y) * (o.p[i0 + 2] - m.x) >= 0 ? 1 : -1;
      for (i = 0; i < n; i++) { var a = a0 + ch * 2 * Math.PI * (i % nn) / nn; s.p[i0 + 2 * i] = r3(d.p[0] + d.r * Math.cos(a)); s.p[i0 + 2 * i + 1] = r3(d.p[1] + d.r * Math.sin(a)); }
      return s;
    }
    // hai dinh nam trung cho: keo mot dinh thi dinh kia di cung, khong de lai mau thua
    if (d.p.length === v0.p.length) {
      var P0 = v0.p, dj = []; for (i = 0; i < P0.length; i += 2) if (Math.abs(d.p[i] - P0[i]) + Math.abs(d.p[i + 1] - P0[i + 1]) > 1e-9) dj.push(i);
      if (dj.length < P0.length / 2) dj.forEach(function (k) { for (var j = 0; j < P0.length; j += 2) if (dj.indexOf(j) < 0 && gan(P0[j], P0[j + 1], P0[k], P0[k + 1], 0.002)) { d.p[j] = d.p[k]; d.p[j + 1] = d.p[k + 1]; } });
    }
    var R = cacVong(o), dx = d.p[0] - v0.p[0], dy = d.p[1] - v0.p[1];
    if (d.p.length === v0.p.length && R.length > 1 && (dx || dy) && d.p.every(function (z, k) { return Math.abs(z - v0.p[k] - (k & 1 ? dy : dx)) < 1e-6; })) return doiCho(s, dx, dy);
    var q = tron(d.p); if (d.tr) q.push(q[0], q[1]);
    R[d.kv] = q;
    var dau = o.k === 'h' ? o.p.slice(0, 2) : [], r = [], p = dau; R.forEach(function (z) { r.push(p.length); p = p.concat(z); });
    s.p = p; if (o.r && !(o.k === 'l' && o.r.length === 1 && o.r[0] === 0)) s.r = r;
    return s;
  }

  // ---------- cac net khac chung dinh voi hinh dang sua: di theo de thua van kin ----------
  function duocNoi(o) {
    if (o.k !== 'l' && o.k !== 'v' && o.k !== 'h') return false;
    if (o.k === 'l' && o.r && o.r.length === 1 && o.r[0] === 0 && o.p.length > 4) return false;
    if (o.p.length >= 18 && cacVong(o).some(function (q) { return H.laTron(q, CH.kin(o)); })) return false;
    return true;
  }
  // nhung doi tuong nam canh hinh cu P0 (loc truoc mot lan luc bat dau keo)
  function canh(ds, d, P0, o) {
    var X0 = Infinity, Y0 = Infinity, X1 = -Infinity, Y1 = -Infinity, i, kq = [];
    for (i = 0; i < P0.length; i += 2) { X0 = Math.min(X0, P0[i]); X1 = Math.max(X1, P0[i]); Y0 = Math.min(Y0, P0[i + 1]); Y1 = Math.max(Y1, P0[i + 1]); }
    for (i = 0; i < ds.length; i++) {
      var q = ds[i], b = q._b;
      if (q === d._o || !b || (q.md || 0) !== o.md || o.lopAn[q.l] || b[0] > X1 + TOL || b[2] < X0 - TOL || b[1] > Y1 + TOL || b[3] < Y0 - TOL) continue;
      if (duocNoi(q)) kq.push(q);
    }
    return kq;
  }
  // tra ve [{o, s: trang thai moi}]
  function noi(ds, P0, P1, dong) {
    var n0 = P0.length / 2, n1 = P1.length / 2, kq = [], i, k = -1;
    function pt(P, j) { var n = P.length / 2; j = (j + n) % n; return [P[2 * j], P[2 * j + 1]]; }
    if (n0 === n1) {
      var dd = []; for (i = 0; i < n0; i++) if (Math.abs(P0[2 * i] - P1[2 * i]) + Math.abs(P0[2 * i + 1] - P1[2 * i + 1]) > 1e-9) dd.push(i);
      if (!dd.length) return kq;
      var dg = {}; dd.forEach(function (j) { if (j < n0 - 1 || dong) dg[j] = 1; if (j > 0 || dong) dg[(j - 1 + n0) % n0] = 1; });
      dg = Object.keys(dg).map(Number);
      ds.forEach(function (o) {
        var s = null, i0 = o.k === 'h' ? 2 : 0;
        for (var v = i0; v + 1 < o.p.length; v += 2) {
          var x = o.p[v], y = o.p[v + 1], m = null, j, e;
          for (e = 0; e < n0 && !m; e++) if (gan(x, y, P0[2 * e], P0[2 * e + 1], TOL)) m = pt(P1, e);
          for (e = 0; e < dg.length && !m; e++) {
            j = dg[e]; var a = pt(P0, j), b = pt(P0, j + 1), c = H.chan(x, y, [a[0], a[1], b[0], b[1]]);
            if (c.t > 0 && c.t < 1 && Math.hypot(a[0] + (b[0] - a[0]) * c.t - x, a[1] + (b[1] - a[1]) * c.t - y) <= TOL) { var a1 = pt(P1, j), b1 = pt(P1, j + 1); m = [a1[0] + (b1[0] - a1[0]) * c.t, a1[1] + (b1[1] - a1[1]) * c.t]; }
          }
          if (m && (Math.abs(m[0] - x) + Math.abs(m[1] - y) > 1e-9)) { if (!s) s = chup(o); s.p[v] = r3(m[0]); s.p[v + 1] = r3(m[1]); }
        }
        if (s) kq.push({ o: o, s: s });
      });
      return kq;
    }
    // them hoac bot dung 1 dinh: net trung canh cung them, bot theo
    if (Math.abs(n0 - n1) !== 1) return kq;
    var it = n1 > n0 ? P0 : P1, nh = n1 > n0 ? P1 : P0;
    for (i = 0; i < it.length / 2; i++) if (!gan(it[2 * i], it[2 * i + 1], nh[2 * i], nh[2 * i + 1], 1e-6)) break;
    k = i; if (!dong && (k === 0 || k === nh.length / 2 - 1)) return kq;
    var A = pt(nh, k - 1), B = pt(nh, k + 1), C = pt(nh, k);
    ds.forEach(function (o) {
      if (o.k === 'h' || (o.r && o.r.length > 1)) return;
      var p = o.p, n = p.length / 2, kin = o.k === 'v', j, s;
      function la(j, q) { j = (j + n) % n; return gan(p[2 * j], p[2 * j + 1], q[0], q[1], TOL); }
      for (j = 0; j < (kin ? n : n - 1); j++) {
        if (n1 > n0) { if ((la(j, A) && la(j + 1, B)) || (la(j, B) && la(j + 1, A))) { s = chup(o); s.p.splice(2 * j + 2, 0, r3(C[0]), r3(C[1])); kq.push({ o: o, s: s }); return; } }
        else if (n > (kin ? 3 : 2) && (kin || j > 0) && la(j, C) && ((la(j - 1, A) && la(j + 1, B)) || (la(j - 1, B) && la(j + 1, A)))) { s = chup(o); s.p.splice(2 * j, 2); kq.push({ o: o, s: s }); return; }
      }
    });
    return kq;
  }

  // ---------- chu ghi kich thuoc canh doi theo canh ----------
  // Chac la kich thuoc cua canh khi: so thap phan khop chieu dai cu, chu song song canh, nam sat canh, giua canh.
  var RE_CANH = /^(\s*\(?)(\d{1,4})([.,])(\d{1,3})(\s*m?\s*\)?\s*)$/;
  function doGoc(x) { x %= 180; if (x > 90) x -= 180; if (x <= -90) x += 180; return x; }
  // chu o tai canh s: {t, c (lech co dau), h} hoac null
  function batCanh(o, s, L) {
    var m = o.m || o.p, dx = s[2] - s[0], dy = s[3] - s[1], g = Math.atan2(dy, dx) * 180 / Math.PI;
    if (Math.abs(doGoc((o.a || 0) - g)) > 3) return null;
    var t = ((m[0] - s[0]) * dx + (m[1] - s[1]) * dy) / L / L, c = ((m[1] - s[1]) * dx - (m[0] - s[0]) * dy) / L;
    return Math.abs(c) <= o.h * 2 && t > -0.05 && t < 1.05 ? { t: t, c: c } : null;
  }
  // ch: {so: trang thai moi} cua cac net. Tra ve {ch: them trang thai chu, doi: [[cu, moi]], khong: [chu de nguyen]}
  function chuCanh(pk, ch, md) {
    var S = pk._sua, kq = { ch: {}, doi: [], khong: [] }, M = [], canhCu = [], coRoi = {};
    function them(a, b, c, d, mat) {
      if (Math.hypot(c - a, d - b) < 0.05) return;
      var k = [r3(a), r3(b)].join() < [r3(c), r3(d)].join() ? [r3(a), r3(b), r3(c), r3(d)] : [r3(c), r3(d), r3(a), r3(b)], j = k.join();
      if (coRoi[j]) { if (!mat) coRoi[j].mat = false; return; }
      canhCu.push(coRoi[j] = { s: k, mat: !!mat });
    }
    function anh(x, y) { for (var i = 0; i < M.length; i++) if (gan(x, y, M[i][0], M[i][1], 0.002)) return [M[i][2], M[i][3]]; return null; }
    var net = Object.keys(ch).filter(function (i) { var o = S.tat[i]; return (o.k === 'l' || o.k === 'v') && !(o.k === 'l' && o.r && o.r.length === 1 && o.r[0] === 0 && o.p.length > 4); });
    net.forEach(function (i) { var o = S.tat[i], s = ch[i]; if (s.x || s.p.length !== o.p.length) return; for (var v = 0; v + 1 < o.p.length; v += 2) if (Math.abs(o.p[v] - s.p[v]) + Math.abs(o.p[v + 1] - s.p[v + 1]) > 1e-9) M.push([o.p[v], o.p[v + 1], s.p[v], s.p[v + 1]]); });
    net.forEach(function (i) {
      var o = S.tat[i], s = ch[i], moi = {}, cu = [];
      if (o.p.length >= 18 && cacVong(o).some(function (q) { return H.laTron(q, CH.kin(o)); })) return;
      cacVong(o).forEach(function (q) { cu = cu.concat(H.doanCua(q, CH.kin(o))); });
      if (!s.x && s.p.length === o.p.length) { cu.forEach(function (e) { if (anh(e[0], e[1]) || anh(e[2], e[3])) them(e[0], e[1], e[2], e[3]); }); return; }
      function kh(e) { var a = r3(e[0]) + ',' + r3(e[1]), b = r3(e[2]) + ',' + r3(e[3]); return a < b ? a + ' ' + b : b + ' ' + a; }
      if (!s.x) CH.vong({ k: o.k, p: s.p, r: s.r || o.r }).forEach(function (q) { H.doanCua(q, CH.kin(o)).forEach(function (e) { moi[kh(e)] = 1; }); });
      cu.forEach(function (e) { if (!moi[kh(e)]) them(e[0], e[1], e[2], e[3], true); });
    });
    if (!md) (pk.thua || []).forEach(function (t) { t.v.forEach(function (q) { for (var i = 0; i + 3 < q.length; i += 2) if (anh(q[i], q[i + 1]) || anh(q[i + 2], q[i + 3])) them(q[i], q[i + 1], q[i + 2], q[i + 3]); }); });
    if (!canhCu.length) return kq;
    // nhan so thua, dien tich khong bao gio la kich thuoc canh
    var X0 = Infinity, Y0 = Infinity, X1 = -Infinity, Y1 = -Infinity;
    canhCu.forEach(function (e) { X0 = Math.min(X0, e.s[0], e.s[2]); X1 = Math.max(X1, e.s[0], e.s[2]); Y0 = Math.min(Y0, e.s[1], e.s[3]); Y1 = Math.max(Y1, e.s[1], e.s[3]); });
    function laDt(o, v) { var m = o.m || o.p; return (pk.thua || []).some(function (t) { return Math.abs((t.dtN || t.dt) - v) < 0.06 && Math.hypot(t.x - m[0], t.y - m[1]) < o.h * 4; }); }
    S.tat.forEach(function (o, i) {
      if (o.k !== 't' || (o.md || 0) !== md || ch[i] || (S.m[i] && S.m[i].x)) return;
      var m = o.m || o.p, h2 = o.h * 2; if (m[0] < X0 - h2 || m[0] > X1 + h2 || m[1] < Y0 - h2 || m[1] > Y1 + h2) return;
      var w = RE_CANH.exec(o.t); if (!w) return;
      var v = parseFloat(w[2] + '.' + w[4]), n = w[4].length, dung = 0.6 * Math.pow(10, -n) + 0.003, hay = [], ganDo = false;
      if (!(v > 0) || laDt(o, v)) return;
      canhCu.forEach(function (e) {
        var L = Math.hypot(e.s[2] - e.s[0], e.s[3] - e.s[1]), b = batCanh(o, e.s, L); if (!b) return;
        if (Math.abs(L - v) <= dung && b.t > 0.15 && b.t < 0.85) hay.push({ e: e, b: b, L: L }); else if (Math.abs(L - v) <= Math.max(0.3, L * 0.05)) ganDo = true; // gan bang chieu dai cu: co the la kich thuoc do tay
      });
      if (!hay.length) { if (ganDo && !ganCanhKhac(pk, o, v, dung, md, coRoi)) kq.khong.push(o.t.trim()); return; }
      // hai canh khac nhau cung khop thi khong chac
      hay.sort(function (a, b) { return Math.abs(a.b.c) - Math.abs(b.b.c); });
      if (hay.length > 1 && Math.abs(hay[1].b.c) - Math.abs(hay[0].b.c) < o.h * 0.3 && Math.abs(hay[1].L - hay[0].L) > 0.002) { kq.khong.push(o.t.trim()); return; }
      var z = hay[0]; if (z.e.mat) { kq.khong.push(o.t.trim()); return; }
      var c0 = z.e.s, a1 = anh(c0[0], c0[1]) || [c0[0], c0[1]], b1 = anh(c0[2], c0[3]) || [c0[2], c0[3]], L1 = Math.hypot(b1[0] - a1[0], b1[1] - a1[1]); if (L1 < 0.01) { kq.khong.push(o.t.trim()); return; }
      var xoay = Math.atan2(b1[1] - a1[1], b1[0] - a1[0]) - Math.atan2(c0[3] - c0[1], c0[2] - c0[0]), ux = (b1[0] - a1[0]) / L1, uy = (b1[1] - a1[1]) / L1, s = chup(o);
      s.t = w[1] + L1.toFixed(n).replace('.', w[3]) + w[5];
      var tl = s.t.length / o.t.length, g0 = (o.a || 0) * Math.PI / 180, g1 = g0 + xoay, mx = a1[0] + ux * L1 * z.b.t - uy * z.b.c, my = a1[1] + uy * L1 * z.b.t + ux * z.b.c;
      if (o.L) s.L = r3(o.L * tl);
      if (o.m) {
        // diem dat chu xoay quanh tam chu, dan theo do dai chu moi
        var px = o.p[0] - o.m[0], py = o.p[1] - o.m[1], d = (px * Math.cos(g0) + py * Math.sin(g0)) * tl, q = py * Math.cos(g0) - px * Math.sin(g0);
        s.p[0] = r3(mx + d * Math.cos(g1) - q * Math.sin(g1)); s.p[1] = r3(my + d * Math.sin(g1) + q * Math.cos(g1)); s.m = [r3(mx), r3(my)];
      } else { s.p[0] = r3(mx); s.p[1] = r3(my); }
      if (Math.abs(xoay) > 1e-7) { var a = ((o.a || 0) + xoay * 180 / Math.PI) % 360; s.a = Math.round((a < 0 ? a + 360 : a) * 1e4) / 1e4; }
      kq.ch[i] = s; if (s.t !== o.t) kq.doi.push([o.t.trim(), s.t.trim()]);
    });
    return kq;
  }
  // chu nay khop mot canh khac khong bi sua: no la kich thuoc cua canh do, khong can bao
  function ganCanhKhac(pk, o, v, dung, md, bo) {
    var m = o.m || o.p, r = o.h * 2;
    return pk.doiTuong.some(function (d) {
      if ((d.k !== 'l' && d.k !== 'v') || d.f || (d.md || 0) !== md) return false;
      var b = d._b || hopCua(d.p); if (b[0] > m[0] + r || b[2] < m[0] - r || b[1] > m[1] + r || b[3] < m[1] - r) return false;
      return cacVong(d).some(function (q) { return H.doanCua(q, CH.kin(d)).some(function (e) {
        var k = [r3(e[0]), r3(e[1])].join() < [r3(e[2]), r3(e[3])].join() ? [r3(e[0]), r3(e[1]), r3(e[2]), r3(e[3])] : [r3(e[2]), r3(e[3]), r3(e[0]), r3(e[1])];
        if (bo[k.join()]) return false; var L = Math.hypot(e[2] - e[0], e[3] - e[1]); return Math.abs(L - v) <= dung && !!batCanh(o, e, L);
      }); });
    });
  }

  // ---------- thua theo kip net da sua ----------
  function dtVong(q) { var s = 0, n = q.length; for (var i = 0; i < n; i += 2) { var j = (i + 2) % n; s += (q[i] - q[0]) * (q[j + 1] - q[1]) - (q[j] - q[0]) * (q[i + 1] - q[1]); } return Math.abs(s) / 2; }
  function hopCua(p, i0) { var b = [Infinity, Infinity, -Infinity, -Infinity]; for (var i = i0 || 0; i + 1 < p.length; i += 2) { b[0] = Math.min(b[0], p[i]); b[1] = Math.min(b[1], p[i + 1]); b[2] = Math.max(b[2], p[i]); b[3] = Math.max(b[3], p[i + 1]); } return b; }
  function giao(a, b, e) { return !(a[2] + e < b[0] || a[0] - e > b[2] || a[3] + e < b[1] || a[1] - e > b[3]); }
  function giongVong(a, b) {
    if (a.length !== b.length) return false;
    for (var i = 0; i < a.length; i += 2) { var co = false; for (var j = 0; j < b.length && !co; j += 2) co = gan(a[i], a[i + 1], b[j], b[j + 1], 0.0025); if (!co) return false; }
    return true;
  }
  // net dung de ghep thua: bo net dut, vong tron (nhu luc nhap file)
  function netThua(o) {
    if (o.md) return false; if (o.k === 't') return true;
    if ((o.k !== 'l' && o.k !== 'v') || o.r || o.f || o.ls) return false;
    return !(o.p.length >= 18 && H.laTron(o.p, o.k === 'v'));
  }
  // dung: ham DGN.buildParcels. Thua khong dinh toi phan sua giu nguyen.
  function ghepThua(pk, dung) {
    var S = pk._sua, T0 = S.thua0 || [], hop = [], i;
    Object.keys(S.m).forEach(function (k) {
      var o = S.tat[k], g = S.goc[k], s = S.m[k]; if (!o || (o.md || 0) || (o.k !== 't' && !netThua(o))) return;
      var b = hopCua(o.k === 't' ? (g.m || g.p) : g.p); hop.push(b);
      if (!s.x) hop.push(hopCua(o.k === 't' ? (o.m || o.p) : o.p));
    });
    if (!hop.length) { pk.thua = T0; return; }
    function dung1(b) { return hop.some(function (h) { return giao(h, b, 0.05); }); }
    var ds = pk.doiTuong, cham = T0.map(function (t) { return dung1(hopCua(t.v[0])); });
    // ban ve lon: chi dung lai trong vung quanh phan sua
    if (ds.length > 40000) {
      var W = hop.reduce(function (a, b) { return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]; });
      T0.forEach(function (t, k) { if (cham[k]) { var b = hopCua(t.v[0]); W = [Math.min(W[0], b[0]), Math.min(W[1], b[1]), Math.max(W[2], b[2]), Math.max(W[3], b[3])]; } });
      ds = ds.filter(function (o) { return giao(o._b || hopCua(o.p), W, 100); });
    }
    var N = dung(ds.filter(netThua), true), dungRoi = new Array(N.length), kq = [];
    T0.forEach(function (t, k) {
      if (!cham[k]) { kq.push(t); return; }
      var b = -1, bd = Infinity;
      for (i = 0; i < N.length; i++) if (!dungRoi[i] && N[i].so === t.so) { var d = Math.hypot(N[i].x - t.x, N[i].y - t.y); if (d < bd) { bd = d; b = i; } }
      if (b < 0 || bd > 60) return; // khong con kin
      var u = N[b], s0 = dtVong(t.v[0]);
      if (giongVong(u.v[0], t.v[0])) { dungRoi[b] = 1; if (u.dt === t.dt && u.md === t.md && bd < 0.01) kq.push(t); else kq.push(moi(u, Math.abs(u.dt - u.s) <= Math.max(1, u.s * 0.03) ? u.dt : null)); return; }
      if (!u.khop && (u.nl !== 1 || u.s > s0 * 4 || u.s < s0 / 4)) return;
      dungRoi[b] = 1; kq.push(moi(u, null));
    });
    N.forEach(function (u, k) {
      if (dungRoi[k] || !u.khop || !dung1(hopCua(u.v[0]))) return;
      if (T0.some(function (t, j) { return !cham[j] && t.so === u.so && Math.hypot(t.x - u.x, t.y - u.y) < 0.01; })) return;
      kq.push(moi(u, u.dt));
    });
    pk.thua = kq;
  }
  // dt: dien tich theo nhan, hoac null de lay dien tich that; dtN: so ghi tren nhan khi khac
  function moi(u, dt) {
    var s = Math.round(u.s * 10) / 10, t = { to: u.to, so: u.so, dt: dt === null ? s : dt, md: u.md, x: r3(u.x), y: r3(u.y), v: u.v.map(tron) };
    if (dt === null) { t.sua = 1; if (Math.abs(u.dt - s) > 0.051) t.dtN = u.dt; }
    return t;
  }
  function datThua(pk, thua, dung) { if (pk._sua) { pk._sua.thua0 = thua; if (dem(pk)) { ghepThua(pk, dung); return; } } pk.thua = thua; }
  function soThua(cu, sau) {
    var A = {}, kq = { doi: [], mat: [], moi: [] };
    function kh(t) { return t.so + '|' + t.to; }
    cu.forEach(function (t) { (A[kh(t)] = A[kh(t)] || []).push(t); });
    var dung = new Set(cu); sau.forEach(function (t) { if (dung.has(t)) { dung.delete(t); var L = A[kh(t)]; L.splice(L.indexOf(t), 1); } });
    sau.forEach(function (t) {
      if (cu.indexOf(t) >= 0) return; var L = A[kh(t)] || [], b = null, bd = 80;
      L.forEach(function (u) { var d = Math.hypot(u.x - t.x, u.y - t.y); if (d < bd) { bd = d; b = u; } });
      if (b) { L.splice(L.indexOf(b), 1); if (b.dt !== t.dt) kq.doi.push([b, t]); } else kq.moi.push(t);
    });
    Object.keys(A).forEach(function (k) { kq.mat = kq.mat.concat(A[k]); });
    return kq;
  }
  // doi don vi ban ve: phan sua phai doi theo
  function tyLe(rec, f) {
    function n(v) { return +(v * f).toFixed(6); }
    function st(s) { if (!s || s.x) return; s.p = s.p.map(n); if (s.m) s.m = s.m.map(n); if (s.h) s.h = n(s.h); if (s.L) s.L = n(s.L); }
    var roi = new Set();
    function mot(s) { if (s && !roi.has(s)) { roi.add(s); st(s); } }
    Object.keys(rec.m).forEach(function (k) { mot(rec.m[k]); }); rec.ls.forEach(function (b) { Object.keys(b.t).forEach(function (k) { mot(b.t[k]); }); });
    return rec;
  }
  return { nap: nap, ghiRa: ghiRa, soCua: soCua, doi: doi, lui: lui, dem: dem, chup: chup, vo: vo, trangThai: trangThai, canh: canh, noi: noi, chuCanh: chuCanh, ghepThua: ghepThua, datThua: datThua, soThua: soThua, tyLe: tyLe, dtVong: dtVong };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = SUA;
