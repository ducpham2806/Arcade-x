# Bàn giao · 04/12/2026

## DONE nhánh · Pháo Đài Gió · Khôi phục yêu cầu vào online

PR #55 và #54 đã merge vào main `bc64eff` sau full CI [47233563166](https://github.com/ducpham2806/Arcade-x/actions/runs/47233563166). Không merge lại nhánh tích hợp. Có offline/bot, ba sân, bốn vũ khí, sáu hiệu ứng và online 1v1–4v4. VFX bật mặc định. Qua 188 module, 27 cục bộ và 27 online; chưa public online/launcher hoặc nghiệm thu thiết bị/người chơi thật.

Nhánh `codex/sky-artillery-entry-recovery` từ main. Đã sửa mất phản hồi lúc tạo/vào phòng hoặc ghép nhanh: lưu phiên trước khi nhận ghế, gửi lại đúng yêu cầu thay vì tạo ghế trùng, giữ ý định qua reload và hủy. Studio Backend Architect, QA & Playtest; vai trò QA Lead. Qua 194 module, 38 online toàn bộ + 1 ca hủy sớm; đã xem ảnh 320×568. Graphify module 687 nút/1.669 cạnh, saveEntry sâu 1/budget 900. HTML offline giữ nguyên byte main. [QA](sky-artillery/ENTRY-RECOVERY-QA.md). Chưa merge lượt này; bước tiếp là review nhánh và chuẩn bị Mốc D theo hạ tầng được duyệt.

[Bản tích hợp](sky-artillery/MAIN-INTEGRATION-QA.md), [lộ trình](sky-artillery/PLAN-v0.2.md), [bàn giao trước](archive/SESSION-HANDOFF-2026-12-04-before-entry-recovery.md). Quyền merge lượt tích hợp đã thực hiện; lượt mới commit/push nhánh, chưa tự mở dịch vụ hay merge main.

## Snake Legend · 27/11/2026 · Toàn hành trình

`codex/snake-full-campaign` tiếp trên PR #51 tại `9d9ead0`. 20 màn chính qua Thảo Nguyên Xanh, Suối Hổ Phách và Đền Bình Minh. Có cổng mở chương, mốc giữa màn và đoạn kết. Hai vùng mới lưu theo hồ sơ trên máy. R01 dùng bản đồ, chữ ký và quy trình xác minh cũ. Sáu Đường thử vẫn có ở Hành trình. [Thẻ Snake](plans/SNAKE.md), [Thiết kế](snake/CAMPAIGN-LEVEL-DESIGN.md).

Studio Level Design, GDD Architect, QA & Playtest. Vai trò Team Level, Level Designer và QA Lead. Graphify AST Snake 523 nút/1.342 cạnh, seed `campaignMap`, depth 1/budget 1.000. Engine qua 20 màn và 6 Đường thử. Mười màn mới đạt 30 sao, ba tim. Chromium kiểm mốc 2-1, thắng cả sáu Đường thử qua joystick và kiểm gói HTML chạy 3-1 khi tắt mạng. [QA](qa/SNAKE-FULL-CAMPAIGN-2026-11-26.md).

Chủ dự án duyệt merge. [PR #52](https://github.com/ducpham2806/Arcade-x/pull/52) đích `main` gom đủ #48–#51. CI #99 qua `verify` và phát hiện nút Bắt đầu bị cắt ở 320×568 trong `snake_ui`. Đã thu gọn Hành trình trên màn thấp, 5/5 Chromium qua khi kiểm lại cả chương mới và R01. Studio Game Release & LiveOps, vai trò Release Lead. Graphify AST Snake 523 nút/1.342 cạnh, seed `mountJourney`, depth 1/budget 900. Đã merge #52 vào main tại `d23f60a`. Thiết bị thật và thử độ khó với người chơi mới còn chờ.
