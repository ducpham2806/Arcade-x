# Pháo Đài Gió · Mốc A · Quyền dùng phím tổ hợp
Ngày 03/12/2026 · Studio QA & Playtest · chỉ thêm ca kiểm, không đổi game/asset.

- Khi chọn sân, không chặn Ctrl/Meta+F, Alt+mũi tên, Meta+Space hoặc Space đang nhập IME; sự kiện mà chỗ khác đã xử lý không canh lực. F thường vẫn bắn đúng một lần.
- Nếu thả Space khi giữ Ctrl, đang nhập IME hoặc sự kiện đã bị chặn, trả lực đã chọn, không bắn. Thả cũ còn sót vô hiệu; giữ và thả mới vẫn bắn một lần.
- Khi chọn thanh **Lực bắn**, mũi tên thuộc thanh, F/Space không bắn. Kiểm riêng sự kiện `input` tương ứng khi lực lên 66%, cả thông báo lực và lực thực của phát bắn sau đó; góc không đổi.

```sh
node prototypes/sky-artillery/tools/build-pixel-offline.mjs prototypes/sky-artillery /tmp/phao-dai-gio-key.html
# jsdom phải có sẵn, hoặc SKY_JSDOM trỏ tới lib/api.js của jsdom.
node prototypes/sky-artillery/tools/verify-key-chord-ownership-18h.cjs /tmp/phao-dai-gio-key.html
```

Bản vừa gói từ `e519079`: 33 PNG; SHA-256 `44a5bc93ff8c6e1f0b5b6658e91634876f9e23d79d39f007e698a6e752817d2e`. 6/6 ca đạt qua Luyện và 1v1. Ba đối chứng độc lập (bỏ chốt phím tổ hợp lúc nhấn, bỏ chốt lúc thả, cho phím sân chạy khi chọn thanh) giảm còn 4/6 mỗi đối chứng. JSDOM kiểm quyền xử lý sự kiện và trạng thái trong game; không mô phỏng tùy chọn tìm của trình duyệt, IME hệ điều hành hay thao tác mặc định của thanh. Chưa kiểm bàn phím/điện thoại thật và chưa mở Mốc B.
