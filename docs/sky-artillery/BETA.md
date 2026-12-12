# Pháo Đài Gió · Beta kín

Nhánh `codex/sky-artillery-beta`, Mốc D. Nhóm thử mở launcher trên máy chủ beta, nhập mã mời rồi chọn **Pháo Đài Gió**. Trong game chọn **Online**, tạo phòng hoặc ghép nhanh. Link mời phòng giữ mã phòng qua màn nhập mã beta. Duyệt mã mời trước khi tải game hoặc gửi lệnh phòng. Dùng **Về sảnh** để đóng game trong launcher.

Ngày 11/12/2026, [beta HTTPS](https://arcadex-sky-beta.onrender.com/) đã chạy trên [Render Free](https://dashboard.render.com/web/srv-dcdpop8473hc739g8co0). Deploy đầu `2aee3cc` qua `/health`, nhập mã, mở game từ sảnh, tạo phòng, vào bằng link và bắt đầu trận 1v1 qua hai tab. Đã rời phòng thử. Blueprint beta để đồng bộ thủ công. [Deploy đầu](https://dashboard.render.com/web/srv-dcdpop8473hc739g8co0/deploys/dep-dcdpopo473hc739g8e0g) · [PR #57](https://github.com/ducpham2806/Arcade-x/pull/57).

## Triển khai

- Render Free, Singapore, một Node 24 chạy cùng launcher beta và máy chủ phòng, kiểm `/health`. Dùng [Blueprint beta](../../render.sky-beta.yaml) trên nhánh beta. Blueprint gốc của Tank Clash giữ nguyên. Build `npm ci && npm run build:sky-beta`, chạy `npm run start:sky-beta`. Render tự cung cấp HTTPS, `PORT` và `RENDER_EXTERNAL_URL`.
- Blueprint sinh mã mời nhóm trong `SKY_BETA_INVITES`. Chủ nhóm lấy mã qua **Environment** của đúng dịch vụ và chia sẻ riêng. Có thể thay bằng danh sách tối đa 32 mã ngẫu nhiên 32 byte Base64 hoặc Base64URL, phân cách dấu phẩy. Đổi mã ở môi trường beta sẽ thu hồi cookie gắn với mã cũ sau deploy. Lệnh sinh mã cá nhân: `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`.
- Build beta ở `.sky-beta/`, tách khỏi `dist/`. Chế độ này dùng catalog đóng gói, không kết nối Supabase hay đăng ký service worker. Sảnh beta ẩn lời mời cài PWA và chat sảnh. Máy chủ beta không khởi động nếu thiếu mã hoặc origin HTTPS hợp lệ. Chỉ `/health` mở cho giám sát. [Bản launcher công khai](PUBLIC-LAUNCHER.md) dùng gói chơi cục bộ.
- Chạy trên máy phát triển bằng `SKY_BETA_LOCAL=1`, `SKY_BETA_INVITES` và `npm run start:sky-beta` sau khi build. Mặc định `http://127.0.0.1:3200/`. HTTP local chỉ bind loopback.

## Kiểm và giới hạn

- 12/12 chạy thêm 4v4 trên Render `58e8868`. Tám phiên Chromium, một ghế giới hạn tải xuống/lên 128/64 kbit/s, thêm 280 ms và làm rớt 13/76 yêu cầu trạng thái. Bỏ một phản hồi phát bắn sau khi server trả 200. Trận đủ bốn vòng/32 phát, đúng kết quả cả tám phiên. Phát bị mất phản hồi chỉ tính một lần.
- Ngắt hẳn mạng ghế khác đến lúc hiện “Nối lại…”, giữ thêm 2,5 giây, bật lại và tải lại. Token phiên phòng giữ nguyên, về đúng lượt 2 với đủ tám HP, gồm ghế Mây 1 còn 66/100. Mất dữ liệu được mô phỏng trên yêu cầu/phản hồi HTTPS, chưa đo mất gói IP thô hoặc thiết bị thật.
- [Bộ ảnh launcher](../../art/launcher/sky-artillery/README.md) có icon WebP 512×512 và banner quảng bá WebP 1280×640. Bản build beta dùng ảnh mới. Render chưa đổi bản deploy và public vẫn tắt.
- `npm run build:sky-beta && npm run test:sky-beta` kiểm khách ngoài nhóm, cookie và nguồn lệnh, truy cập thẳng, tải lười từ sảnh, hai phiên Chromium tạo/vào phòng, sẵn sàng và bắt đầu trận tại 390×844 và 320×568. CI chạy cùng bộ Pháo Đài Gió hiện có. Ảnh nằm trong `test-results/sky-artillery/`.
- 11/12, QA Lead kiểm [beta HTTPS tại `58e8868`](https://dashboard.render.com/web/srv-dcdpop8473hc739g8co0/deploys/dep-dcdpsblg1s2s73f1c940) với tám phiên Chromium độc lập tại 320×568 và 390×844. Phòng riêng 4v4 trên Bến Mây Vỡ chạy đủ bốn vòng và 32 phát trong 57 giây theo tổng kết trận. Cả tám phiên thấy Đội Lá thắng 400/400 HP so với Đội Mây 366/400 HP. Tổng kết có đủ tám ghế và ghi 34 sát thương từ phát mở màn.
- Một ghế chịu thêm 650 ms trên mỗi yêu cầu phòng trong 63 yêu cầu và hoàn tất bốn lượt. Một ghế khác bị ngắt mạng cho tới khi thấy “Nối lại…”, giữ offline thêm 2,5 giây rồi bật mạng và tải lại. Xác nhận phiên phòng, lượt 2 và tám giá trị HP giữ đúng. Đã xem ảnh phòng, lúc nối lại và tổng kết. Dọn các ghế thử sau trận. Đây là độ trễ và ngắt mạng mô phỏng, còn kiểm mất gói/băng thông và điện thoại thật.
- HTTPS beta trả 401 cho API phòng thiếu cookie. URL game trên Netlify public không trả nội dung Pháo Đài Gió. [CI #113 trên `58e8868`](https://github.com/ducpham2806/Arcade-x/actions/runs/48731907207) qua `verify`, `snake_ui` và `sky_artillery`. Riêng game qua 195 ca module, 27 ca Chromium cục bộ, 39 ca online và hai ca kiểm cổng/launcher beta.
- Phòng trong RAM của một tiến trình. Restart hoặc redeploy sẽ đóng phòng. Render Free có thể ngủ sau 15 phút không có lưu lượng. Mã mời dùng kiểm soát beta, không gắn với tài khoản ArcadeX. [Giới hạn Render Free](https://render.com/docs/free).
- Nghiệm thu tiếp với nhóm thật trên Android/iOS và PC, mạng chậm/rớt, phòng 4v4, tốc độ tải và FPS. Online công khai vẫn chờ duyệt riêng. [Mốc D](PLAN-v0.2.md).
