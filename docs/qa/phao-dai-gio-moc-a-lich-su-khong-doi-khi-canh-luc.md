# Pháo Đài Gió · Mốc A · Lịch sử giữ nguyên khi canh lực

- 07h ICT 04/12/2026. Nền `6ec41b3284c1b11df2a98d70176e1c6fad6e4d11`, tree `5d36f5e282a95cb1e8fc270c9da4498394997c97`. Luyện bắn tại Xưởng Mái Nổi.
- Sau một phát đã chốt, người chơi có thể bật hoặc tắt Đường đã bay. Giữ Space chỉ đổi đường dự kiến của phát tiếp theo: lịch sử giữ đúng đường/cờ bật/tắt, gió của phát trước và tóm tắt cũ. Trong lúc giữ, nút lịch sử bị khóa và kích hoạt DOM muộn cũng không đổi cờ.
- Esc trả đường dự kiến cũ và mở lại nút lịch sử; nhả Space cũ không bắn. Phát mới chủ động mới thay lịch sử một lần; khi đang bay vẫn ghi gió của phát trước, sau khi chốt cập nhật cho phát mới. Kiểm HTML nguồn và HTML offline, hai trạng thái lịch sử, hai chế độ chuyển động.
- Studio Master Router → Input Systems/UI/UX/QA. Graphify CLI chưa có; đối chiếu hẹp `activeAim/drawArena → renderPathHistory → cancelCharge/shot`. Đối chứng bỏ chốt `charge` trong handler bật/tắt lịch sử; bản vận hành và raster giữ nguyên.

## Kết quả

- Bản thật **8/8**; đối chứng bỏ chốt handler **0/8**, chỉ sai ở kích hoạt lịch sử trong khi canh. Bộ kiểm prototype **186/186**, không bỏ ca. Chạy riêng `node --test prototypes/sky-artillery/history-charge-isolation.test.mjs` với JSDOM.
- HTML khớp byte baseline `8d42b211448cea273a5b4565929b6c8ca3986b759cd35038d2dce9137a195706`, runtime và 33 PNG nguyên byte. Đây là QA DOM/RAF và nhập liệu mô phỏng; chưa thử thiết bị/người mới hoặc mở Mốc B, chưa commit/merge/deploy trong lane này.
