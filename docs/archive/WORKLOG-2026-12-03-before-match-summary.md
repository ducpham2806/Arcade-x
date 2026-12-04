# Nhật ký công việc

Một nhật ký chính, tối đa 3 mục. [Bản nguyên văn trước kiểm Pháo Đài Gió trên trình duyệt](archive/WORKLOG-2026-12-02-before-sky-artillery-browser-qa.md).

## 03/12/2026 · Pháo Đài Gió · Di chuyển trước khi bắn

`codex/sky-artillery-movement` từ `70aa568`: hai bước/lượt, phạm vi riêng mỗi ghế, địa hình và sàn sập theo tọa độ thật. A/D và nút cảm ứng dùng cùng lệnh, có trượt bước và bụi chân, giữ giảm chuyển động. Máy chủ chặn sai lượt/trùng bước và không gia hạn đồng hồ. Đạn và bot ngắm vị trí đã di chuyển. 114 module, 25 Chromium cục bộ, 3 WebKit và năm script HTML qua; 27/27 online qua đến 4v4. [QA](sky-artillery/MOVEMENT-QA.md). Còn thử cân bằng người thật; bot hiện giữ chỗ. [Nhật ký trước](archive/WORKLOG-2026-12-03-before-movement.md).

## 03/12/2026 · Pháo Đài Gió · Học chơi ba bước

Nhánh `codex/sky-artillery-guided-course` từ `4cc3559`. Nối chỉnh góc/lực, đọc gió và phá mái thành khóa ngắn theo kế hoạch. Chấm phát bắn thật, có thử lại, lưu bước hoàn thành trên trình duyệt và sang đấu bot Dễ. Người đã biết chơi có thể bỏ qua. Khóa chạy trong HTML offline, dùng cùng engine, không đổi luật online hay cấp thưởng. 108/108 module, 3/3 bài học WebKit và năm script HTML qua. Chromium qua 24/24 cục bộ và 25/25 online đến 4v4. [Thiết kế và QA](sky-artillery/GUIDED-COURSE-QA.md). [Nhật ký trước](archive/WORKLOG-2026-12-03-before-guided-course.md). Chưa có playtest người mới hoặc điện thoại thật.

## 03/12/2026 · Pháo Đài Gió · Hủy ghép khi mất mạng

Nhánh `codex/sky-artillery-exit-recovery` từ `e870ace`. Tái hiện lỗi bản cũ tự tìm trận trở lại sau khi yêu cầu hủy bị rớt. Client giữ ý định hủy/rời theo token trong tab và chỉ thử lại lệnh đó đến khi máy chủ xác nhận. Tải lại vẫn tiếp tục hủy. Nếu trận đã bắt đầu, nhận lại trận để chơi tiếp theo luật máy chủ. Qua 24/24 online Chromium, 5/5 ca phục hồi WebKit, 106/106 module, 2/2 HTML offline. Còn hai máy thật. [QA](sky-artillery/EXIT-RECOVERY-QA.md). [Nhật ký nguyên văn các phần trước](archive/WORKLOG-2026-12-03-before-sky-exit-recovery.md).
