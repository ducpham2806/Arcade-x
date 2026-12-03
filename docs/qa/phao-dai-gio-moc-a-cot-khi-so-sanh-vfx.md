# Pháo Đài Gió · Phân biệt đường so sánh cột khí với va chạm thật · 03/12/2026, 23h ICT

Kiểm kỹ thuật trên prototype Mốc A ngoại tuyến, cây `b78fb39dcd9cc905f7a5b565744470e132671a08` (commit `f66904749f75bd22dab3b992658ff66a47b198fc`). Vai trò Art/Animation/VFX và QA: tra Master Router (Web thuần), Create Game Assets và QA & Playtest. Graphify, PixelFX và Agent Sprite Forged không có CLI ở môi trường này; đối chiếu mã hẹp, Git blob và DOM. Không tạo thêm asset: đủ bộ raster hiện hành cho phép kiểm Mốc A; chưa mở art Mốc B.

**Tình huống:** bắn ấm một phát chạm nền trong Luyện bắn để bước sang gió phải +2. Chọn bài **Cột khí**, chỉnh 35°/68% trong game. Nét đậm dự báo chạm sàn; nét nhạt giữ gió phải +2 nhưng bỏ riêng cột khí nên dự báo trúng bia. Nếu bỏ cả gió ngang, so sánh lại thành chạm sàn, nên fixture này bắt được việc vô tình dùng đường gió lặng.

- **Asset:** lớp cột khí dùng byte gốc `map/03-draft-column.png` ở dưới lớp động của sân. Dấu gió phải và gió lặng đúng PNG. Ghim 33 PNG/2 metadata theo cây Git; HTML có đúng 33 PNG nhúng byte khớp nguồn.
- **Animation/VFX:** đủ chuyển động, đạn thật đi qua vùng cột khí trong khi hai đường dự báo tạm ẩn; giảm chuyển động không hiện đạn đang bay. Cả hai đều dùng Hạt Gió ở điểm chạm sàn, không dùng Đồng Phách từ dự báo trúng; atlas và PNG tĩnh đúng byte, ảnh tĩnh có giới hạn 160 ms. Hai bên giữ 100 HP, một lần tăng lượt. Lịch sử lưu đường bay thật và gió phải +2. Thử lại dọn đường cũ/cue nhưng giữ bài Cột khí; callback cũ không vẽ lại hoặc chốt lượt.
- **Kết quả:** 14/14 ca (7 mỗi chế độ), Node 24/JSDOM 26.1.0, RAF/timeout mô phỏng. Đối chứng bỏ gió khỏi nét nhạt: 12/14; đối chứng hiện Đồng Phách mỗi khi qua cột: 12/14; cả hai thao tác trên HTML tạm, không đổi PNG hay engine. HTML gốc SHA256 `44a5bc93ff8c6e1f0b5b6658e91634876f9e23d79d39f007e698a6e752817d2e`.

```sh
node prototypes/sky-artillery/tools/build-pixel-offline.mjs prototypes/sky-artillery /tmp/phao-dai-gio.html
SKY_JSDOM=/duong/dan/jsdom/lib/api.js node prototypes/sky-artillery/tools/verify-column-lesson-art-23h.cjs /tmp/phao-dai-gio.html prototypes/sky-artillery
```

Chỉ xác minh DOM/timing và dữ liệu kết quả trên đầu vào thật của prototype; không đại diện cho ảnh kết xuất native/GPU, điện thoại, trình đọc màn hình hay người chơi mới. Không sửa gameplay, asset, runtime, catalog hoặc đích phát hành. Quy trình thử với người mới và điều kiện mở Mốc B giữ nguyên; không có deploy hoặc nghiệm thu.
