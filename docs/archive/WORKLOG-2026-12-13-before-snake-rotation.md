# Nhật ký công việc

[Bản trước](archive/WORKLOG-2026-12-13-before-snake-audio.md).

## 13/12/2026 · Snake SN-R1a âm thanh

codex/snake-audio-cleanup từ 606a0b1 thêm ca mobile trong tests/snake/catalog-player.browser.ts. Hai lần mở và thoát qua launcher ở 390×844. Tắt tiếng chặn Nghe thử, bật tiếng phát được, tạm dừng và tiếp tục đổi trạng thái AudioContext. Khi thoát, số AudioContext, RAF, ResizeObserver và listener toàn cục do probe ghi nhận đều về 0. TypeScript, audio.mjs (14 tệp) và 6/6 ca Chromium catalog-player chạy riêng qua. Lần chạy song song TypeScript quá 45 giây tại page.goto, giữ nguyên timeout và assertion. Chưa nghe trên máy thật.

## 13/12/2026 · Snake SN-R1a

codex/snake-mobile-resume đã merge [#60](https://github.com/ducpham2806/Arcade-x/pull/60) tại 606a0b1 sau [CI #125](https://github.com/ducpham2806/Arcade-x/actions/runs/48997543554) trên f105faf. Qua verify, snake_ui và sky_artillery. Kiểm thử hai ngón và pagehide/pageshow trong catalog-player.browser.ts. Chưa thử điện thoại thật.

## 12/12/2026 · Tài khoản khách và Snake Legend

codex/launcher-guest-auth đã merge [#59](https://github.com/ducpham2806/Arcade-x/pull/59) vào main tại 566bb2d sau [CI #123](https://github.com/ducpham2806/Arcade-x/actions/runs/48984916871). Netlify ở 320, 390 và 1280 px mở đúng Đăng nhập, Đăng ký và hồ sơ Khách. Thẻ Snake hiện 20 màn chính và 6 Đường thử. Chưa gửi biểu mẫu thật. [Bản trước](archive/WORKLOG-2026-12-12-before-snake-resume.md).
