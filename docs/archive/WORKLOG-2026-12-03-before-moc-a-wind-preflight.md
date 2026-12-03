# Nhật ký công việc

Một nhật ký chính, tối đa 3 mục. [Bản nguyên văn trước khi gom Pháo Đài Gió](archive/WORKLOG-2026-11-29-before-offline-sky-artillery.md).

[Nhật ký nguyên văn trước sửa ngữ cảnh sân](archive/WORKLOG-2026-12-03-before-arena-context.md).

[Bản nguyên văn trước sửa chú thích đường đã bay](archive/WORKLOG-2026-12-03-before-history-visibility.md).

[Bản nguyên văn trước sửa tiêu điểm khi dùng lại góc/lực](archive/WORKLOG-2026-12-03-before-recall-focus.md).

## 03/12/2026 · Pháo Đài Gió · `SKY-A-RECALL-FOCUS`

- Nền `codex/owr-20261203-0700@76e559f`. Trong Luyện bắn, dùng phím kích hoạt “Dùng lại góc/lực” nay trả tiêu điểm về sân để dùng F hay phím mũi tên. Không tự bắn; chuột không đổi tiêu điểm. Giữ gió hiện tại, HP và lượt; nút vẫn bị khóa khi đạn đang bay.
- Sửa `ui.mjs` và `recall-aim-state.test.mjs`. Router + QA Playtest Studio `4bb7c55`, OWR; Graphify CLI không có, truy vết hẹp nút, sân và phím. HTML JSDOM 7/8 → 8/8; hồi quy 117/117, build lặp đúng byte. Giữ nguyên engine, CSS và 33 PNG. Chưa nghiệm thu trên thiết bị/người chơi thật hay Mốc B.

## 03/12/2026 · Pháo Đài Gió · Chú thích đường đã bay

- Nền nhánh `codex/owr-20261203-0700` ở `f489f2f`, Mốc A. Trong Luyện bắn, chú thích nói đúng khi đường đã bay đang tắt, đang hiện hoặc tạm ẩn lúc phát mới bay; vẫn giữ lựa chọn và gió của phát đã xong cho tới khi có kết quả mới.
- HTML offline/JSDOM 1/4 → 4/4; bộ hồi quy 114/114. Không đổi lượt, HP, lực, dự báo, mô phỏng, giao diện 1v1 hay 33 PNG. [Lệnh kiểm](../prototypes/sky-artillery/README.md). Chưa kiểm trình duyệt/trình đọc màn hình thật hoặc người mới.

## 03/12/2026 · Pháo Đài Gió · Ngữ cảnh sân khi dùng phím

- Nền `878cc541`, Mốc A. Tiêu điểm chuyển về sân khi đổi chế độ; mô tả nay có đúng lượt và gió ngang từ nhãn đang hiển thị. Đường ngắm đầy đủ chỉ dành cho luyện bắn.
- HTML độc lập JSDOM 3/3, module 45/45. Không đổi mô phỏng, điều khiển hay 33 PNG. Chưa thử trình đọc màn hình, trình duyệt/điện thoại thật hoặc Mốc B. [Cách kiểm](../prototypes/sky-artillery/README.md).
