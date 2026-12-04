# Pháo Đài Gió · Tích hợp main · 03/12/2026

Chủ dự án đã yêu cầu tiếp tục làm và merge toàn bộ phần game vào main sau lượt này. Nhánh `codex/sky-artillery-main-integration` gom cả 27 commit của nhánh game tại `527ab53` lẫn 9 commit của PR #54 tại `9718d35`, trên main `878cc54`. Không merge các PR khác ngoài phạm vi game. Trạng thái hiện tại: chờ CI đầy đủ, chưa merge.

## Phần được hợp nhất

Bản chơi có phòng riêng/ghép nhanh 1v1–4v4, bot offline, ba bản đồ, bốn vũ khí, sáu hiệu ứng, tủ đồ bốn ô, gió báo trước, mái/sàn phá được, khóa học, di chuyển, tổng kết và phục hồi mất mạng. Nhánh OWR bổ sung kéo lực khi không có pointermove trung gian, hủy khi thanh bị di chuyển/đổi kích thước hoặc người chơi cuộn dọc, hướng dẫn đúng đường dự kiến/đã bay, trạng thái hạ bia, replay và vùng thông báo cho trình đọc màn hình.

Giải quyết xung đột theo luật mới: giữ đầy đủ bot/đội/map, bài gió ngang và tọa độ di chuyển; giữ focus trên nút Bắn với `aria-disabled` và guard `canAim()` thay cho mô hình cũ disable native rồi chuyển focus. Enter giữ phím không bắn thêm. Replay/Restart được kích bằng bàn phím chuyển về sân để dùng phím tắt. Bỏ ký hiệu F trên nút vì phím này chỉ hoạt động khi chọn sân; hướng dẫn vẫn có F, Space, mũi tên. VFX đầy đủ mặc định, tùy chọn giảm chuyển động riêng của game có ưu tiên; các fixture cũ được cập nhật để chọn tùy chọn này rõ ràng, không ngầm dùng cài đặt OS. Không bỏ test hoặc tăng dung sai để xanh.

Lịch sử tài liệu của cả hai nhánh được giữ nguyên trong `docs/archive/`; các patch OWR là bằng chứng, không tự apply lần nữa. Cấu hình Vercel chặn deployment đúng nhánh OWR cũ được giữ nguyên. Không đổi catalog, reward, save tài khoản hoặc backend production.

## Runner và CI

- Dependency kiểm thử `jsdom@26.1.0` được pin trong lockfile, không tải từ đường dẫn máy cá nhân khi CI.
- `npm run test:sky-artillery` dựng HTML và chạy toàn bộ module + script HTML + Chromium cục bộ/online; server dùng cổng loopback tự cấp và được đóng sau kiểm. Các lệnh riêng được ghi trong README.
- Job CI `sky_artillery` chạy cạnh `verify` và `snake_ui`, timeout 20 phút, lưu **sky-artillery-playtest** trong 14 ngày: HTML offline chơi được và ảnh kiểm trình duyệt. Không thay/nới những job CI cũ.
- HTML sinh ở `test-results/sky-artillery/phao-dai-gio.html`, không sửa tay output và không thêm file sinh vào Git. Gói không cần mạng, không hiện nút online; online vẫn cần máy chủ phòng riêng.

## Bằng chứng cục bộ

- 188/188 module, không skip; `/tmp/sky-integration-modules-final.log`.
- 25/25 Chromium cục bộ, gồm bot/khóa học, full offline 1v1, mobile 320×568/390×844/ngang, focus và VFX mặc định; `/tmp/sky-integration-browser.log`.
- 27/27 Chromium online, gồm tám phiên 4v4, tổng kết/đấu lại, tải lại, rớt request/response và hủy ghép; `/tmp/sky-integration-online.log`.
- Mọi script `verify-*.cjs` kiểm trên cùng HTML được chạy qua `test:sky-offline`. Các assert cũ về 33 PNG đổi thành đúng 35 PNG của ba sân hiện tại; byte ảnh vẫn so với nguồn. Chi tiết lần cuối ở `/tmp/sky-integration-offline-final.log`.
- Studio Game Release & LiveOps và QA & Playtest; vai trò Release Lead. Graphify AST module: 685 nút/1660 cạnh sau tích hợp, đọc quan hệ render/forecast/charge cùng diff hai nhánh. Các helper test không có symbol được kiểm trực tiếp. Ảnh ở `test-results/sky-artillery/`.

CI GitHub của đúng commit tích hợp cần qua cả `verify`, `snake_ui`, `sky_artillery` trước merge; CI xanh của PR #54 cũ không được dùng thay thế. Chưa nghiệm thu 20 trận 4v4 có người chơi, Android/iOS thật, người mới và hạ tầng public. Main có mã game không đồng nghĩa game đã xuất hiện trong launcher hoặc online công khai.

## Sửa lỗi bố cục từ CI tích hợp

Run [47180134535](https://github.com/ducpham2806/Arcade-x/actions/runs/47180134535) tại `4116ae6` phát hiện hai lỗi ở 320×568: nút Bắn chỉ hiện 76% khi có Nặng Nòng, nút đấu bot bị vùng cuộn che. Tái hiện bằng DejaVu Sans (font rộng hơn font mặc định trong Cloud), không đổi tiêu chuẩn `toBeInViewport({ratio: 1})`.

Thu chiều ngang sân 1v1 xuống 240px chỉ ở màn ≤360×600 để dành chỗ cho điều khiển; nút Đấu với bot chuyển vào chân phòng chờ cố định, độ khó và mô tả vẫn trong phần cuộn. Hai ca kiểm chạy cả font mặc định và DejaVu Sans, nâng bộ Chromium cục bộ lên 27 ca; ảnh theo từng font được giữ trong artifact. Không thay luật trận hoặc giảm VFX. Chờ CI của commit sửa trước merge.

Bản sửa qua 188/188 module, 27/27 Chromium cục bộ và toàn bộ script HTML offline; log `/tmp/sky-font-{modules,browser,offline}.log`. Đã xem ảnh Nặng Nòng và phòng bot bằng DejaVu Sans ở 320×568.

## 04/12 · Hồi quy online 2v2 từ CI

Run [47182135256](https://github.com/ducpham2806/Arcade-x/actions/runs/47182135256) tại `a1363c0` qua `verify`, `snake_ui`, 188 module, toàn bộ HTML offline, 27/27 browser cục bộ và 26/27 online. Ca 2v2 còn cắt 1,625px ở nút Bắn: luật CSS dành cho đội nhiều người vẫn ghi đè chiều rộng sân thành 248px. Tái hiện cục bộ đúng tỷ lệ 0,963068 với DejaVu Sans trước sửa.

Giảm sân đội xuống 232px chỉ ở màn ≤360×600, giữ vùng chạm 44px. Fixture 2v2 dùng DejaVu Sans trên điện thoại chủ phòng (kể cả reload), font mặc định ở điện thoại đối thủ, kiểm nút Bắn hiện đủ ở cả hai. Luật trận, server, VFX và chuẩn assert không đổi. 2v2 qua trọn loại người/kết nối lại/tái đấu; 4v4 qua bốn vòng với tám phiên, dùng chung CSS. Bằng chứng `/tmp/sky-2v2-{before,after}.log`, `/tmp/sky-4v4-after.log`, ảnh `two-v-two-arena-320.png`.

Đây là bản ghi trước thao tác merge. [PR #55](https://github.com/ducpham2806/Arcade-x/pull/55) giữ trạng thái CI và SHA merge cuối cùng; automation cần kiểm PR và lịch sử main trước khi bắt đầu lượt mới, không áp lại các nhánh đã tích hợp.
