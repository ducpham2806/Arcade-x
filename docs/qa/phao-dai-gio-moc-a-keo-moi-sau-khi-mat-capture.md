# Pháo Đài Gió · Mốc A · Nhận lần kéo mới sau khi mất capture

- 05h ICT 04/12/2026. Commit cục bộ `b10f9651ef94933cf3aff11925d0afe9929961f4`, tree `8d39c1b5d4d6ff27059e1085984ae2561005def4`. Chỉ Xưởng Mái Nổi ngoại tuyến, 1v1 chuyền máy.
- Pointer đầu thực sự có capture rồi bị hủy qua `pointercancel` hoặc trình duyệt thu capture. Không bắn, trả lực đã đặt. Pointer có ID khác chiếm capture mới; move/up/cancel/lostcapture cũ không đổi lực, không hủy và không bắn thay. Lần nhả đúng chủ mới chỉ chuyển Lá → Mây một lần.
- Ma trận HTML nguồn + module / HTML gói thật, hai đường hủy, thường / giảm chuyển động. Đối chứng tách chốt ID ở move và up. Studio Input Systems / QA & Playtest; Graphify CLI chưa có, truy hẹp `cancelCharge → capture mới → pointermove/pointerup → commitCharge`. Không đổi cơ chế hay asset.

## Kết quả cục bộ

- Bản thật **8/8**. Bỏ khớp ID ở move **0/8** vì báo lực sai; bỏ khớp ID ở up **0/8** vì chủ mới bị nhả nhầm. Bộ kiểm prototype đủ **170/170**, không bỏ qua. Chạy riêng `node --test prototypes/sky-artillery/drag-recapture-fence.test.mjs` với JSDOM.
- HTML dựng lại khớp byte baseline `8d42b211448cea273a5b4565929b6c8ca3986b759cd35038d2dce9137a195706`; mã chạy và 33 PNG không đổi. Chỉ thêm QA/tài liệu. Capture/RAF/sự kiện mô phỏng, chưa xác nhận thiết bị hay trình duyệt thật, nghiệm thu người mới hoặc Mốc B. Chưa commit/merge/deploy trong lane này.
