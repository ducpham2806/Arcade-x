# Pháo Đài Gió · Mốc A · Khung cũ không động vào phát mới

- 06h ICT 04/12/2026. Nền `9c4df225d2513940ecc2f80605850b2e26b4e29b`, tree `a82457aa7acdc73f6f38ef58b4ec5bf1df7847fd`. Chỉ Xưởng Mái Nổi cục bộ.
- Khi phát cũ đã lên hình nhưng còn callback khung chờ, kích hoạt bằng bàn phím mô phỏng nút Thử lại hoặc nút chuyển chế độ. Sân lấy lại focus, lượt đầu 100 HP mỗi bên; F bắt đầu phát mới. Giao callback cũ **trong khi phát mới đang hiện và chưa chốt**, tại khung giữa và hạn của phát cũ. Callback cũ không được vẽ đè, đặt lịch thêm, chốt máu/lượt hoặc chiếm focus. Chỉ callback hợp lệ của phát mới chốt một lần.
- Ma trận HTML nguồn / HTML offline, Luyện / 1v1 ban đầu, Thử lại / đổi chế độ, hoạt ảnh thường (giảm chuyển động không có hai khoảng bay). Đối chứng bỏ kiểm tra ID khung cũ trong vòng hoạt ảnh mà vẫn giữ chốt ở khâu kết thúc. Game Studio UI/UX, Input Systems, QA; Graphify CLI chưa có, đối chiếu hẹp `mode/restart → animationId → shot → animate/complete`.

## Kết quả

- Nền thật **8/8**; đối chứng bỏ kiểm tra ID ở vòng vẽ **0/8** vì khung cũ vẽ/đặt lịch vào phát mới. Bộ kiểm prototype **178/178**, không bỏ qua. Chạy riêng `node --test prototypes/sky-artillery/stale-flight-handoff.test.mjs` với JSDOM.
- HTML dựng lại khớp byte baseline `8d42b211448cea273a5b4565929b6c8ca3986b759cd35038d2dce9137a195706`, giữ nguyên mã chạy và 33 PNG. Đã đo focus/trạng thái DOM với sự kiện và lịch khung giả lập; không có thử máy thật, người mới, mở Mốc B, commit/merge hay triển khai trong lane này.
