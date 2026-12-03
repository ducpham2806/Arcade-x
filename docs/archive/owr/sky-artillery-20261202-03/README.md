# Bàn giao các lượt trước · Pháo Đài Gió

Lưu bản vá đã bàn giao (mã, kiểm thử và nhật ký) cho Mốc A ngoại tuyến, không đưa bản thử vào sảnh/production. Không thay asset phong cách đã duyệt; không kèm ZIP, bản build cũ hoặc log của máy. Mỗi bản vá được đối chiếu SHA-256 với bản bàn giao; [danh sách hash](SHA256SUMS.txt).

Các bản **Main** là lựa chọn độc lập trên nền `878cc54154b3356abf09490eceb19c0d6596b5ea`. Chúng có thể chạm cùng mã và nhật ký: **không áp hàng loạt**. Bản **After-** dành riêng cho ứng viên nối lượt có tên tương ứng; không coi đó là bản vá Main. Bản gộp 14h thay cho các bản 11h–13h. Mục 04h lưu riêng bản vá khôi phục của lượt 03h và nhật ký kiểm lại. “PASS” là kiểm `git apply --check` trên bản sao phạm vi đúng nền, không phải kết quả nhập production.

| Lượt (ICT) | Tệp | Trạng thái áp dụng |
| --- | --- | --- |
| 2026-12-03-00h | [SKY-A-CHARGE-RESET-After-23h.patch](2026-12-03-00h/SKY-A-CHARGE-RESET-After-23h.patch) | Dùng nền nối tiếp đã nêu |
| 2026-12-03-00h | [SKY-A-CHARGE-RESET-Main.patch](2026-12-03-00h/SKY-A-CHARGE-RESET-Main.patch) | PASS |
| 2026-12-03-01h | [SKY-A-FORECAST-LEGEND-After-0h.patch](2026-12-03-01h/SKY-A-FORECAST-LEGEND-After-0h.patch) | Dùng nền nối tiếp đã nêu |
| 2026-12-03-01h | [SKY-A-FORECAST-LEGEND-Main.patch](2026-12-03-01h/SKY-A-FORECAST-LEGEND-Main.patch) | PASS |
| 2026-12-03-02h | [SKY-A-PRACTICE-OUTCOME-After-1h.patch](2026-12-03-02h/SKY-A-PRACTICE-OUTCOME-After-1h.patch) | Dùng nền nối tiếp đã nêu |
| 2026-12-03-02h | [SKY-A-PRACTICE-OUTCOME-Main.patch](2026-12-03-02h/SKY-A-PRACTICE-OUTCOME-Main.patch) | PASS |
| 2026-12-02-12h | [SKY-A-DRAG-RELEASE-Main.patch](2026-12-02-12h/SKY-A-DRAG-RELEASE-Main.patch) | PASS |
| 2026-12-02-13h | [SKY-A-PRACTICE-RESTART-Main.patch](2026-12-02-13h/SKY-A-PRACTICE-RESTART-Main.patch) | PASS |
| 2026-12-02-14h | [SKY-A-INPUT-LESSON-COMPOSITE-Main.patch](2026-12-02-14h/SKY-A-INPUT-LESSON-COMPOSITE-Main.patch) | PASS |
| 2026-12-02-15h | [SKY-A-FIRE-FOCUS-After-14h.patch](2026-12-02-15h/SKY-A-FIRE-FOCUS-After-14h.patch) | Dùng nền nối tiếp đã nêu |
| 2026-12-02-15h | [SKY-A-FIRE-FOCUS-Main.patch](2026-12-02-15h/SKY-A-FIRE-FOCUS-Main.patch) | PASS |
| 2026-12-02-16h | [SKY-A-GUIDE-TRACES-After-15h.patch](2026-12-02-16h/SKY-A-GUIDE-TRACES-After-15h.patch) | Dùng nền nối tiếp đã nêu |
| 2026-12-02-16h | [SKY-A-GUIDE-TRACES-Main.patch](2026-12-02-16h/SKY-A-GUIDE-TRACES-Main.patch) | PASS |
| 2026-12-02-17h | [SKY-A-FORECAST-COMPARE-After-16h.patch](2026-12-02-17h/SKY-A-FORECAST-COMPARE-After-16h.patch) | Dùng nền nối tiếp đã nêu |
| 2026-12-02-17h | [SKY-A-FORECAST-COMPARE-Main.patch](2026-12-02-17h/SKY-A-FORECAST-COMPARE-Main.patch) | PASS |
| 2026-12-02-18h | [SKY-A-RESTART-FOCUS-After-17h.patch](2026-12-02-18h/SKY-A-RESTART-FOCUS-After-17h.patch) | Dùng nền nối tiếp đã nêu |
| 2026-12-02-18h | [SKY-A-RESTART-FOCUS-Main.patch](2026-12-02-18h/SKY-A-RESTART-FOCUS-Main.patch) | PASS |
| 2026-12-02-19h | [SKY-A-RECAP-LIVE-After-18h.patch](2026-12-02-19h/SKY-A-RECAP-LIVE-After-18h.patch) | Dùng nền nối tiếp đã nêu |
| 2026-12-02-19h | [SKY-A-RECAP-LIVE-Main.patch](2026-12-02-19h/SKY-A-RECAP-LIVE-Main.patch) | PASS |
| 2026-12-02-20h | [SKY-A-TERMINAL-FOCUS-After-19h.patch](2026-12-02-20h/SKY-A-TERMINAL-FOCUS-After-19h.patch) | Dùng nền nối tiếp đã nêu |
| 2026-12-02-20h | [SKY-A-TERMINAL-FOCUS-Main.patch](2026-12-02-20h/SKY-A-TERMINAL-FOCUS-Main.patch) | PASS |
| 2026-12-02-21h | [SKY-A-RECALL-STATE-After-20h.patch](2026-12-02-21h/SKY-A-RECALL-STATE-After-20h.patch) | Dùng nền nối tiếp đã nêu |
| 2026-12-02-21h | [SKY-A-RECALL-STATE-Main.patch](2026-12-02-21h/SKY-A-RECALL-STATE-Main.patch) | PASS |
| 2026-12-02-22h | [SKY-A-CHARGE-NOTICE-After-21h.patch](2026-12-02-22h/SKY-A-CHARGE-NOTICE-After-21h.patch) | Dùng nền nối tiếp đã nêu |
| 2026-12-02-22h | [SKY-A-CHARGE-NOTICE-Main.patch](2026-12-02-22h/SKY-A-CHARGE-NOTICE-Main.patch) | PASS |
| 2026-12-02-23h | [SKY-A-TERMINAL-GUIDE-After-22h.patch](2026-12-02-23h/SKY-A-TERMINAL-GUIDE-After-22h.patch) | Dùng nền nối tiếp đã nêu |
| 2026-12-02-23h | [SKY-A-TERMINAL-GUIDE-Main.patch](2026-12-02-23h/SKY-A-TERMINAL-GUIDE-Main.patch) | PASS |
| 2026-12-03-04h | [Arcade-X-04h-main-journal.patch](2026-12-03-04h/Arcade-X-04h-main-journal.patch) | PASS |
| 2026-12-03-04h | [Arcade-X-main-878cc541.patch](2026-12-03-04h/Arcade-X-main-878cc541.patch) | PASS |
| 2026-12-03-05h | [Arcade-X-05h-main-journal.patch](2026-12-03-05h/Arcade-X-05h-main-journal.patch) | PASS |
| 2026-12-03-05h | [Arcade-X-05h-main-keyboard-help.patch](2026-12-03-05h/Arcade-X-05h-main-keyboard-help.patch) | PASS |
| 2026-12-03-06h | [Arcade-X-06h-main-current-shot-status.patch](2026-12-03-06h/Arcade-X-06h-main-current-shot-status.patch) | PASS |
| 2026-12-03-06h | [Arcade-X-06h-main-journal.patch](2026-12-03-06h/Arcade-X-06h-main-journal.patch) | PASS |
