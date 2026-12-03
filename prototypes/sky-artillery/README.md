# Pháo Đài Gió · Mốc A cục bộ
Không đăng ký sảnh, không dùng tài khoản/dịch vụ, chưa có online. Tài liệu: [mục tiêu và giới hạn](../../docs/sky-artillery/PLAN-v0.2.md).
- Mở bản thường qua một máy chủ cục bộ: `python3 -m http.server --bind 127.0.0.1 --directory prototypes/sky-artillery 8000`.
- Tạo bản HTML mang đi: `node prototypes/sky-artillery/tools/build-pixel-offline.mjs prototypes/sky-artillery /tmp/phao-dai-gio.html`.
- Kiểm module: `SKY_JSDOM=/đường/dẫn/jsdom/lib/api.js node --test prototypes/sky-artillery/*.test.mjs`. Bộ local dùng jsdom 26.1.0 từ môi trường kiểm tách biệt; không đổi dependency ứng dụng. Có thể chạy `SKY_JSDOM=/đường/dẫn/jsdom/lib/api.js node prototypes/sky-artillery/tools/verify-miss-feedback.cjs /tmp/phao-dai-gio.html`.
- Kiểm lượt/gió sau khi chọn sân: dùng cùng `SKY_JSDOM`, chạy `node prototypes/sky-artillery/tools/verify-arena-context.cjs /tmp/phao-dai-gio.html`.
- Kiểm chú thích đường đạn đã bay: dùng cùng `SKY_JSDOM`, chạy `node prototypes/sky-artillery/tools/verify-history-visibility.cjs /tmp/phao-dai-gio.html`.
- 45 ca module và các ca HTML độc lập qua JSDOM; không coi là kiểm trình duyệt, người mới hoặc điện thoại. Điều kiện mở Mốc B: thử thật với 5 người mới theo tài liệu.
