// Nap thu vien libredwg-web (GPL-3.0) va doc DWG -> co so du lieu cho DWGC.
// Dung chung cho worker va cho duong chay ngay tren trang. Chi lay nhung truong LandView can de doc nhanh hon.
var DWGL = (function () {
  'use strict';
  var hua = null;
  // kieu bang phu va tu dien khong dung de ve: bo qua
  var BO_LOAI = [42, 65, 67, 69, 72, 79, 82];
  // doi tuong ve ma thu vien khong chuyen duoc
  var KHONG_CO = { 29: 'POLYLINE_PFACE', 30: 'POLYLINE_MESH', 37: 'REGION', 39: 'BODY' };
  // truong khong dung de ve; loai doi tuong khong can huong phap tuyen (DWGC khong doc)
  var BO_TRUONG = new Set(['thickness', 'elevation', 'oblique_angle', 'generation', 'rect_height', 'rect_width', 'extents_width', 'extents_height', 'linespace_style', 'bg_fill_flag', 'bg_fill_scale', 'bg_fill_color', 'bg_fill_trans',
    'column_type', 'flow_reversed', 'auto_height', 'column_width', 'gutter', 'num_column_heights', 'column_heights', 'default_value', 'prompt', 'tag', 'field_length', 'lock_position_flag', 'keep_duplicate_records', 'is_really_locked', 'explodable', 'block_scaling']);
  var KHONG_PHAP = new Set([1, 2, 3, 19, 44]);
  function nhanh(goc, T, LibreDwg) {
    var w = goc.wasmInstance, loai = 0, f = Object.create(LibreDwg.prototype), k, dem = {};
    f.wasmInstance = w; f.FS = w.FS;
    // goi thang ham wasm, khong qua Proxy
    for (k in w) if (typeof w[k] === 'function' && !(k in f)) f[k] = w[k].bind(w);
    var boLoai = new Set(BO_LOAI);
    ['DICTIONARY', 'XRECORD', 'LAYOUT', 'GROUP', 'APPID', 'VPORT', 'DIMSTYLE', 'IMAGEDEF', 'LAYERFILTER', 'LAYER_INDEX', 'MLEADERSTYLE', 'SPATIAL_FILTER', 'ASSOCNETWORK', 'ASSOCACTION', 'ASSOCDEPENDENCY', 'ASSOCARRAYACTIONBODY', 'ASSOCVERTEXACTIONPARAM', 'ASSOCEDGEACTIONPARAM'].forEach(function (n) { var v = T['DWG_TYPE_' + n]; if (v !== undefined) boLoai.add(v); });
    var RONG = { absolute_ref: 0, value: 0 };
    f.dwg_object_get_fixedtype = function (o) { var t = w.dwg_object_get_fixedtype(o); if (boLoai.has(t)) return -1; if (KHONG_CO[t]) dem[o] = KHONG_CO[t]; return (loai = t); };
    f.dwg_object_entity_get_xdicobjhandle_object = function () { return RONG; };
    f.dwg_object_entity_get_ownerhandle_object = function () { return RONG; };
    f.dwg_object_entity_get_ltype_scale = function () { return 1; };
    f.dwg_object_entity_get_xdata = function () { return undefined; };
    f.dwg_entity_block_header_get_preview = function () { return null; };
    var giaTri = LibreDwg.prototype.dwg_dynapi_entity_value;
    f.dwg_dynapi_entity_value = function (o, t) {
      if (BO_TRUONG.has(t)) return { success: true, data: 0 };
      if (t === 'extrusion' && KHONG_PHAP.has(loai)) return { success: true, data: { x: 0, y: 0, z: 1 } };
      return giaTri.call(f, o, t);
    };
    f._dem = function () { var r = {}; Object.keys(dem).forEach(function (k) { r[dem[k]] = (r[dem[k]] || 0) + 1; }); return r; };
    return f;
  }
  function nap(base) {
    if (hua) return hua;
    hua = import(base + 'libredwg/libredwg-web.js').then(function (M) {
      return M.LibreDwg.create(base + 'wasm').then(function (l) { return { goc: l, M: M }; });
    });
    hua.catch(function () { hua = null; });
    return hua;
  }
  function san() { return !!hua; }
  // buf -> db; db.khac: loai doi tuong thu vien khong chuyen duoc
  function doc(L, buf) {
    var M = L.M, dwg = L.goc.dwg_read_data(buf, M.Dwg_File_Type.DWG);
    if (!dwg) throw new Error('file hỏng hoặc phiên bản DWG chưa hỗ trợ');
    try {
      var kq, khac = {};
      try { var f = nhanh(L.goc, M.Dwg_Object_Type, M.LibreDwg); kq = M.LibreDwg.prototype.convertEx.call(f, dwg); khac = f._dem(); }
      catch (e) { kq = L.goc.convertEx(dwg); }
      if (kq.stats && kq.stats.unknownEntityCount) khac.UNKNOWN = kq.stats.unknownEntityCount;
      kq.database.khac = khac;
      return kq.database;
    } finally { L.goc.dwg_free(dwg); }
  }
  return { nap: nap, san: san, doc: doc };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = DWGL;
if (typeof self !== 'undefined') self.DWGL = DWGL;
