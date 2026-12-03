# Pháo Đài Gió · Thẻ đội và thanh HP · 03/12/2026, 21h

- Kiểm trên gói Mốc A từ cây `b16f025f…`: ký hiệu A/B trên sân khớp thẻ Đội Lá/Đội Mây. Trong 1v1, cả số HP và chiều dài thanh của đúng đội giữ nguyên khi đạn đang bay, rồi cùng về 66, 32, 0 sau các phát trúng. Chỉ nhấn thẻ bên chuẩn bị bắn; không nhấn trong lúc đạn bay hoặc đã có đội thắng. Khi đang bay chỉ đúng sprite bên bắn giật lùi; chế độ giảm chuyển động vẫn giữ thông tin và ảnh đứng đúng đội.
- Kiểm cả hai đội thắng, cả hai chế độ hoạt ảnh, thử lại sau kết quả và đổi sang Luyện giữa phát đang bay. Luyện hiện đúng “Bia tập”; khung hình cũ không trừ HP hay khôi phục thẻ 1v1. Hai thanh HP dùng khai báo màu riêng, nhưng nhãn và số HP vẫn là văn bản, không phụ thuộc màu. Đủ 33 PNG nhúng đúng byte đã duyệt.
- Bản mới gói SHA-256 `44a5bc93ff8c6e1f0b5b6658e91634876f9e23d79d39f007e698a6e752817d2e`: **6/6**, không bỏ ca. Đối chứng chỉ đảo nguồn chiều dài thanh HP: **1/6**, lỗi lệch số/thanh. Đối chứng chỉ giữ nhấn thẻ lúc đạn bay: **3/6**, lỗi đúng ba ca thao tác có RAF. Chỉ sửa hai bản HTML tạm để tạo đối chứng.
- Phạm vi JSDOM là DOM/CSSOM, byte PNG và RAF giả lập; không phải ảnh chụp kết quả, thiết bị, kiểm người chơi hay nghiệm thu. Không đổi runtime, luật, ảnh hoặc trạng thái Mốc B.

```sh
node prototypes/sky-artillery/tools/build-pixel-offline.mjs prototypes/sky-artillery /tmp/phao-dai-gio-hp.html
# Dùng SKY_JSDOM trỏ tới lib/api.js nếu jsdom không có trong môi trường Node.
node prototypes/sky-artillery/tools/verify-team-hp-21h.cjs /tmp/phao-dai-gio-hp.html prototypes/sky-artillery
```
