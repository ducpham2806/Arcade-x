# Pháo Đài Gió · Nối nhịp VFX giữa hai phát · 11h, 03/12/2026

**Phạm vi:** Xưởng Mái Nổi, sân tập Mốc A, HTML offline tách riêng; nguồn `6acd3e3c142fb31e8657d0d9aae281bf346135e0`. Không sửa gameplay, ảnh, timing, bản HTML gốc hay sảnh.

Từ sân mới, dùng cùng 44°/65%. Phát gió lặng trúng, còn 66/100 HP và hiện Đồng Phách. Bắn tiếp ngay khi hiệu ứng trúng còn hiện, không đặt lại sân: gió phải 2 đưa đạn ra mép. Khi đang bay, bảng tổng kết vẫn ghi phát trúng cũ và tạm ẩn vệt cũ, nhưng không còn Đồng Phách cũ. Ở mẫu lúc đạn rời nòng, chỉ có một hiệu ứng Hạt Gió, đang ở khung 0. Khi phát mới kết thúc, vệt và tổng kết chuyển sang lần bắn trượt, không sinh hiệu ứng va chạm hay trừ thêm HP.

- **Art:** 33/33 PNG đúng Git blob và đúng ảnh nhúng; không tạo nguồn mới. Không thay PNG/SVG.
- **Animation:** kiểm 3 cách: hoạt ảnh thường, chuyển sang giảm chuyển động giữa phát thứ hai, và giảm chuyển động ngay từ đầu. Kiểm ảnh tĩnh Đồng Phách đúng file; không có nhịp chuyển động giả ở chế độ giảm chuyển động.
- **VFX:** kiểm xóa hiệu ứng cũ trước lần bắn tiếp, Hạt Gió đúng atlas, không sinh va chạm ở ngoài sân, không khởi động lại hiệu ứng hay báo cáo sau khi các callback cũ có cơ hội chạy.
- **Kiểm tự động:** 14/14 JSDOM 26.1, Node 24; hồi quy glyph/cột khí 6/6. Bản sao đối chứng bỏ xóa hiệu ứng cũ chỉ đạt 9/14; bản sao cho phát ngoài sân sinh va chạm giả chỉ đạt 10/14. Không lưu bản sao đối chứng trong repo.
- **Quy trình:** Game Studio Agents QA & Playtest, đọc playbook PixelFX; đối chiếu đường gọi hẹp và DOM thực thi. Không có Graphify CLI tại vị trí đã ghi, không chạy PixelFX/Sprite Forge vì không xuất lại art đã duyệt.
- **Giới hạn:** đây là chứng cứ DOM với đồng hồ RAF/timeout điều khiển, không phải ảnh GPU/trình duyệt thật, thử thiết bị/công nghệ hỗ trợ hay kết quả người chơi. Mốc B vẫn khóa.

Từ thư mục gốc, có JSDOM khả dụng qua Node (hoặc đặt `SKY_JSDOM` tới gói JSDOM):

```sh
proto=prototypes/sky-artillery
out="$(mktemp -d)/phao-dai-gio.html"
node "$proto/tools/build-pixel-offline.mjs" "$proto" "$out"
node "$proto/tools/verify-wind-vfx-handoff.cjs" "$out" "$proto"
node "$proto/tools/verify-wind-raster.cjs" "$out" "$proto"
```

SHA-256 HTML của nền nêu trên: `e0a9c2307b8c6a084f002304a69189490c49f3b0095143f8b627188bb5225693`.
