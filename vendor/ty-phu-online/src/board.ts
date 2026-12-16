export const RULES = {
  startingCash: 20_000, salary: 2_000, festival: 500, maxRounds: 30,
  rentSteps: [1, 2, 4, 7, 12, 20], railRent: [350, 700, 1400, 2800],
  utilityPerPip: [60, 140], redemptionPercent: 110,
} as const;

export type Property =
  | { kind: 'land'; name: string; group: number; price: number; rent: number; build: number }
  | { kind: 'transit' | 'utility'; name: string; price: number };
export type Tile = Property | {
  kind: 'start' | 'visit' | 'festival' | 'detain' | 'chance' | 'market'; name: string;
};
export const isProperty = (tile: Tile): tile is Property => 'price' in tile;

// Each district has three lots, in travel order.
const districts = [
  [['Hà Giang', 'Cao Bằng', 'Lào Cai'], 1000, 110, 500],
  [['Ninh Bình', 'Nam Định', 'Thái Bình'], 1500, 150, 800],
  [['Huế', 'Quảng Trị', 'Quảng Bình'], 2000, 200, 1200],
  [['Đà Lạt', 'Buôn Ma Thuột', 'Pleiku'], 2600, 260, 1600],
  [['Cần Thơ', 'Mỹ Tho', 'Long Xuyên'], 3200, 330, 2000],
  [['Nha Trang', 'Vũng Tàu', 'Phan Thiết'], 4000, 410, 2500],
  [['Đà Nẵng', 'Hội An', 'Phú Quốc'], 4800, 500, 3200],
  [['Hà Nội', 'Hải Phòng', 'TP.HCM'], 5600, 600, 4000],
] as const;
const lots = districts.flatMap(([names, price, rent, build], group) =>
  names.map((name, i): Property => ({
    kind: 'land', group, name, price: price + i * 200, rent: rent + i * 20, build,
  })));

const special = new Map<number, Tile>([
  [0, { kind: 'start', name: 'Xuất phát' }],
  [2, { kind: 'chance', name: 'Cơ hội miền núi' }],
  [5, { kind: 'transit', name: 'Ga Hà Nội', price: 2500 }],
  [7, { kind: 'market', name: 'Chợ phiên' }],
  [10, { kind: 'visit', name: 'Trạm tạm giữ' }],
  [12, { kind: 'utility', name: 'Nhà máy điện', price: 1800 }],
  [15, { kind: 'transit', name: 'Cảng Tiên Sa', price: 2500 }],
  [17, { kind: 'chance', name: 'Cơ hội cao nguyên' }],
  [20, { kind: 'festival', name: 'Lễ hội' }],
  [22, { kind: 'market', name: 'Chợ nổi' }],
  [25, { kind: 'transit', name: 'Bến Ninh Kiều', price: 2500 }],
  [28, { kind: 'utility', name: 'Nhà máy nước', price: 1800 }],
  [30, { kind: 'detain', name: 'Đến trạm tạm giữ' }],
  [33, { kind: 'chance', name: 'Cơ hội biển đảo' }],
  [35, { kind: 'transit', name: 'Sân bay Tân Sơn Nhất', price: 2500 }],
  [36, { kind: 'market', name: 'Hội chợ cuối năm' }],
]);
let nextLot = 0;
export const BOARD: readonly Tile[] = Array.from({ length: 40 }, (_, i) =>
  special.get(i) ?? lots[nextLot++]!);
export const STATION = BOARD.findIndex(t => t.kind === 'visit');

export const CARDS = {
  chance: [
    ['Thắng giải sáng kiến', 1500], ['Nhận học bổng', 900], ['Bán đặc sản', 600],
    ['Trúng thưởng hội chợ', 1200], ['Nhận tiền bản quyền', 800], ['Hoàn vé tàu', 300],
    ['Mừng tuổi', 500], ['Sửa xe', -400], ['Lỡ chuyến bay', -800], ['Sửa mái nhà', -1100],
  ],
  market: [
    ['Xuất khẩu thuận lợi', 1600], ['Được mùa', 700], ['Du lịch khởi sắc', 1200],
    ['Cổ tức', 900], ['Giảm phí kho', 400], ['Tăng giá nhiên liệu', -700],
    ['Chi phí vận tải', -900], ['Đứt nguồn hàng', -1300], ['Đóng phí sạp', -500],
    ['Bảo trì mặt bằng', -1100],
  ],
} as const;
