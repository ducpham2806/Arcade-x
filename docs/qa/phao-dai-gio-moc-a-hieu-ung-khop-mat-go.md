# Pháo Đài Gió · Hiệu ứng chạm đúng mặt sàn, sườn và đỉnh gò · 04/12/2026, 11h ICT

Mốc A ngoại tuyến, tree `b62d5a92872162831b44e9d15e167bf92819c55a` (checkout `fde416d758967d043921bec4b89a41a9c801a031`). Game Studio Agents Master Router/Web (pin `4bb7c55e`), Create Game Assets và QA & Playtest. Graphify, PixelFX và Agent Sprite Forged không có CLI ở máy kiểm; dùng đọc phạm vi hẹp, JSDOM và Pillow giải mã alpha trực tiếp từ PNG gốc. Không dựng ảnh mới.

Từ nút Bắn thật trong 1v1, ở vòng gió lặng cho hai bên chạm đối xứng trên sàn, hai sườn và đỉnh gò. So điểm chạm của engine với neo Hạt Gió theo metadata, rồi quy tọa độ DOM về cột ảnh `04-copper-bamboo-terrain.png` (240×120 ánh xạ lên sân 960×480) và đọc mép alpha thực. Mỗi cue nằm ở đúng mặt nền của nó; khoảng cách lớn nhất giữa neo và cột alpha là **2,961 đơn vị sân**, dưới một pixel nguồn (4 đơn vị). So đúng neo/cỡ ở nhiều ô atlas và PNG tĩnh 160 ms, đúng lớp trên nền. Chữ phân biệt chạm sàn/gò, không trừ máu, chỉ nhường một lượt, không tái kích khi hết cue. Đây là đối chiếu raster với cue tại tiếp xúc thật, không chỉ kiểm sơ đồ nền hoặc tọa độ CSS riêng lẻ.

**Worker 24/24**: 3 mặt × 2 đội × 2 chế độ chuyển động × 2 cụm kiểm. Đối chứng trên HTML tạm dồn riêng neo hiệu ứng cao về y=400 mà không đổi vật lý **8/24**: sàn vẫn qua, toàn bộ ca sườn/đỉnh lỗi. 35 Git blob gồm 33 PNG gốc và 2 metadata; 33 ảnh nhúng đúng byte. HTML SHA256 `8d42b211448cea273a5b4565929b6c8ca3986b759cd35038d2dce9137a195706`.

```sh
node prototypes/sky-artillery/tools/build-pixel-offline.mjs prototypes/sky-artillery /tmp/phao-dai-gio.html
# Python 3 + Pillow đọc PNG; có thể chỉ executable qua SKY_PYTHON.
SKY_JSDOM=/duong/dan/jsdom/lib/api.js node prototypes/sky-artillery/tools/verify-terrain-impact-registration-11h.cjs /tmp/phao-dai-gio.html prototypes/sky-artillery
```

Node 24/JSDOM 26.1.0 và Pillow; bằng chứng dữ liệu và DOM/CSS, không phải quan sát compositing/GPU, thiết bị thật hoặc người chơi. Không đổi ảnh, runtime, physics, điều kiện Mốc B hay triển khai.
