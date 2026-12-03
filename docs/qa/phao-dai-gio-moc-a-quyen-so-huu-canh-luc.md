# Pháo Đài Gió · Mốc A · Không giành quyền canh lực

- 01h ICT 04/12/2026, nền tích hợp `2e4c317b7b2fc19b861bb1d3e33f65ca223231bb`, tree `868e818df086a8199199553a9473c6517f8b7552`. Phạm vi Xưởng Mái Nổi, 1v1 ngoại tuyến.
- Chiều Space → chạm/bút: Space đã mở canh lực thì pointer mới không lấy capture, không sửa lực tạm, không hủy, không bắn; lần nhả Space hợp lệ chỉ sang đúng lượt kế.
- Chiều chạm → Space/bút: chạm giữ quyền theo pointer ID. Bút chính hoặc ngón phụ không lấy capture; move/up/cancel từ ID khác không đổi lực, không hủy và không tốn lượt. Hủy thật nhả đúng capture; Space đang giữ chưa được chấp nhận không biến thành lệnh bắn khi pointer hủy. Một lần giữ Space mới vẫn bắn đúng một lần.
- Hai điểm vào thực: HTML nguồn + module, HTML gói offline; thường/giảm chuyển động. Đối chứng bỏ cổng `charge` tại pointerdown, và bỏ khớp ID tại cancel. Dùng Game Studio Master Router → Input Systems (mỗi lần giữ chỉ một chủ) / QA & Playtest. Thay Graphify CLI chưa có bằng đối chiếu hẹp `pointerdown → charge → pointercancel` và `keydown/keyup`. Không chỉnh gameplay/raster hay mở Mốc B.

## Kết quả cục bộ

- Nền thật **8/8**. Bỏ chặn pointerdown khi đã có chủ canh lực: **0/8** (giành quyền ở cả hai chiều). Bỏ so ID trước khi xử lý hủy pointer: **4/8** (chỉ bốn ca chạm làm chủ thất bại do sự kiện hủy từ ID khác).
- Bộ kiểm prototype đầy đủ với HTML offline cấp cho các bài yêu cầu: **142/142**, không bỏ qua. Chạy riêng `node --test prototypes/sky-artillery/charge-input-owner.test.mjs` với JSDOM.
- Chỉ thêm test/tài liệu; giữ runtime, engine và 33 PNG. Pointer capture, bàn phím, RAF và chế độ chuyển động là mô phỏng JSDOM, chưa phải trình duyệt hay thiết bị thật. Không có nghiệm thu người mới/Mốc B, chưa commit, merge, deploy.
