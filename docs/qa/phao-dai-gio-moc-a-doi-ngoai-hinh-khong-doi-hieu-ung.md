# Pháo Đài Gió · Đổi ngoại hình không làm nhảy hiệu ứng đang hiện · 04/12/2026, 08h ICT

Mốc A ngoại tuyến, cây `c3a87aa27d3104fd4528db58517a9d32fa3b1492` (checkout `c8c3442f55064b3e4529cfb7ce40c221b16e8b8e`). Game Studio Agents Master Router/Web (pin `4bb7c55e`), Create Game Assets và QA & Playtest. Graphify, PixelFX và Agent Sprite Forged không có CLI trên môi trường chạy; dùng đọc mã hẹp, PNG/metadata gốc và HTML đóng gói. Không dựng hay thay ảnh.

Bắn thật trong một ván 1v1: Lá bắn trúng Mây bên phải (Đồng Phách), Mây bắn chạm đất ở nửa trái (Hạt Gió). Đổi Lá giữa trang phục gốc và Rạng Đông **khi mỗi hiệu ứng đang ở giữa thời gian hiển thị**, không chỉ lúc mới sinh. Chỉ ảnh Lá đổi, Mây lật ngang đúng ảnh gốc. Đúng ô atlas/ảnh tĩnh, neo, cùng việc RAF/timeout đã lên lịch; lượt, gió, HP và kết quả không đổi. Đồng Phách hết đúng hạn gốc, không khởi động lại. Bấm thử lại trước khi Hạt Gió kết thúc thì xóa cue nhưng giữ trang phục đã chọn. Giao lại callback đã lưu của Hạt Gió khi Đồng Phách ván mới còn sống: không xóa, dời hay phát lại cue mới, không đổi máu/lượt. Thử cả đủ và giảm chuyển động (ảnh tĩnh 160 ms). Đây là điểm giao **giữa đổi ảnh và đồng hồ của hai hiệu ứng** ở hai nửa sân, khác kiểm đối chiếu thay skin ở thời điểm vừa chốt.

**Worker 14/14**. Hai đối chứng trên HTML tạm: đổi skin xóa cue đang hiện **6/14**; đổi sang Rạng Đông dời neo hiệu ứng **6/14**. Ghim 35 blob, gồm 33 PNG và 2 metadata; đủ 33 PNG nhúng đúng byte. HTML SHA256 `8d42b211448cea273a5b4565929b6c8ca3986b759cd35038d2dce9137a195706`.

```sh
node prototypes/sky-artillery/tools/build-pixel-offline.mjs prototypes/sky-artillery /tmp/phao-dai-gio.html
SKY_JSDOM=/duong/dan/jsdom/lib/api.js node prototypes/sky-artillery/tools/verify-cosmetic-impact-lifetime-08h.cjs /tmp/phao-dai-gio.html prototypes/sky-artillery
```

Node 24/JSDOM 26.1.0, kiểm DOM và đồng hồ giả lập; không phải thử render/GPU, thiết bị thật, người mới hay nghiệm thu Mốc A/B. Không thay asset, runtime, gameplay, catalog hoặc triển khai.
