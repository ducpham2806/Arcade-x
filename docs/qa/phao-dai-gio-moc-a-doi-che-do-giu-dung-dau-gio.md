# Pháo Đài Gió · Dấu gió và lượt đúng khi đổi chế độ giữa đường bay · 04/12/2026, 06h ICT

Mốc A ngoại tuyến, cây `a82457aa7acdc73f6f38ef58b4ec5bf1df7847fd` (checkout `9c4df225d2513940ecc2f80605850b2e26b4e29b`). Game Studio Agents Master Router/Web, Create Game Assets và QA & Playtest. Graphify, PixelFX, Agent Sprite Forged không có CLI trên máy kiểm; dùng truy vết mã hẹp, PNG gốc và DOM/RAF mô phỏng. Không dựng art mới.

Từ nút Bắn của HTML thực, tạo phát đang bay dưới gió phải +2 trong Luyện bắn rồi đổi sang 1v1; dựng riêng phát đang bay dưới gió trái −2 trong 1v1 rồi đổi sang Luyện bắn. Thử cả giữ đủ chuyển động lẫn bật giảm chuyển động ngay trước lần RAF tiếp theo. Bấm nút **chế độ đang chơi** trước: không làm mất dấu chờ, hướng gió, đạn hay callback đang chờ. Sau khi bấm **chế độ còn lại**, nội dung và ảnh HUD lập tức cùng về gió lặng và đội Lá sẵn sàng, không thừa hiệu ứng, máu trở về đúng 100/100; chữ không phụ thuộc ảnh trang trí.

Giao callback của phát cũ khi sân mới đang chờ và giao lại khi phát mới đã trúng. Callback cũ không được đổi dấu gió/lượt, thêm sát thương hay xóa Đồng Phách thuộc ván mới. Atlas hoặc PNG tĩnh đúng chế độ/tuổi thọ. Cả hai hướng phải giữ đúng bước gió/lượt kế tiếp sau phát mới. Đây là thử chuyển chế độ khi **gió không lặng**, có thay tùy chọn chuyển động và bấm lại chế độ hiện tại trước khi đổi; không lặp ca đổi chế độ sau thắng hay khung cuối atlas.

**Worker 20/20**. Hai đối chứng trên HTML tạm: bấm lại chế độ cũ reset luôn **16/20**; giữ nhầm riêng ảnh gió cũ trong chế độ mới dù chữ đã đổi **12/20**. Ghim đủ 35 Git blob gồm 33 PNG và 2 metadata, 33 PNG nhúng đúng byte gốc. HTML SHA256 `8d42b211448cea273a5b4565929b6c8ca3986b759cd35038d2dce9137a195706`.

```sh
node prototypes/sky-artillery/tools/build-pixel-offline.mjs prototypes/sky-artillery /tmp/phao-dai-gio.html
SKY_JSDOM=/duong/dan/jsdom/lib/api.js node prototypes/sky-artillery/tools/verify-weather-mode-motion-handoff-06h.cjs /tmp/phao-dai-gio.html prototypes/sky-artillery
```

Node 24/JSDOM 26.1.0, đồng hồ và tùy chọn chuyển động mô phỏng. Không thay ảnh, runtime, physics, cổng Mốc B hoặc phát hành. Chưa kiểm native/GPU, màn hình điện thoại, trình đọc màn hình hay người chơi mới.
