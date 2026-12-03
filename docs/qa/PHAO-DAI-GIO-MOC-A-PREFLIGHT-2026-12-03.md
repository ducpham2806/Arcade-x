# Pháo Đài Gió · phiếu điều phối Mốc A

Theo [kế hoạch v0.2](../sky-artillery/PLAN-v0.2.md): ít nhất **4/5 người mới, mỗi người đạt cả hai tiêu chí**: chủ đích bắn trong 30 giây ở Luyện bắn, và tự giải thích được một cú lệch do gió. Tái lập cùng seed/lệnh là phép kiểm riêng. Trạng thái: **đã kiểm kịch bản bằng mô phỏng; chưa có người thử**. Chưa mở Mốc B.

## Trước khi có người thử

Kiểm trên đúng bản HTML sẽ đưa cho người chơi; ghi mã commit và SHA-256 của tệp. Trên thiết bị/trình duyệt dự kiến, xác nhận Luyện bắn mở được, Góc/Lực/Bắn dùng được, nhãn gió và kết quả sau phát đọc được. Nếu không nghe/nhìn/đọc được dấu hiệu cần thiết, ghi là lỗi bố cục hoặc khả năng tiếp cận; không chấm là người chơi hiểu sai. Trình đọc màn hình, bố cục thiết bị và bàn phím thật là kiểm riêng, không suy ra từ JSDOM.

## Kịch bản chấm

1. Mỗi người dùng lượt **Luyện bắn** mới. Bắt đầu đồng hồ khi sân đã hiện và nút Bắn dùng được. Chỉ nói “Hãy thử bắn một phát có chủ đích vào bia.” Không chỉ mục điều khiển, không yêu cầu trúng bia và không tính cú vô tình. Ghi thời gian đến phát chủ đích đầu tiên (≤30 giây mới đạt); nếu người điều phối buộc phải gợi ý, ghi riêng là có hỗ trợ, không tính đạt độc lập.
2. Sau phần tính giờ, người điều phối mở lại Luyện bắn mới, chọn **Luyện tự do**, đặt **44° / 65%**, đọc nhãn gió ngang đang **lặng**, bắn rồi chờ phát kết thúc. Tóm tắt phát ghi gió lặng, trúng bia. Trên cùng lượt tập, **không reset giữa hai phát**, giữ đúng 44° / 65%, đọc nhãn gió ngang **→ phải 2**, rồi bắn phát thứ hai. Tóm tắt phát hai ghi đạn ra ngoài sân, thoát mép phải. Cả hai đường đạn thực đều qua cột khí. Có thể bật “Đường đạn vừa bay” và chỉ từng kết quả sau khi phát đó kết thúc; lớp này chỉ chứa phát gần nhất, không phải hai đường chồng lên nhau. Không lấy đường dự kiến nhạt để so sánh riêng gió: trong Luyện tự do, đường ấy bỏ cả gió ngang lẫn cột khí.
3. Hỏi trung lập “Vì sao hai phát đi khác nhau dù góc và lực không đổi?” Đạt nếu người chơi chỉ ra gió ngang làm đường đạn lệch (có thể dùng lời riêng, không cần gọi đúng đơn vị). Không đạt nếu họ chỉ nhắc góc/lực, cột khí, đoán ngẫu nhiên, hoặc chỉ lặp lại đáp án được gợi ý.

| Mã | Thiết bị / trình duyệt / đầu vào | Giây đến phát chủ đích | Cú vô tình / hỗ trợ / lần tải lại | Giải thích tự phát | Đạt cả hai? |
|---|---|---:|---|---|---|
| P01 | | | | | |
| P02 | | | | | |
| P03 | | | | | |
| P04 | | | | | |
| P05 | | | | | |

Chỉ ghi mã ẩn danh và quan sát cần thiết. Không gộp số lần tải lại/khởi động lại với số phát. Nếu không đủ 5 quan sát hợp lệ, ghi chưa đủ dữ liệu; không suy ra đạt từ tỷ lệ của nhóm nhỏ hơn.

## Tái lập kỹ thuật

Node 24, JSDOM 26.1.0 từ môi trường kiểm tách biệt, không cần thay dependency app. Từ gốc repo:

```sh
node prototypes/sky-artillery/tools/build-pixel-offline.mjs prototypes/sky-artillery /tmp/phao-dai-gio-a.html
SKY_JSDOM=/đường/dẫn/jsdom/lib/api.js node prototypes/sky-artillery/tools/verify-moc-a-wind.cjs /tmp/phao-dai-gio-a.html
```

Trên nền `a0408a5`, bản HTML SHA-256 `e0a9c2307b8c6a084f002304a69189490c49f3b0095143f8b627188bb5225693`, 33 PNG nhúng; hai chế độ chuyển động cho cùng nhãn, đường thực, tóm tắt và HP, lặp lại trên lần mở mới. Bài kiểm bấm DOM tổng hợp, không đo 30 giây hoặc chất lượng hiển thị trên thiết bị. Engine seed 0 xác nhận cả hai phát qua cột khí, không đổi góc/lực/thao tác hay điểm bắt đầu. Nếu một bản mới khác kết quả, hiệu chỉnh lại phiếu sau khi kiểm đúng build; không thay physics để giữ ví dụ.
