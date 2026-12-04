# Pháo Đài Gió · Hiệu ứng chiến thuật · 02/12/2026

Nhánh `codex/sky-artillery-status-effects` tiếp từ `b4babe6`. Đọc GunBound Classic để tham khảo hai quyết định của người chơi trước khi bắn, chọn vật phẩm và nhìn sân để dự đoán tác động lên phát bắn. [Danh mục chiến đấu của GunBound Classic](https://www.gunboundclassic.net/pages/about.php?lang=en&sec=mobile)

Trong 1v1 chuyền máy, 1v1 online và đấu bot, mở **Hiệu ứng** cạnh **Bắn**. Chọn tối đa một loại cho phát tiếp theo. Mỗi đội có một lượt dùng cho mỗi loại. Phát hợp lệ tiêu lượt dùng ngay cả khi trượt. Chọn **Dùng đạn thường** hoặc chọn một loại khác trước khi bắn để đổi ý. Hết giờ thì bỏ lựa chọn chưa bắn. Đấu lại cấp lượt dùng mới. Luyện bắn giữ các bài góc, lực, cột khí và gió ngang.

## Bộ số dùng thử

| Hiệu ứng | Luật | Dấu hiệu trên sân |
| --- | --- | --- |
| Giáp Tre | Giảm 18 sát thương của lượt đáp trả kế tiếp, hết hạn nếu đối thủ trượt hoặc hết giờ | Khiên hình thoi xanh và phù hiệu trên thanh HP |
| Nhựa Lá | Hồi tối đa 18 HP ngay khi thực hiện phát bắn, giới hạn bởi HP tối đa | Vòng hồi xanh, dấu cộng và lượng HP hồi |
| Tụ Lực | Thêm 12 sát thương cho phát hiện tại nếu trúng | Sao vàng và đạn ánh vàng |
| Rỉ Đồng | Nếu trúng, đánh dấu mục tiêu cho phát tiếp theo của đội vừa bắn, thêm 10 sát thương nếu phát đó trúng | Viền đồng đứt nét và phù hiệu trên mục tiêu |
| Tàn Hồng | Nếu trúng, mục tiêu mất tối đa 6 HP vào cuối mỗi lượt của họ trong 2 lượt, kể cả lượt bỏ do hết giờ. Dừng ở 1 HP | Tia tàn lửa đỏ, số HP mất và số lượt còn lại |
| Nặng Nòng | Nếu trúng, giảm 8 điểm lực thực tế của phát tiếp theo của mục tiêu, sàn 1%. Dự báo đường đạn dùng đúng lực thực tế. Hết hạn khi mục tiêu hết lượt | Vệt xanh rơi xuống, phù hiệu và số lực trước/sau |

Mốc để cân bằng là 34 sát thương một phát tiêu chuẩn và 100 HP. Giáp hoặc hồi đúng lúc có thể đẩy mốc hạ gục từ ba lên bốn phát trúng. Tụ Lực cho lợi ích ngay nếu trúng. Rỉ Đồng buộc thực hiện thêm một phát chính xác để nhận thưởng. Tàn Hồng dàn lợi ích qua hai lượt, còn phạt lực có thể bù bằng thanh ngắm. Các con số là bản thử để đo độ dài trận và tỷ lệ chọn từng hiệu ứng với người chơi thật.

Máy chủ tính sát thương, lượng hồi, hạn dùng và đồng hồ. Hai máy nhận cùng trạng thái và số lượt còn lại. Bot bắt đầu dùng hiệu ứng sau khi người chơi dùng lần đầu, ưu tiên hồi hoặc phòng thủ khi ít máu, mức Tiêu chuẩn có thể thêm hiệu ứng tấn công. **Giảm chuyển động** vẫn giữ phù hiệu, lực thực tế và tường thuật của trận.

## Kiểm thử

Studio Game Designer, Game Feel và QA & Playtest, vai trò Game Designer và QA Lead. Graphify AST trong prototype, tra `resolveTurn` và `effectivePower` sâu 1. Các ca luật kiểm tương tác Giáp Tre/Rỉ Đồng/Tụ Lực, trần hồi, sàn HP của Tàn Hồng, lực thực tế, bot, hết giờ và dùng lại. Các ca trình duyệt kiểm mở bộ chọn bằng cảm ứng, bỏ lựa chọn, vệt đạn, hiển thị lực bị giảm, lượt dùng sau đấu lại và đồng bộ qua kết nối lại.

- **58/58 ca module**, năm script kiểm HTML và hai lần đóng gói khớp byte. HTML một tệp chứa 33 PNG.
- **15/15 ca Chromium** cho sân, phòng và HTML offline. **3/3 ca WebKit chọn lọc** cho khung 320×568, chuyển động mặc định và hiệu ứng trong HTML offline. Khi bị Nặng Nòng, thanh lực cho thấy 65% → 57% và nút Bắn còn nằm trọn trong khung 320×568.
- **3/3 ca online trên mỗi Chromium và WebKit**, gồm Tàn Hồng duy trì trạng thái qua tải lại, trừ 6 HP đúng lượt và hết quyền dùng lại.
