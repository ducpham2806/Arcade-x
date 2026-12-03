# Pháo Đài Gió · Tổng kết online · 03/12/2026

Nhánh `codex/sky-artillery-match-summary`, từ `f66f7cc`. Phạm vi: bảng kết quả của trận online hiện tại từ 1v1 đến 4v4. Không đổi luật đấu, offline, VFX, thưởng hoặc catalog. Chưa merge/deploy production.

## Cách thử

Chạy `node prototypes/sky-artillery/online-server.mjs`, vào phòng bằng hai hoặc tám phiên trình duyệt độc lập. Chơi hết trận rồi mở **Phòng online → Tổng kết trận**. Hai bảng đội hiện tên, số phát, sát thương đạn, số pháo hạ và thời lượng. Trên màn thấp, cuộn nội dung để xem đội thứ hai; Đấu lại/Rời phòng ở footer cố định. Tải lại trong cùng phiên vẫn nhận bảng từ máy chủ. Đấu lại đưa cả phòng về sảnh và xóa bảng cũ.

## Hợp đồng số liệu

- Máy chủ bắt đầu đo khi trận thực sự mở lượt đầu, dừng ở lần xử lý kết thúc trận. Bao gồm chờ lượt, đạn bay và mất kết nối trong trận; không bao gồm đếm ngược/sảnh/thời gian ngồi ở kết quả. Dùng thời gian máy chủ, không phải đồng hồ trình duyệt.
- Chỉ lệnh bắn được chấp nhận mới tăng số phát. Lệnh sai lượt, sai dữ liệu và lệnh đã nhận có cùng mã không tăng lại. Hết giờ không tính là phát bắn.
- Sát thương lấy từ `lastShot.damage` đã giải quyết giáp, tăng sát thương và giới hạn HP; bao gồm đạn vùng. Không lấy chênh lệch tổng HP, nên hồi máu hoặc Tàn Hồng không bị gán nhầm cho đạn.
- Hạ chỉ tăng khi đạn có sát thương đưa mục tiêu còn 0 HP. Bỏ cuộc không cấp thành tích cho người khác.
- Tên lấy từ hồ sơ đã khóa khi vào trận, giữ dòng của ghế đã rời. Trình duyệt dùng `textContent` cho tên. Không sắp xếp/rank hay cấp phần thưởng.
- Snapshot tổng kết chỉ hiện khi trận đã kết thúc. Máy chủ thử giữ trong RAM cùng phòng; không có lịch sử tài khoản và không giữ qua khởi động lại server. Một người bấm Đấu lại vẫn đưa cả phòng về sảnh theo luật hiện có.

## Kiểm chứng

Studio: Game UI/UX, QA & Playtest; vai trò QA Lead. Graphify AST scope `prototypes/sky-artillery`, 462 nút/1231 cạnh. Query `createOnlineService`, depth 1, budget 900; output cạnh vượt budget, đọc thêm nguồn hẹp của `finish`/`command`/`view` và `render`. Seed `finish` đơn lẻ trùng tên helper test nên không dùng để kết luận. Graph cập nhật sau sửa nguồn.

- **115/115 module** qua (`/tmp/sky-summary-modules.log`), gồm replay lệnh, overkill 102 chỉ ghi 100 HP, hạ đúng 1 pháo, snapshot giống nhau, thời lượng dừng, đấu lại về 0, bỏ cuộc không ghi hạ, Tàn Hồng không tăng sát thương đạn. Ma trận 3v3/4v4 × riêng/ghép nhanh kết thúc bốn vòng bằng timeout, thống kê đều 0 và thời lượng theo đồng hồ giả chính xác.
- **Chromium 1v1**: hai phiên chơi trận thật bằng UI, mất mạng/nối lại, kết quả 3 phát/100 sát thương/1 hạ so với 2/68/0, tải lại giữ bảng và thời lượng, đấu lại đổi đội mở màn. Log `/tmp/sky-summary-browser-final.log`.
- **Chromium 4v4**: tám phiên, Bến Mây Vỡ, đủ 32 phát đến trần bốn vòng. Mỗi ghế 4 phát, Lá 1 gây 34 HP, các ghế còn lại 0. Bảng đủ tám tên; không tràn ngang tại 320×568, cuộn được đến ghế 8 và footer vẫn trong viewport. Log `/tmp/sky-summary-4v4-final.log`.
- **WebKit 1v1**: cùng luồng kết thúc/tải lại/đấu lại qua (`/tmp/sky-summary-webkit.log`). Chạy trước lần chỉnh độ rộng cột cuối; CSS cuối được quan sát trên Chromium.
- **HTML offline** đóng gói 35 PNG, 275.392 byte; năm script `verify-*.cjs` qua. Không chạy lại toàn bộ 27 ca online hoặc 25 ca cục bộ vì thay đổi nằm ở bảng kết quả online; module hồi quy được chạy đủ.
- Bằng chứng ngoài Git ở `/workspace/sky-artillery-qa/`: `match-summary-320.png`, `match-summary-4v4-320.png`, `match-summary-4v4-bottom-320.png`; dấu nguồn trong `MATCH-SUMMARY-STAMP.md`.

Ca trình duyệt đầu thất bại do test bấm nút nằm sau dialog sau reload: URL mời đã tự mở dialog. Sửa test để kiểm dialog đang mở, không dùng force click và không bỏ assertion. Ảnh đầu có cột Sát thương bị ngắt giữa chữ; đã tăng độ rộng cột và chụp lại với animation ổn định.

Small check: mở game không lỗi trang; bắn/đấu lại phản hồi; giữ thuật ngữ tiếng Việt; bảng dùng chữ/số, không thêm emoji làm art. **Chưa chơi thử bởi người thật**. Còn đo 20 trận 4v4 với người, Android/iOS thật, cân bằng di chuyển, xác nhận hạ tầng và gate launcher trước phát hành. Số liệu tự động không thay nghiệm thu này.
