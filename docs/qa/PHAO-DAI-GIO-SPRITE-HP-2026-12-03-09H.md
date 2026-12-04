# Pháo Đài Gió · Kiểm hình theo HP · 03/12/2026, 09h

Đối chiếu bản gốc `878cc54154b3356abf09490eceb19c0d6596b5ea` và nhánh công việc `76e559f891a9cc7fe1f0c2bfcc34568c4a0c6a80` bằng Studio Master Router / QA & Playtest (`4bb7c55e1ddfe66ff76b176b88b550bb959d8a65`), Mốc A.

- Bốn ca trên HTML ngoại tuyến thật: Luyện bắn thường và giảm chuyển động, đấu 1v1 với từng đội thắng. Kiểm cả hình Lá gốc và Rạng Đông; mọi PNG nhúng khớp byte nguồn (33/33).
- HP 66 và 32 vẫn dùng hình sáng hoàn toàn; chỉ thân đội thua ở 0 HP mờ 0,42. Hình nghỉ, hướng nhìn và neo chân vẫn đúng. Trận kết thúc không nhận phát mới; thử lại trả hai đội về 100 HP và hình sáng, kể cả khi chạy khung hiệu ứng bị giữ từ lượt cũ.
- Cả hai nền đạt **4/4**. Đối chứng sửa duy nhất điều kiện độ mờ trong bản sao HTML từ `p.hp>0` thành `p.hp>50`: **0/4**, cả bốn báo sai độ mờ ở 32 HP. Không sửa engine, điều khiển, asset hay thời gian thực tế.

Từ gốc repo, tạo HTML chính thức rồi nạp qua JSDOM 26.1.0; đặt `SKY_JSDOM` bằng đường dẫn `lib/api.js` nếu JSDOM nằm ngoài thư mục dự án:

```sh
node prototypes/sky-artillery/tools/build-pixel-offline.mjs prototypes/sky-artillery /tmp/phao-dai-gio.html
node prototypes/sky-artillery/tools/verify-defeat-sprite.cjs /tmp/phao-dai-gio.html prototypes/sky-artillery
```

Ca kiểm sử dụng DOM và đồng hồ giả lập, không phải đo renderer, thiết bị, công cụ hỗ trợ tiếp cận hay nghiệm thu Mốc B. Chưa triển khai.
