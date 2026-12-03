# Pháo Đài Gió · Mốc A · Kéo lực khi đổi tiêu điểm

- 04h ICT 04/12/2026. Commit cục bộ `4a73c944b1c123a1e19fc5df71a7c0b6e4fa130a`, tree `433c2153df21414d737fa8f61e1045c4ef2105f2`. Chỉ sân Xưởng Mái Nổi ngoại tuyến.
- Đã bắt đầu kéo với capture hợp lệ rồi chuyển tiêu điểm từ sân sang Thử lại hoặc nút đổi chế độ nhưng không kích hoạt nút: giữ capture/lực tạm và chưa bắn. Nhả đúng pointer đã kéo cho phép một phát, tiêu điểm còn ở nút; lần nhả cũ không tốn thêm lượt. Hủy mọi loại canh lực khi sân mất tiêu điểm là đối chứng sai: chỉ lượt giữ Space phụ thuộc tiêu điểm sân.
- Ma trận HTML nguồn + module / HTML offline, Luyện bắn / 1v1, chuyển động thường / giảm. Studio Input Systems, UI/UX, QA & Playtest; Graphify CLI chưa có, đối chiếu hẹp `focusout → charge.kind → pointerup → shot`.

## Kết quả cục bộ

- Nền thật **8/8**. Đối chứng hủy kéo sai khi mất tiêu điểm **0/8**, cả tám ca hỏng tại kiểm tra chủ kéo. Bộ kiểm prototype đầy đủ **162/162**, không bỏ ca. Chạy riêng `node --test prototypes/sky-artillery/drag-focus-handoff.test.mjs` với JSDOM.
- HTML tạo lại khớp byte với baseline `8d42b211448cea273a5b4565929b6c8ca3986b759cd35038d2dce9137a195706`, giữ nguyên runtime và 33 PNG; chỉ thêm kiểm thử/tài liệu. Focus DOM được kiểm nhưng capture/sự kiện/RAF do JSDOM mô phỏng. Chưa thử bàn phím, cảm ứng hay người chơi thật; không mở Mốc B, không commit, merge hoặc deploy trong lane này.
