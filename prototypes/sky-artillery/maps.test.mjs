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

test("Bến Mây Vỡ stops ordinary shots and cloud bursts remove exactly the struck cover", () => {
  const field = createMatch("local", { map: "pier" });
  for (const weapon of ["seed", "dart"]) {
    const impact = fire(field, { angle: 25, power: 85, weapon });
    assert.equal(impact.lastShot.outcome, "cover");
    assert.equal(impact.lastShot.panel, "left");
    assert.equal(impact.lastShot.damage, 0);
    assert.deepEqual(impact.brokenPanels, []);
  }
  const demolition = { angle: 27, power: 93, weapon: "cloud" };
  const first = fire(field, demolition);
  assert.equal(first.lastShot.brokenPanel, "left");
  assert.equal(first.lastShot.damage, 0);
  assert.deepEqual(first.brokenPanels, ["left"]);
  assert.deepEqual(first.players.map(player => player.hp), [100, 100]);
  assert.equal(first.players[0].ammo.cloud, 1);
  assert.deepEqual(field.brokenPanels, []);
  assert.deepEqual(expireLocalTurn(first).brokenPanels, ["left"]);
  assert.deepEqual(resetMatch(first).brokenPanels, []);

  const clear = fire(first, demolition);
  assert.equal(clear.lastShot.brokenPanel, "right");
  assert.deepEqual(clear.brokenPanels, ["left", "right"]);
  assert.equal(clear.wind, 1);
  const next = fire(clear, { ...demolition, power: 88 });
  assert.equal(next.lastShot.damage, 24);
  assert.equal(next.lastShot.outcome, "hit");
  assert.equal(simulateShot({ ...demolition, map: "pier", player: 0, power: 88, wind: 1 }).outcome, "cover");
});

test("dropping one pier panel opens the corresponding route with the same shot inputs", () => {
  const launch = { map: "pier", angle: 27, power: 93, weapon: "cloud" };
  for (const [player, panel] of [[0, "left"], [1, "right"]]) {
    const covered = simulateShot({ ...launch, player });
    assert.equal(covered.panel, panel);
    const open = simulateShot({ ...launch, player, brokenPanels: [panel] });
    assert.equal(open.outcome, "hit");
    assert.equal(open.hitIndex, 1 - player);
  }
  const first = fire(createMatch("local", { map: "pier" }), launch);
  const aim = planBotShot(first, "normal");
  const next = fire(first, aim);
  assert.equal(next.lastShot.outcome, "hit");
  assert.deepEqual(next.lastShot.points,
    simulateShot({ ...aim, player: 1, map: "pier", wind: first.wind, brokenPanels: first.brokenPanels }).points);
});

test("a bolt drops the struck deck's occupant and subsequent paths use the lower elevation", () => {
  const field = createMatch("local", { map: "pier" });
  const aim = { angle: 45, power: 74, weapon: "bolt" };
  const dropped = fire(field, aim);
  assert.equal(dropped.lastShot.brokenPanel, "deck-right");
  assert.deepEqual(dropped.lastShot.drop, { player: 1, fromY: 372, toY: 428 });
  assert.deepEqual(dropped.brokenPanels, ["deck-right"]);
  assert.deepEqual(dropped.players.map(player => player.hp), [100, 100]);
  assert.equal(field.players[1].y, 372);
  const direct = fire(field, { ...aim, power: 76 });
  assert.equal(direct.lastShot.damage, 24);
  assert.deepEqual(direct.brokenPanels, []);

  const normalReply = fire(dropped, { angle: 45, power: 76 });
  assert.deepEqual(normalReply.lastShot.points[0], [794, 419]);
  assert.equal(normalReply.lastShot.damage, 34);
  const secondDeck = fire(dropped, { ...aim, power: 76 });
  assert.deepEqual(secondDeck.lastShot.drop, { player: 0, fromY: 372, toY: 428 });
  assert.deepEqual(secondDeck.players.map(player => player.y), [428, 428]);
  assert.deepEqual(secondDeck.brokenPanels, ["deck-right", "deck-left"]);
  assert.deepEqual(expireLocalTurn(secondDeck).players.map(player => player.y), [428, 428]);
  assert.deepEqual(resetMatch(secondDeck), field);

  const bot = planBotShot(dropped, "normal");
  const botReply = fire(dropped, bot);
  assert.deepEqual(botReply.lastShot.points[0], [794, 419]);
});
