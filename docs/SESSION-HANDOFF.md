# Bàn giao · 04/12/2026 (trước merge)

## ACTIVE · Pháo Đài Gió · Tích hợp main

Chủ dự án yêu cầu làm tiếp và **merge toàn bộ vào main sau lượt này**. Nhánh `codex/sky-artillery-main-integration` gom `527ab53` và PR #54 (`9718d35`), nền main `878cc54`. Trạng thái merge/SHA cuối xem [PR #55](https://github.com/ducpham2806/Arcade-x/pull/55). Không hỏi lại quyền merge; chỉ merge khi đủ CI.

Có offline, bot, phòng riêng/ghép nhanh 1v1–4v4, ba sân, bốn vũ khí, sáu hiệu ứng, tủ đồ, khóa học, di chuyển và tổng kết. Tích hợp các sửa OWR về kéo lực, hướng dẫn, replay và trợ năng. Nút Bắn giữ focus bằng aria-disabled; VFX vẫn bật mặc định. [Bản tích hợp](sky-artillery/MAIN-INTEGRATION-QA.md), [kế hoạch](sky-artillery/PLAN-v0.2.md).

Qua 188 module, 27 Chromium cục bộ, 27 online. Bổ sung runner npm và CI riêng Pháo Đài Gió, giữ HTML offline/ảnh thành artifact. Studio Game Release & LiveOps, QA & Playtest; Release Lead. Graphify AST module 685 nút/1660 cạnh; tra luồng render/forecast/charge sâu 1.

PR #55 đã mở. CI tìm thấy font rộng che nút 1v1/2v2 và bot ở 320×568; đã sửa và thêm kiểm font. Tiếp tục: chờ đủ CI verify/snake_ui/sky_artillery rồi merge theo yêu cầu. Kiểm trạng thái PR và lịch sử main trước lượt mới; không áp lại nhánh đã gom. Chưa có hạ tầng online công khai, tài khoản, launcher hoặc nghiệm thu người thật/Android/iOS; không tuyên bố hoàn tất phát hành. [Bàn giao trước](archive/SESSION-HANDOFF-2026-12-03-before-main-integration.md); [nhánh OWR](archive/SESSION-HANDOFF-2026-12-03-before-owr-integration.md).

## Snake Legend · 27/11/2026 · Toàn hành trình

`codex/snake-full-campaign` tiếp trên PR #51 tại `9d9ead0`. 20 màn chính qua Thảo Nguyên Xanh, Suối Hổ Phách và Đền Bình Minh. Có cổng mở chương, mốc giữa màn và đoạn kết. Hai vùng mới lưu theo hồ sơ trên máy. R01 dùng bản đồ, chữ ký và quy trình xác minh cũ. Sáu Đường thử vẫn có ở Hành trình. [Thẻ Snake](plans/SNAKE.md), [Thiết kế](snake/CAMPAIGN-LEVEL-DESIGN.md).

Studio Level Design, GDD Architect, QA & Playtest. Vai trò Team Level, Level Designer và QA Lead. Graphify AST Snake 523 nút/1.342 cạnh, seed `campaignMap`, depth 1/budget 1.000. Engine qua 20 màn và 6 Đường thử. Mười màn mới đạt 30 sao, ba tim. Chromium kiểm mốc 2-1, thắng cả sáu Đường thử qua joystick và kiểm gói HTML chạy 3-1 khi tắt mạng. [QA](qa/SNAKE-FULL-CAMPAIGN-2026-11-26.md).

Chủ dự án duyệt merge. [PR #52](https://github.com/ducpham2806/Arcade-x/pull/52) đích `main` gom đủ #48–#51. CI #99 qua `verify` và phát hiện nút Bắt đầu bị cắt ở 320×568 trong `snake_ui`. Đã thu gọn Hành trình trên màn thấp, 5/5 Chromium qua khi kiểm lại cả chương mới và R01. Studio Game Release & LiveOps, vai trò Release Lead. Graphify AST Snake 523 nút/1.342 cạnh, seed `mountJourney`, depth 1/budget 900. Đã merge #52 vào main tại `d23f60a`. Thiết bị thật và thử độ khó với người chơi mới còn chờ.
