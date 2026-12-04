# Pháo Đài Gió · Bản thử

Sân tập, 1v1 chuyền máy và đấu bot chạy offline. Máy chủ Node thử nghiệm có phòng riêng và ghép nhanh từ 1v1 đến 4v4. [Mục tiêu và giới hạn](../../docs/sky-artillery/PLAN-v0.2.md).

## Chơi online

- Chạy `node prototypes/sky-artillery/online-server.mjs` rồi mở `http://127.0.0.1:3000/` trong hai phiên trình duyệt độc lập.
- Chọn **Online → Tạo phòng** ở phiên thứ nhất. Mở link mời hoặc nhập mã trong phiên còn lại. Mỗi người chọn một **Vũ khí phụ**, rồi bấm **Sẵn sàng** để chủ phòng **Vào trận**.
- Trong **Online → Hồ sơ trận**, nhập tên, chọn màu vệt đạn, phối **Tủ đồ** và lưu. Đổi trong phòng sẽ yêu cầu người đổi bấm **Sẵn sàng** lại. [Cách thử](../../docs/sky-artillery/WARDROBE-QA.md).
- Chủ phòng riêng có thể đổi **Bản đồ**, **Gió ngang** và **Cỡ phòng**. Đổi một mục sẽ yêu cầu cả phòng xác nhận sẵn sàng lại. Ghép nhanh dùng gió chuẩn ở Xưởng Mái Nổi. [Dự báo gió](../../docs/sky-artillery/WIND-FORECAST-QA.md).
- Thử **phòng riêng 4v4** bằng tám phiên trình duyệt độc lập. Chủ phòng chọn **Cỡ phòng riêng → 4v4**, tạo phòng rồi gửi link cho bảy người. Đủ tám người **Sẵn sàng** thì vào trận. [Kịch bản online](../../docs/sky-artillery/ONLINE-FORMATS-QA.md).
- Để thử **Ghép nhanh**, chọn vũ khí, mở **Cỡ ghép nhanh**, đánh dấu những cỡ chấp nhận rồi bấm **Ghép nhanh**. Đủ người tương thích thì trận tự bắt đầu. [Kiểm thử hàng chờ](../../docs/sky-artillery/ONLINE-FORMATS-QA.md).
- 2v2–4v4 có tối đa **4 vòng**. Hạ hết pháo đối phương để thắng sớm hoặc dẫn tổng HP khi hết vòng cuối. Hai đội bằng HP sẽ hòa. Người chờ có thể chỉnh góc và lực cho lượt của mình. [Cách thử kết quả](../../docs/sky-artillery/ROUND-LIMIT-QA.md).
- Phiên giữ chỗ 30 giây khi mất kết nối. Khi báo **Nối lại…**, game kiểm máy chủ đã nhận phát bắn chưa trước khi gửi lại. Phòng lưu trong RAM. [Kiểm thử mạng](../../docs/sky-artillery/NETWORK-RECOVERY-QA.md).

Nếu mạng rớt lúc tạo/vào phòng hoặc ghép nhanh, game giữ yêu cầu để xác nhận lại, kể cả sau tải lại trang. Có thể bấm **Hủy yêu cầu** trong lúc chờ. Máy chủ không nhận thêm ghế khi cùng yêu cầu được gửi lại. [QA bước vào online](../../docs/sky-artillery/ENTRY-RECOVERY-QA.md).

Sau trận online, bấm **Phòng online** để xem **Tổng kết trận** theo hai đội. Bảng giữ qua tải lại trang trong cùng phiên phòng; bấm **Đấu lại** sẽ xóa bảng của trận cũ. [Chi tiết](../../docs/sky-artillery/MATCH-SUMMARY-QA.md).

## Lệnh kiểm tra và gói chơi

Node 24, `npm ci`, rồi `npx playwright install chromium` để kiểm trình duyệt. `npm run test:sky-artillery` chạy module, mọi script HTML offline, 27 ca cục bộ và 39 ca online. Runner tự mở/đóng server riêng, không dùng cổng preview đang chơi. Có thể chạy riêng `test:sky-modules`, `test:sky-offline`, `test:sky-browser`, `test:sky-online`.

`npm run build:sky-offline` tạo `test-results/sky-artillery/phao-dai-gio.html`: tải về mở trực tiếp, không cần mạng để học chơi, đấu bot hoặc chuyền máy. CI giữ gói và ảnh trong artifact **sky-artillery-playtest**. Online cần chạy máy chủ Node riêng; bản HTML offline không quảng cáo online.

## Chơi cục bộ
- Bấm **Vũ khí** cạnh **Bắn** để đổi đạn trong lượt. Trong trận qua phòng, mỗi đội có Pháo Hạt Gió và hai phát của vũ khí phụ đã chọn. Vào **1v1** trực tiếp từ **Luyện bắn** để thử mọi vũ khí. Ở Xưởng Mái Nổi lúc gió lặng, thử **45° / 68%** với Bình Xung Mây hoặc **45° / 56%** với Ống Mũi Diều. [Chọn vũ khí](../../docs/sky-artillery/LOADOUT-QA.md).
- Chọn **Luyện bắn → Bài tập hiệu ứng** để tập cả sáu hiệu ứng với Bot Mây. Có gợi ý góc/lực và phản hồi sau mỗi bài. [Các bài và kiểm thử](../../docs/sky-artillery/TRAINING-QA.md).
- Trong 1v1 và đấu bot, nút **Hiệu ứng** cạnh **Bắn** chọn Giáp Tre, Nhựa Lá, Tụ Lực, Rỉ Đồng, Tàn Hồng hoặc Nặng Nòng. Mỗi đội có một lần dùng mỗi loại mỗi trận. Nút **Dùng đạn thường** bỏ lựa chọn trước khi bắn. [Luật và VFX](../../docs/sky-artillery/TACTICS-QA.md).
- Gió, nhân vật, VFX khi bắn và hiệu ứng phòng chờ chạy đầy đủ mặc định, kể cả khi hệ điều hành bật giảm chuyển động. Muốn giảm hiệu ứng riêng trong game, bật **Giảm chuyển động** dưới mục Ngoại hình Lá. Bản web nhớ lựa chọn trong trình duyệt. [QA hiệu ứng](../../docs/sky-artillery/VFX-QA.md).
- Trong **Luyện bắn → Bài tập tự chọn → 3 · Đọc gió ngang**, giữ 45° và 65% rồi bắn hai lần từ đầu lượt. Đường xanh dự báo lúc gió ngang lặng với cùng góc, lực và cột khí.
- Chọn **Phòng chờ** để thử luồng 1v1 trên cùng máy. Có thể đổi đội, xác nhận sẵn sàng cho từng người rồi bấm **Vào trận**. Khi xác nhận thay đổi trong lúc đếm ngược, phòng hủy lần bắt đầu đó.
- Trong **Phòng chờ → Gió ngang**, chọn **Bình lặng** cho 1v1 chuyền máy hoặc đấu bot. Trên sân, **Gió vòng sau** báo trước hướng và độ mạnh.
- Trong **Phòng chờ → Bản đồ**, chọn **Hẻm Cánh Diều** rồi vào trận chuyền máy hoặc đấu bot. Ở lượt mở màn gió lặng, thử 45° / 73%. [Kiểm đường bắn và bản đồ](../../docs/sky-artillery/KITE-RAVINE-QA.md).
- Chọn **Bến Mây Vỡ** trong **Bản đồ** để thử mái chắn. Khi gió lặng, dùng Bình Xung Mây ở 27° / 93% để phá tấm gần bên bắn. [Cách thử và kiểm đồng bộ](../../docs/sky-artillery/CLOUD-PIER-QA.md).
- Để thử sàn sập ở **Bến Mây Vỡ**, chọn **Bulông Tách Mái** cho Đội Lá trong phòng. Bắn ở 45° / 74% ngay lượt đầu để Đội Mây rơi xuống bậc dưới. Lượt kế, Đội Mây dùng **Pháo Hạt Gió** ở 45° / 76% để bắn trúng từ độ cao mới. [Luật và kiểm thử](../../docs/sky-artillery/ROOF-BOLT-QA.md).
- Để chơi một mình, vào **Phòng chờ**, chọn **Dễ** hoặc **Tiêu chuẩn** rồi bấm **Đấu với bot**. Đội Lá đi trước và Bot Mây tự ngắm khi đến lượt. [Kiểm thử bot](../../docs/sky-artillery/BOT-PRACTICE-QA.md).
- Mở bản thường qua máy chủ cục bộ `python3 -m http.server --bind 127.0.0.1 --directory prototypes/sky-artillery 3000`, rồi truy cập `http://127.0.0.1:3000/`.
- Tạo bản HTML mang đi: `node prototypes/sky-artillery/tools/build-pixel-offline.mjs prototypes/sky-artillery /tmp/phao-dai-gio.html`.
- Kiểm module: `SKY_JSDOM=/đường/dẫn/jsdom/lib/api.js node --test prototypes/sky-artillery/*.test.mjs`. Bộ local dùng jsdom 26.1.0 từ môi trường kiểm tách biệt; không đổi dependency ứng dụng. Có thể chạy `SKY_JSDOM=/đường/dẫn/jsdom/lib/api.js node prototypes/sky-artillery/tools/verify-miss-feedback.cjs /tmp/phao-dai-gio.html`.
- Kiểm trình duyệt khi máy chủ đang chạy bằng `node --test prototypes/sky-artillery/tools/verify-browser.mjs`. Mặc định dùng Chromium. Đặt `SKY_BROWSER=webkit` để dùng WebKit. Có thể chọn tệp chạy bằng `PLAYWRIGHT_CHROMIUM_EXECUTABLE` hoặc `PLAYWRIGHT_WEBKIT_EXECUTABLE`.
- Kiểm 1v1 online bằng `node --test prototypes/sky-artillery/tools/verify-online.mjs`. Bộ kiểm tự khởi động máy chủ trên cổng riêng.
- [Kết quả kiểm trình duyệt và kịch bản cho 5 người chơi mới](../../docs/sky-artillery/MILESTONE-A-QA.md).
- Kiểm lượt/gió sau khi chọn sân: dùng cùng `SKY_JSDOM`, chạy `node prototypes/sky-artillery/tools/verify-arena-context.cjs /tmp/phao-dai-gio.html`.
- Kiểm chú thích đường đạn đã bay: dùng cùng `SKY_JSDOM`, chạy `node prototypes/sky-artillery/tools/verify-history-visibility.cjs /tmp/phao-dai-gio.html`.
