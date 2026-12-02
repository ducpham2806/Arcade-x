# Pháo Đài Gió · Bản thử online 1v1 · 02/12/2026

Nhánh `codex/sky-artillery-online-1v1`, từ `39b8966`. Chạy máy chủ Node theo [README](../../prototypes/sky-artillery/README.md). Đấu trên Xưởng Mái Nổi, dùng cùng mô phỏng với bản chuyền máy.

## Luồng chơi

- Phòng riêng có mã và link, hai ghế và chủ phòng. Đổi đội xóa xác nhận. Chủ phòng mở đếm ngược ba giây sau khi cả hai sẵn sàng và còn kết nối. Rời phòng hoặc bỏ sẵn sàng hủy lần bắt đầu đó. Chủ phòng rời chuyển quyền cho người còn lại.
- Ghép nhanh lấy hai người còn kết nối trong hàng chờ. Người chơi có thể hủy. Khi một người rời trước ván đầu, người còn lại trở về hàng chờ.
- Máy chủ mở 18 giây ngắm mỗi lượt, cho 750 ms hiển thị phát bắn trước lượt kế và tự đổi lượt khi hết giờ. Gió, máu và thắng thua dùng mô phỏng chung. Khi đấu lại, hai người xác nhận lại và đội mở màn đổi bên.
- Mất kết nối giữ ghế 30 giây. Tải lại trang trong cùng phiên trình duyệt lấy lại đúng trạng thái hiện tại. Hết thời gian kết nối lại hoặc rời giữa trận tính thua cuộc.

## Hợp đồng phiên thử

`POST /api/sky` nhận JSON. Các lệnh `create`, `join` và `queue` trả token ngẫu nhiên và trạng thái riêng của người gọi. Các lệnh còn lại gửi token qua Bearer. Bản chụp phòng chỉ có dữ liệu ghế, trạng thái và trận. Mã phòng dùng để mời vào ghế trống. Token nhận diện ghế của từng người.

Lệnh bắn chứa số ván và số lượt. Máy chủ kiểm đúng ghế, thời gian và khoảng góc/lực trước khi chạy mô phỏng. Mỗi phát hợp lệ đổi số lượt ngay, nên gửi lại phát cũ không làm tăng sát thương. Client đọc trạng thái mỗi 450 ms. Nếu giao diện mất mạng, tạm khóa thao tác bắn và tiếp tục đọc khi kết nối trở lại.

Phòng và token nằm trong RAM của một tiến trình. Khởi động lại máy chủ kết thúc các phòng đang mở. Link mời cần hai người có quyền truy cập cùng URL của máy chủ. Preview Cloud dùng quyền truy cập của môi trường.

## Kiểm chứng

Backend Architect và QA & Playtest, vai trò Backend Architect và QA Lead. Graphify AST ở prototype, seed `shot` và `createOnlineService`, độ sâu 1.

- 50/50 ca module gồm bốn ca máy chủ với đồng hồ kiểm thử. Bao phủ sai chủ phòng, phòng đầy, đổi đội, hết lượt, đúng phiên khi kết nối lại, sai lượt, phát trùng, bỏ cuộc và hủy ghép.
- 2/2 ca online trên Chromium và 2/2 trên WebKit. Hai phiên độc lập tạo phòng, mời, chơi hết ván, ngắt mạng, tải lại, đối chiếu HP/lượt, đấu lại và ghép nhanh.
- 11/11 ca Chromium cho sân, bàn phím, cảm ứng, phòng chuyền máy, Đọc gió ngang và HTML chạy khi tắt mạng.

Nghiệm thu còn chờ hai thiết bị thật và kiểm mạng chậm. Mốc A vẫn cần lượt thử người mới. Nội dung nhiều map, bot, trang trí và 2v2–4v4 ở [lộ trình](PLAN-v0.2.md).
