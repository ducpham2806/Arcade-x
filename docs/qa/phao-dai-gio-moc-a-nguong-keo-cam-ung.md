# Pháo Đài Gió · Mốc A · Ngưỡng phân hướng kéo cảm ứng

- 08h ICT 04/12/2026. Nền cục bộ `c8c3442f55064b3e4529cfb7ce40c221b16e8b8e`, tree `c3a87aa27d3104fd4528db58517a9d32fa3b1492`. Xưởng Mái Nổi ngoại tuyến, Luyện bắn.
- Mẫu di chuyển 7/7 px chưa chọn hướng. Nếu mẫu đầu đủ ngưỡng là 8/8 px, ưu tiên cuộn dọc/hủy canh, nhả capture; kéo ngang muộn trong cùng thao tác không bắn. Mẫu đầu 8 px ngang/7 px dọc xác nhận canh lực; về sau lệch dọc không cướp thao tác đã mở, nhả bắn đúng lực cuối một lần.
- Hai hướng đối xứng, HTML nguồn + module / HTML gói thật, đủ/giảm chuyển động. Đối chứng tách hai chốt: bỏ ưu tiên dọc khi bằng nhau hoặc quên lần kéo đã được phân loại ngang. Studio Master Router và QA & Playtest; Graphify CLI chưa có, đối chiếu hẹp `dragDirection → pointermove/pointerup → commitCharge`. Chỉ kiểm đường xử lý trong DOM mô phỏng, không kiểm cuộn trang/thiết bị thật.
