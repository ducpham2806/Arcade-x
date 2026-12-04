# Pháo Đài Gió · Di chuyển · 03/12/2026

Nhánh `codex/sky-artillery-movement` từ `70aa568`. Studio Game Designer, Input Systems, QA & Playtest; vai trò Designer và QA Lead. Graphify AST prototype: `resolveTurn`/`searchBotAim` trước sửa, `movePlayer` sau sửa, sâu 1/budget 900–1.200. Graph sau sửa 461 nút/1.226 cạnh. Ca test inline được đọc trực tiếp do AST không có symbol.

## Luật thử

- Trong 1v1 chuyền máy, đấu bot và online 1v1–4v4, mỗi người có hai bước trước khi bắn. Mỗi bước 12 đơn vị ngang, giới hạn ±24 quanh vị trí xuất phát. Các số là tuning thử, chưa nghiệm thu cân bằng với người thật.
- Nút trái/phải ≥44 px, hoặc A/D khi sân có tiêu điểm. Một lần nhấn đi một bước; giữ phím không tự đi tiếp. Phím mũi tên vẫn chỉnh góc. Không nhận di chuyển khi canh lực, đạn bay, chờ lượt, bị loại hoặc hết trận.
- Giữ khoảng cách ngang ≥38 với pháo còn sống. Theo mặt sàn/dốc, chặn bước chênh cao >12. Vẫn có thể bắn nếu hết bước hoặc hết đường. Di chuyển không gây mất HP, tiêu hao đạn, đổi gió hay gia hạn đồng hồ.
- Số bước về 0 đã dùng khi đổi lượt, quá giờ hoặc người đang đi bỏ cuộc trong trận đội. Tọa độ được giữ tới cuối trận; đấu lại trả vị trí xuất phát.
- Bến Mây Vỡ: phá sàn tính độ rơi ở vị trí hiện tại của các pháo trên tấm đó. Không dùng lại tọa độ xuất phát để đặt pháo sau khi sập.
- Máy chủ kiểm token/ghế, vòng, lượt và chỉ số bước. Gửi lại cùng bước không đi lần hai. Mất phản hồi thì đọc lại vị trí và số bước từ máy chủ; không tự gửi lại lệnh di chuyển. Nếu yêu cầu chưa đến máy chủ, người chơi bấm lại sau khi kết nối phục hồi.
- Mô phỏng đạn và dự báo dùng tọa độ hiện tại của cả người bắn lẫn mục tiêu. Bot hiện giữ vị trí, dùng tọa độ thật để ngắm. Các bài học cố định và luyện tự do giữ nguyên vị trí để không làm sai gợi ý.
- Chuyển động 180 ms và bụi chân theo tùy chọn VFX. Bật giảm chuyển động hủy chuyển động đang chạy. Bắn không chờ hoạt ảnh kết thúc.

## Kiểm chứng

- 114/114 module: giới hạn bước/phạm vi, từ chối lệnh cũ/sai ghế, địa hình, cản pháo, sàn sập, vị trí đầu đạn, bot, hết giờ/bỏ cuộc và cả 4 cỡ × 3 sân.
- 25/25 Chromium cục bộ/HTML offline, bao gồm nút cảm ứng và phím D, về đúng vị trí khi đấu lại, lớp VFX và bố cục 320×568/390×844/667×375/844×390.
- 3/3 WebKit kiểm di chuyển offline và hai tình huống online: mất phản hồi sau khi đã đi, mất yêu cầu trước khi đến máy chủ. Tải lại giữ số bước/vị trí, người chờ không đi được, hai máy đồng bộ cả vị trí lượt kế tiếp.
- Lượt WebKit đầu có một lỗi access-control khi hủy context dù các assertion gameplay đã qua. Chạy riêng không tái hiện. Cho ca kiểm rời phòng bình thường trước khi đóng để dừng polling; giữ nguyên kiểm lỗi trang, kiểm lại cả ba ca đều qua.
- 27/27 ca online Chromium qua, gồm trận 4v4 đủ tám trình duyệt. Ca mới có mất mạng và tải lại; bộ cũ giữ ca sân/vũ khí, hiệu ứng, 4v4, kết quả/tái đấu, hủy tìm và phục hồi phát bắn.
- HTML đóng gói hai lần giống byte: 274.486 byte, 35 PNG, không tài nguyên ngoài. Năm script `verify-*.cjs` đều qua.
- Ảnh đã xem: `/workspace/sky-artillery-qa/movement-320.png`. Dấu nguồn SHA-256 tại `MOVEMENT-STAMP.md` cùng thư mục. Máy chủ preview cổng 3000 đã cập nhật, kiểm tạo/vào phòng/bắt đầu/đi một bước qua API thật của bản thử. Log máy hiện tại: `/tmp/sky-move-{modules,browser,online,webkit-final}.log`.

## Cách thử và phần còn lại

Mở **1v1** hoặc **Phòng chờ → Đấu với bot**. Khi đến lượt, bấm trái/phải dưới thông báo phát bắn, hoặc chọn sân rồi nhấn A/D. Sau hai bước, bắn để đổi lượt. Online: tạo phòng và mời trình duyệt khác, đi một bước rồi tải lại để kiểm số bước và vị trí giữ nguyên.

Cần cân bằng đường bắn sau khi dời chỗ trên từng sân với người thật, thử Android/iOS và đo 20 trận 4v4 theo lộ trình. Hiện đây là di chuyển trong phạm vi riêng của mỗi ghế, chưa phải đi khắp bản đồ. Còn tích hợp launcher và duyệt hạ tầng phát hành. Chưa merge `main`, deploy production hoặc đổi dịch vụ trả phí.
