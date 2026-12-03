# Nhật ký công việc

Một nhật ký chính, tối đa 3 mục. [Bản nguyên văn trước kiểm Pháo Đài Gió trên trình duyệt](archive/WORKLOG-2026-12-02-before-sky-artillery-browser-qa.md).

## 03/12/2026 · Pháo Đài Gió · Tổng kết online

`codex/sky-artillery-match-summary` từ `f66f7cc`. Máy chủ giữ số phát bắn, sát thương đạn sau giáp/giới hạn HP, số pháo hạ và thời lượng trận; không cộng lại lệnh trùng, Tàn Hồng, hết giờ hoặc bỏ cuộc. Hai bảng đội ở kết quả giữ tên từ hồ sơ trận, tải lại vẫn có và đấu lại xóa số liệu cũ. Qua 115 module, Chromium 1v1/4v4, WebKit 1v1 và năm script HTML offline; chi tiết ở [QA](sky-artillery/MATCH-SUMMARY-QA.md). Chưa có đo nhịp với 20 trận người thật, Android/iOS thật hay phát hành. [Nhật ký trước](archive/WORKLOG-2026-12-03-before-match-summary.md).

## 03/12/2026 · Pháo Đài Gió · Di chuyển trước khi bắn

`codex/sky-artillery-movement` từ `70aa568`: hai bước/lượt, phạm vi riêng mỗi ghế, địa hình và sàn sập theo tọa độ thật. A/D và nút cảm ứng dùng cùng lệnh, có trượt bước và bụi chân, giữ giảm chuyển động. Máy chủ chặn sai lượt/trùng bước và không gia hạn đồng hồ. Đạn và bot ngắm vị trí đã di chuyển. 114 module, 25 Chromium cục bộ, 3 WebKit và năm script HTML qua; 27/27 online qua đến 4v4. [QA](sky-artillery/MOVEMENT-QA.md). Còn thử cân bằng người thật; bot hiện giữ chỗ. [Nhật ký trước](archive/WORKLOG-2026-12-03-before-movement.md).

## 03/12/2026 · Pháo Đài Gió · Học chơi ba bước

Nhánh `codex/sky-artillery-guided-course` từ `4cc3559`. Nối chỉnh góc/lực, đọc gió và phá mái thành khóa ngắn theo kế hoạch. Chấm phát bắn thật, có thử lại, lưu bước hoàn thành trên trình duyệt và sang đấu bot Dễ. Người đã biết chơi có thể bỏ qua. Khóa chạy trong HTML offline, dùng cùng engine, không đổi luật online hay cấp thưởng. 108/108 module, 3/3 bài học WebKit và năm script HTML qua. Chromium qua 24/24 cục bộ và 25/25 online đến 4v4. [Thiết kế và QA](sky-artillery/GUIDED-COURSE-QA.md). [Nhật ký trước](archive/WORKLOG-2026-12-03-before-guided-course.md). Chưa có playtest người mới hoặc điện thoại thật.
