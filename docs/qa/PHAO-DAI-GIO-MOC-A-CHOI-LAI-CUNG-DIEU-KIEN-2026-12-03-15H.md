# Pháo Đài Gió · Mốc A · Chơi lại cùng điều kiện

## Mục tiêu
Theo [kế hoạch v0.2](../sky-artillery/PLAN-v0.2.md), cùng điều kiện và lệnh phải tái lập đúng kết quả. Phiếu thử gió trước đây kiểm hai phát khi mở bản mới. Bài này kiểm ngay trên cùng lần mở: có thể dùng nút **Thử lại cùng điều kiện** thay vì tải lại trang mà không giữ nhầm dữ liệu phát trước.

Giữ bài **Luyện tự do**, chọn cùng 44° / 65% cho hai phát. Phát đầu gió lặng trúng bia, còn 66 HP; phát sau gió đẩy phải 2 làm đạn thoát mép phải, HP không đổi. Bật đường đạn đã bay để lấy tọa độ thực sau mỗi phát. Bấm **Thử lại cùng điều kiện**. Phải trở về phát thứ nhất, gió lặng, góc/lực mặc định, bia 100 HP và không còn tóm tắt hay đường phát cũ. Chọn lại 44° / 65%, bắn đúng hai phát; diễn tiến, gió, kết quả, HP và dãy tọa độ phải trùng theo từng phát. Kiểm ở cả chế độ thường và giảm chuyển động.

## Tái lập kỹ thuật
Từ gốc repo với Node 24:

```sh
node prototypes/sky-artillery/tools/build-pixel-offline.mjs prototypes/sky-artillery /tmp/phao-dai-gio-retry.html
SKY_JSDOM=/đường/dẫn/jsdom/lib/api.js node prototypes/sky-artillery/tools/verify-moc-a-retry.cjs /tmp/phao-dai-gio-retry.html
```

Bài kiểm so DOM bằng JSDOM 26.1.0 và không cần đổi phụ thuộc ứng dụng. Không dùng mạng, không đo hành vi tải lại của trình duyệt thật, không kiểm lời đọc, giao diện trên máy thật hoặc thời gian chơi của người mới; chưa đủ điều kiện mở Mốc B. Không thay luật gió, vật lý hoặc asset.
