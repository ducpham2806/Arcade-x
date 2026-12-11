# Pháo Đài Gió · Beta kín

Nhánh `codex/sky-artillery-beta`, Mốc D. Nhóm thử mở launcher trên máy chủ beta, nhập mã mời rồi chọn **Pháo Đài Gió**. Trong game chọn **Online**, tạo phòng hoặc ghép nhanh. Link mời phòng giữ mã phòng qua màn nhập mã beta. Duyệt mã mời trước khi tải game hoặc gửi lệnh phòng. Dùng **Về sảnh** để đóng game trong launcher.

Ngày 11/12/2026, [beta HTTPS](https://arcadex-sky-beta.onrender.com/) đã chạy trên [Render Free](https://dashboard.render.com/web/srv-dcdpop8473hc739g8co0). Deploy đầu `2aee3cc` qua `/health`, nhập mã, mở game từ sảnh, tạo phòng, vào bằng link và bắt đầu trận 1v1 qua hai tab. Đã rời phòng thử. Blueprint beta để đồng bộ thủ công. [Deploy đầu](https://dashboard.render.com/web/srv-dcdpop8473hc739g8co0/deploys/dep-dcdpopo473hc739g8e0g) · [PR #57](https://github.com/ducpham2806/Arcade-x/pull/57).

## Triển khai

- Render Free, Singapore, một Node 24 chạy cùng launcher beta và máy chủ phòng, kiểm `/health`. Dùng [Blueprint beta](../../render.sky-beta.yaml) trên nhánh beta. Blueprint gốc của Tank Clash giữ nguyên. Build `npm ci && npm run build:sky-beta`, chạy `npm run start:sky-beta`. Render tự cung cấp HTTPS, `PORT` và `RENDER_EXTERNAL_URL`.
- Blueprint sinh mã mời nhóm trong `SKY_BETA_INVITES`. Chủ nhóm lấy mã qua **Environment** của đúng dịch vụ và chia sẻ riêng. Có thể thay bằng danh sách tối đa 32 mã ngẫu nhiên 32 byte Base64 hoặc Base64URL, phân cách dấu phẩy. Đổi mã ở môi trường beta sẽ thu hồi cookie gắn với mã cũ sau deploy. Lệnh sinh mã cá nhân: `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`.
- Build beta ở `.sky-beta/`, tách khỏi `dist/`. Chế độ này dùng catalog đóng gói, không kết nối Supabase hay đăng ký service worker. Sảnh beta ẩn lời mời cài PWA và chat sảnh. Build public giữ thẻ game tắt kể cả khi catalog cloud gửi hàng cùng ID. Máy chủ beta không khởi động nếu thiếu mã hoặc origin HTTPS hợp lệ. Chỉ `/health` mở cho giám sát. Không chuyển nhánh beta thành nguồn deploy production.
- Chạy trên máy phát triển bằng `SKY_BETA_LOCAL=1`, `SKY_BETA_INVITES` và `npm run start:sky-beta` sau khi build. Mặc định `http://127.0.0.1:3200/`. HTTP local chỉ bind loopback.

## Kiểm và giới hạn

- `npm run build:sky-beta && npm run test:sky-beta` kiểm khách ngoài nhóm, cookie và nguồn lệnh, truy cập thẳng, tải lười từ sảnh, hai phiên Chromium tạo/vào phòng, sẵn sàng và bắt đầu trận tại 390×844 và 320×568. CI chạy cùng bộ Pháo Đài Gió hiện có. Ảnh nằm trong `test-results/sky-artillery/`.
- Phòng trong RAM của một tiến trình. Restart hoặc redeploy sẽ đóng phòng. Render Free có thể ngủ sau 15 phút không có lưu lượng. Mã mời dùng kiểm soát beta, không gắn với tài khoản ArcadeX. [Giới hạn Render Free](https://render.com/docs/free).
- Nghiệm thu tiếp với nhóm thật trên Android/iOS và PC, mạng chậm/rớt, phòng 4v4, tốc độ tải và FPS. Mốc public vẫn chờ duyệt riêng. [Mốc D](PLAN-v0.2.md).
