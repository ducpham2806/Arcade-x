# Nhật ký công việc

[Bản trước](archive/WORKLOG-2026-12-13-before-snake-profile.md).

## 13/12/2026 · Snake SN-R1a đo khung hình

codex/snake-frame-profile từ 42a28d9 thêm tests/snake/frame-profile.html và .ts. TypeScript qua. Chrome 158 đo dọc và ngang cho cảnh thường, boss và Dash, 1.440 khoảng, P95 16,8 ms. Đổi hướng hủy mẫu và đo lại được. [Kết quả](qa/SNAKE-FRAME-PROFILE-2026-12-13.md). Chưa merge, chờ thiết bị thật.

## 13/12/2026 · Snake SN-R1a xoay màn hình

codex/snake-safe-rotation từ 15d52d0 của #61. Ở 844×390 có huy hiệu và vùng khuyết mô phỏng, nút Tiếp tục bị cắt trong sân. story-app.ts đánh dấu trạng thái dừng, styles.css mở rộng bảng dưới thanh công cụ khi ngang. tests/ux/hosting-safe-area.browser.ts kiểm xoay 844×390 → 390×844 → 568×320, cả hai nút, joystick, Dash và thoát. Chromium hosting 6/6, journey và TypeScript qua. Chưa nghiệm thu điện thoại thật.

## 13/12/2026 · Snake SN-R1a âm thanh

codex/snake-audio-cleanup từ 606a0b1 thêm ca mobile trong tests/snake/catalog-player.browser.ts. Hai lần mở và thoát qua launcher ở 390×844. Tắt tiếng chặn Nghe thử, bật tiếng phát được, tạm dừng và tiếp tục đổi trạng thái AudioContext. Khi thoát, số AudioContext, RAF, ResizeObserver và listener toàn cục do probe ghi nhận đều về 0. TypeScript, audio.mjs (14 tệp) và 6/6 ca Chromium catalog-player chạy riêng qua. Lần chạy song song TypeScript quá 45 giây tại page.goto, giữ nguyên timeout và assertion. Chưa nghe trên máy thật.
