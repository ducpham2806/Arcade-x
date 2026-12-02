# Pháo Đài Gió · Mốc A cục bộ
Không đăng ký sảnh, không dùng tài khoản/dịch vụ, chưa có online. Tài liệu: [mục tiêu và giới hạn](../../docs/sky-artillery/PLAN-v0.2.md).
- Đạn bay và hiệu ứng va chạm mặc định chạy đầy đủ. Muốn giảm hiệu ứng, bật **Giảm chuyển động** dưới mục Ngoại hình Lá. Bản web nhớ lựa chọn trong trình duyệt.
- Trong **Luyện bắn → Bài tập tự chọn → 3 · Đọc gió ngang**, giữ 45° và 65% rồi bắn hai lần từ đầu lượt. Đường xanh dự báo lúc gió ngang lặng với cùng góc, lực và cột khí.
- Chọn **Phòng chờ** để thử luồng 1v1 trên cùng máy. Có thể đổi đội, xác nhận sẵn sàng cho từng người rồi bấm **Vào trận**. Khi xác nhận thay đổi trong lúc đếm ngược, phòng hủy lần bắt đầu đó.
- Mở bản thường qua máy chủ cục bộ `python3 -m http.server --bind 127.0.0.1 --directory prototypes/sky-artillery 3000`, rồi truy cập `http://127.0.0.1:3000/`.
- Tạo bản HTML mang đi: `node prototypes/sky-artillery/tools/build-pixel-offline.mjs prototypes/sky-artillery /tmp/phao-dai-gio.html`.
- Kiểm module: `SKY_JSDOM=/đường/dẫn/jsdom/lib/api.js node --test prototypes/sky-artillery/*.test.mjs`. Bộ local dùng jsdom 26.1.0 từ môi trường kiểm tách biệt; không đổi dependency ứng dụng. Có thể chạy `SKY_JSDOM=/đường/dẫn/jsdom/lib/api.js node prototypes/sky-artillery/tools/verify-miss-feedback.cjs /tmp/phao-dai-gio.html`.
- Kiểm Chromium khi máy chủ đang chạy bằng `node --test prototypes/sky-artillery/tools/verify-browser.mjs`. Dùng `PLAYWRIGHT_CHROMIUM_EXECUTABLE` nếu chọn Chromium đã cài trên máy.
- [Kết quả kiểm trình duyệt và kịch bản cho 5 người chơi mới](../../docs/sky-artillery/MILESTONE-A-QA.md).
