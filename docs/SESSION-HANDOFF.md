# Bàn giao · 03/12/2026

## Pháo Đài Gió · Học chơi ba bước

`codex/sky-artillery-guided-course` từ `4cc3559`. Nối góc/lực, đọc gió, phá mái thành khóa ngắn, lưu bước đã đạt và sang đấu bot. Studio Game Designer, UI/UX, QA & Playtest. Graphify `startDrill`/`renderDrill`/`playShot`, sâu 1. Qua 108 module, 24 Chromium cục bộ, 25 online, 3 WebKit và năm script HTML. [QA](sky-artillery/GUIDED-COURSE-QA.md). Tiếp: chọn chỗ đứng theo mục 2, rồi QA người mới/thiết bị thật.

## Pháo Đài Gió · Hủy ghép khi mất mạng

`codex/sky-artillery-exit-recovery` từ `e870ace`. Giữ yêu cầu hủy/rời đến khi xác nhận, kể cả tải lại. Studio UI/UX và QA & Playtest. Graphify `runAction`/`poll`/`showError`, sâu 1. Qua 24/24 online Chromium, 5/5 ca phục hồi WebKit, 106/106 module và 2/2 HTML offline. [QA](sky-artillery/EXIT-RECOVERY-QA.md). Còn thử hai thiết bị thật.

## Pháo Đài Gió · Dự báo gió

`codex/sky-artillery-wind-forecast` từ `9fdbdd5`. Dự báo gió, tùy chọn Bình lặng. Studio Game Design, UI/UX, QA & Playtest. Graphify `windFor`/`nextTeamTurn`/`mountLocalRoom`, sâu 1. Còn thử thiết bị thật và beta. [QA](sky-artillery/WIND-FORECAST-QA.md).

## Pháo Đài Gió · Nền đã có

Phòng riêng/ghép nhanh 1v1–4v4, ba sân, bốn vũ khí, bot offline, tủ đồ bốn ô và phục hồi phát bắn. Máy chủ thử lưu phòng trong RAM. [Online](sky-artillery/ONLINE-FORMATS-QA.md), [bot](sky-artillery/BOT-PRACTICE-QA.md), [tủ đồ](sky-artillery/WARDROBE-QA.md), [mất phản hồi](sky-artillery/NETWORK-RECOVERY-QA.md). Chưa merge/deploy game. Còn kiểm hai thiết bị thật, mạng chậm và 5 người mới (4/5 bắn có chủ đích trong 30 giây, hiểu một cú lệch do gió). [Lộ trình](sky-artillery/PLAN-v0.2.md).

## Snake Legend · 27/11/2026 · Toàn hành trình

`codex/snake-full-campaign` tiếp trên PR #51 tại `9d9ead0`. 20 màn chính qua Thảo Nguyên Xanh, Suối Hổ Phách và Đền Bình Minh. Có cổng mở chương, mốc giữa màn và đoạn kết. Hai vùng mới lưu theo hồ sơ trên máy. R01 dùng bản đồ, chữ ký và quy trình xác minh cũ. Sáu Đường thử vẫn có ở Hành trình. [Thẻ Snake](plans/SNAKE.md), [Thiết kế](snake/CAMPAIGN-LEVEL-DESIGN.md).

Studio Level Design, GDD Architect, QA & Playtest. Vai trò Team Level, Level Designer và QA Lead. Graphify AST Snake 523 nút/1.342 cạnh, seed `campaignMap`, depth 1/budget 1.000. Engine qua 20 màn và 6 Đường thử. Mười màn mới đạt 30 sao, ba tim. Chromium kiểm mốc 2-1, thắng cả sáu Đường thử qua joystick và kiểm gói HTML chạy 3-1 khi tắt mạng. [QA](qa/SNAKE-FULL-CAMPAIGN-2026-11-26.md).

Chủ dự án duyệt merge. [PR #52](https://github.com/ducpham2806/Arcade-x/pull/52) đích `main` gom đủ #48–#51. CI #99 qua `verify` và phát hiện nút Bắt đầu bị cắt ở 320×568 trong `snake_ui`. Đã thu gọn Hành trình trên màn thấp, 5/5 Chromium qua khi kiểm lại cả chương mới và R01. Studio Game Release & LiveOps, vai trò Release Lead. Graphify AST Snake 523 nút/1.342 cạnh, seed `mountJourney`, depth 1/budget 900. Đã merge #52 vào main tại `d23f60a`. Thiết bị thật và thử độ khó với người chơi mới còn chờ.
