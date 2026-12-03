# Pháo Đài Gió · Cần canh lực đổi chỗ giữa lần chạm · 04/12/2026, 02h ICT

QA Mốc A ngoại tuyến, tree `0ba75fbb21e0734d59c679d82975bd146dddaaf6` (checkout `da7bbb5c2ccd0b7db727124ebe2135f50b4854bf`). Game Studio Agents Master Router / Web, Create Game Assets và QA & Playtest; phạm vi Art/Animation/VFX. Graphify, PixelFX và Agent Sprite Forged không có CLI trong môi trường kiểm. Dùng đối chiếu mã hẹp, ảnh gốc, DOM và đồng hồ RAF/timeout mô phỏng; không tạo asset mới.

Từ nút Bắn thật trong 1v1 cục bộ, Lá Rạng Đông bắn trúng Mây và bàn giao lượt. Mây chạm kéo thanh lực, rồi hộp điều khiển đổi chiều rộng từ 200px xuống 160px và dịch 20px. Thử hai lần phát hiện: có sự kiện kéo sau đổi hộp, hoặc chỉ có thả ngón. Cả hai phải hủy giữ ngay, nhả capture, trả về ảnh chờ, lực 65%, không bắn và không sinh hiệu ứng. Sự kiện thả lặp của ngón cũ không được giành gesture mới trên hộp đã đổi.

Chạm mới với lực 65% bắn đúng một phát. Chế độ đủ chuyển động giữ đúng ảnh lấy đà/giật lùi Mây lật ngang và Hạt Gió ở đầu nòng phía Mây; Lá Rạng Đông giữ ảnh chờ. Chế độ giảm chuyển động giữ ảnh chờ, không có đạn đang bay. Cả hai chốt một Đồng Phách tại điểm trúng Lá, HP 66/100 mỗi đội, lượt 3 chuyển Lá. Hiệu ứng dọn đúng đời atlas/ảnh tĩnh 160 ms, không có callback thừa. Đây là kiểm thay đổi hình học giữa gesture, không lặp thay tab/ẩn hay đổi mode.

**Worker 20/20** (5 kiểm × 2 thời điểm phát hiện × đủ/giảm chuyển động). Bỏ riêng chặn khi kéo: **18/20**; bỏ chặn khi thả: **12/20**, phát hiện phát ngoài ý muốn. Đối chứng chỉ sửa bản HTML tạm. Giữ 35 Git blob gồm 33 PNG và 2 metadata, 33 PNG nhúng đúng byte nguồn. HTML sạch SHA256 `44a5bc93ff8c6e1f0b5b6658e91634876f9e23d79d39f007e698a6e752817d2e`.

```sh
node prototypes/sky-artillery/tools/build-pixel-offline.mjs prototypes/sky-artillery /tmp/phao-dai-gio.html
SKY_JSDOM=/duong/dan/jsdom/lib/api.js node prototypes/sky-artillery/tools/verify-view-change-charge-art-02h.cjs /tmp/phao-dai-gio.html prototypes/sky-artillery
```

Kiểm bằng Node 24/JSDOM 26.1.0, hộp hình học và chạm mô phỏng. Không thay hình, cơ chế, catalog hay deploy; chưa thử resize thật, điện thoại, GPU, trình duyệt native hay người chơi mới. Điều kiện mở Mốc B giữ nguyên.
