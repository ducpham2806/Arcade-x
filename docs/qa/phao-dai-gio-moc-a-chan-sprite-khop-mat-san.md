# Pháo Đài Gió · Chân nhân vật luôn khớp mặt sàn qua các tư thế · 04/12/2026, 12h ICT

Mốc A ngoại tuyến, cây `a11241840ab085618d712280a24d50ec6aa21a0a` (checkout `5038cbc84a9952a51c92d2b6cc04e4b71ffa0e63`). Game Studio Agents Master Router (Web, pin `4bb7c55e`), Create Game Assets, QA & Playtest. Graphify, PixelFX và Agent Sprite Forged không có CLI trong môi trường kiểm; dùng đọc mã hẹp, giải mã PNG/Pillow và DOM. Không dựng ảnh mới.

Đọc trực tiếp alpha của **9 PNG** 64×64: dáng nghỉ, lấy đà, giật lùi của Lá gốc, Rạng Đông và Mây. Mép dưới điểm có alpha ở hàng 55 (mép biên y=56); hai nhóm 11 pixel chân giống nhau qua toàn bộ tư thế, còn trong suốt bên dưới. Đưa mép và tọa độ chân từ ảnh thật vào hình học DOM 96×96, kể cả lật ngang Mây, kiểm từng điểm tì x trên hàng alpha thực của sàn đồng hiện. Cả 22 điểm tì giữ đúng y=400, không chỉ tin thuộc tính `data-feet-y`.

Chạy 1v1 thật qua Space, cả hai đội và hai lựa chọn Lá, đủ và giảm chuyển động. Đối chiếu lúc chờ, lấy đà của riêng đội đang giữ, lúc nhả/giật lùi và khi chốt. Giảm chuyển động giữ ảnh chờ. Cả hai phát trúng riêng, đúng Đồng Phách, HP và lượt không phát sinh do đổi ảnh. Không lặp kiểm chỉ số thời gian giật lùi: trọng tâm là chân thực của PNG đặt trên nền có alpha.

**Worker 41/41** (9 PNG + 32 ca DOM). Đối chứng trên HTML tạm nhấc hình lên 6 đơn vị **chỉ khi giật lùi**, không đổi metadata: **37/41**, đỏ cả bốn ca giật lùi đủ chuyển động; ca giảm chuyển động vẫn đúng. 35 Git blob (33 PNG gốc + 2 metadata) được kiểm, 33 PNG nhúng khớp byte. HTML SHA256 `8d42b211448cea273a5b4565929b6c8ca3986b759cd35038d2dce9137a195706`.

```sh
node prototypes/sky-artillery/tools/build-pixel-offline.mjs prototypes/sky-artillery /tmp/phao-dai-gio.html
# Python 3 + Pillow dùng đọc PNG; có thể chỉ executable qua SKY_PYTHON.
SKY_JSDOM=/duong/dan/jsdom/lib/api.js node prototypes/sky-artillery/tools/verify-pose-footprint-registration-12h.cjs /tmp/phao-dai-gio.html prototypes/sky-artillery
```

Node 24/JSDOM 26.1.0, Pillow và RAF giả lập. Không phải quan sát raster thực tế/GPU hay thử trên thiết bị, bàn phím thật, người mới. Không đổi asset, physics, runtime, Mốc B hoặc triển khai.
