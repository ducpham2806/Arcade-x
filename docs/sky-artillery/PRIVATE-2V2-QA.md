# Pháo Đài Gió · Phòng riêng 2v2 · 03/12/2026

Nhánh `codex/sky-artillery-2v2` từ `00f41e7`. **Online → Cỡ phòng riêng → 2v2 · Xưởng Mái Nổi → Tạo phòng**. Mở link mời trên ba thiết bị hoặc phiên trình duyệt độc lập. Chọn vũ khí phụ như trong 1v1 rồi xác nhận **Sẵn sàng** cả bốn ghế. Chủ phòng bấm **Vào trận**.

## Luật

- Ai cũng có thể chuyển sang ghế trống của đội kia trong phòng. Đổi đội yêu cầu xác nhận lại. Máy chủ chỉ mở trận đủ bốn ghế kết nối và sẵn sàng, và không nhận người mới giữa trận.
- Thứ tự lượt đầu là Lá 1 → Mây 1 → Lá 2 → Mây 2, mỗi lượt có 15 giây ngắm. Gió giữ nguyên trong vòng. Đạn bắn xuyên đồng đội và pháo đã bị hạ. Một phát nổ lan tác động lên đối thủ còn sống ở gần điểm chạm nhất. Giáp Tre và Rỉ Đồng tính đến hành động kế tiếp của đội đối phương.
- Khi một pháo hết HP thì bỏ qua ghế đó. Trận kết thúc khi một đội hết pháo còn hoạt động. Trong 30 giây gián đoạn, ghế giữ nguyên và đồng hồ tiếp tục chạy. Khi rời phòng hoặc hết hạn, đồng đội còn sống tiếp tục trận. Nếu chủ phòng rời, người vào sớm nhất trong số các thành viên còn lại tiếp quản.
- Đấu lại về phòng cũ, nhận lại đủ HP và đạn, đổi đội mở màn. Ghép nhanh hiện dành cho 1v1. Bộ thử 2v2 dùng Xưởng Mái Nổi.

## Kịch bản nhanh

Trong vòng đầu lúc gió lặng, Lá 1 bắn Pháo Hạt Gió **35° / 66%** trúng Mây 1. Lá 2 có thể trúng Mây 1 ở **35° / 55%**. Để thử ghế bị bỏ qua, cho Mây 1 và Mây 2 bắn lực 1% ở vòng này. Khi gió sang phải 2, Lá 1 bắn **35° / 61%** hạ Mây 1. Lượt kế sẽ đến Lá 2 và Mây 1 có thể tải lại để tiếp tục xem trận.

## Kiểm thử

Studio Backend Architect, Game UI/UX và QA & Playtest. Graphify AST trong prototype theo `beginMatch` và `nextTeamTurn` ở độ sâu 1.

- **90/90 ca module**. Cả bốn ghế có đường trúng hai đối thủ dưới đủ năm mức gió. Ca máy chủ kiểm thiếu ghế, người thứ năm, sai lượt, hết giờ, hết hạn kết nối lại và đổi chủ phòng.
- **21/21 ca Chromium** cục bộ và **10/10 ca Chromium** online. **3/3 ca WebKit** chọn lọc cục bộ và **3/3 ca WebKit** online. Bốn phiên chơi hết trận, bỏ lượt ghế bị hạ, tải lại với đúng trạng thái và đổi đội mở màn khi đấu lại.
- Ảnh `two-v-two-room-320.png` và `two-v-two-arena-320.png` kiểm bốn ghế, bốn thanh HP và nút Bắn ở 320×568. Máy chủ preview chấp nhận bốn ghế, trả cùng kết quả cho cả bốn phiên và từ chối người thứ năm.
- Bản HTML offline nhúng 35 PNG, hai lần build khớp byte và qua năm script kiểm. Trình duyệt chơi hết ván 1v1 và đấu bot khi tắt mạng, kiểm lại VFX mặc định và công tắc giảm chuyển động.

Còn ghép nhanh 2v2, thử các sân khác, giới hạn số vòng và so HP khi hết vòng, 3v3/4v4 và thử với bốn thiết bị thật. [Mốc C](PLAN-v0.2.md).
