# Pháo Đài Gió · Kiểm thử Mốc A · 02/12/2026

Phạm vi là sân Xưởng Mái Nổi trên nhánh `codex/sky-artillery-milestone-a-browser-qa`, bắt đầu từ `878cc54`. Dùng Game Studio QA & Playtest, Input Systems và vai trò QA Lead. Graphify AST giới hạn trong `prototypes/sky-artillery`, truy vấn từ `shot` ở độ sâu 1 để kiểm đường gọi qua `render`, `commitCharge` và engine.

## Lỗi tái hiện và cách sửa

- Với Chromium ở 320×568, đáy sân nằm ở 432 px và nút Bắn bắt đầu ở 1055 px. Đưa góc, lực và nút Bắn lên đầu vùng điều khiển. Giữ bài tập, kéo lực và lịch sử ở dưới. Thu khung ở chế độ ngang để thấy sân và nút bắn cùng lúc.
- Khi bắn bằng Enter, trạng thái `disabled` đưa tiêu điểm về thân trang. Dùng `aria-disabled` cho nút Bắn để giữ tiêu điểm. Luồng bắn vẫn từ chối thao tác khi đang canh lực, đạn còn bay hoặc trận đã kết thúc. Giữ Enter chỉ bắn một lần.
- Khi trình duyệt báo `prefers-reduced-motion: reduce`, bản trước bỏ qua cảnh đạn bay và dùng ảnh tĩnh khi trúng. Mặc định mới phát hiệu ứng đầy đủ. Tùy chọn **Giảm chuyển động** nằm dưới Ngoại hình Lá và được lưu cục bộ khi trình duyệt cho phép. Studio Accessibility Auditor và QA & Playtest. Graphify AST của prototype với seed `runImpact`, độ sâu 1.

## Kết quả

| Kiểm tra | Kết quả |
| --- | --- |
| Bộ module | 46/46 với Node 24 và JSDOM 26.1 |
| HTML độc lập | Hai lần đóng gói giống hệt từng byte. Một tệp 133.862 byte, nhúng 33 PNG. Qua cả năm script kiểm HTML. |
| Chromium 156 | 11/11, gồm bàn phím, bốn khung cảm ứng, kéo lực, bài Đọc gió ngang, phòng chờ và một ván 1v1 offline. Hiệu ứng chạy khi hệ thống báo giảm chuyển động. Bật/tắt tùy chọn trong game và tải lại đều khôi phục đúng chế độ. |
| WebKit 27.2 | Qua ca đạn bay, VFX, lưu lựa chọn, bài Đọc gió ngang và luồng phòng chờ vào trận. Chạy trên Linux, còn chờ Safari trên macOS thật. |
| Firefox | Môi trường Cloud chặn khởi tạo tiến trình nội dung khi Firefox tạo namespace. Chưa kiểm được game. |
| Ván ngoại tuyến | Nội dung HTML đóng gói chạy trong Chromium khi đặt ngữ cảnh offline, không có yêu cầu HTTP. Môi trường kiểm chặn mở trực tiếp qua `file://`. |
| Mã và tài liệu | `npm run lint`, `npm run build`, `python3 scripts/check-docs.py` |

Chạy lại theo [README bản thử](../../prototypes/sky-artillery/README.md). Ảnh Chromium có thể lưu bằng biến `SKY_EVIDENCE_DIR` trỏ đến thư mục có sẵn.

## Bài Đọc gió ngang

Trong Luyện bắn, chọn bài 3. Đường sáng viền đậm mô phỏng gió ngang lặng với cùng góc, lực và cột khí. Khi đang lặng, chỉ vẽ một đường và báo hai dự báo trùng nhau. Phản hồi lấy điều kiện của phát vừa bắn. Bài đạt khi gió làm đổi giữa trúng và trượt. Với 45°/65% từ đầu sân tập, phát lặng trúng bia, phát gió phải 2 chạm sàn, trong khi dự báo lặng vẫn trúng bia. Hiệu ứng và phản hồi giữ nhịp bắn sẵn có.

Game Studio Game Designer và QA & Playtest, vai trò QA Lead. Graphify AST dùng seed `compareLastShot`, độ sâu 1, để kiểm đường gọi từ phản hồi tới mô phỏng. Chromium kiểm bài cả trên khung 390×844 và trong HTML chạy với mạng tắt.

## Phòng chờ thử 1v1

Phòng cố định hai người và sân Xưởng Mái Nổi. Đổi đội xóa hai xác nhận. Khi cả hai sẵn sàng, nút Vào trận bắt đầu đếm ba giây. Bỏ sẵn sàng, đổi đội hoặc đóng phòng hủy lần bắt đầu đó. Sân gắn P1/P2 theo đội đã chọn. Mở lại phòng đặt hai người ở trạng thái chờ. Đóng phòng trong một ván đưa người chơi về đúng lượt hiện tại.

Game Studio Game UI/UX và QA & Playtest, vai trò QA Lead. Graphify AST dùng seed `mountLocalRoom` và `mode`, độ sâu 1. Chromium kiểm trên khung 320×568, gồm tiêu điểm khi mở và đóng bằng Escape, các đường hủy đếm ngược và chuyển lượt đúng người. Chromium chạy HTML offline từ phòng đến khi có kết quả, về phòng rồi đặt lại trận. WebKit kiểm hai người xác nhận và vào ván trên desktop.

## Nghiệm thu còn chờ

Thử với 5 người mới, ghi thiết bị và chiều màn hình. Bắt đầu ở Luyện bắn, chưa hướng dẫn thao tác. Đo từ lúc sân mở đến phát bắn có chủ đích đầu tiên. Sau một phát lệch, hỏi người chơi gió đã làm gì và họ sẽ đổi góc hoặc lực thế nào. Ghi câu trả lời riêng, kể cả khi họ dùng đường dự báo hoặc xem lại phát vừa bắn. Mục tiêu Mốc A là ít nhất 4/5 người bắn có chủ đích trong 30 giây và hiểu một cú lệch do gió. Kết quả Chromium chưa thay cho lượt thử này.

Sau khi ghi nhận lượt thử tự khám phá, có thể mở bài Đọc gió ngang và ghi riêng xem người chơi hiểu được hai đường sau khi thử.
