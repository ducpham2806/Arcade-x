# Pháo Đài Gió · Mốc A · Lớp đường đã bay · 03/12/2026

Giữ nguyên mã game, mô phỏng, năm lớp bản đồ và toàn bộ 33 PNG đã duyệt. Trong Luyện bắn, ô vuông rỗng của phát đã kết thúc giữ đúng tâm các điểm lấy mẫu mỗi bốn bước và điểm cuối trên hệ tọa độ 960×480. Đổi góc hoặc chọn bài cột khí chỉ đổi hai đường dự kiến nét đặc; lớp cũ vẫn nằm dưới các đường đó và dưới nhân vật, không chặn thao tác. Khi bắn phát mới, lớp cũ tạm ẩn rồi hiện đúng tuyến mới sau khi đạn ra ngoài sân; phần vượt mép bị giới hạn bởi khung sân. Làm lại xóa đường cũ, không thay ảnh bản đồ. Kiểm thêm khai báo viền màu hệ thống, không suy ra kết quả chế độ tương phản thật.

```sh
node prototypes/sky-artillery/tools/build-pixel-offline.mjs prototypes/sky-artillery /tmp/phao-dai-gio-20h.html
SKY_JSDOM=/duong/dan/jsdom/lib/api.js node prototypes/sky-artillery/tools/verify-history-layer-20h.cjs /tmp/phao-dai-gio-20h.html prototypes/sky-artillery
```

**5/5** trên HTML SHA-256 `44a5bc93ff8c6e1f0b5b6658e91634876f9e23d79d39f007e698a6e752817d2e`, không bỏ ca nào. Đối chứng chỉ sửa bản HTML tạm: dịch ô lịch sử sang phải một đơn vị cảnh còn **1/5**; đổi lịch sử lên trên đường dự kiến còn **3/5**. Gốc và hai đối chứng không sửa ảnh đã duyệt.

Art & UI Lead và QA & Playtest, truy vết hẹp lớp dấu/điểm mô phỏng; không gọi trình sinh PixelFX hay tạo lại asset. Đây là DOM, CSSOM và tọa độ trên JSDOM có/không giảm chuyển động, không phải ảnh dựng GPU, kiểm tương phản hệ thống, thiết bị thật hay kết quả người thử. Không mở Mốc B.
