# Pháo Đài Gió · Mốc A · Rê lại vào vùng chết · 03/12/2026

Trong chế độ Luyện, thao tác nhấn ở x=150, kéo tới x=420 đã đủ ngưỡng (xem trước 80%), rồi đưa về x=151 và thả, phải bắn đúng một lần với lực cuối 14%. Sự kiện nhả của con trỏ khác không thể giành lượt; thao tác đã hoàn tất phải giải phóng con trỏ đã giữ, không bắn lại khi nhận thêm sự kiện nhả hoặc bấm. Dùng cùng ca kiểm này cho nguồn và bản HTML đóng gói. Không đổi mã chạy, luật, ảnh hay vật lý game.

- Nền `89025c2`: nguồn 6/6, HTML đóng gói 5/5 do ca cuối chỉ chạy trên nguồn. Sau bổ sung: 6/6 trên cả hai. Bộ module đầy đủ: 118/118 cả hai cấu hình, không lỗi/bỏ qua, khi bật ca focus bằng HTML đã ghim.
- Đối chứng tạm: chỉ tại lúc thả, bắt tính lại ngưỡng kéo thay vì nhớ đã đủ ngưỡng; cả hai cấu hình còn 5/6, chỉ hỏng ca mới chạy chung. Không có đối chứng trong mã nguồn.
- HTML thực tạo lại từ mã chạy gốc: SHA-256 `44a5bc93ff8c6e1f0b5b6658e91634876f9e23d79d39f007e698a6e752817d2e`; 33 PNG nhúng. Dùng JSDOM để mô phỏng việc giữ/thả con trỏ, không phải cử chỉ hay bố cục trên thiết bị thật. Không tính vào nghiệm thu Mốc B.

```sh
node prototypes/sky-artillery/tools/build-pixel-offline.mjs prototypes/sky-artillery /tmp/phao-dai-gio-keo.html
env -u SKY_DRAG_RELEASE_OFFLINE node --test prototypes/sky-artillery/drag-release.test.mjs
SKY_DRAG_RELEASE_OFFLINE=/tmp/phao-dai-gio-keo.html node --test prototypes/sky-artillery/drag-release.test.mjs
```

Dùng `SKY_JSDOM` trỏ tới `lib/api.js` nếu JSDOM không nằm trong cây thư viện. Khi đo toàn bộ module, giữ các biến HTML dành cho module khác ở cùng giá trị (gồm `SKY_FIRE_FOCUS_OFFLINE`) và chỉ đổi `SKY_DRAG_RELEASE_OFFLINE` giữa hai cấu hình.
