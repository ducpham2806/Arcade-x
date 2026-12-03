# Pháo Đài Gió · Mốc A · Esc khi đang giữ Space

- Nhánh kiểm cục bộ, 23h ICT 03/12/2026; nền tích hợp `f66904749f75bd22dab3b992658ff66a47b198fc`, tree `b78fb39dcd9cc905f7a5b565744470e132671a08`. Phạm vi Xưởng Mái Nổi ngoại tuyến.
- Kịch bản: chỉnh một góc/lực khác mặc định, giữ Space đến khi lực tạm đổi, nhấn Esc nhưng tiếp tục giữ. Phím lặp và nhả cũ không bắn, HUD trở về góc/lực đã chọn, gió/HP/lượt không đổi và không tạo tóm tắt phát. Chỉ nhấn mới sau khi nhả mới mở canh lực; một callback bị trễ của lần đã hủy không được ghi vào lần mới. Nhả hợp lệ chỉ bắn đúng một lần.
- Ma trận: trang nguồn thật với `index.html` + `ui.mjs` và HTML ngoại tuyến thật sinh bởi builder; Luyện bắn/1v1, hoạt ảnh thường/giảm chuyển động. Chạy `node --test prototypes/sky-artillery/charge-escape-rearm.test.mjs` với JSDOM có sẵn.
- Studio: Master Router → Input Systems (chủ sở hữu theo lần nhấn), QA & Playtest (kiểm qua điểm vào và đối chứng mutant). Graphify CLI không có trong PATH; đối chiếu hẹp `spaceHeld → startSpace → chargeFrame → cancelCharge → keyup`. Không chạm luật, gameplay, đồ họa, launcher hay hạ tầng.

## Kết quả cục bộ

| Chứng cứ | Kết quả |
| --- | --- |
| Nguồn/HTML × Luyện bắn/1v1 × thường/giảm chuyển động | 8/8 |
| Đối chứng: bỏ kiểm tra chủ callback cũ | 0/8, callback cũ tự đặt khung/lực vào lượt nhấn mới |
| Đối chứng: Esc nhả cờ Space sớm | 0/8, nhấn lặp khi chưa nhả có thể mở lại canh lực |
| Toàn bộ bộ kiểm Node của prototype với HTML ngoại tuyến | 126/126, không bỏ qua ca |

Cả hai đối chứng chỉ sửa bản sao để kiểm sức bắt lỗi của test. Bản nguồn thật đã đúng hành vi; chỉ thêm test và tài liệu. JSDOM giả lập sự kiện, RAF và trạng thái giảm chuyển động; không thay bằng chứng trình duyệt gốc, bàn phím/thiết bị thật hay 4/5 người chơi mới. Mốc B vẫn đóng. Chưa commit, merge hay deploy.
