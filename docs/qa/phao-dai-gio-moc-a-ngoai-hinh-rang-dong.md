# Pháo Đài Gió Mốc A: ngoại hình Lá Rạng Đông không đổi sức bắn

## Phạm vi

- Kiểm chứng ngoại hình đã duyệt ở bản thử HTML ngoại tuyến. Không đổi giao diện, logic, tài nguyên hoặc bản triển khai.
- Đọc vai Art/UI Lead và nhánh QA của Game Studio Agents (`4bb7c55`). Dùng lại 33 PNG gốc, không xuất ảnh mới bằng Agent Sprite Forged hay PixelFX cho lượt kiểm này.
- Kiểm bằng JSDOM và đồng hồ khung hình giả lập: số liệu game, nguồn ảnh và tọa độ DOM; không đại diện cho kết quả trên trình duyệt gốc, GPU, điện thoại hay người chơi.

## Lặp lại

Từ gốc repo, với Node.js và `jsdom` đã có sẵn:

```sh
proof="$(mktemp -d)"
node prototypes/sky-artillery/tools/build-pixel-offline.mjs \
  prototypes/sky-artillery "$proof/phao-dai-gio.html"
# Có thể đặt SKY_JSDOM thành đường dẫn tuyệt đối của jsdom/lib/api.js.
node prototypes/sky-artillery/tools/verify-skin-cosmetic-22h.cjs \
  "$proof/phao-dai-gio.html" prototypes/sky-artillery
```

## Kết quả

- Bản vừa đóng gói: 5/5, đủ 33 ảnh PNG nhúng đồng nhất với nguồn, không SVG hoặc tài nguyên bên ngoài. SHA-256 HTML: `44a5bc93ff8c6e1f0b5b6658e91634876f9e23d79d39f007e698a6e752817d2e`.
- Luyện tập: sau phát 44°/65% trúng bia (66/100 HP), đổi Lá mặc định → Rạng Đông → mặc định. Nhật ký, gió, lực/góc, đường dự kiến, địa hình, Mây và vị trí nhân vật không đổi; mỗi lần dùng đúng ảnh PNG đã duyệt.
- 1v1: thực hiện cùng chuỗi thao tác trên hai bản màu, gồm giữ Space rồi hủy, hai lượt trúng kế tiếp bằng Lá và Mây, sau đó “Thử lại cùng điều kiện”. Đường đạn, VFX (loại/khung/tọa độ), lượt, HP, địa hình và hình học nhân vật giống nhau. Khi bật giảm chuyển động, cả hai nhân vật giữ ảnh đứng theo thiết kế; khi tắt, dùng đúng ảnh lấy đà/giật lùi đúng đội.
- Hai bản lỗi cố ý, chỉ ở HTML thử: (1) giữ nhãn Rạng Đông nhưng nạp ảnh Lá mặc định, (2) dịch tâm VFX ngang 12 đơn vị khi chọn Rạng Đông. Mỗi bản còn 1/5, cả bốn ca hành vi đều bắt được sai lệch. Không đưa các bản lỗi vào repo.
