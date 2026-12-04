import assert from "node:assert/strict";
import test from "node:test";
import { createMatch, effectivePower, expireLocalTurn, fire, planBotShot, resetMatch, simulateShot } from "./engine.mjs";

const duel = () => createMatch("local");
const hit = (state, tactic) => fire(state, { angle: 45, power: 65, tactic });
const miss = (state, tactic) => fire(state, { angle: 15, power: 15, tactic });

test("a tactic uses one charge, rejects malformed commands and resets with the duel", () => {
  const initial = duel();
  for (const tactic of [null, {}, ["amber"], "constructor", "unknown"]) {
    assert.equal(hit(initial, tactic), initial);
  }
  const practice = createMatch("practice");
  assert.equal(hit(practice, "amber"), practice);
  const first = hit(initial, "amber");
  assert.equal(first.lastShot.damage, 46);
  assert.deepEqual(first.players[0].usedTactics, ["amber"]);
  assert.deepEqual(initial.players[0].usedTactics, []);
  const again = expireLocalTurn(first);
  assert.equal(hit(again, "amber"), again);
  assert.deepEqual(resetMatch(again), initial);
  assert.equal(miss(initial, "amber").players[0].usedTactics[0], "amber");
});

test("Giáp Tre covers the next response and Nhựa Lá caps at maximum HP", () => {
  const shield = miss(duel(), "bamboo");
  assert.equal(shield.players[0].effects.bamboo, 1);
  const reply = hit(shield);
  assert.equal(reply.lastShot.damage, 16);
  assert.deepEqual(reply.players[0].effects, {});
  assert.deepEqual(reply.effectEvents, [{ id: "bamboo", type: "blocked", player: 0, amount: 18 }]);
  assert.deepEqual(expireLocalTurn(shield).players[0].effects, {});
  const healed = miss(reply, "resin");
  assert.equal(healed.players[0].hp, 100);
  assert.equal(healed.effectEvents[0].amount, 16);
});

test("Rỉ Đồng affects one follow-up and works with Giáp Tre and Tụ Lực", () => {
  const marked = hit(duel(), "rust");
  assert.deepEqual(marked.players[1].effects, { rust: 1 });
  const reply = miss(marked, "bamboo");
  const options = { angle: 45, power: 59 };
  const followUp = fire(reply, { ...options, tactic: "amber" });
  assert.equal(followUp.lastShot.damage, 38);
  assert.deepEqual(followUp.players[1].effects, {});
  assert.deepEqual(miss(reply).players[1].effects, {});
  assert.equal(miss(duel(), "rust").players[1].effects.rust, undefined);
});

test("Tàn Hồng ticks on end of affected turns, including expiry, with a 1 HP floor", () => {
  const first = hit(duel(), "ember");
  assert.equal(first.players[1].hp, 66);
  const tick = expireLocalTurn(first);
  assert.equal(tick.players[1].hp, 60);
  assert.deepEqual(tick.players[1].effects, { ember: 1 });
  assert.equal(tick.lastShot, null);
  const beforeLastTick = miss(tick);
  beforeLastTick.players[1] = { ...beforeLastTick.players[1], hp: 3 };
  const last = miss(beforeLastTick);
  assert.equal(last.players[1].hp, 1);
  assert.equal(last.winner, null);
  assert.deepEqual(last.players[1].effects, {});
  assert.equal(last.effectEvents[0].amount, 2);
});

test("Nặng Nòng changes actual power for exactly the next shot and the bot reads it", () => {
  const dragged = hit(duel(), "drag");
  const bot = dragged.players[1];
  assert.equal(effectivePower(bot, 3), 1);
  assert.equal(effectivePower(bot, 65), 57);
  const next = hit(dragged);
  const path = simulateShot({ player: 1, angle: 45, power: 57 });
  assert.deepEqual(next.lastShot.points, path.points);
  assert.equal(next.lastShot.actualPower, 57);
  assert.equal(next.lastShot.power, 65);
  assert.deepEqual(next.players[1].effects, {});
  assert.deepEqual(expireLocalTurn(dragged).players[1].effects, {});
  const plan = planBotShot(dragged, "normal");
  assert.equal(plan.tactic, "resin");
  assert.equal(fire(dragged, plan).players[1].hp, 84);
});
