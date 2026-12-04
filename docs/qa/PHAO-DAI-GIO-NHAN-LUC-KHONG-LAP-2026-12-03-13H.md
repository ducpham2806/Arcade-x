# Pháo Đài Gió · Giá trị góc/lực không lặp thông báo · 13h

Nền nhánh làm việc `d4953032841c89a3d1a19bbb7b43fa38b8bb35d1`, sân Xưởng Mái Nổi tách riêng. [HTML-AAM](https://www.w3.org/TR/html-aam-1.0/#el-output) ánh xạ `output` thành `status`, mặc định đọc cập nhật ở mức `polite` theo [WAI-ARIA](https://www.w3.org/TR/wai-aria-1.2/#status). Hai ô hiển thị lực cùng đổi liên tục khi giữ Space hay kéo thanh lực. Bản thử đặt `aria-live="off"` riêng cho ba ô hiện số góc/lực. Giá trị trực quan và thanh trượt có nhãn, `aria-valuetext` vẫn cập nhật; thông báo bắt đầu/hủy canh lực, phát bắn, bài tập và dùng lại thông số không bị tắt.

## Tái lập

Node 24.22.3, JSDOM 26.1.0 cài ngoài repo. Từ gốc repo:

```sh
node prototypes/sky-artillery/tools/build-pixel-offline.mjs prototypes/sky-artillery /tmp/phao-dai-gio-a.html
SKY_JSDOM=/đường/dẫn/jsdom/lib/api.js node prototypes/sky-artillery/tools/verify-aim-live-scope.cjs /tmp/phao-dai-gio-a.html
```

- Cùng bài trên HTML nền: **2/5**, hỏng các ca phạm vi thông báo số khi đứng yên, phím Space và kéo cảm ứng. Bản sửa: **5/5**, gồm ca Space/Esc khôi phục 65%, ca kéo/hủy cảm ứng không bắn và hai ca bắn thật trong mô phỏng (thường/giảm chuyển động). Gỡ riêng thuộc tính của ô góc: **4/5**; gỡ riêng một trong hai ô lực: **2/5**.
- Hồi quy **118/118** module, **3/3** bàn phím HTML, **2/2** trạng thái chuyển động trên kịch bản gió, giữ 33 ảnh PNG đã duyệt. So byte: sau khi bỏ ba thuộc tính mới, toàn bộ HTML trùng nền (gồm JS, CSS và PNG). SHA-256 bản mới `44a5bc93ff8c6e1f0b5b6658e91634876f9e23d79d39f007e698a6e752817d2e`.
- Game Studio Agents: Game UI/UX và QA & Playtest. Phạm vi chỉ HTML/DOM và kiểm hành vi giữ nguyên; không sửa quan hệ JS, không chạy Graphify. Không có dữ liệu trình đọc màn hình, trình duyệt/thiết bị thật hay người mới; không mở Mốc B.
