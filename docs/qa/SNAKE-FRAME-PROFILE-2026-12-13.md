# Snake Legend · Mẫu đo bộ vẽ ngày 13/12/2026

Nhánh `codex/snake-frame-profile` từ `42a28d9`. Trang [đo cục bộ](../../tests/snake/frame-profile.html) dùng [ba cảnh dựng sẵn](../../tests/snake/frame-profile.ts) với Renderer của game. Không ghi tiến trình, không gọi backend và không thêm mục vào launcher.

## Chạy lại

1. Chạy `npm run dev` và mở đường dẫn `/tests/snake/frame-profile.html` trên máy chủ Vite của dự án.
2. Chọn hướng máy trước khi bấm **Bắt đầu**. Giữ trang ở tiền cảnh trong khoảng 15 giây. Nếu trang bị ẩn hoặc đổi kích thước, mẫu bị hủy. Bấm lại để bắt đầu lượt mới.
3. Lưu kết quả hiện cuối trang cùng tên máy, hệ điều hành, trình duyệt, tần số màn hình và chế độ tiết kiệm pin. Lặp lại ở hướng còn lại. Không quay phim hoặc chụp ảnh trong lúc đo.
4. Đo thêm trong trận thật theo [nghiệm thu R01](../snake/R01-ACCEPTANCE.md). Trang thử không chạy vòng mô phỏng, thao tác người chơi, HUD hoặc âm thanh.

## Kết quả cục bộ

Windows, Headless Chrome 158, DPR 2, chuyển động đầy đủ. Vải vẽ dọc 780×1013 pixel và ngang 1688×468 pixel. Mỗi cảnh giải mã ảnh, làm nóng 1 giây rồi lấy 4 giây mẫu. Màn 1-1 và Dash dùng zoom 0,8. Boss 1-10 luân phiên báo đòn và tấn công, zoom 0,5 để thấy cả boss trên màn ngang.

| Khung nhìn | Cảnh | Số khoảng | Lần gọi/giây | Trung vị (ms) | P95 khoảng (ms) | P95 gọi draw (ms) | Khoảng trên 50 ms |
|---|---|---:|---:|---:|---:|---:|---:|
| 390×844 | Thường | 240 | 60 | 16,7 | 16,8 | 0,7 | 0 |
| 390×844 | Boss | 240 | 60 | 16,7 | 16,8 | 1,0 | 0 |
| 390×844 | Dash | 240 | 60 | 16,7 | 16,8 | 0,9 | 0 |
| 844×390 | Thường | 240 | 60 | 16,7 | 16,8 | 0,7 | 0 |
| 844×390 | Boss | 240 | 60 | 16,7 | 16,8 | 0,9 | 0 |
| 844×390 | Dash | 240 | 60 | 16,7 | 16,8 | 0,6 | 0 |

Khoảng đo lấy từ hai mốc liên tiếp của requestAnimationFrame. P95 gọi draw tính bằng performance.now() quanh lời gọi đồng bộ, không bao gồm thời gian GPU hoàn tất. Mỗi cấu hình mới có một lượt đo. Không suy ra FPS trên Android hay iPhone.

Đã kiểm việc đổi hướng hủy lượt đo và bấm lại chạy được. Lượt chụp ảnh kiểm bố cục ban đầu có một khoảng trên 50 ms ở mỗi cảnh boss. Đã căn lại boss và đo riêng không chụp ảnh cho bảng trên.
