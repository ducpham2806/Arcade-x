# Pháo Đài Gió · Ống Mũi Diều · 02/12/2026

Nhánh `codex/sky-artillery-kite-dart` từ `6714df7`. Trong 1v1 chuyền máy, đấu bot hoặc online, mở **Vũ khí** cạnh **Bắn** rồi chọn Ống Mũi Diều. Mỗi đội có hai phát mũi diều và hai phát Bình Xung Mây. Phát bắn hợp lệ tiêu đạn của loại đã chọn. Lượt mới bắt đầu với Pháo Hạt Gió. Chuyển loại trước khi bắn hoặc hết giờ giữ số đạn. Bật mũi diều khi đang ngắm trên 60° sẽ đưa góc xuống 60°. Luật sân và máy chủ cùng từ chối phát mũi diều vượt góc đó.

## Bộ số thử

| Thông số | Giá trị thử | Vai trò |
| --- | --- | --- |
| Sát thương trực tiếp | 39 HP | Tăng năm điểm so với đạn thường |
| Vận tốc đầu nòng | 114% đạn thường ở cùng lực | Quỹ đạo xa hơn ở cùng thông số |
| Bán kính vùng trúng | 12 đơn vị sân, đạn thường 19 | Cần căn chính xác hơn |
| Góc tối đa | 60°, đạn thường 85° | Hạn chế đường bắn vồng |
| Thời gian minh họa phát bắn | 540 ms, đạn thường 720 ms | Đọc được vệt đạn nhanh hơn |

Mũi diều hiện mũi đạn xanh và vệt sáng cùng màu. Khi chạm sàn, nó dùng phản hồi trượt hiện có. Các hiệu ứng chiến thuật vẫn tính theo luật phát trúng trực tiếp. Bot Tiêu chuẩn cân nhắc dùng loại đã thấy người chơi sử dụng khi có đường bắn hợp lệ. Máy chủ giữ riêng số đạn từng đội và phục hồi cùng HP khi tải lại.

Ở góc 45° khi gió lặng, Xưởng Mái Nổi trúng ở 55–56% lực, Hẻm Cánh Diều ở 61–62%. Quét toàn bộ góc/lực hợp lệ trong các chu kỳ gió cho ít nhất 119 cách trúng cho mỗi phía ở Xưởng Mái Nổi và ít nhất 124 ở Hẻm Cánh Diều. Tỷ lệ sử dụng và cân bằng qua chơi thật còn chờ.

## Kiểm thử

Studio Game Designer, Game Feel và QA & Playtest, vai trò thiết kế cơ chế và QA Lead. Graphify AST trong prototype theo `weaponAngleLimit` và `renderWeapon` ở độ sâu 1. Ảnh `kite-dart-picker-320.png` và `kite-dart-impact-320.png` kiểm bộ chọn và kết quả phát bắn từ HTML offline ở 320×568. Các file chứng minh gồm `engine.mjs`, `ui.mjs`, `index.html` và `style.css`.

- **78/78 ca module**, năm script kiểm HTML và hai bản HTML khớp byte, 34 PNG.
- **19/19 ca Chromium** cho sân và HTML offline. **3/3 ca WebKit chọn lọc**, gồm hai vũ khí phụ và khung 320×568. Kiểm chọn bằng cảm ứng, giới hạn góc, sát thương, tốc độ minh họa và số đạn còn lại.
- **6/6 ca online Chromium** và **2/2 ca online chọn lọc WebKit**, gồm HP và số đạn của cả hai vũ khí phụ sau tải lại. Còn nghiệm thu trên máy thật.
