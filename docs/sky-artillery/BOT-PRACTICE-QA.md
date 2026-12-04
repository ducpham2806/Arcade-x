# Pháo Đài Gió · Đấu bot offline · 02/12/2026

Nhánh `codex/sky-artillery-bot-practice` từ `8fb9ab6`. Trong **Phòng chờ**, chọn độ khó và **Đấu với bot**. Đội Lá của người chơi mở lượt, Bot Mây tự bắn sau nhịp ngắm. Đấu lại giữ độ khó. Mở phòng chờ hoặc ẩn tab trong lúc bot đang ngắm sẽ trì hoãn phát bắn đến khi trở lại.

Bot lấy vị trí cố định trên bản đồ, gió, cột khí, seed và số lượt. Bot dùng mô phỏng chung để chọn một góc/lực, rồi áp dụng sai số xác định theo seed trước khi bắn. Lệnh đi qua cùng bộ luật với cú bắn của người. Mức Dễ ngắm 1,35 giây và lệch tối đa 4°/8 điểm lực. Mức Tiêu chuẩn ngắm 0,8 giây và lệch tối đa 2°/3 điểm lực.

## Kiểm thử

Game Studio Game AI và QA & Playtest, vai trò Game Designer và QA Lead. Graphify AST trong prototype, seed `planBotShot`, độ sâu 1.

- 52/52 ca module. Kiểm lệnh hợp lệ và lặp lại với cùng điều kiện. Một mẫu 100 phát cho mỗi mức qua bốn seed cho 17/100 phát trúng ở Dễ và 54/100 ở Tiêu chuẩn. Đây là số đo từ mô phỏng, còn chờ người thật chơi thử độ khó.
- 13/13 ca Chromium cho sân và HTML offline. Qua lượt bot với VFX, khóa bắn khi bot ngắm, tạm dừng khi mở phòng, xóa lượt bot cũ khi đấu lại và ván đấu bot trọn vẹn khi tắt mạng. Hai bản HTML tạo ra khớp byte.
- 2/2 ca online Chromium qua sau thay đổi. WebKit kiểm menu 320×568, vào đấu bot và bot trả lượt cho người chơi.
- Trên 320 px, dãy bốn nút chế độ trước đây làm trang tràn ngang. Sau khi đổi sang lưới ở khung hẹp, menu và toàn bộ phòng chờ nằm trong khung ở Chromium và WebKit.
