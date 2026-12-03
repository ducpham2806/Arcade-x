# Nhật ký công việc

Một nhật ký chính, tối đa 3 mục. [Bản nguyên văn trước kiểm Pháo Đài Gió trên trình duyệt](archive/WORKLOG-2026-12-02-before-sky-artillery-browser-qa.md).

## 03/12/2026 · Pháo Đài Gió · Hủy ghép khi mất mạng

Nhánh `codex/sky-artillery-exit-recovery` từ `e870ace`. Tái hiện lỗi bản cũ tự tìm trận trở lại sau khi yêu cầu hủy bị rớt. Client giữ ý định hủy/rời theo token trong tab và chỉ thử lại lệnh đó đến khi máy chủ xác nhận. Tải lại vẫn tiếp tục hủy. Nếu trận đã bắt đầu, nhận lại trận để chơi tiếp theo luật máy chủ. Qua 24/24 online Chromium, 5/5 ca phục hồi WebKit, 106/106 module, 2/2 HTML offline. Còn hai máy thật. [QA](sky-artillery/EXIT-RECOVERY-QA.md). [Nhật ký nguyên văn các phần trước](archive/WORKLOG-2026-12-03-before-sky-exit-recovery.md).

## 29/11/2026 · Pháo Đài Gió · Mốc A cục bộ

- Gom cảnh Xưởng Mái Nổi, luyện bắn/1v1 chuyền máy, 33 PNG đã duyệt, so gió/cột khí, lịch sử điểm chạm và điều khiển chỉ khi sân có tiêu điểm. 45/45 ca module, bản HTML lặp lại đúng byte. [Bản thử](../prototypes/sky-artillery/README.md). Không thêm sảnh, online hay đổi Vercel; Mốc B còn chờ thử người thật.

## 26/11/2026 · Snake Legend · Toàn hành trình

- Nhánh `codex/snake-full-campaign` tiếp trên PR #51 tại `9d9ead0`. Có 20 màn qua Thảo Nguyên Xanh, Suối Hổ Phách và Đền Bình Minh. Sáu Đường thử là nhánh tùy chọn. Tiến trình và mốc giữa màn hai vùng mới lưu theo hồ sơ trên thiết bị. [Thiết kế](snake/CAMPAIGN-LEVEL-DESIGN.md). [Log Đồng Cỏ](archive/WORKLOG-2026-11-26-before-snake-full-campaign.md).
- Engine thắng 20 màn chính và 6 Đường thử. Cả 10 màn mới đủ 3 sao. [QA](qa/SNAKE-FULL-CAMPAIGN-2026-11-26.md).
- 27/11 anh yêu cầu merge #52 vào `main`. CI #99 bắt lỗi nút Bắt đầu bị cắt ở 320×568. Thu gọn tiêu đề và khoảng cách trong Hành trình ở màn thấp, giữ yêu cầu nút hiện đủ. Chromium kiểm lại 5/5. [Chi tiết](qa/SNAKE-FULL-CAMPAIGN-2026-11-26.md).
