// Worker doc DGN: {k:'doc',buf,ten} -> xong-doc ; {k:'chuyen',o} -> net {b LVB1} roi thua {thua}
importScripts('lvb.js', 'dgn-core.js');
var D = null;
function bao(k, o) { o = o || {}; o.k = k; self.postMessage(o); }
function gui(k, o) { o.k = k; if (o.b) self.postMessage(o, [o.b.buffer]); else self.postMessage(o); }
DGN.setReporter(bao);
self.onmessage = function (ev) {
  var m = ev.data;
  if (m.k === 'doc') {
    D = null;
    bao('tt', { s: 'Đang đọc ' + (m.ten || 'file') + '...' });
    DGN.readDgn(m.buf).then(function (d) { D = d; bao('xong-doc', { tt: DGN.info(d) }); })
      .catch(function (e) { bao('loi', { s: 'Không đọc được file DGN: ' + (e && e.message || e) }); });
  } else if (m.k === 'chuyen') {
    if (!D) { bao('loi', { s: 'Chưa đọc file.' }); return; }
    try { DGN.haiBuoc(DGN.chuyenNet(D, m.o), gui); D = null; }
    catch (e) { bao('loi', { s: 'Lỗi chuyển đổi: ' + (e && e.message || e) }); }
  }
};
