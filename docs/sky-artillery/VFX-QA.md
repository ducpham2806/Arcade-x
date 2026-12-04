# Pháo Đài Gió · Animation và VFX · 02/12/2026

Nhánh `codex/sky-artillery-vfx` tiếp từ `f1eee92`. Áp dụng cho luyện bắn, 1v1 chuyền máy, đấu bot và bản thử online.

- **Sân và nhân vật.** Luồng khí đi lên trong cột khí. Vệt gió ngang chạy theo hướng hiện tại. Nhân vật nhún khi chờ, đổi tư thế khi ngắm, giật khi bắn và lóe khi trúng. Đổi ngoại hình Lá có tia sáng riêng.
- **Từ nạp lực đến điểm chạm.** Vòng sáng lớn dần theo lực. Cú bắn có tia đầu nòng và đuôi đạn. Trúng đích có rung nhẹ, lóe và số sát thương. Chạm sàn có bụi, còn đạn ra biên tạo tia ở mép sân.
- **Trạng thái trận.** Thanh HP giữ lại đoạn máu vừa mất trong chốc lát. Nhãn gió, lượt và phản hồi cập nhật theo sự kiện. Cảnh vào trận, kết quả thắng/thua, sẵn sàng, ghép nhanh, đếm ngược và đồng hồ online báo sắp hết lượt đều có tín hiệu riêng.

Lớp CSS và DOM dùng tọa độ từ mô phỏng. Gói HTML giữ 33 PNG hiện có. Hiệu ứng bật mặc định, kể cả khi hệ điều hành yêu cầu giảm chuyển động. Tùy chọn **Giảm chuyển động** của game giữ phản hồi tĩnh, trong đó ảnh va chạm giữ 160 ms.

## Kiểm thử

Game Studio Game Feel, PixelFX và QA & Playtest, vai trò QA Lead. Dùng bảng khung hiệu ứng từ PixelFX tại `5294518` để tham khảo nhịp tia và gió. Graphify trích AST trong prototype, truy từ `runImpact`, `paintBurst` và `syncResultFx` ở độ sâu 2. CSS được kiểm trực tiếp bằng trình duyệt.

- **52/52 ca module**, năm script kiểm HTML và hai lần tạo gói khớp byte. HTML nhúng đủ 33 PNG và chơi hết ván đấu bot lẫn 1v1 chuyền máy khi tắt mạng.
- **14/14 ca Chromium cho sân và HTML offline.** Xác nhận hoạt ảnh gió, nạp/hủy nạp, tia đầu nòng, đuôi đạn, 34 sát thương, thanh máu, trượt sàn, ra biên và tùy chọn giảm chuyển động. Kiểm bàn phím và cảm ứng ở 320×568, 390×844, 667×375 và 844×390. Ảnh QA chụp lúc nạp, đạn bay, trúng và lúc hiện kết quả.
- **5/5 ca WebKit cho sân và HTML offline.** Qua khung 320×568, phòng chờ, mặc định và tùy chọn giảm chuyển động, hiệu ứng phát bắn và trọn ván đấu bot khi tắt mạng.
- **2/2 ca online trên mỗi Chromium và WebKit.** Qua phòng riêng, kết quả theo góc nhìn hai bên, kết nối lại, đấu lại và ghép nhanh.

Thiết bị MacBook và điện thoại thật còn chờ kiểm. Phép thử trình duyệt chạy trên Linux, với chế độ mô phỏng cảm ứng cho khung di động.
