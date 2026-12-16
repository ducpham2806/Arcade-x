# Tóm tắt công việc đã hoàn tất

[Lịch sử đầy đủ](archive/COMPLETED-2026-12-12-before-snake-resume.md).

## 16/12/2026 · [Cờ Tỷ Phú Online](ty-phu/LAUNCHER.md) · TP-L1

codex/ty-phu-online từ 606a0b1 tích hợp TyPhu_Online 5d69741. src/games/ty-phu-online và vendor/ty-phu-online đưa bàn Godot, đấu máy, chơi chung và phòng riêng vào ArcadeX. Tách bản lưu theo hồ sơ và chỉ tải WASM khi mở game.

Qua lint, build ra thư mục riêng vì dist/.vite bị khóa, test:bundle (299,6 kB gzip ban đầu), test:full-release và test:ty-phu. HTTP 4 ghế qua 30 vòng, 382 hành động và 4 lần mở lại SQLite. Chrome 3/3 qua tạm dừng, lưu, đổi hồ sơ, vào phòng, đồng bộ và nối lại.

16/12 · codex/ty-phu-online sửa [PR #64](https://github.com/ducpham2806/Arcade-x/pull/64) sau CI #130. Tách id.ts khỏi phần nạp React. Godot giảm tải khi vẽ bằng phần mềm, giữ cấu hình GPU. Qua test:artwork, lint, build, HTTP 4 ghế và 3/3 ca SwiftShader. CI #131 qua ty_phu và test:fast. Sửa danh sách gói, smoke mở ván qua Chrome. Chờ CI. Chưa merge hoặc phát hành. Chủ dự án chỉ yêu cầu tích hợp và PR. Chưa triển khai Railway, chưa thử máy thật. Bản tĩnh ẩn phòng khi thiếu VITE_TYPHU_ROOM_ORIGIN.

## 12/12/2026 · Header

codex/launcher-guest-auth đã merge [#59](https://github.com/ducpham2806/Arcade-x/pull/59) vào main tại 566bb2d sau [CI #123](https://github.com/ducpham2806/Arcade-x/actions/runs/48984916871). Netlify ở 320, 390 và 1280 px mở đúng Đăng nhập, Đăng ký và hồ sơ Khách. Thẻ Snake hiện 20 màn chính và 6 Đường thử. Chưa gửi biểu mẫu thật.

## 02–12/12/2026 · Pháo Đài Gió

- Đã merge bản tích hợp #55, nối lại #56, launcher offline #57. [QA beta](sky-artillery/BETA.md) · [Chi tiết](archive/COMPLETED-2026-12-12-before-guest-header.md).
- 12/12 · codex/sky-online-public đã merge [#58](https://github.com/ducpham2806/Arcade-x/pull/58) tại 76377d7 sau CI #121. Render Free hoạt động, Netlify hiện 1v1–4v4. Chủ dự án bỏ bước thử máy thật.

## Blossom Blast · 26/11/2026

- PR #46 có 9-slice, ghép tại bàn, UI 64/64 và engine 21/21. Merge `657ec42` sau CI #89. [QA](qa/BLOSSOM-GARDEN-UI-2026-11-26.md).

- PR #47 có vùng nổ, ghép, cổng và HUD. Sửa giảm chuyển động; 25 ca Playwright chuyển động, 60 ca UI Blossom và CI #92 qua. Merge `5cd1539`. Production và thiết bị thật còn chờ xác nhận. [QA](qa/BLOSSOM-VIVID-EFFECTS-2026-11-26.md).

## Ba bàn cờ chiến trường · 25–26/11/2026

- Bốn địa hình, quân pixel, bàn cổ điển và HTML offline. [QA](qa/THREE-BOARD-GAMES-2026-11-25.md).
- Xem lại thế bàn, khay và điểm theo nước đã vào `main` qua #44, CI #84. [QA](qa/THREE-BOARD-REVIEW-2026-11-26.md).
- Quét giáo, vòng phong cấp, hiệu ứng Pháo và khay vào `main@fc8bb2f` qua #45, CI #86. Lượt kiểm thêm 18/18 Chromium và `test:duel`/`test:folk-duel` qua. Thiết bị thật, hai tài khoản và trạng thái production còn chờ xác minh. [QA](qa/THREE-BOARD-VFX-2026-11-26.md).

## FD-ON2 và sửa lỗi QA Folk · 19/11/2026

- PR 42 sửa vạch lực online, khung thấp, focus, Chơi lại offline và xác nhận bỏ cuộc. [QA](qa/FOLK-POLISH-2026-11-19.md).
- FD-ON2 kiểm bật và thu hồi online từng game, mặc định tắt. 21 ca Folk Node/PGlite, SQL và hồi quy trình duyệt. [Kiểm tra](WORKLOG.md).
- 20/11 anh bỏ test staging và duyệt launcher offline. [Nhật ký](WORKLOG.md).

## Folk và chat · merge/phát hành 19/11/2026

- FD-L0/L1 có artwork, ván offline lưu/đấu lại và nhặt Chàm. Ô Ăn Quan thêm bốc/rải từng viên, mẹt và lịch sử hai ghế. Folk 12/12, UI 5/5. [Thẻ Folk](plans/FOLK-GAMES-PLAN.md), PR40/main `f154795` đã merge sau CI71, Netlify Published `6afe368bb6e8bc96958e23e5`. [Release](qa/FOLK-CHAT-RELEASE-2026-11-19.md).
- FD-ON1 trên `codex/folk-duel-foundation` có Edge/Auth, CAS/PostgreSQL, queue, resume, rematch, scheduler và chat riêng. NLC server nhận từng thao tác. 21 ca Node và 7 ca browser cục bộ qua. Staging ref `khqipuipeawzlkqmdzdg` có Edge v2/scheduler 200 và RPC denial. Còn hai tài khoản thật, latency/thiết bị và duyệt, giữ cấp thưởng online tắt. [Báo cáo](qa/FOLK-ONLINE-2026-11-19.md).
- Studio `fa7b1db`. PR 38 chat 27/27, preview Snake và native 3/3 cục bộ. PR38 đã vào main qua PR40. Staging hai tester do anh kiểm sau.
- [Tóm tắt trước animation Ô Ăn Quan](archive/COMPLETED-2026-11-18-before-oaq-turn-art.md).

## Snake Legend · 26/11/2026

- PR #48 R01/cảm ứng qua CI #94. [QA](qa/SNAKE-R01-RESUME-2026-11-26.md).
- PR #49 Đồng Cỏ qua CI #96. [QA](qa/SNAKE-MEADOW-2026-11-26.md).
- PR #50 Xem đường. Chromium 15/15. [QA](qa/SNAKE-SCOUTING-2026-11-26.md).
- PR #51 Chặng 2 qua 6 đường bằng engine và joystick. [QA](qa/SNAKE-STAGE-TWO-2026-11-26.md).
- Toàn hành trình có 20 màn chính, 6 Đường thử. [QA](qa/SNAKE-FULL-CAMPAIGN-2026-11-26.md).

## Snake R01 · kỹ thuật · 14/11/2026

- PR #34 merge `533c0e7`. Lưu theo owner xuyên Story/Journey/Lab, bàn phím/focus và chỉ dấu boss. UI thắng 10/10 màn, 29 sao, boss 6 hit/3 pha, reload và cleanup qua. [QA kỹ thuật](qa/SNAKE-FINISH-2026-11-14.md).
- Điện thoại, người mới, art/audio và backend thật còn chờ. [Nghiệm thu](snake/R01-ACCEPTANCE.md).

## Snake R01 / Auth / Studio · phát hành · 13/11/2026

- PR29 đưaR01 vào sảnh; PR31/head1909fa6 qua fullCI50 rồi merge8320385, gồmPR30. [QA phát hành](qa/SNAKE-PUBLIC-2026-11-13.md). Netlify6af6f590d7b4bd3516a37885 Published18:34GMT+7 đúng8320385.
- Public36tệp/3.047.410byte khớp build; guest/card/detail/download/cache/offline reload/input/audio/exit qua, không pageerror/fixture. Tâm CTA/joystick/Dash online tới được; S3badge che một phần nhãn mobile còn theo dõi.
- Badge S3: ứng viên `codex/fix-hosting-badge-safe-area` chừa vùng HUD giữ branding; hosting5/5/modal36/catalog/animation50+25/SnakeUI11+3guard qua. [QA ứng viên](qa/SNAKE-BADGE-2026-11-13.md); CI55/head2ca0b3c success cảverify/snake_ui, PR33 READY; merge/deploy còn riêng.
- Auth6RPC bind tokenSession; unit7/7,UI11/11+3guard và save/sync qua. [QA Auth](qa/SNAKE-AUTH-XTAB-2026-11-13.md). Registered public/live JWT và thiết bị/humanQA còn riêng; FullCI51 sau merge success.
- Studio116skill/21role/297blob + Graphify0.9.108 đã vào main; [nguồn/cách dùng](studio/GRAPHIFY.md). Bộ nhớ theo checkout, không nạp toàn bộ mỗi phiên.
- Nguồn/bằng chứng local trước phát hành và tóm tắt cũ giữ [nguyên văn](archive/COMPLETED-2026-11-13-before-snake-release-close.md); không đổi engine/save/backend/rewards/commerce.

[Lịch sử ONLINE-ERROR và WC-L0](archive/COMPLETED-2026-12-15-before-ty-phu.md).

13–15/12 · Snake #61–#63 ở nhánh riêng, chưa merge. Đã kiểm âm thanh, xoay ngang và đo khung hình Chrome. Chờ nghiệm thu điện thoại thật.
