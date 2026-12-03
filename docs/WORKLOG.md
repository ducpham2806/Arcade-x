# Nhật ký công việc

Một nhật ký chính, tối đa 3 mục. [Bản nguyên văn trước khi gom Pháo Đài Gió](archive/WORKLOG-2026-11-29-before-offline-sky-artillery.md).

[Nhật ký nguyên văn trước sửa ngữ cảnh sân](archive/WORKLOG-2026-12-03-before-arena-context.md).

[Bản nguyên văn trước vòng 14h](archive/WORKLOG-2026-12-03-before-moc-a-feedback-routes.md).

## 03/12/2026 · Pháo Đài Gió · Kiểm phản hồi góc/lực và chuyển động

- Nền `9718d35`. Đối chiếu góc/lực qua thanh trượt, nút tăng và phím sân. Không đổi runtime hoặc tài nguyên.
- OWR theo Studio, Core và Art/VFX tách riêng. [QA ba đường chỉnh ngắm](qa/PHAO-DAI-GIO-MOC-A-PHAN-HOI-GOC-LUC-2026-12-03-14H.md) và [QA đổi chế độ chuyển động](qa/PHAO-DAI-GIO-DOI-GIAM-CHUYEN-DONG-VFX-2026-12-03-14H.md). Chưa thử trình đọc màn hình, thiết bị hay người chơi mới; giữ khóa Mốc B.

## 03/12/2026 · Pháo Đài Gió · Giá trị ngắm và hiệu ứng hủy nạp

- Nền `d495303`. Góc và lực vẫn hiển thị; ba ô số khai báo `aria-live=off` khi giữ nút. Kênh canh lực/kết quả giữ nguyên.
- OWR theo Studio, Core và Art/VFX tách riêng. [QA giá trị ngắm](qa/PHAO-DAI-GIO-NHAN-LUC-KHONG-LAP-2026-12-03-13H.md) và [QA hủy nạp](qa/PHAO-DAI-GIO-HUY-CANH-LUC-ART-2026-12-03-13H.md). Chưa thử trình đọc màn hình, thiết bị hay người chơi mới; giữ khóa Mốc B.

## 03/12/2026 · Pháo Đài Gió · Nhãn phím trong Mốc A

- Nền `36c47ae`: nút Bắn không còn gắn phím F dễ hiểu nhầm. Phím F vẫn chỉ hoạt động khi sân có tiêu điểm; điều khiển, luật chơi và 33 PNG không đổi.
- OWR: Studio Router + QA, Core và Art/VFX kiểm riêng. [Bài kiểm, hướng dẫn và giới hạn](qa/PHAO-DAI-GIO-MOC-A-PREFLIGHT-2026-12-03.md). Chưa chấm 4/5 người mới hay nghiệm thu thiết bị thật; chưa mở Mốc B.
- [Bàn phím](qa/PHAO-DAI-GIO-MOC-A-BAN-PHIM-2026-12-03-12H.md) 3/3, hồi quy 118/118; [đổi chế độ/VFX](qa/PHAO-DAI-GIO-DOI-CHE-DO-VFX-2026-12-03-12H.md) 11/11. Không chạy CLI tạo art; truy vết hẹp thay Graphify vì không đổi quan hệ JS.
