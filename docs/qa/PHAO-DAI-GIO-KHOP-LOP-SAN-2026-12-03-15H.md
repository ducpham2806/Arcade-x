# Pháo Đài Gió · Rà lớp ảnh và địa hình Xưởng Mái Nổi · 15h 03/12/2026

Phạm vi Mốc A ngoại tuyến, không sửa bộ 33 PNG, mô phỏng, hoạt ảnh hay VFX đã duyệt. Kiểm thứ tự, điểm neo và kích thước năm lớp raster thực trong HTML đóng gói; đối chiếu độ che phủ của bầu trời, hình cột khí, đường viền gò/sàn và trang trí nền với hệ tọa độ của cảnh. Không thay ảnh đã duyệt để khớp một phép thử.

Tiêu chí: lớp nền đến lớp trang trí đúng thứ tự sau khung cảnh và trước nhân vật/hiệu ứng; cột khí không lệch một pixel nguồn; đường viền địa hình không lệch quá nửa pixel nguồn theo phương dọc ở tâm từng cột. Điểm chân hai bên vẫn ở sàn; ảnh trang trí không lấn vùng phía trên sàn/gò. Chạy trên HTML thật với JSDOM và đọc alpha PNG, không coi là ảnh GPU hay thử người chơi.

**Nền:** nhánh làm việc `13243f0ed4d1a822524d5214f776921d4bec2ae7`, tree `325049303444c92d4dddd4db2b2c5924d5e43bc0`. HTML tái tạo, SHA-256 `44a5bc93ff8c6e1f0b5b6658e91634876f9e23d79d39f007e698a6e752817d2e`.

- **7/7** trên HTML đóng gói. Năm lớp cùng 240×120, đặt phủ đúng 960×480. Cột khí ở `[112,128) × [30,100)` trên ảnh nguồn, khớp `[448,512) × [120,400)` khi so tâm ô với vùng tác dụng. Gò và sàn khớp 240 lát cắt, sai lệch dọc lớn nhất 2 đơn vị cảnh ở tâm cột; hai sườn đối xứng. Bậc trang trí nằm trong nền đặc, không nhô lên.
- **Hồi quy:** khi thực hiện một phát thấp chạm sàn, năm nút ảnh còn nguyên dưới đạn và hiệu ứng Hạt Gió; hai bên giữ 100 HP, lần bắn tăng đúng một. Ca gió/raster trước đó 6/6, atlas va chạm 4/4.
- **Đối chứng riêng:** đảo thứ tự hai lớp trên cùng 6/7; lệch lớp một pixel nguồn sang phải 6/7; dời PNG địa hình một pixel nguồn xuống dưới 5/7, tối đa lệch 6 đơn vị cảnh và sai điểm tiếp sàn. Không đưa bản đối chứng vào repo.
- Studio Art/UI Lead, Create Game Assets, QA & Playtest; đối chiếu mã hẹp `drawArena` / `groundYAt`, không cần đồ thị xuyên module. Không tìm thấy CLI Graphify; không chạy công cụ sinh PixelFX hay Sprite Forge vì bài này cần giữ nguyên asset. Không đo render GPU, FPS, thiết bị, khả năng nhận ra ranh giới bằng mắt của người chơi, hay nghiệm thu Mốc A/B.

Chạy tại gốc repo với Node 24, JSDOM 26.1 và Python 3 có Pillow (lượt này 13.0.0). Nếu Node không tự tìm thấy JSDOM, đặt `SKY_JSDOM` tới `jsdom/lib/api.js`; `SKY_PYTHON` chỉ cần nếu dùng Python khác mặc định.

```sh
proto=prototypes/sky-artillery
out="$(mktemp -d)/phao-dai-gio.html"
node "$proto/tools/build-pixel-offline.mjs" "$proto" "$out"
node "$proto/tools/verify-map-registration-15h.cjs" "$out" "$proto"
```
