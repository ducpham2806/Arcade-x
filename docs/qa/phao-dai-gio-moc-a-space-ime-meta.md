# Pháo Đài Gió · Space khi dùng bộ gõ hoặc Meta · Mốc A

Thêm ca kiểm cho ứng viên offline đã đóng gói. Ở 1v1 chuyền máy, kiểm Space với cờ bộ gõ đang soạn (`isComposing`) và phím Meta (`metaKey`) trong cả hoạt ảnh thường lẫn Giảm chuyển động.

- Nếu Space mang cờ ngay khi nhấn, game không nhận lượt canh lực; thả lại một lần Space thường cũng không bắn.
- Nếu cờ chỉ đến lúc thả sau khi đã giữ, game báo hủy, giữ lượt, góc/lực đã đặt, HP và gió, không tiêu thụ sự kiện của hệ thống. Khung canh lực cũ chạy hết, không giữ vòng cập nhật.
- Chuyển tiêu điểm từ ô lực về sân rồi cố ý giữ/thả Space thường mới bắn đúng một lần; lần thả trễ không bắn thêm.

Node 24 / JSDOM: HTML từ commit `5038cbc8…` (cây `a1124184…`) khớp byte với bản gốc. **8/8**, hồi quy toàn bộ prototype **218/218**. Bỏ riêng hai chốt IME/Meta của **lúc thả** trong bản đối chứng: **4/8**; cả bốn ca thả có cờ đều phát đạn sai, bốn ca nhấn có cờ vẫn qua. Không sửa gameplay, asset, đối kháng online, sảnh hay triển khai.

Chạy Node 24 với JSDOM sẵn có (dùng `SKY_JSDOM` nếu package ở thư mục công cụ tách):

```sh
node --test prototypes/sky-artillery/charge-ime-meta-release.test.mjs
```

Ca tự dựng HTML offline; có thể cung cấp HTML đã dựng qua `SKY_IME_RELEASE_OFFLINE`. Cờ phím và nhịp khung là sự kiện mô phỏng, chưa kiểm bộ gõ thực, macOS/điện thoại hay người chơi mới; không xác nhận Mốc A hoặc mở Mốc B.
