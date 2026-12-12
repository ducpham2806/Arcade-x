# Bàn giao · 12/12/2026

## ACTIVE · Pháo Đài Gió · Phát hành launcher

12/12/2026 đã phát hành bản cục bộ qua [PR #57](https://github.com/ducpham2806/Arcade-x/pull/57), main b233dcc, CI #118 và Netlify đã xác minh. Anh duyệt mở online 1v1–4v4 ngay, bỏ điều kiện nghiệm thu điện thoại thật. Nhánh codex/sky-online-public thêm máy chủ phòng riêng Render Free và gói launcher có Online. Chờ CI, merge, xác minh live. [Phát hành](sky-artillery/PUBLIC-LAUNCHER.md) · [Beta](sky-artillery/BETA.md) · [Bàn giao trước](archive/SESSION-HANDOFF-2026-12-12-before-sky-public.md).

Studio Release Lead và QA Lead. Graphify AST prototypes/sky-artillery tại b233dcc, 689 nút/1.705 cạnh, createOnlineServer sâu 1/budget 800. Đối chiếu nguồn server, UI và gói đầu ra. Chromium 390×844 mở đủ bốn cỡ phòng và mở lại game offline. Chưa nghiệm thu Android/iPhone thật.

## Snake Legend · 27/11/2026 · Toàn hành trình

`codex/snake-full-campaign` tiếp trên PR #51 tại `9d9ead0`. 20 màn chính qua Thảo Nguyên Xanh, Suối Hổ Phách và Đền Bình Minh. Có cổng mở chương, mốc giữa màn và đoạn kết. Hai vùng mới lưu theo hồ sơ trên máy. R01 dùng bản đồ, chữ ký và quy trình xác minh cũ. Sáu Đường thử vẫn có ở Hành trình. [Thẻ Snake](plans/SNAKE.md), [Thiết kế](snake/CAMPAIGN-LEVEL-DESIGN.md).

Studio Level Design, GDD Architect, QA & Playtest. Vai trò Team Level, Level Designer và QA Lead. Graphify AST Snake 523 nút/1.342 cạnh, seed `campaignMap`, depth 1/budget 1.000. Engine qua 20 màn và 6 Đường thử. Mười màn mới đạt 30 sao, ba tim. Chromium kiểm mốc 2-1, thắng cả sáu Đường thử qua joystick và kiểm gói HTML chạy 3-1 khi tắt mạng. [QA](qa/SNAKE-FULL-CAMPAIGN-2026-11-26.md).

Chủ dự án duyệt merge. [PR #52](https://github.com/ducpham2806/Arcade-x/pull/52) đích `main` gom đủ #48–#51. CI #99 qua `verify` và phát hiện nút Bắt đầu bị cắt ở 320×568 trong `snake_ui`. Đã thu gọn Hành trình trên màn thấp, 5/5 Chromium qua khi kiểm lại cả chương mới và R01. Studio Game Release & LiveOps, vai trò Release Lead. Graphify AST Snake 523 nút/1.342 cạnh, seed `mountJourney`, depth 1/budget 900. Đã merge #52 vào main tại `d23f60a`. Thiết bị thật và thử độ khó với người chơi mới còn chờ.
