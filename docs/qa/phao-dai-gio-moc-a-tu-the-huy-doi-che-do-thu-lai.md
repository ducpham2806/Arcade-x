# Pháo Đài Gió Mốc A · Tư thế khi hủy canh lực do đổi chế độ hoặc thử lại

**03/12/2026 · 18h ICT · phạm vi:** Sân Xưởng Mái Nổi ở bản HTML rời. Studio Art & UI Lead, Technical Art và QA; đối chiếu byte PNG, sự kiện DOM và vòng khung hình. Không thay ảnh, atlas, luật gió, lực, sát thương, HP hoặc lượt; không mở Mốc B.

## Kiểm ở đúng lối vào

- Đang kéo lực trong Luyện, chuyển sang 1v1: Lá Rạng Đông là nhân vật duy nhất có tư thế chuẩn bị ở chế độ chuyển động thường. Đổi chế độ nhả con trỏ, về 45°/65%, hai đội 100 HP và tư thế nghỉ; lần thả cũ không sinh đạn, giật lùi hay hiệu ứng. Chạm mới vẫn canh lực được và chỉ thả chính nó mới bắn.
- Mây giữ Space khi tới lượt 2, chọn Thử lại trong cùng chế độ: Mây giữ hướng lật đúng, chỉ Mây chuẩn bị. Thử lại dọn tư thế và khôi phục lượt Lá với hai đội 100 HP. Khung canh lực đang chờ, Space lặp và phím thả cũ không bắn. Lần giữ/thả Space mới dùng đúng phát của Lá.
- Kiểm cả hai tình huống ở chuyển động thường và giảm chuyển động. Phát hợp lệ cho một tia nòng Hạt Gió và giật lùi đúng bên ở chế độ thường; ở giảm chuyển động, dùng khung tĩnh Đồng Phách, không đạn bay hiển thị. Cả hai kết thúc ở lượt 2, Mây 66 HP sau đúng một phát trúng. Tư thế được so với đường dẫn và byte bản raster đóng gói; bộ ảnh gốc không đổi.

## Chạy lại

```sh
P=prototypes/sky-artillery
OUT="${TMPDIR:-/tmp}/phao-dai-gio-charge-transition.html"
node "$P/tools/build-pixel-offline.mjs" "$P" "$OUT"
node "$P/tools/verify-charge-transition-18h.cjs" "$OUT" "$P"
```

Chạy với Node 24 và JSDOM 26.1.0, đặt `SKY_JSDOM` tới mô-đun JSDOM nếu không dùng trình phân giải mặc định. Gói kiểm đúng Pháo Đài Gió SHA-256 `44a5bc93ff8c6e1f0b5b6658e91634876f9e23d79d39f007e698a6e752817d2e`: 33 PNG nhúng; **18/18** kiểm tra. Bỏ riêng `cancelCharge(false)` ở `mode()` hoặc `restart()` trong bản HTML thử âm tạo hai bản đối chứng, mỗi bản chỉ đạt **16/18** (mỗi cấu hình chuyển động thiếu đúng một lần dọn ở ranh giới tương ứng). Không đưa bản đối chứng vào dự án.

Chỉ mô phỏng sự kiện HTML, pointer capture, đồng hồ và khung hình; chưa thử cảm ứng/phím phần cứng, ảnh đã raster hóa bởi trình duyệt, FPS, người chơi thật, mạng hay production. Không chạy công cụ tạo hình vì không có thay đổi đồ họa; không tính Graphify/PixelFX/Agent Sprite Forged là đã chạy.
