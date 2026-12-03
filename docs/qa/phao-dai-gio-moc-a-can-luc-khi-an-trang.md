# Pháo Đài Gió · Mốc A · Hủy canh lực khi ẩn trang · 03/12/2026

Đối chiếu trên đúng bản HTML đóng gói từ cây đã duyệt. **Luyện** và **1v1**, mỗi nơi kiểm chuột, dịch chuyển ngang cảm ứng và Space. Thông báo trang vẫn hiện không hủy lượt đang canh. Một lần ẩn trang phải trả về lực đã lưu, đồng bộ nhãn, thanh lực và giá trị trợ năng, bỏ trạng thái đang canh và không bắn. Chuột/cảm ứng nhả quyền giữ con trỏ ngay, trước mọi sự kiện thả. Khi thấy lại trang, thao tác cũ không làm đổi lượt hoặc thông số; thao tác mới có chủ đích chỉ bắn một lần. Space có thêm đối chiếu khung hình còn chờ, nhịp lặp phím và lần nhả cũ.

```sh
node prototypes/sky-artillery/tools/build-pixel-offline.mjs prototypes/sky-artillery /tmp/phao-dai-gio-visibility.html
node prototypes/sky-artillery/tools/verify-visibility-charge-20h.cjs /tmp/phao-dai-gio-visibility.html
```

Cần JSDOM, hoặc đặt `SKY_JSDOM` trỏ tới `lib/api.js` của bản có sẵn. HTML đạt 6/6, 0 bỏ qua; SHA-256 `44a5bc93ff8c6e1f0b5b6658e91634876f9e23d79d39f007e698a6e752817d2e`, 33 PNG không đổi. Hai bản sao HTML đối chứng: bỏ riêng hàm lắng nghe đổi hiển thị còn 0/6; bỏ riêng điều kiện phải đang ẩn còn 2/6. Bản thử điều khiển cờ `document.hidden` và mô phỏng quyền giữ con trỏ/nhịp khung; không xác nhận trình duyệt thật chuyển tab, mất focus thật, hay thiết bị cảm ứng. Không sửa mã vận hành, không mở Mốc B.
