# Pháo Đài Gió · phiếu điều phối Mốc A

Theo [kế hoạch v0.2](../sky-artillery/PLAN-v0.2.md): ít nhất **4/5 người mới, mỗi người đạt cả hai tiêu chí**: chủ đích bắn trong 30 giây ở Luyện bắn, và tự giải thích được một cú lệch do gió. Tái lập cùng seed/lệnh là phép kiểm riêng. Trạng thái: **đã kiểm kịch bản bằng mô phỏng; chưa có người thử**. Chưa mở Mốc B.

## Trước khi có người thử

Kiểm trên đúng bản HTML sẽ đưa cho người chơi; ghi mã commit và SHA-256 của tệp. Trên thiết bị/trình duyệt dự kiến, xác nhận Luyện bắn mở được, Góc/Lực/Bắn dùng được, nhãn gió và kết quả sau phát đọc được. Cho người thử dùng đầu vào và công cụ hỗ trợ tiếp cận quen thuộc; chúng không phải là gợi ý. Nếu họ không thể nhận dấu hiệu cần thiết từ chính giao diện, đánh dấu riêng **bị chặn tiếp cận**, không chấm là hiểu sai. Trình đọc màn hình, bố cục thiết bị và bàn phím thật là kiểm riêng, không suy ra từ JSDOM.

Nếu cần kiểm riêng đường chỉ dùng bàn phím, làm ngoài lượt tính giờ theo [bài kiểm dành cho người điều phối](PHAO-DAI-GIO-MOC-A-BAN-PHIM-2026-12-03-12H.md). Không đọc các phím này cho người thử trong phần chấm.

## Kịch bản chấm

1. Mỗi người dùng lượt **Luyện bắn** mới. Bắt đầu đồng hồ khi sân đã hiện và nút Bắn dùng được. Chỉ nói “Hãy thử bắn một phát có chủ đích vào bia.” Không chỉ mục điều khiển, không yêu cầu trúng bia, không tính cú vô tình. Ghi thời gian đến phát chủ đích đầu tiên (≤30 giây mới đạt); nếu cần gợi ý để bắn, đánh dấu có hỗ trợ, không tính đạt độc lập phần này.
2. Sau phần tính giờ, người điều phối mở lượt Luyện bắn mới, chọn **Luyện tự do** và trình diễn hai phát liên tiếp cùng **44° / 65%**, chờ mỗi phát kết thúc và **không reset giữa hai phát**. Người thử chỉ quan sát giao diện game, bằng cách họ thường dùng. Không đọc hộ nhãn, bình luận kết quả, chỉ chỗ xem gió hay cho xem phiếu. Chờ một khoảng như nhau sau mỗi phát để họ tự quan sát.
3. **Đối chiếu riêng, không đọc cho người thử:** trước phát một nhãn gió ngang là **lặng**, tóm tắt phát một ghi trúng bia; trước phát hai nhãn là **→ phải 2**, tóm tắt phát hai ghi đạn ra ngoài sân, thoát mép phải. Tuyến thực của cả hai có cột khí. Nếu không khớp, ghi lượt không hợp lệ do bản thử, không dùng kết quả đó để chấm. Khi tự kiểm bằng “Đường đạn vừa bay”, lưu ý lớp này chỉ hiện phát gần nhất. Đường dự kiến nhạt bỏ cả gió ngang lẫn cột khí ở Luyện tự do, không dùng để so riêng gió.
4. Chỉ sau khi phát hai kết thúc, hỏi một câu trung lập: “Vì sao hai phát đi khác nhau dù góc và lực không đổi?” Ghi câu trả lời đầu tiên trước mọi nhận xét. Đạt nếu người chơi tự nêu gió ngang làm lệch đường đạn, bằng lời riêng và không cần đúng đơn vị. Không đạt nếu chỉ nêu góc/lực hay cột khí, không giải thích được, hoặc chỉ trả lời được sau gợi ý. Nếu cần dạy sau đó, ghi là có hỗ trợ, không chấm lại.

| Mã | Thiết bị / trình duyệt / đầu vào | Giây đến phát chủ đích | Cú vô tình / lần tải lại | Câu trả lời đầu tiên | Hỗ trợ ở bước nào / chặn tiếp cận / lỗi bản thử | Đạt cả hai độc lập? |
|---|---|---:|---|---|---|---|
| P01 | | | | | | |
| P02 | | | | | | |
| P03 | | | | | | |
| P04 | | | | | | |
| P05 | | | | | | |

Chỉ ghi mã ẩn danh và quan sát cần thiết. Không gộp tải lại/khởi động lại với số phát. Gợi ý không biến một lần không đạt thành lần không hợp lệ để loại khỏi mẫu: người có gợi ý ở một tiêu chí không đạt cả hai độc lập. Ghi riêng lỗi bản thử hoặc chặn tiếp cận và xử lý trước khi kết luận. Nếu không đủ năm lượt chấm được, ghi **chưa đủ dữ liệu**; không suy ra đạt từ nhóm nhỏ hơn hoặc bỏ qua lỗi tiếp cận.

## Tái lập kỹ thuật

Node 24, JSDOM 26.1.0 từ môi trường kiểm tách biệt, không cần thay dependency app. Từ gốc repo:

```sh
node prototypes/sky-artillery/tools/build-pixel-offline.mjs prototypes/sky-artillery /tmp/phao-dai-gio-a.html
SKY_JSDOM=/đường/dẫn/jsdom/lib/api.js node prototypes/sky-artillery/tools/verify-moc-a-wind.cjs /tmp/phao-dai-gio-a.html
```

Chạy lại trên nền `6acd3e3`: bản HTML giữ SHA-256 `e0a9c2307b8c6a084f002304a69189490c49f3b0095143f8b627188bb5225693`, 33 PNG nhúng; 2/2 chế độ chuyển động cho cùng nhãn, đường thực, tóm tắt và HP, lặp lại trên lần mở mới. Bài kiểm bấm DOM tổng hợp, không đo 30 giây hoặc chất lượng hiển thị trên thiết bị. Engine seed 0 xác nhận cả hai phát qua cột khí, không đổi góc/lực/thao tác hay điểm bắt đầu. Nếu một bản mới khác kết quả, hiệu chỉnh lại phiếu sau khi kiểm đúng build; không thay physics để giữ ví dụ.
