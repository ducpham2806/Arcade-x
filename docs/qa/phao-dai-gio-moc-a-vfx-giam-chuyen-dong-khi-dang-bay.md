# Pháo Đài Gió · Mốc A · Giảm chuyển động giữa đường bay

Nhật ký bàn giao, 03/12/2026, lượt 17h ICT. Theo Game Studio Agents Art/UI Lead + QA Lead: chọn một rủi ro hình ảnh, kiểm ngay trên gói offline và dùng bản đối chứng làm lỗi có chủ đích. Chỉ thêm bài kiểm và bằng chứng. Không sửa logic, điều khiển, ảnh nguồn, PixelFX/Sprite Forged hay bố cục. Bài này khác kiểm đổi tùy chọn giữa hiệu ứng va chạm (14h).

**Nền đã kiểm:** nội dung cây `2995d642c8325f9b29ac4a225582e24ef442867e`; SHA-256 gói tái dựng `44a5bc93ff8c6e1f0b5b6658e91634876f9e23d79d39f007e698a6e752817d2e`.

| Luyện tập, gió lặng | Đổi tùy chọn khi đang bay | Kết quả mong đợi |
|---|---|---|
| Góc 44°, lực 65% | Sau 24 ms | Trúng, bia còn 66 HP; một ảnh tĩnh Đồng Phách, đúng điểm va chạm |
| Góc 45°, lực 1% | Sau 24 ms | Chạm sàn, bia còn 100 HP; một ảnh tĩnh Hạt Gió, đúng điểm va chạm |
| Góc 45°, lực 100% | Sau 300 ms | Ra ngoài sân, bia còn 100 HP; không dựng hiệu ứng va chạm |

Đường kiểm: bắn với chuyển động thường → đạn và atlas đầu nòng xuất hiện, lượt vẫn báo đang bay → chuyển sang giảm chuyển động → ngay khung kế tiếp kết toán đúng một phát, hiện tóm tắt và mất đạn/đầu nòng → bật lại chuyển động thường ở 79 ms → ảnh tĩnh (nếu có) không đổi ở 159 ms, mất ở 160 ms. Đổi lại tùy chọn sau đó không dựng lại VFX hay thay đổi lượt/HP. Kiểm tra byte cả 33 PNG nhúng và đối chiếu neo ảnh tĩnh với tọa độ engine. Không có tải mạng trong bài kiểm.

**Kết quả bản chuẩn: 22/22.** Đối chứng thay đúng một nhánh trong bản sao HTML, từ `if(f>=1||motionQuery?.matches===true){complete();return;}` sang `if(f>=1){complete();return;}`: **13/22**, cả 3 ca trượt tại khung đầu sau khi đổi tùy chọn, cả 3 vẫn vượt kiểm tra trước khi đổi. Không đưa HTML đối chứng vào repo.

Tại thư mục gốc repo, với Node và JSDOM cài sẵn (đặt `SKY_JSDOM` nếu ngoài đường dẫn Node):

```sh
p=prototypes/sky-artillery
tmp=$(mktemp -d)
node "$p/tools/build-pixel-offline.mjs" "$p" "$tmp/exact.html"
node "$p/tools/verify-motion-flight-17h.cjs" "$tmp/exact.html" "$p"
```

Chỉ xác nhận DOM/JS bằng đồng hồ và MediaQuery mô phỏng; chưa xác nhận trình duyệt native, GPU, trình đọc màn hình, thiết bị thật, Vercel hay phát hành.
