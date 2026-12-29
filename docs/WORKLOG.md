# Nhật ký công việc

[Bản trước](archive/WORKLOG-2026-12-15-before-ty-phu.md).

## 29/12/2026 · Đánh giá sảnh và kế hoạch mobile dọc

29/12 · claude/project-thread-8hcnlb · Đánh giá 29 game và launcher trên main 08c5fd3 để chuyển hướng mobile dọc, social, đối kháng. Build production, mở cả 29 game ở khung 390×844 cảm ứng giả lập, chụp menu và màn chơi đầu; không lỗi trang. Đề xuất: vỏ sảnh mới trong cùng repo, giữ 8 game đối kháng làm trụ cột, sửa lớn 4, kệ chơi đơn 6, cất kho 11 (không xoá code). Kế hoạch G0–G5 và 6 quyết định chờ chủ dự án ở [tài liệu](https://claude.ai/artifact/DDRhyhrCtojUzrGJ8LiSuy). Chưa thử máy thật, chưa thử online hai tài khoản, chưa đổi mã nguồn. Studio Producer, UX Designer; không dùng Graphify vì không truy vấn quan hệ code.

29/12 · claude/project-thread-8hcnlb · Chủ dự án đổi hướng: app native Android và iOS, sảnh social quốc tế có kết bạn, mời PK, chat, quà tặng, IAP; lọc game thuần Việt; gom server một chỗ; có thể dựng lại game. Viết lại kế hoạch trong cùng tài liệu: tham khảo Plato và Yalla Ludo (trang App Store), đề xuất vỏ React Native + game trong khung canvas + Nakama trên VPS, 7 game ra mắt, lộ trình P0–P4, 8 quyết định chờ. Đã đọc App Store Review Guidelines mục 1.2, 3.1.1, 4.2, 4.7, 4.8, 5.1.1; chưa đọc lại chính sách Google Play. Chưa đổi mã nguồn, chưa thử kỹ thuật. Studio Producer, Technical Director.

29/12 · claude/project-thread-8hcnlb · Chủ dự án đồng ý hướng app native; chốt vỏ React Native và tài khoản store cá nhân trước, server còn cân nhắc chi phí. Thêm ba tab vào tài liệu: kế hoạch A đến Z (11 mảng việc và lịch 14 ngày P0), đánh giá polish hay làm lại từng game, 26 ý tưởng game PK và co-op. Đánh giá dựa trên cấu trúc mã: luật tách riêng và có test ở Duel, Battleship, Tank, Sky; giao diện cờ là tệp React đơn 53–67 kB; Boom Buddies là runtime.js 571 kB đã đóng gói; Tỷ Phú là Godot WASM. Kết luận giữ luật và test, làm lại hiển thị; làm lại toàn bộ Tỷ Phú và Boom Buddies. Chưa đổi mã nguồn. Studio Producer, Technical Director, Game Designer.

## 16/12/2026 · [Cờ Tỷ Phú Online](ty-phu/LAUNCHER.md) · TP-L1

16/12 · codex/ty-phu-reconnect-60 · rooms.ts chờ 60 giây, chỉ tung, bỏ mua và hết lượt. Nợ chờ chủ ghế. Qua lint, SQLite và phòng 4 Khách cục bộ. Đã duyệt triển khai sau CI.

16/12 · codex/ty-phu-65-verification · #65 merge main c83585f sau CI #136 4/4. Netlify 1280 và 390 px qua phòng hai người, đồng bộ, nối lại ghế 2 và một nhãn.

16/12 · codex/ty-phu-four-seat-qa · Hai phòng 4 Khách qua nối lại. Sau 15 giây máy có thể xây nhà và hết lượt. Chưa thử máy thật. Studio QA Lead, Graphify Rooms sâu 1 budget 700.

codex/ty-phu-online từ 606a0b1 tích hợp TyPhu_Online 5d69741. src/games/ty-phu-online và vendor/ty-phu-online đưa bàn Godot, đấu máy, chơi chung và phòng riêng vào ArcadeX. Tách bản lưu theo hồ sơ và chỉ tải WASM khi mở game. Qua lint, build ra thư mục riêng vì dist/.vite bị khóa, test:bundle (299,6 kB gzip ban đầu), test:full-release và test:ty-phu. HTTP 4 ghế qua 30 vòng, 382 hành động và 4 lần mở lại SQLite. Chrome 3/3 qua tạm dừng, lưu, đổi hồ sơ, vào phòng, đồng bộ và nối lại. Đã merge và phát hành chế độ chơi trên cùng thiết bị. Railway đã chạy, chưa thử máy thật.

16/12 · codex/ty-phu-online sửa [PR #64](https://github.com/ducpham2806/Arcade-x/pull/64) sau CI #130. Tách id.ts khỏi phần nạp React. Godot giảm tải khi vẽ bằng phần mềm, giữ cấu hình GPU. Qua test:artwork, lint, build, HTTP 4 ghế và 3/3 ca SwiftShader. CI #131 qua ty_phu và test:fast. Bổ sung nhận diện gói vào bundled-game-ids và thử bắt đầu ván trong all-games sau lỗi danh sách. Smoke riêng qua trên Chrome, CI #132 đã qua.

## 12/12/2026 · Snake SN-R1a

codex/snake-mobile-resume từ 566bb2d thêm kiểm thử trong tests/snake/catalog-player.browser.ts. Chromium 390×844 mô phỏng pagehide/pageshow khi giữ joystick và Dash. Game nhả cả hai, dừng đến khi bấm Tiếp tục, giữ cùng phiên và nhận lại hai ngón. TypeScript và 5/5 ca catalog-player qua. Netlify Khách kiểm giao diện dừng và tiếp tục. Chưa thử chuyển ứng dụng trên điện thoại thật.

## 12/12/2026 · Tài khoản khách và Snake Legend

codex/launcher-guest-auth đã merge [#59](https://github.com/ducpham2806/Arcade-x/pull/59) vào main tại 566bb2d sau [CI #123](https://github.com/ducpham2806/Arcade-x/actions/runs/48984916871). Netlify ở 320, 390 và 1280 px mở đúng Đăng nhập, Đăng ký và hồ sơ Khách. Thẻ Snake hiện 20 màn chính và 6 Đường thử. Chưa gửi biểu mẫu thật. [Bản trước](archive/WORKLOG-2026-12-12-before-snake-resume.md).
