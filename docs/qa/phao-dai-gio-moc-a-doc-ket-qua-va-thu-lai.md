# Pháo Đài Gió · Mốc A · Đọc kết quả và Thử lại bằng bàn phím

- 10h ICT 04/12/2026. Nền `435c8ec3eafe669d332ac9969c3a3eb6d35ef9fc`, tree `f07d5e3247d2a3d5907f2b704874056ff5c52fb7`. Xưởng Mái Nổi ngoại tuyến.
- Hoàn thành một ván thật trong Luyện hoặc 1v1. Chọn sân sau kết quả: mô tả tham chiếu đúng tên trạng thái kết thúc và gió, không tham chiếu dự báo cũ. Luyện vẫn xem được đường đạn đã bay, nhưng không thể dùng lại góc/lực hay bắn thêm. Sau kích hoạt Thử lại từ nút đang focus, focus quay về sân, lượt và HP phục hồi. Chỉ Luyện có mô tả dự báo đầy đủ; 1v1 giữ chế độ đoạn đầu và không hiện lịch sử Luyện.
- Nguồn + HTML offline, hai chế độ chơi, đủ/giảm chuyển động. Đối chứng gắn sai tham chiếu dự báo khi ván đã kết thúc. Studio UI/UX và QA & Playtest; Graphify CLI không có, dò hẹp `describeForecast → aria-describedby → renderPathHistory → restart`. Không xác nhận trình đọc màn hình hoặc cử chỉ trên máy thật.

## Kết quả cục bộ

Đủ **8/8**; đối chứng gắn lại tham chiếu dự báo sai **0/8** ở DOM cuối trận. Bộ kiểm prototype **210/210**, không bỏ qua. Chạy `node --test prototypes/sky-artillery/terminal-arena-description.test.mjs` với JSDOM. HTML dựng lại byte-khớp `8d42b211448cea273a5b4565929b6c8ca3986b759cd35038d2dce9137a195706` và 33 PNG; runtime giữ nguyên. Chưa kiểm thiết bị/người mới, chưa mở Mốc B/commit/merge/deploy trong lane này.
