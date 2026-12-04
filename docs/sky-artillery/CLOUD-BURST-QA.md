# Pháo Đài Gió · Bình Xung Mây · 02/12/2026

Nhánh `codex/sky-artillery-cloud-burst` tiếp từ `854db5f`. Từ bản có Ống Mũi Diều, chọn **Vũ khí → Bình Xung Mây** cạnh **Bắn** trong 1v1 chuyền máy, đấu bot hoặc online. Mỗi đội có hai phát mỗi trận. Bắn được máy chủ hoặc luật sân chấp nhận thì trừ một phát, kể cả trượt. Hết giờ khi chưa bắn giữ số đạn. Đấu lại cấp đủ hai phát. Luyện bắn và khóa hiệu ứng dùng Pháo Hạt Gió. [Bộ chọn vũ khí](KITE-DART-QA.md).

## Luật bản thử

| Thông số | Giá trị thử | Mục đích |
| --- | --- | --- |
| Vận tốc đầu nòng | 91% vận tốc Pháo Hạt Gió ở cùng lực | Đòi hỏi căn lực lại khi đổi vũ khí |
| Sát thương trực tiếp | 24 HP | Đổi bớt sát thương để có vùng nổ |
| Bán kính nổ | 72 đơn vị sân | Thưởng cú bắn sát đối thủ |
| Sát thương vùng | Tối đa 24 HP, giảm theo khoảng cách tới tâm mục tiêu và làm tròn lên | Cú nổ sát mục tiêu có ích hơn cú nổ rìa |

Trúng trực tiếp xử lý một lần. Chạm sàn trong bán kính mới tính nổ lan. Đạn ra khỏi sân không nổ vùng. Hiệu ứng Giáp Tre có thể hấp thụ toàn bộ cú nổ yếu. Dấu Rỉ Đồng đã có trên mục tiêu có thể cộng sát thương vùng. Tụ Lực và các hiệu ứng gắn lên mục tiêu cần trúng trực tiếp. Bot Tiêu chuẩn chỉ cân nhắc dùng đạn mây sau khi người chơi dùng trước và khi đạn thường dự kiến trượt. Máy chủ giữ kết quả va chạm và số đạn của từng đội.

Gợi ý trên Xưởng Mái Nổi khi gió lặng, ở góc 45°, lực 68% cho 7 HP nổ lan và lực 72% cho 24 HP trực tiếp. Trên Hẻm Cánh Diều, cùng góc, lực 77% cho 13 HP nổ lan. Đạn, vệt bay và vòng nổ màu tím hiển thị theo điểm chạm. Giảm chuyển động hiển thị vòng nổ tĩnh trong 160 ms. Các số còn chờ cân bằng với người chơi thật.

## Kiểm thử

Studio Game Designer, Game Feel và QA & Playtest, vai trò thiết kế cơ chế và QA Lead. Graphify AST trong prototype, kiểm `resolveTurn`, `runImpact` và `canUseWeapon` ở độ sâu 1. Ảnh `cloud-burst-mobile.png` chụp ở 320×568 từ HTML offline để kiểm vùng nổ, HP và bộ đếm. Còn kiểm trên thiết bị thật.

- **74/74 ca module**, năm script kiểm HTML và hai bản offline khớp byte với 34 PNG.
- **18/18 ca Chromium** cho sân và HTML offline. **3/3 ca WebKit chọn lọc** cho điều khiển 320×568, chuyển động mặc định và đạn mây. Ca đạn mây kiểm trúng lan, trượt, từng đội dùng hết đạn, đấu lại và vòng nổ tĩnh.
- **5/5 ca online trên mỗi Chromium và WebKit**, gồm hai máy thấy cùng HP và số đạn của mình sau khi tải lại. Kiểm trực tiếp máy chủ thử nghiệm cho 7 HP nổ lan và còn một phát.
- Lượt WebKit đầu ghi nhận lỗi yêu cầu khi tải lại trang online. Trang nay dừng đồng bộ khi rời trang và tiếp tục nếu quay lại từ bộ nhớ đệm. Ca tải lại ở Hẻm Cánh Diều và ca kiểm đạn còn lại đều qua khi kiểm lại.
