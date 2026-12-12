# Bàn giao · 11/12/2026

## Pháo Đài Gió · Khôi phục yêu cầu vào online

PR #55 và #54 đã merge vào main `bc64eff` sau full CI [47233563166](https://github.com/ducpham2806/Arcade-x/actions/runs/47233563166). Không merge lại nhánh tích hợp. Có offline/bot, ba sân, bốn vũ khí, sáu hiệu ứng và online 1v1–4v4. VFX bật mặc định. Qua 188 module, 27 cục bộ và 27 online; chưa public online/launcher hoặc nghiệm thu thiết bị/người chơi thật.

Nhánh `codex/sky-artillery-entry-recovery`: lưu phiên trước khi nhận ghế, khôi phục đúng yêu cầu qua mất mạng, tải lại và hủy. Review 11/12 giữ thứ tự ghép theo lúc nhận yêu cầu và từ chối vũ khí phụ `null`. Node 24 qua 33 ca service. Studio Game QA & Playtest, Game Release & LiveOps; QA Lead và Release Lead. Graphify AST module 687 nút/1.670 cạnh, `saveEntry` và `join` sâu 1, budget 900. [QA](sky-artillery/ENTRY-RECOVERY-QA.md).

Anh duyệt merge khi đủ CI. Xem kết quả ba job và SHA merge ở [PR #56](https://github.com/ducpham2806/Arcade-x/pull/56). Việc sau tích hợp là [Mốc D](sky-artillery/PLAN-v0.2.md) theo hạ tầng được duyệt. [Bàn giao trước review](archive/SESSION-HANDOFF-2026-12-11-before-entry-review.md).

## Snake Legend · 27/11/2026 · Toàn hành trình

`codex/snake-full-campaign` tiếp trên PR #51 tại `9d9ead0`. 20 màn chính qua Thảo Nguyên Xanh, Suối Hổ Phách và Đền Bình Minh. Có cổng mở chương, mốc giữa màn và đoạn kết. Hai vùng mới lưu theo hồ sơ trên máy. R01 dùng bản đồ, chữ ký và quy trình xác minh cũ. Sáu Đường thử vẫn có ở Hành trình. [Thẻ Snake](plans/SNAKE.md), [Thiết kế](snake/CAMPAIGN-LEVEL-DESIGN.md).

Studio Level Design, GDD Architect, QA & Playtest. Vai trò Team Level, Level Designer và QA Lead. Graphify AST Snake 523 nút/1.342 cạnh, seed `campaignMap`, depth 1/budget 1.000. Engine qua 20 màn và 6 Đường thử. Mười màn mới đạt 30 sao, ba tim. Chromium kiểm mốc 2-1, thắng cả sáu Đường thử qua joystick và kiểm gói HTML chạy 3-1 khi tắt mạng. [QA](qa/SNAKE-FULL-CAMPAIGN-2026-11-26.md).

Chủ dự án duyệt merge. [PR #52](https://github.com/ducpham2806/Arcade-x/pull/52) đích `main` gom đủ #48–#51. CI #99 qua `verify` và phát hiện nút Bắt đầu bị cắt ở 320×568 trong `snake_ui`. Đã thu gọn Hành trình trên màn thấp, 5/5 Chromium qua khi kiểm lại cả chương mới và R01. Studio Game Release & LiveOps, vai trò Release Lead. Graphify AST Snake 523 nút/1.342 cạnh, seed `mountJourney`, depth 1/budget 900. Đã merge #52 vào main tại `d23f60a`. Thiết bị thật và thử độ khó với người chơi mới còn chờ.
