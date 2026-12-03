# Pháo Đài Gió · chỗ nối nháy nòng → đạn bay → va chạm · 08h ICT 03/12/2026

Mốc A Xưởng Mái Nổi ngoại tuyến, đấu cục bộ 1v1. Dùng Game Studio Agents Master Router, QA & Playtest và kiểm bản dựng thật với JSDOM/đồng hồ RAF giả lập. Đã ghim và kiểm blob của 54 tệp prototype trên main `878cc54154b3356abf09490eceb19c0d6596b5ea` và 71 tệp trên nhánh nối `f489f2fe394482856880321f369223267fe2ed8a`. Mỗi bản HTML nhúng 33 PNG đúng byte.

- **Đội Lá và Đội Mây** đều lấy đúng bốn khung Hạt Gió ở đúng đầu nòng, tỷ lệ nhỏ, lật tư thế giật theo hướng nhân vật và không áp tư thế giật cho bên kia. Bốn khung có thời lượng 65, 55, 55, 50 ms; ở 225 ms nháy nòng tắt, đạn vẫn bay và chưa trừ HP.
- **Mốc 720 ms** bỏ đạn và tư thế giật, chỉ còn một hiệu ứng đúng tên/điểm chạm, kích thước đầy đủ. Lá bắn trúng Mây; Mây bắn vào sàn. Bắn phát sau khi hiệu ứng phát trước đang hiện không chồng hai hiệu ứng. Vẽ lại khung đầu không đổi HP, lượt hoặc lời báo kết quả.
- **Kết quả:** 4/4 mỗi nền. Đối chứng chỉ để nháy nòng lấn sang khung thứ năm trên bản HTML riêng: 2/4, phát hiện đúng ở 225 ms cho cả hai đội.

## Chạy lại

Dùng Node 24, JSDOM 26.1.0 trong môi trường kiểm thử. Nếu Node không tự resolve mô-đun, đặt `SKY_JSDOM` đến `lib/api.js` của JSDOM.

```sh
p=prototypes/sky-artillery
work=$(mktemp -d)
node "$p/tools/build-pixel-offline.mjs" "$p" "$work/offline.html"
node "$p/tools/verify-launch-seam.cjs" "$work/offline.html" "$p"
sed 's/launch<=3?launch:-1/launch<=4?launch:-1/' "$work/offline.html" > "$work/overrun.html"
node "$p/tools/verify-launch-seam.cjs" "$work/overrun.html" "$p" # đối chứng trả mã 1
```

Chỉ thêm bài kiểm và tài liệu QA; không tạo hoặc đổi asset, điều khiển, mô phỏng hay HTML phát hành. Không phải kiểm hiển thị/FPS, thiết bị thật, người chơi hoặc nghiệm thu Mốc B.
