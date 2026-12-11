# Pháo Đài Gió · Khôi phục bước vào online · 04/12/2026

Nguồn main `bc64eff` (PR #55/#54 đã merge); nhánh `codex/sky-artillery-entry-recovery`. Studio Backend Architect, Game QA & Playtest; vai trò QA Lead. Chỉ sửa `online-service.mjs`, `online-ui.mjs` và kiểm thử; không mở dịch vụ hoặc catalog production.

## Lỗi và hành vi mới

Trước sửa, chặn đúng phản hồi `create` sau khi máy chủ nhận lệnh khiến trình duyệt vẫn ở `data-phase=setup`, không giữ token và không tự tìm lại phòng. Thử lại có thể tạo phòng khác; với nhập mã/ghép nhanh có thể để lại ghế chưa được trình duyệt biết. Ca Chromium trước sửa thất bại sau 10 giây (`/tmp/sky-entry-before.log`).

Luồng mới xin một phiên rỗng bằng `prepare`, lưu token rồi mới gửi tạo/vào phòng hoặc ghép nhanh. Phiên rỗng không có ghế hoặc vé hàng chờ. Máy chủ ghi nội dung yêu cầu nhận ghế đầu tiên theo phiên; gửi lại đúng yêu cầu trả về trạng thái hiện tại, không mở lại lobby, xóa Ready hay ghép thêm người. Yêu cầu khác trên cùng phiên bị 409. Phiên đã rời/hết hạn trả 401, không hồi sinh ghế. API vào trực tiếp cũ vẫn tương thích; client mới dùng luồng chuẩn bị phiên.

Trình duyệt lưu yêu cầu đang chờ trong sessionStorage trước khi gửi, khóa lựa chọn trong lúc xác nhận và thử lại sau mất mạng. Reload tiếp tục đúng yêu cầu và token đã lưu. **Hủy yêu cầu** giữ ý định qua reload; nếu còn đang chuẩn bị phiên thì không gửi lệnh nhận ghế. Nếu đã nhận ghế, dùng luồng cancel/leave hiện có để máy chủ xác nhận. Hủy ghép đến sau khi trận đã bắt đầu vẫn theo luật cũ: báo rõ và giữ trận.

Lỗi đầu vào/mã phòng sai kết thúc yêu cầu, trả lại màn chọn để người chơi thử mới. Không thử một yêu cầu mới thay cho token đã hết hạn. Thêm một lượt HTTP trước mỗi lần vào online mới; thử lại hoặc reload với token đã lưu không xin thêm phiên. Phiên rỗng mất phản hồi tự hết hạn trong 30 giây, nằm trong giới hạn tổng 1.024 phiên; không chiếm một trong 128 phòng.

## Kiểm chứng

- 194/194 module, gồm sáu ca mới về phiên rỗng, hết hạn, ba lối vào, chống nhận trùng, giữ countdown/Ready và đầu vào sai. Log `/tmp/sky-entry-modules.log`.
- 38/38 ca online đầy đủ qua ở `/tmp/sky-entry-online-full.log`, gồm tám phiên 4v4; ca hủy trong lúc chuẩn bị phiên chạy riêng và qua 1/1 ở `/tmp/sky-entry-early-cancel.log` (được thêm sau khi lượt đầy đủ bắt đầu). Bộ kiểm cuối có 39 ca, không bỏ ca cũ.
- Ma trận mới: tạo phòng/nhập mã/ghép nhanh × mất yêu cầu/mất phản hồi, đều reload; so đúng token, mã phòng và số ghế. Có thêm mất phản hồi prepare, mã phòng sai và hủy trước khi nhận ghế.
- Đã xem ảnh `test-results/sky-artillery/entry-recovery-320.png`: thông báo và nút Hủy yêu cầu nằm đầy đủ ở 320×568. Không lỗi JS trong các ca browser mới. Stamp nguồn: `entry-recovery-stamp.md` cạnh ảnh.
- Graphify AST module sau sửa: 687 nút/1.669 cạnh; query `saveEntry`, depth 1/budget 900, năm nút nối enterOnline/runAction/finishExit. Kết hợp đọc trực tiếp service/transport và test lỗi thật.
- HTML offline dựng lại giống byte main: SHA256 `7360e1f14d1a8a0c4549265e1e2439f61f8cf546e9869e564874c03f41ab2983`. Logic offline, VFX mặc định và luật bắn không đổi.

## Cách thử và giới hạn

Chạy `node prototypes/sky-artillery/online-server.mjs`; mở hai phiên độc lập, tạo/vào phòng hoặc ghép nhanh, rồi thử tắt/bật mạng và tải lại. Muốn tái hiện chính xác mất phản hồi sau khi máy chủ đã nhận lệnh, chạy `node --test --test-name-pattern='entry|lost create response|lost prepare response|rejected admission|cancel during session' prototypes/sky-artillery/tools/verify-online.mjs` (cần Chromium của Playwright).

Khôi phục qua reload cần sessionStorage dùng được. Máy chủ vẫn giữ phòng trong RAM; khởi động lại máy chủ làm hết phiên, chưa phải lưu bền hoặc tài khoản. Không suy kết quả thử mạng mô phỏng thành nghiệm thu hai điện thoại thật. Public online/launcher, người chơi và thiết bị thật vẫn là các việc còn thiếu trong Mốc D.

## Review · 11/12/2026

- Phiên `prepare` chưa nhận thứ tự ghép hoặc thứ tự kế nhiệm chủ phòng. Chỉ cấp thứ tự khi yêu cầu nhận ghế hợp lệ. Gửi lại yêu cầu giữ ghế và thứ tự đã cấp.
- API tiếp tục từ chối vũ khí phụ `null` với HTTP 400. Chỉ áp mặc định khi bỏ trường này. Kiểm cả API cũ và phiên chuẩn bị.
- Node 24 trên Windows qua 33/33 ca service. Script đóng gói offline hiện dùng đường dẫn kiểu Unix nên bước build và bộ kiểm trình duyệt được xác minh ở CI Ubuntu. [PR #56 và CI](https://github.com/ducpham2806/Arcade-x/pull/56).
