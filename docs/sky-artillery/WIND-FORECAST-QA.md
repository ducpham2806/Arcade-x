# Pháo Đài Gió · Dự báo gió · 03/12/2026

Nhánh `codex/sky-artillery-wind-forecast` tiếp từ `9fdbdd5`. Giữ gió chung theo vòng và báo trước để người chơi canh góc, lực cho lượt kế tiếp. [Lộ trình Mốc C](PLAN-v0.2.md).

## Cách thử

1. Mở **Phòng chờ → Bản đồ → Hẻm Cánh Diều** và giữ **Gió ngang → Theo bản đồ**. Vào 1v1 chuyền máy hoặc đấu bot. Vòng đầu gió lặng và góc phải sân báo **Gió vòng sau: → phải 3**. Qua lượt thứ hai, gió chuyển phải 3 và dự báo chuyển trái 3.
2. Chọn **Bình lặng** nếu muốn giữ gió ngang bằng 0. Cột khí Xưởng Mái Nổi vẫn nâng đạn. Có thể dùng cùng 45° / 65% cho hai phát mở màn ở sân này.
3. Trong phòng riêng online, chủ phòng chọn **Gió ngang**. Nếu đổi trong lúc đếm ngược, cả phòng xác nhận sẵn sàng lại. Tải lại giữa trận để kiểm gió hiện tại và dự báo. Ghép nhanh giữ gió chuẩn của sân.

## Luật và kiểm thử

- Dự báo đọc cùng chuỗi gió với bộ mô phỏng. Tất cả người chơi dùng một hướng và mức gió trong vòng. Dự báo ẩn ở sân luyện bắn, khi trận kết thúc hoặc vòng cuối của 2v2–4v4. Góc ngắm khi đấu tiếp tục chỉ hiện đoạn đầu đường đạn.
- Studio Game Design, Game UI/UX và QA & Playtest. Graphify prototype theo `windFor`, `nextTeamTurn` và `mountLocalRoom`, sâu 1. Module kiểm ba sân, bốn cỡ, hai lựa chọn, khóa quyền chủ phòng và giữ tùy chọn khi chơi lại.
- Kiểm thực tế trên Chromium và WebKit với Hẻm Cánh Diều, phòng Bình lặng có tải lại, 4v4 và bản HTML offline. Ảnh `calm-wind-online-320.png` và `bot-room-320x568.png` cho thấy dự báo, hai tùy chọn phòng và nút chơi ở 320×568.
- Qua **106 ca module**, **19 ca online và 22 ca cục bộ trên Chromium** tính gộp bộ hồi quy và ca kiểm lại. WebKit qua ba ca online chọn lọc và hai ca cục bộ. Bản HTML nhúng 35 PNG, lặp lại đúng byte và qua năm script kiểm. Hai phiên trên bản Cloud vẫn gió lặng và có 66/100 HP mỗi bên khi sang vòng hai.

Còn thử khả năng đọc gió với người chơi mới, cân bằng trên thiết bị thật và duyệt beta. [Tiêu chí](PLAN-v0.2.md).
