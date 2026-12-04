# Pháo Đài Gió · Hẻm Cánh Diều · 02/12/2026

Nhánh `codex/sky-artillery-kite-ravine` từ `a82b593`. Trong **Phòng chờ → Bản đồ**, chọn sân rồi bấm **Đấu với bot** hoặc xác nhận sẵn sàng cho 1v1 chuyền máy. Trong phòng riêng online, chủ phòng chọn sân và cả hai thấy cùng ảnh xem trước. Đổi sân hủy đếm ngược và yêu cầu sẵn sàng lại. Máy chủ khóa bản đồ khi trận bắt đầu và giữ lựa chọn khi đấu lại.

## Địa hình và đường bắn

- Hai đội đứng trên sườn cao y=326, hai bậc giữa hạ dần tới đáy hẻm y=426. Kích thước thế giới 960×480. Quỹ đạo, điểm va chạm, vị trí nhân vật và bot dùng dữ liệu của cùng sân.
- Hẻm dùng gió ngang theo vòng, chu kỳ 0, +3, −3, +2, −2. Hai lượt trong vòng dùng cùng gió. Lực gợi ý mở màn là 73% ở góc 45°.
- Ở mỗi mức gió, quét 7.100 tổ hợp góc và lực mỗi đội. Mỗi đội có từ 160 đến 341 tổ hợp trúng. Đảo đội và đảo gió cho kết quả đối xứng. Bên thuận gió có biên lực rộng hơn. Ví dụ ở 45° khi gió +3, Đội Lá trúng từ 61% tới 64%, Đội Mây trúng từ 85% tới 87%.
- Pixel art nền được vẽ bằng `tools/draw-kite-ravine.py` và xuất ra `pixel/map/kite-ravine.png` 480×240. Script lấy mép địa hình trực tiếp từ engine. Có thể tạo lại bằng Node và Python Pillow. Xưởng Mái Nổi vẫn là sân cho các bài tập và ghép nhanh.

## Kiểm thử

Studio Level Design và QA & Playtest, vai trò thiết kế màn và QA Lead. Graphify AST trong prototype theo `simulateShot`, `beginMatch`, `mountLocalRoom`, sâu 1. Kiểm ảnh chạy ở 320×568 và máy tính. Thử người thật để đo lợi thế theo lượt và độ dễ đọc gió mạnh còn chờ.

- **69/69 ca module**, năm script kiểm HTML, 34 PNG, hai gói offline khớp byte.
- **17/17 ca Chromium** cho điều khiển, sân, phòng chờ và HTML offline. **3/3 ca WebKit chọn lọc** cho khung 320×568, chuyển động mặc định và Hẻm Cánh Diều. Tệp offline thực hiện hai phát trúng đối xứng, thấy gió +3, đấu lại trên cùng sân rồi vào đấu bot.
- **4/4 ca online trên Chromium và lượt kiểm lại WebKit.** Kiểm chủ phòng chọn sân, hai máy thấy cùng ảnh, hai phát trúng, cùng HP và giữ sân sau khi tải lại. Lượt WebKit đầu có một lỗi fetch lúc tải lại, ca chạy riêng và toàn bộ lượt kiểm lại đều qua.
- Ảnh `kite-ravine-mobile.png` chụp từ HTML offline và `kite-ravine-online-desktop.png` chụp ở trận online. Hai ảnh kiểm mép địa hình, sprite, HUD và đường đạn dùng `engine.mjs`, `ui.mjs`, `style.css` và raster của sân.
