# Pháo Đài Gió · Mốc A · Biểu tượng gió và lượt · 03/12/2026, 16h

**Phạm vi:** bài kiểm hình ảnh HUD của bản ngoại tuyến, không sửa PNG, CSS, giao diện chạy, luật sân hay chế độ chơi. Nền đã ghim: commit `86af7a6eb7b943ccb2f170f89f12efa840dd9fa1`; cây `2aaae804a4a2e3e4fe5421f1c916d25613c5d4b2`. HTML tự chứa dựng từ nguồn, SHA-256 `44a5bc93ff8c6e1f0b5b6658e91634876f9e23d79d39f007e698a6e752817d2e`.

## Kết quả

- **7/7** trên HTML thật qua JSDOM 26.1.0. Sáu PNG HUD ghim đúng byte: ba biểu tượng lượt RGBA 40×40, ba biểu tượng gió RGBA 46×32. Biểu tượng để alt rỗng, đi cùng nhãn chữ riêng.
- Cả hai đội chuyền máy đi đủ chu kỳ lặng, phải 2, trái 2, phải 1, trái 1 và quay về lặng. Khi đạn đang bay, ảnh lượt chuyển sang Chờ, nhãn hiện “ĐẠN ĐANG BAY”, ảnh/nhãn gió giữ gió lúc bắn, chưa trừ HP. Chỉ sau khi đạn kết thúc mới chuyển sang lượt và gió tiếp theo. Với giảm chuyển động, không xếp lịch khung hình đạn, ảnh/nhãn chuyển thẳng tới trạng thái đã kết thúc.
- Cả hai trường hợp Đội Lá và Đội Mây thắng: ảnh Chờ đi cùng tên đội thắng và nút bắn bị khóa; thử lại đưa ảnh lượt đầu, gió lặng và HP về đúng trạng thái mở sân.
- Đối chứng trên bản sao HTML (không đưa vào bản giao): đảo ảnh trái/phải, giữ nguyên nhãn chữ thì chỉ đạt **1/7**; bỏ riêng ảnh Chờ lúc đang bay thì chỉ đạt **4/7**. Bài hồi quy sprite khi hạ đối thủ đạt **4/4**, xác nhận đủ **33 PNG** chuẩn ở HTML.

## Lặp lại

Cần Node.js và JSDOM đã có; nếu không phân giải được gói JSDOM, đặt `SKY_JSDOM` tới đường dẫn tuyệt đối của `jsdom/lib/api.js`.

```sh
p=prototypes/sky-artillery
f="$(mktemp -d)/phao-dai-gio.html"
node "$p/tools/build-pixel-offline.mjs" "$p" "$f"
node "$p/tools/verify-hud-glyph-states-16h.cjs" "$f" "$p"
```

Game Studio Agents: Art & UI Lead và QA Lead, đối chiếu nguồn raster, trạng thái DOM và tiêu chí bàn giao. Đây là kiểm trạng thái và byte tài nguyên, không đo ảnh hiển thị GPU, trình đọc màn hình, thiết bị thật hay khả năng phân biệt bằng mắt; chưa nghiệm thu người chơi mới hoặc mở Mốc B.
