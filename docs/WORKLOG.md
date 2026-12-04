# Nhật ký công việc

Một nhật ký chính, tối đa 3 mục. [Bản nguyên văn trước kiểm Pháo Đài Gió trên trình duyệt](archive/WORKLOG-2026-12-02-before-sky-artillery-browser-qa.md).

## 03/12/2026 · Pháo Đài Gió · Tích hợp main

Anh duyệt gom toàn bộ game vào main. Nhánh `codex/sky-artillery-main-integration` hợp nhất 27 commit từ `527ab53` với 9 commit PR #54 (`9718d35`). Giữ offline/online/VFX, đưa sửa thao tác và hướng dẫn OWR vào luật hiện tại; fixture giảm chuyển động dùng lựa chọn trong game, không dùng OS. Qua 188 module, 27 browser cục bộ, 27 online. Thêm npm runner và job CI có gói HTML tải về. 04/12 sửa nút bị cắt theo font ở 1v1/2v2 và bot; full CI 47233563166 xanh, đã merge #55 và #54 vào main `bc64eff`. [QA](sky-artillery/MAIN-INTEGRATION-QA.md). [Nhật ký trước](archive/WORKLOG-2026-12-03-before-main-integration.md); [OWR nguyên văn](archive/WORKLOG-2026-12-03-before-owr-integration.md).

## 03/12/2026 · Pháo Đài Gió · Tổng kết online

`codex/sky-artillery-match-summary` từ `f66f7cc`. Máy chủ giữ số phát bắn, sát thương đạn sau giáp/giới hạn HP, số pháo hạ và thời lượng trận; không cộng lại lệnh trùng, Tàn Hồng, hết giờ hoặc bỏ cuộc. Hai bảng đội ở kết quả giữ tên từ hồ sơ trận, tải lại vẫn có và đấu lại xóa số liệu cũ. Qua 115 module, Chromium 1v1/4v4, WebKit 1v1 và năm script HTML offline; chi tiết ở [QA](sky-artillery/MATCH-SUMMARY-QA.md). Chưa có đo nhịp với 20 trận người thật, Android/iOS thật hay phát hành. [Nhật ký trước](archive/WORKLOG-2026-12-03-before-match-summary.md).

## 03/12/2026 · Pháo Đài Gió · Di chuyển trước khi bắn

`codex/sky-artillery-movement` từ `70aa568`: hai bước/lượt, phạm vi riêng mỗi ghế, địa hình và sàn sập theo tọa độ thật. A/D và nút cảm ứng dùng cùng lệnh, có trượt bước và bụi chân, giữ giảm chuyển động. Máy chủ chặn sai lượt/trùng bước và không gia hạn đồng hồ. Đạn và bot ngắm vị trí đã di chuyển. 114 module, 27 Chromium cục bộ, 3 WebKit và năm script HTML qua; 27/27 online qua đến 4v4. [QA](sky-artillery/MOVEMENT-QA.md). Còn thử cân bằng người thật; bot hiện giữ chỗ. [Nhật ký trước](archive/WORKLOG-2026-12-03-before-movement.md).
