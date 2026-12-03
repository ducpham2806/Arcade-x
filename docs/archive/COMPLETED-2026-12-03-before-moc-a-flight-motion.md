# Tóm tắt công việc đã hoàn tất

[Bản trước sửa badge](archive/COMPLETED-2026-11-13-before-hosting-badge.md). Merge, production và thiết bị có nghiệm thu riêng.

[Bản nguyên văn trước vòng 16h](archive/COMPLETED-2026-12-03-before-moc-a-offline-verification.md).

## 03/12/2026 · Pháo Đài Gió · Đối chiếu bản thử ngoại tuyến

- Bản thử offline: kiểm điều khiển và hiệu ứng trên đúng HTML đóng gói. [QA điều khiển](qa/PHAO-DAI-GIO-MOC-A-HAI-NGON-2026-12-03-16H.md); [QA hình và hiệu ứng](qa/PHAO-DAI-GIO-BIEU-TUONG-GIO-VA-LUOT-2026-12-03-16H.md).
- Giữ gameplay, ảnh đã duyệt, bố cục và khóa Mốc B. Kết quả kiểm tự động không thay thế chơi thử thực tế.

## 03/12/2026 · Pháo Đài Gió · Chơi lại và lớp bản đồ

- Bản thử offline: so kết quả cùng lượt chơi mới sau khi bấm Thử lại và so lớp raster với sân. [QA chơi lại cùng điều kiện](qa/PHAO-DAI-GIO-MOC-A-CHOI-LAI-CUNG-DIEU-KIEN-2026-12-03-15H.md); [QA đăng ký lớp bản đồ](qa/PHAO-DAI-GIO-KHOP-LOP-SAN-2026-12-03-15H.md).
- Giữ gameplay, ảnh đã duyệt, bố cục và khóa Mốc B. Kết quả kiểm tự động không thay thế chơi thử thực tế.

## 03/12/2026 · Pháo Đài Gió · Kiểm phản hồi góc/lực và chuyển động

- Đã chuẩn bị ca đối chiếu ba đường chỉnh góc/lực và vòng đời va chạm khi bật/tắt giảm chuyển động. Chưa đo lời đọc thật. [QA ba đường chỉnh ngắm](qa/PHAO-DAI-GIO-MOC-A-PHAN-HOI-GOC-LUC-2026-12-03-14H.md) và [QA đổi chế độ chuyển động](qa/PHAO-DAI-GIO-DOI-GIAM-CHUYEN-DONG-VFX-2026-12-03-14H.md).

## 03/12/2026 · Pháo Đài Gió · Giá trị ngắm và hiệu ứng hủy nạp

- Ba ô số góc/lực khai báo `aria-live=off`; chỉ dẫn và luật giữ nguyên. Ca hủy nạp không phát hiệu ứng bắn giả. [QA giá trị ngắm](qa/PHAO-DAI-GIO-NHAN-LUC-KHONG-LAP-2026-12-03-13H.md) và [QA hủy nạp](qa/PHAO-DAI-GIO-HUY-CANH-LUC-ART-2026-12-03-13H.md).

## 03/12/2026 · Pháo Đài Gió · Nhãn phím trong Mốc A

- Đối chiếu phạm vi phím F và nhãn nút Bắn; kiểm hai phát cùng góc/lực trên HTML mô phỏng. [Quy trình thử người mới](qa/PHAO-DAI-GIO-MOC-A-PREFLIGHT-2026-12-03.md); chưa có kết quả thử người thật.

## 03/12/2026 · Pháo Đài Gió · Điều phối thử Mốc A

- Phiếu thử không mớm đáp án; tách ca có trợ giúp và lỗi tiếp cận. [Quy trình thử người mới](qa/PHAO-DAI-GIO-MOC-A-PREFLIGHT-2026-12-03.md); chưa có kết quả thử người thật.

## 03/12/2026 · Pháo Đài Gió · Kiểm trước Mốc A

- Tái lập phép so gió trên HTML độc lập; kiểm cả chế độ giảm chuyển động. [Quy trình thử người mới](qa/PHAO-DAI-GIO-MOC-A-PREFLIGHT-2026-12-03.md); chưa có kết quả thử người thật.

## 03/12/2026 · `SKY-A-RECALL-FOCUS` · Pháo Đài Gió

- Nền `76e559f`: kích hoạt dùng lại góc/lực bằng phím nay trở về sân.
- Không tự bắn hay giành tiêu điểm của chuột; giữ lượt, gió và art.
- HTML JSDOM 7/8 → 8/8; hồi quy 117/117, build lặp đúng byte.
- Chưa nghiệm thu thiết bị thật hay Mốc B; kiểm lại phím trên trình duyệt thật.

## 03/12/2026 · `SKY-A-HISTORY-VISIBILITY` · Pháo Đài Gió

- Nền `f489f2f`: chú thích lịch sử nay khớp với dấu vết thật.
- Giữ gió của phát đã xong khi phát kế tiếp đang bay.
- HTML JSDOM 4/4, hồi quy 114/114; không đổi art hay mô phỏng.
- Chưa thử thiết bị/người mới; giữ nguyên điều kiện Mốc B.

## 03/12/2026 · Ngữ cảnh sân Pháo Đài Gió

- Nhãn lượt và gió hiện có được gắn vào mô tả sân.
- Dự kiến đầy đủ vẫn chỉ xuất hiện lúc luyện bắn.
- HTML JSDOM 3/3 và module 45/45; không đổi art/mô phỏng.
- Mốc A cục bộ, chưa duyệt thiết bị thật/Mốc B.

## 29/11/2026 · Pháo Đài Gió · Mốc A cục bộ

- Gom cảnh Xưởng Mái Nổi, luyện bắn/1v1 chuyền máy, 33 PNG đã duyệt, so gió/cột khí, lịch sử điểm chạm và điều khiển chỉ khi sân có tiêu điểm. 45/45 ca module, bản HTML lặp lại đúng byte. [Bản thử](../prototypes/sky-artillery/README.md). Không thêm sảnh, online hay đổi Vercel; Mốc B còn chờ thử người thật.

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
