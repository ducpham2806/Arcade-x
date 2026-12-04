# Pháo Đài Gió · Chọn vũ khí phụ · 03/12/2026

Nhánh `codex/sky-artillery-loadout` tiếp từ `c1c25a2`. Trong phòng chuyền máy, đấu bot và online 1v1, mỗi người có Pháo Hạt Gió và hai phát của một vũ khí phụ đã chọn. Bình Xung Mây là lựa chọn mặc định. Ống Mũi Diều hữu ích cho đường bắn nhanh ở góc thấp, còn Bulông Tách Mái có thể đổi địa hình Bến Mây Vỡ. [Sàn sập](ROOF-BOLT-QA.md).

## Cách thử

1. Mở **Phòng chờ**, chọn **Ống Mũi Diều** cho Đội Lá và **Bình Xung Mây** cho Đội Mây. Đổi đội để thấy lựa chọn đi theo người chơi.
2. Cho cả hai bấm **Sẵn sàng** rồi **Vào trận**. Đổi một vũ khí lúc đếm ngược. Phòng dừng đếm và chỉ người vừa đổi cần xác nhận lại.
3. Sau khi vào trận, nút **Vũ khí** chỉ hiện Pháo Hạt Gió và vũ khí phụ của người đang bắn. **Thử lại cùng điều kiện** giữ lựa chọn và nạp lại hai phát. Vào **1v1** từ **Luyện bắn** để thử cả kho vũ khí.

Trong **Đấu với bot**, người chơi dùng vũ khí đã chọn cho Đội Lá. Phòng báo vũ khí của bot theo sân. Xưởng Mái Nổi dùng Bình Xung Mây, Hẻm Cánh Diều dùng Ống Mũi Diều và Bến Mây Vỡ dùng Bulông Tách Mái.

Trong phòng online riêng, mỗi phiên chỉ đổi được vũ khí của mình. Hai người đều thấy vũ khí của đối phương. **Ghép nhanh** lấy lựa chọn trước khi vào hàng chờ để giữ luồng bắt đầu tự động. Máy chủ từ chối lệnh chọn vũ khí giữa trận và phát bắn dùng vũ khí ngoài bộ đã khóa. Tải lại giữ đúng lựa chọn và đạn còn lại, còn đấu lại cho phép đổi lựa chọn trong phòng.

## Kiểm thử

Studio Game Designer, Game UI/UX và QA & Playtest. Graphify AST trong prototype theo `beginMatch` và `availableWeapons` ở độ sâu 1.

- **86/86 ca module**, gồm lựa chọn đi theo người khi đổi đội, xác nhận lại, từ chối phát bắn ngoài bộ, ghép nhanh, nạp lại sau đấu lại.
- **21/21 ca Chromium** cục bộ và **9/9 ca Chromium** online. **4/4 ca WebKit** cục bộ và **3/3 ca WebKit** online chọn lọc. Khi tải lại phòng, phản hồi thăm dò từ trang cũ được bỏ qua. Hai phiên vẫn nhận đúng số đạn và trạng thái sàn.
- Hai lần build HTML khớp byte, nhúng 35 PNG và qua năm script kiểm gói. Ảnh `bot-room-320x568.png` và `loadout-private-320.png` kiểm hai bộ chọn, nút bắt đầu, trạng thái sẵn sàng và tên vũ khí trên khung hẹp.
- Máy chủ preview nhận hai lựa chọn khác nhau, hủy đếm ngược khi khách đổi vũ khí, từ chối phát bắn ngoài bộ và trả cùng số đạn cho hai phiên.

Còn thử cân bằng với người thật trên MacBook và điện thoại, sau đó mở phòng 2v2 theo Mốc C. [Lộ trình](PLAN-v0.2.md).
