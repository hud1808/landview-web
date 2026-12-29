// Cong cu ve vao ban ve: duong, vung, chu nhat, tron, chu; bat diem, nhap canh, giao hoi, song song, sua dinh bang keo tha.
// A: cac ham va bien cua app.js (xem cho goi CongCuVe trong app.js)
function CongCuVe(A) {
  'use strict';
  var $ = A.$, H = HINH, C = {};
  var KIEU = [['duong', 'Đường'], ['vung', 'Vùng'], ['cn', 'Chữ nhật'], ['tron', 'Tròn'], ['chu', 'Chữ']];
  var BAT = [['dinh', 'Đỉnh'], ['giao', 'Giao điểm'], ['giua', 'Giữa cạnh'], ['vuong', 'Vuông góc'], ['canh', 'Trên cạnh']];
  var TEN_BAT = { dinh: 'Đỉnh', giao: 'Giao điểm', giua: 'Giữa cạnh', vuong: 'Vuông góc', canh: 'Trên cạnh' };
  var T = null, S = null, cho = null, vua = [], vg = false, tamMo = false, K = null;
  function cs() { return A.cd().ve || {}; }
  function luuCs(k, v) { var c = cs(); c[k] = v; A.luuCd('ve', c); }
  function kieuBat() { var b = cs().bat || {}, r = {}; BAT.forEach(function (x) { r[x[0]] = b[x[0]] !== false; }); return r; }
  function hienKt() { return cs().kt !== false; }
  // trong tam vung de dat chu; hinh lom ma trong tam roi ra ngoai thi lay giua khung
  function tamVung(p) { var b = V.bb(p), a = 0, x = 0, y = 0, n = p.length, ox = p[0], oy = p[1]; for (var i = 0; i < n; i += 2) { var j = (i + 2) % n, k = (p[i] - ox) * (p[j + 1] - oy) - (p[j] - ox) * (p[i + 1] - oy); a += k; x += (p[i] + p[j] - 2 * ox) * k; y += (p[i + 1] + p[j + 1] - 2 * oy) * k; } if (Math.abs(a) > 1e-9) { x = ox + x / 3 / a; y = oy + y / 3 / a; if (H.trong(p, x, y)) return [x, y]; } return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; }
  function ve() { V.ve(); }
  function m2(v) { return A.so(v, 2) + ' m²'; }
  function m1(v) { return A.so(v, 2) + ' m'; }
  function cachP(a, b) { return Math.hypot(b[0] - a[0], b[1] - a[1]); }
  function P(p, i) { i = i < 0 ? p.length / 2 + i : i; return [p[2 * i], p[2 * i + 1]]; }
  function laGoc(d) { return !!(d && d._o); } // hinh muon tu doi tuong goc cua ban ve (js/sua.js)
  function tenHinh(d) { return d.ten || (d.loai === 'tron' ? 'Hình tròn' : d.loai === 'chu' ? 'Chữ' : d.dong ? 'Vùng' : 'Đường'); }
  function kichThuoc(d) {
    if (d.loai === 'tron') return { lon: A.so(d.r, 2) + '<small>m</small>', phu: 'Bán kính. Diện tích ' + m2(Math.PI * d.r * d.r) + ', chu vi ' + m1(2 * Math.PI * d.r) };
    if (d.loai === 'khoi') return { lon: '', phu: '' };
    if (d.loai === 'chu') return { lon: '', phu: '"' + d.t + '", cao ' + m1(d.h) };
    var n = d.p.length / 2;
    return d.dong ? { lon: A.so(A.dienTich(d.p), 2) + '<small>m²</small>', phu: 'Chu vi ' + m1(A.dai(d.p, true)) + ', ' + n + ' đỉnh' } : { lon: A.so(A.dai(d.p), 2) + '<small>m</small>', phu: n + ' đỉnh' };
  }

  // ---------- bat diem ----------
  function doanHinh(tru) { var r = []; A.ds().forEach(function (d) { if (d === tru || d.loai) return; r = r.concat(H.doanCua(d.p, d.dong)); }); return r; }
  // tra ve {x, y, kieu}; tu: diem truoc (de tim chan vuong goc); tru: hinh dang sua
  function bat(x, y, tu, tru, nhe) {
    var r = 20 / V.s, ds = V.doanGan(x, y, r).concat(doanHinh(tru)), dp = A.diemPhu(tru), bo = K && K.t.k === 'tam' ? K.t.i : -1;
    if (T) for (var i = 0; i < T.p.length / 2; i++) if (i !== bo) dp.push(P(T.p, i));
    var k = H.bat(x, y, r, ds, { kieu: kieuBat(), diem: dp, tu: tu, ngan: 24 / V.s });
    if (k && !nhe) A.chop(k.x, k.y, TEN_BAT[k.kieu]);
    return k || { x: x, y: y, kieu: '' };
  }

  // ---------- ve moi ----------
  C.vao = function () { T = { k: cs().k || 'duong', p: [], c: A.mau() }; cho = null; vua = []; vg = false; bang(); };
  C.ra = function () {
    if (T && !cho && (T.k === 'duong' || T.k === 'vung') && T.p.length >= (T.k === 'vung' ? 6 : 4)) { luuTam(T.k === 'vung'); A.tb('Đã lưu hình đang vẽ'); }
    T = null; S = null; cho = null; K = null; V.truDt = null;
    if (tamMo && A.hienTam()) A.batTam(); tamMo = false;
  };
  C.dangVe = function () { return T; };
  C.dangSua = function () { return S; };
  C.boSua = function () { S = null; K = null; V.truDt = null; };
  function huongDan() {
    if (cho) return cho.nhac;
    var n = T.p.length / 2;
    if (T.k === 'chu') return 'Chạm vào chỗ đặt chữ';
    if (T.k === 'tron') return n ? 'Chạm một điểm trên đường tròn, hoặc bấm Bán kính' : 'Chạm vào tâm';
    if (T.k === 'cn') return n === 0 ? 'Chạm hai đầu của một cạnh' : n === 1 ? 'Chạm đầu còn lại của cạnh' : 'Cạnh dài ' + m1(cachP(P(T.p, 0), P(T.p, 1))) + '. Chạm để lấy bề rộng';
    if (!n) return 'Chạm để đặt điểm. Kéo lại điểm vừa đặt nếu lệch';
    var s = n + ' điểm'; if (n >= 2) s += ', cạnh cuối ' + m1(cachP(P(T.p, -2), P(T.p, -1))) + ', dài ' + m1(A.dai(T.p));
    if (T.k === 'vung' && n >= 3) s = n + ' điểm, cạnh cuối ' + m1(cachP(P(T.p, -2), P(T.p, -1))) + ', diện tích ' + m2(A.dienTich(T.p));
    return s;
  }
  function hangMau(c) { return '<div class="hangMau">' + A.MAU.map(function (m, i) { return '<button class="mau' + (m === c ? ' on' : '') + '" data-mau="' + i + '" style="background:' + m + '" aria-label="Màu ' + (i + 1) + '"></button>'; }).join('') + '</div>'; }
  function bang() {
    var b = kieuBat(), n = T.p.length / 2, co = T.k === 'duong' || T.k === 'vung';
    var dau = '<div class="doan nho kieuVe">' + KIEU.map(function (k) { return '<button data-kieu="' + k[0] + '"' + (T.k === k[0] ? ' class="bat"' : '') + '>' + k[1] + '</button>'; }).join('') + '</div><div class="td2">' + A.esc(huongDan()) + '</div>';
    var than = '<div class="nhanNho">Màu nét</div>' + hangMau(T.c) + '<div class="nhanNho">Bắt điểm</div><div class="chip">' + BAT.map(function (k) { return '<button data-bat="' + k[0] + '"' + (b[k[0]] ? ' class="bat"' : '') + '>' + k[1] + '</button>'; }).join('') + '</div>' +
      '<ul class="dsNho"><li class="lenh" data-l="gh"><i data-ic="dt"></i>Giao hội từ 2 điểm (đo thước dây, laser)</li><li class="lenh" data-l="xy"><i data-ic="toaDo"></i>Thêm điểm theo tọa độ X Y</li>' +
      (A.gps() ? '<li class="lenh" data-l="gps"><i data-ic="gps"></i>Thêm điểm tại vị trí GPS</li>' : '') +
      '<li class="lenh" data-l="kt"><i data-ic="do"></i>' + (hienKt() ? 'Ẩn' : 'Hiện') + ' kích thước cạnh trên bản vẽ</li></ul>';
    var nut = cho ? [['Hủy bước này', function () { cho = null; bang(); ve(); }, 'p', 'dong']] : [
      ['Lùi', lui, 'p', 'lui'],
      T.k === 'tron' && n ? ['Bán kính', nhapCanh, 'p', 'do'] : ['Nhập cạnh', nhapCanh, 'p', 'do'],
      ['Vuông góc', function () { vg = !vg; bang(); }, vg ? 'on' : 'p', 'vuong'],
      ['Chấm tâm', chamTam, A.hienTam() ? 'on' : 'p', 'tam']];
    if (!cho) nut.push(co ? ['Lưu', function () { xong(); }, '', 'xong'] : ['Thoát', A.thoat, 'p', 'dong']);
    A.sheet({ loai: 've', dau: dau, than: than, nut: nut, sau: function (e) {
      $('tcNoiDung').querySelectorAll('[data-kieu]').forEach(function (x) { x.onclick = function () { doiKieu(x.dataset.kieu); }; });
      e.querySelectorAll('[data-mau]').forEach(function (x) { x.onclick = function () { T.c = A.MAU[+x.dataset.mau]; A.mau(T.c); bang(); ve(); }; });
      e.querySelectorAll('[data-bat]').forEach(function (x) { x.onclick = function () { var c = cs().bat || {}; c[x.dataset.bat] = !kieuBat()[x.dataset.bat]; luuCs('bat', c); bang(); }; });
      e.querySelectorAll('[data-l]').forEach(function (x) { x.onclick = function () { lenh(x.dataset.l); }; });
    } });
  }
  function doiKieu(k) {
    // doi duong <-> vung giu diem dang ve
    if (!((k === 'duong' || k === 'vung') && (T.k === 'duong' || T.k === 'vung'))) T.p = [];
    T.k = k; cho = null; luuCs('k', k); bang(); ve();
  }
  function lenh(l) {
    A.datCao(false);
    if (l === 'kt') { luuCs('kt', !hienKt()); bang(); ve(); }
    else if (l === 'xy') A.nhapToaDo('Thêm điểm theo tọa độ', function (p) { hienDiem(p); datDiem(p); });
    else if (l === 'gps') { var g = A.gps(); if (g) datDiem([g.x, g.y]); }
    else if (l === 'gh') { cho = { k: 'gh', d: [], nhac: 'Giao hội: chạm điểm biết thứ nhất' }; bang(); }
  }
  function hienDiem(p) { var q = V.toScr(p[0], p[1]), k = V.kichThuoc(); if (q[0] < 0 || q[1] < 0 || q[0] > k[0] || q[1] > k[1]) V.den(p[0], p[1]); }
  function lui() {
    if (T.p.length) T.p.splice(-2, 2);
    else if (vua.length) {
      // het diem: mo lai hinh vua luu
      var d = vua.pop(); A.xoa(d);
      if (!d.loai) { T.k = d.kieu0 === 'cn' ? 'cn' : d.dong ? 'vung' : 'duong'; T.p = d.kieu0 === 'cn' ? d.p.slice(0, 4) : d.p.slice(); T.c = d.c; }
    } else A.tb('Không còn gì để lùi');
    bang(); ve();
  }
  function luu(d) { d.c = T.c; vua.push(d); A.luu(d); }
  function luuTam(dong) { luu({ p: T.p.slice(), dong: dong }); T.p = []; }
  function xong(dong) {
    var v = dong || T.k === 'vung', n = T.p.length / 2;
    if (!n) { A.thoat(); return; }
    if (n < (v ? 3 : 2)) { A.tb(v ? 'Vùng cần ít nhất 3 điểm' : 'Đường cần ít nhất 2 điểm'); return; }
    var t = v ? 'Đã lưu vùng ' + m2(A.dienTich(T.p)) : 'Đã lưu đường ' + m1(A.dai(T.p)); luuTam(v); A.tb(t); bang(); ve();
  }
  // them 1 diem da chot vao hinh dang ve
  function datDiem(q) {
    var n = T.p.length / 2, a;
    if (T.k === 'chu') { nhapChu({ p: [q[0], q[1]], t: '', h: cs().h || 1 }, function (d) { luu({ p: d.p, loai: 'chu', t: d.t, h: d.h }); bang(); ve(); }); return; }
    if (n && cachP(P(T.p, -1), q) < 1e-4) return;
    if (T.k === 'tron') {
      if (!n) T.p = [q[0], q[1]];
      else { a = cachP(P(T.p, 0), q); luu({ p: T.p.slice(0, 2), loai: 'tron', r: a }); T.p = []; A.tb('Đã lưu hình tròn, bán kính ' + m1(a)); }
    } else if (T.k === 'cn' && n === 2) {
      var r = H.chuNhat(P(T.p, 0), P(T.p, 1), q); if (!r) { A.tb('Chạm lệch khỏi cạnh để lấy bề rộng'); return; }
      luu({ p: r, dong: true, kieu0: 'cn' }); T.p = []; A.tb('Đã lưu chữ nhật ' + A.so(cachP([r[0], r[1]], [r[2], r[3]]), 2) + ' x ' + m1(cachP([r[2], r[3]], [r[4], r[5]])));
    } else {
      // cham lai diem dau: khep vung
      if ((T.k === 'duong' || T.k === 'vung') && n >= 3 && cachP(P(T.p, 0), q) < 1e-3) { xong(true); return; }
      T.p.push(q[0], q[1]);
    }
    bang(); ve();
  }
  function truoc() { return T && T.p.length ? P(T.p, -1) : null; }
  function ep(q) { return vg && T.p.length >= 4 && T.k !== 'tron' && T.k !== 'cn' ? H.epVuong(P(T.p, -2), P(T.p, -1), q) : q; }
  C.cham = function (x, y) {
    var b, q;
    if (cho && cho.k === 'gh') {
      if (cho.d.length < 2) {
        b = bat(x, y); cho.d.push([b.x, b.y]); cho.nhac = 'Giao hội: chạm điểm biết thứ hai';
        if (cho.d.length === 2) { if (cachP(cho.d[0], cho.d[1]) < 1e-3) { cho.d.pop(); A.tb('Hai điểm biết phải khác nhau'); return; } nhapGiaoHoi(); }
        bang(); ve(); return;
      }
      if (!cho.q) { nhapGiaoHoi(); return; }
      q = cho.q[H.ben([cho.d[0][0], cho.d[0][1], cho.d[1][0], cho.d[1][1]], false, x, y) > 0 ? 0 : 1]; cho = null; datDiem(q); return;
    }
    if (cho && cho.k === 'dai') {
      b = bat(x, y, truoc()); q = ep([b.x, b.y]); var t = truoc(), l = cachP(t, q); if (l < 1e-6) return;
      q = [t[0] + (q[0] - t[0]) / l * cho.L, t[1] + (q[1] - t[1]) / l * cho.L]; cho = null; datDiem(q); return;
    }
    b = bat(x, y, truoc()); datDiem(ep([b.x, b.y]));
  };
  function chamTam() {
    if (!A.hienTam()) { A.batTam(); tamMo = true; A.tb('Kéo bản vẽ cho dấu cộng vào đúng chỗ rồi bấm Chấm tâm'); bang(); ve(); return; }
    C.cham(V.cx, V.cy);
  }
  // ---------- nhap so ----------
  function so0(id) { return parseFloat(String($(id).value).trim().replace(',', '.')); }
  function nhapCanh() {
    var n = T.p.length / 2;
    if (T.k === 'chu' || !n) { A.nhapToaDo(T.k === 'tron' ? 'Tâm hình tròn' : 'Điểm đầu', function (p) { hienDiem(p); datDiem(p); }); return; }
    if (T.k === 'tron') { hoiSo('Bán kính (m)', '', function (r) { datDiem([T.p[0] + r, T.p[1]]); }); return; }
    if (T.k === 'cn' && n === 2) { hoiSo('Bề rộng (m)', 'Sau đó chạm về phía cần dựng', function (r) { cho = { k: 'rong', L: r, a: P(T.p, 0), b: P(T.p, 1), nhac: 'Chạm về phía cần dựng, rộng ' + m1(r) }; bang(); }); return; }
    var coTruoc = n >= 2, hg = cs().hg || 'cham'; if (!coTruoc && (hg === 'thang' || hg === 'phai' || hg === 'trai' || hg === 'goc')) hg = 'cham';
    var lc = [['cham', 'Chạm trên bản vẽ để chọn hướng']].concat(coTruoc ? [['thang', 'Thẳng tiếp'], ['phai', 'Vuông góc, rẽ phải'], ['trai', 'Vuông góc, rẽ trái'], ['goc', 'Rẽ theo góc']] : [], [['pv', 'Theo phương vị']]);
    A.hop('<h3>Nhập cạnh</h3><label>Chiều dài (m)</label><input id="ncD" type="text" inputmode="decimal"><label>Hướng</label><select id="ncH">' + lc.map(function (c) { return '<option value="' + c[0] + '"' + (c[0] === hg ? ' selected' : '') + '>' + c[1] + '</option>'; }).join('') + '</select>' +
      '<div id="ncG"><label id="ncGn"></label><input id="ncGo" type="text" inputmode="text" placeholder="90 hoặc 90 30 15"></div><div class="hang"><button class="n p" id="ncHuy">Hủy</button><button class="n" id="ncOk">Thêm cạnh</button></div>', function () {
      function doi() { var h = $('ncH').value; $('ncG').classList.toggle('an', h !== 'goc' && h !== 'pv'); $('ncGn').textContent = h === 'pv' ? 'Phương vị từ hướng Bắc (độ phút giây)' : 'Góc rẽ phải (độ phút giây), số âm là rẽ trái'; }
      $('ncH').onchange = doi; doi(); $('ncHuy').onclick = A.dong; try { $('ncD').focus(); } catch (e) { }
      $('ncOk').onclick = function () {
        var L = so0('ncD'), h = $('ncH').value, g = 0, b = truoc(), q;
        if (!(L > 0)) { A.tb('Nhập chiều dài lớn hơn 0'); return; }
        if (h === 'goc' || h === 'pv') { g = H.docGoc($('ncGo').value); if (!isFinite(g)) { A.tb('Góc chưa đúng, ví dụ 90 hoặc 90 30 15'); return; } }
        luuCs('hg', h); A.dong();
        if (h === 'cham') { cho = { k: 'dai', L: L, nhac: 'Chạm về hướng cần đi, cạnh dài ' + m1(L) }; bang(); ve(); return; }
        if (h === 'pv') q = H.phuongVi(b, L, g); else q = H.reTu(P(T.p, -2), b, L, h === 'phai' ? 90 : h === 'trai' ? -90 : g);
        hienDiem(q); datDiem(q);
      };
    });
  }
  function hoiSo(ten, ghi, xongSo, cu) {
    A.hop('<h3>' + ten + '</h3><input id="hsV" type="text" inputmode="decimal" value="' + (cu != null ? cu : '') + '">' + (ghi ? '<p class="goi">' + ghi + '</p>' : '') + '<div class="hang"><button class="n p" id="hsHuy">Hủy</button><button class="n" id="hsOk">Đồng ý</button></div>', function () {
      $('hsHuy').onclick = A.dong; try { $('hsV').focus(); } catch (e) { }
      $('hsOk').onclick = function () { var v = so0('hsV'); if (!(v > 0)) { A.tb('Nhập số lớn hơn 0'); return; } A.dong(); xongSo(v); };
    });
  }
  function nhapGiaoHoi() {
    var d = cho.d;
    A.hop('<h3>Giao hội từ 2 điểm</h3><p class="goi">Hai điểm biết cách nhau ' + m1(cachP(d[0], d[1])) + '.</p><label>Từ điểm thứ nhất (m)</label><input id="ghA" type="text" inputmode="decimal"><label>Từ điểm thứ hai (m)</label><input id="ghB" type="text" inputmode="decimal"><div class="hang"><button class="n p" id="ghHuy">Hủy</button><button class="n" id="ghOk">Tính điểm</button></div>', function () {
      $('ghHuy').onclick = function () { A.dong(); cho = null; bang(); ve(); };
      $('ghOk').onclick = function () {
        var a = so0('ghA'), b = so0('ghB'), q = H.giaoHoi(d[0], d[1], a, b);
        if (!(a > 0) || !(b > 0)) { A.tb('Nhập đủ 2 khoảng cách'); return; }
        if (!q) { A.tb('Hai khoảng cách này không cắt nhau, kiểm tra lại số đo', 3500); return; }
        A.dong(); if (!cho) cho = { k: 'gh', d: d }; cho.q = q; cho.nhac = 'Giao hội: chạm về phía có điểm cần lấy'; bang(); ve();
      };
    });
  }
  function nhapChu(d, xongChu) {
    A.hop('<h3>Chữ trên bản vẽ</h3><label>Nội dung</label><input id="ncT" type="text" value="' + A.esc(d.t) + '"><label>Chiều cao chữ (m)</label><input id="ncC" type="text" inputmode="decimal" value="' + d.h + '"><div class="hang"><button class="n p" id="nkHuy">Hủy</button><button class="n" id="nkOk">Lưu</button></div>', function () {
      $('nkHuy').onclick = A.dong; try { $('ncT').focus(); } catch (e) { }
      $('nkOk').onclick = function () { var t = $('ncT').value.trim(), h = so0('ncC'); if (!t) { A.tb('Chưa có nội dung'); return; } if (!(h > 0)) { A.tb('Chiều cao phải lớn hơn 0'); return; } luuCs('h', h); d.t = t; d.h = h; A.dong(); xongChu(d); };
    });
  }

  // ---------- hinh da luu ----------
  // canh: chi xet net ve; false: xet ca cham vao trong vung
  C.tim = function (x, y, canh) {
    var tol = 14 / V.s, m = null, md = tol;
    A.ds().forEach(function (d) { var c = H.cachHinh(d, x, y); if (d.loai === 'chu') c -= Math.max(0, d.h * d.t.length * 0.3); if (c < md) { md = Math.max(0, c); m = d; } });
    if (!m && !canh) m = A.ds().filter(function (d) { return d.loai === 'tron' ? Math.hypot(x - d.p[0], y - d.p[1]) < d.r : d.dong && H.trong(d.p, x, y); }).pop() || null;
    return m;
  };
  // canh: {ten, L} canh duoc cham, dua chieu dai canh len tren
  C.hien = function (d, canh) {
    var k = kichThuoc(d), ten = tenHinh(d);
    if (canh) { k = { lon: A.so(canh.L, 2) + '<small>m</small>', phu: ten + '. ' + (d.dong ? 'Diện tích ' + m2(A.dienTich(d.p)) + ', chu vi ' + m1(A.dai(d.p, true)) : 'Tổng ' + m1(A.dai(d.p))) + ', ' + d.p.length / 2 + ' đỉnh' }; ten = canh.ten; }
    var than = '<div class="nhanNho">Màu nét</div>' + hangMau(d.c);
    if (!d.loai) {
      than += '<ul class="dsNho">' + H.doanCua(d.p, d.dong).map(function (s, i) { return '<li><span>Cạnh ' + (i + 1) + '-' + ((i + 1) % (d.p.length / 2) + 1) + '</span><b>' + m1(Math.hypot(s[2] - s[0], s[3] - s[1])) + '</b></li>'; }).join('');
      for (var i = 0; i < d.p.length; i += 2) than += '<li><span>Đỉnh ' + (i / 2 + 1) + '</span><b class="mono">' + A.XY(d.p[i], d.p[i + 1]) + '</b></li>';
      than += '</ul>';
    } else than += '<ul class="dsNho"><li><span>' + (d.loai === 'tron' ? 'Tâm' : 'Vị trí') + '</span><b class="mono">' + A.XY(d.p[0], d.p[1]) + '</b></li></ul>';
    var nut = [['Sửa hình', function () { A.vaoSua(d); }, '', 've']];
    if (d.loai !== 'chu') nut.push(['Song song', function () { songSong(d); }, 'p', 'song']);
    nut.push(['Đặt tên', function () { datTen(d); }, 'p', 'ghi'], ['Chép XY', function () { var s = [], g = A.goc(); for (var i = 0; i < d.p.length; i += 2) s.push((i / 2 + 1) + '\t' + A.f3(g[1] + d.p[i + 1]) + '\t' + A.f3(g[0] + d.p[i])); A.chep(s.join('\n')); }, 'p', 'chep'], ['Xóa', function () { xoa(d); }, 'd', 'xoa']);
    A.sheet({ loai: 'hv', dau: '<div class="td1">' + A.esc(ten) + '</div>' + (k.lon ? '<div class="lonSo">' + k.lon + '</div>' : '') + '<div class="td2">' + A.esc(k.phu) + '</div>', than: than, nut: nut, sau: function (e) {
      e.querySelectorAll('[data-mau]').forEach(function (x) { x.onclick = function () { d.c = A.MAU[+x.dataset.mau]; A.ghiLai(d); C.hien(d, canh); ve(); }; });
    } });
  };
  function datTen(d) {
    A.hop('<h3>Tên hình</h3><input id="dtV" type="text" value="' + A.esc(d.ten || '') + '"><div class="hang"><button class="n p" id="dtHuy">Hủy</button><button class="n" id="dtOk">Lưu</button></div>', function () {
      $('dtHuy').onclick = A.dong; $('dtOk').onclick = function () { d.ten = $('dtV').value.trim(); A.dong(); A.ghiLai(d); C.hien(d); ve(); };
    });
  }
  function xoa(d) {
    A.xoa(d); ve();
    A.sheet({ loai: 'daXoa', dau: '<div class="td1">Đã xóa ' + A.esc(tenHinh(d).toLowerCase()) + '</div>', nut: [['Khôi phục', function () { A.luu(d); C.hien(d); }, '', 'lui']] });
  }
  function songSong(d) {
    hoiSo('Khoảng cách song song (m)', 'Sau đó chạm về phía cần dựng', function (k) {
      A.vaoVe(); T.c = d.c; cho = { k: 'song', d: d, L: k, nhac: 'Chạm về phía cần dựng, cách ' + m1(k) }; bang(); ve();
    });
  }
  // cac buoc cho mot lan cham ben: song song, be rong chu nhat
  var chamGoc = C.cham;
  C.cham = function (x, y) {
    if (cho && cho.k === 'rong') { var a = cho.a, b = cho.b, h = H.ben([a[0], a[1], b[0], b[1]], false, x, y) * cho.L, l = cachP(a, b); cho = null; datDiem([b[0] - (b[1] - a[1]) / l * h, b[1] + (b[0] - a[0]) / l * h]); return; }
    if (cho && cho.k === 'song') {
      var d = cho.d, L = cho.L, m;
      if (d.loai === 'tron') { var r = Math.hypot(x - d.p[0], y - d.p[1]) > d.r ? d.r + L : d.r - L; m = r > 0 ? { p: d.p.slice(), loai: 'tron', r: r } : null; }
      else { var q = H.songSong(d.p, d.dong, H.ben(d.p, d.dong, x, y) * L); m = q.length >= 4 && (!d.dong || (A.dienTich(q) > 1e-6 && cungChieu(d.p, q))) ? { p: q, dong: !!d.dong } : null; }
      if (!m) { A.tb('Khoảng cách lớn quá, không dựng được về phía này', 3000); return; }
      cho = null; luu(m); A.tb('Đã dựng hình song song'); bang(); ve(); return;
    }
    chamGoc(x, y);
  };
  function dt2(p) { var s = 0, n = p.length; for (var i = 0; i < n; i += 2) { var j = (i + 2) % n; s += p[i] * p[j + 1] - p[j] * p[i + 1]; } return s; }
  function cungChieu(a, b) { return dt2(a) * dt2(b) > 0; }

  // ---------- sua hinh ----------
  C.sua = function (d) { S = { d: d, i: -1, ls: [], dau: chup(d), doi: d.loai === 'khoi' }; bangSua(); };
  function chup(d) { return JSON.stringify({ p: d.p, r: d.r, t: d.t, h: d.h }); }
  function nho() { S.ls.push(S.dau); if (S.ls.length > 50) S.ls.shift(); }
  function chot() {
    var c = chup(S.d);
    if (c !== S.dau) { var cu = JSON.parse(S.dau); nho(); if (laGoc(S.d)) { S.d = A.goc0.ghi(S.d, cu.p); c = chup(S.d); } else A.ghiLai(S.d); S.dau = c; }
    S.xem = null; bangSua(); ve();
  }
  function luiSua() { if (!S.ls.length) { A.tb('Không còn gì để lùi'); return; } var c = S.ls.pop(); if (laGoc(S.d)) S.d = A.goc0.lui(S.d); else { Object.assign(S.d, JSON.parse(c)); A.ghiLai(S.d); } S.dau = chup(S.d); S.i = -1; bangSua(); ve(); }
  function bangSua() {
    var d = S.d, k = kichThuoc(d), n = d.p.length / 2, nut = [['Lùi', luiSua, 'p', 'lui']];
    if (d.loai === 'chu') nut.push(['Sửa chữ', function () { nhapChu(d, chot); }, 'p', 've']);
    else if (d.loai === 'tron') nut.push(['Bán kính', function () { hoiSo('Bán kính (m)', '', function (r) { d.r = r; chot(); }, A.f3(d.r)); }, 'p', 'do']);
    else if (laGoc(d) && !d.dong && n === 2) nut.push(['Chiều dài', function () { var i = S.i < 0 ? 1 : S.i, a = P(d.p, 1 - i), b = P(d.p, i), l = cachP(a, b); hoiSo('Chiều dài (m)', 'Đầu ' + (i + 1) + ' chạy theo hướng của đoạn, đầu kia đứng yên. Chạm vào đầu cần chạy trước để đổi.', function (L) { if (!(l > 1e-6)) return; d.p[2 * i] = a[0] + (b[0] - a[0]) / l * L; d.p[2 * i + 1] = a[1] + (b[1] - a[1]) / l * L; chot(); }, A.f3(l)); }, 'p', 'do']);
    else if (d.loai !== 'khoi') nut.push(['Xóa đỉnh', function () { if (S.i < 0) { A.tb('Chạm vào đỉnh cần xóa trước'); return; } if (n <= (d.dong ? 3 : 2)) { A.tb('Hình không còn đủ đỉnh để xóa'); return; } d.p.splice(S.i * 2, 2); S.i = -1; chot(); }, S.i < 0 ? 'p' : 'd', 'xoa']);
    if (d.loai !== 'khoi') nut.push(['Nhập XY', function () { var i = d.loai ? 0 : S.i; if (i < 0) { A.tb('Chạm vào đỉnh cần nhập tọa độ trước'); return; } A.nhapToaDo(d.loai ? 'Vị trí mới' : 'Đỉnh ' + (i + 1), function (p) { d.p[2 * i] = p[0]; d.p[2 * i + 1] = p[1]; hienDiem(p); chot(); }); }, 'p', 'toaDo']);
    if (d.loai !== 'khoi') nut.push(['Dời hình', function () { S.doi = !S.doi; bangSua(); }, S.doi ? 'on' : 'p', 'toan']);
    else nut.push(['Xóa', function () { A.goc0.xoa(d._o); }, 'd', 'xoa']);
    nut.push(['Xong', A.thoat, '', 'xong']);
    var nhac = S.doi ? 'Kéo để dời cả hình, điểm bắt theo đỉnh gần tay' : d.loai === 'chu' ? 'Kéo để đổi chỗ' : d.loai === 'tron' ? 'Kéo tâm để dời, kéo điểm trên vòng để đổi bán kính' : S.i >= 0 ? 'Đỉnh ' + (S.i + 1) + ', kéo để dời' : 'Kéo đỉnh để sửa, kéo dấu + giữa cạnh để thêm đỉnh';
    A.sheet({ loai: 'sua', dau: '<div class="hang1 boc"><div class="td1">' + A.esc(tenHinh(d)) + '</div>' + (k.lon ? '<div class="lonSo">' + k.lon + '</div>' : '') + '</div><div class="td2">' + nhac + '</div>' + (laGoc(d) ? A.goc0.dong(d) : ''), nut: nut });
    if (laGoc(d)) A.goc0.gan(bangSua);
  }
  // tay nam gan (px, py): {k: 'dinh'|'giua'|'vong'|'hinh', i}
  function tayNam(px, py) {
    var d = S.d, m = null, md = 26;
    function xet(x, y, r, o) { var q = V.toScr(x, y), c = Math.hypot(q[0] - px, q[1] - py); if (c < Math.min(md, r)) { md = c; m = o; } }
    if (!S.doi) {
      for (var i = 0; i < d.p.length / 2; i++) xet(d.p[2 * i], d.p[2 * i + 1], 26, { k: 'dinh', i: i });
      if (d.loai === 'tron') xet(d.p[0] + d.r, d.p[1], 26, { k: 'vong', i: 0 });
      if (m) return m;
      if (!d.loai) { H.doanCua(d.p, d.dong).forEach(function (s, i) { if (Math.hypot(s[2] - s[0], s[3] - s[1]) * V.s > 56) xet((s[0] + s[2]) / 2, (s[1] + s[3]) / 2, 20, { k: 'giua', i: i }); }); }
      return m;
    }
    var w = V.toWorld(px, py);
    if (d.loai === 'khoi') { var kb = V.bb(d.p), e = 24 / V.s; return w[0] > kb[0] - e && w[0] < kb[2] + e && w[1] > kb[1] - e && w[1] < kb[3] + e ? { k: 'hinh', i: 0 } : null; }
    return H.cachHinh(d, w[0], w[1]) * V.s < 26 || (d.dong && H.trong(d.p, w[0], w[1])) || (d.loai === 'tron' && Math.hypot(w[0] - d.p[0], w[1] - d.p[1]) < d.r) ? { k: 'hinh', i: 0 } : null;
  }
  C.chamSua = function (x, y, px, py) {
    var t = tayNam(px, py);
    if (t && t.k === 'giua') { var s = H.doanCua(S.d.p, S.d.dong)[t.i]; S.d.p.splice(2 * t.i + 2, 0, (s[0] + s[2]) / 2, (s[1] + s[3]) / 2); S.i = t.i + 1; chot(); return; }
    if (t && t.k === 'dinh' && !S.d.loai) { S.i = S.i === t.i ? -1 : t.i; bangSua(); ve(); return; }
    var d = C.tim(x, y, true); if (d && d !== S.d) { C.sua(d); ve(); return; }
    if (laGoc(S.d) && A.goc0.cham(x, y, S.d._o)) return;
    if (S.i >= 0) { S.i = -1; bangSua(); ve(); }
  };
  // ---------- keo tha: view.js goi khi 1 ngon cham xuong, keo, nhac len ----------
  C.nam = function (px, py) {
    K = null;
    if (S) { var t = tayNam(px, py); if (t) K = { t: t, px: px, py: py, p0: S.d.p.slice(), r0: S.d.r }; if (K && laGoc(S.d)) { K.cu = JSON.parse(S.dau).p; K.ds = A.goc0.canh(S.d, K.cu); } }
    else if (T && !cho && T.p.length) {
      var m = -1, md = 24; for (var i = 0; i < T.p.length / 2; i++) { var q = V.toScr(T.p[2 * i], T.p[2 * i + 1]), c = Math.hypot(q[0] - px, q[1] - py); if (c < md) { md = c; m = i; } }
      // cham diem dau de khep vung thi van la cham, chi khi keo moi doi cho
      if (m >= 0) K = { t: { k: 'tam', i: m }, px: px, py: py, p0: T.p.slice() };
    }
    return !!K;
  };
  C.keo = function (px, py) {
    if (!K) return; var dx = (px - K.px) / V.s, dy = -(py - K.py) / V.s, i = K.t.i, b, p = K.p0, x, y;
    if (K.t.k === 'tam') { b = bat(p[2 * i] + dx, p[2 * i + 1] + dy, i ? P(p, i - 1) : null); T.p[2 * i] = b.x; T.p[2 * i + 1] = b.y; ve(); return; }
    var d = S.d;
    if (K.t.k === 'giua') { var s = H.doanCua(d.p, d.dong)[i]; d.p.splice(2 * i + 2, 0, (s[0] + s[2]) / 2, (s[1] + s[3]) / 2); K.p0 = d.p.slice(); K.t = { k: 'dinh', i: i + 1 }; i = i + 1; p = K.p0; }
    if (K.t.k === 'dinh') { b = bat(p[2 * i] + dx, p[2 * i + 1] + dy, i ? P(p, i - 1) : null, d); d.p[2 * i] = b.x; d.p[2 * i + 1] = b.y; S.i = d.loai ? -1 : i; }
    else if (K.t.k === 'vong') { b = bat(d.p[0] + K.r0 + dx, d.p[1] + dy, null, d); x = Math.hypot(b.x - d.p[0], b.y - d.p[1]); if (x > 1e-3) d.r = x; }
    else {
      // doi ca hinh: dinh gan tay nhat bat vao ban ve
      if (K.g === undefined) { var w = V.toWorld(K.px, K.py), md = Infinity; for (var j = 0; j < p.length; j += 2) { y = Math.hypot(p[j] - w[0], p[j + 1] - w[1]); if (y < md) { md = y; K.g = j; } } }
      b = bat(p[K.g] + dx, p[K.g + 1] + dy, null, d); dx = b.x - p[K.g]; dy = b.y - p[K.g + 1];
      for (var k = 0; k < p.length; k += 2) { d.p[k] = p[k] + dx; d.p[k + 1] = p[k + 1] + dy; }
    }
    if (K.ds) S.xem = d.loai ? [] : A.goc0.noi(K.ds, K.cu, d.p, d.dong);
    ve();
  };
  C.tha = function () { if (!K) return; var t = K; K = null; V.truDt = null; if (t.t.k === 'tam') { bang(); ve(); } else if (S) chot(); };

  // ---------- ve len man hinh ----------
  C.ve = function (c, nhan) {
    var ds = A.ds(), kt = hienKt(), W = V.kichThuoc();
    function duong(p, dong) { c.beginPath(); for (var i = 0; i < p.length; i += 2) { var q = V.toScr(p[i], p[i + 1]); if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); } if (dong) c.closePath(); }
    function dai(s, mau, cao) {
      var a = V.toScr(s[0], s[1]), b = V.toScr(s[2], s[3]), l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 44) return;
      var mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; if (mx < -60 || my < -60 || mx > W[0] + 60 || my > W[1] + 60) return;
      var g = Math.atan2(b[1] - a[1], b[0] - a[0]); if (g > Math.PI / 2) g -= Math.PI; if (g < -Math.PI / 2) g += Math.PI;
      c.save(); c.translate(mx, my); c.rotate(g); c.textAlign = 'center'; nhan(A.so(Math.hypot(s[2] - s[0], s[3] - s[1]), 2), 0, cao || -5, mau); c.restore(); c.textAlign = 'left';
    }
    if (S && laGoc(S.d)) {
      A.goc0.ve(c, S, !!K, duong); if (S.d.loai !== 'khoi' && !(S.d.loai === 'chu' && !K)) ds = ds.concat([S.d]);
    }
    ds.forEach(function (d) {
      var sua = S && S.d === d; c.strokeStyle = d.c; c.fillStyle = d.c; c.lineWidth = sua ? 3.5 : 2.5;
      if (d.loai === 'chu') {
        var q = V.toScr(d.p[0], d.p[1]), px = d.h * V.s * 1.35; if (px < 5) { c.fillRect(q[0] - 1.5, q[1] - 1.5, 3, 3); return; }
        c.save(); c.font = Math.min(400, px).toFixed(1) + 'px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.7)'; c.translate(q[0], q[1]); if (d.a) c.rotate(-d.a * Math.PI / 180); c.strokeText(d.t, 0, 0); c.fillText(d.t, 0, 0); c.restore(); return;
      }
      if (d.loai === 'tron') {
        var o = V.toScr(d.p[0], d.p[1]); c.beginPath(); c.arc(o[0], o[1], d.r * V.s, 0, 7); c.globalAlpha = 0.12; c.fill(); c.globalAlpha = 1; c.stroke(); c.fillRect(o[0] - 2, o[1] - 2, 4, 4);
        if (kt && d.r * V.s > 40) nhan('R ' + A.so(d.r, 2), o[0] + 6, o[1] - 6, '#7dffb0');
      } else {
        duong(d.p, d.dong); if (d.dong) { c.globalAlpha = 0.18; c.fill(); c.globalAlpha = 1; } c.stroke();
        if (kt && d.p.length <= 200) H.doanCua(d.p, d.dong).forEach(function (s) { dai(s, '#7dffb0', sua ? -13 : 0); });
      }
      if (d.dong || d.ten) {
        var k = V.bb(d.p), rong = (k[2] - k[0]) * V.s, gt = d.dong ? tamVung(d.p) : [(k[0] + k[2]) / 2, (k[1] + k[3]) / 2], gi = V.toScr(gt[0], gt[1]);
        if (d.loai === 'tron') gi[1] += 16;
        if (rong > 60 || d.loai) { c.textAlign = 'center'; if (d.ten) nhan(d.ten, gi[0], gi[1] - 2, '#fff'); if (d.dong && kt && rong > 70) nhan(m2(A.dienTich(d.p)), gi[0], gi[1] + (d.ten ? 14 : 4), '#ffd800'); c.textAlign = 'left'; }
      }
    });
    if (S) {
      var d = S.d; c.lineWidth = 2;
      if (!d.loai && !S.doi) H.doanCua(d.p, d.dong).forEach(function (s) { if (Math.hypot(s[2] - s[0], s[3] - s[1]) * V.s <= 56) return; var q = V.toScr((s[0] + s[2]) / 2, (s[1] + s[3]) / 2); c.fillStyle = 'rgba(0,0,0,.65)'; c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.arc(q[0], q[1], 8, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.moveTo(q[0] - 4, q[1]); c.lineTo(q[0] + 4, q[1]); c.moveTo(q[0], q[1] - 4); c.lineTo(q[0], q[1] + 4); c.stroke(); });
      var tay = []; if (d.loai !== 'khoi') for (var i = 0; i < d.p.length; i += 2) tay.push([d.p[i], d.p[i + 1], i / 2]); if (d.loai === 'tron') tay.push([d.p[0] + d.r, d.p[1], -2]);
      tay.forEach(function (t) { var q = V.toScr(t[0], t[1]); c.fillStyle = t[2] === S.i ? '#ffd800' : '#fff'; c.strokeStyle = '#1f5fae'; c.lineWidth = 3; c.beginPath(); c.arc(q[0], q[1], t[2] === S.i ? 10 : 8, 0, 7); c.fill(); c.stroke(); });
    }
    if (!T) return;
    c.strokeStyle = T.c; c.fillStyle = T.c; c.lineWidth = 2.5;
    if (T.p.length) {
      if (T.k === 'vung' && T.p.length >= 6) { duong(T.p, true); c.globalAlpha = 0.15; c.fill(); c.globalAlpha = 1; }
      c.setLineDash([6, 4]); duong(T.p); c.stroke(); c.setLineDash([]);
      H.doanCua(T.p, false).forEach(function (s) { dai(s, '#7dffb0'); });
      for (var j = 0; j < T.p.length; j += 2) { var u = V.toScr(T.p[j], T.p[j + 1]); c.fillStyle = j ? T.c : '#fff'; c.strokeStyle = '#000'; c.lineWidth = 1; c.beginPath(); c.arc(u[0], u[1], j ? 4.5 : 6, 0, 7); c.fill(); c.stroke(); }
    }
    if (cho && cho.d && cho.k === 'gh') {
      c.strokeStyle = '#00e5ff'; c.lineWidth = 2;
      cho.d.forEach(function (q0, n) { var q1 = V.toScr(q0[0], q0[1]); c.beginPath(); c.arc(q1[0], q1[1], 8, 0, 7); c.stroke(); nhan(n ? 'B' : 'A', q1[0] + 10, q1[1] - 6, '#00e5ff'); });
      (cho.q || []).forEach(function (q0) { var q1 = V.toScr(q0[0], q0[1]); c.setLineDash([5, 4]); cho.d.forEach(function (a) { var z = V.toScr(a[0], a[1]); c.beginPath(); c.moveTo(z[0], z[1]); c.lineTo(q1[0], q1[1]); c.stroke(); }); c.setLineDash([]); c.beginPath(); c.arc(q1[0], q1[1], 6, 0, 7); c.fillStyle = '#00e5ff'; c.fill(); });
    }
    // day theo dau cong giua man hinh
    if (A.hienTam() && T.p.length && !cho && T.k !== 'chu') {
      var tr = truoc(), b = bat(V.cx, V.cy, tr, null, true), e = ep([b.x, b.y]), a1 = V.toScr(tr[0], tr[1]), a2 = V.toScr(e[0], e[1]);
      c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(a1[0], a1[1]); c.lineTo(a2[0], a2[1]); c.stroke(); c.setLineDash([]);
      dai([tr[0], tr[1], e[0], e[1]], '#fff');
      if (b.kieu) { c.strokeStyle = '#00e676'; c.lineWidth = 2.5; c.beginPath(); c.arc(a2[0], a2[1], 11, 0, 7); c.stroke(); nhan(TEN_BAT[b.kieu], a2[0] + 14, a2[1] + 18, '#00e676'); }
    }
  };
  return C;
}
