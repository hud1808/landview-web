// Worker doc DWG (tra net ve truoc, thua sau) (AutoCAD R13 - 2018) bang thu vien libredwg-web (GPL-3.0)
importScripts('lvb.js', 'dgn-core.js', 'dwg-core.js');
var DB = null, LIB = null;
function bao(k, o) { o = o || {}; o.k = k; self.postMessage(o); }
function gui(k, o) { o.k = k; if (o.b) self.postMessage(o, [o.b.buffer]); else self.postMessage(o); }
function lib() {
  if (LIB) return Promise.resolve(LIB);
  bao('tt', { s: 'Đang nạp bộ đọc DWG (lần đầu hơi lâu)...' });
  var base = new URL('../vendor/', self.location.href).href;
  return import(base + 'libredwg/libredwg-web.js').then(function (M) {
    return M.LibreDwg.create(base + 'wasm').then(function (l) { LIB = { l: l, T: M.Dwg_File_Type }; return LIB; });
  });
}
self.onmessage = function (ev) {
  var m = ev.data;
  if (m.k === 'doc') {
    DB = null;
    lib().then(function (L) {
      bao('tt', { s: 'Đang đọc ' + (m.ten || 'file') + '...' });
      var dwg = L.l.dwg_read_data(m.buf, L.T.DWG);
      if (!dwg) throw new Error('file hỏng hoặc phiên bản DWG chưa hỗ trợ');
      DB = L.l.convert(dwg); L.l.dwg_free(dwg);
      bao('xong-doc', { tt: DWGC.info(DB) });
    }).catch(function (e) { bao('loi', { s: 'Không đọc được file DWG: ' + (e && e.message || e) }); });
  } else if (m.k === 'chuyen') {
    if (!DB) { bao('loi', { s: 'Chưa đọc file.' }); return; }
    try { DGN.setReporter(bao); DGN.haiBuoc(DWGC.chuyenNet(DB, m.o, bao), gui); DB = null; }
    catch (e) { bao('loi', { s: 'Lỗi chuyển đổi: ' + (e && e.message || e) }); }
  }
};
