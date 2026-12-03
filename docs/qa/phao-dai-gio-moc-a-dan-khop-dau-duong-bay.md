# Pháo Đài Gió · Tâm dấu đạn đi đúng đầu đường bay · 04/12/2026, 05h ICT

Mốc A ngoại tuyến, cây `8d39c1b5d4d6ff27059e1085984ae2561005def4` (checkout `b10f9651ef94933cf3aff11925d0afe9929961f4`). Asset/Animation/VFX và QA theo Game Studio Agents Master Router (Web), Create Game Assets và QA & Playtest. Graphify, PixelFX, Agent Sprite Forged không có CLI trên máy kiểm; dùng đọc mã hẹp, PNG gốc, dữ liệu đường bay và đồng hồ mô phỏng. Không đưa asset mới vào.

Từ nút Bắn thật, phát đầu Luyện bắn trúng bia, bật **Đường đạn vừa bay**, rồi bắn phát thứ hai với gió ngang +2. Mỗi ca thử sáu mốc RAF không đều từ 0 đến 719 ms. Dấu đạn dạng CSS có tâm đúng điểm cuối đường đang bay; tâm và tọa độ dấu chấm cuối trùng nhau, so với từng cặp tọa độ thật từ engine. Lịch sử và dự báo đều ẩn khi bay nhưng giữ lựa chọn hiển thị; báo cáo vẫn thuộc phát trước, HP không đổi. Khi phát thứ hai chốt, lịch sử đổi sang đường thật của phát này, dự báo dùng gió của lượt sau, chỉ tăng một lượt.

Nhánh ra ngoài sân kiểm điểm qua mép phải, khai báo cắt tràn và không có hiệu ứng va chạm giả. Nhánh chạm sàn có Hạt Gió đúng neo/atlas; giảm chuyển động dùng PNG tĩnh, không có đạn đang bay hay RAF. Cả hai giữ máu sau phát đầu. Đây là kiểm tính khớp giữa dấu đạn CSS và đầu vệt tại nhiều thời điểm, không phải đo đoạn đầu nòng hay đổi chế độ.

**Worker 22/22**. Hai đối chứng chỉ sửa HTML tạm: lấy dấu đạn chậm một điểm quỹ đạo **12/22**, hiện lịch sử cũ trong lúc bay **10/22**. Ghim 35 Git blob (33 PNG + hai metadata); đúng 33 PNG nhúng khớp byte. HTML SHA256 `8d42b211448cea273a5b4565929b6c8ca3986b759cd35038d2dce9137a195706`.

```sh
node prototypes/sky-artillery/tools/build-pixel-offline.mjs prototypes/sky-artillery /tmp/phao-dai-gio.html
SKY_JSDOM=/duong/dan/jsdom/lib/api.js node prototypes/sky-artillery/tools/verify-projectile-trace-registration-05h.cjs /tmp/phao-dai-gio.html prototypes/sky-artillery
```

Node 24/JSDOM 26.1.0, kiểm DOM/RAF mô phỏng. Không khẳng định thấy cắt tràn trên GPU, thiết bị, trình duyệt thật hay đánh giá người mới. Không đổi ảnh, runtime, gameplay, điều kiện Mốc B hay triển khai.
