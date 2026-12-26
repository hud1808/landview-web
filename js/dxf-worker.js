// Worker doc DXF: cung cach noi chuyen voi dgn-worker.js
importScripts('lvb.js', 'dgn-core.js', 'dwg-core.js', 'dxf-doc.js');
var DB = null;
function bao(k, o) { o = o || {}; o.k = k; self.postMessage(o); }
function gui(k, o) { o.k = k; if (o.b) self.postMessage(o, [o.b.buffer]); else self.postMessage(o); }
DGN.setReporter(bao);
self.onmessage = function (ev) {
  var m = ev.data;
  if (m.k === 'doc') {
    DB = null; bao('tt', { s: 'Đang đọc ' + (m.ten || 'file') + '...' });
    try { DB = DXFD.doc(m.buf); bao('xong-doc', { tt: DWGC.info(DB) }); }
    catch (e) { bao('loi', { s: 'Không đọc được file DXF: ' + (e && e.message || e) }); }
  } else if (m.k === 'chuyen') {
    if (!DB) { bao('loi', { s: 'Chưa đọc file.' }); return; }
    try { DGN.haiBuoc(DWGC.chuyenNet(DB, m.o, bao), gui); DB = null; }
    catch (e) { bao('loi', { s: 'Lỗi chuyển đổi: ' + (e && e.message || e) }); }
  }
};
