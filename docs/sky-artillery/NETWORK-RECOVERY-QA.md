# Pháo Đài Gió · Khôi phục cú bắn online · 03/12/2026

Nhánh `codex/sky-artillery-network-recovery` tiếp từ `fbabd09`. Áp dụng cho phòng riêng và Ghép nhanh 1v1–4v4. [Tủ đồ](WARDROBE-QA.md), [bốn vòng](ROUND-LIMIT-QA.md).

## Cách chơi khi mạng chập chờn

- Khi bảng lượt hiện **Nối lại…**, nút **Bắn** tạm khóa. Khi có phản hồi, game đồng bộ HP, lượt và đồng hồ từ máy chủ. Ghế có thể khôi phục trong 30 giây, đồng hồ lượt vẫn chạy theo máy chủ.
- Nếu máy chủ đã nhận lệnh, game báo **Máy chủ đã nhận phát bắn**. Nếu lệnh chưa tới và vẫn đúng lượt đã bấm, game gửi lại một lần với cùng góc, lực, vũ khí và mã lệnh. Nếu đã qua lượt, game bỏ lệnh cũ. Lượt vẫn còn sau lần gửi lại thất bại thì người chơi có thể bấm bắn lại.
- Mã xác nhận chỉ hiện trong trạng thái trả cho ghế đã bắn. Gửi lặp cùng mã, ván và lượt trả về trạng thái hiện tại, tránh trừ HP hoặc tiêu đạn lần hai. Lệnh cũ hết hiệu lực ở ván mới. Tải lại trang lấy trạng thái máy chủ, lệnh chưa gửi từ trang cũ không được phát lại.

## Kiểm thử

Studio Backend Architect và QA & Playtest. Graphify prototype theo `runAction`, `poll` và `command`, sâu 1.

- Ca `shot recovery acknowledges a lost response` chuyển cú bắn thật cho máy chủ rồi giả lập lỗi 502. Ca `shot recovery resends a dropped request once` chặn lệnh đầu. Cả hai mô phỏng thêm 650 ms khi đọc trạng thái. Hai phiên cùng về lượt 2 và cùng thấy **100–66 HP**, nút Bắn chỉ mở cho Đội Mây. Ca thứ hai kiểm lần gửi lại giống từng trường của lệnh đầu. [Kịch bản Playwright](../../prototypes/sky-artillery/tools/verify-online.mjs).
- Ca kết nối lại sau khi hết lượt cắt mạng ngay lúc gửi lệnh và giữ ngắt khi máy chủ hết giờ. Cả hai người về lượt 2 với nguyên HP và trình duyệt giữ đúng một lần gửi.
- Ảnh `network-reconnecting-390.png` ghi trạng thái nối lại 390×844. Module kiểm mã sai, phạm vi riêng của ghế, gửi trùng sau khi người kia đã bắn, nhận lại trạng thái kết thúc và loại lệnh ván trước.
- Bản Cloud thử gửi trùng một phát thật, cả hai phiên cùng thấy **100–66 HP**. **104/104 ca module, 21/21 ca Chromium cục bộ**. Bản HTML qua năm script kiểm và lặp lại đúng byte.
- **17/17 ca online Chromium** trong bộ hồi quy, thêm ca hết lượt chạy riêng. WebKit qua cả ba ca khôi phục và trận 4v4 đủ bốn vòng.

Còn thử trên thiết bị thật, mạng di động và kiểm nhận kết quả khi ứng dụng bị đưa xuống nền. [Tiêu chí phát hành](PLAN-v0.2.md).
