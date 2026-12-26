// LandView - bo doc DGN V8 / V7 -> goi HDG1
// Dung trong Web Worker (dgn-worker.js) va trong Node (kiem thu).
var DGN = (function () {
  'use strict';
  var bao = function () { };

  // ---------------------------------------------------------- OLE compound file (CFB)
  function readCFB(b) {
    var dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
    if (b.length < 512 || dv.getUint32(0, true) !== 0xE011CFD0) return null;
    var ss = 1 << dv.getUint16(30, true), ms = 1 << dv.getUint16(32, true);
    var nFat = dv.getUint32(44, true), dir0 = dv.getUint32(48, true), cut = dv.getUint32(56, true);
    var mf0 = dv.getUint32(60, true), dif0 = dv.getUint32(68, true), nDif = dv.getUint32(72, true);
    function sec(i) { return 512 + i * ss; }
    var fatSec = [], i, j;
    for (i = 0; i < 109 && fatSec.length < nFat; i++) fatSec.push(dv.getUint32(76 + i * 4, true));
    var d = dif0, guard = 0;
    while (fatSec.length < nFat && d < 0xFFFFFFFA && guard++ < nDif + 2) {
      for (j = 0; j < ss / 4 - 1 && fatSec.length < nFat; j++) fatSec.push(dv.getUint32(sec(d) + j * 4, true));
      d = dv.getUint32(sec(d) + ss - 4, true);
    }
    var fat = new Uint32Array(fatSec.length * ss / 4), q = 0;
    fatSec.forEach(function (s) {
      for (var k = 0; k < ss / 4; k++) { var o = sec(s) + k * 4; fat[q++] = o + 4 <= b.length ? dv.getUint32(o, true) : 0xFFFFFFFE; }
    });
    function chain(s0, f) { var a = [], s = s0, g = 0; while (s < 0xFFFFFFFA && g++ < 4000000) { a.push(s); s = f[s]; if (s === undefined) break; } return a; }
    function read(s0, size) {
      var a = chain(s0, fat), out = new Uint8Array(size === undefined ? a.length * ss : size), p = 0;
      for (var k = 0; k < a.length && p < out.length; k++) { var o = sec(a[k]), n = Math.min(ss, out.length - p, b.length - o); if (n <= 0) break; out.set(b.subarray(o, o + n), p); p += n; }
      return out;
    }
    var dir = read(dir0), dd = new DataView(dir.buffer), ent = [], k;
    for (k = 0; k * 128 + 128 <= dir.length; k++) {
      var o = k * 128, nl = dd.getUint16(o + 64, true), name = '';
      for (j = 0; j < Math.max(0, nl / 2 - 1); j++) name += String.fromCharCode(dd.getUint16(o + j * 2, true));
      ent.push({ name: name, type: dir[o + 66], left: dd.getUint32(o + 68, true), right: dd.getUint32(o + 72, true), child: dd.getUint32(o + 76, true), s: dd.getUint32(o + 116, true), n: dd.getUint32(o + 120, true) });
    }
    var root = ent[0], mini = root ? read(root.s, root.n) : new Uint8Array(0), mfat = [];
    if (mf0 < 0xFFFFFFFA) { var mb = read(mf0), md = new DataView(mb.buffer); for (k = 0; k + 4 <= mb.length; k += 4) mfat.push(md.getUint32(k, true)); }
    function stream(e) {
      if (e.n < cut) {
        var a = chain(e.s, mfat), out = new Uint8Array(e.n), p = 0;
        for (var r = 0; r < a.length && p < e.n; r++) { var n = Math.min(ms, e.n - p); out.set(mini.subarray(a[r] * ms, a[r] * ms + n), p); p += n; }
        return out;
      }
      return read(e.s, e.n);
    }
    var res = {}, seen = {}, flat = [];
    function walk(id, parent) {
      var st = [id];
      while (st.length) {
        var x = st.pop(); if (x >= ent.length || seen[x]) continue; seen[x] = 1;
        var e = ent[x];
        if (e.left < 0xFFFFFFFA) st.push(e.left);
        if (e.right < 0xFFFFFFFA) st.push(e.right);
        var path = parent ? parent + '/' + e.name : e.name;
        if (e.type === 2) { res[path] = stream(e); flat.push([e.name, res[path]]); }
        else if (e.type === 1 && e.child < 0xFFFFFFFA) walk(e.child, path);
      }
    }
    if (root && root.child < 0xFFFFFFFA) walk(root.child, '');
    Object.defineProperty(res, '_flat', { value: flat, enumerable: false });
    return res;
  }

  // ---------------------------------------------------------- zlib / gzip
  function inflate(u) {
    var st = new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate'));
    return new Response(st).arrayBuffer().then(function (b) { return new Uint8Array(b); });
  }
  function gzip(text) {
    var u = new TextEncoder().encode(text);
    if (typeof CompressionStream !== 'function') return Promise.resolve(u);
    var st = new Blob([u]).stream().pipeThrough(new CompressionStream('gzip'));
    return new Response(st).arrayBuffer().then(function (b) { return new Uint8Array(b); }).catch(function () { return u; });
  }
  function findZlib(u) {
    for (var i = 0; i < u.length - 1; i++) if (u[i] === 0x78 && (u[i + 1] === 0x5e || u[i + 1] === 0x9c || u[i + 1] === 0xda || u[i + 1] === 0x01)) return i;
    return -1;
  }
  // cac luong $1..$N cua mot kho -> danh sach phan tu
  function elements(F, prefix) {
    var keys = Object.keys(F).filter(function (k) { return k.indexOf(prefix + '/$') === 0 && /^\d+$/.test(k.slice(prefix.length + 2)); })
      .sort(function (a, b) { return +a.slice(prefix.length + 2) - +b.slice(prefix.length + 2); });
    var out = [];
    return keys.reduce(function (p, k) {
      return p.then(function () {
        var d = F[k]; if (d.length <= 16) return;
        var n = new DataView(d.buffer, d.byteOffset, 4).getUint32(0, true); if (!n) return;
        return inflate(d.subarray(16)).then(function (u) {
          var dv = new DataView(u.buffer), i = 4, c = 0;
          while (i + 8 <= u.length && c < n) {
            var L = 4 + 2 * dv.getUint32(i + 4, true);
            if (L < 8 || i + L > u.length) break;
            out.push(u.subarray(i, i + L)); i += L; c++;
          }
        }).catch(function () { });
      });
    }, Promise.resolve()).then(function () { return out; });
  }

  // ---------------------------------------------------------- mau, bang ma chu
  function lum(m) { var v = parseInt(String(m).slice(1), 16); return isFinite(v) ? (((v >> 16) & 255) * 0.3 + ((v >> 8) & 255) * 0.59 + (v & 255) * 0.11) / 255 : 0; }
  function hex2(n) { return (n < 16 ? '0' : '') + n.toString(16).toUpperCase(); }
  var TCVN = (function () {
    var u = [224, 7843, 227, 225, 7841, 259, 7857, 7859, 7861, 7855, 7863, 226, 7847, 7849, 7851, 7845, 7853, 273, 232, 7867, 7869, 233, 7865, 234, 7873, 7875, 7877, 7871, 7879, 236, 7881, 297, 237, 7883, 242, 7887, 245, 243, 7885, 244, 7891, 7893, 7895, 7889, 7897, 417, 7901, 7903, 7905, 7899, 7907, 249, 7911, 361, 250, 7909, 432, 7915, 7917, 7919, 7913, 7921, 7923, 7927, 7929, 253, 7925, 258, 194, 202, 212, 416, 431, 272];
    var t = [181, 182, 183, 184, 185, 168, 187, 188, 189, 190, 198, 169, 199, 200, 201, 202, 203, 174, 204, 206, 207, 208, 209, 170, 210, 211, 212, 213, 214, 215, 216, 220, 221, 222, 223, 225, 226, 227, 228, 171, 229, 230, 231, 232, 233, 172, 234, 235, 236, 237, 238, 239, 241, 242, 243, 244, 173, 245, 246, 247, 248, 249, 250, 251, 252, 253, 254, 161, 162, 163, 164, 165, 166, 167];
    var b = new Array(256), i; for (i = 0; i < 256; i++) b[i] = i; for (i = 0; i < t.length; i++) b[t[i]] = u[i]; return b;
  })();
  var VNI_MARK = { 0xF9: '́', 0xF8: '̀', 0xFB: '̉', 0xF5: '̃', 0xEF: '̣', 0xEE: '̣', 0xE2: '̂', 0xE1: '̂́', 0xE0: '̂̀', 0xE5: '̂̉', 0xE3: '̂̃', 0xE4: '̣̂', 0xEA: '̆', 0xE9: '̆́', 0xE8: '̆̀', 0xFA: '̆̉', 0xFC: '̆̃', 0xEB: '̣̆' };
  var VNI_OWN = { 0xF4: 'ơ', 0xF6: 'ư', 0xF1: 'đ', 0xED: 'í', 0xEC: 'ì', 0xE6: 'ỉ', 0xF3: 'ĩ', 0xF2: 'ị' };
  function vniToUni(s) {
    var r = '';
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i), up = c >= 0xC0 && c <= 0xDE, c2 = up ? c + 0x20 : c;
      if (c2 >= 0xE0 && VNI_OWN[c2]) { var x = VNI_OWN[c2]; r += up ? x.toUpperCase() : x; }
      else if (c2 >= 0xE0 && VNI_MARK[c2] && i > 0 && /[aeiouyAEIOUYơưƠƯ]/.test(r.slice(-1))) r += VNI_MARK[c2];
      else r += s[i];
    }
    return r.normalize ? r.normalize('NFC') : r;
  }
  function looksTcvn(s) { for (var i = 0; i < s.length; i++) if (s.charCodeAt(i) >= 161) return true; return false; }
  function tcvnToUni(s) { var r = ''; for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); r += c <= 255 ? String.fromCharCode(TCVN[c]) : s[i]; } return r; }

  // font DGN cua file (bang font) va font RSC gCadas cho V7
  var FONT_DGN = {};
  var FONT_V7 = { 45: 'FontMaVach1', 46: 'comsc', 128: 'code128', 130: 'vnariani', 147: 'vharialn', 148: 'vnarialn', 150: 'Vnarial', 151: 'Vnarialb', 152: 'Vnariali', 153: 'vnarialNarrow', 154: 'vnarialNarrowI', 155: 'VHarial', 156: 'VHarialb', 157: 'VHariali', 158: 'vharialNarrow', 160: 'Vntime', 161: 'Vntimeb', 162: 'Vntimei', 163: 'Vntimebi', 165: 'VHtime', 166: 'VHtimeb', 167: 'VHtimei', 168: 'VHtimebi', 170: 'vncomsi', 171: 'vhcomsci', 172: 'Vnavan', 173: 'Vnavanb', 174: 'Vnavani', 175: 'VHavan', 176: 'VHavanb', 177: 'VHavani', 178: 'FmSimple', 179: 'FmComplex', 180: 'vncour', 185: 'vhcour', 186: 'Vnariabi', 190: 'times', 214: 'univcd', 219: 'vhgoth', 238: 'FontMaVach2' };
  // bang mau mac dinh MicroStation (byte 0..2 = nen, sau do mau 0..254)
  var DEF_COLORS = (function () {
    var b64 = 'AAAA////AAD/AP8A/wAA//8A/wD//38AAP//QEBAwMDA/gBgoOAAAP6ggACgsLCwAPDw8PDwAADwAPAA8AAA8PAA8ADw8HoAAPDw8PDwAADwAPAA8AAA8PAA8ADw8HoAAOHh4eHhAADhAOEA4QAA4eEA4QDh4XUAAOHh4eHhAADhAOEA4QAA4eEA4QDh4XUAANLS0tLSAADSANIA0gAA0tIA0gDS0nAAANLS0tLSAADSANIA0gAA0tIA0gDS0nAAAMPDw8PDAADDAMMAwwAAw8MAwwDDw2sAAMPDw8PDAADDAMMAwwAAw8MAwwDDw2sAALS0tLS0AAC0ALQAtAAAtLQAtAC0tGYAALS0tLS0AAC0ALQAtAAAtLQAtAC0tGYAAKWlpaWlAAClAKUApQAApaUApQClpWEAAKWlpaWlAAClAKUApQAApaUApQClpWEAAJaWlpaWAACWAJYAlgAAlpYAlgCWllwAAJaWlpaWAACWAJYAlgAAlpYAlgCWllwAAIeHh4eHAACHAIcAhwAAh4cAhwCHh1cAAIeHh4eHAACHAIcAhwAAh4cAhwCHh1cAAHh4eHh4AAB4AHgAeAAAeHgAeAB4eFIAAHh4eHh4AAB4AHgAeAAAeHgAeAB4eFIAAGlpaWlpAABpAGkAaQAAaWkAaQBpaU0AAGlpaWlpAABpAGkAaQAAaWkAaQBpaU0AAFpaWlpaAABaAFoAWgAAWloAWgBaWkgAAFpaWlpaAABaAFoAWgAAWloAWgBaWkgAAEtLS0tLAABLAEsASwAAS0sASwBLS0MAAEtLS0tLAABLAEsASwAAS0sASwBLS0MAADw8PDw8AAA8ADwAPAAAPDwAPAA8PD4AADw8PDw8AAA8ADwAPAAAPDwAPAA8PD4AAC0tLS0tAAAtAC0ALQAALS0ALQAtLTkAAC0tLS0tAAAtAC0ALQAALS0ALQAtLTkAAB4eHh4eAAAeAB4AHgAAHh4AHgAeHjQAAB4eHh4eAAAeAB4AHgAAHh4AHgAewMDA';
    var b = atob(b64), m = new Array(256);
    for (var q = 0; q < 255; q++) m[q] = '#' + hex2(b.charCodeAt(3 + q * 3)) + hex2(b.charCodeAt(4 + q * 3)) + hex2(b.charCodeAt(5 + q * 3));
    m[255] = '#000000'; return m;
  })();

  function fontKind(t) {
    t = String(t).trim();
    var tcvn = /^(\.?vn|vh)/i.test(t) && !/^vni/i.test(t), vni = /^vni/i.test(t), core = /^(\.?vn|vh)/i.test(t) ? t.replace(/^\.?(vn|vh)/i, '') : '';
    return {
      tcvn: tcvn, vni: vni,
      upper: tcvn && (/^vh/i.test(t) || /h$/i.test(t)),
      bold: /black|bold|heavy|\bbd\b/i.test(t) || (!!core && /(arial|aria|time|avan|cour)(narrow)?bi?$/i.test(core) && /bi?$/i.test(core) && !/(arial|time|avan|cour)$/i.test(core)),
      italic: /italic|oblique/i.test(t) || (!!core && /(i|ni|narrowi|comsi|comsci)$/i.test(core) && !/(arial|time|avan|cour|comsc)$/i.test(core)) || /^vncoms/i.test(t),
      serif: /time|roman|serif/i.test(t),
      narrow: /narrow|arialn$|ariani$/i.test(t)
    };
  }
  function fontOf(fn) {
    var t = fn >= 1024 ? FONT_DGN[fn - 1024] : FONT_V7[fn];
    if (t === undefined && fn < 1024) t = FONT_DGN[fn];
    if (t === undefined) return fn >= 1024 && Object.keys(FONT_DGN).length ? { serif: true, guess: true } : null;
    return fontKind(t);
  }
  // ten trong linkage chuoi 0x56D2 (id 1)
  function linkName(e) {
    for (var k = 104; k + 12 < e.length; k++) {
      if (e[k] === 0xd2 && e[k + 1] === 0x56 && e[k - 1] === 0x10 && e[k + 2] === 1 && e[k + 3] === 0 && e[k + 4] === 0 && e[k + 5] === 0) {
        var n = e[k + 6] | (e[k + 7] << 8), s = '';
        for (var c = 0; c < n && k + 10 + c < e.length && e[k + 10 + c]; c++) s += String.fromCharCode(e[k + 10 + c]);
        return s;
      }
    }
    return '';
  }

  // ---------------------------------------------------------- doc file
  function modelHeader(mh) {
    var z = findZlib(mh); if (z < 0) return Promise.resolve(null);
    return inflate(mh.subarray(z)).then(function (u) {
      var dv = new DataView(u.buffer), uor = u.length > 4332 && dv.getFloat64(4324, true) > 0 ? dv.getFloat64(4324, true) : dv.getFloat64(4196, true);
      var gx = dv.getFloat64(4212, true), gy = dv.getFloat64(4220, true);
      return { uor: uor > 0 && isFinite(uor) ? uor : 0, gx: isFinite(gx) ? gx : 0, gy: isFinite(gy) ? gy : 0 };
    }).catch(function () { return null; });
  }

  function readDgn(buf) {
    var b = buf instanceof Uint8Array ? buf : new Uint8Array(buf), F = readCFB(b);
    if (!F) {
      if (b.length > 4 && b[0] === 0x08 && (b[1] & 0x7f) === 9) return Promise.resolve(readDgn7(b));
      return Promise.reject(new Error('File không phải DGN (MicroStation V7 / V8 / V8i).'));
    }
    var mdList = Object.keys(F).filter(function (k) { return /^Dgn-Md\/#[0-9A-Fa-f]+\/Dgn~Mh$/.test(k); }).sort(), md = mdList[0], nMax = -1;
    mdList.forEach(function (k) {
      var pre = k.replace(/\/Dgn~Mh$/, '/Dgn^G/$'), n = 0;
      Object.keys(F).forEach(function (q) { if (q.indexOf(pre) === 0 && F[q].length >= 4) n += new DataView(F[q].buffer, F[q].byteOffset, 4).getUint32(0, true); });
      if (n > nMax) { nMax = n; md = k; }
    });
    if (!md) return Promise.reject(new Error('Không tìm thấy model trong file DGN.'));
    var mo = md.replace(/\/Dgn~Mh$/, '');
    var modelNo = function (k) { return parseInt(k.replace(/^Dgn-Md\/#([0-9A-Fa-f]+)\/Dgn~Mh$/, '$1'), 16); };
    FONT_DGN = {};
    var D;
    return modelHeader(F[md]).then(function (h) {
      h = h || { uor: 0, gx: 0, gy: 0 };
      D = { uor: h.uor || 1000, gx: h.gx, gy: h.gy, lv: {}, lvS: {}, colors: null, bg: null, G: null, scId: {}, scName: {}, lsName: {}, nModel: mdList.length };
      return elements(F, 'Dgn^Nm');
    }).then(function (N) {
      for (var q0 = 0; q0 < N.length; q0++) {
        var e0 = N[q0]; if (e0[0] !== 34 || e0.length < 112) continue;
        var v0 = new DataView(e0.buffer, e0.byteOffset, e0.byteLength), parts = [];
        for (var q1 = q0 + 1; q1 < N.length; q1++) { if (!(N[q1][3] & 0x40)) break; parts.push(N[q1]); }
        var def = { parts: parts }, id0 = v0.getUint32(16, true) + v0.getUint32(20, true) * 4294967296;
        D.scId[id0] = def; var nm = linkName(e0); if (nm) D.scName[nm] = def;
      }
      N.forEach(function (e) {
        var v = new DataView(e.buffer, e.byteOffset, e.byteLength);
        if (e[0] === 95 && e.length > 100 && v.getUint32(12, true) === 1) {
          var id = v.getUint32(32, true), name = '';
          for (var k = 104; k + 12 < e.length; k++) {
            if (e[k] === 0x0b && e[k + 1] === 0x10 && e[k + 2] === 0xd2 && e[k + 3] === 0x56 && v.getUint32(k + 4, true) === 1) {
              var n = v.getUint32(k + 8, true);
              for (var c = 0; c < n && k + 12 + c < e.length && e[k + 12 + c]; c++) name += String.fromCharCode(e[k + 12 + c]);
              break;
            }
          }
          D.lv[id] = name || ('Level ' + id);
          D.lvS[id] = { s: v.getInt32(64, true), w: v.getUint32(68, true), c: v.getUint32(72, true) };
        } else if (e[0] === 95 && e.length > 48 && v.getUint32(12, true) === 2) {
          var nf = v.getUint16(44, true), tf = '';
          for (var k3 = 0; k3 + 1 < nf && 47 + k3 < e.length; k3 += 2) { var c3 = e[46 + k3] | (e[47 + k3] << 8); if (!c3) break; tf += String.fromCharCode(c3); }
          FONT_DGN[e[40]] = tf;
        } else if (e[0] === 95 && e.length > 100 && v.getUint32(12, true) === 7) {
          var lid = v.getInt32(92, true), tl = '';
          for (var k2 = 96; k2 + 1 < e.length && k2 < 400; k2 += 2) { var ch = e[k2] | (e[k2 + 1] << 8); if (!ch) break; tl += String.fromCharCode(ch); }
          D.lsName[lid] = tl;
        } else if (e[0] === 5 && e.length >= 37 + 768 && !D.colors) {
          var m = new Array(256);
          for (var q = 0; q < 256; q++) m[q] = '#' + hex2(e[37 + q * 3]) + hex2(e[38 + q * 3]) + hex2(e[39 + q * 3]);
          D.bg = '#' + hex2(e[34]) + hex2(e[35]) + hex2(e[36]); m[255] = D.bg; D.colors = m;
        }
      });
      return elements(F, mo + '/Dgn^G');
    }).then(function (G) {
      D.G = G;
      return elements(F, mo + '/Dgn^C');
    }).then(function (C) {
      C.forEach(function (e) {
        if (e[0] !== 66 || e.length < 900 || D.ktt) return;
        var s = ''; for (var k = 0; k < e.length; k++) s += e[k] >= 32 && e[k] < 127 ? String.fromCharCode(e[k]) : ' ';
        if (!/Transverse Mercator/.test(s)) return;
        var km = new DataView(e.buffer, e.byteOffset, e.byteLength).getFloat64(892, true);
        if (km > 102 && km < 111) D.ktt = Math.round(km * 1e6) / 1e6;
      });
      D.modelNo = modelNo(md); D.extra = [];
      var mix = F['Dgn^Ix/Dgn~Mix'];
      return (mix ? inflate(mix).catch(function () { return null; }) : Promise.resolve(null));
    }).then(function (u) {
      D.modelNames = {};
      if (u) for (var k = 24; k + 4 <= u.length; k++) {
        if (u[k] === 0x67 && u[k + 1] === 0xd2 && u[k + 2] === 0xc8 && u[k + 3] === 0x50) {
          var sz = u[k - 12] | (u[k - 11] << 8), id = u[k - 24] | (u[k - 23] << 8), nc = (sz - 32) / 2, t = '';
          for (var c = 0; c < nc && k + 5 + c * 2 < u.length; c++) t += String.fromCharCode(u[k + 4 + c * 2] | (u[k + 5 + c * 2] << 8));
          if (nc > 0 && nc < 200) D.modelNames[id] = t;
        }
      }
      return mdList.filter(function (k) { return k !== md; }).reduce(function (pr, k) {
        return pr.then(function () {
          return modelHeader(F[k]).then(function (h) {
            if (!h) return;
            var X2 = { no: modelNo(k), uor: h.uor || D.uor, gx: h.gx, gy: h.gy };
            return elements(F, k.replace(/\/Dgn~Mh$/, '/Dgn^G')).then(function (G2) {
              if (G2.length) { X2.G = G2; D.extra.push(X2); }
              return elements(F, k.replace(/\/Dgn~Mh$/, '/Dgn^C')).catch(function () { return []; });
            }).then(function (C2) { X2.C = C2 || []; });
          }).catch(function () { });
        });
      }, Promise.resolve());
    }).then(function () { F = null; return D; });
  }

  // thong tin nhanh truoc khi chuyen
  function info(D) {
    if (D.v7) return info7(D);
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, n3 = 0, n2 = 0;
    D.G.forEach(function (e) {
      var t = e[0];
      if ((t === 3 || t === 4 || t === 6) && e.length >= 136) {
        var v = new DataView(e.buffer, e.byteOffset, e.byteLength), o = t === 3 ? 104 : 112;
        var x = (v.getFloat64(o, true) - D.gx) / D.uor, y = (v.getFloat64(o + 8, true) - D.gy) / D.uor;
        if (isFinite(x) && isFinite(y)) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      }
      if (t === 3) { var aw = new DataView(e.buffer, e.byteOffset, e.byteLength).getUint32(8, true) * 2 + 4; if (aw === 156 || aw === 152) n3++; else if (aw === 140) n2++; }
    });
    D.is3D = n3 > n2;
    return { soDT: D.G.length, soLop: Object.keys(D.lv).length, khung: [x0, y0, x1, y1], phienBan: 'DGN V8' + (D.is3D ? ' 3D' : ''), heSoFile: 1, la3D: D.is3D, ktt: D.ktt || 0, soModel: 1 + (D.extra ? D.extra.length : 0) };
  }

  var STYLE = [0, 1, 2, 2, 4, 2, 6, 4];

  // neo chu theo can le MicroStation (0-5 trai, 6-8 giua, 9-14 phai; du 3: 0 tren, 1 giua, 2 duoi)
  function anchorText(add, ob, px, py, ga, j, L, H) {
    if (!(j >= 0 && j <= 14)) j = 2;
    var fx = j <= 5 ? 0 : j <= 8 ? 0.5 : 1, r = j % 3, fy = r === 0 ? 1 : r === 1 ? 0.5 : 0;
    var c = Math.cos(ga), s = Math.sin(ga), dx = fx * L, dy = fy * H;
    ob.al = fx === 0 ? 'l' : fx === 1 ? 'r' : 'c';
    ob.vb = r === 0 ? 't' : r === 1 ? 'm' : 'b';
    ob.m = [px + c * L / 2 - s * H / 2, py + s * L / 2 + c * H / 2];
    add(ob, [px + c * dx - s * dy, py + s * dx + c * dy]);
  }
  function setFontStyle(ob, lf) { if (!lf) return; if (lf.italic) ob.it = 1; if (lf.serif) ob.ff = 's'; else if (lf.narrow) ob.fn = 'n'; }

  function readTextV8(e, v, d3) {
    var nb = v.getUint16(110, true), o0 = d3 ? 202 : 170, ga, tx, ty;
    if (d3) {
      var qw = v.getFloat64(144, true), qx = v.getFloat64(152, true), qy = v.getFloat64(160, true), qz = v.getFloat64(168, true);
      ga = Math.atan2(2 * (qx * qy + qw * qz), 1 - 2 * (qy * qy + qz * qz)); tx = v.getFloat64(176, true); ty = v.getFloat64(184, true);
    } else { ga = v.getFloat64(144, true); tx = v.getFloat64(152, true); ty = v.getFloat64(160, true); }
    var r = e.subarray(o0, Math.min(e.length, o0 + nb)), s = '', k, lf = fontOf(v.getUint32(104, true));
    function conv8(x) { if (lf && !lf.guess) { if (lf.vni) return vniToUni(x); if (lf.tcvn) return tcvnToUni(x); return x; } return looksTcvn(x) ? tcvnToUni(x) : x; }
    if (r[0] === 0xff && r[1] === 0xfe) {
      if (r[2] === 1 && r[3] === 0) { for (k = 4; k < r.length && r[k]; k++) s += String.fromCharCode(r[k]); s = conv8(s); }
      else for (k = 2; k + 1 < r.length; k += 2) { var cc = r[k] | (r[k + 1] << 8); if (!cc) break; s += String.fromCharCode(cc); }
    } else { for (k = 0; k < r.length && r[k]; k++) s += String.fromCharCode(r[k]); s = conv8(s); }
    if (lf && lf.upper) s = s.toUpperCase();
    s = s.replace(/[\u0000-\u001f]/g, '').replace(/\s+$/, '');
    return { lf: lf, bd: !!(lf && lf.bold), s: s, hm: v.getFloat64(120, true), ga: ga, tx: tx, ty: ty, j: v.getUint16(108, true), L: v.getFloat64(128, true), H: v.getFloat64(136, true) };
  }

  // to mau (linkage 0x0041 kieu 8)
  function fillColor(e) {
    for (var i = 104; i + 12 <= e.length; i++) {
      if (e[i + 2] === 0x41 && e[i + 3] === 0 && (e[i + 1] & 0x10) && e[i] < 0x40) {
        var v = new DataView(e.buffer, e.byteOffset, e.byteLength);
        if (v.getUint32(i + 4, true) === 8) return v.getUint32(i + 8, true);
      }
    }
    return -1;
  }

  // ---------------------------------------------------------- OLE (bang Excel nhung) -> EMF
  function emfFromPres(p) {
    var dv = new DataView(p.buffer, p.byteOffset, p.byteLength), i, lim = Math.min(p.length - 48, 512);
    for (i = 0; i < lim; i++) {
      if (dv.getUint32(i, true) === 1 && dv.getUint32(i + 40, true) === 0x464D4520 && dv.getUint32(i + 48, true) <= p.length - i) return p.slice(i, i + dv.getUint32(i + 48, true));
      if (dv.getUint16(i, true) === 1 && dv.getUint16(i + 2, true) === 9 && dv.getUint16(i + 4, true) === 0x300) break;
    }
    if (i >= lim) return null;
    var w = i + 18, parts = [], tot = 0;
    while (w + 10 <= p.length) {
      var sz = dv.getUint32(w, true), fn = dv.getUint16(w + 4, true); if (!sz) break;
      if (fn === 0x0626 && dv.getUint16(w + 6, true) === 0x000F) {
        var n = dv.getUint16(w + 8, true), d0 = w + 10;
        if (d0 + 4 <= p.length && dv.getUint32(d0, true) === 0x43464D57) { var q = p.subarray(d0 + 34, Math.min(p.length, d0 + n)); parts.push(q); tot += q.length; }
      }
      w += sz * 2;
    }
    if (!tot) return null;
    var e = new Uint8Array(tot), o = 0; parts.forEach(function (q) { e.set(q, o); o += q.length; }); return e;
  }
  function emfFromCFB(b) {
    var f = null; try { f = readCFB(b); } catch (ex) { }
    if (!f) return null;
    var flat = f._flat || [];
    for (var i = 0; i < flat.length; i++) if (/OlePres/.test(flat[i][0]) && flat[i][1].length > 100) { var r = emfFromPres(flat[i][1]); if (r) return r; }
    return null;
  }
  function b64(u) { var s = '', i; for (i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }

  function inVN(x, y) { return x > 100000 && x < 1000000 && y > 500000 && y < 2700000; }

  // ---------------------------------------------------------- V8 -> doi tuong
  // loai doi tuong co hinh nhung chua ve duoc
  var CHUA_VE = { 11: 'CURVE', 13: 'CONIC', 18: '3DSURF', 19: '3DSOLID', 23: '3DSURF', 27: 'BSPLINE', 24: '3DSURF', 36: 'MLINE', 87: 'IMAGE', 90: 'IMAGE', 94: 'IMAGE' };
  function convertV8(D, o) {
    var bo = o._bo || (o._bo = {});
    var out = [], lvNames = o._lt, lvIdx = o._lc, x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, nOut = 0, he = o.heSo || 1;
    var COL = (D.colors || DEF_COLORS).slice(), is3D = !!o.la3D;
    if (D.bg && lum(D.bg) > 0.6) COL = COL.map(function (m) { return lum(m) > 0.92 ? '#000000' : m; });
    var WHITE = COL[0] || '#FFFFFF', P = is3D ? 24 : 16, uor = D.uor, gx = D.gx, gy = D.gy;
    function lvl(id) { var t = D.lv[id] || ('Level ' + id), i = lvIdx[t]; if (i === undefined) { i = lvIdx[t] = lvNames.length; lvNames.push(t); } return i; }
    function add(ob, xs) {
      if (ob._an) return;
      for (var i = 0; i < xs.length; i++) if (!isFinite(xs[i])) return;
      for (i = 0; i < xs.length; i += 2) { var x = xs[i], y = xs[i + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (!inVN(xs[0], xs[1])) nOut++;
      ob.p = xs; out.push(ob);
    }
    function X(v) { return (v - gx) / uor * he; }
    function Y(v) { return (v - gy) / uor * he; }
    function solidName(st) { var tn = D.lsName[st]; return !!tn && /^(contin|bylayer|byblock|solid)/i.test(tn.trim()); }
    function styleOf(st) { return st >= 0 && st <= 7 ? STYLE[st] : (st < -1 && st > -1000000 && !solidName(st) ? 2 : 0); }

    // diem cua thanh phan bien (cho mau gach)
    function partPts(c) {
      var u = new DataView(c.buffer, c.byteOffset, c.byteLength), t = c[0], a = [], k;
      if (t === 3) a.push(X(u.getFloat64(104, true)), Y(u.getFloat64(112, true)), X(u.getFloat64(104 + P, true)), Y(u.getFloat64(112 + P, true)));
      else if (t === 4 || t === 6) { var n = u.getUint32(104, true); for (k = 0; k < n && 112 + k * P + 16 <= c.length; k++) a.push(X(u.getFloat64(112 + k * P, true)), Y(u.getFloat64(120 + k * P, true))); }
      else if (t === 16 || t === 15) {
        var a0 = 0, sw = 2 * Math.PI, p1, p2, cx, cy, ax, ay;
        if (!is3D) {
          if (t === 15) { p1 = u.getFloat64(104, true); p2 = u.getFloat64(112, true); var r0 = u.getFloat64(120, true); cx = u.getFloat64(128, true); cy = u.getFloat64(136, true); ax = [Math.cos(r0), Math.sin(r0)]; ay = [-Math.sin(r0), Math.cos(r0)]; }
          else { a0 = u.getFloat64(104, true); sw = u.getFloat64(112, true); p1 = u.getFloat64(120, true); p2 = u.getFloat64(128, true); var r1 = u.getFloat64(136, true); cx = u.getFloat64(144, true); cy = u.getFloat64(152, true); ax = [Math.cos(r1), Math.sin(r1)]; ay = [-Math.sin(r1), Math.cos(r1)]; }
        } else {
          var qo, oo;
          if (t === 15) { p1 = u.getFloat64(104, true); p2 = u.getFloat64(112, true); qo = 120; oo = 152; } else { a0 = u.getFloat64(104, true); sw = u.getFloat64(112, true); p1 = u.getFloat64(120, true); p2 = u.getFloat64(128, true); qo = 136; oo = 168; }
          var qw = u.getFloat64(qo, true), qx = u.getFloat64(qo + 8, true), qy = u.getFloat64(qo + 16, true), qz = u.getFloat64(qo + 24, true);
          ax = [1 - 2 * (qy * qy + qz * qz), 2 * (qx * qy + qw * qz)]; ay = [2 * (qx * qy - qw * qz), 1 - 2 * (qx * qx + qz * qz)];
          cx = u.getFloat64(oo, true); cy = u.getFloat64(oo + 8, true);
        }
        if (!isFinite(p1) || !isFinite(p2) || Math.abs(sw) > 7) return a;
        var N = Math.max(6, Math.min(72, Math.ceil(Math.abs(sw) / (2 * Math.PI) * 48)));
        for (k = 0; k <= N; k++) { var g = a0 + sw * k / N, ex = p1 * Math.cos(g), ey = p2 * Math.sin(g); a.push(X(cx + ax[0] * ex + ay[0] * ey), Y(cy + ax[1] * ex + ay[1] * ey)); }
      }
      return a;
    }
    // linkage mau gach 0x7D28
    function readPattern(e, v) {
      var q;
      for (q = 104; q + 8 <= e.length; q++) if (e[q + 2] === 0x28 && e[q + 3] === 0x7d && (e[q + 1] & 0x10)) break;
      if (q + 8 > e.length) return null;
      var L = ((e[q] | ((e[q + 1] & 0x0f) << 8)) + 1) * 2, end = Math.min(e.length, q + L), md = v.getUint16(q + 4, true), o = q + 8, res = { fam: [] };
      function D8() { var x = v.getFloat64(o, true); o += 8; return x; }
      var s1 = 0, a1 = 0, s2 = 0, a2 = 0;
      if (md & 1) s1 = D8(); if (md & 2) a1 = D8(); if (md & 4) s2 = D8(); if (md & 8) a2 = D8(); if (md & 0x10) D8();
      if (md & 0x20) o += 8; if (md & 0x40) o += 8; if (md & 0x80) o += 4; if (md & 0x100) o += 4; if (md & 0x200) o += 4;
      if (md & 0x400) return null;
      var qn = null; if (md & 0x800) qn = [D8(), D8(), D8(), D8()];
      var org = [0, 0]; if (md & 0x1000) { org = [-D8(), -D8()]; o += 8; }
      res.org = org;
      if (md & 0x4000) {
        if (o + 4 > end) return null;
        var nh = v.getUint16(o + 2, true); o += 4;
        for (var h = 0; h < nh && h < 40; h++) {
          if (o + 42 > end) return null;
          var a = v.getFloat64(o, true), ox = v.getFloat64(o + 24, true), oy = v.getFloat64(o + 32, true), nd = v.getUint16(o + 40, true), ds = []; o += 42;
          for (var z = 0; z < nd && z < 32; z++) { if (o + 8 > end) return null; ds.push(v.getFloat64(o, true)); o += 8; }
          res.fam.push({ a: a, ox: ox, oy: oy, n: ds });
        }
      } else {
        var gq = 0; if (qn) gq = Math.atan2(2 * (qn[0] * qn[3] + qn[1] * qn[2]), 1 - 2 * (qn[2] * qn[2] + qn[3] * qn[3]));
        if (s1 > 0) res.fam.push({ a: a1 + gq, ox: -Math.sin(a1 + gq) * s1, oy: Math.cos(a1 + gq) * s1, n: [] });
        if (s2 > 0) res.fam.push({ a: a2 + gq, ox: -Math.sin(a2 + gq) * s2, oy: Math.cos(a2 + gq) * s2, n: [] });
      }
      return res.fam.length ? res : null;
    }
    function addHatch(M, rings, ob) {
      var f = he / uor, ax = Infinity, ay = Infinity;
      rings.forEach(function (r) { for (var i = 0; i < r.length; i += 2) { if (r[i] < ax) ax = r[i]; if (r[i + 1] < ay) ay = r[i + 1]; } });
      if (!isFinite(ax)) return;
      var bx = M.org[0] || M.org[1] ? X(M.org[0]) : ax, by = M.org[0] || M.org[1] ? Y(M.org[1]) : ay;
      if (!isFinite(bx) || Math.abs(bx - ax) > 1e5) { bx = ax; by = ay; }
      var ho = M.fam.map(function (H) { return { a: +H.a.toFixed(6), ox: +(H.ox * f).toFixed(5), oy: +(H.oy * f).toFixed(5), n: H.n.map(function (x) { return +(x * f).toFixed(5); }) }; })
        .filter(function (H) { return Math.abs(H.ox) + Math.abs(H.oy) > 1e-5; });
      if (!ho.length) return;
      var p = [bx, by], r = [];
      rings.forEach(function (q) { r.push(p.length); for (var i = 0; i < q.length; i++) p.push(q[i]); });
      add({ l: ob.l, k: 'h', c: ob.c, w: 0, r: r, ho: ho, _s: 1 }, p);
    }
    function addFill(e, ob, xs) {
      var mt = fillColor(e);
      if (mt >= 0) add({ l: ob.l, k: 'v', c: mt < 255 ? (COL[mt] || ob.c) : (D.bg || '#000000'), w: 0, f: mt === 255 ? 3 : 1 }, xs.slice());
    }
    // thanh phan shared cell: toa do cuc bo -> O + M * p
    function drawCell(df, M, O, base) {
      function W(x, y) { return [X(O[0] + M[0] * x + M[1] * y), Y(O[1] + M[2] * x + M[3] * y)]; }
      var grp = {}, grpList = [];
      function addMerged(o2, a) {
        if (o2.k !== 'l' && o2.k !== 'v') { add(o2, a); return; }
        var key = o2.c + '|' + o2.w + '|' + (o2.ls || 0), g = grp[key];
        if (!g) { g = grp[key] = { o: { l: o2.l, k: 'l', c: o2.c, w: o2.w, r: [0] }, p: [] }; if (o2.ls) g.o.ls = o2.ls; grpList.push(g); }
        for (var q = 0; q + 3 < a.length; q += 2) g.p.push(a[q], a[q + 1], a[q + 2], a[q + 3]);
        if (o2.k === 'v' && a.length >= 6) g.p.push(a[a.length - 2], a[a.length - 1], a[0], a[1]);
      }
      if (df.d3 === undefined) {
        df.d3 = is3D;
        for (var q9 = 0; q9 < df.parts.length; q9++) {
          var c9 = df.parts[q9], t9 = c9[0]; if (c9.length < 112) continue;
          var u9 = new DataView(c9.buffer, c9.byteOffset, c9.byteLength), dl = u9.getUint32(8, true) * 2 + 4;
          if (t9 === 3) { df.d3 = dl - 108 >= 48; break; }
          if (t9 === 4 || t9 === 6) { var n9 = u9.getUint32(104, true); if (n9 >= 2) { df.d3 = (dl - 116) / n9 >= 20; break; } }
          if (t9 === 15) { df.d3 = dl >= 170; break; }
          if (t9 === 16) { df.d3 = dl >= 186; break; }
        }
      }
      var d3 = df.d3, PP = d3 ? 24 : 16;
      df.parts.forEach(function (c) {
        if (c.length < 104) return;
        var u = new DataView(c.buffer, c.byteOffset, c.byteLength), tt = c[0], cc = u.getUint32(52, true), sst = u.getInt32(44, true), ww = u.getUint32(48, true);
        var clv = u.getUint32(12, true), L2 = D.lv[clv] && D.lv[clv] !== 'Default' ? D.lvS[clv] : null, byLv = 0;
        if (L2) { if (cc === 0xffffffff) { cc = L2.c; byLv = 1; } if (ww === 0xffffffff) ww = L2.w; if (sst === 0x7fffffff) sst = L2.s; }
        var o2 = { l: L2 ? lvl(clv) : base.l, c: cc < 256 ? (COL[cc] || WHITE) : base.c, w: ww <= 31 ? ww : base.w };
        var l2 = sst >= 0 && sst <= 7 ? STYLE[sst] : (sst < -1 && sst > -1000000 ? (solidName(sst) ? 0 : 2) : base.ls || 0);
        if (l2) o2.ls = l2;
        var hidden = cc === 255 && !byLv, a = [], k2, n2, q;
        try {
          if (tt === 3) {
            q = W(u.getFloat64(104, true), u.getFloat64(112, true)); a.push(q[0], q[1]);
            q = W(u.getFloat64(104 + PP, true), u.getFloat64(112 + PP, true)); a.push(q[0], q[1]); o2.k = 'l';
          } else if (tt === 4 || tt === 6) {
            n2 = u.getUint32(104, true); if (n2 < 2 || 112 + n2 * PP > c.length) return;
            for (k2 = 0; k2 < n2; k2++) { q = W(u.getFloat64(112 + k2 * PP, true), u.getFloat64(120 + k2 * PP, true)); a.push(q[0], q[1]); }
            o2.k = tt === 6 && n2 >= 3 ? 'v' : 'l';
          } else if ((tt === 15 || tt === 16) && !d3) {
            var b0 = 0, bw = 2 * Math.PI, r1, r2, rt, cx2, cy2;
            if (tt === 15) { r1 = u.getFloat64(104, true); r2 = u.getFloat64(112, true); rt = u.getFloat64(120, true); cx2 = u.getFloat64(128, true); cy2 = u.getFloat64(136, true); }
            else { b0 = u.getFloat64(104, true); bw = u.getFloat64(112, true); r1 = u.getFloat64(120, true); r2 = u.getFloat64(128, true); rt = u.getFloat64(136, true); cx2 = u.getFloat64(144, true); cy2 = u.getFloat64(152, true); }
            if (!isFinite(r1) || !isFinite(r2) || Math.abs(bw) > 7) return;
            var N2 = Math.max(8, Math.min(72, Math.ceil(Math.abs(bw) / (2 * Math.PI) * 48))), c2 = Math.cos(rt), s2 = Math.sin(rt);
            for (k2 = 0; k2 <= N2; k2++) { var g2 = b0 + bw * k2 / N2, e1 = r1 * Math.cos(g2), e2 = r2 * Math.sin(g2); q = W(cx2 + e1 * c2 - e2 * s2, cy2 + e1 * s2 + e2 * c2); a.push(q[0], q[1]); }
            o2.k = tt === 15 ? 'v' : 'l';
          } else if (tt === 15 || tt === 16) {
            var a0 = 0, sw = 2 * Math.PI, p1, p2, qo, oo;
            if (tt === 15) { p1 = u.getFloat64(104, true); p2 = u.getFloat64(112, true); qo = 120; oo = 152; } else { a0 = u.getFloat64(104, true); sw = u.getFloat64(112, true); p1 = u.getFloat64(120, true); p2 = u.getFloat64(128, true); qo = 136; oo = 168; }
            var qw = u.getFloat64(qo, true), qx = u.getFloat64(qo + 8, true), qy = u.getFloat64(qo + 16, true), qz = u.getFloat64(qo + 24, true);
            var ax = [1 - 2 * (qy * qy + qz * qz), 2 * (qx * qy + qw * qz)], ay = [2 * (qx * qy - qw * qz), 1 - 2 * (qx * qx + qz * qz)];
            var ox2 = u.getFloat64(oo, true), oy2 = u.getFloat64(oo + 8, true);
            if (!isFinite(p1) || !isFinite(p2) || Math.abs(sw) > 7) return;
            var NN = Math.max(8, Math.min(72, Math.ceil(Math.abs(sw) / (2 * Math.PI) * 48)));
            for (k2 = 0; k2 <= NN; k2++) { var g = a0 + sw * k2 / NN, ex = p1 * Math.cos(g), ey = p2 * Math.sin(g); q = W(ox2 + ex * ax[0] + ey * ay[0], oy2 + ex * ax[1] + ey * ay[1]); a.push(q[0], q[1]); }
            o2.k = tt === 15 ? 'v' : 'l';
          } else if (tt === 17) {
            var T1 = readTextV8(c, u, d3); if (!T1.s.trim()) return;
            var sk = Math.sqrt(Math.abs(M[0] * M[3] - M[1] * M[2])) || 1, gM = Math.atan2(M[2], M[0]), hh = T1.hm * 0.006 / uor * he * sk;
            if (!(hh > 0) || hh > 1000) return;
            o2.k = 't'; o2.w = 0; o2.t = T1.s; o2.h = +hh.toFixed(3); delete o2.ls; if (T1.bd) o2.bd = 1; setFontStyle(o2, T1.lf);
            var aa = (T1.ga + gM) * 180 / Math.PI; aa = ((aa % 360) + 360) % 360; if (aa > 0.01 && aa < 359.99) o2.a = +aa.toFixed(2);
            var P0 = W(T1.tx, T1.ty);
            anchorText(add, o2, P0[0], P0[1], T1.ga + gM, T1.j, T1.L / uor * he * sk || T1.s.length * hh * 0.6, T1.H / uor * he * sk || hh);
            return;
          } else return;
          if (tt === 6 || tt === 15) {
            var mt2 = fillColor(c);
            if (mt2 >= 0 && a.length >= 6) add({ l: o2.l, k: 'v', c: mt2 < 255 ? (COL[mt2] || o2.c) : (D.bg || '#000000'), w: 0, f: mt2 === 255 ? 3 : 1 }, a.slice());
          }
          if (!hidden) addMerged(o2, a);
        } catch (ex) { }
      });
      grpList.forEach(function (g) { if (g.p.length >= 4) add(g.o, g.p); });
    }

    for (var i = 0; i < D.G.length; i++) {
      var e = D.G[i], t = e[0];
      if (e.length < 104) continue;
      var v = new DataView(e.buffer, e.byteOffset, e.byteLength);
      var lv = v.getUint32(12, true), st = v.getInt32(44, true), wt = v.getUint32(48, true), co = v.getUint32(52, true);
      var LS = D.lvS[lv];
      if (LS) { if (co === 0xffffffff) co = LS.c; if (wt === 0xffffffff) wt = LS.w; if (st === 0x7fffffff) st = LS.s; }
      var ob = { l: lvl(lv), c: co < 256 ? (COL[co] || WHITE) : WHITE, w: wt <= 31 ? wt : 0 };
      if (co === 255) ob._an = 1;
      var ls = styleOf(st); if (ls) ob.ls = ls;
      try {
        var xs, k, n;
        if (t === 3) {
          xs = [X(v.getFloat64(104, true)), Y(v.getFloat64(112, true)), X(v.getFloat64(104 + P, true)), Y(v.getFloat64(112 + P, true))];
          ob.k = 'l'; add(ob, xs);
        } else if (t === 4 || t === 6) {
          n = v.getUint32(104, true); if (n < 2 || 112 + n * P > e.length) continue;
          xs = new Array(n * 2);
          for (k = 0; k < n; k++) { xs[2 * k] = X(v.getFloat64(112 + k * P, true)); xs[2 * k + 1] = Y(v.getFloat64(120 + k * P, true)); }
          ob.k = t === 6 && n >= 3 ? 'v' : 'l';
          if (ob.k === 'v') addFill(e, ob, xs);
          add(ob, xs);
        } else if ((t === 15 || t === 16) && !is3D) {
          var a0 = 0, sw = 2 * Math.PI, p1, p2, rot, ox, oy;
          if (t === 15) { p1 = v.getFloat64(104, true); p2 = v.getFloat64(112, true); rot = v.getFloat64(120, true); ox = v.getFloat64(128, true); oy = v.getFloat64(136, true); }
          else { a0 = v.getFloat64(104, true); sw = v.getFloat64(112, true); p1 = v.getFloat64(120, true); p2 = v.getFloat64(128, true); rot = v.getFloat64(136, true); ox = v.getFloat64(144, true); oy = v.getFloat64(152, true); }
          if (!isFinite(p1) || !isFinite(p2) || Math.abs(sw) > 7) continue;
          var N = Math.max(8, Math.min(96, Math.ceil(Math.abs(sw) / (2 * Math.PI) * 72))), cr = Math.cos(rot), sr = Math.sin(rot), cx = X(ox), cy = Y(oy), f = he / uor;
          xs = new Array((N + 1) * 2);
          for (k = 0; k <= N; k++) { var g = a0 + sw * k / N, ex = p1 * Math.cos(g), ey = p2 * Math.sin(g); xs[2 * k] = cx + (ex * cr - ey * sr) * f; xs[2 * k + 1] = cy + (ex * sr + ey * cr) * f; }
          ob.k = t === 15 ? 'v' : 'l';
          if (t === 15) { addFill(e, ob, xs); ob._e = 1; }
          add(ob, xs);
        } else if (t === 14 && !is3D) {
          var mt0 = fillColor(e);
          if (mt0 >= 0) {
            var vg = [];
            for (var j = i + 1; j < D.G.length && (D.G[j][3] & 0x40); j++) {
              var c2 = D.G[j], u2 = new DataView(c2.buffer, c2.byteOffset, c2.byteLength);
              if (c2[0] === 3) vg.push(X(u2.getFloat64(104, true)), Y(u2.getFloat64(112, true)), X(u2.getFloat64(120, true)), Y(u2.getFloat64(128, true)));
              else if (c2[0] === 4) { var n4 = u2.getUint32(104, true); for (k = 0; k < n4 && 112 + k * 16 + 16 <= c2.length; k++) vg.push(X(u2.getFloat64(112 + k * 16, true)), Y(u2.getFloat64(120 + k * 16, true))); }
              else if (c2[0] === 16) {
                var b0 = u2.getFloat64(104, true), bw = u2.getFloat64(112, true), q1 = u2.getFloat64(120, true), q2 = u2.getFloat64(128, true), qr = u2.getFloat64(136, true), qx = X(u2.getFloat64(144, true)), qy = Y(u2.getFloat64(152, true)), ff = he / uor;
                for (k = 0; k <= 24; k++) { var gg = b0 + bw * k / 24, ex2 = q1 * Math.cos(gg), ey2 = q2 * Math.sin(gg); vg.push(qx + (ex2 * Math.cos(qr) - ey2 * Math.sin(qr)) * ff, qy + (ex2 * Math.sin(qr) + ey2 * Math.cos(qr)) * ff); }
              }
            }
            if (vg.length >= 6) add({ l: ob.l, k: 'v', c: mt0 < 255 ? (COL[mt0] || ob.c) : (D.bg || '#000000'), w: 0, f: mt0 === 255 ? 3 : 1 }, vg);
          }
        } else if ((t === 15 || t === 16) && is3D) {
          drawCell({ parts: [e], d3: true }, [1, 0, 0, 1], [0, 0], ob);
        } else if (t === 2 || t === 12 || t === 7) {
          var M2 = readPattern(e, v);
          if (M2) {
            var rings = [], cur = null;
            for (var j5 = i + 1; j5 < D.G.length && (D.G[j5][3] & 0x40) && rings.length < 200; j5++) {
              var c5 = D.G[j5], t5 = c5[0];
              if (t5 === 14 || t5 === 12) { cur = []; rings.push(cur); }
              else if (t5 === 6 || t5 === 15) { var w5 = partPts(c5); if (w5.length >= 6) rings.push(w5.concat([w5[0], w5[1]])); cur = null; }
              else if ((t5 === 3 || t5 === 4 || t5 === 16) && cur) { var w6 = partPts(c5); for (var z5 = 0; z5 < w6.length; z5++) cur.push(w6[z5]); }
            }
            rings = rings.filter(function (r) { return r.length >= 6; }).map(function (r) { return (r[0] !== r[r.length - 2] || r[1] !== r[r.length - 1]) ? r.concat([r[0], r[1]]) : r; });
            if (rings.length) addHatch(M2, rings, ob);
          }
        } else if (t === 38 && e.length > 0x40 && e[0x28] === 0x20 && e[0x29] === 0x65 && e[0x2a] === 0x6c && e[0x2b] === 0x4f) {
          var tot = v.getUint32(0x34, true), bu = new Uint8Array(tot), dd = Math.min(tot, e.length - 0x3c);
          bu.set(e.subarray(0x3c, 0x3c + dd));
          for (var j2 = i + 1; dd < tot && j2 < D.G.length && D.G[j2][0] === 38; j2++) {
            var c3 = D.G[j2], v3 = new DataView(c3.buffer, c3.byteOffset, c3.byteLength), n3 = Math.min(v3.getUint32(0x20, true), c3.length - 0x2c, tot - dd);
            if (c3[0x28] === 0x20 && c3[0x29] === 0x65) break;
            bu.set(c3.subarray(0x2c, 0x2c + n3), dd); dd += n3;
          }
          var em = emfFromCFB(bu), fr = null;
          for (var j3 = i - 1; j3 >= Math.max(0, i - 3) && !fr; j3--) { var c4 = D.G[j3]; if (c4[0] === 6 && (c4[3] & 0x40)) fr = c4; }
          if (em && fr) {
            var v4 = new DataView(fr.buffer, fr.byteOffset, fr.byteLength), n4b = v4.getUint32(104, true), qxs = [], qys = [];
            for (k = 0; k < n4b && 112 + k * P + 16 <= fr.length; k++) { qxs.push(X(v4.getFloat64(112 + k * P, true))); qys.push(Y(v4.getFloat64(120 + k * P, true))); }
            if (qxs.length >= 4) {
              var ax0 = Math.min.apply(null, qxs), ax1 = Math.max.apply(null, qxs), ay0 = Math.min.apply(null, qys), ay1 = Math.max.apply(null, qys);
              add({ l: ob.l, k: 'a', c: '#FFFFFF', w: 0, em: b64(em) }, [ax0, ay1, ax1, ay1, ax1, ay0, ax0, ay0]);
            }
          }
        } else if (t === 35 && e.length >= 248) {
          var M = [v.getFloat64(160, true), v.getFloat64(168, true), v.getFloat64(184, true), v.getFloat64(192, true)], O = [v.getFloat64(232, true), v.getFloat64(240, true)];
          var df = null;
          for (k = 248; k + 8 <= e.length && !df; k++) if (e[k] === 0xd0 && e[k + 1] === 0x56) {
            for (var qq = k + 2; qq + 8 <= Math.min(e.length, k + 40); qq++) { var id2 = v.getUint32(qq, true) + v.getUint32(qq + 4, true) * 4294967296; if (id2 && D.scId[id2]) { df = D.scId[id2]; break; } }
          }
          if (!df) { var tn2 = linkName(e); if (tn2) df = D.scName[tn2]; }
          if (df) drawCell(df, M, O, ob); else bo.BLOCK_THIEU = (bo.BLOCK_THIEU || 0) + 1;
        } else if (t === 37 && e.length >= 324) {
          if (!(v.getUint16(210, true) & 1)) continue;
          var tl = v.getUint32(312, true), ts = '';
          if (!(tl > 1 && 320 + tl <= e.length)) continue;
          for (k = 0; k < tl - 1 && e[320 + k]; k++) ts += String.fromCharCode(e[320 + k]);
          var tlf = fontOf(v.getUint32(292, true));
          if (tlf && !tlf.guess ? tlf.tcvn : looksTcvn(ts)) ts = tcvnToUni(ts); else if (tlf && tlf.vni) ts = vniToUni(ts);
          if (tlf && tlf.upper) ts = ts.toUpperCase();
          ts = ts.replace(/[\u0000-\u001f]/g, '').trim(); if (!ts) continue;
          var th = v.getFloat64(248, true) * 0.006 / uor * he, tw = v.getFloat64(240, true) * 0.006 / uor * he;
          if (!(th > 0) || th > 1000) continue;
          var tga = v.getFloat64(216, true); if (!isFinite(tga) || Math.abs(tga) > 7) tga = 0;
          var tj = v.getUint32(300, true) & 0xff; if (tj > 14) tj = 2;
          var tLL = ts.length * (tw > 0 && tw < 1000 ? tw : th * 0.7) * 0.72, tfx = tj <= 5 ? 0 : tj <= 8 ? 0.5 : 1, tr = tj % 3, tfy = tr === 0 ? 1 : 0;
          var tax = X(v.getFloat64(160, true) + v.getFloat64(184, true)), tay = Y(v.getFloat64(168, true) + v.getFloat64(192, true)), tc = Math.cos(tga), tsn = Math.sin(tga);
          ob.k = 't'; ob.w = 0; ob.t = ts; ob.h = +th.toFixed(3); if (tlf && tlf.bold) ob.bd = 1; setFontStyle(ob, tlf); delete ob.ls;
          var taa = tga * 180 / Math.PI; taa = ((taa % 360) + 360) % 360; if (taa > 0.01 && taa < 359.99) ob.a = +taa.toFixed(2);
          ob.L = +tLL.toFixed(3);
          if (!tj) anchorText(add, ob, tax - (tc * tLL / 2 - tsn * th / 2), tay - (tsn * tLL / 2 + tc * th / 2), tga, 7, tLL, th);
          else anchorText(add, ob, tax - (tc * tfx * tLL - tsn * tfy * th), tay - (tsn * tfx * tLL + tc * tfy * th), tga, tr === 1 ? tj + 1 : tj, tLL, th);
        } else if (t === 33 && e.length >= 400) {
          dimension(e, v, ob);
        } else if (t === 17) {
          var T0 = readTextV8(e, v, is3D);
          if (!T0.s.trim() || T0.s === 'Pattern Control Element') continue;
          var h = T0.hm * 0.006 / uor * he; if (!(h > 0) || h > 1000) continue;
          ob.k = 't'; ob.w = 0; ob.t = T0.s; ob.h = +h.toFixed(3); delete ob.ls; if (T0.bd) ob.bd = 1; setFontStyle(ob, T0.lf);
          var aD = T0.ga * 180 / Math.PI; aD = ((aD % 360) + 360) % 360; if (aD > 0.01 && aD < 359.99) ob.a = +aD.toFixed(2);
          var LL = T0.L / uor * he, HH = T0.H / uor * he;
          if (LL > 0 && LL < 1e5) ob.L = +LL.toFixed(3);
          anchorText(add, ob, X(T0.tx), Y(T0.ty), T0.ga, T0.j, LL > 0 && LL < 1e5 ? LL : T0.s.length * h * 0.6, HH > 0 && HH < 1e4 ? HH : h);
        } else if (CHUA_VE[t]) bo[CHUA_VE[t]] = (bo[CHUA_VE[t]] || 0) + 1;
      } catch (ex) { }
      if (i % 5000 === 4999) bao('tien', { n: i + 1, N: D.G.length });
    }

    function dimension(e, v, ob) {
      var pa = [v.getFloat64(304, true), v.getFloat64(312, true)], pb = [v.getFloat64(352, true), v.getFloat64(360, true)], hd = v.getFloat64(328, true), hc = v.getFloat64(192, true) / uor * he;
      var okP = function (q) { return Math.abs(q[0]) > 1e3 && Math.abs(q[0]) < 1e12 && Math.abs(q[1]) > 1e3 && Math.abs(q[1]) < 1e12; };
      var p3 = [v.getFloat64(400, true), v.getFloat64(408, true)];
      var L = function (pts) { add(Object.assign({}, ob, { k: 'l' }), pts); };
      if (okP(pa) && okP(pb) && okP(p3) && e[104] === 0x27) {
        var L1 = [X(pa[0]), Y(pa[1]), X(pb[0]), Y(pb[1]), X(p3[0]), Y(p3[1])]; L(L1);
        var dx0 = L1[2] - L1[0], dy0 = L1[3] - L1[1], d0 = Math.hypot(dx0, dy0), am = Math.max(0.3, (v.getFloat64(192, true) / uor * he) || 0.5);
        if (d0 > 0) {
          var ux0 = dx0 / d0, uy0 = dy0 / d0;
          add(Object.assign({}, ob, { k: 'v', f: 1, w: 0 }), [L1[0], L1[1], L1[0] + (ux0 * 2 - uy0 * 0.6) * am / 2, L1[1] + (uy0 * 2 + ux0 * 0.6) * am / 2, L1[0] + (ux0 * 2 + uy0 * 0.6) * am / 2, L1[1] + (uy0 * 2 - ux0 * 0.6) * am / 2]);
        }
        return;
      }
      if (okP(pa) && okP(pb) && okP(p3)) { L([X(pa[0]), Y(pa[1]), X(pb[0]), Y(pb[1]), X(p3[0]), Y(p3[1])]); return; }
      if (!okP(pa) || !okP(pb) || okP(p3) || !isFinite(hd)) return;
      if (hd === 0 && e[133] === 53 && e[136] === 1 && e.length < 600) {
        var M1 = [X(pa[0]), Y(pa[1]), X(pb[0]), Y(pb[1])]; L(M1);
        var mdx = M1[2] - M1[0], mdy = M1[3] - M1[1], md = Math.hypot(mdx, mdy), ml = v.getFloat64(208, true) / uor * he;
        if (!(ml > 0 && ml < 50)) ml = 0.5; ml = Math.min(ml * 0.8, md / 3);
        if ((e[168] & 7) && md > 0) { var mu = mdx / md, mv = mdy / md, mw = ml * 0.35; L([M1[0] + mu * ml - mv * mw, M1[1] + mv * ml + mu * mw, M1[0], M1[1], M1[0] + mu * ml + mv * mw, M1[1] + mv * ml - mu * mw]); }
        return;
      }
      var ax1 = X(pa[0]), ay1 = Y(pa[1]), bx1 = X(pb[0]), by1 = Y(pb[1]), dx = bx1 - ax1, dy = by1 - ay1, dl = Math.hypot(dx, dy);
      if (!(dl > 0)) return;
      var nx = -dy / dl, ny = dx / dl, hm2 = hd / uor * he, a1 = [ax1 + nx * hm2, ay1 + ny * hm2], b1 = [bx1 + nx * hm2, by1 + ny * hm2];
      if (!(hc > 0 && hc < 100)) hc = dl / 8;
      var ext = hm2 >= 0 ? 1 : -1, tk = hc * 0.4;
      L([ax1, ay1, a1[0] + nx * ext * tk, a1[1] + ny * ext * tk]);
      L([bx1, by1, b1[0] + nx * ext * tk, b1[1] + ny * ext * tk]);
      L([a1[0], a1[1], b1[0], b1[1]]);
      var ux = dx / dl, uy = dy / dl, sl = tk;
      [a1, b1].forEach(function (q) { L([q[0] - (ux + nx) * sl * 0.7, q[1] - (uy + ny) * sl * 0.7, q[0] + (ux + nx) * sl * 0.7, q[1] + (uy + ny) * sl * 0.7]); });
      var gt = Math.atan2(dy, dx); if (gt > Math.PI / 2 + 1e-6 || gt <= -Math.PI / 2 + 1e-6) gt += Math.PI;
      var gn = [-Math.sin(gt), Math.cos(gt)], mx = (a1[0] + b1[0]) / 2 + gn[0] * hc * 0.3, my = (a1[1] + b1[1]) / 2 + gn[1] * hc * 0.3;
      var ot = Object.assign({}, ob, { k: 't', w: 0, t: (dl / he).toFixed(2), h: +hc.toFixed(3) }); delete ot.ls;
      var ag = gt * 180 / Math.PI; ag = ((ag % 360) + 360) % 360; if (ag > 0.01 && ag < 359.99) ot.a = +ag.toFixed(2);
      ot.al = 'c'; ot.vb = 'b'; ot.m = [mx, my]; add(ot, [mx, my]);
    }

    return { ds: out, nNgoai: nOut, khung: [x0, y0, x1, y1], nen: D.bg || '#000000', gocF: [+X(0).toFixed(3), +Y(0).toFixed(3)] };
  }

  // ---------------------------------------------------------- DGN V7 (so nguyen PDP, so thuc VAX D)
  function i32(b, o) { return (b[o + 2] | (b[o + 3] << 8) | (b[o] << 16) | (b[o + 1] << 24)) | 0; }
  var VAXB = new DataView(new ArrayBuffer(8));
  function vaxD(b, o) {
    var hi = (b[o + 2] | (b[o + 3] << 8) | (b[o] << 16) | (b[o + 1] << 24)) >>> 0, lo = (b[o + 6] | (b[o + 7] << 8) | (b[o + 4] << 16) | (b[o + 5] << 24)) >>> 0;
    var sign = hi & 0x80000000, ex = (hi >>> 23) & 0xff;
    if (ex) ex = ex - 129 + 1023;
    var rb = lo & 7; lo = lo >>> 3; lo = ((lo & 0x1fffffff) | (hi << 29)) >>> 0; if (rb) lo = (lo | 1) >>> 0;
    hi = (hi >>> 3) & 0x000fffff; hi = (hi | (ex << 20) | sign) >>> 0;
    VAXB.setUint32(0, lo, true); VAXB.setUint32(4, hi, true);
    return VAXB.getFloat64(0, true);
  }
  function readDgn7(b) {
    var G = [], i = 0;
    while (i + 4 <= b.length) {
      if (b[i] === 0xff && b[i + 1] === 0xff) break;
      var L = ((b[i + 2] | (b[i + 3] << 8)) + 2) * 2;
      if (L < 4 || i + L > b.length) break;
      G.push(b.subarray(i, i + L)); i += L;
    }
    var tcb = G[0];
    if (!tcb || (tcb[1] & 0x7f) !== 9 || tcb.length < 1264) throw new Error('File DGN V7 hỏng (không có phần đầu TCB).');
    var sub = i32(tcb, 1112) || 1, uor = i32(tcb, 1116) || 1, sc = 1 / (sub * uor);
    var D = { v7: true, G: G, sc: sc, ox: vaxD(tcb, 1240) * sc, oy: vaxD(tcb, 1248) * sc, is3D: !!(tcb[1214] & 0x40), colors: null, bg: '#000000', lv: {} };
    if (!isFinite(D.ox)) D.ox = 0; if (!isFinite(D.oy)) D.oy = 0;
    G.forEach(function (e) {
      if ((e[1] & 0x7f) === 5 && (e[0] & 0x3f) === 1 && e.length >= 41 + 765 && !D.colors) {
        var m = new Array(256);
        for (var q = 0; q < 255; q++) m[q] = '#' + hex2(e[41 + q * 3]) + hex2(e[42 + q * 3]) + hex2(e[43 + q * 3]);
        D.bg = '#' + hex2(e[38]) + hex2(e[39]) + hex2(e[40]); m[255] = D.bg; D.colors = m;
      }
    });
    return D;
  }
  function info7(D) {
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, lv = {};
    D.G.forEach(function (e) {
      var t = e[1] & 0x7f; if (e[1] & 0x80) return; lv[e[0] & 0x3f] = 1;
      if (t === 3 && e.length >= 52) {
        var x = i32(e, 36) * D.sc - D.ox, y = i32(e, 40) * D.sc - D.oy;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
    });
    return { soDT: D.G.length - 1, soLop: Object.keys(lv).length, khung: [x0, y0, x1, y1], phienBan: 'DGN V7' + (D.is3D ? ' 3D' : ''), heSoFile: 1, la3D: D.is3D, ktt: 0, soModel: 1 };
  }
  // linkage to mau 0x0041 cua MicroStation
  function coTo7(e, ai) {
    if (!(e[33] & 8)) return false;
    for (var q = ai; q + 8 < e.length;) { var n = (e[q] + 1) * 2; if (e[q + 1] === 0x10 && e[q + 2] === 0x41 && e[q + 3] === 0) return true; if (!(e[q + 1] & 0x10)) n = 8; q += n; }
    return false;
  }
  function convertV7(D, o) {
    var out = [], lvNames = [], lvIdx = {}, x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, nOut = 0, he = o.heSo || 1;
    var COL = (D.colors || DEF_COLORS).slice();
    if (D.bg && lum(D.bg) > 0.6) COL = COL.map(function (m) { return lum(m) > 0.92 ? '#000000' : m; });
    var d3 = D.is3D, sc = D.sc, N3 = d3 ? 3 : 2;
    function lvl(l) { var t = 'Level ' + l, i = lvIdx[t]; if (i === undefined) { i = lvIdx[t] = lvNames.length; lvNames.push(t); } return i; }
    function add(ob, xs) {
      for (var i = 0; i < xs.length; i++) if (!isFinite(xs[i])) return;
      for (i = 0; i < xs.length; i += 2) { var x = xs[i], y = xs[i + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (!inVN(xs[0], xs[1])) nOut++;
      ob.p = xs; out.push(ob);
    }
    function X(v) { return (v * sc - D.ox) * he; }
    function Y(v) { return (v * sc - D.oy) * he; }
    var TF = null, DEF = {}, defName = null;
    function P2(xr, yr) { if (!TF) return [X(xr), Y(yr)]; return [X(TF.o[0] + TF.m[0] * xr + TF.m[1] * yr), Y(TF.o[1] + TF.m[2] * xr + TF.m[3] * yr)]; }
    function name7(e) { var s = ''; for (var q = 164; q < 176 && q < e.length && e[q]; q++) s += String.fromCharCode(e[q]); return s; }
    function draw(e, t) {
      if ([3, 4, 6, 11, 15, 16, 17].indexOf(t) < 0) { var cv = t === 33 ? 'DIM' : t === 11 ? 0 : CHUA_VE[t]; if (cv) o._bo[cv] = (o._bo[cv] || 0) + 1; return; }
      var co = e[35], st = e[34] & 7, wt = e[34] >> 3;
      var ob = { l: lvl(e[0] & 0x3f), c: COL[co] || '#FFFFFF', w: wt };
      if (STYLE[st]) ob.ls = STYLE[st];
      var ai = (e[30] | (e[31] << 8)) * 2 + 32;
      for (var q = ai; q + 1 < e.length; q++) if (e[q] === 0xf9 && e[q + 1] === 0x79) { ob.ls = 2; break; }
      try {
        var xs, k, n;
        if (t === 3) { xs = P2(i32(e, 36), i32(e, 40)).concat(P2(i32(e, 36 + 4 * N3), i32(e, 40 + 4 * N3))); ob.k = 'l'; add(ob, xs); }
        else if (t === 4 || t === 6 || t === 11) {
          n = e[36] | (e[37] << 8); if (n < 2 || 38 + n * 4 * N3 > e.length) return;
          xs = new Array(n * 2);
          for (k = 0; k < n; k++) { var q7 = P2(i32(e, 38 + k * 4 * N3), i32(e, 42 + k * 4 * N3)); xs[2 * k] = q7[0]; xs[2 * k + 1] = q7[1]; }
          ob.k = t === 6 && n >= 3 ? 'v' : 'l'; if (ob.k === 'v' && coTo7(e, ai)) { ob.f = 1; ob.w = 0; delete ob.ls; } add(ob, xs);
        } else if ((t === 15 || t === 16) && !d3) {
          var a0 = 0, sw = 2 * Math.PI, p1, p2, rot, ox, oy;
          if (t === 15) { p1 = vaxD(e, 36); p2 = vaxD(e, 44); rot = i32(e, 52) / 360000 * Math.PI / 180; ox = vaxD(e, 56); oy = vaxD(e, 64); }
          else {
            a0 = i32(e, 36) / 360000 * Math.PI / 180;
            var sraw = i32(e, 40); sw = (sraw & 0x80000000 ? -(sraw & 0x7fffffff) : sraw) / 360000 * Math.PI / 180; if (!sw) sw = 2 * Math.PI;
            p1 = vaxD(e, 44); p2 = vaxD(e, 52); rot = i32(e, 60) / 360000 * Math.PI / 180; ox = vaxD(e, 64); oy = vaxD(e, 72);
          }
          if (!isFinite(p1) || !isFinite(p2)) return;
          var NN = Math.max(8, Math.min(96, Math.ceil(Math.abs(sw) / (2 * Math.PI) * 72))), c7 = P2(ox, oy), cx = c7[0], cy = c7[1], f = sc * he * (TF ? TF.s : 1);
          if (TF) rot += TF.g;
          var cr = Math.cos(rot), sr = Math.sin(rot);
          xs = new Array((NN + 1) * 2);
          for (k = 0; k <= NN; k++) { var g = a0 + sw * k / NN, ex = p1 * Math.cos(g), ey = p2 * Math.sin(g); xs[2 * k] = cx + (ex * cr - ey * sr) * f; xs[2 * k + 1] = cy + (ex * sr + ey * cr) * f; }
          ob.k = t === 15 ? 'v' : 'l'; if (t === 15) { if (coTo7(e, ai)) { ob.f = 1; ob.w = 0; delete ob.ls; } else ob._e = 1; } add(ob, xs);
        } else if (t === 17) {
          var hm, ga, tx, ty, nc, o0;
          if (!d3) { hm = i32(e, 42); ga = i32(e, 46) / 360000 * Math.PI / 180; tx = i32(e, 50); ty = i32(e, 54); nc = e[58]; o0 = 60; }
          else { hm = i32(e, 42); ga = 0; tx = i32(e, 62); ty = i32(e, 66); nc = e[74]; o0 = 76; }
          var s = '', tf7 = null;
          if (e[o0] === 0xff && e[o0 + 1] === 0xfd) {
            for (k = o0 + 2; k + 1 < o0 + nc && k + 1 < e.length; k += 2) { var cc = e[k] | (e[k + 1] << 8); if (!cc) break; s += String.fromCharCode(cc); }
          } else {
            for (k = 0; k < nc && o0 + k < e.length; k++) { if (!e[o0 + k]) break; s += String.fromCharCode(e[o0 + k]); }
            if (s.charCodeAt(0) === 0xef && s.charCodeAt(1) === 0xbb && s.charCodeAt(2) === 0xbf) {
              try { s = decodeURIComponent(escape(s.slice(3))); } catch (x8) { s = s.slice(3); }
              tf7 = 'utf8';
            } else tf7 = FONT_V7[e[36]];
            if (tf7 === 'utf8') tf7 = null;
            else if (tf7) { if (/^(\.?vn|vh)/i.test(tf7)) { s = tcvnToUni(s); if (/^vh/i.test(tf7)) s = s.toUpperCase(); } }
            else if (e[36] >= 128 && looksTcvn(s) && !/[Ā-￿]/.test(s)) s = tcvnToUni(s);
          }
          s = s.replace(/[\u0000-\u001f]/g, '').replace(/\s+$/, '');
          if (!s.trim()) return;
          var h = hm * sc * 6 / 1000 * he * (TF ? TF.s : 1);
          if (TF) ga += TF.g;
          if (!(h > 0) || h > 1000) return;
          ob.k = 't'; ob.w = 0; ob.t = s; ob.h = +h.toFixed(3); delete ob.ls;
          if (tf7) { var kf7 = fontKind(tf7); if (kf7.bold) ob.bd = 1; setFontStyle(ob, kf7); }
          var a = ga * 180 / Math.PI; a = ((a % 360) + 360) % 360; if (a > 0.01 && a < 359.99) ob.a = +a.toFixed(2);
          var lm = i32(e, 38) * sc * 6 / 1000 * he * (TF ? TF.s : 1);
          var rx = (((i32(e, 16) ^ 0x80000000) | 0) - ((i32(e, 4) ^ 0x80000000) | 0)) * sc * he * (TF ? TF.s : 1);
          var ry = (((i32(e, 20) ^ 0x80000000) | 0) - ((i32(e, 8) ^ 0x80000000) | 0)) * sc * he * (TF ? TF.s : 1);
          var cg = Math.abs(Math.cos(ga)), sg = Math.abs(Math.sin(ga)), L7 = cg >= sg ? (rx - h * sg) / cg : (ry - h * cg) / sg, Lu = lm > 0 ? lm * nc : s.length * h * 0.6;
          var straight = (cg > 0.999 && Math.abs(ry - 2 * h) < 0.08 * h) || (sg > 0.999 && Math.abs(rx - 2 * h) < 0.08 * h);
          if (straight && L7 > Lu * 0.15 && L7 < Lu * 3 && L7 < 1e5) ob.L = +L7.toFixed(3);
          else if (!straight && cg > 0.001 && sg > 0.001) {
            // chu xoay: khung chu cao 2h, chieu dai tinh tu truc troi hon va doi chieu voi truc kia
            var Lq = cg >= sg ? (rx - 2 * h * sg) / cg : (ry - 2 * h * cg) / sg;
            if (Lq > Lu * 0.1 && Lq < Lu * 3 && Lq < 1e5 && Math.abs(Lq * cg + 2 * h * sg - rx) < 0.03 * h && Math.abs(Lq * sg + 2 * h * cg - ry) < 0.03 * h) ob.L = +Lq.toFixed(3);
          }
          var t7 = P2(tx, ty);
          anchorText(add, ob, t7[0], t7[1], ga, e[37], ob.L || Lu, h);
        }
      } catch (ex) { }
    }
    for (var i = 1; i < D.G.length; i++) {
      var e = D.G[i], t = e[1] & 0x7f;
      if (e[1] & 0x80 || e.length < 36) continue;
      if (t === 34) { defName = name7(e); DEF[defName] = []; continue; }
      if (defName !== null && (e[0] & 0x80)) { DEF[defName].push(e); continue; }
      defName = null;
      if (t === 35 && e.length >= 176) {
        var dn = DEF[name7(e)]; if (!dn) { o._bo.BLOCK_THIEU = (o._bo.BLOCK_THIEU || 0) + 1; continue; }
        var m7 = [vaxD(e, 76), vaxD(e, 84), vaxD(e, 92), vaxD(e, 100)], dv7 = new DataView(e.buffer, e.byteOffset, e.byteLength);
        if (!m7.every(isFinite)) continue;
        TF = { m: m7, o: [dv7.getInt32(148, true), dv7.getInt32(152, true)], s: Math.sqrt(Math.abs(m7[0] * m7[3] - m7[1] * m7[2])) || 1, g: Math.atan2(m7[2], m7[0]) };
        dn.forEach(function (c) { if (!(c[1] & 0x80) && c.length >= 36) draw(c, c[1] & 0x7f); });
        TF = null; continue;
      }
      draw(e, t);
      if (i % 5000 === 4999) bao('tien', { n: i + 1, N: D.G.length });
    }
    return { ds: out, lop: lvNames, nNgoai: nOut, khung: [x0, y0, x1, y1], nen: D.bg || '#000000', gocF: [+X(0).toFixed(3), +Y(0).toFixed(3)] };
  }

  // ---------------------------------------------------------- dung thua tu ban ve: duong ranh -> mat kin + nhan
  // moi: lay ca mat co dien tich lech nhan, kem s (dien tich that), khop (dung nhan), nl (so nhan trong mat)
  function buildParcels(ds, moi) {
    // nhan thua: dien tich + so thua (+ ma loai dat). Tinh truoc chuoi da cat va loai chuoi cho tung chu, khong gan them truong vao doi tuong
    var texts = ds.filter(function (o) { return o.k === 't' && o.t; });
    var reArea = /^\d{1,7}([.,]\d{1,3})$/, reNo = /^\d{1,5}[A-Za-z]?(-\d{1,4})?$/, reUse = /^[A-ZĐ]{2,4}(\s*\+\s*[A-ZĐ]{2,4})*$/;
    var NT = texts.length, TT = new Array(NT), LA = new Uint8Array(NT), LN = new Uint8Array(NT), LU = new Uint8Array(NT), PX = new Float64Array(NT), PY = new Float64Array(NT), ti;
    for (ti = 0; ti < NT; ti++) {
      var to = texts[ti], tt = to.t.trim(), cp = to.m || to.p; TT[ti] = tt; PX[ti] = cp[0]; PY[ti] = cp[1];
      LA[ti] = reArea.test(tt) ? 1 : 0; LN[ti] = !LA[ti] && reNo.test(tt) ? 1 : 0; LU[ti] = reUse.test(tt) ? 1 : 0;
    }
    var grid = new Map(), gs = 8;
    for (ti = 0; ti < NT; ti++) { var gk = Math.floor(texts[ti].p[0] / gs) + ',' + Math.floor(texts[ti].p[1] / gs), ga0 = grid.get(gk); if (!ga0) grid.set(gk, ga0 = []); ga0.push(ti); }
    function near(x, y, r, f) {
      var i0 = Math.floor((x - r) / gs), i1 = Math.floor((x + r) / gs), j0 = Math.floor((y - r) / gs), j1 = Math.floor((y + r) / gs);
      for (var i = i0; i <= i1; i++) for (var j = j0; j <= j1; j++) { var L = grid.get(i + ',' + j); if (L) for (var q = 0; q < L.length; q++) f(L[q]); }
    }
    var labels = [];
    for (ti = 0; ti < NT; ti++) {
      if (!LA[ti]) continue;
      var a = texts[ti], pax = PX[ti], pay = PY[ti], h = a.h || 1, g = (a.a || 0) * Math.PI / 180, sg = Math.sin(g), cg = Math.cos(g), best = -1, bestD = 0;
      near(pax, pay, h * 4, function (bi) {
        if (bi === ti || !LN[bi]) return;
        var dx = PX[bi] - pax, dy = PY[bi] - pay;
        var up = -dx * sg + dy * cg, side = dx * cg + dy * sg;
        if (up < h * 0.3 || up > h * 3.5 || Math.abs(side) > h * 3) return;
        var d = Math.abs(side) + up; if (best < 0 || d < bestD) { best = bi; bestD = d; }
      });
      if (best < 0) continue;
      var md = '', pbx = PX[best], pby = PY[best], m0 = -1, m0d = 0;
      near(pbx, pby, h * 10, function (ci) {
        if (!LU[ci]) return;
        var d = Math.hypot(PX[ci] - pbx, PY[ci] - pby);
        if (d < h * 9 && (m0 < 0 || d < m0d)) { m0 = ci; m0d = d; }
      });
      if (m0 >= 0) md = TT[m0].replace(/\s+/g, '');
      labels.push({ so: TT[best], dt: parseFloat(TT[ti].replace(',', '.')), md: md, x: (pax + pbx) / 2, y: (pay + pby) / 2 });
    }
    if (!labels.length) return [];
    var SG = [];
    ds.forEach(function (o) {
      if ((o.k !== 'l' && o.k !== 'v') || o.r || o.f || o.ls || o._e || o._s) return;
      var p = o.p, n = p.length;
      for (var i = 0; i + 3 < n; i += 2) if (Math.abs(p[i + 2] - p[i]) + Math.abs(p[i + 3] - p[i + 1]) > 0.02) SG.push([p[i], p[i + 1], p[i + 2], p[i + 3]]);
      if (o.k === 'v' && n >= 6) SG.push([p[n - 2], p[n - 1], p[0], p[1]]);
    });
    if (SG.length > 400000) return [];
    // giao nhau tung cap doan trong cung o luoi. Moi cap chi xet o o dau tien (theo thu tu duyet) chua ca hai doan,
    // dung thu tu o thay cho tap da xet (cung ket qua, nhanh hon nhieu)
    var cs = 10, NS = SG.length, splits = new Array(NS), ends = new Array(NS), TOL = 0.03;
    var C0 = new Float64Array(NS), C1 = new Float64Array(NS), R0 = new Float64Array(NS), R1 = new Float64Array(NS), coO = new Uint8Array(NS);
    var KM = 33554432;
    function ok(a, b) { return a > -KM && a < KM && b > -KM && b < KM ? (a + KM) * 67108864 + (b + KM) : a + ',' + b; }
    var LG = new Map();
    for (var si = 0; si < NS; si++) {
      var s0 = SG[si]; splits[si] = []; ends[si] = [0, 1];
      var i0 = Math.floor(Math.min(s0[0], s0[2]) / cs), i1 = Math.floor(Math.max(s0[0], s0[2]) / cs), j0 = Math.floor(Math.min(s0[1], s0[3]) / cs), j1 = Math.floor(Math.max(s0[1], s0[3]) / cs);
      C0[si] = i0; C1[si] = i1; R0[si] = j0; R1[si] = j1;
      if ((i1 - i0 + 1) * (j1 - j0 + 1) > 400) continue;
      coO[si] = 1;
      for (var ca = i0; ca <= i1; ca++) for (var cb = j0; cb <= j1; cb++) { var ck = ok(ca, cb), ce = LG.get(ck); if (!ce) LG.set(ck, ce = { L: [], ord: 0 }); ce.L.push(si); }
    }
    var ordN = 0; LG.forEach(function (ce) { ce.ord = ce.L.length > 400 ? Infinity : ordN++; });
    var soCap = 0;
    for (var it = LG.values(), st = it.next(); !st.done; st = it.next()) {
      var ce2 = st.value, L = ce2.L; if (L.length > 400) continue; if (soCap > 1500000) break;
      var oc = ce2.ord;
      for (var u = 0; u < L.length; u++) for (var w = u + 1; w < L.length; w++) {
        var i = L[u], j = L[w];
        var x0 = C0[i] > C0[j] ? C0[i] : C0[j], x1 = C1[i] < C1[j] ? C1[i] : C1[j], y0 = R0[i] > R0[j] ? R0[i] : R0[j], y1 = R1[i] < R1[j] ? R1[i] : R1[j];
        if (x0 !== x1 || y0 !== y1) {
          var truoc = false;
          for (var xa = x0; xa <= x1 && !truoc; xa++) for (var yb = y0; yb <= y1; yb++) { var e3 = LG.get(ok(xa, yb)); if (e3 && e3.ord < oc) { truoc = true; break; } }
          if (truoc) continue;
        }
        soCap++;
        var A = SG[i], B = SG[j], rx = A[2] - A[0], ry = A[3] - A[1], sx = B[2] - B[0], sy = B[3] - B[1], de = rx * sy - ry * sx;
        var la = Math.hypot(rx, ry), lb = Math.hypot(sx, sy);
        if (!la || !lb || Math.abs(de) < 1e-12) continue;
        var qx = B[0] - A[0], qy = B[1] - A[1], t = (qx * sy - qy * sx) / de, s2 = (qx * ry - qy * rx) / de;
        var ta = TOL / la, tb = TOL / lb;
        if (t < -ta || t > 1 + ta || s2 < -tb || s2 > 1 + tb) continue;
        if (t > ta && t < 1 - ta) splits[i].push(t); else if (t <= ta) ends[i][0] = t; else ends[i][1] = t;
        if (s2 > tb && s2 < 1 - tb) splits[j].push(s2); else if (s2 <= tb) ends[j][0] = s2; else ends[j][1] = s2;
      }
    }
    // dinh: khoa theo cm, Map long Map (khong ghep chuoi)
    var VM = new Map(), DX = [], DY = [], adj = [];
    function id(x, y) {
      var kx = Math.round(x * 100), ky = Math.round(y * 100), m = VM.get(kx);
      if (!m) VM.set(kx, m = new Map());
      var v = m.get(ky); if (v === undefined) { v = DX.length; m.set(ky, v); DX.push(x); DY.push(y); adj.push([]); } return v;
    }
    var EM = 67108864, edges = new Set();
    function so(a, b) { return a - b; }
    for (var sj = 0; sj < NS; sj++) {
      var s = SG[sj], ts = splits[sj].concat(ends[sj]).sort(so), ddx = s[2] - s[0], ddy = s[3] - s[1], prev = null;
      for (var q = 0; q < ts.length; q++) {
        var tq = ts[q], vv = id(s[0] + ddx * tq, s[1] + ddy * tq);
        if (prev !== null && prev !== vv) { var ek = prev < vv ? prev * EM + vv : vv * EM + prev; if (!edges.has(ek)) { edges.add(ek); adj[prev].push(vv); adj[vv].push(prev); } }
        prev = vv;
      }
    }
    var hang = []; adj.forEach(function (L, v) { if (L.length === 1) hang.push(v); });
    while (hang.length) {
      var v1 = hang.pop(); if (adj[v1].length !== 1) continue;
      var w1 = adj[v1][0]; adj[v1] = [];
      var iw = adj[w1].indexOf(v1); if (iw >= 0) adj[w1].splice(iw, 1);
      edges.delete(v1 < w1 ? v1 * EM + w1 : w1 * EM + v1);
      if (adj[w1].length === 1) hang.push(w1);
    }
    // lang gieng moi dinh xep theo goc (sap xep chen, on dinh nhu Array.sort), tim vi tri bang quet ngan
    var ANG = new Array(adj.length);
    for (var av = 0; av < adj.length; av++) {
      var AL = adj[av], an = AL.length, W = new Array(an), Gs = new Array(an);
      for (var ak = 0; ak < an; ak++) {
        var aw = AL[ak], agv = Math.atan2(DY[aw] - DY[av], DX[aw] - DX[av]), ap = ak;
        while (ap > 0 && Gs[ap - 1] - agv > 0) { Gs[ap] = Gs[ap - 1]; W[ap] = W[ap - 1]; ap--; }
        Gs[ap] = agv; W[ap] = aw;
      }
      ANG[av] = W;
    }
    function face(u, v) {
      var ring = [u], a = u, b = v, guard = 0, seen = new Set();
      while (guard++ < 20000) {
        var kk = a * EM + b; if (seen.has(kk)) return null; seen.add(kk);
        ring.push(b);
        var L = ANG[b], k = L.indexOf(a); if (k < 0 || !L.length) return null;
        var nx = L[(k - 1 + L.length) % L.length]; a = b; b = nx;
        if (a === u && b === v) break;
      }
      ring.pop(); return ring;
    }
    function inside(x, y, V) {
      var c = false;
      for (var i = 0, j = V.length - 1; i < V.length; j = i++) {
        var xi = DX[V[i]], yi = DY[V[i]], xj = DX[V[j]], yj = DY[V[j]];
        if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
      }
      return c;
    }
    var edgeList = []; edges.forEach(function (k) { var a0 = Math.floor(k / EM); edgeList.push([a0, k - a0 * EM]); });
    var EG = {}, rs = 10;
    edgeList.forEach(function (c, i) {
      var j = Math.floor(Math.min(DY[c[0]], DY[c[1]]) / rs), j1 = Math.floor(Math.max(DY[c[0]], DY[c[1]]) / rs);
      for (; j <= j1; j++) (EG[j] = EG[j] || []).push(i);
    });
    var res = [], faceSeen = {};
    labels.forEach(function (n) {
      var x = n.x, y = n.y, hit = null;
      (EG[Math.floor(y / rs)] || []).forEach(function (ci) {
        var c = edgeList[ci], ax = DX[c[0]], ay = DY[c[0]], bx = DX[c[1]], by = DY[c[1]];
        if ((ay > y) === (by > y)) return;
        var xi = ax + (y - ay) * (bx - ax) / (by - ay);
        if (xi <= x) return;
        if (!hit || xi < hit.x) hit = { x: xi, c: c };
      });
      if (!hit) return;
      var u = hit.c[0], v = hit.c[1];
      if (DY[u] > DY[v]) { var t2 = u; u = v; v = t2; }
      var V = face(u, v);
      if (!V || V.length < 3) return;
      var s = 0;
      for (var i = 0; i < V.length; i++) { var j = (i + 1) % V.length; s += DX[V[i]] * DY[V[j]] - DX[V[j]] * DY[V[i]]; }
      s /= 2;
      if (s <= 0 || !inside(x, y, V)) return;
      var khop = !(n.dt > 0 && Math.abs(s - n.dt) > Math.max(1, n.dt * 0.03)); if (!khop && !moi) return;
      for (var again = true; again && V.length > 3;) {
        again = false;
        for (var q2 = 0; q2 < V.length; q2++) { var L2 = V.length; if (V[(q2 + L2 - 1) % L2] === V[(q2 + 1) % L2]) { V.splice(q2, 1); V.splice(q2 % V.length, 1); again = true; break; } }
      }
      var fk = V.slice().sort(function (a, b) { return a - b; }).join(',');
      if (khop) { if (faceSeen[fk]) return; faceSeen[fk] = 1; }
      var r = []; V.forEach(function (k) { r.push(DX[k], DY[k]); }); r.push(DX[V[0]], DY[V[0]]);
      var kt = { to: '', so: n.so, dt: n.dt, md: n.md, x: n.x, y: n.y, v: [r] };
      if (moi) { kt.s = s; kt.khop = khop; kt.nl = labels.filter(function (l) { return inside(l.x, l.y, V); }).length; }
      res.push(kt);
    });
    return res;
  }

  // ---------------------------------------------------------- goi HDG1
  function r3(v) { return Math.round(v * 1000) / 1000; }
  function makePackage(o, kq) {
    var gx = isFinite(kq.khung[0]) ? Math.floor(kq.khung[0] / 1000) * 1000 : 0, gy = isFinite(kq.khung[1]) ? Math.floor(kq.khung[1] / 1000) * 1000 : 0;
    var a = new Array(kq.ds.length);
    for (var i = 0; i < kq.ds.length; i++) {
      var d = kq.ds[i], p = d.p, q = new Array(p.length);
      for (var k = 0; k < p.length; k += 2) { q[k] = r3(p[k] - gx); q[k + 1] = r3(p[k + 1] - gy); }
      if (d.k === 'h') { q[0] = r3(p[0] - gx); q[1] = r3(p[1] - gy); }
      d.p = q; delete d._e; delete d._s; delete d._an;
      if (d.m) d.m = [r3(d.m[0] - gx), r3(d.m[1] - gy)];
      a[i] = JSON.stringify(d);
    }
    var th = (kq.thua || []).map(function (t) {
      return { to: t.to, so: t.so, dt: t.dt, md: t.md, x: r3(t.x - gx), y: r3(t.y - gy), v: t.v.map(function (r) { return r.map(function (z, k) { return r3(z - (k % 2 ? gy : gx)); }); }) };
    });
    var d0 = new Date(), day = ('0' + d0.getDate()).slice(-2) + '/' + ('0' + (d0.getMonth() + 1)).slice(-2) + '/' + d0.getFullYear();
    var head = '{"dinhDang":"HDG1","ten":' + JSON.stringify(o.ten || '') + ',"nguon":' + JSON.stringify(o.nguon || '') + ',"tu":' + JSON.stringify(o.tu || 'dgn') + ',"ktt":' + (+o.ktt || 0) +
      ',"duAn":"","diaDiem":"","taoLuc":' + JSON.stringify(day) + ',"phienBanTool":' + JSON.stringify('app ' + (o.app || '')) +
      ',"goc":[' + gx + ',' + gy + '],"cad":' + JSON.stringify(kq.gocF ? { nen: kq.nen, gocF: kq.gocF } : { nen: kq.nen }) +
      (kq.mds ? ',"mds":' + JSON.stringify(kq.mds) : '') + ',"lop":' + JSON.stringify(kq.lop) + ',\n"doiTuong":[\n';
    return head + a.join(',\n') + '],\n"thua":' + JSON.stringify(th) + '}';
  }

  // chuyen toan bo (model chinh + model phu) -> doi tuong (chua thua)
  function chuyenNet(D, o) {
    o = Object.assign({}, o);
    o.la3D = D.is3D; o._bo = {};
    var kq;
    if (D.v7) kq = convertV7(D, o);
    else {
      o._lt = []; o._lc = {};
      kq = convertV8(D, o); kq.lop = o._lt;
    }
    kq.nMain = kq.ds.length;
    if (!D.v7 && D.extra && D.extra.length) {
      var names = D.modelNames || {};
      kq.mds = [{ t: names[D.modelNo] || 'Model', n: kq.ds.length }];
      D.extra.sort(function (a, b) { return String(names[a.no] || a.no).localeCompare(String(names[b.no] || b.no), 'vi', { numeric: true }); });
      D.extra.forEach(function (X2) {
        try {
          bao('tt', { s: 'Đang đọc model ' + (names[X2.no] || X2.no) + '...' });
          var D2 = Object.assign({}, D, { G: X2.G, uor: X2.uor, gx: X2.gx, gy: X2.gy }), o2 = Object.assign({}, o);
          o2.la3D = info(D2).la3D;
          var k2 = convertV8(D2, o2), no = kq.mds.length;
          if (!k2.ds.length) return;
          k2.ds.forEach(function (x) { x.md = no; kq.ds.push(x); });
          (X2.C || []).forEach(function (c) {
            if (c[0] !== 100 || c.length < 0x170 + 32) return;
            var v = new DataView(c.buffer, c.byteOffset, c.byteLength), f = function (q) { return v.getFloat64(q, true); };
            var cmx = f(0xa8), cmy = f(0xb0), csx = f(0xc0), csy = f(0xc8), r00 = f(0xd8), r01 = f(0xe0), sk = f(0x120), np = v.getUint16(0x16e, true);
            if (!isFinite(cmx) || !isFinite(csx) || !(sk > 0) || np < 3 || np > 500 || 0x170 + np * 16 > c.length || Math.abs(r00 - 1) > 1e-6 || Math.abs(r01) > 1e-6) return;
            var hs = o.heSo || 1, ux = function (q) { return q / X2.uor * hs; }, ax = Infinity, ay = Infinity, bx = -Infinity, by = -Infinity;
            for (var q = 0; q < np; q++) { var px = f(0x170 + q * 16) + csx, py = f(0x178 + q * 16) + csy; ax = Math.min(ax, px); bx = Math.max(bx, px); ay = Math.min(ay, py); by = Math.max(by, py); }
            var S = sk * D.uor / X2.uor;
            kq.ds.push({ l: 0, k: 'vp', c: '#808080', w: 0, md: no, s: +S.toPrecision(10), p: [ux(ax - X2.gx), ux(ay - X2.gy), ux(bx - X2.gx), ux(by - X2.gy), (cmx - D.gx) / D.uor * hs, (cmy - D.gy) / D.uor * hs, ux(csx - X2.gx), ux(csy - X2.gy)] });
          });
          var kk = k2.khung, cx2 = (kk[0] + kk[2]) / 2, cy2 = (kk[1] + kk[3]) / 2, mm = { t: names[X2.no] || ('Model ' + X2.no), n: k2.ds.length };
          if (!inVN(cx2, cy2)) mm.g = 1;
          kq.mds.push(mm);
        } catch (ex) { }
      });
      if (kq.mds.length < 2) delete kq.mds;
      kq.lop = o._lt;
    }
    if (Object.keys(o._bo).length) kq.bo = o._bo;
    kq.o = o;
    return kq;
  }
  // thua chi dung doi tuong cua model chinh (nhu truoc: ghep thua truoc khi them model phu)
  function ghepThua(kq) {
    bao('tt', { s: 'Đang ghép thửa...' });
    var n = kq.nMain === undefined ? kq.ds.length : kq.nMain;
    try { return buildParcels(n < kq.ds.length ? kq.ds.slice(0, n) : kq.ds); } catch (e) { return []; }
  }
  function gocKq(kq) { return [isFinite(kq.khung[0]) ? Math.floor(kq.khung[0] / 1000) * 1000 : 0, isFinite(kq.khung[1]) ? Math.floor(kq.khung[1] / 1000) * 1000 : 0]; }
  function ngayNay() { var d0 = new Date(); return ('0' + d0.getDate()).slice(-2) + '/' + ('0' + (d0.getMonth() + 1)).slice(-2) + '/' + d0.getFullYear(); }
  // cac truong dau goi, giong het makePackage
  function dauGoi(o, kq, g) {
    var h = { dinhDang: 'HDG1', ten: o.ten || '', nguon: o.nguon || '', tu: o.tu || 'dgn', ktt: +o.ktt || 0, duAn: '', diaDiem: '', taoLuc: ngayNay(), phienBanTool: 'app ' + (o.app || ''),
      goc: [g[0], g[1]], cad: kq.gocF ? { nen: kq.nen, gocF: kq.gocF } : { nen: kq.nen } };
    if (kq.mds) h.mds = kq.mds;
    if (kq.bo) h.bo = kq.bo;
    h.lop = kq.lop;
    return h;
  }
  function thuaTuong(th, g) {
    return (th || []).map(function (t) {
      return { to: t.to, so: t.so, dt: t.dt, md: t.md, x: r3(t.x - g[0]), y: r3(t.y - g[1]), v: t.v.map(function (r) { return r.map(function (z, k) { return r3(z - (k % 2 ? g[1] : g[0])); }); }) };
    });
  }
  function lvb() { return typeof LVB !== 'undefined' ? LVB : (typeof require === 'function' ? require('./lvb.js') : null); }
  // hai buoc cho worker: gui net ve (goi LVB1 chua co thua) ngay, roi ghep thua va gui sau
  function haiBuoc(kq, gui) {
    var g = gocKq(kq), L = lvb();
    bao('tt', { s: 'Đang hiện bản vẽ...' });
    var u = L.dong(dauGoi(kq.o, kq, g), kq.ds, [], g);
    gui('net', { b: u, soDT: kq.ds.length, nNgoai: kq.nNgoai, soLop: kq.lop.length, khung: kq.khung });
    var th = ghepThua(kq);
    gui('thua', { thua: thuaTuong(th, g), soThua: th.length });
  }
  // goi day du LVB1 (net + thua) mot lan
  function goiLvb(kq) { var g = gocKq(kq); return lvb().dong(dauGoi(kq.o, kq, g), kq.ds, thuaTuong(ghepThua(kq), g), g); }
  // chuyen toan bo -> chuoi JSON HDG1 (giu cho cong cu kiem tra)
  function convert(D, o) {
    var kq = chuyenNet(D, o);
    kq.thua = ghepThua(kq);
    bao('tt', { s: 'Đang ghi gói...' });
    return { text: makePackage(kq.o, kq), soDT: kq.ds.length, nNgoai: kq.nNgoai, soLop: kq.lop.length, soThua: kq.thua.length, khung: kq.khung };
  }

  return {
    setReporter: function (f) { bao = f || function () { }; },
    readDgn: readDgn, info: info, convert: convert, gzip: gzip, readCFB: readCFB,
    MAU: DEF_COLORS, tcvnToUni: tcvnToUni, vniToUni: vniToUni, buildParcels: buildParcels, makePackage: makePackage, inflate: inflate,
    chuyenNet: chuyenNet, ghepThua: ghepThua, haiBuoc: haiBuoc, goiLvb: goiLvb, dauGoi: dauGoi, thuaTuong: thuaTuong, gocKq: gocKq
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = DGN;
if (typeof self !== 'undefined') self.DGN = DGN;
