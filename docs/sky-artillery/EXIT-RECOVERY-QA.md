# Pháo Đài Gió · Hủy ghép khi mất mạng · 03/12/2026

Nhánh `codex/sky-artillery-exit-recovery`, từ `e870ace`. Studio Game UI/UX và QA & Playtest, vai trò UI/UX và QA Lead. Graphify AST trong `prototypes/sky-artillery`, seed `runAction`/`poll`/`showError`, sâu 1, budget 1.500. Đối chiếu trực tiếp vòng đời `cancel`/`leave` của máy chủ. Sau sửa cập nhật graph (447 nút/1.159 cạnh), truy vấn `finishExit`/`saveExit`, sâu 1, budget 900.

## Lỗi đã tái hiện

Trên Chromium với client nguyên bản `e870ace`, vào Ghép nhanh, chặn đúng lệnh `cancel` rồi cho mạng hoạt động lại. Các yêu cầu tiếp theo là `[cancel, state]`; giao diện trở về “Đang tìm đối thủ 1v1…” dù người chơi vừa hủy. Rời phòng khi mất mạng trước đây cũng quên token ngay, nên không thể gửi lại yêu cầu giải phóng ghế.

## Hành vi sau sửa

- Hủy/rời lưu ý định gắn với token trong `sessionStorage`. Khi chưa xác nhận, chỉ thử lại đúng lệnh đó, không đọc trạng thái để tự tìm trận tiếp. Chặn các thay đổi phòng và bắn trong lúc chờ.
- Hiện “Đang xác nhận hủy tìm trận…” hoặc “Đang xác nhận rời phòng…”. Tải lại trang vẫn mở hộp thoại và tiếp tục xác nhận. Có thể đóng hộp thoại để dùng phần offline.
- Máy chủ xác nhận rời, hoặc trả 401 vì ghế đã được xóa/hết hạn, thì xóa token cùng ý định cũ và báo hoàn tất. Người chơi có thể tạo phòng mới.
- Nếu hủy đến sau lúc trận bắt đầu, giữ luật 409 của máy chủ, báo “Trận đã bắt đầu.” và nhận lại trận để chơi tiếp. Không đổi yêu cầu hủy thành bỏ cuộc.
- Giữ giao thức, mô phỏng, VFX mặc định và cửa sổ mất kết nối 30 giây hiện có. Không sửa dịch vụ hay tài khoản thật.

## Kiểm chứng

`tools/verify-online.mjs` có bốn ca mất yêu cầu/mất phản hồi × hủy/rời, đều tải lại lúc mất mạng. Kiểm không gửi `state` trong lúc chờ hủy, giải phóng ghế, chuyển chủ phòng, không ghép người đã hủy và có thể tạo phòng mới sau lần tải lại kế tiếp. Ca thứ năm cho hủy đến muộn, bắn tiếp và kiểm HP hai máy, sau đó rời chủ động.

- 5/5 ca mới qua Chromium và 5/5 qua WebKit headless. Màn 320×568 có thông báo và nút đầy đủ, ảnh đã xem `/workspace/sky-artillery-qa/exit-recovery-320.png`.
- 106/106 module qua với Node 24 và jsdom. 2/2 ca HTML offline qua Chromium: chơi hết ván bot và 1v1, rồi khởi động lại. Toàn bộ 24/24 ca online Chromium qua, gồm 1v1–4v4, tái đấu, phục hồi phát bắn, sân/vũ khí/gió và tủ đồ. Mất mạng được mô phỏng qua Playwright route, không phải đo mạng thực tế.
- Nhật ký máy hiện tại: `/tmp/sky-exit-online.log`, `/tmp/sky-exit-webkit.log`, `/tmp/sky-exit-modules.log`, `/tmp/sky-exit-offline.log`. Dấu nguồn của ảnh tại `/workspace/sky-artillery-qa/EXIT-RECOVERY-STAMP.md`.

## Cách thử

Vào **Online → Ghép nhanh**, chuyển mạng offline rồi bấm **Hủy tìm trận**. Bật mạng lại, phải thấy **Đã hủy tìm trận** và các nút vào phòng. Lặp lại với **Rời phòng**, có thể tải lại sau khi bật mạng. Kịch bản tự động còn chặn riêng API để tải được trang trong lúc API vẫn lỗi.

Chưa nghiệm thu trên hai máy/điện thoại thật. Tải lại cần tải được trang và trình duyệt cho phép `sessionStorage`; nếu chặn storage, phục hồi chỉ có hiệu lực trong trang đang mở. Đóng hẳn tab vẫn dùng cửa sổ dọn ghế của máy chủ. Chưa merge `main` hoặc triển khai production.
