# Nhật ký công việc

Một nhật ký chính, tối đa 3 mục. [Bản nguyên văn trước kiểm Pháo Đài Gió trên trình duyệt](archive/WORKLOG-2026-12-02-before-sky-artillery-browser-qa.md).

## 11/12/2026 · Pháo Đài Gió · Server và launcher beta kín

`codex/sky-artillery-beta` từ `3619649`. Node phục vụ launcher, cổng mã mời và phòng trên Render Free Singapore riêng. Build thường không có mục Pháo Đài Gió. Lint, build thường/beta, 33 ca service và HTTP/Chromium cục bộ qua. Deploy đầu `2aee3cc` qua HTTPS, mở launcher, tạo/vào phòng và bắt đầu 1v1 live. CI đầu lộ lỗi đọc `MODE` trong Node; đã sửa và kiểm lại `test:sync`. Sảnh beta ẩn lời mời cài PWA và chat. Còn phát mã riêng cho nhóm và nghiệm thu thiết bị thật. [Beta](sky-artillery/BETA.md) · [Nhật ký trước](archive/WORKLOG-2026-12-11-before-sky-beta.md).

QA Lead kiểm live `58e8868`: 4v4 tám phiên, đủ bốn vòng/32 phát, 650 ms thêm mỗi yêu cầu ở một ghế. Ghế ngắt mạng vào lại đúng lượt và HP. API không cookie trả 401. [CI #113](https://github.com/ducpham2806/Arcade-x/actions/runs/48731907207) qua cả ba job. [Chi tiết](sky-artillery/BETA.md).

12/12 kiểm 4v4 thêm trên Render ở 128/64 kbit/s, rớt yêu cầu/phản hồi HTTPS và khôi phục ghế khi tải lại. Icon và banner ImageGen vào bản build beta. [QA mạng](sky-artillery/BETA.md) · [Bộ ảnh](../art/launcher/sky-artillery/README.md).

## 11/12/2026 · Pháo Đài Gió · Review và CI vào phòng

Anh duyệt merge `codex/sky-artillery-entry-recovery` khi đủ CI. Review phát hiện phiên chuẩn bị làm đổi vị trí ghép và `null` bỏ qua xác thực vũ khí phụ. Máy chủ cấp thứ tự khi nhận yêu cầu vào trận và giữ kiểm tra vũ khí như API cũ. Hai ca hồi quy trong `online-service.test.mjs`, 33/33 ca service qua Node 24. Graphify AST module 687 nút/1.670 cạnh, truy vấn `saveEntry`/`join` rồi đối chiếu nguồn. [QA](sky-artillery/ENTRY-RECOVERY-QA.md), [CI và merge](https://github.com/ducpham2806/Arcade-x/pull/56), [nhật ký nguyên văn trước review](archive/WORKLOG-2026-12-11-before-entry-review.md).

## 04/12/2026 · Pháo Đài Gió · Khôi phục bước vào online

Nhánh `codex/sky-artillery-entry-recovery` từ main `bc64eff`. Tái hiện mất phản hồi tạo phòng: client không giữ phiên dù server đã nhận ghế. Luồng mới lưu phiên rỗng trước nhận ghế, xác nhận cùng yêu cầu mà không nhân đôi phòng/vé; giữ yêu cầu và hủy qua reload. Máy chủ chặn yêu cầu khác và không hồi sinh phiên đã rời/hết hạn. Qua 194 module, 38 online đầy đủ và một ca hủy sớm; ảnh 320×568 đã xem. Offline giống byte main, VFX/luật trận không đổi. Studio Backend Architect, QA & Playtest; QA Lead; Graphify 687 nút/1.669 cạnh. Chưa merge/phát hành lượt này. [QA](sky-artillery/ENTRY-RECOVERY-QA.md), [nhật ký trước](archive/WORKLOG-2026-12-04-before-entry-recovery.md).
