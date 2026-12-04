# Pháo Đài Gió · Kiểm bàn phím trước Mốc A · 12h, 03/12/2026

Trên nền `36c47ae`, nút **Bắn** hiển thị thêm phím F, dù F chỉ có tác dụng khi sân có tiêu điểm. Bỏ nhãn F khỏi nút, giữ nguyên hướng dẫn phím ở sân và cách bấm nút trực tiếp. Không đổi CSS, xử lý phím, mô phỏng, 33 PNG hay phiếu chấm 4/5.

## Người điều phối · ngoài lượt chấm

1. Mở một bản HTML mới, ở **Luyện bắn → Luyện tự do**. Dùng Tab tới sân **Xưởng Mái Nổi**. Kiểm tra nhãn gió và tiêu điểm trên trình duyệt thật trước khi tính giờ với người chơi.
2. Từ góc 45°, bấm ↓ một lần để tới 44°, giữ lực 65%. Khi tiêu điểm vẫn ở sân, bấm F và chờ kết quả trúng bia ở gió lặng.
3. Không đặt lại sân. Giữ nguyên tiêu điểm, góc, lực; chờ nhãn gió phải 2 rồi bấm F lần nữa. Kết quả ra ngoài sân phía phải. Nếu lấy tiêu điểm sang nút **Bắn**, dùng Enter hoặc Space theo hành vi nút của trình duyệt, không dùng F.
4. Không đọc đường phím này cho người thử trong lượt chấm: phần quan sát độc lập, câu hỏi trung lập và ngưỡng 4/5 vẫn theo [phiếu Mốc A](PHAO-DAI-GIO-MOC-A-PREFLIGHT-2026-12-03.md).

## Kiểm tự động

```sh
proto=prototypes/sky-artillery
out="$(mktemp -d)/phao-dai-gio.html"
node "$proto/tools/build-pixel-offline.mjs" "$proto" "$out"
# Nếu jsdom không nằm trong đường tìm gói, trỏ SKY_JSDOM tới thư viện thử đã cài.
node "$proto/tools/verify-moc-a-keyboard.cjs" "$out"
node "$proto/tools/verify-moc-a-wind.cjs" "$out"
```

Trên HTML sinh từ nguồn đã sửa, SHA-256 `6bf3db773a9ff52d8d327f9c4f0cd9fdffa9887eeb1aca365d2b77ae6957b934`: Node 24 và JSDOM 26.1.0 kiểm 3/3, so với 2/3 ở HTML cũ do chính nhãn F. Hai phát dùng phím tổng hợp trên DOM thực, ở chế độ thường và giảm chuyển động; bia còn 66 HP sau phát đầu, phát sau không gây thêm sát thương. Lặp phím F không bắn thêm. Bài kiểm bằng thao tác nút hiện có qua 2/2 chế độ. Bản dựng nhúng đúng 33 PNG, không tải ngoài.

Mô phỏng đặt tiêu điểm bằng DOM và phát sự kiện phím; không mô phỏng thứ tự Tab hay cơ chế nhấn nút gốc của trình duyệt. Môi trường này không có tệp thực thi Chromium. Chưa thử trên thiết bị thật, với trình đọc màn hình, hay với người chơi; Mốc B vẫn khóa.
