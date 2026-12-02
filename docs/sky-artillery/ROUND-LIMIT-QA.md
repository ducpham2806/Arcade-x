# Pháo Đài Gió · Giới hạn vòng 2v2 · 03/12/2026

Nhánh `codex/sky-artillery-round-limit` tiếp từ `e570d40`. Bốn vòng áp dụng cho phòng riêng và Ghép nhanh 2v2 trên Xưởng Mái Nổi. Mỗi vòng có tối đa bốn lượt ngắm, mỗi lượt 15 giây. Trong trận đủ bốn người, trần ngắm là bốn phút cộng thời gian đạn bay.

## Cách thử

1. Mở trận 2v2 trong bốn phiên trình duyệt. Góc trên của sân hiện **Vòng 1/4**. Vòng cuối có viền vàng và ghi **Vòng 4/4**.
2. Cả bốn người bắn với lực **1%** trong mỗi lượt để thử hòa. Khi vòng cuối khép lại, sân và phòng đều báo **Hòa trận** và tổng HP hai đội là **200/200**. Có thể để đồng hồ hết giờ để bỏ lượt.
3. Để thử thắng theo HP, cho Lá 1 bắn **Pháo Hạt Gió, 35° / 66%** ngay lượt đầu và bỏ qua những lượt còn lại. Nếu không có thêm sát thương, hai đội kết thúc ở **200/200** và **166/200**, Đội Lá thắng.

## Luật kết thúc

- Khi một đội hết pháo có thể đấu, trận kết thúc sớm. Mỗi pháo bị hạ hoặc rời trận có 0 HP và bị bỏ qua trong vòng.
- Máy chủ chấm sau khi lượt cuối đã xử lý sát thương, hồi máu và hiệu ứng. So tỷ lệ tổng HP còn lại trên tổng HP ban đầu của mỗi đội, bằng nhau thì hòa. Đồng hồ hết lượt và việc rời ghế ở lượt chốt đều có thể khép vòng.
- Kết quả lưu đến lúc đấu lại. Tải lại giữ tỷ số. Đấu lại nạp HP, đạn và bộ đếm vòng, đồng thời đổi đội mở màn. Luật kết thúc của 1v1, luyện bắn và đấu bot vẫn theo chế độ tương ứng.

## Kiểm thử

Studio Game Designer, Game UI/UX và QA & Playtest. Graphify AST trong prototype theo `nextTeamTurn`, `isMatchOver` và `roundLimitSummary` ở độ sâu 1.

- **96/96 ca module**. Kiểm khép vòng bằng phát bắn, hết giờ, rời ghế hoặc bỏ qua pháo đã rời. Kiểm lệnh bắn sau khi kết thúc, đồng bộ bốn phiên và đặt lại khi đấu lại.
- **21/21 ca Chromium** cục bộ và **12/12 ca Chromium** online. **2/2 ca WebKit** chọn lọc cục bộ và **3/3 ca WebKit** online. Ca 2v2 hòa chạy đủ 16 phát, đồng bộ tỷ số và tải lại vẫn hiện đúng kết quả.
- Ảnh `round-limit-final-round-320.png` và `round-limit-draw-320.png` kiểm vòng cuối, nút Bắn và tỷ số ở 320×568. Máy chủ preview cũng qua trận thử có phát cuối đưa Mây đến chiến thắng **200–166 HP**.
- Bản HTML offline nhúng 35 PNG, qua năm script kiểm và hai lần build khớp byte. Bộ kiểm trình duyệt qua ván 1v1, đấu bot và VFX mặc định.

Còn mở thêm sân cho 2v2, 3v3/4v4 và thử nhịp trận với bốn thiết bị thật. [Mốc C](PLAN-v0.2.md).
