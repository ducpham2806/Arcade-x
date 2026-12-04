# Pháo Đài Gió · Dọn hiệu ứng khi đổi chế độ · 12h, 03/12/2026

**Phạm vi:** sân Xưởng Mái Nổi, Mốc A, HTML độc lập đóng gói từ nhánh làm việc tại `36c47aee8ba102583a0311c097ccd1d98fb7850d`. Không đổi game, PNG, thời lượng hiệu ứng, sảnh hay điều kiện Mốc B.

- **Art:** Bản đóng gói chứa đúng 33 PNG của nguồn đã duyệt; byte của bảng ảnh nhúng khớp từng tệp. Ở thời điểm rời nòng đã lấy mẫu, chỉ có một hiệu ứng Hạt Gió ở khung 0, đúng atlas, và Đội Lá ở tư thế giật lùi.
- **Animation:** Đổi từ Luyện bắn sang 1v1 khi đạn còn bay sẽ dọn đạn, hiệu ứng và tư thế cũ. Callback khung hình cũ không hoàn tất trận trước hay nhân đôi hoạt ảnh trận mới. Phát đầu của 1v1 vẫn trúng một lần, còn 66/100 HP cho Mây và chuyển lượt. Đổi lại Luyện bắn khi Đồng Phách còn hiện cũng dọn hiệu ứng cũ.
- **VFX/giảm chuyển động:** Đổi chế độ khi còn ảnh Đồng Phách tĩnh sẽ bỏ bộ hẹn cũ, ảnh và vệt đã bay đang bật. Phát mới có bộ hẹn riêng: khi cố ý gọi lại bộ hẹn cũ tại mốc 159 ms, ảnh mới vẫn còn; nó chỉ tắt ở mốc 160 ms của chính phát mới. Không thêm sát thương hay hoạt ảnh thừa.
- **Kết quả:** Node 24.22.3 và JSDOM 26.1.0, **11/11**. Ba bản HTML đối chứng chỉnh tạm: bỏ vô hiệu hóa khung hình cũ **7/11**, giữ hiệu ứng cũ khi đổi chế độ **9/11**, bỏ điều kiện xác nhận bộ hẹn sở hữu ảnh **10/11**. Bài kiểm nối hai phát vòng 11h vẫn **14/14**. Không đưa các bản đối chứng hay HTML sinh ra vào repo.
- **Quy trình/giới hạn:** Studio QA & Playtest, tham chiếu PixelFX để đối chiếu atlas và thời lượng, không sinh lại asset. Graphify CLI chưa có; chỉ truy vết hẹp vòng đời trên nguồn. Không gọi trình sinh PixelFX hoặc Sprite Forge. Đây là kiểm DOM và đồng hồ mô phỏng; chưa xác nhận chất lượng ảnh GPU, bàn phím/cảm ứng vật lý hay người chơi thật.

Chạy từ gốc repo trên Node có JSDOM, hoặc đặt `SKY_JSDOM` tới gói JSDOM:

```sh
proto=prototypes/sky-artillery
out="$(mktemp -d)/phao-dai-gio.html"
node "$proto/tools/build-pixel-offline.mjs" "$proto" "$out"
node "$proto/tools/verify-mode-vfx-reset.cjs" "$out" "$proto"
```

SHA-256 HTML ở nền trên: `e0a9c2307b8c6a084f002304a69189490c49f3b0095143f8b627188bb5225693`.
