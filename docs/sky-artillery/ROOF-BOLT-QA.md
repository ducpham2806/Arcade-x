# Pháo Đài Gió · Bulông Tách Mái · 03/12/2026

Nhánh `codex/sky-artillery-roof-bolt` tiếp từ `517d0c6`. Bến Mây Vỡ có hai tấm sàn nứt dưới chân pháo và hai mái chắn treo giữa sân. [Kịch bản Bình Xung Mây phá mái](CLOUD-PIER-QA.md).

## Cách thử

1. Vào **Phòng chờ → Bản đồ → Bến Mây Vỡ**, chọn **Bulông Tách Mái** làm vũ khí phụ của Đội Lá rồi bắt đầu trận. Phòng riêng online có cùng lựa chọn. [Chọn vũ khí trước trận](LOADOUT-QA.md).
2. Lượt đầu gió lặng, Đội Lá chọn **Vũ khí → Bulông Tách Mái**, ngắm **45° / 74%**. Sàn phải vỡ, Đội Mây rơi từ độ cao chân 392 xuống 448 và vẫn có 100 HP. Bộ đếm hiện **Sàn yếu 1/2**, hai mái giữa sân vẫn nguyên.
3. Lượt kế, Đội Mây chọn **Pháo Hạt Gió**, bắn **45° / 76%**. Đạn rời nòng ở vị trí mới, trúng Đội Lá mất 34 HP. Tải lại khi chơi online giữ độ cao sau khi rơi. Đấu lại dựng lại hai sàn.

## Luật và hiển thị

- Mỗi đội có hai Bulông riêng. Đạn đạt 95% tốc độ gốc của Pháo Hạt Gió, gây 24 sát thương trực tiếp hoặc tối đa 18 sát thương lan trong bán kính 56. Một phát chạm trực tiếp chỉ phá tấm được đánh dấu mà nó gặp. Sàn sập không trừ HP. Bình Xung Mây vẫn phá được mái treo.
- Trạng thái trận ghi tấm đã phá, số đạn còn lại và tọa độ hai pháo. Tọa độ sau khi rơi được dùng cho đường ngắm, phát bắn, va chạm và cách bot chọn góc.
- Bulông có vệt đồng, sóng nổ và mảnh gỗ ở điểm vỡ. Pháo rơi theo hiệu ứng mặc định. Chế độ giảm chuyển động và tải lại phòng hiển thị thẳng vị trí đã hạ.

## Kiểm thử

Studio Game Designer, Game Feel và QA & Playtest. Graphify AST trong prototype theo `positionsFor`, `resolveTurn` và `playerMarkup` ở độ sâu 1.

- **84/84 ca module**, gồm sát thương, đạn riêng, hai sàn, phát bắn sau khi rơi, bot, đổi lượt do hết giờ, đấu lại và trạng thái máy chủ.
- **21/21 ca Chromium** cho sân và HTML offline, **8/8 ca Chromium** online. **3/3 ca WebKit** chọn lọc cho chuyển động và sân, **2/2 ca WebKit** online chọn lọc. Hai phiên online nhận cùng độ cao và sát thương sau khi người chơi tải lại.
- Năm script kiểm HTML qua. Hai lần build khớp byte, nhúng 35 PNG. Ảnh `roof-bolt-drop-320.png` kiểm vị trí pháo và cụm điều khiển ở 320×568.

Còn thử cách đọc vết nứt và cân bằng vũ khí với người chơi thật trên điện thoại và MacBook. [Mốc C](PLAN-v0.2.md).
