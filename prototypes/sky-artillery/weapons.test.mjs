import assert from "node:assert/strict";
import test from "node:test";
import { MAPS, createMatch, expireLocalTurn, fire, planBotShot, resetMatch, simulateShot, weaponAmmo } from "./engine.mjs";

const cloud = (power, extra) => ({ angle: 45, power, weapon: "cloud", ...extra });
const ammo = state => state.players.map(player => weaponAmmo(player, "cloud"));

test("a locked loadout allows the chosen secondary and standard fire, then restocks on reset", () => {
  assert.throws(() => createMatch("local", { loadout: ["seed", "cloud"] }), RangeError);
  assert.throws(() => createMatch("local", { loadout: ["cloud", ,] }), RangeError);
  const match = createMatch("local", { loadout: ["dart", "bolt"] });
  const aim = { angle: 45, power: 56 };
  assert.equal(weaponAmmo(match.players[0], "bolt"), 0);
  assert.equal(fire(match, { ...aim, weapon: "bolt" }), match);
  const fired = fire(match, { ...aim, weapon: "dart" });
  assert.deepEqual(fired.players.map(player => player.ammo), [{ dart: 1 }, { bolt: 2 }]);
  assert.equal(fire(fired, { ...aim, weapon: "dart" }), fired);
  assert.equal(fire(fired, aim).lastShot.weapon, "seed");
  assert.deepEqual(resetMatch(fired), match);
});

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

test("Ống Mũi Diều deals 39 on contact, misses near the target and spends independent ammunition", () => {
  const field = createMatch("local");
  const command = { weapon: "dart", angle: 45, power: 56 };
  assert.equal(fire(field, { ...command, angle: 61 }), field);
  assert.throws(() => simulateShot({ ...command, angle: 61, player: 0 }), RangeError);
  const hit = fire(field, command);
  assert.equal(hit.lastShot.outcome, "hit");
  assert.equal(hit.lastShot.damage, 39);
  assert.equal(hit.players[1].hp, 61);
  assert.deepEqual(hit.players[0].ammo, { cloud: 2, dart: 1, bolt: 2 });
  const ordinary = simulateShot({ ...command, weapon: "seed", player: 0 });
  assert.ok(hit.lastShot.points[1][0] > ordinary.points[1][0]);

  const near = fire(field, { ...command, power: 54 });
  assert.equal(near.lastShot.outcome, "terrain");
  assert.equal(near.lastShot.damage, 0);
  const target = field.players[1];
  const closest = Math.min(...near.lastShot.points.map(([x, y]) => Math.hypot(x - target.x, y - target.y)));
  assert.ok(closest > 12 && closest < 19);
  const spent = expireLocalTurn(fire(expireLocalTurn(hit), command));
  assert.equal(weaponAmmo(spent.players[0], "dart"), 0);
  assert.equal(fire(spent, command), spent);
  assert.equal(fire(spent, cloud(68)).lastShot.weapon, "cloud");
  assert.deepEqual(resetMatch(spent).players[0].ammo, { cloud: 2, dart: 2, bolt: 2 });
});

test("both seats can hit with Ống Mũi Diều in every wind on each map", () => {
  for (const [map, arena] of Object.entries(MAPS)) {
    for (const wind of arena.wind) {
      for (const player of [0, 1]) {
        let hits = 0;
        for (let power = 35; power <= 92; power++) {
          if (simulateShot({ map, player, wind, weapon: "dart", angle: 45, power }).outcome === "hit") hits++;
        }
        assert.ok(hits, `${map}, ${wind}, seat ${player}`);
      }
    }
  }
});

test("the normal bot selects a viable kite dart with the same per-weapon limit", () => {
  const next = fire(createMatch("local", { seed: 16 }), { weapon: "dart", angle: 45, power: 63 });
  const plan = planBotShot(next, "normal");
  assert.equal(plan.weapon, "dart");
  assert.ok(plan.angle <= 60);
  const shot = fire(next, plan);
  assert.equal(shot.lastShot.damage, 39);
  assert.deepEqual(shot.players[1].ammo, { cloud: 2, dart: 1, bolt: 2 });
});

test("Bulông Tách Mái deals direct or smaller splash damage and has two shots", () => {
  const field = createMatch("local");
  const aim = { weapon: "bolt", angle: 45, power: 69 };
  const hit = fire(field, aim);
  assert.equal(hit.lastShot.outcome, "hit");
  assert.equal(hit.lastShot.damage, 24);
  assert.deepEqual(hit.players[0].ammo, { cloud: 2, dart: 2, bolt: 1 });
  const splash = fire(field, { ...aim, power: 66 });
  assert.equal(splash.lastShot.outcome, "splash");
  assert.equal(splash.lastShot.damage, 8);
  const spent = expireLocalTurn(fire(expireLocalTurn(hit), { ...aim, power: 15 }));
  assert.equal(weaponAmmo(spent.players[0], "bolt"), 0);
  assert.equal(fire(spent, aim), spent);
  assert.equal(weaponAmmo(resetMatch(spent).players[0], "bolt"), 2);
});
