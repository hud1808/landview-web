// VN-2000 <-> WGS84: phep chieu TM (k0 0.9999, FE 500000), ellipsoid WGS84, 7 tham so (Bo TN&MT).
// Kinh tuyen truc (ktt) la tham so, khong co dinh.
var VN2000 = (function () {
  'use strict';
  var a = 6378137, f = 1 / 298.257223563, e2 = f * (2 - f), ep2 = e2 / (1 - e2), K0 = 0.9999, FE = 500000;
  var TX = -191.90441429, TY = -39.30318279, TZ = -111.45032835;
  var AS = Math.PI / 180 / 3600, RX = -0.00928836 * AS, RY = 0.01975479 * AS, RZ = -0.00427372 * AS, S = 0.252906278e-6;
  var D = Math.PI / 180;
  var n = f / (2 - f), A = a / (1 + n) * (1 + n * n / 4 + n * n * n * n / 64);
  var al = [n / 2 - 2 * n * n / 3 + 5 * n * n * n / 16, 13 * n * n / 48 - 3 * n * n * n / 5, 61 * n * n * n / 240];
  var be = [n / 2 - 2 * n * n / 3 + 37 * n * n * n / 96, n * n / 48 + n * n * n / 15, 17 * n * n * n / 480];
  var de = [2 * n - 2 * n * n / 3 - 2 * n * n * n, 7 * n * n / 3 - 8 * n * n * n / 5, 56 * n * n * n / 15];
  function geo2tm(lat, lon, ktt) {
    var phi = lat * D, lam = (lon - ktt) * D, s = Math.sin(phi);
    var e = Math.sqrt(e2), t = Math.sinh(Math.atanh(s) - e * Math.atanh(e * s));
    var xi = Math.atan2(t, Math.cos(lam)), eta = Math.atanh(Math.sin(lam) / Math.sqrt(1 + t * t));
    var x = eta, y = xi;
    for (var j = 1; j <= 3; j++) { x += al[j - 1] * Math.cos(2 * j * xi) * Math.sinh(2 * j * eta); y += al[j - 1] * Math.sin(2 * j * xi) * Math.cosh(2 * j * eta); }
    return [FE + K0 * A * x, K0 * A * y];
  }
  function tm2geo(E, N, ktt) {
    var xi = N / (K0 * A), eta = (E - FE) / (K0 * A), xp = xi, ep = eta;
    for (var j = 1; j <= 3; j++) { xp -= be[j - 1] * Math.sin(2 * j * xi) * Math.cosh(2 * j * eta); ep -= be[j - 1] * Math.cos(2 * j * xi) * Math.sinh(2 * j * eta); }
    var chi = Math.asin(Math.sin(xp) / Math.cosh(ep)), phi = chi;
    for (j = 1; j <= 3; j++) phi += de[j - 1] * Math.sin(2 * j * chi);
    return [phi / D, ktt + Math.atan2(Math.sinh(ep), Math.cos(xp)) / D];
  }
  function toXYZ(lat, lon, h) {
    var p = lat * D, l = lon * D, N = a / Math.sqrt(1 - e2 * Math.sin(p) * Math.sin(p));
    return [(N + h) * Math.cos(p) * Math.cos(l), (N + h) * Math.cos(p) * Math.sin(l), (N * (1 - e2) + h) * Math.sin(p)];
  }
  function fromXYZ(X, Y, Z) {
    var p = Math.hypot(X, Y), lon = Math.atan2(Y, X), lat = Math.atan2(Z, p * (1 - e2)), h = 0;
    for (var i = 0; i < 6; i++) { var N = a / Math.sqrt(1 - e2 * Math.sin(lat) * Math.sin(lat)); h = p / Math.cos(lat) - N; lat = Math.atan2(Z, p * (1 - e2 * N / (N + h))); }
    return [lat / D, lon / D, h];
  }
  // vi tri (position vector) VN2000 -> WGS84
  function helm(v, inv) {
    var k = inv ? -1 : 1, s = 1 + k * S, rx = k * RX, ry = k * RY, rz = k * RZ, x = v[0], y = v[1], z = v[2];
    if (inv) { x -= TX; y -= TY; z -= TZ; }
    var X = s * (x - rz * y + ry * z), Y = s * (rz * x + y - rx * z), Z = s * (-ry * x + rx * y + z);
    if (!inv) { X += TX; Y += TY; Z += TZ; }
    return [X, Y, Z];
  }
  // E (x dong), N (y bac) VN-2000 -> [lat, lon] WGS84
  function vn2wgs(E, N, ktt) {
    var g = tm2geo(E, N, ktt), w = fromXYZ.apply(null, helm(toXYZ(g[0], g[1], 0), false));
    return [w[0], w[1]];
  }
  function wgs2vn(lat, lon, ktt) {
    var v = fromXYZ.apply(null, helm(toXYZ(lat, lon, 0), true));
    return geo2tm(v[0], v[1], ktt);
  }
  // ten tinh -> kinh tuyen truc (Thong tu 973/2001/TT-TCDC)
  var KTT = [['Lai Châu', 103], ['Điện Biên', 103], ['Sơn La', 104], ['Lào Cai', 104.75], ['Yên Bái', 104.75], ['Hà Giang', 105.5], ['Tuyên Quang', 106], ['Phú Thọ', 104.75], ['Vĩnh Phúc', 105], ['Cao Bằng', 105.75], ['Lạng Sơn', 107.25], ['Bắc Kạn', 106.5], ['Thái Nguyên', 106.5], ['Bắc Giang', 107], ['Bắc Ninh', 105.5], ['Quảng Ninh', 107.75], ['Hải Phòng', 105.75], ['Hải Dương', 105.5], ['Hưng Yên', 105.5], ['Hà Nội', 105], ['Hòa Bình', 106], ['Hà Nam', 105], ['Nam Định', 105.5], ['Thái Bình', 105.5], ['Ninh Bình', 105], ['Thanh Hóa', 105], ['Nghệ An', 104.75], ['Hà Tĩnh', 105.5], ['Quảng Bình', 106], ['Quảng Trị', 106.25], ['Thừa Thiên Huế', 107], ['Đà Nẵng', 107.75], ['Quảng Nam', 107.75], ['Quảng Ngãi', 108], ['Bình Định', 108.25], ['Kon Tum', 107.5], ['Gia Lai', 108.5], ['Đắk Lắk', 108.5], ['Đắk Nông', 108.5], ['Phú Yên', 108.5], ['Khánh Hòa', 108.25], ['Ninh Thuận', 108.25], ['Bình Thuận', 108.5], ['Lâm Đồng', 107.75], ['Bình Dương', 105.75], ['Bình Phước', 106.25], ['Đồng Nai', 107.75], ['Bà Rịa - Vũng Tàu', 107.75], ['Tây Ninh', 105.5], ['Long An', 105.75], ['Tiền Giang', 105.75], ['Bến Tre', 105.75], ['Đồng Tháp', 105], ['Vĩnh Long', 105.5], ['Trà Vinh', 105.5], ['An Giang', 104.75], ['Kiên Giang', 104.5], ['Cần Thơ', 105], ['Hậu Giang', 105], ['Sóc Trăng', 105.5], ['Bạc Liêu', 105], ['Cà Mau', 104.5], ['TP Hồ Chí Minh', 105.75]];
  // tu toa do GPS -> ktt goi y (gan nhat theo kinh do, chi de goi y)
  return { vn2wgs: vn2wgs, wgs2vn: wgs2vn, tm2geo: tm2geo, geo2tm: geo2tm, KTT: KTT };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = VN2000;
if (typeof self !== 'undefined') self.VN2000 = VN2000;
