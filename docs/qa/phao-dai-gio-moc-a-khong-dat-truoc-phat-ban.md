# Pháo Đài Gió · Mốc A · Không đặt trước phát khi đạn đang bay

- 03h ICT 04/12/2026; đầu vào tích hợp `82a9fa110fc2b9e7270d61d58ef35d6f79441899`, tree `7a02fdeb28a32d5a81670999864c5f4bc7fb243e`. Xưởng Mái Nổi ngoại tuyến.
- Khi đang chạy hoạt ảnh của phát trước, giữ Space hoặc bắt đầu kéo thanh lực không mở canh lực. Sau khi phát trước chốt, lặp/phát nhả từ thao tác đã bắt đầu quá sớm không đổi lượt tiếp, gió, HP hay tóm tắt; một lần nhấn hoặc kéo mới mới bắn được và chỉ tốn đúng một lượt.
- Ma trận: nguồn thật (HTML + module) / HTML đóng gói, Luyện bắn / 1v1, Space / pointer cảm ứng mô phỏng. Chỉ hoạt ảnh thường có cửa sổ đang bay; không coi giảm chuyển động là ca tương đương. Đối chứng: bỏ `busy` khi mở lượt giữ Space hoặc khi nhận pointerdown.
- Studio Game Studio Agents Master Router 4bb7c55, Input Systems (không giữ hành động ở ngưỡng bàn giao), QA & Playtest. CLI Graphify chưa có, đối chiếu hẹp `shot/complete → busy → startSpace/pointerdown → keyup/pointerup`.

## Kết quả cục bộ

- Nền thật **8/8**. Bỏ chặn Space đang bay: **4/8**, chỉ các ca Space hỏng. Bỏ chặn pointerdown đang bay: **4/8**, chỉ các ca pointer hỏng. Mỗi lỗi bị bắt ở bước bắt đầu canh lực/capture sai, trước bàn giao.
- Bộ kiểm prototype đầy đủ với HTML offline cho các ca cần: **154/154**, không bỏ qua. Chạy riêng `node --test prototypes/sky-artillery/flight-input-fence.test.mjs` với JSDOM.
- Chỉ thêm test và tài liệu, giữ runtime, engine và 33 PNG. Kiểm qua sự kiện DOM, capture và RAF mô phỏng; chưa thử bàn phím/cảm ứng thật hay người mới. Không mở Mốc B, không commit, merge hoặc deploy trong lane này.
