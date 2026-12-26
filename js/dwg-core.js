// LandView - chuyen du lieu DWG (doc bang libredwg-web) -> goi HDG1
// Can DGN (dgn-core.js) de dung chung: ghep thua, ghi goi, bang ma TCVN3.
var DWGC = (function () {
  'use strict';
  var DG = (typeof DGN !== 'undefined') ? DGN : (typeof self !== 'undefined' ? self.DGN : null);

  // bang mau ACI (AutoCAD Color Index)
  var ACI = (function () {
    var t = new Array(256), base = ['#000000', '#FF0000', '#FFFF00', '#00FF00', '#00FFFF', '#0000FF', '#FF00FF', '#FFFFFF', '#808080', '#C0C0C0'];
    for (var i = 0; i < 10; i++) t[i] = base[i];
    var lv = [1, 0.65, 0.5, 0.3, 0.15];
    function hex(v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16).toUpperCase(); }
    for (i = 10; i < 250; i++) {
      var hue = (Math.floor(i / 10) - 1) * 15, s = i % 10, bri = lv[Math.floor(s / 2)], pale = s % 2 === 1;
      var h = hue / 60, c = 1, x = c * (1 - Math.abs(h % 2 - 1)), r = 0, g = 0, b = 0;
      if (h < 1) { r = c; g = x; } else if (h < 2) { r = x; g = c; } else if (h < 3) { g = c; b = x; } else if (h < 4) { g = x; b = c; } else if (h < 5) { r = x; b = c; } else { r = c; b = x; }
      if (pale) { r = 0.5 + r / 2; g = 0.5 + g / 2; b = 0.5 + b / 2; }
      t[i] = '#' + hex(r * 255 * bri) + hex(g * 255 * bri) + hex(b * 255 * bri);
    }
    var gr = [0x33, 0x5B, 0x84, 0xAD, 0xD6, 0xFF];
    for (i = 250; i < 256; i++) t[i] = '#' + hex(gr[i - 250]) + hex(gr[i - 250]) + hex(gr[i - 250]);
    return t;
  })();
  var LW = [0, 5, 9, 13, 15, 18, 20, 25, 30, 35, 40, 50, 53, 60, 70, 80, 90, 100, 106, 120, 140, 158, 200, 211];
  var STYLE = [0, 1, 2, 2, 4, 2, 6, 4];

  function inVN(x, y) { return x > 100000 && x < 1000000 && y > 500000 && y < 2700000; }
  function mul(A, B) { return [A[0] * B[0] + A[1] * B[3], A[0] * B[1] + A[1] * B[4], A[0] * B[2] + A[1] * B[5] + A[2], A[3] * B[0] + A[4] * B[3], A[3] * B[1] + A[4] * B[4], A[3] * B[2] + A[4] * B[5] + A[5]]; }
  var I = [1, 0, 0, 0, 1, 0];

  // chuoi MTEXT -> cac dong chu thuong
  function mtextLines(s) {
    s = String(s || '');
    s = s.replace(/\\[Pp](?![a-z])/g, '\n').replace(/\\P/g, '\n');
    s = s.replace(/\\p[^;]*;/g, '').replace(/\\[fFHWQTACc][^;]*;/g, '').replace(/\\[LlOoKkNX]/g, '');
    s = s.replace(/\\S([^;^#\/]*)[\^#\/]([^;]*);/g, '$1/$2').replace(/\\~/g, ' ').replace(/\\\\/g, '\u0001').replace(/[{}]/g, '').replace(/\u0001/g, '\\');
    s = s.replace(/%%[cC]/g, '⌀').replace(/%%[dD]/g, '°').replace(/%%[pP]/g, '±').replace(/%%%/g, '%');
    return s.split('\n').map(function (x) { return x.replace(/[\u0000-\u001f]/g, '').replace(/\s+$/, ''); });
  }
  function plainText(s) {
    return String(s || '').replace(/%%[cC]/g, '⌀').replace(/%%[dD]/g, '°').replace(/%%[pP]/g, '±').replace(/%%[uUoO]/g, '').replace(/%%%/g, '%').replace(/[\u0000-\u001f]/g, '').replace(/\s+$/, '');
  }

  function chuyenNet(db, o, bao) {
    bao = bao || function () { };
    o = Object.assign({}, o);
    var he = o.heSo || 1, out = [], lvNames = [], lvIdx = {}, x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, nOut = 0;
    var layers = {}, ltypes = {}, styles = {}, blocks = {};
    ((db.tables.LAYER || {}).entries || []).forEach(function (l) { layers[l.name] = l; });
    ((db.tables.LTYPE || {}).entries || []).forEach(function (l) { ltypes[String(l.name).toLowerCase()] = l; });
    ((db.tables.STYLE || {}).entries || []).forEach(function (s) { styles[s.name] = s; });
    ((db.tables.BLOCK_RECORD || {}).entries || []).forEach(function (b) { blocks[b.name] = b; });

    function lvl(name) { var t = name || '0', i = lvIdx[t]; if (i === undefined) { i = lvIdx[t] = lvNames.length; lvNames.push(t); } return i; }
    function add(ob, xs) {
      for (var i = 0; i < xs.length; i++) if (!isFinite(xs[i])) return;
      for (i = 0; i < xs.length; i += 2) { var x = xs[i], y = xs[i + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (!inVN(xs[0], xs[1])) nOut++;
      ob.p = xs; out.push(ob);
    }
    function lineStyle(name) {
      if (!name) return 0;
      var n = String(name).trim(), low = n.toLowerCase();
      if (/^(continuous|solid)$/.test(low)) return 0;
      var m = /^dgn style (\d)$/.exec(low); if (m) return STYLE[+m[1]] || 0;
      var lt = ltypes[low];
      if (lt && lt.pattern && lt.pattern.length) {
        var neg = lt.pattern.filter(function (p) { return p.elementLength < 0; }).length, dots = lt.pattern.filter(function (p) { return Math.abs(p.elementLength) < 1e-9; }).length;
        if (!neg && !dots) return 0;
        if (dots >= 2) return 6; if (dots === 1 && lt.pattern.length > 2) return 4; if (dots && lt.pattern.length <= 2) return 1;
        return 2;
      }
      if (lt && (!lt.pattern || !lt.pattern.length)) return 0;
      return 2;
    }
    function weightOf(idx) { var v = idx >= 0 && idx < LW.length ? LW[idx] : 0; return Math.max(0, Math.min(15, Math.round(v / 14))); }

    // thuoc tinh hien thi, ke thua ByLayer / ByBlock
    function props(e, par) {
      var layerName = e.layer === '0' && par ? par.layerName : e.layer, L = layers[layerName] || layers[e.layer] || {};
      var ci = e.colorIndex, col;
      if (ci === 256 || ci === undefined || ci === null) { var lci = Math.abs(L.colorIndex || 7); col = ACI[lci] || '#FFFFFF'; }
      else if (ci === 0) col = par ? par.c : '#FFFFFF';
      else col = ACI[ci] || '#FFFFFF';
      // mau that (DXF)
      var mt = e.rgb !== undefined ? e.rgb : (ci === 256 || ci === undefined || ci === null) ? L.rgb : undefined;
      if (mt !== undefined) col = '#' + ('00000' + mt.toString(16).toUpperCase()).slice(-6);
      var lt = e.lineType, ls;
      if (!lt || /^bylayer$/i.test(lt)) ls = lineStyle(L.lineType);
      else if (/^byblock$/i.test(lt)) ls = par ? par.ls : 0;
      else ls = lineStyle(lt);
      var lw = e.lineweight, w;
      if (lw === 29 || lw === 28 || lw === undefined) w = weightOf(L.lineweight >= 0 && L.lineweight < 24 ? L.lineweight : 0);
      else if (lw === 30) w = par ? par.w : 0;
      else w = weightOf(lw);
      return { layerName: layerName, l: lvl(layerName), c: col, w: w, ls: ls, hidden: ci === 255 && false };
    }
    function base(pp) { var ob = { l: pp.l, c: pp.c, w: pp.w }; if (pp.ls) ob.ls = pp.ls; return ob; }
    function P(M, x, y) { return [(M[0] * x + M[1] * y + M[2]) * he, (M[3] * x + M[4] * y + M[5]) * he]; }
    function pts(M, arr) { var a = []; for (var i = 0; i < arr.length; i++) { var q = P(M, arr[i].x, arr[i].y); a.push(q[0], q[1]); } return a; }
    function scaleOf(M) { return Math.sqrt(Math.abs(M[0] * M[4] - M[1] * M[3])) || 1; }
    function rotOf(M) { return Math.atan2(M[3], M[0]); }
    function mirrored(M) { return M[0] * M[4] - M[1] * M[3] < 0; }
    // diem tren cung (bulge) giua 2 dinh
    function bulgePts(a, b, bulge, outArr) {
      var th = 4 * Math.atan(bulge), dx = b.x - a.x, dy = b.y - a.y, ch = Math.hypot(dx, dy);
      if (!ch || !isFinite(th)) return;
      var r = ch / (2 * Math.sin(th / 2)), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, d = r * Math.cos(th / 2);
      var nx = -dy / ch, ny = dx / ch, cx = mx + nx * d, cy = my + ny * d;
      var a0 = Math.atan2(a.y - cy, a.x - cx), n = Math.max(2, Math.min(48, Math.ceil(Math.abs(th) / (Math.PI * 2) * 48)));
      for (var k = 1; k < n; k++) { var g = a0 + th * k / n; outArr.push({ x: cx + Math.abs(r) * Math.cos(g), y: cy + Math.abs(r) * Math.sin(g) }); }
    }
    function arcPts(cx, cy, r, a0, a1, ccw) {
      var sw = a1 - a0; if (ccw === 0 || ccw === false) { sw = -(a0 - a1); }
      while (sw <= 0) sw += Math.PI * 2;
      if (sw > Math.PI * 2 + 1e-9) sw = Math.PI * 2;
      var n = Math.max(8, Math.min(96, Math.ceil(sw / (Math.PI * 2) * 72))), a = [];
      for (var k = 0; k <= n; k++) { var g = a0 + sw * k / n; a.push({ x: cx + r * Math.cos(g), y: cy + r * Math.sin(g) }); }
      return a;
    }
    function polyVerts(vs, closed) {
      var a = [];
      for (var i = 0; i < vs.length; i++) {
        a.push({ x: vs[i].x, y: vs[i].y });
        var nx = i + 1 < vs.length ? vs[i + 1] : (closed ? vs[0] : null);
        if (nx && vs[i].bulge) bulgePts(vs[i], nx, vs[i].bulge, a);
      }
      return a;
    }
    function text(pp, M, s, h, ang, ax, ay, al, vb, L, style) {
      if (!s || !s.trim()) return;
      var sk = scaleOf(M), hh = h * sk * he; if (!(hh > 0) || hh > 1000) return;
      var st = styles[style] || {}, font = String(st.font || '') + ' ' + String(style || '');
      if (/(^|[\s\/\\])(\.?vn|vh)[a-z]/i.test(font) && !/vni/i.test(font) && DG) { if (/[¡-ÿ]/.test(s)) s = DG.tcvnToUni(s); if (/(^|[\s\/\\])vh/i.test(font)) s = s.toUpperCase(); }
      else if (/vni/i.test(font) && DG) s = DG.vniToUni(s);
      var ob = { l: pp.l, c: pp.c, w: 0, k: 't', t: s, h: +hh.toFixed(3) };
      if (/bold|bd\.|b\.ttf|black/i.test(font)) ob.bd = 1;
      if (/time|roman|serif/i.test(font)) ob.ff = 's'; else if (/narrow|arialn/i.test(font)) ob.fn = 'n';
      var a = ang + rotOf(M), deg = ((a * 180 / Math.PI) % 360 + 360) % 360;
      if (deg > 0.01 && deg < 359.99) ob.a = +deg.toFixed(2);
      var q = P(M, ax, ay), Lw = (L || s.length * h * 0.6) * sk * he, Hh = hh;
      ob.al = al; ob.vb = vb;
      var fx = al === 'l' ? 0 : al === 'r' ? 1 : 0.5, fy = vb === 't' ? 1 : vb === 'm' ? 0.5 : 0, c = Math.cos(a), sn = Math.sin(a);
      var bx = q[0] - (c * fx * Lw - sn * fy * Hh), by = q[1] - (sn * fx * Lw + c * fy * Hh);
      ob.m = [bx + c * Lw / 2 - sn * Hh / 2, by + sn * Lw / 2 + c * Hh / 2];
      if (L) ob.L = +Lw.toFixed(3);
      add(ob, q);
    }

    var count = 0, total = db.entities.length, bo = {};
    function demBo(t) { bo[t] = (bo[t] || 0) + 1; }
    Object.keys(db.khac || {}).forEach(function (t) { bo[t] = db.khac[t]; });
    function draw(e, M, par, depth) {
      if (!e || e.isVisible === false) return;
      var pp = props(e, par), ob, xs, i;
      try {
        switch (e.type) {
          case 'LINE':
            ob = base(pp); ob.k = 'l'; add(ob, pts(M, [e.startPoint, e.endPoint])); break;
          case 'LWPOLYLINE': case 'POLYLINE2D': case 'POLYLINE3D': case 'POLYLINE': {
            var vs = e.vertices || []; if (vs.length < 2) break;
            var closed = !!((e.flag || 0) & 1) || !!e.closed || !!((e.flag || 0) & 512);
            var vv = polyVerts(vs, closed); xs = pts(M, vv);
            ob = base(pp);
            if (closed && vv.length >= 3) { ob.k = 'v'; } else ob.k = 'l';
            if (e.constantWidth > 0) ob.ww = +(e.constantWidth * scaleOf(M) * he).toFixed(3);
            add(ob, xs); break;
          }
          case 'CIRCLE': case 'ARC': {
            var a0 = e.type === 'ARC' ? e.startAngle : 0, a1 = e.type === 'ARC' ? e.endAngle : Math.PI * 2;
            var ex = e.extrusionDirection && e.extrusionDirection.z < 0, cx = e.center.x * (ex ? -1 : 1);
            var ap = arcPts(cx, e.center.y, e.radius, a0, a1, true);
            if (ex) ap = ap.map(function (q) { return { x: q.x, y: q.y }; });
            ob = base(pp); ob.k = e.type === 'CIRCLE' ? 'v' : 'l'; if (e.type === 'CIRCLE') ob._e = 1;
            add(ob, pts(M, ap)); break;
          }
          case 'ELLIPSE': {
            var mj = e.majorAxisEndPoint, ra = e.axisRatio || 1, ma = Math.hypot(mj.x, mj.y), rot = Math.atan2(mj.y, mj.x);
            var s0 = e.startAngle || 0, s1 = e.endAngle === undefined ? Math.PI * 2 : e.endAngle, sw = s1 - s0; while (sw <= 0) sw += Math.PI * 2;
            var n = Math.max(12, Math.min(96, Math.ceil(sw / (Math.PI * 2) * 72))), arr = [];
            for (i = 0; i <= n; i++) { var g = s0 + sw * i / n, lx = ma * Math.cos(g), ly = ma * ra * Math.sin(g); arr.push({ x: e.center.x + lx * Math.cos(rot) - ly * Math.sin(rot), y: e.center.y + lx * Math.sin(rot) + ly * Math.cos(rot) }); }
            ob = base(pp); ob.k = sw >= Math.PI * 2 - 1e-6 ? 'v' : 'l'; add(ob, pts(M, arr)); break;
          }
          case 'SPLINE': {
            var sp = (e.fitPoints && e.fitPoints.length >= 2) ? e.fitPoints : (e.controlPoints || []);
            if (sp.length < 2) break; ob = base(pp); ob.k = 'l'; add(ob, pts(M, sp)); break;
          }
          case 'SOLID': case 'TRACE': {
            var c4 = [e.corner1, e.corner2, e.corner4 || e.corner3, e.corner3].filter(Boolean);
            if (e.extrusionDirection && e.extrusionDirection.z < 0) c4 = c4.map(function (q) { return { x: -q.x, y: q.y }; });
            ob = { l: pp.l, k: 'v', c: pp.c, w: 0, f: 1 }; add(ob, pts(M, c4)); break;
          }
          case 'HATCH': {
            var rings = [];
            (e.boundaryPaths || []).forEach(function (bp) {
              var r = [];
              if (bp.vertices) r = polyVerts(bp.vertices, true);
              else (bp.edges || []).forEach(function (ed) {
                if (ed.type === 1) { r.push({ x: ed.start.x, y: ed.start.y }, { x: ed.end.x, y: ed.end.y }); }
                else if (ed.type === 2) { var ccw = ed.isCCW !== 0, sa = ccw ? ed.startAngle : -ed.startAngle, ea = ccw ? ed.endAngle : -ed.endAngle; var ap2 = arcPts(ed.center.x, ed.center.y, ed.radius, ccw ? sa : ea, ccw ? ea : sa, true); if (!ccw) ap2.reverse(); r = r.concat(ap2); }
                else if (ed.type === 3) {
                  var mj2 = ed.end || ed.majorAxisEndPoint, ra2 = ed.lengthOfMinorAxis || ed.axisRatio || 1; if (!mj2) return;
                  var ma2 = Math.hypot(mj2.x, mj2.y), rt2 = Math.atan2(mj2.y, mj2.x), b0 = ed.startAngle, b1 = ed.endAngle, sw2 = b1 - b0; while (sw2 <= 0) sw2 += Math.PI * 2;
                  for (var k2 = 0; k2 <= 36; k2++) { var g2 = b0 + sw2 * k2 / 36, lx2 = ma2 * Math.cos(g2), ly2 = ma2 * ra2 * Math.sin(g2); r.push({ x: ed.center.x + lx2 * Math.cos(rt2) - ly2 * Math.sin(rt2), y: ed.center.y + lx2 * Math.sin(rt2) + ly2 * Math.cos(rt2) }); }
                } else if (ed.type === 4) { (ed.fitDatum || ed.fitPoints || ed.controlPoints || []).forEach(function (q) { r.push({ x: q.x, y: q.y }); }); }
              });
              if (r.length >= 3) { var rr = pts(M, r); if (rr[0] !== rr[rr.length - 2] || rr[1] !== rr[rr.length - 1]) rr.push(rr[0], rr[1]); rings.push(rr); }
            });
            if (!rings.length) break;
            if (e.solidFill) {
              var fp = [], fr = [];
              rings.forEach(function (r) { fr.push(fp.length); for (var q = 0; q < r.length; q++) fp.push(r[q]); });
              ob = { l: pp.l, k: 'v', c: pp.c, w: 0, f: 1 }; if (fr.length > 1) ob.r = fr; add(ob, fp);
            } else {
              var ho = [], sk2 = scaleOf(M) * he, rot2 = rotOf(M);
              (e.definitionLines || []).forEach(function (dl) {
                var a = (dl.angle || 0) * (Math.abs(dl.angle || 0) > 7 ? Math.PI / 180 : 1) + rot2, ox = dl.offset ? dl.offset.x : (dl.deltaX || 0), oy = dl.offset ? dl.offset.y : (dl.deltaY || 0);
                var c = Math.cos(rot2), s = Math.sin(rot2), oxr = (ox * c - oy * s) * sk2, oyr = (ox * s + oy * c) * sk2;
                if (Math.abs(oxr) + Math.abs(oyr) < 1e-5) return;
                ho.push({ a: +a.toFixed(6), ox: +oxr.toFixed(5), oy: +oyr.toFixed(5), n: (dl.dashLengths || []).map(function (d) { return +(d * sk2).toFixed(5); }) });
              });
              if (ho.length) {
                var hp = [rings[0][0], rings[0][1]], hr = [];
                rings.forEach(function (r) { hr.push(hp.length); for (var q = 0; q < r.length; q++) hp.push(r[q]); });
                add({ l: pp.l, k: 'h', c: pp.c, w: 0, r: hr, ho: ho }, hp);
              } else rings.forEach(function (r) { var o3 = base(pp); o3.k = 'l'; delete o3.ls; add(o3, r); });
            }
            break;
          }
          case 'WIPEOUT': {
            var cb = e.clippingBoundaryPath || []; if (cb.length < 3 || !e.uPixel) break;
            var wp = cb.map(function (q) { var u = q.x + 0.5, v = 0.5 - q.y; return { x: e.position.x + e.uPixel.x * u + e.vPixel.x * (1 - v), y: e.position.y + e.uPixel.y * u + e.vPixel.y * (1 - v) }; });
            add({ l: pp.l, k: 'v', c: '#000000', w: 0, f: 3 }, pts(M, wp)); break;
          }
          case 'TEXT': case 'ATTRIB': case 'ATTDEF': {
            if (e.type === 'ATTDEF' && depth > 0) break;
            var te = e.text && typeof e.text === 'object' ? e.text : e, s = plainText(e.type === 'TEXT' ? e.text : (te.text || e.text || ''));
            if (e.type !== 'TEXT' && typeof e.text === 'object') s = plainText(e.text.text);
            var ha = te.halign || 0, va = te.valign || 0, usesEnd = ha || va, pt = usesEnd && te.endPoint && (te.endPoint.x || te.endPoint.y) ? te.endPoint : te.startPoint;
            var al = ha === 1 || ha === 4 ? 'c' : ha === 2 ? 'r' : ha === 3 || ha === 5 ? 'l' : 'l', vb = va === 3 ? 't' : va === 2 || ha === 4 ? 'm' : 'b';
            if (ha === 3 || ha === 5) pt = te.startPoint;
            var hh = te.textHeight || 1, L = s.length * hh * 0.6 * (te.xScale || 1);
            if (mirrored(M)) { if (s.trim()) demBo('CHU_LAT'); break; }
            text(pp, M, s, hh, te.rotation || 0, pt.x, pt.y, al, vb, L, te.styleName);
            break;
          }
          case 'MTEXT': {
            var lines = mtextLines(e.text), h2 = e.textHeight || 1;
            var hm = /\\H([\d.]+)(x?);/.exec(e.text || ''); if (hm) h2 = hm[2] ? h2 * +hm[1] : +hm[1];
            var ang = e.direction && (e.direction.x || e.direction.y) ? Math.atan2(e.direction.y, e.direction.x) : (e.rotation || 0);
            var ap3 = e.attachmentPoint || 1, col = (ap3 - 1) % 3, row = Math.floor((ap3 - 1) / 3), al2 = col === 0 ? 'l' : col === 1 ? 'c' : 'r';
            var ls2 = h2 * 1.667 * (e.lineSpacingFactor || e.lineSpacing || 1), nL = lines.length;
            while (nL > 1 && !lines[nL - 1]) nL--;
            var blockH = h2 + (nL - 1) * ls2, top = row === 0 ? 0 : row === 1 ? blockH / 2 : blockH;
            var ca = Math.cos(ang), sa2 = Math.sin(ang);
            for (i = 0; i < nL; i++) {
              if (!lines[i]) continue;
              var dy = top - h2 - i * ls2;
              var px = e.insertionPoint.x - sa2 * dy, py = e.insertionPoint.y + ca * dy;
              text(pp, M, lines[i], h2, ang, px, py, al2, 'b', lines[i].length * h2 * 0.6, e.styleName);
            }
            break;
          }
          case 'LEADER': {
            var lv = e.vertices || []; if (lv.length < 2) break;
            ob = base(pp); ob.k = 'l'; xs = pts(M, lv); add(ob, xs);
            if (e.isArrowheadEnabled !== false) {
              var dx0 = xs[2] - xs[0], dy0 = xs[3] - xs[1], d0 = Math.hypot(dx0, dy0), am = Math.min(d0 / 3, 0.8 * he);
              if (d0 > 0) { var ux = dx0 / d0, uy = dy0 / d0; add({ l: pp.l, k: 'v', c: pp.c, w: 0, f: 1 }, [xs[0], xs[1], xs[0] + (ux * 2 - uy * 0.6) * am / 2, xs[1] + (uy * 2 + ux * 0.6) * am / 2, xs[0] + (ux * 2 + uy * 0.6) * am / 2, xs[1] + (uy * 2 - ux * 0.6) * am / 2]); }
            }
            break;
          }
          case 'DIMENSION': case 'ALIGNED_DIMENSION': case 'LINEAR_DIMENSION': {
            var bn = e.name || e.blockName; if (bn && blocks[bn] && depth < 8) (blocks[bn].entities || []).forEach(function (c) { draw(c, M, pp, depth + 1); });
            break;
          }
          case 'INSERT': case 'MINSERT': {
            var B = blocks[e.name]; if (!B || depth >= 8) { if (!B) demBo('BLOCK_THIEU'); break; }
            var bp = B.basePoint || { x: 0, y: 0 }, sx = e.xScale || 1, sy = e.yScale || 1, r0 = e.rotation || 0;
            var ex2 = e.extrusionDirection && e.extrusionDirection.z < 0;
            var ip = e.insertionPoint, ipx = ex2 ? -ip.x : ip.x;
            var nc = Math.max(1, e.columnCount || 1), nr = Math.max(1, e.rowCount || 1);
            var parInfo = { layerName: pp.layerName, c: pp.c, w: pp.w, ls: pp.ls, l: pp.l };
            for (var ci2 = 0; ci2 < nc && ci2 < 50; ci2++) for (var ri = 0; ri < nr && ri < 50; ri++) {
              var c0 = Math.cos(r0), s0b = Math.sin(r0), offx = ci2 * (e.columnSpacing || 0), offy = ri * (e.rowSpacing || 0);
              var T = [c0 * sx, -s0b * sy, ipx + c0 * offx - s0b * offy, s0b * sx, c0 * sy, ip.y + s0b * offx + c0 * offy];
              T = mul(T, [1, 0, -bp.x, 0, 1, -bp.y]);
              if (ex2) T = mul([-1, 0, 0, 0, 1, 0], T);
              var MM = mul(M, T);
              (B.entities || []).forEach(function (c) { draw(c, MM, parInfo, depth + 1); });
            }
            (e.attribs || []).forEach(function (at) { draw(at, M, parInfo, depth + 1); });
            break;
          }
          case 'VIEWPORT': break;
          default: demBo(e.type); break;
        }
      } catch (ex) { demBo(e.type); }
      if (depth === 0 && ++count % 5000 === 0) bao('tien', { n: count, N: total });
    }

    var modelOwner = null;
    ((db.tables.BLOCK_RECORD || {}).entries || []).forEach(function (b) { if (/^\*model_space$/i.test(b.name)) modelOwner = b.handle; });
    db.entities.forEach(function (e) {
      if (modelOwner && e.ownerBlockRecordSoftId && e.ownerBlockRecordSoftId !== modelOwner) return;
      draw(e, I, null, 0);
    });
    var kq = { ds: out, lop: lvNames, nNgoai: nOut, khung: [x0, y0, x1, y1], nen: '#000000' };
    if (Object.keys(bo).length) kq.bo = bo;
    o.tu = db.dxf ? 'dxf' : 'dwg';
    kq.o = o; kq.nMain = out.length;
    return kq;
  }
  function convert(db, o, bao) {
    bao = bao || function () { };
    var kq = chuyenNet(db, o, bao);
    bao('tt', { s: 'Đang ghép thửa...' });
    try { kq.thua = DG.buildParcels(kq.ds); } catch (ex) { kq.thua = []; }
    bao('tt', { s: 'Đang ghi gói...' });
    return { text: DG.makePackage(kq.o, kq), soDT: kq.ds.length, nNgoai: kq.nNgoai, soLop: kq.lop.length, soThua: kq.thua.length, khung: kq.khung };
  }

  function info(db) {
    var h = db.header || {}, mn = h.EXTMIN || {}, mx = h.EXTMAX || {}, ver = db.dxf ? 'DXF' : 'DWG';
    var u = h.INSUNITS;
    return { soDT: db.entities.length, soLop: ((db.tables.LAYER || {}).entries || []).length, khung: [mn.x, mn.y, mx.x, mx.y], phienBan: ver, heSoFile: u === 4 ? 0.001 : u === 5 ? 0.01 : 1, insunits: u, la3D: false, ktt: db.ktt || 0, soModel: 1 };
  }
  return { convert: convert, chuyenNet: chuyenNet, info: info, mtextLines: mtextLines, ACI: ACI };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = DWGC;
if (typeof self !== 'undefined') self.DWGC = DWGC;
