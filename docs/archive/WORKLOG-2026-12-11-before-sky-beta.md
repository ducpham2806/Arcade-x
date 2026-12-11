# Nhật ký công việc

Một nhật ký chính, tối đa 3 mục. [Bản nguyên văn trước kiểm Pháo Đài Gió trên trình duyệt](archive/WORKLOG-2026-12-02-before-sky-artillery-browser-qa.md).

## 11/12/2026 · Pháo Đài Gió · Review và CI vào phòng

Anh duyệt merge `codex/sky-artillery-entry-recovery` khi đủ CI. Review phát hiện phiên chuẩn bị làm đổi vị trí ghép và `null` bỏ qua xác thực vũ khí phụ. Máy chủ cấp thứ tự khi nhận yêu cầu vào trận và giữ kiểm tra vũ khí như API cũ. Hai ca hồi quy trong `online-service.test.mjs`, 33/33 ca service qua Node 24. Graphify AST module 687 nút/1.670 cạnh, truy vấn `saveEntry`/`join` rồi đối chiếu nguồn. [QA](sky-artillery/ENTRY-RECOVERY-QA.md), [CI và merge](https://github.com/ducpham2806/Arcade-x/pull/56), [nhật ký nguyên văn trước review](archive/WORKLOG-2026-12-11-before-entry-review.md).

## 04/12/2026 · Pháo Đài Gió · Khôi phục bước vào online

Nhánh `codex/sky-artillery-entry-recovery` từ main `bc64eff`. Tái hiện mất phản hồi tạo phòng: client không giữ phiên dù server đã nhận ghế. Luồng mới lưu phiên rỗng trước nhận ghế, xác nhận cùng yêu cầu mà không nhân đôi phòng/vé; giữ yêu cầu và hủy qua reload. Máy chủ chặn yêu cầu khác và không hồi sinh phiên đã rời/hết hạn. Qua 194 module, 38 online đầy đủ và một ca hủy sớm; ảnh 320×568 đã xem. Offline giống byte main, VFX/luật trận không đổi. Studio Backend Architect, QA & Playtest; QA Lead; Graphify 687 nút/1.669 cạnh. Chưa merge/phát hành lượt này. [QA](sky-artillery/ENTRY-RECOVERY-QA.md), [nhật ký trước](archive/WORKLOG-2026-12-04-before-entry-recovery.md).

## 03/12/2026 · Pháo Đài Gió · Tích hợp main

Anh duyệt gom toàn bộ game vào main. Nhánh `codex/sky-artillery-main-integration` hợp nhất 27 commit từ `527ab53` với 9 commit PR #54 (`9718d35`). Giữ offline/online/VFX, đưa sửa thao tác và hướng dẫn OWR vào luật hiện tại; fixture giảm chuyển động dùng lựa chọn trong game, không dùng OS. Qua 188 module, 27 browser cục bộ, 27 online. Thêm npm runner và job CI có gói HTML tải về. 04/12 sửa nút bị cắt theo font ở 1v1/2v2 và bot; full CI 47233563166 xanh, đã merge #55 và #54 vào main `bc64eff`. [QA](sky-artillery/MAIN-INTEGRATION-QA.md). [Nhật ký trước](archive/WORKLOG-2026-12-03-before-main-integration.md); [OWR nguyên văn](archive/WORKLOG-2026-12-03-before-owr-integration.md).
