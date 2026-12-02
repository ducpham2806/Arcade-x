import assert from "node:assert/strict";
import test from "node:test";
import { MAPS, WIDTH, createMatch, expireLocalTurn, fire, groundYAt, planBotShot, resetMatch, simulateShot } from "./engine.mjs";

const map = "ravine";
const launch = { angle: 45, power: MAPS.ravine.startPower };

test("the ravine follows its own contour, launch height and wind cycle", () => {
  const match = createMatch("local", { map });
  assert.equal(match.withColumn, false);
  assert.equal(groundYAt(144, map), 326);
  assert.equal(groundYAt(480, map), 426);
  const first = fire(match, launch);
  assert.deepEqual(first.lastShot.points[0], [166, 297]);
  assert.equal(first.lastShot.outcome, "hit");
  assert.equal(first.lastShot.usedColumn, false);
  const second = fire(first, launch);
  assert.equal(second.lastShot.outcome, "hit");
  assert.equal(second.wind, 3);
  assert.equal(expireLocalTurn(second).wind, 3);
  assert.deepEqual(resetMatch(second), match);

  const legacy = createMatch("local");
  delete legacy.map;
  assert.equal(fire(legacy, { angle: 45, power: 65 }).lastShot.impact[0], 803.261);
  assert.equal(resetMatch(legacy).map, "workshop");
  assert.throws(() => createMatch("local", { map: "constructor" }), RangeError);
  assert.throws(() => simulateShot({ ...launch, player: 0, map: "missing" }), RangeError);
});

test("both ravine seats have mirrored paths and successful angles throughout the wind cycle", () => {
  for (const wind of MAPS.ravine.wind) {
    const hits = [0, 0];
    for (let angle = 15; angle <= 85; angle += 5) {
      for (let power = 1; power <= 100; power++) {
        const shot = simulateShot({ player: 0, angle, power, wind, map });
        const mirror = simulateShot({ player: 1, angle, power, wind: -wind, map });
        assert.equal(shot.outcome, mirror.outcome, `${angle}° / ${power}% with wind ${wind}`);
        assert.equal(shot.impact[1], mirror.impact[1]);
        assert.ok(Math.abs(shot.impact[0] + mirror.impact[0] - WIDTH) < 0.001);
        if (shot.outcome === "hit") hits[0]++;
        if (simulateShot({ player: 1, angle, power, wind, map }).outcome === "hit") hits[1]++;
      }
    }
    assert.ok(hits.every(count => count > 0));
  }
});

test("the bot uses the ravine when planning and sends a legal shot", () => {
  const first = fire(createMatch("local", { map }), launch);
  const plan = planBotShot(first, "normal");
  assert.notDeepEqual(plan, planBotShot({ ...first, map: "workshop", withColumn: true }, "normal"));
  const reply = fire(first, plan);
  assert.equal(reply.lastShot.map, map);
  assert.deepEqual(reply.lastShot.points,
    simulateShot({ ...plan, player: 1, wind: first.wind, map }).points);
});
