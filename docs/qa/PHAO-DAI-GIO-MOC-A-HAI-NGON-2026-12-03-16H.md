# Pháo Đài Gió · Mốc A · Canh lực bằng hai ngón chạm
Khi một ngón đang giữ thanh lực, ngón thứ hai có thể vô tình chạm hoặc rời sân. Bài kiểm kiểm soát việc bắn nhầm trong bản HTML ngoại tuyến, không đổi quy tắc bắn hoặc ảnh.

- **Luyện:** Ngón thứ hai di chuyển, thả hoặc báo hủy không được chỉnh lực, bắn hay hủy thao tác của ngón chính. Khi ngón chính đã kéo ngang và vẫn còn được giữ, đổi hướng dọc không làm mất thao tác. Thả ngón chính ở vị trí thử chỉ bắn một phát lực 85%; sự kiện đến muộn không thêm phát.
- **1v1 chuyền máy:** Hủy ngón chính sau khi đã kéo phải trả lực về 65% và không đổi đội. Sự kiện thả hoặc mất giữ đến muộn của ngón cũ không chen vào lượt kéo mới. Chỉ thao tác mới chuyển sang lượt đội Mây; đội Mây vẫn dùng lực riêng 65%.

Kiểm trên bản HTML dựng từ nguồn có sẵn: **2/2**. Đối chứng cố tình bỏ ràng buộc ngón ở sự kiện thả hoặc hủy, và đối chứng bỏ khóa hướng khi đã kéo ngang, đều bị phát hiện. Nền kiểm giữ đúng 33 PNG nhúng và không đổi mã chạy. Không thử nhận diện cử chỉ cuộn, giao thức chạm của trình duyệt thật, thao tác bằng điện thoại hay khả năng bắn của người mới; chưa đủ mở Mốc B.

Tái lập từ gốc repo với Node và JSDOM 26.1.0, không thêm phụ thuộc cho trò chơi:

```sh
node prototypes/sky-artillery/tools/build-pixel-offline.mjs prototypes/sky-artillery /tmp/phao-dai-gio.html
SKY_JSDOM=/đường/dẫn/jsdom/lib/api.js node prototypes/sky-artillery/tools/verify-touch-owner.cjs /tmp/phao-dai-gio.html
```
