# Bàn giao · 12/12/2026

## ACTIVE · Pháo Đài Gió · Mốc D beta kín

12/12: Render `58e8868` qua thêm 4v4 ở 128/64 kbit/s, mất 13/76 lần hỏi trạng thái và mất phản hồi một phát đã nhận. Cả tám phiên thấy đúng kết quả, ghế ngắt rồi reload giữ đúng lượt và HP. Chuẩn bị [icon và banner](../art/launcher/sky-artillery/README.md) cho launcher, nối vào build beta. Còn thử trên thiết bị thật. Public tắt.

`codex/sky-artillery-beta` từ `main@3619649` ([PR #56](https://github.com/ducpham2806/Arcade-x/pull/56) đã merge sau CI #110). Anh yêu cầu máy chủ riêng và thẻ launcher cho nhóm beta, giữ public tắt. Beta có cổng mã mời, phục vụ chung launcher và phòng trên Node, tách khỏi Supabase. Build thường không chứa thẻ hoặc route beta. Local qua build/lint, kiểm cổng và hai phiên Chromium vào trận tại 390×844/320×568. Studio Backend Architect, QA & Playtest, Release & LiveOps; QA Lead/Release Lead. Graphify AST launcher 84 nút/164 cạnh, game 701/1.712, sâu 1/budget 900.

[Beta HTTPS](https://arcadex-sky-beta.onrender.com/) trên Render Free riêng. `58e8868` qua 4v4 tám phiên, thêm 650 ms mỗi yêu cầu ở một ghế và ngắt/bật mạng rồi reload ghế khác. Giữ đúng ghế, lượt và HP. API thiếu cookie trả 401, Netlify chưa có game. [CI #113](https://github.com/ducpham2806/Arcade-x/actions/runs/48731907207) xanh đủ ba job. [PR #57](https://github.com/ducpham2806/Arcade-x/pull/57) vẫn nháp. Còn thử với người và thiết bị thật. [Bằng chứng](sky-artillery/BETA.md) · [Bàn giao trước beta](archive/SESSION-HANDOFF-2026-12-11-before-sky-beta.md).

## Snake Legend · 27/11/2026 · Toàn hành trình

`codex/snake-full-campaign` tiếp trên PR #51 tại `9d9ead0`. 20 màn chính qua Thảo Nguyên Xanh, Suối Hổ Phách và Đền Bình Minh. Có cổng mở chương, mốc giữa màn và đoạn kết. Hai vùng mới lưu theo hồ sơ trên máy. R01 dùng bản đồ, chữ ký và quy trình xác minh cũ. Sáu Đường thử vẫn có ở Hành trình. [Thẻ Snake](plans/SNAKE.md), [Thiết kế](snake/CAMPAIGN-LEVEL-DESIGN.md).

Studio Level Design, GDD Architect, QA & Playtest. Vai trò Team Level, Level Designer và QA Lead. Graphify AST Snake 523 nút/1.342 cạnh, seed `campaignMap`, depth 1/budget 1.000. Engine qua 20 màn và 6 Đường thử. Mười màn mới đạt 30 sao, ba tim. Chromium kiểm mốc 2-1, thắng cả sáu Đường thử qua joystick và kiểm gói HTML chạy 3-1 khi tắt mạng. [QA](qa/SNAKE-FULL-CAMPAIGN-2026-11-26.md).

Chủ dự án duyệt merge. [PR #52](https://github.com/ducpham2806/Arcade-x/pull/52) đích `main` gom đủ #48–#51. CI #99 qua `verify` và phát hiện nút Bắt đầu bị cắt ở 320×568 trong `snake_ui`. Đã thu gọn Hành trình trên màn thấp, 5/5 Chromium qua khi kiểm lại cả chương mới và R01. Studio Game Release & LiveOps, vai trò Release Lead. Graphify AST Snake 523 nút/1.342 cạnh, seed `mountJourney`, depth 1/budget 900. Đã merge #52 vào main tại `d23f60a`. Thiết bị thật và thử độ khó với người chơi mới còn chờ.
