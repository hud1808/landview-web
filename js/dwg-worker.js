// Worker doc DWG (AutoCAD R13 - 2018) bang thu vien libredwg-web (GPL-3.0): tra net ve truoc, thua sau.
// {k:'san'}: nap san thu vien khi may ranh, de luc mo file khong phai cho
importScripts('lvb.js', 'dgn-core.js', 'dwg-lib.js', 'dwg-core.js');
var DB = null, GOC = new URL('../vendor/', self.location.href).href;
function bao(k, o) { o = o || {}; o.k = k; self.postMessage(o); }
function gui(k, o) { o.k = k; if (o.b) self.postMessage(o, [o.b.buffer]); else self.postMessage(o); }
self.onmessage = function (ev) {
  var m = ev.data;
  if (m.k === 'san') { DWGL.nap(GOC).then(function () { bao('san-sang'); }).catch(function () { }); return; }
  if (m.k === 'doc') {
    DB = null;
    if (!DWGL.san()) bao('tt', { s: 'Đang nạp bộ đọc DWG (lần đầu hơi lâu)...' });
    DWGL.nap(GOC).then(function (L) {
      bao('tt', { s: 'Đang đọc ' + (m.ten || 'file') + '...' });
      DB = DWGL.doc(L, m.buf);
      bao('xong-doc', { tt: DWGC.info(DB) });
    }).catch(function (e) { bao('loi', { s: 'Không đọc được file DWG: ' + (e && e.message || e) }); });
  } else if (m.k === 'chuyen') {
    if (!DB) { bao('loi', { s: 'Chưa đọc file.' }); return; }
    try { DGN.setReporter(bao); DGN.haiBuoc(DWGC.chuyenNet(DB, m.o, bao), gui); DB = null; }
    catch (e) { bao('loi', { s: 'Lỗi chuyển đổi: ' + (e && e.message || e) }); }
  }
};
