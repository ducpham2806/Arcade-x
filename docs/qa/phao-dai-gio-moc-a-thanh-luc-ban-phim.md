# Pháo Đài Gió · Thanh lực hiển thị đúng từ lúc giữ Space đến lúc thả · 04/12/2026, 07h ICT

Mốc A ngoại tuyến, cây `5d36f5e282a95cb1e8fc270c9da4498394997c97` (checkout `6ec41b3284c1b11df2a98d70176e1c6fad6e4d11`). Asset/Animation/VFX và QA theo Game Studio Agents Master Router/Web, Create Game Assets và QA & Playtest. Graphify, PixelFX và Agent Sprite Forged không có CLI ở máy kiểm; dùng CSS/DOM của HTML thật, kiểm byte ảnh và đồng hồ mô phỏng.

Từ Luyện bắn (Lá Rạng Đông) và lượt Mây trong 1v1, kiểm riêng chế độ đủ/giảm chuyển động. Đúng ba raster PNG nền thanh/lực thường/đang canh lực trong CSS đóng gói; vạch và núm đọc cùng biến `--fill`. Thanh trang trí ẩn với trình hỗ trợ, số vẫn có chữ bên ngoài. Giữ Space: lấy mẫu từ 0 đến 1900 ms, phần trăm trên thanh, số bên cạnh, giá trị thanh trượt và aria đồng bộ; đạt tối đa 100% rồi đứng, không tự bắn hoặc làm sáng VFX. Đủ chuyển động chỉ đội đang canh lực vào tư thế lấy đà; giảm chuyển động dùng ảnh chờ.

Esc hoặc nhả sớm ở 119 ms trả về lực đặt trước 57%, không sinh đạn. Đúng 120 ms, khi vẫn giữ lực hiển thị 11% kèm ảnh đang canh; chỉ khi nhả mới trở về mẫu thường, chốt một Hạt Gió chạm sàn, không đổi HP hay tính thêm lượt do phím lặp. Đối chiếu ảnh tĩnh trong giảm chuyển động với byte PNG gốc.

**Worker 24/24**. Hai đối chứng trên HTML tạm: khóa riêng `--fill` ở 99 trong khi số vẫn đạt 100 **20/24**; liên kết nhầm ảnh lấp lực thường vào trạng thái đang giữ **20/24**. Ghim 35 Git blob gồm 33 PNG và 2 metadata; đủ 33 ảnh nhúng khớp byte. HTML SHA256 `8d42b211448cea273a5b4565929b6c8ca3986b759cd35038d2dce9137a195706`.

```sh
node prototypes/sky-artillery/tools/build-pixel-offline.mjs prototypes/sky-artillery /tmp/phao-dai-gio.html
SKY_JSDOM=/duong/dan/jsdom/lib/api.js node prototypes/sky-artillery/tools/verify-charge-raster-keyboard-07h.cjs /tmp/phao-dai-gio.html prototypes/sky-artillery
```

Node 24/JSDOM 26.1.0: xác minh khai báo CSS, DOM và thời gian sự kiện tổng hợp, chưa đo bề rộng render trên GPU, thử hệ hỗ trợ, thiết bị, bàn phím thật hoặc người mới. Không sửa runtime, hình, luật bắn, điều kiện Mốc B hay triển khai.
