# Pháo Đài Gió · Hiệu ứng phát cũ hết khi đang canh lực phát mới · 04/12/2026, 01h ICT

Bản Mốc A ngoại tuyến, tree `868e818df086a8199199553a9473c6517f8b7552` (commit `2e4c317b7b2fc19b861bb1d3e33f65ca223231bb`). Vai trò Asset/Animation/VFX và QA, Game Studio Agents (Master Router/Web thuần, Create Game Assets, QA & Playtest). Graphify, PixelFX và Agent Sprite Forged không có CLI ở môi trường kiểm; dùng đọc mã hẹp, byte PNG, DOM và đồng hồ mô phỏng. Không có asset mới được đưa vào.

**Tình huống:** trong Luyện bắn hoặc 1v1 cục bộ, chọn Lá Rạng Đông, bấm Bắn để trúng Mây. Trong lúc Đồng Phách còn hiện, người chơi ở lượt kế tiếp giữ Space để canh lực. Ca Luyện bắn dùng Lá Rạng Đông, ca 1v1 chuyển quyền cho Mây. Ở chế độ đủ chuyển động chỉ nhân vật đang giữ lực vào ảnh lấy đà; ở chế độ giảm chuyển động dùng ảnh chờ. Đúng sát hạn vẫn hiện đúng ô cuối/ảnh tĩnh của Đồng Phách, không đổi điểm neo hoặc kết quả đã chốt. Khi hiệu ứng cũ hết, lực tiếp tục chạy, không tự bắn hay mất tư thế đang giữ; chỉ thả Space mới mở phát sau. Phát sau chạm sàn và hiện Hạt Gió tại đúng điểm chạm, không phát lại Đồng Phách, không đổi HP, tăng đúng một lượt.

**Kết quả Worker 20/20** (5 kiểm × luyện tập/1v1 × đủ/giảm chuyển động), Node 24 và JSDOM 26.1.0. Ghim 35 blob cho 33 PNG/2 metadata; đúng 33 PNG nhúng và byte khớp nguồn. HTML SHA256 `44a5bc93ff8c6e1f0b5b6658e91634876f9e23d79d39f007e698a6e752817d2e`. Hai đối chứng trên HTML tạm: hủy canh lực khi cue hết, **8/20**; buộc lấy đà phụ thuộc đối tượng VFX của phát trước, **14/20**. Không đổi engine, ảnh, input, hiệu ứng, tủ đồ hay luồng phát hành.

```sh
node prototypes/sky-artillery/tools/build-pixel-offline.mjs prototypes/sky-artillery /tmp/phao-dai-gio.html
SKY_JSDOM=/duong/dan/jsdom/lib/api.js node prototypes/sky-artillery/tools/verify-impact-during-charge-01h.cjs /tmp/phao-dai-gio.html prototypes/sky-artillery
```

Đây là kiểm dữ liệu/DOM/timing từ điểm vào packed HTML, không phải bằng chứng native/GPU, bàn phím thật, thiết bị hoặc người chơi mới. Giữ nguyên điều kiện mở Mốc B và bộ raster đã duyệt.
