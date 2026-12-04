# Pháo Đài Gió · QA đồ họa gió ngang/cột khí · 03/12/2026, 10h
Nền OWR `codex/owr-20261203-0700@a0408a5a6ceede252234e98b88d3fa0729ce0255`. Studio Create Game Assets + QA/Playtest, Master Router plain Web, `4bb7c55`. Chỉ thêm phép kiểm trên bộ PNG đã duyệt. Graphify, PixelFX và Sprite Forge CLI không có; đối chiếu đường dẫn, byte PNG và DOM của bản offline.

Trong **Luyện bắn** mới, hai phát liên tiếp cùng thông số trò chơi 44°/65%, không khởi động lại. Phát đầu (gió lặng) trúng bia; hiện đúng atlas Đồng Phách hoặc ảnh tĩnh khi giảm chuyển động. Bảng chuẩn bị lượt sau hiện ảnh gió phải +2 còn bản ghi giữ gió lặng của phát đã bắn. Phát hai ra ngoài sân, đường đã bay đổi, và không có hiệu ứng va chạm giả. Cả hai phát qua cột khí: lớp PNG riêng, nhãn trong sân và chú thích còn nguyên. Kịch bản này chỉ phục vụ kiểm khả năng quan sát sau bài thử có bấm giờ; không dạy trước người mới, không chứng minh người chơi hiểu gió.

Node 24.22.3/JSDOM 26.1.0, RAF mô phỏng. 33 PNG nhúng khớp byte nguồn, **6/6** kiểm theo trạng thái (thường và giảm chuyển động). Đối chứng đổi ảnh phải thành trái còn **4/6**, bỏ raster cột khí còn **0/6**, trong cả hai trường hợp giữ bộ tài nguyên nhúng nguyên vẹn. HTML gốc SHA256 `e0a9c2307b8c6a084f002304a69189490c49f3b0095143f8b627188bb5225693`. Không đổi engine, điều khiển, tài nguyên, sảnh hoặc điều kiện mở Mốc B. Chưa xác minh mắt thấy trên trình duyệt/điện thoại thật, trình đọc màn hình hay người chơi mới.

```sh
node prototypes/sky-artillery/tools/build-pixel-offline.mjs prototypes/sky-artillery /tmp/phao-dai-gio.html
SKY_JSDOM=/duong/dan/jsdom/lib/api.js node prototypes/sky-artillery/tools/verify-wind-raster.cjs /tmp/phao-dai-gio.html prototypes/sky-artillery
```
