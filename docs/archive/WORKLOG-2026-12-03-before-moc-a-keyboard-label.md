# Nhật ký công việc

Một nhật ký chính, tối đa 3 mục. [Bản nguyên văn trước khi gom Pháo Đài Gió](archive/WORKLOG-2026-11-29-before-offline-sky-artillery.md).

[Nhật ký nguyên văn trước sửa ngữ cảnh sân](archive/WORKLOG-2026-12-03-before-arena-context.md).

[Bản nguyên văn trước kiểm cửa Mốc A](archive/WORKLOG-2026-12-03-before-moc-a-wind-preflight.md).

[Bản nguyên văn trước chỉnh phiếu Mốc A](archive/WORKLOG-2026-12-03-before-moc-a-neutral-protocol.md).

## 03/12/2026 · Pháo Đài Gió · Điều phối thử Mốc A

- Nền `6acd3e3`: người điều phối kiểm nhãn gió trong im lặng, hỏi trung lập sau hai phát; tách lượt có hỗ trợ khỏi sự cố tiếp cận. Giữ điều kiện 4/5 và không đổi game.
- OWR: Studio Router + QA, Core và Art/VFX kiểm riêng. [Bài kiểm, hướng dẫn và giới hạn](qa/PHAO-DAI-GIO-MOC-A-PREFLIGHT-2026-12-03.md). Chưa chấm 4/5 người mới hay nghiệm thu thiết bị thật; chưa mở Mốc B.

- VFX: [giai đoạn nối hai phát](qa/PHAO-DAI-GIO-NOI-NHIP-VFX-2026-12-03-11H.md) kiểm 14/14, 33 PNG giữ nguyên; bộ hồi quy 118/118.

## 03/12/2026 · Pháo Đài Gió · Kiểm trước Mốc A

- Nền `a0408a5`: cùng góc/lực 44°/65%, lượt tập đầu gió lặng trúng bia, lượt kế gió phải 2 ra ngoài. Cả hai đi qua cột khí; không đổi cơ chế, đồ họa hay điều khiển.
- OWR: Studio Router + QA, Core và Art/VFX kiểm riêng. [Bài kiểm, hướng dẫn và giới hạn](qa/PHAO-DAI-GIO-MOC-A-PREFLIGHT-2026-12-03.md). Chưa chấm 4/5 người mới hay nghiệm thu thiết bị thật; chưa mở Mốc B.

## 03/12/2026 · Pháo Đài Gió · `SKY-A-RECALL-FOCUS`

- Nền `codex/owr-20261203-0700@76e559f`. Trong Luyện bắn, dùng phím kích hoạt “Dùng lại góc/lực” nay trả tiêu điểm về sân để dùng F hay phím mũi tên. Không tự bắn; chuột không đổi tiêu điểm. Giữ gió hiện tại, HP và lượt; nút vẫn bị khóa khi đạn đang bay.
- Sửa `ui.mjs` và `recall-aim-state.test.mjs`. Router + QA Playtest Studio `4bb7c55`, OWR; Graphify CLI không có, truy vết hẹp nút, sân và phím. HTML JSDOM 7/8 → 8/8; hồi quy 117/117, build lặp đúng byte. Giữ nguyên engine, CSS và 33 PNG. Chưa nghiệm thu trên thiết bị/người chơi thật hay Mốc B.
