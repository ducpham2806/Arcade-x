# Pháo Đài Gió · Mốc A · Khung pixel của nút Bắn
Ngày 03/12/2026 · Studio Art/UI và QA · không sửa mã vận hành hay ảnh.

- Đối chiếu 33 PNG gốc với dữ liệu trong HTML đóng gói; 5 khung nút riêng là nghỉ, rê, nhấn, vô hiệu và tiêu điểm. Kiểm cây quy tắc CSS: rê/nhấn không được thay khung nút vô hiệu, lớp trang trí không chặn thao tác. Chế độ tương phản hệ thống bỏ khung trang trí nhưng vẫn giữ đường viền tiêu điểm màu `Highlight`.
- Qua đấu 1v1 và cả hai đội thắng: Bắn dùng khung nghỉ khi sẵn sàng, dùng khung vô hiệu lúc đạn đang bay hoặc khi kết thúc trận. Khi lượt mới sẵn sàng hoặc bấm **Thử lại cùng điều kiện**, nút trở lại khung nghỉ; nhấn khi nút vô hiệu không làm mất thêm HP. Với giảm chuyển động, phát bắn xử lý ngay nên không đòi hỏi có khung đang bay.
- Bản đóng gói từ `89025c2` có SHA-256 `44a5bc93ff8c6e1f0b5b6658e91634876f9e23d79d39f007e698a6e752817d2e`. Đạt **7/7**. Trên hai bản sao HTML thử, chỉ thay ảnh CSS khung vô hiệu bằng khung nghỉ còn 2/7; chỉ bỏ `:not(:disabled)` khỏi quy tắc rê Bắn còn 6/7. Bảng PNG và mã của bản gốc không đổi.

```sh
node prototypes/sky-artillery/tools/build-pixel-offline.mjs prototypes/sky-artillery /tmp/phao-dai-gio-button.html
# Dùng jsdom có sẵn, hoặc trỏ SKY_JSDOM đến lib/api.js của jsdom.
node prototypes/sky-artillery/tools/verify-fire-button-raster-19h.cjs /tmp/phao-dai-gio-button.html prototypes/sky-artillery
```

JSDOM xác nhận trạng thái nút thật của game, giá trị CSS đã tính cho nút nghỉ/vô hiệu và quy tắc CSS theo khai báo cho các lớp giả. Không phải kiểm ảnh dựng, rê/nhấn/tiêu điểm thật, tương phản hệ thống trên thiết bị hay thử người mới. Không mở Mốc B.
