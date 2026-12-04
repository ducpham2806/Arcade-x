# Bàn giao · 03/12/2026

## Pháo Đài Gió · Tổng kết online

`codex/sky-artillery-match-summary` từ `f66f7cc`. Máy chủ giữ phát bắn, sát thương đạn, pháo hạ và thời lượng. Hai bảng đội ở Phòng online sau trận; giữ qua tải lại, xóa khi đấu lại. Qua 115 module, Chromium 1v1/4v4, WebKit 1v1 và năm script offline. Studio Game UI/UX, QA & Playtest; QA Lead. Graphify module 462 nút, seed createOnlineService sâu 1/budget 900. [QA](sky-artillery/MATCH-SUMMARY-QA.md). Chờ người thật/thiết bị, không triển khai production.

## Pháo Đài Gió · Di chuyển

`f66f7cc`: hai bước 12 đơn vị/lượt, phạm vi ±24 quanh điểm xuất phát; A/D + cảm ứng, tọa độ thật cho đạn/bot. Qua 114 module, 25 cục bộ, 27 online, 3 WebKit. [QA](sky-artillery/MOVEMENT-QA.md). Tiếp: đo 20 trận 4v4, cân bằng di chuyển/thiết bị thật và tích hợp launcher theo gate phát hành.

## Pháo Đài Gió · Nền đã có

Phòng riêng/ghép nhanh 1v1–4v4, ba sân, bốn vũ khí, bot offline, tủ đồ bốn ô, dự báo gió, phục hồi phát bắn và hủy ghép khi mất mạng. Máy chủ thử lưu phòng trong RAM. [Online](sky-artillery/ONLINE-FORMATS-QA.md), [bot](sky-artillery/BOT-PRACTICE-QA.md), [tủ đồ](sky-artillery/WARDROBE-QA.md), [gió](sky-artillery/WIND-FORECAST-QA.md), [mất phản hồi](sky-artillery/NETWORK-RECOVERY-QA.md), [hủy ghép](sky-artillery/EXIT-RECOVERY-QA.md).

`70aa568` có [khóa ba bước](sky-artillery/GUIDED-COURSE-QA.md), lưu bước hoàn thành và sang bot. Qua 108 module, 24 Chromium cục bộ, 25 online và 3 WebKit. Chưa merge/deploy game. Còn kiểm hai thiết bị thật, mạng chậm và 5 người mới (4/5 bắn có chủ đích trong 30 giây, hiểu một cú lệch do gió). [Lộ trình](sky-artillery/PLAN-v0.2.md).

## Snake Legend · 27/11/2026 · Toàn hành trình

`codex/snake-full-campaign` tiếp trên PR #51 tại `9d9ead0`. 20 màn chính qua Thảo Nguyên Xanh, Suối Hổ Phách và Đền Bình Minh. Có cổng mở chương, mốc giữa màn và đoạn kết. Hai vùng mới lưu theo hồ sơ trên máy. R01 dùng bản đồ, chữ ký và quy trình xác minh cũ. Sáu Đường thử vẫn có ở Hành trình. [Thẻ Snake](plans/SNAKE.md), [Thiết kế](snake/CAMPAIGN-LEVEL-DESIGN.md).

Studio Level Design, GDD Architect, QA & Playtest. Vai trò Team Level, Level Designer và QA Lead. Graphify AST Snake 523 nút/1.342 cạnh, seed `campaignMap`, depth 1/budget 1.000. Engine qua 20 màn và 6 Đường thử. Mười màn mới đạt 30 sao, ba tim. Chromium kiểm mốc 2-1, thắng cả sáu Đường thử qua joystick và kiểm gói HTML chạy 3-1 khi tắt mạng. [QA](qa/SNAKE-FULL-CAMPAIGN-2026-11-26.md).

Chủ dự án duyệt merge. [PR #52](https://github.com/ducpham2806/Arcade-x/pull/52) đích `main` gom đủ #48–#51. CI #99 qua `verify` và phát hiện nút Bắt đầu bị cắt ở 320×568 trong `snake_ui`. Đã thu gọn Hành trình trên màn thấp, 5/5 Chromium qua khi kiểm lại cả chương mới và R01. Studio Game Release & LiveOps, vai trò Release Lead. Graphify AST Snake 523 nút/1.342 cạnh, seed `mountJourney`, depth 1/budget 900. Đã merge #52 vào main tại `d23f60a`. Thiết bị thật và thử độ khó với người chơi mới còn chờ.
