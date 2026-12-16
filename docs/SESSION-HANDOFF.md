# Bàn giao · 16/12/2026

## 16/12/2026 · [Cờ Tỷ Phú Online](ty-phu/LAUNCHER.md) · TP-L1

16/12 · codex/ty-phu-railway · Nhúng srcDoc, đóng gói API. Qua build, smoke, 3/3 Chrome và khôi phục SQLite cục bộ. Railway live. Build thử nối lại ghế 2. Chờ Netlify.

16/12 · codex/ty-phu-64-verification · #64 merge main 41689f4 sau CI #132 qua 4/4. Netlify Chrome 1280 và 390 px khôi phục đúng Người 1, Nam Định, 20.000 xu, chờ mua đất. Hai nhãn Netlify ở đáy. Kiểm thử giao diện, không đổi mã hay graph.

codex/ty-phu-online từ 606a0b1 tích hợp TyPhu_Online 5d69741. src/games/ty-phu-online và vendor/ty-phu-online đưa bàn Godot, đấu máy, chơi chung và phòng riêng vào ArcadeX. Tách bản lưu theo hồ sơ và chỉ tải WASM khi mở game.

Qua lint, build ra thư mục riêng vì dist/.vite bị khóa, test:bundle (299,6 kB gzip ban đầu), test:full-release và test:ty-phu. HTTP 4 ghế qua 30 vòng, 382 hành động và 4 lần mở lại SQLite. Chrome 3/3 qua tạm dừng, lưu, đổi hồ sơ, vào phòng, đồng bộ và nối lại. Đã thử cục bộ bản tĩnh và máy chủ phòng khác cổng. Đã merge và phát hành chế độ chơi trên cùng thiết bị. Railway đã chạy, chưa thử máy thật. Bản tĩnh ẩn phòng khi thiếu VITE_TYPHU_ROOM_ORIGIN. Railway đã chạy. Studio Release Manager, QA Lead. Graphify scripts 61/89 createRoomApi, web 74/179 roomClient, sâu 1, budget 700.

16/12 · codex/ty-phu-online sửa [PR #64](https://github.com/ducpham2806/Arcade-x/pull/64) sau CI #130. Tách id.ts khỏi phần nạp React. Godot giảm tải khi vẽ bằng phần mềm, giữ cấu hình GPU. Qua test:artwork, lint, build, HTTP 4 ghế và 3/3 ca SwiftShader. CI #131 qua ty_phu và test:fast. Bổ sung nhận diện gói vào bundled-game-ids và thử bắt đầu ván trong all-games sau lỗi danh sách. Smoke riêng qua trên Chrome, CI #132 đã qua. Trên Windows test:fast vướng CRLF, đường dẫn ổ đĩa và /tmp. Không sửa các suite ngoài phạm vi.

Studio Game QA & Playtest, QA Lead. Graphify AST src/launcher 88 nút/169 cạnh, parseCatalog và vendor/ty-phu-online/web 74 nút/179 cạnh sau cập nhật, resize, sâu 1 budget 800. Đối chiếu registry, repository, app.js, Table.gd và API Node. [Bàn giao trước](archive/SESSION-HANDOFF-2026-12-15-before-ty-phu.md).

Snake #61–#63 đang ở nhánh riêng. #61 kiểm âm thanh, #62 sửa xoay ngang, #63 đo khung hình. Chờ máy thật và duyệt merge.

## Launcher · 12/12/2026

codex/launcher-guest-auth đã merge [#59](https://github.com/ducpham2806/Arcade-x/pull/59) vào main tại 566bb2d sau [CI #123](https://github.com/ducpham2806/Arcade-x/actions/runs/48984916871). Netlify ở 320, 390 và 1280 px mở đúng Đăng nhập, Đăng ký và hồ sơ Khách. Thẻ Snake hiện 20 màn chính và 6 Đường thử. Chưa gửi biểu mẫu thật. [Bàn giao trước](archive/SESSION-HANDOFF-2026-12-12-before-snake-resume.md).

[Pháo Đài Gió #58](https://github.com/ducpham2806/Arcade-x/pull/58) đã lên Netlify sau CI #121. Render Free phục vụ API phòng riêng. [Bàn giao trước](archive/SESSION-HANDOFF-2026-12-12-before-guest-header.md).
