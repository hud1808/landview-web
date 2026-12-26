// Doc NMEA 0183 tu may thu GNSS (GGA, GNS, RMC, GST). Dung chung cho Bluetooth va gia lap.
var NMEA = (function () {
  'use strict';
  function kiemTra(line) {
    var s = String(line).trim(), i = s.indexOf('$'); if (i < 0) return null; s = s.slice(i);
    var k = s.indexOf('*'), than = k >= 0 ? s.slice(1, k) : s.slice(1);
    if (k >= 0) {
      var cs = parseInt(s.slice(k + 1, k + 3), 16), x = 0;
      for (var j = 0; j < than.length; j++) x ^= than.charCodeAt(j);
      if (!isFinite(cs) || x !== cs) return null;
    }
    return than.split(',');
  }
  function do2(v, h) {
    if (!v) return NaN; var d = parseFloat(v); if (!isFinite(d)) return NaN;
    var deg = Math.floor(d / 100), m = d - deg * 100, r = deg + m / 60;
    return h === 'S' || h === 'W' ? -r : r;
  }
  function so(v) { var n = parseFloat(v); return isFinite(n) ? n : null; }
  function tg(v) { if (!v || v.length < 6) return null; return { h: +v.slice(0, 2), m: +v.slice(2, 4), s: parseFloat(v.slice(4)) }; }
  // 0 khong, 1 don, 2 DGPS, 4 RTK fixed, 5 RTK float, 6 uoc tinh
  var TEN = { 0: 'KHÔNG', 1: 'GPS', 2: 'DGPS', 3: 'PPS', 4: 'FIX', 5: 'FLOAT', 6: 'ƯỚC TÍNH', 7: 'NHẬP TAY', 8: 'GIẢ LẬP', 9: 'SBAS' };
  function modeGns(m) {
    var c = String(m || '').charAt(0);
    return { N: 0, A: 1, D: 2, P: 3, R: 4, F: 5, E: 6, M: 7, S: 8 }[c] != null ? { N: 0, A: 1, D: 2, P: 3, R: 4, F: 5, E: 6, M: 7, S: 8 }[c] : 0;
  }
  function doc(line) {
    var f = kiemTra(line); if (!f || !f[0] || f[0].length < 5) return null;
    var loai = f[0].slice(-3);
    if (loai === 'GGA') return { loai: 'GGA', t: tg(f[1]), lat: do2(f[2], f[3]), lon: do2(f[4], f[5]), q: +f[6] || 0, sat: +f[7] || 0, hdop: so(f[8]), alt: so(f[9]), N: so(f[11]), tuoi: so(f[13]), tram: f[14] || '' };
    if (loai === 'GNS') return { loai: 'GGA', t: tg(f[1]), lat: do2(f[2], f[3]), lon: do2(f[4], f[5]), q: modeGns(f[6]), sat: +f[7] || 0, hdop: so(f[8]), alt: so(f[9]), N: so(f[10]), tuoi: so(f[11]), tram: f[12] || '' };
    if (loai === 'RMC') return { loai: 'RMC', t: tg(f[1]), ok: f[2] === 'A', lat: do2(f[3], f[4]), lon: do2(f[5], f[6]), tocDo: so(f[7]), huong: so(f[8]) };
    if (loai === 'GST') return { loai: 'GST', t: tg(f[1]), sLat: so(f[6]), sLon: so(f[7]), sAlt: so(f[8]) };
    return null;
  }
  // Sai so ngang uoc luong khi may thu khong gui GST
  function uocAcc(q, hdop) {
    var h = hdop || 1.5;
    if (q === 4) return 0.02;
    if (q === 5) return Math.max(0.15, 0.3 * h);
    if (q === 2 || q === 9) return Math.max(0.6, 0.8 * h);
    return Math.max(2.5, 2.5 * h);
  }
  // Ghep cac cau thanh mot vi tri; goi cb(vt) moi khi co GGA hop le
  function BoGhep(cb) {
    var gst = null, rmc = null, cho = null, hen = null;
    function khop(a, b) { return a && b && a.h === b.h && a.m === b.m && Math.abs(a.s - b.s) < 0.05; }
    function phat() {
      clearTimeout(hen); hen = null; var m = cho; cho = null; if (!m) return;
      var acc = null, sAlt = null;
      if (gst && (khop(gst.t, m.t) || Date.now() - gst.luc < 1500 && !m.t)) { acc = Math.sqrt(gst.sLat * gst.sLat + gst.sLon * gst.sLon); sAlt = gst.sAlt; }
      if (!(acc > 0)) acc = uocAcc(m.q, m.hdop);
      if (m.q === 4) acc = Math.max(0.005, acc);
      var r = rmc && khop(rmc.t, m.t) ? rmc : null;
      cb({ lat: m.lat, lon: m.lon, acc: acc, q: m.q, ten: TEN[m.q] || 'GPS', sat: m.sat, hdop: m.hdop, h: m.alt, N: m.N, tuoi: m.tuoi, sAlt: sAlt, huong: r ? r.huong : null, tocDo: r ? r.tocDo : null });
    }
    this.nap = function (line) {
      var m = doc(line); if (!m) return false;
      if (m.loai === 'GST') {
        if (m.sLat != null && m.sLon != null) { m.luc = Date.now(); gst = m; if (cho && khop(cho.t, m.t)) phat(); }
        return true;
      }
      if (m.loai === 'RMC') { rmc = m; return true; }
      if (m.loai !== 'GGA') return false;
      if (cho) phat();
      if (!m.q || !isFinite(m.lat) || !isFinite(m.lon) || (m.lat === 0 && m.lon === 0)) { cb({ q: 0, sat: m.sat, hdop: m.hdop, khong: true }); return true; }
      cho = m; hen = setTimeout(phat, 350);
      return true;
    };
    this.xa = phat;
  }
  function cs(than) { var x = 0; for (var j = 0; j < than.length; j++) x ^= than.charCodeAt(j); return ('0' + x.toString(16).toUpperCase()).slice(-2); }
  function dm(v, laLat) {
    var a = Math.abs(v), d = Math.floor(a), m = (a - d) * 60;
    return (laLat ? ('0' + d).slice(-2) : ('00' + d).slice(-3)) + ('0' + m.toFixed(7)).slice(-10) + ',' + (laLat ? (v < 0 ? 'S' : 'N') : (v < 0 ? 'W' : 'E'));
  }
  // Tao cau NMEA (dung cho gia lap va kiem thu)
  function tao(o) {
    var d = new Date(o.luc || Date.now()), t = ('0' + d.getUTCHours()).slice(-2) + ('0' + d.getUTCMinutes()).slice(-2) + ('0' + d.getUTCSeconds()).slice(-2) + '.00';
    var gga = 'GNGGA,' + t + ',' + dm(o.lat, true) + ',' + dm(o.lon, false) + ',' + o.q + ',' + (o.sat || 18) + ',' + (o.hdop || 0.7).toFixed(1) + ',' + (o.h || 0).toFixed(3) + ',M,' + (o.N || -27.5).toFixed(3) + ',M,' + (o.q >= 4 ? '1.0' : '') + ',' + (o.q >= 2 ? '0001' : '');
    var s = (o.acc || uocAcc(o.q, o.hdop)) / Math.SQRT2;
    var gst = 'GNGST,' + t + ',0.5,' + s.toFixed(3) + ',' + s.toFixed(3) + ',0.0,' + s.toFixed(3) + ',' + s.toFixed(3) + ',' + (s * 1.6).toFixed(3);
    var rmc = 'GNRMC,' + t + ',A,' + dm(o.lat, true) + ',' + dm(o.lon, false) + ',0.0,0.0,' + ('0' + d.getUTCDate()).slice(-2) + ('0' + (d.getUTCMonth() + 1)).slice(-2) + String(d.getUTCFullYear()).slice(-2) + ',,,' + (o.q === 4 ? 'R' : o.q === 5 ? 'F' : 'A');
    return ['$' + gga + '*' + cs(gga), '$' + gst + '*' + cs(gst), '$' + rmc + '*' + cs(rmc)];
  }
  return { doc: doc, BoGhep: BoGhep, tao: tao, TEN: TEN, uocAcc: uocAcc };
})();
if (typeof module !== 'undefined') module.exports = NMEA;
