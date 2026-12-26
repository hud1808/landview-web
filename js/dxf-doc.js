// Doc DXF (chu va nhi phan, R12 toi 2018) -> co so du lieu cung kieu voi bo doc DWG, dua tiep vao DWGC.chuyenNet
var DXFD = (function () {
  'use strict';
  var LW = [0, 5, 9, 13, 15, 18, 20, 25, 30, 35, 40, 50, 53, 60, 70, 80, 90, 100, 106, 120, 140, 158, 200, 211], RAD = Math.PI / 180;
  var MOC = 'AutoCAD Binary DXF';
  function latin(u, a, b) { var s = ''; for (var i = a; i < b; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, Math.min(b, i + 8192))); return s; }
  // chon bang ma: UTF-8 hop le thi dung UTF-8, khong thi theo $DWGCODEPAGE (1252 giu nguyen byte de doi TCVN3 sau)
  function boMa(u) {
    var cao = false; for (var i = 0; i < u.length; i++) if (u[i] > 127) { cao = true; break; }
    if (cao) { try { new TextDecoder('utf-8', { fatal: true }).decode(u); return function (x) { return new TextDecoder('utf-8').decode(x); }; } catch (e) { } }
    var m = /\$DWGCODEPAGE[\s\u0000]+3?[\s\u0000]+(?:ANSI_|DOS|CP)?_?(\d+)/i.exec(latin(u, 0, Math.min(u.length, 20000))), cp = m ? +m[1] : 1252;
    if (cao && cp !== 1252 && cp >= 1250 && cp <= 1258) { try { var d = new TextDecoder('windows-' + cp); return function (x) { return d.decode(x).normalize('NFC'); }; } catch (e) { } }
    return function (x) { return latin(x, 0, x.length); };
  }
  // -> {c: ma nhom, v: gia tri}
  function docChu(u) {
    var s = boMa(u)(u), C = [], V = [], i = s.charCodeAt(0) === 0xFEFF ? 1 : 0, n = s.length;
    function dong() { var e = s.indexOf('\n', i); if (e < 0) e = n; var x = s.slice(i, e > i && s.charCodeAt(e - 1) === 13 ? e - 1 : e); i = e + 1; return x; }
    while (i < n) { var a = dong(), c = parseInt(a, 10); if (c !== c) { if (!a.trim()) continue; throw new Error('file DXF sai cấu trúc'); } if (i > n) break; C.push(c); V.push(dong()); if (C.length === 1 && !(c === 0 || c === 999)) throw new Error('file không phải DXF'); }
    return { c: C, v: V };
  }
  function docNhiPhan(u) {
    var v = new DataView(u.buffer, u.byteOffset, u.byteLength), i = 22, hai = u[23] === 0, C = [], V = [], mk = boMa(u.subarray(22)), utf = new TextDecoder('utf-8', { fatal: true });
    function ma(x) { for (var k = 0; k < x.length; k++) if (x[k] > 127) { try { return utf.decode(x); } catch (e) { return mk(x); } } return latin(x, 0, x.length); }
    while (i < u.length) {
      var c; if (hai) { c = v.getInt16(i, true); i += 2; } else { c = u[i++]; if (c === 255) { c = v.getInt16(i, true); i += 2; } }
      var x;
      if (c >= 10 && c < 60 || c >= 110 && c < 150 || c >= 210 && c < 240 || c >= 460 && c < 470 || c >= 1010 && c < 1060) { x = v.getFloat64(i, true); i += 8; }
      else if (c >= 60 && c < 80 || c >= 170 && c < 180 || c >= 270 && c < 290 || c >= 370 && c < 390 || c >= 400 && c < 410 || c >= 1060 && c < 1071) { x = v.getInt16(i, true); i += 2; }
      else if (c >= 90 && c < 100 || c >= 420 && c < 430 || c >= 440 && c < 460 || c === 1071) { x = v.getInt32(i, true); i += 4; }
      else if (c >= 160 && c < 170) { x = v.getInt32(i, true); i += 8; }
      else if (c >= 290 && c < 300) x = u[i++];
      else if (c >= 310 && c < 320 || c === 1004) { i += u[i] + 1; x = ''; }
      else { var e = i; while (e < u.length && u[e]) e++; x = ma(u.subarray(i, e)); i = e + 1; }
      C.push(c); V.push(x); if (c === 0 && x === 'EOF') break;
    }
    return { c: C, v: V };
  }
  function giaiChu(s) {
    s = String(s); if (s.indexOf('\\U+') < 0 && s.indexOf('%%') < 0 && s.indexOf('^') < 0) return s;
    return s.replace(/\\U\+([0-9a-fA-F]{4})/g, function (x, h) { return String.fromCharCode(parseInt(h, 16)); }).replace(/%%(\d{3})/g, function (x, d) { return String.fromCharCode(+d); }).replace(/\^I/g, ' ').replace(/\^ /g, '^').normalize('NFC');
  }
  // duong cong B-spline -> day diem
  function spline(bac, nut, P, W) {
    var n = P.length, out = [];
    if (nut.length !== n + bac + 1 || bac < 1) return P;
    var a = nut[bac], b = nut[n], N = Math.min(400, Math.max(16, (n - bac) * 8));
    for (var k = 0; k <= N; k++) {
      var t = k === N ? b : a + (b - a) * k / N, s = bac; while (s < n - 1 && t >= nut[s + 1]) s++;
      var d = [], j, r; for (j = 0; j <= bac; j++) { var q = P[s - bac + j], w = W ? W[s - bac + j] || 1 : 1; d.push([q.x * w, q.y * w, w]); }
      for (r = 1; r <= bac; r++) for (j = bac; j >= r; j--) { var i0 = s - bac + j, m = nut[i0 + bac - r + 1] - nut[i0], al = m ? (t - nut[i0]) / m : 0; for (var z = 0; z < 3; z++) d[j][z] = (1 - al) * d[j - 1][z] + al * d[j][z]; }
      out.push({ x: d[bac][0] / d[bac][2], y: d[bac][1] / d[bac][2] });
    }
    return out;
  }
  function doc(buf) {
    var u = buf instanceof Uint8Array ? buf : new Uint8Array(buf), nhi = latin(u, 0, 18) === MOC;
    if (latin(u, 0, 4) === 'AC10') throw new Error('file này là DWG, hãy đổi đuôi thành .dwg');
    var S = nhi ? docNhiPhan(u) : docChu(u), C = S.c, V = S.v, n = C.length, i = 0;
    var db = { header: {}, tables: { LAYER: { entries: [] }, LTYPE: { entries: [] }, STYLE: { entries: [] }, BLOCK_RECORD: { entries: [] } }, entities: [], khac: {}, dxf: true }, coPhan = false;
    // mot doi tuong: tu ma 0 toi ma 0 ke tiep
    function doan() { var a = i; i++; while (i < n && C[i] !== 0) i++; return [a, i]; }
    function ten(k) { return String(V[k]).trim(); }
    function dem(t) { db.khac[t] = (db.khac[t] || 0) + 1; }
    // bang ma -> gia tri dau tien cua doi tuong (bo phan du lieu mo rong va nhom {...})
    function gon(r) {
      var o = {}, k = r[0] + 1, sau = false;
      for (; k < r[1]; k++) { var c = C[k]; if (c >= 1000) break; if (c === 102) { sau = String(V[k]).charAt(0) === '{'; continue; } if (sau) continue; if (o[c] === undefined) o[c] = V[k]; }
      return o;
    }
    function so(o, c, md) { var v = o[c]; if (v === undefined) return md === undefined ? 0 : md; v = +v; return v === v ? v : (md === undefined ? 0 : md); }
    function dg(o, c) { return { x: so(o, c), y: so(o, c + 10), z: so(o, c + 20) }; }
    // day diem ma cx/cx+10, kem ma phu
    function day(r, cx, phu, dau, cuoi) {
      var a = [], q = null; for (var k = dau || r[0] + 1; k < (cuoi || r[1]); k++) { var c = C[k]; if (c >= 1000) break; if (c === cx) { q = { x: +V[k], y: 0 }; a.push(q); } else if (q && c === cx + 10) q.y = +V[k]; else if (q && phu && c === phu) q.bulge = +V[k]; }
      return a;
    }
    function nhieu(r, ma) { var a = []; for (var k = r[0] + 1; k < r[1]; k++) { if (C[k] >= 1000) break; if (C[k] === ma) a.push(+V[k]); } return a; }
    function netDay(v) { v = +v; if (v === -1) return 29; if (v === -2) return 30; if (v < 0) return 31; for (var k = 0, b = 0; k < LW.length; k++) if (Math.abs(LW[k] - v) < Math.abs(LW[b] - v)) b = k; return b; }
    function lat(a) { a.forEach(function (q) { q.x = -q.x; if (q.bulge) q.bulge = -q.bulge; }); return a; }
    function chu(e, o, dv) {
      e.text = giaiChu(o[1] === undefined ? '' : o[1]); e.textHeight = so(o, 40, 1); e.rotation = so(o, 50) * RAD; e.xScale = so(o, 41, 1); e.styleName = giaiChu(o[7] || 'Standard').trim(); e.halign = so(o, 72); e.valign = so(o, dv);
      e.startPoint = dg(o, 10); if (o[11] !== undefined) e.endPoint = dg(o, 11);
    }
    function hatch(e, r, o) {
      var k = r[0] + 1, B = [], dau = false; e.solidFill = so(o, 70); e.definitionLines = [];
      while (k < r[1] && C[k] !== 91) k++;
      k++;
      while (k < r[1] && C[k] === 92) {
        var co = +V[k++], bp = {}, m, q = null;
        if (co & 2) {
          bp.vertices = []; m = Infinity;
          while (k < r[1]) { var c = C[k]; if (c === 93) m = +V[k]; else if (c === 10) { if (bp.vertices.length >= m) break; q = { x: +V[k], y: 0 }; bp.vertices.push(q); } else if (c === 20 && q) q.y = +V[k]; else if (c === 42 && q) q.bulge = +V[k]; else if (c !== 72 && c !== 73) break; k++; }
        } else {
          bp.edges = []; if (C[k] === 93) k++;
          while (k < r[1] && C[k] === 72) {
            var t = +V[k++], ed = { type: t }, a = k; while (k < r[1] && C[k] !== 72 && C[k] !== 97 && C[k] !== 92 && C[k] !== 75) k++;
            // spline co ma 97 (so diem khop) o cuoi canh
            if (t === 4 && C[k] === 97 && k + 1 < r[1] && (C[k + 1] === 72 || C[k + 1] === 97 || C[k + 1] === 11)) { k++; while (k < r[1] && C[k] !== 72 && C[k] !== 97 && C[k] !== 92 && C[k] !== 75) k++; }
            var g = {}; for (var z = a; z < k; z++) if (g[C[z]] === undefined) g[C[z]] = V[z];
            if (t === 1) { ed.start = dg(g, 10); ed.end = dg(g, 11); }
            else if (t === 2) { ed.center = dg(g, 10); ed.radius = so(g, 40); ed.startAngle = so(g, 50) * RAD; ed.endAngle = so(g, 51) * RAD; ed.isCCW = so(g, 73, 1); }
            else if (t === 3) { ed.center = dg(g, 10); ed.end = dg(g, 11); ed.lengthOfMinorAxis = so(g, 40, 1); ed.startAngle = so(g, 50) * RAD; ed.endAngle = so(g, 51) * RAD; ed.isCCW = so(g, 73, 1); }
            else if (t === 4) { var nut = []; for (z = a; z < k; z++) if (C[z] === 40) nut.push(+V[z]); ed.controlPoints = spline(so(g, 94, 3), nut, day(r, 10, 0, a, k)); }
            bp.edges.push(ed);
          }
        }
        if (C[k] === 97) { k++; while (k < r[1] && C[k] === 330) k++; }
        B.push(bp);
      }
      e.boundaryPaths = B;
      for (; k < r[1]; k++) {
        if (C[k] === 53) { q = { angle: ((+V[k] * RAD) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI), base: {}, offset: { x: 0, y: 0 }, dashLengths: [] }; e.definitionLines.push(q); dau = true; }
        else if (dau && C[k] === 45) q.offset.x = +V[k]; else if (dau && C[k] === 46) q.offset.y = +V[k]; else if (dau && C[k] === 49) q.dashLengths.push(+V[k]); else if (C[k] === 98) break;
      }
    }
    // doc mot doi tuong ve, tra ve null khi bo qua
    function thucThe() {
      var t = ten(i).toUpperCase(), r = doan(), o = gon(r), e = { type: t, layer: giaiChu(o[8] || '0').trim() || '0', colorIndex: o[62] === undefined ? 256 : +o[62], lineType: o[6] === undefined ? 'ByLayer' : giaiChu(o[6]).trim(), lineweight: o[370] === undefined ? 29 : netDay(o[370]) };
      if (o[420] !== undefined) e.rgb = +o[420] & 0xffffff;
      if (+o[60] === 1) e.isVisible = false;
      if (+o[67] === 1) e.giay = true;
      var am = so(o, 230, 1) < 0, k;
      if (am) e.extrusionDirection = { x: 0, y: 0, z: -1 };
      switch (t) {
        case 'LINE': e.startPoint = dg(o, 10); e.endPoint = dg(o, 11); break;
        case 'LWPOLYLINE': e.vertices = day(r, 10, 42); if (am) lat(e.vertices); e.flag = so(o, 70) & 1; e.constantWidth = so(o, 43); break;
        case 'POLYLINE': {
          var co = so(o, 70), vs = []; e.flag = co & 1; if (so(o, 40) > 0 && so(o, 40) === so(o, 41)) e.constantWidth = so(o, 40);
          while (i < n && /^VERTEX$/i.test(ten(i))) { var rv = doan(), ov = gon(rv), cv = so(ov, 70); if (!(cv & 16)) vs.push({ x: so(ov, 10), y: so(ov, 20), bulge: co & 8 ? 0 : so(ov, 42) }); }
          if (i < n && /^SEQEND$/i.test(ten(i))) doan();
          if (co & 80) { dem(co & 64 ? 'POLYLINE_PFACE' : 'POLYLINE_MESH'); return null; }
          if (am && !(co & 8)) lat(vs); e.vertices = vs; break;
        }
        case 'CIRCLE': e.center = dg(o, 10); e.radius = so(o, 40); break;
        case 'ARC':
          e.center = dg(o, 10); e.radius = so(o, 40); e.startAngle = so(o, 50) * RAD; e.endAngle = so(o, 51) * RAD;
          if (am) { e.center.x = -e.center.x; k = Math.PI - e.startAngle; e.startAngle = Math.PI - e.endAngle; e.endAngle = k; delete e.extrusionDirection; }
          break;
        case 'ELLIPSE': e.center = dg(o, 10); e.majorAxisEndPoint = dg(o, 11); e.axisRatio = so(o, 40, 1); e.startAngle = so(o, 41); e.endAngle = so(o, 42, 2 * Math.PI); if (am) { k = -e.startAngle; e.startAngle = -e.endAngle; e.endAngle = k; } break;
        case 'SPLINE': {
          var cp = day(r, 10), fp = day(r, 11), W = nhieu(r, 41); e.controlPoints = cp;
          e.fitPoints = cp.length >= 2 ? spline(so(o, 71, 3), nhieu(r, 40), cp, W.length === cp.length ? W : null) : fp; break;
        }
        case 'SOLID': case 'TRACE': e.corner1 = dg(o, 10); e.corner2 = dg(o, 11); e.corner3 = dg(o, 12); if (o[13] !== undefined) e.corner4 = dg(o, 13); break;
        case 'HATCH': hatch(e, r, o); break;
        case 'WIPEOUT': {
          e.position = dg(o, 10); e.uPixel = dg(o, 11); e.vPixel = dg(o, 12); var cb = day(r, 14);
          if (cb.length === 2) cb = [cb[0], { x: cb[1].x, y: cb[0].y }, cb[1], { x: cb[0].x, y: cb[1].y }]; e.clippingBoundaryPath = cb; break;
        }
        case 'TEXT': chu(e, o, 73); break;
        case 'ATTRIB': case 'ATTDEF': chu(e, o, 74); if (so(o, 70) & 1) e.isVisible = false; break;
        case 'MTEXT': {
          var s = ''; for (k = r[0] + 1; k < r[1]; k++) { if (C[k] >= 1000 || C[k] === 101) break; if (C[k] === 3) s += V[k]; } s += o[1] === undefined ? '' : o[1];
          e.text = giaiChu(s); e.textHeight = so(o, 40, 1); e.insertionPoint = dg(o, 10); if (o[11] !== undefined) e.direction = dg(o, 11); e.rotation = so(o, 50) * RAD; e.attachmentPoint = so(o, 71, 1); e.lineSpacingFactor = so(o, 44, 1); e.styleName = giaiChu(o[7] || 'Standard').trim(); break;
        }
        case 'LEADER': e.vertices = day(r, 10); e.isArrowheadEnabled = so(o, 71, 1) !== 0; break;
        case 'DIMENSION': e.name = giaiChu(o[2] || ''); break;
        case 'INSERT':
          e.name = giaiChu(o[2] || ''); e.insertionPoint = dg(o, 10); e.xScale = so(o, 41, 1); e.yScale = so(o, 42, 1); e.rotation = so(o, 50) * RAD; e.columnCount = so(o, 70, 1); e.rowCount = so(o, 71, 1); e.columnSpacing = so(o, 44); e.rowSpacing = so(o, 45);
          if (+o[66] === 1) { e.attribs = []; while (i < n && /^ATTRIB$/i.test(ten(i))) { var at = thucThe(); if (at) e.attribs.push(at); } if (i < n && /^SEQEND$/i.test(ten(i))) doan(); }
          break;
      }
      return e;
    }
    function bang() {
      while (i < n && !(C[i] === 0 && ten(i) === 'ENDSEC')) {
        var t = ten(i).toUpperCase(), r = doan(), o = gon(r);
        if (t === 'LAYER') { var l = { name: giaiChu(o[2] || '0').trim() || '0', colorIndex: so(o, 62, 7), lineType: giaiChu(o[6] || 'Continuous').trim(), lineweight: o[370] === undefined ? 31 : netDay(o[370]) }; if (o[420] !== undefined) l.rgb = +o[420] & 0xffffff; db.tables.LAYER.entries.push(l); }
        else if (t === 'LTYPE') db.tables.LTYPE.entries.push({ name: giaiChu(o[2] || '').trim(), pattern: nhieu(r, 49).map(function (v) { return { elementLength: v }; }) });
        else if (t === 'STYLE') {
          var f = String(o[3] || ''); for (var k = r[0]; k < r[1]; k++) if (C[k] === 1000) f += ' ' + V[k];
          db.tables.STYLE.entries.push({ name: giaiChu(o[2] || '').trim(), font: f });
        }
      }
    }
    while (i < n) {
      if (C[i] === 999) { var m = /^LV_KTT=([\d.]+)/.exec(V[i]); if (m) db.ktt = +m[1]; i++; continue; }
      if (C[i] !== 0 || ten(i) !== 'SECTION') { i++; continue; }
      i++; var p = C[i] === 2 ? ten(i++).toUpperCase() : ''; coPhan = true;
      if (p === 'HEADER') {
        var bien = '';
        while (i < n && C[i] !== 0) { if (C[i] === 9) bien = ten(i).slice(1); else if (bien) { if (C[i] === 10) db.header[bien] = { x: +V[i], y: 0 }; else if (C[i] === 20 && db.header[bien]) db.header[bien].y = +V[i]; else if (db.header[bien] === undefined) db.header[bien] = C[i] >= 40 ? +V[i] : V[i]; } i++; }
      } else if (p === 'TABLES') bang();
      else if (p === 'BLOCKS') {
        while (i < n && ten(i) !== 'ENDSEC') {
          if (ten(i).toUpperCase() !== 'BLOCK') { doan(); continue; }
          var ob = gon(doan()), b = { name: giaiChu(ob[2] || ''), basePoint: dg(ob, 10), entities: [] };
          while (i < n && !/^(ENDBLK|ENDSEC)$/.test(ten(i))) { var x = thucThe(); if (x) b.entities.push(x); }
          if (i < n && ten(i) === 'ENDBLK') doan();
          db.tables.BLOCK_RECORD.entries.push(b);
        }
      } else if (p === 'ENTITIES') while (i < n && ten(i) !== 'ENDSEC') { if (ten(i) === 'EOF') break; var y = thucThe(); if (y && !y.giay && y.type !== 'VIEWPORT') db.entities.push(y); }
      else while (i < n && !(C[i] === 0 && ten(i) === 'ENDSEC')) i++;
      i++;
    }
    if (!coPhan) throw new Error('file DXF trống hoặc sai cấu trúc');
    // pham vi trong file hay sai hoac thieu: tinh lai tu doi tuong
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    db.entities.forEach(function (e) { var q = e.startPoint || e.insertionPoint || e.center || (e.vertices && e.vertices[0]) || e.corner1; if (!q || !(Math.abs(q.x) + Math.abs(q.y) > 0)) return; if (q.x < x0) x0 = q.x; if (q.x > x1) x1 = q.x; if (q.y < y0) y0 = q.y; if (q.y > y1) y1 = q.y; });
    if (x0 <= x1) { db.header.EXTMIN = { x: x0, y: y0 }; db.header.EXTMAX = { x: x1, y: y1 }; }
    return db;
  }
  return { doc: doc };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = DXFD;
if (typeof self !== 'undefined') self.DXFD = DXFD;
