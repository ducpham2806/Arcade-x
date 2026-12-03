# Pháo Đài Gió · Mốc A · Đổi giảm chuyển động khi đang hiện va chạm · 03/12/2026 14h ICT

**Nền:** `9718d35b59fef68410c863eb61cc0ac29d375a72`, bản thử Xưởng Mái Nổi tách riêng; không chạm PR #54. Bài này đổi tùy chọn chuyển động **sau khi phát bắn đã kết thúc** và hiệu ứng Đồng Phách vẫn hiện. Khác bài đổi chế độ khi đạn bay (12h) và hủy canh lực (13h).

- **Ảnh:** so đủ 33 PNG và 2 JSON timing với Git blob nền; 33 PNG nhúng trùng chính xác từng byte. Không tạo hay thay thế ảnh.
- **Đang chuyển động → giảm:** trong Luyện tập, 44°/65%, gió lặng; phát trúng bia 100→66 HP, đến lần bắn 2. Đợi hiệu ứng atlas Đồng Phách ở khung 2. Bật giảm chuyển động; tick kế tiếp đổi sang đúng PNG tĩnh tại cùng vị trí và kích thước. Không còn frame động chờ; chỉ có một hẹn giờ 160 ms.
- **Tắt lại giảm chuyển động khi ảnh đang hiện:** không phát lại atlas, không đặt lại hẹn giờ, không đổi HP/lượt/tóm tắt. Ảnh còn ở 159 ms, biến mất ở 160 ms; đổi tùy chọn sau đó không làm ảnh xuất hiện lại.
- **Giảm từ đầu → thường:** phát trúng tương tự cho ảnh tĩnh ngay. Tắt giảm chuyển động ở 79 ms; không chạy lại atlas, ảnh vẫn hết ở 160 ms ban đầu. Không có quả đạn/pose recoil còn sót sau khi đã chốt kết quả.

Chạy từ gốc repo dùng Node 24.22.3 và JSDOM 26.1.0 độc lập (đặt `SKY_JSDOM` tới entry hợp lệ nếu không cài trong dự án):

```sh
P=prototypes/sky-artillery
node "$P/tools/build-pixel-offline.mjs" "$P" /tmp/phao-dai-gio-14h.html
node "$P/tools/verify-motion-impact-14h.cjs" /tmp/phao-dai-gio-14h.html "$P"
```

**Kết quả Worker:** 11/11 trên HTML SHA‑256 `44a5bc93ff8c6e1f0b5b6658e91634876f9e23d79d39f007e698a6e752817d2e`. Đối chứng HTML cục bộ: bỏ nhánh đổi sang ảnh tĩnh giữa tác vụ 7/11; tăng hẹn giờ từ 160 lên 161 ms 4/11. Đối chứng không đưa vào repo. Art/UI Lead vận dụng Studio PixelFX và QA & Playtest ở lớp vòng đời raster; không gọi trình dựng asset, không đổi mã sản phẩm. Quan sát DOM/ảnh nhúng, sự kiện `matchMedia` và thời gian mô phỏng, không phải ảnh GPU/trình duyệt native, kiểm đọc màn hình, thiết bị thật, chơi tay hay nghiệm thu Mốc A/B.
