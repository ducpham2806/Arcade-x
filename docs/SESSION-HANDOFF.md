# Bàn giao · 02/12/2026

## Pháo Đài Gió · Hiệu ứng chiến thuật

`codex/sky-artillery-status-effects` từ `b4babe6`. Sáu hiệu ứng có lợi/bất lợi cho 1v1 và bot. Studio Game Designer, Game Feel và QA & Playtest. Vai trò Game Designer và QA Lead. Graphify AST `resolveTurn`/`effectivePower`, sâu 1. Còn cân bằng với người thật. [Luật và QA](sky-artillery/TACTICS-QA.md), [VFX nền](sky-artillery/VFX-QA.md).

## Pháo Đài Gió · Đấu bot offline

Nhánh `codex/sky-artillery-bot-practice` từ `8fb9ab6`. Phòng chờ mở đấu tập Dễ/Tiêu chuẩn, bot dùng bộ luật hiện có. Sửa tràn thanh chế độ ở 320 px. Chromium 13/13 ca sân và offline, 2/2 online, module 52/52. WebKit qua cửa phòng và đổi lượt bot. Studio Game AI và QA & Playtest, Graphify seed `planBotShot`, depth 1. Còn thử độ khó với người thật. [Kiểm thử](sky-artillery/BOT-PRACTICE-QA.md).

## Pháo Đài Gió · Bản thử online 1v1

Nhánh `codex/sky-artillery-online-1v1` từ `39b8966`. Máy chủ Node có phòng riêng, ghép nhanh, đổi đội, đồng hồ, kết quả, đấu lại và giữ ghế 30 giây. Chromium 2/2 và WebKit 2/2 ca online, 11/11 ca Chromium cục bộ, 50/50 module. Chạy trên máy chủ thử nghiệm, trạng thái phòng lưu trong RAM. [QA và cách chạy](sky-artillery/MILESTONE-B-QA.md).

Studio Backend Architect và QA & Playtest, vai trò Backend Architect/QA Lead. Graphify trong prototype, seed `shot` và `createOnlineService`, depth 1. Còn kiểm hai thiết bị thật và mạng chậm trước khi phát hành. [Lộ trình](sky-artillery/PLAN-v0.2.md).

Mốc A có bản offline, sân tập gió ngang và phòng chờ chuyền máy. Vẫn chờ năm người mới, mục tiêu 4/5 bắn có chủ đích trong 30 giây và hiểu một cú lệch do gió. [QA Mốc A](sky-artillery/MILESTONE-A-QA.md).

## Snake Legend · 27/11/2026 · Toàn hành trình

`codex/snake-full-campaign` tiếp trên PR #51 tại `9d9ead0`. 20 màn chính qua Thảo Nguyên Xanh, Suối Hổ Phách và Đền Bình Minh. Có cổng mở chương, mốc giữa màn và đoạn kết. Hai vùng mới lưu theo hồ sơ trên máy. R01 dùng bản đồ, chữ ký và quy trình xác minh cũ. Sáu Đường thử vẫn có ở Hành trình. [Thẻ Snake](plans/SNAKE.md), [Thiết kế](snake/CAMPAIGN-LEVEL-DESIGN.md).

Studio Level Design, GDD Architect, QA & Playtest. Vai trò Team Level, Level Designer và QA Lead. Graphify AST Snake 523 nút/1.342 cạnh, seed `campaignMap`, depth 1/budget 1.000. Engine qua 20 màn và 6 Đường thử. Mười màn mới đạt 30 sao, ba tim. Chromium kiểm mốc 2-1, thắng cả sáu Đường thử qua joystick và kiểm gói HTML chạy 3-1 khi tắt mạng. [QA](qa/SNAKE-FULL-CAMPAIGN-2026-11-26.md).

Chủ dự án duyệt merge. [PR #52](https://github.com/ducpham2806/Arcade-x/pull/52) đích `main` gom đủ #48–#51. CI #99 qua `verify` và phát hiện nút Bắt đầu bị cắt ở 320×568 trong `snake_ui`. Đã thu gọn Hành trình trên màn thấp, 5/5 Chromium qua khi kiểm lại cả chương mới và R01. Studio Game Release & LiveOps, vai trò Release Lead. Graphify AST Snake 523 nút/1.342 cạnh, seed `mountJourney`, depth 1/budget 900. Đã merge #52 vào main tại `d23f60a`. Thiết bị thật và thử độ khó với người chơi mới còn chờ.
