# Pháo Đài Gió · Dấu lượt và gió ở màn hẹp / khi bỏ trang trí · 04/12/2026, 10h ICT

Mốc A ngoại tuyến, tree `f07d5e3247d2a3d5907f2b704874056ff5c52fb7` (checkout `435c8ec3eafe669d332ac9969c3a3eb6d35ef9fc`). Game Studio Agents Master Router / Web (`4bb7c55e`), Create Game Assets và QA & Playtest. Scope Art/UI/animation; Graphify, PixelFX và Agent Sprite Forged không có CLI, dùng đối chiếu stylesheet/DOM và PNG gốc.

Kiểm khai báo CSS tại 320, 450, 451 và 960: đến 450px dùng khung lượt 22×22, gió 29×20; từ 451px dùng 28×28 và 35×24. Cả hai giữ khai báo `object-fit: contain`, không bắt con trỏ, chữ bên cạnh tách riêng. JSDOM không tự nội suy media query nên script lấy đúng rule từ bản đóng gói và áp trong cảnh giả lập, không đo bề rộng kết xuất. Chiếu thêm quy tắc màu hệ thống: ẩn glyph trang trí, **không ẩn chữ lượt hay gió**.

Từ HTML thật, chơi 1v1 cho Lá và Mây thắng riêng, thử đủ và giảm chuyển động. Đòn cuối dưới gió trái −2 dùng glyph chờ/gió đúng PNG đồng thời còn chữ chỉ trạng thái trong lúc bay hoặc sau khi thắng; không phụ thuộc icon, không đổi HP do chiếu rule. **Thử lại** phục hồi gió lặng, lượt đầu và HP sạch, cả khi glyph bị ẩn. Đây là kiểm ranh CSS/khả năng đọc trạng thái ở lúc kết thúc, không lặp toàn chu kỳ wind hoặc thưởng thắng.

**Worker 16/16**. Đối chứng HTML tạm: đổi ngưỡng kích cỡ 450 xuống 449px **6/16**; ẩn chữ gió cùng icon ở chế độ màu hệ thống **6/16**. 35 Git blob gốc (33 PNG + 2 metadata); đủ 33 PNG nhúng đúng byte. HTML SHA256 `8d42b211448cea273a5b4565929b6c8ca3986b759cd35038d2dce9137a195706`.

```sh
node prototypes/sky-artillery/tools/build-pixel-offline.mjs prototypes/sky-artillery /tmp/phao-dai-gio.html
SKY_JSDOM=/duong/dan/jsdom/lib/api.js node prototypes/sky-artillery/tools/verify-hud-raster-media-states-10h.cjs /tmp/phao-dai-gio.html prototypes/sky-artillery
```

Node 24/JSDOM 26.1.0; thử khởi động Chromium nhưng máy kiểm thiếu binary. Chưa thấy kích thước thật, màu hệ thống thật, GPU/máy người chơi, trình đọc màn hình hoặc thiết bị. Không đổi PNG, runtime, CSS, gameplay, điều kiện Mốc B hay phát hành.
