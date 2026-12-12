# Pháo Đài Gió · Phát hành launcher

Ngày 12/12/2026 anh duyệt mở Pháo Đài Gió trên launcher ArcadeX. Bản công khai có luyện bắn, đấu bot, 1v1 chung máy và ba sân. Banner mới nằm trong mục nổi bật và thẻ game dùng icon mới. Bản chơi lấy từ cùng mô phỏng đã thử, đóng gói thành HTML tự chứa. Online 1v1–4v4 tiếp tục ở máy chủ beta có mã mời.

- Nguồn `codex/sky-artillery-beta` từ `main@3619649`. [PR #57](https://github.com/ducpham2806/Arcade-x/pull/57) ghi CI, SHA merge và trạng thái deploy. Netlify tự deploy khi merge `main`.
- Game miễn phí trong catalog đóng gói ngay cả khi catalog cloud chưa có hàng. Hàng bảo trì/quyền chơi hợp lệ trên cloud vẫn có hiệu lực. Catalog production không cần write hay migration. Bản public phục vụ `/standalone/sky-artillery/index.html`; lần mở thành công lưu gói để mở lại khi offline.
- `VITE_SKY_ARTILLERY_PUBLIC=0` ở lần build production để ẩn game khỏi catalog và loại gói/ảnh khỏi bản build mới. [Bản beta](BETA.md) và máy chủ Render có vòng đời riêng.
- QA trước phát hành kiểm đầy đủ CI, launcher guest, ảnh, bài luyện, bot và mở lại sau khi ngắt mạng ở 390×844. CI lưu gói và ảnh vào `sky-artillery-playtest`. Nghiệm thu điện thoại thật và phát hành online công khai còn trong [Mốc D](PLAN-v0.2.md).
