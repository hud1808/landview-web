// Ve ban do: doi tuong HDG1, nen Google, lop phu; xu ly cham, keo, phong to
var V = (function () {
  'use strict';
  var cv, ctx, dpr = 1, W = 0, H = 0;
  var V = {
    goi: null, cx: 0, cy: 0, s: 1, model: 0,
    lopAn: {}, hienChu: true, nen: 'khong', nenMo: 1, nenSang: false,
    phu: [], // ham ve lop phu: function(ctx, V)
    onTap: null, onLong: null, onMove: null
  };
  var nhom = null, chu = [], hatch = [], emf = [], khungGoi = null, can = false;

  function mau(c) {
    if (!c) return '#FFFFFF';
    if (V.nenSang) { var u = c.toUpperCase(); if (u === '#FFFFFF') return '#000000'; if (u === '#FFFF00') return '#B8A000'; }
    return c;
  }
  V.mau = mau;
  function lw(o) { var px = Math.min(6, 1 + (o.w || 0) * 0.5); return px; }
  var DASH = { 1: [1.5, 3], 2: [8, 4], 4: [8, 3, 1.5, 3], 6: [8, 3, 1.5, 3, 1.5, 3] };

  function bb(p, from) {
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (var i = from || 0; i < p.length; i += 2) { var x = p[i], y = p[i + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return [x0, y0, x1, y1];
  }
  V.bb = bb;
  function themPath(P, o) {
    var p = o.p, n = p.length;
    if (o.k === 'l' && o.r && o.r.length === 1 && o.r[0] === 0) {
      for (var i = 0; i + 3 < n; i += 4) { P.moveTo(p[i], p[i + 1]); P.lineTo(p[i + 2], p[i + 3]); }
      return;
    }
    var starts = o.r && o.r.length ? o.r : [0];
    for (var k = 0; k < starts.length; k++) {
      var a = starts[k], b = k + 1 < starts.length ? starts[k + 1] : n;
      if (b - a < 4) continue;
      P.moveTo(p[a], p[a + 1]);
      for (var j = a + 2; j < b; j += 2) P.lineTo(p[j], p[j + 1]);
      if (o.k === 'v') P.closePath();
    }
  }
  // chuan bi: chia doi tuong theo o luoi va kieu net
  V.chuanBi = function () {
    nhom = []; chu = []; hatch = []; emf = [];
    var g = V.goi; if (!g) return;
    var ds = g.doiTuong, all = null, i, o;
    for (i = 0; i < ds.length; i++) {
      o = ds[i];
      if (!o._b) o._b = o.k === 't' ? bbChu(o) : bb(o.p, o.k === 'h' ? 2 : 0);
      if ((o.md || 0) !== V.model) continue;
      var b = o._b; if (!isFinite(b[0])) continue;
      if (!all) all = b.slice(); else { if (b[0] < all[0]) all[0] = b[0]; if (b[1] < all[1]) all[1] = b[1]; if (b[2] > all[2]) all[2] = b[2]; if (b[3] > all[3]) all[3] = b[3]; }
    }
    khungGoi = all || [0, 0, 100, 100];
    var C = Math.max(30, Math.max(khungGoi[2] - khungGoi[0], khungGoi[3] - khungGoi[1]) / 24);
    var cells = {};
    for (i = 0; i < ds.length; i++) {
      o = ds[i];
      if ((o.md || 0) !== V.model || V.lopAn[o.l] || o.k === 'vp') continue;
      if (o.k === 't') { chu.push(o); continue; }
      if (o.k === 'h') { hatch.push(o); continue; }
      if (o.k === 'a') { emf.push(o); continue; }
      var bx = o._b, cxk = Math.floor((bx[0] + bx[2]) / 2 / C), cyk = Math.floor((bx[1] + bx[3]) / 2 / C), ck = cxk + ',' + cyk;
      var cell = cells[ck]; if (!cell) cell = cells[ck] = { b: [Infinity, Infinity, -Infinity, -Infinity], g: {} };
      var cb = cell.b; if (bx[0] < cb[0]) cb[0] = bx[0]; if (bx[1] < cb[1]) cb[1] = bx[1]; if (bx[2] > cb[2]) cb[2] = bx[2]; if (bx[3] > cb[3]) cb[3] = bx[3];
      var loai = o.f === 1 ? 'f' : o.f === 3 ? 'm' : 's', key = loai + '|' + o.c + '|' + (loai === 's' ? lw(o) + '|' + (o.ls || 0) + '|' + (o.ww || 0) : '');
      var gr = cell.g[key]; if (!gr) gr = cell.g[key] = { loai: loai, c: o.c, w: lw(o), ls: o.ls || 0, ww: o.ww || 0, P: new Path2D() };
      themPath(gr.P, o);
    }
    Object.keys(cells).forEach(function (k) {
      var c = cells[k], gs = Object.keys(c.g).map(function (x) { return c.g[x]; });
      gs.sort(function (a, b) { return 'fms'.indexOf(a.loai) - 'fms'.indexOf(b.loai); });
      nhom.push({ b: c.b, g: gs });
    });
    can = true;
  };
  function bbChu(o) {
    var m = o.m || o.p, r = Math.max(o.L || 0, o.h || 0) / 1.4 + (o.h || 0);
    return [m[0] - r, m[1] - r, m[0] + r, m[1] + r];
  }
  V.khung = function () { return khungGoi; };
  V._soNhom = function () { return nhom ? nhom.length : 0; };

  V.toScr = function (x, y) { return [W / 2 + (x - V.cx) * V.s, H / 2 - (y - V.cy) * V.s]; };
  V.toWorld = function (px, py) { return [V.cx + (px - W / 2) / V.s, V.cy - (py - H / 2) / V.s]; };
  V.kichThuoc = function () { return [W, H]; };
  V.ve = function () { can = true; };
  // fitBox: khung dang can vua man hinh; tuDong: con giu che do vua khung (chua keo, phong)
  var fitBox = null, tuDong = false;
  function apFit() {
    var b = fitBox || khungGoi; if (!b) return;
    var w = Math.max(1, b[2] - b[0]), h = Math.max(1, b[3] - b[1]);
    V.cx = (b[0] + b[2]) / 2; V.cy = (b[1] + b[3]) / 2;
    if (W < 50 || H < 50) return;
    var le = V.le || {}, nho = H <= 400, top = nho ? 10 : (le.t != null ? le.t : 60), bot = nho ? 10 : (le.b != null ? le.b : 70), ph = W > 500 ? (le.p || 0) : 0;
    var mw = Math.max(W * 0.9, W - 40) - ph, mh = Math.max(40, H - top - bot);
    V.s = Math.min(mw / w, mh / h);
    V.cy -= (bot - top) / 2 / V.s; V.cx += ph / 2 / V.s;
    can = true;
  }
  V.toanBo = function (b) {
    b = b || khungGoi; if (!b) return;
    fitBox = b; tuDong = true; apFit(); if (V.onMove) V.onMove();
  };
  V.boTuDong = function () { tuDong = false; };
  V.den = function (x, y, s) { tuDong = false; V.cx = x; V.cy = y; if (s) V.s = s; can = true; };
  function giao(b, v) { return !(b[2] < v[0] || b[0] > v[2] || b[3] < v[1] || b[1] > v[3]); }
  function vung() { var a = V.toWorld(0, H), b = V.toWorld(W, 0); return [a[0], a[1], b[0], b[1]]; }
  V.vung = vung;

  // ---- nen Google ----
  // anh 256 px (ve tinh) hoac 512 px (scale=2: duong, nhan), chon muc zoom theo diem anh that cua man hinh (dpr)
  var oNen = new Map(), oThieu = new Map(), diemNen = 0, NGAN_DIEM = 36e6;
  V.loiNen = 0;
  V.coTile = {};
  function boBot() {
    while (diemNen > NGAN_DIEM && oNen.size) {
      var k = oNen.keys().next().value, im = oNen.get(k); oNen.delete(k);
      diemNen -= im._px || 0; im.onload = im.onerror = null; im.src = '';
    }
  }
  function urlTile(t, z, x, y) {
    return 'https://mt' + ((x + y) % 4) + '.google.com/vt/lyrs=' + t + '&x=' + x + '&y=' + y + '&z=' + z + '&hl=vi' + (t === 's' ? '' : '&scale=2');
  }
  function tile(z, x, y, t, chiXem) {
    var k = t + z + '/' + x + '/' + y, im = oNen.get(k);
    if (im) { oNen.delete(k); oNen.set(k, im); return im; }
    if (chiXem) return null;
    var th = oThieu.get(k); if (th && Date.now() - th < 60000) return null;
    im = new Image();
    im.onload = function () {
      V.loiNen = 0; oThieu.delete(k); im._px = im.naturalWidth * im.naturalHeight; diemNen += im._px;
      V.coTile[t] = im.naturalWidth; can = true; boBot();
    };
    im.onerror = function () { if (z <= 17) V.loiNen++; oNen.delete(k); oThieu.set(k, Date.now()); can = true; };
    im.src = urlTile(t, z, x, y);
    oNen.set(k, im);
    return im;
  }
  V._nenTk = function () { return { so: oNen.size, diem: diemNen, thieu: oThieu.size }; };
  // ---- nen offline (goi da tai hoac nhap, luu trong may) ----
  V.goiNen = [];
  var oOff = new Map();
  function lat2y(lat, z) { var r = lat * Math.PI / 180; return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * Math.pow(2, z); }
  function lon2x(lon, z) { return (lon + 180) / 360 * Math.pow(2, z); }
  V.lat2y = lat2y; V.lon2x = lon2x;
  function goiCua(z, x, y) {
    return V.goiNen.filter(function (g) {
      if (z < g.zMin || z > g.zMax || !g.bb) return false;
      return x >= Math.floor(lon2x(g.bb[0], z)) && x <= Math.floor(lon2x(g.bb[2], z)) && y >= Math.floor(lat2y(g.bb[3], z)) && y <= Math.floor(lat2y(g.bb[1], z));
    });
  }
  function tileOff(z, x, y, chiXem) {
    var k = z + '/' + x + '/' + y, e = oOff.get(k);
    if (e) { oOff.delete(k); oOff.set(k, e); return e.im; }
    if (chiXem) return null;
    var ds = goiCua(z, x, y); e = { im: null };
    oOff.set(k, e);
    if (oOff.size > 400) { var dau = oOff.keys().next().value, d = oOff.get(dau); if (d && d.url) URL.revokeObjectURL(d.url); oOff.delete(dau); }
    (function thu(i) {
      if (i >= ds.length || typeof Kho === 'undefined') return;
      Kho.lay('nenO', ds[i].id + '/' + k).then(function (r) {
        if (!r || !r.b) { thu(i + 1); return; }
        var im = new Image(); e.url = URL.createObjectURL(r.b);
        im.onload = function () { e.im = im; can = true; };
        im.src = e.url;
      }).catch(function () { });
    })(0);
    return null;
  }
  V.xoaNhoOff = function () { oOff.forEach(function (d) { if (d.url) URL.revokeObjectURL(d.url); }); oOff.clear(); can = true; };
  V.dungOffline = function () { return V.nen === 'offline' || (V.nen !== 'khong' && V.goiNen.length > 0 && (V.loiNen >= 4 || (typeof navigator !== 'undefined' && navigator.onLine === false))); };
  function san(im) { return im && im.complete && im.naturalWidth; }
  // muc zoom cho 1 lop: anh co kich thuoc px, can mat do >= diem anh man hinh
  function zLop(c0, px, zMax) {
    var mpp = 1 / V.s / dpr, z = Math.round(Math.log2(156543.03392 * Math.cos(c0 * Math.PI / 180) * (256 / px) / mpp));
    return Math.max(3, Math.min(zMax, z));
  }
  V._zLop = zLop;
  function veLop(cs, z, lay, toiDa, gx, gy, ktt) {
    var x0, x1, y0, y1;
    for (var lap = 0; lap < 6; lap++) {
      x0 = Infinity; x1 = -Infinity; y0 = Infinity; y1 = -Infinity;
      cs.forEach(function (q) { var a = lon2x(q[1], z), b = lat2y(q[0], z); x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); });
      x0 = Math.floor(x0); x1 = Math.floor(x1); y0 = Math.floor(y0); y1 = Math.floor(y1);
      if ((x1 - x0 + 1) * (y1 - y0 + 1) <= toiDa) break; z--;
    }
    var nho = {};
    function goc(zz, x, y) {
      var kk = zz + ',' + x + ',' + y; if (nho[kk]) return nho[kk];
      var n = Math.pow(2, zz), lon = x / n * 360 - 180, lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n))) * 180 / Math.PI;
      var e = VN2000.wgs2vn(lat, lon, ktt); return (nho[kk] = V.toScr(e[0] - gx, e[1] - gy));
    }
    function dat(im, zz, X, Y, sx, sy, sw) {
      // ve phan [sx,sy,sw] (ty le 0..1) cua anh o (zz,X,Y) vao o dich (z,..)
      var p0 = goc(zz, X, Y), p1 = goc(zz, X + 1, Y), p2 = goc(zz, X, Y + 1), k = im.naturalWidth;
      ctx.setTransform(dpr * (p1[0] - p0[0]) / k, dpr * (p1[1] - p0[1]) / k, dpr * (p2[0] - p0[0]) / k, dpr * (p2[1] - p0[1]) / k, dpr * p0[0], dpr * p0[1]);
      if (sw === 1) ctx.drawImage(im, 0, 0, k + 0.6, k + 0.6);
      else ctx.drawImage(im, sx * k, sy * k, sw * k, sw * k, 0, 0, k + 0.6, k + 0.6);
    }
    var thieu = 0;
    for (var X = x0; X <= x1; X++) for (var Y = y0; Y <= y1; Y++) {
      var im = lay(z, X, Y, false);
      if (san(im)) { dat(im, z, X, Y, 0, 0, 1); continue; }
      thieu++;
      // tam thoi (hoac khi muc zoom nay khong co anh): lay anh muc thap hon, phong to
      for (var d = 1; d <= 4; d++) {
        var m = 1 << d, PX = Math.floor(X / m), PY = Math.floor(Y / m), pa = lay(z - d, PX, PY, true);
        if (!san(pa) && lay.mang && d <= 2 && im === null) pa = lay(z - d, PX, PY, false);
        if (san(pa)) { dat(pa, z, X, Y, (X - PX * m) / m, (Y - PY * m) / m, 1 / m); break; }
      }
    }
    return { z: z, so: (x1 - x0 + 1) * (y1 - y0 + 1), thieu: thieu };
  }
  function veNen() {
    var g = V.goi; if (!g || V.nen === 'khong' || !g.ktt) return;
    var off = V.dungOffline();
    if (off && !V.goiNen.length) return;
    var gx = g.goc[0], gy = g.goc[1], ktt = g.ktt, t = V.nen === 've_tinh' ? 's' : V.nen === 'lai' ? 'y' : 'm';
    var v = vung(), c = VN2000.vn2wgs(gx + (v[0] + v[2]) / 2, gy + (v[1] + v[3]) / 2, ktt);
    if (!isFinite(c[0]) || c[0] < -80 || c[0] > 80) return;
    var cs = [[v[0], v[1]], [v[2], v[1]], [v[0], v[3]], [v[2], v[3]]].map(function (q) { return VN2000.vn2wgs(gx + q[0], gy + q[1], ktt); });
    var toiDa = Math.ceil(W * H * dpr * dpr / 65536 * 2.2) + 40, kq = [];
    function lopMang(tt) { var f = function (z, x, y, cx) { return tile(z, x, y, tt, cx); }; f.mang = true; return f; }
    ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    if (off) {
      var zMax = -1, zMin = 99;
      V.goiNen.forEach(function (q) { zMax = Math.max(zMax, q.zMax); zMin = Math.min(zMin, q.zMin); });
      var zo = zLop(c[0], 256, zMax);
      if (zo >= zMin) kq.push(veLop(cs, zo, tileOff, toiDa, gx, gy, ktt));
    } else if (t === 's') {
      kq.push(veLop(cs, zLop(c[0], 256, 20), lopMang('s'), toiDa, gx, gy, ktt));
    } else if (t === 'y') {
      // lai: anh ve tinh net theo diem anh, cong them lop nhan (lyrs=h) 512 px de chu doc duoc
      kq.push(veLop(cs, zLop(c[0], 256, 20), lopMang('s'), toiDa, gx, gy, ktt));
      kq.push(veLop(cs, zLop(c[0], V.coTile.h || 512, 20), lopMang('h'), toiDa, gx, gy, ktt));
    } else {
      kq.push(veLop(cs, zLop(c[0], V.coTile.m || 512, 21), lopMang('m'), toiDa, gx, gy, ktt));
    }
    ctx.restore();
    V._nenLan = kq;
  }
  V.zNen = function () {
    var g = V.goi; if (!g || !g.ktt) return 17;
    var v = vung(), c = VN2000.vn2wgs(g.goc[0] + (v[0] + v[2]) / 2, g.goc[1] + (v[1] + v[3]) / 2, g.ktt);
    return Math.max(3, Math.min(20, Math.round(Math.log2(156543.03392 * Math.cos(c[0] * Math.PI / 180) * V.s))));
  };

  // ---- ve chu ----
  function font(o, px) {
    var fam = o.ff === 's' ? '"Times New Roman",Times,serif' : o.fn === 'n' ? '"Arial Narrow","Roboto Condensed",Arial,sans-serif' : 'Arial,Roboto,sans-serif';
    return (o.it ? 'italic ' : '') + (o.bd ? 'bold ' : '') + px.toFixed(1) + 'px ' + fam;
  }
  function veChu(v) {
    if (!V.hienChu) return;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (var i = 0; i < chu.length; i++) {
      var o = chu[i];
      var hp = o.h * V.s; if (hp < 3.5 || hp > 2000) continue;
      if (!giao(o._b, v)) continue;
      var m = o.m || o.p, q = V.toScr(m[0], m[1]), px = hp * 1.35;
      ctx.font = font(o, px);
      var w0 = ctx.measureText(o.t).width, sx = 1;
      if (o.L && w0 > 0) sx = Math.max(0.4, Math.min(2.5, o.L * V.s / w0));
      ctx.setTransform(dpr, 0, 0, dpr, dpr * q[0], dpr * q[1]);
      if (o.a) ctx.rotate(-o.a * Math.PI / 180);
      if (sx !== 1) ctx.scale(sx, 1);
      ctx.fillStyle = mau(o.c);
      ctx.fillText(o.t, 0, 0);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function datThe() { ctx.setTransform(dpr * V.s, 0, 0, -dpr * V.s, dpr * (W / 2 - V.cx * V.s), dpr * (H / 2 + V.cy * V.s)); }
  function veHatch(v) {
    for (var i = 0; i < hatch.length; i++) {
      var o = hatch[i]; if (!giao(o._b, v)) continue;
      var P = new Path2D(), p = o.p, r = o.r || [2], b = o._b;
      for (var k = 0; k < r.length; k++) {
        var a0 = r[k], a1 = k + 1 < r.length ? r[k + 1] : p.length;
        if (a1 - a0 < 6) continue; P.moveTo(p[a0], p[a0 + 1]); for (var j = a0 + 2; j < a1; j += 2) P.lineTo(p[j], p[j + 1]); P.closePath();
      }
      ctx.save(); datThe(); ctx.clip(P, 'evenodd');
      ctx.strokeStyle = mau(o.c); ctx.lineWidth = 1 / V.s;
      var ox = p[0], oy = p[1];
      (o.ho || []).forEach(function (f) {
        var ca = Math.cos(f.a), sa = Math.sin(f.a), nx = -sa, ny = ca, d = Math.abs(f.ox * nx + f.oy * ny);
        if (!(d > 0)) return;
        if (d * V.s < 2.5) { ctx.globalAlpha = 0.25; ctx.fillStyle = mau(o.c); ctx.fill(P, 'evenodd'); ctx.globalAlpha = 1; return; }
        var cs = [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]]], t0 = Infinity, t1 = -Infinity, u0 = Infinity, u1 = -Infinity;
        cs.forEach(function (c) { var dx = c[0] - ox, dy = c[1] - oy, t = dx * nx + dy * ny, u = dx * ca + dy * sa; t0 = Math.min(t0, t); t1 = Math.max(t1, t); u0 = Math.min(u0, u); u1 = Math.max(u1, u); });
        var k0 = Math.ceil(t0 / d), k1 = Math.floor(t1 / d); if (k1 - k0 > 4000) return;
        var L = new Path2D();
        for (var kk = k0; kk <= k1; kk++) { var bx = ox + nx * kk * d, by = oy + ny * kk * d; L.moveTo(bx + ca * u0, by + sa * u0); L.lineTo(bx + ca * u1, by + sa * u1); }
        if (f.n && f.n.length) ctx.setLineDash(f.n.map(function (x) { return Math.max(Math.abs(x), 1 / V.s); })); else ctx.setLineDash([]);
        ctx.stroke(L);
      });
      ctx.restore();
    }
  }
  function veNhom(v) {
    datThe();
    var s = V.s;
    for (var i = 0; i < nhom.length; i++) {
      var c = nhom[i]; if (!giao(c.b, v)) continue;
      for (var j = 0; j < c.g.length; j++) {
        var g = c.g[j];
        if (g.loai === 'f') { ctx.fillStyle = mau(g.c); ctx.fill(g.P, 'evenodd'); }
        else if (g.loai === 'm') { ctx.fillStyle = V.nenSang ? '#FFFFFF' : (V.goi.cad && V.goi.cad.nen) || '#000000'; if (V.nen === 'khong') ctx.fill(g.P); }
        else {
          ctx.strokeStyle = mau(g.c);
          ctx.lineWidth = Math.max(g.w * (V.netDay || 1) / s, g.ww || 0);
          var d = DASH[g.ls]; ctx.setLineDash(d ? d.map(function (x) { return x / s; }) : []);
          ctx.stroke(g.P);
        }
      }
    }
    ctx.setLineDash([]);
    emf.forEach(function (o) { if (!giao(o._b, v)) return; var P = new Path2D(); themPath(P, { k: 'v', p: o.p }); ctx.strokeStyle = '#888'; ctx.lineWidth = 1 / s; ctx.stroke(P); });
  }
  function veHet() {
    can = false;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    var nenMau = V.nen === 'khong' ? (V.nenSang ? '#FFFFFF' : ((V.goi && V.goi.cad && V.goi.cad.nen) || '#000000')) : (V.nen === 'duong' ? '#f2efe9' : '#1b1b1b');
    ctx.fillStyle = nenMau; ctx.fillRect(0, 0, cv.width, cv.height);
    veNen();
    // do dam duoi 100%: phu trang len nen, net ban ve ve sau nen van ro
    if (V.nen !== 'khong' && V.nenMo < 1) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = 'rgba(255,255,255,' + (1 - V.nenMo).toFixed(3) + ')'; ctx.fillRect(0, 0, cv.width, cv.height); }
    if (V.goi) {
      var v = vung();
      veNhom(v); veHatch(v);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); veChu(v);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    V.phu.forEach(function (f) { try { ctx.save(); f(ctx, V); ctx.restore(); } catch (e) { console.error(e); } });
  }
  function vong() {
    if (cv.clientWidth !== W || cv.clientHeight !== H || Math.min(window.devicePixelRatio || 1, 3) !== dpr) coLai();
    if (can) veHet(); requestAnimationFrame(vong);
  }
  function coLai() {
    var W0 = W, H0 = H;
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = Math.max(1, Math.round(W * dpr)); cv.height = Math.max(1, Math.round(H * dpr)); can = true;
    if (tuDong || !(V.s > 0) || W0 < 50 || H0 < 50) { if (fitBox || khungGoi) { apFit(); tuDong = true; } }
  }
  V.cv = function () { return cv; };
  V.dpr = function () { return dpr; };

  // ---- thao tac cham ----
  function ganSuKien() {
    var ptr = new Map(), batDau = null, keo = false, pinch = null, hen = null, lanCham = 0;
    function pos(e) { var r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    cv.addEventListener('pointerdown', function (e) {
      cv.setPointerCapture(e.pointerId);
      var p = pos(e); ptr.set(e.pointerId, p);
      if (ptr.size === 1) {
        batDau = { p: p, t: Date.now(), cx: V.cx, cy: V.cy }; keo = false;
        clearTimeout(hen);
        hen = setTimeout(function () { if (!keo && ptr.size === 1 && V.onLong) { keo = true; var w = V.toWorld(p[0], p[1]); V.onLong(w[0], w[1], p[0], p[1]); } }, 600);
      } else if (ptr.size === 2) {
        clearTimeout(hen); keo = true;
        var a = Array.from(ptr.values()); pinch = { d: Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]), m: [(a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2], s: V.s, cx: V.cx, cy: V.cy };
      }
    });
    cv.addEventListener('pointermove', function (e) {
      if (!ptr.has(e.pointerId)) return;
      var p = pos(e); ptr.set(e.pointerId, p);
      if (ptr.size === 1 && batDau) {
        var dx = p[0] - batDau.p[0], dy = p[1] - batDau.p[1];
        if (!keo && Math.hypot(dx, dy) > 8) { keo = true; clearTimeout(hen); }
        if (keo && !pinch) { if (V.onKeo) V.onKeo(); tuDong = false; V.cx = batDau.cx - dx / V.s; V.cy = batDau.cy + dy / V.s; can = true; if (V.onMove) V.onMove(); }
      } else if (ptr.size === 2 && pinch) {
        var a = Array.from(ptr.values()), d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]), m = [(a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2];
        var ns = Math.max(1e-4, Math.min(2000, pinch.s * d / Math.max(1, pinch.d)));
        var wx = pinch.cx + (pinch.m[0] - W / 2) / pinch.s, wy = pinch.cy - (pinch.m[1] - H / 2) / pinch.s;
        if (V.onKeo) V.onKeo(); tuDong = false; V.s = ns; V.cx = wx - (m[0] - W / 2) / ns; V.cy = wy + (m[1] - H / 2) / ns; can = true; if (V.onMove) V.onMove();
      }
    });
    function het(e) {
      if (!ptr.has(e.pointerId)) return;
      var p = ptr.get(e.pointerId); ptr.delete(e.pointerId);
      clearTimeout(hen);
      if (ptr.size === 0) {
        if (!keo && batDau && Date.now() - batDau.t < 500) {
          var now = Date.now();
          if (now - lanCham < 300 && !V.cheDoBan) { zoomTai(p, 2); lanCham = 0; }
          else { lanCham = now; var w = V.toWorld(p[0], p[1]); if (V.onTap) V.onTap(w[0], w[1], p[0], p[1]); }
        }
        pinch = null; batDau = null;
      } else if (ptr.size === 1) {
        var q = Array.from(ptr.values())[0]; batDau = { p: q, t: 0, cx: V.cx, cy: V.cy }; pinch = null;
      }
    }
    cv.addEventListener('pointerup', het); cv.addEventListener('pointercancel', het);
    cv.addEventListener('wheel', function (e) { e.preventDefault(); zoomTai(pos(e), Math.pow(1.0015, -e.deltaY)); }, { passive: false });
    window.addEventListener('resize', coLai);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', coLai);
    if (window.ResizeObserver) new ResizeObserver(coLai).observe(cv);
  }
  function zoomTai(p, k) {
    tuDong = false; var w = V.toWorld(p[0], p[1]); V.s = Math.max(1e-4, Math.min(2000, V.s * k));
    V.cx = w[0] - (p[0] - W / 2) / V.s; V.cy = w[1] + (p[1] - H / 2) / V.s; can = true; if (V.onMove) V.onMove();
  }
  V.zoom = function (k) { zoomTai([W / 2, H / 2], k); };

  // tim dinh gan nhat (bat diem)
  V.timDinh = function (px, py, tol, them) {
    tol = tol || 16;
    var w = V.toWorld(px, py), r = tol / V.s, best = null, bd = r * r;
    function xet(x, y) { var dx = x - w[0], dy = y - w[1], d = dx * dx + dy * dy; if (d < bd) { bd = d; best = [x, y]; } }
    if (V.goi) {
      var ds = V.goi.doiTuong;
      for (var i = 0; i < ds.length; i++) {
        var o = ds[i], b = o._b;
        if (!b || o.k === 't' || o.k === 'vp' || (o.md || 0) !== V.model || V.lopAn[o.l]) continue;
        if (b[0] - r > w[0] || b[2] + r < w[0] || b[1] - r > w[1] || b[3] + r < w[1]) continue;
        for (var j = o.k === 'h' ? 2 : 0; j < o.p.length; j += 2) xet(o.p[j], o.p[j + 1]);
      }
    }
    (them || []).forEach(function (q) { xet(q[0], q[1]); });
    return best;
  };

  V.khoiDong = function (canvas) {
    cv = canvas; ctx = cv.getContext('2d', { alpha: false });
    coLai(); ganSuKien(); requestAnimationFrame(vong);
  };
  return V;
})();
