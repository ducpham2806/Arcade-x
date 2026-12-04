# Pháo Đài Gió · Bài tập hiệu ứng · 02/12/2026

Nhánh `codex/sky-artillery-tactics-training` từ `5342206`. Trong **Luyện bắn → Bài tập hiệu ứng**, người chơi dùng bộ chọn và nút Bắn như trong trận. Mỗi bài có gợi ý, toàn bộ quỹ đạo dự báo, Bot Mây phản hồi theo kịch bản khi cần, nút thử lại và thông báo kết quả. Khi đạt bài cuối, có thể quay về luyện bắn hoặc thử lại bài đó.

| Bài | Điều người chơi thấy |
| --- | --- |
| Tụ Lực | Một phát trúng gây 46 sát thương |
| Giáp Tre | Đòn đáp trả giảm từ 34 xuống 16 |
| Nhựa Lá | Hồi từ 56 lên 74 HP |
| Nặng Nòng | Bot Mây đặt lực 65% và bắn với lực thực tế 57% |
| Tàn Hồng | Mất 6 HP sau mỗi lượt của Bot Mây, trong hai lượt |
| Rỉ Đồng | Phát trúng nối tiếp được cộng 10 sát thương |

Bài dùng `createMatch` và `fire` hiện có. Gợi ý mở màn là 45° / 65%. Bài Rỉ Đồng dạy điều chỉnh theo gió ở lượt 3 bằng 45° / 59%. Bài hồi máu khởi động ở 56 HP. Bot luyện làm mẫu bằng lực 65%. Đổi chế độ, bắt đầu lại bài hoặc vào trận online hủy các lượt bot và đạn đang chờ của bài cũ. Bài tập lưu tiến độ trong phiên và chơi được khi tắt mạng.

## Kiểm thử

Studio Game Designer, Game Feel và QA & Playtest. Vai trò Game Designer và QA Lead. Graphify AST trong prototype với `judgeDrill` và `startDrill`, sâu 1. Bảy ca mới chấm sáu tình huống từ kết quả engine và nhắc lại khi chọn sai hoặc trượt. Chơi thử với người mới trên thiết bị thật còn chờ. Hạng mục tiếp theo trong Mốc C là thêm bản đồ. [Lộ trình](PLAN-v0.2.md).

- **65/65 ca module**, năm script kiểm HTML, hai bản HTML khớp byte và chứa 33 PNG.
- **16/16 ca Chromium** cho sân và HTML offline. **3/3 ca WebKit chọn lọc** cho nút bắn ở 320×568, chuyển động mặc định và toàn bộ khóa tập. Cả hai trình duyệt hoàn thành qua sáu bài với mạng tắt.
- **3/3 ca online Chromium** cho phòng bằng mã, ghép nhanh, tải lại, đấu lại và cập nhật hiệu ứng.
