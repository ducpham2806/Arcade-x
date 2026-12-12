# Tóm tắt công việc đã hoàn tất

[Lịch sử đầy đủ](archive/COMPLETED-2026-12-12-before-snake-resume.md).

## 13/12/2026 · Snake SN-R1a

codex/snake-mobile-resume đã merge [#60](https://github.com/ducpham2806/Arcade-x/pull/60) tại 606a0b1 sau [CI #125](https://github.com/ducpham2806/Arcade-x/actions/runs/48997543554) trên f105faf. Qua verify, snake_ui và sky_artillery. Kiểm thử hai ngón và pagehide/pageshow trong catalog-player.browser.ts. Chưa thử điện thoại thật.

13/12 · codex/snake-audio-cleanup thêm kiểm thử tài nguyên trong catalog-player.browser.ts. TypeScript, 14 tệp âm thanh và 6/6 ca launcher qua khi chạy tuần tự. CI #127 qua, PR #61 chưa merge. Cần nghe và thử chuyển ứng dụng trên thiết bị thật.

13/12 · codex/snake-safe-rotation sửa bảng tạm dừng ngang trong story-app.ts và styles.css. Hosting 6/6, journey, TypeScript qua. Chờ merge và máy thật.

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

## ONLINE-ERROR · đã phát hành · 08/11/2026

- PR21 full CI36 → main9061bfd, Netlify Published và bundle byte-match. Nối Từ tạo/rời phòng, Tank tự nối lại sau khôi phục. [QA](qa/ONLINE-ERROR-2026-11-08.md).
- Tank Render Free phục hồi thủ công c705100, chủ dự án chọn giữ Free. 409 cũ thiếu body, ON5/ON6 còn QA. [Tóm tắt nguyên văn trước phát hành Snake](archive/COMPLETED-2026-11-13-before-snake-public.md).

[Lịch sử gồm WC-L0](archive/COMPLETED-2026-12-13-before-snake-audio.md).
