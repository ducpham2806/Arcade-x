import assert from "node:assert/strict";
import test from "node:test";
import { fire } from "./engine.mjs";
import { TACTIC_DRILLS, createDrillMatch, drillInstruction, judgeDrill } from "./training.mjs";

const aim = { angle: 45, power: 65 };
const finish = [
  { id: "amber", replies: [], message: /46 sát thương/ },
  { id: "bamboo", replies: [aim], message: /chặn 18.*16 sát thương/ },
  { id: "resin", replies: [], message: /hồi 18 HP.*74 HP/ },
  { id: "drag", replies: [aim], message: /65%.*57%/ },
  { id: "ember", replies: [aim, { angle: 15, power: 15 }, aim], message: /rút 6 HP lần cuối/ },
  { id: "rust", replies: [aim, { angle: 45, power: 59 }], message: /cộng 10 sát thương/ },
];

for (const [index, { id, replies, message }] of finish.entries()) {
  test(`the ${id} drill grades the outcome of real turns`, () => {
    assert.equal(TACTIC_DRILLS[index].id, id);
    const initial = createDrillMatch(index);
    const commands = [{ ...aim, tactic: id }, ...replies];
    let state = initial;
    let result;
    for (const [step, command] of commands.entries()) {
      state = fire(state, command);
      result = judgeDrill(index, state);
      if (step < commands.length - 1) assert.equal(result, null);
    }
    assert.equal(result.result, "pass");
    assert.match(result.message, message);
    assert.deepEqual(createDrillMatch(index), initial);
  });
}

test("the tutorial explains a missing tactic, a miss and the wind on a follow-up", () => {
  const index = TACTIC_DRILLS.findIndex(drill => drill.id === "rust");
  const initial = createDrillMatch(index);
  assert.equal(judgeDrill(index, fire(initial, aim)).result, "retry");
  const miss = fire(initial, { angle: 15, power: 15, tactic: "rust" });
  assert.match(judgeDrill(index, miss).message, /cần bắn trúng/);
  const first = fire(initial, { ...aim, tactic: "rust" });
  assert.match(drillInstruction(index, first), /Bot Mây đang ngắm/);
  const reply = fire(first, aim);
  assert.match(drillInstruction(index, reply), /45° \/ 59%/);
  assert.equal(judgeDrill(index, fire(reply, { angle: 15, power: 15 })).result, "retry");
});
