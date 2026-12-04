# Pháo Đài Gió · Ghép nhanh 2v2 · 03/12/2026

Nhánh `codex/sky-artillery-quick-2v2` từ `6c28186`. Ghép nhanh chơi trên Xưởng Mái Nổi. Bộ luật 2v2 dùng chung với phòng riêng. [Kịch bản đấu 2v2](PRIVATE-2V2-QA.md).

## Cách thử

1. Mở bốn phiên trình duyệt độc lập. Trong **Online**, chọn vũ khí phụ và đặt **Cỡ ghép nhanh** là **2v2**. Ba phiên bấm **Ghép nhanh**. Trạng thái hiện 3/4. Phiên chọn riêng 1v1 vẫn đợi một người chấp nhận 1v1.
2. Cho phiên cuối chọn **1v1 hoặc 2v2** rồi ghép. Khi đếm ngược, bấm **Hủy tìm trận** ở phiên này. Ba phiên kia về hàng chờ với đúng cỡ và vũ khí đã chọn.
3. Cho phiên cuối ghép lại. Đủ bốn người, trận tự bắt đầu. Ở gió lặng, Lá 1 bắn Pháo Hạt Gió **35° / 66%** để cả bốn phiên cùng thấy Mây 1 còn 66 HP và nhận lượt kế.

## Quy tắc hàng chờ

- Mỗi phiên giữ một vị trí trong hàng chờ chung. Máy chủ lấy nhóm đủ người có người chờ lâu nhất. Nếu cùng một người đầu hàng mở được cả hai cỡ, chọn nhóm 2v2. Cả nhóm phải chấp nhận cỡ trận được ghép.
- Khi một người hủy trong đếm ngược, máy chủ giữ ưu tiên chờ, lựa chọn và vũ khí của những người còn lại. Người mất kết nối được bỏ qua khi ghép và có 30 giây giữ phiên. Khi tải lại trong thời gian đó, giao diện mở lại đúng hàng chờ hoặc trận đã ghép.
- Ghép nhanh khóa vị trí và vũ khí khi đếm ngược. Yêu cầu hủy đến sau lúc vào trận bị từ chối, giữ người chơi trong trận. Sau kết quả, nhóm còn đủ người có thể đấu lại; phòng thiếu người cho người chơi chọn **Tìm trận mới**.

## Kiểm thử

Studio Backend Architect, Game UI/UX và QA & Playtest. Graphify AST trong prototype theo `findQuickGroup`, `matchQueue` và `requeueRoom` ở độ sâu 1.

- **93/93 ca module**. Kiểm cỡ không hợp lệ, một phiên chỉ vào một ghế, hủy đếm ngược, mất kết nối, hết hạn chờ, hủy muộn và tìm trận mới sau phòng thiếu người.
- **21/21 ca Chromium** cục bộ và **11/11 ca Chromium** online. **2/2 ca WebKit** chọn lọc cục bộ và **3/3 ca WebKit** online. Bốn phiên kiểm chọn cỡ, 3/4, tải lại, hủy khi đếm ngược, ghép lại và nhận cùng HP sau phát đầu.
- Ảnh `quick-2v2-setup-320.png` và `quick-2v2-waiting-320.png` kiểm hai bộ chọn và nút hủy ở 320×568. Preview cũng qua kịch bản tách 1v1, trả ba người về hàng chờ và đồng bộ phát bắn 2v2.
- Bản HTML offline qua năm script kiểm và hai lần build khớp byte, nhúng 35 PNG. Kiểm lại ván 1v1 và bot offline cùng VFX bật mặc định.

Bản kế tiếp có [giới hạn số vòng và kết quả theo HP](ROUND-LIMIT-QA.md). Còn 3v3/4v4 và đo thời gian ghép với người chơi thật. [Mốc C](PLAN-v0.2.md).
