# Pháo Đài Gió · Online đến 4v4 · 03/12/2026

Nhánh `codex/sky-artillery-online-formats` tiếp từ `49d7f01`. Bản thử online hỗ trợ cả bốn cỡ trận trong phòng riêng và Ghép nhanh. Phòng riêng chọn Xưởng Mái Nổi, Hẻm Cánh Diều hoặc Bến Mây Vỡ. Ghép nhanh dùng Xưởng Mái Nổi và mặc định chọn 1v1.

## Cách thử

1. Trong **Online → Cỡ phòng riêng**, chọn **4v4**, tạo phòng chọn **Bến Mây Vỡ**. Mở link mời bằng bảy phiên độc lập. Chủ phòng chỉ bắt đầu khi đủ tám người sẵn sàng.
2. Kiểm hai cột đội và tám thanh HP. Để thử thắng theo HP, người Lá 1 dùng **Pháo Hạt Gió, 30° / 77%** ngay lượt đầu trên Bến Mây Vỡ. Các lượt còn lại bắn 1%. Lá thắng **400–366 HP** cuối vòng 4.
3. Để thử **Ghép nhanh 3v3**, đánh dấu **3v3** trong **Cỡ ghép nhanh** và bỏ đánh dấu những cỡ không muốn. Sáu người cùng chấp nhận 3v3 sẽ tự đếm ngược. Có thể chỉnh góc và lực của mình trước lượt. Nút Bắn chỉ mở đúng người đang đến lượt.

## Ghế, lượt và kết thúc

- Chủ phòng riêng có thể tăng cỡ hoặc thu nhỏ khi mỗi đội vẫn đủ ghế cho số người đang có. Đổi cỡ hủy đếm ngược và yêu cầu xác nhận lại. Khi đổi đội, người chơi đi vào ghế trống hợp lệ.
- Ghép nhanh dùng chung một hàng chờ. Mỗi phiên có thể đánh dấu nhiều cỡ nhưng chỉ được xếp một ghế. Phòng 4v4 từ chối người thứ chín. Hủy và mất kết nối giữ cách xử lý đã có từ 2v2. [Quy tắc hàng chờ](QUICK-2V2-QA.md).
- 3v3 và 4v4 có 12 giây mỗi lượt và tối đa bốn vòng. Trận đổi lượt xen kẽ, bỏ qua ghế bị hạ và phân thắng thua theo HP cuối trận. Đấu lại đổi đội mở màn. Đạn không chạm đồng đội. Sàn nứt Bến Mây Vỡ ảnh hưởng đúng pháo đứng trên đó.

## Kiểm thử

Studio Backend Architect, Game UI/UX và QA & Playtest. Graphify trong prototype theo `resizeRoom`, `matchQueue` và `nextTeamTurn`, độ sâu 1.

- **101/101 ca module**. Ma trận 1v1–4v4 trong phòng riêng và Ghép nhanh đều có ca kiểm. Kiểm đổi cỡ khi đếm ngược, ghế thứ chín, ghép với nhiều lựa chọn, đi đủ lượt, đồng bộ HP và đấu lại. Trên cả ba sân, tám ghế có thể bắn trúng cả bốn đối thủ khi gió lặng. Bến Mây Vỡ giữ hiệu ứng sập sàn khi đủ tám pháo.
- **21/21 ca Chromium** cục bộ và **14/14 ca Chromium** online. **2/2 ca WebKit chọn lọc** cho Ghép nhanh 3v3 và phòng riêng 4v4. Trận 4v4 hoàn tất 32 lượt và đồng bộ kết quả cho tám phiên. Ca 3v3 kiểm chỉnh góc/lực khi chờ, khóa phím bắn sai lượt và tải lại.
- Xem ảnh `online-4v4-room-320.png`, `online-4v4-arena-320.png` và `online-4v4-result-320.png`. Preview kiểm tăng từ 3v3 lên 4v4, từ chối người thứ chín và đồng bộ phát mở màn cho tám phiên. HTML offline nhúng 35 PNG, build lặp lại đúng byte và qua năm script kiểm.

Chưa đo thời gian chờ với người chơi thật, thử trên tám thiết bị, nối danh tính và tủ đồ, hoặc duyệt hạ tầng phát hành. Phòng thử được giữ trong RAM. [Mốc C và D](PLAN-v0.2.md).
