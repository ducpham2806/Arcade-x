# Pháo Đài Gió · Học chơi ba bước · 03/12/2026

Nhánh `codex/sky-artillery-guided-course` từ `4cc3559`. Khép phần hướng dẫn góc/lực → đọc gió → dùng công cụ hợp địa hình trong mục 1 của [kế hoạch](PLAN-v0.2.md). Studio Game Designer, Game UI/UX, QA & Playtest; vai trò Designer và QA Lead. Graphify AST prototype trước sửa: `startDrill`/`renderDrill`/`playShot`, sâu 1. Sau sửa: `createBasicMatch`/`judgeBasicLesson`, budget 1.000, sâu 1, 454 nút/1.182 cạnh.

## Luồng chơi và tiêu chí

Trong **Luyện bắn**, chọn **Học chơi · 3 bước** ở khối bài tập. Đây là lựa chọn tự nguyện, không khóa 1v1, phòng chờ hoặc online.

| Bước | Người chơi làm gì | Khi nào đạt |
| --- | --- | --- |
| Góc và lực | Từ 45°/55%, tăng lực rồi bấm Bắn | Phát bắn thực sự trúng bia sau khi đổi góc hoặc lực; gợi ý 45°/65% |
| Đọc gió ngang | 45°/65%, quan sát gió phải 2 và đường xanh không có gió ngang | Kết quả trúng/trượt khác khi mô phỏng lại cùng góc/lực, chỉ bỏ gió ngang và giữ cột khí |
| Phá mái mở đường | Trên Bến Mây Vỡ, chọn Bình Xung Mây, bắn 27°/93% | Phát thực tế dùng Bình Xung Mây và phá mái trái; vẫn tiêu hao một trong hai viên |

Gợi ý được kiểm bằng engine hiện tại, không đổi số liệu vũ khí. Không có bot bắn trong ba bài cơ bản. Sai thì hiện lý do và **Thử lại bài** đưa bia/mái/đạn về đúng trạng thái ban đầu. Qua bài mới có **Bài tiếp theo**. Hoàn thành mở **Đấu thử với bot**, bắt đầu trận Dễ trên Xưởng Mái Nổi với Bình Xung Mây phụ cho cả hai bên. Bot dùng luật có sẵn.

Lưu số bước đã đạt (0–3) bằng khóa có phiên bản `arcadex.sky-artillery.basic-course-v1` trong `localStorage`. Tải lại chỉ hiện **Học tiếp**, không tự bắt người chơi vào bài. Không lưu phát đang bay. Hoàn thành có thể ôn lại từ đầu. Dữ liệu sai hoặc ngoài phạm vi về 0; storage bị chặn thì vẫn học được trong phiên. Không nối tài khoản, điểm, thưởng hoặc rank.

Vào trận online xóa trạng thái bài đang chơi, giữ tiến độ đã đạt. Rời online vẫn học tiếp được. Sáu bài hiệu ứng, luyện tự do và hai bài so cột khí/gió cũ giữ nguyên.

## Kiểm chứng

- 108/108 module Node/jsdom: thêm kết quả bắn đúng/sai, so gió cùng thông số, phá mái và trả đạn khi thử lại, dữ liệu tiến độ không hợp lệ.
- 3/3 WebKit headless: hoàn thành khóa khi tắt mạng, thử sai/làm lại, sang bot và đến lượt kế tiếp; tải lại tiếp đúng bài; toàn khóa sáu hiệu ứng cũ.
- Chromium qua 24/24 ca cục bộ/HTML offline và 25/25 ca online, gồm 1v1–4v4. VFX mặc định, màn dọc 320×568/390×844 và ngang 667×375/844×390 qua. Ca online mới kiểm bắt đầu từ bài đang học, bắn đồng bộ hai máy rồi rời phòng, tiến độ học giữ nguyên.
- HTML sinh hai lần giống byte: 269.984 byte, 35 PNG, không tài nguyên ngoài. Năm script `verify-*.cjs` qua: focus, bàn phím, dự báo, lịch sử và phản hồi bắn trượt.
- Ảnh runtime đã xem: `/workspace/sky-artillery-qa/course-complete-320.png`; dấu nguồn SHA-256 ở `GUIDED-COURSE-STAMP.md` cùng thư mục. Hai ca khóa cơ bản được kiểm lại trên cả Chromium/WebKit sau sửa nhãn chế độ của bài phá mái. Log tại `/tmp/sky-course-{modules,browser,online,webkit}.log` trên máy hiện tại.

## Giới hạn và bước tiếp

Đây là kiểm kỹ thuật tự động, chưa phải bằng chứng 4/5 người mới tự hiểu cách bắn trong 30 giây. Cần người mới thử vị trí nút Học chơi, độ rõ lời hướng dẫn và bước đọc gió; kiểm thao tác trên Android/iOS thật. Nghiệm thu beta, di chuyển/chọn chỗ đứng theo mục 2, tích hợp launcher và hạ tầng phát hành vẫn cần hoàn thiện theo lộ trình. Chưa merge `main` hoặc triển khai production.
