import { TACTICS, createMatch } from "./engine.mjs";

const trainingGoals = [
  ["amber", "Dùng Tụ Lực và bắn trúng để tăng sát thương."],
  ["bamboo", "Dùng Giáp Tre, bắn rồi chờ Bot Mây đáp trả."],
  ["resin", "Bạn bắt đầu với 56 HP. Dùng Nhựa Lá và bắn để hồi máu."],
  ["drag", "Bắn trúng bằng Nặng Nòng, rồi xem lực của phát đáp trả."],
  ["ember", "Bắn trúng bằng Tàn Hồng, rồi theo dõi hai lượt của Bot Mây."],
  ["rust", "Bắn trúng bằng Rỉ Đồng rồi bắn trúng thêm một lần khi đến lượt."],
];

export const TACTIC_DRILLS = Object.freeze(trainingGoals.map(([id, goal]) =>
  Object.freeze({ id, goal, name: TACTICS[id].label })));

export function createDrillMatch(index) {
  const match = createMatch("local");
  if (TACTIC_DRILLS[index].id === "resin") match.players[0].hp = 56;
  return match;
}

export function drillInstruction(index, match) {
  const goal = TACTIC_DRILLS[index].goal;
  if (match.turnNumber === 1) return `${goal} Thử 45° / 65%.`;
  if (match.turn === 1) return "Bot Mây đang ngắm. Quan sát máu, lực bắn và biểu tượng của hiệu ứng.";
  if (TACTIC_DRILLS[index].id === "rust") return "Đến lượt bạn. Thử 45° / 59% để bắn trúng Bot Mây lần nữa.";
  return "Tàn Hồng còn một lượt. Bắn thêm một phát để xem Bot Mây mất máu lần cuối.";
}

const pass = message => ({ result: "pass", message });
const retry = message => ({ result: "retry", message });

export function judgeDrill(index, match) {
  const { lastShot: shot, effectEvents } = match;
  const { id, name } = TACTIC_DRILLS[index];
  const amountOf = type => effectEvents.find(event => event.id === id && event.type === type)?.amount ?? 0;

  if (shot.turnNumber === 1) {
    if (shot.tactic !== id) return retry(`Hãy chọn ${name} trong mục Hiệu ứng rồi bắn lại.`);
    if (id === "resin") return pass(`Nhựa Lá hồi ${amountOf("used")} HP. Bạn đang có ${match.players[0].hp} HP.`);
    if (id === "bamboo") return null;
    if (shot.outcome !== "hit") return retry(`${name} cần bắn trúng. Hãy thử 45° / 65% khi gió lặng.`);
    if (id === "amber") return pass(`Tụ Lực gây ${shot.damage} sát thương. Một phát đạn thường gây 34.`);
    return null;
  }

  if (id === "bamboo") {
    const blocked = amountOf("blocked");
    return blocked ? pass(`Giáp Tre chặn ${blocked}. Phát đáp trả chỉ gây ${shot.damage} sát thương.`)
      : retry("Hãy bật Giáp Tre trước khi Bot Mây bắn đáp trả.");
  }
  if (id === "drag") {
    return pass(`Bot Mây đặt lực ${shot.power}% nhưng đạn bay với lực ${shot.actualPower}%.`);
  }
  if (id === "rust") {
    if (shot.player === 1) return null;
    const bonus = amountOf("exposed");
    return bonus ? pass(`Rỉ Đồng cộng ${bonus} sát thương vào phát bắn trúng tiếp theo.`)
      : retry("Phát bắn nối tiếp đã trượt. Hãy thử 45° / 59% ở lượt 3.");
  }
  if (id === "ember" && shot.turnNumber === 4) {
    return pass(`Tàn Hồng rút ${amountOf("burn")} HP lần cuối. Biểu tượng đã hết hạn.`);
  }
  return null;
}
