# Nhật ký công việc

Một nhật ký chính, tối đa 3 mục. [Bản nguyên văn trước khi gom Pháo Đài Gió](archive/WORKLOG-2026-11-29-before-offline-sky-artillery.md).

[Nhật ký nguyên văn trước sửa ngữ cảnh sân](archive/WORKLOG-2026-12-03-before-arena-context.md).

[Bản nguyên văn trước vòng 15h](archive/WORKLOG-2026-12-03-before-moc-a-retry-map.md).

## 03/12/2026 · Pháo Đài Gió · Chơi lại và lớp bản đồ

- Bản thử offline: so kết quả cùng lượt chơi mới sau khi bấm Thử lại và so lớp raster với sân. [QA chơi lại cùng điều kiện](qa/PHAO-DAI-GIO-MOC-A-CHOI-LAI-CUNG-DIEU-KIEN-2026-12-03-15H.md); [QA đăng ký lớp bản đồ](qa/PHAO-DAI-GIO-KHOP-LOP-SAN-2026-12-03-15H.md).
- Giữ gameplay, ảnh đã duyệt, bố cục và khóa Mốc B. Kết quả kiểm tự động không thay thế chơi thử thực tế.

## 03/12/2026 · Pháo Đài Gió · Kiểm phản hồi góc/lực và chuyển động

- Nền `9718d35`. Đối chiếu góc/lực qua thanh trượt, nút tăng và phím sân. Không đổi runtime hoặc tài nguyên.
- OWR theo Studio, Core và Art/VFX tách riêng. [QA ba đường chỉnh ngắm](qa/PHAO-DAI-GIO-MOC-A-PHAN-HOI-GOC-LUC-2026-12-03-14H.md) và [QA đổi chế độ chuyển động](qa/PHAO-DAI-GIO-DOI-GIAM-CHUYEN-DONG-VFX-2026-12-03-14H.md). Chưa thử trình đọc màn hình, thiết bị hay người chơi mới; giữ khóa Mốc B.

## 03/12/2026 · Pháo Đài Gió · Giá trị ngắm và hiệu ứng hủy nạp

- Nền `d495303`. Góc và lực vẫn hiển thị; ba ô số khai báo `aria-live=off` khi giữ nút. Kênh canh lực/kết quả giữ nguyên.
- OWR theo Studio, Core và Art/VFX tách riêng. [QA giá trị ngắm](qa/PHAO-DAI-GIO-NHAN-LUC-KHONG-LAP-2026-12-03-13H.md) và [QA hủy nạp](qa/PHAO-DAI-GIO-HUY-CANH-LUC-ART-2026-12-03-13H.md). Chưa thử trình đọc màn hình, thiết bị hay người chơi mới; giữ khóa Mốc B.
