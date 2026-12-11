# Arcade-X · Pháo Đài Gió
## Thiết kế và lộ trình online · v0.2 · 29/11/2026

**Đích sản phẩm:** game đấu pháo chibi theo lượt, hai đội bằng quân số từ **1v1 đến 4v4**, tối đa **8 người chơi tính cả chủ phòng**. Vào **Đấu nhanh** không xếp hạng hoặc **tạo phòng bạn bè**; có luyện bot, nhiều bản đồ, yếu tố tự nhiên, vũ khí có lối chơi khác nhau và tủ đồ trang trí. Đây là hướng của *Sky Artillery* trong backlog Arcade-X, không làm lại Tank Clash. Bản 1v1 chuyền máy của v0.1 chỉ là phép thử sớm cho cảm giác bắn, **không phải đích phát hành**.

**Cập nhật 02/12/2026.** [Mốc A cục bộ](MILESTONE-A-QA.md) có bản HTML offline và phòng chờ chuyền máy. [Bản thử Mốc B](MILESTONE-B-QA.md) có phòng bằng mã, ghép nhanh, đấu 1v1 và kết nối lại trên máy chủ tách. Mốc C đã có [đấu bot offline](BOT-PRACTICE-QA.md) trên Xưởng Mái Nổi. Nghiệm thu Mốc A với 5 người mới và Mốc B trên hai thiết bị thật còn chờ.

Mốc C đã có sân thứ hai **Hẻm Cánh Diều** cho 1v1 chuyền máy, đấu bot và phòng riêng online. Hai sườn cao đối xứng, gió ngang dùng chung theo vòng. Cần người chơi thật thử cân bằng trong gió mạnh. [QA Hẻm Cánh Diều](KITE-RAVINE-QA.md).

Vũ khí phụ đầu tiên **Bình Xung Mây** đã dùng được trong 1v1 và đấu bot trên cả hai sân. Mỗi đội có hai phát và đổi loại đạn khi đến lượt. [Luật và kiểm thử](CLOUD-BURST-QA.md).

**Ống Mũi Diều** là vũ khí phụ thứ hai, có góc ngắm tối đa 60°. [Luật và kiểm thử](KITE-DART-QA.md).

Ngày 03/12, **Bến Mây Vỡ** có hai mái chắn giữa sân. Bình Xung Mây có thể phá một tấm khi chạm trực tiếp. **Bulông Tách Mái** cũng phá được mái và có thể làm sập sàn dưới chân pháo. Pháo rơi xuống bậc dưới, dùng độ cao mới để ngắm và bắn. [Mái chắn](CLOUD-PIER-QA.md), [Sàn sập](ROOF-BOLT-QA.md).

Phòng chuyền máy, đấu bot và online 1v1 khóa một vũ khí phụ cho mỗi người. Đấu nhanh chọn trước khi xếp hàng. Trong phòng riêng, đổi vũ khí hủy đếm ngược và yêu cầu người đổi xác nhận sẵn sàng lại. Mục 1v1 trực tiếp dùng bộ vũ khí đầy đủ để thử. [Luật và kiểm thử](LOADOUT-QA.md).

Mốc C có **phòng riêng từ 1v1 đến 4v4** trên cả ba sân. Chủ phòng có thể đổi cỡ trước trận theo số ghế của từng đội. Các trận đội chơi xen kẽ, bỏ qua pháo bị hạ và đổi đội mở màn khi đấu lại. [QA phòng riêng 2v2](PRIVATE-2V2-QA.md), [QA đến 4v4](ONLINE-FORMATS-QA.md).

**Ghép nhanh** dùng một hàng chờ từ 1v1 đến 4v4 trên Xưởng Mái Nổi. Người chơi chọn một hoặc nhiều cỡ. Khi đủ người đúng lựa chọn, trận tự đếm ngược. Hủy trước lúc bắt đầu trả những người còn lại về hàng chờ, giữ cỡ trận và vũ khí đã chọn. [QA Ghép nhanh 2v2](QUICK-2V2-QA.md), [QA đến 4v4](ONLINE-FORMATS-QA.md).

2v2–4v4 có trần **bốn vòng** trong cả hai lối online. Khi hết vòng cuối, so tỷ lệ tổng HP còn lại trên tổng HP ban đầu, bằng nhau thì hòa. Bộ đếm vòng và tỷ số cuối trận hiển thị trên sân. Người chờ có thể chuẩn bị góc và lực. [QA giới hạn vòng](ROUND-LIMIT-QA.md), [QA đến 4v4](ONLINE-FORMATS-QA.md).

## 1. Từ sảnh tới trận

Đã có **Học chơi · 3 bước** trong Luyện bắn: góc/lực, so gió ngang, Bình Xung Mây phá mái. Lưu bước đã đạt trên trình duyệt, học tiếp sau tải lại và sang đấu bot Dễ khi hoàn thành. Chạy trong HTML offline. [Thiết kế và QA](GUIDED-COURSE-QA.md).

| Lối vào | Người chơi thấy gì | Quy tắc |
| --- | --- | --- |
| **Đấu nhanh** | Chọn một hoặc nhiều cỡ chấp nhận (1v1/2v2/3v3/4v4), thấy trạng thái chờ và có thể hủy | Ghép theo đúng lựa chọn, đủ người thật và cân đội mới lập trận; không chèn bot hoặc tự giảm cỡ. Nếu chỉ chọn 4v4, sau thời gian chờ có thể gợi ý nới cỡ, nhưng phải bấm đồng ý. Không có rank trong đích đầu. |
| **Phòng bạn bè** | Tạo phòng có mã/link; hai cột đội và ô trống; có thể đổi sang ô đội kia nếu còn chỗ; nhìn được tên, skin, vũ khí đã chọn, map, điều kiện tự nhiên và Sẵn sàng | Chủ phòng đặt map, cỡ đội, chọn đổi cỡ trước trận. Ví dụ sáu người đổi từ 4v4 sang 3v3, hệ thống yêu cầu xác nhận lại trạng thái Sẵn sàng. Thay đổi đội, map, vũ khí hoặc cỡ đội trước trận làm mất trạng thái sẵn sàng tương ứng; không tự đổi chế độ, không 3v4. Khi đủ đúng 2/4/6/8 người và hai đội sẵn sàng, chủ phòng bấm Bắt đầu. |
| **Luyện cùng bot** | Ba bài ngắn (góc/lực → đọc gió → dùng công cụ hợp địa hình), sau đó đấu tập bot có độ khó | Bot dùng cùng luật, chỉ đọc dữ liệu công khai; có sai số, nhắm chậm hơn ở mức dễ. Gắn nhãn BOT. Không ghi hạng, kết quả hay phần thưởng cạnh tranh từ bài tập. |

Vòng đời: **phòng mở → sẵn sàng → khóa đội/map/vũ khí → đếm ngược → vào trận → kết quả → đấu lại hoặc về phòng**. Rời ghế trước khi bắt đầu hủy đếm ngược. Đổi chủ phòng trước trận theo thứ tự tham gia còn hợp lệ; sau khi vào trận, máy chủ tiếp tục dù chủ rời. Giai đoạn đầu không vào thay người giữa trận. Mất mạng giữ ghế trong cửa sổ thử (đề xuất 30 giây); đồng hồ không dừng, đến lượt thì bỏ lượt nếu quá giờ. Hết cửa sổ, xử lý bỏ cuộc; đồng đội còn người thì trận tiếp tục. Vào lại nhận đúng HP, trạng thái và lượt; không được bắn lại phát đã nhận. Bot lấp phòng riêng, khán giả và chat/tổ đội vào hàng đợi là quyết định riêng, không làm ngầm ở đích đầu.

Sau trận online, mở **Phòng online** để xem **Tổng kết trận**: thời lượng và số phát/sát thương đạn/pháo hạ theo từng người. Máy chủ giữ đến khi cả phòng quay lại sảnh hoặc bị xóa; đây là số liệu của trận hiện tại, không phải lịch sử tài khoản hay phần thưởng. [Luật và QA](MATCH-SUMMARY-QA.md).

## 2. Luật pháo chiến và nhịp 8 người

Bản thử có **di chuyển trước khi bắn**: mỗi lượt hai bước 12 đơn vị, trong ±24 quanh điểm xuất phát. Nút trái/phải hoặc A/D khi sân có tiêu điểm. Dùng trên cả ba sân và 1v1–4v4, máy chủ giữ vị trí/số bước và không kéo dài đồng hồ. Bot hiện giữ chỗ và ngắm vị trí thật của người chơi. [Luật và QA](MOVEMENT-QA.md).

- Mỗi lượt chọn chỗ đứng, góc và lực rồi **bấm Bắn một lần**. Mỗi người chỉ có một lượt trong một vòng; thứ tự A1, B1, A2, B2…; bỏ ô người đã bị loại, không cấp lượt bù. Người chờ chỉnh trước góc/lực, xem gió và đồng minh, nhưng không thay đổi trạng thái trận hoặc bắn.
- Góc/lực, vật liệu và dòng khí phải đọc được: căn thường chỉ có hướng và đoạn quỹ đạo đầu; sân tập có toàn đường và giải thích lý do trượt. Mobile có nút ± và nút Bắn riêng ≥44 CSS px, không bắn khi buông tay; bàn phím tương đương.
- Tuning thử: 1v1 18 giây ngắm, mục tiêu 3–4 phút; 2v2 thử 15 giây; 3v3/4v4 12 giây chốt, ≤3 giây resolve, giới hạn thử 4 vòng ở 4v4. Trần 32 lượt × 15 giây = 8 phút chủ động trước chuyển cảnh/khoảng nghỉ; đo cả thời gian thật, không coi là cam kết. Mục tiêu thử người chơi: 90% trận 4v4 ≤9 phút, p90 giữa hai lượt cá nhân <100 giây (mục tiêu đo; 7 lượt khác dùng hết đồng hồ đã là 105 giây, chưa tính chuyển cảnh). Nếu không đạt, ưu tiên rút bước chờ/resolve trước thêm chế độ.
- Hết người sống thì thua; nếu cả hai đội cùng hết người ở một tình huống, hòa. Hết vòng so % tổng HP còn lại trên tổng HP ban đầu của đội; bằng nhau hòa. Mỗi người 100 HP ở bản đầu, đổi đội mở màn khi tái đấu. Chưa bật thương tổn đồng đội trực tiếp; nếu thử đạn phá mái có thể làm mất chỗ đứng bên mình, phải báo rõ trên luật và kiểm công bằng trước public.

## 3. Bản đồ, thiên nhiên và hệ vũ khí

| Bản đồ đề xuất | Quyết định chiến thuật |
| --- | --- |
| **Xưởng Mái Nổi** | Sàn đối xứng, ụ giữa và một cột khí đẩy đạn lên; chọn bắn xuyên cột hay đi vòng để đổi quỹ đạo. Đây là sân dạy cơ chế gốc của game. |
| **Hẻm Cánh Diều** | Lối cao/thấp, gió ngang công khai theo vòng; đo để cả hai phía có đường đánh, tránh lợi thế spawn. |
| **Bến Mây Vỡ** | Mái tách ô có dấu nứt; chỗ đứng có thể mất khi dùng đạn phù hợp. Sân có thể thử mưa nhẹ làm giảm độ bám lúc di chuyển, chỉ thêm nếu người chơi đọc được và nhập liệu không khó hơn trên điện thoại. |

Khi thêm điều kiện tự nhiên, triển khai từng biến: cột khí cố định → gió ngang → thử mưa. Dùng seed/phiên bản của trận và **báo trước lượt đầu của vòng**; cả hai đội chơi dưới cùng điều kiện trong vòng. Sét chỉ làm nền nếu có, không tự đánh mất lượt, không thay đổi lực gió giữa lúc đạn bay. Phòng bạn bè có thể chọn preset bình lặng; Đấu nhanh dùng danh sách map/điều kiện chuẩn, không cho một đội ưu tiên thời tiết.

Bản thử hiển thị **Gió vòng sau** cho cả hai đội. Phòng riêng và phòng cục bộ có thể chọn **Bình lặng**. Ghép nhanh dùng gió mặc định của sân. [QA dự báo gió](WIND-FORECAST-QA.md).

| Vũ khí thử | Sát thương trực tiếp / sát thương vùng | Đặc tính riêng và giới hạn sơ bộ |
| --- | --- | --- |
| **Pháo Hạt Gió** | 34 / không | Tốc độ trung bình, góc rộng, dễ tập đọc gió; không giới hạn đạn cơ bản. |
| **Bình Xung Mây** | 24 / tối đa 24 | Đạn chậm, nổ vùng nhỏ cho mục tiêu sau mép; 2 lần/người/trận. |
| **Ống Mũi Diều** | 39 / không | Đạn nhanh, vùng trúng nhỏ, góc nâng tối đa thấp hơn; đổi uy lực lấy khó vượt ụ; 2 lần/người/trận. |
| **Bulông Tách Mái** | 24 / tối đa 18 | Chậm, phá đúng một tấm có ký hiệu, dùng mở góc hoặc làm mất chỗ đứng; 2 lần/người/trận; không phá toàn bản đồ. |

Các số là gợi ý tuning; chọn một công cụ phụ trước trận, mọi người đều có Pháo Hạt Gió. Không gộp sát thương trực tiếp và vùng trên cùng mục tiêu. Dữ liệu vũ khí cần có góc min/max, tốc độ, hệ số gió, sát thương, bán kính, giới hạn đạn và vật liệu tương tác; kiểm mỗi món có một điểm mạnh và một điểm yếu. **Vũ khí gameplay** mở công bằng cho người chơi cùng luật; **skin vũ khí** chỉ đổi hình. Có thể thử thêm vũ khí sau khi bản đầu có dữ liệu, không chốt số lượng cuối chỉ để làm đầy catalog.

## 4. Chibi và tủ đồ

Máy chủ thử khóa tên, màu vệt đạn và bốn ô trang trí theo từng ghế lúc vào trận. Mỗi ô có mặc định và một món phối thử. Cả phòng thấy cùng bộ đồ, kể cả khi vào lại. Tùy chọn ban đầu lưu trên trình duyệt. Lưu theo tài khoản và thử hiệu năng trên thiết bị thật còn trong lộ trình. [Hồ sơ trận](MATCH-PROFILES-QA.md) · [Tủ đồ](WARDROBE-QA.md).

**Bản sắc gốc:** xóm thợ gió thân tròn, khăn lớn, mái giấy cắt; pháo tre bọc đồng, cánh như diều vải, pet chim giấy/hạt bông. Tham khảo tinh thần chibi, không lấy nhân vật, xe, UI hoặc asset của Gunbound. Bốn ô trang trí phối riêng: **cánh, pet, skin vũ khí, trang phục**. Xem trước bộ đồ trong tủ và thẻ nhân vật phòng chờ; không đổi đồ giữa trận. Cùng một điểm neo chân và nòng pháo; không đổi hitbox, điểm bắn, trọng lực, quỹ đạo, sát thương, lượt hay tầm nhìn đối thủ. Mất asset tải về thì hiện đồ mặc định, không chặn vào trận.

Art Lead chốt một cảnh mẫu, hai dáng chibi, một bộ mặc định và một biến thể thử phối cho cả bốn ô trước sản xuất thêm. Trong trận tách lớp cánh/thân/pháo/pet khỏi HP và dấu lượt; dùng phù hiệu/số chứ không chỉ màu. Giảm hoặc tắt hiệu ứng trang trí khi ngắm trên mobile; vẫn đọc được đội, lượt, gió và đạn ở chế độ tắt tiếng/giảm chuyển động. Duyệt tám bộ khác nhau trong cùng trận dọc/ngang. Mục tiêu thử ≥30 FPS trên Android tầm thấp và ≤1 MB art+SFX tải ban đầu, đo mới xác nhận. Ghi nguồn/chấp thuận sử dụng, kích thước, layer/pivot, giới hạn tràn và byte. Tủ đồ có thể mở khóa từ chơi hoặc mua trực tiếp về sau; chưa thiết kế shop/giá, không tăng sức mạnh bằng trang trí.

## 5. Tích hợp Arcade-X và triển khai theo mốc

Ngày 03/12 chủ dự án đã duyệt **merge toàn bộ phần game vào main sau lượt tích hợp**. Đã gom cả PR #54 và nhánh online mới qua PR #55 tại main `bc64eff`, sau đủ ba job CI xanh. Quyền merge không thay nghiệm thu thiết bị/người chơi hoặc cấu hình hạ tầng online công khai. [Bằng chứng tích hợp](MAIN-INTEGRATION-QA.md).


**Nền đã đối chiếu:** Arcade-X main `d23f60ab18bb082fb3a962163b3dd358992bc0d2`. Vite/React/TypeScript; catalog dự phòng tự hiện các game trong registry, nên giữ preview ngoài registry và đầu ra production cho tới khi duyệt. Không chạm hệ leaderboard/xu/XP của `GameBridge.submitScore` ở bản thử. Tank Clash có mô hình phòng riêng nhưng format hiện chỉ 1v1/2v2; tham khảo vòng đời, không tái dùng protocol/endpoint. Frontend Arcade-X dùng **Vercel**, không Netlify; backend phòng/trận chọn riêng sau thử kỹ thuật, chưa mua dịch vụ hay bật production.

**Tech:** mô phỏng TypeScript bước cố định, Canvas 2D hiển thị sân, React/DOM giữ HUD và phòng. Bản online máy chủ giữ ghế/đội, lượt, đồng hồ, dữ liệu thời tiết, kết quả và các luật giống bản local; client chỉ gửi lệnh. Kiểm ghế, phiên bản trận, nonce lượt và mã chống nhận trùng lệnh trước khi chấp nhận; gửi lại cùng lệnh không bắn hai lần. Reset trận tách khỏi token phòng; reconnect dùng snapshot và sự kiện thiếu. Khóa đội/map/vũ khí hợp lệ trước bắt đầu; skin chỉ là chọn hình đã sở hữu, không là tham số mô phỏng. Không dùng tài khoản thật hay hạ tầng sống để thử bản sớm.

Bản thử hiện xác nhận phát bắn đã nhận qua mã lệnh riêng của ghế. Khi thiếu phản hồi, trình duyệt đọc lại trạng thái máy chủ trước khi gửi lại và chỉ gửi lại một lần trong đúng lượt. [QA mạng và mất phản hồi](NETWORK-RECOVERY-QA.md).

Ngày 04/12, bước tạo/vào phòng và ghép nhanh có phiên chuẩn bị trước khi nhận ghế, khôi phục yêu cầu qua mất phản hồi/reload và hủy khi chờ. [QA bước vào online](ENTRY-RECOVERY-QA.md).

Hủy ghép/rời phòng khi mất mạng giữ ý định qua tải lại, thử lại đến khi máy chủ xác nhận. Hủy đến sau lúc trận bắt đầu báo rõ và giữ trận đang chơi. [QA hủy và rời](EXIT-RECOVERY-QA.md).

| Mốc | Công việc được đề xuất | Qua mốc khi |
| --- | --- | --- |
| **A. Sân mẫu nhỏ** | Một sân, một pháo, gió hiện rõ; luyện bắn và 1v1 chuyền máy; greybox trước art đầy đủ. Có thể dựng phần mô phỏng độc lập song song với mẫu UI phòng chưa nối mạng. | 4/5 người mới bắn có chủ đích trong 30 giây vào sân tập và hiểu một cú lệch do gió; cùng seed/lệnh tái lập cùng kết quả; chưa gọi đây là game online. |
| **B. Online 1v1 + phòng chờ** | Mã/link, đội, Ready, máy chủ giữ luật trận, kết quả, đấu lại, tái kết nối. Thử hàng chờ không xếp hạng 1v1 trên môi trường tách. | Hai máy giữ cùng trạng thái; sai lượt, bắn trùng, rời chỗ, chủ rời, hủy khi đang ghép và đứt/kết nối lại đều có ca kiểm. |
| **C. Định dạng và nội dung** | Dùng chung bộ luật cho 2v2, 3v3, 4v4; khóa ghế khi đủ và cân. Làm bot luyện, 3 map/4 vũ khí thử, gió + tấm phá được, tủ đồ 4 ô. Mở rộng Đấu nhanh theo lượng người thử, ưu tiên tránh chia hàng đợi thành quá nhiều pool. | Ma trận **4 cỡ × 2 lối online** (8 tổ hợp) đều chạy; 4v4 từ chối người thứ 9; cùng tài khoản tìm nhiều cỡ chỉ được giữ một ghế, hủy/hết hạn không để ghế ảo; thử 20 trận 4v4 đo thời lượng/chờ, đủ 8 skin trên mobile; kiểm mỗi map hai bên có đường đánh và vũ khí phụ không thành bắt buộc. |
| **D. Duyệt phát hành** | Nối thẻ sảnh qua tải lười với kiểm gate catalog remote, fallback và URL thẳng; kiểm nhóm beta theo hạ tầng đã duyệt. | Đủ các yêu cầu đích ở đầu tài liệu, QA trên Android/iOS và PC, mạng chậm/rớt, 320×568/390×844/ngang, ảnh/clip trong game và logs. Chưa gọi là phát hành nếu thiếu một trong bốn cỡ, một lối vào online, bot, tủ đồ bốn ô, nhiều map, thời tiết báo trước không gây sát thương hoặc các vũ khí có vai trò riêng. Đo tải art+SFX ≤1 MB và ≥30 FPS trong cảnh đủ 8 bộ đồ trên một mẫu Android tầm thấp được ghi rõ trước beta; nếu không đạt, cắt hiệu ứng trang trí trước. |

Mốc A kiểm cảm giác bắn trước khi mở phạm vi online 4v4 và Đấu nhanh. Không hứa ngày phát hành trước khi đo phòng tám người, thời gian chờ và khả năng duy trì hàng đợi. Thứ tự nhận việc: **Director** chốt hợp đồng vòng đời phòng và ranh giới A→B; **Design/Level** khóa một sân/cột khí; **Tech** làm mô phỏng; **Art/UI** làm cảnh mẫu và wireframe phòng; **QA/Reviewer** giữ ma trận cỡ đội và bằng chứng, độc lập với người viết.
