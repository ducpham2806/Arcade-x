# Pháo Đài Gió · Mốc A: Thử lại bằng bàn phím sau khi hạ bia

**03/12/2026 · Vòng 22h · Game Studio QA Lead / Game QA & Playtest.** Mốc A, bản thử tách riêng theo [kế hoạch](../sky-artillery/PLAN-v0.2.md). Bản đối chiếu: nhánh làm việc tại commit `f805e9e46a6c99eb4888911ac4a10be6289bc938`, tree `809f7a14a913e62806449bfeefaa13a536801cc9`. Graphify CLI không có trong môi trường kiểm; dùng Acorn AST cục bộ, chỉ `prototypes/sky-artillery/ui.mjs`: đăng ký nút Thử lại → `restart` → `clearLesson` / `resetMatch` / `render` / focus sân; phát mới → `judgeLesson` khi kết thúc.

| Đường thử trên gói offline mới | Kết quả |
| --- | --- |
| Bài Góc / Cột khí, làm bia từ 100 HP về 0, mở Đường đã bay rồi kích hoạt **Thử lại cùng điều kiện** như bàn phím từ nút đang focus | 4/4 (hoạt ảnh thường và giảm chuyển động). Focus trả về sân; giữ bài; về 45°/65%, gió lặng, lượt 1 và 100/100 mỗi phía; xóa kết quả/đường cũ. Phím mũi tên chỉ chỉnh góc, không chấm điểm; F bắn, điểm bài chỉ hiện khi phát mới kết thúc và bia còn 66 HP. Ở bản có hoạt ảnh, khung hiệu ứng cũ đang chờ không chạy tiếp sau khi thử lại. |
| Cùng hai bài và hai chế độ chuyển động, kích hoạt kiểu chuột | 4/4. Giữ focus ở nút Thử lại, không biến nút thành lối nhận phím sân và không bắn. Trạng thái trận vẫn khôi phục đúng. |
| Đối chứng trên các bản sao, sửa riêng `restart` rồi đóng gói lại | Bỏ chuyển focus bàn phím: 4/8; luôn cướp focus chuột: 4/8; xóa bài đã chọn: 0/8; giữ trạng thái Đường đã bay: 0/8. Bốn đối chứng không thuộc mã phát hành. |

Bản sạch: SHA256 `44a5bc93ff8c6e1f0b5b6658e91634876f9e23d79d39f007e698a6e752817d2e`, 33 PNG nhúng. Kiểm hẹp liền kề: 12/12 ở nhóm bài tập/kết thúc/focus Thử lại, 4/4 ở probe đổi chế độ 21h. Không phát hiện lỗi sẵn có trong phạm vi này nên chỉ thêm probe và tài liệu, không sửa runtime, mô phỏng, asset, sảnh hoặc mốc online.

```bash
node prototypes/sky-artillery/tools/build-pixel-offline.mjs prototypes/sky-artillery /tmp/phao-dai-gio-22h.html
SKY_JSDOM=/absolute/path/to/jsdom/lib/api.js node prototypes/sky-artillery/tools/verify-lesson-terminal-restart-22h.cjs /tmp/phao-dai-gio-22h.html
```

JSDOM chạy script thật trong HTML: click có focus và `detail=0`/1 mô phỏng bàn phím/chuột, không chứng minh hành vi Enter/Space gốc của trình duyệt, trình đọc màn hình, thiết bị, GPU hay nghiệm thu 4/5 người mới. Bước tiếp: mở đúng gói trên trình duyệt thật và dùng Enter/Space để xác nhận một lần chuyển focus, rồi chỉnh góc/bắn bằng bàn phím.
