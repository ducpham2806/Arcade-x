# Nhật ký công việc

Một nhật ký chính, tối đa 3 mục. [Bản nguyên văn trước kiểm Pháo Đài Gió trên trình duyệt](archive/WORKLOG-2026-12-02-before-sky-artillery-browser-qa.md).

## 02–03/12/2026 · Pháo Đài Gió · 1v1, bot, sân và vũ khí

- Nhánh `codex/sky-artillery-milestone-a-browser-qa`. Đưa góc, lực và Bắn lên gần sân, giữ tiêu điểm khi đạn bay và chặn lặp Enter. Qua 8/8 Chromium, 45/45 module và năm script HTML. Bản HTML một tệp chơi được hết ván 1v1 trong ngữ cảnh offline. [QA và kịch bản thử](sky-artillery/MILESTONE-A-QA.md). Còn 5 người mới và thiết bị thật trước Mốc B.
- VFX mặc định và chọn giảm chuyển động lưu theo trình duyệt. Chromium 9/9, gồm tải lại và mô phỏng tùy chọn hệ thống.
- Thêm bài Đọc gió ngang. Quỹ đạo xanh giữ góc, lực và cột khí. Phản hồi dựa vào gió ở lúc bắn. Chromium 10/10 gồm khung 390×844 và bài trong HTML offline. WebKit qua bài, module 46/46.
- Thêm phòng chờ thử 1v1 trên cùng máy. Kiểm đủ sẵn sàng, đổi đội và Escape khi đếm ngược, giữ người đúng đội trong trận và về phòng sau kết quả. Chromium 11/11, module 46/46, WebKit qua phòng.
- Nhánh `codex/sky-artillery-online-1v1` tiếp từ `39b8966`. Node giữ lượt, đồng hồ, HP và kết quả. Có mã/link mời, ghép nhanh, đổi đội, giữ ghế 30 giây và đấu lại. Qua hai ca online mỗi engine Chromium và WebKit. [QA](sky-artillery/MILESTONE-B-QA.md).
- Nhánh `codex/sky-artillery-bot-practice` tiếp từ `8fb9ab6`. Đấu bot Dễ/Tiêu chuẩn qua phòng chờ, chơi trọn ván từ HTML khi tắt mạng. Sửa tràn dãy nút ở 320 px. Chromium 13/13 ca cục bộ, 2/2 online, module 52/52. [QA](sky-artillery/BOT-PRACTICE-QA.md).
- Nhánh `codex/sky-artillery-vfx` tiếp từ `f1eee92`. Thêm gió, nhịp nhân vật, nạp lực, vệt đạn, ba kiểu va chạm, số sát thương, thanh HP, kết quả và phòng chờ. Chromium 14/14 ca sân và HTML offline, 2/2 ca online trên cả Chromium và WebKit, module 52/52. [QA](sky-artillery/VFX-QA.md).
- Nhánh `codex/sky-artillery-status-effects` tiếp từ `b4babe6`. Học cách báo vật phẩm và tác động lên phát bắn của Gunbound. Thêm sáu hiệu ứng, VFX, giới hạn lượt dùng và đồng bộ trạng thái trong bản online. [Luật, tuning và QA](sky-artillery/TACTICS-QA.md).
- Nhánh `codex/sky-artillery-tactics-training` từ `5342206`. Sáu bài tập có Bot Mây, quỹ đạo dự báo, gợi ý, thử lại và chấm theo trận. Chơi được trong bản HTML offline. [QA](sky-artillery/TRAINING-QA.md).
- Nhánh `codex/sky-artillery-kite-ravine` từ `a82b593`. Thêm Hẻm Cánh Diều, khóa sân trong phòng 1v1, bot đọc địa hình mới và gió đổi theo vòng. [QA](sky-artillery/KITE-RAVINE-QA.md).
- Nhánh `codex/sky-artillery-cloud-burst` từ `854db5f`. Thêm Bình Xung Mây, sóng nổ, giới hạn hai phát, tương tác hiệu ứng và đồng bộ đạn khi vào lại. [QA](sky-artillery/CLOUD-BURST-QA.md).
- Nhánh `codex/sky-artillery-kite-dart` từ `6714df7`. Thêm Ống Mũi Diều và bộ chọn ba vũ khí, kiểm góc 60°, giới hạn đạn riêng, hai bản đồ và kết nối lại. [QA](sky-artillery/KITE-DART-QA.md).
- Bến Mây Vỡ có [mái chắn](sky-artillery/CLOUD-PIER-QA.md) và [sàn sập khi trúng Bulông](sky-artillery/ROOF-BOLT-QA.md), đồng bộ qua tải lại.
- [Chọn vũ khí phụ](sky-artillery/LOADOUT-QA.md), [phòng 2v2](sky-artillery/PRIVATE-2V2-QA.md) và [ghép nhanh](sky-artillery/QUICK-2V2-QA.md).
- [Online 1v1–4v4](sky-artillery/ONLINE-FORMATS-QA.md), [hồ sơ](sky-artillery/MATCH-PROFILES-QA.md). Nhánh `codex/sky-artillery-wardrobe` từ `471c036` có [tủ đồ bốn ô](sky-artillery/WARDROBE-QA.md).

## 29/11/2026 · Pháo Đài Gió · Mốc A cục bộ

- Gom cảnh Xưởng Mái Nổi, luyện bắn/1v1 chuyền máy, 33 PNG đã duyệt, so gió/cột khí, lịch sử điểm chạm và điều khiển chỉ khi sân có tiêu điểm. 45/45 ca module, bản HTML lặp lại đúng byte. [Bản thử](../prototypes/sky-artillery/README.md). Không thêm sảnh, online hay đổi Vercel; Mốc B còn chờ thử người thật.

## 26/11/2026 · Snake Legend · Toàn hành trình

- Nhánh `codex/snake-full-campaign` tiếp trên PR #51 tại `9d9ead0`. Có 20 màn qua Thảo Nguyên Xanh, Suối Hổ Phách và Đền Bình Minh. Sáu Đường thử là nhánh tùy chọn. Tiến trình và mốc giữa màn hai vùng mới lưu theo hồ sơ trên thiết bị. [Thiết kế](snake/CAMPAIGN-LEVEL-DESIGN.md). [Log Đồng Cỏ](archive/WORKLOG-2026-11-26-before-snake-full-campaign.md).
- Engine thắng 20 màn chính và 6 Đường thử. Cả 10 màn mới đủ 3 sao. [QA](qa/SNAKE-FULL-CAMPAIGN-2026-11-26.md).
- 27/11 anh yêu cầu merge #52 vào `main`. CI #99 bắt lỗi nút Bắt đầu bị cắt ở 320×568. Thu gọn tiêu đề và khoảng cách trong Hành trình ở màn thấp, giữ yêu cầu nút hiện đủ. Chromium kiểm lại 5/5. [Chi tiết](qa/SNAKE-FULL-CAMPAIGN-2026-11-26.md).
