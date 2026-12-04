# Nhật ký công việc

Một nhật ký chính, tối đa 3 mục. [Bản nguyên văn trước khi gom Pháo Đài Gió](archive/WORKLOG-2026-11-29-before-offline-sky-artillery.md).

## 29/11/2026 · Pháo Đài Gió · Mốc A cục bộ

- Gom cảnh Xưởng Mái Nổi, luyện bắn/1v1 chuyền máy, 33 PNG đã duyệt, so gió/cột khí, lịch sử điểm chạm và điều khiển chỉ khi sân có tiêu điểm. 45/45 ca module, bản HTML lặp lại đúng byte. [Bản thử](../prototypes/sky-artillery/README.md). Không thêm sảnh, online hay đổi Vercel; Mốc B còn chờ thử người thật.

## 26/11/2026 · Snake Legend · Toàn hành trình

- Nhánh `codex/snake-full-campaign` tiếp trên PR #51 tại `9d9ead0`. Có 20 màn qua Thảo Nguyên Xanh, Suối Hổ Phách và Đền Bình Minh. Sáu Đường thử là nhánh tùy chọn. Tiến trình và mốc giữa màn hai vùng mới lưu theo hồ sơ trên thiết bị. [Thiết kế](snake/CAMPAIGN-LEVEL-DESIGN.md). [Log Đồng Cỏ](archive/WORKLOG-2026-11-26-before-snake-full-campaign.md).
- Engine thắng 20 màn chính và 6 Đường thử. Cả 10 màn mới đủ 3 sao. [QA](qa/SNAKE-FULL-CAMPAIGN-2026-11-26.md).
- 27/11 anh yêu cầu merge #52 vào `main`. CI #99 bắt lỗi nút Bắt đầu bị cắt ở 320×568. Thu gọn tiêu đề và khoảng cách trong Hành trình ở màn thấp, giữ yêu cầu nút hiện đủ. Chromium kiểm lại 5/5. [Chi tiết](qa/SNAKE-FULL-CAMPAIGN-2026-11-26.md).

## 26/11/2026 · Snake Legend · Chặng 2

- Nhánh `codex/snake-trial-second-stage` tiếp trên PR #50 tại `09c94e7`. Bờ Hồ Cong, Vườn Tuần Tra, Hẻm Đá Ba Cầu. Engine và joystick Chromium qua cả sáu đường, kỷ lục cũ đọc được. Build/bundle và HTML Chặng 2 offline qua. [QA](qa/SNAKE-STAGE-TWO-2026-11-26.md). [Log điều khiển R01](archive/WORKLOG-2026-11-26-before-snake-stage-two.md).
