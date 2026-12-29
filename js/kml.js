// Ghi ban ve ra KML (WGS-84) de mo bang Google Earth. Net cung lop, cung mau gom vao mot muc cho nhe.
// m: ket qua GHI.chuan (toa do VN-2000); o: {ten, ktt, thua: [{ten, mo, v}], diem: [{ten, mo, x, y}]}
var KMLG = (function () {
  'use strict';
  var VN = typeof VN2000 !== 'undefined' ? VN2000 : require('./vn2000.js');
  function esc(s) { return String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ' ').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function mau(c, a) { return (a || 'ff') + c.slice(5, 7) + c.slice(3, 5) + c.slice(1, 3); }
  function ghi(m, o) {
    var out = [], k = o.ktt;
    function td(x, y) { var l = VN.vn2wgs(x, y, k); return l[1].toFixed(8) + ',' + l[0].toFixed(8) + ',0'; }
    function chuoi(p, dong) { var a = []; for (var i = 0; i + 1 < p.length; i += 2) a.push(td(p[i], p[i + 1])); if (dong && a.length > 2 && a[0] !== a[a.length - 1]) a.push(a[0]); return a.join(' '); }
    function cungDiem(e) {
      var a0 = e.a0 === undefined ? 0 : e.a0, a1 = e.a0 === undefined ? 2 * Math.PI : e.a1; while (a1 <= a0) a1 += 2 * Math.PI;
      var n = Math.max(6, Math.min(72, Math.ceil((a1 - a0) / (2 * Math.PI) * 36))), p = []; for (var i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; p.push(e.x + e.r * Math.cos(a), e.y + e.r * Math.sin(a)); } return p;
    }
    function net(p, dong) { return '<LineString><tessellate>1</tessellate><coordinates>' + chuoi(p, dong) + '</coordinates></LineString>'; }
    function vung(R) { return '<Polygon><tessellate>1</tessellate>' + R.map(function (q, i) { var t = i ? 'inner' : 'outer'; return '<' + t + 'BoundaryIs><LinearRing><coordinates>' + chuoi(q, true) + '</coordinates></LinearRing></' + t + 'BoundaryIs>'; }).join('') + '</Polygon>'; }
    function diem(x, y) { return '<Point><coordinates>' + td(x, y) + '</coordinates></Point>'; }
    function muc(ten, mo, kieu, hinh) { out.push('<Placemark><name>' + esc(ten) + '</name>' + (mo ? '<description>' + esc(mo) + '</description>' : '') + kieu + hinh + '</Placemark>'); }
    function kieuNet(c, w) { return '<Style><LineStyle><color>' + mau(c) + '</color><width>' + w + '</width></LineStyle></Style>'; }
    var AN = '<IconStyle><scale>0</scale></IconStyle>';
    out.push('<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>' + esc(o.ten) + '</name>');
    out.push('<Style id="thua"><LineStyle><color>ff00ffff</color><width>2</width></LineStyle><PolyStyle><color>1a00ffff</color></PolyStyle></Style><Style id="diem"><IconStyle><scale>0.7</scale><Icon><href>http://maps.google.com/mapfiles/kml/shapes/placemark_circle.png</href></Icon></IconStyle><LabelStyle><scale>0.8</scale></LabelStyle></Style>');
    if (o.thua && o.thua.length) {
      out.push('<Folder><name>Thửa đất</name>'); o.thua.forEach(function (t) { muc(t.ten, t.mo, '<styleUrl>#thua</styleUrl>', vung(t.v)); }); out.push('</Folder>');
    }
    if (o.diem && o.diem.length) {
      out.push('<Folder><name>Điểm và ghi chú</name>'); o.diem.forEach(function (d) { muc(d.ten, d.mo, '<styleUrl>#diem</styleUrl>', diem(d.x, d.y)); }); out.push('</Folder>');
    }
    m.lop.forEach(function (l, li) {
      var N = {}, F = {}, T = [];
      m.E.forEach(function (e) {
        if (e.l !== li) return;
        var kh = e.c + '|' + (e.w > 2 ? 2 : 1);
        if (e.t === 'l') (N[kh] = N[kh] || []).push(net(e.p, false));
        else if (e.t === 'pl') (N[kh] = N[kh] || []).push(net(e.p, e.dong));
        else if (e.t === 'tron' || e.t === 'cung') (N[kh] = N[kh] || []).push(net(cungDiem(e), false));
        else if (e.t === 'to') (F[e.c] = F[e.c] || []).push(vung(e.R));
        else if (e.t === 'chu') T.push(e);
      });
      if (!Object.keys(N).length && !Object.keys(F).length && !T.length) return;
      out.push('<Folder><name>' + esc('Lớp ' + l.ten) + '</name>');
      Object.keys(F).forEach(function (c) { muc(l.ten + ' (tô)', '', '<Style><LineStyle><color>' + mau(c) + '</color><width>1</width></LineStyle><PolyStyle><color>' + mau(c, '80') + '</color></PolyStyle></Style>', '<MultiGeometry>' + F[c].join('') + '</MultiGeometry>'); });
      Object.keys(N).forEach(function (q) { var z = q.split('|'); muc(l.ten, '', kieuNet(z[0], +z[1] === 2 ? 3 : 1.5), '<MultiGeometry>' + N[q].join('') + '</MultiGeometry>'); });
      if (T.length) {
        out.push('<Folder><name>Chữ</name><visibility>0</visibility>');
        T.forEach(function (e) {
          var ca = Math.cos(e.g), sa = Math.sin(e.g), dx = (0.5 - e.fx) * e.L, dy = (0.5 - e.fy) * e.h;
          out.push('<Placemark><name>' + esc(e.s) + '</name><visibility>0</visibility><Style>' + AN + '<LabelStyle><color>' + mau(e.c) + '</color><scale>0.7</scale></LabelStyle></Style>' + diem(e.p[0] + ca * dx - sa * dy, e.p[1] + sa * dx + ca * dy) + '</Placemark>');
        });
        out.push('</Folder>');
      }
      out.push('</Folder>');
    });
    out.push('</Document></kml>');
    return out.join('\n');
  }
  return { ghi: ghi };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = KMLG;
