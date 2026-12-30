// LandView 2.2 - giao dien chinh
(function () {
  'use strict';
  var PHIEN_BAN = '2.11.0';
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function so(x, d) { return (+x).toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d }); }
  function f3(x) { return (+x).toFixed(3); }
  function boDau(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase(); }
  var hen;
  function tb(s, ms) { var e = $('tt'); e.textContent = s; e.classList.remove('an'); clearTimeout(hen); if (ms !== 0) hen = setTimeout(function () { e.classList.add('an'); }, ms || 2200); }
  function tbTat() { $('tt').classList.add('an'); }
  function hop(html, sauKhi) {
    hopMay = false;
    $('hopND').innerHTML = html; $('hop').classList.remove('an'); $('nen').classList.remove('an');
    $('hop').scrollTop = 0;
    if (sauKhi) sauKhi($('hopND'));
  }
  function dong() { hopMay = false; $('hop').classList.add('an'); $('nen').classList.add('an'); }
  $('nen').onclick = dong;
  function cd() { try { return JSON.parse(localStorage.getItem('hd_cd') || '{}'); } catch (e) { return {}; } }
  function luuCd(k, v) { var c = cd(); c[k] = v; localStorage.setItem('hd_cd', JSON.stringify(c)); }
  function taiXuong(ten, blob) {
    if (window.HDAndroid) { quaAndroid(ten, blob, false); return; }
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = ten;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 60000);
  }
  function quaAndroid(ten, blob, chia) {
    return new Promise(function (ok) {
      var r = new FileReader();
      r.onload = function () { var kq = window.HDAndroid.luuFile(ten, blob.type || 'application/octet-stream', String(r.result).split(',')[1] || '', !!chia); if (kq !== 'ok') tb(kq, 4000); ok(); };
      r.readAsDataURL(blob);
    });
  }
  // Chrome tu choi chia se .dxf, .zip (canShare van bao duoc) nen cac loai do tai thang ve may
  var CHIA_SE_DUOC = /\.(txt|csv|png|jpe?g|webp|pdf|html?)$/i, LA_IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  function chiaSe(ten, blob) {
    if (window.HDAndroid) return quaAndroid(ten, blob, true);
    function tai() { taiXuong(ten, blob); tb('Đã tải ' + ten + ' về máy, xem trong thư mục Tải xuống', 5000); }
    if ((LA_IOS || CHIA_SE_DUOC.test(ten)) && navigator.canShare) {
      var f = new File([blob], ten, { type: blob.type || 'application/octet-stream' });
      // nguoi dung tu dong bang chia se (AbortError) thi thoi, con lai thi tai ve
      if (navigator.canShare({ files: [f] })) return navigator.share({ files: [f], title: ten }).catch(function (e) { if (!e || e.name !== 'AbortError') tai(); });
    }
    tai(); return Promise.resolve();
  }
  function gunzip(u) {
    if (u[0] !== 0x1f || u[1] !== 0x8b) return Promise.resolve(new TextDecoder().decode(u));
    var st = new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Response(st).text();
  }

  function chep(s) {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(s).then(function () { tb('Đã chép'); }, function () { tb('Không chép được'); });
    else tb('Máy không cho chép');
  }
  function chiaSeChu(tieuDe, s) {
    if (window.HDAndroid && window.HDAndroid.chiaSeChu) { window.HDAndroid.chiaSeChu(tieuDe, s); return; }
    if (navigator.share) { navigator.share({ title: tieuDe, text: s }).catch(function (e) { if (!e || e.name !== 'AbortError') chep(s); }); return; }
    chep(s);
  }
  function rung(ms) { if (cd().rung === false || !navigator.vibrate) return; try { navigator.vibrate(ms); } catch (e) { } }
  function jget(k) { try { return JSON.parse(localStorage.getItem(k) || '{}'); } catch (e) { return {}; } }
  function jset(k, id, v) { var o = jget(k); o[id] = v; localStorage.setItem(k, JSON.stringify(o)); }
  function thoiGian(ms) {
    var d = (Date.now() - ms) / 60000;
    if (d < 1) return 'vừa xong'; if (d < 60) return Math.round(d) + ' phút trước'; if (d < 1440) return Math.round(d / 60) + ' giờ trước';
    if (d < 2880) return 'hôm qua'; return new Date(ms).toLocaleDateString('vi-VN');
  }

  // ---------- bieu tuong ----------
  var ICON = {
    tim: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5.5 5.5"/>',
    lop: '<path d="M12 3 2 8l10 5 10-5-10-5z"/><path d="m2 12 10 5 10-5"/><path d="m2 16 10 5 10-5"/>',
    thuMuc: '<path d="M3 6h7l2 2h9v12H3z"/>',
    banDo: '<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/>',
    ghi: '<path d="M5 22V3h12l-3 4.5L17 12H5"/>',
    gps: '<circle cx="12" cy="12" r="7"/><circle class="f" cx="12" cy="12" r="2.5"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4"/>',
    toan: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    'do': '<path d="M2 16 16 2l6 6L8 22z"/><path d="M6 12l2 2M9 9l3 3M12 6l2 2"/>',
    dt: '<path d="M4 8 12 3l8 6-3 11H7z"/><circle class="f" cx="4" cy="8" r="2"/><circle class="f" cx="12" cy="3" r="2"/><circle class="f" cx="20" cy="9" r="2"/>',
    toaDo: '<circle cx="12" cy="12" r="4"/><path d="M12 2v6M12 16v6M2 12h6M16 12h6"/>',
    ve: '<path d="M4 20l1-5L16 4l4 4L9 19z"/><path d="M14 6l4 4"/>',
    dan: '<path d="M12 2 4 21l8-5 8 5z"/>',
    xe: '<path d="M12 2 22 12 12 22 2 12z"/><path d="M9 15v-4h6M12.5 8.5 15 11l-2.5 2.5"/>',
    muiTen: '<path class="f" d="M12 1 4 22l8-5 8 5z"/>',
    xuat: '<path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 13v7h14v-7"/>',
    chiaSe: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4M8.6 13.5l6.8 4"/>',
    chep: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V3H3v13h5"/>',
    caiDat: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
    dong: '<path d="M6 6l12 12M18 6 6 18"/>',
    sau: '<path d="M15 5l-7 7 7 7"/>',
    trai: '<path d="M15 5l-7 7 7 7"/>',
    phai: '<path d="M9 5l7 7-7 7"/>',
    tep: '<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6"/>',
    them: '<path d="M12 5v14M5 12h14"/>',
    anh: '<rect x="3" y="6" width="18" height="14" rx="2"/><circle cx="12" cy="13" r="3.5"/><path d="M8 6l1.5-2h5L16 6"/>',
    xoa: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>',
    lui: '<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',
    luu: '<path d="M5 3h11l4 4v14H5z"/><path d="M8 3v6h8V3M8 21v-7h8v7"/>',
    xong: '<path d="M4 12l5 5L20 6"/>',
    vung: '<path d="M4 8 12 3l8 6-3 11H7z"/>',
    duong: '<path d="M3 18 9 8l6 6 6-10"/>',
    tam: '<path d="M12 3v18M3 12h18"/><circle cx="12" cy="12" r="3"/>',
    vuong: '<path d="M5 3v16h16"/><path d="M5 13h6v6"/>',
    song: '<path d="M4 16 16 4M8 20 20 8"/>',
    nhap: '<path d="M12 15V3M7 10l5 5 5-5"/><path d="M5 13v7h14v-7"/>',
    ghiDiem: '<path d="M12 22s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z"/><path d="M12 6.5v7M8.5 10h7"/>',
    danhSach: '<path d="M9 6h12M9 12h12M9 18h12"/><circle class="f" cx="4" cy="6" r="1.6"/><circle class="f" cx="4" cy="12" r="1.6"/><circle class="f" cx="4" cy="18" r="1.6"/>',
    bt: '<path d="M7 7l10 10-5 5V2l5 5L7 17"/>'
  };
  function napIcon(goc0) {
    (goc0 || document).querySelectorAll('i[data-ic]').forEach(function (i) {
      if (i.firstChild) return;
      var s = ICON[i.dataset.ic]; if (s) i.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + s + '</svg>';
    });
  }

  // ---------- trang thai ----------
  var G = null;          // {id, ten, ...} ban ghi goi dang mo
  var cheDo = '';        // '', do, dt, td, ghi, ve, hc
  var diemDo = [], thuaChon = null, dtChon = null, chamTruoc = null, canhCham = null, mauVe = '#e8336b';
  var dsGhi = [], dsVe = [], dsDs = [], dsKml = [];
  var gps = null, gpsTheo = false, gpsId = null, dichGps = [0, 0], gpsDaDen = false;
  var GPS_TOT = 15, MAU_TOI_THIEU = 5;
  var nguonVt = cd().nguon === 'bt' ? 'bt' : 'dt', btTT = 'tat', btLuc = 0, btTen = '', btKhong = null, giaLapHen = null, ngheVt = [], dsDiem = [];
  var mucTieu = null, huong = null, hienTam = false, chop = null, tamDiem = null;
  var MAU = ['#e8336b', '#ffd800', '#ff7f00', '#00e0ff', '#3dff6e', '#ffffff', '#2f6bff'];

  function goc() { return V.goi ? V.goi.goc : [0, 0]; }
  function ktt() { return V.goi && V.goi.ktt ? V.goi.ktt : (cd().ktt || 105); }
  function XY(x, y) { var g = goc(); return 'X: ' + f3(g[1] + y) + '  Y: ' + f3(g[0] + x); }
  // dan duong: mo Google Maps bang lien ket thuong, khong can API key
  function linkDuong(x, y) { return 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(latlon(x, y).replace(' ', '')); }
  function danDuong(p) {
    if (!p) { tb('Bản vẽ chưa có vị trí để dẫn đường'); return; }
    if (V.goi && !V.goi.ktt) { tb('Bản vẽ chưa có kinh tuyến trục nên chưa dẫn đường được', 3500); return; }
    var u = linkDuong(p[0], p[1]);
    if (window.HDAndroid) { location.href = u; return; }
    var a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove();
  }
  // chia se vi tri: lien ket ghim dung diem tren Google Maps, gui qua bang chia se cua may
  function linkGhim(x, y) { return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(latlon(x, y).replace(' ', '')); }
  function chiaSeViTri(p, ten) {
    if (V.goi && !V.goi.ktt) { tb('Bản vẽ chưa có kinh tuyến trục nên chưa chia sẻ vị trí được', 3500); return; }
    chiaSeChu('Chia sẻ vị trí', (ten || 'Vị trí trên Google Maps') + '\n' + linkGhim(p[0], p[1]));
  }
  function latlon(x, y) { var g = goc(), l = VN2000.vn2wgs(g[0] + x, g[1] + y, ktt()); return l[0].toFixed(7) + ', ' + l[1].toFixed(7); }

  // ---------- giu co chu dung thiet ke (mot so may phong to chu trong WebView du da dat textZoom 100) ----------
  function doTyLeChu() {
    try {
      var mau = 'Thửa 1234 · Tờ 56 MMMM', f = '400 40px Arial,Roboto,sans-serif';
      var sp = document.createElement('span'); sp.textContent = mau;
      sp.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden;white-space:nowrap;font:' + f;
      document.body.appendChild(sp); var w1 = sp.getBoundingClientRect().width; document.body.removeChild(sp);
      var cx = document.createElement('canvas').getContext('2d'); if (!cx) return 1; cx.font = f;
      var w2 = cx.measureText(mau).width; if (!w1 || !w2) return 1;
      var k = w1 / w2; return k > 0.6 && k < 2.5 ? k : 1;
    } catch (e) { return 1; }
  }
  function apCoChu() {
    var k = doTyLeChu();
    document.documentElement.style.setProperty('--tz', Math.abs(k - 1) > 0.03 ? (1 / k).toFixed(4) : '1');
  }
  apCoChu();
  window.addEventListener('resize', function () { clearTimeout(apCoChu.h); apCoChu.h = setTimeout(apCoChu, 200); });

  // ---------- tam thong tin (bottom sheet) ----------
  var tc = { loai: '', cao: false, dongDuoc: false };
  function taoNut(n) {
    var b = document.createElement('button');
    b.className = 'n' + (n[2] ? ' ' + n[2] : '');
    b.innerHTML = (n[3] ? '<i data-ic="' + n[3] + '"></i>' : '') + '<span>' + esc(n[0]) + '</span>';
    if (n[4]) b.style.background = n[4];
    b.onclick = n[1]; return b;
  }
  // o: {loai, dau (html), nut: [[nhan, ham, lop, icon]], than (html), cao, dong, sau(than)}
  function sheet(o) {
    var giu = o.loai && o.loai === tc.loai && tc.cao;
    tc = { loai: o.loai || '', cao: o.cao != null ? !!o.cao : giu, dongDuoc: o.dong !== false, coThan: !!o.than };
    $('tcNoiDung').innerHTML = o.dau || '';
    var c = $('tcNut'); c.innerHTML = '';
    (o.nut || []).forEach(function (n) { c.appendChild(taoNut(n)); });
    c.classList.toggle('cot', !!(o.nut && o.nut.length && o.nut.every(function (n) { return n[3]; })));
    $('tcThan').innerHTML = o.than || '';
    $('tcDong').classList.toggle('an', !tc.dongDuoc);
    $('thanhCong').classList.toggle('khongThan', !o.than);
    $('thanhCong').classList.remove('an');
    datCao(tc.cao);
    napIcon($('thanhCong'));
    if (o.sau) o.sau($('tcThan'));
    capNhatLe();
  }
  function datCao(c) {
    tc.cao = !!c && tc.coThan;
    var e = $('thanhCong'); e.classList.toggle('cao', tc.cao); e.classList.toggle('thap', !tc.cao);
    if (tc.cao) $('tcThan').scrollTop = 0;
    capNhatLe();
  }
  // giu cach goi cu: dong dau la tieu de, cac dong sau la chu thich
  function thanh(noiDung, nut, loai) {
    var d = String(noiDung).split('\n');
    sheet({ loai: loai || 'tt', dau: '<div class="td1">' + esc(d[0]) + '</div>' + (d.length > 1 ? '<div class="td2">' + esc(d.slice(1).join('\n')) + '</div>' : ''), nut: nut });
  }
  var CONG_CU = [['tDo', 'do', 'Đo', 'do'], ['tDt', 'dt', 'Diện tích', 'dt'], ['tToaDo', 'td', 'Tọa độ', 'toaDo'], ['tVe', 've', 'Vẽ', 've'], ['tGhi', 'ghi', 'Ghi chú', 'ghi'], ['tDan', 'dan', 'Dẫn điểm', 'dan'], ['tGd', 'gd', 'Ghi điểm', 'ghiDiem']];
  function sheetChinh() {
    var dau = '<div class="congCu">' + CONG_CU.map(function (c) { return '<button id="' + c[0] + '" data-cong="' + c[1] + '"><i data-ic="' + c[3] + '"></i><span>' + c[2] + '</span></button>'; }).join('') + '</div>';
    var than = '<ul class="dsNho">' + [
      ['ttgoi', 'caiDat', 'Thông tin bản vẽ: tên, kinh tuyến trục, đơn vị'], ['toi', 'toaDo', 'Đi tới tọa độ X Y'], ['timdiem', 'dan', 'Dẫn tới tọa độ X Y bằng GPS'], ['gmap', 'xe', 'Dẫn đường tới bản vẽ bằng Google Maps'], ['txt', 'nhap', 'Nhập điểm khống chế TXT, CSV'],
      ['kml', 'banDo', 'Lớp KML, KMZ'], ['diem', 'danhSach', 'Điểm đo hiện trường, xuất TXT, CSV, DXF'], ['maythu', 'bt', 'Máy thu GNSS RTK qua Bluetooth'], ['nenoff', 'banDo', 'Nền bản đồ offline'],
      ['hc', 'gps', 'Hiệu chỉnh GPS theo điểm đã biết'], ['saveas', 'luu', 'Save as: lưu bản vẽ ra DXF, DWG, DGN, KMZ'], V.goi && SUA.dem(V.goi) ? ['dasua', 'lui', 'Phần đã sửa: ' + SUA.dem(V.goi) + ' đối tượng, lùi hoặc khôi phục'] : V.goi && V.goi._sua && V.goi._sua.ls.length ? ['dasua', 'lui', 'Lùi lại phần sửa trước'] : null,
      ['xuatghi', 'anh', 'Xuất ghi chú, hình vẽ kèm ảnh (ZIP)']
    ].filter(Boolean).map(function (l) { return '<li class="lenh" data-m="' + l[0] + '"><i data-ic="' + l[1] + '"></i>' + l[2] + '</li>'; }).join('') + '</ul>';
    sheet({ loai: 'chinh', dau: dau, than: than, dong: false, sau: function (e) { ganLenh(e); } });
    $('tcNoiDung').querySelectorAll('[data-cong]').forEach(function (b) { b.onclick = function () { cong(b.dataset.cong); }; });
  }
  function anThanh() { sheetChinh(); }
  // chua le cho ban ve theo tam thong tin va thanh tim kiem
  function capNhatLe() {
    var W = window.innerWidth || 400, H = window.innerHeight || 800, ngang = W >= 640 && W > H;
    var e = $('thanhCong'), sh = e.classList.contains('an') ? 0 : e.offsetHeight || 0;
    if (ngang) { $('map').style.setProperty('--sh', '0px'); V.le = { t: 72, b: 20 }; V.thuoc = [436, 18]; }
    else { $('map').style.setProperty('--sh', sh + 'px'); V.le = { t: 72, b: sh + 12 }; V.thuoc = [12, sh + 16]; }
    V.ve();
  }
  (function () {
    var y0 = null, tay = false;
    $('thanhCong').addEventListener('pointerdown', function (e) {
      var t = e.target; if (!t.closest) return;
      tay = !!t.closest('#tay');
      if (tay || (t.closest('#tcDau') && !t.closest('button'))) y0 = e.clientY;
    });
    window.addEventListener('pointerup', function (e) {
      if (y0 === null) return; var dy = e.clientY - y0; y0 = null;
      if (Math.abs(dy) < 8) { if (tay) datCao(!tc.cao); return; }
      if (dy < -30) datCao(true);
      else if (dy > 30) { if (tc.cao) datCao(false); else if (tc.dongDuoc) dongThanh(); }
    });
    if (window.ResizeObserver) new ResizeObserver(capNhatLe).observe($('thanhCong'));
    window.addEventListener('resize', capNhatLe);
  })();
  $('tcDong').onclick = function () { dongThanh(); };
  function dongThanh() {
    if (cheDo) datCheDo('');
    thuaChon = dtChon = null; mucTieu = null; tamDiem = null; anThanh(); V.ve();
  }

  // ---------- mo file ----------
  var worker = null, wDwg = null, banDwg = false;
  // bam Mo file: ai tung mo DWG thi khoi dong san bo doc trong luc chon file
  function lamNong() {
    if (wDwg || !localStorage.getItem('hd_dwg')) return;
    try { wDwg = new Worker('js/dwg-worker.js'); wDwg.onerror = function (e) { if (e && e.preventDefault) e.preventDefault(); if (wDwg && !banDwg) { wDwg.terminate(); wDwg = null; } }; wDwg.postMessage({ k: 'san' }); } catch (e) { wDwg = null; }
  }
  function chayWorker(file, loai) {
    if (loai === 'dwg') localStorage.setItem('hd_dwg', '1');
    if (worker && (worker !== wDwg || banDwg)) { worker.terminate(); if (worker === wDwg) wDwg = null; }
    if (loai === 'dwg' && wDwg) worker = wDwg;
    else {
      try { worker = new Worker('js/' + loai + '-worker.js'); } catch (e) { worker = boChayTrang(loai); }
      if (loai === 'dwg' && !worker.trongTrang) wDwg = worker;
    }
    var w0 = worker; banDwg = loai === 'dwg';
    // xong viec: giu bo doc DWG cho file sau, tru khi loi hoac file qua lon (bo nho da phinh)
    function xongViec(bo) { if (w0 !== wDwg) return; banDwg = false; if (bo) { w0.terminate(); wDwg = null; if (worker === w0) worker = null; } }
    var daNhan = false, buf0 = null;
    return file.arrayBuffer().then(function (buf) {
      return new Promise(function (ok, loi) {
        var thongTin = null, chon = null, xongThua = null, loiThua = null;
        var hua = new Promise(function (a, b) { xongThua = a; loiThua = b; }); hua.catch(function () { });
        worker.onmessage = function (ev) {
          var m = ev.data; daNhan = true;
          if (m.k === 'tt') tb(m.s, 0);
          else if (m.k === 'tien') tb('Đang chuyển ' + Math.round(m.n / Math.max(1, m.N) * 100) + '%', 0);
          else if (m.k === 'loi') { tbTat(); loi(new Error(m.s)); loiThua(new Error(m.s)); xongViec(true); }
          else if (m.k === 'xong-doc') { tbTat(); thongTin = m.tt; tuyChonTuDong(file.name, m.tt).then(function (o) { chon = o; tb('Đang chuyển bản vẽ...', 0); worker.postMessage({ k: 'chuyen', o: o }); }); }
          else if (m.k === 'net') { ok({ b: m.b, soDT: m.soDT, nNgoai: m.nNgoai, tt: thongTin, o: chon, thua: hua }); }
          else if (m.k === 'thua') { xongThua({ thua: m.thua || [], soThua: m.soThua || 0 }); xongViec(file.size > 15e6); }
        };
        var nhan = worker.onmessage;
        worker.onerror = function (e) {
          if (!daNhan && !worker.trongTrang) {
            // trinh duyet khong chay duoc worker: chuyen ngay tren trang
            if (e && e.preventDefault) e.preventDefault();
            xongViec(true); worker = boChayTrang(loai); worker.onmessage = nhan; worker.postMessage({ k: 'doc', buf: buf0, ten: file.name });
            return;
          }
          tbTat(); xongViec(true); loi(new Error((e && e.message) || 'Lỗi bộ đọc'));
        };
        buf0 = buf.slice(0);
        worker.postMessage({ k: 'doc', buf: buf, ten: file.name }, [buf]);
      });
    });
  }
  // bo chuyen doi chay ngay tren trang (khi khong dung duoc Web Worker)
  function napScript(src) { return new Promise(function (ok, loi) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { loi(new Error('Không tải được ' + src)); }; document.head.appendChild(s); }); }
  function napDwgc() { return window.DWGC ? Promise.resolve() : napScript('js/dwg-core.js'); }
  function boChayTrang(loai) {
    var me = { trongTrang: true, onmessage: null, onerror: null, terminate: function () { } }, D = null, LIB = null;
    function bao(k, o) { o = o || {}; o.k = k; setTimeout(function () { if (me.onmessage) me.onmessage({ data: o }); }, 0); }
    function chuan() {
      if (loai === 'dgn' || LIB) return Promise.resolve();
      if (loai === 'dxf') return napDwgc().then(function () { return window.DXFD || napScript('js/dxf-doc.js'); });
      bao('tt', { s: 'Đang nạp bộ đọc DWG...' });
      return (window.DWGL ? Promise.resolve() : napScript('js/dwg-lib.js')).then(napDwgc).then(function () {
        return window.DWGL.nap(new URL('vendor/', location.href).href).then(function (L) { LIB = L; });
      });
    }
    me.postMessage = function (m) {
      setTimeout(function () {
        try {
          if (m.k === 'doc') {
            chuan().then(function () {
              if (loai !== 'dgn') { D = loai === 'dxf' ? window.DXFD.doc(m.buf) : window.DWGL.doc(LIB, m.buf); bao('xong-doc', { tt: window.DWGC.info(D) }); }
              else { DGN.setReporter(bao); return DGN.readDgn(m.buf).then(function (d) { D = d; bao('xong-doc', { tt: DGN.info(d) }); }); }
            }).catch(function (e) { bao('loi', { s: 'Không đọc được file: ' + (e && e.message || e) }); });
          } else if (m.k === 'chuyen') {
            DGN.setReporter(bao);
            DGN.haiBuoc(loai !== 'dgn' ? window.DWGC.chuyenNet(D, m.o, bao) : DGN.chuyenNet(D, m.o), function (k, o) { bao(k, o); });
          }
        } catch (e) { bao('loi', { s: 'Lỗi chuyển đổi: ' + (e && e.message || e) }); }
      }, 30);
    };
    return me;
  }
  function tuyChonKtt(chon) {
    var c = '<option value="">-- chọn tỉnh --</option>';
    VN2000.KTT.forEach(function (t) { c += '<option value="' + t[1] + '"' + (+chon === t[1] ? '' : '') + '>' + esc(t[0]) + ' (' + String(t[1]).replace('.', ',') + ')</option>'; });
    return c;
  }
  function dsKtt() { var a = []; VN2000.KTT.forEach(function (t) { if (a.indexOf(t[1]) < 0) a.push(t[1]); }); return a; }
  function cachM(la1, lo1, la2, lo2) { var r = Math.PI / 180, x = (lo2 - lo1) * r * Math.cos((la1 + la2) / 2 * r), y = (la2 - la1) * r; return Math.sqrt(x * x + y * y) * 6371000; }
  // chon KTT theo vi tri may: KTT nao dat tam ban ve gan vi tri may nhat (trong 60 km); khong co ban ve thi lay KTT gan kinh do nhat
  // kiem: dang co KTT lan truoc, chi doi khi may dang dung sat ban ve (duoi 10 km) theo KTT khac, con theo KTT cu thi xa hon 20 km
  function kttTheoGps(tam, kiem) {
    return new Promise(function (ok) {
      if (!navigator.geolocation) return ok(null);
      var cho = kiem ? 3500 : 7000, xong = false, hen = setTimeout(function () { if (!xong) { xong = true; ok(null); } }, cho);
      navigator.geolocation.getCurrentPosition(function (p) {
        if (xong) return; xong = true; clearTimeout(hen);
        var la = p.coords.latitude, lo = p.coords.longitude, best = null, bd = Infinity, dk = Infinity;
        dsKtt().forEach(function (k) {
          var d;
          if (tam) { var w = VN2000.vn2wgs(tam[0], tam[1], k); d = cachM(la, lo, w[0], w[1]); }
          else d = Math.abs(k - lo) * 111000;
          if (k === kiem) dk = d;
          if (d < bd) { bd = d; best = k; }
        });
        if (kiem) ok(tam && best !== kiem && bd < 10000 && dk > 20000 ? best : null);
        else ok(tam && bd > 60000 ? null : best);
      }, function () { if (!xong) { xong = true; clearTimeout(hen); ok(null); } }, { enableHighAccuracy: false, timeout: cho, maximumAge: kiem ? 600000 : 3600000 });
    });
  }
  function kttHopLe(v) { v = +v; return v >= 100 && v <= 112 ? v : 0; }
  function trongVN(k, h) { var x = (k[0] + k[2]) / 2 * h, y = (k[1] + k[3]) / 2 * h; return x > 100000 && x < 1000000 && y > 500000 && y < 2700000; }
  // mo thang, khong hoi: KTT trong file > KTT lan truoc > theo GPS > 105
  function tuyChonTuDong(ten, tt) {
    var k = tt.khung || [], heSo = tt.heSoFile || 1;
    if (isFinite(k[0]) && !trongVN(k, heSo)) [1, 0.001, 0.01, 0.1, 1000].some(function (h) { if (trongVN(k, h)) { heSo = h; return true; } return false; });
    var tam = isFinite(k[0]) && trongVN(k, heSo) ? [(k[0] + k[2]) / 2 * heSo, (k[1] + k[3]) / 2 * heSo] : null;
    var o = { ten: ten.replace(/\.[^.]+$/, '') || ten, nguon: ten, heSo: heSo, app: PHIEN_BAN };
    var v = kttHopLe(tt.ktt);
    if (v) { o.ktt = v; o.nguonKtt = 'file'; luuCd('ktt', v); return Promise.resolve(o); }
    v = kttHopLe(cd().ktt);
    if (v) { o.ktt = v; o.nguonKtt = 'truoc'; return Promise.resolve(o); }
    o.ktt = 105; o.nguonKtt = 'cho';
    return Promise.resolve(o);
  }
  // tam ban ve that (trung vi), khong bi doi tuong lac ngoai keo lech
  function tamGoi(p) {
    var g = p.goc || [0, 0], xs = [], ys = [];
    (p.thua || []).forEach(function (t) { if (isFinite(t.x)) { xs.push(t.x); ys.push(t.y); } });
    if (xs.length < 3) { var d = p.doiTuong || [], b = Math.max(1, Math.floor(d.length / 2000)); for (var i = 0; i < d.length; i += b) { var q = d[i].p; if (q && q.length > 1 && isFinite(q[0])) { xs.push(q[0]); ys.push(q[1]); } } }
    if (!xs.length) return null;
    function tv(a) { a.sort(function (m, n) { return m - n; }); return a[a.length >> 1]; }
    return [g[0] + tv(xs), g[1] + tv(ys)];
  }
  // chua co KTT trong file, chua co KTT lan truoc: chon theo vi tri GPS so voi tam ban ve
  function chotKtt(o, p) {
    if (o.nguonKtt !== 'cho' && o.nguonKtt !== 'truoc') return Promise.resolve(null);
    var kiem = o.nguonKtt === 'truoc' ? o.ktt : 0;
    if (!kiem) tb('Đang lấy vị trí để chọn kinh tuyến trục...', 0);
    return kttTheoGps(tamGoi(p), kiem).then(function (g) {
      if (!kiem) { tbTat(); o.nguonKtt = g ? 'gps' : 'macdinh'; }
      if (!g) return null;
      o.nguonKtt = 'gps';
      luuCd('ktt', g); o.ktt = g;
      return g === p.ktt ? null : g;
    });
  }
  var NGUON_KTT = { file: 'đọc từ file', truoc: 'như lần trước', gps: 'theo vị trí GPS', macdinh: 'mặc định' };
  function chuKtt(v) { return String(v).replace('.', ','); }
  function moFile(file) {
    if (!file) return;
    var ext = (file.name.split('.').pop() || '').toLowerCase();
    if (ext === 'kml' || ext === 'kmz') return nhapKml(file);
    if (ext === 'txt' || ext === 'csv') return nhapTxt(file);
    if (ext === 'mbtiles') return nhapGoiNen(file);
    if (ext !== 'dgn' && ext !== 'dwg' && ext !== 'dxf') { tb('Chưa hỗ trợ loại file .' + ext, 3000); return; }
    return chayWorker(file, ext).then(function (kq) {
      if (!kq) return;
      var u = kq.b instanceof Uint8Array ? kq.b : new Uint8Array(kq.b), p = LVB.moRa(u), o = kq.o || {}, rec = null;
      // buoc 1: net ve hien ngay, buoc 2: thua ghep trong worker roi cap nhat
      tb('Đã hiện ' + so(kq.soDT, 0) + ' đối tượng, đang dựng thửa...', 0);
      return luuGoi(p.ten, u, p, { heSo: o.heSo || 1, nguonKtt: o.nguonKtt || '' }).then(function (r) {
        rec = r;
        return kq.thua;
      }).then(function (t) {
        var dangMo = G && G.id === rec.id;
        SUA.datThua(p, t.thua, DGN.buildParcels);
        if (dangMo && V.goi === p) V.ve();
        // luu thua truoc khi cho GPS: dong trang giua chung van con thua
        rec.b = LVB.sua(rec.b, null, t.thua); rec.kich = rec.b.length;
        jset('hd_tt', rec.id, p.thua.length);
        return Kho.luu('goi', rec).then(function () { return chotKtt(o, p); }).then(function (g) {
          if (g) { p.ktt = g; rec.ktt = g; }
          rec.nguonKtt = o.nguonKtt || '';
          rec.b = LVB.sua(rec.b, g ? { ktt: g } : null, t.thua); rec.kich = rec.b.length;
          return Kho.luu('goi', rec);
        }).then(function () {
          jset('hd_tt', rec.id, p.thua.length);
          if (G && G.id === rec.id) { G = rec; V.ve(); if (trang === 'pGoi') dsGoi(); }
          tb('Đã mở ' + so(kq.soDT, 0) + ' đối tượng, ' + (t.soThua || 0) + ' thửa. KTT ' + chuKtt(p.ktt) + ' ' + (NGUON_KTT[o.nguonKtt] || '') +
            (o.nguonKtt === 'file' ? '' : ', sai thì đổi ở Thông tin bản vẽ') + (kq.nNgoai ? '. Có ' + kq.nNgoai + ' đối tượng nằm ngoài vùng VN-2000' : '') + (demBo(p.bo) ? '. ' + so(demBo(p.bo), 0) + ' đối tượng chưa hiện được, xem ở Thông tin bản vẽ' : ''), o.nguonKtt === 'file' ? 4000 : 6000);
        });
      });
    }).catch(function (e) { tb(e.message, 5000); });
  }
  // doi tuong trong file ma app chua ve duoc
  var TEN_BO = { DIM: 'kích thước', CURVE: 'đường cong', CONIC: 'đường cong conic', BSPLINE: 'đường B-spline', SPLINE: 'đường spline', MLINE: 'đường nhiều nét (multiline)', '3DSURF': 'mặt 3D', '3DSOLID': 'khối 3D', '3DFACE': 'mặt 3D (3DFACE)',
    REGION: 'miền (region)', BODY: 'khối (body)', POLYLINE_PFACE: 'lưới đa diện', POLYLINE_MESH: 'lưới 3D', IMAGE: 'ảnh đính kèm', OLEFRAME: 'bảng hoặc ảnh nhúng (OLE)', OLE2FRAME: 'bảng hoặc ảnh nhúng (OLE)', TABLE: 'bảng (table)', MULTILEADER: 'chú dẫn (multileader)',
    TOLERANCE: 'ký hiệu dung sai', RAY: 'đường dựng (ray)', XLINE: 'đường dựng (xline)', SHAPE: 'ký hiệu shape', BLOCK_THIEU: 'block hoặc cell không có định nghĩa', CHU_LAT: 'chữ bị lật gương', UNKNOWN: 'loại lạ', PROXY: 'đối tượng của phần mềm khác', ACAD_PROXY_ENTITY: 'đối tượng của phần mềm khác', POINT: 'điểm (point)' };
  function demBo(b) { var n = 0; Object.keys(b || {}).forEach(function (k) { if (k !== 'POINT') n += b[k]; }); return n; }
  function chuBo(b) { return Object.keys(b || {}).sort(function (m, n) { return b[n] - b[m]; }).map(function (k) { return b[k] + ' ' + (TEN_BO[k] || k); }).join(', '); }
  function luuGoi(ten, u, p, them) {
    var rec = Object.assign({ id: Kho.id(), ten: ten, ngay: Date.now(), b: u, kich: u.length, ktt: p.ktt, tu: p.tu }, them || {});
    return Kho.luu('goi', rec).then(function () { return moGoi(rec, p); }).then(function () { return rec; });
  }
  // doc goi da luu: LVB1 doc thang; goi cu gzip JSON thi doc mot lan roi doi sang LVB1 va luu lai
  function docGoi(rec) {
    var u = rec.b instanceof Uint8Array ? rec.b : new Uint8Array(rec.b);
    if (LVB.laLvb(u)) { try { return Promise.resolve(LVB.moRa(u)); } catch (e) { return Promise.reject(e); } }
    return gunzip(u).then(function (t) {
      var pk = JSON.parse(t);
      try { var u2 = LVB.tuGoi(pk); rec.b = u2; rec.kich = u2.length; Kho.luu('goi', rec).catch(function () { }); } catch (e) { }
      return pk;
    });
  }
  function moGoi(rec, p) {
    var pr = p ? Promise.resolve(p) : docGoi(rec);
    return pr.then(function (pk) {
      return Kho.lay('sua', rec.id).catch(function () { return null; }).then(function (r) { return [pk, r]; });
    }).then(function (kq) {
      var pk = kq[0];
      pk.doiTuong = pk.doiTuong || []; pk.thua = pk.thua || []; pk.lop = pk.lop || [];
      if (SUA.nap(pk, kq[1])) SUA.ghepThua(pk, DGN.buildParcels);
      nhanCua = new WeakMap();
      G = rec; V.goi = pk; V.model = 0;
      V.lopAn = (cd().lopAn || {})[rec.id] || {};
      if (doTB) huyTB();
      G = rec; dichGps = layHc(); diemCuoi = null;
      thuaChon = dtChon = null; diemDo = []; mucTieu = null; tamDiem = null; datCheDo('');
      V.chuanBi(); V.toanBo();
      localStorage.setItem('hd_goi', rec.id);
      jset('hd_mo', rec.id, Date.now()); jset('hd_tt', rec.id, pk.thua.length);
      hienTrang('pVe'); anThanh(); capNhatTieuDe();
      return taiPhu();
    }).catch(function (e) { tb('Không mở được bản vẽ: ' + e.message, 4000); });
  }
  function taiPhu() {
    if (!G) { dsGhi = dsVe = dsDs = dsKml = dsDiem = []; return Promise.resolve(); }
    return Promise.all(['ghi', 've', 'ds', 'kml', 'diem'].map(function (b) { return Kho.theoGoi(b, G.id); })).then(function (r) {
      dsGhi = r[0]; dsVe = r[1]; dsDs = r[2]; dsKml = r[3]; dsDiem = r[4]; V.ve();
    });
  }
  function canGoi() { if (!G) { tb('Hãy mở một bản vẽ trước (hoặc tạo bản vẽ trống)'); hienTrang('pGoi'); return false; } return true; }


  // ---------- trang ----------
  var trang = 'pVe';
  function hienTrang(id) {
    trang = id;
    ['pGoi', 'pGhi', 'pCai'].forEach(function (t) { $(t).classList.toggle('an', t !== id); });
    $('nav').querySelectorAll('[data-trang]').forEach(function (b) { b.classList.toggle('bat', b.dataset.trang === id); });
    dongNen();
    if (id === 'pGoi') dsGoi(); else if (id === 'pGhi') dsGhiChu(); else if (id === 'pCai') caiDat(); else capNhatLe();
    capNhatTieuDe();
  }
  var TEN_CHE_DO = {
    '': ['', 'Chạm vào thửa, nét, chữ để xem và sửa, giữ lâu để lấy tọa độ'],
    'do': ['Đo khoảng cách', 'Chạm để thêm điểm đo, điểm tự bắt vào đỉnh gần nhất'],
    'dt': ['Đo diện tích', 'Chạm các đỉnh của vùng cần đo, điểm tự bắt vào đỉnh gần nhất'],
    'td': ['Lấy tọa độ', 'Chạm vào bản vẽ để lấy tọa độ điểm'],
    've': ['Vẽ', 'Chạm để đặt điểm, kéo để chỉnh'],
    'sua': ['Sửa hình', 'Kéo đỉnh để sửa hình'],
    'ghi': ['Ghi chú', 'Chạm vào vị trí cần ghi chú, có thể kèm ảnh chụp'],
    'hc': ['Hiệu chỉnh GPS', 'Chạm vào điểm bạn đang đứng trên bản vẽ'],
    'gd': ['Ghi điểm', 'Đứng tại điểm cần đo rồi bấm Ghi điểm']
  };
  function capNhatTieuDe() {
    $('timGoiY').innerHTML = G ? 'Tìm trong <b>' + esc(G.ten) + '</b>' : 'Tìm thửa, tọa độ, ghi chú';
    var c = $('cheDoChip'); c.classList.toggle('an', !cheDo);
    if (cheDo) $('cheDoTen').textContent = TEN_CHE_DO[cheDo][0];
  }
  function loaiGoi(r) { return r.tu === 'dgn' || r.tu === 'dwg' || r.tu === 'dxf' || r.tu === 'trong' ? r.tu : 'hdg'; }
  var TEN_LOAI = { dgn: 'DGN', dwg: 'DWG', dxf: 'DXF', trong: 'MỚI', hdg: 'LV' };
  function dsGoi() {
    Kho.tatCa('goi').then(function (a) {
      var mo = jget('hd_mo'), soThua = jget('hd_tt');
      a.sort(function (x, y) { return (mo[y.id] || y.ngay) - (mo[x.id] || x.ngay); });
      $('goiPhu').textContent = a.length ? a.length + ' bản vẽ lưu trên máy này' : 'Mở file DGN, DWG hoặc DXF để bắt đầu';
      var gd = $('goiDang');
      if (G && V.goi) {
        gd.innerHTML = '<div class="the"><div class="dangMo"><span class="loai ' + loaiGoi(G) + '">' + TEN_LOAI[loaiGoi(G)] + '</span><div class="t"><small class="goi">Đang mở</small><b>' + esc(G.ten) + '</b></div></div>' +
          '<div class="soLieuGoi"><div><b>' + V.goi.thua.length + '</b><span>thửa</span></div><div><b>' + dsGhi.length + '</b><span>ghi chú</span></div><div class="doi" data-m="ttgoi"><b>' + chuKtt(ktt()) + '</b><span>KTT, đổi</span></div></div>' +
          '<div class="hangNut deu2"><button class="n" id="gVe"><i data-ic="banDo"></i><span>Về bản đồ</span></button><button class="n p" data-m="xuatghi"><i data-ic="anh"></i><span>Xuất ghi chú</span></button><button class="n p" data-m="saveas"><i data-ic="luu"></i><span>Save as</span></button></div>' +
          (SUA.dem(V.goi) || V.goi._sua.ls.length ? '<div class="hangNut mot"><button class="n p" data-m="dasua"><i data-ic="lui"></i><span>Phần đã sửa (' + SUA.dem(V.goi) + '): lùi, khôi phục</span></button></div>' : '') + '</div>';
        $('gVe').onclick = function () { hienTrang('pVe'); };
        ganLenh(gd);
      } else gd.innerHTML = '';
      var loc = $('locGoi'); loc.classList.toggle('an', a.length <= 5);
      var q = boDau(loc.value.trim()), b = q ? a.filter(function (r) { return boDau(r.ten).indexOf(q) >= 0; }) : a;
      var e = $('dsGoi');
      e.innerHTML = b.length ? b.map(function (r) {
        var dang = G && G.id === r.id, l = loaiGoi(r), n = soThua[r.id];
        return '<li data-mo="' + r.id + '"' + (dang ? ' class="dang"' : '') + '><span class="loai ' + l + '">' + TEN_LOAI[l] + '</span><div class="t"><b>' + esc(r.ten) + '</b><small>' + (dang ? 'Đang mở' : 'Mở ' + thoiGian(mo[r.id] || r.ngay)) +
          (n != null ? ' · ' + n + ' thửa' : '') + ' · KTT ' + (r.ktt || '?') + ' · ' + (r.kich / 1048576).toFixed(1) + ' MB</small></div>' +
          '<button class="nutTron" data-xoa="' + r.id + '" title="Xóa"><i data-ic="xoa"></i></button></li>';
      }).join('') : '<li class="rong">' + (a.length ? 'Không có bản vẽ nào khớp' : (window.HDAndroid ? 'Chưa có bản vẽ nào. Bấm Mở file ở trên, hoặc mở file .dgn, .dwg, .dxf từ Zalo, trình quản lý file bằng LandView.' : 'Chưa có bản vẽ nào. Bấm Mở file ở trên. File nhận qua Zalo thì lưu vào máy (Tệp) trước rồi mở từ đây.')) + '</li>';
      napIcon($('pGoi'));
      e.querySelectorAll('[data-mo]').forEach(function (li) {
        li.onclick = function (ev) {
          if (ev.target.closest('[data-xoa]')) return;
          if (G && G.id === li.dataset.mo) { hienTrang('pVe'); return; }
          var r = a.find(function (x) { return x.id === li.dataset.mo; }); tb('Đang mở...', 0); moGoi(r).then(tbTat);
        };
      });
      e.querySelectorAll('[data-xoa]').forEach(function (b2) {
        b2.onclick = function () {
          if (!confirm('Xóa bản vẽ này cùng ghi chú, hình vẽ đi kèm?')) return;
          Kho.xoaGoi(b2.dataset.xoa).then(function () { if (G && G.id === b2.dataset.xoa) { G = null; V.goi = null; thuaChon = dtChon = null; mucTieu = null; anThanh(); V.chuanBi(); V.ve(); } dsGoi(); capNhatTieuDe(); });
        };
      });
    });
  }
  $('locGoi').oninput = dsGoi;
  function banVeTrong() {
    function tao(la, lo, coGps) {
      var k = kttHopLe(cd().ktt), ng = 'truoc';
      if (!k) { k = 105; ng = 'macdinh'; if (coGps) { dsKtt().forEach(function (v) { if (Math.abs(v - lo) < Math.abs(k - lo)) k = v; }); ng = 'gps'; } }
      var d = new Date(), ten = 'Bản vẽ trống ' + ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2);
      taoTrong(ten, k, VN2000.wgs2vn(la, lo, k), ng);
      tb((coGps ? 'Đã tạo bản vẽ trống tại vị trí hiện tại' : 'Không lấy được GPS, tạo tại trung tâm Hà Nội') + '. KTT ' + chuKtt(k) + ' ' + NGUON_KTT[ng] + ', đổi tên và KTT ở Thông tin bản vẽ', 5000);
    }
    if (!navigator.geolocation) { tao(21.0285, 105.8542, false); return; }
    tb('Đang lấy vị trí...', 0);
    navigator.geolocation.getCurrentPosition(function (pos) { tbTat(); tao(pos.coords.latitude, pos.coords.longitude, true); },
      function () { tbTat(); tao(21.0285, 105.8542, false); }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
  }
  // ---------- thong tin ban ve: ten, KTT, don vi ----------
  var DON_VI = [[1, 'mét'], [0.001, 'milimét'], [0.01, 'centimét'], [0.1, 'đềximét'], [1000, 'kilômét']];
  function xoaHc(id) { var c = cd().hc || {}; delete c[id]; delete c[id + '@bt']; luuCd('hc', c); }
  function tyLeGoi(p, f) {
    function n(v) { return +(v * f).toFixed(6); }
    function m(a) { return a.map(n); }
    p.goc = m(p.goc || [0, 0]);
    if (p.cad && p.cad.gocF) p.cad.gocF = m(p.cad.gocF);
    (p.doiTuong || []).forEach(function (d) {
      if (d.p) d.p = m(d.p); if (d.m) d.m = m(d.m);
      if (d.h) d.h = n(d.h); if (d.L) d.L = n(d.L); if (d.ww) d.ww = n(d.ww);
      (d.ho || []).forEach(function (H) { H.ox = n(H.ox); H.oy = n(H.oy); if (H.n) H.n = m(H.n); });
    });
    (p.thua || []).forEach(function (t) { t.x = n(t.x); t.y = n(t.y); t.v = (t.v || []).map(m); });
  }
  function tamBanVe() {
    var k = V.khung && V.khung(), g = goc();
    if (!k || !isFinite(k[0])) return null;
    return [g[0] + (k[0] + k[2]) / 2, g[1] + (k[1] + k[3]) / 2];
  }
  function suaGoi() {
    if (!canGoi()) return;
    var laCad = G.tu === 'dgn' || G.tu === 'dwg' || G.tu === 'dxf', h0 = G.heSo || 1, k0 = ktt();
    hop('<h3>Thông tin bản vẽ</h3>' +
      '<label>Tên bản vẽ</label><input id="sgTen" type="text" value="' + esc(G.ten) + '">' +
      '<label>Kinh tuyến trục (độ)</label><input id="sgKtt" type="number" step="0.25" inputmode="decimal" value="' + esc(k0) + '">' +
      '<label>Hoặc chọn tỉnh</label><select id="sgTinh">' + tuyChonKtt() + '</select>' +
      '<div class="hang" style="justify-content:flex-start"><button class="n p" id="sgGps">Chọn theo vị trí GPS</button></div>' +
      (laCad ? '<label>Đơn vị bản vẽ gốc</label><select id="sgDv">' + DON_VI.map(function (d) { return '<option value="' + d[0] + '">' + d[1] + '</option>'; }).join('') + '</select>' : '') +
      '<p class="goi">' + (G.nguonKtt && G.nguonKtt !== 'file' ? 'KTT hiện tại lấy ' + NGUON_KTT[G.nguonKtt] + '. ' : '') + 'Đổi KTT không đổi tọa độ X, Y, chỉ đổi vị trí trên nền bản đồ và GPS.</p>' +
      (V.goi && V.goi.bo ? '<p class="goi">Chưa hiện được: ' + esc(chuBo(V.goi.bo)) + '.</p>' : '') +
      '<div class="hang"><button class="n p" id="sgHuy">Hủy</button><button class="n" id="sgOk">Lưu</button></div>', function () {
        if (laCad) $('sgDv').value = String(h0);
        $('sgTinh').onchange = function () { if (this.value) $('sgKtt').value = this.value; };
        $('sgGps').onclick = function () {
          tb('Đang lấy vị trí...', 0);
          kttTheoGps(tamBanVe()).then(function (v) { tbTat(); if (v) { $('sgKtt').value = v; tb('Theo vị trí hiện tại: KTT ' + chuKtt(v)); } else tb('Không xác định được, bạn đang ở xa bản vẽ hoặc không có GPS', 3500); });
        };
        $('sgHuy').onclick = dong;
        $('sgOk').onclick = function () {
          var k = kttHopLe(parseFloat(String($('sgKtt').value).replace(',', '.')));
          if (!k) { tb('Kinh tuyến trục phải trong khoảng 100 - 112 độ'); return; }
          var ten = $('sgTen').value.trim() || G.ten, h1 = laCad ? +$('sgDv').value : h0;
          dong();
          if (k === k0 && ten === G.ten && h1 === h0) return;
          luuGoiSua(ten, k, h1);
        };
      });
  }
  function luuGoiSua(ten, k, h1) {
    var r0 = G, h0 = r0.heSo || 1, doiViTri = k !== ktt() || h1 !== h0, hc0 = cd().hc || {}, coHc = doiViTri && !!(hc0[r0.id] || hc0[r0.id + '@bt']);
    tb('Đang lưu...', 0);
    return docGoi(r0).then(function (p) {
      p.ktt = k; p.ten = ten;
      if (h1 !== h0) tyLeGoi(p, h1 / h0);
      return Promise.resolve(LVB.tuGoi(p)).then(function (u) {
        var rec = Object.assign({}, r0, { ten: ten, ktt: k, heSo: h1, b: u, kich: u.length, nguonKtt: k !== ktt() ? 'sua' : r0.nguonKtt });
        return Kho.luu('goi', rec).then(function () {
          luuCd('ktt', k);
          if (doiViTri) xoaHc(rec.id);
          if (h1 === h0) return;
          return Kho.lay('sua', rec.id).then(function (s) { if (s) return Kho.luu('sua', SUA.tyLe(s, h1 / h0)); });
        }).then(function () {
          return moGoi(rec, p);
        });
      });
    }).then(function () { tb('Đã lưu. KTT ' + chuKtt(k) + (h1 !== h0 ? ', đơn vị ' + DON_VI.filter(function (d) { return d[0] === h1; })[0][1] : '') + (coHc ? '. Hiệu chỉnh GPS cũ đã bỏ, hãy hiệu chỉnh lại' : ''), 3500); if (trang === 'pGoi') dsGoi(); })
      .catch(function (e) { tb('Không lưu được: ' + e.message, 4000); });
  }
  function taoTrong(ten, k, e, ng) {
    var g = [Math.floor(e[0] / 1000) * 1000, Math.floor(e[1] / 1000) * 1000];
    var p = { dinhDang: 'HDG1', ten: ten, nguon: '', tu: 'trong', ktt: k, goc: g, cad: { nen: '#000000' }, lop: [], doiTuong: [], thua: [] };
    return Promise.resolve(LVB.tuGoi(p)).then(function (u) {
      return luuGoi(ten, u, p, { nguonKtt: ng || '' });
    }).then(function () { if (V.nen === 'khong') { V.nen = 've_tinh'; luuCd('nen', V.nen); } V.den(e[0] - g[0], e[1] - g[1], 2); });
  }

  // ---------- lop ----------
  function bangLop() {
    if (!canGoi()) return;
    var g = V.goi, dem = {};
    g.doiTuong.forEach(function (o) { if ((o.md || 0) === V.model) dem[o.l] = (dem[o.l] || 0) + 1; });
    var mauLop = {}; g.doiTuong.forEach(function (o) { if (mauLop[o.l] === undefined) mauLop[o.l] = o.c; });
    var h = '<h3>Lớp hiển thị</h3>';
    if (g.mds && g.mds.length > 1) h += '<label>Model</label><select id="lMd">' + g.mds.map(function (m, i) { return '<option value="' + i + '">' + esc(m.t) + ' (' + m.n + ')</option>'; }).join('') + '</select>';
    h += '<div class="hang" style="justify-content:flex-start"><button class="n p" id="lHet">Hiện tất cả</button><button class="n p" id="lTat">Tắt tất cả</button></div>';
    h += g.lop.map(function (t, i) { if (!dem[i]) return ''; return '<div class="lop"><input type="checkbox" id="lv' + i + '" data-l="' + i + '"' + (V.lopAn[i] ? '' : ' checked') + '><span class="m" style="background:' + esc(mauLop[i] || '#fff') + '"></span><label for="lv' + i + '">' + esc(t) + ' <span class="goi">(' + dem[i] + ')</span></label></div>'; }).join('');
    h += '<div class="lop"><input type="checkbox" id="lChu"' + (V.hienChu ? ' checked' : '') + '><label for="lChu">Hiện chữ</label></div>';
    h += '<div class="hang"><button class="n" id="lOk">Xong</button></div>';
    hop(h, function (e) {
      if ($('lMd')) { $('lMd').value = V.model; $('lMd').onchange = function () { V.model = +this.value; V.chuanBi(); V.toanBo(); bangLop(); }; }
      e.querySelectorAll('[data-l]').forEach(function (c) { c.onchange = function () { if (c.checked) delete V.lopAn[c.dataset.l]; else V.lopAn[c.dataset.l] = 1; }; });
      $('lHet').onclick = function () { e.querySelectorAll('[data-l]').forEach(function (c) { c.checked = true; delete V.lopAn[c.dataset.l]; }); };
      $('lTat').onclick = function () { e.querySelectorAll('[data-l]').forEach(function (c) { c.checked = false; V.lopAn[c.dataset.l] = 1; }); };
      $('lChu').onchange = function () { V.hienChu = this.checked; luuCd('hienChu', V.hienChu); };
      $('lOk').onclick = function () { if (dtChon && (V.lopAn[dtChon.l] || (dtChon.md || 0) !== V.model)) { dtChon = null; anThanh(); } var a = cd().lopAn || {}; a[G.id] = V.lopAn; luuCd('lopAn', a); V.chuanBi(); dong(); };
    });
  }


  // ---------- tim kiem ----------
  function timKiem() {
    if (!canGoi()) return;
    dongNen();
    $('timKhung').classList.remove('an'); $('kTu').value = ''; $('kKq').innerHTML = ''; $('timGoiY2').classList.remove('an');
    setTimeout(function () { $('kTu').focus(); }, 60);
  }
  function dongTim() { $('timKhung').classList.add('an'); $('kTu').blur(); }
  $('kDong').onclick = dongTim;
  $('kTu').oninput = function () { timChay(this.value); };
  $('kTu').onkeydown = function (e) { if (e.key === 'Enter') { var li = $('kKq').querySelector('[data-i]'); if (li) li.click(); } };
  function timChay(q0) {
    var q = boDau(q0.trim()), nhom = [], theoTen = {}, g = goc();
    $('timGoiY2').classList.toggle('an', !!q);
    if (!q || !V.goi) { $('kKq').innerHTML = ''; return; }
    function them(n, r) { if (!theoTen[n]) { theoTen[n] = []; nhom.push(n); } if (theoTen[n].length < 100) theoTen[n].push(r); }
    var a = q0.trim().split(/[\s;\t]+/).map(function (v) { return parseFloat(v.replace(',', '.')); });
    if (a.length >= 2 && isFinite(a[0]) && isFinite(a[1]) && Math.max(a[0], a[1]) > 500000 && Math.min(a[0], a[1]) > 100000) {
      var X = Math.max(a[0], a[1]), Y = Math.min(a[0], a[1]), p = [Y - g[0], X - g[1]];
      them('Tọa độ', { ic: 'toaDo', ten: 'X ' + f3(X) + '   Y ' + f3(Y), phu: 'Đi tới điểm này trên bản vẽ', lam: function () { V.den(p[0], p[1], Math.max(V.s, 5)); diemToaDo(p); } });
      them('Tọa độ', { ic: 'dan', ten: 'Dẫn tới điểm này', phu: 'Chỉ hướng và khoảng cách bằng GPS', lam: function () { batTimDiem(p, 'Điểm X ' + f3(X) + ' Y ' + f3(Y)); } });
      them('Tọa độ', { ic: 'xe', ten: 'Dẫn đường tới điểm này', phu: 'Mở Google Maps', lam: function () { danDuong(p); } });
    }
    var m = /^(\d+)\s*[\/\-]\s*(\w+)$/.exec(q);
    V.goi.thua.forEach(function (t) {
      var trung = m ? (String(t.to) === m[1] && boDau(t.so) === m[2]) : boDau(t.so) === q;
      var md = !m && !trung && t.md && boDau(t.md) === q;
      if (trung || md) them(trung ? 'Thửa' : 'Loại đất ' + String(t.md).toUpperCase(), { ic: 'vung', ten: 'Thửa ' + t.so + (t.to ? ' · Tờ ' + t.to : ''), phu: so(t.dt, 1) + ' m²' + (t.md ? ' · ' + t.md : ''), lam: function () { chonThua(t, true); } });
    });
    dsDs.forEach(function (d) { if (boDau(d.ten).indexOf(q) >= 0) them('Điểm khống chế', { ic: 'dan', ten: d.ten, phu: 'X ' + f3(d.y) + '  Y ' + f3(d.x), lam: function () { var p = [d.x - g[0], d.y - g[1]]; V.den(p[0], p[1], Math.max(V.s, 5)); diemToaDo(p); } }); });
    dsGhi.forEach(function (d) { if (boDau(d.t).indexOf(q) >= 0) them('Ghi chú', { ic: 'ghi', ten: String(d.t || '').split('\n')[0], phu: new Date(d.luc).toLocaleString('vi-VN'), lam: function () { V.den(d.x, d.y, Math.max(V.s, 5)); moGhi(d); } }); });
    var ds = V.goi.doiTuong, nChu = 0;
    for (var i = 0; i < ds.length && nChu < 100; i++) {
      var d = ds[i]; if (d.k !== 't' || (d.md || 0) !== V.model) continue;
      if (boDau(d.t).indexOf(q) >= 0) { nChu++; (function (d) { var mm = d.m || d.p; them('Chữ trên bản vẽ', { ic: 'tim', ten: d.t, phu: XY(mm[0], mm[1]), lam: function () { V.den(mm[0], mm[1], Math.max(V.s, 8)); mucTieu = null; tamDiem = [mm[0], mm[1]]; V.ve(); } }); })(d); }
    }
    var kq = [], h = '';
    nhom.forEach(function (n) {
      h += '<li class="nhom">' + esc(n) + (theoTen[n].length > 1 ? ' (' + theoTen[n].length + ')' : '') + '</li>';
      theoTen[n].forEach(function (r) { h += '<li data-i="' + kq.length + '"><i data-ic="' + r.ic + '"></i><div class="t">' + esc(r.ten) + '<small>' + esc(r.phu) + '</small></div></li>'; kq.push(r); });
    });
    $('kKq').innerHTML = h || '<li class="khong">Không thấy. Thử số thửa, tờ/thửa, loại đất (ONT, CLN...), tọa độ X Y hoặc chữ trên bản vẽ.</li>';
    napIcon($('kKq'));
    $('kKq').querySelectorAll('[data-i]').forEach(function (li) { li.onclick = function () { var r = kq[+li.dataset.i]; dongTim(); r.lam(); }; });
  }

  // ---------- thua ----------
  function trongVong(x, y, r) {
    var c = false;
    for (var i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
      var xi = r[i], yi = r[i + 1], xj = r[j], yj = r[j + 1];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
    }
    return c;
  }
  function thuaTai(x, y) {
    if (!V.goi || V.model !== 0) return null;
    var kq = null;
    V.goi.thua.forEach(function (t) {
      if (!t._b) t._b = V.bb(t.v[0]);
      var b = t._b; if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) return;
      var trong = false; t.v.forEach(function (r) { if (trongVong(x, y, r)) trong = !trong; });
      if (trong && (!kq || t.dt < kq.dt)) kq = t;
    });
    return kq;
  }
  function dinhThua(t) { var r = t.v[0].slice(); if (r.length > 2 && r[0] === r[r.length - 2] && r[1] === r[r.length - 1]) r.length -= 2; return r; }
  function chuVi(r) { var cv = 0; for (var i = 0; i < r.length; i += 2) { var j = (i + 2) % r.length; cv += Math.hypot(r[j] - r[i], r[j + 1] - r[i + 1]); } return cv; }
  function tenThua(t) { return 'Thửa ' + t.so + (t.to ? ' · Tờ ' + t.to : ''); }
  function bangDinh(t) {
    var r = dinhThua(t), g = goc(), n = r.length / 2, ds = [];
    for (var i = 0; i < n; i++) { var j = (i + 1) % n; ds.push({ i: i + 1, X: f3(g[1] + r[2 * i + 1]), Y: f3(g[0] + r[2 * i]), c: Math.hypot(r[2 * j] - r[2 * i], r[2 * j + 1] - r[2 * i + 1]).toFixed(2) }); }
    return ds;
  }
  function vanBanThua(t) {
    var r = dinhThua(t), s = tenThua(t).replace(' · ', ', ') + '\nDiện tích: ' + so(t.dt, 1) + ' m²' + (t.md ? '\nLoại đất: ' + t.md : '') + '\nChu vi: ' + so(chuVi(r), 2) + ' m, ' + r.length / 2 + ' đỉnh\nTọa độ VN-2000, KTT ' + String(ktt()).replace('.', ',') + ':\nĐiểm\tX (m)\tY (m)\tCạnh (m)\n';
    bangDinh(t).forEach(function (d) { s += d.i + '\t' + d.X + '\t' + d.Y + '\t' + d.c + '\n'; });
    return s + '(' + (G ? G.ten + ', ' : '') + 'LandView)';
  }
  function txtThua(t) { var s = 'Diem\tX\tY\tCanh\n'; bangDinh(t).forEach(function (d) { s += d.i + '\t' + d.X + '\t' + d.Y + '\t' + d.c + '\n'; }); return s; }
  // ---------- chon doi tuong cua ban ve ----------
  // thu tu: chu va net duoi ngon tay, thua, roi moi toi vung to
  var nhanCua = new WeakMap();
  function ungVien(x, y) {
    var t = thuaTai(x, y), tol = 14;
    // thua con nho tren man hinh: thu hep vung bat net de van cham trung thua
    if (t) { var b = t._b; tol = Math.max(3, Math.min(14, Math.min(b[2] - b[0], b[3] - b[1]) * V.s * 0.1)); }
    if (mucTieu) return t ? [{ o: t, th: 1 }] : []; // dang dan duong: khong doi muc tieu vi cham nham
    var k = CHON.tim(V.goi.doiTuong, x, y, { md: V.model, lopAn: V.lopAn, s: V.s, tol: tol, chu: V.hienChu });
    var g = k[0].slice(0, 12), nh = [];
    if (t && g.length) { nh = nhanCua.get(t); if (!nh) nhanCua.set(t, nh = CHON.nhanThua(V.goi.doiTuong, t, V.model)); }
    function goiO(o) { return { o: o }; }
    // cham trung nhan thua thi thua dung truoc, chu va gach cua nhan nam sau
    if (nh.indexOf(g[0]) >= 0) return [{ o: t, th: 1 }].concat(g.map(goiO), k[1].slice(0, 6).map(function (o) { return { o: o, v: 1 }; }));
    return g.map(goiO).concat(t ? [{ o: t, th: 1 }] : [], k[1].slice(0, 6).map(function (o) { return { o: o, v: 1 }; }));
  }
  // ---------- sua thang doi tuong goc (js/sua.js) ----------
  var hienSua = null; // {b: buoc sua, bc: thua thay doi}
  function noiDinh() { return (cd().ve || {}).noi !== false; }
  function tenDt(o) { var m = CHON.moTa(o); return m.loai === 'chu' ? 'chữ "' + (m.t.length > 24 ? m.t.slice(0, 24) + '...' : m.t) + '"' : m.ten.toLowerCase(); }
  function dtDai(o) { var m = CHON.moTa(o); return m.dt ? ' ' + so(m.dt, 1) + ' m²' : m.dai ? ' ' + so(m.dai, 2) + ' m' : ''; }
  function hoaDau(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  // ve lai, ghep lai thua, luu xuong may; tra ve thua nao doi
  function sauSua(cu) {
    V.chuanBi(); SUA.ghepThua(V.goi, DGN.buildParcels); nhanCua = new WeakMap(); chamTruoc = null; V.ve();
    jset('hd_tt', G.id, V.goi.thua.length);
    Kho.luu('sua', SUA.ghiRa(V.goi, G.id)).catch(function (e) { tb('Không lưu được phần sửa: ' + e.message, 5000); });
    return SUA.soThua(cu, V.goi.thua);
  }
  function buocSua(ten, ch, canh) {
    var cu = V.goi.thua, c = canh ? SUA.chuCanh(V.goi, ch, V.model) : null, bc;
    if (c) Object.keys(c.ch).forEach(function (i) { ch[i] = c.ch[i]; });
    SUA.doi(V.goi, ten, ch); bc = sauSua(cu); bc.canh = c; return bc;
  }
  function luiGoc() { var cu = V.goi.thua, b = SUA.lui(V.goi); return b ? { b: b, bc: sauSua(cu) } : null; }
  function chuThua(bc) {
    if (!bc) return '';
    function liet(ds) { return ds.slice(0, 4).join(', ') + (ds.length > 4 ? ' và ' + (ds.length - 4) + ' thửa nữa' : ''); }
    var s = [];
    if (bc.doi.length) s.push(liet(bc.doi.map(function (d) { return 'Thửa ' + d[1].so + ': ' + so(d[0].dt, 1) + ' thành ' + so(d[1].dt, 1) + ' m²'; })));
    if (bc.mat.length) s.push('Không còn kín: ' + liet(bc.mat.map(function (t) { return 'thửa ' + t.so; })));
    if (bc.canh && bc.canh.doi.length) s.push('Chữ cạnh: ' + bc.canh.doi.slice(0, 4).map(function (d) { return d[0] + ' thành ' + d[1]; }).join(', ') + (bc.canh.doi.length > 4 ? ' và ' + (bc.canh.doi.length - 4) + ' chữ nữa' : ''));
    if (bc.canh && bc.canh.khong.length) s.push('Chữ cạnh để nguyên, bạn xem lại: ' + bc.canh.khong.slice(0, 5).join(', ') + (bc.canh.khong.length > 5 ? '...' : ''));
    if (bc.moi.length) s.push('Có thêm: ' + liet(bc.moi.map(function (t) { return 'thửa ' + t.so + ' (' + so(t.dt, 1) + ' m²)'; })));
    return s.join('\n');
  }
  function suaGoc(o, x, y) { hienSua = null; thuaChon = dtChon = null; datCheDo('sua'); CV.sua(SUA.vo(o, x == null ? V.cx : x, y == null ? V.cy : y)); V.ve(); }
  function xoaGoc(o) {
    var ten = tenDt(o), ch = {}; ch[SUA.soCua(V.goi, o)] = { x: 1 };
    if (cheDo) { CV.boSua(); datCheDo(''); }
    thuaChon = dtChon = null; var bc = buocSua('Xóa ' + ten, ch, o.k !== 't'), t = chuThua(bc);
    sheet({ loai: 'daXoa', dau: '<div class="td1">Đã xóa ' + esc(ten) + '</div>' + (t ? '<div class="td2">' + esc(t) + '</div>' : ''), nut: [['Khôi phục', function () { luiGoc(); if (V.goi.doiTuong.indexOf(o) >= 0) chonDt(o); else anThanh(); }, '', 'lui'], ['Xong', anThanh, 'p', 'xong']] });
  }
  // cac ham cve.js goi khi hinh dang sua la doi tuong goc
  var GOC0 = {
    ghi: function (d, p0) {
      var o = d._o, ch = {}, s = SUA.trangThai(d);
      if (!d.loai && noiDinh()) SUA.noi(GOC0.canh(d, p0), p0, d.p, d.dong).forEach(function (q) { ch[SUA.soCua(V.goi, q.o)] = q.s; });
      ch[SUA.soCua(V.goi, o)] = s; V.truDt = null;
      hienSua = buocSua('Sửa ' + tenDt(o), ch, o.k !== 't'); return SUA.vo(o, 0, 0, d.kv);
    },
    lui: function (d) { var r = luiGoc(); hienSua = r && r.bc; return SUA.vo(d._o, 0, 0, d.kv); },
    canh: function (d, p0) {
      var g = { md: V.model, lopAn: V.lopAn }, ds = !d.loai && noiDinh() ? SUA.canh(V.goi.doiTuong, d, p0, g) : [];
      // net di theo thi khong lam cho bat diem
      V.truDt = new Set([d._o].concat(ds)); return ds;
    },
    noi: SUA.noi, xoa: xoaGoc,
    cham: function (x, y, dang) {
      var k = CHON.tim(V.goi.doiTuong, x, y, { md: V.model, lopAn: V.lopAn, s: V.s, tol: 14, chu: V.hienChu })[0].filter(function (o) { return o !== dang; });
      if (!k.length) return false; hienSua = null; CV.sua(SUA.vo(k[0], x, y)); V.ve(); return true;
    },
    dong: function (d) {
      var t = chuThua(hienSua);
      return (t ? '<div class="td2 bcThua">' + esc(t) + '</div>' : '') + (d.loai ? '' : '<button class="dtKe' + (noiDinh() ? ' bat' : '') + '" id="sgNoi">Nét chung đỉnh đi theo: ' + (noiDinh() ? 'Bật' : 'Tắt') + '</button>');
    },
    gan: function (lai) { var b = $('sgNoi'); if (b) b.onclick = function () { var c = cd().ve || {}; c.noi = !noiDinh(); luuCd('ve', c); lai(); }; },
    ve: function (c, S, keo, duong) {
      var d = S.d, o = d._o, net = o.k === 't' ? [CHON.khungChu({ m: d.p, p: d.p, a: o.a, h: d.h, t: d.t, L: d.t === o.t && d.h === o.h ? o.L : 0 }, 4 / V.s)] : null;
      c.save(); c.lineJoin = 'round';
      if (d.loai === 'khoi') { var v = SUA.vo(o, 0, 0), dx = d.p[0] - v.p[0], dy = d.p[1] - v.p[1]; net = CHON.vong(o).map(function (q) { return q.map(function (z, i) { return z + (i & 1 ? dy : dx); }); }); }
      if (net) { c.strokeStyle = '#00e5ff'; c.lineWidth = o.k === 't' ? 2 : 3; net.forEach(function (q) { duong(q, o.k === 't' || CHON.kin(o)); c.stroke(); }); }
      if (keo && S.xem) { c.strokeStyle = '#00e5ff'; c.lineWidth = 2; c.setLineDash([6, 4]); S.xem.forEach(function (q) { CHON.vong({ k: q.o.k, p: q.s.p, r: q.s.r || q.o.r }).forEach(function (z) { duong(z, CHON.kin(q.o)); c.stroke(); }); }); c.setLineDash([]); }
      c.restore();
    }
  };
  // danh sach phan da sua, de lui hoac khoi phuc tung doi tuong
  function bangDaSua() {
    if (!canGoi()) return;
    var S = V.goi._sua, ks = Object.keys(S.m), b = S.ls[S.ls.length - 1];
    if (!ks.length && !b) { tb('Bản vẽ chưa sửa đối tượng gốc nào'); return; }
    hop('<h3>Phần đã sửa</h3>' + (ks.length ? '' : '<p class="goi">Bản vẽ đang đúng như lúc mở file.</p>') + '<ul class="ds">' + ks.slice(0, 200).map(function (i) {
      var o = S.tat[i]; return '<li><div class="t" data-di="' + i + '"><b>' + esc(hoaDau(tenDt(o)) + dtDai(o)) + '</b><br><small>' + (S.m[i].x ? 'Đã xóa' : 'Đã sửa') + ' · Lớp ' + esc(V.goi.lop[o.l] || o.l) + '</small></div><button class="n p" data-kp="' + i + '">Khôi phục</button></li>';
    }).join('') + '</ul>' + (ks.length > 200 ? '<p class="goi">Còn ' + (ks.length - 200) + ' đối tượng nữa.</p>' : '') +
      '<div class="hang">' + (ks.length ? '<button class="n p" id="dsGoc">Trả về bản gốc</button>' : '') + (b ? '<button class="n p" id="dsLui">Lùi một bước</button>' : '') + '<button class="n" id="dsXong">Xong</button></div>', function (e) {
      function lam(bc, t) { dong(); anThanh(); if (trang === 'pGoi') dsGoi(); var s = chuThua(bc); tb(t + (s ? '. ' + s.replace(/\n/g, '. ') : ''), 4000); if (SUA.dem(V.goi) || S.ls.length) bangDaSua(); }
      $('dsXong').onclick = dong;
      if ($('dsLui')) $('dsLui').onclick = function () { var r = luiGoc(); lam(r.bc, 'Đã lùi: ' + r.b.ten); };
      if ($('dsGoc')) $('dsGoc').onclick = function () { var ch = {}; Object.keys(S.m).forEach(function (i) { ch[i] = null; }); lam(buocSua('Trả về bản gốc', ch), 'Đã trả về bản gốc, bấm Lùi một bước nếu muốn lấy lại'); };
      e.querySelectorAll('[data-kp]').forEach(function (x) { x.onclick = function () { var ch = {}; ch[x.dataset.kp] = null; lam(buocSua('Khôi phục ' + tenDt(S.tat[x.dataset.kp]), ch), 'Đã khôi phục'); }; });
      e.querySelectorAll('[data-di]').forEach(function (x) { x.onclick = function () { var o = S.tat[x.dataset.di], k = V.hopDt(o); dong(); hienTrang('pVe'); V.den((k[0] + k[2]) / 2, (k[1] + k[3]) / 2, Math.max(V.s, 8)); if (!S.m[x.dataset.di].x) chonDt(o); else V.ve(); }; });
    });
  }
  // sua so dien tich tren nhan thua cho khop dien tich that
  function ghiNhan(t) {
    var o = CHON.nhanThua(V.goi.doiTuong, t, V.model).filter(function (d) { return d.k === 't' && String(d.t).split(/[\s\/]+/).some(function (w) { return /[.,]/.test(w) && Math.abs(parseFloat(w.replace(',', '.')) - t.dtN) < 1e-6; }); })[0];
    if (!o) { tb('Không tìm thấy chữ ghi diện tích của thửa này'); return; }
    var d = SUA.vo(o, 0, 0), ch = {}, th = SUA.dtVong(dinhThua(t));
    d.t = o.t.replace(/\d+([.,])(\d+)/, function (w, p, l) { return th.toFixed(l.length).replace('.', p); });
    ch[SUA.soCua(V.goi, o)] = SUA.trangThai(d); buocSua('Ghi diện tích thửa ' + t.so + ' vào nhãn', ch);
    var u = V.goi.thua.filter(function (z) { return z.so === t.so && Math.hypot(z.x - t.x, z.y - t.y) < 5; })[0]; if (u) chonThua(u); tb('Nhãn thửa ' + t.so + ' đã ghi ' + d.t);
  }
  function hienUng(ds, i) {
    var u = ds[i], ke = ds.length > 1 ? function () { hienUng(ds, (i + 1) % ds.length); } : null;
    tamDiem = null;
    if (u.th) chonThua(u.o, false, ke, ds.length, canhDuoi(u.o)); else chonDt(u.o, ke, ds.length, canhDuoi(u.o));
  }
  // canh nam duoi ngon tay cua thua hoac doi tuong o (theo lan cham gan nhat)
  function canhDuoi(o) {
    var c = chamTruoc; if (!c || c.goi !== V.goi) return null;
    var tol = 14 / c.s, r;
    if (o.v) { var b = o._b || (o._b = V.bb(o.v[0])); return CHON.canhTai(o.v, true, c.x, c.y, Math.min(tol, Math.min(b[2] - b[0], b[3] - b[1]) * 0.1)); }
    if (o.k !== 'l' && o.k !== 'v' && o.k !== 'h') return null;
    var m = CHON.moTa(o); if (m.loai === 'tron' || m.loai === 'cung') return null;
    r = CHON.canhTai(CHON.vong(o), CHON.kin(o) || m.loai === 'vung', c.x, c.y, tol);
    return r && (m.loai === 'kyHieu' && r.L * c.s < 40) ? null : r;
  }
  function tenCanh(e) { return (e.cong ? 'Đoạn cong ' : 'Cạnh ') + e.i + '-' + e.j; }
  function nutKe(e, ke, n) {
    if (!ke) return;
    var b = document.createElement('button'); b.className = 'dtKe'; b.textContent = 'Đối tượng khác (' + (n - 1) + ')'; b.onclick = ke; e.appendChild(b);
  }
  function chonDt(o, ke, soUng, canh) {
    thuaChon = null; dtChon = o; canhCham = canh ? { o: o, e: canh } : null; V.ve();
    var m = CHON.moTa(o), g = goc(), lop = V.goi.lop[o.l], lon = '', phu = [], ds = [], bang = '';
    if (m.loai === 'chu') phu.push('Cao ' + so(m.h, 2) + ' m', m.a ? 'xoay ' + so(m.a, 1) + '°' : '');
    else if (m.loai === 'tron') { lon = 'R ' + so(m.r, 2) + '<small>m</small>'; phu.push('Diện tích ' + so(Math.PI * m.r * m.r, 2) + ' m²', 'chu vi ' + so(2 * Math.PI * m.r, 2) + ' m'); }
    else if (m.loai === 'cung') { lon = so(m.dai, 2) + '<small>m</small>'; phu.push('Bán kính ' + so(m.r, 2) + ' m'); }
    else if (m.loai === 'vung') { lon = so(m.dt, 2) + '<small>m²</small>'; phu.push('Chu vi ' + so(m.dai, 2) + ' m', m.v.length / 2 + ' đỉnh', m.lo > 0 ? m.lo + ' lỗ' : ''); }
    else if (m.loai === 'doan') { lon = so(m.dai, 2) + '<small>m</small>'; }
    else if (m.loai === 'duong') { lon = so(m.dai, 2) + '<small>m</small>'; phu.push(m.v.length / 2 + ' đỉnh'); }
    else if (m.loai === 'kyHieu') phu.push(m.n + ' nét');
    // cham vao canh: so lon la chieu dai canh do, tong chieu dai va dien tich de o dong duoi
    var ten = m.ten;
    if (canh && m.loai !== 'doan') {
      phu.unshift(m.ten, m.loai === 'vung' ? so(m.dt, 2) + ' m²' : 'tổng ' + so(m.dai, 2) + ' m');
      ten = tenCanh(canh); lon = so(canh.L, 2) + '<small>m</small>';
    }
    phu = phu.filter(Boolean);
    if (m.v && m.loai !== 'cung') {
      var n = m.v.length / 2, k = m.loai === 'vung';
      for (var i = 0; i < n; i++) { var j = (i + 1) % n; ds.push([i + 1, f3(g[1] + m.v[2 * i + 1]), f3(g[0] + m.v[2 * i]), k || i + 1 < n ? Math.hypot(m.v[2 * j] - m.v[2 * i], m.v[2 * j + 1] - m.v[2 * i + 1]).toFixed(2) : '']); }
    } else ds.push([m.loai === 'tron' || m.loai === 'cung' ? 'Tâm' : 'Vị trí', f3(g[1] + (m.loai === 'cung' ? m.y : m.p[1])), f3(g[0] + (m.loai === 'cung' ? m.x : m.p[0])), '']);
    bang = '<table class="bang"><tr><th>Điểm</th><th>X (m)</th><th>Y (m)</th><th>Cạnh (m)</th></tr>' + ds.slice(0, 200).map(function (d) { return '<tr><td>' + d.join('</td><td>') + '</td></tr>'; }).join('') + '</table>' + (ds.length > 200 ? '<p class="goi">Còn ' + (ds.length - 200) + ' đỉnh nữa, bấm Chép để lấy đủ.</p>' : '');
    var nut = [[m.loai === 'chu' ? 'Chép chữ' : 'Chép', function () { chep(m.loai === 'chu' ? m.t : ds.map(function (d) { return d.join('\t').trim(); }).join('\n')); }, m.loai === 'chu' ? '' : 'p', 'chep'], ['Tọa độ', function () { datCao(!tc.cao); }, 'p', 'toaDo']];
    nut.forEach(function (n) { n[2] = 'p'; });
    nut.unshift(['Sửa', function () { suaGoc(o); }, '', 've'], ['Xóa', function () { xoaGoc(o); }, 'd', 'xoa']);
    nut.push(['Dẫn tới', function () { batTimDiem([m.p[0], m.p[1]], m.loai === 'chu' ? m.t : m.ten); }, 'p', 'dan']);
    bang += '<div class="hangNut hai">' + (m.loai === 'tron' || m.v ? '<button class="n p" id="dtSao"><i data-ic="ve"></i><span>Sao thành hình vẽ</span></button>' : '') + '<button class="n p" id="dtAn"><i data-ic="lop"></i><span>Ẩn lớp này</span></button></div>';
    sheet({
      loai: 'dt', cao: false, than: bang, nut: nut, sau: function () { $('dtAn').onclick = function () { anLop(o.l); }; if ($('dtSao')) $('dtSao').onclick = function () { saoDt(m, o); }; },
      dau: '<div class="hang1"><div class="td1">' + esc(m.loai === 'chu' ? m.t : ten) + '</div>' + (lon ? '<div class="dtSo">' + lon + '</div>' : '') + '</div><div class="td2 mot">' + (phu.length ? esc(phu.join(' · ')) + '<br>' : '') + '<span class="oMau" style="background:' + esc(o.c || '#ffffff') + '"></span>' + esc((m.loai === 'chu' ? 'Chữ · ' : '') + 'Lớp ' + (lop || o.l)) + '</div>'
    });
    nutKe($('tcNoiDung'), ke, soUng);
  }
  // tao hinh ve giong net goc roi vao che do sua, net goc giu nguyen
  function saoDt(m, o) {
    if (m.v && m.v.length > 800) { tb('Đường này có quá nhiều đỉnh để sửa bằng tay'); return; }
    var c = /^#[0-9a-f]{6}$/i.test(o.c || '') ? o.c : '#ffffff';
    var d = m.loai === 'tron' ? { p: [m.x, m.y], loai: 'tron', r: m.r, c: c } : { p: m.v.slice(), dong: m.loai === 'vung', c: c };
    luuVe(d); thuaChon = dtChon = null; datCheDo('sua'); CV.sua(d); V.ve(); tb('Đã sao thành hình vẽ, nét gốc giữ nguyên');
  }
  function anLop(l) {
    V.lopAn[l] = 1; var a = cd().lopAn || {}; a[G.id] = V.lopAn; luuCd('lopAn', a); thuaChon = dtChon = null; V.chuanBi(); anThanh(); tb('Đã ẩn lớp ' + (V.goi.lop[l] || l) + '. Bật lại trong nút Lớp', 3500);
  }
  function chonThua(t, den, ke, soUng, canh) {
    dtChon = null; thuaChon = t; canhCham = canh ? { o: t, e: canh } : null; V.ve();
    if (den) { var b = t._b || (t._b = V.bb(t.v[0])); var m = Math.max(b[2] - b[0], b[3] - b[1]) * 0.6; V.toanBo([b[0] - m, b[1] - m, b[2] + m, b[3] + m]); }
    var r = dinhThua(t), n = r.length / 2, ds = bangDinh(t);
    var dau = '<div class="hang1"><div class="td1">' + esc(tenThua(t)) + '</div><div class="dtSo">' + so(t.dt, 1) + '<small>m²</small></div></div>' + (canh ? '<div class="canhCham">' + tenCanh(canh) + ': <b>' + so(canh.L, 2) + ' m</b></div>' : '') + '<div class="td2 mot">' + esc([t.dtN ? 'Nhãn ghi ' + so(t.dtN, 1) : '', t.md ? 'Đất ' + t.md : '', 'Chu vi ' + so(chuVi(r), 2) + ' m', n + ' đỉnh'].filter(Boolean).join(' · ')) + '</div>';
    var than = '<table class="bang"><tr><th>Điểm</th><th>X (m)</th><th>Y (m)</th><th>Cạnh (m)</th><th></th></tr>' +
      ds.map(function (d, i) { return '<tr data-i="' + i + '"><td>' + d.i + '</td><td>' + d.X + '</td><td>' + d.Y + '</td><td>' + d.c + '</td><td class="dan"><i data-ic="dan"></i></td></tr>'; }).join('') +
      '</table><p class="goi">Chạm vào một đỉnh để dẫn tới đỉnh đó bằng GPS. VN-2000, KTT ' + String(ktt()).replace('.', ',') + '.</p>' +
      '<div class="hangNut deu"><button class="n p" id="bSao"><i data-ic="chep"></i><span>Sao chép</span></button><button class="n p" id="bTxt"><i data-ic="luu"></i><span>Lưu TXT</span></button><button class="n p" id="bAnh"><i data-ic="anh"></i><span>Ảnh sơ đồ</span></button></div>' + (t.dtN ? '<div class="hangNut mot"><button class="n p" id="bNhan"><i data-ic="ghi"></i><span>Sửa nhãn thành ' + so(t.dt, 1) + ' m²</span></button></div>' : '');
    sheet({
      loai: 'thua', dau: dau, than: than, cao: false,
      nut: [['Dẫn đỉnh', function () { danDinh(t); }, '', 'dan'], ['Tọa độ', function () { datCao(!tc.cao); }, 'p', 'toaDo'], ['Chia sẻ', function () { chiaSeThua(t); }, 'p', 'chiaSe'],
        ['Dẫn đường', function () { danDuong([t.x, t.y]); }, 'p', 'xe'], ['Ghi chú', function () { moGhi({ x: t.x, y: t.y, t: tenThua(t).replace(' · ', ', ') + '\n', anh: [] }); }, 'p', 'ghi']],
      sau: function (e) {
        e.querySelectorAll('tr[data-i]').forEach(function (tr) { tr.onclick = function () { danDinh(t, +tr.dataset.i); }; });
        $('bSao').onclick = function () { chep(txtThua(t)); };
        $('bTxt').onclick = function () { chiaSe('Thua_' + t.so + (t.to ? '_to' + t.to : '') + '.txt', new Blob([txtThua(t)], { type: 'text/plain' })); };
        $('bAnh').onclick = function () { anhThua(t); };
        if ($('bNhan')) $('bNhan').onclick = function () { ghiNhan(t); };
      }
    });
    nutKe($('tcNoiDung'), ke, soUng);
  }
  function chiaSeThua(t) {
    hop('<h3>Chia sẻ ' + esc(tenThua(t)) + '</h3><ul class="ds">' +
      '<li data-s="viTri"><div class="t"><b>Vị trí trên Google Maps</b><br><small>Gửi link, người nhận bấm vào là mở đúng thửa</small></div></li>' +
      '<li data-s="anh"><div class="t"><b>Ảnh sơ đồ và bảng tọa độ</b><br><small>Gửi qua Zalo, Messenger, in ra xem ngoài thực địa</small></div></li>' +
      '<li data-s="chu"><div class="t"><b>Tin nhắn văn bản</b><br><small>Diện tích, loại đất, bảng tọa độ dạng chữ</small></div></li>' +
      '<li data-s="txt"><div class="t"><b>File TXT tọa độ</b><br><small>Điểm, X, Y, cạnh, mở được bằng Excel, máy toàn đạc</small></div></li></ul>' +
      '<div class="hang"><button class="n p" id="sD">Đóng</button></div>', function (e) {
        $('sD').onclick = dong;
        e.querySelectorAll('[data-s]').forEach(function (li) {
          li.onclick = function () {
            var s = li.dataset.s; dong();
            if (s === 'viTri') chiaSeViTri([t.x, t.y], tenThua(t).replace(' · ', ', '));
            else if (s === 'anh') anhThua(t);
            else if (s === 'chu') chiaSeChu(tenThua(t), vanBanThua(t));
            else chiaSe('Thua_' + t.so + (t.to ? '_to' + t.to : '') + '.txt', new Blob([txtThua(t)], { type: 'text/plain' }));
          };
        });
      });
  }
  // ve so do thua ra anh PNG de gui
  function anhThua(t) {
    var r = dinhThua(t), n = r.length / 2, ds = bangDinh(t), RW = 1080, hang = 54, y0b = 930;
    var cv = document.createElement('canvas'); cv.width = RW; cv.height = y0b + 70 + n * hang + 90;
    var c = cv.getContext && cv.getContext('2d'); if (!c) { tb('Máy không tạo được ảnh'); return; }
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, RW, cv.height);
    c.fillStyle = '#16202b'; c.textBaseline = 'alphabetic'; c.textAlign = 'left';
    c.font = 'bold 54px sans-serif'; c.fillText(tenThua(t), 50, 90);
    c.font = '36px sans-serif'; c.fillStyle = '#1f5fae'; c.fillText('Diện tích ' + so(t.dt, 1) + ' m²' + (t.md ? '    Loại đất ' + t.md : ''), 50, 145);
    var b = V.bb(r), bw = Math.max(1, b[2] - b[0]), bh = Math.max(1, b[3] - b[1]), s = Math.min(880 / bw, 620 / bh);
    var ox = 540 - (b[0] + b[2]) / 2 * s, oy = 520 + (b[1] + b[3]) / 2 * s;
    function P(i) { return [ox + r[2 * i] * s, oy - r[2 * i + 1] * s]; }
    c.strokeStyle = '#dde3ea'; c.lineWidth = 2; c.strokeRect(40, 180, 1000, 680);
    c.beginPath(); for (var i = 0; i < n; i++) { var p = P(i); if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); } c.closePath();
    c.fillStyle = 'rgba(31,95,174,.10)'; c.fill(); c.strokeStyle = '#1f5fae'; c.lineWidth = 5; c.stroke();
    c.font = '26px sans-serif';
    for (i = 0; i < n; i++) {
      var a = P(i), q = P((i + 1) % n), mx = (a[0] + q[0]) / 2, my = (a[1] + q[1]) / 2, ang = Math.atan2(q[1] - a[1], q[0] - a[0]);
      if (ang > Math.PI / 2) ang -= Math.PI; if (ang < -Math.PI / 2) ang += Math.PI;
      if (Math.hypot(q[0] - a[0], q[1] - a[1]) > 70) { c.save(); c.translate(mx, my); c.rotate(ang); c.textAlign = 'center'; c.fillStyle = '#1b8a4b'; c.fillText(ds[i].c, 0, -10); c.restore(); }
    }
    c.font = 'bold 30px sans-serif'; c.textAlign = 'left';
    for (i = 0; i < n; i++) { var v = P(i); c.fillStyle = '#c62828'; c.beginPath(); c.arc(v[0], v[1], 8, 0, 7); c.fill(); c.fillStyle = '#16202b'; c.fillText(String(i + 1), v[0] + 12, v[1] - 10); }
    c.fillStyle = '#16202b'; c.beginPath(); c.moveTo(990, 200); c.lineTo(1004, 240); c.lineTo(976, 240); c.closePath(); c.fill(); c.font = 'bold 26px sans-serif'; c.textAlign = 'center'; c.fillText('B', 990, 270);
    var cot = [60, 330, 640, 1020]; c.font = 'bold 30px sans-serif'; c.fillStyle = '#5b6876';
    c.textAlign = 'left'; c.fillText('Điểm', cot[0], y0b); c.textAlign = 'right'; c.fillText('X (m)', 520, y0b); c.fillText('Y (m)', 820, y0b); c.fillText('Cạnh (m)', cot[3], y0b);
    c.font = '32px monospace'; c.fillStyle = '#16202b';
    ds.forEach(function (d, k) {
      var y = y0b + 60 + k * hang; if (k % 2 === 0) { c.fillStyle = '#f2f4f7'; c.fillRect(40, y - 38, 1000, hang); c.fillStyle = '#16202b'; }
      c.textAlign = 'left'; c.fillText(String(d.i), cot[0], y); c.textAlign = 'right'; c.fillText(d.X, 520, y); c.fillText(d.Y, 820, y); c.fillText(d.c, cot[3], y);
    });
    c.textAlign = 'left'; c.font = '26px sans-serif'; c.fillStyle = '#5b6876';
    c.fillText('VN-2000, KTT ' + String(ktt()).replace('.', ',') + ' · Chu vi ' + so(chuVi(r), 2) + ' m · ' + (G ? G.ten + ' · ' : '') + new Date().toLocaleDateString('vi-VN') + ' · LandView', 50, cv.height - 40);
    cv.toBlob(function (bl) { if (bl) chiaSe('Thua_' + t.so + (t.to ? '_to' + t.to : '') + '.png', bl); else tb('Không tạo được ảnh'); }, 'image/png');
  }
  function danDinh(t, i) {
    var r = dinhThua(t), n = r.length / 2;
    if (i == null) {
      i = 0;
      if (gps) { var dm = Infinity; for (var k = 0; k < n; k++) { var d = Math.hypot(r[2 * k] - gps.x, r[2 * k + 1] - gps.y); if (d < dm) { dm = d; i = k; } } }
    }
    batTimDiem([r[2 * i], r[2 * i + 1]], 'Đỉnh ' + (i + 1) + ' · ' + tenThua(t), { thua: t, i: i });
  }

  // ---------- che do ----------
  function cong(m) {
    if (!canGoi()) return;
    dongNen();
    if (m === 'dan') { nhapToaDo('Dẫn tới tọa độ', function (p) { batTimDiem(p, 'Điểm đã nhập'); }); return; }
    if (cheDo === m) { datCheDo(''); anThanh(); return; }
    thuaChon = dtChon = null; datCheDo(m);
  }
  function datCheDo(m) {
    if (cheDo === 've' || cheDo === 'sua') CV.ra();
    cheDo = m; V.cheDoBan = !!m; canhCham = null;
    if (m !== 'td') tamDiem = null;
    if (cheDo !== 'gd' && doTB) huyTB();
    if (m === 'do' || m === 'dt') { diemDo = []; capNhatDo(); }
    else if (m === 'ghi') sheet({ loai: 'ghi', dau: '<div class="td1">Ghi chú</div><div class="td2">' + TEN_CHE_DO.ghi[1] + '</div>', nut: [['Danh sách', function () { hienTrang('pGhi'); }, 'p', 'ghi'], ['Thoát', function () { datCheDo(''); anThanh(); }, 'p', 'dong']] });
    else if (m === 'td') bangToaDoMo();
    else if (m === 've') CV.vao();
    else if (m === 'gd') { if (gpsId === null) batGps(); capNhatGhiDiem(true); }
    else if (!m) { diemDo = []; if (doTB) huyTB(); }
    capNhatTieuDe(); V.ve();
  }
  $('cheDoTat').onclick = function () { datCheDo(''); anThanh(); };
  // ---------- che do toa do ----------
  function bangToaDoMo() {
    sheet({ loai: 'td', dau: '<div class="td1">Lấy tọa độ</div><div class="td2">' + TEN_CHE_DO.td[1] + ' (VN-2000, KTT ' + String(ktt()).replace('.', ',') + ').</div>', nut: nutToaDo() });
  }
  function nutToaDo() {
    return [['Đi tới X Y', function () { diToi(); }, 'p', 'toaDo'], ['Dẫn tới X Y', function () { nhapToaDo('Dẫn tới tọa độ', function (p) { batTimDiem(p, 'Điểm đã nhập'); }); }, 'p', 'dan'],
      [hienTam ? 'Ẩn tâm' : 'Hiện tâm', function () { batTam(); if (cheDo === 'td') { if (tamDiem) diemToaDo(tamDiem); else bangToaDoMo(); } }, hienTam ? 'on' : 'p', 'tam'],
      ['Nhập TXT', function () { if (canGoi()) { $('fTxt').value = ''; $('fTxt').click(); } }, 'p', 'nhap']];
  }
  function batTam() { hienTam = !hienTam; $('cross').classList.toggle('an', !hienTam); capNhatToaDo(); }
  function diToi() {
    if (!canGoi()) return;
    nhapToaDo('Đi tới tọa độ', function (p) { tamDiem = p; V.den(p[0], p[1], Math.max(V.s, 5)); diemToaDo(p); });
  }
  function diemToaDo(p) {
    tamDiem = p; V.ve();
    var g = goc(), X = f3(g[1] + p[1]), Y = f3(g[0] + p[0]);
    var nut = [['Chép', function () { chep(X + '\t' + Y); }, 'p', 'chep'], ['Chia sẻ', function () { chiaSeViTri(p); }, 'p', 'chiaSe'], ['Dẫn tới', function () { batTimDiem(p, 'Điểm X ' + X + ' Y ' + Y); }, '', 'dan'], ['Dẫn đường', function () { danDuong(p); }, 'p', 'xe'], ['Ghi chú', function () { moGhi({ x: p[0], y: p[1], anh: [] }); }, 'p', 'ghi']];
    if (cheDo === 'td') { var n = nutToaDo(); nut.push(n[2]); }
    sheet({ loai: 'diem', dau: '<div class="td1">Điểm đã chọn</div><div class="xy">X: ' + X + '<br>Y: ' + Y + '</div><div class="td2">' + latlon(p[0], p[1]) + ' (WGS-84)</div>', nut: nut });
  }
  function batDiem(x, y, px, py) {
    var them = [];
    if (gps) them.push([gps.x, gps.y]);
    dsDs.forEach(function (d) { them.push([d.x - goc()[0], d.y - goc()[1]]); });
    dsVe.forEach(function (d) { for (var i = 0; i < d.p.length; i += 2) them.push([d.p[i], d.p[i + 1]]); });
    dsDiem.forEach(function (d) { them.push([d.Y - goc()[0], d.X - goc()[1]]); });
    if (thuaChon) { var r = thuaChon.v[0]; for (var i = 0; i < r.length; i += 2) them.push([r[i], r[i + 1]]); }
    var p = V.timDinh(px, py, 18, them);
    if (!p) return [x, y];
    chop = { x: p[0], y: p[1] }; rung(12);
    clearTimeout(batDiem.hen); batDiem.hen = setTimeout(function () { chop = null; V.ve(); }, 650);
    return p;
  }
  function dai(p, dong) { var s = 0; for (var i = 2; i < p.length; i += 2) s += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); if (dong && p.length >= 6) s += Math.hypot(p[0] - p[p.length - 2], p[1] - p[p.length - 1]); return s; }
  function dienTich(p) { var s = 0, n = p.length; for (var i = 0; i < n; i += 2) { var j = (i + 2) % n; s += p[i] * p[j + 1] - p[j] * p[i + 1]; } return Math.abs(s) / 2; }
  function capNhatDo() {
    var p = diemDo, n = p.length / 2, laDt = cheDo === 'dt', cuoi = n >= 2 ? Math.hypot(p[p.length - 2] - p[p.length - 4], p[p.length - 1] - p[p.length - 3]) : 0;
    var lon = laDt ? so(dienTich(p), 2) + '<small>m²</small>' : so(dai(p), 3) + '<small>m</small>';
    var phu = n ? n + ' điểm' + (laDt ? ' · Chu vi ' + so(dai(p, true), 3) + ' m' : (n >= 2 ? ' · Đoạn cuối ' + so(cuoi, 3) + ' m' : '')) : TEN_CHE_DO[cheDo][1];
    var chu = (laDt ? 'Diện tích: ' + so(dienTich(p), 2) + ' m², chu vi ' + so(dai(p, true), 3) + ' m' : 'Khoảng cách: ' + so(dai(p), 3) + ' m') + ', ' + n + ' điểm';
    var than = '';
    if (n) {
      than = '<ul class="dsNho">';
      for (var i = 1; i < n + (laDt && n >= 3 ? 1 : 0); i++) { var a = (i - 1) * 2, b = (i % n) * 2; than += '<li><span>Đoạn ' + i + '-' + (i % n + 1) + '</span><b>' + so(Math.hypot(p[b] - p[a], p[b + 1] - p[a + 1]), 3) + ' m</b></li>'; }
      than += '<li><span>Điểm cuối</span><b class="mono">' + XY(p[p.length - 2], p[p.length - 1]) + '</b></li></ul>';
    }
    sheet({
      loai: 'do', dau: '<div class="hang1 boc"><div class="lonSo">' + lon + '</div><div class="doan nho"><button data-do="do"' + (laDt ? '' : ' class="bat"') + '>Đo dài</button><button data-do="dt"' + (laDt ? ' class="bat"' : '') + '>Diện tích</button></div></div><div class="td2">' + esc(phu) + '</div>', than: than,
      sau: function () { $('tcNoiDung').querySelectorAll('[data-do]').forEach(function (b) { b.onclick = function () { if (cheDo !== b.dataset.do) datCheDo(b.dataset.do); }; }); },
      nut: [['Lùi', function () { diemDo.splice(-2, 2); capNhatDo(); V.ve(); }, 'p', 'lui'], ['Xóa', function () { diemDo = []; capNhatDo(); V.ve(); }, 'p', 'xoa'],
        ['Lưu', function () { if (diemDo.length < 4) return; luuVe({ p: diemDo.slice(), c: '#ffd800', dong: laDt }); tb('Đã lưu thành hình vẽ'); }, 'p', 'luu'], ['Chép', function () { chep(chu); }, 'p', 'chep'], ['Xong', function () { datCheDo(''); anThanh(); }, '', 'xong']]
    });
  }
  // ---------- cong cu ve (js/cve.js) ----------
  function diemPhu(tru) {
    var r = [], g = goc();
    if (gps) r.push([gps.x, gps.y]);
    dsDs.forEach(function (d) { r.push([d.x - g[0], d.y - g[1]]); });
    dsDiem.forEach(function (d) { r.push([d.Y - g[0], d.X - g[1]]); });
    dsVe.forEach(function (d) { if (d.loai && d !== tru) r.push([d.p[0], d.p[1]]); });
    dsKml.forEach(function (k) { k.items.forEach(function (it) { if (it.k === 'p') r.push([it.p[0], it.p[1]]); }); });
    return r;
  }
  function baoChop(x, y, ten) {
    if (!chop || chop.x !== x || chop.y !== y) rung(12);
    chop = { x: x, y: y, ten: ten }; clearTimeout(batDiem.hen); batDiem.hen = setTimeout(function () { chop = null; V.ve(); }, 900);
  }
  function thoatVe() { datCheDo(''); anThanh(); }
  var CV = CongCuVe({
    $: $, sheet: sheet, hop: hop, dong: dong, tb: tb, so: so, f3: f3, esc: esc, goc: goc, XY: XY, cd: cd, luuCd: luuCd, dai: dai, dienTich: dienTich, chep: chep, nhapToaDo: nhapToaDo, datCao: datCao, MAU: MAU,
    ds: function () { return dsVe; }, gps: function () { return gps; }, diemPhu: diemPhu, chop: baoChop, hienTam: function () { return hienTam; }, batTam: batTam,
    mau: function (c) { if (c) mauVe = c; return mauVe; },
    luu: function (d) { return luuVe(d); },
    ghiLai: function (d) { Kho.luu('ve', d).catch(function (e) { tb('Không lưu được: ' + e.message, 4000); }); },
    xoa: function (d) { dsVe = dsVe.filter(function (x) { return x !== d; }); if (d.id) Kho.xoa('ve', d.id); },
    vaoSua: function (d) { thuaChon = dtChon = null; datCheDo('sua'); CV.sua(d); V.ve(); },
    goc0: GOC0,
    vaoVe: function () { thuaChon = dtChon = null; datCheDo('ve'); }, thoat: thoatVe
  });
  V.onNam = function (px, py) { return (cheDo === 've' || cheDo === 'sua') && CV.nam(px, py); };
  V.onKeoDiem = function (px, py) { CV.keo(px, py); };
  V.onTha = function () { CV.tha(); };
  function luuVe(d) { d.goi = G.id; d.luc = Date.now(); dsVe.push(d); V.ve(); return Kho.luu('ve', d).catch(function (e) { tb('Không lưu được hình vẽ: ' + e.message, 4000); }); }

  // ---------- ghi chu ----------
  function anhNho(file, chu) {
    return new Promise(function (ok) {
      var im = new Image(), url = URL.createObjectURL(file);
      im.onload = function () {
        var k = Math.min(1, 1600 / Math.max(im.width, im.height)), w = Math.round(im.width * k), h = Math.round(im.height * k);
        var c = document.createElement('canvas'); c.width = w; c.height = h; var x = c.getContext('2d'); x.drawImage(im, 0, 0, w, h);
        var fs = Math.max(14, Math.round(w / 45)); x.font = fs + 'px Arial'; var lines = chu.split('\n');
        x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(0, h - lines.length * fs * 1.3 - 10, w, lines.length * fs * 1.3 + 10);
        x.fillStyle = '#ffd800'; lines.forEach(function (l, i) { x.fillText(l, 8, h - (lines.length - i - 1) * fs * 1.3 - 10); });
        URL.revokeObjectURL(url); c.toBlob(function (b) { ok(b); }, 'image/jpeg', 0.8);
      };
      im.onerror = function () { URL.revokeObjectURL(url); ok(null); };
      im.src = url;
    });
  }
  var ghiDangSua = null;
  function moGhi(gc) {
    ghiDangSua = gc;
    var h = '<h3>Ghi chú</h3><div class="goi">' + XY(gc.x, gc.y) + '<br>' + latlon(gc.x, gc.y) + (gc.luc ? '<br>' + new Date(gc.luc).toLocaleString('vi-VN') : '') + '</div>' +
      '<label>Nội dung</label><textarea id="gND">' + esc(gc.t || '') + '</textarea><div class="anh" id="gAnh"></div>' +
      '<div class="hang"><button class="n p" id="gChup">Thêm ảnh</button>' + (gc.id ? '<button class="n p" id="gDuong">Dẫn đường</button><button class="n p" id="gChia">Chia sẻ vị trí</button><button class="n d" id="gXoa">Xóa</button>' : '') + '<button class="n p" id="gHuy">Hủy</button><button class="n" id="gLuu">Lưu</button></div>';
    hop(h, function () {
      veAnh();
      $('gChup').onclick = function () { $('fAnh').value = ''; $('fAnh').click(); };
      $('gHuy').onclick = function () { ghiDangSua = null; dong(); };
      if ($('gChia')) $('gChia').onclick = function () { chiaSeViTri([gc.x, gc.y], $('gND').value.trim().split('\n')[0].slice(0, 80)); };
      if ($('gDuong')) $('gDuong').onclick = function () { danDuong([gc.x, gc.y]); };
      if ($('gXoa')) $('gXoa').onclick = function () { if (!confirm('Xóa ghi chú này?')) return; Kho.xoa('ghi', gc.id).then(function () { dsGhi = dsGhi.filter(function (x) { return x.id !== gc.id; }); dong(); V.ve(); }); };
      $('gLuu').onclick = function () {
        gc.t = $('gND').value; gc.goi = G.id; if (!gc.luc) gc.luc = Date.now();
        Kho.luu('ghi', gc).then(function () { if (dsGhi.indexOf(gc) < 0) dsGhi.push(gc); ghiDangSua = null; dong(); V.ve(); tb('Đã lưu ghi chú'); }).catch(function (e) { tb('Lỗi lưu: ' + e.message); });
      };
    });
  }
  function veAnh() {
    var gc = ghiDangSua, e = $('gAnh'); if (!gc || !e) return;
    e.innerHTML = '';
    (gc.anh || []).forEach(function (b, i) {
      var im = document.createElement('img'); im.src = URL.createObjectURL(b);
      im.onclick = function () { if (confirm('Xóa ảnh này? (Bấm Hủy để xem ảnh lớn)')) { gc.anh.splice(i, 1); veAnh(); } else window.open(im.src); };
      e.appendChild(im);
    });
  }
  $('fAnh').onchange = function () {
    var gc = ghiDangSua; if (!gc) return;
    var files = Array.from(this.files || []); gc.anh = gc.anh || [];
    var chu = (nhanAnh || XY(gc.x, gc.y)) + '\n' + new Date().toLocaleString('vi-VN') + (G ? '  ' + G.ten : '');
    Promise.all(files.map(function (f) { return anhNho(f, chu); })).then(function (bs) { bs.forEach(function (b) { if (b) gc.anh.push(b); }); veAnh(); });
  };
  var urlGhi = [];
  function dsGhiChu() {
    var e = $('dsGhiCh');
    urlGhi.forEach(function (u) { URL.revokeObjectURL(u); }); urlGhi = [];
    if (!G) { e.innerHTML = '<li class="rong">Chưa mở bản vẽ nào.</li>'; $('ghiPhu').textContent = ''; return; }
    var a = dsGhi.slice().sort(function (x, y) { return y.luc - x.luc; });
    $('ghiPhu').textContent = a.length + ' ghi chú trong ' + G.ten;
    e.innerHTML = a.length ? a.map(function (g, i) {
      var anh = '<span class="anhNho"><i data-ic="ghi"></i></span>';
      if (g.anh && g.anh.length) { var u = URL.createObjectURL(g.anh[0]); urlGhi.push(u); anh = '<img class="anhNho" alt="" src="' + u + '">'; }
      var kc = gps ? ' · cách ' + so(Math.hypot(g.x - gps.x, g.y - gps.y), 0) + ' m' : '';
      return '<li data-i="' + i + '">' + anh + '<div class="t"><b>' + esc(String(g.t || '(không chữ)').split('\n')[0]) + '</b><small>' + new Date(g.luc).toLocaleString('vi-VN') + (g.anh && g.anh.length ? ' · ' + g.anh.length + ' ảnh' : '') + kc + '</small></div></li>';
    }).join('') : '<li class="rong">Bản vẽ "' + esc(G.ten) + '" chưa có ghi chú. Trên bản đồ, chọn công cụ Ghi chú rồi chạm vào vị trí cần ghi.</li>';
    napIcon(e);
    e.querySelectorAll('[data-i]').forEach(function (li) { li.onclick = function () { var g = a[+li.dataset.i]; hienTrang('pVe'); V.den(g.x, g.y, Math.max(V.s, 5)); moGhi(g); }; });
  }

  // ---------- GPS ----------
  function nutGps() {
    var b = $('bGps'); b.classList.toggle('bat', gpsId !== null); b.classList.toggle('theo', gpsId !== null && gpsTheo);
  }
  function chipGps() {
    var e = $('gpsChip');
    if (gpsId === 'bt') {
      var t, l = 'kem';
      if (btTT === 'dangNoi') t = 'Đang nối máy thu';
      else if (btTT === 'mat') t = 'Mất kết nối, đang nối lại';
      else if (btTT !== 'daNoi' && btTT !== 'giaLap') t = 'Chưa nối máy thu';
      else if (Date.now() - btLuc > 5000) t = 'Máy thu chưa gửi NMEA';
      else if (vtCu()) t = 'Chưa có vị trí' + (btKhong && btKhong.sat ? ' · ' + btKhong.sat + ' vệ tinh' : '');
      else { t = gps.ten + ' ±' + fAcc(gps.acc) + (btTT === 'giaLap' ? ' · thử' : gps.sat ? ' · ' + gps.sat + ' vt' : ''); l = lopFix(gps); }
      e.classList.remove('an', 'tot', 'vua', 'kem'); e.classList.add(l); e.textContent = t; return;
    }
    if (!gps) { e.classList.add('an'); return; }
    e.classList.remove('an', 'tot', 'vua', 'kem');
    e.classList.add(gps.acc <= 5 ? 'tot' : gps.acc <= GPS_TOT ? 'vua' : 'kem');
    e.textContent = '±' + Math.round(gps.acc) + ' m' + (gps.tot ? '' : ' gần đúng');
  }
  function batGps() {
    if (gpsId !== null) { tatGps(); return; }
    if (nguonVt === 'bt') { batBt(); return; }
    if (!navigator.geolocation) { tb('Máy không hỗ trợ GPS'); return; }
    gpsTheo = true; gpsDaDen = false; tb('Đang chờ GPS...');
    gpsId = navigator.geolocation.watchPosition(function (p) {
      if (gpsId === 'bt' || gpsId === null) return;
      nhanViTri({ lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy, h: null, q: null, ten: 'GPS', nguon: 'dt' });
    }, function (err) { tb('Lỗi GPS: ' + err.message, 3500); }, { enableHighAccuracy: true, maximumAge: 1000, timeout: 30000 });
    nutGps();
  }
  V.onKeo = function () { if (gpsTheo) { gpsTheo = false; nutGps(); } };
  var mauGps = [];
  function hieuChinh() {
    if (!canGoi()) return;
    hop('<h3>Hiệu chỉnh GPS</h3><p>Đứng tại một điểm đã biết trên bản vẽ (mốc, góc nhà, góc thửa), bật GPS, rồi chạm đúng điểm đó trên bản vẽ. Máy sẽ lấy trung bình GPS trong 10 giây và dịch vị trí GPS cho khớp. Chỉ dùng mẫu GPS sai số dưới 15 m (GPS vệ tinh), vị trí từ sóng điện thoại không được dùng để hiệu chỉnh. Máy thu RTK FIX chỉ cần 5 giây. Hiệu chỉnh lưu riêng cho GPS điện thoại và máy thu.</p>' +
      '<p class="goi">Độ dịch hiện tại: dX ' + dichGps[1].toFixed(2) + ' m, dY ' + dichGps[0].toFixed(2) + ' m</p>' +
      '<div class="hang"><button class="n d" id="hXoa">Xóa hiệu chỉnh</button><button class="n p" id="hHuy">Đóng</button><button class="n" id="hBat">Bắt đầu</button></div>', function () {
        $('hHuy').onclick = dong;
        $('hXoa').onclick = function () { dichGps = [0, 0]; var a = cd().hc || {}; delete a[hcKhoa(G.id)]; luuCd('hc', a); dong(); tb('Đã xóa hiệu chỉnh'); };
        $('hBat').onclick = function () { dong(); if (gpsId === null) batGps(); datCheDo('hc'); thanh('Chạm vào điểm bạn đang đứng trên bản vẽ', [['Hủy', function () { datCheDo(''); anThanh(); }, 'p']]); };
      });
  }
  function chayHieuChinh(pt) {
    datCheDo(''); var bd = Date.now(); mauGps = [];
    var rtk = !!(gps && gps.nguon === 'bt' && gps.q === 4), tg = rtk ? 5 : 10, MAU_TOI_THIEU = rtk ? 3 : 5;
    thanh('Đang lấy trung bình ' + (rtk ? 'RTK FIX' : 'GPS') + ', đứng yên ' + tg + ' giây...', []);
    var t = setInterval(function () {
      var con = tg - Math.floor((Date.now() - bd) / 1000);
      if (con > 0) { $('tcNoiDung').textContent = 'Đang lấy trung bình GPS, còn ' + con + ' giây (' + mauGps.length + ' mẫu)'; return; }
      clearInterval(t);
      if (!mauGps.length) { thanh('Không nhận được GPS. Thử lại ngoài trời.', [['Đóng', anThanh]]); return; }
      var tot = mauGps.filter(function (q) { return q.tot; });
      if (tot.length < MAU_TOI_THIEU) {
        var accMin = Math.round(Math.min.apply(null, mauGps.map(function (q) { return q.acc; })));
        thanh('Chưa hiệu chỉnh: chỉ có ' + tot.length + '/' + mauGps.length + ' mẫu GPS sai số dưới ' + GPS_TOT + ' m (tốt nhất ±' + accMin + ' m). Vị trí đang lấy gần đúng từ sóng điện thoại. Ra chỗ thoáng, chờ GPS vệ tinh rồi thử lại. Hiệu chỉnh cũ giữ nguyên.', [['Đóng', anThanh]]);
        return;
      }
      var sx = 0, sy = 0; tot.forEach(function (q) { sx += q.rx; sy += q.ry; });
      sx /= tot.length; sy /= tot.length;
      dichGps = [pt[0] - sx, pt[1] - sy]; var a = cd().hc || {}; a[hcKhoa(G.id)] = dichGps; luuCd('hc', a);
      thanh('Đã hiệu chỉnh: dịch dX ' + dichGps[1].toFixed(2) + ' m, dY ' + dichGps[0].toFixed(2) + ' m (' + tot.length + ' mẫu tốt)', [['Đóng', anThanh]]);
    }, 500);
  }


  // ---------- nguon vi tri: dien thoai hoac may thu GNSS qua Bluetooth ----------
  function hcKhoa(id) { return id + (nguonVt === 'bt' ? '@bt' : ''); }
  function layHc() { return G ? ((cd().hc || {})[hcKhoa(G.id)] || [0, 0]) : [0, 0]; }
  function hangQ(q) { return q === 4 ? 4 : q === 5 ? 3 : q === 2 || q === 9 ? 2 : q >= 1 ? 1 : 0; }
  function fAcc(a) { return a < 1 ? Math.max(1, Math.round(a * 100)) + ' cm' : so(a, a < 10 ? 1 : 0) + ' m'; }
  function lopFix(p) { if (p.nguon === 'bt') return p.q === 4 ? 'tot' : p.q === 5 ? 'vua' : 'kem'; return p.acc <= 5 ? 'tot' : p.acc <= GPS_TOT ? 'vua' : 'kem'; }
  function vtCu() { return !gps || Date.now() - gps.t > 3000; }
  function nhanViTri(v) {
    if (!V.goi || gpsId === null) return;
    var e = VN2000.wgs2vn(v.lat, v.lon, ktt()), g = goc();
    var acc = v.acc, tot = acc <= GPS_TOT && (v.nguon !== 'bt' || v.q >= 1), rx = e[0] - g[0], ry = e[1] - g[1];
    gps = { x: rx + (tot ? dichGps[0] : 0), y: ry + (tot ? dichGps[1] : 0), rx: rx, ry: ry, acc: acc, tot: tot, lat: v.lat, lon: v.lon, t: Date.now(), h: v.h != null ? v.h : null, q: v.q, ten: v.ten, sat: v.sat, tuoi: v.tuoi, nguon: v.nguon || 'dt' };
    if (gpsTheo) { V.den(gps.x, gps.y, gpsDaDen ? 0 : (V.s < 0.5 ? 2 : V.s)); gpsDaDen = true; }
    mauGps.push(gps); if (mauGps.length > 60) mauGps.shift();
    ngheVt.slice().forEach(function (f) { f(gps); });
    chipGps(); capNhatToaDo(); if (mucTieu) capNhatTimDiem(); if (cheDo === 'gd') capNhatGhiDiem(); V.ve();
  }
  function tatGps() {
    if (gpsId !== null && gpsId !== 'bt') navigator.geolocation.clearWatch(gpsId);
    gpsId = null; gps = null; gpsTheo = false; nutGps(); chipGps(); capNhatToaDo(); V.ve();
    if (cheDo === 'gd') capNhatGhiDiem();
  }
  function datNguon(n) {
    if (n === nguonVt) return;
    var dangBat = gpsId !== null; if (dangBat) tatGps();
    nguonVt = n; luuCd('nguon', n); dichGps = layHc();
    if (n !== 'bt') { dungGiaLap(); if (window.HDAndroid && window.HDAndroid.btNgat) window.HDAndroid.btNgat(); btTT = 'tat'; }
    if (trang === 'pCai') caiDat();
    if (dangBat) batGps();
  }
  function batDauBt() {
    if (gpsId !== null && gpsId !== 'bt') navigator.geolocation.clearWatch(gpsId);
    gpsId = 'bt'; gpsTheo = true; gpsDaDen = false; nutGps(); chipGps();
    if (cheDo === 'gd') capNhatGhiDiem();
  }
  function batBt() {
    var m = cd().mayThu, A = window.HDAndroid && window.HDAndroid.btCo ? window.HDAndroid : null;
    if (btTT === 'daNoi' || btTT === 'giaLap' || btTT === 'dangNoi' || btTT === 'mat') { batDauBt(); return; }
    if (m && m.dc === 'gialap') { batGiaLap(); batDauBt(); return; }
    if (m && A && A.btCo() === 'ok') { noiMay(m); batDauBt(); return; }
    moMayThu();
  }
  function noiMay(d) {
    dungGiaLap(); btTen = d.ten || d.dc; btTT = 'dangNoi'; btLuc = Date.now();
    window.HDAndroid.btKetNoi(d.dc, d.loai || 'c', btTen);
  }
  var boGhep = new NMEA.BoGhep(function (v) {
    if (v.khong) { btKhong = v; if (gpsId === 'bt') chipGps(); return; }
    btKhong = null; v.nguon = 'bt';
    if (gpsId === 'bt') nhanViTri(v);
  });
  window.hdNmea = function (ds) { btLuc = Date.now(); (ds || []).forEach(function (l) { try { boGhep.nap(l); } catch (e) { } }); };
  window.hdBtTrangThai = function (tt, ct) {
    btTT = tt;
    if (tt === 'daNoi') { btTen = ct || btTen; btLuc = Date.now(); tb('Đã nối máy thu ' + btTen); }
    else if (tt === 'mat') tb('Mất kết nối máy thu, đang nối lại...', 3000);
    else if (tt === 'loi') tb(ct || 'Lỗi Bluetooth', 4500);
    chipGps(); if (trang === 'pCai') caiDat();
    if (hopMay && !$('hop').classList.contains('an')) moMayThu();
  };
  var choQuyen = null;
  window.hdBtQuyen = function (ok) { var f = choQuyen; choQuyen = null; if (f) f(ok); };
  window.hdBtThay = function (d) {
    if (!d || !d.dc || dsThay.some(function (q) { return q.dc === d.dc; })) return;
    dsThay.push(d); if (hopMay && !$('hop').classList.contains('an')) moMayThu();
  };
  setInterval(function () { if (gpsId === 'bt') { chipGps(); if (cheDo === 'gd') capNhatGhiDiem(); } }, 1000);
  function trangThaiMay() {
    if (btTT === 'giaLap') return 'Đang dùng máy thu giả lập (vị trí thử, không phải đo thật).';
    if (btTT === 'daNoi') return 'Đã nối ' + btTen + (Date.now() - btLuc > 5000 ? ', nhưng chưa nhận NMEA. Bật xuất NMEA (GGA, GST) qua Bluetooth trên máy thu.' : '.');
    if (btTT === 'dangNoi') return 'Đang nối ' + btTen + '...';
    if (btTT === 'mat') return 'Mất kết nối ' + btTen + ', đang nối lại.';
    return 'Chưa nối máy thu.';
  }
  var dsThay = [], hopMay = false;
  function moMayThu() {
    var A = window.HDAndroid && window.HDAndroid.btCo ? window.HDAndroid : null, c = A ? A.btCo() : 'khong';
    if (c === 'quyen') { choQuyen = function (ok) { if (ok) moMayThu(); else tb('Cần quyền Bluetooth để nối máy thu', 3500); }; A.btXinQuyen(false); return; }
    if (c === 'tat') { choQuyen = function (ok) { if (ok) moMayThu(); }; A.btBat(); return; }
    var ds = []; try { ds = A ? JSON.parse(A.btDanhSach() || '[]') : []; } catch (e) { ds = []; }
    dsThay.forEach(function (d) { if (!ds.some(function (q) { return q.dc === d.dc; })) ds.push(d); });
    var m = cd().mayThu || {}, dangDung = function (d) { return m.dc === d.dc && (btTT === 'daNoi' || btTT === 'dangNoi' || btTT === 'mat'); };
    var h = '<h3>Máy thu GNSS</h3><p class="goi">' + esc(trangThaiMay()) + '</p><ul class="ds">' +
      (ds.length ? ds.map(function (d, i) { return '<li><div class="t"><b>' + esc(d.ten) + '</b><br><small>' + (d.loai === 'b' ? 'BLE' : 'Bluetooth') + ' · ' + esc(d.dc) + '</small></div><button class="n' + (dangDung(d) ? ' p' : '') + '" data-i="' + i + '">' + (dangDung(d) ? 'Đang dùng' : 'Nối') + '</button></li>'; }).join('')
        : '<li><div class="t"><small>' + (c === 'khong' ? 'Bluetooth chỉ dùng được trong ứng dụng LandView trên điện thoại có Bluetooth.' : 'Chưa thấy máy thu đã ghép đôi.') + '</small></div></li>') +
      '</ul><p class="goi">Ghép đôi máy thu trong cài đặt Bluetooth của điện thoại, bật xuất NMEA (GGA, GST) qua Bluetooth trên máy thu rồi bấm Nối. Máy thu dùng BLE thì bấm Tìm BLE.</p>' +
      '<div class="hang">' + (c === 'ok' ? '<button class="n p" id="mtQuet">Tìm BLE</button>' : '') + '<button class="n p" id="mtGia">Giả lập</button>' + (btTT !== 'tat' ? '<button class="n d" id="mtNgat">Ngắt</button>' : '') + '<button class="n" id="mtDong">Đóng</button></div>';
    hop(h, function (e) {
      hopMay = true;
      $('mtDong').onclick = function () { hopMay = false; dong(); };
      e.querySelectorAll('[data-i]').forEach(function (b) {
        b.onclick = function () {
          var d = ds[+b.dataset.i]; if (dangDung(d)) { hopMay = false; dong(); return; }
          luuCd('mayThu', d); datNguon('bt'); noiMay(d); batDauBt(); hopMay = false; dong();
        };
      });
      if ($('mtQuet')) $('mtQuet').onclick = function () {
        if (!A.btCoQuyenQuet()) { choQuyen = function (ok) { if (ok) { A.btQuet(10); tb('Đang tìm máy thu BLE trong 10 giây'); } }; A.btXinQuyen(true); return; }
        A.btQuet(10); tb('Đang tìm máy thu BLE trong 10 giây');
      };
      $('mtGia').onclick = function () {
        if (!canGoi()) return;
        if (A) A.btNgat();
        luuCd('mayThu', { dc: 'gialap', ten: 'Máy thu giả lập' }); datNguon('bt'); batGiaLap(); batDauBt(); hopMay = false; dong();
        tb('Giả lập: 3 giây GPS, 5 giây FLOAT rồi FIX tại tâm màn hình', 3500);
      };
      if ($('mtNgat')) $('mtNgat').onclick = function () {
        dungGiaLap(); if (A) A.btNgat(); btTT = 'tat'; if (gpsId === 'bt') tatGps(); hopMay = false; dong(); if (trang === 'pCai') caiDat();
      };
    });
  }
  function batGiaLap() {
    dungGiaLap(); btTT = 'giaLap'; btTen = 'Máy thu giả lập'; btLuc = Date.now();
    var bd = Date.now(), goc0 = null, k = 0;
    function buoc() {
      if (!goc0) {
        if (!V.goi) return; var g = goc(), c = gps ? [gps.rx, gps.ry] : [V.cx, V.cy], l = VN2000.vn2wgs(g[0] + c[0], g[1] + c[1], ktt());
        if (!isFinite(l[0])) return; goc0 = { lat: l[0], lon: l[1] };
      }
      var t = (Date.now() - bd) / 1000, q = t < 3 ? 1 : t < 8 ? 5 : 4, sd = q === 4 ? 0.006 : q === 5 ? 0.1 : 1.2;
      function n() { return (Math.random() + Math.random() + Math.random() - 1.5) * sd; }
      var lat = goc0.lat + n() / 111320, lon = goc0.lon + n() / (111320 * Math.cos(goc0.lat * Math.PI / 180));
      window.hdNmea(NMEA.tao({ lat: lat, lon: lon, q: q, h: 8.5 + n(), sat: 14 + (k++ % 4), hdop: 0.8, acc: q === 4 ? 0.012 : q === 5 ? 0.18 : 1.8 }));
    }
    giaLapHen = setInterval(buoc, 1000); setTimeout(buoc, 50);
  }
  function dungGiaLap() { if (giaLapHen) { clearInterval(giaLapHen); giaLapHen = null; } if (btTT === 'giaLap') btTT = 'tat'; }

  // ---------- ghi diem do hien truong ----------
  function cdGd() { var c = cd().gd || {}; return { tt: c.tt != null ? c.tt : 'P', N: c.N || 1, ma: c.ma || '', tu: c.tu || 1 }; }
  function soTiep(tt) {
    var m = 0, re = new RegExp('^' + tt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(\\d+)$');
    dsDiem.forEach(function (d) { var k = re.exec(String(d.so)); if (k) m = Math.max(m, +k[1]); });
    return tt + Math.max(m + 1, cdGd().tu);
  }
  var doTB = null, diemCuoi = null;
  function capNhatGhiDiem(dung) {
    if (cheDo !== 'gd') return;
    var c = cdGd();
    if (dung || !$('gdXY') || tc.loai !== 'gd') {
      var nut = doTB ? [['Hủy đo', huyTB, 'd', 'dong']] : [[c.N > 1 ? 'Ghi TB ' + c.N : 'Ghi điểm', ghiDiemNgay, '', 'ghiDiem'], ['Tùy chọn', tuyChonGd, 'p', 'caiDat'], ['Danh sách', dsDiemMo, 'p', 'danhSach']];
      if (diemCuoi && !doTB) nut.push(['Sửa ' + diemCuoi.so, function () { suaDiem(diemCuoi); }, 'p', 've']);
      if (!doTB) nut.push(['Thoát', function () { datCheDo(''); anThanh(); }, 'p', 'dong']);
      sheet({ loai: 'gd', dau: '<div class="hang1"><div class="td1" id="gdSo"></div><div class="dtSo" id="gdFix"></div></div><div class="td2 mot so" id="gdXY"></div>', nut: nut, dong: false });
    }
    $('gdSo').textContent = (doTB ? 'Đang đo ' + doTB.so : 'Điểm ' + soTiep(c.tt)) + (c.ma ? ' · ' + c.ma : '');
    var f = $('gdFix'), xy = $('gdXY');
    if (vtCu()) {
      f.className = 'dtSo kem'; f.innerHTML = '<small>chờ vị trí</small>';
      xy.textContent = gpsId === null ? 'Vị trí đang tắt' : $('gpsChip').textContent || 'Đang chờ vị trí';
      return;
    }
    f.className = 'dtSo ' + lopFix(gps);
    f.innerHTML = esc(gps.nguon === 'bt' ? gps.ten : 'GPS') + '<small>±' + fAcc(gps.acc) + '</small>';
    var g = goc();
    xy.textContent = doTB ? 'Lần đo ' + doTB.mau.length + '/' + doTB.N + ', giữ máy đứng yên' : 'X ' + f3(g[1] + gps.y) + '  Y ' + f3(g[0] + gps.x) + (gps.h != null ? '  H ' + gps.h.toFixed(2) : '');
  }
  function ghiDiemNgay() {
    if (!G) return;
    if (vtCu()) { tb('Chưa có vị trí, chờ máy thu hoặc GPS'); return; }
    if (!gps.tot && !confirm('Vị trí đang gần đúng (±' + fAcc(gps.acc) + '). Vẫn ghi điểm?')) return;
    var c = cdGd();
    doTB = { N: c.N, mau: [gps], so: soTiep(c.tt), ma: c.ma };
    if (c.N <= 1) { xongTB(); return; }
    doTB.f = function (p) { if (!doTB) return; doTB.mau.push(p); if (doTB.mau.length >= doTB.N) xongTB(); };
    ngheVt.push(doTB.f); capNhatGhiDiem(true);
  }
  function huyTB() {
    if (doTB && doTB.f) { var f = doTB.f; ngheVt = ngheVt.filter(function (q) { return q !== f; }); }
    doTB = null; if (cheDo === 'gd') capNhatGhiDiem(true);
  }
  function xongTB() {
    var t = doTB; if (t.f) { var f0 = t.f; ngheVt = ngheVt.filter(function (q) { return q !== f0; }); }
    doTB = null;
    var ms = t.mau, n = ms.length, sx = 0, sy = 0, sh = 0, nh = 0, sa = 0, xau = ms[0];
    ms.forEach(function (p) { sx += p.x; sy += p.y; sa += p.acc; if (p.h != null) { sh += p.h; nh++; } if ((p.nguon === 'bt' ? hangQ(p.q) : 0) < (xau.nguon === 'bt' ? hangQ(xau.q) : 0)) xau = p; });
    var mx = sx / n, my = sy / n, lech = 0;
    ms.forEach(function (p) { lech += (p.x - mx) * (p.x - mx) + (p.y - my) * (p.y - my); });
    var g = goc(), d = {
      goi: G.id, so: t.so, X: +(g[1] + my).toFixed(4), Y: +(g[0] + mx).toFixed(4), H: nh ? +(sh / nh).toFixed(4) : null, ma: t.ma, ghi: '', anh: [],
      acc: +(sa / n).toFixed(3), fix: xau.nguon === 'bt' ? xau.ten : 'GPS ĐT', q: xau.nguon === 'bt' ? xau.q : null, soMau: n, lech: n > 1 ? +Math.sqrt(lech / n).toFixed(3) : null,
      nguon: xau.nguon, hc: dichGps[0] || dichGps[1] ? 1 : 0, luc: Date.now()
    };
    Kho.luu('diem', d).then(function () {
      dsDiem.push(d); diemCuoi = d; rung(40);
      tb('Đã ghi ' + d.so + ' · ' + d.fix + ' ±' + fAcc(d.acc) + (n > 1 ? ' · TB ' + n + ' lần' : ''), 2600);
      capNhatGhiDiem(true); V.ve();
    }).catch(function (e) { tb('Lỗi lưu điểm: ' + e.message, 4000); capNhatGhiDiem(true); });
  }
  function tuyChonGd() {
    var c = cdGd();
    hop('<h3>Tùy chọn ghi điểm</h3><div class="hai"><div><label>Tiền tố số hiệu</label><input id="gdTt" type="text" value="' + esc(c.tt) + '"></div><div><label>Bắt đầu từ số</label><input id="gdTu" type="number" inputmode="numeric" value="' + c.tu + '"></div></div>' +
      '<label>Mã điểm (ghi kèm mỗi điểm)</label><input id="gdMa" type="text" value="' + esc(c.ma) + '" placeholder="Ví dụ: MOC, GOC, TUONG">' +
      '<label>Số lần đo lấy trung bình</label><select id="gdN">' + [1, 3, 5, 10, 20, 30].map(function (k) { return '<option value="' + k + '"' + (k === c.N ? ' selected' : '') + '>' + (k === 1 ? '1 lần (ghi ngay)' : k + ' lần') + '</option>'; }).join('') + '</select>' +
      '<p class="goi">Số hiệu tự tăng theo điểm lớn nhất đã có. Với RTK, nên chờ FIX rồi đo 5 đến 10 lần.</p>' +
      '<div class="hang"><button class="n p" id="gdHuy">Hủy</button><button class="n" id="gdOk">Lưu</button></div>', function () {
        $('gdHuy').onclick = dong;
        $('gdOk').onclick = function () {
          luuCd('gd', { tt: $('gdTt').value.trim(), tu: Math.max(1, parseInt($('gdTu').value, 10) || 1), ma: $('gdMa').value.trim(), N: +$('gdN').value || 1 });
          dong(); capNhatGhiDiem(true);
        };
      });
  }
  var nhanAnh = null;
  function suaDiem(d) {
    ghiDangSua = d; d.anh = d.anh || []; nhanAnh = d.so + '  X ' + f3(d.X) + '  Y ' + f3(d.Y);
    var h = '<h3>Điểm ' + esc(d.so) + '</h3><div class="goi">X ' + f3(d.X) + '  Y ' + f3(d.Y) + (d.H != null ? '  H ' + d.H.toFixed(3) : '') + '<br>' + esc(d.fix) + ' ±' + fAcc(d.acc) + (d.soMau > 1 ? ' · TB ' + d.soMau + ' lần, lệch ' + fAcc(d.lech || 0) : '') + ' · ' + new Date(d.luc).toLocaleString('vi-VN') + '</div>' +
      '<div class="hai"><div><label>Số hiệu</label><input id="sdSo" type="text" value="' + esc(d.so) + '"></div><div><label>Mã</label><input id="sdMa" type="text" value="' + esc(d.ma || '') + '"></div></div>' +
      '<label>Độ cao H (m)</label><input id="sdH" type="text" inputmode="decimal" value="' + (d.H != null ? d.H : '') + '">' +
      '<label>Ghi chú</label><textarea id="sdGhi">' + esc(d.ghi || '') + '</textarea><div class="anh" id="gAnh"></div>' +
      '<div class="hang"><button class="n d" id="sdXoa">Xóa</button><button class="n p" id="gChup">Ảnh</button><button class="n p" id="sdDan">Dẫn tới</button><button class="n p" id="sdHuy">Hủy</button><button class="n" id="sdLuu">Lưu</button></div>';
    hop(h, function () {
      veAnh();
      $('gChup').onclick = function () { $('fAnh').value = ''; $('fAnh').click(); };
      $('sdHuy').onclick = function () { ghiDangSua = null; nhanAnh = null; Kho.lay('diem', d.id).then(function (r) { if (r) d.anh = r.anh || []; }); dong(); };
      $('sdDan').onclick = function () { ghiDangSua = null; nhanAnh = null; dong(); var g = goc(); if (cheDo === 'gd') datCheDo(''); batTimDiem([d.Y - g[0], d.X - g[1]], 'Điểm ' + d.so); };
      $('sdXoa').onclick = function () {
        if (!confirm('Xóa điểm ' + d.so + '?')) return;
        Kho.xoa('diem', d.id).then(function () { dsDiem = dsDiem.filter(function (q) { return q !== d; }); if (diemCuoi === d) diemCuoi = null; ghiDangSua = null; dong(); V.ve(); if (cheDo === 'gd') capNhatGhiDiem(true); });
      };
      $('sdLuu').onclick = function () {
        var s = $('sdSo').value.trim(); if (!s) { tb('Nhập số hiệu'); return; }
        var hv = String($('sdH').value).trim().replace(',', '.');
        d.so = s; d.ma = $('sdMa').value.trim(); d.ghi = $('sdGhi').value; d.H = hv === '' ? null : (isFinite(+hv) ? +hv : d.H);
        Kho.luu('diem', d).then(function () { ghiDangSua = null; nhanAnh = null; dong(); V.ve(); tb('Đã lưu ' + d.so); if (cheDo === 'gd') capNhatGhiDiem(true); });
      };
    });
  }
  function dsDiemMo() {
    if (!canGoi()) return;
    var a = dsDiem.slice().sort(function (x, y) { return x.luc - y.luc; });
    hop('<h3>Điểm đo hiện trường (' + a.length + ')</h3><ul class="ds">' + (a.length ? a.map(function (d, i) {
      return '<li data-i="' + i + '"><div class="t"><b>' + esc(d.so) + (d.ma ? ' · ' + esc(d.ma) : '') + '</b> <small>' + esc(d.fix) + ' ±' + fAcc(d.acc) + (d.anh && d.anh.length ? ' · ' + d.anh.length + ' ảnh' : '') + '</small><br><small class="so">X ' + f3(d.X) + '  Y ' + f3(d.Y) + (d.H != null ? '  H ' + d.H.toFixed(2) : '') + '</small></div></li>';
    }).join('') : '<li><div class="t"><small>Chưa có điểm. Trên bản đồ chọn công cụ Ghi điểm, đứng tại vị trí cần đo rồi bấm Ghi điểm.</small></div></li>') + '</ul>' +
      '<p class="goi">TXT dạng: Số hiệu X Y H Mã, nhập được vào MicroStation, GCADAS.</p>' +
      '<div class="hang"><button class="n p" id="ddTxt">TXT</button><button class="n p" id="ddCsv">CSV</button><button class="n p" id="ddDxf">DXF</button><button class="n" id="ddDong">Đóng</button></div>', function (e) {
        $('ddDong').onclick = dong;
        $('ddTxt').onclick = function () { xuatDiem('txt'); };
        $('ddCsv').onclick = function () { xuatDiem('csv'); };
        $('ddDxf').onclick = function () { xuatDxf(true); };
        e.querySelectorAll('[data-i]').forEach(function (li) { li.onclick = function () { suaDiem(a[+li.dataset.i]); }; });
      });
  }
  function tenTep(duoi) { return String(G.ten || 'banve').replace(/[\\/:*?"<>|]/g, '_') + '_diemdo.' + duoi; }
  function xuatDiem(kieu) {
    if (!dsDiem.length) { tb('Chưa có điểm đo'); return; }
    var a = dsDiem.slice().sort(function (x, y) { return x.luc - y.luc; });
    if (kieu === 'txt') {
      var s = a.map(function (d) { return [String(d.so).replace(/\s+/g, '_'), d.X.toFixed(3), d.Y.toFixed(3), (d.H != null ? d.H : 0).toFixed(3)].concat(d.ma ? [d.ma.replace(/\s+/g, '_')] : []).join(' '); }).join('\r\n') + '\r\n';
      chiaSe(tenTep('txt'), new Blob([s], { type: 'text/plain' })); return;
    }
    function q(v) { v = v == null ? '' : String(v); return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
    var k = ktt(), dong0 = ['SoHieu', 'X', 'Y', 'H', 'Ma', 'GhiChu', 'SaiSo_m', 'LoaiFix', 'SoLanDo', 'DoLech_m', 'ThoiGian', 'Lat', 'Lon', 'KTT'].join(',');
    var rows = a.map(function (d) {
      var l = VN2000.vn2wgs(d.Y, d.X, k);
      return [d.so, d.X.toFixed(3), d.Y.toFixed(3), d.H != null ? d.H.toFixed(3) : '', d.ma || '', d.ghi || '', d.acc, d.fix, d.soMau, d.lech != null ? d.lech : '', new Date(d.luc).toLocaleString('vi-VN'), l[0].toFixed(8), l[1].toFixed(8), k].map(q).join(',');
    });
    chiaSe(tenTep('csv'), new Blob(['﻿' + dong0 + '\r\n' + rows.join('\r\n') + '\r\n'], { type: 'text/csv' }));
  }
  function timDiemDo(x, y) {
    var g = goc(), tol = 22 / V.s;
    return dsDiem.find(function (d) { return Math.hypot(d.Y - g[0] - x, d.X - g[1] - y) < tol; });
  }
  function hienDiemDo(d) {
    var g = goc(), p = [d.Y - g[0], d.X - g[1]];
    sheet({ loai: 'dd', dau: '<div class="hang1"><div class="td1">Điểm ' + esc(d.so) + (d.ma ? ' · ' + esc(d.ma) : '') + '</div><div class="dtSo ' + (d.q === 4 ? 'tot' : d.q === 5 ? 'vua' : 'kem') + '">' + esc(d.nguon === 'bt' ? d.fix : 'GPS') + '<small>±' + fAcc(d.acc) + '</small></div></div><div class="td2 mot so">X ' + f3(d.X) + '  Y ' + f3(d.Y) + (d.H != null ? '  H ' + d.H.toFixed(2) : '') + '</div>',
      nut: [['Dẫn tới', function () { batTimDiem(p, 'Điểm ' + d.so); }, '', 'dan'], ['Dẫn đường', function () { danDuong(p); }, 'p', 'xe'], ['Chia sẻ', function () { chiaSeViTri(p, 'Điểm ' + d.so); }, 'p', 'chiaSe'], ['Sửa', function () { suaDiem(d); }, 'p', 've'], ['Chép', function () { chep(d.so + '\t' + f3(d.X) + '\t' + f3(d.Y) + (d.H != null ? '\t' + d.H.toFixed(3) : '')); }, 'p', 'chep'], ['Danh sách', dsDiemMo, 'p', 'danhSach']] });
  }

  // ---------- nen ban do offline ----------
  function kichCo(kb) { return kb >= 1024 * 1024 ? so(kb / 1048576, 1) + ' GB' : kb >= 1024 ? so(kb / 1024, 1) + ' MB' : Math.round(kb) + ' KB'; }
  function napGoiNen() {
    return Kho.tatCa('goiNen').then(function (ds) {
      V.goiNen = ds.filter(function (g) { return g.so > 0 && g.bb; }); V.xoaNhoOff(); V.ve();
      if ($('soNenOff')) $('soNenOff').textContent = V.goiNen.length ? V.goiNen.length + ' gói' : '';
      apNen(); return ds;
    }).catch(function () { return []; });
  }
  function bbTile(z, x, y) {
    var n = Math.pow(2, z);
    function lat(t) { return Math.atan(Math.sinh(Math.PI * (1 - 2 * t / n))) * 180 / Math.PI; }
    return [x / n * 360 - 180, lat(y + 1), (x + 1) / n * 360 - 180, lat(y)];
  }
  function bbVn(bb) {
    var k = ktt(), g = goc(), ps = [[bb[1], bb[0]], [bb[1], bb[2]], [bb[3], bb[0]], [bb[3], bb[2]]].map(function (q) { var e = VN2000.wgs2vn(q[0], q[1], k); return [e[0] - g[0], e[1] - g[1]]; });
    return V.bb([].concat.apply([], ps));
  }
  function quanLyNen() {
    hopMay = false;
    napGoiNen().then(function (ds) {
      var tong = ds.reduce(function (s, g) { return s + (g.kb || 0); }, 0);
      hop('<h3>Nền bản đồ offline</h3><ul class="ds">' + (ds.length ? ds.map(function (g, i) {
        return '<li><div class="t"><b>' + esc(g.ten) + '</b><br><small>Zoom ' + g.zMin + (g.zMax > g.zMin ? ' đến ' + g.zMax : '') + ' · ' + so(g.so, 0) + ' ảnh · ' + kichCo(g.kb || 0) + (g.xong === false ? ' · chưa xong' : '') + '</small></div>' + (g.so ? '<button class="n p" data-xem="' + i + '">Xem</button>' : '') + '<button class="n d" data-xoa="' + i + '">Xóa</button></li>';
      }).join('') : '<li><div class="t"><small>Chưa có gói nền offline nào.</small></div></li>') + '</ul>' +
        '<p class="goi">Đang dùng ' + kichCo(tong) + '<span id="nfCon"></span>. Khi mất mạng, bản đồ tự chuyển sang nền offline. Gói MBTiles, ZIP (thư mục z/x/y) làm được bằng QGIS từ ảnh trực giao, bản đồ quét của bạn.</p>' +
        '<div class="hang"><button class="n p" id="nfNhap">Nhập gói</button><button class="n p" id="nfDong">Đóng</button><button class="n" id="nfTai">Tải vùng</button></div>', function (e) {
          $('nfDong').onclick = dong;
          $('nfNhap').onclick = function () { dong(); $('fNen').value = ''; $('fNen').click(); };
          $('nfTai').onclick = function () { taiVung(); };
          e.querySelectorAll('[data-xem]').forEach(function (b) {
            b.onclick = function () {
              var g = ds[+b.dataset.xem]; dong(); if (!canGoi()) return;
              if (!ktt()) { tb('Bản vẽ chưa có kinh tuyến trục'); return; }
              chonNen('offline'); hienTrang('pVe'); V.toanBo(bbVn(g.bb));
            };
          });
          e.querySelectorAll('[data-xoa]').forEach(function (b) {
            b.onclick = function () {
              var g = ds[+b.dataset.xoa]; if (!confirm('Xóa gói nền "' + g.ten + '"?')) return;
              if (taiDang && taiDang.goi.id === g.id) taiDang.dung = true;
              Kho.xoaKhoang('nenO', g.id + '/', g.id + '/￿').then(function () { return Kho.xoa('goiNen', g.id); }).then(quanLyNen);
            };
          });
          if (navigator.storage && navigator.storage.estimate) navigator.storage.estimate().then(function (u) { if (u && u.quota && $('nfCon')) $('nfCon').textContent = ', máy còn cho phép thêm khoảng ' + kichCo((u.quota - (u.usage || 0)) / 1024); }).catch(function () { });
        });
    });
  }
  var NGUON_CAM = /(^|\.)(google\.[a-z.]+|googleapis\.com|gstatic\.com|arcgisonline\.com|arcgis\.com|openstreetmap\.org|openstreetmap\.fr|virtualearth\.net|bing\.com)$/i;
  function dsOTile(bb, z0, z1) {
    var ds = [];
    for (var z = z0; z <= z1; z++) {
      var x0 = Math.floor(V.lon2x(bb[0], z)), x1 = Math.floor(V.lon2x(bb[2], z)), y0 = Math.floor(V.lat2y(bb[3], z)), y1 = Math.floor(V.lat2y(bb[1], z));
      for (var x = x0; x <= x1; x++) for (var y = y0; y <= y1; y++) { ds.push([z, x, y]); if (ds.length > 60000) return ds; }
    }
    return ds;
  }
  function bbWgs(b) {
    var k = ktt(), g = goc(), lo = [b[0], b[2]], la = [b[1], b[3]], a = [180, 90, -180, -90];
    lo.forEach(function (x) { la.forEach(function (y) { var l = VN2000.vn2wgs(g[0] + x, g[1] + y, k); a[0] = Math.min(a[0], l[1]); a[2] = Math.max(a[2], l[1]); a[1] = Math.min(a[1], l[0]); a[3] = Math.max(a[3], l[0]); }); });
    return a;
  }
  function taiVung() {
    if (!canGoi()) return;
    if (!ktt()) { tb('Bản vẽ chưa có kinh tuyến trục nên chưa tải được nền'); return; }
    var c = cd(), z = V.zNen(), vung = 'xem';
    var opt = function (sel) { var s = ''; for (var k = 10; k <= 21; k++) s += '<option value="' + k + '"' + (k === sel ? ' selected' : '') + '>' + k + '</option>'; return s; };
    hop('<h3>Tải nền offline</h3><label>Vùng tải</label><div class="doan" id="tvVung"><button data-v="xem" class="bat">Vùng đang xem</button><button data-v="bv">Toàn bản vẽ</button></div>' +
      '<div class="hai"><div><label>Zoom từ</label><select id="tvZ0">' + opt(Math.max(10, Math.min(z - 2, 18))) + '</select></div><div><label>đến</label><select id="tvZ1">' + opt(Math.min(20, Math.max(z + 1, 18))) + '</select></div></div>' +
      '<label>Nguồn ảnh (địa chỉ dạng {z}/{x}/{y})</label><input id="tvUrl" type="text" autocomplete="off" placeholder="https://may-chu-cua-ban/{z}/{x}/{y}.jpg" value="' + esc(c.nguonOff || '') + '">' +
      '<label>Tên gói</label><input id="tvTen" type="text" value="' + esc((G.ten || 'Vùng') + ' (' + new Date().toLocaleDateString('vi-VN') + ')') + '">' +
      '<p class="goi" id="tvUoc"></p><p class="goi">Google, Esri và OpenStreetMap không cho tải trước để dùng offline, nên LandView không tải từ các nguồn đó. Hãy dùng nguồn bạn có quyền dùng offline (máy chủ ảnh của bạn, gói dịch vụ cho phép tải), hoặc Nhập gói MBTiles, ZIP.</p>' +
      '<div class="hang"><button class="n p" id="tvHuy">Hủy</button><button class="n" id="tvTai">Tải</button></div>', function () {
        function bbChon() { return bbWgs(vung === 'bv' ? V.khung() : V.vung()); }
        function uoc() {
          var z0 = +$('tvZ0').value, z1 = +$('tvZ1').value; if (z1 < z0) { var t = z0; z0 = z1; z1 = t; }
          var n = dsOTile(bbChon(), z0, z1).length;
          $('tvUoc').innerHTML = n > 60000 ? '<b>Quá nhiều ảnh (trên 60.000).</b> Giảm zoom tối đa hoặc chọn vùng nhỏ hơn.' : 'Khoảng <b>' + so(n, 0) + ' ảnh</b>, cỡ ' + kichCo(n * 18) + ' (ảnh vệ tinh trung bình 18 KB).';
          return n;
        }
        $('tvVung').querySelectorAll('[data-v]').forEach(function (b) { b.onclick = function () { vung = b.dataset.v; $('tvVung').querySelectorAll('[data-v]').forEach(function (q) { q.classList.toggle('bat', q === b); }); uoc(); }; });
        $('tvZ0').onchange = uoc; $('tvZ1').onchange = uoc; uoc();
        $('tvHuy').onclick = dong;
        $('tvTai').onclick = function () {
          var url = $('tvUrl').value.trim(), host = '';
          try { host = new URL(url.replace(/\{[^}]*\}/g, '0')).hostname; } catch (e) { host = ''; }
          if (!/^https?:\/\//i.test(url) || !host || url.indexOf('{z}') < 0 || url.indexOf('{x}') < 0 || !/\{-?y\}/.test(url)) { tb('Địa chỉ nguồn phải có dạng https://.../{z}/{x}/{y}', 3500); return; }
          if (NGUON_CAM.test(host)) { tb('Nguồn ' + host + ' không cho phép tải để dùng offline', 4000); return; }
          if (uoc() > 60000) return;
          var z0 = +$('tvZ0').value, z1 = +$('tvZ1').value; if (z1 < z0) { var t = z0; z0 = z1; z1 = t; }
          luuCd('nguonOff', url); var bb = bbChon(), ten = $('tvTen').value.trim() || host;
          dong(); batTai({ url: url, host: host, bb: bb, z0: z0, z1: z1, ten: ten });
        };
      });
  }
  var taiDang = null;
  function layTile(url) {
    var u = window.HDAndroid ? '/tai?u=' + encodeURIComponent(url) : url;
    return fetch(u).then(function (r) {
      if (r.status === 404 || r.status === 204) return null;
      if (!r.ok) { var e = new Error('Mã ' + r.status); e.ma = r.status; throw e; }
      return r.blob();
    }).then(function (b) { return b && b.size > 60 ? b : null; });
  }
  function thanhTai() {
    var t = taiDang; if (!t) return;
    var tl = Math.round(100 * (t.xong + t.bo) / t.ds.length);
    var s = 'Đang tải nền offline ' + tl + '%\n' + so(t.so, 0) + ' ảnh · ' + kichCo(t.kb) + (t.loi ? ' · ' + t.loi + ' lỗi' : '');
    if (tc.loai === 'taiNen' && $('tcNoiDung').firstChild) { var d = String(s).split('\n'); $('tcNoiDung').innerHTML = '<div class="td1">' + esc(d[0]) + '</div><div class="td2">' + esc(d[1]) + '</div>'; }
    else if (tc.loai === 'chinh' || tc.loai === 'taiNen') thanh(s, [['Dừng', function () { if (taiDang) taiDang.dung = true; }, 'd', 'dong']], 'taiNen');
  }
  function batTai(o) {
    if (taiDang) { tb('Đang tải một vùng khác'); return; }
    var ds = dsOTile(o.bb, o.z0, o.z1);
    var goi = { id: Kho.id(), ten: o.ten, nguon: o.host, zMin: o.z0, zMax: o.z1, bb: o.bb, so: 0, kb: 0, luc: Date.now(), xong: false };
    var t = taiDang = { goi: goi, ds: ds, i: 0, xong: 0, bo: 0, so: 0, kb: 0, loi: 0, loiLienTiep: 0, dung: false, buf: [], chay: 0, maLoi: 0 };
    function ghiBuf(het) {
      if (!t.buf.length || (!het && t.buf.length < 40)) return Promise.resolve();
      var b = t.buf; t.buf = [];
      return Kho.luuNhieu('nenO', b).then(function () { goi.so = t.so; goi.kb = t.kb; return Kho.luu('goiNen', goi); });
    }
    function mot() {
      if (t.dung || t.i >= t.ds.length) { t.chay--; if (!t.chay) ket(); return; }
      var q = t.ds[t.i++], z = q[0], x = q[1], y = q[2];
      var url = o.url.replace('{z}', z).replace('{x}', x).replace('{-y}', Math.pow(2, z) - 1 - y).replace('{y}', y).replace('{s}', 'abc'.charAt((x + y) % 3));
      (function thu(lan) {
        layTile(url).then(function (b) {
          t.loiLienTiep = 0;
          if (b) { t.buf.push({ id: goi.id + '/' + z + '/' + x + '/' + y, b: b }); t.so++; t.kb += b.size / 1024; } else t.bo++;
          t.xong++;
          return ghiBuf(false);
        }).then(mot, function (e) {
          if (e && (e.ma === 401 || e.ma === 403)) { t.maLoi = e.ma; t.dung = true; t.loi++; mot(); return; }
          if (lan < 2) { setTimeout(function () { thu(lan + 1); }, 600 * (lan + 1)); return; }
          t.loi++; t.loiLienTiep++; t.bo++;
          if (t.loiLienTiep > 30) t.dung = true;
          mot();
        });
      })(0);
    }
    function ket() {
      clearInterval(hen);
      var dung = t.dung && t.i < t.ds.length;
      ghiBuf(true).then(function () { goi.so = t.so; goi.kb = t.kb; goi.xong = !dung; return goi.so ? Kho.luu('goiNen', goi) : Kho.xoa('goiNen', goi.id); }).then(function () {
        taiDang = null; napGoiNen();
        if (tc.loai === 'taiNen') anThanh();
        if (t.maLoi) tb('Nguồn ảnh từ chối (mã ' + t.maLoi + '). Kiểm tra địa chỉ hoặc khóa truy cập.', 5000);
        else if (!t.so) tb('Không tải được ảnh nào. Kiểm tra mạng và địa chỉ nguồn.', 5000);
        else tb((dung ? 'Đã dừng, giữ ' : 'Đã tải xong ') + so(t.so, 0) + ' ảnh nền offline (' + kichCo(t.kb) + ')' + (t.loi ? ', ' + t.loi + ' ảnh lỗi' : ''), 4500);
      }).catch(function (e) { taiDang = null; tb('Lỗi lưu nền: ' + e.message, 5000); });
    }
    var hen = setInterval(thanhTai, 600);
    Kho.luu('goiNen', goi).then(function () { thanh('Đang tải nền offline', [['Dừng', function () { t.dung = true; }, 'd', 'dong']], 'taiNen'); t.chay = 6; for (var k = 0; k < 6; k++) mot(); });
  }
  function nhapGoiNen(f) {
    if (taiDang) { tb('Đang tải một vùng khác, chờ xong rồi nhập'); return; }
    var goi = { id: Kho.id(), ten: f.name.replace(/\.[^.]+$/, ''), nguon: 'Nhập từ ' + f.name, zMin: 99, zMax: -1, bb: null, so: 0, kb: 0, luc: Date.now(), xong: false };
    var t = taiDang = { goi: goi, ds: [1], xong: 0, bo: 0, so: 0, kb: 0, loi: 0, dung: false }, buf = [], bb = [180, 90, -180, -90];
    thanh('Đang nhập gói nền ' + f.name, [['Dừng', function () { t.dung = true; }, 'd', 'dong']], 'taiNen');
    var hen = setInterval(function () { if (tc.loai === 'taiNen') { $('tcNoiDung').innerHTML = '<div class="td1">Đang nhập gói nền</div><div class="td2">' + so(t.so, 0) + ' ảnh · ' + kichCo(t.kb) + '</div>'; } }, 600);
    GoiNen.doc(f, function (z, x, y, data, mime) {
      if (t.dung) throw new Error('dung');
      var b = bbTile(z, x, y); bb = [Math.min(bb[0], b[0]), Math.min(bb[1], b[1]), Math.max(bb[2], b[2]), Math.max(bb[3], b[3])];
      buf.push({ id: goi.id + '/' + z + '/' + x + '/' + y, b: new Blob([data], { type: mime || 'image/png' }) }); t.so++; t.kb += data.length / 1024;
      if (z < goi.zMin) goi.zMin = z; if (z > goi.zMax) goi.zMax = z;
      if (buf.length >= 80) { var q = buf; buf = []; return Kho.luuNhieu('nenO', q); }
    }).then(function (info) {
      return Kho.luuNhieu('nenO', buf).then(function () {
        if (!t.so) throw new Error('Gói không có ảnh nào');
        goi.ten = info.ten || goi.ten; goi.bb = info.bounds && info.bounds[0] < info.bounds[2] ? info.bounds : bb; goi.so = t.so; goi.kb = t.kb; goi.xong = true;
        return Kho.luu('goiNen', goi);
      });
    }).then(function () {
      clearInterval(hen); taiDang = null; if (tc.loai === 'taiNen') anThanh();
      return napGoiNen().then(function () {
        tb('Đã nhập ' + so(t.so, 0) + ' ảnh nền (zoom ' + goi.zMin + ' đến ' + goi.zMax + ')', 4000);
        if (G && ktt()) { chonNen('offline'); hienTrang('pVe'); V.toanBo(bbVn(goi.bb)); }
      });
    }).catch(function (e) {
      clearInterval(hen); taiDang = null; if (tc.loai === 'taiNen') anThanh();
      var tiep = t.so && e.message === 'dung' ? Kho.luuNhieu('nenO', buf).then(function () { goi.bb = bb; goi.so = t.so; goi.kb = t.kb; return Kho.luu('goiNen', goi); }) : Kho.xoaKhoang('nenO', goi.id + '/', goi.id + '/￿');
      tiep.then(napGoiNen);
      if (e.message !== 'dung') tb('Không nhập được gói nền: ' + e.message, 5000); else tb('Đã dừng nhập, giữ ' + so(t.so, 0) + ' ảnh');
    });
  }
  window.addEventListener('online', function () { V.loiNen = 0; apNen(); });
  window.addEventListener('offline', function () { apNen(); });
  setInterval(function () { if (V.loiNen >= 4 && navigator.onLine !== false) { V.loiNen = 0; V.ve(); } }, 45000);

  // ---------- dan diem ----------
  function batTimDiem(pt, ten, them) {
    mucTieu = { x: pt[0], y: pt[1], ten: ten || 'Điểm cần tìm', thua: them ? them.thua : null, i: them ? them.i : -1, toi: false };
    if (gpsId === null) batGps();
    if (huong === null) batLaBan();
    capNhatTimDiem(true); V.ve();
  }
  function phuongVi(dx, dy) { var a = Math.atan2(dx, dy) * 180 / Math.PI; return (a + 360) % 360; }
  function capNhatTimDiem(moi) {
    var m = mucTieu; if (!m) return;
    if (!moi && tc.loai !== 'dan') return;
    var d = null, pv = 0, dx = 0, dy = 0, lech = null;
    if (gps) { dx = m.x - gps.x; dy = m.y - gps.y; d = Math.hypot(dx, dy); pv = phuongVi(dx, dy); }
    var toi = !!(gps && gps.tot && d < 1);
    if (toi && !m.toi) { rung([60, 40, 60]); tb('Đã tới ' + m.ten); }
    m.toi = toi;
    if (gps && huong !== null) lech = ((pv - huong) % 360 + 540) % 360 - 180;
    var xoay = gps ? (lech !== null ? lech : pv) : 0;
    var soLon = d === null ? '--' : (d >= 1000 ? so(d / 1000, 2) + '<small>km</small>' : so(d, d < 10 ? 2 : 1) + '<small>m</small>');
    var phu = gps ? (toi ? 'Đã tới điểm. ' : '') + 'Phương vị ' + pv.toFixed(1) + '° · ' + (dy >= 0 ? 'Bắc ' : 'Nam ') + so(Math.abs(dy), 2) + ' m, ' + (dx >= 0 ? 'Đông ' : 'Tây ') + so(Math.abs(dx), 2) + ' m' : 'Đang chờ GPS, ra chỗ thoáng để bắt vệ tinh';
    var phu2 = gps ? (gps.tot ? 'GPS ±' : 'GPS gần đúng (sóng điện thoại) ±') + Math.round(gps.acc) + ' m' + (lech !== null ? ' · ' + (Math.abs(lech) < 10 ? 'đi thẳng' : (lech > 0 ? 'rẽ phải ' : 'rẽ trái ') + Math.round(Math.abs(lech)) + '°') : ' · mũi tên theo hướng Bắc') : '';
    if (!moi && $('danSo')) {
      $('danSo').innerHTML = soLon; $('danPhu').textContent = phu; $('danGps').textContent = phu2;
      $('danMui').style.transform = 'rotate(' + xoay + 'deg)'; $('danKhung').classList.toggle('toi', toi);
      return;
    }
    var nut = [];
    if (m.thua) {
      var n = dinhThua(m.thua).length / 2, t = m.thua;
      nut.push(['Đỉnh trước', function () { danDinh(t, (m.i - 1 + n) % n); }, 'p', 'trai'], ['Đỉnh sau', function () { danDinh(t, (m.i + 1) % n); }, '', 'phai']);
    }
    nut.push(['Xem cả hai', function () { var b = [m.x, m.y, m.x, m.y]; if (gps) b = [Math.min(m.x, gps.x), Math.min(m.y, gps.y), Math.max(m.x, gps.x), Math.max(m.y, gps.y)]; var k = Math.max(10, (b[2] - b[0] + b[3] - b[1]) * 0.25); V.toanBo([b[0] - k, b[1] - k, b[2] + k, b[3] + k]); }, 'p', 'toan']);
    nut.push(['Ghi chú', function () { moGhi({ x: m.x, y: m.y, anh: [] }); }, 'p', 'ghi']);
    nut.push(['Dừng', function () { mucTieu = null; if (m.thua) chonThua(m.thua); else anThanh(); V.ve(); }, 'p', 'dong']);
    sheet({
      loai: 'dan', cao: false,
      dau: '<div class="td1">' + esc(m.ten) + '</div><div class="dan2' + (toi ? ' toi' : '') + '" id="danKhung"><div class="muiTen" id="danMui" style="transform:rotate(' + xoay + 'deg)"><i data-ic="muiTen"></i></div>' +
        '<div class="soLieu"><div class="lonSo" id="danSo">' + soLon + '</div><div class="td2" id="danPhu">' + esc(phu) + '</div><div class="td2" id="danGps">' + esc(phu2) + '</div></div></div>',
      than: '<ul class="dsNho"><li><span>Điểm cần tới</span><b class="mono">' + XY(m.x, m.y) + '</b></li><li><span>WGS-84</span><b class="mono">' + latlon(m.x, m.y) + '</b></li></ul><p class="goi">Đứng yên vài giây để GPS ổn định. Khi cách dưới 1 m với GPS tốt, máy rung và chuyển màu xanh. Muốn sát hơn, hiệu chỉnh GPS theo một mốc đã biết ở gần.</p>',
      nut: nut
    });
  }
  function batLaBan() {
    function nghe(e) {
      var h = null;
      if (typeof e.webkitCompassHeading === 'number') h = e.webkitCompassHeading;
      else if (e.absolute && typeof e.alpha === 'number') h = (360 - e.alpha) % 360;
      if (h !== null) { huong = h; if (mucTieu) capNhatTimDiem(); V.ve(); }
    }
    try {
      if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function') DeviceOrientationEvent.requestPermission().then(function (r) { if (r === 'granted') window.addEventListener('deviceorientation', nghe); });
      else { window.addEventListener('deviceorientationabsolute', nghe); window.addEventListener('deviceorientation', nghe); }
    } catch (e) { }
  }
  function nhapToaDo(tieuDe, xong) {
    hop('<h3>' + esc(tieuDe) + '</h3><label>X (Bắc, m)</label><input id="dX" type="text" inputmode="decimal"><label>Y (Đông, m)</label><input id="dY" type="text" inputmode="decimal"><p class="goi">Có thể dán cả dòng "X Y". Hệ VN-2000, KTT ' + ktt() + '.</p><div class="hang"><button class="n p" id="dH">Hủy</button><button class="n" id="dOk">Đồng ý</button></div>', function () {
      $('dH').onclick = dong;
      $('dX').oninput = function () { var a = this.value.trim().split(/[\s;,\t]+/); if (a.length >= 2 && !isNaN(parseFloat(a[1]))) { this.value = a[0]; $('dY').value = a[1]; } };
      $('dOk').onclick = function () {
        var X = parseFloat(String($('dX').value).replace(',', '.')), Y = parseFloat(String($('dY').value).replace(',', '.'));
        if (!isFinite(X) || !isFinite(Y)) { tb('Nhập đủ X, Y'); return; }
        if (X < Y) { var t = X; X = Y; Y = t; }
        dong(); var g = goc(); xong([Y - g[0], X - g[1]]);
      };
    });
  }

  // ---------- diem khong che (TXT) ----------
  function nhapTxt(file) {
    if (!canGoi()) return;
    file.text().then(function (t) {
      var g = goc(), n = 0, ps = [];
      t.split(/\r?\n/).forEach(function (l, i) {
        var a = l.trim().split(/[\s;\t]+/).filter(Boolean); if (a.length < 3 && l.indexOf(',') >= 0) a = l.trim().split(/[\s,;\t]+/).filter(Boolean); a = a.map(function (v) { return /^-?\d+,\d+$/.test(v) ? v.replace(',', '.') : v; }); if (a.length < 2) return;
        var ten, nums;
        if (isNaN(parseFloat(a[0])) || a.length >= 3 && /[A-Za-zĐđ]/.test(a[0])) { ten = a[0]; nums = a.slice(1); } else if (a.length >= 3 && !isNaN(parseFloat(a[2]))) { ten = a[0]; nums = a.slice(1); } else { ten = String(i + 1); nums = a; }
        var X = parseFloat(nums[0]), Y = parseFloat(nums[1]), Z = nums[2] !== undefined ? parseFloat(nums[2]) : null;
        if (!isFinite(X) || !isFinite(Y)) return;
        if (X < Y) { var tmp = X; X = Y; Y = tmp; }
        if (!(X > 500000 && Y > 100000)) return;
        ps.push({ goi: G.id, ten: ten, x: Y, y: X, z: isFinite(Z) ? Z : null, tep: file.name }); n++;
      });
      if (!n) { tb('Không đọc được điểm nào. Dòng dạng: Tên X Y [Z]', 4000); return; }
      Promise.all(ps.map(function (p) { return Kho.luu('ds', p); })).then(function () {
        dsDs = dsDs.concat(ps); V.ve(); tb('Đã nhập ' + n + ' điểm từ ' + file.name, 3000);
        var b = V.bb([].concat.apply([], ps.map(function (p) { return [p.x - g[0], p.y - g[1]]; }))); var m = 20; V.toanBo([b[0] - m, b[1] - m, b[2] + m, b[3] + m]);
      });
    });
  }

  // ---------- KML / KMZ ----------
  function giaiNenZip(buf) {
    var u = new Uint8Array(buf), dv = new DataView(buf), e = -1;
    for (var i = u.length - 22; i >= Math.max(0, u.length - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; }
    if (e < 0) return Promise.reject(new Error('File KMZ hỏng'));
    var n = dv.getUint16(e + 10, true), p = dv.getUint32(e + 16, true), ds = [];
    for (var k = 0; k < n; k++) {
      var meth = dv.getUint16(p + 10, true), cs = dv.getUint32(p + 20, true), ln = dv.getUint16(p + 28, true), lx = dv.getUint16(p + 30, true), lc = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
      var ten = new TextDecoder().decode(u.subarray(p + 46, p + 46 + ln)); ds.push({ ten: ten, meth: meth, cs: cs, off: off }); p += 46 + ln + lx + lc;
    }
    var f = ds.find(function (d) { return /\.kml$/i.test(d.ten); }); if (!f) return Promise.reject(new Error('KMZ không có file KML'));
    var lh = f.off, st = lh + 30 + dv.getUint16(lh + 26, true) + dv.getUint16(lh + 28, true), data = u.subarray(st, st + f.cs);
    if (f.meth === 0) return Promise.resolve(new TextDecoder().decode(data));
    return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  }
  // chua mo ban ve nao: tao ban ve trong ngay cho co file KMZ, KTT lay theo kinh do
  function goiChoKml(t, ten) {
    if (G) return Promise.resolve(t);
    var m = /<coordinates>\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)/.exec(t), lo = m ? +m[1] : NaN, la = m ? +m[2] : NaN;
    if (!isFinite(lo) || !isFinite(la)) return Promise.reject(new Error('không có tọa độ trong file'));
    var k = kttHopLe(cd().ktt), ng = 'truoc';
    if (!k || Math.abs(k - lo) > 1.5) { k = 105; dsKtt().forEach(function (v) { if (Math.abs(v - lo) < Math.abs(k - lo)) k = v; }); ng = 'macdinh'; }
    return taoTrong(ten.replace(/\.[^.]+$/, ''), k, VN2000.wgs2vn(la, lo, k), ng).then(function () { return t; });
  }
  function nhapKml(file) {
    var pr = /\.kmz$/i.test(file.name) ? file.arrayBuffer().then(giaiNenZip) : file.text();
    pr.then(function (t) { return goiChoKml(t, file.name); }).then(function (t) {
      var d = new DOMParser().parseFromString(t, 'application/xml'), g = goc(), k = ktt(), items = [];
      function toaDo(s) { var a = []; s.trim().split(/\s+/).forEach(function (q) { var c = q.split(','); var lon = +c[0], lat = +c[1]; if (isFinite(lon) && isFinite(lat)) { var e = VN2000.wgs2vn(lat, lon, k); a.push(+(e[0] - g[0]).toFixed(3), +(e[1] - g[1]).toFixed(3)); } }); return a; }
      d.querySelectorAll('Placemark').forEach(function (pm) {
        var tenE = pm.querySelector('name'), ten = tenE ? tenE.textContent.trim() : '';
        pm.querySelectorAll('Point coordinates').forEach(function (c) { var p = toaDo(c.textContent); if (p.length) items.push({ k: 'p', p: p, ten: ten }); });
        pm.querySelectorAll('LineString coordinates').forEach(function (c) { var p = toaDo(c.textContent); if (p.length >= 4) items.push({ k: 'l', p: p, ten: ten }); });
        pm.querySelectorAll('Polygon').forEach(function (pg) {
          var o = pg.querySelector('outerBoundaryIs coordinates'); if (!o) return; var p = toaDo(o.textContent); if (p.length >= 6) items.push({ k: 'v', p: p, ten: ten });
          pg.querySelectorAll('innerBoundaryIs coordinates').forEach(function (c) { var q = toaDo(c.textContent); if (q.length >= 6) items.push({ k: 'v', p: q, ten: '' }); });
        });
      });
      if (!items.length) { tb('File KML không có đối tượng nào'); return; }
      var rec = { goi: G.id, ten: file.name, items: items };
      Kho.luu('kml', rec).then(function () {
        dsKml.push(rec); V.ve(); tb('Đã nhập ' + items.length + ' đối tượng KML', 3000);
        var all = []; items.forEach(function (it) { all = all.concat(it.p); }); var b = V.bb(all), m = 20; V.toanBo([b[0] - m, b[1] - m, b[2] + m, b[3] + m]);
      });
    }).catch(function (e) { tb('Lỗi đọc KML: ' + e.message, 4000); });
  }
  function quanLyKml() {
    if (!G || !dsKml.length) { $('fKml').value = ''; $('fKml').click(); return; }
    hop('<h3>Lớp KML</h3><ul class="ds">' + dsKml.map(function (r, i) { return '<li><div class="t">' + esc(r.ten) + '<br><small>' + r.items.length + ' đối tượng</small></div><button class="n d" data-i="' + i + '">Xóa</button></li>'; }).join('') + '</ul><div class="hang"><button class="n p" id="kmD">Đóng</button><button class="n" id="kmT">Nhập thêm</button></div>', function (e) {
      $('kmD').onclick = dong; $('kmT').onclick = function () { dong(); $('fKml').value = ''; $('fKml').click(); };
      e.querySelectorAll('[data-i]').forEach(function (b) { b.onclick = function () { var r = dsKml[+b.dataset.i]; Kho.xoa('kml', r.id).then(function () { dsKml.splice(+b.dataset.i, 1); V.ve(); quanLyKml(); }); }; });
    });
  }

  // ---------- xuat ----------
  function dxfChu(s) { return String(s).replace(/[^\x20-\x7e]/g, function (c) { return '\\U+' + ('000' + c.charCodeAt(0).toString(16).toUpperCase()).slice(-4); }); }
  function xuatDxf(chiDiem) {
    if (!canGoi()) return;
    if (chiDiem === true && !dsDiem.length) { tb('Chưa có điểm đo'); return; }
    var chiChu = chiDiem === 'chu'; chiDiem = chiDiem === true;
    var g = goc(), o = [], lops = ['LV_THUA', 'LV_VE', 'LV_KHONGCHE', 'LV_GHICHU', 'LV_KML', 'LV_DO', 'LV_DIEMDO'];
    function w() { for (var i = 0; i < arguments.length; i++) o.push(arguments[i]); }
    function pl(lop, p, dong, mau) {
      w(0, 'POLYLINE', 8, lop, 62, mau || 7, 66, 1, 70, dong ? 1 : 0);
      for (var i = 0; i < p.length; i += 2) w(0, 'VERTEX', 8, lop, 10, f3(g[0] + p[i]), 20, f3(g[1] + p[i + 1]), 30, 0);
      w(0, 'SEQEND', 8, lop);
    }
    function tx(lop, x, y, h, s, mau) { w(0, 'TEXT', 8, lop, 62, mau || 7, 10, f3(g[0] + x), 20, f3(g[1] + y), 30, 0, 40, h, 1, dxfChu(s)); }
    function aci(c) { var m = { '#e8336b': 1, '#ffd800': 2, '#ff7f00': 30, '#00e0ff': 4, '#3dff6e': 3, '#ffffff': 7, '#2f6bff': 5 }; return m[String(c).toLowerCase()] || 7; }
    w(999, 'LV_KTT=' + ktt(), 0, 'SECTION', 2, 'HEADER', 9, '$ACADVER', 1, 'AC1009', 9, '$INSUNITS', 70, 6, 0, 'ENDSEC');
    w(0, 'SECTION', 2, 'TABLES', 0, 'TABLE', 2, 'LAYER', 70, lops.length);
    lops.forEach(function (l, i) { w(0, 'LAYER', 2, l, 70, 0, 62, [3, 1, 2, 7, 6, 30, 1][i], 6, 'CONTINUOUS'); });
    w(0, 'ENDTAB', 0, 'ENDSEC', 0, 'SECTION', 2, 'ENTITIES');
    if (!chiDiem) V.goi.thua.forEach(function (t) { t.v.forEach(function (r) { pl('LV_THUA', r, true, 3); }); tx('LV_THUA', t.x, t.y, 1, t.so + (t.dt ? ' (' + t.dt + ')' : ''), 3); });
    if (!chiDiem) dsVe.forEach(function (d) {
      if (d.loai === 'tron') w(0, 'CIRCLE', 8, 'LV_VE', 62, aci(d.c), 10, f3(g[0] + d.p[0]), 20, f3(g[1] + d.p[1]), 30, 0, 40, f3(d.r));
      else if (d.loai === 'chu') w(0, 'TEXT', 8, 'LV_VE', 62, aci(d.c), 10, f3(g[0] + d.p[0]), 20, f3(g[1] + d.p[1]), 30, 0, 40, d.h, 1, dxfChu(d.t), 72, 1, 11, f3(g[0] + d.p[0]), 21, f3(g[1] + d.p[1]), 31, 0, 73, 2);
      else pl('LV_VE', d.p, d.dong, aci(d.c));
      if (d.ten) { var kb = V.bb(d.p); tx('LV_VE', (kb[0] + kb[2]) / 2, (kb[1] + kb[3]) / 2, 1, d.ten, aci(d.c)); }
    });
    if (!chiDiem) dsDs.forEach(function (d) { w(0, 'POINT', 8, 'LV_KHONGCHE', 10, f3(d.x), 20, f3(d.y), 30, d.z || 0); tx('LV_KHONGCHE', d.x - g[0] + 0.5, d.y - g[1] + 0.5, 1, d.ten, 7); });
    if (!chiDiem) dsGhi.forEach(function (d) { w(0, 'POINT', 8, 'LV_GHICHU', 10, f3(g[0] + d.x), 20, f3(g[1] + d.y), 30, 0); tx('LV_GHICHU', d.x + 0.5, d.y + 0.5, 0.8, (d.t || '').replace(/\n/g, ' '), 6); });
    if (!chiDiem) dsKml.forEach(function (r) { r.items.forEach(function (it) { if (it.k === 'p') { w(0, 'POINT', 8, 'LV_KML', 10, f3(g[0] + it.p[0]), 20, f3(g[1] + it.p[1]), 30, 0); if (it.ten) tx('LV_KML', it.p[0] + 0.5, it.p[1] + 0.5, 1, it.ten, 6); } else pl('LV_KML', it.p, it.k === 'v', 6); }); });
    if (!chiDiem && diemDo.length >= 4) pl('LV_DO', diemDo, cheDo === 'dt', 30);
    dsDiem.forEach(function (d) { w(0, 'POINT', 8, 'LV_DIEMDO', 62, 1, 10, f3(d.Y), 20, f3(d.X), 30, d.H != null ? f3(d.H) : 0); tx('LV_DIEMDO', d.Y - g[0] + 0.3, d.X - g[1] + 0.3, 0.8, d.so + (d.ma ? ' ' + d.ma : ''), 1); });
    w(0, 'ENDSEC', 0, 'EOF');
    if (chiChu) return o.join('\r\n') + '\r\n';
    chiaSe(chiDiem ? tenTep('dxf') : (G.ten || 'banve') + '_LV.dxf', new Blob([o.join('\r\n') + '\r\n'], { type: 'application/dxf' }));
  }
  // ---------- Save as: ca ban ve goc + hinh ve, ghi chu, diem cua LandView ra DXF, DWG, DGN ----------
  function phanThem(coThua) {
    var g = goc(), lop = ['LV_VE', 'LV_KHONGCHE', 'LV_GHICHU', 'LV_KML', 'LV_DO', 'LV_DIEMDO', 'LV_THUA'], a = [], T = '#FFFFFF', TIM = '#FF00FF', DO = '#FF0000', XANH = '#00FF00';
    function net(l, p, dong, c) { a.push({ k: dong ? 'v' : 'l', l: l, c: c, p: p }); }
    function chu(l, x, y, h, t, c, al, vb) { a.push({ k: 't', l: l, c: c, p: [x, y], h: h, t: String(t), al: al || 'l', vb: vb || 'b' }); }
    function diem(l, x, y, z, c) { a.push({ k: 'p', l: l, c: c, p: [x, y], z: z || 0, w: 3 }); }
    dsVe.forEach(function (d) {
      if (d.loai === 'tron') a.push({ k: 'c', l: 0, c: d.c, p: d.p, r: d.r });
      else if (d.loai === 'chu') chu(0, d.p[0], d.p[1], d.h, d.t, d.c, 'c', 'm');
      else net(0, d.p, d.dong, d.c);
      if (d.ten) { var b = V.bb(d.p); chu(0, (b[0] + b[2]) / 2, (b[1] + b[3]) / 2, 1, d.ten, d.c, 'c', 'm'); }
    });
    dsDs.forEach(function (d) { var x = d.x - g[0], y = d.y - g[1]; diem(1, x, y, d.z, T); chu(1, x + 0.5, y + 0.5, 1, d.ten, T); });
    dsGhi.forEach(function (d) { diem(2, d.x, d.y, 0, TIM); if (d.t) chu(2, d.x + 0.5, d.y + 0.5, 0.8, d.t.replace(/\n/g, ' '), TIM); });
    dsKml.forEach(function (r) { r.items.forEach(function (it) { if (it.k === 'p') { diem(3, it.p[0], it.p[1], 0, TIM); if (it.ten) chu(3, it.p[0] + 0.5, it.p[1] + 0.5, 1, it.ten, TIM); } else net(3, it.p, it.k === 'v', TIM); }); });
    if (diemDo.length >= 4) net(4, diemDo, cheDo === 'dt', '#FF8000');
    dsDiem.forEach(function (d) { var x = d.Y - g[0], y = d.X - g[1]; diem(5, x, y, d.H, DO); chu(5, x + 0.3, y + 0.3, 0.8, d.so + (d.ma ? ' ' + d.ma : ''), DO); });
    if (coThua) V.goi.thua.forEach(function (t) { t.v.forEach(function (v) { net(6, v, true, XANH); }); chu(6, t.x, t.y, 1, t.so + (t.dt ? ' (' + t.dt + ')' : ''), XANH); });
    return { ds: a, lop: lop, goc: g };
  }
  function napGhi() { return napDwgc().then(function () { return window.DXF_MAU || napScript('js/dxf-mau.js'); }).then(function () { return window.GHI || napScript('js/ghi.js'); }); }
  function ghiFile(loai, ten, coThua) {
    tb('Đang ghi ' + loai.toUpperCase() + '...', 0);
    return napGhi().then(function () { return new Promise(function (ok) { setTimeout(ok, 30); }); }).then(function () {
      var p = V.goi, m = window.GHI.chuan([{ ds: p.doiTuong.filter(function (o) { return (o.md || 0) === V.model; }), lop: p.lop || [], goc: goc() }, phanThem(coThua)], p.tu);
      if (!m.E.length) { tb('Bản vẽ chưa có nét nào để lưu', 3500); return; }
      m.nen = p.cad && p.cad.nen; m.ktt = ktt();
      var u = window.GHI[loai](m), f = ten + '.' + loai;
      return Promise.resolve(chiaSe(f, new Blob([u], { type: 'application/octet-stream' }))).then(function () {
        if (loai === 'dgn' && u.ganLv.length) tb('Đã lưu ' + f + '. DGN chỉ nhận lớp đánh số: ' + u.ganLv.slice(0, 4).map(function (x) { return x[1] + ' là Level ' + x[0]; }).join(', ') + (u.ganLv.length > 4 ? '...' : ''), 9000);
      });
    }).catch(function (e) { tb('Không lưu được: ' + (e && e.message || e), 5000); });
  }
  // KMZ: net, chu theo lop, thua va diem co ten, doi sang WGS-84 theo KTT cua ban ve
  function ghiKmz(ten) {
    if (!ktt()) { tb('Bản vẽ chưa có kinh tuyến trục nên chưa đổi sang KMZ được', 4000); return Promise.resolve(); }
    tb('Đang ghi KMZ...', 0);
    return napGhi().then(function () { return window.KMLG || napScript('js/kml.js'); }).then(function () { return new Promise(function (ok) { setTimeout(ok, 30); }); }).then(function () {
      var p = V.goi, g = goc(), T = phanThem(false), diem = [];
      T.ds = T.ds.filter(function (o) { return o.k !== 'p' && (o.k !== 't' || o.l === 0); });
      function them(ten2, x, y, mo) { diem.push({ ten: ten2, x: x, y: y, mo: mo || '' }); }
      dsDs.forEach(function (d) { them(d.ten, d.x, d.y, 'Điểm khống chế'); });
      dsDiem.forEach(function (d) { them(d.so + (d.ma ? ' ' + d.ma : ''), d.Y, d.X, 'X ' + f3(d.X) + ', Y ' + f3(d.Y) + (d.H != null ? ', H ' + f3(d.H) : '')); });
      dsGhi.forEach(function (d) { them(String(d.t || 'Ghi chú').split('\n')[0], g[0] + d.x, g[1] + d.y, d.t); });
      dsKml.forEach(function (r) { r.items.forEach(function (it) { if (it.k === 'p') them(it.ten || '', g[0] + it.p[0], g[1] + it.p[1]); }); });
      var m = window.GHI.chuan([{ ds: p.doiTuong.filter(function (o) { return (o.md || 0) === V.model; }), lop: p.lop || [], goc: g }, T], p.tu);
      if (!m.E.length && !diem.length) { tb('Bản vẽ chưa có nét nào để lưu', 3500); return; }
      var thua = V.model ? [] : p.thua.map(function (t) { return { ten: tenThua(t), mo: 'Diện tích ' + so(t.dt, 1) + ' m²' + (t.md ? ', đất ' + t.md : ''), v: t.v.map(function (q) { return q.map(function (z, i) { return z + g[i & 1]; }); }) }; });
      var u = new TextEncoder().encode(window.KMLG.ghi(m, { ten: ten, ktt: ktt(), thua: thua, diem: diem })), nen = null;
      try { nen = new Response(new Blob([u]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer(); } catch (e) { nen = Promise.resolve(null); }
      return nen.catch(function () { return null; }).then(function (d) {
        return chiaSe(ten + '.kmz', new Blob([taoZip([{ ten: 'doc.kml', u: u, d: d ? new Uint8Array(d) : null }])], { type: 'application/vnd.google-earth.kmz' }));
      });
    }).catch(function (e) { tb('Không lưu được: ' + (e && e.message || e), 5000); });
  }
  function saveAs() {
    if (!canGoi()) return;
    var tenC = String(G.ten || 'banve').replace(/\.(dgn|dwg|dxf)$/i, '') + '_LV';
    hop('<h3>Save as</h3><label>Tên file</label><input id="saTen" type="text" value="' + esc(tenC) + '">' +
      '<div class="hangNut deu bon" id="saLoai" style="padding:0;margin-top:12px"><button class="n" data-l="dxf">DXF</button><button class="n" data-l="dwg">DWG</button><button class="n" data-l="dgn">DGN</button><button class="n" data-l="kmz">KMZ</button></div>' +
      (V.goi.thua.length ? '<div class="lop"><input type="checkbox" id="saThua"><label for="saThua">Kèm ranh thửa LandView dựng (lớp LV_THUA)</label></div>' : '') +
      '<p class="goi">Lưu cả bản vẽ, hình bạn vẽ, ghi chú và điểm đo. DWG là bản 2000, mở được từ AutoCAD 2000 trở lên. DGN là bản V7. KMZ để xem bằng Google Earth.</p>' +
      '<div class="hang"><button class="n p" id="saHuy">Hủy</button></div>', function (e) {
        $('saHuy').onclick = dong;
        e.querySelectorAll('[data-l]').forEach(function (b) { b.onclick = function () {
          var ten = $('saTen').value.trim().replace(/[\\/:*?"<>|]/g, '_').replace(/\.(dgn|dwg|dxf|kmz)$/i, '') || tenC, th = $('saThua') && $('saThua').checked; dong(); if (b.dataset.l === 'kmz') ghiKmz(ten); else ghiFile(b.dataset.l, ten, th);
        }; });
      });
  }
  // ---------- xuat ghi chu, hinh ve kem anh: 1 file ZIP (DXF + CSV + anh) ----------
  var BANG_CRC = null;
  function crc32(u) {
    if (!BANG_CRC) { BANG_CRC = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; BANG_CRC[n] = c >>> 0; } }
    var r = 0xFFFFFFFF; for (var i = 0; i < u.length; i++) r = BANG_CRC[(r ^ u[i]) & 255] ^ (r >>> 8); return (r ^ 0xFFFFFFFF) >>> 0;
  }
  function taoZip(tep) {
    // tep: [{ten, u: Uint8Array, d: ban nen deflate neu co}], anh da nen san thi luu thang, ten UTF-8
    var phan = [], trungTam = [], vt = 0, enc = new TextEncoder(), d = new Date();
    var gio = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), ngay = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    tep.forEach(function (f) {
      var tn = enc.encode(f.ten), crc = crc32(f.u), dl = f.d || f.u, pp = f.d ? 8 : 0, h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, pp, true); h.setUint16(10, gio, true); h.setUint16(12, ngay, true);
      h.setUint32(14, crc, true); h.setUint32(18, dl.length, true); h.setUint32(22, f.u.length, true); h.setUint16(26, tn.length, true); h.setUint16(28, 0, true);
      phan.push(h.buffer, tn, dl);
      var c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, pp, true); c.setUint16(12, gio, true); c.setUint16(14, ngay, true);
      c.setUint32(16, crc, true); c.setUint32(20, dl.length, true); c.setUint32(24, f.u.length, true); c.setUint16(28, tn.length, true); c.setUint32(42, vt, true);
      trungTam.push(c.buffer, tn);
      vt += 30 + tn.length + dl.length;
    });
    var kt = trungTam.reduce(function (a, x) { return a + x.byteLength; }, 0), e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, tep.length, true); e.setUint16(10, tep.length, true); e.setUint32(12, kt, true); e.setUint32(16, vt, true);
    return new Blob(phan.concat(trungTam, [e.buffer]), { type: 'application/zip' });
  }
  V._taoZip = taoZip;
  function xuatGhiChu() {
    if (!canGoi()) return;
    if (!dsGhi.length && !dsVe.length && !dsDs.length && !dsDiem.length) { tb('Chưa có ghi chú, hình vẽ hay điểm nào để xuất'); return; }
    var ten = String(G.ten || 'banve').replace(/[\\/:*?"<>|]/g, '_'), g = goc(), enc = new TextEncoder(), tep = [], ps = [];
    function q(v) { v = String(v == null ? '' : v); return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
    var dong = ['STT,X (Bắc),Y (Đông),Nội dung,Thời gian,Ảnh'];
    dsGhi.forEach(function (n, i) {
      var tenAnh = [];
      (n.anh || []).forEach(function (b, k) {
        var duoi = /png/.test(b.type || '') ? 'png' : 'jpg', ta = 'anh/ghichu_' + (i + 1) + '_' + (k + 1) + '.' + duoi; tenAnh.push(ta);
        ps.push(b.arrayBuffer().then(function (a) { tep.push({ ten: ta, u: new Uint8Array(a) }); }));
      });
      dong.push([i + 1, (g[1] + n.y).toFixed(3), (g[0] + n.x).toFixed(3), q(n.t), q(new Date(n.luc || Date.now()).toLocaleString('vi-VN')), q(tenAnh.join(' '))].join(','));
    });
    var dxf = xuatDxf('chu');
    tep.push({ ten: ten + '_LV.dxf', u: enc.encode(dxf) });
    tep.push({ ten: 'ghi_chu.csv', u: enc.encode('﻿' + dong.join('\r\n') + '\r\n') });
    Promise.all(ps).then(function () {
      tep.sort(function (a, b) { return a.ten < b.ten ? -1 : 1; });
      return chiaSe(ten + '_ghichu.zip', taoZip(tep));
    }).catch(function (e) { tb('Lỗi xuất: ' + e.message, 4000); });
  }

  // ---------- cai dat ----------
  function caiDat() {
    var c = cd();
    $('cNen').value = V.nen; $('cMo').value = V.nenMo; $('cMoV').textContent = Math.round(V.nenMo * 100) + '%'; $('cSang').checked = !!c.sang; $('cThuc').checked = c.thuc !== false;
    $('cRung').checked = c.rung !== false; $('cNgoai').checked = !!c.ngoai;
    $('cGd').querySelectorAll('[data-gd]').forEach(function (b) { b.classList.toggle('bat', b.dataset.gd === (c.giaoDien || 'tu')); });
    $('cNguon').querySelectorAll('[data-ng]').forEach(function (b) { b.classList.toggle('bat', b.dataset.ng === nguonVt); });
    $('cMay').textContent = btTT === 'daNoi' ? 'Đã nối' : btTT === 'giaLap' ? 'Giả lập' : btTT === 'dangNoi' || btTT === 'mat' ? 'Đang nối' : (c.mayThu ? c.mayThu.ten : 'Chưa chọn');
    $('cOff').textContent = V.goiNen.length ? V.goiNen.length + ' gói' : '';
  }
  $('cNguon').querySelectorAll('[data-ng]').forEach(function (b) { b.onclick = function () { datNguon(b.dataset.ng); caiDat(); if (b.dataset.ng === 'bt' && !cd().mayThu) moMayThu(); }; });
  var mqToi = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function apGiaoDien() {
    var c = cd(), gd = c.giaoDien || 'tu', toi = gd === 'toi' || (gd === 'tu' && !!(mqToi && mqToi.matches)), ng = !!c.ngoai;
    document.body.classList.toggle('toi', toi); document.body.classList.toggle('ngoai', ng);
    V.netDay = ng ? 1.8 : 1;
    var mau = toi ? '#18212b' : '#ffffff', mt = document.querySelector('meta[name="theme-color"]');
    if (mt) mt.setAttribute('content', mau);
    if (window.HDAndroid && window.HDAndroid.mauThanh) { try { window.HDAndroid.mauThanh(mau); } catch (e) { } }
    $('qNgoai').checked = ng; $('cNgoai').checked = ng;
    if (trang === 'pCai') caiDat();
    V.ve();
  }
  if (mqToi) { var nghe = function () { if ((cd().giaoDien || 'tu') === 'tu') apGiaoDien(); }; if (mqToi.addEventListener) mqToi.addEventListener('change', nghe); else if (mqToi.addListener) mqToi.addListener(nghe); }
  $('cGd').querySelectorAll('[data-gd]').forEach(function (b) { b.onclick = function () { luuCd('giaoDien', b.dataset.gd); apGiaoDien(); caiDat(); }; });
  $('cNgoai').onchange = function () { luuCd('ngoai', this.checked); apGiaoDien(); };
  $('qNgoai').onchange = function () { luuCd('ngoai', this.checked); apGiaoDien(); };
  $('cRung').onchange = function () { luuCd('rung', this.checked); if (this.checked) rung(20); };
  $('qChu').onchange = function () { V.hienChu = this.checked; luuCd('hienChu', V.hienChu); V.chuanBi(); V.ve(); };
  function chonNen(n) {
    if (n === 'offline' && !V.goiNen.length) { tb('Chưa có gói nền offline'); dongNen(); quanLyNen(); if ($('cNen')) $('cNen').value = V.nen; return; }
    V.nen = n; luuCd('nen', V.nen); apNen();
  }
  function chinhMo(v) { V.nenMo = +v; luuCd('nenMo', V.nenMo); apNen(); }
  $('cNen').onchange = function () { chonNen(this.value); };
  $('cMo').oninput = function () { chinhMo(this.value); $('cMoV').textContent = Math.round(V.nenMo * 100) + '%'; };
  $('cSang').onchange = function () { luuCd('sang', this.checked); apNen(); };
  $('cThuc').onchange = function () { luuCd('thuc', this.checked); giuSang(); };
  $('bTaiNen').onclick = function () { dongNen(); quanLyNen(); };
  $('hopNen').querySelectorAll('[data-nen]').forEach(function (b) { b.onclick = function () { chonNen(b.dataset.nen); if (b.dataset.nen !== 'khong' && G && !G.ktt) tb('Bản vẽ chưa có kinh tuyến trục nên chưa hiện được nền'); }; });
  $('nenMo').oninput = function () { chinhMo(this.value); };
  function apNen() {
    var c = cd(); V.nenSang = V.nen === 'duong' || (V.nen === 'khong' ? !!c.sang : V.nenMo <= 0.6);
    $('hopNen').querySelectorAll('[data-nen]').forEach(function (b) { b.classList.toggle('bat', b.dataset.nen === V.nen); });
    $('nenMo').value = V.nenMo; $('nenMoV').textContent = Math.round(V.nenMo * 100) + '%'; $('nenMo').disabled = V.nen === 'khong';
    var off = V.goiNen.map(function (q) { return q.ten; }).join(', ');
    $('nenBq').textContent = V.nen === 'khong' ? '' : V.nen === 'offline' ? 'Nền offline: ' + (off || 'chưa có gói') : (V.dungOffline() ? 'Mất mạng, đang dùng nền offline' : 'Ảnh, bản đồ © Google');
    V.ve();
  }
  var khoaSang = null;
  function giuSang() {
    if (cd().thuc === false) { if (khoaSang) { khoaSang.release(); khoaSang = null; } return; }
    if ('wakeLock' in navigator && document.visibilityState === 'visible') navigator.wakeLock.request('screen').then(function (k) { khoaSang = k; }).catch(function () { });
  }
  document.addEventListener('visibilitychange', giuSang);

  // ---------- toa do tam ----------
  function capNhatToaDo() {
    var e = $('toaDo'), s = '';
    if (hienTam && V.goi) { var g = goc(); s += 'Tâm X ' + f3(g[1] + V.cy) + '\n    Y ' + f3(g[0] + V.cx) + '\n    ' + latlon(V.cx, V.cy); }
    if (gps) { var gg = goc(); s += (s ? '\n' : '') + 'GPS X ' + f3(gg[1] + gps.y) + '\n    Y ' + f3(gg[0] + gps.x) + (gps.tot ? (dichGps[0] || dichGps[1] ? '\n    đã hiệu chỉnh' : '') : '\n    gần đúng, sóng ĐT'); }
    e.textContent = s; e.classList.toggle('an', !s);
  }
  V.onMove = function () { if (hienTam) capNhatToaDo(); };

  // ---------- cham ----------
  V.onTap = function (x, y, px, py) {
    if (!$('hopNen').classList.contains('an')) { dongNen(); return; }
    if (tc.cao) datCao(false);
    if (!V.goi) return;
    if (cheDo === 'td') { diemToaDo(batDiem(x, y, px, py)); return; }
    if (cheDo === 'do' || cheDo === 'dt') { var p = batDiem(x, y, px, py); diemDo.push(p[0], p[1]); capNhatDo(); V.ve(); return; }
    if (cheDo === 've') { CV.cham(x, y); return; }
    if (cheDo === 'sua') { CV.chamSua(x, y, px, py); return; }
    if (cheDo === 'ghi') { datCheDo(''); anThanh(); moGhi({ x: x, y: y, anh: [] }); return; }
    if (cheDo === 'hc') { chayHieuChinh(batDiem(x, y, px, py)); return; }
    if (cheDo === 'gd') { var d0 = timDiemDo(x, y); if (d0) suaDiem(d0); return; }
    var dd = timDiemDo(x, y); if (dd) { hienDiemDo(dd); return; }
    var tol = 22 / V.s;
    var gc = dsGhi.find(function (g) { return Math.abs(g.x - x) < tol && Math.abs(g.y + 10 / V.s - y) < tol; });
    if (gc) { moGhi(gc); return; }
    var g0 = goc(), dk = dsDs.find(function (d) { return Math.hypot(d.x - g0[0] - x, d.y - g0[1] - y) < tol; });
    if (dk) {
      var pk = [dk.x - g0[0], dk.y - g0[1]];
      sheet({ loai: 'ds', dau: '<div class="td1">Điểm khống chế ' + esc(dk.ten) + '</div><div class="xy">X: ' + f3(dk.y) + '<br>Y: ' + f3(dk.x) + (dk.z != null ? '<br>Z: ' + dk.z : '') + '</div><div class="td2">' + esc(dk.tep || '') + '</div>',
        nut: [['Dẫn tới', function () { batTimDiem(pk, 'Điểm ' + dk.ten); }, '', 'dan'], ['Dẫn đường', function () { danDuong(pk); }, 'p', 'xe'], ['Chia sẻ', function () { chiaSeViTri(pk, 'Điểm khống chế ' + dk.ten); }, 'p', 'chiaSe'], ['Hiệu chỉnh', function () { if (gpsId === null) batGps(); chayHieuChinh(pk); }, 'p', 'gps'], ['Chép', function () { chep(dk.ten + '\t' + f3(dk.y) + '\t' + f3(dk.x)); }, 'p', 'chep'], ['Xóa', function () { Kho.xoa('ds', dk.id).then(function () { dsDs = dsDs.filter(function (d) { return d !== dk; }); anThanh(); V.ve(); }); }, 'd', 'xoa']] });
      return;
    }
    var hv = CV.tim(x, y, true); if (hv) { chamTruoc = null; thuaChon = dtChon = null; hienHinh(hv, x, y); return; }
    var ds = ungVien(x, y);
    if (!ds.some(function (u) { return !u.v; }) && (hv = CV.tim(x, y, false))) { chamTruoc = null; thuaChon = dtChon = null; hienHinh(hv, x, y); return; }
    if (ds.length) {
      // cham lai dung cho cu: chuyen sang doi tuong ke tiep
      var i0 = 0, c = chamTruoc;
      if (c && c.goi === V.goi && c.s === V.s && Math.hypot(c.x - x, c.y - y) * V.s < 12 && (thuaChon || dtChon)) i0 = ds.findIndex(function (u) { return u.o === (dtChon || thuaChon); }) + 1;
      chamTruoc = { x: x, y: y, s: V.s, goi: V.goi }; hienUng(ds, i0 % ds.length);
    }
    else if (!mucTieu && (thuaChon || dtChon || tc.loai !== 'chinh')) { thuaChon = dtChon = null; tamDiem = null; anThanh(); V.ve(); }
  };
  function hienHinh(d, x, y) {
    var e = d.loai ? null : CHON.canhTai([d.p], !!d.dong, x, y, 14 / V.s);
    canhCham = e ? { o: d, e: e } : null; CV.hien(d, e && { ten: tenCanh(e), L: e.L }); V.ve();
  }
  V.onLong = function (x, y, px, py) {
    if (!V.goi || cheDo) return;
    rung(15); diemToaDo(batDiem(x, y, px, py));
  };

  // ---------- lop phu ----------
  var khungKml = new WeakMap();
  V.phu.push(function (c) {
    var g = goc();
    function duong(p, dong) { c.beginPath(); for (var i = 0; i < p.length; i += 2) { var q = V.toScr(p[i], p[i + 1]); if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); } if (dong) c.closePath(); }
    var coChu = document.body.classList.contains('ngoai') ? 15 : 12;
    function nhan(s, x, y, mau) { c.font = (coChu > 12 ? 'bold ' : '') + coChu + 'px Arial'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.8)'; c.strokeText(s, x, y); c.fillStyle = mau || '#fff'; c.fillText(s, x, y); }
    c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    if (dsKml.length) {
      // chi ve phan trong khung nhin, gop mot net; file lon van keo muot
      var kv = V.vung(), diemK = [], KB = khungKml;
      c.strokeStyle = '#ff40ff'; c.lineWidth = 2; c.beginPath();
      dsKml.forEach(function (r) {
        r.items.forEach(function (it) {
          var p = it.p, i, q; if (it.k === 'p') { if (p[0] >= kv[0] && p[0] <= kv[2] && p[1] >= kv[1] && p[1] <= kv[3]) diemK.push(it); return; }
          var b = KB.get(it); if (!b) KB.set(it, b = V.bb(p));
          if (b[0] > kv[2] || b[2] < kv[0] || b[1] > kv[3] || b[3] < kv[1] || Math.max(b[2] - b[0], b[3] - b[1]) * V.s < 0.7) return;
          for (i = 0; i < p.length; i += 2) { q = V.toScr(p[i], p[i + 1]); if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); } if (it.k === 'v') c.closePath();
        });
      });
      c.stroke();
      if (diemK.length <= 1500) { c.beginPath(); diemK.forEach(function (it) { var q = V.toScr(it.p[0], it.p[1]); c.moveTo(q[0] + 4, q[1]); c.arc(q[0], q[1], 4, 0, 7); }); c.stroke(); }
      if (diemK.length <= 300) diemK.forEach(function (it) { if (it.ten && V.s > 0.5) { var q = V.toScr(it.p[0], it.p[1]); nhan(it.ten, q[0] + 6, q[1] - 4, '#ff9cff'); } });
    }
    // phan nhin thay cua doan a-b (diem anh), bo phan bi thanh tim kiem va bang thong tin che
    var KT = V.kichThuoc(), LE = V.le || { t: 0, b: 0 };
    function catKhung(a, b) {
      var t0 = 0, t1 = 1, dx = b[0] - a[0], dy = b[1] - a[1], k = [[-dx, a[0] - 8], [dx, KT[0] - 8 - a[0]], [-dy, a[1] - LE.t], [dy, KT[1] - LE.b - a[1]]];
      for (var i = 0; i < 4; i++) { if (!k[i][0]) { if (k[i][1] < 0) return null; continue; } var t = k[i][1] / k[i][0]; if (k[i][0] < 0) { if (t > t0) t0 = t; } else if (t < t1) t1 = t; }
      return t0 < t1 ? [a[0] + dx * t0, a[1] + dy * t0, a[0] + dx * t1, a[1] + dy * t1] : null;
    }
    // ghi chieu dai cac canh cua mot chuoi dinh, canh nao du cho thi ghi; bo: canh dang cham (ghi rieng, to hon)
    function ghiCanh(q, kin, bo) {
      var d = HINH.doanCua(q, kin); if (d.length > 400) return;
      c.font = (coChu > 12 ? 'bold ' : '') + coChu + 'px Arial';
      d.forEach(function (s, i) {
        if (bo && bo(i)) return;
        var L = Math.hypot(s[2] - s[0], s[3] - s[1]); if (L * V.s < 26) return;
        var k = catKhung(V.toScr(s[0], s[1]), V.toScr(s[2], s[3])), t = so(L, 2); if (!k || Math.hypot(k[2] - k[0], k[3] - k[1]) < c.measureText(t).width + 8) return;
        var g = Math.atan2(k[3] - k[1], k[2] - k[0]); if (g > Math.PI / 2) g -= Math.PI; if (g < -Math.PI / 2) g += Math.PI;
        c.save(); c.translate((k[0] + k[2]) / 2, (k[1] + k[3]) / 2); c.rotate(g); c.textAlign = 'center'; nhan(t, 0, -7, '#7dffb0'); c.restore(); c.textAlign = 'left';
      });
    }
    // canh dang cham: to vang va ghi chieu dai co nen, canh ngan qua thi dat so ben canh
    function veCanhCham() {
      var e = canhCham.e, p = e.p, n = p.length, i, best = null, bl = -1;
      c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 8; duong(p, false); c.stroke(); c.strokeStyle = '#ffd800'; c.lineWidth = 5; c.stroke();
      if (e.cong) { var h = (n / 4 | 0) * 2, qa = V.toScr(p[h], p[h + 1]); if (qa[0] > 0 && qa[0] < KT[0] && qa[1] > LE.t && qa[1] < KT[1] - LE.b) { best = [qa[0], qa[1], qa[0], qa[1]]; bl = 0; } }
      if (!best) for (i = 0; i + 3 < n; i += 2) { var k = catKhung(V.toScr(p[i], p[i + 1]), V.toScr(p[i + 2], p[i + 3])); if (k && Math.hypot(k[2] - k[0], k[3] - k[1]) > bl) { bl = Math.hypot(k[2] - k[0], k[3] - k[1]); best = k; } }
      if (!best) return;
      var t = so(e.L, 2) + ' m', cc = coChu + 4; c.font = 'bold ' + cc + 'px Arial';
      var w = c.measureText(t).width / 2 + 7, hh = cc / 2 + 5, mx = (best[0] + best[2]) / 2, my = (best[1] + best[3]) / 2, g = Math.atan2(best[3] - best[1], best[2] - best[0]), cach = hh + 7;
      if (g > Math.PI / 2) g -= Math.PI; if (g < -Math.PI / 2) g += Math.PI;
      if (bl < 2 * w + 6) { var nx = Math.sin(g), ny = -Math.cos(g); if (nx < 0) { nx = -nx; ny = -ny; } cach = Math.abs(nx) * w + Math.abs(ny) * hh + 8; mx += nx * cach; my += ny * cach; if (mx + w > KT[0] - 4) mx -= 2 * nx * cach; if (my - hh < LE.t) my += 2 * Math.abs(ny) * cach; g = 0; cach = 0; }
      c.save(); c.translate(mx, my); c.rotate(g); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = 'rgba(0,0,0,.82)'; c.beginPath(); if (c.roundRect) c.roundRect(-w, -cach - hh, 2 * w, 2 * hh, 6); else c.rect(-w, -cach - hh, 2 * w, 2 * hh); c.fill(); c.fillStyle = '#ffd800'; c.fillText(t, 0, -cach + 1); c.restore(); c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    }
    function dangCham(vg) { var e = canhCham && canhCham.o === (dtChon || thuaChon) && canhCham.e; if (!e || e.vg !== vg) return null; var dai = (e.j - e.i + e.n) % e.n || e.n; return function (i) { return (i - e.i + 1 + e.n) % e.n < dai; }; }
    CV.ve(c, nhan);
    if (dtChon && !V.lopAn[dtChon.l] && (dtChon.md || 0) === V.model) {
      var net = dtChon.k === 't' ? [CHON.khungChu(dtChon, 4 / V.s)] : dtChon.k === 'a' ? [[dtChon._b[0], dtChon._b[1], dtChon._b[2], dtChon._b[1], dtChon._b[2], dtChon._b[3], dtChon._b[0], dtChon._b[3]]] : CHON.vong(dtChon), kin = dtChon.k === 't' || dtChon.k === 'a' || CHON.kin(dtChon);
      c.lineJoin = 'round'; c.lineCap = 'round';
      (dtChon.k === 't' ? [['rgba(0,0,0,.55)', 3.5], ['#00e5ff', 2]] : [['rgba(0,0,0,.55)', 7], ['#00e5ff', 3.5]]).forEach(function (m) { c.strokeStyle = m[0]; c.lineWidth = m[1]; net.forEach(function (q) { duong(q, kin); c.stroke(); }); });
      if (dtChon.k === 't') { c.globalAlpha = 0.18; c.fillStyle = '#00e5ff'; duong(net[0], true); c.fill(); c.globalAlpha = 1; }
      if (dtChon.k !== 'a' && net.length === 1 && net[0].length <= 80 && dtChon.k !== 't') { c.fillStyle = '#ffd800'; for (var u = 0; u < net[0].length; u += 2) { var qu = V.toScr(net[0][u], net[0][u + 1]); c.fillRect(qu[0] - 3, qu[1] - 3, 6, 6); } }
      if (dtChon.k === 'l' || dtChon.k === 'v' || dtChon.k === 'h') { var mt0 = CHON.moTa(dtChon).loai; if (mt0 !== 'tron' && mt0 !== 'cung' && net.length <= 20) net.forEach(function (q, vg) { ghiCanh(q, kin, dangCham(vg)); }); }
    }
    if (thuaChon) {
      var r = dinhThua(thuaChon), n = r.length / 2;
      thuaChon.v.forEach(function (rr) { c.strokeStyle = '#00e5ff'; c.lineWidth = 3; duong(rr, true); c.stroke(); });
      c.globalAlpha = 0.15; c.fillStyle = '#00e5ff'; duong(r, true); c.fill(); c.globalAlpha = 1;
      for (var k = 0; k < n; k++) {
        var a = V.toScr(r[2 * k], r[2 * k + 1]);
        c.fillStyle = '#ffd800'; c.beginPath(); c.arc(a[0], a[1], 3.5, 0, 7); c.fill(); nhan(String(k + 1), a[0] + 5, a[1] - 5, '#ffd800');
      }
      thuaChon.v.forEach(function (rr, vg) { ghiCanh(rr, true, dangCham(vg)); });
    }
    if (canhCham && !cheDo && (canhCham.o === dtChon || canhCham.o === thuaChon || (tc.loai === 'hv' && !dtChon && !thuaChon))) veCanhCham();
    if (diemDo.length) {
      c.strokeStyle = '#ff7f00'; c.lineWidth = 2.5; duong(diemDo, cheDo === 'dt'); if (cheDo === 'dt') { c.globalAlpha = 0.2; c.fillStyle = '#ff7f00'; c.fill(); c.globalAlpha = 1; } c.stroke();
      for (var m = 0; m < diemDo.length; m += 2) {
        var q2 = V.toScr(diemDo[m], diemDo[m + 1]); c.fillStyle = '#fff'; c.fillRect(q2[0] - 3, q2[1] - 3, 6, 6);
        if (m) { var q1 = V.toScr(diemDo[m - 2], diemDo[m - 1]); nhan(Math.hypot(diemDo[m] - diemDo[m - 2], diemDo[m + 1] - diemDo[m - 1]).toFixed(2), (q1[0] + q2[0]) / 2 + 4, (q1[1] + q2[1]) / 2 - 4, '#ffcf8a'); }
      }
    }
    dsDs.forEach(function (d) { var q = V.toScr(d.x - g[0], d.y - g[1]); c.fillStyle = '#ff3030'; c.beginPath(); c.moveTo(q[0], q[1] - 7); c.lineTo(q[0] + 6, q[1] + 4); c.lineTo(q[0] - 6, q[1] + 4); c.closePath(); c.fill(); if (V.s > 0.3) nhan(d.ten, q[0] + 7, q[1] - 6, '#ff8080'); });
    dsGhi.forEach(function (d) { var q = V.toScr(d.x, d.y); c.fillStyle = '#ffd800'; c.strokeStyle = '#000'; c.lineWidth = 1; c.beginPath(); c.arc(q[0], q[1] - 12, 7, Math.PI * 0.85, Math.PI * 2.15); c.lineTo(q[0], q[1]); c.closePath(); c.fill(); c.stroke(); });
    if (dsDiem.length) {
      var kt0 = V.kichThuoc();
      dsDiem.forEach(function (d) {
        var q = V.toScr(d.Y - g[0], d.X - g[1]); if (q[0] < -40 || q[1] < -40 || q[0] > kt0[0] + 40 || q[1] > kt0[1] + 40) return;
        c.fillStyle = d.q === 4 ? '#00c853' : d.q === 5 ? '#ffab00' : '#2f6bff'; c.strokeStyle = '#fff'; c.lineWidth = 2;
        c.beginPath(); c.rect(q[0] - 4.5, q[1] - 4.5, 9, 9); c.fill(); c.stroke();
        if (V.s > 0.3) nhan(String(d.so), q[0] + 7, q[1] - 6, '#fff');
      });
    }
    if (tamDiem) { var t = V.toScr(tamDiem[0], tamDiem[1]); c.strokeStyle = '#ff3b3b'; c.lineWidth = 2; c.beginPath(); c.arc(t[0], t[1], 9, 0, 7); c.moveTo(t[0] - 14, t[1]); c.lineTo(t[0] + 14, t[1]); c.moveTo(t[0], t[1] - 14); c.lineTo(t[0], t[1] + 14); c.stroke(); }
    if (chop) { var cp = V.toScr(chop.x, chop.y); c.strokeStyle = '#00e676'; c.lineWidth = 3; c.beginPath(); c.arc(cp[0], cp[1], 15, 0, 7); c.stroke(); c.fillStyle = '#00e676'; c.beginPath(); c.arc(cp[0], cp[1], 4, 0, 7); c.fill(); if (chop.ten) nhan(chop.ten, cp[0] + 18, cp[1] + 20, '#00e676'); }
    if (mucTieu) {
      var mt = V.toScr(mucTieu.x, mucTieu.y), mau = mucTieu.toi ? '#00e676' : '#ff2d2d';
      c.strokeStyle = mau; c.lineWidth = 3; c.beginPath(); c.arc(mt[0], mt[1], 12, 0, 7); c.stroke(); c.beginPath(); c.arc(mt[0], mt[1], 20, 0, 7); c.globalAlpha = 0.5; c.stroke(); c.globalAlpha = 1; c.beginPath(); c.arc(mt[0], mt[1], 3, 0, 7); c.fillStyle = mau; c.fill();
      if (gps) { var gq = V.toScr(gps.x, gps.y); c.strokeStyle = mau; c.lineWidth = 3; c.setLineDash([8, 6]); c.beginPath(); c.moveTo(gq[0], gq[1]); c.lineTo(mt[0], mt[1]); c.stroke(); c.setLineDash([]); }
    }
    if (gps) {
      var p = V.toScr(gps.x, gps.y), rr = gps.acc * V.s;
      if (!gps.tot) {
        var rg = Math.max(rr, 30); c.fillStyle = 'rgba(255,152,0,.18)'; c.strokeStyle = 'rgba(255,152,0,.9)'; c.lineWidth = 2; c.setLineDash([10, 6]);
        c.beginPath(); c.arc(p[0], p[1], rg, 0, 7); c.fill(); c.stroke(); c.setLineDash([]);
      } else if (rr > 8) { c.fillStyle = 'rgba(47,107,255,.15)'; c.beginPath(); c.arc(p[0], p[1], rr, 0, 7); c.fill(); }
      if (huong !== null) { c.save(); c.translate(p[0], p[1]); c.rotate(huong * Math.PI / 180); c.fillStyle = 'rgba(47,107,255,.7)'; c.beginPath(); c.moveTo(0, -24); c.lineTo(8, -8); c.lineTo(-8, -8); c.closePath(); c.fill(); c.restore(); }
      c.fillStyle = gps.tot ? '#2f6bff' : '#ff9800'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(p[0], p[1], 8, 0, 7); c.fill(); c.stroke();
    }
    // thuoc ti le, nam tren tam thong tin
    if (V.goi) {
      var kt = V.kichThuoc(), th = V.thuoc || [12, 14], X0 = th[0], Y0 = kt[1] - th[1], m1 = 100 / V.s, e10 = Math.pow(10, Math.floor(Math.log10(m1))), st = [1, 2, 5, 10].map(function (k) { return k * e10; }).filter(function (v) { return v <= m1; }).pop() || e10, px = st * V.s;
      c.strokeStyle = 'rgba(0,0,0,.7)'; c.lineWidth = 5; c.beginPath(); c.moveTo(X0, Y0); c.lineTo(X0 + px, Y0); c.stroke();
      c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(X0, Y0); c.lineTo(X0 + px, Y0); c.moveTo(X0, Y0 - 5); c.lineTo(X0, Y0 + 4); c.moveTo(X0 + px, Y0 - 5); c.lineTo(X0 + px, Y0 + 4); c.stroke();
      nhan(st >= 1000 ? st / 1000 + ' km' : (st < 1 ? st.toFixed(2) : st) + ' m', X0 + 4, Y0 - 7, '#fff');
    }
  });

  // ---------- nut ----------
  function dongNen() { $('hopNen').classList.add('an'); $('bNen').classList.remove('bat'); }
  $('bNen').onclick = function () {
    var an = $('hopNen').classList.toggle('an'); $('bNen').classList.toggle('bat', !an);
    $('qChu').checked = !!V.hienChu; $('qNgoai').checked = !!cd().ngoai;
    var nl = 0; if (V.goi) { var co = {}; V.goi.doiTuong.forEach(function (o) { co[o.l] = 1; }); nl = Object.keys(co).length; } $('soLop').textContent = nl ? nl + ' lớp' : '';
    apNen();
  };
  $('bLop').onclick = function () { dongNen(); bangLop(); };
  $('bTim').onclick = function () { timKiem(); };
  $('bGoi').onclick = function () { hienTrang('pGoi'); };
  $('bGps').onclick = function () {
    dongNen(); if (!canGoi()) return;
    if (gpsId === null) batGps();
    else if (!gpsTheo) { gpsTheo = true; if (gps) V.den(gps.x, gps.y, V.s < 0.5 ? 2 : 0); nutGps(); }
    else batGps();
  };
  $('bToan').onclick = function () { dongNen(); if (!canGoi()) return; gpsTheo = false; nutGps(); V.toanBo(); };
  $('nav').querySelectorAll('[data-trang]').forEach(function (b) { b.onclick = function () { hienTrang(b.dataset.trang); }; });
  function lenh(m) {
    if (m === 'mo') { lamNong(); $('fMo').value = ''; $('fMo').click(); }
    else if (m === 'kml') quanLyKml();
    else if (m === 'txt') { if (canGoi()) { $('fTxt').value = ''; $('fTxt').click(); } }
    else if (m === 'toi') diToi();
    else if (m === 'timdiem') { if (canGoi()) nhapToaDo('Dẫn tới tọa độ', function (p) { batTimDiem(p, 'Điểm đã nhập'); }); }
    else if (m === 'ttgoi' && window.doToc) window.doToc();
    else if (m === 'gmap') { if (canGoi()) { var tg = tamGoi(V.goi), gg = goc(); danDuong(tg && [tg[0] - gg[0], tg[1] - gg[1]]); } }
    else if (m === 'hc') { if (canGoi()) { hienTrang('pVe'); hieuChinh(); } }
    else if (m === 'saveas') saveAs();
    else if (m === 'dasua') bangDaSua();
    else if (m === 'xuatghi') xuatGhiChu();
    else if (m === 'moi') banVeTrong();
    else if (m === 'ttgoi') suaGoi();
    else if (m === 'diem') dsDiemMo();
    else if (m === 'maythu') moMayThu();
    else if (m === 'nenoff') { hienTrang('pVe'); quanLyNen(); }
  }
  function ganLenh(goc0) { goc0.querySelectorAll('[data-m]').forEach(function (b) { b.onclick = function () { var m = b.dataset.m; if (b.closest('#hop')) dong(); lenh(m); }; }); }
  ganLenh($('pGoi')); ganLenh($('pGhi')); ganLenh($('pCai'));
  // o chon file khong dat accept: iPhone va Chrome Android lam mo file .dgn, .dwg vi khong biet duoi nay; kiem duoi sau khi chon
  function dungDuoi(f, ds) { if (!f) return false; var e = (f.name.split('.').pop() || '').toLowerCase(); if (ds.indexOf(e) >= 0) return true; tb('Cần file ' + ds.map(function (d) { return '.' + d; }).join(', ') + ', bạn chọn ' + f.name, 4000); return false; }
  $('fMo').onchange = function () { var f = this.files[0]; if (dungDuoi(f, ['dgn', 'dwg', 'dxf', 'kml', 'kmz', 'txt', 'csv', 'mbtiles'])) moFile(f); };
  $('fKml').onchange = function () { var f = this.files[0]; if (dungDuoi(f, ['kml', 'kmz'])) nhapKml(f); };
  $('fTxt').onchange = function () { var f = this.files[0]; if (dungDuoi(f, ['txt', 'csv'])) nhapTxt(f); };
  $('fNen').onchange = function () { var f = this.files[0]; if (dungDuoi(f, ['mbtiles', 'zip'])) nhapGoiNen(f); };
  $('phienBan').textContent = PHIEN_BAN;

  // ---------- khoi dong ----------
  napIcon(document);
  V.khoiDong($('cv'));
  (function () { var c = cd(); V.nen = c.nen || 'khong'; V.nenMo = c.nenMo || 1; V.hienChu = c.hienChu !== false; apNen(); giuSang(); })();
  apGiaoDien(); sheetChinh(); capNhatTieuDe(); napGoiNen();
  Kho.lay('goi', localStorage.getItem('hd_goi') || '-').then(function (r) {
    if (window.HDAndroid && window.HDAndroid.fileCho()) { if (r) moGoi(r); window.moFileNgoai(); return; }
    if (r) { tb('Đang mở ' + r.ten + '...', 0); return moGoi(r).then(tbTat); }
    hienTrang('pGoi');
  }).catch(function (e) { tb('Lỗi bộ nhớ máy: ' + e.message, 5000); });
  window.moFileNgoai = function () {
    if (!window.HDAndroid) return;
    var ten = window.HDAndroid.fileCho(); if (!ten) return;
    fetch('/incoming/' + encodeURIComponent(ten)).then(function (r) { if (!r.ok) throw new Error('Không đọc được file'); return r.blob(); })
      .then(function (b) { window.HDAndroid.xongFileCho(); dong(); dongTim(); moFile(new File([b], ten)); }).catch(function (e) { tb(e.message, 4000); });
  };
  window.hdQuayLai = function () {
    if (!$('timKhung').classList.contains('an')) { dongTim(); return true; }
    if (!$('hop').classList.contains('an')) { ghiDangSua = null; nhanAnh = null; hopMay = false; dong(); return true; }
    if (doTB) { huyTB(); return true; }
    if (!$('hopNen').classList.contains('an')) { dongNen(); return true; }
    if (trang !== 'pVe' && G) { hienTrang('pVe'); return true; }
    if (tc.cao) { datCao(false); return true; }
    if (cheDo) { datCheDo(''); anThanh(); return true; }
    if (tc.loai !== 'chinh') { dongThanh(); return true; }
    return false;
  };
  if (/[?&]do=1/.test(location.search)) window.doToc = function () {
    if (!canGoi()) return; tb('Đang đo...', 0);
    V.doToc(4000, true).then(function (a) { return V.doToc(4000, false).then(function (b) { function c(x) { return Math.round(x.fps) + ' hình/giây, chậm nhất ' + Math.round(x.max) + ' ms, 95% dưới ' + Math.round(x.p95) + ' ms, js ' + Math.round(x.js) + ' ms'; } tb('Có đệm: ' + c(a) + '. Không đệm: ' + c(b), 60000); }); });
  };
  if ('launchQueue' in window) window.launchQueue.setConsumer(function (p) { if (p.files && p.files.length) p.files[0].getFile().then(moFile); });
  if (!window.HDAndroid && 'serviceWorker' in navigator && location.protocol === 'https:') {
    // co ban moi: tu tai lai ngay neu nguoi dung chua cham vao trang
    var coCu = !!navigator.serviceWorker.controller, daCham = false;
    window.addEventListener('pointerdown', function () { daCham = true; }, { once: true, capture: true });
    navigator.serviceWorker.addEventListener('controllerchange', function () { if (coCu && !daCham) { coCu = false; location.reload(); } });
    navigator.serviceWorker.register('sw.js').catch(function () { });
    // may ranh: tai san bo doc DWG vao bo nho dem (mot lan, giu qua cac ban cap nhat)
    setTimeout(function () {
      var nc = navigator.connection; if (nc && nc.saveData) return;
      navigator.serviceWorker.ready.then(function () { return new Promise(function (r) { setTimeout(r, 1500); }); }).then(function () {
        return ['vendor/libredwg/libredwg-web.js', 'vendor/wasm/libredwg-web.js', 'vendor/wasm/libredwg-web.wasm'].reduce(function (p, u) { return p.then(function () { return caches.match(u); }).then(function (r) { return r ? null : fetch(u).then(function (x) { return x.arrayBuffer(); }); }); }, Promise.resolve());
      }).catch(function () { });
    }, 4000);
  }
})();
