# Pháo Đài Gió · Nhịp giật lùi và hiệu ứng đầu nòng độc lập · 04/12/2026, 04h ICT

Mốc A ngoại tuyến, cây `433c2153df21414d737fa8f61e1045c4ef2105f2` (checkout `4a73c944b1c123a1e19fc5df71a7c0b6e4fa130a`). Vai trò Art/Animation/VFX và QA theo Game Studio Agents, Master Router / Web, Create Game Assets và QA & Playtest. Graphify, PixelFX và Agent Sprite Forged không có CLI trong môi trường kiểm; dùng đối chiếu mã hẹp, sprite đã duyệt, metadata timing và DOM. Không thêm asset.

Một ván 1v1 ngoại tuyến thực sự đẩy từ lượt Lá Rạng Đông sang lượt Mây. Hai bên giữ Space để lấy đà, thả để bắn. Trong chế độ đủ chuyển động, ca dài của Lá và ca ngắn của Mây qua ngưỡng gỡ tư thế giật lùi lần lượt ở mốc 133 và 428 ms của fixture. Với cả hai, Hạt Gió đầu nòng vẫn dùng đúng bốn ô atlas và kết thúc ở 225 ms, neo theo bên đang bắn. Thử sát trước và đúng các biên, không chỉ đọc ảnh đầu/cuối. Đúng một bên đổi tư thế; PNG, lật trái/phải và vị trí ô đều khớp. Sau 720 ms phát mới chốt: Lá trúng Mây, Mây chạm sàn, mỗi bên nhường đúng một lượt. Chế độ giảm chuyển động dùng ảnh chờ và ảnh tĩnh đúng kết quả 160 ms, không có quỹ đạo đang bay hay lịch hoạt ảnh chạy lại.

**Worker 16/16**, gồm hai chế độ × hai đội × bốn cụm kiểm. Hai bản đối chứng chỉ trên HTML tạm: kéo dài tư thế bằng một điểm quỹ đạo **14/16**, cho ô va chạm hiện thêm ở đầu nòng **14/16**. 35 Git blob gồm 33 PNG và hai metadata khớp cây nguồn; 33 ảnh đóng gói đúng byte. HTML SHA256 `8d42b211448cea273a5b4565929b6c8ca3986b759cd35038d2dce9137a195706`.

```sh
node prototypes/sky-artillery/tools/build-pixel-offline.mjs prototypes/sky-artillery /tmp/phao-dai-gio.html
SKY_JSDOM=/duong/dan/jsdom/lib/api.js node prototypes/sky-artillery/tools/verify-recoil-muzzle-independent-04h.cjs /tmp/phao-dai-gio.html prototypes/sky-artillery
```

Node 24/JSDOM 26.1.0 và đồng hồ RAF/timeout mô phỏng, không phải đo GPU, bàn phím thật, thiết bị hay nghiệm thu người chơi mới. Không thay ảnh, cơ chế, điều kiện Mốc B hoặc phát hành.
