import assert from "node:assert/strict";
import test from "node:test";
import { createMatch, expireLocalTurn, fire, planBotShot, resetMatch, simulateShot, weaponAmmo } from "./engine.mjs";

const cloud = (power, extra) => ({ angle: 45, power, weapon: "cloud", ...extra });
const ammo = state => state.players.map(player => weaponAmmo(player, "cloud"));

test("Bình Xung Mây hits directly or bursts near a target, spending one shot either way", () => {
  const field = createMatch("local");
  const direct = fire(field, cloud(72));
  assert.equal(direct.lastShot.outcome, "hit");
  assert.equal(direct.lastShot.damage, 24);
  assert.equal(direct.players[1].hp, 76);
  assert.deepEqual(ammo(direct), [1, 2]);
  assert.deepEqual(ammo(field), [2, 2]);

  const splash = fire(field, cloud(68));
  assert.equal(splash.lastShot.outcome, "splash");
  assert.equal(splash.lastShot.damage, 7);
  assert.equal(splash.players[1].hp, 93);
  assert.equal(fire(field, cloud(69)).lastShot.damage, 12);
  const miss = fire(field, cloud(15));
  assert.equal(miss.lastShot.outcome, "terrain");
  assert.equal(miss.lastShot.damage, 0);
  assert.deepEqual(ammo(miss), [1, 2]);

  const opposite = simulateShot({ ...cloud(68), player: 1 });
  assert.equal(opposite.outcome, "splash");
  assert.equal(opposite.splashDamage, splash.lastShot.splashDamage);
  const ravine = fire(createMatch("local", { map: "ravine" }), cloud(77));
  assert.equal(ravine.lastShot.damage, 13);
  assert.equal(ravine.lastShot.usedColumn, false);
});

test("splash can finish an opponent, respects shields and requires direct contact for debuffs", () => {
  const field = createMatch("local");
  const shielded = fire(field, { angle: 15, power: 15, tactic: "bamboo" });
  const blocked = fire(shielded, cloud(68));
  assert.equal(blocked.players[0].hp, 100);
  assert.equal(blocked.lastShot.damage, 0);
  assert.deepEqual(blocked.effectEvents, [{ id: "bamboo", type: "blocked", player: 0, amount: 7 }]);
  assert.equal(fire(field, cloud(68, { tactic: "amber" })).lastShot.damage, 7);
  assert.equal(fire(field, cloud(72, { tactic: "amber" })).lastShot.damage, 36);
  assert.equal(fire(field, cloud(68, { tactic: "ember" })).players[1].effects.ember, undefined);
  assert.equal(fire(field, cloud(72, { tactic: "ember" })).players[1].effects.ember, 2);
  const low = { ...field, players: [field.players[0], { ...field.players[1], hp: 4 }] };
  const last = fire(low, cloud(68));
  assert.equal(last.lastShot.damage, 4);
  assert.equal(last.winner, 0);
});

test("the ammunition limit survives skipped turns and resets for a rematch", () => {
  const field = createMatch("local");
  const wrong = fire(field, cloud(68, { weapon: "constructor" }));
  assert.equal(wrong, field);
  assert.equal(fire(field, cloud(68, { turnNumber: 2 })), field);
  const practice = createMatch("practice");
  assert.equal(fire(practice, cloud(68)), practice);
  const first = expireLocalTurn(fire(field, cloud(15)));
  assert.deepEqual(ammo(first), [1, 2]);
  const spent = expireLocalTurn(fire(first, cloud(15)));
  assert.deepEqual(ammo(spent), [0, 2]);
  assert.equal(fire(spent, cloud(68)), spent);
  const regular = fire(spent, { angle: 45, power: 75 });
  assert.equal(regular.lastShot.weapon, "seed");
  assert.deepEqual(ammo(regular), [0, 2]);
  assert.deepEqual(ammo(resetMatch(spent)), [2, 2]);
});

test("the normal bot uses the same ammunition and shot rules for a viable cloud burst", () => {
  const first = fire(createMatch("local"), cloud(68));
  assert.equal(planBotShot(first, "easy").weapon, undefined);
  const planned = planBotShot(first, "normal");
  assert.equal(planned.weapon, "cloud");
  const reply = fire(first, planned);
  assert.equal(reply.lastShot.damage, 17);
  assert.deepEqual(ammo(reply), [1, 1]);
});
