# Pháo Đài Gió · Giữ hiệu ứng đúng ván khi đổi chế độ sau kết thúc · 04/12/2026, 0h ICT

Kiểm kỹ thuật bản Mốc A ngoại tuyến, tree `2b59936ba16f2308d80ce9846ff8bbcf449cf6b0` (commit `4a081dee30be51cbe2a6fee999fc36318aff6098`). Game Studio Agents Master Router / Web thuần, Create Game Assets và QA & Playtest; Worker Art/Animation/VFX. Graphify, PixelFX và Agent Sprite Forged không có lệnh trên máy kiểm; dùng truy vết phạm vi hẹp, metadata đã duyệt, DOM và đồng hồ mô phỏng. Không tạo art mới vì bộ hiện hành đủ cho mục thử và Mốc B chưa mở.

Từ HTML thật, dùng nút **Bắn** để hạ bia trong **Luyện bắn** hoặc cho đội Mây thắng trong **Đấu 1v1**. Đòn đủ để kết thúc phải hiện raster Đồng Phách, chỉ làm mờ nhân vật đã thua và khóa Bắn. Đổi sang chế độ còn lại khi cue cuối vẫn hiện: cả hai nhân vật về ảnh chờ gốc, đúng HP và lượt; vệt/nút bắn đã sẵn sàng. Sau đó bắn trúng ở ván mới và giao lại callback cũ đã lưu. Cue ván mới phải giữ đúng node, không đổi HP/lượt, hết đúng theo toàn bộ atlas hoặc theo 160 ms của PNG tĩnh; không có vệt/callback thừa. Thử cả hai hướng đổi chế độ ở đủ và giảm chuyển động. Đây là kiểm ván **đã kết thúc**, không lặp ca đổi chế độ lúc đang bay hay chơi lại cùng chế độ đã có.

**Kết quả Worker 20/20** (5 kiểm × 4 tổ hợp), Node 24/JSDOM 26.1.0. Đúng 33 PNG nhúng theo byte nguồn, 35 Git blob gồm cả metadata được ghim. HTML sạch SHA256 `44a5bc93ff8c6e1f0b5b6658e91634876f9e23d79d39f007e698a6e752817d2e`. Hai đối chứng trên HTML tạm: bỏ dọn cue trong riêng thao tác đổi chế độ, **12/20**; cho riêng callback đòn kết thúc cũ chạy lại sau phát đầu của ván mới, **14/20**. Đối chứng không thay raster hay gameplay.

```sh
node prototypes/sky-artillery/tools/build-pixel-offline.mjs prototypes/sky-artillery /tmp/phao-dai-gio.html
SKY_JSDOM=/duong/dan/jsdom/lib/api.js node prototypes/sky-artillery/tools/verify-terminal-mode-vfx-00h.cjs /tmp/phao-dai-gio.html prototypes/sky-artillery
```

Chỉ thêm mã kiểm và tài liệu. Chưa kiểm kết xuất native/GPU, bàn phím thật, thiết bị, trình đọc màn hình hoặc người chơi mới. Không thay điều kiện mở Mốc B, mã runtime, asset, catalog/kênh phát hành hay triển khai.
