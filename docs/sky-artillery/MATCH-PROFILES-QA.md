# Pháo Đài Gió · Hồ sơ trận online · 03/12/2026

Nhánh `codex/sky-artillery-match-profiles` tiếp từ `16d5810`. [Phòng riêng và Ghép nhanh 1v1–4v4](ONLINE-FORMATS-QA.md).

## Cách thử với hai người

1. Chạy `node prototypes/sky-artillery/online-server.mjs` và mở `http://127.0.0.1:3000/` trong hai phiên trình duyệt độc lập.
2. Mở **Online → Hồ sơ trận**. Một người nhập **Gió Sớm** và chọn **Lam Ngọc**, người kia nhập **Mây Nâu** và chọn **Hổ Phách**. Bấm **Lưu hồ sơ**, tạo phòng rồi vào bằng link mời. Hai người thấy tên và màu của nhau bên dưới tên đội.
3. Bấm **Sẵn sàng** rồi thử đổi tên. Người đổi xác nhận lại và chủ phòng bắt đầu. Ở sân Xưởng Mái Nổi, mở màn **Pháo Hạt Gió 45° / 65%** để thấy vệt Lam Ngọc. Khách còn **66/100 HP**. Tải lại trang khách để kiểm tên, HP và quyền bắn.

## Luật

- Tên tối đa 18 ký tự, nhận chữ tiếng Việt, số, dấu cách, chấm, gạch ngang và gạch dưới. Đầu tên phải là chữ hoặc số. Bỏ trống dùng tên đội và số ghế. Tùy chọn được lưu trong trình duyệt khi lưu hoặc vào phòng thành công.
- Có ba lựa chọn vệt đạn. **Mặc định** giữ màu theo vũ khí. **Hổ Phách** và **Lam Ngọc** đổi đường bay và quầng đuôi đạn. Luật bắn, sát thương, màu vũ khí và các dấu đội giữ cách hiển thị cũ. Ngoại hình Lá được chỉnh trong chế độ cục bộ.
- Hồ sơ đi theo người khi đổi ghế hoặc trở lại hàng chờ. Đổi hồ sơ trong phòng riêng hủy đếm ngược và bỏ sẵn sàng của người đổi. Máy chủ giữ hồ sơ đã chốt cho đến hết trận, kể cả khi người chơi tải lại.

## Kiểm thử

Studio Backend Architect, Game UI/UX và QA & Playtest. Graphify prototype theo `normalizeMatchProfile`, `beginMatch` và `renderSeats`, sâu 1.

- **103/103 ca module**. Kiểm dữ liệu nhập, đổi ghế, đổi tên, hủy đếm ngược, chốt hồ sơ, vào lại, trở về hàng chờ và so kết quả phát bắn gốc.
- **15 ca Chromium online** qua bộ kiểm hồi quy và lượt kiểm lại hồ sơ, 4v4. **Ba ca WebKit** qua hồ sơ, Ghép nhanh 3v3 và phòng riêng 4v4. Hai người thấy cùng tên, màu lúc đạn bay và HP sau tải lại. Tên ngắn đọc trọn ở 320×568. Ảnh kiểm gồm `profiles-room-320.png` và `profiles-arena-320.png`. [Kịch bản trình duyệt](../../prototypes/sky-artillery/tools/verify-online.mjs).
- **21/21 ca Chromium cục bộ**, gồm ván bot và 1v1 khi tắt mạng. WebKit qua ca VFX mặc định và tùy chọn giảm chuyển động. Gói HTML có 35 PNG, build lặp lại đúng byte và qua năm script kiểm.
- Qua kiểm API phòng 4v4 với tám hồ sơ khác nhau và hai phiên 1v1 trên bản thử Cloud, gồm phát bắn gây 34 HP sát thương. Ca trình duyệt 4v4 kiểm tám biệt danh cùng hiện trên sân ở 320×568, nút **Bắn** nằm trọn trong màn hình và cả tám người nhận kết quả cuối vòng 4.

Còn tủ đồ bốn ô, lưu hồ sơ theo tài khoản và nghiệm thu thiết bị thật. Phòng thử lưu trong RAM. [Mốc C và D](PLAN-v0.2.md).
