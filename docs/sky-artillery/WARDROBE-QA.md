# Pháo Đài Gió · Tủ đồ online · 03/12/2026

Nhánh `codex/sky-artillery-wardrobe` tiếp từ `471c036`. Tủ đồ dùng hồ sơ của [phòng riêng và Ghép nhanh 1v1–4v4](ONLINE-FORMATS-QA.md). [Tên và màu vệt đạn](MATCH-PROFILES-QA.md).

## Cách thử

1. Chạy `node prototypes/sky-artillery/online-server.mjs` rồi mở `http://127.0.0.1:3000/` trong hai phiên độc lập. Chọn **Online → Hồ sơ trận → Tủ đồ** và phối **Cánh Đồng**, **Chim Giấy**, **Nòng Rạng Đông**, **Áo Rạng Đồng**. Đổi từng ô về **Mặc định** để thấy ảnh xem trước đổi đúng phần đó.
2. Bấm **Lưu hồ sơ**. Tạo phòng, mời người thứ hai và thử phối đồ khác cho Đội Mây. Thu gọn hồ sơ để xem bộ đồ đã lưu cạnh tên ở danh sách phòng.
3. Sẵn sàng và vào trận. Ở Xưởng Mái Nổi, bắn **Pháo Hạt Gió 45° / 65%** gây 34 sát thương. Tải lại trang người thứ hai để kiểm ngoại hình, HP và lượt. Bật **Giảm chuyển động** để pet đứng yên.

## Dữ liệu và tài nguyên

- Bốn ô phối độc lập. Máy chủ nhận các mã đồ trong danh sách, khóa bộ đồ đã lưu khi bắt đầu và giữ qua tải lại, đổi ghế trong phòng hay quay lại hàng chờ. Đổi đồ khi đếm ngược mở lại phòng và yêu cầu người đổi sẵn sàng lại.
- Bản thử lưu lựa chọn trong trình duyệt. Hồ sơ cũ chưa có ô nào sẽ dùng bộ mặc định. Ngoại hình chỉ ở lớp vẽ, các dữ liệu lượt, hitbox, điểm chân, góc bắn và sát thương dùng bộ luật hiện tại.
- Các lớp lấy từ ba PNG RGBA 64×64 Rạng Đồng đã có từ `4b44345`. Mặt và dấu đội dùng sprite Lá/Mây gốc. Cánh nằm phía sau thân, áo và nòng phủ đúng vùng, pet có nhịp lơ lửng. Trình duyệt dùng sprite đội nếu lớp trang trí không tải được. [Sprite nguồn](../../prototypes/sky-artillery/pixel/characters/la-rang-dong/idle.png).

## Kiểm thử

Studio Game UI/UX và QA & Playtest. Graphify trong prototype theo `normalizeMatchProfile`, `playerMarkup` và `renderSeats`, sâu 1. Kiểm mã đồ không hợp lệ, nhập hồ sơ cũ, đổi đồ khi đếm ngược, giữ đồ qua đổi đội và phát bắn khớp mô phỏng gốc.

- **103/103 ca module**, **21/21 ca Chromium cục bộ**, gồm đấu bot và 1v1 với mạng tắt. HTML nhúng 35 PNG, build lặp lại đúng byte, qua năm script kiểm.
- **15/15 ca Chromium online, 2/2 ca WebKit chọn lọc**. Cả hai kiểm 1v1 với bốn ô ở 320×568, ảnh xem trước, đồng bộ, tải lại và giảm chuyển động. Ca 4v4 dùng tám bộ phối, chơi đủ bốn vòng và kiểm nút **Bắn** hiện trọn ở 320×568. Ảnh `wardrobe-preview-320.png`, `wardrobe-room-320.png`, `wardrobe-arena-320.png` và `online-4v4-arena-320.png`.
- Bản thử Cloud hiển thị hai bộ đầy đủ ở 1366×768 và 390×844. Kiểm chặn tải PNG Rạng Đồng mà sprite Lá/Mây vẫn có, và kiểm máy chủ giữ bộ đồ của cả hai người sau phát bắn gây 34 sát thương.

Còn lưu hồ sơ theo tài khoản, nghiệm thu trên thiết bị thật và đo FPS trên Android tầm thấp. [Lộ trình](PLAN-v0.2.md).
