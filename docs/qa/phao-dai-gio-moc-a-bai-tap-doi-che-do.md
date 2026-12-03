# 03/12/2026 · Pháo Đài Gió · Bài tập khi đổi chế độ

Kiểm HTML Mốc A đóng gói trên đúng cây `b16f025f` (nhánh làm việc `93991a5`): khi đạn đang bay trong bài Ngắm hoặc Cột khí, bấm lại **Luyện bắn** không xóa phát đang bay; chọn bài khác lúc khóa không đổi bài sẽ được chấm. Nếu chuyển **1v1** rồi trở lại **Luyện bắn**, sân mới mở ở Luyện tự do; có thể chọn lại bài, nhưng khung hình còn chờ từ sân cũ không đổi máu, phản hồi hay tóm tắt phát bắn. Phát mới chấm đúng bài đã chọn, chỉ trừ máu và lên lượt sau khi kết thúc.

```sh
node prototypes/sky-artillery/tools/build-pixel-offline.mjs prototypes/sky-artillery /tmp/phao-dai-gio-lesson.html
node prototypes/sky-artillery/tools/verify-lesson-mode-21h.cjs /tmp/phao-dai-gio-lesson.html
```

Cần JSDOM hoặc `SKY_JSDOM` trỏ tới `lib/api.js`. Bản đóng gói 33 PNG, SHA-256 `44a5bc93ff8c6e1f0b5b6658e91634876f9e23d79d39f007e698a6e752817d2e`, 4/4 ca đạt. Hai bản đối chứng chỉ sửa HTML tạm: bỏ hủy hiệu lực khung cũ khi đổi chế độ còn 2/4 (chỉ hỏng hai ca đổi sân); đặt lại sân khi bấm chế độ đang chọn còn 2/4 (chỉ hỏng hai ca cùng chế độ). Studio QA/UI đọc phạm vi hẹp; không đổi mã vận hành hay asset, không xác nhận trình duyệt/thiết bị hoặc người chơi thật, không mở Mốc B.
