# Pháo Đài Gió · Bến Mây Vỡ · 03/12/2026

Nhánh `codex/sky-artillery-cloud-pier` từ `5be68c0`. Sân thứ ba có sàn gỗ và hai mái chắn treo đối xứng. Chọn sân trong phòng chuyền máy, đấu bot hoặc phòng riêng online. Ghép nhanh dùng Xưởng Mái Nổi như trước.

Báo cáo ghi bản đầu của sân. Bản kế tiếp bổ sung sàn sập và giữ kịch bản phá mái bên dưới. [Kiểm Bulông Tách Mái](ROOF-BOLT-QA.md).

## Luật và cách thử

- Hai mái nằm giữa bến, mỗi tấm rộng 72 và cao 34 đơn vị sân. Va chạm sử dụng cùng hình chữ nhật với phần mái hiển thị. Sàn và chỗ đứng của hai đội là phần cố định.
- Bình Xung Mây chạm trực tiếp sẽ phá đúng tấm bị chạm, tiêu một phát và dừng tại mái. Phát này không gây sát thương lan tới đội đối phương. Pháo Hạt Gió và Ống Mũi Diều dừng khi chạm mái. Sau khi tấm vỡ, phát sau có thể bay qua phần vừa mở.
- Mở **Phòng chờ → Bản đồ → Bến Mây Vỡ**. Gió lặng ở hai lượt đầu. Cả hai đội lần lượt bắn **Bình Xung Mây, 27° / 93%**. Mỗi bên phá tấm gần mình. Đến lượt 3 với gió sang phải 1, Đội Lá dùng phát đạn mây còn lại ở **27° / 88%** để trúng trực tiếp 24 HP.
- Khoảng trống, số đạn và HP được tính trong cùng trạng thái trận của máy chủ. Tải lại giữ mái đã vỡ. Đấu lại dựng đủ hai tấm. Bot ngắm dựa trên mái còn lại.
- Nền pixel `pixel/map/cloud-pier.png` 480×240 được vẽ bởi `tools/draw-cloud-pier.py`, lấy tọa độ sàn và mái từ cấu hình engine. Các tấm còn nguyên vẽ ở lớp riêng. Khi vỡ hiện mảnh vụn, và tùy chọn giảm chuyển động vẫn bỏ chuyển động của hiệu ứng.

## Kiểm thử

Studio Level Design, Game Feel và QA & Playtest, vai trò thiết kế màn và QA Lead. Graphify AST trong prototype, theo `resolveTurn`, `renderArenaCover` ở độ sâu 1. Ảnh `cloud-pier-intact-320.png` và `cloud-pier-break-320.png` kiểm hình mái và điểm tác động trong HTML offline. Còn kiểm với người chơi thật và thử chỗ đứng có thể phá bằng Bulông Tách Mái.

- **81/81 ca module**, năm script kiểm HTML, hai lần tạo HTML khớp byte và chứa 35 PNG.
- **20/20 ca Chromium** cho sân và HTML offline. **3/3 ca WebKit chọn lọc** cho chuyển động và hai sân mới. Bến Mây Vỡ qua kịch bản hai phát phá mái, phát tiếp theo trúng và đấu lại dựng mái.
- **7/7 ca online Chromium** và **2/2 ca online chọn lọc WebKit**, gồm Hẻm Cánh Diều và Bến Mây Vỡ. Hai phiên kiểm cùng trạng thái sau mỗi phát và sau tải lại.
