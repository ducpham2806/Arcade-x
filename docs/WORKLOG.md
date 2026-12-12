# Nhật ký công việc

Một nhật ký chính, tối đa 3 mục. [Bản nguyên văn trước kiểm Pháo Đài Gió trên trình duyệt](archive/WORKLOG-2026-12-02-before-sky-artillery-browser-qa.md).

## 12/12/2026 · Pháo Đài Gió · Phát hành launcher

Anh duyệt mở launcher. `codex/sky-artillery-beta` thêm thẻ miễn phí, icon, banner nổi bật và HTML tự chứa do build sinh. Bản public có luyện bắn, bot và 1v1 chung máy. Online giữ mã mời beta. Xem CI/deploy trên [PR #57](https://github.com/ducpham2806/Arcade-x/pull/57). [Hồ sơ phát hành](sky-artillery/PUBLIC-LAUNCHER.md) · [Nhật ký trước public](archive/WORKLOG-2026-12-12-before-sky-public.md).

CI #116 phát hiện bài kiểm toàn bộ game thiếu gói Pháo Đài Gió trong danh sách. Đã nhận diện từ HTML đầu ra, nối khung game với chat/thoát của launcher và thêm thao tác bắn trong iframe. Smoke Pháo Đài Gió trên Chromium cục bộ đã qua.

12/12/2026 · Sau merge #57 tại b233dcc, anh duyệt mở online và bỏ điều kiện máy thật. Nhánh codex/sky-online-public dùng public-server.mjs riêng, UI online đóng gói cùng game. Bản dựng và verify-public qua. Trận 4v4 cục bộ 32 phát, 12/71 lần hỏi trạng thái bị ngắt, ghế Mây 1 còn 66 HP vào lại đúng lượt khi kịp giờ, sau 22,42 giây khớp lượt 4 với chủ phòng. Chờ CI và deploy.

## 11/12/2026 · Pháo Đài Gió · Server và launcher beta kín

`codex/sky-artillery-beta` từ `3619649`. Node phục vụ launcher, cổng mã mời và phòng trên Render Free Singapore riêng. Build thường không có mục Pháo Đài Gió. Lint, build thường/beta, 33 ca service và HTTP/Chromium cục bộ qua. Deploy đầu `2aee3cc` qua HTTPS, mở launcher, tạo/vào phòng và bắt đầu 1v1 live. CI đầu lộ lỗi đọc `MODE` trong Node; đã sửa và kiểm lại `test:sync`. Sảnh beta ẩn lời mời cài PWA và chat. Còn phát mã riêng cho nhóm và nghiệm thu thiết bị thật. [Beta](sky-artillery/BETA.md) · [Nhật ký trước](archive/WORKLOG-2026-12-11-before-sky-beta.md).

QA Lead kiểm live `58e8868`: 4v4 tám phiên, đủ bốn vòng/32 phát, 650 ms thêm mỗi yêu cầu ở một ghế. Ghế ngắt mạng vào lại đúng lượt và HP. API không cookie trả 401. [CI #113](https://github.com/ducpham2806/Arcade-x/actions/runs/48731907207) qua cả ba job. [Chi tiết](sky-artillery/BETA.md).

12/12 kiểm 4v4 thêm trên Render ở 128/64 kbit/s, rớt yêu cầu/phản hồi HTTPS và khôi phục ghế khi tải lại. Icon và banner ImageGen vào bản build beta. [QA mạng](sky-artillery/BETA.md) · [Bộ ảnh](../art/launcher/sky-artillery/README.md).

## 11/12/2026 · Pháo Đài Gió · Review và CI vào phòng

Anh duyệt merge `codex/sky-artillery-entry-recovery` khi đủ CI. Review phát hiện phiên chuẩn bị làm đổi vị trí ghép và `null` bỏ qua xác thực vũ khí phụ. Máy chủ cấp thứ tự khi nhận yêu cầu vào trận và giữ kiểm tra vũ khí như API cũ. Hai ca hồi quy trong `online-service.test.mjs`, 33/33 ca service qua Node 24. Graphify AST module 687 nút/1.670 cạnh, truy vấn `saveEntry`/`join` rồi đối chiếu nguồn. [QA](sky-artillery/ENTRY-RECOVERY-QA.md), [CI và merge](https://github.com/ducpham2806/Arcade-x/pull/56), [nhật ký nguyên văn trước review](archive/WORKLOG-2026-12-11-before-entry-review.md).
