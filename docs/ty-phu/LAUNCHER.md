# Cờ Tỷ Phú Online · TP-L1

16/12/2026 · `codex/ty-phu-online` từ main `606a0b1`. Bản tích hợp dùng [TyPhu_Online tại 5d69741](https://github.com/ducpham2806/TyPhu_Online/tree/5d69741195af3b1cebbb152f94ec6940eec59122). Chủ dự án cho phép đưa phần mã và tài nguyên cần thiết vào ArcadeX. Launcher kết nối máy chủ phòng Railway từ PR #65.

## Chơi và kiểm tra

- Dùng Node 24 và `npm run dev`. Mở **Cờ Tỷ Phú Online** từ thư viện. Cần WebGL 2. Lần đầu mở game tải Godot, khoảng 10 MB nếu máy chủ nén gzip. Sảnh không tải trước WASM.
- Bản dev có API phòng cục bộ dùng SQLite trong bộ nhớ. Mở hai phiên trình duyệt, chọn Chơi online, tạo phòng rồi nhập mã 6 ký tự ở phiên còn lại. Chủ phòng chọn số máy và bắt đầu. Khi mất mạng, giữ nguyên tab để khôi phục ghế. Nút tạm dừng của launcher khóa điều khiển và ngắt tiếng trên máy đó. Phòng online vẫn chạy.
- `npm run test:ty-phu` kiểm HTTP bốn ghế, khởi động lại với SQLite tạm, giới hạn nguồn truy cập và Playwright Chrome qua launcher. Chế độ kiểm thử dùng phòng nội bộ. Chạy thêm `npm run lint`, `npm run build`, `npm run test:bundle` và `npm run test:full-release`.

## Thành phần

Thẻ game và iframe cùng nguồn ở `src/games/ty-phu-online/`. Biểu tượng SVG và ảnh bàn cờ từ game ở `public/ty-phu/`. Mỗi hồ sơ có khóa riêng cho âm thanh và ván cục bộ. Khóa ghế trong sessionStorage tách theo hồ sơ và máy chủ. Không gửi điểm, không thưởng, không đồng bộ ván lên Supabase. Chưa hỗ trợ tải gói chơi khi mất Internet.

`scripts/ty-phu-launcher.ts` dựng gói dưới `standalone/ty-phu-online/`. Mã nguồn và gói Web xuất sẵn từ Godot 4.7.2 ở `vendor/ty-phu-online/`. Khi sửa cảnh, dùng Godot và Web export templates cùng phiên bản, chạy `node scripts/export-web.ts` từ thư mục này. Không sửa tay gói nén hoặc thư mục sinh `web-build`. Giữ liên kết [giấy phép Godot](https://godotengine.org/license/) trong cài đặt.

## Máy chủ khi có phê duyệt triển khai

Chạy trong `vendor/ty-phu-online/` với Node 24. Dựng bằng `node scripts/prepare-cloud.mjs`, khởi động bằng `node scripts/serve.mjs`. Dùng một tiến trình cho mỗi tệp SQLite. Đặt `TYPHU_HOST=0.0.0.0`, dùng `PORT` do nền tảng cấp và `TYPHU_DB` trỏ đến tệp trên ổ lưu bền vững. Đặt `TYPHU_ALLOWED_ORIGIN` bằng origin HTTPS chính xác của launcher, không kèm đường dẫn. Kiểm `GET /api/version` trả `typhu-p3-db`.

Chỉ sau khi máy chủ hoạt động mới đặt `VITE_TYPHU_ROOM_ORIGIN` bằng origin HTTPS của máy chủ và build lại launcher. Khi thiếu biến này, bản tĩnh cho đấu máy và chơi chung thiết bị, ẩn nút tạo phòng. Trước mở công khai cần kiểm hai thiết bị, kết nối lại và giữ ván qua lần khởi động lại. Chưa kiểm điện thoại thật.


## Kiểm tra lại PR #64 · 16/12/2026

16/12 · codex/ty-phu-online sửa [PR #64](https://github.com/ducpham2806/Arcade-x/pull/64) sau CI #130. Tách id.ts khỏi phần nạp React. Godot giảm tải khi vẽ bằng phần mềm, giữ cấu hình GPU. Qua test:artwork, lint, build, HTTP 4 ghế và 3/3 ca SwiftShader. Chờ CI Linux. Bản chạy phần mềm giới hạn DPR ở 1, bỏ bóng động và MSAA, giảm số lượt vẽ khi chờ. Godot 4.7.2 xuất lại bằng scripts/export-web.ts. Chrome SwiftShader qua 3 ca trong 1,8 phút. HTTP qua 30 vòng, 355 hành động. Giữ nguyên thời gian chờ và điều kiện kiểm tra. Trên Windows, test DOM phụ thuộc LF, test thuê bao vướng đường dẫn ổ đĩa, Battleship, Duel và Dungeon dùng /tmp. Cần đối chiếu CI Linux.

## 16/12/2026 · codex/ty-phu-64-verification

[CI #132](https://github.com/ducpham2806/Arcade-x/actions/runs/49729947628) qua 4/4 job, 29/29 game và 58/58 ca chuyển động. [PR #64](https://github.com/ducpham2806/Arcade-x/pull/64) đã merge main 41689f4. Chrome Khách trên [Netlify](https://arcade-x.netlify.app/) mở bàn hai người, tung 2 + 6 đến Nam Định, thoát, tải lại và tiếp tục đúng trạng thái mua đất. Đối chiếu bản lưu và giao diện 1280×860, 390×844. Không có lỗi JavaScript chưa xử lý. Có hai nhãn Netlify ở đáy. Phòng online ẩn, chưa triển khai Railway hoặc kiểm máy thật.

## 16/12/2026 · codex/ty-phu-railway

Đã duyệt triển khai. Chạy node vendor/ty-phu-online/scripts/package-room.mjs từ repo. Thư mục tạm trả về chỉ chứa Dockerfile Node 24, railway.toml và bảy tệp máy chủ. Dùng thư mục này làm gốc triển khai. Gắn volume /data, một replica, đặt TYPHU_ALLOWED_ORIGIN=https://arcade-x.netlify.app. Kiểm /api/version và CORS trước khi đặt VITE_TYPHU_ROOM_ORIGIN trên Netlify.

Launcher dùng srcDoc chứa mẫu HTML tĩnh tin cậy để chỉ trang ngoài nhận nhãn. Qua tsc, build, smoke mở ván, test:ty-phu 4 ghế 30 vòng 352 thao tác và 3/3 Chromium. Chạy Node từ gói riêng, qua CORS, tạo phòng, vào phòng và khôi phục ghế 2 sau khởi động lại. Chờ kiểm trên Railway và Netlify.

CI #134 qua ty_phu nhưng esbuild của test:fast không đọc HTML ?raw. Chuyển đọc mẫu vào plugin scripts/ty-phu-launcher.ts. Với image Node 24, kiểm SHA-256 bảy tệp từ 41689f4 trước chạy, lưu cache riêng trong /data. Đã đối chiếu hash với GitHub.

16/12 · [Railway](https://typhu-online-production.up.railway.app/api/version) đã online qua dashboard, image node:24-alpine, /data/rooms.sqlite, cổng 8080, healthcheck /api/version, một replica. Startup tải bảy file từ main 41689f4 vào /data/api-<SHA> lần đầu, kiểm hash mỗi lần chạy rồi mới import. Đổi mã server cần cập nhật SHA và hash hoặc triển khai gói riêng. Không tự cập nhật từ main. Trial còn 29 ngày hoặc 5 USD ở thời điểm kiểm.

PR #65 đặt VITE_TYPHU_ROOM_ORIGIN trong context production của netlify.toml. TypeScript, build và test:ty-phu qua, 372 thao tác và 3/3 Chromium sau sửa plugin. Phục vụ asset build cục bộ cho hai Chrome 1280 và 390 px tại origin launcher, gọi API Railway thật. Qua tạo, vào, tung, đồng bộ, ngắt kết nối và thoát mở lại đúng ghế 2 revision 1. Chưa xác nhận bản Netlify mới hay khởi động lại Railway.

## 16/12/2026 · codex/ty-phu-65-verification

[PR #65](https://github.com/ducpham2806/Arcade-x/pull/65) merge main c83585f sau [CI #136](https://github.com/ducpham2806/Arcade-x/actions/runs/49738241139) qua 4/4. Trước phát hành, Railway khởi động lại, kiểm tra sau 3 phút giữ đúng trạng thái và ghế 2.

Kiểm [Netlify công khai](https://arcade-x.netlify.app/) bằng hai phiên Chrome sạch, tắt service worker, không dùng asset cục bộ. Hai ghế cùng thấy Người 1 tung 4 + 6 đến Trạm tạm giữ, mỗi người 20.000 xu. Phiên thứ hai mất mạng, nối lại, thoát rồi mở lại vẫn đúng ghế 2 và revision 1. Qua 35 phản hồi API thành công, không lỗi JavaScript chưa xử lý. Đếm trên các frame và xem ảnh 1280×860, 390×844, mỗi màn chỉ còn một nhãn Powered by Netlify. Chưa kiểm điện thoại thật. Studio QA Lead, không đổi mã hay graph.

## 16/12/2026 · codex/ty-phu-four-seat-qa · Netlify main c83585f

Hai ván trên launcher công khai, mỗi ván bốn phiên Chrome Khách độc lập 1000×740 và 390×844, không thêm máy. Thao tác bằng giao diện, ngắt mạng từng phiên qua Playwright. Đối chiếu phản hồi Railway, số ghế, lượt, tiền mặt và bảng tài sản. Không đóng tab, không bấm Rời phòng.

- Ván 1, Người 3 mua Thái Bình 1.900 xu. Sau khoảng 6 giây vẫn đúng lượt, 18.100 xu và đất cấp 0. Khi mất mạng quá 15 giây, phép kiểm đòi trạng thái bất biến báo sai khác. Máy xây cấp 1 hết 800 xu rồi chuyển lượt sang Người 4, số dư 17.300 xu.
- Ván 2, Người 3 mua Ga Hà Nội còn 17.500 xu. Người 4 mua Ninh Bình còn 18.500 xu, nối lại sau khoảng 6 giây giữ nguyên lượt và đất. Sau lần ngắt dài, đối chiếu toàn bộ trạng thái với ba phiên còn lại và tính lại bằng decide/apply. Máy xây Ninh Bình một cấp rồi hết lượt, còn 17.700 xu và chuyển sang Người 1.
- Ngắt Người 4 thêm 19 giây trong lượt Người 1, nối lại rồi thoát game và mở lại cùng tab. Giữ nguyên trạng thái phiên bản 7, đất và tiền cả bốn người. Người 1 tung tiếp, bốn máy đồng bộ phiên bản 8. Không lỗi JavaScript chưa xử lý. Chưa thử điện thoại thật hay mạng di động thực tế.

Studio QA Lead, Graphify vendor/ty-phu-online/scripts 61 nút 89 cạnh, Rooms sâu 1 budget 700, đối chiếu tick, request, policy.ts và giao diện. Không sửa logic.

## 16/12/2026 · codex/ty-phu-reconnect-60

Mất liên lạc 15 giây thì ghế hiện mất mạng. Sau 60 giây từ lần liên lạc hợp lệ cuối, máy có thể tung xúc xắc, bỏ qua mua và kết thúc lượt. Tiền thuê, thẻ và các khoản bắt buộc theo luật vẫn áp dụng. Nếu cần thanh lý để trả nợ, ván chờ chính người chơi xử lý. Nối lại bằng đúng tab. Xác nhận Rời phòng là nhường ghế vĩnh viễn cho máy chơi bình thường. Khi Railway khởi động lại, cửa sổ 60 giây bắt đầu từ lần nối lại đầu tiên của phòng.

Qua lint và room-reconnect.ts dùng SQLite với 4 ghế, kiểm 59.999 và 60.000 ms, đồng hồ đặt lại khi nối lại, xử lý mua, quản lý, nợ, khởi động lại và rời hẳn. Thử 4 phiên Chrome cục bộ, Người 3 mua Nam Định, còn 18.300 xu, giữ nguyên sau 53 giây, quá hạn chuyển lượt mà không xây nhà. Chưa kiểm thiết bị thật.
