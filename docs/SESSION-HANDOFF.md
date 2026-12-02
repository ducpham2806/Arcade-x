# Bàn giao · 02/12/2026

## Pháo Đài Gió · Mốc A

Nhánh `codex/sky-artillery-milestone-a-browser-qa` từ `878cc54`. Sân và điều khiển chính cùng hiện trên bốn khung di động. Nút Bắn giữ tiêu điểm sau Enter. Qua 8/8 ca Chromium, 45/45 module và năm script HTML. Ván 1v1 chơi hết và đặt lại từ nội dung HTML với mạng tắt. [Bản thử](../prototypes/sky-artillery/README.md), [QA](sky-artillery/MILESTONE-A-QA.md).

Studio QA & Playtest, Input Systems, vai trò QA Lead. Graphify AST trong prototype, seed `shot`, depth 1. Chờ thử trên thiết bị thật với 5 người mới, mục tiêu 4/5 bắn có chủ đích trong 30 giây và hiểu một cú lệch do gió. Sau đó mới xét [Mốc B](sky-artillery/PLAN-v0.2.md).

Tiếp trên cùng nhánh, đạn bay và VFX mặc định chạy cả khi hệ thống báo giảm chuyển động. Tùy chọn trong game lưu theo trình duyệt. Chromium 9/9, WebKit qua ca hiệu ứng. Studio Accessibility Auditor và QA & Playtest, Graphify seed `runImpact`, depth 1.

Thêm bài Đọc gió ngang. Bắn 45°/65% từ lượt đầu để thấy trúng khi lặng và trượt khi gió phải. Chromium 10/10, WebKit qua bài, module 46/46. Studio Game Designer và QA & Playtest, Graphify seed `compareLastShot`, depth 1.

Phòng chờ thử 1v1 trên cùng máy có đổi đội, hai xác nhận và đếm ngược. Vào trận giữ người ở đúng đội. Chromium 11/11, WebKit qua phòng, HTML chạy trọn ván khi tắt mạng. Studio Game UI/UX và QA & Playtest, Graphify seed `mountLocalRoom`, depth 1.

## Snake Legend · 27/11/2026 · Toàn hành trình

`codex/snake-full-campaign` tiếp trên PR #51 tại `9d9ead0`. 20 màn chính qua Thảo Nguyên Xanh, Suối Hổ Phách và Đền Bình Minh. Có cổng mở chương, mốc giữa màn và đoạn kết. Hai vùng mới lưu theo hồ sơ trên máy. R01 dùng bản đồ, chữ ký và quy trình xác minh cũ. Sáu Đường thử vẫn có ở Hành trình. [Thẻ Snake](plans/SNAKE.md), [Thiết kế](snake/CAMPAIGN-LEVEL-DESIGN.md).

Studio Level Design, GDD Architect, QA & Playtest. Vai trò Team Level, Level Designer và QA Lead. Graphify AST Snake 523 nút/1.342 cạnh, seed `campaignMap`, depth 1/budget 1.000. Engine qua 20 màn và 6 Đường thử. Mười màn mới đạt 30 sao, ba tim. Chromium kiểm mốc 2-1, thắng cả sáu Đường thử qua joystick và kiểm gói HTML chạy 3-1 khi tắt mạng. [QA](qa/SNAKE-FULL-CAMPAIGN-2026-11-26.md).

Chủ dự án duyệt merge. [PR #52](https://github.com/ducpham2806/Arcade-x/pull/52) đích `main` gom đủ #48–#51. CI #99 qua `verify` và phát hiện nút Bắt đầu bị cắt ở 320×568 trong `snake_ui`. Đã thu gọn Hành trình trên màn thấp, 5/5 Chromium qua khi kiểm lại cả chương mới và R01. Studio Game Release & LiveOps, vai trò Release Lead. Graphify AST Snake 523 nút/1.342 cạnh, seed `mountJourney`, depth 1/budget 900. Đã merge #52 vào main tại `d23f60a`. Thiết bị thật và thử độ khó với người chơi mới còn chờ.
