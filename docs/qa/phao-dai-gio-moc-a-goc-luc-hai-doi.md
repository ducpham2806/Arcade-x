# Pháo Đài Gió · Mốc A · Góc và lực riêng của hai đội

- 02h ICT 04/12/2026; đầu vào tích hợp `da7bbb5c2ccd0b7db727124ebe2135f50b4854bf`, tree `0ba75fbb21e0734d59c679d82975bd146dddaaf6`. Chỉ 1v1 chuyền máy, sân Xưởng Mái Nổi.
- Dùng thanh trượt và nút bước để đặt hai cặp góc/lực khác nhau; mỗi điều khiển giữ focus. Đối chiếu giá trị thanh trượt, số hiển thị, số trên thanh canh và `aria-valuetext`. Khi đạn còn bay thì không chỉnh được, bàn giao lượt mới khôi phục đúng cặp của đội nhận lượt, không đọc cặp của đội kia. Đối chiếu vòng Lá → Mây → Lá → Mây, sau đó Thử lại đưa **cả hai** về mặc định, không đổi gió đầu trận.
- Hai điểm vào thật (HTML nguồn + module, HTML đóng gói), chế độ thường và giảm chuyển động. Đối chứng: xóa nhầm cặp của đội nhận lượt hoặc đọc nhầm góc đội đối diện trong metadata thanh trượt. Dùng Game Studio Master Router / UI-UX / QA & Playtest; Graphify CLI không có, truy vết hẹp `adjust → aims → activeAim/render → shot/restart`.

## Kết quả cục bộ

- Nền thật **4/4**. Hai đối chứng độc lập **0/4** mỗi bản: xóa cặp của đội nhận lượt sai ở giá trị thanh trượt, đọc góc đội kia sai ở `aria-valuetext`. Kiểm đủ prototype với HTML offline: **146/146**, không bỏ ca. Chạy riêng `node --test prototypes/sky-artillery/local-team-aim.test.mjs` với JSDOM.
- Chỉ thêm QA và tài liệu; runtime, engine và 33 PNG giữ nguyên. Sự kiện, focus, RAF và metadata DOM được kiểm bằng JSDOM; không xác nhận bàn phím/trình duyệt/đọc màn hình hay thiết bị thật. Chưa nghiệm thu người mới, mở Mốc B, commit, merge hoặc deploy.
