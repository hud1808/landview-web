# LandView (bản web)

Xem bản vẽ địa chính DGN, DWG, DXF trên trình duyệt, hệ tọa độ VN-2000. Chạy hoàn toàn trên máy người dùng: file bản vẽ không gửi lên máy chủ nào, bản vẽ đã mở lưu trong bộ nhớ của trình duyệt (IndexedDB).

Mở trang trên Chrome (Android, máy tính) hoặc Safari (iPhone). Có thể "Thêm vào màn hình chính" để dùng như ứng dụng, giao diện chạy được cả khi mất mạng.

Khác với ứng dụng Android:
- Không nối máy thu RTK qua Bluetooth (trình duyệt không có Bluetooth cổ điển). Vẫn dùng GPS của máy và chế độ giả lập.
- Mở file bằng nút Mở file, không mở thẳng từ Zalo hay trình quản lý file.
- Lưu, chia sẻ file dùng bảng chia sẻ của trình duyệt hoặc tải xuống.
- Tải nền offline từ nguồn XYZ chỉ được khi nguồn cho phép trình duyệt tải (CORS).

## Phần mềm bên thứ ba

Thư mục `vendor/` chứa LibreDWG biên dịch sang WebAssembly, qua gói `@mlightcad/libredwg-web` 0.9.4, giấy phép GPL-3.0 (toàn văn ở file LICENSE).
- Mã nguồn libredwg-web: https://github.com/mlightcad/libredwg-web
- Mã nguồn LibreDWG: https://www.gnu.org/software/libredwg/

Ứng dụng dùng LibreDWG để đọc file DWG, nên bản web này được phân phối theo GPL-3.0. Mã nguồn JavaScript của ứng dụng nằm nguyên trong kho này, không nén, không làm rối.
