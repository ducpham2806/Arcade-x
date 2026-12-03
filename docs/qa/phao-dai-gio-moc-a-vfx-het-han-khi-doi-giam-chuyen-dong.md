# Pháo Đài Gió · Không hiện lại hiệu ứng đã hết khi đổi giảm chuyển động · 04/12/2026, 03h ICT

Phạm vi: prototype Mốc A ngoại tuyến; cây trước sửa `7a02fdeb28a32d5a81670999864c5f4bc7fb243e` (checkout `82a9fa110fc2b9e7270d61d58ef35d6f79441899`). Vai trò Art/Animation/VFX và QA; Game Studio Agents Master Router (Web thuần), Create Game Assets và QA & Playtest. Graphify, PixelFX và Agent Sprite Forged không có CLI ở môi trường kiểm; đọc mã hẹp, đối chiếu byte raster, giải mã PNG bằng Pillow và kiểm lịch trình DOM bằng JSDOM/RAF mô phỏng. Không tạo ảnh mới.

**Tái hiện:** bấm Bắn trong HTML thật để chạm sàn bằng Hạt Gió hoặc trúng bia bằng Đồng Phách. Mỗi atlas có 14 ô, ô cuối hoàn toàn trong suốt. Khi bật giảm chuyển động đúng hạn cuối atlas hoặc sau hạn 23 ms nhưng trước khi callback RAF được giao, bản cũ hiện lại ảnh tĩnh có nội dung trong 160 ms. Vừa đến hạn cũng không được tạo timer mới. Bình thường nếu không thay tùy chọn thì cue dọn đúng hạn.

**Sửa:** tính ô atlas với hàm `frameAt` sẵn có trước khi xét chuyển ảnh tĩnh. Chỉ chuyển nếu atlas chưa hết hạn (`index >= 0`); nếu đã hết thì dùng nhánh dọn cũ, không khởi động timer. Đổi tùy chọn khi atlas còn chạy và bật chế độ giảm chuyển động trước phát bắn vẫn giữ nguyên ảnh tĩnh 160 ms. Không đổi dữ liệu thời lượng, tọa độ, máu, kết quả, lượt, nút hay lớp vẽ khác.

**Worker 8/12 → 12/12** trên HTML ngoại tuyến dựng từ nguồn. Hai atlas × từng trường hợp cuối hạn/trễ hạn đỏ trên bản cũ và xanh sau sửa. Hai PNG tĩnh khớp từng byte pixel RGBA với ô đã khai báo, không phải vẽ lại; 13 ô có nội dung đều chừa viền trong suốt. Ghim 35 Git blob (33 PNG + 2 metadata), 33 PNG gói đều khớp byte nguồn. Hồi quy atlas 4/4, đổi giảm chuyển động giữa cue 11/11, giữa đường bay 22/22, hiệu ứng và canh lực 20/20, đổi chế độ sau thắng 20/20, thay kích thước khi kéo 20/20. HTML trước/sau SHA256 lần lượt `44a5bc93ff8c6e1f0b5b6658e91634876f9e23d79d39f007e698a6e752817d2e` và `8d42b211448cea273a5b4565929b6c8ca3986b759cd35038d2dce9137a195706`.

```sh
node prototypes/sky-artillery/tools/build-pixel-offline.mjs prototypes/sky-artillery /tmp/phao-dai-gio.html
# Python 3 + Pillow dùng đọc PNG; SKY_PYTHON có thể chỉ executable Python.
SKY_JSDOM=/duong/dan/jsdom/lib/api.js node prototypes/sky-artillery/tools/verify-expired-impact-motion-flip-03h.cjs /tmp/phao-dai-gio.html prototypes/sky-artillery
```

Bằng chứng gồm byte raster, DOM/timing giả lập (Node 24/JSDOM 26.1.0) và dữ liệu kết quả. Chưa có bằng chứng mắt thấy khi chỉnh tùy chọn hệ điều hành, GPU, điện thoại, trình đọc màn hình hoặc người chơi mới. Giữ nguyên điều kiện mở Mốc B, không catalog hay deploy.
