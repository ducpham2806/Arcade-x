# Pháo Đài Gió · Đạn lên ngoài khung rồi trở lại vẫn tính đúng phát · 04/12/2026, 09h ICT

Mốc A ngoại tuyến, cây `91266189ff89dafae49987c8633193b436ae2602` (checkout `c5241f3ac68a9ffdfc8f939a25e13a454bfa9c76`). Game Studio Agents Master Router/Web (pin `4bb7c55e`), Create Game Assets và QA & Playtest. Graphify, PixelFX và Agent Sprite Forged không có CLI: dùng đọc mã hẹp, ảnh/metadata gốc và DOM/RAF. Không dựng ảnh mới.

Từ nút Bắn thật trong 1v1, lần lượt hai đội bắn đối xứng lúc gió lặng. Fixture có đường bay đi hẳn qua mép trên vùng hiển thị, đạt đỉnh ngoài khung nhưng còn trong vùng mô phỏng, rồi trở lại và chạm sàn ở nửa bên kia. Kiểm hình học trước mép, trên mép, đỉnh, lúc vào lại và trước chạm: cắt tràn được khai báo, CSS không dồn dấu đạn về mép; dấu đạn/vệt cùng dùng điểm hiện tại. Không tính chạm, sát thương, hay đổi lượt chỉ vì không thấy dấu đạn. Nếu còn đầu nòng thì đó là ảnh Hạt Gió ở neo nòng nhỏ, không phải cue chạm. Sau khi đạn trở lại chỉ một Hạt Gió đúng neo đất hiện ra, hai bên giữ 100 HP và nhường lượt đúng. Giảm chuyển động không có dấu đạn/RAF, giữ đường đã chốt và cùng cue tĩnh chính xác. Trọng tâm kiểm là **ra khỏi vùng nhìn thấy rồi quay lại**, không phải ca bay hẳn ra ngoài sân.

**Worker 16/16**. Hai đối chứng trên HTML tạm: kẹp dấu đạn tại mép trên **12/16**; chốt phát sớm ngay khi vượt mép trên **6/16**. Ghim 35 blob gồm 33 PNG và 2 metadata, 33 ảnh nhúng khớp byte. HTML SHA256 `8d42b211448cea273a5b4565929b6c8ca3986b759cd35038d2dce9137a195706`.

```sh
node prototypes/sky-artillery/tools/build-pixel-offline.mjs prototypes/sky-artillery /tmp/phao-dai-gio.html
SKY_JSDOM=/duong/dan/jsdom/lib/api.js node prototypes/sky-artillery/tools/verify-top-edge-reentry-09h.cjs /tmp/phao-dai-gio.html prototypes/sky-artillery
```

Node 24/JSDOM 26.1.0 và thời gian mô phỏng. Chỉ kiểm khai báo clip và hình học DOM, không phải bằng chứng ảnh render, GPU, điện thoại hay nghiệm thu người chơi. Không thay mã runtime, asset, luật game, điều kiện Mốc B hoặc triển khai.
