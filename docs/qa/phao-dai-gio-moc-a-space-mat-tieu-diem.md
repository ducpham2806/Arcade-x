# Pháo Đài Gió · Mốc A · Nhả Space ngoài cửa sổ

- Nền thử cục bộ 00h ICT 04/12/2026: commit tích hợp `4a081dee30be51cbe2a6fee999fc36318aff6098`, tree `2b59936ba16f2308d80ce9846ff8bbcf449cf6b0`. Sân Xưởng Mái Nổi, 1v1 chuyền máy.
- Khi mất cửa sổ hoặc tab ẩn giữa lúc giữ Space, giả lập người chơi nhả ngoài tài liệu (không gửi sự kiện keyup cũ). Lực tạm bị hủy, lực đã đặt và gió/HP/lượt vẫn còn. Sau khi trở lại sân, một lần nhấn Space mới phải canh lực được và chỉ bắn đúng một lần. Không lặp kiểm thử Esc của 23h: lần này cần quên trạng thái đang giữ khi không nhận được lần nhả cũ.
- Ma trận: HTML nguồn + module và HTML ngoại tuyến từ builder, mất cửa sổ/ẩn tab, hoạt ảnh thường/giảm chuyển động. Đối chứng riêng từng handler: bỏ đặt lại cờ Space nhưng vẫn hủy canh lực.
- Studio Master Router → Input Systems (bắt cạnh mới sau mất vòng đời input) và QA & Playtest (hai điểm vào, lỗi chủ đích để kiểm sức bắt lỗi). Graphify chưa có CLI; đối chiếu hẹp `blur/visibilitychange → spaceHeld/cancelCharge → keydown/keyup`. Không động tới art, triển khai hay hạ tầng.

## Kết quả

- Bản gốc **8/8**. Đối chứng bỏ đặt lại cờ Space ở blur **4/8** (chỉ bốn ca blur thất bại đúng ở lần nhấn mới); ở ẩn tab **4/8** (chỉ bốn ca ẩn tab thất bại cùng chỗ).
- Toàn bộ bộ kiểm prototype khi cấp HTML ngoại tuyến cho các ca cần: **134/134**, không bỏ qua. Chạy riêng `node --test prototypes/sky-artillery/charge-lost-keyup.test.mjs` với JSDOM.
- Chỉ thêm test và tài liệu; UI, vật lý và 33 PNG không thay đổi. Các sự kiện bàn phím, RAF, focus cửa sổ và visibility được JSDOM mô phỏng, không phải thử trình duyệt/thiết bị thật. Mốc B vẫn chờ người mới; chưa commit, merge hay triển khai.
