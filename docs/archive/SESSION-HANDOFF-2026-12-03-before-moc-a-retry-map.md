# Bàn giao · 27/11/2026 · Snake Legend toàn hành trình

`codex/snake-full-campaign` tiếp trên PR #51 tại `9d9ead0`. 20 màn chính qua Thảo Nguyên Xanh, Suối Hổ Phách và Đền Bình Minh. Có cổng mở chương, mốc giữa màn và đoạn kết. Hai vùng mới lưu theo hồ sơ trên máy. R01 dùng bản đồ, chữ ký và quy trình xác minh cũ. Sáu Đường thử vẫn có ở Hành trình. [Thẻ Snake](plans/SNAKE.md), [Thiết kế](snake/CAMPAIGN-LEVEL-DESIGN.md).

Studio Level Design, GDD Architect, QA & Playtest. Vai trò Team Level, Level Designer và QA Lead. Graphify AST Snake 523 nút/1.342 cạnh, seed `campaignMap`, depth 1/budget 1.000. Engine qua 20 màn và 6 Đường thử. Mười màn mới đạt 30 sao, ba tim. Chromium kiểm mốc 2-1, thắng cả sáu Đường thử qua joystick và kiểm gói HTML chạy 3-1 khi tắt mạng. [QA](qa/SNAKE-FULL-CAMPAIGN-2026-11-26.md).

Chủ dự án duyệt merge. [PR #52](https://github.com/ducpham2806/Arcade-x/pull/52) đích `main` gom đủ #48–#51. CI #99 qua `verify` và phát hiện nút Bắt đầu bị cắt ở 320×568 trong `snake_ui`. Đã thu gọn Hành trình trên màn thấp, 5/5 Chromium qua khi kiểm lại cả chương mới và R01. Studio Game Release & LiveOps, vai trò Release Lead. Graphify AST Snake 523 nút/1.342 cạnh, seed `mountJourney`, depth 1/budget 900. Kiểm đủ CI của bản sửa trước merge. Thiết bị thật và thử độ khó với người chơi mới còn chờ.

## Pháo Đài Gió · 29/11/2026

Ứng viên cục bộ trong [bản thử tách riêng](../prototypes/sky-artillery/README.md) và [kế hoạch](sky-artillery/PLAN-v0.2.md). Studio Design/Asset Pipeline/UX/QA; chưa chạy Graphify (truy vết ký hiệu và checksum). Tiếp theo là kiểm bàn phím trình duyệt, thiết bị và thử Mốc A với người mới. Giữ Mốc B, sảnh và production nguyên trạng.

### 03/12/2026 · Pháo Đài Gió · Kiểm phản hồi góc/lực và chuyển động

[QA ba đường chỉnh ngắm](qa/PHAO-DAI-GIO-MOC-A-PHAN-HOI-GOC-LUC-2026-12-03-14H.md) và [QA đổi chế độ chuyển động](qa/PHAO-DAI-GIO-DOI-GIAM-CHUYEN-DONG-VFX-2026-12-03-14H.md). [Bản nguyên văn trước vòng 14h](archive/SESSION-HANDOFF-2026-12-03-before-moc-a-feedback-routes.md). Còn đối chiếu lời đọc và khả năng truy cập số bằng thiết bị thật, rồi thử 4/5 người mới ở Mốc A; chưa mở Mốc B.
