# Pháo Đài Gió · Phiếu kiểm phản hồi góc/lực · Mốc A · 03/12/2026 14h

Bản offline dựng từ `9718d35b59fef68410c863eb61cc0ac29d375a72`, là bản thử Xưởng Mái Nổi, không phải tích hợp sảnh. Ba ô số không tự thông báo, nhưng giá trị thanh trượt vẫn cập nhật. Hai thao tác ngoài thanh trượt giữ tiêu điểm ở nút hoặc sân. Vì vậy **chưa biết** người dùng trình đọc màn hình có nghe hoặc tra lại giá trị vừa chỉnh dễ dàng không. Phiếu này không kết luận lỗi và không đổi mã chạy.

## Kiểm DOM trước buổi thử

    node prototypes/sky-artillery/tools/build-pixel-offline.mjs prototypes/sky-artillery /tmp/phao-dai-gio-a.html
    SKY_JSDOM=/duong/dan/jsdom/lib/api.js node prototypes/sky-artillery/tools/verify-aim-feedback-routes.cjs /tmp/phao-dai-gio-a.html

Node 24, JSDOM 26.1.0; bản dựng thực tế **4/4**, SHA-256 HTML `44a5bc93ff8c6e1f0b5b6658e91634876f9e23d79d39f007e698a6e752817d2e`, 33 PNG nhúng. Thanh trượt dùng `stepDown` + sự kiện input vì JSDOM không thực hiện thao tác mặc định của phím; nút dùng kích hoạt tổng hợp. Cả bốn ca giữ nguyên lần bắn, HP, gió, tóm tắt và đường đã bay. Đối chứng riêng bỏ nhận input, giành tiêu điểm từ nút, đảo chiều Down hoặc tắt thông báo hủy: mỗi HTML đối chứng chỉ còn **3/4**, trượt đúng một ca; các đối chứng không đưa vào repo.

## Dành cho buổi QA trình duyệt và trình đọc màn hình đã được duyệt

1. Ghi mã commit/hash HTML, trình duyệt và phiên bản, hệ điều hành, trình đọc màn hình/phiên bản, chế độ điều hướng đang dùng. Trên Mac có thể ghi câu phát qua [bảng phụ đề VoiceOver](https://support.apple.com/guide/voiceover/use-the-braille-and-caption-panel-unac078/10/mac/27); không suy kết quả sang TalkBack. Mở HTML offline, không dùng tài khoản.
2. Mỗi hàng mở một lần **Luyện bắn → Luyện tự do** mới; trước thao tác đối chiếu 45°/65%, lần bắn 1, hai phía 100/100. Đợi lời đọc lúc đưa tiêu điểm tới nơi kết thúc rồi mới nhập phím. Ghi rõ tiêu điểm thực và vị trí con trỏ đọc nếu khác nhau. Không đọc giá trị hộ người thử.
3. Ghi hai kết quả riêng: **giá trị có đổi / phím vào game** và **lời đọc sau khi đổi**. Nếu không nghe giá trị, thử tra lại giá trị hiện tại bằng điều hướng thông thường, không chỉnh thêm góc/lực; ghi cách thao tác, có phải rời chỗ đang đứng không, lời đọc hoặc không tìm được. Nếu Down bị trình đọc màn hình dùng để điều hướng và không đổi góc, ghi nhận **phím bị chặn**, thử lại ở chế độ cho phép phím tới trang hoặc làm đối chứng không bật AT. Không ghi đó là lỗi thông báo giá trị.

| Tuyến | Một thao tác | Kỳ vọng game, không phải lời đọc |
| --- | --- | --- |
| Thanh **Góc** có tiêu điểm | Giảm một nấc bằng điều khiển thanh trượt | 45° → 44°, lực nguyên 65%, tiêu điểm giữ ở thanh |
| Nút **Tăng lực bắn** có tiêu điểm | Kích hoạt một lần bằng bàn phím | 65% → 66%, góc nguyên 45%, tiêu điểm giữ ở nút |
| **Sân** có tiêu điểm | Bấm ↓ một lần | 45° → 44°, lực nguyên 65%, tiêu điểm giữ ở sân |
| **Sân** có tiêu điểm, ca đối chứng | Giữ Space đủ thấy lực đổi, Esc khi vẫn giữ, rồi thả Space | Lực về 65%, không bắn; ghi có nghe thông báo hủy và có lời đọc lặp theo từng số lực hay không |

Sau mỗi hàng, xác nhận vẫn lần bắn 1, không đổi HP/gió, không sinh tóm tắt hay lịch sử phát. Nếu phím tới game mà cả thông báo ngay và cách tra giá trị đều không dùng được trên tuyến ngoài thanh trượt, báo lại theo đúng môi trường và cân nhắc thông báo một lần theo thao tác hoặc cách đọc theo yêu cầu; không bật lại thông báo liên tục khi giữ lực.

**Chưa chạy phần trình duyệt/AT thật.** Kết quả DOM chỉ là chuẩn bị QA, không thay phiên thử người mới, không thêm mẫu vào tiêu chí 4/5 hoặc mở Mốc B. Quy trình Studio: Master Router → QA/Playtest; không đổi quan hệ mã hay asset.
