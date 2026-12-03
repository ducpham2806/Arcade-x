# Pháo Đài Gió · Mốc A · Hủy canh lực và tư thế Rạng Đông · 03/12/2026 13h ICT

**Nền:** `d4953032841c89a3d1a19bbb7b43fa38b8bb35d1`, bản thử tách riêng Xưởng Mái Nổi. Kịch bản dưới đây bổ sung kiểm hủy giữa lần canh lực, không lặp phép thử đổi chế độ hay đổi lượt.

- **Asset:** 33 PNG và 2 JSON timing trùng Git blob của nền; 33 PNG nhúng trong HTML trùng từng byte. Không thay bộ raster đã duyệt.
- **Animation:** canh lực bằng bút giả lập, chỉ Lá Rạng Đông dùng anticipation; Mây tiếp tục idle. Mất capture/hủy đúng ID đưa Lá về idle, trả lực cũ 65% và bỏ qua thao tác thả cũ. Sự kiện từ ID khác không được hủy lần canh đang giữ. Khi bắn hợp lệ, chỉ Lá chuyển recoil ở chế độ thường; giảm chuyển động giữ idle.
- **VFX:** không có đường bay, phát súng, tia đầu nòng hay va chạm sau khi hủy. Thao tác mới 44°/65%, gió lặng, bắn hợp lệ duy nhất: chế độ thường có Hạt Gió lúc bắt đầu rồi Đồng Phách khi trúng; giảm chuyển động hiện đúng ảnh tĩnh Đồng Phách 160 ms. Bia 100→66 HP và sang lần bắn 2 đúng một lần. Hết hiệu ứng không còn frame/timer chờ.

**Tái hiện** từ gốc repo (Node 24, JSDOM 26.1; nếu không có trong đường dẫn thường, đặt `SKY_JSDOM` tới entry của JSDOM đã cài):

```sh
node prototypes/sky-artillery/tools/build-pixel-offline.mjs prototypes/sky-artillery /tmp/phao-dai-gio-13h.html
node prototypes/sky-artillery/tools/verify-charge-art-13h.cjs /tmp/phao-dai-gio-13h.html prototypes/sky-artillery
```

**Kết quả Worker:** 29/29 trên HTML tạo từ nền, SHA-256 `6bf3db773a9ff52d8d327f9c4f0cd9fdffa9887eeb1aca365d2b77ae6957b934`. Bản HTML thử lỗi cục bộ (không đưa vào repo): bỏ xử lý hủy 9/29; bỏ kiểm đúng ID sự kiện hủy 25/29; đảo chủ sở hữu recoil 27/29. Script tự in mã băm của đúng HTML đã chạy.

Vai trò Art/UI Lead và QA, đọc hướng dẫn Studio về sprite, PixelFX và bàn giao kỹ thuật. Không chạy trình tạo hình: không cần tạo mới để kiểm các raster đã duyệt. Bằng chứng là DOM trên HTML offline với sự kiện, pointer capture và đồng hồ giả lập; chưa kiểm bút/chuột thật, hiển thị native, người thử hay Mốc B. Không đổi điều khiển, art, gameplay hoặc timing.
