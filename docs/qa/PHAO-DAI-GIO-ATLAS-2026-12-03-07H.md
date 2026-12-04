# Pháo Đài Gió · kiểm nhịp atlas va chạm 07h 03/12/2026 ICT

Mốc A Xưởng Mái Nổi ngoại tuyến, nền `878cc54154b3356abf09490eceb19c0d6596b5ea`. Đối chiếu Game Studio Agents Master Router và QA & Playtest. Không đổi asset, mô phỏng hay cơ chế điều khiển.

| Hiệu ứng | Thử từ HTML xuất thực | Thời lượng |
| --- | --- | ---: |
| Hạt Gió khi chạm sàn | Luyện tập, đủ 14 khung và bỏ frame giữa chừng | 931 ms |
| Đồng Phách khi trúng | Đấu cục bộ, đủ 14 khung và bỏ frame giữa chừng | 982 ms |

Cả 4/4 ca qua. Mỗi atlas đối chiếu thời lượng chính thức từ JSON, hàng/cột 7×2, pivot (40,42), ảnh gốc nhúng, lúc kết thúc và không lặp. Kiểm đúng khung ở thời điểm vào và 1 ms trước mỗi mốc chuyển với đồng hồ RAF giả lập. HP, lượt và thông tin kết quả không đổi sau khi hiệu ứng bắt đầu. 33 PNG trong bundle đúng byte gốc; mỗi atlas có 13 ô có nét và một ô kết thúc trong suốt. Đối chứng chỉ tăng 1 ms cho khung đầu Hạt Gió trên bản HTML riêng, gây lệch tại 65 ms và 415 ms: 2/4, Đồng Phách vẫn đạt.

## Chạy lại

Dùng Node 24 và JSDOM 26.1.0 đã có trong môi trường kiểm thử; đặt `SKY_JSDOM` trỏ tới `lib/api.js` nếu môi trường không tự resolve `jsdom`.

```sh
p=prototypes/sky-artillery
work=$(mktemp -d)
node "$p/tools/build-pixel-offline.mjs" "$p" "$work/offline.html"
node "$p/tools/verify-impact-atlas.cjs" "$work/offline.html" "$p"
sed 's/"hat-gio":\[65,55,55,50/"hat-gio":[66,55,55,50/' "$work/offline.html" > "$work/one-ms-late.html"
node "$p/tools/verify-impact-atlas.cjs" "$work/one-ms-late.html" "$p" # đối chứng phải trả mã 1
```

Đây là kiểm DOM/byte trong môi trường cục bộ. Không thay cho WebGL/hiển thị thật, thao tác trên thiết bị hay nghiệm thu người chơi. Không qua Mốc B.
